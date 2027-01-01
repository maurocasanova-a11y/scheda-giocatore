'use strict';
(() => {
  // ================= Archiviazione =================
  // In Electron usa il ponte del preload; aperto in un normale browser
  // (utile per sviluppo) ripiega su localStorage.
  // Nel browser i dati vanno in IndexedDB (src/archivio-web.js), che non ha il limite di circa 5 MB di localStorage
  const AW = !window.gdr && window.ArchivioWeb;
  const archivioBase = window.gdr || {
    carica: async () => { if (AW) return AW.carica(); try { return JSON.parse(localStorage.getItem('gestore-gdr') || 'null'); } catch { return null; } },
    salva: async (d) => { if (AW) return AW.salva(d); localStorage.setItem('gestore-gdr', JSON.stringify(d)); return true; },
    salvaSync: (d) => { if (AW) return AW.salvaSync(d); localStorage.setItem('gestore-gdr', JSON.stringify(d)); return true; },
    esporta: async (d) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
      a.download = 'cronache-del-master-backup.json';
      a.click();
      return 'cartella Download';
    },
    apriCartella: async () => {},
  };
  // Cartella dei dati scelta dal browser (Chrome/Edge al computer, src/cartella-web.js): «dati» per l'app del master
  // aperta dal browser, «schede» per la versione dei giocatori. Nell'app del PC (Electron) non serve.
  const CW = window.CartellaWeb?.disponibile && (!window.gdr || window.gdr.web) ? window.CartellaWeb : null;
  const CW_DATI = CW && !(window.MODALITA_GIOCATORE && !window.gdr);
  // Account (src/accesso-utente.js): nell'app del master dal browser i dati di ogni master stanno online nel suo account
  // (dal browser chiede l'accesso all'apertura; nell'app del PC è facoltativo, dalle Impostazioni, e i dati restano anche nella cartella)
  const ACC = window.AccessoUtente?.configurato() && window.gdr && !window.MODALITA_GIOCATORE && new URLSearchParams(location.search).get('schermo') !== '1' ? window.AccessoUtente : null;
  const archivioLocale = CW_DATI ? CW.avvolgi(archivioBase) : archivioBase;
  const archivio = ACC ? ACC.avvolgi(archivioLocale, { chiediSubito: !!window.gdr.web }) : archivioLocale;

  // ================= Utilità =================
  const $ = (sel, radice = document) => radice.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const normTesto = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Gli stessi nomi (classi, talenti, capacità) si confrontano migliaia di volte a ogni disegno di una scheda: si ricordano
  const normVisti = new Map();
  const norm = (s) => {
    const t = String(s ?? '');
    if (t.length > 120) return normTesto(t);
    let v = normVisti.get(t);
    if (v === undefined) {
      if (normVisti.size > 30000) normVisti.clear();
      v = normTesto(t);
      normVisti.set(t, v);
    }
    return v;
  };
  const segno = (n) => (n >= 0 ? '+' : '') + n;
  const fmtMod = (n) => (!n ? '' : n > 0 ? '+' + n : String(n));
  const oggiISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const fmtData = (iso) => {
    if (!iso) return 'senza data';
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  // Testo semplice per anteprime ed estratti: niente @[…] né asterischi di formattazione
  const ripulisci = (s) => window.Scrittura.senzaSegni(s).replace(/@\[([^\]\n]+)\]/g, '$1')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\*([^*\n]+)\*/g, '$1');
  const titoloSessione = (s) => s.titolo || `Sessione ${s.numero}`;
  const STATI = ['Attiva', 'In pausa', 'Conclusa'];
  const MODALITA = {
    d20: 'd20 — punteggi (modificatore = (valore − 10) / 2)',
    d20mod: 'd20 — si annotano direttamente i modificatori',
    percentuale: 'd100 — tiro percentuale sotto il valore',
    pool: 'Riserva di d10 — successi con 6 o più',
    storyteller: 'Riserva di d10 Storyteller — difficoltà, gli 1 annullano i successi, fallimento critico',
    nessuna: 'Nessun tiro dalla scheda',
  };

  // ================= Stato =================
  let S = null;
  let timerSalva = null;
  let pesoSalva = 0; // ms dell'ultimo salvataggio: se il computer fatica, si salva un po' più di rado
  let ultimoSchermo = { hash: '', html: '' };
  let ultimoHash = null;
  // Tasto «Indietro» (src/cronologia.js): torna alla pagina di prima, nel punto in cui si era
  const TITOLI_PAGINA = { campagne: 'Campagne', fonti: 'Biblioteca', regolamenti: 'Regolamenti', help: 'Help', dadi: 'Tiradadi', cerca: 'Ricerca', archivio: 'Archivio', impostazioni: 'Impostazioni', giocatore: 'I miei personaggi', schede: 'Schede Giocatore', entra: 'Schede Giocatore', mappa: 'Mappa' };
  const TITOLI_SCHEDA = { diario: 'Diario', prima: 'Prima della sessione', personaggi: 'Personaggi', lore: 'Lore', combattimento: 'Combattimento', scena: 'Scena', missioni: 'Missioni', calendario: 'Calendario', relazioni: 'Relazioni', astronavi: 'Astronavi', dettagli: 'Dettagli' };
  const partiHash = (hash) => String(hash).split('?')[0].split('/').filter(Boolean);
  const TROVA_PAGINA = { campagna: (id) => campagna(id), sessione: (id) => sessione(id), personaggio: (id) => personaggio(id), regolamento: (id) => regolamento(id), astronave: (id) => (S.astronavi || []).find((v) => v.id === id) };
  const cron = window.Cronologia.crea({ magazzino: (() => { try { return sessionStorage; } catch { return null; } })(),
    esiste: (hash) => { const [tipo, id] = partiHash(hash); return !TROVA_PAGINA[tipo] || !!TROVA_PAGINA[tipo](id); } });
  function titoloPagina(hash) {
    const [tipo, id, parte] = partiHash(hash);
    if (tipo === 'campagna') return [campagna(id)?.nome, TITOLI_SCHEDA[parte || 'diario']].filter(Boolean).join(' · ');
    if (tipo === 'sessione') { const s = sessione(id); return s ? `#${s.numero} ${titoloSessione(s)}` : ''; }
    if (GIOCATORE && (!tipo || tipo === 'campagne')) return TITOLI_PAGINA.giocatore;
    return TROVA_PAGINA[tipo]?.(id)?.nome || TITOLI_PAGINA[tipo || 'campagne'] || '';
  }
  // Linguette in alto (src/linguette-pagine.js): solo per il master
  const inScontro = (hash) => { const [tipo, id, parte] = partiHash(hash); return tipo === 'campagna' && parte === 'combattimento' && !!campagna(id)?.incontro?.fase; };
  function disegnaLinguette() {
    if (!ling) return;
    ling.pulisci();
    let el = $('#linguette');
    if (!el) { el = document.createElement('nav'); el.id = 'linguette'; el.setAttribute('aria-label', 'Pagine aperte'); $('#contenuto').before(el); document.body.classList.add('con-linguette'); }
    const voci = ling.elenco();
    const nome = (hash) => { const r = inScontro(hash) ? campagna(partiHash(hash)[1]).incontro : null; return r ? `⚔ ${r.fase === 'sorpresa' ? 'Round di sorpresa' : `Round ${r.round || 1}`} · ${campagna(partiHash(hash)[1]).nome}` : titoloPagina(hash) || 'Pagina'; };
    const html = voci.map((v) => `<span class="linguetta${v.attiva ? ' attiva' : ''}${inScontro(v.hash) ? ' scontro' : ''}" data-linguetta="${v.id}"><button data-azione="ling-vai" data-id="${v.id}" title="${esc(nome(v.hash))}"${v.attiva ? ' aria-current="page"' : ''}>${esc(nome(v.hash))}</button>${voci.length > 1 ? `<button class="ling-x" data-azione="ling-chiudi" data-id="${v.id}" aria-label="Chiudi ${esc(nome(v.hash))}" title="Chiudi (anche con il tasto centrale del mouse)">✕</button>` : ''}</span>`).join('')
      + '<button class="ling-piu" data-azione="ling-nuova" title="Apri un\'altra pagina in una linguetta nuova. Ctrl+clic su un link la apre senza lasciare questa">＋</button>';
    if (el.innerHTML !== html) { el.innerHTML = html; $('.attiva', el)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  function tastoIndietro() {
    const b = $('#torna');
    if (!b) return;
    const x = cron.prima();
    b.disabled = !x;
    b.title = x ? `Torna a: ${x.titolo || 'pagina di prima'} (Alt+←)` : 'Nessuna pagina a cui tornare';
    const nome = $('small', b);
    if (nome) nome.textContent = x?.titolo || '';
  }
  let attributoRiserva = null; // attributo scelto per i tiri di abilità in modalità riserva
  const riservaTiradadi = { dadi: 5, diff: 6, spec: false }; // riquadro «Riserva» del Tiradadi

  const statoIniziale = () => ({
    versione: 1,
    regolamenti: JSON.parse(JSON.stringify(window.REGOLAMENTI_PREDEFINITI)),
    campagne: [], personaggi: [], sessioni: [], tiri: [], astronavi: [],
  });
  const normalizza = (d) => {
    for (const k of ['regolamenti', 'campagne', 'personaggi', 'sessioni', 'tiri', 'astronavi']) if (!Array.isArray(d[k])) d[k] = [];
    d.versione = d.versione || 1;
    window.Cestino.pulisci(d); // via quello eliminato da più di 30 giorni
    // Il Pathfinder 1 precaricato usa la scheda con calcoli automatici
    for (const r of d.regolamenti) if (r.id === 'pf1' && !r.scheda) r.scheda = 'pf1';
    for (const r of d.regolamenti) if (r.scheda === 'pf1') pf1.migraRegolamento(r);
    // Lo Starfinder precaricato usa la scheda con calcoli automatici (src/sf.js)
    for (const r of d.regolamenti) if (r.id === 'starfinder' && !r.scheda) r.scheda = 'sf';
    for (const r of d.regolamenti) if (r.scheda === 'sf') sf.migraRegolamento(r);
    // D&D 5e precaricato: scheda con calcoli automatici (src/dnd.js)
    for (const r of d.regolamenti) if (r.id === 'dnd5e' && !r.scheda) r.scheda = 'dnd';
    for (const r of d.regolamenti) if (r.scheda === 'dnd') dnd.migraRegolamento(r);
    // Pathfinder 2 è stato tolto dall'app (codice in archivio/pf2): il suo regolamento sparisce dai dati se nessuna
    // campagna lo usa; se una lo usa resta, con la scheda generica
    {
      const usati = new Set(d.campagne.map((c) => c.regolamentoId));
      d.regolamenti = d.regolamenti.filter((r) => !(r.id === 'pf2' || r.scheda === 'pf2') || usati.has(r.id));
      for (const r of d.regolamenti) if (r.scheda === 'pf2') r.scheda = '';
    }
    // Vampiri: Secoli Bui (src/vsb.js): si aggiunge anche ai dati già esistenti, se non è stato eliminato
    d.tolti = Array.isArray(d.tolti) ? d.tolti : [];
    const vsbPredefinito = window.REGOLAMENTI_PREDEFINITI.find((r) => r.id === 'vsb');
    if (vsbPredefinito && !d.regolamenti.some((r) => r.id === 'vsb') && !d.tolti.includes('vsb')) d.regolamenti.push(JSON.parse(JSON.stringify(vsbPredefinito)));
    for (const r of d.regolamenti) if (r.scheda === 'vsb') vsb.migraRegolamento(r);
    // Vampiri e Cthulhu non sono più tra i regolamenti precaricati: si tolgono se nessuna campagna li usa
    d.regolamenti = d.regolamenti.filter((r) => !['vampiri-v5', 'coc7'].includes(r.id) || d.campagne.some((c) => c.regolamentoId === r.id));
    return d;
  };

  const registra = (msg) => { try { window.gdr?.registra(msg); } catch { /* niente */ } };
  window.addEventListener('error', (e) => registra(`errore: ${e.message} @ ${e.filename}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => registra(`promessa rifiutata: ${e.reason?.stack || e.reason}`));

  // Finestra "schermo" del tracker: sola lettura, non salva mai (i dati arrivano dalla finestra principale)
  const SCHERMO = new URLSearchParams(location.search).get('schermo') === '1';
  const TITOLO_PAGINA = document.title;
  const GIOCATORE = !!window.MODALITA_GIOCATORE && !window.gdr;
  const ling = !SCHERMO && !GIOCATORE && window.LinguettePagine ? window.LinguettePagine.crea({ magazzino: (() => { try { return sessionStorage; } catch { return null; } })(), ferma: inScontro,
    esiste: (hash) => { const [tipo, id] = partiHash(hash); return !TROVA_PAGINA[tipo] || !!TROVA_PAGINA[tipo](id); } }) : null;
  const CASA = GIOCATORE ? '#/giocatore' : '#/schede'; // la pagina con le proprie schede
  // Nella versione del master: le sue schede da giocatore, slegate dalle campagne (src/schede-mie.js)
  const slegata = (p) => !GIOCATORE && window.SchedeMie.slegata(S, p);
  const schedeMie = () => (GIOCATORE ? S.personaggi : window.SchedeMie.mie(S));
  const campagneVere = () => (GIOCATORE ? S.campagne : window.SchedeMie.vere(S));
  const schedaInPagina = () => { const [a, id] = partiHash(location.hash.slice(1)); return PAGINE_SCHEDA.includes(a) ? id : ''; };
  const paginaMia = () => GIOCATORE || slegata(personaggio(schedaInPagina()));
  // Si sta giocando con la scheda collegata a un altro master: solo allora i tiri e gli incantesimi partono verso di lui
  const inGioco = () => !SCHERMO && !!dvG.codice && (GIOCATORE || schedaInPagina() === dvG.pgId);
  function salva() {
    if (SCHERMO) return;
    dvGProgramma(); // scheda collegata dal vivo: la modifica parte anche verso il master
    if (!GIOCATORE) dvMProgramma(); // sessione dal vivo aperta: le modifiche ai PG collegati partono verso i giocatori
    clearTimeout(timerSalva);
    statoSalvataggio('Salvataggio…');
    timerSalva = setTimeout(async () => {
      timerSalva = null;
      try {
        const t0 = performance.now(), salvata = archivio.salva(S);
        pesoSalva = performance.now() - t0; // la parte che tiene ferma la pagina
        const ok = await salvata;
        if (ok === false) { statoSalvataggio('🔒 Non salvato (sola lettura)'); return; }
        statoSalvataggio(`Salvato alle ${new Date().toLocaleTimeString('it-IT')}${CW_DATI && CW.stato('dati').permesso === 'ok' ? ' nella cartella' : ''}`);
        // Giocatore con la cartella delle schede: ogni scheda va anche lì, come file per il master
        if (GIOCATORE && CW?.stato('schede').permesso === 'ok') {
          CW.scriviSchede(S.personaggi.map(fileScheda)).catch((e) => toast(`Schede non scritte nella cartella: ${esc(e.message)}`, 'errore'));
        }
        avvisoGrave(null);
        programmaCopiaOnline();
      } catch (e) {
        console.error(e);
        registra(`salvataggio fallito: ${e.stack || e}`);
        statoSalvataggio('⚠ Errore di salvataggio');
        avvisoGrave(`I dati NON sono stati salvati su disco (${esc(e.message || e)}). Non chiudere l'app: usa «Esporta backup» (pagina Archivio) per metterli al sicuro.`);
      }
    }, Math.min(1500, Math.max(400, pesoSalva * 12)));
  }
  let statoDati = null; // cartella dati, sola lettura, PC (solo nell'app)
  // App Android in costruzione (Impostazioni): lo stato arriva dal processo principale mentre GitHub lavora
  const apk = { inCorso: false, stato: '' };
  window.gdr?.suStatoApk?.((testo) => { apk.stato = testo; const el = document.getElementById('apk-stato'); if (el) el.textContent = testo; });
  // Brani: i file della cartella dati si salvano per nome; i vecchi indirizzi file:// della cartella musica si convertono
  function urlMusica(b) {
    if (!b.file && /^file:/i.test(b.url || '') && /\/musica\//i.test(b.url)) b.file = decodeURIComponent(b.url.split('/').pop());
    return b.file && statoDati?.musicaUrl ? statoDati.musicaUrl + encodeURIComponent(b.file) : b.url;
  }
  function statoSalvataggio(t) { const el = $('#stato-salvataggio'); if (el) el.textContent = t; }
  function avvisoGrave(html) {
    let el = $('#avviso-grave');
    if (!html) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'avviso-grave'; document.body.appendChild(el); }
    el.innerHTML = `⚠ ${html}`;
  }
  // Violazioni della politica di sicurezza (es. un gestore di eventi scritto nell'HTML): nel registro con
  // l'elemento e il punto d'origine, per poterle correggere. Una sola riga per tipo, per non riempire il registro.
  const violazioniViste = new Set();
  document.addEventListener('securitypolicyviolation', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    const descr = el ? `<${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''}>` : String(e.target?.nodeName || '');
    const attr = el ? [...el.attributes].filter((a) => /^on/i.test(a.name)).map((a) => `${a.name}="${a.value.slice(0, 80)}"`).join(' ') : '';
    const chiave = `${e.violatedDirective}|${descr}|${attr}`;
    if (violazioniViste.has(chiave)) return;
    violazioniViste.add(chiave);
    const riga = `CSP bloccato: ${e.violatedDirective} · elemento ${descr} ${attr} · origine ${e.sourceFile || '?'}:${e.lineNumber || '?'} · campione «${(e.sample || '').slice(0, 80)}» · pagina ${location.hash}`;
    registra(riga);
  });
  window.addEventListener('beforeunload', () => {
    if (timerSalva && !SCHERMO) { clearTimeout(timerSalva); archivio.salvaSync(S); }
  });

  // Accesso ai dati
  const regolamento = (id) => S.regolamenti.find((r) => r.id === id);
  const campagna = (id) => S.campagne.find((c) => c.id === id);
  const personaggio = (id) => S.personaggi.find((p) => p.id === id);
  const sessione = (id) => S.sessioni.find((s) => s.id === id);
  const personaggiDi = (cid) => S.personaggi.filter((p) => p.campagnaId === cid);
  const sessioniDi = (cid) => S.sessioni.filter((s) => s.campagnaId === cid)
    .sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0) || String(a.data).localeCompare(String(b.data)));
  const REG_VUOTO = { nome: '—', modalita: 'nessuna', campi: [], caratteristiche: [], abilita: [], risorse: [] };
  const regDi = (p) => regolamento(campagna(p.campagnaId)?.regolamentoId) || REG_VUOTO;
  const valore = (p, sez, chiave, pred) => { const v = p[sez]?.[chiave]; return v === undefined ? (pred ?? '') : v; };
  const numero = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v));

  // ================= Citazioni di PNG nei diari =================
  // Un personaggio è riconosciuto nel testo in due modi:
  //  - citazione esplicita @[Nome] (inserita con l'autocompletamento)
  //  - il suo nome o un alias compare nel testo come parola intera
  const nomiDi = (p) => [p.nome, ...String(p.alias || '').split(',')].map((x) => x.trim()).filter((x) => x.length >= 2);
  const cacheMatcher = new Map();
  function matcher(pers) {
    const chiave = pers.map((p) => `${p.id}:${p.nome}:${p.alias || ''}`).join('|');
    const c = cacheMatcher.get(chiave);
    if (c) return c;
    const mappa = new Map();
    for (const p of pers) for (const n of nomiDi(p)) { const k = n.toLocaleLowerCase('it'); if (!mappa.has(k)) mappa.set(k, p.id); }
    const nomi = [...mappa.keys()].sort((a, b) => b.length - a.length).map(escRe);
    const pattern = '@\\[([^\\]\\n]+)\\]' + (nomi.length ? `|(?<![\\p{L}\\p{N}_])(${nomi.join('|')})(?![\\p{L}\\p{N}_])` : '');
    const m = { re: new RegExp(pattern, 'giu'), mappa };
    if (cacheMatcher.size > 50) cacheMatcher.clear();
    cacheMatcher.set(chiave, m);
    return m;
  }
  function tokenizza(testo, pers) {
    testo = testo || '';
    const { re, mappa } = matcher(pers);
    const out = [];
    let ultimo = 0;
    for (const m of testo.matchAll(re)) {
      const id = mappa.get((m[1] !== undefined ? m[1].trim() : m[2]).toLocaleLowerCase('it'));
      if (!id && m[1] === undefined) continue; // corrispondenza senza personaggio: resta testo
      if (m.index > ultimo) out.push({ t: 'testo', v: testo.slice(ultimo, m.index) });
      const v = m[1] !== undefined ? m[1].trim() : m[2];
      out.push(id ? { t: 'pg', id, v, i: m.index, l: m[0].length } : { t: 'ignoto', v, i: m.index, l: m[0].length });
      ultimo = m.index + m[0].length;
    }
    if (ultimo < testo.length) out.push({ t: 'testo', v: testo.slice(ultimo) });
    return out;
  }
  function contaCitazioni(testo, pers) {
    const conta = new Map();
    for (const t of tokenizza(testo, pers)) if (t.t === 'pg') conta.set(t.id, (conta.get(t.id) || 0) + 1);
    return conta;
  }
  function citazioniIgnote(testo, pers) {
    return [...new Set(tokenizza(testo, pers).filter((t) => t.t === 'ignoto').map((t) => t.v))];
  }
  function indiceApparizioni(cid) {
    const pers = personaggiDi(cid);
    const idx = new Map();
    for (const s of sessioniDi(cid)) {
      for (const [id, n] of contaCitazioni(s.testo, pers)) {
        if (!idx.has(id)) idx.set(id, []);
        idx.get(id).push({ s, n });
      }
    }
    return idx;
  }
  function apparizioni(p) {
    const pers = personaggiDi(p.campagnaId);
    const out = [];
    for (const s of sessioniDi(p.campagnaId)) {
      const tok = tokenizza(s.testo, pers).filter((t) => t.t === 'pg' && t.id === p.id);
      if (tok.length) out.push({ s, n: tok.length, prima: tok[0] });
    }
    return out;
  }
  function estratto(testo, i, lunghezza, prima = 80, dopo = 140) {
    const inizio = Math.max(0, i - prima);
    const fine = Math.min(testo.length, i + lunghezza + dopo);
    const pre = ripulisci(testo.slice(inizio, i)).replace(/\s+/g, ' ');
    const mid = ripulisci(testo.slice(i, i + lunghezza));
    const post = ripulisci(testo.slice(i + lunghezza, fine)).replace(/\s+/g, ' ');
    return `${inizio > 0 ? '…' : ''}${esc(pre)}<mark>${esc(mid)}</mark>${esc(post)}${fine < testo.length ? '…' : ''}`;
  }
  function formatoInline(s) {
    return esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  }
  function renderTesto(testo, pers, evidenziato, campagnaId) {
    // Le citazioni si mettono dopo la formattazione, così **grassetto** e *corsivo* valgono anche attorno a un nome
    const cit = [];
    const metti = (html) => `\u0001${cit.push(html) - 1}\u0001`;
    const tutto = tokenizza(testo, pers).map((t) => {
      if (t.t === 'testo') return t.v.replace(/\u0001/g, '');
      if (t.t === 'ignoto') {
        return metti(`<button class="cit cit-ignota" data-azione="crea-png-da-citazione" data-campagna="${esc(campagnaId)}" data-nome="${esc(t.v)}" title="Personaggio non ancora creato: clicca per crearlo">${esc(t.v)} <span>+</span></button>`);
      }
      const p = personaggio(t.id);
      return metti(`<a class="cit ${p?.tipo === 'PG' ? 'cit-pg' : 'cit-png'}${evidenziato === t.id ? ' evidenziato' : ''}" href="#/personaggio/${esc(t.id)}" title="${esc(p?.ruolo || p?.tipo || '')}">${esc(t.v)}</a>`);
    }).join('');
    return window.Scrittura.formato(formatoInline(tutto)).replace(/\u0001(\d+)\u0001/g, (_, i) => cit[i]);
  }
  function chipCitati(testo, pers, link = true) {
    const conta = contaCitazioni(testo, pers);
    const voci = [...conta].map(([id, n]) => ({ p: personaggio(id), n })).filter((x) => x.p)
      .sort((a, b) => (a.p.tipo === b.p.tipo ? a.p.nome.localeCompare(b.p.nome) : a.p.tipo === 'PNG' ? -1 : 1));
    return voci.map(({ p, n }) => link
      ? `<a class="chip ${p.tipo === 'PG' ? 'chip-pg' : ''}" href="#/personaggio/${p.id}">${esc(p.nome)}${n > 1 ? ` <small>×${n}</small>` : ''}</a>`
      : `<span class="chip ${p.tipo === 'PG' ? 'chip-pg' : ''}">${esc(p.nome)}</span>`).join('');
  }

  // ================= Dadi =================
  function esitoPercentuale(t, v) {
    if (t === 1) return 'Successo critico';
    if (t === 100 || (v < 50 && t >= 96)) return 'Disastro';
    if (t <= Math.floor(v / 5)) return 'Successo estremo';
    if (t <= Math.floor(v / 2)) return 'Successo difficile';
    if (t <= v) return 'Successo';
    return 'Fallimento';
  }
  function eseguiTiro(espr, etichetta = '', opz = {}) {
    let r;
    try { r = Dadi.tira(espr); } catch (e) { toast(`<b>${esc(e.message)}</b>`, 'errore'); return null; }
    const tiro = { ...r, id: uid(), etichetta, quando: Date.now() };
    if (opz.soglia !== undefined) { tiro.soglia = opz.soglia; tiro.esito = esitoPercentuale(r.totale, opz.soglia); }
    // Riserva Storyteller (Vampiri: Secoli Bui): grado di successo, fallimento o fallimento critico
    if (r.storyteller) tiro.esito = vsb.esitoTiro(r);
    else if (r.riserva) {
      const dieci = r.parti.filter((p) => p.tipo === 'dadi' && p.facce === 10).flatMap((p) => p.valori).filter((x) => x.v === 10).length;
      if (dieci >= 2) tiro.nota = `${Math.floor(dieci / 2)} coppia/e di 10`;
    }
    // Attacchi di D&D: 20 naturale (o 19, 18 del Campione) = critico, 1 naturale = mancato
    const d20 = opz.critico && r.parti[0]?.facce === 20 ? r.parti[0].sub : 0;
    if (d20) tiro.nota = d20 >= opz.critico ? `💥 ${d20} naturale: colpo critico` : d20 === 1 ? '1 naturale: mancato' : '';
    S.tiri.unshift(tiro);
    S.tiri.length = Math.min(S.tiri.length, 100);
    if (!SCHERMO && !paginaMia()) pf1.tiroSulloSchermo(S.campagne, tiro); // «tiri sullo schermo» del tracker
    if (inGioco()) dvGTiro(tiro); // dal vivo il risultato arriva al master
    salva();
    toast(htmlTiro(tiro, true, true) + (opz.suSchermo || !schermoPronto() ? '' : tastoDado(tiro)));
    if (opz.suSchermo) mostraDado(tiro, true);
    const nat = window.Grafica?.naturale(r);
    if (nat === 20 || nat === 1) window.Grafica.lampo(nat === 1 ? 'uno' : 'venti');
    setTimeout(() => window.DadiGrafica?.anima(document), 0); // dopo il ridisegno della pagina (Tiradadi)
    setTimeout(() => window.Dadi3D?.lancia(tiro), 0); // dadi 3D che rotolano (src/dadi-3d.js): nel vassoio del Tiradadi o sopra la pagina
    return tiro;
  }
  // ---- Tiro sul secondo schermo, solo quando lo si chiede (src/dado-schermo.js) ----
  // Con l'interruttore del Tiradadi acceso ci vanno tutti i tiri di quella pagina; altrimenti c'è il tasto 🖥 su ogni tiro
  let schermoDi = ''; // campagna dello schermo aperto da questa finestra
  let ultimaCampagna = ''; // ultima campagna visitata
  const conSchermo = () => !GIOCATORE && !SCHERMO && !!window.DadoSchermo;
  const dadiSuSchermo = () => { try { return conSchermo() && localStorage.getItem('dadi-schermo') === '1'; } catch { return false; } };
  const campagnaDelloSchermo = () => [schermoDi, S.campagne.find((c) => c.incontro?.fase)?.id, ultimaCampagna, campagneVere()[0]?.id].find((id) => id && campagna(id)) || '';
  const tastoDado = (t) => (conSchermo() ? `<button class="btn-mini dado-su-schermo" data-azione="dado-schermo" data-tiro="${esc(t.id)}" title="Mostra questo tiro ai giocatori sul secondo schermo">🖥 Mostra</button>` : '');
  // Nel browser la finestra la apre il master: se da qui non è ancora stata aperta, l'avviso lo ricorda
  const schermoPronto = () => !!window.gdr?.apriSchermo || !!schermoDi;
  function mostraDado(tiro, muto = false) {
    if (!conSchermo()) return;
    S.dadoSchermo = window.DadoSchermo.prepara(tiro, uid(), muto);
    salva();
    // Nell'app del PC la finestra si apre da sola se non c'è
    const cid = campagnaDelloSchermo();
    if (cid && window.gdr?.apriSchermo) { schermoDi = cid; window.gdr.apriSchermo(cid, true).catch((e) => toast(`Schermo non aperto: ${esc(e.message)}`, 'errore')); }
  }
  // Tiro disegnato: con pochi dadi (src/dadi-grafica.js) ogni dado ha la sua forma; «lancio» = appena tirato, con l'animazione
  function htmlTiro(t, compatto = false, lancio = false) {
    const grafica = window.DadiGrafica?.daDisegnare(t);
    let nDado = 0;
    const parti = t.parti.map((p, i) => {
      const s = i === 0 && p.segno > 0 ? '' : p.segno > 0 ? ' + ' : ' − ';
      if (p.tipo === 'num') return `${s}${p.v}`;
      if (grafica) { const g = DadiGrafica.svgParte(p, nDado); nDado += p.valori.length; return `${s}${p.n}d${p.facce}${esc(p.mod)} <span class="dadi dadi-grafici">${g}</span>`; }
      const d = p.valori.map((x) => `<span class="d${x.scartato ? ' scartato' : ''}${x.successo ? ' successo' : ''}${x.max ? ' massimo' : ''}${x.min ? ' minimo' : ''}">${x.v}</span>`).join('');
      return `${s}${p.n}d${p.facce}${esc(p.mod)} <span class="dadi">${d}</span>`;
    }).join('');
    const totale = t.riserva ? `${t.totale} success${t.totale === 1 ? 'o' : 'i'}` : t.totale;
    const esito = t.esito ? `<span class="esito esito-${norm(t.esito).replace(/\s+/g, '-')}">${esc(t.esito)}${t.soglia !== undefined ? ` <small>(su ${t.soglia})</small>` : t.storyteller ? ` <small>(${t.storyteller.successi} success${t.storyteller.successi === 1 ? 'o' : 'i'}, ${t.storyteller.uni} «1», diff. ${t.storyteller.diff})</small>` : ''}</span>` : '';
    const nat = window.Grafica?.naturale(t);
    return `<div class="tiro${compatto ? ' compatto' : ''}${grafica ? ' con-grafica' : ''}${grafica && lancio ? ' lancio' : ''}${nat === 20 ? ' nat20' : nat === 1 ? ' nat1' : ''}">
      <div class="tiro-testa">${t.etichetta ? `<span class="tiro-etichetta">${esc(t.etichetta)}</span>` : ''}<code>${esc(t.espr)}</code>${compatto ? '' : `<span class="tiro-ora">${new Date(t.quando).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</span>`}</div>
      <div class="tiro-corpo"><span class="tiro-totale">${totale}</span><span class="tiro-dettaglio">${parti}</span></div>
      ${esito || t.nota ? `<div class="tiro-piede">${esito}${t.nota ? `<span class="esito">${esc(t.nota)}</span>` : ''}</div>` : ''}
    </div>`;
  }
  function tiroCaratteristica(p, sigla) {
    const r = regDi(p);
    const k = r.caratteristiche.find((x) => x.sigla === sigla);
    if (!k) return;
    const v = numero(valore(p, 'caratteristiche', sigla, k.predefinito));
    const et = `${p.nome} · ${k.nome}`;
    if (r.modalita === 'd20') eseguiTiro('1d20' + fmtMod(Math.floor((v - 10) / 2)), et);
    else if (r.modalita === 'd20mod') eseguiTiro('1d20' + fmtMod(v), et);
    else if (r.modalita === 'percentuale') eseguiTiro('1d100', et, { soglia: v });
    else if (r.modalita === 'pool') eseguiTiro(`${Math.max(1, v)}d10>=6`, et);
    else if (r.modalita === 'storyteller') eseguiTiro(`${Math.max(1, v)}d10s6`, et);
  }
  function tiroAbilita(p, nome) {
    const r = regDi(p);
    const a = r.abilita.find((x) => x.nome === nome);
    if (!a) return;
    const v = numero(valore(p, 'abilita', nome, a.predefinito));
    const et = `${p.nome} · ${a.nome}`;
    if (r.modalita === 'd20' || r.modalita === 'd20mod') eseguiTiro('1d20' + fmtMod(v), et);
    else if (r.modalita === 'percentuale') eseguiTiro('1d100', et, { soglia: v });
    else if (r.modalita === 'pool' || r.modalita === 'storyteller') {
      const k = r.caratteristiche.find((x) => x.sigla === attributoRiserva) || r.caratteristiche[0];
      const va = k ? numero(valore(p, 'caratteristiche', k.sigla, k.predefinito)) : 0;
      eseguiTiro(`${Math.max(1, va + v)}d10${r.modalita === 'storyteller' ? 's6' : '>=6'}`, `${et}${k ? ' + ' + k.nome : ''}`);
    }
  }

  // ================= Viste =================
  const nonTrovato = () => '<div class="vuoto"><h2>Elemento non trovato</h2><p>Forse è stato eliminato.</p><p><a href="#/campagne">Torna alle campagne</a></p></div>';
  const opzioni = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const bind = (tipo, id, campo, extra = '') => `data-bind="${tipo}" data-id="${esc(id)}" data-campo="${esc(campo)}" ${extra}`;

  // Ordine delle campagne scelto dal master (c.ordine); quelle senza numero vanno in fondo, per stato e nome
  const posto = (c) => (Number.isFinite(c.ordine) ? c.ordine : 1e9);
  const ordinaCampagne = (l) => l.slice().sort((a, b) => posto(a) - posto(b) || STATI.indexOf(a.stato) - STATI.indexOf(b.stato) || a.nome.localeCompare(b.nome));
  // Sposta una campagna: davanti a un'altra (prima = id, '' = in fondo) o di un posto (delta ±1)
  function spostaCampagna(id, { prima, delta } = {}) {
    const l = ordinaCampagne(campagneVere());
    const i = l.findIndex((c) => c.id === id);
    if (i < 0) return false;
    let j;
    if (delta) j = Math.max(0, Math.min(l.length - 1, i + delta));
    const [c] = l.splice(i, 1);
    if (delta) l.splice(j, 0, c);
    else { const k = prima ? l.findIndex((x) => x.id === prima) : -1; l.splice(k < 0 ? l.length : k, 0, c); }
    l.forEach((x, n) => { x.ordine = n; });
    return true;
  }
  // Frase di copertina: quella scritta nei dettagli, altrimenti l'inizio della descrizione
  const fraseCampagna = (c) => {
    const f = String(c.motto || '').trim() || String(c.descrizione || '').trim().split(/\n/)[0].trim();
    return f.length > 150 ? `${f.slice(0, 147).replace(/\s+\S*$/, '')}…` : f;
  };
  const sigla = (c) => String(c.nome || '?').split(/\s+/).map((w) => w.match(/\p{L}/u)?.[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';
  const immagineCopertina = (c) => (/^data:image\/(png|jpe?g|webp);base64,/.test(c.copertina || '') ? c.copertina : '');
  let menuCopertina = null; // campagna con il menu ⋯ aperto
  // Campagna in evidenza: quella con la sessione giocata più di recente (fra le non concluse)
  function campagnaInEvidenza() {
    const vive = ordinaCampagne(campagneVere().filter((c) => c.stato !== 'Conclusa'));
    const ultimaData = (c) => String(sessioniDi(c.id).slice(-1)[0]?.data || '');
    return vive.slice().sort((a, b) => ultimaData(b).localeCompare(ultimaData(a)))[0] || null;
  }
  function riquadroEvidenza() {
    const c = campagnaInEvidenza();
    if (!c) return '';
    const r = regolamento(c.regolamentoId);
    const ss = sessioniDi(c.id);
    const ultima = ss[ss.length - 1];
    const img = immagineCopertina(c);
    const frase = fraseCampagna(c);
    return `<section class="gr-evidenza gr-cop-${esc(r?.scheda || 'base')}">
        <div class="gr-ev-fondo">${img ? `<img src="${img}" alt="">` : `<span class="gr-ev-emblema">${esc(sigla(c))}</span>`}</div>
        <div class="gr-ev-testo">
          <div class="gr-ev-occhiello">Campagna in evidenza</div>
          <h2>${esc(c.nome)}</h2>
          ${frase ? `<p class="gr-ev-frase">${esc(frase)}</p>` : ''}
          <div class="gr-ev-info">${esc(r ? r.nome : 'Regolamento mancante')} · <b>${ss.length}</b> sessioni${ultima ? ` · ultima: ${esc(titoloSessione(ultima))}, ${esc(fmtData(ultima.data))}` : ''}</div>
          <div class="barra-azioni"><a class="bottone primario" href="#/campagna/${c.id}/diario">Apri campagna →</a>
            <a class="bottone" href="#/campagna/${c.id}/prima">Prima della sessione</a><a class="bottone" href="#/campagna/${c.id}/combattimento">Combattimento</a></div>
        </div>
      </section>`;
  }
  function menuDellaCopertina(c) {
    if (menuCopertina !== c.id) return '';
    const img = immagineCopertina(c);
    return `<div class="gr-cop-menu" role="menu">
        <button data-azione="rinomina-campagna" data-id="${c.id}">✎ Rinomina e dettagli</button>
        <button data-azione="campagna-copertina" data-id="${c.id}">🖼 ${img ? 'Cambia la copertina' : 'Scegli una copertina'}</button>
        ${img ? `<button data-azione="campagna-copertina" data-adatta="1" data-id="${c.id}">✥ Adatta la copertina</button>` : ''}
        <div class="gr-cop-menu-titolo">Stato</div>
        ${STATI.map((st) => `<button data-azione="campagna-stato" data-id="${c.id}" data-stato="${esc(st)}"${c.stato === st ? ' class="scelto"' : ''}>${c.stato === st ? '✓' : '·'} ${esc(st === 'Conclusa' ? 'Conclusa (in archivio)' : st)}</button>`).join('')}
        <div class="gr-cop-menu-titolo"></div>
        <button class="pericolo" data-azione="elimina-campagna" data-id="${c.id}">🗑 Elimina la campagna</button>
      </div>`;
  }
  function vistaCampagne() {
    const opzReg = opzioni(S.regolamenti.map((r) => [r.id, r.nome]));
    const schede = ordinaCampagne(campagneVere()).map((c, n, tutte) => {
      const r = regolamento(c.regolamentoId);
      const ss = sessioniDi(c.id);
      const pp = personaggiDi(c.id);
      const ultima = ss[ss.length - 1];
      // Copertina del libro della campagna: l'immagine scelta o l'emblema del regolamento
      const copertina = immagineCopertina(c);
      const frase = fraseCampagna(c);
      return `<a class="scheda gr-copertina gr-cop-${esc(r?.scheda || 'base')}" href="#/campagna/${c.id}/diario" draggable="true" data-camp-trascina="${c.id}" title="Trascina per cambiare l'ordine">
        <span class="camp-sposta"><button class="btn-mini" data-azione="campagna-sposta" data-id="${c.id}" data-d="-1" title="Sposta prima"${n ? '' : ' disabled'}>◀</button><button class="btn-mini" data-azione="campagna-sposta" data-id="${c.id}" data-d="1" title="Sposta dopo"${n < tutte.length - 1 ? '' : ' disabled'}>▶</button></span>
        <div class="gr-cop-img">${copertina ? `<img src="${copertina}" alt="">` : `<span class="gr-cop-emblema">${esc(String(c.nome || '?').split(/\s+/).map((w) => w.match(/\p{L}/u)?.[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?')}</span>`}
          <span class="gr-cop-cambia">${copertina ? `<button class="btn-mini" data-azione="campagna-copertina" data-adatta="1" data-id="${c.id}" title="Ridimensiona e centra la copertina">✥</button>` : ''}<button class="btn-mini" data-azione="campagna-copertina" data-id="${c.id}" title="${copertina ? 'Cambia l\'immagine di copertina (Maiusc + clic: toglila)' : 'Scegli un\'immagine di copertina'}">🖼</button></span></div>
        <button class="btn-mini gr-cop-menu-tasto${menuCopertina === c.id ? ' acceso' : ''}" data-azione="campagna-menu" data-id="${c.id}" title="Altre azioni: rinomina, copertina, stato, elimina" aria-haspopup="menu">⋯</button>
        ${menuDellaCopertina(c)}
        <div class="scheda-titolo">${esc(c.nome)}</div>
        ${frase ? `<div class="gr-cop-frase">${esc(frase)}</div>` : ''}
        <div class="scheda-sotto">${esc(r ? r.nome : 'Regolamento mancante')} <span class="badge stato-${norm(c.stato).replace(/\s+/g, '-')}">${esc(c.stato)}</span></div>
        <div class="scheda-num"><b>${ss.length}</b> sessioni · <b>${pp.filter((p) => p.tipo === 'PG').length}</b> PG · <b>${pp.filter((p) => p.tipo === 'PNG').length}</b> PNG${pp.some((p) => p.tipo === 'Mostro') ? ` · <b>${pp.filter((p) => p.tipo === 'Mostro').length}</b> mostri` : ''}</div>
        ${ultima ? `<div class="scheda-sotto">Ultima: ${esc(titoloSessione(ultima))} · ${esc(fmtData(ultima.data))}</div>` : ''}
      </a>`;
    }).join('');
    return `<header class="intest"><h1>Campagne</h1><div class="intest-sotto">Bentornato, Master: il tuo archivio di avventure.</div></header>
      ${riquadroEvidenza()}
      <form class="riga-form" data-form="nuova-campagna" autocomplete="off">
        <input name="nome" placeholder="Nome della nuova campagna" required>
        <select name="regolamentoId" aria-label="Regolamento">${opzReg}</select>
        <button class="primario">Crea campagna</button>
      </form>
      ${campagneVere().length ? `<h2 class="gr-sezione">Archivio delle campagne</h2><div class="griglia">${schede}</div>` : '<p class="vuoto">Nessuna campagna ancora. Creane una qui sopra.</p>'}
      ${dichiarazioneFonti()}`;
  }
  // Da dove vengono le regole e con quale licenza (in home e in fondo a ogni pagina, come chiede la Open Game License)
  const LINK_OGL = '<a href="src/licenza-ogl.txt" target="_blank" rel="noopener">Open Game License 1.0a</a>';
  const LINK_CUP = '<a href="https://paizo.com/licenses/communityuse" target="_blank" rel="noopener">Community Use Policy</a>';
  const LINK_SRD = '<a href="https://dnd.wizards.com/resources/systems-reference-document" target="_blank" rel="noopener">SRD 5.1</a>';
  const LINK_CC = '<a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">CC BY 4.0</a>';
  function dichiarazioneFonti() {
    return `<section class="pannello fonti-dichiarazione"><h3>Da dove vengono le regole</h3>
      <ul>
        <li><b>Pathfinder 1ª edizione</b>: testi italiani di <a href="https://golarion.altervista.org/" target="_blank" rel="noopener">Golarion Insider</a>
          (© 2008-2025 Emanuele Liparesi e gli utenti della wiki); regole non ancora tradotte da Archives of Nethys e d20pfsrd, solo materiale ufficiale Paizo.
          Open Game Content sotto ${LINK_OGL}.</li>
        <li><b>Starfinder</b>: testi italiani di <a href="https://starfinder.altervista.org/" target="_blank" rel="noopener">Absalom Outsider</a>. Open Game Content sotto ${LINK_OGL}.</li>
        <li>Nomi, luoghi e divinità di Pathfinder e Starfinder sono di Paizo Inc., usati secondo la ${LINK_CUP}: l'app è gratuita e non è pubblicata, approvata o sostenuta da Paizo.</li>
        <li><b>D&D 5ª edizione</b>: materiale dal ${LINK_SRD} di Wizards of the Coast LLC, licenza ${LINK_CC}; descrizioni lette dal
          <a href="https://dungeonsanddragons.fandom.com/it/" target="_blank" rel="noopener">Dungeons & Dragons Wiki</a> (CC BY-SA 3.0) con il link alla pagina.</li>
      </ul>
      <p class="muto">Come: i dati di regola (classi, talenti, incantesimi, mostri…) sono stati raccolti dalle pagine dei wiki e riassunti; le descrizioni si leggono dalle pagine originali, sempre con il link.
        <a href="#/fonti">Tutti i crediti e le licenze →</a></p></section>`;
  }
  const PIEDE_LICENZE = () => `<footer class="piede-licenze">Contenuti di gioco: ${LINK_OGL} (Pathfinder, Starfinder) · marchi Paizo secondo la ${LINK_CUP}, app gratuita non approvata da Paizo ·
    D&D: ${LINK_SRD} di Wizards of the Coast, ${LINK_CC} · testi italiani di Golarion Insider, Absalom Outsider e Dungeons & Dragons Wiki · <a href="#/fonti">Crediti e licenze</a></footer>`;

  // Schede della campagna: quelle in c.schedeNascoste non compaiono nella barra (il loro contenuto resta, e i link le aprono lo stesso)
  const SCHEDE_FISSE = ['diario', 'dettagli'];
  const schedaNascosta = (c, k) => !SCHEDE_FISSE.includes(k) && Array.isArray(c.schedeNascoste) && c.schedeNascoste.includes(k);
  function schedeCampagna(c) {
    const r = regolamento(c.regolamentoId), navi = S.astronavi.filter((x) => x.campagnaId === c.id);
    return [['diario', 'Diario', 'Diario delle sessioni'], ['prima', 'Prima', 'Prima della sessione'], ['personaggi', 'Personaggi'], ['lore', `Lore${c.lore?.length ? ` (${c.lore.length})` : ''}`], ['combattimento', 'Combattimento'], ['scena', 'Scena', 'Scena: mappa e pedine per i giocatori'], ['missioni', `Missioni${mis.aperte(c).length ? ` (${mis.aperte(c).length})` : ''}`], ['calendario', 'Calendario'], ['relazioni', 'Relazioni'], ...(r?.scheda === 'sf' ? [['astronavi', `Astronavi${navi.length ? ` (${navi.length})` : ''}`]] : []), ['dettagli', 'Dettagli']];
  }
  const scegliSchede = (c) => `<section class="pannello camp-schede"><h3>Schede da mostrare</h3>
        <div class="riv-griglia">${schedeCampagna(c).filter(([k]) => !SCHEDE_FISSE.includes(k)).map(([k, t, tutto = t]) => `<label class="riv"><input type="checkbox" data-azione="campagna-scheda" data-id="${c.id}" data-k="${k}" ${schedaNascosta(c, k) ? '' : 'checked'}> ${tutto}</label>`).join('')}</div>
        <p class="muto">Togli la spunta a quelle che non usi: spariscono dalla barra in alto, ma quello che contengono resta. Diario e Dettagli ci sono sempre.</p></section>`;
  function vistaCampagna(id, scheda, sotto) {
    const c = campagna(id);
    if (!c) return nonTrovato();
    if (c.perGiocatore && !GIOCATORE) return vistaSchede();
    const r = regolamento(c.regolamentoId);
    const schede = schedeCampagna(c).filter(([k]) => !schedaNascosta(c, k) || k === scheda);
    let corpo = '';
    if (scheda === 'personaggi') corpo = schedaPersonaggi(c, sotto);
    else if (scheda === 'lore') corpo = schedaLore(c, sotto);
    else if (scheda === 'combattimento') corpo = pf1.vistaIncontro(c);
    else if (scheda === 'scena') corpo = pf1.vistaScena(c);
    else if (scheda === 'prima') corpo = prima.vista(c);
    else if (scheda === 'missioni') corpo = mis.vista(c);
    else if (scheda === 'calendario') corpo = cale.vista(c);
    else if (scheda === 'relazioni') corpo = rel.vista(c);
    else if (scheda === 'dettagli') corpo = schedaDettagli(c);
    else if (scheda === 'astronavi') corpo = schedaAstronavi(c);
    else corpo = schedaDiario(c);
    return `<div class="briciole"><a href="#/campagne">Campagne</a></div>
      <header class="intest${scheda && scheda !== 'diario' ? ' intest-compatta' : ''}"><h1><span data-titolo="campagna:${c.id}">${esc(c.nome)}</span> <button class="btn-rinomina" data-azione="rinomina-campagna" data-id="${c.id}" title="Cambia il nome della campagna">✏️</button> <button class="btn-rinomina" data-azione="campagna-sfondo-apri" data-id="${c.id}" title="Immagine di sfondo della campagna" aria-label="Immagine di sfondo della campagna">🌄</button> <button class="btn-cestino" data-azione="elimina-campagna" data-id="${c.id}" title="Elimina la campagna con sessioni e personaggi">🗑</button></h1>
        <div class="intest-sotto">${r ? `<a href="#/regolamento/${r.id}">${esc(r.nome)}</a>` : 'Regolamento mancante'} · <span class="badge stato-${norm(c.stato).replace(/\s+/g, '-')}">${esc(c.stato)}</span>${c.master ? ` · Master: ${esc(c.master)}` : ''}${c.dalVivo && !SCHERMO ? ` · <a href="#/campagna/${c.id}/dettagli" title="Campagna online: gestisci">🌐 ${esc(c.dalVivo.codice)}</a>` : ''}</div>
      </header>
      <nav class="schede">${schede.map(([k, t, tutto = t]) => `<a href="#/campagna/${c.id}/${k}" class="${(scheda || 'diario') === k ? 'attiva' : ''}" title="${tutto}">${t}</a>`).join('')}</nav>
      ${scheda !== 'dettagli' ? pannelloSfondo(c, 'campagna') : ''}
      ${corpo}`;
  }

  // Prima immagine allegata alla sessione (anteprima nel diario e apertura della pagina)
  const immagineApertura = (s) => {
    const x = (s.allegati || []).find((y) => y.tipo === 'immagine' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(y.mini || y.dati || ''));
    return x ? x.mini || x.dati : '';
  };
  // Sigillo di ceralacca delle sessioni chiuse (tutte tranne l'ultima), con la sigla e il colore della campagna
  const sigillo = (c) => `<span class="gr-sigillo gr-cop-${esc(regolamento(c?.regolamentoId)?.scheda || 'base')}" title="Sessione conclusa" aria-hidden="true"><b>${esc(sigla(c || {}))}</b></span>`;
  // Pagina che si gira tra una sessione e l'altra (avanti o indietro, secondo il numero)
  let sessioneVista = null;
  function giroPagina(s) {
    const prima = sessioneVista;
    sessioneVista = { id: s.id, n: Number(s.numero) || 0, camp: s.campagnaId };
    if (!prima || prima.id === s.id || prima.camp !== s.campagnaId) return '';
    return sessioneVista.n >= prima.n ? ' gr-gira-avanti' : ' gr-gira-indietro';
  }
  function schedaDiario(c) {
    const pers = personaggiDi(c.id);
    const ss = sessioniDi(c.id).reverse();
    const voci = ss.map((s, k) => {
      const testo = ripulisci(s.testo).replace(/\s+/g, ' ').trim();
      const chip = chipCitati(s.testo, pers, false);
      const img = immagineApertura(s);
      const citati = (chip.match(/class="chip/g) || []).length;
      return `<a class="voce-sessione${img ? ' con-immagine' : ''}" href="#/sessione/${s.id}">
        <button class="btn-cestino" data-azione="elimina-sessione" data-id="${s.id}" title="Elimina la sessione">🗑</button>
        <div class="voce-num">#${esc(s.numero)}</div>
        ${k ? sigillo(c) : ''}
        ${img ? `<div class="voce-img"><img src="${img}" alt="" loading="lazy"></div>` : ''}
        <div class="voce-corpo">
          <div class="voce-titolo">${esc(titoloSessione(s))}</div>
          <div class="voce-data">${esc(fmtData(s.data))}${s.allegati?.length ? ` · 📎 ${s.allegati.length}` : ''}</div>
          ${testo ? `<div class="voce-anteprima">${esc(testo.slice(0, 260))}${testo.length > 260 ? '…' : ''}</div>` : '<div class="voce-anteprima muto">Nessun testo ancora.</div>'}
          ${chip ? `<div class="chips">${chip}</div>` : ''}
          <div class="voce-icone">${citati ? `<span title="Personaggi citati">${window.Grafica?.svg('personaggi') || ''}${citati}</span>` : ''}${s.allegati?.length ? `<span title="Allegati">${window.Grafica?.svg('diario') || ''}${s.allegati.length}</span>` : ''}${testo ? `<span title="Parole">${window.Grafica?.svg('lore') || ''}${testo.split(' ').length} parole</span>` : ''}</div>
        </div>
      </a>`;
    }).join('');
    return `<div class="barra-azioni"><button class="primario" data-azione="nuova-sessione" data-campagna="${c.id}">+ Nuova sessione</button></div>
      ${ss.length ? `<div class="lista-sessioni gr-cronaca">${voci}</div>` : '<p class="vuoto">Il diario è vuoto. Crea la prima sessione.</p>'}`;
  }

  // Riga di un mostro della campagna: nome, voce del bestiario con le statistiche principali
  function rigaMostro(c, p, idx) {
    const m = pf1.mostroDi(p.mostro || p.nome, c);
    const sis = pf1.sistemaDi(c);
    const app = idx.get(p.id) || [];
    const dettagli = m ? [`GS ${m[1]}`, `${m[4] || ''} ${m[3] || ''}`.trim(), `CA ${m[8]}`, `PF ${m[11]}`].filter(Boolean).join(' · ') : '';
    const filtro = norm([p.nome, p.alias, p.mostro, m?.[3]].join(' '));
    return `<div class="riga-mostro" data-filtro="${esc(filtro)}">
      <a class="mostro-nome" href="#/personaggio/${p.id}">${p.immagine ? `<span class="ritratto ritratto-mini">${ritratto(p)}</span>` : '<span class="mostro-icona">👹</span>'}<b>${esc(p.nome)}</b>
        ${m && norm(m[0]) !== norm(p.nome) ? ` <small class="muto">(${esc(m[0])})</small>` : ''}</a>
      <span class="mostro-stat">${m ? esc(dettagli) : '<span class="muto">non nel bestiario: statistiche nelle note</span>'}</span>
      <span class="png-app">${app.length ? `${app.length} session${app.length === 1 ? 'e' : 'i'}` : '<span class="muto">mai citato</span>'}</span>
      <span class="mostro-azioni">
        ${m ? `<button class="btn-mini" data-azione="inc-info-mostro" data-nome="${esc(m[0])}" data-sistema="${esc(sis)}" title="Blocco statistiche dal wiki">i</button>` : ''}
        <input type="number" class="mini mostro-qta" min="1" max="30" value="1" aria-label="Quanti" title="Quanti nello scontro">
        <input class="mini mostro-pf" value="${esc(p.pfScontro ?? '')}" ${bind('personaggio', p.id, 'pfScontro')} placeholder="PF" aria-label="PF nello scontro" title="PF con cui entra nello scontro: un numero o dei dadi (es. 2d8+4, tirati per ciascuno). Vuoto = ${m ? `medi del bestiario (${esc(m[11])})` : 'da scrivere nel tracker'}">
        <button class="btn-piccolo" data-azione="mostro-scontro" data-id="${p.id}" title="Aggiunge il mostro al tracker di combattimento">⚔ Allo scontro</button>
        <button class="btn-cestino" data-azione="elimina-personaggio" data-id="${p.id}" title="Elimina il mostro">🗑</button>
      </span>
    </div>`;
  }

  // Carte dei PNG e dei mostri (src/grafica.css): ritratto, ruolo, statistiche; girandola, le note
  const cartaAttiva = () => { try { return localStorage.getItem('vista-carta') === '1'; } catch { return false; } };
  const vistaCarte = () => { try { return localStorage.getItem('vista-png') !== 'tabella'; } catch { return true; } };
  const SCHIERAMENTI = { alleato: '🤝 alleato', neutrale: '⚖ neutrale', nemico: '⚔ nemico' };
  const tastiVista = () => `<span class="gr-vista"><button class="btn-piccolo gr-carta-tasto${vistaCarte() ? ' acceso' : ''}" data-azione="png-vista" data-v="carte" title="Carte con il ritratto">🃏 Carte</button><button class="btn-piccolo gr-carta-tasto${vistaCarte() ? '' : ' acceso'}" data-azione="png-vista" data-v="tabella" title="Elenco a tabella">☰ Elenco</button></span>`;
  function cartaPersonaggio(c, p, idx, stat = '', tasti = '') {
    const app = idx.get(p.id) || [];
    const sch = SCHIERAMENTI[p.schieramento] ? p.schieramento : p.tipo === 'Mostro' ? 'nemico' : 'neutrale';
    const note = ripulisci(p.note || '').replace(/\s+/g, ' ').trim();
    const filtro = norm([p.nome, p.alias, p.ruolo, p.mostro].join(' '));
    return `<div class="gr-carta gr-${sch}" data-filtro="${esc(filtro)}">
      <div class="gr-carta-interno">
        <a class="gr-fronte" href="#/personaggio/${p.id}">
          <div class="gr-carta-img">${p.immagine ? ritratto(p) : `<span class="gr-iniziale">${esc(iniziali(p.nome))}</span>`}</div>
          <div class="gr-carta-nome">${esc(p.nome)}</div>
          <div class="gr-carta-ruolo">${esc(p.ruolo || p.alias || (p.tipo === 'Mostro' ? p.mostro || 'Mostro' : 'PNG'))}</div>
          <div class="gr-carta-stat">${stat}<span><b>${app.length}</b> session${app.length === 1 ? 'e' : 'i'}</span></div>
        </a>
        <div class="gr-retro"><h4>${esc(p.nome)}</h4>${note ? `${esc(note.slice(0, 700))}${note.length > 700 ? '…' : ''}` : '<span class="muto">Nessuna nota: scrivile nella sua scheda.</span>'}</div>
      </div>
      <div class="gr-carta-tasti"><button type="button" class="gr-schier" data-azione="png-schieramento" data-id="${p.id}" title="Cambia: alleato, neutrale, nemico">${SCHIERAMENTI[sch]}</button><button type="button" data-azione="carta-gira" title="Gira la carta: le note">↻ note</button>${tasti}</div>
    </div>`;
  }
  function cartaMostro(c, p, idx) {
    const m = pf1.mostroDi(p.mostro || p.nome, c);
    const stat = m ? [`<span>GS <b>${esc(m[1])}</b></span>`, `<span>CA <b>${esc(m[8])}</b></span>`, `<span>PF <b>${esc(m[11])}</b></span>`].join('') : '';
    return cartaPersonaggio(c, p, idx, stat, `<button type="button" data-azione="mostro-scontro" data-id="${p.id}" title="Aggiunge il mostro al tracker di combattimento">⚔ scontro</button>`);
  }
  function schedaPersonaggi(c, sotto) {
    const pers = personaggiDi(c.id);
    const idx = indiceApparizioni(c.id);
    const r = regolamento(c.regolamentoId) || REG_VUOTO;
    const pg = pers.filter((p) => p.tipo === 'PG').sort((a, b) => a.nome.localeCompare(b.nome));
    const png = pers.filter((p) => p.tipo !== 'PG' && p.tipo !== 'Mostro').sort((a, b) => a.nome.localeCompare(b.nome));
    const mostri = pers.filter((p) => p.tipo === 'Mostro').sort((a, b) => a.nome.localeCompare(b.nome));
    const fPronti = r.scheda === 'vsb' ? vpronti : pf1.sistemaDi(c) === 'pf1' ? ppronti : null; // «PNG pronti» (src/png-pronti.js, src/vsb-png.js)
    const pronti = !!fPronti && fPronti.quanti() > 0;
    const vista = ['pg', 'png', 'mostri', ...(pronti ? ['pronti'] : [])].includes(sotto) ? sotto : 'pg';
    const tabs = `<nav class="sotto-schede">${[['pg', '🛡 PG', pg.length], ['png', '🎭 PNG', png.length], ...(pronti ? [['pronti', '📚 PNG pronti', fPronti.quanti()]] : []), ['mostri', '👹 Mostri', mostri.length]].map(([k, t, nn]) => `<a href="#/campagna/${c.id}/personaggi/${k}" class="${vista === k ? 'attiva' : ''}">${t} <small>${nn}</small></a>`).join('')}</nav>`;
    if (vista === 'pronti') return tabs + fPronti.vista(c);
    if (vista === 'mostri') {
      const bestiario = pf1.bestiario(c);
      return `${tabs}
        <form class="riga-form" data-form="nuovo-personaggio" autocomplete="off">
          <input type="hidden" name="campagnaId" value="${c.id}"><input type="hidden" name="tipo" value="Mostro">
          <input name="nome" placeholder="${bestiario.length ? `Mostro dal bestiario (${bestiario.length}) o nome inventato` : 'Nome del mostro'}" list="bestiario-campagna" required>
          <input name="pf" class="mini campo-pf-nuovo" placeholder="PF" title="PF nello scontro (facoltativo): un numero o dei dadi, es. 2d8+4. Vuoto = medi del bestiario. Si cambiano quando vuoi">
          ${window.MostriDnd?.scelta(pf1.sistemaDi(c)) || ''}
          <button class="primario">Aggiungi mostro</button>
          ${pf1.sistemaDi(c) === 'pf1' ? `<button type="button" data-azione="mostro-personalizzato" data-campagna="${c.id}" title="Un mostro nuovo con le regole di Creazione Mostri: GS, tipo, taglia, DV, statistiche confrontate con le medie">🛠 Crea mostro personalizzato</button>` : ''}
        </form>
        ${bestiario.length ? `<datalist id="bestiario-campagna">${bestiario.map((m) => `<option value="${esc(m[0])}">${window.MostriDnd?.sotto(m) ? `${window.MostriDnd.sotto(m)} · ` : ''}GS ${esc(m[1])} · ${esc(m[3])}</option>`).join('')}</datalist>` : ''}
        <p class="muto pf-aiuto">I mostri ricorrenti della campagna (il drago della montagna, la banda di goblin…): con il nome di un mostro del bestiario prendono le sue statistiche; con un nome inventato puoi collegarli al bestiario dalla loro scheda.</p>
        ${mostri.length ? `<div class="barra-azioni"><input id="filtro-png" type="search" class="filtro" placeholder="Filtra mostri per nome o tipo…">${tastiVista()}</div>${vistaCarte() ? `<div class="gr-carte">${mostri.map((p) => cartaMostro(c, p, idx)).join('')}</div>` : `<div class="lista-mostri">${mostri.map((p) => rigaMostro(c, p, idx)).join('')}</div>`}` : '<p class="muto">Nessun mostro.</p>'}`;
    }
    const schedePG = pg.map((p) => {
      const riass = r.campi.slice(0, 3).map((k) => campoPg(p, r, k)).filter(Boolean).join(' · ');
      return `<a class="scheda" href="#/personaggio/${p.id}">
        <div class="scheda-titolo"><span class="ritratto ritratto-piccolo">${ritratto(p)}</span>${esc(p.nome)}<button class="btn-cestino" data-azione="elimina-personaggio" data-id="${p.id}" title="Elimina il personaggio">🗑</button></div>
        <div class="scheda-sotto">${esc(riass || 'Scheda da compilare')}</div>
        ${p.giocatore ? `<div class="scheda-sotto">Giocatore: ${esc(p.giocatore)}</div>` : ''}
        <div class="scheda-num">Citato in <b>${idx.get(p.id)?.length || 0}</b> sessioni</div>
      </a>`;
    }).join('');
    const righePNG = png.map((p) => {
      const app = idx.get(p.id) || [];
      const ultima = app[app.length - 1];
      const filtro = norm([p.nome, p.alias, p.ruolo].join(' '));
      return `<a class="riga-png" href="#/personaggio/${p.id}" data-filtro="${esc(filtro)}">
        <span class="png-nome">${p.immagine ? `<span class="ritratto ritratto-mini">${ritratto(p)}</span>` : ''}${esc(p.nome)}${p.alias ? ` <small>(${esc(p.alias)})</small>` : ''}</span>
        <span class="png-ruolo">${esc(p.ruolo || '')}</span>
        <span class="png-app">${app.length ? `${app.length} session${app.length === 1 ? 'e' : 'i'}` : '<span class="muto">mai citato</span>'}</span>
        <span class="png-ultima">${ultima ? esc(`#${ultima.s.numero} ${titoloSessione(ultima.s)}`) : ''}</span>
        <span><button class="btn-cestino" data-azione="elimina-personaggio" data-id="${p.id}" title="Elimina il PNG">🗑</button></span>
      </a>`;
    }).join('');
    const modulo = (tipo, testo, segnaposto) => `<form class="riga-form" data-form="nuovo-personaggio" autocomplete="off">
        <input type="hidden" name="campagnaId" value="${c.id}"><input type="hidden" name="tipo" value="${tipo}">
        <input name="nome" placeholder="${segnaposto}" required>
        ${tipo === 'PG' ? '' : '<input name="pf" class="mini campo-pf-nuovo" placeholder="PF" title="PF nello scontro (facoltativo): un numero o dei dadi, es. 4d8+8. Per un PNG veloce, senza compilare la scheda. Si cambiano quando vuoi">'}
        <button class="primario">${testo}</button>
      </form>`;
    if (vista === 'png') {
      return `${tabs}${modulo('PNG', 'Aggiungi PNG', 'Nome del PNG')}
        <div class="barra-azioni"><button data-azione="pg-importa" data-campagna="${c.id}" data-tipo="PNG" title="Carica il file di una scheda (fatta con il kit o salvata da un'altra campagna) come PNG">📥 Importa scheda</button>${pronti ? `<a class="bottone" href="#/campagna/${c.id}/personaggi/pronti" title="Cavalieri, ladri, sacerdoti, popolani… con la scheda già fatta">📚 PNG pronti</a>` : ''}</div>
        ${png.length ? `<div class="barra-azioni"><input id="filtro-png" type="search" class="filtro" placeholder="Filtra PNG per nome, alias o ruolo…">${tastiVista()}</div>
          ${vistaCarte() ? `<div class="gr-carte">${png.map((p) => cartaPersonaggio(c, p, idx)).join('')}</div>` : ''}<div class="tabella-png"${vistaCarte() ? ' hidden' : ''}><div class="riga-png testa"><span>Nome</span><span>Ruolo</span><span>Apparizioni</span><span>Ultima apparizione</span><span></span></div>${righePNG}</div>`
          : '<p class="muto">Nessun PNG. Puoi crearli qui o direttamente dal diario scrivendo <b>@</b>.</p>'}`;
    }
    return `${tabs}${modulo('PG', 'Aggiungi PG', 'Nome del personaggio giocante')}
      <div class="barra-azioni"><button data-azione="pg-importa" data-campagna="${c.id}" title="Carica il file della scheda compilata da un giocatore con il kit">📥 Importa la scheda di un giocatore</button></div>
      ${pg.length ? `<div class="griglia">${schedePG}</div>` : '<p class="muto">Nessun PG.</p>'}`;
  }

  // ================= Lore della campagna =================
  // Pagine di storia importate dai documenti del master (PDF, DOCX, DOC) o scritte qui.
  // L'HTML viene sempre ripulito: restano solo titoli, paragrafi, enfasi, elenchi, tabelle e immagini incorporate.
  const LORE_TAG = new Set(['H1', 'H2', 'H3', 'H4', 'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'IMG', 'HR', 'SUP', 'SUB', 'SPAN']);
  function pulisciLore(html) {
    const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
    const radice = doc.body.firstElementChild;
    const visita = (nodo) => {
      for (const el of [...nodo.children]) {
        visita(el);
        if (!LORE_TAG.has(el.tagName)) {
          // Tag non ammessi: script, stili e simili spariscono, gli altri lasciano il loro contenuto
          if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META|svg|SVG|MATH|TEMPLATE|FORM|INPUT|BUTTON|SELECT|TEXTAREA)$/.test(el.tagName)) el.remove();
          else el.replaceWith(...el.childNodes);
          continue;
        }
        // <span>: resta solo con carattere e grandezza scelti dalla barra (Scrittura), altrimenti lascia il suo contenuto
        if (el.tagName === 'SPAN') {
          const stile = window.Scrittura.stileAmmesso(el.getAttribute('style'));
          if (!stile) { el.replaceWith(...el.childNodes); continue; }
          for (const a of [...el.attributes]) el.removeAttribute(a.name);
          el.setAttribute('style', stile);
          continue;
        }
        for (const a of [...el.attributes]) {
          const ok = (el.tagName === 'IMG' && a.name === 'src' && /^data:image\/(png|jpe?g|gif|webp|bmp);base64,/i.test(a.value))
            || (el.tagName === 'IMG' && a.name === 'alt')
            || (/^T[DH]$/.test(el.tagName) && /^(colspan|rowspan)$/.test(a.name) && /^\d{1,2}$/.test(a.value));
          if (!ok) el.removeAttribute(a.name);
        }
        if (el.tagName === 'IMG' && !el.getAttribute('src')) el.remove();
      }
    };
    visita(radice);
    // Paragrafi vuoti lasciati dalla conversione
    for (const p of [...radice.querySelectorAll('p')]) if (!p.textContent.trim() && !p.querySelector('img')) p.remove();
    return radice.innerHTML;
  }
  const loreTestoBreve = (html, max = 160) => { const t = new DOMParser().parseFromString(html || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, max) + '…' : t; };
  // Divide un documento in capitoli: ai titoli principali (h1; se ce n'è al massimo uno, agli h2)
  function capitoliLore(html) {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const radice = doc.body.firstElementChild;
    const figli = [...radice.childNodes];
    const tag = radice.querySelectorAll(':scope > h1').length >= 2 ? 'H1' : radice.querySelectorAll(':scope > h2').length >= 2 ? 'H2' : '';
    if (!tag) return null;
    const pezzi = [];
    let corrente = null;
    for (const n of figli) {
      if (n.nodeType === 1 && n.tagName === tag) { corrente = { titolo: n.textContent.trim(), nodi: [] }; pezzi.push(corrente); continue; }
      if (!corrente) { corrente = { titolo: '', nodi: [] }; pezzi.push(corrente); }
      corrente.nodi.push(n);
    }
    const html2 = (nodi) => nodi.map((x) => (x.nodeType === 1 ? x.outerHTML : x.textContent)).join('');
    // Il testo prima del primo capitolo (es. titolo del documento) diventa l'introduzione, se non è vuoto
    // (i titoli senza testo, come il titolo generale del documento seguito subito dal capitolo 1, non diventano pagine vuote)
    return pezzi.map((p) => ({ titolo: p.titolo, html: html2(p.nodi) })).filter((p) => loreTestoBreve(p.html) || /<img/i.test(p.html));
  }
  let loreModifica = null; // id della pagina in modifica

  // Dati della scheda di un regolamento (pf1, dnd, sf, vsb) di un personaggio
  const datiSistema = (pid, sistema) => (['pf1', 'dnd', 'sf', 'vsb'].includes(sistema) ? personaggio(pid)?.[sistema] || null : null);

  // ---- Ordine dei blocchi della scheda personaggio (Dati, sezioni del regolamento, Note, Documenti) ----
  // Ogni personaggio ricorda il suo ordine (p.ordineBlocchi); i blocchi nuovi o non elencati restano vicini a dove sono di base.
  const SCHEDA_SISTEMA = '[data-pf1-scheda], [data-dnd-scheda], [data-sf-scheda], [data-vsb-scheda]';
  function blocchiScheda(radice) {
    const col = $('.colonna-scheda', radice);
    if (!col) return null;
    const sistema = $(SCHEDA_SISTEMA, col);
    // Nelle schede con calcoli i blocchi stanno tutti nello stesso contenitore (Dati in testa, Note e Documenti in fondo)
    const cont = sistema || col;
    if (sistema) {
      const sez = [...sistema.children].filter((x) => x.dataset.sez);
      const dati = $(':scope > [data-blocco="dati"]', col);
      if (dati) sistema.insertBefore(dati, sez[0] || null);
      for (const k of ['immagini', 'note', 'documenti']) { const b = $(`:scope > [data-blocco="${k}"]`, col); if (b) sistema.appendChild(b); }
    }
    const blocchi = [...cont.children].filter((x) => x.dataset.blocco || x.dataset.sez);
    for (const b of blocchi) if (!b.dataset.blocco) b.dataset.blocco = `sez:${b.dataset.sez}`;
    return { cont, blocchi, ancora: sistema ? null : $(':scope > .zona-pericolo', col) };
  }
  function ordineBlocchi(predefinito, salvato) {
    if (!Array.isArray(salvato) || !salvato.length) return predefinito;
    const out = salvato.filter((k) => predefinito.includes(k));
    predefinito.forEach((k, i) => {
      if (out.includes(k)) return;
      // Blocco non ancora ordinato: subito dopo quello che lo precede nell'ordine di base
      const prima = predefinito.slice(0, i).reverse().find((x) => out.includes(x));
      out.splice(prima ? out.indexOf(prima) + 1 : 0, 0, k);
    });
    return out;
  }
  function ordinaBlocchi(p, radice) {
    const b = blocchiScheda(radice);
    if (!b || b.blocchi.length < 2) return;
    const perK = new Map(b.blocchi.map((x) => [x.dataset.blocco, x]));
    const ordine = ordineBlocchi(b.blocchi.map((x) => x.dataset.blocco), p.ordineBlocchi);
    for (const k of ordine) b.cont.insertBefore(perK.get(k), b.ancora);
    ordine.forEach((k, i) => {
      const el = perK.get(k);
      const testa = $(':scope > summary', el) || $(':scope > .pannello-testa', el) || $(':scope > h3', el);
      if (!testa) return;
      const comandi = document.createElement('span');
      comandi.className = 'blocco-comandi';
      comandi.innerHTML = `<span class="blocco-maniglia" draggable="true" data-blocco-trascina="${esc(k)}" title="Trascina per spostare il blocco">⠿</span>
        <button class="btn-mini" data-azione="blocco-sposta" data-id="${p.id}" data-k="${esc(k)}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Sposta su">▲</button>
        <button class="btn-mini" data-azione="blocco-sposta" data-id="${p.id}" data-k="${esc(k)}" data-d="1" ${i === ordine.length - 1 ? 'disabled' : ''} title="Sposta giù">▼</button>
        ${i === 0 && p.ordineBlocchi?.length ? `<button class="btn-mini" data-azione="blocco-predefinito" data-id="${p.id}" title="Rimetti i blocchi nell'ordine di partenza">↺</button>` : ''}`;
      testa.appendChild(comandi);
    });
  }
  // ---- Barra dei salti: a destra un pulsante per ogni blocco della scheda, che porta subito a quella parte ----
  let osservaSalti = null;
  function barraSalti(radice) {
    document.getElementById('salti-scheda')?.remove();
    osservaSalti?.disconnect();
    osservaSalti = null;
    const b = blocchiScheda(radice);
    if (!b || b.blocchi.length < 3) { document.body.classList.remove('con-salti'); return; }
    // Titolo del blocco senza i comandi di spostamento (⠿ ▲ ▼) aggiunti nell'intestazione
    const titolo = (el) => {
      const h = $(':scope > summary h3', el) || $(':scope > summary', el) || $(':scope > .pannello-testa h3', el) || $(':scope > h3', el) || $('h2, h3', el);
      if (!h) return '';
      const c = h.cloneNode(true);
      c.querySelectorAll('.blocco-comandi, button, small').forEach((x) => x.remove());
      return c.textContent.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '').trim();
    };
    const voci = b.blocchi.map((el) => ({ k: el.dataset.blocco, cat: el.dataset.cat || '', t: titolo(el) || (el.dataset.blocco === 'dati' ? 'Dati' : el.dataset.blocco) }));
    const nav = document.createElement('nav');
    nav.id = 'salti-scheda';
    nav.setAttribute('aria-label', 'Vai a una parte della scheda');
    // Aperto di base sugli schermi larghi; poi si ricorda la scelta
    let aperta = window.innerWidth >= 1300;
    try { const v = localStorage.getItem('salti-aperti'); if (v !== null) aperta = v === '1'; } catch { /* niente */ }
    if (aperta) nav.classList.add('aperta');
    document.body.classList.toggle('salti-aperti', aperta);
    const pid = location.hash.slice(1).split('?')[0].split('/').filter(Boolean)[1] || '';
    // Un gruppo aperto alla volta, e si ricorda quale
    const gruppi = window.IndiceScheda.raggruppa(voci);
    let scelto = null;
    try { scelto = localStorage.getItem('salti-gruppo'); } catch { /* niente */ }
    if (scelto !== '' && !gruppi.some((x) => x.g === scelto)) scelto = gruppi[0]?.g;
    nav.innerHTML = `<button class="salti-apri" data-azione="salti-apri" title="Mostra o nascondi l'indice della scheda">☰</button>
      <div class="salti-elenco">${gruppi.map((gr) => `<details class="salti-gruppo" name="salti-gruppo" data-gruppo="${gr.g}"${gr.g === scelto ? ' open' : ''}><summary>${esc(gr.nome)} <small>${gr.voci.length}</small></summary>${gr.voci.map((v, i) => `<div class="salto-riga" data-blocco="${esc(v.k)}">
          <button class="salto" data-azione="salta-blocco" data-vai="${esc(v.k)}" draggable="true" data-blocco-trascina="${esc(v.k)}" title="${esc(v.t)} — clic per andarci, trascina per spostarla">${esc(v.t)}</button>
          <span class="salto-sposta"><button class="btn-mini" data-azione="blocco-sposta" data-indice data-id="${esc(pid)}" data-k="${esc(v.k)}" data-prima="${esc(gr.voci[i - 1]?.k || '')}" ${i === 0 ? 'disabled' : ''} title="Sposta su">▲</button><button class="btn-mini" data-azione="blocco-sposta" data-indice data-id="${esc(pid)}" data-k="${esc(v.k)}" data-dopo="${esc(gr.voci[i + 1]?.k || '')}" ${i === gr.voci.length - 1 ? 'disabled' : ''} title="Sposta giù">▼</button></span></div>`).join('')}</details>`).join('')}
        <button class="salto salto-su" data-azione="salta-blocco" data-vai="" title="Torna in cima">▲ In cima</button></div>`;
    for (const x of nav.querySelectorAll('.salti-gruppo > summary')) x.addEventListener('click', () => { const g = x.parentElement; try { localStorage.setItem('salti-gruppo', g.open ? '' : g.dataset.gruppo); } catch { /* niente */ } });
    document.body.appendChild(nav);
    document.body.classList.add('con-salti');
    // La voce della parte che si sta leggendo resta evidenziata. Si osserva dentro #contenuto (che scorre):
    // niente letture di misure qui, che costringerebbero il browser a impaginare subito tutta la scheda.
    osservaSalti = new IntersectionObserver((entrate) => {
      for (const e of entrate) {
        if (!e.isIntersecting) continue;
        nav.querySelectorAll('.attuale').forEach((x) => x.classList.remove('attuale'));
        const voce = nav.querySelector(`.salto[data-vai="${CSS.escape(e.target.dataset.blocco)}"]`);
        voce?.classList.add('attuale');
        voce?.closest('.salti-gruppo')?.classList.add('attuale'); // anche col gruppo chiuso si vede dove si è
      }
    }, { root: $('#contenuto'), rootMargin: '-10% 0px -80% 0px' });
    b.blocchi.forEach((el) => osservaSalti.observe(el));
  }
  // Ordine attuale (dalla pagina) con un blocco spostato in una nuova posizione
  function spostaBlocco(p, k, verso, scorri = true) {
    const b = blocchiScheda($('#contenuto'));
    if (!b) return;
    const ordine = b.blocchi.map((x) => x.dataset.blocco);
    const da = ordine.indexOf(k);
    if (da < 0) return;
    ordine.splice(da, 1);
    const a = verso.dopo ? ordine.indexOf(verso.dopo) + 1 : typeof verso === 'number' ? Math.max(0, Math.min(ordine.length, da + verso)) : Math.max(0, ordine.indexOf(verso.prima) >= 0 ? ordine.indexOf(verso.prima) : ordine.length);
    ordine.splice(a, 0, k);
    p.ordineBlocchi = ordine;
    p.modificato = Date.now();
    salva();
    render();
    // Il blocco spostato resta sotto gli occhi (non se lo si sposta dall'indice)
    if (scorri) setTimeout(() => $(`[data-blocco="${CSS.escape(k)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
  }

  // Raccolte di pagine: la Lore di una campagna ("campagna:ID") o i documenti di un personaggio ("personaggio:ID")
  const docAperto = {}; // personaggio -> pagina aperta (la Lore usa l'indirizzo della pagina)
  function raccolta(chiave) {
    const [tipo, id] = String(chiave).split(':');
    if (tipo === 'campagna') {
      const c = campagna(id);
      if (!c) return null;
      return { lista: (c.lore = c.lore || []), nome: 'lore', link: (pid) => `href="#/campagna/${id}/lore/${pid}"`, vai: (pid) => { location.hash = `#/campagna/${id}/lore${pid ? `/${pid}` : ''}`; render(); } };
    }
    const p = personaggio(id);
    if (!p) return null;
    return { lista: (p.documenti = p.documenti || []), nome: 'documenti', link: (pid) => `href="#" data-azione="racc-apri" data-racc="${esc(chiave)}" data-id="${pid}"`, vai: (pid) => { docAperto[id] = pid || ''; render(); setTimeout(() => $('.doc-pg .lore-colonna')?.scrollIntoView({ block: 'nearest' }), 30); } };
  }

  function schedaLore(c, paginaId) {
    return libroPagine(`campagna:${c.id}`, paginaId, `<div class="lore-vuota"><div class="lore-vuota-icona">📜</div>
        <h2>La lore della campagna è ancora da scrivere</h2>
        <p>Importa i documenti che hai già scritto — <b>PDF</b>, <b>Word (.docx)</b> o <b>.doc</b> — e diventano pagine di storia leggibili qui, con lo stile del programma.<br>
        Un documento con più capitoli si può dividere in una pagina per capitolo.</p></div>`);
  }

  // Libro di pagine (Lore o documenti del personaggio): indice, lettura con il tema, modifica, capitoli
  function libroPagine(chiave, paginaId, vuoto) {
    const rc = raccolta(chiave);
    const pagine = rc.lista;
    const attiva = pagine.find((x) => x.id === paginaId) || pagine[0];
    const R = `data-racc="${esc(chiave)}"`;
    const indice = pagine.map((x, i) => `<a class="lore-voce${x === attiva ? ' attiva' : ''}" ${rc.link(x.id)}>
        <span class="lore-num">${i + 1}</span><span class="lore-voce-titolo">${esc(x.titolo || 'Senza titolo')}</span>
        ${x.formato ? `<small class="lore-formato">${esc(x.formato.toUpperCase())}</small>` : ''}</a>`).join('');
    const barra = `<div class="barra-azioni">
        <button class="primario" data-azione="lore-importa" ${R} title="Scegli uno o più file PDF, DOCX o DOC: diventano pagine leggibili qui">📥 Importa documenti (PDF, Word)</button>
        <button data-azione="lore-nuova" ${R}>✒️ Nuova pagina vuota</button>
      </div>`;
    if (!pagine.length) return `${barra}${vuoto}`;
    const inModifica = loreModifica === attiva.id;
    const capitoli = !inModifica ? capitoliLore(attiva.html) : null;
    const pagina = inModifica
      ? `<div class="lore-pagina lore-in-modifica">
          <input class="lore-titolo-in" id="lore-titolo" value="${esc(attiva.titolo || '')}" placeholder="Titolo della pagina">
          <div class="lore-strumenti">
            <button data-cmd="formatBlock" data-val="H1" title="Titolo">T1</button><button data-cmd="formatBlock" data-val="H2" title="Sottotitolo">T2</button><button data-cmd="formatBlock" data-val="H3" title="Titoletto">T3</button><button data-cmd="formatBlock" data-val="P" title="Paragrafo normale">¶</button>
            <button data-cmd="bold" title="Grassetto"><b>G</b></button><button data-cmd="italic" title="Corsivo"><i>C</i></button><button data-cmd="underline" title="Sottolineato"><u>S</u></button>
            <button data-cmd="insertUnorderedList" title="Elenco puntato">• Elenco</button><button data-cmd="formatBlock" data-val="BLOCKQUOTE" title="Citazione">❝</button>
            <select data-lore-pezzo="car" title="Carattere del testo selezionato"><option value="">Carattere…</option>${window.Scrittura.CARATTERI.map((c) => `<option value="${esc(c[0])}">${esc(c[0])}</option>`).join('')}</select>
            <select data-lore-pezzo="dim" title="Grandezza del testo selezionato"><option value="">Grandezza…</option>${window.Scrittura.DIM_PEZZI.map((d) => `<option value="${d[0]}">${d[1]}</option>`).join('')}</select>
          </div>
          <div class="lore-testo" id="lore-testo" contenteditable="true">${pulisciLore(attiva.html) || '<p></p>'}</div>
          <div class="pf-piede"><button class="primario" data-azione="lore-salva" ${R} data-id="${attiva.id}">💾 Salva la pagina</button>
            <button data-azione="lore-annulla">Annulla</button></div>
        </div>`
      : `<article class="lore-pagina">
          <header class="lore-testata">
            <h1 class="lore-titolo">${esc(attiva.titolo || 'Senza titolo')}</h1>
            ${attiva.fonte ? `<div class="lore-fonte">da «${esc(attiva.fonte)}»${attiva.creata ? ` · ${esc(fmtData(new Date(attiva.creata).toISOString().slice(0, 10)))}` : ''}</div>` : ''}
            <div class="lore-ornamento" aria-hidden="true">❦</div>
          </header>
          <div class="lore-testo">${pulisciLore(attiva.html) || '<p class="muto">Pagina vuota: premi «Modifica» per scrivere.</p>'}</div>
        </article>`;
    const i = pagine.indexOf(attiva);
    const azioni = inModifica ? '' : `<div class="lore-azioni">
        <button data-azione="lore-modifica" data-id="${attiva.id}">✏️ Modifica</button>
        ${capitoli && capitoli.length > 1 ? `<button data-azione="lore-dividi" ${R} data-id="${attiva.id}" title="Crea una pagina per ogni capitolo del documento">✂️ Dividi in ${capitoli.length} pagine</button>` : ''}
        <button data-azione="lore-sposta" ${R} data-id="${attiva.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Sposta prima">↑</button>
        <button data-azione="lore-sposta" ${R} data-id="${attiva.id}" data-d="1" ${i === pagine.length - 1 ? 'disabled' : ''} title="Sposta dopo">↓</button>
        <button class="btn-cestino" data-azione="lore-elimina" ${R} data-id="${attiva.id}" title="Elimina la pagina">🗑</button>
      </div>`;
    const nav = inModifica ? '' : `<div class="lore-sfoglia">
        ${pagine[i - 1] ? `<a ${rc.link(pagine[i - 1].id)}>← ${esc(pagine[i - 1].titolo || 'Pagina precedente')}</a>` : '<span></span>'}
        <span class="muto">Pagina ${i + 1} di ${pagine.length}</span>
        ${pagine[i + 1] ? `<a ${rc.link(pagine[i + 1].id)}>${esc(pagine[i + 1].titolo || 'Pagina successiva')} →</a>` : '<span></span>'}
      </div>`;
    return `${barra}
      <div class="lore-layout">
        <nav class="lore-indice"><h3>Indice</h3>${indice}</nav>
        <div class="lore-colonna">${azioni}${pagina}${nav}</div>
      </div>`;
  }

  // Immagine di sfondo della campagna: dietro tutte le sue pagine (diario, schede, sessioni, personaggi…), con un velo del
  // colore del tema per leggere bene. c.sfondo (data URL), c.sfondoVelo (0–90 %), c.sfondoPosto ('top' | 'center' | 'bottom')
  const immagineSfondo = (c) => (/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(c?.sfondo || '') ? c.sfondo : '');
  const veloSfondo = (c) => { const v = Number(c?.sfondoVelo ?? 65); return Number.isFinite(v) ? Math.min(90, Math.max(0, v)) : 65; };
  const POSTI_SFONDO = [['top', 'In alto'], ['center', 'Al centro'], ['bottom', 'In basso']];
  function disegnaSfondo(c) {
    let el = document.getElementById('sfondo-campagna');
    const img = immagineSfondo(c);
    document.body.classList.toggle('con-sfondo-campagna', !!img);
    if (!img) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'sfondo-campagna'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'; document.body.prepend(el); }
    if (el.immagine !== img) { el.immagine = img; el.style.backgroundImage = `url("${img}")`; }
    el.style.backgroundPosition = `center ${POSTI_SFONDO.some(([k]) => k === c.sfondoPosto) ? c.sfondoPosto : 'center'}`;
    el.firstChild.style.opacity = veloSfondo(c) / 100;
  }
  let sfondoAperto = ''; // campagna o personaggio con le regolazioni aperte sotto il titolo
  // Lo stesso vale per la scheda di un personaggio (data-di="personaggio"): senza uno sfondo suo si vede quello della campagna
  const conSfondo = (el, id = el.dataset.id) => (el.dataset.di === 'personaggio' ? personaggio(id) : campagna(id));
  const pannelloSfondo = (x, di) => (sfondoAperto === x.id ? `<section class="pannello camp-sfondo-regola"><div class="camp-sfondo-testa"><h3>Immagine di sfondo</h3><button class="btn-x" data-azione="campagna-sfondo-apri" data-id="${x.id}" data-di="${di}" title="Chiudi">×</button></div>${regolaSfondo(x, di)}</section>` : '');
  function regolaSfondo(c, di = 'campagna') {
    const a = `data-id="${c.id}" data-di="${di}"`;
    if (!immagineSfondo(c)) return `<div class="camp-sfondo"><button data-azione="campagna-sfondo" ${a}>🌄 Scegli l'immagine di sfondo</button><span class="muto">Compare dietro ${di === 'personaggio' ? 'questa scheda' : 'tutte le pagine di questa campagna'}.</span></div>`;
    return `<div class="camp-sfondo"><button data-azione="campagna-sfondo" ${a}>🌄 Cambia immagine</button>
      <label>Velo <input type="range" min="0" max="90" step="5" value="${veloSfondo(c)}" data-sfondo-velo="${c.id}" data-di="${di}" title="Più velo: si legge meglio. Meno velo: si vede di più l'immagine"></label>
      <label>Inquadratura <select data-sfondo-posto="${c.id}" data-di="${di}">${opzioni(POSTI_SFONDO, c.sfondoPosto || 'center')}</select></label>
      <button class="pericolo" data-azione="campagna-sfondo-x" ${a}>Togli lo sfondo</button></div>`;
  }
  function schedaDettagli(c) {
    const b = (campo, extra) => bind('campagna', c.id, campo, extra);
    const ss = sessioniDi(c.id);
    return `${sezioneCampagnaOnline(c)}<div class="modulo">
        <label>Nome<input id="nome-campagna" value="${esc(c.nome)}" ${b('nome', 'data-ridisegna')}></label>
        <label>Regolamento<select ${b('regolamentoId', 'data-ridisegna')}>${opzioni(S.regolamenti.map((r) => [r.id, r.nome]), c.regolamentoId)}</select></label>
        <label>Master<input value="${esc(c.master || '')}" ${b('master')}></label>
        <label>Stato<select ${b('stato', 'data-ridisegna')}>${opzioni(STATI.map((s) => [s, s]), c.stato)}</select></label>
        <label class="largo">Frase di copertina <small class="muto">— una riga che compare sulla copertina della campagna (vuota: l'inizio della descrizione)</small><input maxlength="160" value="${esc(c.motto || '')}" ${b('motto')}></label>
        <label class="largo">Descrizione, ambientazione, appunti<textarea rows="10" ${b('descrizione')}>${esc(c.descrizione || '')}</textarea></label>
      </div>
      ${scegliSchede(c)}
      <section class="pannello"><h3>Immagine di sfondo</h3>${regolaSfondo(c)}</section>
      <p class="muto">Cambiando regolamento i valori già inseriti nelle schede restano, ma compaiono solo i campi con lo stesso nome.</p>
      <div class="zona-pericolo"><button class="pericolo" data-azione="elimina-campagna" data-id="${c.id}">Elimina campagna</button>
        <span class="muto">Elimina anche ${ss.length} sessioni e ${personaggiDi(c.id).length} personaggi.</span></div>`;
  }

  function vistaSessione(id, modifica, evidenziato) {
    const s = sessione(id);
    if (!s) return nonTrovato();
    const c = campagna(s.campagnaId);
    const pers = personaggiDi(s.campagnaId);
    const ss = sessioniDi(s.campagnaId);
    const i = ss.indexOf(s);
    const prec = ss[i - 1];
    const succ = ss[i + 1];
    const briciole = `<div class="briciole"><a href="#/campagne">Campagne</a> › <a href="#/campagna/${c.id}/diario">${esc(c.nome)}</a></div>`;
    if (modifica) {
      const b = (campo, extra) => bind('sessione', s.id, campo, extra);
      return `${briciole}
        <div class="riga-campi">
          <label class="stretto">N°<input type="number" value="${esc(s.numero)}" ${b('numero', 'data-tipo="numero"')}></label>
          <label class="stretto">Data<input type="date" value="${esc(s.data || '')}" ${b('data')}></label>
          <label class="largo">Titolo<input value="${esc(s.titolo || '')}" placeholder="Sessione ${esc(s.numero)}" ${b('titolo')}></label>
        </div>
        ${window.Scrittura.barra('testo-sessione')}
        <textarea id="testo-sessione" class="editor" ${b('testo')} placeholder="Racconta cosa è successo…  Scrivi @ per citare un PNG (o crearne uno nuovo).">${esc(s.testo || '')}</textarea>
        <div class="aiuto">Scrivi <kbd>@</kbd> per citare un personaggio: compare la lista dei PNG, oppure puoi crearne uno nuovo. I nomi e gli alias dei PNG esistenti vengono riconosciuti anche senza @. Formattazione: **grassetto**, *corsivo*; carattere e grandezza di un pezzo di testo con la barra sopra il riquadro (scrive [car=…]…[/car] e [dim=…]…[/dim]).</div>
        <div class="riconosciuti"><span class="muto">Personaggi riconosciuti:</span> <span id="png-riconosciuti">${chipCitati(s.testo, pers) || '<span class="muto">nessuno</span>'}</span></div>
        ${allegati.sezione(s, true)}
        <div class="barra-azioni">
          <a class="bottone primario" href="#/sessione/${s.id}">Fine</a>
          <button class="pericolo" data-azione="elimina-sessione" data-id="${s.id}">Elimina sessione</button>
        </div>`;
    }
    const chip = chipCitati(s.testo, pers);
    const ignote = citazioniIgnote(s.testo, pers);
    const gira = giroPagina(s);
    return `${briciole}
      <div class="gr-pagina-libro${gira}">
      <header class="intest">${succ ? sigillo(c) : ''}<h1><span class="muto">#${esc(s.numero)}</span> ${esc(titoloSessione(s))}</h1>
        <div class="intest-sotto gr-data-calligrafica">${esc(fmtData(s.data))}</div></header>
      ${immagineApertura(s) ? `<div class="gr-apertura"><img src="${(s.allegati.find((y) => y.tipo === 'immagine' && /^data:image\//.test(y.dati || '')) || {}).dati || immagineApertura(s)}" alt=""></div>` : ''}
      <div class="barra-azioni"><a class="bottone primario" href="#/sessione/${s.id}/modifica">Modifica</a>
        <button class="pericolo" data-azione="elimina-sessione" data-id="${s.id}">Elimina sessione</button></div>
      <div class="layout-sessione">
        <article class="testo-sessione">${s.testo ? renderTesto(s.testo, pers, evidenziato, c.id) : '<span class="muto">Nessun testo. Clicca Modifica per scrivere il resoconto.</span>'}</article>
        <aside class="pannello">
          <h3>In questa sessione</h3>
          <div class="chips colonna">${chip || '<span class="muto">Nessun personaggio citato.</span>'}</div>
          ${ignote.length ? `<h3>Citati ma non creati</h3><div class="chips colonna">${ignote.map((n) => `<button class="chip chip-ignoto" data-azione="crea-png-da-citazione" data-campagna="${c.id}" data-nome="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}
        </aside>
      </div>
      ${allegati.sezione(s, false)}
      <nav class="prec-succ">
        ${prec ? `<a href="#/sessione/${prec.id}">← #${esc(prec.numero)} ${esc(titoloSessione(prec))}</a>` : '<span></span>'}
        ${succ ? `<a href="#/sessione/${succ.id}">#${esc(succ.numero)} ${esc(titoloSessione(succ))} →</a>` : '<span></span>'}
      </nav>
      </div>`;
  }

  function testoMod(r, v) {
    if (v === '' || v == null || isNaN(Number(v))) return '';
    v = Number(v);
    if (r.modalita === 'd20') return segno(Math.floor((v - 10) / 2));
    if (r.modalita === 'percentuale') return `½ ${Math.floor(v / 2)} · ⅕ ${Math.floor(v / 5)}`;
    return '';
  }

  // Ritratto del personaggio: immagine salvata (piccola, dentro i dati) o iniziali come segnaposto
  const iniziali = (nome) => String(nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
  const ritratto = (p) => (p.immagine && /^data:image\/(jpeg|png|webp);base64,/.test(p.immagine)
    ? `<img src="${p.immagine}" alt="">`
    : `<span class="ritratto-iniziali">${esc(iniziali(p.nome))}</span>`);
  // Riduce l'immagine scelta (lato lungo 256 px, JPEG) per non appesantire il file dei dati
  // Fa scegliere un'immagine dal computer e la restituisce ridotta (lato lungo al massimo "lato" pixel); null se annullato
  const scegliImmagine = (lato = 256) => new Promise((ok, ko) => {
    const scelta = document.createElement('input');
    scelta.type = 'file';
    scelta.accept = 'image/png,image/jpeg,image/webp,image/gif';
    scelta.addEventListener('change', () => {
      const file = scelta.files?.[0];
      if (!file) { ok(null); return; }
      if (file.size > 30 * 1024 * 1024) { ko(new Error('Immagine troppo grande (massimo 30 MB)')); return; }
      riduciImmagine(file, lato).then(ok, ko);
    });
    scelta.click();
  });
  // Tablet e browser: backup scelto tra i file del dispositivo (zip del PC, o JSON); null se annullato
  const scegliBackup = () => new Promise((ok, ko) => {
    const scelta = document.createElement('input');
    scelta.type = 'file';
    scelta.accept = '.zip,.json,application/zip,application/json';
    scelta.addEventListener('change', () => { const f = scelta.files?.[0]; if (f) window.Backup.leggi(window.Backup.daBlob(f)).then(ok, ko); else ok(null); });
    scelta.click();
  });
  function riduciImmagine(file, lato = 256) {
    return new Promise((ok, ko) => {
      const lettore = new FileReader();
      lettore.onerror = () => ko(new Error('Impossibile leggere il file'));
      lettore.onload = () => {
        const img = new Image();
        img.onerror = () => ko(new Error('Il file non è un\'immagine valida'));
        img.onload = () => {
          const s = Math.min(1, lato / Math.max(img.width, img.height));
          const tela = document.createElement('canvas');
          tela.width = Math.max(1, Math.round(img.width * s));
          tela.height = Math.max(1, Math.round(img.height * s));
          const g = tela.getContext('2d');
          g.fillStyle = '#ffffff';
          g.fillRect(0, 0, tela.width, tela.height);
          g.drawImage(img, 0, 0, tela.width, tela.height);
          ok(tela.toDataURL('image/jpeg', 0.85));
        };
        img.src = lettore.result;
      };
      lettore.readAsDataURL(file);
    });
  }

  // Ritratto: l'immagine scelta si adatta da sola al cerchio (riempie il riquadro, privilegiando la parte alta dove di
  // solito c'è il viso); un'anteprima permette di spostarla e ingrandirla prima di confermare. Risultato: JPEG quadrato.
  function caricaImmagineFile(file) {
    return new Promise((ok, ko) => {
      const lettore = new FileReader();
      lettore.onerror = () => ko(new Error('Impossibile leggere il file'));
      lettore.onload = () => {
        const img = new Image();
        img.onerror = () => ko(new Error('Il file non è un\'immagine valida'));
        img.onload = () => ok(img);
        img.src = lettore.result;
      };
      lettore.readAsDataURL(file);
    });
  }
  // Con { larg, alt } diventa un ritaglio rettangolare (copertine delle campagne), senza cerchio
  function regolaRitratto(img, lato = 320, { larg = 0, alt = 0, titolo = 'Adatta l\'immagine' } = {}) {
    return new Promise((fine) => {
      const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
      const rett = larg > 0 && alt > 0;
      const VW = rett ? Math.min(420, Math.round(window.innerWidth * 0.8)) : 260; // anteprima in pixel
      const VH = rett ? Math.round(VW * alt / larg) : 260;
      const base = Math.max(VW / W, VH / H); // scala minima: l'immagine copre tutta l'anteprima
      // Posizione automatica: centrata in orizzontale; in verticale, per le immagini alte, verso l'alto (testa)
      const st = { zoom: 1, x: 0, y: 0 };
      const misura = () => ({ w: W * base * st.zoom, h: H * base * st.zoom });
      const limita = () => { const m = misura(); st.x = Math.min(0, Math.max(VW - m.w, st.x)); st.y = Math.min(0, Math.max(VH - m.h, st.y)); };
      const automatico = () => {
        st.zoom = 1;
        const m = misura();
        st.x = (VW - m.w) / 2;
        st.y = rett ? (VH - m.h) / 2 : m.h > VH * 1.05 ? -Math.min(m.h - VH, m.h * 0.06) : (VH - m.h) / 2;
        limita();
      };
      automatico();
      const fondo = document.createElement('div');
      fondo.className = 'rit-fondo';
      fondo.innerHTML = `<div class="rit-finestra${rett ? ' rit-largo' : ''}" role="dialog" aria-label="${esc(titolo)}">
          <h3>${esc(titolo)}</h3>
          <div class="rit-anteprima${rett ? ' rit-rettangolo' : ''}" style="width:${VW}px;height:${VH}px"><img alt="" draggable="false">${rett ? '' : '<div class="rit-cerchio"></div>'}</div>
          <label class="rit-zoom">🔍 <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Ingrandimento"></label>
          <p class="muto rit-aiuto">Trascina l'immagine per spostarla; usa la barra (o la rotellina) per ingrandire. ${rett ? 'Conta quello che si vede nel riquadro.' : 'Conta quello che sta nel cerchio.'}</p>
          <div class="rit-comandi"><button type="button" data-rit="auto">↺ Adatta di nuovo</button><span></span>
            <button type="button" data-rit="annulla">Annulla</button><button type="button" class="primario" data-rit="usa">Usa questa immagine</button></div>
        </div>`;
      document.body.appendChild(fondo);
      const vista = fondo.querySelector('.rit-anteprima');
      const immagine = vista.querySelector('img');
      immagine.src = img.src;
      const barra = fondo.querySelector('input[type=range]');
      const disegna = () => { const m = misura(); Object.assign(immagine.style, { width: `${m.w}px`, height: `${m.h}px`, transform: `translate(${st.x}px, ${st.y}px)` }); barra.value = st.zoom; };
      // Ingrandisce mantenendo fermo il punto (cx, cy) dell'anteprima
      const ingrandisci = (z, cx = VW / 2, cy = VH / 2) => {
        const prima = misura();
        const px = (cx - st.x) / prima.w, py = (cy - st.y) / prima.h;
        st.zoom = Math.min(4, Math.max(1, z));
        const dopo = misura();
        st.x = cx - px * dopo.w; st.y = cy - py * dopo.h;
        limita(); disegna();
      };
      disegna();
      let presa = null;
      vista.addEventListener('pointerdown', (e) => { presa = { x: e.clientX - st.x, y: e.clientY - st.y }; vista.setPointerCapture(e.pointerId); e.preventDefault(); });
      vista.addEventListener('pointermove', (e) => { if (!presa) return; st.x = e.clientX - presa.x; st.y = e.clientY - presa.y; limita(); disegna(); });
      vista.addEventListener('pointerup', () => { presa = null; });
      vista.addEventListener('pointercancel', () => { presa = null; });
      vista.addEventListener('wheel', (e) => { e.preventDefault(); const r = vista.getBoundingClientRect(); ingrandisci(st.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      barra.addEventListener('input', () => ingrandisci(Number(barra.value)));
      const chiudi = (valore) => { document.removeEventListener('keydown', tasti); fondo.remove(); fine(valore); };
      const tasti = (e) => { if (e.key === 'Escape') chiudi(null); if (e.key === 'Enter') usa(); };
      const usa = () => {
        // Ritaglio: la parte visibile nell'anteprima, riportata alle misure originali
        const k = 1 / (base * st.zoom);
        const tela = document.createElement('canvas');
        const OW = rett ? larg : lato, OH = rett ? alt : lato;
        tela.width = OW; tela.height = OH;
        const g = tela.getContext('2d');
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, OW, OH);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, -st.x * k, -st.y * k, VW * k, VH * k, 0, 0, OW, OH);
        chiudi(tela.toDataURL('image/jpeg', 0.88));
      };
      document.addEventListener('keydown', tasti);
      fondo.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rit]');
        if (e.target === fondo) chiudi(null);
        if (!b) return;
        e.stopPropagation();
        if (b.dataset.rit === 'auto') { automatico(); disegna(); }
        if (b.dataset.rit === 'annulla') chiudi(null);
        if (b.dataset.rit === 'usa') usa();
      });
      fondo.querySelector('[data-rit="usa"]').focus();
    });
  }

  // Iniziativa in evidenza nell'intestazione di ogni scheda: valore calcolato dalla scheda automatica
  // (si aggiorna da solo) o, per i regolamenti senza scheda automatica, un bonus scritto a mano; sempre tirabile
  function bloccoIniziativa(p, r) {
    const sg = (v) => (Number(v) >= 0 ? '+' : '') + Number(v || 0);
    const dado = (azione, tiro) => `<button class="btn-dado" data-azione="${azione}" data-id="${p.id}" data-tiro="${tiro}" title="Tira l'iniziativa">🎲</button>`;
    let valore, tasto, nota = '';
    const pronto = window.PngPronti?.rigaDi(p);
    try {
      if (pronto) { valore = esc(sg(pronto[6])); tasto = `<button class="btn-dado" data-azione="pp-tira" data-espr="1d20${sg(pronto[6])}" data-et="${esc(p.nome)} · iniziativa" title="Tira l'iniziativa">🎲</button>`; }
      else if (r.scheda === 'pf1') { valore = `<span data-calc="init">${esc(sg(pf1.iniziativa(p)))}</span>`; tasto = dado('pf1-tira', 'init'); }
      else if (r.scheda === 'sf') { valore = `<span data-sfcalc="iniz">${esc(sg(sf.calcola(p).iniz))}</span>`; tasto = dado('sf-tira', 'iniz'); }
      else if (r.scheda === 'dnd') { valore = `<span data-dndcalc="iniz">${esc(sg(dnd.infoCombattimento(p).modIniz))}</span>`; tasto = dado('dnd-tira', 'iniz'); }
      else if (r.scheda === 'vsb') { valore = `<span data-vsbcalc="iniz">${esc(sg(vsb.infoCombattimento(p).modIniz))}</span>`; tasto = dado('vsb-tira', 'iniz'); nota = 'più 1d10'; }
    } catch { valore = null; }
    if (valore == null) {
      valore = `<input type="number" class="intest-iniz-in" value="${esc(p.iniziativa ?? '')}" placeholder="+0" ${bind('personaggio', p.id, 'iniziativa', 'data-tipo="numero"')} aria-label="Bonus di iniziativa">`;
      tasto = `<button class="btn-dado" data-azione="tira-iniziativa" data-id="${p.id}" title="Tira l'iniziativa">🎲</button>`;
      nota = 'bonus';
    }
    return `<div class="intest-iniz" title="Iniziativa${nota ? ` (${nota})` : ''}"><span class="intest-iniz-et">Iniziativa</span><b class="intest-iniz-val">${valore}</b>${tasto}${nota ? `<small class="muto">${esc(nota)}</small>` : ''}</div>`;
  }

  // Scheda di un mostro della campagna: collegamento al bestiario e statistiche principali
  function pannelloMostro(p, c) {
    const sis = c ? pf1.sistemaDi(c) : '';
    const m = c ? pf1.mostroDi(p.mostro || p.nome, c) : null;
    const bestiario = c ? pf1.bestiario(c) : [];
    const ts = m && Array.isArray(m[13]) ? m[13] : null;
    const voce = (et, v) => (v === '' || v == null ? '' : `<div class="mostro-voce"><span class="muto">${et}</span><b>${esc(v)}</b></div>`);
    // Mostro personalizzato (regole di Creazione Mostri, solo Pathfinder 1)
    if (p.creatoMostro && sis === 'pf1') {
      return `<section class="pannello" data-blocco="bestiario"><h3>🛠 Mostro personalizzato</h3>
        <div class="pf-riga"><input type="number" class="mini mostro-qta" min="1" max="30" value="1" aria-label="Quanti">
          <label title="PF con cui entra nello scontro: un numero o dei dadi (es. 2d8+4, tirati per ciascuno). Vuoto = quelli calcolati">PF nello scontro <input class="mini mostro-pf" value="${esc(p.pfScontro ?? '')}" ${bind('personaggio', p.id, 'pfScontro')} placeholder="calcolati"></label>
          <button class="btn-piccolo" data-azione="mostro-scontro" data-id="${p.id}">⚔ Allo scontro</button>
          <button class="btn-mini" data-azione="inc-info-mostro" data-nome="${esc(p.nome)}" data-sistema="pf1" title="Blocco statistiche">i</button>
          <button class="btn-piccolo pericolo-lieve" data-azione="mc-elimina" data-id="${p.id}" title="Torna a collegarlo al bestiario">Togli le statistiche create</button></div>
        ${pf1.editorMostro(p)}
      </section>`;
    }
    return `<section class="pannello" data-blocco="bestiario"><h3>👹 Bestiario</h3>
      ${sis === 'pf1' ? `<div class="pf-riga"><button class="btn-piccolo" data-azione="mc-crea" data-id="${p.id}" title="Statistiche costruite con le regole di Creazione Mostri del wiki">🛠 Crea le statistiche con le regole di Creazione Mostri</button></div>` : ''}
      <div class="pf-riga">
        <label>Mostro del bestiario <input value="${esc(p.mostro || '')}" ${bind('personaggio', p.id, 'mostro', 'data-ridisegna list="bestiario-mostro"')} placeholder="${bestiario.length ? `scegli tra ${bestiario.length} (es. Goblin)` : 'nessun bestiario per questo regolamento'}"></label>
        ${window.MostriDnd?.scelta(sis) || ''}
        ${m ? `<button class="btn-mini" data-azione="inc-info-mostro" data-nome="${esc(m[0])}" data-sistema="${esc(sis)}" title="Blocco statistiche dal wiki">i</button>` : ''}
        <input type="number" class="mini mostro-qta" min="1" max="30" value="1" aria-label="Quanti">
        <label title="PF con cui entra nello scontro: un numero o dei dadi (es. 2d8+4, tirati per ciascuno). Vuoto = ${m ? `medi del bestiario (${esc(m[11])})` : 'da scrivere nel tracker'}">PF nello scontro <input class="mini mostro-pf" value="${esc(p.pfScontro ?? '')}" ${bind('personaggio', p.id, 'pfScontro')} placeholder="${m ? esc(m[11]) : 'PF'}"></label>
        <button class="btn-piccolo" data-azione="mostro-scontro" data-id="${p.id}">⚔ Allo scontro</button>
      </div>
      ${bestiario.length ? `<datalist id="bestiario-mostro">${bestiario.map((x) => `<option value="${esc(x[0])}">${window.MostriDnd?.sotto(x) || ''}</option>`).join('')}</datalist>` : ''}
      ${m ? `<div class="mostro-griglia">
          ${voce('GS', m[1])}${voce('PE', m[2])}${voce('Tipo', `${m[4] || ''} ${m[3] || ''}`.trim())}
          ${voce('CA', m[8])}${voce('PF', m[11])}${voce('Iniziativa', typeof m[6] === 'number' ? (m[6] >= 0 ? '+' : '') + m[6] : m[6])}
          ${ts ? voce('Tiri salvezza', ts.map((v) => (v == null ? '—' : (v >= 0 ? '+' : '') + v)).join(' / ')) : ''}${voce('Velocità', m[15])}
        </div>${sis === 'dnd' && m[24] && window.MostriDnd ? `<details class="md-dettagli"><summary>Attacchi, azioni e capacità</summary><p><b>Attacchi</b>: ${esc([m[16], m[17]].filter(Boolean).join(', ') || '—')}</p>${window.MostriDnd.testo(m)}</details>` : ''}` : `<p class="muto pf-aiuto">${p.mostro ? 'Non trovato nel bestiario: controlla il nome.' : 'Collega un mostro del bestiario per vederne le statistiche e mandarlo nello scontro già pronto; altrimenti scrivi le sue caratteristiche nelle note.'}</p>`}
    </section>`;
  }

  // Valore di un campo per l'anteprima: classe, livello, razza e tema vengono dalla scheda automatica
  // (i campi di testo possono essere rimasti indietro, es. «Livello 1» su un PG di 6°)
  function campoPg(p, r, k) {
    const sch = p.pf1 || p.sf || p.dnd;
    const classi = sch?.classi?.filter((x) => x.nome) || [];
    if (k === 'Livello') {
      if (classi.length) return String(classi.reduce((a, x) => a + (parseInt(x.livello, 10) || 0), 0));
    }
    if (k === 'Classe') {
      if (classi.length) return classi.map((x) => `${x.nome} ${x.livello}`).join(' / ');
    }
    if (/^(Razza|Specie \/ Razza)$/.test(k) && sch?.razza?.nome) return sch.razza.nome === 'Ibrido' ? p.campi?.[k] || 'Ibrido' : sch.razza.nome;
    if (k === 'Tema' && p.sf?.tema?.nome) return p.sf.tema.nome;
    return p.campi?.[k];
  }

  // Riga d'identità: razza/stirpe, classi e livello dalla scheda automatica (o dai campi di testo)
  function identita(p, r) {
    if (r.scheda === 'vsb') return vsb.identita(p);
    const k = p.campi || {};
    const sch = p.pf1 || p.sf || p.dnd;
    const classiSch = sch?.classi?.filter((x) => x.nome).map((x) => `${x.nome} ${x.livello}`).join(' / ');
    const razza = sch?.razza?.nome || k['Specie / Razza'] || k.Razza || k.Ascendenza || '';
    const classe = classiSch || k.Classe || '';
    const liv = k.Livello && classe && !/\d/.test(classe) ? `livello ${k.Livello}` : '';
    return [razza, [classe, liv].filter(Boolean).join(' · ')].filter(Boolean).join(' · ');
  }

  function vistaPersonaggio(id) {
    const p = personaggio(id);
    if (!p) return nonTrovato();
    const c = campagna(p.campagnaId);
    const r = regDi(p);
    const tira = r.modalita !== 'nessuna';
    const b = (campo, extra = '') => bind('personaggio', p.id, campo, extra);
    const bs = (sez, chiave, extra = '') => `data-bind="personaggio" data-id="${p.id}" data-sez="${sez}" data-chiave="${esc(chiave)}" ${extra}`;

    const schedaPf1 = r.scheda === 'pf1';
    const schedaSf = r.scheda === 'sf';
    const schedaDnd = r.scheda === 'dnd';
    const schedaVsb = r.scheda === 'vsb';
    const campi = r.campi.filter((k) => (!schedaPf1 || !pf1.CAMPI_CALCOLATI.has(k)) && (!schedaSf || !sf.CAMPI_CALCOLATI.has(k)) && (!schedaDnd || !dnd.CAMPI_CALCOLATI.has(k)) && (!schedaVsb || !vsb.CAMPI_CALCOLATI.has(k))).map((k) => `<label>${esc(k)}<input value="${esc(valore(p, 'campi', k))}" ${bs('campi', k)}></label>`).join('');
    const car = r.caratteristiche.map((k) => {
      const v = valore(p, 'caratteristiche', k.sigla, k.predefinito);
      return `<div class="car">
        <div class="car-sigla" title="${esc(k.nome)}">${esc(k.sigla)}</div>
        <input type="number" value="${esc(v)}" ${bs('caratteristiche', k.sigla, 'data-tipo="numero"')} aria-label="${esc(k.nome)}">
        <div class="car-mod" data-mod="${esc(k.sigla)}">${testoMod(r, v)}</div>
        <div class="car-nome">${esc(k.nome)}</div>
        ${tira ? `<button class="btn-dado" data-azione="tira-car" data-id="${p.id}" data-chiave="${esc(k.sigla)}" title="Tira ${esc(k.nome)}">🎲</button>` : ''}
      </div>`;
    }).join('');
    const ris = r.risorse.map((k) => {
      const att = p.risorse?.[k.nome]?.attuale ?? '';
      const max = p.risorse?.[k.nome]?.max ?? k.max ?? '';
      return `<div class="risorsa"><span>${esc(k.nome)}</span>
        <input type="number" value="${esc(att)}" ${bs('risorse', k.nome, 'data-sub="attuale" data-tipo="numero"')} aria-label="${esc(k.nome)} attuali">
        <span class="muto">/</span>
        <input type="number" value="${esc(max)}" ${bs('risorse', k.nome, 'data-sub="max" data-tipo="numero"')} aria-label="${esc(k.nome)} massimi"></div>`;
    }).join('');
    const sceltaAttr = r.modalita === 'pool' && r.caratteristiche.length
      ? `<label class="in-linea">Somma all'attributo <select id="attributo-riserva">${opzioni(r.caratteristiche.map((k) => [k.sigla, k.nome]), attributoRiserva || r.caratteristiche[0].sigla)}</select></label>` : '';
    const abil = r.abilita.map((a) => `<div class="abilita">
        <span class="abil-nome">${esc(a.nome)}${a.car ? ` <small class="muto">${esc(a.car)}</small>` : ''}</span>
        <input type="number" value="${esc(valore(p, 'abilita', a.nome, a.predefinito))}" ${bs('abilita', a.nome, 'data-tipo="numero"')} aria-label="${esc(a.nome)}">
        ${tira ? `<button class="btn-dado" data-azione="tira-abil" data-id="${p.id}" data-chiave="${esc(a.nome)}" title="Tira ${esc(a.nome)}">🎲</button>` : ''}
      </div>`).join('');

    const app = apparizioni(p);
    const listaApp = app.map(({ s, n, prima }) => `<a class="voce-app" href="#/sessione/${s.id}?evidenzia=${p.id}">
        <div class="voce-app-testa"><b>#${esc(s.numero)} ${esc(titoloSessione(s))}</b> <span class="muto">${esc(fmtData(s.data))}${n > 1 ? ` · citato ${n} volte` : ''}</span></div>
        <div class="voce-app-estratto">${estratto(s.testo, prima.i, prima.l)}</div>
      </a>`).join('');

    return `<div class="briciole">${slegata(p) ? '<a href="#/schede">Schede Giocatore</a>' : `<a href="#/campagne">Campagne</a> › <a href="#/campagna/${c?.id}/personaggi">${esc(c?.nome || '')}</a>`}</div>
      <header class="intest intest-ritratto" data-gr-livello="${p.id}:${['pf1', 'dnd', 'sf'].reduce((t, k) => t + (p[k]?.classi || []).reduce((u, x) => u + (Number(x.livello) || 0), 0), 0)}">
        <div class="ritratto-box">
          <button class="ritratto ritratto-grande" data-azione="ritratto-carica" data-id="${p.id}" title="${p.immagine ? 'Cambia immagine' : 'Aggiungi un\'immagine del personaggio'}">${ritratto(p)}</button>
          ${p.immagine ? `<button class="btn-mini ritratto-togli" data-azione="ritratto-togli" data-id="${p.id}" title="Togli l'immagine">×</button>` : ''}
        </div>
        ${r.scheda === 'pf1' ? pf1.ritrattiCompagni(p) : ''}
        <div class="intest-nome"><h1><span data-titolo="personaggio:${p.id}">${esc(p.nome)}</span> <span class="badge ${p.tipo === 'PG' ? 'badge-pg' : ''}">${esc(p.tipo)}</span> <button class="btn-cestino" data-azione="campagna-sfondo-apri" data-di="personaggio" data-id="${p.id}" title="Immagine di sfondo della scheda" aria-label="Immagine di sfondo della scheda">🌄</button> <button class="btn-cestino" data-azione="pg-esporta" data-id="${p.id}" title="Salva il file della scheda (da mandare al giocatore o da importare altrove)">📤</button> <button class="btn-cestino" data-azione="elimina-personaggio" data-id="${p.id}" title="Elimina il personaggio">🗑</button></h1>
        ${identita(p, r) ? `<div class="intest-identita">${esc(identita(p, r))}</div>` : ''}
        ${(() => {
          // Punti esperienza (src/esperienza.js): li scrive la fine dello scontro, qui si correggono a mano
          const e = p.tipo === 'PG' ? window.Esperienza.stato(p, r.scheda) : null;
          if (!e) return '';
          return `<div class="intest-pe"><label>PE <input type="number" min="0" value="${esc(p.pe ?? '')}" placeholder="${e.base}" ${b('pe', 'data-tipo="numero" data-ridisegna')}></label>
            ${e.prossimo ? `<span class="muto">${e.livello + 1}° livello a ${e.prossimo.toLocaleString('it-IT')}</span>` : ''}
            ${r.scheda === 'pf1' ? `<label class="muto">progressione <select ${b('peVia', 'data-ridisegna')}>${opzioni(window.Esperienza.VIE.map((x) => [x, x]), p.peVia || 'media')}</select></label>` : ''}
            ${e.sale ? `<b class="intest-sale">⬆ puoi salire al ${e.livello + 1}° livello</b>` : ''}</div>`;
        })()}
        <div class="intest-sotto">${esc(r.nome)}${app.length ? ` · citato in ${app.length} session${app.length === 1 ? 'e' : 'i'}` : ''}
          ${SCHERMO ? '' : `<button class="btn-piccolo" data-azione="vista-carta" title="La scheda come un foglio di carta, come la scheda cartacea (solo su questo dispositivo)">${cartaAttiva() ? '🌙 Vista normale' : '📜 Vista carta'}</button>`}</div></div>
        ${bloccoIniziativa(p, r)}</header>
      ${pannelloSfondo(p, 'personaggio')}
      <div class="layout-scheda">
        <div class="colonna-scheda">
          <section class="pannello" data-blocco="dati">
            <h3>Dati</h3>
            <div class="modulo">
              <label>Nome<input value="${esc(p.nome)}" ${b('nome', 'data-ridisegna')}></label>
              <label>Tipo<select ${b('tipo', 'data-ridisegna')}>${opzioni([['PG', 'PG'], ['PNG', 'PNG'], ['Mostro', 'Mostro']], p.tipo)}</select></label>
              ${p.tipo === 'PG' ? `<label>Giocatore<input value="${esc(p.giocatore || '')}" ${b('giocatore')}></label>` : `<label>Ruolo / chi è<input value="${esc(p.ruolo || '')}" placeholder="es. oste della Volpe Zoppa" ${b('ruolo')}></label>`}
              ${p.tipo === 'PNG' ? `<label title="PF con cui entra nello scontro: un numero o dei dadi (es. 4d8+8, tirati ogni volta). Se è vuoto contano i PF scritti nel riquadro «Punti ferita» della scheda. Con una classe nella scheda contano sempre quelli della scheda">PF nello scontro <small class="muto">(anche dadi)</small><input value="${esc(p.pfScontro ?? '')}" placeholder="es. 25 o 4d8+8" ${b('pfScontro')}></label>` : ''}
              <label><span>Alias <small class="muto">(separati da virgola)</small></span><input value="${esc(p.alias || '')}" placeholder="es. il Rosso, Gerry" ${b('alias', 'data-ridisegna')}></label>
              ${campi}
            </div>
          </section>
          ${p.tipo !== 'Mostro' && !schedaPf1 && !schedaSf && !schedaDnd && !schedaVsb ? `<div class="barra-azioni no-stampa"><a class="bottone" href="#/personaggio/${p.id}/tavolo" title="Scheda compatta, da stampare o esportare in PDF o Markdown (.md)">📋 Vista da tavolo e stampa</a></div>` : ''}
          ${p.tipo === 'Mostro' ? pannelloMostro(p, c) : schedaPf1 ? `${p.pronto?.r ? ppronti.pannello(p) : ''}${p.pronto?.r && !p.pronto.scheda && !p.pf1?.classi?.length ? '' : pf1.vistaScheda(p, r)}` : schedaSf ? sf.vistaScheda(p, r) : schedaDnd ? dnd.vistaScheda(p, r) : schedaVsb ? vsb.vistaScheda(p, r) : `
          ${r.caratteristiche.length ? `<section class="pannello" data-blocco="caratteristiche"><h3>Caratteristiche</h3><div class="griglia-car">${car}</div></section>` : ''}
          ${r.risorse.length ? `<section class="pannello" data-blocco="risorse"><h3>Risorse</h3><div class="griglia-risorse">${ris}</div></section>` : ''}
          ${r.abilita.length ? `<section class="pannello" data-blocco="abilita"><div class="pannello-testa"><h3>Abilità</h3>${sceltaAttr}</div><div class="griglia-abil">${abil}</div></section>` : ''}`}
          ${gal.vista(p)}
          <section class="pannello" data-blocco="note"><h3>Note</h3><textarea rows="8" ${b('note')} placeholder="Aspetto, motivazioni, segreti, equipaggiamento…">${esc(p.note || '')}</textarea></section>
          <section class="pannello doc-pg" data-blocco="documenti"><h3>📜 Documenti di ${esc(p.nome)}${p.documenti?.length ? ` <small class="muto">${p.documenti.length}</small>` : ''}</h3>
            ${libroPagine(`personaggio:${p.id}`, docAperto[p.id], `<div class="lore-vuota doc-vuota"><div class="lore-vuota-icona">📜</div>
              <p>Il background, il diario, le lettere o i segreti di questo personaggio: importa i documenti — <b>PDF</b>, <b>Word (.docx)</b> o <b>.doc</b> — e diventano pagine leggibili qui, con lo stile del programma. Valgono solo per questo personaggio.</p></div>`)}
          </section>
          <div class="zona-pericolo"><button class="pericolo" data-azione="elimina-personaggio" data-id="${p.id}">Elimina personaggio</button></div>
        </div>
        <aside class="pannello colonna-app">
          <h3>Apparizioni nel diario</h3>
          ${app.length ? listaApp : '<p class="muto">Non ancora citato in nessuna sessione. Nel diario scrivi <b>@</b> e il suo nome, oppure usa semplicemente il nome: viene riconosciuto in automatico.</p>'}
        </aside>
      </div>`;
  }

  const serializza = {
    campi: (r) => r.campi.join('\n'),
    caratteristiche: (r) => r.caratteristiche.map((k) => [k.sigla, k.nome, k.predefinito].join(' | ')).join('\n'),
    abilita: (r) => r.abilita.map((a) => [a.nome, a.car, a.predefinito].join(' | ').replace(/( \| )+$/, '')).join('\n'),
    risorse: (r) => r.risorse.map((k) => (k.max === '' || k.max == null ? k.nome : `${k.nome} | ${k.max}`)).join('\n'),
  };
  const righe = (t) => String(t).split('\n').map((x) => x.trim()).filter(Boolean);
  const pezzi = (riga) => riga.split('|').map((x) => x.trim());
  const num = (v) => (v === undefined || v === '' || isNaN(Number(v)) ? '' : Number(v));
  const analizza = {
    campi: (t) => righe(t),
    caratteristiche: (t) => righe(t).map((x) => { const [sigla, nome, pred] = pezzi(x); return { sigla, nome: nome || sigla, predefinito: num(pred) }; }),
    abilita: (t) => righe(t).map((x) => { const [nome, car, pred] = pezzi(x); return { nome, car: car || '', predefinito: num(pred) }; }),
    risorse: (t) => righe(t).map((x) => { const [nome, max] = pezzi(x); return { nome, max: num(max) }; }),
  };

  function vistaRegolamenti() {
    const schede = S.regolamenti.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((r) => {
      const n = S.campagne.filter((c) => c.regolamentoId === r.id).length;
      return `<a class="scheda" href="#/regolamento/${r.id}">
        <div class="scheda-titolo">${esc(r.nome)}</div>
        <div class="scheda-sotto">${esc(r.descrizione || MODALITA[r.modalita] || '')}</div>
        <div class="scheda-num">${r.caratteristiche.length} caratteristiche · ${r.abilita.length} abilità · usato in <b>${n}</b> campagn${n === 1 ? 'a' : 'e'}</div>
      </a>`;
    }).join('');
    return `<header class="intest"><h1>Regolamenti</h1>
        <div class="intest-sotto">Ogni regolamento definisce i campi della scheda e come si tirano i dadi dalla scheda.</div></header>
      <div class="barra-azioni"><button class="primario" data-azione="nuovo-regolamento">+ Nuovo regolamento</button></div>
      <div class="griglia">${schede}</div>`;
  }

  // Lettura di una pagina del wiki per le descrizioni (info point). Nell'app la legge il processo principale.
  // Nel browser (kit web) solo il wiki Fandom di D&D, che permette la lettura da altri siti con la sua API pubblica;
  // Golarion Insider, Absalom Outsider e Pathfinder Wiki non la permettono e chiedono una verifica anti-bot: resta il link.
  const cacheWikiBrowser = new Map();
  function leggiWiki(pagina, sito) {
    if (window.gdr?.wiki) return window.gdr.wiki(pagina, sito);
    if (sito !== 'dnd') return Promise.reject(new Error('nel browser il wiki non permette di leggere la pagina, si apre con il link'));
    let titolo;
    try { titolo = decodeURIComponent(String(pagina)).replace(/_/g, ' ').trim(); } catch { titolo = ''; }
    if (!titolo || titolo.length > 200 || titolo.includes('..')) return Promise.reject(new Error('pagina non valida'));
    if (cacheWikiBrowser.has(titolo)) return cacheWikiBrowser.get(titolo);
    const url = `https://dungeonsanddragons.fandom.com/it/api.php?action=parse&format=json&origin=*&redirects=1&prop=text&page=${encodeURIComponent(titolo)}`;
    const p = fetch(url).then((r) => { if (!r.ok) throw new Error(`il wiki ha risposto ${r.status}`); return r.json(); }).then((j) => {
      const html = j?.parse?.text?.['*'];
      if (typeof html !== 'string') throw new Error('pagina non trovata sul wiki');
      // Stessa forma della pagina intera letta dall'app: gli estrattori cercano #mw-content-text
      return `<!DOCTYPE html><html><body><div id="mw-content-text">${html}</div></body></html>`;
    });
    cacheWikiBrowser.set(titolo, p);
    p.catch(() => cacheWikiBrowser.delete(titolo));
    return p;
  }
  // Wiki di riferimento usati per le regole e ringraziamenti (voce «Wiki e credits» del menu)
  const WIKI_FONTI = [
    ['Pathfinder 1ª edizione', [['Golarion Insider', 'https://golarion.altervista.org/wiki/Pagina_principale', 'regole, classi, talenti, incantesimi e mostri in italiano'],
      ['Archives of Nethys', 'https://aonprd.com/', 'regole ufficiali in inglese non ancora tradotte (opzioni delle classi preferite, scoperte)'],
      ['d20pfsrd', 'https://www.d20pfsrd.com/', 'archetipi e mostri non presenti sul wiki italiano, tradotti']]],
    ['Starfinder', [['Absalom Outsider', 'https://starfinder.altervista.org/wiki/Pagina_principale', 'classi, razze, incantesimi, alieni e astronavi in italiano']]],
    ['Dungeons & Dragons 5ª edizione', [['Dungeons & Dragons Wiki (Fandom)', 'https://dungeonsanddragons.fandom.com/it/wiki/Dungeons_%26_Dragons_Wiki', 'incantesimi, Artefice e pagine collegate dalla scheda'],
      ['Dungeon e Draghi', 'https://dungeonedraghi.it/', 'descrizioni degli incantesimi delle regole libere (SRD)'],
      ['Labirinti e Draghi', 'https://labirintiedraghi.miraheze.org/', 'condizioni collegate dalle schede dei mostri']]],
  ];
  // Pagina Help: le scorciatoie da tastiera di tutta l'app (src/scorciatoie.js, le stesse del riquadro «?» del tracker)
  function vistaHelp() {
    const gruppi = window.SCORCIATOIE || [];
    return `<header class="intest"><h1>Help</h1><div class="intest-sotto">Scorciatoie da tastiera</div></header>
      <p class="muto">Con la tastiera si fa prima, soprattutto al tavolo durante il combattimento. Nel tracker premi <kbd>?</kbd> per vedere l’elenco senza uscire dallo scontro.</p>
      ${gruppi.map((g) => `<section class="pannello help-gruppo"><h2>${esc(g.dove)}</h2>${g.nota ? `<p class="muto">${esc(g.nota)}</p>` : ''}
        <dl class="help-tasti">${g.tasti.map(([k, d]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(d)}</dd>`).join('')}</dl></section>`).join('')}`;
  }
  // ---- Vista da tavolo e stampa per gli altri regolamenti (Starfinder, D&D 5e, Vampiri, schede generiche) ----
  // Stessa grafica della scheda da tavolo di Pathfinder 1 (classi «tav-…» e CSS di stampa); prima di stampare una finestra
  // con le caselle chiede quali sezioni includere.
  let opzStampaGen = null;
  const numSt = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const siSez = (k) => !opzStampaGen || opzStampaGen[k] !== false;
  const pallinoVsb = (v, max = 5) => { const m = Math.max(max, v); return '●'.repeat(Math.max(0, v)) + '○'.repeat(Math.max(0, m - v)); };
  const segnoSt = (v) => (v === '' || v == null ? '—' : (Number(v) >= 0 ? '+' : '') + v);
  // Dati della scheda nella forma comune: box in alto, caratteristiche, attacchi, abilità e sezioni
  function datiStampa(p, r) {
    const o = { sotto: '', box: [], car: [], armi: [], abil: null, sezioni: [] };
    const cap = (lista) => [...new Set(lista.map((x) => x.tipo || 'Altro'))].map((t) => `<div class="tav-cap"><b>${esc(t)}:</b> ${esc(lista.filter((x) => (x.tipo || 'Altro') === t).map((x) => x.nome).join(', '))}</div>`).join('');
    if (r.scheda === 'sf' && p.sf) {
      const c = sf.calcola(p), s = p.sf;
      o.sotto = [s.razza?.nome, (s.classi || []).filter((x) => x.nome).map((x) => `${x.nome} ${x.livello}`).join(' / '), s.tema?.nome || (typeof s.tema === 'string' ? s.tema : '')].filter(Boolean).join(' · ');
      o.box.push({ titolo: 'Punti', righe: [['Punti Ferita', `${c.pfAtt ?? c.pfMax} / ${c.pfMax}`], ['Punti Stamina', `${c.psAtt ?? c.psMax} / ${c.psMax}`], ['Punti Risolutezza', `${numSt(s.pr?.att ?? c.prMax)} / ${c.prMax}`]] });
      o.box.push({ titolo: 'Classe armatura', righe: [['CA Energia', c.cae], ['CA Cinetica', c.cac], ['Iniziativa', segnoSt(c.iniz)], ['BAB', segnoSt(c.bab)]] });
      o.box.push({ titolo: 'Tiri salvezza', righe: [['Tempra', segnoSt(c.ts.tempra.tot)], ['Riflessi', segnoSt(c.ts.riflessi.tot)], ['Volontà', segnoSt(c.ts.volonta.tot)]] });
      o.car = CARS_STAMPA.map((k) => [k, c.punteggio[k], c.m[k]]);
      o.armi = (s.armi || []).map((a) => { const x = c.armi.find((y) => y.id === a.id) || {}; return [a.nome, segnoSt(x.colpo), `${x.danni || a.danni || ''}${a.critico ? ` (${a.critico})` : ''}`]; });
      o.abil = Object.entries(c.abil).map(([nome, x]) => [nome, segnoSt(x.tot), numSt(s.abil?.[nome]?.gradi) > 0, x.classe]);
      const giorno = (c.incantesimi || []).map((x) => `<div class="tav-cap"><b>${esc(x.classe)}:</b> ${(x.giorno || []).map((v, i) => (v === '' ? '' : `${i + 1}° ${v} al giorno`)).filter(Boolean).join(' · ') || '—'}</div>`).join('');
      const liv = [...new Set((s.incantesimi || []).map((x) => numSt(x.livello)))].sort((a, b) => a - b);
      if (giorno || liv.length) o.sezioni.push({ k: 'incantesimi', titolo: 'Incantesimi', html: giorno + liv.map((L) => `<div class="tav-liv"><b>${L}°</b> <div class="tav-sp-lista">${(s.incantesimi || []).filter((x) => numSt(x.livello) === L).map((x) => `<span class="tav-sp">${esc(x.nome)}</span>`).join('')}</div></div>`).join('') });
      if ((s.capacita || []).length) o.sezioni.push({ k: 'capacita', titolo: 'Talenti e capacità', html: cap(s.capacita) });
      const eq = [...(s.armature || []).filter((a) => a.nome).map((a) => `${a.nome}${a.indossata ? ' (indossata)' : ''}`), ...(s.oggetti || []).filter((x) => x.nome).map((x) => `${x.nome}${numSt(x.qta) > 1 ? ` ×${numSt(x.qta)}` : ''}`)];
      o.sezioni.push({ k: 'equipaggiamento', titolo: 'Equipaggiamento', html: `${eq.length ? `<div class="tav-equip">${eq.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<div class="tav-cap"><b>Crediti:</b> ${numSt(s.crediti).toLocaleString('it-IT')}</div>` });
    } else if (r.scheda === 'dnd' && p.dnd) {
      const c = dnd.calcola(p), s = p.dnd;
      o.sotto = [s.razza?.sotto && s.razza.sotto.includes(s.razza?.nome || '§') ? s.razza.sotto : [s.razza?.nome, s.razza?.sotto].filter(Boolean).join(' '), (s.classi || []).filter((x) => x.nome).map((x) => `${x.nome} ${x.livello}${x.sottoclasse ? ` (${x.sottoclasse})` : ''}`).join(' / '), s.background?.nome || (typeof s.background === 'string' ? s.background : '')].filter(Boolean).join(' · ');
      o.box.push({ titolo: 'Punti ferita', grande: `${c.pfAtt ?? c.pfMax}`, piccolo: ` / ${c.pfMax}`, sotto: `Classe armatura <b>${c.ca}</b>` });
      o.box.push({ titolo: 'Tiri salvezza', righe: CARS_STAMPA.map((k) => [`${c.ts[k]?.comp ? '● ' : '○ '}${k}`, segnoSt(c.ts[k]?.tot)]) });
      o.box.push({ titolo: 'Combattimento', righe: [['Iniziativa', segnoSt(c.iniz)], ['Bonus di competenza', segnoSt(c.comp)], ['Velocità', c.vel || ''], ['Percezione passiva', c.passiva ?? '']] });
      o.car = CARS_STAMPA.map((k) => [k, c.punteggio[k], c.m[k]]);
      o.armi = (c.armi || []).map((a) => [a.nome, segnoSt(a.colpo), a.danni]);
      o.abil = Object.entries(c.abil).map(([nome, x]) => [nome, segnoSt(x.tot), !!x.comp, !!x.comp]);
      const inc = (c.incantatori || []).map((x) => `<div class="tav-cap"><b>${esc(x.classe)}:</b> CD ${x.cd} · attacco ${segnoSt(x.attacco)}${x.prep ? ` · ${x.prep} preparati` : ''}${x.conosciuti ? ` · ${x.conosciuti} conosciuti` : ''}${x.trucchetti ? ` · ${x.trucchetti} trucchetti` : ''}</div>`).join('');
      const slot = (c.slot || []).map((v, i) => (v ? `${i + 1}° ${v}` : '')).filter(Boolean).join(' · ');
      const liv = [...new Set((s.incantesimi || []).map((x) => numSt(x.livello)))].sort((a, b) => a - b);
      if (inc || liv.length) o.sezioni.push({ k: 'incantesimi', titolo: 'Incantesimi', html: inc + (slot ? `<div class="tav-cap"><b>Slot al giorno:</b> ${slot}</div>` : '')
        + liv.map((L) => `<div class="tav-liv"><b>${L}°</b> <div class="tav-sp-lista">${(s.incantesimi || []).filter((x) => numSt(x.livello) === L).map((x) => `<span class="tav-sp">${esc(x.nome)}${x.preparato || x.sempre ? ' ✓' : ''}</span>`).join('')}</div></div>`).join('') });
      const priv = (c.privilegi || []).map((x) => `<div class="tav-cap"><b>${esc(x.classe)}${x.nome ? ` (${esc(x.nome)})` : ''}:</b> ${esc((x.voci || []).map((v) => v.nome).join(', '))}</div>`).join('');
      const ris = (c.risorse || []).map((x) => `${x.nome} ${x.max}${x.riposo ? ` (riposo ${x.riposo})` : ''}`).join(' · ');
      if (priv || ris || (s.capacita || []).length) o.sezioni.push({ k: 'capacita', titolo: 'Privilegi, talenti e capacità', html: priv + (ris ? `<div class="tav-cap"><b>Risorse:</b> ${esc(ris)}</div>` : '') + cap(s.capacita || []) });
      const eq = [...(s.armature || []).filter((a) => a.nome).map((a) => `${a.nome}${a.indossata ? ' (indossata)' : ''}`), ...(s.oggetti || []).filter((x) => x.nome).map((x) => `${x.nome}${numSt(x.qta) > 1 ? ` ×${numSt(x.qta)}` : ''}${x.dove === 'indossato' ? ' (indossato)' : ''}`)];
      const mon = ['mp', 'mo', 'me', 'ma', 'mr'].filter((k) => numSt(s.monete?.[k])).map((k) => `${numSt(s.monete[k]).toLocaleString('it-IT')} ${k}`).join(' · ');
      o.sezioni.push({ k: 'equipaggiamento', titolo: 'Equipaggiamento', html: `${eq.length ? `<div class="tav-equip">${eq.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${mon ? `<div class="tav-cap"><b>Monete:</b> ${mon}</div>` : ''}` });
    } else if (r.scheda === 'vsb' && p.vsb) {
      const v = vsb.riassuntoStampa(p);
      o.sotto = [v.clan, v.generazione ? `${v.generazione}ª generazione` : '', v.concetto, v.natura && `Natura: ${v.natura}`, v.carattere && `Carattere: ${v.carattere}`].filter(Boolean).join(' · ');
      o.box.push({ titolo: 'Salute', grande: esc(v.salute || 'Illeso') });
      o.box.push({ titolo: 'Risorse', righe: [['Forza di volontà', `${v.volonta[0]} / ${v.volonta[1]}`], ['Punti sangue', `${v.sangue[0]} / ${v.sangue[1]} (${v.sangue[2]} per turno)`], [esc(v.sentiero[0]), v.sentiero[1]]] });
      o.box.push({ titolo: 'Virtù', righe: v.virtu.map(([nome, x]) => [nome, pallinoVsb(x)]) });
      o.sezioni.push({ k: 'attributi', titolo: 'Attributi', html: `<div class="tav-abilita">${v.attr.map(([nome, x, cat]) => `<div class="tav-abil"><span>${esc(nome)} <small class="muto">${esc(cat)}</small></span><b>${pallinoVsb(x, v.maxTratto || 5)}</b></div>`).join('')}</div>` });
      o.abil = v.abil.filter(([, x]) => x > 0).map(([nome, x]) => [nome, pallinoVsb(x, v.maxTratto || 5), true, false]);
      if (v.disc.length || v.bg.length) o.sezioni.push({ k: 'discipline', titolo: 'Discipline e background', html: `<div class="tav-abilita">${[...v.disc.map((x) => [...x, 'disciplina']), ...v.bg.map((x) => [...x, 'background'])].map(([nome, x, t]) => `<div class="tav-abil"><span>${esc(nome)} <small class="muto">${t}</small></span><b>${pallinoVsb(x, t === 'disciplina' ? v.maxTratto || 5 : 5)}</b></div>`).join('')}</div>` });
      if (v.armi) { o.armi = v.armi.armi; o.box.push({ titolo: 'Protezione', righe: [...(v.armi.protezioni.length ? [['Indossa', esc(v.armi.protezioni.join(', '))]] : []), ['Assorbe', esc(v.armi.assorbe)]] }); }
      if (v.pregi.length || v.difetti.length) o.sezioni.push({ k: 'capacita', titolo: 'Pregi e difetti', html: `${v.pregi.length ? `<div class="tav-cap"><b>Pregi:</b> ${esc(v.pregi.join(', '))}</div>` : ''}${v.difetti.length ? `<div class="tav-cap"><b>Difetti:</b> ${esc(v.difetti.join(', '))}</div>` : ''}` });
    } else {
      // Scheda generica: campi, caratteristiche, abilità e risorse del regolamento
      const campi = (r.campi || []).filter((k) => p.campi?.[k]).map((k) => [esc(k), esc(p.campi[k])]);
      if (campi.length) o.box.push({ titolo: 'Dati', righe: campi });
      o.car = (r.caratteristiche || []).map((k) => [k.sigla || k.nome, p.caratteristiche?.[k.sigla] ?? k.predefinito ?? '', '']);
      o.abil = (r.abilita || []).filter((a) => p.abilita?.[a.nome] !== undefined && p.abilita[a.nome] !== '').map((a) => [a.nome, esc(String(p.abilita[a.nome])), true, false]);
      const ris = (r.risorse || []).map((x) => [x.nome, p.risorse?.[x.nome]]).filter(([, v]) => v !== undefined && v !== '');
      if (ris.length) o.box.push({ titolo: 'Risorse', righe: ris.map(([k, v]) => [esc(k), esc(typeof v === 'object' ? `${v.att ?? ''} / ${v.max ?? ''}` : String(v))]) });
      if (p.note) o.sezioni.push({ k: 'capacita', titolo: 'Note', html: `<div class="tav-cap">${esc(p.note)}</div>` });
    }
    return o;
  }
  const CARS_STAMPA = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const TITOLI_SEZ = { attacchi: 'Attacchi', attributi: 'Attributi', incantesimi: 'Incantesimi', abilita: 'Abilità', discipline: 'Discipline e background', capacita: 'Talenti, capacità, privilegi e note', equipaggiamento: 'Equipaggiamento' };
  function vistaTavoloGenerica(p) {
    const r = regDi(p);
    const o = datiStampa(p, r);
    const box = o.box.map((b) => `<div class="tav-box"><div class="pf-etich">${esc(b.titolo)}</div>
        ${b.grande !== undefined ? `<div class="tav-grande">${b.grande}${b.piccolo ? `<small>${esc(b.piccolo)}</small>` : ''}</div>` : ''}${b.sotto ? `<div class="muto">${b.sotto}</div>` : ''}
        ${(b.righe || []).map(([k, v]) => `<div class="tav-riga"><span>${k}</span><b>${v ?? ''}</b></div>`).join('')}</div>`).join('');
    const car = o.car.length ? `<div class="tav-box"><div class="pf-etich">Caratteristiche</div><div class="tav-car">${o.car.map(([k, v, m]) => `<div><span class="muto">${esc(k)}</span> <b>${esc(String(v ?? ''))}</b>${m !== '' && m != null ? ` <small>(${segnoSt(m)})</small>` : ''}</div>`).join('')}</div></div>` : '';
    const sez = o.sezioni.filter((x) => siSez(x.k) && x.html);
    return `<div class="barra-azioni no-stampa"><a class="bottone" href="#/personaggio/${p.id}">← Scheda completa</a></div>
      <div class="tavolo">
        ${opzStampaGen?.frontespizio && window.Grafica?.frontespizio ? window.Grafica.frontespizio({ nome: p.nome, sotto: esc(o.sotto || r.nome || ''), campagna: campagna(p.campagnaId)?.nome || '', ritratto: p.immagine ? ritratto(p) : '', tema: r.scheda || 'base' }) : ''}
        <header class="tav-testa"><div class="tav-titolo">${p.immagine ? `<span class="ritratto ritratto-tavolo">${ritratto(p)}</span>` : ''}<div><h1>${esc(p.nome)}</h1><div class="muto">${esc(o.sotto || r.nome || '')}</div></div></div>
          <div class="barra-azioni no-stampa"><button data-azione="stampa-gen" data-id="${p.id}">🖨 Stampa</button><button data-azione="stampa-gen" data-id="${p.id}" data-pdf="1" title="Salva questa scheda come file PDF">📄 Esporta PDF</button><button data-azione="stampa-gen" data-id="${p.id}" data-md="1" title="Salva questa scheda come testo Markdown (.md), da aprire con Obsidian, Notion o un editor di testo">📝 Esporta .md</button></div></header>
        <div class="tav-griglia">${box}${car}</div>
        ${o.armi.length && siSez('attacchi') ? `<h2>Attacchi</h2><table class="tav-tabella"><thead><tr><th>Arma</th><th>Colpire</th><th>Danni</th></tr></thead><tbody>${o.armi.map(([a, b, c]) => `<tr><td>${esc(a || 'Arma')}</td><td><b>${esc(String(b ?? ''))}</b></td><td>${esc(String(c ?? ''))}</td></tr>`).join('')}</tbody></table>` : ''}
        ${sez.filter((x) => ['attributi', 'incantesimi'].includes(x.k)).map((x) => `<h2>${esc(x.titolo)}</h2>${x.html}`).join('')}
        ${o.abil && o.abil.length && siSez('abilita') ? `<h2>Abilità <small class="muto">● di classe o competente · nome in grigio: senza gradi</small></h2>
          <div class="tav-abilita">${o.abil.map(([nome, v, addestrata, classe]) => `<div class="tav-abil${addestrata ? '' : ' non-addestrata'}"><span>${classe ? '●' : '○'} ${esc(nome)}</span><b>${v}</b></div>`).join('')}</div>` : ''}
        ${sez.filter((x) => !['attributi', 'incantesimi'].includes(x.k)).map((x) => `<h2>${esc(x.titolo)}</h2>${x.html}`).join('')}
        <div class="tav-piede solo-stampa">Cronache del Master · ${esc(p.nome)} · ${new Date().toLocaleDateString('it-IT')}</div>
      </div>`;
  }
  // Finestra con le caselle (le sezioni che la scheda ha davvero), poi stampa o PDF
  function chiediSezioni(p, titolo, md = false) {
    const o = datiStampa(p, regDi(p));
    const chiavi = [...(o.armi.length ? ['attacchi'] : []), ...o.sezioni.filter((x) => ['attributi', 'incantesimi'].includes(x.k)).map((x) => x.k), ...(o.abil?.length ? ['abilita'] : []),
      ...o.sezioni.filter((x) => !['attributi', 'incantesimi'].includes(x.k)).map((x) => x.k)];
    return new Promise((ok) => {
      document.getElementById('stampa-overlay')?.remove();
      const ov = document.createElement('div');
      ov.id = 'stampa-overlay';
      ov.innerHTML = `<form class="info-box stampa-box"><div class="info-testa"><h3>${esc(titolo)}: cosa includere</h3><button type="button" class="btn-x" data-annulla title="Annulla">×</button></div>
          ${md ? '' : `<div class="stampa-gruppo"><b>In più</b><label class="pf-chk stampa-voce"><input type="checkbox" name="frontespizio" checked> Frontespizio miniato <small class="muto">una pagina decorata all'inizio, con il ritratto nel medaglione</small></label></div>`}
          <div class="stampa-gruppo"><b>Sezioni della scheda</b>${[...new Set(chiavi)].map((k) => `<label class="pf-chk stampa-voce"><input type="checkbox" name="${k}" checked> ${esc(o.sezioni.find((x) => x.k === k)?.titolo || TITOLI_SEZ[k] || k)}</label>`).join('')}</div>
          <div class="pf-piede"><button class="primario" type="submit">${md ? '📝' : '🖨'} Continua</button><button type="button" data-annulla>Annulla</button></div></form>`;
      const chiudi = (v) => { ov.remove(); ok(v); };
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-annulla]')) chiudi(null); });
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); chiudi(null); } });
      ov.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); chiudi(Object.fromEntries([...ov.querySelectorAll('input[type=checkbox]')].map((x) => [x.name, x.checked]))); });
      document.body.appendChild(ov);
      ov.querySelector('input')?.focus();
    });
  }
  // Biblioteca: i wiki come scaffali di libri, con indice laterale e ricerca; poi credits, licenze e regolamenti
  const SCAFFALI = [['pf1', 'pf1'], ['sf', 'sf'], ['dnd', 'dnd']];
  function vistaFonti() {
    const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
    const libro = ([nome, url, cosa], tema) => `<a class="bibl-libro gr-cop-${tema}" href="${esc(url)}" target="_blank" rel="noopener" data-filtro="${esc(norm(`${nome} ${cosa} ${host(url)}`))}">
        <span class="bibl-dorso"></span><span class="bibl-testo"><b>${esc(nome)} ↗</b><small>${esc(cosa)}</small><span class="bibl-sito">${esc(host(url))}</span></span></a>`;
    const scaffali = WIKI_FONTI.map(([gioco, l], i) => {
      const k = SCAFFALI[i]?.[0] || `w${i}`;
      return `<section class="pannello bibl-scaffale" id="bibl-${k}"><h3>${esc(gioco)}</h3><div class="bibl-libri">${l.map((x) => libro(x, SCAFFALI[i]?.[1] || 'base')).join('')}</div></section>`;
    }).join('');
    const regolamenti = GIOCATORE ? '' : `<section class="pannello bibl-scaffale" id="bibl-regolamenti"><h3>Regolamenti delle schede</h3>
        <p class="muto">I campi delle schede generiche e i regolamenti personalizzati.</p>
        <div class="bibl-libri">${S.regolamenti.map((r) => `<a class="bibl-libro gr-cop-${esc(r.scheda || 'base')}" href="#/regolamento/${r.id}" data-filtro="${esc(norm(`${r.nome} ${r.descrizione || ''}`))}">
          <span class="bibl-dorso"></span><span class="bibl-testo"><b>${esc(r.nome)}</b><small>${esc(r.descrizione || 'regolamento dell\'app')}</small></span></a>`).join('')}</div>
        <a class="btn-piccolo" href="#/regolamenti">Tutti i regolamenti →</a></section>`;
    const indice = [...WIKI_FONTI.map(([gioco], i) => [SCAFFALI[i]?.[0] || `w${i}`, gioco]), ...(GIOCATORE ? [] : [['regolamenti', 'Regolamenti delle schede']]), ['credits', 'Credits'], ['licenze', 'Licenze']];
    return `<header class="intest"><h1>Biblioteca</h1>
        <div class="intest-sotto">I wiki da cui vengono le regole della scheda, i link «📖» e le pagine aperte dall'app; credits e licenze.</div></header>
      <div class="bibl">
      <aside class="bibl-indice">
        <input id="bibl-cerca" type="search" placeholder="Cerca nella biblioteca…" aria-label="Cerca nella biblioteca" autocomplete="off">
        <nav aria-label="Indice della biblioteca">${indice.map(([k, t]) => `<button data-azione="bibl-vai" data-k="${k}">${esc(t)}</button>`).join('')}</nav>
      </aside>
      <div class="bibl-corpo">
      ${scaffali}
      ${regolamenti}
      <p class="vuoto bibl-nessuno" hidden>Nessun libro trovato.</p>
      <section class="pannello fonti-credits" id="bibl-credits">
        <h3>Credits</h3>
        <p><b>Cronache del Master 2.0</b>, programmata con l'aiuto di Claude (Anthropic).</p>
        <p>Un grazie agli autori e ai volontari dei wiki qui sopra, che traducono e tengono in ordine le regole.</p>
        <p class="muto">Pathfinder e Starfinder sono marchi di Paizo Inc.; Dungeons & Dragons è un marchio di Wizards of the Coast.
          Quest'app non è ufficiale né approvata da loro. I mostri di D&D vengono dal System Reference Document 5.1 (licenza Creative Commons Attribuzione 4.0).</p>
      </section>
      <section class="pannello fonti-licenze" id="bibl-licenze">
        <h3>Licenze dei contenuti di gioco</h3>
        <p><b>Open Game License 1.0a.</b> Le regole di Pathfinder e Starfinder dell'app (classi, razze, talenti, incantesimi, capacità, oggetti, mostri, tabelle,
          i loro riassunti e le descrizioni lette dai wiki) sono Open Game Content e sono rilasciate sotto la Open Game License 1.0a.
          Non sono Open Game Content i nomi propri e gli altri elementi di Product Identity di Paizo, il codice e la grafica dell'app.
          <a href="src/licenza-ogl.txt" target="_blank" rel="noopener">Testo completo della licenza e avvisi di copyright (sezione 15) ↗</a></p>
        <p>Testi italiani e traduzioni: <b>Golarion Insider v 6.0</b>, © 2008-2025 Emanuele Liparesi e gli utenti della wiki
          (<a href="https://golarion.altervista.org/wiki/Golarion_Insider::Pathfinder_Wiki:Copyright" target="_blank" rel="noopener">copyright del wiki ↗</a>);
          gli autori e gli utenti di Absalom Outsider (Starfinder); gli avvisi dei manuali di Starfinder sono nella sezione 15, come li riporta Archives of Nethys.
          Da Archives of Nethys e d20pfsrd vengono solo regole ufficiali Paizo non ancora tradotte (nessun contenuto di terze parti); i loro avvisi di copyright sono nella sezione 15.</p>
        <p class="muto"><b>Paizo Community Use Policy.</b> This application uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy
          (<a href="https://paizo.com/licenses/communityuse" target="_blank" rel="noopener">paizo.com/licenses/communityuse</a>). We are expressly prohibited from charging you to use or access this content.
          This application is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit
          <a href="https://paizo.com" target="_blank" rel="noopener">paizo.com</a>.</p>
        <p><b>Dungeons & Dragons 5ª edizione.</b> This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at
          <a href="https://dnd.wizards.com/resources/systems-reference-document" target="_blank" rel="noopener">https://dnd.wizards.com/resources/systems-reference-document</a>.
          The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at
          <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">https://creativecommons.org/licenses/by/4.0/legalcode</a>.</p>
        <p class="muto">Le descrizioni lette dal <b>Dungeons & Dragons Wiki</b> (Fandom) sono degli autori del wiki e sono rilasciate sotto licenza
          <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.it" target="_blank" rel="noopener">Creative Commons Attribuzione - Condividi allo stesso modo 3.0</a>;
          l'app le mostra così come sono, con il link alla pagina originale. Le altre regole di D&D sono riassunte con parole nostre per l'uso al tavolo.</p>
        <p class="muto">Software: Electron, PDF.js (Mozilla), mammoth, word-extractor, Capacitor per il tablet, Firebase per la copia online.
          Caratteri: Alegreya, Cinzel, Exo 2 e Orbitron (SIL Open Font License).</p>
      </section>
      </div></div>`;
  }

  function vistaRegolamento(id) {
    const r = regolamento(id);
    if (!r) return nonTrovato();
    const b = (campo, extra) => bind('regolamento', r.id, campo, extra);
    const usato = S.campagne.filter((c) => c.regolamentoId === r.id);
    const area = (lista, titolo, formato, righeN = 8) => `<label class="largo">${titolo} <small class="muto">— una per riga: ${formato}</small>
        <textarea rows="${righeN}" class="mono" data-bind="regolamento" data-id="${r.id}" data-lista="${lista}">${esc(serializza[lista](r))}</textarea></label>`;
    return `<div class="briciole"><a href="#/regolamenti">Regolamenti</a></div>
      <header class="intest"><h1><span data-titolo="regolamento:${r.id}">${esc(r.nome)}</span></h1></header>
      <div class="modulo">
        <label>Nome<input value="${esc(r.nome)}" ${b('nome', 'data-ridisegna')}></label>
        <label>Dado tipico<input value="${esc(r.dado || '')}" placeholder="es. 1d20" ${b('dado')}></label>
        <label class="largo">Descrizione<input value="${esc(r.descrizione || '')}" ${b('descrizione')}></label>
        <label class="largo">Tiri dalla scheda<select ${b('modalita')}>${opzioni(Object.entries(MODALITA), r.modalita)}</select></label>
        <label class="largo">Tipo di scheda<select ${b('scheda', 'data-ridisegna')}>${opzioni([['', 'Generica (campi liberi)'], ['pf1', 'Pathfinder 1ª ed. — calcoli automatici']], r.scheda || '')}</select></label>
        ${area('campi', 'Campi della scheda', 'nome del campo', 6)}
        ${area('caratteristiche', 'Caratteristiche', 'SIGLA | Nome | valore iniziale')}
        ${area('abilita', 'Abilità', 'Nome | SIGLA caratteristica | valore iniziale', 12)}
        ${area('risorse', 'Risorse (punti ferita, sanità…)', 'Nome | massimo iniziale', 5)}
        <label class="largo">Appunti sulle regole<textarea rows="10" ${b('note')}>${esc(r.note || '')}</textarea></label>
      </div>
      <p class="muto">I valori delle schede sono collegati per nome: se rinomini una voce, i valori già inseriti con il vecchio nome non vengono più mostrati.</p>
      <p>${usato.length ? `Usato da: ${usato.map((c) => `<a href="#/campagna/${c.id}/diario">${esc(c.nome)}</a>`).join(', ')}` : '<span class="muto">Non usato da nessuna campagna.</span>'}</p>
      <div class="zona-pericolo">
        <button data-azione="duplica-regolamento" data-id="${r.id}">Duplica</button>
        <button class="pericolo" data-azione="elimina-regolamento" data-id="${r.id}">Elimina regolamento</button>
      </div>`;
  }

  function vistaDadi() {
    const rapidi = [4, 6, 8, 10, 12, 20, 100].map((f) => `<button data-azione="tiro-rapido" data-espr="1d${f}">d${f}</button>`).join('');
    const preset = [['2d20kh1', 'Vantaggio'], ['2d20kl1', 'Svantaggio'], ['4d6kh3', 'Caratteristica 4d6'], ['5d10>=6', 'Riserva 5d10'], ['1d100', 'Percentuale']]
      .map(([e, t]) => `<button data-azione="tiro-rapido" data-espr="${e}" title="${e}">${t}</button>`).join('');
    return `<header class="intest"><h1>Tiradadi</h1></header>
      <form class="riga-form" data-form="tiro" autocomplete="off">
        <input id="espr-dado" name="espr" placeholder="es. 2d6+3 · 1d20+5 · 2d20kh1 · 6d10>=6 · d%" value="${esc(S.tiri[0]?.espr || '')}" required>
        <input name="etichetta" placeholder="Etichetta (facoltativa)">
        <button class="primario">Tira</button>
      </form>
      <div class="dadi-rapidi">${rapidi}<span class="separatore"></span>${preset}</div>
      ${conSchermo() ? `<div class="dadi-schermo"><label class="in-linea" title="Acceso: i tiri fatti da questa pagina rotolano anche sul secondo schermo. Spento: li vedi solo tu, e scegli tu quali mostrare con 🖥"><input type="checkbox" data-dadi-schermo ${dadiSuSchermo() ? 'checked' : ''}> 🖥 Tira anche sul secondo schermo</label>
        <button class="btn-piccolo" data-azione="dado-schermo-apri" title="Apre la finestra dei giocatori, da spostare sull'altro monitor">Apri lo schermo</button>
        <button class="btn-piccolo" data-azione="dado-schermo-via" title="Toglie subito il tiro dallo schermo (sparisce comunque da solo dopo qualche secondo)">Togli il tiro</button></div>` : ''}
      ${window.Dadi3D ? `${window.Dadi3D.comandi()}${window.Dadi3D.vassoio()}` : ''}
      <form class="riga-form dadi-riserva" data-form="riserva" autocomplete="off" title="Riserva di d10 dello Storyteller System (Vampiri: Secoli Bui)">
        <b>Riserva</b>
        <label>Dadi <input name="dadi" type="number" min="1" max="200" value="${esc(riservaTiradadi.dadi)}" required></label>
        <label>Difficoltà <input name="diff" type="number" min="2" max="10" value="${esc(riservaTiradadi.diff)}" required></label>
        <label class="in-linea"><input name="spec" type="checkbox" ${riservaTiradadi.spec ? 'checked' : ''}> specializzazione</label>
        <label class="in-linea"><input name="vol" type="checkbox"> +1 Volontà</label>
        <button class="primario">Tira la riserva</button>
      </form>
      <details class="aiuto"><summary>Notazione</summary>
        <p><code>2d6+3</code> somma dadi e costanti · <code>d%</code> equivale a <code>d100</code> · <code>4d6kh3</code> tiene i 3 più alti (<code>kl</code> i più bassi) · <code>6d10>=6</code> conta i successi (riserve alla Vampiri) · <code>6d10s6</code> riserva Storyteller a difficoltà 6: ogni 1 annulla un successo, senza successi e con un 1 è un fallimento critico (<code>6d10s6x</code> con la specializzazione: i 10 valgono 2).</p>
      </details>
      ${S.tiri[0] ? `<div class="dadi-tavolo">${htmlTiro(S.tiri[0], false, Date.now() - S.tiri[0].quando < 1500)}${tastoDado(S.tiri[0])}</div>` : ''}
      <div class="pannello-testa"><h2>Cronologia</h2>${S.tiri.length ? '<button class="btn-piccolo" data-azione="svuota-tiri">Svuota</button>' : ''}</div>
      <div class="cronologia">${S.tiri.slice(1).map((t) => (conSchermo() ? `<div class="tiro-con-tasto">${htmlTiro(t)}${tastoDado(t)}</div>` : htmlTiro(t))).join('') || (S.tiri.length ? '' : '<p class="muto">Nessun tiro ancora.</p>')}</div>`;
  }

  function vistaCerca(q) {
    return `<header class="intest"><h1>Ricerca</h1>
        <div class="intest-sotto">Cerca in tutte le campagne: personaggi (nome, alias, ruolo, note), diari delle sessioni e pagine della lore.</div></header>
      <input id="cerca-pagina" type="search" class="filtro grande" placeholder="Nome di un PNG, un luogo, un oggetto…" value="${esc(q)}">
      <div id="risultati-cerca">${risultatiCerca(q)}</div>`;
  }

  function risultatiCerca(q) {
    const qn = norm(q.trim());
    if (qn.length < 2) return '<p class="muto">Scrivi almeno 2 caratteri.</p>';
    const trova = (testo) => norm(testo).indexOf(qn);
    const marca = (testo) => {
      const n = norm(testo);
      let out = '';
      let da = 0;
      let i;
      while ((i = n.indexOf(qn, da)) !== -1) { out += esc(testo.slice(da, i)) + '<mark>' + esc(testo.slice(i, i + qn.length)) + '</mark>'; da = i + qn.length; }
      return out + esc(testo.slice(da));
    };
    const pers = S.personaggi.filter((p) => trova([p.nome, p.alias, p.ruolo, p.giocatore, p.note].join(' ')) !== -1)
      .sort((a, b) => (trova(a.nome) === -1) - (trova(b.nome) === -1) || a.nome.localeCompare(b.nome));
    const htmlPers = pers.map((p) => {
      const c = campagna(p.campagnaId);
      const app = apparizioni(p);
      let dettaglio = '';
      const nota = String(p.note || '');
      const iNota = trova(nota);
      if (iNota !== -1 && trova(p.nome) === -1) {
        const da = Math.max(0, iNota - 60);
        dettaglio = `<div class="voce-app-estratto">${da > 0 ? '…' : ''}${marca(nota.slice(da, iNota + qn.length + 100).replace(/\s+/g, ' '))}…</div>`;
      }
      return `<a class="risultato" href="#/personaggio/${p.id}">
        <div><b>${marca(p.nome)}</b> <span class="badge ${p.tipo === 'PG' ? 'badge-pg' : ''}">${esc(p.tipo)}</span> ${p.alias ? `<small class="muto">(${marca(p.alias)})</small>` : ''}</div>
        <div class="muto">${esc(c?.nome || '')}${p.ruolo ? ' · ' + marca(p.ruolo) : ''} · citato in ${app.length} session${app.length === 1 ? 'e' : 'i'}</div>
        ${dettaglio}
      </a>`;
    }).join('');
    const sess = [];
    for (const s of S.sessioni) {
      const testo = ripulisci(s.testo);
      const n = norm(testo);
      let conta = 0;
      let i = n.indexOf(qn);
      const primo = i;
      while (i !== -1) { conta++; i = n.indexOf(qn, i + qn.length); }
      const nelTitolo = trova(titoloSessione(s)) !== -1;
      if (conta || nelTitolo) sess.push({ s, conta, primo, testo });
    }
    sess.sort((a, b) => b.conta - a.conta || String(b.s.data).localeCompare(String(a.s.data)));
    const htmlSess = sess.map(({ s, conta, primo, testo }) => {
      const c = campagna(s.campagnaId);
      let estr = '';
      if (primo !== -1) {
        const da = Math.max(0, primo - 80);
        const a = Math.min(testo.length, primo + qn.length + 140);
        estr = `<div class="voce-app-estratto">${da > 0 ? '…' : ''}${marca(testo.slice(da, a).replace(/\s+/g, ' '))}${a < testo.length ? '…' : ''}</div>`;
      }
      return `<a class="risultato" href="#/sessione/${s.id}">
        <div><b>#${esc(s.numero)} ${marca(titoloSessione(s))}</b> <span class="muto">· ${esc(c?.nome || '')} · ${esc(fmtData(s.data))}${conta > 1 ? ` · ${conta} occorrenze` : ''}</span></div>
        ${estr}
      </a>`;
    }).join('');
    // Pagine della lore: titolo e testo
    const lore = [];
    for (const c of S.campagne) {
      for (const pg of c.lore || []) {
        const testo = testoLore(pg);
        const n = norm(testo);
        let conta = 0;
        let i = n.indexOf(qn);
        const primo = i;
        while (i !== -1) { conta++; i = n.indexOf(qn, i + qn.length); }
        const nelTitolo = trova(pg.titolo || '') !== -1;
        if (conta || nelTitolo) lore.push({ c, pg, conta, primo, testo, nelTitolo });
      }
    }
    // Documenti dei personaggi: stessi risultati, con il nome del personaggio
    for (const pers of S.personaggi) {
      for (const pg of pers.documenti || []) {
        const testo = testoLore(pg);
        const n = norm(testo);
        let conta = 0;
        let i = n.indexOf(qn);
        const primo = i;
        while (i !== -1) { conta++; i = n.indexOf(qn, i + qn.length); }
        const nelTitolo = trova(pg.titolo || '') !== -1;
        if (conta || nelTitolo) lore.push({ c: { id: '', nome: `documenti di ${pers.nome}` }, pers, pg, conta, primo, testo, nelTitolo });
      }
    }
    lore.sort((a, b) => b.nelTitolo - a.nelTitolo || b.conta - a.conta);
    const htmlLore = lore.map(({ c, pers, pg, conta, primo, testo }) => {
      let estr = '';
      if (primo !== -1) {
        const da = Math.max(0, primo - 80);
        const a = Math.min(testo.length, primo + qn.length + 140);
        estr = `<div class="voce-app-estratto">${da > 0 ? '…' : ''}${marca(testo.slice(da, a))}${a < testo.length ? '…' : ''}</div>`;
      }
      return `<a class="risultato" href="${pers ? `#/personaggio/${pers.id}?doc=${pg.id}&cerca=${encodeURIComponent(q.trim())}` : `#/campagna/${c.id}/lore/${pg.id}?cerca=${encodeURIComponent(q.trim())}`}">
        <div><b>📜 ${marca(pg.titolo || 'Senza titolo')}</b> <span class="muto">· ${esc(c.nome)}${conta > 1 ? ` · ${conta} occorrenze` : ''}</span></div>
        ${estr}
      </a>`;
    }).join('');
    if (!pers.length && !sess.length && !lore.length) return `<p class="muto">Nessun risultato per «${esc(q.trim())}».</p>`;
    return `${pers.length ? `<h2>Personaggi <small class="muto">${pers.length}</small></h2><div class="lista-risultati">${htmlPers}</div>` : ''}
      ${sess.length ? `<h2>Sessioni <small class="muto">${sess.length}</small></h2><div class="lista-risultati">${htmlSess}</div>` : ''}
      ${lore.length ? `<h2>Lore e documenti <small class="muto">${lore.length}</small></h2><div class="lista-risultati">${htmlLore}</div>` : ''}`;
  }
  // Testo semplice di una pagina della lore (in memoria finché la pagina non cambia, così la ricerca resta veloce)
  const cacheTestoLore = new Map();
  function testoLore(pg) {
    const k = `${pg.id}|${pg.modificata || pg.creata || ''}|${(pg.html || '').length}`;
    if (!cacheTestoLore.has(k)) {
      const doc = new DOMParser().parseFromString(pg.html || '', 'text/html');
      // Un a capo tra i blocchi, così le parole di paragrafi diversi non si attaccano
      for (const b of doc.body.querySelectorAll('p, h1, h2, h3, h4, li, td, th, blockquote')) b.append(' ');
      cacheTestoLore.set(k, doc.body.textContent.replace(/\s+/g, ' ').trim());
    }
    return cacheTestoLore.get(k);
  }
  // Evidenzia nel testo della pagina tutte le occorrenze cercate; la prima viene portata in vista
  function evidenziaLore(radice, termine) {
    const qn = norm(termine.trim());
    if (!radice || qn.length < 2) return;
    const nodi = [];
    const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nodi.push(w.currentNode);
    let primo = true;
    for (const nodo of nodi) {
      const t = nodo.nodeValue;
      const n = norm(t);
      if (n.indexOf(qn) === -1) continue;
      const frag = document.createDocumentFragment();
      let da = 0;
      let i;
      while ((i = n.indexOf(qn, da)) !== -1) {
        frag.append(t.slice(da, i));
        const m = document.createElement('mark');
        m.textContent = t.slice(i, i + qn.length);
        if (primo) { m.className = 'evidenziato'; primo = false; }
        frag.append(m);
        da = i + qn.length;
      }
      frag.append(t.slice(da));
      nodo.replaceWith(frag);
    }
  }

  // ================= Scheda aperta: salvare o lasciare com'era =================
  // Le modifiche si salvano sempre subito (niente va perso se il PC si spegne), ma di ogni scheda aperta si tiene
  // una copia di com'era all'apertura: uscendo dalla scheda o chiudendo il programma, se è cambiata, si chiede se
  // tenere le modifiche o rimetterla com'era.
  const PAGINE_SCHEDA = ['personaggio', 'grimorio', 'breviario', 'olografico'];
  let schedaAperta = null; // { id, foto: JSON di com'era all'apertura }
  // Schede ancora aperte in un'altra linguetta: { foto, uscita: JSON di quando la si è lasciata }. Non si chiede niente finché restano aperte;
  // se intanto la scheda è cambiata da altrove (i danni nel tracker) «com'era» non si offre più, o si perderebbe anche quello
  const schedeDietro = new Map();
  const schedaCambiata = (sa) => !!(sa && personaggio(sa.id) && JSON.stringify(personaggio(sa.id)) !== sa.foto);
  function seguiScheda(p) {
    if (SCHERMO) return;
    const id = PAGINE_SCHEDA.includes(p[0]) && personaggio(p[1]) ? p[1] : null;
    const dietro = new Set((ling?.elenco() || []).filter((v) => !v.attiva).map((v) => partiHash(v.hash)).filter(([a]) => PAGINE_SCHEDA.includes(a)).map(([, x]) => x));
    if (schedaAperta && schedaAperta.id !== id) {
      const prima = schedaAperta;
      schedaAperta = null;
      if (dietro.has(prima.id)) { if (personaggio(prima.id)) schedeDietro.set(prima.id, { foto: prima.foto, uscita: JSON.stringify(personaggio(prima.id)) }); }
      else if (schedaCambiata(prima)) chiediSalvataggio(prima);
    }
    if (id && !schedaAperta) {
      const ora = JSON.stringify(personaggio(id)), d = schedeDietro.get(id);
      schedaAperta = { id, foto: d && d.uscita === ora ? d.foto : ora };
      schedeDietro.delete(id);
    }
    // Linguetta chiusa senza tornarci: ora si chiede
    for (const [k, d] of schedeDietro) {
      if (dietro.has(k)) continue;
      schedeDietro.delete(k);
      if (personaggio(k) && JSON.stringify(personaggio(k)) === d.uscita && d.uscita !== d.foto) chiediSalvataggio({ id: k, foto: d.foto });
    }
  }
  function ripristinaScheda(sa) {
    const p = personaggio(sa.id);
    if (!p) return;
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, JSON.parse(sa.foto));
  }
  // chiusura: chiudendo il programma (con il pulsante «Non chiudere»); restituisce una promessa con la scelta
  function chiediSalvataggio(sa, { chiusura = false } = {}) {
    return new Promise((fatto) => {
      document.getElementById('salva-overlay')?.remove();
      const nome = personaggio(sa.id)?.nome || 'personaggio';
      const ov = document.createElement('div');
      ov.id = 'salva-overlay';
      ov.innerHTML = `<div class="info-box salva-box" role="dialog" aria-label="Salvare le modifiche?">
        <div class="info-testa"><h2>💾 Salvare le modifiche?</h2></div>
        <div class="info-corpo">
          <p>Hai modificato la scheda di <b>${esc(nome)}</b>${chiusura ? ' e stai chiudendo il programma' : ''}. Vuoi tenere le modifiche o lasciarla com'era quando l'hai aperta?</p>
          <div class="pf-piede salva-scelte">
            <button class="primario" data-scelta="salva">💾 Salva le modifiche</button>
            <button data-scelta="ripristina" title="Annulla tutte le modifiche fatte da quando hai aperto la scheda">↩ Lascia com'era</button>
            ${chiusura ? '<button data-scelta="resta" title="Torna al programma senza chiudere">Non chiudere</button>' : ''}
          </div>
        </div></div>`;
      ov.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-scelta]');
        if (!b) return;
        const scelta = b.dataset.scelta;
        ov.remove();
        if (scelta === 'ripristina') {
          ripristinaScheda(sa);
          if (schedaAperta?.id === sa.id) schedaAperta = { id: sa.id, foto: sa.foto };
          salva();
          if (!chiusura) render();
          toast(`↩ La scheda di <b>${esc(nome)}</b> è tornata com'era`);
        } else if (scelta === 'salva') {
          if (schedaAperta?.id === sa.id) schedaAperta = { id: sa.id, foto: JSON.stringify(personaggio(sa.id)) };
          if (!chiusura) toast(`💾 Modifiche alla scheda di <b>${esc(nome)}</b> salvate`);
        }
        fatto(scelta);
      });
      document.body.appendChild(ov);
      ov.querySelector('.primario')?.focus();
    });
  }
  // Chiusura del programma (solo nell'app per PC): prima si chiede della scheda aperta, se è cambiata
  window.gdr?.suChiusura?.(async () => {
    if (!schedaCambiata(schedaAperta)) { window.gdr.chiusuraOk(); return; }
    window.gdr.chiusuraAttendi();
    const scelta = await chiediSalvataggio(schedaAperta, { chiusura: true });
    if (scelta === 'resta') { window.gdr.chiusuraAnnulla(); return; }
    if (timerSalva) { clearTimeout(timerSalva); timerSalva = null; }
    try { await archivio.salva(S); } catch (e) { registra(`salvataggio alla chiusura fallito: ${e.stack || e}`); }
    window.gdr.chiusuraOk();
  });

  // ================= Navigazione e disegno =================
  function render() {
    if (!S) return; // dati ancora in lettura: la pagina si disegna appena arrivano
    chiudiSuggerimenti();
    // Campagna online: si torna ad ascoltarla
    if (!GIOCATORE && !SCHERMO && dvAttivo()) { dvMScegli(); avvisaCollegati(); }
    const hash = location.hash.slice(1) || '/campagne';
    const [percorso, qs = ''] = hash.split('?');
    const q = new URLSearchParams(qs);
    const p = percorso.split('/').filter(Boolean);
    let html;
    if (!SCHERMO && p[0] === 'entra') { history.replaceState(null, '', CASA); setTimeout(() => cercaCampagna(p[1]), 0); } // link d'invito
    if (!SCHERMO && p[0] === 'personaggio' && dvAttivo() && (GIOCATORE || slegata(personaggio(p[1])))) dvGApriCollegata(p[1]);
    if (GIOCATORE && !['personaggio', 'dadi', 'grimorio', 'breviario', 'olografico', 'astronave', 'mappa', 'schermo-vivo', 'fonti'].includes(p[0])) html = vistaGiocatore();
    else switch (p[0]) {
      case 'campagna': html = vistaCampagna(p[1], p[2], p[3]); break;
      case 'sessione': html = vistaSessione(p[1], p[2] === 'modifica', q.get('evidenzia')); break;
      case 'personaggio': {
        const pg = personaggio(p[1]);
        if (q.get('doc')) docAperto[p[1]] = q.get('doc'); // dalla ricerca: apre quel documento
        html = p[2] === 'tavolo' && pg ? (regDi(pg).scheda === 'pf1' ? pf1.vistaTavolo(pg, regDi(pg)) : vistaTavoloGenerica(pg)) : vistaPersonaggio(p[1]);
        break;
      }
      case 'schermo': html = pf1.vistaSchermo(campagna(p[1])); break;
      case 'grimorio': html = personaggio(p[1]) && regDi(personaggio(p[1])).scheda === 'dnd' ? dnd.vistaGrimorio(personaggio(p[1])) : pf1.vistaGrimorio(personaggio(p[1]), p[2]); break;
      case 'breviario': html = personaggio(p[1]) && regDi(personaggio(p[1])).scheda === 'dnd' ? dnd.vistaBreviario(personaggio(p[1]), p[2]) : pf1.vistaBreviario(personaggio(p[1]), p[2]); break;
      case 'olografico': html = sf.vistaOlografico(personaggio(p[1]), p[2]); break;
      case 'astronave': html = vistaNave(p[1]); break;
      case 'mappa': html = vistaMappaGiocatore(); break;
      case 'schermo-vivo': html = vistaSchermoGiocatore(); break;
      case 'regolamenti': html = vistaRegolamenti(); break;
      case 'fonti': html = vistaFonti(); break;
      case 'help': html = vistaHelp(); break;
      case 'regolamento': html = vistaRegolamento(p[1]); break;
      case 'dadi': html = vistaDadi(); break;
      case 'cerca': html = vistaCerca(q.get('q') || ''); break;
      case 'impostazioni': html = vistaImpostazioni(); break;
      case 'archivio': html = vistaArchivio(); break;
      case 'schede': case 'entra': html = vistaSchede(); break;
      default: html = vistaCampagne();
    }
    // Tema grafico della campagna aperta: sci-fi tecnologico per Starfinder, rovine di Thassilon per Pathfinder 1, grimorio arcano per D&D 5e, cremisi e oro per Pathfinder 2, fantasy per il resto
    const cid = p[0] === 'campagna' || p[0] === 'schermo' ? p[1] : p[0] === 'sessione' ? sessione(p[1])?.campagnaId : p[0] === 'personaggio' ? personaggio(p[1])?.campagnaId : p[0] === 'astronave' ? nave(p[1])?.campagnaId : null;
    const cTema = cid ? campagna(cid) : null;
    if (cTema && !cTema.perGiocatore) ultimaCampagna = cid;
    const schedaTema = cTema ? regolamento(cTema.regolamentoId)?.scheda : p[0] === 'regolamento' ? regolamento(p[1])?.scheda : '';
    disegnaSfondo(SCHERMO || ['schermo', 'schermo-vivo', 'grimorio', 'breviario', 'olografico'].includes(p[0]) ? null : p[0] === 'personaggio' && immagineSfondo(personaggio(p[1])) ? personaggio(p[1]) : cTema);
    document.body.classList.toggle('tema-sf', schedaTema === 'sf' || p[0] === 'astronave' || p[0] === 'mappa');
    document.body.classList.toggle('tema-pf1', schedaTema === 'pf1'); // Rovine di Thassilon
    document.body.classList.toggle('tema-dnd', schedaTema === 'dnd'); // Grimorio arcano
    document.body.classList.toggle('tema-vsb', schedaTema === 'vsb'); // Vampiri: Secoli Bui, pergamena e sangue
    window.Scrittura?.temaReale?.(); // «Cavalieri e draghi», se scelto per questo gioco
    if (!SCHERMO && p[0] === 'personaggio' && personaggio(p[1]) && (GIOCATORE || slegata(personaggio(p[1])))) html = barraGiocatore(personaggio(p[1])) + html;
    // Master: PG collegato dal vivo (le modifiche fatte qui arrivano al telefono del giocatore)
    else if (!GIOCATORE && !SCHERMO && p[0] === 'personaggio' && dvM.codice && Object.values(dvM.giocatori).some((g) => g.pgId === p[1])) {
      html = `<div class="dv-avviso-master">📡 <b>Collegato dal vivo</b> (campagna online): la scheda la compila il giocatore; danni, cure, condizioni e le modifiche che fai qui arrivano anche a lui, subito o appena riapre la scheda. <button class="btn-piccolo" data-azione="sg-scrivi" data-uid="${esc(Object.entries(dvM.giocatori).find(([, g]) => g.pgId === p[1])[0])}">🤫 Scrivigli in segreto</button></div>` + html;
    }
    // Libro o breviario aperti nella stessa pagina (kit dei giocatori): pulsante per tornare alla scheda
    const libroInPagina = ['grimorio', 'breviario', 'olografico'].includes(p[0]) && !SCHERMO;
    if (libroInPagina) html = `<a class="grim-torna" href="#/personaggio/${esc(p[1] || '')}">← Torna alla scheda</a>${html}`;
    document.body.classList.toggle('modo-libro', libroInPagina);
    // Il libro cambia il titolo della finestra: uscendo si torna a quello della pagina
    if (!['grimorio', 'breviario', 'olografico'].includes(p[0])) document.title = TITOLO_PAGINA;
    document.body.classList.toggle('modo-olo', p[0] === 'olografico');
    // Scheda come documento di carta (preferenza di questo dispositivo)
    document.body.classList.toggle('vista-carta', p[0] === 'personaggio' && p[2] !== 'tavolo' && !SCHERMO && cartaAttiva());
    const contenuto = $('#contenuto');
    const eraA = contenuto.scrollTop;
    const intera = html + PIEDE_LICENZE();
    // Finestra dei giocatori: a ogni salvataggio del master arriva tutto, ma spesso qui non cambia niente
    if (SCHERMO && hash === ultimoSchermo.hash && intera === ultimoSchermo.html) return;
    if (SCHERMO) ultimoSchermo = { hash, html: intera };
    if (SCHERMO || html.includes('sn-fondo')) window.disegnaTenendo(contenuto, intera); else contenuto.innerHTML = intera;
    // Arrivando dalla ricerca: parola evidenziata nella pagina della lore
    if (p[0] === 'campagna' && p[2] === 'lore' && q.get('cerca')) evidenziaLore($('.lore-pagina:not(.lore-in-modifica) .lore-testo', contenuto), q.get('cerca'));
    if (p[0] === 'personaggio' && p[2] !== 'tavolo' && personaggio(p[1])) ordinaBlocchi(personaggio(p[1]), contenuto);
    // Sugli schermi larghi i blocchi si dispongono su più colonne (src/colonne-scheda.js), a grafica finita
    const sistemaScheda = p[0] === 'personaggio' && p[2] !== 'tavolo' ? $(`.colonna-scheda :is(${SCHEDA_SISTEMA})`, contenuto) : null;
    // Indice laterale della scheda (non nelle finestre per i giocatori, nei libri e nella vista da tavolo)
    if (p[0] === 'personaggio' && p[2] !== 'tavolo' && !SCHERMO && personaggio(p[1])) barraSalti(contenuto);
    else { document.getElementById('salti-scheda')?.remove(); document.body.classList.remove('con-salti', 'salti-aperti'); osservaSalti?.disconnect(); }
    if (p[0] === 'personaggio' && q.get('cerca')) evidenziaLore($('.doc-pg .lore-pagina:not(.lore-in-modifica) .lore-testo', contenuto), q.get('cerca'));
    const nuovaPagina = hash !== ultimoHash;
    ultimoHash = hash;
    let ritorno = nuovaPagina && !SCHERMO ? cron.arriva(hash, titoloPagina(hash), eraA) : null;
    if (nuovaPagina && ling) ritorno = ling.arriva(hash, eraA, ritorno !== null) ?? ritorno;
    renderBarra(p);
    if (!GIOCATORE && !SCHERMO) aggiornaBersaglio();
    seguiScheda(p);
    window.Grafica?.dopoRender(document); // icone, numeri di danno e cura (src/grafica.js)
    window.ColonneScheda?.aggancia(sistemaScheda, p[1]);
    window.Dadi3D?.aggancia(document); // il vassoio dei dadi 3D ritrova il suo canvas
    if (!SCHERMO) tastoIndietro();
    disegnaLinguette();
    if (nuovaPagina) {
      contenuto.scrollTop = 0;
      // Passaggio morbido tra le pagine (src/grafica.css)
      contenuto.classList.remove('gr-entra'); void contenuto.offsetWidth; contenuto.classList.add('gr-entra');
      const ev = $('.evidenziato', contenuto);
      if (ev) ev.scrollIntoView({ block: 'center' });
      // Tornando indietro si ritrova il punto di prima; di nuovo dopo poco, se le immagini hanno allungato la pagina
      if (ritorno) {
        contenuto.scrollTop = ritorno;
        const messo = contenuto.scrollTop;
        if (messo < ritorno - 2) setTimeout(() => { if (ultimoHash === hash && Math.abs(contenuto.scrollTop - messo) < 3) contenuto.scrollTop = ritorno; }, 250);
      }
      if (p[0] === 'sessione' && p[2] === 'modifica') {
        const ta = $('#testo-sessione');
        if (ta && !ta.value) ta.focus();
      }
      if (p[0] === 'cerca') { const el = $('#cerca-pagina'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    } else if (contenuto.scrollTop !== eraA) {
      // Stessa pagina ridisegnata: si resta dov'era. Con i blocchi su più colonne l'altezza manca finché non sono disposti e il browser risale
      contenuto.scrollTop = eraA;
    }
  }

  // ---------- Copia di sicurezza online (src/copia-online.js) ----------
  // Configurazione nei dati (S.copiaOnline = { codice }): così vale su tutti i PC che usano la stessa cartella dati.
  // Nel database: backup/<impronta del codice>/ultima (aggiornata 1 minuto dopo ogni modifica), giorni/<aaaa-mm-gg>
  // (una al giorno, si tengono le ultime 7) e indice (le date presenti).
  const CO = window.CopiaOnline;
  const co = { allegati: null, daRifare: false, timer: null, inCorso: false, ultima: 0, errore: '', giornoFatto: '', mostra: false, trovate: null, codiceCercato: '' };
  const GIORNI_TENUTI = 7;
  const oggi = () => new Date().toISOString().slice(0, 10);
  function programmaCopiaOnline(subito = false) {
    if (GIOCATORE || SCHERMO || !S.copiaOnline?.codice || !dvAttivo() || !CO) return;
    clearTimeout(co.timer);
    co.timer = setTimeout(caricaCopiaOnline, subito ? 0 : 60000);
  }
  async function caricaCopiaOnline() {
    if (co.inCorso) { co.daRifare = true; return; } // modifiche arrivate mentre si caricava: si riparte alla fine
    if (!S.copiaOnline?.codice) return;
    co.inCorso = true;
    try {
      const codice = S.copiaOnline.codice;
      const id = await CO.idDa(codice);
      const impacchetta = async () => ({ ...(await CO.cifra(S, codice)), quando: DV.ORA, pc: String(statoDati?.pc || '').slice(0, 80) });
      let pacchetto = await impacchetta();
      await DV.scrivi(`backup/${id}/ultima`, pacchetto); // prima i dati: gli allegati possono volerci minuti
      try {
        co.allegati = await CO.caricaAllegati({ DV, id, codice, dati: S, impronte: window.gdr?.allegatiImpronte, byte: window.gdr?.allegatoByte });
        await CO.segnaUsati(DV, id, 'ultima', S);
        if (co.allegati.cambiati) { pacchetto = await impacchetta(); await DV.scrivi(`backup/${id}/ultima`, pacchetto); }
      } catch (e) { co.allegati = { errore: String(e.message || e) }; }
      if (co.allegati.errore) registra(`copia online, allegati: ${co.allegati.errore}`);
      const g = oggi();
      if (co.giornoFatto !== g) {
        await DV.scrivi(`backup/${id}/giorni/${g}`, pacchetto);
        await CO.segnaUsati(DV, id, g, S);
        const indice = [...new Set([...((await DV.leggi(`backup/${id}/indice`)) || []), g])].sort();
        for (const vecchio of indice.slice(0, Math.max(0, indice.length - GIORNI_TENUTI))) { await DV.cancella(`backup/${id}/giorni/${vecchio}`); await DV.cancella(`backup/${id}/allegati-usati/${vecchio}`); }
        await DV.scrivi(`backup/${id}/indice`, indice.slice(-GIORNI_TENUTI));
        await CO.pulisciAllegati(DV, id);
        co.giornoFatto = g;
      }
      co.ultima = Date.now();
      co.errore = '';
      registra('copia online salvata');
    } catch (e) {
      co.errore = /401|403|Permission|permesso/i.test(String(e.message || e)) ? 'il database rifiuta la scrittura: vanno aggiornate le regole di Firebase (vedi sotto)' : String(e.message || e);
      registra(`copia online non riuscita: ${co.errore}`);
      if (!/regole di Firebase/.test(co.errore)) { clearTimeout(co.timer); co.timer = setTimeout(caricaCopiaOnline, 5 * 60000); } // rete assente: si riprova
    } finally {
      co.inCorso = false;
      if (co.daRifare) { co.daRifare = false; programmaCopiaOnline(); }
      if (location.hash.startsWith('#/impostazioni')) render();
    }
  }
  // Ripristino: scarica gli allegati che su questo dispositivo mancano. Restituisce quanti ne restano fuori
  async function allegatiDaOnline(id, codice, d) {
    const tutti = CO.conFile(d);
    if (!tutti.length) return 0;
    toast('📎 Scarico le immagini e i documenti del diario…');
    const scarica = (k) => CO.scaricaAllegato({ DV, id, codice, k });
    if (!window.gdr?.allegatoDeposita) return allegati.incorpora(d, { estrai: (nome) => scarica(tutti.find((x) => `allegati/${x.file}` === nome)?.online) });
    const file = [...new Set(tutti.map((x) => x.file))], qui = await window.gdr.allegatiImpronte(file, 100 * 1048576), nomi = {};
    let persi = 0;
    for (const f of file) {
      const miei = tutti.filter((y) => y.file === f), k = miei[0].online;
      let presente = !!qui[f];
      if (!presente || (k && await CO.chiaveAllegato(codice, qui[f].sha) !== k)) {
        try { const n = await window.gdr.allegatoDeposita(f, await scarica(k)); if (n !== f) nomi[f] = n; presente = true; } catch (e) { registra(`allegato non ripristinato (${f}): ${e.message || e}`); }
      }
      if (presente) for (const x of miei) delete x.dati; // la copia arrivata da un tablet non serve più
      else if (!miei[0].dati) persi++;
    }
    window.Backup.rinomina(d, { allegati: nomi });
    return persi;
  }
  function sezioneCopiaOnline() {
    if (!CO) return '';
    if (!dvAttivo()) return `<section class="pannello imp-dati"><h3>☁ Copia di sicurezza online</h3><p class="muto">Serve il database Firebase, che qui non è configurato.</p></section>`;
    const cod = S.copiaOnline?.codice;
    const ora = (t) => new Date(t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' });
    const trovate = co.trovate ? `<div class="co-trovate">${co.trovate.length ? co.trovate.map((x) => `<div class="pf-riga"><b>${esc(x.nome)}</b> <span class="muto">${[x.quando ? ora(x.quando) : '', x.pc ? `da ${esc(x.pc)}` : '', x.dimensione ? `${Math.max(1, Math.round(x.dimensione / 1024))} KB di dati` : ''].filter(Boolean).join(' · ')}</span>
        <button data-azione="co-ripristina" data-quale="${esc(x.chiave)}">↩ Ripristina questa</button></div>`).join('') : '<p class="oltre">Nessuna copia trovata con questo codice.</p>'}</div>` : '';
    const al = co.allegati, mb = (b) => `${(b / 1048576).toFixed(1).replace('.', ',')} MB`;
    const notaAllegati = !cod || !al ? '' : al.errore ? `<p class="oltre">⚠ Allegati non caricati tutti: ${esc(al.errore)}. Si riprova alla prossima modifica o con «Salva adesso».</p>`
      : al.online || al.fuori ? `<p>📎 Allegati online: <b>${al.online}</b> (${mb(al.byte)})${al.fuori ? ` · <b>${al.fuori}</b> non online (oltre 10 MB, spazio finito o file mancante)` : ''}</p>` : '';
    return `<section class="pannello imp-dati">
        <h3>☁ Copia di sicurezza online</h3>
        <p class="muto">Una copia di tutti i dati (campagne, diario, personaggi, astronavi, regolamenti) sul tuo database Firebase, <b>cifrata</b> con un codice di ripristino che hai solo tu: senza il codice nessuno può leggerla, nemmeno dalla console di Firebase. Si aggiorna da sola un minuto dopo ogni modifica, e ogni giorno ne resta una copia (le ultime ${GIORNI_TENUTI}). Ci vanno anche le immagini e i documenti del diario fino a 10 MB l'uno; la musica e i file più grandi no: per quelli c'è «Esporta backup».</p>
        ${notaAllegati}
        ${cod ? `<p>Codice di ripristino: <b class="co-codice">${co.mostra ? esc(cod) : esc(cod.slice(0, 4)) + '-••••-••••-••••-••••-••••'}</b>
            <button class="btn-mini" data-azione="co-mostra">${co.mostra ? 'Nascondi' : 'Mostra'}</button>${co.mostra ? ' <button class="btn-mini" data-azione="co-copia">📋 Copia</button>' : ''}</p>
          <p>${co.inCorso ? '⏳ Salvataggio in corso…' : co.errore ? `<span class="oltre">⚠ Ultimo tentativo non riuscito: ${esc(co.errore)}</span>` : co.ultima ? `✅ Ultima copia alle ${new Date(co.ultima).toLocaleTimeString('it-IT')}` : 'In attesa della prossima modifica (o premi «Salva adesso»).'}</p>
          <div class="barra-azioni"><button class="primario" data-azione="co-salva">☁ Salva adesso</button><button data-azione="co-disattiva">Disattiva</button></div>
          <p class="muto pf-aiuto">Scrivi il codice su carta o in un posto sicuro fuori da questo PC: se il PC si rompe, è l'unico modo per riavere i dati. Chi ha il codice può leggere la copia.</p>`
        : `<div class="barra-azioni"><button class="primario" data-azione="co-attiva">☁ Attiva la copia online</button></div>`}
        <details class="pf-alternativi"${co.trovate ? ' open' : ''}><summary>Ripristina da una copia online</summary>
          <form class="riga-form" data-form="co-cerca" autocomplete="off"><input name="codice" placeholder="Codice di ripristino (es. K7QM-2XRA-…)" value="${esc(co.codiceCercato)}" required>
            <button>Cerca le copie</button></form>
          ${trovate}
          <p class="muto pf-aiuto">Ripristinare <b>sostituisce tutti i dati di questo PC</b> con quelli della copia: prima conviene usare «Esporta backup».</p></details>
        <details class="pf-alternativi"><summary>Regole del database (da aggiornare una volta)</summary>
          <p class="muto">Nella console di Firebase › Realtime Database › Regole, accanto a «sessioni» serve anche questo blocco (il file completo è <b>firebase-regole.json</b> nella cartella del programma):</p>
          <pre class="co-regole">"backup": {
  "$id": {
    ".read": "auth != null && $id.length === 40",
    ".write": "auth != null && $id.length === 40"
  }
}</pre></details>
      </section>`;
  }

  // Stream Deck: indirizzi da copiare nei tasti (la guida completa è in «GUIDA Stream Deck.md» nella cartella del programma)
  function sezioneStreamDeck(sd) {
    if (!sd) return '';
    const base = `http://127.0.0.1:${sd.porta}`;
    const esempi = [['turno', 'Turno successivo'], ['ritarda', 'Ritarda chi è di turno'], ['iniziativa', 'Tira iniziativa mancanti'], ['annulla', 'Annulla l\'ultima azione nel tracker'], ['danno/5', '5 danni a chi è di turno'], ['cura/5', 'Cura 5 PF a chi è di turno'],
      ['schermo/alterna', 'Apre o chiude lo schermo dei giocatori'], ['salute', 'Salute sullo schermo sì/no'], ['tiri-schermo', 'Tiri sullo schermo sì/no'], ['via-messaggio', 'Toglie il messaggio'], ['via-scena', 'Toglie l\'immagine di scena'],
      ['dado/1d20', 'Tira 1d20 (o 2d6+3, 1d100…)'], ['vai/combattimento', 'Apre il combattimento (anche scena, diario, prima, personaggi, lore, dettagli, dadi…)']];
    return `<section class="pannello imp-dati">
        <h3>🎛 Stream Deck</h3>
        <p>${sd.attivo ? `Collegamento attivo: <b>${esc(base)}</b>` : sd.porta > 0 ? `<span class="oltre">Non attivo: ${esc(sd.errore || 'errore sconosciuto')}</span>` : 'Spento (porta 0 in config.json).'}</p>
        <p class="muto">Con il plugin gratuito <b>Web Requests</b> (o <b>API Ninja</b>) dello Stream Deck, ogni tasto chiama uno di questi indirizzi e l'app esegue il comando anche se non è in primo piano.
          I comandi del tracker valgono per la campagna aperta, altrimenti per quella con uno scontro in corso. Solo questo PC può usarli.</p>
        <table class="imp-sd">${esempi.map(([k, t]) => `<tr><td><code>${esc(base)}/${esc(k)}</code></td><td class="muto">${esc(t)}</td></tr>`).join('')}</table>
        <p class="muto pf-aiuto">Istruzioni passo passo nel file <b>GUIDA Stream Deck.md</b> nella cartella del programma.</p>
      </section>`;
  }
  // Archivio: backup su file, cartella dei dati, copia online e contenuto, in una pagina
  function vistaArchivio() {
    const s = statoDati;
    if (window.gdr?.statoDati && !s) window.gdr.statoDati().then((x) => { statoDati = x; render(); });
    const conta = [['📜', 'campagne', campagneVere().length], ['🗓', 'sessioni', S.sessioni.length], ['🧝', 'personaggi', S.personaggi.length],
      ['📚', 'regolamenti', S.regolamenti.length], ['🚀', 'astronavi', (S.astronavi || []).length]].filter(([, , n]) => n || true);
    const co = S.copiaOnline?.codice;
    return `<header class="intest"><h1>Archivio</h1><div class="intest-sotto">Backup, cartella dei dati e copie di sicurezza.</div></header>
      <div class="arc-conta">${conta.map(([ic, t, n]) => `<div class="arc-voce"><span>${ic}</span><b>${n}</b><small>${t}</small></div>`).join('')}</div>
      <div class="griglia arc-griglia">
        <section class="pannello arc-pannello">
          <h3>📦 Backup su file</h3>
          <p class="muto">Un file con tutto l'archivio (campagne, diario, personaggi, regolamenti), da tenere al sicuro o da portare su un altro PC.
            Importandolo, i dati attuali vengono sostituiti da quelli del file.</p>
          <div class="barra-azioni"><button class="primario" data-azione="esporta">⤓ Esporta backup</button><button data-azione="importa">⤒ Importa backup</button></div>
          ${s?.notaBackup ? `<p class="muto pf-aiuto">${esc(s.notaBackup)}</p>` : ''}
        </section>
        <section class="pannello arc-pannello">
          <h3>📁 Cartella dei dati</h3>
          ${s ? `<p class="imp-cartella"><b>${esc(s.cartella)}</b></p>
            <p class="muto">${s.tablet ? 'I dati restano nell\'app di questo tablet.' : s.locale ? 'Cartella locale di questo PC.' : 'Cartella scelta da te (ad esempio Google Drive).'}</p>`
            : `<p class="muto">${window.gdr?.statoDati ? 'Carico…' : 'In questa versione nel browser i dati restano nel browser di questo dispositivo: usa «Esporta backup» per metterli al sicuro.'}</p>`}
          <div class="barra-azioni">${window.gdr ? '<button data-azione="apri-cartella">Apri la cartella</button>' : ''}
            ${window.gdr?.statoDati ? '<a class="bottone" href="#/impostazioni" data-azione="imp-sezione" data-k="dati">Cambia cartella…</a>' : ''}</div>
        </section>
        <section class="pannello arc-pannello">
          <h3>☁ Copia di sicurezza online</h3>
          <p class="muto">${!CO ? 'Non disponibile in questa versione.' : co ? 'Attiva: ogni modifica viene copiata, cifrata, sul tuo database Firebase.' : 'Spenta. Con la copia online, se il PC si rompe ritrovi tutto con il codice di ripristino.'}</p>
          ${CO ? `<div class="barra-azioni"><a class="bottone${co ? '' : ' primario'}" href="#/impostazioni" data-azione="imp-sezione" data-k="dati">${co ? 'Gestisci la copia online…' : 'Attiva la copia online…'}</a></div>` : ''}
        </section>
      </div>
      ${window.Cestino.vista(S, esc)}`;
  }
  let impSezione = (() => { try { return localStorage.getItem('impostazioni-sezione') || ''; } catch { return ''; } })();
  function vistaImpostazioni() {
    const s = statoDati;
    if (!window.gdr?.statoDati) return '<header class="intest"><h1>Impostazioni</h1></header><p class="vuoto">Le impostazioni dei dati sono disponibili solo nell\'app.</p>';
    if (!s) { window.gdr.statoDati().then((x) => { statoDati = x; render(); }); return '<p class="muto">Carico…</p>'; }
    const l = s.lucchetto;
    // App per tablet Android: i dati stanno nella memoria dell'app; tra PC e tablet passano con la copia online
    if (s.tablet) {
      return `<header class="intest"><h1>Impostazioni</h1></header>
      <section class="pannello imp-dati">
        <h3>Dove sono salvati i dati</h3>
        <p class="imp-cartella"><b>${esc(s.cartella)}</b></p>
        <p class="muto">I dati restano nell'app di questo tablet (si perdono solo disinstallandola). Per lavorare anche sul PC usa la <b>copia di sicurezza online</b> qui sotto:
          sul PC premi «Salva adesso», qui «Ripristina» con lo stesso codice (e viceversa quando torni al PC). Un dispositivo alla volta.</p>
        <p class="muto">${s.notaBackup ? esc(s.notaBackup) : '«Esporta backup» salva un file nella cartella <b>Documenti/Cronache del Master</b> del tablet; «Importa backup» apre un file scelto da te.'}</p>
      </section>
      ${sezioneAccount()}
      ${sezioneCartellaDati()}
      ${sezioneCopiaOnline()}`;
    }
    // Pannelli divisi per categoria, una scheda alla volta
    const categorie = [
      ['dati', '💾 Dati e copie', `      <section class="pannello imp-dati">
        <h3>Dove sono salvati i dati</h3>
        <p class="imp-cartella"><b>${esc(s.cartella)}</b></p>
        <p class="muto">${s.locale ? 'Cartella locale di questo PC: i dati si vedono solo qui.' : 'Cartella scelta da te: se è dentro Google Drive, i dati si sincronizzano su tutti i PC che la usano.'}
          ${s.usaLocale ? '<br><span class="oltre">La cartella scelta non era raggiungibile: in questa sessione stai usando i dati locali.</span>' : ''}</p>
        <div class="barra-azioni">
          <button class="primario" data-azione="dati-cambia" data-modo="scegli" ${s.solaLettura ? 'disabled' : ''}>☁ Scegli una cartella (es. Google Drive)…</button>
          ${!s.locale ? `<button data-azione="dati-cambia" data-modo="locale" ${s.solaLettura ? 'disabled' : ''}>Torna alla cartella locale</button>` : ''}
          <button data-azione="apri-cartella">Apri la cartella</button>
        </div>
        <p class="muto pf-aiuto">Scegliendo una cartella nuova, i dati di questo PC vengono copiati lì (anche la musica). Se la cartella contiene già i dati salvati da un altro PC, puoi usare quelli. Sugli altri PC scegli la stessa cartella: troverai le stesse campagne.</p>
      </section>
      ${sezioneCopiaOnline()}
      <section class="pannello imp-dati">
        <h3>Uso su più PC</h3>
        <p>Questo PC: <b>${esc(s.pc)}</b>${s.solaLettura ? ' · <span class="oltre">aperto in sola lettura</span>' : ''}</p>
        <p class="muto">${s.locale ? 'Con la cartella locale il controllo tra PC non serve.' : l ? `Dati aperti ora da: <b>${esc(l.pc)}</b> (ultimo segnale alle ${new Date(l.aggiornato).toLocaleTimeString('it-IT')}).` : 'Nessun altro PC li ha aperti.'}</p>
        <ul class="muto imp-regole">
          <li>Usa l'app su <b>un PC alla volta</b>: se la apri dove è già aperta, ti propone la sola lettura.</li>
          <li>Prima di passare all'altro PC, <b>chiudi l'app</b> e aspetta che Google Drive finisca di sincronizzare (icona di Drive senza frecce).</li>
          <li>Se un altro PC modifica i dati mentre lavori, le tue modifiche non vanno perse: vengono salvate in una copia «dati.conflitto…» nella cartella.</li>
          <li>Il registro diagnostico (registro.log) resta su ogni PC, nella cartella dell'app.</li>
        </ul>
      </section>`],
      ['giocatori', '🎁 Giocatori e tablet', `      <section class="pannello imp-dati">
        <h3>Kit per i giocatori</h3>
        <p class="muto">Una versione ridotta dell'app che i giocatori aprono nel browser (Chrome o Edge), senza installare nulla: creano il personaggio con le stesse schede automatiche e ti mandano il file, che importi dalla scheda <b>Personaggi</b> della campagna (📥 Importa la scheda di un giocatore).</p>
        <div class="barra-azioni"><button class="primario" data-azione="kit-crea">🎁 Crea il kit per i giocatori…</button>
          <button data-azione="kit-crea-web">📱 Prepara il kit per tablet e telefoni…</button></div>
        <p class="muto pf-aiuto"><b>Per PC:</b> comparirà la cartella «Cronache del Master - scheda giocatore». Comprimila (tasto destro › Invia a › Cartella compressa) e mandala ai giocatori, o mettila su Google Drive.<br>
          <b>Per tablet e telefoni (Android, iPhone, iPad):</b> se la cartella «… (tablet e telefoni)» è già collegata a GitHub, il pulsante la rigenera e carica subito la nuova versione sul sito (il link viene copiato); altrimenti la crea da pubblicare a mano (istruzioni nel LEGGIMI). I giocatori aprono il link e installano la scheda con «Aggiungi alla schermata Home»; poi funziona anche senza connessione e si aggiorna da sola.<br>
          In entrambi i kit i mostri del tuo Manuale dei Mostri non vengono inclusi, e il file della scheda è lo stesso.<br>
          <b>La tua app per iPad e tablet:</b> lo stesso pulsante pubblica anche l'app del master all'indirizzo del sito seguito da <b>master/</b> (solo il programma, i dati restano nel dispositivo): su iPad aprila in Safari › Condividi › «Aggiungi alla schermata Home».</p>
      </section>
      ${window.gdr?.creaApk ? `<section class="pannello imp-dati">
        <h3>App Android per il tuo tablet</h3>
        <p class="muto">Salva il programma su GitHub, fa costruire a GitHub l'app aggiornata (5-8 minuti) e la scarica nella cartella <b>Documenti › Cronache del Master - app Android</b>, che si apre da sola alla fine. Puoi continuare a usare il programma mentre aspetti.</p>
        <div class="barra-azioni"><button class="primario" data-azione="apk-crea" ${apk.inCorso ? 'disabled' : ''}>🤖 ${apk.inCorso ? 'Costruzione in corso…' : 'Crea l\'app Android aggiornata'}</button>
          <span class="muto" id="apk-stato">${esc(apk.stato)}</span></div>
        <p class="muto pf-aiuto">Sul tablet: copia il file (Drive, cavo USB…), aprilo e premi <b>Installa</b>: va sopra la versione vecchia e i dati restano. Non disinstallare l'app prima di aggiornarla.</p>
      </section>` : ''}
`],
      ['account', '👤 Account', `${sezioneAccount()}
      ${sezioneAdmin()}`],
      ['aspetto', '🎨 Aspetto', `<section class="pannello imp-dati">
        <h3>Aspetto e leggibilità</h3>
        <p class="muto">Zoom della pagina, carattere e grandezza dei testi, colori chiari o scuri, effetti grafici (particelle, numeri di danno, lampi dei dadi), tema di Pathfinder 1, D&amp;D 5e e Vampiri. Valgono solo su questo dispositivo.</p>
        <div class="barra-azioni"><button class="primario" data-azione="scrittura-apri">Aa Apri zoom, caratteri e colori</button></div>
      </section>`],
      ['strumenti', '🎛 Strumenti', `${sezioneStreamDeck(s.streamDeck)}`],
    ].filter(([, , h]) => h.trim());
    const scelta = categorie.find(([k]) => k === impSezione) || categorie[0];
    return `<header class="intest"><h1>Impostazioni</h1><div class="intest-sotto">Backup e cartella dei dati anche in <a href="#/archivio">Archivio</a>.</div></header>
      <nav class="imp-schede" aria-label="Categorie delle impostazioni">${categorie.map(([k, t]) => `<button data-azione="imp-sezione" data-k="${k}"${k === scelta[0] ? ' class="attiva" aria-current="page"' : ''}>${t}</button>`).join('')}</nav>
      ${scelta[2]}`;
  }

  // Barra laterale ridotta alle icone: preferenza di questo dispositivo. Le campagne diventano due lettere
  // Sui tablet (finestra stretta) è sempre ridotta: aperta sta sopra la pagina e si richiude da sola
  const barraStretta = window.matchMedia?.('(max-width: 1000px)');
  let barraSopra = false;
  function barraRidotta(cambia) {
    const h = document.documentElement, stretta = !!barraStretta?.matches && !GIOCATORE;
    let si = false;
    if (stretta) { if (cambia) barraSopra = !barraSopra; si = !barraSopra; } else barraSopra = false;
    h.classList?.toggle?.('barra-sopra', stretta && barraSopra);
    if (!stretta) try { if (cambia) localStorage.setItem('barra-ridotta', localStorage.getItem('barra-ridotta') === '1' ? '0' : '1'); si = localStorage.getItem('barra-ridotta') === '1'; } catch { si = !!cambia && !h.classList.contains('barra-ridotta'); }
    h.classList?.toggle?.('barra-ridotta', si);
    const b = $('#barra-riduci');
    if (b) { b.setAttribute('aria-expanded', String(!si)); b.textContent = si ? '»' : '«'; b.title = si ? 'Allarga la barra laterale' : 'Riduci la barra laterale alle icone'; }
    for (const a of document.querySelectorAll('#nav a')) a.title = si ? a.textContent.trim() : '';
  }
  const chiudiBarraSopra = () => { if (barraSopra) { barraSopra = false; barraRidotta(); } };
  if (!GIOCATORE) {
    barraStretta?.addEventListener?.('change', () => barraRidotta());
    window.addEventListener('hashchange', chiudiBarraSopra);
    document.addEventListener('click', (e) => { if (!e.target.closest?.('#barra') || e.target.closest('#barra a')) chiudiBarraSopra(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiBarraSopra(); });
  }
  // I menu «⋯» delle schede si chiudono toccando altrove o scegliendo una voce
  document.addEventListener('click', (e) => { for (const m of document.querySelectorAll?.('details.menu-altro[open]') || []) if (!e.target.closest?.('summary') || !m.contains(e.target)) m.open = false; });
  // L'emblema in fondo alla barra si vede solo se sotto le campagne resta posto
  function spazioEmblema() {
    const b = $('#barra'), c = $('#barra-campagne');
    if (!b?.getBoundingClientRect || !c?.getBoundingClientRect) return;
    b.classList.toggle('senza-emblema', c.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom - 280);
  }
  if (typeof ResizeObserver === 'function') { const o = new ResizeObserver(spazioEmblema); for (const q of ['#barra', '#barra-campagne']) if ($(q)) o.observe($(q)); }

  function renderBarra(p) {
    if (!GIOCATORE) barraRidotta();
    setTimeout(postoAvviso, 0);
    if (GIOCATORE) {
      const miei = S.personaggi.slice().sort((a, b) => a.nome.localeCompare(b.nome));
      $('#barra-campagne').innerHTML = `<a href="#/giocatore" class="${p[0] !== 'personaggio' ? 'attiva' : ''}">◆ I miei personaggi</a>${miei.map((x) => `<a href="#/personaggio/${x.id}" class="${p[0] === 'personaggio' && p[1] === x.id ? 'attiva' : ''}">${esc(x.nome)}</a>`).join('')}<a href="#/dadi" class="${p[0] === 'dadi' ? 'attiva' : ''}">🎲 Tiradadi</a><a href="#/fonti" class="${p[0] === 'fonti' ? 'attiva' : ''}">📜 Wiki, crediti e licenze</a>`;
      return;
    }
    const sez = { campagna: 'campagne', sessione: 'campagne', personaggio: 'campagne', regolamento: 'fonti', regolamenti: 'fonti' }[p[0]] || p[0] || 'campagne';
    const nav = p[0] === 'personaggio' && slegata(personaggio(p[1])) || p[0] === 'campagna' && campagna(p[1])?.perGiocatore || p[0] === 'schermo-vivo' ? 'schede' : sez;
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('attiva', a.dataset.nav === nav));
    let cid = null;
    if (p[0] === 'campagna') cid = p[1];
    if (p[0] === 'sessione') cid = sessione(p[1])?.campagnaId;
    if (p[0] === 'personaggio') cid = personaggio(p[1])?.campagnaId;
    const attive = ordinaCampagne(campagneVere().filter((c) => c.stato !== 'Conclusa'));
    $('#barra-campagne').innerHTML = attive.map((c) => `<a href="#/campagna/${c.id}/diario" class="${c.id === cid ? 'attiva' : ''}" title="${esc(c.nome)}"><span class="camp-sigla" aria-hidden="true">${esc(sigla(c))}</span><span class="camp-nome">${esc(c.nome)}</span></a>`).join('')
      || '<span class="muto">Nessuna campagna attiva</span>';
  }

  // ================= Kit del giocatore: schede da compilare e file da mandare al master =================
  const FORMATO_SCHEDA = 'cronache-del-master/personaggio';
  function campagnaGiocatore(regId) {
    let c = S.campagne.find((x) => x.regolamentoId === regId && x.perGiocatore);
    if (!c) {
      const r = regolamento(regId);
      c = { id: uid(), nome: `Schede ${r?.nome || ''}`.trim(), regolamentoId: regId, master: '', stato: 'Attiva', descrizione: '', creata: Date.now(), perGiocatore: true };
      S.campagne.push(c);
    }
    return c;
  }
  // Elenco delle astronavi della campagna (Starfinder)
  function schedaAstronavi(c) {
    const navi = S.astronavi.filter((x) => x.campagnaId === c.id);
    const pg = personaggiDi(c.id);
    return `<div class="barra-azioni"><button class="primario" data-azione="nv-nuova" data-campagna="${c.id}">🚀 Nuova astronave</button></div>
      ${navi.length ? `<div class="griglia">${navi.map((v) => { const k = nv.calcola(v, pg); return `<a class="scheda" href="#/astronave/${v.id}">
          <div class="scheda-titolo">🚀 ${esc(v.nome)}</div>
          <div class="scheda-sotto">${esc(v.struttura || 'struttura da scegliere')} · categoria ${esc(v.categoria)} · PS ${k.psMax - (v.combattimento?.danni || 0)}/${k.psMax} · CA ${k.ca} · AB ${k.ab}</div></a>`; }).join('')}</div>`
        : '<p class="muto">Nessuna astronave. Creane una: struttura, sistemi e armi si scelgono dal wiki, con i Punti Costruzione e l\'energia controllati da soli.</p>'}
      ${navi.length ? mp.vista(c) : ''}
      <p class="muto pf-aiuto">L'equipaggio si sceglie tra i personaggi della campagna: le prove di ogni ruolo vengono dalle loro schede. Per farla vedere ai giocatori, apri l'astronave e premi «💾 File per i giocatori»: lo importano nel kit con «📥 Importa scheda».</p>`;
  }
  function vistaNave(id) {
    const v = nave(id);
    if (!v) return nonTrovato();
    const c = campagna(v.campagnaId), altrui = GIOCATORE || (!c && !!v._personaggi); // arrivata dal master con cui si gioca
    return `<div class="briciole">${c ? `<a href="#/campagne">Campagne</a> › <a href="#/campagna/${c.id}/astronavi">${esc(c.nome)}</a>` : `<a href="${CASA}">Le mie schede</a>`}</div>
      <header class="intest"><h1>🚀 ${esc(v.nome)}</h1>
        <div class="intest-sotto">Astronave · Starfinder${altrui ? (v.dalVivo ? ' · 📡 si aggiorna da sola dalla campagna del master' : ' · copia mandata dal master (si aggiorna con un file nuovo o collegandosi alla campagna con l\'ID)') : ''}</div>
        <div class="barra-azioni">${altrui ? `${linkMappa()}${GIOCATORE ? '' : `<button class="btn-cestino" data-azione="nv-elimina" data-id="${v.id}" title="Elimina l'astronave">🗑</button>`}` : `<button data-azione="nv-esporta" data-id="${v.id}" title="Salva il file dell'astronave da mandare ai giocatori">💾 File per i giocatori</button>
          <button class="btn-cestino" data-azione="nv-elimina" data-id="${v.id}" title="Elimina l'astronave">🗑</button>`}</div></header>
      ${nv.vista(v, { personaggi: equipaggioDi(v), sola: altrui })}`;
  }
  // Kit: mappa del combattimento ricevuta dalla sessione dal vivo (in sola lettura; toccando una nave si vedono archi e bersagli)
  const mappaDalVivo = { battaglia: null };
  // Schermo dei giocatori ricevuto dalla sessione dal vivo (iniziativa, turno, messaggi, tiri, scena)
  const schermoDalVivo = { dati: null, scena: '', sfondo: '', figure: {} };
  const linkSchermo = () => (schermoDalVivo.dati ? '<a class="btn-piccolo primario" href="#/schermo-vivo">📺 Schermo del tavolo</a>' : '');
  function vistaSchermoGiocatore() {
    return `<div class="barra-azioni"><a class="bottone" href="${CASA}">← I miei personaggi</a>${dvG.pgId ? `<a class="bottone" href="#/personaggio/${dvG.pgId}">La mia scheda</a>` : ''}</div>
      ${pf1.renderSchermo(schermoDalVivo.dati, { fidato: false, scena: schermoDalVivo.scena, sfondo: schermoDalVivo.sfondo, figure: schermoDalVivo.figure, mioPg: dvG.pgId })}`;
  }
  const linkMappa = () => (mappaDalVivo.battaglia ? '<a class="btn-piccolo primario" href="#/mappa">🗺 Mappa del combattimento</a>' : '');
  function vistaMappaGiocatore() {
    const b = mappaDalVivo.battaglia;
    if (!b) return '<header class="intest"><h1>🗺 Mappa del combattimento</h1></header><p class="muto">Nessuna mappa in questo momento: compare qui quando il master mette le astronavi sulla mappa.</p>';
    return `<div class="briciole"><a href="${CASA}">Le mie schede</a></div>
      <header class="intest"><h1>🗺 Mappa del combattimento</h1><div class="intest-sotto">📡 dal vivo: la muove il master. Tocca una nave per vedere i suoi archi di fuoco e chi può colpire.</div></header>
      ${mp.vista({ id: 'dalvivo', battaglia: b }, { sola: true })}`;
  }
  const FORMATO_NAVE = 'cronache-del-master/astronave';
  function esportaNave(v) {
    const copia = JSON.parse(JSON.stringify(v));
    delete copia._personaggi;
    delete copia.dalVivo;
    // Con l'astronave viaggiano le schede dell'equipaggio, così il kit mostra le loro prove
    const ids = new Set(Object.values(v.equipaggio || {}).flat().filter(Boolean));
    const pers = personaggiDi(v.campagnaId).filter((p) => ids.has(p.id)).map((p) => { const x = senzaLocali(p); delete x.campagnaId; return x; });
    const contenuto = JSON.stringify({ formato: FORMATO_NAVE, versione: 1, esportato: new Date().toISOString(), nave: copia, personaggi: pers }, null, 1);
    const nomeFile = `${(v.nome || 'astronave').replace(/[\\/:*?"<>|]+/g, ' ').trim()} - astronave.json`;
    if (window.KIT_WEB && navigator.share && navigator.canShare) {
      const file = new File([contenuto], nomeFile, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: nomeFile }).catch((e) => { if (e?.name !== 'AbortError') scaricaScheda(contenuto, nomeFile); }); return; }
    }
    scaricaScheda(contenuto, nomeFile);
  }

  // Versione del master: le sue schede da giocatore, slegate dalle campagne
  function vistaSchede() {
    const mie = schedeMie().slice().sort((a, b) => a.nome.localeCompare(b.nome));
    const regs = S.regolamenti.filter((r) => r.scheda).concat(S.regolamenti.filter((r) => !r.scheda));
    const daPortare = campagneVere().map((c) => [c, personaggiDi(c.id).filter((x) => x.tipo === 'PG')]).filter(([, l]) => l.length);
    const navi = S.astronavi.filter((v) => v._personaggi && !campagna(v.campagnaId));
    return `<header class="intest"><h1>Schede Giocatore</h1><div class="intest-sotto">I personaggi che giochi tu, slegati dalle tue campagne.</div></header>
      ${mie.length ? `<div class="griglia">${mie.map((x) => { const v = legate()[x.id]; return `<a class="scheda" href="#/personaggio/${x.id}">
          <div class="scheda-titolo"><span class="ritratto ritratto-piccolo">${ritratto(x)}</span>${esc(x.nome)}</div>
          <div class="scheda-sotto">${esc(regDi(x)?.nome || '')}</div>
          <div class="scheda-sotto">${v ? `🌐 ${esc(v.nome || 'Campagna online')} · ${esc(v.id)}` : '<span class="muto">non collegata</span>'}</div></a>`; }).join('')}</div>` : '<p class="vuoto">Nessuna scheda ancora: creane una, importala o entra nella campagna di un altro master.</p>'}
      ${linkMappa() || linkSchermo() ? `<div class="barra-azioni">${linkSchermo()}${linkMappa()}</div>` : ''}
      ${sezioneEntraCampagna()}
      <section class="pannello giocatore-sez"><h3>Nuova scheda</h3>
        <form class="riga-form" data-form="giocatore-nuovo" autocomplete="off">
          <input name="nome" placeholder="Nome del personaggio" required>
          <select name="reg" aria-label="Regolamento">${opzioni(regs.map((r) => [r.id, r.nome]))}</select>
          <button class="primario">Crea il personaggio</button>
          <button type="button" data-azione="giocatore-carica" title="Carica il file di una scheda già fatta">📥 Importa scheda</button>
        </form></section>
      ${daPortare.length ? `<section class="pannello giocatore-sez"><h3>Porta qui da una tua campagna</h3>
        <form class="riga-form" data-form="scheda-sposta" autocomplete="off"><input type="hidden" name="camp" value="mie">
          <select name="pg" aria-label="Personaggio">${daPortare.map(([c, l]) => `<optgroup label="${esc(c.nome)}">${opzioni(l.map((x) => [x.id, x.nome]))}</optgroup>`).join('')}</select>
          <button>Sposta qui</button></form>
        <p class="muto pf-aiuto">La scheda esce dalla campagna e resta uguale. Dalla scheda puoi rimetterla in una campagna quando vuoi.</p></section>` : ''}
      ${navi.length ? `<h2>Astronavi ricevute</h2><div class="griglia">${navi.map((v) => `<a class="scheda" href="#/astronave/${v.id}"><div class="scheda-titolo">🚀 ${esc(v.nome)}</div></a>`).join('')}</div>` : ''}`;
  }
  // Tra le Schede Giocatore e le campagne, nei due versi (a = 'mie' oppure l'id della campagna)
  function spostaScheda(p, a) {
    const dest = p && (a === 'mie' ? campagnaGiocatore(campagna(p.campagnaId)?.regolamentoId) : campagna(a));
    const gioco = (c) => regolamento(c?.regolamentoId)?.scheda || c?.regolamentoId;
    const no = window.SchedeMie.sposta(S, p, dest, gioco(campagna(p?.campagnaId)) === gioco(dest));
    if (no) { toast(`<b>${esc(p?.nome || 'Scheda')}</b> non si può spostare: ${esc(no)}`, 'errore'); return; }
    // «Lascia com'era» riporta le modifiche, non lo spostamento
    const segna = (x) => { if (!x || !personaggio(x.id || p.id)) return; for (const k of ['foto', 'uscita']) if (x[k]) { const f = JSON.parse(x[k]); f.campagnaId = personaggio(f.id)?.campagnaId || dest.id; x[k] = JSON.stringify(f); } };
    segna(schedaAperta);
    for (const x of schedeDietro.values()) segna(x);
    if (a !== 'mie') { delete legate()[p.id]; if (dvG.pgId === p.id) scollegaScheda(); }
    salva();
    render();
    toast(a === 'mie' ? `<b>${esc(p.nome)}</b> ora è tra le Schede Giocatore` : `<b>${esc(p.nome)}</b> ora è nella campagna <b>${esc(dest.nome)}</b>`);
  }
  function vistaGiocatore() {
    const miei = S.personaggi.slice().sort((a, b) => a.nome.localeCompare(b.nome));
    const regs = S.regolamenti.filter((r) => r.scheda).concat(S.regolamenti.filter((r) => !r.scheda));
    // Kit per tablet e telefoni aperto nel browser (non ancora installato): come metterlo nella schermata Home
    const installata = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const installa = window.KIT_WEB && !installata ? `<section class="pannello giocatore-sez giocatore-installa"><h3>📱 Installa la scheda</h3>
        <p>${ios ? 'Tocca il tasto <b>Condividi</b> (il quadrato con la freccia) e poi <b>«Aggiungi alla schermata Home»</b>.' : 'Apri il menu del browser (⋮) e scegli <b>«Installa app»</b> o <b>«Aggiungi a schermata Home»</b>.'}
        La scheda diventa un'app e funziona anche senza connessione.</p>
        ${ios ? '<p class="muto pf-aiuto">Fallo prima di creare il personaggio: su iPhone e iPad l\'app installata e Safari tengono i dati separati.</p>' : ''}</section>` : '';
    return `<header class="intest"><h1>La mia scheda</h1>
        <div class="intest-sotto">Crea il tuo personaggio con la scheda automatica, compilala e poi salva il file da mandare al master.</div></header>
      ${installa}
      ${sezioneEntraCampagna()}
      <section class="pannello giocatore-sez"><h3>Nuovo personaggio</h3>
        <form class="riga-form" data-form="giocatore-nuovo" autocomplete="off">
          <input name="nome" placeholder="Nome del personaggio" required>
          <select name="reg" aria-label="Regolamento">${opzioni(regs.map((r) => [r.id, r.nome]))}</select>
          <input name="giocatore" placeholder="Il tuo nome (giocatore)">
          <button class="primario">Crea il personaggio</button>
          <button type="button" data-azione="giocatore-carica" title="Carica il file di una scheda già fatta (tua o rimandata dal master)">📥 Importa scheda</button>
        </form>
        <p class="muto pf-aiuto">Scegli il regolamento della campagna: il master ti dirà quale. Hai già il file di una scheda? Usa «Importa scheda».</p></section>
      ${miei.length ? `<h2>I miei personaggi</h2><div class="griglia">${miei.map((x) => `<a class="scheda" href="#/personaggio/${x.id}">
          <div class="scheda-titolo"><span class="ritratto ritratto-piccolo">${ritratto(x)}</span>${esc(x.nome)}</div>
          <div class="scheda-sotto">${esc(regDi(x)?.nome || '')}${x.giocatore ? ` · ${esc(x.giocatore)}` : ''}</div></a>`).join('')}</div>` : ''}
      ${linkMappa() || linkSchermo() ? `<div class="barra-azioni">${linkSchermo()}${linkMappa()}</div>` : ''}
      ${S.astronavi.length ? `<h2>Astronavi</h2><div class="griglia">${S.astronavi.map((v) => `<a class="scheda" href="#/astronave/${v.id}"><div class="scheda-titolo">🚀 ${esc(v.nome)}</div><div class="scheda-sotto">${esc(v.struttura || '')}</div></a>`).join('')}</div>` : ''}
      ${sezioneCartellaSchede()}
      <section class="pannello giocatore-sez"><h3>Hai già un file della scheda?</h3>
        <p class="muto">Se il master ti ha rimandato la scheda, o vuoi continuarla da un altro computer, caricala qui.</p>
        <button data-azione="giocatore-carica">📥 Importa scheda</button></section>
      ${S.cestino?.length ? window.Cestino.vista(S, esc) : ''}
      ${dichiarazioneFonti()}
      <section class="pannello giocatore-sez"><h3>Come funziona</h3><ol class="giocatore-passi">
        <li>Crea il personaggio e compila la scheda: i valori si calcolano da soli e tutto resta salvato in questo browser.</li>
        <li>Quando hai finito premi <b>💾 Salva il file per il master</b>: ${window.KIT_WEB ? 'si apre la condivisione (WhatsApp, email, Drive…), oppure il file finisce nei <i>Download</i>' : 'il file finisce nella cartella <i>Download</i>'}.</li>
        <li>Manda quel file al master (email, WhatsApp, Drive…): lui lo carica nel suo programma.</li>
        <li>Le descrizioni del wiki (talenti, incantesimi…) qui non si aprono: usa il link al wiki, se c'è, oppure chiedi al master.</li>
      </ol></section>`;
  }
  // Versione dei giocatori al computer (Chrome/Edge): le schede si salvano da sole in una cartella scelta
  function sezioneCartellaSchede() {
    if (!CW) return '';
    const s = CW.stato('schede');
    return `<section class="pannello giocatore-sez"><h3>📁 Salva le schede in una cartella</h3>
        ${s.permesso === 'ok' ? `<p>Le schede si salvano da sole nella cartella <b>${esc(s.nome)}</b> a ogni modifica, come file «Nome - scheda.json».</p>`
          : s.permesso === 'ricollega' ? `<p>La cartella <b>${esc(s.nome)}</b> è ricordata, ma il browser chiede di nuovo il permesso.</p>`
            : '<p class="muto">Scegli una cartella del computer, anche solo locale (ad esempio Documenti), oppure una cartella di Google Drive condivisa con il master: ogni scheda ci finisce da sola come file.</p>'}
        <div class="barra-azioni">
          ${s.permesso === 'ricollega' ? '<button class="primario" data-azione="cw-ricollega" data-k="schede">🔗 Ricollega la cartella</button>' : ''}
          <button${s.permesso === 'nessuna' ? ' class="primario"' : ''} data-azione="cw-schede-scegli">📁 ${s.permesso === 'nessuna' ? 'Scegli la cartella…' : 'Cambia cartella…'}</button>
          ${s.permesso !== 'nessuna' ? '<button data-azione="cw-dimentica" data-k="schede">Smetti di usarla</button>' : ''}
        </div>
        <p class="muto pf-aiuto">Funziona solo al computer con Chrome o Edge. Le schede restano salvate anche in questo browser.</p></section>`;
  }
  // App del master aperta dal browser al computer: la stessa cartella dati dell'app del PC
  // Account dell'app del master dal browser: chi è entrato, stato dell'invio online, Esci
  function statoAccount() {
    const st = ACC.stato;
    if (st.inviando) return 'Invio online in corso…';
    if (st.errore) return `Non riesco a mandare online le modifiche (${st.errore}): ci riprovo al prossimo salvataggio.`;
    if (ACC.sospeso()) return 'Modifiche in attesa di andare online (partono dopo qualche secondo).';
    return st.ultimo ? `Tutto online (ultimo invio o lettura alle ${new Date(st.ultimo).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}).` : 'Tutto online.';
  }
  const acc = { copie: null, errore: '' }; // versioni sostituite, lette quando si chiedono
  function sezioneAccount() {
    if (!ACC) return '';
    const u = ACC.utente();
    if (!u) {
      return `<section class="pannello imp-dati"><h3>Account</h3>
        <p class="muto">Non sei entrato con un account: i dati restano solo ${window.gdr?.web ? 'in questo browser' : 'nella cartella dei dati di questo PC'}. Con un account li ritrovi da qualsiasi computer o tablet, anche nell'app del master dal browser.</p>
        <button class="btn-primario" data-azione="acc-entra">👤 Entra o crea un account</button></section>`;
    }
    return `<section class="pannello imp-dati"><h3>Account</h3>
      <p>Sei entrato come <b>${esc(u.nome)}</b>. I dati stanno online nel tuo account (database Firebase del progetto, leggibili solo da te) e una copia ${window.gdr?.web ? 'su questo dispositivo' : 'nella cartella dei dati di questo PC'}.</p>
      <p class="muto" id="acc-stato">${esc(statoAccount())}</p>
      <p class="muto">Quando torni sull'app, i dati salvati da un altro dispositivo arrivano da soli. Se hai modifiche non ancora mandate su tutti e due, l'app chiede quale versione tenere.</p>
      <button data-azione="acc-invia">⬆ Manda online adesso</button> <button data-azione="acc-esci">Esci dall'account</button>
      <h4>Versioni sostituite</h4>
      <p class="muto">Ogni volta che una versione prende il posto di un'altra, quella di prima si conserva qui.</p>
      ${acc.errore ? `<p class="oltre">${esc(acc.errore)}</p>` : ''}${acc.copie ? acc.copie.length ? `<ul class="acc-copie">${acc.copie.map((x) => `<li><b>${quando(x.quando)}</b> <span class="muto">${kb(x.dimensione)}</span> <button class="btn-piccolo" data-azione="acc-copia-usa" data-k="${esc(x.k)}">↩ Recupera</button> <button class="btn-piccolo" data-azione="acc-copia-file" data-k="${esc(x.k)}" title="Un file di backup: con «Importa» puoi riprendere solo alcune campagne">⬇ Scarica</button></li>`).join('')}</ul>` : '<p class="muto">Nessuna.</p>' : '<button data-azione="acc-copie">🕘 Mostra le versioni sostituite</button>'}</section>`;
  }
  // Amministrazione degli account dei master (solo app del PC): la chiave dell'account di servizio resta nel processo principale
  const adm = { stato: null, lista: null, carico: false, errore: '' };
  const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const quando = (t) => (t ? new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  async function caricaAdmin() {
    adm.carico = true; adm.errore = ''; render();
    const r = await window.gdr.admin.utenti();
    adm.carico = false;
    if (r.ok) adm.lista = r.v; else adm.errore = r.errore;
    render();
  }
  function sezioneAdmin() {
    if (!window.gdr?.admin || window.gdr.web) return '';
    if (!adm.stato) { window.gdr.admin.stato().then((x) => { adm.stato = x; if (x.chiave) caricaAdmin(); else render(); }); return ''; }
    if (!adm.stato.chiave) {
      return `<section class="pannello imp-dati"><h3>Gestione degli account dei master</h3>
        <p class="muto">Per vedere, cancellare e cambiare la password degli account serve la <b>chiave dell'account di servizio</b> del progetto Firebase, che solo tu puoi scaricare:
          console.firebase.google.com → progetto cronache-del-master → ⚙ Impostazioni progetto → <b>Account di servizio</b> → <b>Genera nuova chiave privata</b>. Poi caricala qui.</p>
        <p class="muto">La chiave dà pieni poteri sul progetto: il programma ne tiene una copia solo nella sua cartella su questo PC (non nella cartella dei dati, non nei kit, non online). Dopo averla caricata, cancella il file scaricato; se la perdi o la dai a qualcuno, revocala dalla stessa pagina della console.</p>
        ${adm.stato.errore ? `<p class="oltre">${esc(adm.stato.errore)}</p>` : ''}
        <button class="primario" data-azione="adm-chiave">🔑 Carica la chiave…</button></section>`;
    }
    const AU = window.AccessoUtente;
    const nome = (e) => (AU ? AU.nomeDa(e) : e);
    const l = adm.lista;
    const tot = l ? [...l.utenti, ...l.orfani].reduce((a, x) => a + (x.spazio?.byte || 0), 0) : 0;
    const riga = (u) => `<tr class="${u.disattivato ? 'muto' : ''}">
        <td><b>${esc(nome(u.email))}</b>${u.email !== nome(u.email) ? '' : ''}${u.disattivato ? ' <small class="oltre">disattivato</small>' : ''}<br><small class="muto">creato ${quando(u.creato)} · ultimo accesso ${quando(u.ultimoAccesso)}</small></td>
        <td>${u.spazio ? `<b>${kb(u.spazio.byte)}</b><br><small class="muto">dati ${kb(u.spazio.dimensione || 0)} non compressi · salvati ${quando(u.spazio.aggiornato)}${u.spazio.copie ? ` · ${u.spazio.copie} copie (${kb(u.spazio.byteCopie)}) <button class="btn-mini" data-azione="adm-copie" data-uid="${esc(u.uid)}" title="Cancella le copie conservate dopo i salvataggi in contemporanea">svuota</button>` : ''}</small>` : '<span class="muto">nessun dato</span>'}</td>
        <td><input type="password" class="pf-medio" id="adm-pw-${esc(u.uid)}" placeholder="nuova password" autocomplete="new-password"> <button class="btn-piccolo" data-azione="adm-password" data-uid="${esc(u.uid)}">Cambia</button></td>
        <td><button class="btn-piccolo" data-azione="adm-disattiva" data-uid="${esc(u.uid)}" data-si="${u.disattivato ? '' : '1'}">${u.disattivato ? 'Riattiva' : 'Disattiva'}</button>
          <button class="btn-piccolo pericolo" data-azione="adm-cancella" data-uid="${esc(u.uid)}" data-nome="${esc(nome(u.email))}">Cancella</button></td></tr>`;
    return `<section class="pannello imp-dati"><h3>Gestione degli account dei master</h3>
      <p class="muto">Progetto <b>${esc(adm.stato.progetto)}</b>. ${l ? `${l.utenti.length} account · spazio usato dai loro dati <b>${kb(tot)}</b> (il database gratuito ha 1 GB, condiviso con sessioni dal vivo e copie di sicurezza)` : ''}</p>
      ${adm.errore ? `<p class="oltre">${esc(adm.errore)}</p>` : ''}
      ${adm.carico ? '<p class="muto">Carico l\'elenco…</p>' : ''}
      ${l ? `<table class="tabella adm-tabella"><thead><tr><th>Account</th><th>Spazio</th><th>Password</th><th></th></tr></thead><tbody>${l.utenti.map(riga).join('') || '<tr><td colspan="4" class="muto">Nessun account.</td></tr>'}</tbody></table>
        ${l.orfani.length ? `<p class="muto">Dati rimasti senza account: ${l.orfani.map((o) => `${esc(o.uid.slice(0, 8))}… ${kb(o.spazio.byte)} <button class="btn-mini" data-azione="adm-cancella-dati" data-uid="${esc(o.uid)}">cancella</button>`).join(' · ')}</p>` : ''}` : ''}
      <div class="barra-azioni"><input id="adm-nuovo-nome" class="pf-medio" placeholder="nome utente o email"> <input id="adm-nuovo-pw" type="password" class="pf-medio" placeholder="password (almeno 6)" autocomplete="new-password">
        <button class="btn-piccolo" data-azione="adm-crea">+ Crea account</button>
        <button class="btn-piccolo" data-azione="adm-aggiorna">↻ Aggiorna</button> <button class="btn-piccolo" data-azione="adm-togli">Togli la chiave da questo PC</button></div>
    </section>`;
  }
  function sezioneCartellaDati() {
    if (!CW_DATI) return '';
    const s = CW.stato('dati');
    return `<section class="pannello imp-dati">
        <h3>📁 Cartella dei dati sul computer</h3>
        ${s.permesso === 'ok' ? `<p>I dati si leggono e si salvano in <b>${esc(s.nome)}</b> (file dati.json), come nell'app del PC.${s.solaLettura ? ' <span class="oltre">Ora in sola lettura: i dati sono aperti altrove o sono stati cambiati da un altro PC.</span>' : ''}</p>`
          : s.permesso === 'ricollega' ? `<p>La cartella <b>${esc(s.nome)}</b> è ricordata, ma il browser chiede di nuovo il permesso: finché non la ricolleghi lavori sui dati di questo browser.</p>`
            : '<p class="muto">Scegli una cartella del computer: una cartella locale qualsiasi (non serve il cloud), oppure la stessa cartella dei dati dell\'app del PC, anche dentro Google Drive. Il browser lavora direttamente sul file dati.json che c\'è lì.</p>'}
        <div class="barra-azioni">
          ${s.permesso === 'ricollega' ? '<button class="primario" data-azione="cw-ricollega" data-k="dati">🔗 Ricollega la cartella</button>' : ''}
          <button${s.permesso === 'nessuna' ? ' class="primario"' : ''} data-azione="cw-dati-scegli">📁 ${s.permesso === 'nessuna' ? 'Scegli la cartella dei dati…' : 'Cambia cartella…'}</button>
          ${s.permesso !== 'nessuna' ? '<button data-azione="cw-dimentica" data-k="dati">Torna ai dati del browser</button>' : ''}
        </div>
        <p class="muto pf-aiuto">Solo al computer con Chrome o Edge. Se la cartella contiene già dati.json si usano quelli, e i dati di questo browser restano in una copia nella cartella.
          Come tra due PC: non tenere aperti insieme l'app del PC e questa pagina; se succede, le modifiche di chi arriva dopo vanno in una copia a parte e non si perde nulla.
          Gli allegati e la musica della cartella restano usati solo dall'app del PC.</p>
      </section>`;
  }
  function barraGiocatore(p) {
    if (!GIOCATORE) {
      const gioco = (c) => regolamento(c.regolamentoId)?.scheda || c.regolamentoId, qui = campagna(p.campagnaId);
      const camp = ordinaCampagne(campagneVere().filter((c) => c.stato !== 'Conclusa' && gioco(c) === gioco(qui)));
      return `<div class="barra-azioni barra-giocatore"><a class="bottone" href="#/schede">← Schede Giocatore</a>${linkSchermo()}${linkMappa()}
        ${camp.length ? `<form class="riga-form" data-form="scheda-sposta" autocomplete="off"><input type="hidden" name="pg" value="${p.id}"><select name="camp" aria-label="Campagna">${opzioni(camp.map((c) => [c.id, c.nome]))}</select><button title="Mette la scheda in una delle tue campagne">Sposta nella campagna</button></form>` : ''}</div>
        ${barraDalVivoGiocatore(p)}${sg.boxGiocatore()}`;
    }
    return `<div class="barra-azioni barra-giocatore"><a class="bottone" href="#/giocatore">← I miei personaggi</a>
      <button class="primario" data-azione="pg-esporta" data-id="${p.id}">💾 Salva il file per il master</button>
      <button data-azione="giocatore-carica" title="Carica il file di una scheda (tua o rimandata dal master)">📥 Importa scheda</button>
      ${linkSchermo()}<span class="muto">La scheda resta salvata in questo browser; il file serve per mandarla al master.</span></div>
      ${barraDalVivoGiocatore(p)}${sg.boxGiocatore()}`;
  }
  // File della scheda: il personaggio con il regolamento a cui appartiene (senza la campagna)
  function fileScheda(p) {
    const r = regDi(p);
    const pers = JSON.parse(JSON.stringify(p));
    delete pers.campagnaId;
    const dati = { formato: FORMATO_SCHEDA, versione: 1, esportato: new Date().toISOString(), regolamento: { id: r?.id, nome: r?.nome, scheda: r?.scheda || '' }, personaggio: pers };
    return { nomeFile: `${(p.nome || 'personaggio').replace(/[\\/:*?"<>|]+/g, ' ').trim()} - scheda.json`, contenuto: JSON.stringify(dati, null, 1) };
  }
  function esportaScheda(p) {
    const { nomeFile, contenuto } = fileScheda(p);
    // Su tablet e telefoni (kit web) si apre la condivisione: WhatsApp, email, Drive… Se non c'è, si scarica il file.
    if (window.KIT_WEB && navigator.share && navigator.canShare) {
      const file = new File([contenuto], nomeFile, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: nomeFile }).catch((e) => { if (e?.name !== 'AbortError') scaricaScheda(contenuto, nomeFile); });
        return;
      }
    }
    scaricaScheda(contenuto, nomeFile);
  }
  // Scheda in Markdown: nell'app si sceglie dove salvarla, su telefoni e tablet si condivide, altrimenti si scarica
  async function salvaMd(p, html) {
    const nome = SchedaMd.nomeFile(p.nome), testo = SchedaMd.documento(html, { gradi: ['pf1', 'sf'].includes(regDi(p)?.scheda) });
    try {
      if (window.gdr?.salvaTesto) {
        const dove = await window.gdr.salvaTesto(nome, testo);
        if (dove) toast(`📝 Scheda salvata in Markdown: <b>${esc(dove)}</b>`);
        return;
      }
      if (window.KIT_WEB && navigator.share && navigator.canShare) {
        const file = new File([testo], nome, { type: 'text/markdown' });
        if (navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e?.name === 'AbortError') return; }
        }
      }
      scaricaScheda(testo, nome, 'text/markdown');
      toast(`📝 Scheda scaricata: <b>${esc(nome)}</b>`);
    } catch (e) { toast(`File .md non creato: ${esc(e.message)}`, 'errore'); }
  }
  function scaricaScheda(contenuto, nomeFile, tipo = 'application/json') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenuto], { type: tipo }));
    a.download = nomeFile;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // Chiede un file .json e restituisce la scheda letta (o lancia un errore comprensibile)
  function leggiFileScheda() {
    return new Promise((ok, ko) => {
      const scelta = document.createElement('input');
      scelta.type = 'file';
      scelta.accept = '.json,application/json';
      scelta.addEventListener('change', () => {
        const file = scelta.files?.[0];
        if (!file) { ok(null); return; }
        if (file.size > 20 * 1024 * 1024) { ko(new Error('File troppo grande')); return; }
        file.text().then((testo) => {
          let d;
          try { d = JSON.parse(testo); } catch { ko(new Error('Il file non è una scheda leggibile')); return; }
          if (d?.formato === FORMATO_NAVE && d.nave?.id) { ok(d); return; }
          if (d?.formato !== FORMATO_SCHEDA || !d.personaggio?.nome) { ko(new Error('Il file non è una scheda di Cronache del Master (forse è un backup completo?)')); return; }
          window.Backup.sistemaScheda(d.personaggio);
          if (!d.personaggio.id) d.personaggio.id = uid();
          ok(d);
        }, ko);
      });
      scelta.click();
    });
  }

  // ================= Azioni =================
  // PF scritti a mano per mostri e PNG: un numero o dei dadi (25, 4d8+8, d6)
  const PF_TESTO = /^\s*(\d+|\d*d\d+(\s*[+-]\s*\d+)?)\s*$/i;
  function nuovoPersonaggio(campagnaId, nome, tipo = 'PNG') {
    const p = { id: uid(), campagnaId, tipo, nome: nome.trim(), alias: '', ruolo: '', giocatore: '', campi: {}, caratteristiche: {}, abilita: {}, risorse: {}, note: '', creato: Date.now() };
    S.personaggi.push(p);
    salva();
    return p;
  }

  // Modulo Pathfinder 1 (src/pf1.js). Le funzioni sono passate come lambda perché
  // alcune sono dichiarate più avanti nel file.
  // Combattenti visibili dello scontro a cui la scheda è collegata dal vivo (null se non c'è): servono per scegliere i bersagli
  const bersagliDalVivo = () => (inGioco() ? bersagliTavolo() : null);
  const bersagliTavolo = () => (dvG.codice && dvAttivo() && schermoDalVivo.dati?.fase
    ? (schermoDalVivo.dati.carte || []).map((x) => ({ id: String(x.id), nome: String(x.nome), parte: ['alleato', 'nemico'].includes(x.parte) ? x.parte : '', giu: x.sconfitto === true })) : null);
  const annullaTracker = window.Annulla.crea({ campagna: (id) => campagna(id), personaggiDi: (id) => personaggiDi(id), personaggio: (id) => personaggio(id), stato: () => S });
  const pf1 = window.creaPF1({
    esc, uid, norm, numero,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    padroneDi: (id) => S.personaggi.find((p) => p.pf1?.compagni?.some?.((x) => x.id === id)), // di chi è un compagno nel tracker
    // Scheda collegata a uno scontro dal vivo: i combattenti visibili sullo schermo del tavolo (bersagli degli incantesimi)
    chiediBersagli: (p, o, fatto) => chiediBersagli(p, o, fatto),
    bersagliDalVivo: () => bersagliDalVivo(),
    eseguiTiro: (e, et, o) => eseguiTiro(e, et, o),
    personaggio: (id) => personaggio(id),
    ritratto: (p) => ritratto(p),
    scegliImmagine: (lato) => scegliImmagine(lato),
    riduciImmagine: (file, lato) => riduciImmagine(file, lato),
    // Musica dello scontro: nell'app i file vengono copiati nella cartella dati; nel browser di sviluppo valgono solo per questa sessione
    scegliMusica: () => (window.gdr?.scegliMusica ? window.gdr.scegliMusica() : new Promise((ok) => {
      const scelta = document.createElement('input');
      scelta.type = 'file';
      scelta.accept = 'audio/*';
      scelta.multiple = true;
      scelta.addEventListener('change', () => ok([...(scelta.files || [])].map((f) => ({ nome: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f), temporaneo: true }))));
      scelta.click();
    })),
    sessione: (id) => { const s = S.sessioni.find((x) => x.id === id); return s ? { id: s.id, nome: `#${s.numero} ${titoloSessione(s)}` } : null; },
    // Aggiunge un testo in fondo al diario della sessione di oggi (la crea se non c'è; prima delle 6 vale ancora quella di ieri sera).
    // vecchio: { sessione, testo } già scritto prima, da sostituire se è rimasto uguale. Restituisce { id, nome }
    aggiungiAlDiario: (cid, testo, { titolo = '', vecchio = null } = {}) => {
      const ss = sessioniDi(cid);
      const gia = vecchio && S.sessioni.find((x) => x.id === vecchio.sessione && x.campagnaId === cid && String(x.testo || '').includes(vecchio.testo));
      const ieri = new Date().getHours() < 6 ? new Date(new Date(`${oggiISO()}T12:00:00Z`).getTime() - 86400000).toISOString().slice(0, 10) : '';
      let s = gia || [...ss].reverse().find((x) => x.data === oggiISO() || (ieri && x.data === ieri));
      if (!s) {
        s = { id: uid(), campagnaId: cid, numero: ss.reduce((m, x) => Math.max(m, Number(x.numero) || 0), 0) + 1, data: oggiISO(), titolo, testo: '', creata: Date.now() };
        S.sessioni.push(s);
      }
      s.testo = gia ? s.testo.replace(vecchio.testo, () => testo) : `${s.testo ? s.testo.replace(/\s+$/, '') + '\n\n' : ''}${testo}`;
      salva();
      return { id: s.id, nome: `#${s.numero} ${titoloSessione(s)}` };
    },
    // Immagine dal wiki e PDF: solo nell'app (nel browser di sviluppo non ci sono)
    wikiImmagine: (percorso, sito) => (window.gdr?.wikiImmagine ? window.gdr.wikiImmagine(percorso, sito) : Promise.reject(new Error('disponibile solo nell\'app'))),
    // Apre lo schermo del tracker in una seconda finestra (nel browser di sviluppo: una nuova scheda)
    apriSchermo: (cid) => ((schermoDi = cid), window.gdr?.apriSchermo ? window.gdr.apriSchermo(cid) : Promise.resolve(window.open(`index.html?schermo=1#/schermo/${cid}`, 'schermo-gdr'))),
    // Insieme alla Scena la finestra si apre da sola, se non c'è già (solo nell'app del PC: altrove c'è il tasto «Apri lo schermo»)
    schermoSeManca: (cid) => ((schermoDi = cid), window.gdr?.apriSchermo ? window.gdr.apriSchermo(cid, true) : Promise.resolve(false)),
    // Libro degli incantesimi in una finestra a parte (nel browser di sviluppo: una nuova finestra)
    // Nel kit dei giocatori (file aperto dal disco) il libro si apre nella stessa pagina, con il ritorno alla scheda
    apriLibro: (pg, inc, tipo = 'grimorio') => {
      if (window.gdr?.apriLibro) return window.gdr.apriLibro(pg, inc, tipo);
      if (GIOCATORE) { location.hash = `#/${tipo}/${pg}/${inc}`; return Promise.resolve(true); }
      const pagina = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
      return Promise.resolve(window.open(`${encodeURIComponent(pagina)}?schermo=1#/${tipo}/${pg}/${inc}`, `${tipo}-gdr`, 'width=1280,height=860'));
    },
    salvaMd,
    pdf: (nome) => (window.gdr?.pdf ? window.gdr.pdf(nome) : Promise.reject(new Error('disponibile solo nell\'app'))),
    campagna: (id) => campagna(id),
    personaggiDi: (id) => personaggiDi(id),
    mostriCreati: () => S.personaggi.filter((p) => p.tipo === 'Mostro' && p.creatoMostro),
    regDi: (p) => regDi(p),
    // Lettura di una pagina del wiki (solo nell'app: nel browser di sviluppo non è disponibile)
    wiki: (pagina, sito) => leggiWiki(pagina, sito),
    // Scheda Starfinder (per il tracker di combattimento)
    sf: () => sf,
    dnd: () => dnd,
    vsb: () => vsb,
    urlMusica: (b) => urlMusica(b),
    pannelloDalVivo: (c) => pannelloDalVivo(c),
    daAnnullare: (id) => annullaTracker.prossima(id),
  });
  // Modulo Starfinder (src/sf.js)
  const sf = window.creaSF({
    bersagliDalVivo: () => bersagliDalVivo(),
    // Turno e round dello scontro in cui si trova il personaggio (dal tracker o, nel kit collegato dal vivo, dal master); null fuori dagli scontri
    turnoPg: (p) => {
      if (GIOCATORE || slegata(p)) { const st = dvG.codice && dvG.pgId === p.id ? dvG.statoMaster : null; return st?.inScontro ? { turno: !!st.turno, round: Number(st.round) || 0 } : null; }
      const inc = campagna(p.campagnaId)?.incontro;
      const cb = inc?.fase ? inc.combattenti.find((x) => x.pgId === p.id) : null;
      return cb ? { turno: inc.attivo === cb.id, round: inc.fase === 'sorpresa' ? 0 : Number(inc.round) || 0 } : null;
    },
    // Nel registro dello scontro, se il personaggio vi partecipa
    annotaPg: (p, testo) => { const c = campagna(p.campagnaId); if (c?.incontro?.combattenti?.some((x) => x.pgId === p.id)) pf1.annotaDalVivo(c, testo); },
    esc, uid, norm,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    eseguiTiro: (e, et, o) => eseguiTiro(e, et, o),
    personaggio: (id) => personaggio(id),
    // Archivio olografico (libro degli incantesimi) e descrizioni dal wiki
    apriLibro: (pg, inc, tipo) => {
      if (window.gdr?.apriLibro) return window.gdr.apriLibro(pg, inc, tipo);
      if (GIOCATORE) { location.hash = `#/${tipo}/${pg}/${inc}`; return Promise.resolve(true); }
      const pagina = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
      return Promise.resolve(window.open(`${encodeURIComponent(pagina)}?schermo=1#/${tipo}/${pg}/${inc}`, `${tipo}-gdr`, 'width=1280,height=860'));
    },
    wiki: (pagina, sito) => leggiWiki(pagina, sito),
  });

  // Astronavi di Starfinder (src/sf-astronavi.js): della campagna, con l'equipaggio preso dai suoi personaggi.
  // Nel kit dei giocatori l'astronave arriva da un file, con dentro le schede dell'equipaggio (_personaggi).
  const nave = (id) => S.astronavi.find((x) => x.id === id);
  const equipaggioDi = (v) => (v?._personaggi?.length ? v._personaggi : personaggiDi(v?.campagnaId));
  const nv = window.creaAstronavi({
    esc, uid,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    nave,
    personaggiDi: (cid) => { const v = S.astronavi.find((x) => x.campagnaId === cid && x._personaggi?.length); return v ? v._personaggi : personaggiDi(cid); },
    sfCalcola: (p) => sf.calcola(p),
  });

  // Mappa a esagoni del combattimento tra astronavi (src/sf-mappa.js), una per campagna
  const mp = window.creaMappaSpaziale({
    esc, uid,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    campagna: (id) => campagna(id),
    nave,
    navi: (cid) => S.astronavi.filter((x) => x.campagnaId === cid),
    calcolaNave: (v) => nv.calcola(v, equipaggioDi(v)),
    prova: (v, ruolo) => nv.prova(v, ruolo),
    colpisci: (v, danno, q, venti) => nv.colpisci(v, danno, q, venti),
    tiraDanni: (e) => nv.tiraDanni(e),
    numCategoria: (c) => nv.numCategoria(c),
  });

  // Modulo D&D 5e (src/dnd.js)
  const dnd = window.creaDND({
    bersagliDalVivo: () => bersagliDalVivo(),
    // Libro del mago e breviario in una finestra a parte (come in Pathfinder 1)
    apriLibro: (pg, classe, tipo = 'grimorio') => {
      if (window.gdr?.apriLibro) return window.gdr.apriLibro(pg, classe, tipo);
      if (GIOCATORE) { location.hash = `#/${tipo}/${pg}/${classe}`; return Promise.resolve(true); }
      const pagina = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
      return Promise.resolve(window.open(`${encodeURIComponent(pagina)}?schermo=1#/${tipo}/${pg}/${classe}`, `${tipo}-gdr`, 'width=1280,height=860'));
    },
    esc, uid, norm,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    eseguiTiro: (e, et, o) => eseguiTiro(e, et, o),
    personaggio: (id) => personaggio(id),
  });


  // Modulo Vampiri: Secoli Bui (src/vsb.js)
  const vsb = window.creaVSB({
    esc, uid,
    salva: () => salva(),
    render: () => render(),
    toast: (h, t, extra) => toast(h, t, extra),
    eseguiTiro: (e, et, o) => eseguiTiro(e, et, o),
    personaggio: (id) => personaggio(id),
    // Sotto-scheda dei ghoul e dei sottomessi: elenca e crea i PNG legati al vampiro
    personaggiDi: (cid) => personaggiDi(cid),
    nuovoPersonaggio: (cid, nome, tipo) => nuovoPersonaggio(cid, nome, tipo),
    apri: (id) => { location.hash = `#/personaggio/${id}`; },
    // Immagini dei clan scelte dall'utente: stanno nel regolamento di Vampiri: Secoli Bui, cioè nei suoi dati
    // Combattimento (src/vsb-lotta.js): bersagli = chi è nello scontro della campagna, o tutti i suoi personaggi se non c'è; il danno passa dal tracker
    bersagliVsb: (p) => { const c = campagna(p.campagnaId); if (!c) return []; const tutti = personaggiDi(c.id).filter((q) => q.vsb), dentro = new Set((c.incontro?.combattenti || []).map((x) => x.pgId)); return dentro.has(p.id) ? tutti.filter((q) => dentro.has(q.id)) : tutti; },
    dannoVsb: (p, q, tipo) => { const c = campagna(p.campagnaId); return !!c && pf1.dannoVsb(c, p.id, q, tipo); },
    immaginiClan: () => { const r = S.regolamenti.find((x) => x.scheda === 'vsb'); return r ? (r.immaginiClan = r.immaginiClan || {}) : {}; },
    scegliImmagine: (lato) => scegliImmagine(lato),
  });

  // Immagini e documenti delle sessioni del diario (src/allegati.js)
  const allegati = window.creaAllegati({ esc, uid, sessione, riduciImmagine, salva: () => salva(), toast: (h, t) => toast(h, t) });
  // Pagina «Prima della sessione» (src/prima.js)
  window.Fasce.inizia(() => render()); // ordine delle barre del tracker (src/fasce.js)
  window.Forge.inizia({ esc, campagna, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t), identita: () => window.DalVivo?.usaIdentita(S.identitaOnline) }); // pulsanti di Audio Forge (src/forge.js)
  // Più immagini per ogni personaggio (src/galleria.js)
  const gal = window.creaGalleria({ esc, uid, personaggio, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t), riduci: riduciImmagine,
    ritaglia: (url) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(regolaRitratto(i)); i.onerror = () => ko(new Error('Immagine non leggibile')); i.src = url; }) });
  // PNG pronti di Pathfinder 1 (src/png-pronti.js)
  // PNG e avversari pronti di Vampiri: Secoli Bui (src/vsb-png.js)
  const vpronti = window.creaVsbPng({ esc, norm, campagna, personaggiDi: (cid) => personaggiDi(cid), vsb: () => vsb, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t),
    nuovo: (cid, nome, tipo) => nuovoPersonaggio(cid, nome, tipo), alloScontro: (c, lista) => pf1.personaggiAlloScontro(c, lista) });
  const ppronti = window.creaPngPronti({ esc, norm, campagna, personaggio, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t),
    nuovo: (cid, nome, tipo) => nuovoPersonaggio(cid, nome, tipo), alloScontro: (c, p, qta) => pf1.aggiungiMostro(c, p, qta), tira: (e, et) => eseguiTiro(e, et),
    paginaWiki: (p) => pf1.paginaWiki(p), wiki: (p, sito) => leggiWiki(p, sito),
    wikiImmagine: (x, sito) => (window.gdr?.wikiImmagine ? window.gdr.wikiImmagine(x, sito) : Promise.reject(new Error('disponibile solo nell\'app'))),
    riduci: (url) => new Promise((ok, ko) => {
      const i = new Image();
      i.onerror = () => ko(new Error('Immagine non leggibile'));
      i.onload = () => {
        const s = Math.min(1, 512 / Math.max(i.width, i.height)), tela = document.createElement('canvas');
        tela.width = Math.max(1, Math.round(i.width * s)); tela.height = Math.max(1, Math.round(i.height * s));
        tela.getContext('2d').drawImage(i, 0, 0, tela.width, tela.height);
        ok(tela.toDataURL('image/jpeg', 0.85));
      };
      i.src = url;
    }) });
  // Missioni, calendario di gioco e mappa delle relazioni (src/missioni.js, src/calendario.js, src/relazioni.js)
  const ctxSchede = { esc, uid, norm, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t), campagna, personaggiDi, sessioniDi, titoloSessione, renderTesto, ritratto, scheda: (c) => regolamento(c.regolamentoId)?.scheda || '' };
  const mis = window.creaMissioni(ctxSchede), cale = window.creaCalendario(ctxSchede), rel = window.creaRelazioni(ctxSchede);
  const prima = window.creaPrima({
    missioni: (c) => mis.riassunto(c), calendario: (c) => cale.riassunto(c),
    esc, uid, salva: () => salva(), render: () => render(), campagna, personaggiDi, sessioniDi, titoloSessione, fmtData, renderTesto, contaCitazioni, citazioniIgnote, ritratto,
    identita: (p) => identita(p, regDi(p)),
    info: (p) => pf1.infoPersonaggio(p),
    scontri: (c) => pf1.scontriPreparati(c),
    percezione: (p, i) => (i.scheda === 'pf1' ? i.c.abil?.Percezione : i.scheda === 'sf' ? sf.calcola(p).abil?.Percezione?.tot : i.scheda === 'dnd' ? dnd.calcola(p).passiva : null),
  });

  const moduli = {
    'nuova-campagna'(d) {
      const c = { id: uid(), nome: d.get('nome').trim(), regolamentoId: d.get('regolamentoId'), master: '', stato: 'Attiva', descrizione: '', creata: Date.now() };
      if (!c.nome) return;
      S.campagne.push(c);
      salva();
      location.hash = `#/campagna/${c.id}/diario`;
    },
    'dv-collega'(d) { dvGCollega(d.get('codice'), d.get('pg')); },
    'scheda-sposta'(d) { spostaScheda(personaggio(d.get('pg')), d.get('camp')); },
    'co-entra'(d) { cercaCampagna(d.get('codice')); },
    async 'co-cerca'(d) {
      co.codiceCercato = String(d.get('codice') || '');
      const codice = CO.normCodice(co.codiceCercato);
      if (!codice) { toast('Il codice ha 24 caratteri, in 6 gruppi da 4 (es. K7QM-2XRA-9TBC-…)', 'errore'); return; }
      try {
        const id = await CO.idDa(codice);
        const ultima = await DV.leggi(`backup/${id}/ultima`);
        const indice = (await DV.leggi(`backup/${id}/indice`)) || [];
        const trovate = [];
        if (ultima) trovate.push({ chiave: 'ultima', nome: 'Ultima copia', quando: ultima.quando, pc: ultima.pc, dimensione: ultima.dimensione });
        for (const g of [...indice].reverse()) trovate.push({ chiave: `giorni/${g}`, nome: `Copia del ${g.split('-').reverse().join('/')}`, quando: 0, pc: '', dimensione: 0 });
        co.trovate = trovate;
      } catch (e) { co.trovate = null; toast(`Ricerca non riuscita: ${esc(e.message || e)}`, 'errore'); }
      render();
    },
    'giocatore-nuovo'(d) {
      const nome = d.get('nome').trim();
      if (!nome) return;
      const c = campagnaGiocatore(d.get('reg'));
      const p = nuovoPersonaggio(c.id, nome, 'PG');
      p.giocatore = String(d.get('giocatore') || '').trim();
      salva();
      location.hash = `#/personaggio/${p.id}`;
    },
    'nuovo-personaggio'(d) {
      const nome = d.get('nome').trim();
      if (!nome) return;
      const pf = String(d.get('pf') || '').trim();
      if (pf && !PF_TESTO.test(pf)) { toast(`PF: «${esc(pf)}» non è un numero né dei dadi (es. 25 o 4d8+8)`, 'errore'); return; }
      const p = nuovoPersonaggio(d.get('campagnaId'), nome, d.get('tipo'));
      if (pf) p.pfScontro = pf;
      if (p.tipo === 'Mostro') {
        // Mostro del bestiario: resta nell'elenco dei mostri (la scheda si apre dal nome)
        const m = pf1.mostroDi(nome, campagna(p.campagnaId));
        if (m) { p.mostro = m[0]; p.nome = m[0]; }
        salva();
        render();
        toast(`👹 <b>${esc(p.nome)}</b> aggiunto ai mostri${m ? ' (dal bestiario)' : ''}`);
        return;
      }
      location.hash = `#/personaggio/${p.id}`;
    },
    tiro(d) {
      if (eseguiTiro(d.get('espr'), d.get('etichetta').trim(), { suSchermo: dadiSuSchermo() })) { render(); $('#espr-dado')?.select(); }
    },
    // Riserva dello Storyteller System dal Tiradadi: dadi, difficoltà, specializzazione, successo della Volontà
    riserva(d) {
      riservaTiradadi.dadi = Math.max(1, Math.min(200, Number(d.get('dadi')) || 1));
      riservaTiradadi.diff = Math.max(2, Math.min(10, Number(d.get('diff')) || 6));
      riservaTiradadi.spec = !!d.get('spec');
      const espr = `${riservaTiradadi.dadi}d10s${riservaTiradadi.diff}${riservaTiradadi.spec ? 'x' : ''}${d.get('vol') ? '+1' : ''}`;
      if (eseguiTiro(espr, `Riserva · diff. ${riservaTiradadi.diff}`, { suSchermo: dadiSuSchermo() })) render();
    },
  };
  Object.assign(moduli, mp.moduli, prima.moduli, mis.moduli, cale.moduli, rel.moduli);

  const azioni = {
    'nuova-sessione'(el) {
      const ss = sessioniDi(el.dataset.campagna);
      const numeroNuovo = ss.reduce((m, s) => Math.max(m, Number(s.numero) || 0), 0) + 1;
      const s = { id: uid(), campagnaId: el.dataset.campagna, numero: numeroNuovo, data: oggiISO(), titolo: '', testo: '', creata: Date.now() };
      S.sessioni.push(s);
      salva();
      location.hash = `#/sessione/${s.id}/modifica`;
    },
    'elimina-sessione'(el) {
      const s = sessione(el.dataset.id);
      if (!s || !confirm(`Eliminare "${titoloSessione(s)}"? Resta nel cestino per 30 giorni.`)) return;
      memorizzaEliminazione('sessione', `#${s.numero} ${titoloSessione(s)}`, s.campagnaId, { sessioni: [s] }, `<b>#${esc(s.numero)} ${esc(titoloSessione(s))}</b> eliminata`);
      S.sessioni = S.sessioni.filter((x) => x !== s);
      salva();
      if (location.hash.startsWith('#/sessione/')) location.hash = `#/campagna/${s.campagnaId}/diario`; else render();
    },
    // ---- Lore ----
    // ---- Vendita di un oggetto dell'inventario: l'incasso va nelle monete d'oro (crediti in Starfinder) ----
    'oggetto-vendi-apri'(el) { window.Luoghi?.apriVendita(el.dataset.ogg); render(); setTimeout(() => $('.vendita-prezzo')?.select(), 30); },
    'oggetto-vendi-annulla'() { window.Luoghi?.apriVendita(null); render(); },
    // Starfinder: le merci di scambio si vendono al 100% del prezzo, il resto al 10%
    'oggetto-vendi-scambio'(el) {
      const box = el.closest('.vendita');
      const campo = box?.querySelector('.vendita-prezzo');
      if (!campo) return;
      const qta = Math.max(1, Number(box.querySelector('.vendita-qta')?.value) || 1);
      const v = Number(campo.dataset.valore) || 0;
      campo.value = Math.round(v * qta * (Number(el.dataset.quota) || 0.1) * 100) / 100;
    },
    'oggetto-vendi'(el) {
      const sistema = el.dataset.sistema;
      const d = datiSistema(el.dataset.id, sistema);
      const o = d?.oggetti?.find((x) => x.id === el.dataset.ogg);
      if (!o) return;
      const box = el.closest('.vendita');
      const tot = Math.max(1, Number(o.qta) || 1);
      const quanti = Math.min(tot, Math.max(1, Math.floor(Number(box?.querySelector('.vendita-qta')?.value) || tot)));
      const prezzo = Math.max(0, Number(String(box?.querySelector('.vendita-prezzo')?.value || '0').replace(',', '.')) || 0);
      // Incasso: in Starfinder i crediti; altrove monete d'oro, con i decimali in argento e rame (1 mo = 10 ma = 100 mr)
      let incasso;
      if (sistema === 'sf') {
        d.crediti = Math.round((Number(d.crediti) || 0) + prezzo);
        incasso = `${Math.round(prezzo).toLocaleString('it-IT')} crediti`;
      } else {
        d.monete = d.monete || {};
        const rame = Math.round(prezzo * 100);
        const mo = Math.floor(rame / 100), ma = Math.floor((rame % 100) / 10), mr = rame % 10;
        d.monete.mo = (Number(d.monete.mo) || 0) + mo;
        if (ma) d.monete.ma = (Number(d.monete.ma) || 0) + ma;
        if (mr) d.monete.mr = (Number(d.monete.mr) || 0) + mr;
        incasso = [mo ? `${mo.toLocaleString('it-IT')} mo` : '', ma ? `${ma} ma` : '', mr ? `${mr} mr` : ''].filter(Boolean).join(' ') || '0 mo';
      }
      // L'oggetto venduto lascia l'inventario (o ne restano i pezzi non venduti)
      if (quanti < tot) o.qta = tot - quanti;
      else {
        if (o.bonusId && Array.isArray(d.bonus)) d.bonus = d.bonus.filter((b) => b.id !== o.bonusId);
        d.oggetti = d.oggetti.filter((x) => x !== o);
      }
      d.vendite = d.vendite || [];
      d.vendite.push({ nome: o.nome || 'oggetto', qta: quanti, prezzo, quando: Date.now() });
      window.Luoghi?.apriVendita(null);
      salva();
      render();
      toast(`💰 Vendut${quanti > 1 ? 'i' : 'o'} <b>${quanti > 1 ? `${quanti} × ` : ''}${esc(o.nome || 'oggetto')}</b> per <b>${esc(incasso)}</b>: aggiunt${sistema === 'sf' ? 'i ai crediti' : 'o alle monete'}`);
    },
    // ---- Luoghi dell'equipaggiamento (comuni a tutte le schede): più borse, case, cavalli… con il loro nome ----
    'luogo-nuovo'(el) {
      const d = datiSistema(el.dataset.id, el.dataset.sistema);
      if (!d) return;
      const tipo = window.Luoghi?.LISTA.find((l) => l.k === el.dataset.tipo);
      if (!tipo) return;
      const campo = el.closest('.luogo-altro')?.querySelector('.luogo-altro-nome');
      const gia = (d.luoghiExtra || []).filter((x) => x.tipo === tipo.k).length;
      const nome = (campo?.value || '').trim() || `${tipo.nome} ${gia + 2}`;
      // Borsa conservante (PF1): prima di crearla bisogna dire di che tipo è
      const L = window.Luoghi;
      const tipoBorsa = el.closest('.luogo-altro')?.querySelector('.luogo-altro-tipo')?.value || '';
      if (tipo.k === 'borsa' && L.conTipiBorsa(el.dataset.sistema) && !L.TIPI_BORSA[tipoBorsa]) {
        toast('Scegli che tipo di borsa conservante è (Tipo I, II, III o IV)', 'errore');
        el.closest('.luogo-altro')?.querySelector('.luogo-altro-tipo')?.focus();
        return;
      }
      const nuovoId = uid();
      d.luoghiExtra = d.luoghiExtra || [];
      d.luoghiExtra.push({ id: nuovoId, tipo: tipo.k, nome });
      if (tipoBorsa) { d.borseTipi = d.borseTipi || {}; d.borseTipi[nuovoId] = tipoBorsa; }
      salva();
      render();
      toast(`${tipo.icona} Nuovo luogo: <b>${esc(nome)}</b>`);
    },
    'luogo-togli'(el) {
      const d = datiSistema(el.dataset.id, el.dataset.sistema);
      const copia = (d?.luoghiExtra || []).find((x) => x.id === el.dataset.luogo);
      if (!copia) return;
      const dentro = (d.oggetti || []).filter((o) => o.dove === copia.id);
      if (!confirm(`Eliminare «${copia.nome}»?${dentro.length ? `\n\nI suoi ${dentro.length} oggetti tornano nel luogo di base dello stesso tipo.` : ''}`)) return;
      for (const o of dentro) o.dove = copia.tipo;
      d.luoghiExtra = d.luoghiExtra.filter((x) => x !== copia);
      if (d.borseTipi) delete d.borseTipi[copia.id];
      salva();
      render();
    },
    'mostro-personalizzato'(el) {
      const c = campagna(el.dataset.campagna);
      if (!c) return;
      const nome = (el.closest('form')?.querySelector('[name="nome"]')?.value || '').trim() || 'Nuovo mostro';
      const p = nuovoPersonaggio(c.id, nome, 'Mostro');
      p.creatoMostro = pf1.creaMostroVuoto();
      salva();
      location.hash = `#/personaggio/${p.id}`;
    },
    'bibl-vai'(el) {
      document.getElementById(`bibl-${el.dataset.k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'imp-sezione'(el) {
      impSezione = el.dataset.k;
      try { localStorage.setItem('impostazioni-sezione', impSezione); } catch { /* solo per ora */ }
      if (!location.hash.startsWith('#/impostazioni')) location.hash = '#/impostazioni'; else render();
    },
    'campagna-menu'(el) {
      menuCopertina = menuCopertina === el.dataset.id ? null : el.dataset.id;
      render();
    },
    'campagna-stato'(el) {
      const c = campagna(el.dataset.id);
      if (!c || !STATI.includes(el.dataset.stato)) return;
      c.stato = el.dataset.stato;
      menuCopertina = null;
      salva(); render();
      toast(`📜 <b>${esc(c.nome)}</b>: ${esc(c.stato.toLowerCase())}`);
    },
    'campagna-scheda'(el) {
      const c = campagna(el.dataset.id), k = el.dataset.k;
      if (!c) return;
      const via = new Set(Array.isArray(c.schedeNascoste) ? c.schedeNascoste : []);
      if (el.checked) via.delete(k); else via.add(k);
      if (via.size) c.schedeNascoste = [...via]; else delete c.schedeNascoste;
      salva(); render();
    },
    'campagna-sposta'(el) {
      if (spostaCampagna(el.dataset.id, { delta: Number(el.dataset.d) })) { salva(); render(); }
    },
    // Dal titolo: se lo sfondo non c'è si sceglie subito, se c'è si aprono le regolazioni
    'campagna-sfondo-apri'(el) {
      const c = conSfondo(el);
      if (!c) return;
      if (sfondoAperto !== c.id && !immagineSfondo(c)) { azioni['campagna-sfondo'](el); return; }
      if (location.hash.endsWith('/dettagli')) { $('.camp-sfondo')?.scrollIntoView({ block: 'center' }); return; }
      sfondoAperto = sfondoAperto === c.id ? '' : c.id;
      render();
    },
    async 'campagna-sfondo'(el) {
      const c = conSfondo(el);
      try {
        const url = c && await scegliImmagine(1920);
        if (!url) return;
        c.sfondo = url;
        sfondoAperto = c.id;
        salva();
        render();
        toast('🌄 Sfondo impostato: regola il velo se il testo si legge male');
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    'campagna-sfondo-x'(el) {
      const c = conSfondo(el);
      if (!c || !confirm(`Togliere l'immagine di sfondo di «${c.nome}»?`)) return;
      delete c.sfondo; delete c.sfondoVelo; delete c.sfondoPosto;
      sfondoAperto = '';
      salva();
      render();
    },
    'campagna-copertina'(el, e) {
      const c = campagna(el.dataset.id);
      if (!c) return;
      if (e?.shiftKey && c.copertina) { delete c.copertina; delete c.copertinaOrig; salva(); render(); return; }
      // Riadatta quella già scelta (dall'originale, se c'è) oppure sceglie un file
      const adatta = async (img) => {
        const fatto = await regolaRitratto(img, 0, { larg: 960, alt: 640, titolo: 'Adatta la copertina' });
        if (!fatto) return false;
        c.copertina = fatto;
        salva(); render();
        return true;
      };
      const daDato = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Immagine non leggibile')); i.src = src; });
      if (el.dataset.adatta && (c.copertinaOrig || c.copertina)) { daDato(c.copertinaOrig || c.copertina).then(adatta).catch((err) => toast(esc(err.message), 'errore')); return; }
      const scelta = document.createElement('input');
      scelta.type = 'file';
      scelta.accept = 'image/png,image/jpeg,image/webp';
      scelta.addEventListener('change', async () => {
        const file = scelta.files?.[0];
        if (!file) return;
        if (file.size > 20 * 1024 * 1024) { toast('Immagine troppo grande (massimo 20 MB)', 'errore'); return; }
        try {
          const img = await caricaImmagineFile(file);
          // L'originale, ridotto, resta salvato per poter riadattare la copertina in seguito
          const W = img.naturalWidth, H = img.naturalHeight, r = Math.min(1, 1600 / Math.max(W, H));
          const tela = document.createElement('canvas');
          tela.width = Math.round(W * r); tela.height = Math.round(H * r);
          tela.getContext('2d').drawImage(img, 0, 0, tela.width, tela.height);
          const orig = tela.toDataURL('image/jpeg', 0.85);
          if (await adatta(img)) { c.copertinaOrig = orig; salva(); }
        } catch (err) { toast(`Copertina non caricata: ${esc(err.message)}`, 'errore'); }
      });
      scelta.click();
    },
    'png-vista'(el) { try { localStorage.setItem('vista-png', el.dataset.v === 'tabella' ? 'tabella' : 'carte'); } catch { /* solo per ora */ } render(); },
    'carta-gira'(el) { el.closest('.gr-carta')?.classList.toggle('girata'); },
    'png-schieramento'(el) {
      const p = personaggio(el.dataset.id);
      if (!p) return;
      const giro = ['alleato', 'neutrale', 'nemico'];
      const ora = SCHIERAMENTI[p.schieramento] ? p.schieramento : p.tipo === 'Mostro' ? 'nemico' : 'neutrale';
      p.schieramento = giro[(giro.indexOf(ora) + 1) % 3];
      salva(); render();
    },
    'vista-carta'() { try { if (localStorage.getItem('vista-carta') === '1') localStorage.removeItem('vista-carta'); else localStorage.setItem('vista-carta', '1'); } catch { /* solo per ora */ } render(); },
    'mostro-scontro'(el) {
      const p = personaggio(el.dataset.id);
      const c = p && campagna(p.campagnaId);
      if (!c) return;
      const box = el.closest('.riga-mostro, .pannello');
      const qta = box?.querySelector('.mostro-qta')?.value || 1;
      const pfScritti = box?.querySelector('.mostro-pf')?.value ?? '';
      let quanti;
      try { quanti = pf1.aggiungiMostro(c, p, qta, pfScritti); } catch (e) { toast(esc(e.message), 'errore'); return; }
      toast(`⚔ ${quanti > 1 ? `${quanti} × ` : ''}<b>${esc(p.nome)}</b> nello scontro · <a href="#/campagna/${c.id}/combattimento">apri il combattimento</a>`);
    },
    'blocco-sposta'(el) { const p = personaggio(el.dataset.id); if (p) spostaBlocco(p, el.dataset.k, el.dataset.prima ? { prima: el.dataset.prima } : el.dataset.dopo ? { dopo: el.dataset.dopo } : Number(el.dataset.d), el.dataset.indice === undefined); },
    // Indice laterale: apre la sezione se è chiusa e ci porta la pagina
    'salta-blocco'(el) {
      const k = el.dataset.vai ?? el.dataset.blocco;
      const cerca = () => (k ? $(`#contenuto [data-blocco="${CSS.escape(k)}"]`) : null);
      let dest = cerca();
      // Nascosta dalla linguetta scelta: si torna a «Tutto»
      if (dest && !dest.offsetHeight) { $('#contenuto .pf-linguette [data-k="tutto"]')?.click(); dest = cerca(); }
      if (!k) { const c = $('#contenuto'); c.scrollTo({ top: 0, behavior: 'smooth' }); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (!dest) return;
      if (dest.tagName === 'DETAILS' && !dest.open) dest.open = true;
      dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
      dest.classList.remove('salto-arrivo');
      void dest.offsetWidth;
      dest.classList.add('salto-arrivo');
      if (window.innerWidth < 1300) document.getElementById('salti-scheda')?.classList.remove('aperta');
    },
    'salti-apri'() {
      const nav = document.getElementById('salti-scheda');
      if (!nav) return;
      nav.classList.toggle('aperta');
      document.body.classList.toggle('salti-aperti', nav.classList.contains('aperta'));
      try { localStorage.setItem('salti-aperti', nav.classList.contains('aperta') ? '1' : '0'); } catch { /* niente */ }
    },
    'blocco-predefinito'(el) {
      const p = personaggio(el.dataset.id);
      if (!p) return;
      delete p.ordineBlocchi;
      salva();
      render();
      toast('Blocchi della scheda di nuovo nell\'ordine di partenza');
    },
    'racc-apri'(el) { raccolta(el.dataset.racc)?.vai(el.dataset.id); },
    async 'lore-importa'(el) {
      const rc = raccolta(el.dataset.racc);
      if (!rc) return;
      if (!window.gdr?.importaLore) { toast('L\'importazione dei documenti funziona solo nell\'app (non nel browser)', 'errore'); return; }
      toast('📜 Lettura dei documenti…');
      let risultati;
      try { risultati = await window.gdr.importaLore(); } catch (e) { toast(`Impossibile leggere i documenti: ${esc(e.message)}`, 'errore'); return; }
      if (!risultati?.length) return;
      const nuove = [];
      const avvisi = [];
      for (const r of risultati) {
        if (r.errore) { avvisi.push(`«${esc(r.titolo)}»: ${esc(r.errore)}`); continue; }
        const html = pulisciLore(r.html);
        if (!loreTestoBreve(html)) { avvisi.push(`«${esc(r.titolo)}»: nessun testo trovato${r.avvisi?.length ? ` (${esc(r.avvisi[0])})` : ''}`); continue; }
        const base = { formato: r.formato, fonte: `${r.titolo}.${r.formato}`, creata: Date.now() };
        const capitoli = capitoliLore(html);
        if (capitoli && capitoli.length > 1 && confirm(`«${r.titolo}» contiene ${capitoli.length} capitoli.\n\nVuoi una pagina per ogni capitolo?\n(Annulla = tutto in una sola pagina; potrai dividerlo anche dopo.)`)) {
          for (const cap of capitoli) nuove.push({ id: uid(), titolo: cap.titolo || r.titolo, html: cap.html, ...base });
        } else nuove.push({ id: uid(), titolo: r.titolo, html, ...base });
        for (const a of r.avvisi || []) if (!avvisi.includes(a)) avvisi.push(esc(a));
      }
      if (nuove.length) {
        rc.lista.push(...nuove);
        salva();
        rc.vai(nuove[0].id);
      }
      toast(`${nuove.length ? `📜 Aggiunt${nuove.length === 1 ? 'a 1 pagina' : `e ${nuove.length} pagine`} ${rc.nome === 'lore' ? 'alla lore' : 'ai documenti del personaggio'}` : 'Nessuna pagina aggiunta'}${avvisi.length ? `<br><small>${avvisi.join('<br>')}</small>` : ''}`, nuove.length ? '' : 'errore');
    },
    'lore-nuova'(el) {
      const rc = raccolta(el.dataset.racc);
      if (!rc) return;
      const p = { id: uid(), titolo: 'Nuova pagina', html: '<p></p>', creata: Date.now() };
      rc.lista.push(p);
      salva();
      loreModifica = p.id;
      rc.vai(p.id);
      setTimeout(() => { const t = $('#lore-titolo'); if (t) { t.focus(); t.select(); } }, 60);
    },
    'barra-riduci'() { barraRidotta(true); },
    'scrittura-apri'() { window.Scrittura.apri(); },
    'lore-modifica'(el) { loreModifica = el.dataset.id; render(); setTimeout(() => $('#lore-testo')?.focus(), 50); },
    'lore-annulla'() { loreModifica = null; render(); },
    'lore-salva'(el) {
      const p = raccolta(el.dataset.racc)?.lista.find((x) => x.id === el.dataset.id);
      if (!p) return;
      p.titolo = ($('#lore-titolo')?.value || '').trim() || 'Senza titolo';
      p.html = pulisciLore($('#lore-testo')?.innerHTML || '');
      p.modificata = Date.now();
      loreModifica = null;
      salva();
      render();
      toast('📜 Pagina salvata');
    },
    'lore-dividi'(el) {
      const rc = raccolta(el.dataset.racc);
      const i = (rc?.lista || []).findIndex((x) => x.id === el.dataset.id);
      if (i < 0) return;
      const p = rc.lista[i];
      const capitoli = capitoliLore(p.html);
      if (!capitoli || capitoli.length < 2) return;
      if (!confirm(`Dividere «${p.titolo}» in ${capitoli.length} pagine, una per capitolo?`)) return;
      const nuove = capitoli.map((cap) => ({ id: uid(), titolo: cap.titolo || p.titolo, html: cap.html, formato: p.formato, fonte: p.fonte, creata: p.creata || Date.now() }));
      rc.lista.splice(i, 1, ...nuove);
      salva();
      rc.vai(nuove[0].id);
      toast(`✂️ Creata una pagina per ognuno dei ${nuove.length} capitoli`);
    },
    'lore-sposta'(el) {
      const l = raccolta(el.dataset.racc)?.lista || [];
      const i = l.findIndex((x) => x.id === el.dataset.id);
      const j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      salva();
      render();
    },
    'lore-elimina'(el) {
      const rc = raccolta(el.dataset.racc);
      const i = (rc?.lista || []).findIndex((x) => x.id === el.dataset.id);
      if (i < 0) return;
      if (!confirm(`Eliminare la pagina «${rc.lista[i].titolo}»? Resta nel cestino per 30 giorni; il documento originale sul computer non viene toccato.`)) return;
      const di = el.dataset.racc, [pagina] = rc.lista.splice(i, 1);
      memorizzaEliminazione('pagina', pagina.titolo, di.startsWith('campagna:') ? di.slice(9) : personaggio(di.split(':')[1])?.campagnaId || '', { pagine: [{ di, posto: i, pagina }] }, `Pagina <b>${esc(pagina.titolo)}</b> eliminata`);
      salva();
      rc.vai('');
    },
    // Porta alla scheda Dettagli con il campo del nome già selezionato
    'rinomina-campagna'(el) {
      const dest = `#/campagna/${el.dataset.id}/dettagli`;
      const fuoco = () => { const i = $('#nome-campagna'); if (i) { i.focus(); i.select(); } };
      if (location.hash !== dest) { location.hash = dest; setTimeout(fuoco, 100); } else fuoco();
    },
    'elimina-campagna'(el) {
      const c = campagna(el.dataset.id);
      if (!c || !confirm(`Eliminare la campagna "${c.nome}" con tutte le sue sessioni e i suoi personaggi? Resta nel cestino per 30 giorni.`)) return;
      memorizzaEliminazione('campagna', c.nome, c.id, { campagne: [c], sessioni: S.sessioni.filter((x) => x.campagnaId === c.id), personaggi: S.personaggi.filter((x) => x.campagnaId === c.id), astronavi: S.astronavi.filter((x) => x.campagnaId === c.id) }, `Campagna <b>${esc(c.nome)}</b> eliminata`);
      S.campagne = S.campagne.filter((x) => x !== c);
      S.sessioni = S.sessioni.filter((x) => x.campagnaId !== c.id);
      S.personaggi = S.personaggi.filter((x) => x.campagnaId !== c.id);
      S.astronavi = S.astronavi.filter((x) => x.campagnaId !== c.id);
      salva();
      if (location.hash === '#/campagne' || location.hash === '') render(); else location.hash = '#/campagne';
    },
    'nv-nuova'(el) {
      const c = campagna(el.dataset.campagna);
      if (!c) return;
      const v = nv.nuova(c.id, `Astronave ${S.astronavi.filter((x) => x.campagnaId === c.id).length + 1}`);
      S.astronavi.push(v);
      salva();
      location.hash = `#/astronave/${v.id}`;
    },
    'nv-elimina'(el) {
      const v = nave(el.dataset.id);
      if (!v || !confirm(`Eliminare l'astronave "${v.nome}"? Resta nel cestino per 30 giorni.`)) return;
      memorizzaEliminazione('astronave', v.nome, v.campagnaId, { astronavi: [v] }, `<b>${esc(v.nome)}</b> eliminata`);
      S.astronavi = S.astronavi.filter((x) => x !== v);
      salva();
      location.hash = v.campagnaId && campagna(v.campagnaId) ? `#/campagna/${v.campagnaId}/astronavi` : '#/';
    },
    'nv-esporta'(el) {
      const v = nave(el.dataset.id);
      if (!v) return;
      esportaNave(v);
      toast(`💾 File dell'astronave <b>${esc(v.nome)}</b> salvato: mandalo ai giocatori, che lo importano nel kit con «📥 Importa scheda»`);
    },
    'elimina-personaggio'(el) {
      const p = personaggio(el.dataset.id);
      if (!p || !confirm(`Eliminare "${p.nome}"? Resta nel cestino per 30 giorni; il testo dei diari non viene toccato.`)) return;
      // Toglie il personaggio anche da un eventuale combattimento in corso
      const inc = campagna(p.campagnaId)?.incontro;
      const nelloScontro = (inc?.combattenti || []).filter((x) => x.pgId === p.id);
      memorizzaEliminazione('personaggio', p.nome, p.campagnaId, { personaggi: [p], combattenti: nelloScontro.map((cb) => ({ campagnaId: p.campagnaId, cb })) }, `<b>${esc(p.nome)}</b> eliminato`);
      S.personaggi = S.personaggi.filter((x) => x !== p);
      if (inc && nelloScontro.length) { inc.combattenti = inc.combattenti.filter((x) => x.pgId !== p.id); if (nelloScontro.some((x) => x.id === inc.attivo)) inc.attivo = inc.combattenti[0]?.id || null; }
      salva();
      if (dvG.pgId === p.id) dvGFerma(); // resta il ricordo della campagna: ripristinandola dal cestino si ricollega
      if (location.hash.startsWith('#/personaggio/')) location.hash = campagna(p.campagnaId)?.perGiocatore ? CASA : `#/campagna/${p.campagnaId}/personaggi`; else render();
    },
    'annulla-eliminazione'() {
      const u = ultimaEliminazione;
      ultimaEliminazione = null;
      if (!u || !window.Cestino.ripristina(S, u)) return;
      salva();
      render();
      toast('↩ Eliminazione annullata');
    },
    'cest-ripristina'(el) {
      const v = window.Cestino.ripristina(S, el.dataset.id);
      if (!v) return;
      salva();
      render();
      toast(`↩ <b>${esc(v.titolo)}</b> è tornato al suo posto`);
    },
    'cest-via'(el) {
      const v = (S.cestino || []).find((x) => x.id === el.dataset.id);
      if (!v || !confirm(`Eliminare per sempre «${v.titolo}»? Non si potrà più recuperare.`)) return;
      S.cestino = S.cestino.filter((x) => x !== v);
      salva();
      render();
    },
    'cest-svuota'() {
      if (!confirm(`Eliminare per sempre i ${S.cestino.length} elementi del cestino? Non si potranno più recuperare.`)) return;
      S.cestino = [];
      salva();
      render();
    },
    'crea-png-da-citazione'(el) {
      const p = nuovoPersonaggio(el.dataset.campagna, el.dataset.nome, 'PNG');
      toast(`PNG <b>${esc(p.nome)}</b> creato. <a href="#/personaggio/${p.id}">Apri scheda</a>`);
      render();
    },
    'tira-car'(el) { const p = personaggio(el.dataset.id); if (p) tiroCaratteristica(p, el.dataset.chiave); },
    'tira-iniziativa'(el) { const p = personaggio(el.dataset.id); if (p && eseguiTiro('1d20' + fmtMod(Number(p.iniziativa) || 0), ` · Iniziativa`)) render(); },
    'tira-abil'(el) { const p = personaggio(el.dataset.id); if (p) tiroAbilita(p, el.dataset.chiave); },
    'tiro-rapido'(el) { if (eseguiTiro(el.dataset.espr, '', { suSchermo: dadiSuSchermo() })) render(); },
    'dado-schermo'(el) {
      const t = S.tiri.find((x) => x.id === el.dataset.tiro);
      if (!t) return;
      mostraDado(t);
      toast(schermoPronto() ? '🖥 Tiro mostrato sul secondo schermo' : '🖥 Tiro mandato. Se lo schermo dei giocatori non è aperto, usa «Apri lo schermo» nel Tiradadi');
    },
    'dado-schermo-via'() { S.dadoSchermo = null; salva(); toast('Tiro tolto dal secondo schermo'); },
    async 'dado-schermo-apri'() {
      const cid = campagnaDelloSchermo();
      if (!cid) { toast('Crea prima una campagna: lo schermo dei giocatori è il suo', 'errore'); return; }
      schermoDi = cid;
      try { await (window.gdr?.apriSchermo ? window.gdr.apriSchermo(cid) : window.open(`index.html?schermo=1#/schermo/${cid}`, 'schermo-gdr')); } catch (e) { toast(`Schermo non aperto: ${esc(e.message)}`, 'errore'); }
    },
    'svuota-tiri'() { if (confirm('Svuotare la cronologia dei tiri?')) { S.tiri = []; salva(); render(); } },
    'nuovo-regolamento'() {
      const r = { id: uid(), nome: 'Nuovo regolamento', modalita: 'd20', dado: '1d20', descrizione: '', campi: ['Classe', 'Livello'], caratteristiche: [], abilita: [], risorse: [{ nome: 'Punti Ferita', max: '' }], note: '' };
      S.regolamenti.push(r);
      salva();
      location.hash = `#/regolamento/${r.id}`;
    },
    'duplica-regolamento'(el) {
      const r = regolamento(el.dataset.id);
      const copia = { ...JSON.parse(JSON.stringify(r)), id: uid(), nome: r.nome + ' (copia)' };
      S.regolamenti.push(copia);
      salva();
      location.hash = `#/regolamento/${copia.id}`;
    },
    'elimina-regolamento'(el) {
      const r = regolamento(el.dataset.id);
      const usato = S.campagne.filter((c) => c.regolamentoId === r.id);
      if (usato.length) { toast(`Non puoi eliminarlo: è usato da ${usato.map((c) => esc(c.nome)).join(', ')}.`, 'errore'); return; }
      if (!confirm(`Eliminare il regolamento "${r.nome}"? Resta nel cestino per 30 giorni.`)) return;
      memorizzaEliminazione('regolamento', r.nome, '', { regolamenti: [r] }, `Regolamento <b>${esc(r.nome)}</b> eliminato`);
      S.regolamenti = S.regolamenti.filter((x) => x !== r);
      if (r.id === 'vsb') S.tolti = [...new Set([...(S.tolti || []), 'vsb'])]; // non torna al prossimo avvio
      salva();
      location.hash = '#/regolamenti';
    },
    async esporta() {
      try {
        const ids = await window.Backup.chiediCampagne(esc, S);
        if (!ids) return;
        const tutte = ids.length === S.campagne.length, scelte = S.campagne.filter((c) => ids.includes(c.id));
        const r = await archivio.esporta(tutte ? S : window.Backup.soloCampagne(S, ids), ids.length === 1 ? scelte[0].nome : '');
        if (!r) return;
        const mancanti = r.mancanti || [];
        toast(`Backup salvato in <b>${esc(r.dove || r)}</b>${r.file ? ` con ${r.file} file tra immagini, documenti e musica` : ''}${mancanti.length ? `<br>⚠ Non trovati sul disco, quindi non inclusi: ${esc(mancanti.join(', '))}` : ''}`, mancanti.length ? 'errore' : '');
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    async importa() {
      try {
        const pc = !!window.gdr?.importaFile;
        const b = pc ? { dati: await archivio.importa() } : await scegliBackup();
        const d = b?.dati;
        if (!d) return;
        if (!Array.isArray(d.campagne) || !Array.isArray(d.regolamenti)) throw new Error('Il file non sembra un backup di Cronache del Master');
        const come = await window.Backup.chiediImporta(esc, S, d);
        if (!come) return;
        // Immagini, documenti e musica: sul PC nella cartella dei dati; su tablet e browser dentro i dati, finché c'è posto
        let nota = '';
        if (pc) {
          const esito = await window.gdr.importaFile();
          window.Backup.rinomina(d, esito);
          if (esito.errori.length) nota = `<br>⚠ File non copiati: ${esc(esito.errori.join(', '))}`;
        } else if (b.zip) {
          const restano = await allegati.incorpora(d, b.zip, come === 'unisci' ? JSON.stringify(S).length : 0);
          if (restano) nota = `<br>${restano === 1 ? 'Un allegato è troppo grande per questo dispositivo: resta' : `${restano} allegati sono troppo grandi per questo dispositivo: restano`} sul PC`;
        }
        normalizza(d);
        if (come === 'sostituisci' && S.identitaOnline) d.identitaOnline = S.identitaOnline; // chi scrive nelle campagne online
        if (come === 'sostituisci' && S.copiaOnline) d.copiaOnline = S.copiaOnline; // il codice della copia online resta quello di questo dispositivo
        S = come === 'unisci' ? window.Backup.unisci(S, d) : d;
        delete S.parziale;
        salva();
        location.hash = '#/campagne';
        render();
        toast(`Backup importato${nota}`, /⚠/.test(nota) ? 'errore' : '');
      } catch (e) { toast(esc(String(e.message || e).replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '')), 'errore'); }
    },
    'apri-cartella'() { archivio.apriCartella(); },
    'co-attiva'() {
      const codice = CO.nuovoCodice();
      S.copiaOnline = { codice, attivata: Date.now() };
      co.mostra = true;
      salva();
      programmaCopiaOnline(true);
      render();
      toast(`☁ Copia online attivata. Codice di ripristino: <b>${esc(codice)}</b> — scrivilo in un posto sicuro`);
    },
    'co-salva'() { programmaCopiaOnline(true); toast('☁ Copia online in partenza…'); },
    'co-mostra'() { co.mostra = !co.mostra; render(); },
    async 'co-copia'() { try { await navigator.clipboard.writeText(S.copiaOnline?.codice || ''); toast('📋 Codice copiato'); } catch { toast('Copia non riuscita: selezionalo e copialo a mano', 'errore'); } },
    'co-disattiva'() {
      if (!S.copiaOnline || !confirm('Disattivare la copia online? Le copie già salvate restano sul database e si possono ancora ripristinare con il codice.')) return;
      delete S.copiaOnline;
      clearTimeout(co.timer);
      co.ultima = 0; co.errore = ''; co.mostra = false;
      salva();
      render();
    },
    async 'co-ripristina'(el) {
      const quale = el.dataset.quale;
      const codice = CO.normCodice(co.codiceCercato);
      if (!codice || !quale) return;
      try {
        const id = await CO.idDa(codice);
        const pacchetto = await DV.leggi(`backup/${id}/${quale}`);
        const d = await CO.decifra(pacchetto, codice);
        if (!Array.isArray(d.campagne) || !Array.isArray(d.regolamenti)) throw new Error('la copia non contiene dati di Cronache del Master');
        if (!confirm(`Sostituire TUTTI i dati di questo PC con la copia online (${d.campagne.length} ${d.campagne.length === 1 ? 'campagna' : 'campagne'})? Conviene esportare prima un backup dei dati attuali.`)) return;
        const persi = await allegatiDaOnline(id, codice, d);
        S = normalizza(d);
        S.copiaOnline = { ...(S.copiaOnline || {}), codice };
        co.trovate = null;
        salva();
        location.hash = '#/campagne';
        render();
        toast(`↩ Dati ripristinati dalla copia online (${d.campagne.length} ${d.campagne.length === 1 ? 'campagna' : 'campagne'})${persi ? `<br>⚠ ${persi === 1 ? 'Un allegato non c\'è' : `${persi} allegati non ci sono`} su questo dispositivo: era troppo grande, o non si è scaricato` : ''}`, persi ? 'errore' : '');
      } catch (e) { toast(`Ripristino non riuscito: ${esc(e.message || e)}`, 'errore'); }
    },
    async 'cw-dati-scegli'() {
      try {
        clearTimeout(timerSalva);
        timerSalva = null;
        const r = await CW.scegliDati(S);
        await archivioBase.salva(S);
        alert(r.esisteva ? `La cartella «${r.nome}» contiene già i dati: da ora si usano quelli.${r.copia ? `\nI dati che c'erano in questo browser sono nella copia ${r.copia}, nella stessa cartella.` : ''}`
          : `I dati di questo browser sono stati copiati nella cartella «${r.nome}» (dati.json).`);
        location.reload();
      } catch (e) { if (e?.name !== 'AbortError') toast(`Cartella non scelta: ${esc(e.message)}`, 'errore'); }
    },
    async 'cw-schede-scegli'() {
      try {
        const r = await CW.scegliSchede();
        const n = await CW.scriviSchede(S.personaggi.map(fileScheda));
        toast(`📁 Schede salvate nella cartella <b>${esc(r.nome)}</b>${n ? ` (${n})` : ''}`);
        render();
      } catch (e) { if (e?.name !== 'AbortError') toast(`Cartella non scelta: ${esc(e.message)}`, 'errore'); }
    },
    async 'adm-chiave'() {
      const r = await window.gdr.admin.chiave();
      if (!r.ok) { if (r.errore) toast(esc(r.errore), 'errore'); return; }
      toast(`Chiave caricata. Ora puoi cancellare il file scaricato (${esc(r.v.file)}).`, 'ok');
      adm.stato = null; render();
    },
    async 'adm-togli'() {
      if (!confirm('Togliere la chiave di amministrazione da questo PC? Per gestire di nuovo gli account dovrai ricaricarla.')) return;
      await window.gdr.admin.togliChiave(); adm.stato = null; adm.lista = null; render();
    },
    'adm-aggiorna'() { caricaAdmin(); },
    async 'adm-password'(el) {
      const inp = document.getElementById(`adm-pw-${el.dataset.uid}`);
      const r = await window.gdr.admin.password(el.dataset.uid, inp?.value || '');
      if (r.ok) { inp.value = ''; toast('Password cambiata', 'ok'); } else toast(esc(r.errore), 'errore');
    },
    async 'adm-disattiva'(el) {
      const r = await window.gdr.admin.disattiva(el.dataset.uid, !!el.dataset.si);
      if (r.ok) caricaAdmin(); else toast(esc(r.errore), 'errore');
    },
    async 'adm-cancella'(el) {
      if (!confirm(`Cancellare l'account «${el.dataset.nome}»?\n\nNon si può annullare: chi lo usa non potrà più entrare.`)) return;
      const conDati = confirm(`Cancellare anche tutti i dati online dell'account «${el.dataset.nome}» (campagne, personaggi, copie)?\n\nOK = cancella anche i dati (non si recuperano)\nAnnulla = lascia i dati nel database`);
      const r = await window.gdr.admin.cancella(el.dataset.uid, conDati);
      if (r.ok) { toast('Account cancellato', 'ok'); caricaAdmin(); } else toast(esc(r.errore), 'errore');
    },
    async 'adm-cancella-dati'(el) {
      if (!confirm('Cancellare questi dati rimasti senza account? Non si recuperano.')) return;
      const r = await window.gdr.admin.cancellaDati(el.dataset.uid);
      if (r.ok) caricaAdmin(); else toast(esc(r.errore), 'errore');
    },
    async 'adm-copie'(el) {
      if (!confirm('Cancellare le copie conservate di questo account (le versioni sostituite quando due dispositivi salvavano insieme)? I dati attuali restano.')) return;
      const r = await window.gdr.admin.svuotaCopie(el.dataset.uid);
      if (r.ok) caricaAdmin(); else toast(esc(r.errore), 'errore');
    },
    async 'adm-crea'() {
      const nomeU = document.getElementById('adm-nuovo-nome')?.value || '';
      const email = window.AccessoUtente?.emailDa(nomeU) || '';
      if (!email) { toast('Nome utente troppo corto (almeno 3 caratteri)', 'errore'); return; }
      const r = await window.gdr.admin.crea(email, document.getElementById('adm-nuovo-pw')?.value || '');
      if (r.ok) { toast(`Account «${esc(nomeU.trim())}» creato`, 'ok'); caricaAdmin(); } else toast(esc(r.errore), 'errore');
    },
    async 'acc-entra'() {
      if (!(await ACC.mostraAccesso())) return;
      clearTimeout(timerSalva); timerSalva = null;
      await archivio.salva(S);
      location.reload(); // alla riapertura i dati arrivano dall'account (o ci vanno, se è nuovo)
    },
    async 'acc-invia'() {
      await archivio.salva(S);
      await archivio.invia();
      toast(ACC.stato.errore ? `Non è andato online: ${esc(ACC.stato.errore)}` : 'Dati online', ACC.stato.errore ? 'errore' : 'ok');
    },
    async 'acc-copie'() {
      acc.errore = '';
      try { acc.copie = await archivio.copie(); } catch (e) { acc.errore = `Non si leggono: ${e.message || e}`; }
      render();
    },
    async 'acc-copia-file'(el) {
      try { const d = await archivio.apriCopia(el.dataset.k), r = await archivio.esporta(d); if (r !== false && r !== null) toast('⬇ File di backup salvato'); } catch (e) { toast(`Non riuscito: ${esc(e.message || e)}`, 'errore'); }
    },
    async 'acc-copia-usa'(el) {
      try {
        const d = await archivio.apriCopia(el.dataset.k);
        if (!Array.isArray(d?.campagne) || !Array.isArray(d.personaggi)) throw new Error('la copia non contiene dati dell\'app');
        if (!confirm(`Versione del ${quando(Number(el.dataset.k))}\n\nCampagne: ${d.campagne.map((c) => c.nome).join(', ') || 'nessuna'}\nPersonaggi: ${d.personaggi.length} · Sessioni: ${(d.sessioni || []).length}\n\nMetterla al posto dei dati di adesso (campagne: ${S.campagne.length}, personaggi: ${S.personaggi.length}, sessioni: ${S.sessioni.length})? Quelli di adesso restano tra le versioni sostituite.`)) return;
        clearTimeout(timerSalva); timerSalva = null;
        await archivio.salva(S);
        await archivio.invia();
        if (ACC.stato.errore) throw new Error(ACC.stato.errore);
        await archivio.mettiDaParte();
        S = normalizza(d);
        await archivio.salva(S);
        await archivio.invia();
        acc.copie = null;
        render();
        if (ACC.stato.errore) throw new Error(ACC.stato.errore);
        toast('↩ Versione recuperata');
      } catch (e) { toast(`Recupero non riuscito: ${esc(e.message || e)}`, 'errore'); }
    },
    async 'acc-esci'() {
      if (!confirm('Uscire dall\'account? I dati restano online e li ritrovi entrando di nuovo.')) return;
      clearTimeout(timerSalva); timerSalva = null;
      try { await archivio.salva(S); await ACC.esci(archivio); location.reload(); } catch (e) { toast(esc(e.message || e), 'errore'); }
    },
    async 'cw-ricollega'(el) {
      try {
        if (!(await CW.ricollega(el.dataset.k))) { toast('Permesso non dato: la cartella resta scollegata', 'errore'); return; }
        if (el.dataset.k === 'dati') { await archivioBase.salva(S); location.reload(); return; }
        await CW.scriviSchede(S.personaggi.map(fileScheda));
        toast('🔗 Cartella ricollegata');
        render();
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    async 'cw-dimentica'(el) {
      if (!confirm(el.dataset.k === 'dati' ? 'Smettere di usare la cartella? Da ora i dati restano solo in questo browser (il file nella cartella non viene toccato).' : 'Smettere di salvare le schede nella cartella? I file già scritti restano lì.')) return;
      await CW.dimentica(el.dataset.k);
      render();
    },
    'torna-indietro'() { cron.indietro(); },
    'ling-vai'(el) { const y = ling.vai(Number(el.dataset.id), $('#contenuto').scrollTop); if (y !== null) { $('#contenuto').scrollTop = y; disegnaLinguette(); } },
    'ling-chiudi'(el) { chiudiLinguetta(Number(el.dataset.id)); },
    'ling-nuova'() { const c = campagnaQui(); ling.apri(c ? `/campagna/${c}/personaggi` : slegata(personaggio(schedaInPagina())) ? '/schede' : '/campagne'); setTimeout(disegnaLinguette, 0); },
    async 'stampa-gen'(el) {
      const p = personaggio(el.dataset.id);
      if (!p) return;
      const scelte = await chiediSezioni(p, el.dataset.md ? 'Esporta .md' : el.dataset.pdf ? 'Esporta PDF' : 'Stampa', !!el.dataset.md);
      if (!scelte) return;
      opzStampaGen = scelte;
      if (el.dataset.md) {
        let html;
        try { html = vistaTavoloGenerica(p); } finally { opzStampaGen = null; }
        await salvaMd(p, html);
        return;
      }
      render();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
      try {
        if (!el.dataset.pdf) window.print();
        else {
          const file = await (window.gdr?.pdf ? window.gdr.pdf(p.nome || 'scheda') : Promise.reject(new Error('disponibile solo nell\'app: usa Stampa › «Salva come PDF»')));
          if (file) toast(`📄 Scheda salvata in PDF: <b>${esc(file)}</b>`);
        }
      } catch (e) { toast(`PDF non creato: ${esc(e.message)}`, 'errore'); } finally { opzStampaGen = null; render(); }
    },
    'pg-esporta'(el) {
      const p = personaggio(el.dataset.id);
      if (!p) return;
      esportaScheda(p);
      toast(`💾 File della scheda di <b>${esc(p.nome)}</b> salvato${GIOCATORE ? ' nella cartella Download: mandalo al master' : ''}`);
    },
    // Giocatore: ricarica una scheda (sua o rimandata dal master) per continuare a compilarla
    async 'giocatore-carica'() {
      try {
        const d = await leggiFileScheda();
        if (!d) return;
        // File di un'astronave mandato dal master: si guarda (con le prove dell'equipaggio)
        if (d.formato === FORMATO_NAVE) {
          const v = { ...d.nave, _personaggi: d.personaggi || [] };
          S.astronavi = S.astronavi.filter((x) => x.id !== v.id).concat(v);
          salva();
          location.hash = `#/astronave/${v.id}`;
          toast(`🚀 Astronave <b>${esc(v.nome)}</b> importata`);
          return;
        }
        const r = S.regolamenti.find((x) => x.id === d.regolamento?.id) || S.regolamenti.find((x) => x.scheda && x.scheda === d.regolamento?.scheda);
        if (!r) { toast(`Questa scheda usa il regolamento «${esc(d.regolamento?.nome || '?')}», che qui non c'è`, 'errore'); return; }
        const c = campagnaGiocatore(r.id);
        let esiste = S.personaggi.find((x) => x.id === d.personaggio.id);
        const p = { ...d.personaggio, campagnaId: c.id };
        if (esiste && !schedeMie().includes(esiste)) { esiste = null; p.id = uid(); } // lo stesso personaggio in una sua campagna non si tocca
        if (esiste) Object.assign(esiste, p); else S.personaggi.push(p);
        salva();
        location.hash = `#/personaggio/${p.id}`;
        toast(`📥 Scheda di <b>${esc(p.nome)}</b> importata`);
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    // Master: importa nella campagna la scheda mandata da un giocatore
    async 'pg-importa'(el) {
      const c = campagna(el.dataset.campagna);
      if (!c) return;
      try {
        const d = await leggiFileScheda();
        if (!d) return;
        if (d.formato === FORMATO_NAVE) { toast('Questo è il file di un\'astronave: le astronavi si creano nella scheda «Astronavi» della campagna', 'errore'); return; }
        const rc = regolamento(c.regolamentoId);
        if (rc && d.regolamento?.id !== rc.id && (d.regolamento?.scheda || '') !== (rc.scheda || '')
          && !confirm(`La scheda è fatta con «${d.regolamento?.nome}», ma la campagna usa «${rc.nome}». Importarla comunque?`)) return;
        const nuovo = { ...d.personaggio, campagnaId: c.id, tipo: el.dataset.tipo || d.personaggio.tipo || 'PG', importato: Date.now(), idGiocatore: d.personaggio.idGiocatore || d.personaggio.id };
        const stesso = S.personaggi.find((x) => x.campagnaId === c.id && (x.id === nuovo.id || norm(x.nome) === norm(nuovo.nome)));
        if (stesso && confirm(`In questa campagna c'è già «${stesso.nome}». Sostituire la sua scheda con quella del file?\n\nOK = sostituisci · Annulla = aggiungi come personaggio nuovo`)) {
          const id = stesso.id, suoi = soloLocali(stesso);
          // I documenti del master non sono nel file del giocatore: restano, insieme a quelli che arrivano
          const documenti = [...(stesso.documenti || []), ...(Array.isArray(nuovo.documenti) ? nuovo.documenti : []).filter((x) => !(stesso.documenti || []).some((y) => y.id === x.id))];
          for (const k of Object.keys(stesso)) delete stesso[k];
          Object.assign(stesso, suoi, nuovo, { id, campagnaId: c.id });
          if (documenti.length) stesso.documenti = documenti;
          salva();
          location.hash = `#/personaggio/${id}`;
          toast(`📥 Scheda di <b>${esc(stesso.nome)}</b> aggiornata dal file`);
          return;
        }
        nuovo.id = uid();
        if (stesso) nuovo.nome = `${nuovo.nome} (importato)`;
        S.personaggi.push(nuovo);
        salva();
        location.hash = `#/personaggio/${nuovo.id}`;
        toast(`📥 <b>${esc(nuovo.nome)}</b> importato nella campagna${nuovo.giocatore ? ` (giocatore: ${esc(nuovo.giocatore)})` : ''}`);
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    async 'kit-crea'() {
      if (!window.gdr?.creaKit) return;
      try {
        const cartella = await window.gdr.creaKit();
        if (cartella) toast(`🎁 Kit per i giocatori creato in <b>${esc(cartella)}</b>: comprimi la cartella e mandala ai giocatori`);
      } catch (e) { toast(`Kit non creato: ${esc(e.message)}`, 'errore'); }
    },
    // Sessione dal vivo
    // Il giocatore ha finito il turno: lo dice al master, che passa al prossimo
    'dv-fine-turno'() {
      if (!dvG.codice || !dvAttivo() || !dvG.statoMaster?.turno || dvG.fineInviato) return;
      dvG.fineInviato = true;
      const codice = dvG.codice;
      const nome = personaggio(dvG.pgId)?.nome || 'Un giocatore';
      DV.mioUid().then((io) => DV.aggiungi(`sessioni/${codice}/eventi`, { uid: io, testo: `${nome} finisce il turno`.slice(0, 480), t: DV.ORA, fineTurno: true }))
        .catch(() => { dvG.fineInviato = false; toast('Non sono riuscito ad avvisare il master: riprova', 'errore'); const el = $('#dv-scontro'); if (el) el.outerHTML = scontroDvGiocatore(); });
      const el = $('#dv-scontro');
      if (el) el.outerHTML = scontroDvGiocatore();
    },
    'dv-tiri'() { dvG.tiriPrivati = !dvG.tiriPrivati; dvGRicorda(); aggiornaBersaglio(); render(); },
    'dv-bersaglio'() { scegliBersaglio(); },
    'dv-tiri-pulisci'() { dvM.tiri = []; render(); },
    async 'dv-scollega'() {
      if (!confirm('Scollegare la scheda dalla campagna? Resta qui, ma non si aggiorna più con quella del master.')) return;
      delete legate()[dvG.pgId];
      scriviCollegate();
      await scollegaScheda();
      toast('🌐 Scheda scollegata dalla campagna');
    },
    // Campagna online, lato giocatore
    'cg-prendi'(el) { prendiDallaCampagna(el.dataset.k); },
    'cg-collega'(el) { location.hash = `#/personaggio/${el.dataset.id}`; dvGCollega(cercata.id, el.dataset.id); },
    'cg-chiudi'() { cercata = null; render(); },
    async 'cg-altra'(el) {
      const altro = dvG.altro;
      if (!altro) return;
      if (el.dataset.scelta === 'mia') { dvG.inviato = altro.aggiornato; dvG.altro = null; dvGRicorda(); aggiornaStatoDv(); await dvGInvia(true); return; }
      try {
        const io = await DV.mioUid(), arrivata = await CN.scarica(DV, dvG.codice, dvG.pgId, io), p = personaggio(dvG.pgId);
        mettiScheda(p, arrivata.personaggio);
        dvG.inviato = arrivata.aggiornato; dvG.altro = null; dvGRicorda(); salva(); render();
        await dvGInvia(true);
        toast('⤓ Scheda aggiornata dall\'altro dispositivo');
      } catch (e) { toast(`Scheda non scaricata: ${esc(e.message)}`, 'errore'); }
    },
    // Campagna online, lato master
    'cm-crea'(el) { const c = campagna(el.dataset.camp); if (c) campagnaOnlineCrea(c); },
    async 'cm-copia'(el) {
      const id = campagna(el.dataset.camp)?.dalVivo?.codice;
      if (!id) return;
      const testo = el.dataset.k === 'link' ? CN.link(window.DAL_VIVO_CONFIG.sitoGiocatori, id) : id;
      try { await navigator.clipboard.writeText(testo); toast(el.dataset.k === 'link' ? '🔗 Link copiato: mandalo ai giocatori' : '📋 ID copiato'); } catch { toast(`Copia non riuscita, eccolo: <b>${esc(testo)}</b>`, 'errore'); }
    },
    'cm-letto'(el) { const v = campagna(el.dataset.camp)?.dalVivo; if (v) delete v.novita; salva(); avvisaCollegati(); },
    'cm-riammetti'(el) { const v = campagna(el.dataset.camp)?.dalVivo; if (!v) return; delete v.legati?.[el.dataset.k]; dvM.visti = {}; salva(); toast('Riammesso: la scheda torna nella campagna'); if (dvM.copia) dvMElabora(dvM.copia); render(); },
    async 'cm-spegni'(el) {
      const c = campagna(el.dataset.camp), id = c?.dalVivo?.codice;
      if (!id || !confirm('Spegnere la campagna online? L\'ID non varrà più e le schede dei giocatori non si aggiorneranno. Le schede restano a te e a loro. Riaccendendola l\'ID sarà diverso.')) return;
      let resta = false;
      try {
        DV.usaIdentita(S.identitaOnline);
        for (const stanza of [CN.stanzaSchede(id), id]) resta = (await CN.togliStanza(DV, stanza)) || resta;
      } catch (e) { toast(`Non spenta: ${esc(e.message)}`, 'errore'); return; }
      delete c.dalVivo; // prima di smettere di ascoltare: lì non si scrive più
      if (dvM.codice === id) dvMFerma();
      if (c.incontro) delete c.incontro.collegati;
      salva();
      render();
      if (resta) toast('🌐 Campagna staccata, ma la stanza è rimasta sul database: era stata creata con un\'altra identità', 'errore');
      else toast('🌐 Campagna online spenta');
    },
    async 'apk-crea'() {
      if (!window.gdr?.creaApk || apk.inCorso) return;
      apk.inCorso = true;
      apk.stato = 'Avvio…';
      render();
      toast('🤖 Costruzione dell\'app Android avviata: ci vogliono 5-8 minuti, puoi continuare a lavorare');
      try {
        const r = await window.gdr.creaApk();
        apk.stato = `✅ Versione ${r.versione} pronta: ${r.file.split(/[\\/]/).pop()}`;
        toast(`🤖 App Android <b>${esc(r.versione)}</b> pronta in <b>${esc(r.cartella)}</b> (cartella aperta): copiala sul tablet e installala sopra quella vecchia`);
      } catch (e) {
        const motivo = String(e.message || e).replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '');
        apk.stato = `⚠ Non riuscita: ${motivo}`;
        toast(`App Android non creata: ${esc(motivo)}`, 'errore');
      } finally {
        apk.inCorso = false;
        render();
      }
    },
    async 'kit-crea-web'(el) {
      if (!window.gdr?.creaKitWeb) return;
      const testo = el.textContent;
      el.disabled = true;
      el.textContent = '⏳ Preparo il kit e lo carico su GitHub…';
      try {
        const r = await window.gdr.creaKitWeb();
        if (!r) return;
        if (r.pubblicato) {
          try { await navigator.clipboard.writeText(r.sito); } catch { /* appunti non disponibili */ }
          toast(`📱 ${r.modifiche ? 'Nuova versione caricata su GitHub' : 'Su GitHub c\'era già questa versione'}: <b>${esc(r.sito)}</b> (link copiato). I telefoni la scaricano alla prossima apertura con la connessione; il sito si aggiorna in un paio di minuti.`);
        } else if (r.errore) {
          toast(`Kit rigenerato in <b>${esc(r.cartella)}</b>, ma il caricamento su GitHub non è riuscito: ${esc(r.errore)}`, 'errore');
        } else {
          toast(`📱 Kit per tablet e telefoni pronto in <b>${esc(r.cartella)}</b>: pubblicalo seguendo il LEGGIMI e manda il link ai giocatori`);
        }
      } catch (e) { toast(`Kit non creato: ${esc(e.message)}`, 'errore'); } finally { el.disabled = false; el.textContent = testo; }
    },
    async 'dati-cambia'(el) {
      if (!window.gdr?.cambiaCartella) return;
      // Prima si salva tutto nella cartella attuale, poi si cambia e si ricarica
      clearTimeout(timerSalva);
      timerSalva = null;
      try { await archivio.salva(S); } catch (e) { toast(`Salvataggio non riuscito: ${esc(e.message)}`, 'errore'); return; }
      try {
        const r = await window.gdr.cambiaCartella(el.dataset.modo);
        if (!r) return;
        if (!r.cambiata) { toast('È già la cartella in uso'); return; }
        location.reload();
      } catch (e) { toast(esc(e.message), 'errore'); }
    },
    'ritratto-carica'(el) {
      const p = personaggio(el.dataset.id);
      if (!p) return;
      const scelta = document.createElement('input');
      scelta.type = 'file';
      scelta.accept = 'image/png,image/jpeg,image/webp,image/gif';
      scelta.addEventListener('change', async () => {
        const file = scelta.files?.[0];
        if (!file) return;
        if (file.size > 20 * 1024 * 1024) { toast('Immagine troppo grande (massimo 20 MB)', 'errore'); return; }
        try {
          const risultato = await regolaRitratto(await caricaImmagineFile(file));
          if (!risultato) return;
          p.immagine = risultato;
          p.modificato = Date.now();
          salva();
          render();
          toast('🖼 Immagine del personaggio aggiornata');
        } catch (e) { toast(esc(e.message), 'errore'); }
      });
      scelta.click();
    },
    'ritratto-togli'(el) {
      const p = personaggio(el.dataset.id);
      if (!p || !confirm(`Togliere l'immagine di ${p.nome}?`)) return;
      delete p.immagine;
      salva();
      render();
    },
  };

  function applicaBind(el) {
    const coll = { campagna: S.campagne, personaggio: S.personaggi, sessione: S.sessioni, regolamento: S.regolamenti }[el.dataset.bind];
    const ogg = coll?.find((o) => o.id === el.dataset.id);
    if (!ogg) return;
    if (el.dataset.lista) { ogg[el.dataset.lista] = analizza[el.dataset.lista](el.value); salva(); return; }
    let v = el.value;
    if (el.dataset.tipo === 'numero') v = v === '' ? '' : Number(v);
    const sez = el.dataset.sez;
    const chiave = el.dataset.chiave;
    if (!sez) {
      if (el.dataset.campo === 'nome' && !String(v).trim()) return; // un nome vuoto non si salva
      ogg[el.dataset.campo] = v;
    } else if (sez === 'risorse') {
      ogg.risorse = ogg.risorse || {};
      ogg.risorse[chiave] = ogg.risorse[chiave] || {};
      ogg.risorse[chiave][el.dataset.sub] = v;
    } else {
      ogg[sez] = ogg[sez] || {};
      ogg[sez][chiave] = v;
    }
    ogg.modificato = Date.now();
    salva();
    // Aggiornamenti mirati, senza ridisegnare la pagina (si perderebbe il cursore)
    if (!sez && el.dataset.campo === 'nome') {
      document.querySelectorAll(`[data-titolo="${el.dataset.bind}:${el.dataset.id}"]`).forEach((t) => { t.textContent = v; });
    }
    if (sez === 'caratteristiche') {
      const r = regDi(ogg);
      document.querySelectorAll('[data-mod]').forEach((m) => { if (m.dataset.mod === chiave) m.textContent = testoMod(r, v); });
    }
    if (el.id === 'testo-sessione') {
      const box = $('#png-riconosciuti');
      if (box) box.innerHTML = chipCitati(ogg.testo, personaggiDi(ogg.campagnaId)) || '<span class="muto">nessuno</span>';
    }
  }

  // ================= Autocompletamento @ nel diario =================
  let ac = null;
  let acChiusoA = null; // posizione della @ per cui l'utente ha chiuso i suggerimenti

  function coordCursore(ta, pos) {
    const st = getComputedStyle(ta);
    const div = document.createElement('div');
    for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'tabSize']) div.style[k] = st[k];
    Object.assign(div.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: ta.offsetWidth + 'px', top: '0', left: '-9999px' });
    div.textContent = ta.value.slice(0, pos);
    const span = document.createElement('span');
    span.textContent = ta.value.slice(pos) || '.';
    div.appendChild(span);
    document.body.appendChild(div);
    const r = ta.getBoundingClientRect();
    const alt = parseFloat(st.lineHeight) || 24;
    const out = { x: r.left + span.offsetLeft - ta.scrollLeft, y: r.top + span.offsetTop - ta.scrollTop + alt };
    div.remove();
    return out;
  }

  function aggiornaSuggerimenti(ta) {
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return chiudiSuggerimenti();
    const prima = ta.value.slice(0, pos);
    const m = prima.match(/(^|[^\p{L}\p{N}_])@\[?([^\n@[\]]{0,40})$/u);
    if (!m) { acChiusoA = null; return chiudiSuggerimenti(); }
    const q = m[2];
    const inizio = pos - m[0].length + m[1].length;
    if (/[.,;:!?()"]/.test(q) || /^\s|\s{2}/.test(q) || q.split(/\s+/).length > 4 || inizio === acChiusoA) return chiudiSuggerimenti();
    const s = sessione(ta.dataset.id);
    if (!s) return;
    const pers = personaggiDi(s.campagnaId);
    const qn = norm(q.trim());
    const voci = pers
      .map((p) => {
        const nomi = nomiDi(p).map(norm);
        const punti = !qn ? 1 : nomi.some((n) => n.startsWith(qn)) ? 3 : nomi.some((n) => n.split(/\s+/).some((w) => w.startsWith(qn))) ? 2 : nomi.some((n) => n.includes(qn)) ? 1 : 0;
        return { tipo: 'pg', p, punti };
      })
      .filter((v) => v.punti > 0)
      .sort((a, b) => b.punti - a.punti || (a.p.tipo === b.p.tipo ? 0 : a.p.tipo === 'PNG' ? -1 : 1) || a.p.nome.localeCompare(b.p.nome))
      .slice(0, 8);
    if (qn && !pers.some((p) => nomiDi(p).some((n) => norm(n) === qn))) voci.push({ tipo: 'nuovo', nome: q.trim() });
    if (!voci.length) return chiudiSuggerimenti();
    ac = { ta, inizio, fine: pos, voci, sel: 0 };
    disegnaSuggerimenti();
  }

  function disegnaSuggerimenti() {
    const box = $('#suggerimenti');
    box.innerHTML = ac.voci.map((v, i) => `<div class="sugg${i === ac.sel ? ' sel' : ''}" data-indice="${i}">${v.tipo === 'nuovo'
      ? `<span class="sugg-nuovo">+ Crea PNG «${esc(v.nome)}»</span>`
      : `<b>${esc(v.p.nome)}</b> <span class="badge ${v.p.tipo === 'PG' ? 'badge-pg' : ''}">${v.p.tipo}</span>${v.p.ruolo ? ` <span class="muto">${esc(v.p.ruolo)}</span>` : ''}`}</div>`).join('')
      + '<div class="sugg-aiuto">↑↓ scegli · Invio inserisci · Esc chiudi</div>';
    const { x, y } = coordCursore(ac.ta, ac.inizio);
    box.hidden = false;
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    box.style.left = Math.min(x, window.innerWidth - w - 12) + 'px';
    box.style.top = (y + h > window.innerHeight - 8 ? y - h - 28 : y + 4) + 'px';
  }

  function chiudiSuggerimenti() {
    ac = null;
    const box = $('#suggerimenti');
    if (box) box.hidden = true;
  }

  function scegliSuggerimento(i) {
    if (!ac) return;
    const v = ac.voci[i];
    const ta = ac.ta;
    const s = sessione(ta.dataset.id);
    let nome;
    if (v.tipo === 'nuovo') {
      const p = nuovoPersonaggio(s.campagnaId, v.nome, 'PNG');
      nome = p.nome;
      toast(`PNG <b>${esc(nome)}</b> creato`);
    } else nome = v.p.nome;
    const ins = `@[${nome}] `;
    const { inizio, fine } = ac;
    ta.value = ta.value.slice(0, inizio) + ins + ta.value.slice(fine).replace(/^\]/, '');
    const cur = inizio + ins.length;
    ta.setSelectionRange(cur, cur);
    chiudiSuggerimenti();
    ta.focus();
    applicaBind(ta);
  }

  // Ultima cosa eliminata: si può recuperare dal tasto Annulla del messaggio (fino alla prossima eliminazione)
  // Quello che si elimina va nel cestino (src/cestino.js, pagina Archivio); l'avviso offre di annullare subito
  let ultimaEliminazione = null;
  function memorizzaEliminazione(tipo, titolo, campagnaId, cosa, messaggio) {
    ultimaEliminazione = window.Cestino.metti(S, { tipo, titolo, campagnaId, cosa }, uid()).id;
    setTimeout(() => toast(`🗑 ${messaggio} <button class="btn-piccolo" data-azione="annulla-eliminazione">↩ Annulla</button>`), 50);
  }

  // ================= Campagna online: collegamento (src/dal-vivo.js, src/campagna-online.js) =================
  // Il master dà alla campagna un ID fisso; il giocatore lo scrive nella sua scheda (kit) e da lì ogni modifica
  // arriva al master in tempo reale. La scheda viaggia intera (come testo JSON): il tracker la legge come le altre e
  // si aggiorna da solo (PF, incantesimi, risorse…). Gli incantesimi lanciati arrivano come eventi.
  const DV = window.DalVivo;
  const CN = window.CampagnaOnline;
  const dvAttivo = () => !!DV?.configurato();
  const testoSemplice = (html) => String(html).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  // Se si sta scrivendo in un campo, il ridisegno aspetta che il campo perda il fuoco
  let dvRidisegnoInAttesa = false;
  function dvRidisegna() {
    const a = document.activeElement;
    if (a && a.closest?.('#contenuto') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
      if (!dvRidisegnoInAttesa) { dvRidisegnoInAttesa = true; a.addEventListener('blur', () => { dvRidisegnoInAttesa = false; setTimeout(render, 0); }, { once: true }); }
      return;
    }
    render();
  }

  // Galleria e sfondo sono pesanti e la scheda viaggia intera a ogni modifica: dal vivo restano fuori, ognuno tiene i suoi
  const CAMPI_LOCALI = ['immagini', 'sfondo', 'sfondoVelo', 'sfondoPosto'];
  const senzaLocali = (p) => { const x = { ...p }; for (const k of CAMPI_LOCALI) delete x[k]; return JSON.parse(JSON.stringify(x)); };
  const soloLocali = (p) => Object.fromEntries(CAMPI_LOCALI.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));

  // ---------- Giocatore: collegamento della scheda ----------
  const CHIAVE_DV_GIOCATORE = GIOCATORE ? 'dal-vivo-giocatore' : 'dal-vivo-master-gioca';
  // ultimoComando: l'ultima correzione del master applicata (null = alla prima lettura si saltano quelle già presenti)
  const dvG = { tiriPrivati: false, codice: '', pgId: '', ultimo: '', timer: null, stato: '', ultimoComando: null, statoMaster: null, stop: null };
  try { Object.assign(dvG, JSON.parse(localStorage.getItem(CHIAVE_DV_GIOCATORE) || '{}')); } catch { /* niente */ }
  // Rimasto da quando ci si collegava con il codice di una sera: quel modo non c'è più
  if (dvG.codice && !CN.eId(dvG.codice)) Object.assign(dvG, { codice: '', pgId: '', ultimoComando: null });
  // Schede collegate a una campagna online (resta tra una volta e l'altra): { idPersonaggio: { id, ultimoComando, inviato } }
  const CHIAVE_COLLEGATE = 'campagne-online-schede';
  let collegate = {};
  try { collegate = JSON.parse(localStorage.getItem(CHIAVE_COLLEGATE) || '{}') || {}; } catch { collegate = {}; }
  // Il master le tiene nei dati, insieme alle schede: valgono su tutti i suoi PC
  const legate = () => (GIOCATORE ? collegate : (S.schedeOnline = S.schedeOnline || {}));
  const scriviCollegate = () => { if (!GIOCATORE) { salva(); return; } try { localStorage.setItem(CHIAVE_COLLEGATE, JSON.stringify(collegate)); } catch { /* niente */ } };
  const dvGRicorda = () => { if (legate()[dvG.pgId] && dvG.codice) { Object.assign(legate()[dvG.pgId], { ultimoComando: dvG.ultimoComando, inviato: dvG.inviato || 0 }); scriviCollegate(); } try { localStorage.setItem(CHIAVE_DV_GIOCATORE, JSON.stringify({ codice: dvG.codice, pgId: dvG.pgId, ultimoComando: dvG.ultimoComando, tiriPrivati: !!dvG.tiriPrivati })); } catch { /* niente */ } };
  // Ascolta le correzioni del master (danni, cure, condizioni, modifiche alla scheda) e lo stato dello scontro (turno, condizioni)
  // Astronavi mandate dal master nella sessione: si aggiungono o si aggiornano (segnate «dalVivo»)
  function dvGRiceviNavi(copia) {
    const arrivate = Object.values(copia || {}).map((x) => { try { return JSON.parse(x.testo); } catch { return null; } }).filter((x) => x?.nave?.id);
    let cambiate = false;
    for (const { nave: v, personaggi } of arrivate) {
      const prima = S.astronavi.find((x) => x.id === v.id);
      const nuova = { ...v, _personaggi: personaggi || [], dalVivo: true };
      if (prima && JSON.stringify(prima) === JSON.stringify(nuova)) continue;
      cambiate = true;
      if (prima?.dalVivo && Number(prima.combattimento?.danni || 0) !== Number(v.combattimento?.danni || 0)) {
        const k = nv.calcola(nuova, nuova._personaggi);
        toast(`🚀 <b>${esc(v.nome)}</b>: Punti Scafo ${k.psMax - Number(prima.combattimento?.danni || 0)} → <b>${k.psMax - Number(v.combattimento?.danni || 0)}</b>`);
      }
      if (prima) { for (const k of Object.keys(prima)) delete prima[k]; Object.assign(prima, nuova); } else S.astronavi.push(nuova);
    }
    // Quelle tolte dal master spariscono (solo quelle arrivate dal vivo). Se manca tutto il ramo (sessione chiusa)
    // il giocatore tiene l'ultima versione ricevuta.
    const ids = new Set(arrivate.map((x) => x.nave.id));
    const prima = S.astronavi.length;
    if (copia) S.astronavi = S.astronavi.filter((x) => !x.dalVivo || ids.has(x.id));
    if (cambiate || S.astronavi.length !== prima) { salva(); dvRidisegna(); }
  }
  async function dvGAscolta() {
    dvG.stop?.();
    dvG.stopSchermo?.();
    dvG.stopScena?.();
    dvG.stop = dvG.stopSchermo = dvG.stopScena = null;
    if (!dvG.codice || !dvAttivo()) return;
    const codice = dvG.codice;
    if (!GIOCATORE) DV.usaIdentita(S.identitaOnline); // la stessa su tutti i PC del master
    let io;
    try { io = await DV.mioUid(); } catch { if (dvG.codice === codice) { dvG.stato = 'errore'; aggiornaStatoDv(); setTimeout(() => { if (dvG.codice === codice && !dvG.stop) dvGAscolta(); }, 10000); } return; } // senza rete: si riprova
    if (dvG.codice !== codice) return;
    const battaglia = (copia) => {
      let b = null;
      try { b = copia?.testo ? JSON.parse(copia.testo) : null; } catch { b = null; }
      const prima = mappaDalVivo.battaglia;
      mappaDalVivo.battaglia = b;
      if (b && prima && b.round !== prima.round) toast(`🗺 Combattimento tra astronavi: round <b>${b.round}</b>`);
      if (JSON.stringify(prima) !== JSON.stringify(b) && (location.hash.startsWith('#/mappa') || !b !== !prima)) dvRidisegna();
    };
    // Il master ha spento la campagna online (o ha cambiato ID)
    const negata = (e) => { if (e?.negato && dvG.codice === codice) { dvG.stato = 'chiusa'; aggiornaStatoDv(); } };
    let ultimoSchermo;
    const schermo = (copia) => {
      if (dvG.codice !== codice || ultimoSchermo === copia?.testo) return;
      ultimoSchermo = copia?.testo;
      let d = null;
      try { d = copia?.testo ? JSON.parse(copia.testo) : null; } catch { d = null; }
      const prima = schermoDalVivo.dati;
      schermoDalVivo.dati = d;
      // Bersaglio uscito dallo scontro o a terra: al prossimo attacco si sceglie di nuovo
      const ora = bersagliTavolo() || [];
      dvG.bersagli = (dvG.bersagli || []).filter((id) => id === '-' || ora.some((x) => x.id === id && !x.giu));
      aggiornaBersaglio();
      if (location.hash.startsWith('#/schermo-vivo') || !d !== !prima) dvRidisegna();
    };
    // Il browser tiene aperte al massimo 6 connessioni verso il database, fra tutte le schede: gli ascolti sono due soli.
    // Sotto «scena» c'è tutto ciò che vale per l'intero tavolo: schermo, immagini, ritratti, astronavi e loro battaglia
    dvG.stopScena = DV.ascolta(`sessioni/${codice}/scena`, (copia) => {
      if (dvG.codice !== codice) return;
      if (dvG.stato === 'chiusa') dvGInvia(true); // la campagna risponde di nuovo
      dvGRiceviNavi(copia?.navi);
      battaglia(copia?.battaglia);
      if (copia?.schermo) { dvG.stopSchermo?.(); dvG.stopSchermo = null; schermo(copia.schermo); }
      else if (!dvG.stopSchermo) dvG.stopSchermo = DV.ascolta(`sessioni/${codice}/schermo`, schermo, () => {}); // master con una versione di prima
      schermoDalVivo.scena = typeof copia?.img === 'string' ? copia.img : '';
      schermoDalVivo.sfondo = typeof copia?.sfondo === 'string' ? copia.sfondo : '';
      schermoDalVivo.figure = copia?.ritratti && typeof copia.ritratti === 'object' ? copia.ritratti : {};
      if (location.hash.startsWith('#/schermo-vivo')) dvRidisegna();
    }, negata);
    dvG.stop = DV.ascolta(`sessioni/${codice}/perGiocatore/${io}`, (copia) => {
      if (dvG.codice !== codice) return;
      const comandi = Object.entries(copia?.comandi || {}).sort(([a], [b]) => (a < b ? -1 : 1));
      if (dvG.ultimoComando == null) { dvG.ultimoComando = comandi.length ? comandi[comandi.length - 1][0] : ''; dvGRicorda(); }
      const p = personaggio(dvG.pgId);
      const nuovi = comandi.filter(([k, x]) => k > dvG.ultimoComando && CN.perScheda(x, dvG.pgId)); // non quelle di un'altra scheda di questo dispositivo
      if (nuovi.length && p) {
        const prima = pf1.pfDalVivo(p.id);
        for (const [k, cmd] of nuovi) {
          try { CN.applica(p, JSON.parse(cmd.ops || '[]')); } catch (e) { registra(`dal vivo: correzione non applicata ${e}`); }
          dvG.ultimoComando = k;
          // Correzione del master arrivata a scheda aperta: «Lascia com'era» annulla solo le modifiche di chi compila
          if (schedaAperta?.id === p.id) try { const f = JSON.parse(schedaAperta.foto); CN.applica(f, JSON.parse(cmd.ops || '[]')); schedaAperta.foto = JSON.stringify(f); } catch { /* resta la foto di prima */ }
        }
        dvGRicorda();
        const dopo = pf1.pfDalVivo(p.id);
        toast(prima && dopo && dopo.ferito && prima.ferito !== dopo.ferito ? `🩸 Sei a 0 PF: <b>${esc(dopo.ferito)}</b>` : prima && dopo && prima.pf !== dopo.pf ? `❤ Il master: PF ${prima.pf} → <b>${dopo.pf}</b>` : '📡 Il master ha aggiornato la scheda');
        salva();
        dvRidisegna();
      }
      sgRiceve = true;
      try { sg.arrivati(copia?.segreti); } finally { sgRiceve = false; }
      // Stato dello scontro: tocca a te, round, condizioni del tracker
      const st = copia?.stato || null;
      const eraTurno = !!dvG.statoMaster?.turno;
      const eraIniz = !!dvG.statoMaster?.iniz;
      const cambiato = JSON.stringify(st) !== JSON.stringify(dvG.statoMaster);
      dvG.statoMaster = st;
      if (st?.iniz && !eraIniz) { toast('⚔ <b>Tira l\'iniziativa!</b>'); try { navigator.vibrate?.([150, 80, 150]); } catch { /* niente */ } }
      // Com'è andato l'attacco, detto dal tracker del master (quello già visto prima di ricollegarsi non si ripete)
      const es = st?.esito;
      if (es?.n && dvG.ultimoEsito !== undefined && es.n !== dvG.ultimoEsito && Array.isArray(es.righe)) toast(es.righe.map((r) => `🎯 <b>${esc(r.nome)}</b>: ${r.colpito === true ? '<b>colpito!</b> Tira i danni' : r.colpito === false ? 'mancato' : 'decide il master'}`).join('<br>'));
      dvG.ultimoEsito = es?.n || '';
      if (st?.turno && !eraTurno) dvG.lancio = null; // gli incantesimi del turno prima non c'entrano più
      if (!st?.turno) dvG.fineInviato = false; // al prossimo turno il pulsante «Fine turno» torna attivo
      if (st?.turno && !eraTurno) { toast(`⚔ <b>Tocca a te!</b>${st.round ? ` (round ${st.round})` : ''}`); try { navigator.vibrate?.([200, 100, 200]); } catch { /* niente */ } }
      if (cambiato) { const el = $('#dv-scontro'); if (el) el.outerHTML = scontroDvGiocatore(); if (p?.sf && pf1.pfDalVivo(p.id)?.ferito) dvRidisegna(); }
    }, negata);
  }
  // Tiro fatto sulla scheda collegata: il master vede etichetta, totale e dadi (se il giocatore non li tiene per sé)
  function dvGTiro(tiro) {
    if (!dvG.codice || dvG.tiriPrivati || !dvAttivo()) return;
    const t = window.TiriVivo.confeziona(tiro, personaggio(dvG.pgId)?.nome);
    if (!t) return;
    const mira = dvG.mira; // scelti apposta per questo tiro (incanalare energia)
    const per = mira ? mira.per : window.TiriVivo.perCosa(dvG.chiaveTiro || '', tiro.etichetta, tiro.espr);
    const su = mira ? mira.ids : per && bersagliDalVivo() ? bersagliTiro(dvG.chiaveTiro).filter((id) => id !== '-') : [];
    if (su.length) Object.assign(t, { per, bersagli: su });
    const codice = dvG.codice;
    DV.mioUid().then((io) => DV.aggiungi(`sessioni/${codice}/eventi`, { uid: io, testo: window.TiriVivo.riga(t).slice(0, 480), t: DV.ORA, tiro: t })).catch(() => {});
  }
  // ---------- Giocatore: bersaglio di attacchi e incantesimi ----------
  // dvG.bersagli: quello scelto per gli attacchi, resta finché non si cambia (['-'] = senza bersaglio);
  // dvG.lancio: { nome, ids } dell'ultimo incantesimo lanciato in questo turno, per i suoi tiri di attacco, danni e cure
  const incTiro = (chiave) => { const id = /^inc:([^:]+)/.exec(chiave || '')?.[1], p = id && personaggio(dvG.pgId); return id ? (p?.[regDi(p).scheda]?.incantesimi || []).find((x) => x.id === id)?.nome || 'Incantesimo' : ''; };
  const bersagliTiro = (chiave) => { const nome = incTiro(chiave); return nome ? (dvG.lancio?.nome === nome ? dvG.lancio.ids : []) : dvG.bersagli || []; };
  function aggiornaBersaglio() {
    const possibili = dvG.tiriPrivati ? null : bersagliDalVivo();
    let el = document.getElementById('dv-bersaglio');
    if (!possibili || !dvG.pgId || !personaggio(dvG.pgId)) { el?.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'dv-bersaglio'; el.dataset.azione = 'dv-bersaglio'; el.title = 'Bersaglio dei tuoi attacchi: tocca per cambiarlo'; document.body.appendChild(el); }
    const nomi = (dvG.bersagli || []).map((id) => possibili.find((x) => x.id === id)?.nome).filter(Boolean);
    el.innerHTML = `🎯 ${nomi.length ? `<b>${esc(nomi.length > 2 ? `${nomi.length} bersagli` : nomi.join(', '))}</b>` : dvG.bersagli?.[0] === '-' ? 'senza bersaglio' : 'Scegli il bersaglio'}`;
  }
  const scegliBersaglio = (poi) => window.Lancio.scegli({ esc, norm }, { titolo: 'Chi attacchi?', nota: 'Vale per i prossimi attacchi e danni, finché non lo cambi.', possibili: bersagliDalVivo() || [], mio: personaggio(dvG.pgId)?.nome || '', scelti: dvG.bersagli || [] },
    (ids) => { dvG.bersagli = ids.length ? ids : ['-']; aggiornaBersaglio(); poi?.(); });
  // Potere che vale per più creature (incanalare, imporre le mani): si chiede ogni volta su chi, e se cura o ferisce. false = scheda non collegata a uno scontro
  function chiediBersagli(p, o, fatto) {
    if (!dvG.codice || dvG.pgId !== p.id || dvG.tiriPrivati || !bersagliDalVivo()?.length) return false;
    window.Lancio.scegli({ esc, norm }, { ...o, possibili: bersagliDalVivo(), mio: p.nome, molti: true }, (ids, per) => { dvG.mira = ids.length ? { per, ids } : null; try { fatto(); } finally { dvG.mira = null; } });
    return true;
  }
  // I tasti dei dadi delle schede: prima di un attacco senza bersaglio si chiede su chi; di un incantesimo non lanciato da qui, su chi vale
  function conBersaglio(k) {
    const prima = azioni[k];
    if (!prima) return;
    azioni[k] = (el, ...x) => {
      const chiave = String(el.dataset.tiro || ''), vai = () => { dvG.chiaveTiro = chiave; try { return prima(el, ...x); } finally { dvG.chiaveTiro = ''; } };
      if (!dvG.codice || dvG.pgId !== el.dataset.id || dvG.tiriPrivati || !bersagliDalVivo()?.length) return prima(el, ...x);
      const nome = incTiro(chiave);
      if (nome && !bersagliTiro(chiave).length) {
        window.Lancio.scegli({ esc, norm }, { titolo: nome, nota: 'Su chi vale? Puoi sceglierne più d’uno.', possibili: bersagliDalVivo(), mio: personaggio(dvG.pgId)?.nome || '', molti: true }, (ids) => { dvG.lancio = { nome, ids: ids.length ? ids : ['-'] }; vai(); });
        return undefined;
      }
      // Con un gruppo intero scelto prima, al nuovo attacco si richiede: di solito si colpisce uno solo
      if (!nome && dvG.bersagli?.length !== 1 && window.TiriVivo.perCosa(chiave) === 'colpo') { scegliBersaglio(vai); return undefined; }
      return vai();
    };
  }
  // Pulsante dell'iniziativa adatto alla scheda
  const tastoIniziativa = (p) => {
    const [azione, tiro] = { pf1: ['pf1-tira', 'init'], sf: ['sf-tira', 'iniz'], dnd: ['dnd-tira', 'iniz'] }[regDi(p)?.scheda] || ['tira-iniziativa', ''];
    return `<button class="primario" data-azione="${azione}" data-id="${p.id}" data-tiro="${tiro}">🎲 Tira l'iniziativa</button>`;
  };
  const scontroDvGiocatore = () => {
    const st = dvG.statoMaster;
    const pg = personaggio(dvG.pgId);
    if (!st || (!st.inScontro && !st.iniz && !st.condizioni?.length && !st.effetti?.length)) return '<div id="dv-scontro"></div>';
    return `<div id="dv-scontro" class="dv-scontro${st.turno || st.iniz ? ' turno' : ''}">
      ${st.iniz && pg ? `<b class="dv-turno">⚔ ${st.inScontro ? 'Entri nello scontro' : 'Sta per iniziare uno scontro'}</b> ${tastoIniziativa(pg)}` : ''}
      ${st.turno ? `<b class="dv-turno">⚔ Tocca a te!</b> <button class="primario" data-azione="dv-fine-turno" ${dvG.fineInviato ? 'disabled' : ''} title="Avvisa il master che hai finito: il turno passa al prossimo">${dvG.fineInviato ? '⏭ Inviato…' : '⏭ Fine turno'}</button>` : st.inScontro ? `<span>⚔ In combattimento${st.di ? ` · turno di <b>${esc(st.di)}</b>` : ''}</span>` : ''}
      ${st.round ? `<span class="muto">round ${st.round}</span>` : ''}
      ${(st.condizioni || []).map((x) => `<span class="chip chip-cond">${esc(x.nome)}${x.durata ? ` <small>${x.durata} r</small>` : ''}</span>`).join(' ')}
      ${(Array.isArray(st.effetti) ? st.effetti : []).map((x) => `<span class="chip chip-effetto">✨ ${esc(x.nome)}${x.durata ? ` <small>${esc(x.durata)}</small>` : ''}</span>`).join(' ')}</div>`;
  };
  // Via dalla campagna: il master non riceve più questa scheda
  async function scollegaScheda() {
    const codice = dvG.codice;
    dvGScollega();
    try { const io = await DV.mioUid(); await DV.cancella(`sessioni/${codice}/pg/${io}`); } catch { /* campagna già spenta */ }
  }
  function dvGScollega() {
    dvGFerma();
    dvGRicorda();
    dvRidisegna();
  }
  // Smette di ascoltare e di mandare (senza dimenticare a quale campagna era collegata la scheda)
  function dvGFerma() {
    dvG.stop?.();
    mappaDalVivo.battaglia = null;
    dvG.stopSchermo?.();
    dvG.stopScena?.();
    dvG.stopSchermo = null;
    dvG.stopScena = null;
    schermoDalVivo.dati = null;
    dvG.bersagli = []; dvG.lancio = null; dvG.ultimoEsito = undefined;
    aggiornaBersaglio();
    schermoDalVivo.scena = '';
    schermoDalVivo.sfondo = '';
    schermoDalVivo.figure = {};
    // Le astronavi ricevute restano com'erano, ma non si aggiornano più
    for (const v of S.astronavi) if (v.dalVivo) v.dalVivo = false;
    dvG.codice = ''; dvG.pgId = ''; dvG.ultimo = ''; dvG.stato = ''; dvG.ultimoComando = null; dvG.statoMaster = null; dvG.stop = null;
    dvG.altro = null; dvG.inviato = 0; dvG.noti = {};
    clearTimeout(dvG.timer);
  }
  function dvGProgramma() {
    if (!dvG.codice || !dvAttivo()) return;
    clearTimeout(dvG.timer);
    dvG.timer = setTimeout(dvGInvia, 900);
  }
  // Un invio alla volta: due insieme potrebbero arrivare nell'ordine sbagliato
  let dvGInCorso = null, dvGAncora = false;
  async function dvGInvia(forza = false) {
    while (dvGInCorso) { dvGAncora = dvGAncora || forza; await dvGInCorso; }
    forza = forza || dvGAncora;
    dvGAncora = false;
    dvGInCorso = dvGInviaUno(forza);
    try { await dvGInCorso; } finally { dvGInCorso = null; }
  }
  async function dvGInviaUno(forza) {
    const p = dvG.codice && personaggio(dvG.pgId);
    if (!p || dvG.altro) return; // scheda più nuova su un altro dispositivo: prima si sceglie quale tenere
    const codice = dvG.codice;
    const pers = senzaLocali(p);
    delete pers.campagnaId;
    const testo = JSON.stringify(pers);
    if (!forza && testo === dvG.ultimo) return;
    const r = regDi(p), ricevute = dvG.ultimoComando || ''; // di adesso: una correzione che arriva durante l'invio non è in questa copia
    try {
      const io = await DV.mioUid();
      const altro = await CN.altroDispositivo(DV, codice, io, p.id, dvG.inviato || 0, dvG.noti = dvG.noti || {});
      if (dvG.codice !== codice) return;
      if (altro) { dvG.altro = altro; aggiornaStatoDv(); toast('⚠ Questa scheda è stata cambiata da un altro dispositivo: scegli quale versione tenere', 'errore'); return; }
      // ultimoComando: fin dove la scheda contiene le correzioni del master (le successive il master le rimette sopra)
      const fatto = await DV.scrivi(`sessioni/${codice}/pg/${io}`, { idPg: p.id, nome: String(p.nome || '?').slice(0, 120), regolamento: { id: r?.id || '', nome: r?.nome || '', scheda: r?.scheda || '' }, pers: testo, ultimoComando: ricevute, aggiornato: DV.ORA });
      if (dvG.codice !== codice) return;
      dvG.inviato = Number(fatto?.aggiornato) || Date.now();
      dvGRicorda();
      dvG.ultimo = testo;
      if (dvG.stato !== 'ok') { dvG.stato = 'ok'; aggiornaStatoDv(); }
    } catch (e) {
      if (dvG.codice !== codice) return;
      if ((e.stato === 401 || e.stato === 403)) { dvG.stato = 'chiusa'; aggiornaStatoDv(); }
      else { dvG.stato = 'errore'; aggiornaStatoDv(); dvG.timer = setTimeout(() => dvGInvia(true), 8000); }
    }
  }
  function aggiornaStatoDv() {
    const el = $('#dv-stato');
    if (el) el.outerHTML = statoDvGiocatore();
  }
  const statoDvGiocatore = () => `<span id="dv-stato" class="dv-stato ${dvG.stato === 'errore' ? 'errore' : ''}">${dvG.altro ? `⚠ Scheda cambiata su un altro dispositivo (${esc(new Date(dvG.altro.aggiornato).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }))}) <button class="btn-piccolo primario" data-azione="cg-altra" data-scelta="altra">⤓ Prendi quella</button> <button class="btn-piccolo" data-azione="cg-altra" data-scelta="mia">Tieni questa</button>` : dvG.stato === 'chiusa' ? '🔴 Campagna non raggiungibile: il master l\'ha spenta o ha cambiato ID' : dvG.stato === 'errore' ? '🟠 Senza connessione: le modifiche partono appena torna' : dvG.stato === 'ok' ? '🟢 Campagna online' : '⏳ Collegamento…'} · <b>${esc(dvG.codice)}</b></span>`;
  function barraDalVivoGiocatore(p) {
    if (!dvAttivo()) return '';
    if (dvG.codice && dvG.pgId === p.id) {
      return `<div class="barra-azioni dv-giocatore">${statoDvGiocatore()}
        <button class="btn-piccolo" data-azione="dv-scollega">Scollega</button>
        <button class="btn-piccolo${dvG.tiriPrivati ? '' : ' acceso'}" data-azione="dv-tiri" title="Se è sì, il master vede i risultati dei dadi che tiri dalla scheda">🎲 Tiri al master: <b>${dvG.tiriPrivati ? 'no' : 'sì'}</b></button>
        <span class="muto">La scheda si aggiorna da sola con quella del master, anche se non siete collegati insieme.</span></div>
      ${scontroDvGiocatore()}`;
    }
    return `<form class="riga-form dv-giocatore" data-form="dv-collega" autocomplete="off">
        <input type="hidden" name="pg" value="${p.id}">
        <input name="codice" placeholder="ID della campagna (CMP-…)" autocapitalize="characters" required>
        <button>📡 Collegati al master</button>
        ${dvG.codice ? `<span class="muto">Ora è collegato <b>${esc(personaggio(dvG.pgId)?.nome || '')}</b>: collegando questo, l'altro si scollega.</span>` : ''}</form>`;
  }
  async function dvGCollega(codice, pgId) {
    const id = CN.normId(codice);
    if (!id) { toast('L\'ID della campagna è fatto così: CMP-XXXX-XXXX-XXXX. Chiedilo al master', 'errore'); return; }
    await collegaAllaCampagna(id, pgId);
  }
  // ---------- Giocatore: campagna online ----------
  // Il personaggio arrivato prende il posto di quello che c'è (immagini e sfondo di questo dispositivo restano)
  function mettiScheda(p, arrivata) {
    const tieni = { id: arrivata.id || p.id, tipo: p.tipo || 'PG', campagnaId: p.campagnaId, ...soloLocali(p) };
    const aperta = schedaAperta?.id === p.id;
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, arrivata, tieni);
    if (aperta) schedaAperta = { id: p.id, foto: JSON.stringify(p) }; // «Lascia com'era» torna a questa, non a quella sostituita
    return p;
  }
  async function entraConScheda(id, pgId, inviato, nome = '') {
    if (dvG.codice) { if (!dvG.altro) await dvGInvia(); dvGFerma(); }
    const io = await DV.mioUid();
    if (!GIOCATORE && !S.identitaOnline) S.identitaOnline = await DV.identita(); // la stessa su tutti i PC del master
    // Le correzioni già presenti per questo dispositivo sono di prima: la scheda le contiene già
    const vecchie = Object.keys((await DV.leggi(`sessioni/${id}/perGiocatore/${io}/comandi`, 'shallow=true')) || {}).sort();
    legate()[pgId] = { id, ...(nome ? { nome } : {}), ultimoComando: vecchie.at(-1) || '', inviato };
    Object.assign(dvG, { codice: id, pgId, ultimo: '', stato: '', ultimoComando: legate()[pgId].ultimoComando, statoMaster: null, inviato, altro: null, noti: {} });
    dvGRicorda();
    salva();
    render();
    await dvGAscolta();
    await dvGInvia(true);
  }
  const erroreCampagna = (e) => toast(e.stato === 401 || e.stato === 403 ? 'Nessuna campagna online con questo ID: controllalo con il master' : `Collegamento non riuscito: ${esc(e.message)}`, 'errore');
  // L'ID di una propria campagna: lì la scheda si sposta e basta, senza passare da internet
  function miaCampagna(id) {
    const c = !GIOCATORE && S.campagne.find((x) => x.dalVivo?.codice === id);
    if (c) toast(`<b>${esc(c.nome)}</b> è una tua campagna: apri la scheda e usa «Sposta nella campagna»`, 'errore');
    return !!c;
  }
  async function leggiCampagna(id) {
    if (!GIOCATORE) DV.usaIdentita(S.identitaOnline);
    const nome = await DV.leggi(`sessioni/${id}/campagna`);
    return { id, nome: String(nome || 'Campagna'), gioco: String((await DV.leggi(`sessioni/${id}/gioco`)) || ''), elenco: (await DV.leggi(`sessioni/${CN.stanzaSchede(id)}/elenco`)) || {} };
  }
  // Una scheda che il giocatore ha già: se il master ha lo stesso personaggio si sceglie quale versione tenere
  async function collegaAllaCampagna(id, pgId) {
    const p = personaggio(pgId);
    if (!p || miaCampagna(id)) return;
    try {
      const { nome, elenco, gioco } = await leggiCampagna(id);
      const k = elenco[p.id] ? p.id : Object.keys(elenco).find((x) => norm(elenco[x].nome) === norm(p.nome) && !personaggio(x));
      let inviato = 0;
      if (k) {
        const arrivata = await CN.scarica(DV, id, k, await DV.mioUid());
        inviato = arrivata.aggiornato;
        const scheda = regDi(p)?.scheda || '';
        if ((arrivata.regolamento?.scheda || '') !== scheda) { toast(`Nella campagna «${esc(p.nome)}» usa un altro regolamento (${esc(arrivata.regolamento?.nome || '?')})`, 'errore'); return; }
        const sua = confirm(`Nella campagna «${nome}» c'è già «${elenco[k].nome}».\n\nOK = prendi la versione del master (sostituisce questa scheda)\nAnnulla = tieni la tua (sostituirà quella del master)`);
        if (sua) mettiScheda(p, arrivata.personaggio); else p.id = k;
        if (p.id !== pgId) { if (schedaAperta?.id === pgId) schedaAperta.id = p.id; delete legate()[pgId]; }
      } else if (gioco && gioco !== (regDi(p)?.scheda || '-')) { toast('Questa campagna usa un altro regolamento: scegli una scheda dello stesso gioco', 'errore'); return; }
      await entraConScheda(id, p.id, inviato, nome);
      if (p.id !== pgId) location.hash = `#/personaggio/${p.id}`;
      cercata = null;
      toast(`🌐 <b>${esc(p.nome)}</b> è collegato alla campagna <b>${esc(nome)}</b>`);
    } catch (e) { erroreCampagna(e); }
  }
  // Dalla pagina iniziale: con l'ID si vedono i personaggi della campagna e si prende il proprio
  let cercata = null; // { id, nome, elenco }
  async function cercaCampagna(testo) {
    const id = CN.normId(testo);
    if (!id) { toast('L\'ID della campagna è fatto così: CMP-XXXX-XXXX-XXXX', 'errore'); return; }
    if (!dvAttivo() || miaCampagna(id)) return;
    try { cercata = await leggiCampagna(id); render(); $('#entra-campagna')?.scrollIntoView?.({ block: 'center' }); } catch (e) { erroreCampagna(e); }
  }
  async function prendiDallaCampagna(k) {
    if (!cercata) return;
    const { id, nome } = cercata;
    try {
      const arrivata = await CN.scarica(DV, id, k, await DV.mioUid());
      const r = S.regolamenti.find((x) => x.id === arrivata.regolamento?.id) || S.regolamenti.find((x) => x.scheda && x.scheda === arrivata.regolamento?.scheda);
      if (!r) { toast(`Questa scheda usa il regolamento «${esc(arrivata.regolamento?.nome || '?')}», che qui non c'è`, 'errore'); return; }
      let p = personaggio(k);
      if (p && !schedeMie().includes(p)) { toast(`<b>${esc(p.nome)}</b> è già nella tua campagna «${esc(campagna(p.campagnaId)?.nome || '')}»: spostalo prima tra le Schede Giocatore`, 'errore'); return; }
      if (p && !confirm(`Hai già «${p.nome}» su questo dispositivo. Sostituirlo con la versione della campagna?`)) return;
      if (p) mettiScheda(p, arrivata.personaggio);
      else { p = { ...arrivata.personaggio, id: k, tipo: 'PG', campagnaId: campagnaGiocatore(r.id).id }; S.personaggi.push(p); }
      cercata = null;
      salva();
      location.hash = `#/personaggio/${p.id}`;
      await entraConScheda(id, p.id, arrivata.aggiornato, nome);
      toast(`🌐 Hai preso <b>${esc(p.nome)}</b> dalla campagna <b>${esc(nome)}</b>: da ora si aggiorna da sola`);
    } catch (e) { erroreCampagna(e); }
  }
  function sezioneEntraCampagna() {
    if (!dvAttivo()) return '';
    const voci = Object.entries(cercata?.elenco || {}).sort(([, a], [, b]) => String(a.nome).localeCompare(String(b.nome)));
    const mie = schedeMie().filter((x) => !cercata?.elenco[x.id] && legate()[x.id]?.id !== cercata?.id);
    return `<section class="pannello giocatore-sez" id="entra-campagna"><h3>🌐 Entra nella campagna ${GIOCATORE ? 'del master' : 'di un altro master'}</h3>
        <form class="riga-form" data-form="co-entra" autocomplete="off"><input name="codice" placeholder="ID della campagna (CMP-…)" autocapitalize="characters" value="${esc(cercata?.id || '')}" required><button class="primario">Cerca</button></form>
        ${cercata ? `<p>Campagna <b>${esc(cercata.nome)}</b> <button class="btn-mini" data-azione="cg-chiudi">✕</button></p>
          ${voci.length ? `<p class="muto">Qual è il tuo personaggio?</p><div class="barra-azioni">${voci.map(([k, v]) => `<button data-azione="cg-prendi" data-k="${esc(k)}">⤓ <b>${esc(v.nome)}</b> <small>${esc(v.descr || '')}</small></button>`).join('')}</div>` : '<p class="muto">Il master non ha ancora personaggi in questa campagna: crea il tuo e collegalo.</p>'}
          ${mie.length ? `<p class="muto">Oppure collega una scheda che hai già qui:</p><div class="barra-azioni">${mie.map((x) => `<button data-azione="cg-collega" data-id="${esc(x.id)}">🔗 ${esc(x.nome)}</button>`).join('')}</div>` : ''}`
          : '<p class="muto pf-aiuto">Con l\'ID che ti dà il master la tua scheda resta collegata alla campagna: si aggiornano a vicenda da sole, anche se non siete online insieme.</p>'}</section>`;
  }
  // Aprendo una scheda collegata a una campagna ci si ricollega
  let apre = '';
  async function dvGApriCollegata(pgId) {
    const v = legate()[pgId];
    if (!v || !personaggio(pgId) || dvG.pgId === pgId || apre === pgId) return;
    apre = pgId;
    if (!personaggio(pgId).tipo) personaggio(pgId).tipo = 'PG'; // scaricata prima che il tipo viaggiasse
    await null; // chiamata mentre la pagina si disegna: si continua a disegno finito
    try {
      if (dvG.codice) { if (!dvG.altro) await dvGInvia(); dvGFerma(); }
      Object.assign(dvG, { codice: v.id, pgId, ultimo: '', stato: '', ultimoComando: v.ultimoComando || '', inviato: v.inviato || 0, altro: null, noti: {}, statoMaster: null });
      dvGRicorda();
      dvRidisegna();
      await dvGAscolta();
      await dvGInvia(true);
    } finally { apre = ''; }
  }
  // Riavvio della scheda: se era collegata, si rimanda subito lo stato attuale
  // Il master riparte da scollegato: la scheda si ricollega aprendola
  if (!GIOCATORE) Object.assign(dvG, { codice: '', pgId: '', ultimoComando: null });
  if (GIOCATORE && dvG.codice) Object.assign(dvG, { ultimoComando: legate()[dvG.pgId]?.ultimoComando || '', inviato: legate()[dvG.pgId]?.inviato || 0 });
  if (GIOCATORE && dvG.codice && dvAttivo()) setTimeout(() => { dvGAscolta(); dvGInvia(true); }, 1500);

  // ---------- Master: campagna online in ascolto ----------
  // statoInviato[uid]: l'ultimo stato dello scontro mandato a quel giocatore
  const dvM = { esiti: {}, tiri: [], codice: '', campagnaId: '', stop: null, giocatori: {}, visti: {}, eventiVisti: new Set(), errore: '', statoInviato: {}, naviInviate: {}, timer: null };
  // Campi della scheda che restano del master (non viaggiano verso il giocatore)
  const CAMPI_DEL_MASTER = ['id', 'campagnaId', 'tipo', 'importato', 'documenti', 'idGiocatore'];
  const schedaPerGiocatore = (p) => { const x = senzaLocali(p); for (const k of CAMPI_DEL_MASTER) delete x[k]; return x; };
  // Messaggi e immagini segrete per un solo giocatore (src/segreti.js)
  let sgRiceve = false; // arrivano messaggi per la propria scheda, qualunque pagina sia aperta
  const sg = window.Segreti.crea({ esc, DV, toast: (h, t) => toast(h, t), render: () => render(), scegliImmagine,
    giocatore: () => (GIOCATORE || sgRiceve || paginaMia() ? dvG : null), master: () => dvM,
    vai: () => { const h = GIOCATORE || paginaMia() ? `#/personaggio/${dvG.pgId}` : `#/campagna/${dvM.campagnaId}/combattimento`; if (location.hash === h) render(); else location.hash = h; } });
  // Dopo ogni salvataggio del master: le modifiche ai PG collegati partono verso i giocatori, con lo stato dello scontro
  function dvMProgramma() {
    if (!dvM.codice) return;
    clearTimeout(dvM.timer);
    dvM.timer = setTimeout(dvMInvia, 500);
  }
  // Astronavi della campagna, per i giocatori collegati: sessioni/<codice>/astronavi/<id> = { testo: JSON di nave + equipaggio }
  function dvMInviaNavi(c, codice) {
    // Mappa del combattimento tra astronavi (solo se c'è almeno una nave sopra)
    const b = c.battaglia?.pedine?.length ? { round: c.battaglia.round, pedine: c.battaglia.pedine.map(({ storia, ...x }) => x) } : null;
    const testoMappa = JSON.stringify(b);
    if (dvM.battagliaInviata !== testoMappa) {
      dvM.battagliaInviata = testoMappa;
      (b ? DV.scrivi(`sessioni/${codice}/scena/battaglia`, { testo: testoMappa, t: DV.ORA }) : DV.cancella(`sessioni/${codice}/scena/battaglia`))
        .catch(() => { dvM.battagliaInviata = null; });
    }
    const navi = S.astronavi.filter((x) => x.campagnaId === c.id);
    for (const v of navi) {
      const copia = JSON.parse(JSON.stringify(v));
      delete copia._personaggi;
      const ids = new Set(Object.values(v.equipaggio || {}).flat().filter(Boolean));
      const pers = personaggiDi(c.id).filter((p) => ids.has(p.id)).map((p) => { const x = senzaLocali(p); delete x.campagnaId; return x; });
      const testo = JSON.stringify({ nave: copia, personaggi: pers });
      if (dvM.naviInviate[v.id] === testo) continue;
      dvM.naviInviate[v.id] = testo;
      DV.scrivi(`sessioni/${codice}/scena/navi/${v.id}`, { testo, t: DV.ORA }).catch((e) => { delete dvM.naviInviate[v.id]; dvM.errore = `astronave non inviata: ${e.message}`; });
    }
    // Astronavi eliminate: spariscono anche dai giocatori
    for (const id of Object.keys(dvM.naviInviate)) {
      if (navi.some((v) => v.id === id)) continue;
      delete dvM.naviInviate[id];
      DV.cancella(`sessioni/${codice}/scena/navi/${id}`).catch(() => {});
    }
  }
  // Ritratti di PG e mostri per lo schermo dei giocatori: sessioni/<codice>/scena/ritratti/<sigla>, nello stesso ascolto della scena.
  // Ognuno parte una volta sola, e solo se i giocatori lo vedono (niente nascosti e sconosciuti); chi esce dallo scontro si toglie
  async function dvMInviaFigure(figure, codice) {
    const gia = dvM.figureInviate, nuove = [...figure].filter(([k]) => !gia?.has(k)), via = [...(gia || [])].filter((k) => !figure.has(k));
    if (gia && !nuove.length && !via.length) return;
    dvM.figureInviate = new Set(figure.keys());
    try {
      const voci = Object.fromEntries(await Promise.all(nuove.map(async ([k, img]) => [k, img.length > 120000 ? await pf1.riduciDataUrl(img, 256).catch(() => null) : img])));
      if (dvM.codice !== codice) return;
      if (gia) await DV.aggiorna(`sessioni/${codice}/scena/ritratti`, { ...voci, ...Object.fromEntries(via.map((k) => [k, null])) });
      else await DV.aggiorna(`sessioni/${codice}/scena`, { ritratti: voci }); // prima volta: via anche quelli rimasti da un'altra sera
    } catch { if (dvM.codice === codice) dvM.figureInviate = null; }
  }
  function dvMInviaSchermo(c, codice) {
    const figure = new Map();
    const testo = JSON.stringify(pf1.datiSchermo(c, { immagini: false, figura: (img) => { const k = CN.impronta(img); figure.set(k, img); return k; } }));
    dvMInviaFigure(figure, codice);
    if (dvM.schermoInviato !== testo) {
      dvM.schermoInviato = testo;
      DV.scrivi(`sessioni/${codice}/scena/schermo`, { testo, t: DV.ORA }).catch(() => { dvM.schermoInviato = null; });
    }
    // Immagine di scena: solo se non è troppo grande per i telefoni
    // Immagine di sfondo: viaggia insieme alla scena (un solo ascolto in più per i telefoni)
    const piccola = (x) => (x && /^data:image\//.test(x) && x.length < 900000 ? x : '');
    const sc = piccola(pf1.scenaPrincipale(c)); // tra le scene, quella che vedono adesso i giocatori
    const sf = piccola(c.incontro?.sfondo);
    const chiave = `${sc.length}:${sc.slice(-64)}|${sf.length}:${sf.slice(-64)}`;
    if (dvM.scenaInviata !== chiave) {
      dvM.scenaInviata = chiave;
      // Solo queste voci: accanto ci sono i ritratti (dvMInviaFigure)
      DV.aggiorna(`sessioni/${codice}/scena`, { img: sc || null, sfondo: sf || null, t: DV.ORA }).catch(() => { dvM.scenaInviata = null; });
    }
  }
  // ---------- Master: campagna online (src/campagna-online.js) ----------
  // Accanto all'ID, in c.dalVivo: basi (l'ultima versione comune di ogni scheda, snella), coda (correzioni non ancora arrivate nel database),
  // legati (personaggio del giocatore -> il mio) e uid (da quale dispositivo arriva ogni scheda). Restano nei dati: ad app chiusa niente si perde.
  const dvMStato = () => { const v = campagna(dvM.campagnaId)?.dalVivo; if (!v) return null; for (const k of ['basi', 'coda', 'legati', 'uid']) v[k] = v[k] || {}; return v; };
  // Mette in coda le modifiche fatte alla scheda dopo l'ultima versione comune; true se ce ne sono
  function dvMAccoda(v, p) {
    const base = v.basi[p.id];
    if (!base) return false;
    const ora = schedaPerGiocatore(p), ops = CN.differenze(base, ora);
    if (!ops.length) return false;
    (v.coda[p.id] = v.coda[p.id] || []).push({ id: uid(), ops });
    v.basi[p.id] = CN.snella(ora);
    return true;
  }
  // Manda le correzioni in coda di una scheda, una dopo l'altra
  async function dvMSvuota(v, pgId, u, codice) {
    if (dvM.inVolo[pgId]) return;
    dvM.inVolo[pgId] = true;
    try {
      for (let x; (x = (v.coda[pgId] || []).find((y) => !y.key)) && v.uid[pgId] === u;) {
        const r = await DV.aggiungi(`sessioni/${codice}/perGiocatore/${u}/comandi`, { ops: JSON.stringify(x.ops), t: DV.ORA, pg: personaggio(pgId)?.idGiocatore || pgId });
        x.key = r?.name || '~';
        dvM.errore = '';
        salva();
        if (location.hash.endsWith('/dettagli')) dvRidisegna(); // «da mandare» si aggiorna
      }
    } catch (e) {
      dvM.errore = `correzioni in attesa di partire: ${e.message}`;
      setTimeout(dvMProgramma, 15000);
    } finally { delete dvM.inVolo[pgId]; }
  }
  // Le schede dei PG a disposizione dei giocatori (chi entra con l'ID prende la sua)
  let pubblicaTimer = null, pubblicaInCorso = false;
  function dvMPubblicaPoi() {
    clearTimeout(pubblicaTimer);
    pubblicaTimer = setTimeout(async () => {
      if (pubblicaInCorso) { dvMPubblicaPoi(); return; }
      pubblicaInCorso = true;
      const codice = dvM.codice;
      try { await dvMPubblica(); if (/^schede non/.test(dvM.errore)) dvM.errore = ''; } catch (e) {
        if (dvM.codice === codice) { dvM.errore = `schede non pubblicate: ${e.message}`; setTimeout(() => { if (dvM.codice === codice) dvMPubblicaPoi(); }, 15000); }
      } finally { pubblicaInCorso = false; }
    }, 3000);
  }
  async function dvMPubblica() {
    const c = campagna(dvM.campagnaId), codice = dvM.codice;
    if (!c) return;
    const stanza = `sessioni/${CN.stanzaSchede(codice)}`;
    // Nome e gioco della campagna, per chi si collega (il nome può cambiare)
    const chi = { campagna: String(c.nome || '').slice(0, 120), gioco: regolamento(c.regolamentoId)?.scheda || '-' };
    if (dvM.chiInviato !== JSON.stringify(chi)) { await DV.aggiorna(`sessioni/${codice}`, chi); dvM.chiInviato = JSON.stringify(chi); }
    if (dvM.codice !== codice) return;
    if (!dvM.elenco) { const e = (await DV.leggi(`${stanza}/elenco`)) || {}; if (dvM.codice !== codice) return; dvM.elenco = e; }
    const elenco = dvM.elenco, visti = new Set();
    for (const p of personaggiDi(c.id).filter((x) => x.tipo === 'PG')) {
      const k = p.idGiocatore || p.id, r = regDi(p);
      if (!/^[\w-]+$/.test(k)) continue;
      visti.add(k);
      const testo = JSON.stringify({ personaggio: { ...schedaPerGiocatore(p), id: k }, regolamento: { id: r?.id || '', nome: r?.nome || '', scheda: r?.scheda || '' } }), h = CN.impronta(testo);
      if (elenco[k]?.h === h) continue;
      const voce = { nome: String(p.nome || '?').slice(0, 120), descr: String(p.giocatore || '').slice(0, 80), h };
      await DV.scrivi(`${stanza}/schede/${k}`, { testo, t: DV.ORA });
      await DV.scrivi(`${stanza}/elenco/${k}`, voce);
      elenco[k] = voce;
      if (dvM.codice !== codice) return;
    }
    for (const k of Object.keys(elenco)) if (!visti.has(k)) { await DV.cancella(`${stanza}/elenco/${k}`); await DV.cancella(`${stanza}/schede/${k}`); delete elenco[k]; }
  }
  let creando = false;
  async function campagnaOnlineCrea(c) {
    if (!dvAttivo()) { toast('Manca il database Firebase', 'errore'); return; }
    if (c.dalVivo || creando) return;
    creando = true; // due clic non fanno due stanze
    try {
      DV.usaIdentita(S.identitaOnline);
      const io = await DV.identita(), id = CN.idNuovo(), nome = String(c.nome || '').slice(0, 120);
      S.identitaOnline = io;
      await DV.scrivi(`sessioni/${id}`, { master: io.uid, aperta: true, campagna: nome, creata: DV.ORA });
      try { await DV.scrivi(`sessioni/${CN.stanzaSchede(id)}`, { master: io.uid, aperta: true, campagna: nome, creata: DV.ORA }); } catch (e) { DV.cancella(`sessioni/${id}`).catch(() => {}); throw e; }
      c.dalVivo = { codice: id, aperta: Date.now(), fissa: true };
      salva();
      dvMFerma();
      dvMAscolta(c);
      dvMProgramma();
      toast(`🌐 Campagna online: ID <b>${esc(id)}</b>`);
    } catch (e) { toast(`Campagna online non creata: ${esc(e.message)}`, 'errore'); } finally { creando = false; }
    render();
  }
  function sezioneCampagnaOnline(c) {
    if (!dvAttivo() || GIOCATORE || SCHERMO) return '';
    const v = c.dalVivo || null, a = `data-camp="${c.id}"`;
    if (!v) return `<section class="pannello camp-online"><h3>🌐 Campagna online</h3>
        <p class="muto">Dà alla campagna un <b>ID fisso</b>. I giocatori lo scrivono una volta nella loro app, scelgono il personaggio e da lì le schede si aggiornano da sole nei due versi, anche se non siete collegati insieme. Le schede dei PG (senza i tuoi documenti) vanno sul tuo database Firebase: chi ha l'ID può vederle.</p>
        <button class="primario" data-azione="cm-crea" ${a}>🌐 Crea l'ID della campagna</button></section>`;
    const pg = personaggiDi(c.id).filter((x) => x.tipo === 'PG'), attive = dvM.campagnaId === c.id ? Object.values(dvM.giocatori) : [];
    const via = Object.entries(v.legati || {}).filter(([, x]) => personaggio(x.pg)?.campagnaId !== c.id);
    return `<section class="pannello camp-online"><h3>🌐 Campagna online</h3>
        <p class="dv-codice">ID <b>${esc(v.codice)}</b> <button class="btn-piccolo" data-azione="cm-copia" data-k="id" ${a}>📋 Copia ID</button> <button class="btn-piccolo primario" data-azione="cm-copia" data-k="link" ${a}>🔗 Copia il link per i giocatori</button></p>
        <div class="chips">${pg.map((p) => { const g = attive.find((x) => x.pgId === p.id), attesa = (v.coda?.[p.id] || []).filter((x) => !x.key).length;
          return `<a class="chip" href="#/personaggio/${p.id}">${v.uid?.[p.id] ? '🔗' : '○'} ${esc(p.nome)} <small>${g ? `ultima modifica del giocatore ${esc(new Date(g.aggiornato).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }))}` : v.uid?.[p.id] ? 'collegato' : 'nessun giocatore'}${attesa ? ` · ${attesa} da mandare` : ''}</small></a>`; }).join(' ') || '<span class="muto">Nessun PG nella campagna: arrivano da soli quando un giocatore si collega.</span>'}</div>
        ${via.length ? `<p class="muto">Tolti da te, non rientrano da soli: ${via.map(([k, x]) => `<b>${esc(x.nome || '?')}</b> <button class="btn-mini" data-azione="cm-riammetti" data-k="${esc(k)}" ${a}>Riammetti</button>`).join(' ')}</p>` : ''}
        ${dvM.campagnaId === c.id && dvM.errore ? `<p class="oltre">⚠ ${esc(dvM.errore)}</p>` : ''}
        <p class="muto pf-aiuto">Le modifiche dei giocatori entrano quando apri questa campagna; le tue arrivano quando aprono la scheda. Se cambiate lo stesso valore, vale il tuo. Tieni l'ID tra voi: chi lo ha può vedere le schede e collegarsi.</p>
        <button class="btn-piccolo pericolo" data-azione="cm-spegni" ${a}>Spegni la campagna online</button></section>`;
  }
  // Sessioni con il codice di una sera rimaste aperte: quel modo non c'è più, si chiudono (i personaggi restano)
  function dvMChiudiVecchie() {
    for (const c of S.campagne.filter((x) => x.dalVivo && !x.dalVivo.fissa)) {
      if (c.dalVivo.codice) DV.cancella(`sessioni/${c.dalVivo.codice}`).catch(() => { /* già chiusa, o aperta da un altro PC */ });
      delete c.dalVivo;
      if (c.incontro) delete c.incontro.collegati;
      salva();
    }
  }
  // Quale campagna ascoltare: quella aperta, se ha l'ID. Uno scontro in corso non si interrompe
  function dvMScegli() {
    dvMChiudiVecchie();
    const qui = campagna(campagnaQui());
    const c = qui?.dalVivo?.codice ? qui : dvM.codice ? null : S.campagne.find((x) => x.dalVivo?.codice);
    if (!c || dvM.codice === c.dalVivo.codice) return;
    if (dvM.codice && campagna(dvM.campagnaId)?.incontro?.fase) return;
    dvMFerma();
    dvMAscolta(c);
    dvMProgramma(); // ciò che è cambiato mentre non si ascoltava
  }
  // Smette di ascoltare senza chiudere la stanza
  function dvMFerma() {
    if (dvM.codice) dvMInvia(); // le ultime modifiche finiscono almeno in coda
    dvM.stop?.();
    sg.chiusa();
    clearTimeout(dvM.timer);
    clearTimeout(pubblicaTimer);
    Object.assign(dvM, { tiri: [], codice: '', campagnaId: '', elenco: null, copia: null, stop: null, giocatori: {}, statoInviato: {}, naviInviate: {}, battagliaInviata: null, schermoInviato: null, scenaInviata: null, figureInviate: null });
  }
  function dvMInvia() {
    const c = campagna(dvM.campagnaId);
    if (!c || !dvM.codice) return;
    const codice = dvM.codice, v = dvMStato();
    if (!v) return;
    dvMPubblicaPoi();
    dvMInviaNavi(c, codice);
    dvMInviaSchermo(c, codice);
    const inc = c.incontro;
    const attivo = inc?.fase ? inc.combattenti.find((x) => x.id === inc.attivo) : null;
    for (const [u, g] of Object.entries(dvM.giocatori)) {
      const p = personaggio(g.pgId);
      if (!p) continue;
      // Correzioni alla scheda
      if (dvMAccoda(v, p)) salva();
      dvMSvuota(v, p.id, u, codice);
      // Stato dello scontro per quel giocatore
      const cb = inc?.combattenti?.find((x) => x.pgId === p.id);
      const st = cb ? {
        inScontro: !!inc.fase, iniz: cb.iniz === '' || cb.iniz == null, turno: !!(inc.fase && inc.attivo === cb.id), round: inc.fase === 'sorpresa' ? 0 : Number(inc.round) || 0,
        di: attivo && attivo.id !== cb.id ? (attivo.pgId ? personaggio(attivo.pgId)?.nome : attivo.nome) || '' : '',
        ...(inc.fase && dvM.esiti[p.id] ? { esito: dvM.esiti[p.id] } : {}), // com'è andato il suo ultimo attacco
        condizioni: (cb.condizioni || []).map((x) => ({ nome: String(x.nome), durata: x.durata === '' || x.durata == null ? 0 : Number(x.durata) })),
        // Incantesimi ed effetti attivi su di lui (anche lanciati da altri)
        effetti: (inc.effetti || []).filter((ef) => (ef.bersagli || []).includes(cb.id)).slice(0, 12).map((ef) => {
          const r = ef.rimanenti === '' || ef.rimanenti == null ? null : Number(ef.rimanenti);
          return { nome: String(ef.nome).slice(0, 80), durata: r == null ? '' : ef.inRound !== false ? `${r} r` : r >= 600 ? `~${Math.ceil(r / 600)} h` : `~${Math.ceil(r / 10)} min` };
        }),
      } : null;
      const testo = JSON.stringify(st);
      if (dvM.statoInviato[u] !== testo) {
        dvM.statoInviato[u] = testo;
        DV.scrivi(`sessioni/${codice}/perGiocatore/${u}/stato`, st).catch(() => { delete dvM.statoInviato[u]; });
      }
    }
  }
  // Riquadro «Scheda collegata»: resta su ogni pagina finché il master non lo chiude
  function avvisaCollegati() {
    if (GIOCATORE || SCHERMO) return;
    const html = window.AvvisiCollegamento.riquadro(S.campagne, { esc, esiste: (id) => !!personaggio(id) });
    let el = document.getElementById('avviso-collegati');
    if (!html) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'avviso-collegati'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    if (el._html !== html) { el._html = html; el.innerHTML = html; }
  }
  function dvMAscolta(c) {
    dvM.stop?.();
    sg.chiusa();
    DV.usaIdentita(S.identitaOnline);
    Object.assign(dvM, { inVolo: {}, elenco: null, copia: null, chiInviato: '', codice: c.dalVivo.codice, campagnaId: c.id, giocatori: {}, visti: {}, eventiVisti: new Set(), errore: '', statoInviato: {} });
    dvM.stop = DV.ascolta(`sessioni/${dvM.codice}`, (copia) => dvMElabora(copia), (e) => {
      // L'ID non si butta mai da solo
      dvM.errore = /negato/.test(e.message) ? 'la campagna online non risponde: controlla la connessione, o spegnila e ricreala' : e.message;
      dvRidisegna();
    });
  }
  function dvMElabora(copia) {
    const c = campagna(dvM.campagnaId);
    if (!c || !copia) return;
    dvM.copia = copia;
    const v = dvMStato();
    if (!v) return;
    const validi = CN.ultimi(copia.pg);
    let cambiato = window.AvvisiCollegamento.pulisci(v, copia.pg);
    const pgCambiati = new Set();
    for (const [u, g] of Object.entries(copia.pg || {})) {
      if (!g || typeof g.pers !== 'string') continue;
      if (!validi.has(u)) { delete dvM.giocatori[u]; continue; } // stesso personaggio, dispositivo di prima
      if (dvM.visti[u] === g.aggiornato && dvM.giocatori[u]) continue;
      let pers;
      try { pers = JSON.parse(g.pers); } catch { continue; }
      if (!pers || typeof pers !== 'object') continue;
      dvM.visti[u] = g.aggiornato;
      // Il personaggio della campagna: già collegato, importato da questo giocatore, o con lo stesso nome
      const tra = S.personaggi.filter((x) => x.campagnaId === c.id);
      let loc = tra.find((x) => x.idGiocatore && x.idGiocatore === pers.id) || tra.find((x) => x.id === pers.id)
        || tra.find((x) => x.tipo === 'PG' && !x.idGiocatore && norm(x.nome) === norm(pers.nome));
      const nuova = !loc;
      // Correzioni del master non ancora arrivate al giocatore: si rimettono sopra la sua scheda
      const ack = String(g.ultimoComando || '');
      const legato = v.legati[pers.id];
      if (!loc && legato) continue; // eliminato o spostato dal master: non rientra da solo
      if (loc) {
        dvMAccoda(v, loc);
        // Solo le correzioni di questa scheda: lo stesso dispositivo può averne un'altra nella campagna
        const stesso = v.uid[loc.id] === u, comandi = stesso ? Object.fromEntries(Object.entries(copia.perGiocatore?.[u]?.comandi || {}).filter(([, x]) => CN.perScheda(x, pers.id))) : null;
        // Dispositivo nuovo: la scheda che ha preso contiene già le correzioni partite verso quello di prima
        const { resto, ops } = CN.daRimettere(comandi, ack, stesso ? v.coda[loc.id] : (v.coda[loc.id] || []).filter((x) => !x.key));
        v.coda[loc.id] = resto;
        CN.applica(pers, ops);
        const lette = Object.keys(comandi || {}).filter((k) => k <= ack);
        if (lette.length) DV.aggiorna(`sessioni/${dvM.codice}/perGiocatore/${u}/comandi`, Object.fromEntries(lette.map((k) => [k, null]))).catch(() => {});
      }
      if (loc) {
        const prima = pf1.pfDalVivo(loc.id);
        const tieni = { id: loc.id, campagnaId: c.id, tipo: loc.tipo, importato: loc.importato, documenti: loc.documenti, ...soloLocali(loc) };
        const immagine = loc.immagine;
        for (const k of Object.keys(loc)) delete loc[k];
        Object.assign(loc, pers, tieni, { idGiocatore: pers.id });
        if (!loc.immagine && immagine) loc.immagine = immagine;
        if (!loc.documenti) delete loc.documenti;
        const dopo = pf1.pfDalVivo(loc.id);
        if (prima && dopo) {
          if (prima.pf !== dopo.pf) pf1.annotaDalVivo(c, `❤ ${loc.nome}: PF ${prima.pf} → ${dopo.pf}`);
          const conc = dopo.pf < prima.pf ? pf1.dannoDalVivo(c, loc.id, prima.pf - dopo.pf, dopo.pf) : '';
          if (conc) toast(`🧠 ${esc(conc)}`, 'errore');
          if (prima.ferito !== dopo.ferito) {
            const t = dopo.ferito ? `🩸 ${loc.nome}: ${dopo.ferito.toLowerCase()} (PR ${dopo.pr ?? 0})` : `💚 ${loc.nome} torna cosciente`;
            pf1.annotaDalVivo(c, t);
            toast(esc(t), dopo.ferito ? 'errore' : undefined);
          }
          if (prima.ps !== dopo.ps && dopo.psMax) pf1.annotaDalVivo(c, `💠 ${loc.nome}: PS ${prima.ps} → ${dopo.ps}`);
        }
      } else {
        loc = { ...pers, id: uid(), idGiocatore: pers.id, campagnaId: c.id, tipo: 'PG', importato: Date.now() };
        S.personaggi.push(loc);
      }
      if (window.AvvisiCollegamento.segna(v, u, { pg: loc.id, nome: loc.nome, t: g.aggiornato, nuova })) { window.AvvisiCollegamento.richiama(loc.nome, c.nome); avvisaCollegati(); }
      v.legati[pers.id] = { pg: loc.id, nome: loc.nome };
      v.uid[loc.id] = u;
      v.basi[loc.id] = CN.snella(schedaPerGiocatore(loc));
      if (!dvM.giocatori[u]) { if (Date.now() - g.aggiornato < 600000) pf1.annotaDalVivo(c, `📡 ${loc.nome} è collegato dal vivo`); delete dvM.statoInviato[u]; }
      dvM.giocatori[u] = { nome: loc.nome, pgId: loc.id, aggiornato: g.aggiornato };
      pgCambiati.add(loc.id);
      cambiato = true;
    }
    // Giocatori che si sono scollegati (voce tolta dalla stanza)
    for (const u of Object.keys(dvM.giocatori)) if (!copia.pg?.[u]) { delete dvM.giocatori[u]; cambiato = true; }
    // Chi è collegato dal vivo resta segnato nello scontro (icona 📡 nel tracker e sullo schermo, anche nella finestra della TV)
    if (c.incontro) {
      const collegati = Object.values(dvM.giocatori).filter((g) => Date.now() - g.aggiornato < 4 * 3600000).map((g) => g.pgId).filter(Boolean).sort();
      if (JSON.stringify(collegati) !== JSON.stringify(c.incontro.collegati || [])) { c.incontro.collegati = collegati; cambiato = true; }
    }
    // Eventi (incantesimi lanciati…): nel registro dello scontro e in un avviso, poi si cancellano dal database
    for (const [k, ev] of Object.entries(copia.eventi || {})) {
      if (dvM.eventiVisti.has(k)) continue;
      dvM.eventiVisti.add(k);
      const chi = dvM.giocatori[ev.uid]?.nome || copia.pg?.[ev.uid]?.nome || 'Un giocatore';
      const pgId = dvM.giocatori[ev.uid]?.pgId;
      if (sg.daEvento(k, ev, copia)) continue; // mai nel registro: è un segreto
      if (Number(ev.t) < Date.now() - 180000) { DV.cancella(`sessioni/${dvM.codice}/eventi/${k}`).catch(() => {}); continue; } // tiri fatti a casa, a campagna chiusa
      const tiro = window.TiriVivo.leggi(ev.tiro);
      if (tiro) {
        if (dvTiroArrivato(c, chi, pgId, tiro)) cambiato = true;
        DV.cancella(`sessioni/${dvM.codice}/eventi/${k}`).catch(() => {});
        continue;
      }
      // «Fine turno» dal telefono: passa al prossimo solo se è davvero il turno del suo PG
      if (ev.fineTurno) {
        if (pgId && pf1.fineTurnoDalVivo(c, pgId)) toast(`📡 <b>${esc(chi)}</b> ha finito il turno`);
        DV.cancella(`sessioni/${dvM.codice}/eventi/${k}`).catch(() => {});
        cambiato = true;
        continue;
      }
      const azione = ev.lancio && pgId ? pf1.lancioDalVivo(c, pgId, ev.lancio) : '';
      if (!azione) pf1.annotaDalVivo(c, `${chi}: ${ev.testo}`); // il lancio con i bersagli scrive già la sua riga nel registro
      if (azione) toast(`📡 <b>${esc(chi)}</b>: ${esc(azione)}`);
      else if (ev.effetto && pgId && pf1.effettoDalVivo(c, pgId, ev.effetto)) toast(`📡 <b>${esc(chi)}</b>: <b>${esc(String(ev.effetto.nome))}</b> nel tracker per ${esc(String(ev.effetto.round))} round`);
      else toast(`📡 <b>${esc(chi)}</b>: ${esc(ev.testo)}`);
      DV.cancella(`sessioni/${dvM.codice}/eventi/${k}`).catch(() => {});
      cambiato = true;
    }
    sg.dalDatabase(copia);
    if (!cambiato) return;
    salva();
    const h = location.hash;
    if (h.includes(c.id) || [...pgCambiati].some((id) => h.includes(id))) dvRidisegna();
  }
  // Pannello nel tracker di combattimento
  // Tiro di un giocatore: avviso, elenco degli ultimi nel tracker, schermo del tavolo (se i tiri sono pubblici) e iniziativa.
  // true se va ridisegnata la pagina (iniziativa nel tracker); altrimenti si aggiorna solo l'elenco, senza disturbare il master
  // Tiri dei giocatori collegati: cartelli grandi uno sotto l'altro (se tirano tutti insieme si leggono tutti); i clic passano sotto
  function cartelloTiro(chi, t, note) {
    let pila = document.getElementById('tiri-arrivati');
    if (!pila) { pila = document.createElement('div'); pila.id = 'tiri-arrivati'; pila.setAttribute('role', 'status'); document.body.appendChild(pila); }
    const el = document.createElement('div');
    el.className = `tiro-arrivato${t.nat === 20 ? ' nat20' : t.nat === 1 ? ' nat1' : ''}`;
    el.innerHTML = `<div class="ta-testo"><b class="ta-chi">${esc(chi)}</b><span class="ta-cosa">${esc(t.etichetta || t.espr)}${t.nat === 20 ? ' · ⭐ 20 naturale' : t.nat === 1 ? ' · 💥 1 naturale' : ''}</span>${note.filter(Boolean).map((x) => `<span class="ta-nota">${esc(x)}</span>`).join('')}</div><b class="ta-totale">${esc(t.totale)}</b>`;
    pila.prepend(el);
    while (pila.children.length > 6) pila.lastElementChild.remove();
    postoAvviso();
    setTimeout(() => { el.classList.add('via'); setTimeout(() => el.remove(), 400); }, 10000);
  }
  function dvTiroArrivato(c, chi, pgId, t) {
    dvM.tiri = [{ chi, ...t, quando: Date.now() }, ...dvM.tiri].slice(0, 12);
    const messa = t.iniziativa && pgId ? pf1.iniziativaDalVivo(c, pgId, t.totale) : '';
    const mira = t.per && pgId ? pf1.tiroDalVivo(c, pgId, t) : null; // bersaglio scelto dal giocatore
    if (mira?.per === 'colpo') dvM.esiti[pgId] = { n: uid(), righe: mira.righe.map((r) => ({ nome: String(r.nome).slice(0, 80), colpito: r.colpito })) };
    pf1.tiroSulloSchermo([c], { etichetta: `${chi} · ${t.etichetta || t.espr}`, espr: t.espr, totale: t.totale });
    // Danni e cure da applicare: con il tracker davanti basta la riga con i tasti, l'avviso la coprirebbe
    if (!(mira && mira.per !== 'colpo' && $('.inc-testata'))) cartelloTiro(chi, t, [messa === 'messa' ? 'Iniziativa nel tracker' : messa === 'gia' ? 'L\'iniziativa nel tracker resta quella di prima' : '',
      ...(mira ? mira.righe.map((r) => `🎯 ${r.vero}: ${mira.per === 'colpo' ? r.come : 'applica dal tracker'}`) : [])]);
    if (messa === 'messa' || mira) return true;
    salva();
    const box = document.getElementById('dv-tiri-box');
    if (box) box.innerHTML = tiriDalVivo();
    return false;
  }
  const tiriDalVivo = () => (dvM.tiri.length ? `<div class="dv-tiri"><span class="muto">🎲 Tiri dei giocatori</span>${dvM.tiri.map((t) => `<span class="chip dv-tiro${t.nat === 20 ? ' nat20' : t.nat === 1 ? ' nat1' : ''}" title="${esc(`${t.espr}${t.dettaglio ? ' = ' + t.dettaglio : ''}${t.nat ? ` · ${t.nat} naturale` : ''} · ${new Date(t.quando).toLocaleTimeString('it-IT')}`)}">${esc(t.chi)} · ${esc(t.etichetta || t.espr)} <b>${esc(t.totale)}</b>${t.esito ? ` <small>${esc(t.esito)}</small>` : ''}</span>`).join('')}<button class="chip-x" data-azione="dv-tiri-pulisci" title="Svuota l'elenco">×</button></div>` : '');
  function pannelloDalVivo(c) {
    if (!dvAttivo() || SCHERMO) return '';
    if (c.dalVivo?.codice && dvM.codice !== c.dalVivo.codice) setTimeout(() => { if (c.dalVivo?.codice && dvM.codice !== c.dalVivo.codice) dvMAscolta(c); }, 0);
    const attr = `data-camp="${c.id}"`;
    if (!c.dalVivo?.codice) {
      return `<div class="dv-master"><button data-azione="cm-crea" ${attr} title="Un ID che non scade: le schede si aggiornano da sole, anche tra una sessione e l'altra">🌐 Crea l'ID della campagna</button>
        <span class="muto">I giocatori lo scrivono una volta nella loro scheda (kit per tablet e telefoni): qui vedi PF, incantesimi e risorse in tempo reale.</span></div>`;
    }
    const gg = Object.values(dvM.codice === c.dalVivo.codice ? dvM.giocatori : {});
    const ora = (t) => (typeof t === 'number' ? new Date(t).toLocaleTimeString('it-IT') : '');
    return `<div class="dv-master aperta">
      <div class="dv-codice" title="Dai questo ID ai giocatori: lo scrivono una volta sola">🌐 ID <b>${esc(c.dalVivo.codice)}</b></div>
      <div class="dv-giocatori">${gg.length ? gg.map((g) => `<a class="chip dv-chip" href="#/personaggio/${g.pgId}">🟢 ${esc(g.nome)} <small>${ora(g.aggiornato)}</small></a>`).join(' ') : '<span class="muto">Nessun giocatore collegato: nella scheda premono «📡 Collegati al master» e scrivono l\'ID.</span>'}
        ${dvM.errore ? `<span class="oltre">⚠ ${esc(dvM.errore)}</span>` : ''}</div>
      <button class="btn-piccolo primario" data-azione="cm-copia" data-k="link" ${attr}>🔗 Copia il link</button> <a class="btn-piccolo" href="#/campagna/${c.id}/dettagli">Gestisci</a>
      <div id="dv-tiri-box">${dvM.codice === c.dalVivo.codice ? tiriDalVivo() : ''}</div>
      <div id="sg-master">${dvM.codice === c.dalVivo.codice ? sg.boxMaster() : ''}</div>
    </div>`;
  }

  // ================= Notifiche =================
  let timerToast = null;
  // Nel tracker l'avviso sta subito sotto la barra fissa, così i suoi tasti restano liberi (anche scorrendo o aprendo un menu)
  function postoAvviso() {
    const sotto = $('.inc-testata')?.getBoundingClientRect?.().bottom;
    for (const el of [$('#toast'), $('#tiri-arrivati')]) el?.style?.setProperty?.('--avviso-alto', `${sotto > 0 && sotto < innerHeight * .6 ? Math.round(sotto) + 6 : 10}px`);
  }
  $('#contenuto')?.addEventListener?.('scroll', () => { if ($('#toast')?.classList.contains('visibile') || $('#tiri-arrivati')?.children.length) postoAvviso(); }, { passive: true });
  function toast(html, tipo = '', extra = {}) {
    // Scheda collegata dal vivo: gli incantesimi lanciati e i riposi arrivano anche al master (nel registro dello scontro)
    if (dvG.codice && tipo !== 'errore' && inGioco() && dvAttivo()
      && (extra?.lancio || (/^\s*✨/.test(html) && /lanciat|con uno slot|slot del patto/i.test(html)) || /^\s*🌙/.test(html))) {
      const testo = testoSemplice(html).slice(0, 480);
      const ef = extra?.effetto;
      // Incantesimo con durata in round: arriva anche come effetto nel tracker del master
      const effetto = ef ? { nome: String(ef.nome).slice(0, 80), round: ef.round, durata: String(ef.durata || '').slice(0, 120), raggio: String(ef.raggio || '').slice(0, 120) } : null;
      // Lancio con i bersagli scelti (sé stessi = "io", gli altri con l'id del combattente nel tracker del master)
      const l = extra?.lancio;
      if (l) dvG.lancio = { nome: String(l.nome), ids: l.bersagli?.length ? l.bersagli.map(String) : ['-'] }; // i suoi danni vanno agli stessi
      const lancio = l ? { nome: String(l.nome).slice(0, 80), bersagli: (l.bersagli || []).map(String).slice(0, 20), durata: String(l.durata || '').slice(0, 120), raggio: String(l.raggio || '').slice(0, 120),
        ...(l.round ? { round: l.round, inRound: l.inRound !== false } : {}), ...(l.sconosciuto ? { sconosciuto: true } : {}), ...(l.libera ? { libera: true } : {}), ...(l.conc ? { conc: true } : {}) } : null;
      DV.mioUid().then((io) => DV.aggiungi(`sessioni/${dvG.codice}/eventi`, { uid: io, testo, t: DV.ORA, ...(lancio ? { lancio } : effetto ? { effetto } : {}) })).catch(() => {});
    }
    const t = $('#toast');
    postoAvviso();
    t.innerHTML = `<div class="toast ${tipo}">${html}</div>`;
    t.classList.add('visibile');
    clearTimeout(timerToast);
    timerToast = setTimeout(() => t.classList.remove('visibile'), tipo === 'errore' || html.includes('annulla-eliminazione') ? 10000 : html.includes('tiro-totale') ? 8000 : 4500);
  }

  Object.assign(azioni, sg.azioni);
  Object.assign(moduli, sg.moduli);
  if (!SCHERMO) setTimeout(() => ['pf1-tira', 'dnd-tira', 'sf-tira'].forEach(conBersaglio), 0); // quando le azioni delle schede ci sono tutte
  Object.assign(azioni, pf1.azioni);
  Object.assign(moduli, pf1.moduli);
  Object.assign(azioni, sf.azioni);
  Object.assign(azioni, nv.azioni);
  Object.assign(azioni, mp.azioni, prima.azioni, allegati.azioni, mis.azioni, cale.azioni, rel.azioni, gal.azioni, ppronti.azioni, vpronti.azioni, window.Forge.azioni, window.Fasce.azioni);
  // Ricerca veloce con Ctrl+K (src/ricerca-veloce.js): solo per il master
  const campagnaQui = () => {
    const [a, id] = (location.hash.slice(1) || '').split('?')[0].split('/').filter(Boolean);
    const c = a === 'campagna' ? id : a === 'sessione' ? sessione(id)?.campagnaId || '' : personaggio(id)?.campagnaId || '';
    return !GIOCATORE && campagna(c)?.perGiocatore ? '' : c;
  };
  const veloce = GIOCATORE || SCHERMO ? null : window.RicercaVeloce.crea({ S: () => S, esc, norm, campagna, fmtData, titoloSessione, sistemaDi: (c) => pf1.sistemaDi(c), qui: campagnaQui, azioni,
    schedeCampagna: (c) => schedeCampagna(c).filter(([k]) => !schedaNascosta(c, k)), ...pf1.perRicerca, toast: (h, t) => toast(h, t),
    aggiungi: (c, v) => conAnnulla('rv-mostro', c.id, () => {
      pf1.aggiungiMostro(c, v.pg ? personaggio(v.pg) : { nome: v.nome, mostro: v.dati.nome });
      render();
      toast(`⚔ <b>${esc(v.nome)}</b> nello scontro di ${esc(c.nome)}`);
    }) });
  // Oggetti che passano da un personaggio all'altro (src/scambio-oggetti.js)
  if (!GIOCATORE && !SCHERMO) Object.assign(azioni, window.ScambioOggetti.crea({ esc, uid, personaggio, personaggiDi, regDi, salva: () => salva(), render: () => render(), toast: (h, t) => toast(h, t),
    dati: (sis, p) => ({ pf1, dnd, sf }[sis]).dati(p),
    fotoScheda: (id, fn) => { if (schedaAperta?.id !== id) return; const f = JSON.parse(schedaAperta.foto); fn(f); schedaAperta.foto = JSON.stringify(f); } }));
  azioni['ricerca-veloce'] = () => veloce?.apri();
  if (veloce) document.addEventListener('keydown', veloce.tasto, true);
  // Uno scontro preparato eliminato (src/scontri.js) passa dal cestino, se non era vuoto
  const scElimina = azioni['sc-elimina'];
  if (scElimina) azioni['sc-elimina'] = (el, ...x) => {
    const c = campagna(el.dataset.camp), eranoLi = [...(c?.scontri || [])];
    const r = scElimina(el, ...x);
    const via = eranoLi.find((s) => !(c.scontri || []).includes(s));
    if (via && (via.nome || via.note || via.bottino || via.mostri?.length || via.png?.length || via.sfondo || via.scene?.length)) { memorizzaEliminazione('scontro', via.nome, c.id, { scontri: [{ campagnaId: c.id, s: via }] }, `Scontro <b>${esc(via.nome || 'senza nome')}</b> eliminato`); salva(); }
    return r;
  };
  // Anche una scena eliminata (src/scena.js)
  const snElimina = azioni['sn-elimina'];
  if (snElimina) azioni['sn-elimina'] = (el, ...x) => {
    const c = campagna(el.dataset.camp), via = (c?.tavolo?.elenco || []).find((s) => s.id === el.dataset.sn);
    snElimina(el, ...x);
    if (via && !c.tavolo.elenco.includes(via)) { memorizzaEliminazione('scena', via.nome, c.id, { scene: [{ campagnaId: c.id, s: via }] }, `Scena <b>${esc(via.nome || 'senza nome')}</b> eliminata`); salva(); }
  };
  // … e un'immagine o un documento da mostrare (src/fogli.js)
  const fgElimina = azioni['fg-elimina'];
  if (fgElimina) azioni['fg-elimina'] = (el, ...x) => {
    const c = campagna(el.dataset.camp), via = (c?.tavolo?.fogli || []).find((f) => f.id === el.dataset.fg);
    fgElimina(el, ...x);
    if (via && !c.tavolo.fogli.includes(via)) { memorizzaEliminazione('foglio', via.nome, c.id, { fogli: [{ campagnaId: c.id, s: via }] }, `<b>${esc(via.nome || 'Foglio')}</b> eliminato`); salva(); }
  };
  Object.assign(azioni, dnd.azioni);
  Object.assign(azioni, vsb.azioni, window.SchedaParti.azioni(() => render()));
  Object.assign(azioni, window.Lancio.azioni(azioni, (h, t) => toast(h, t)));
  Object.assign(moduli, sf.moduli);

  // ---- Annulla del tracker (src/annulla.js): ogni azione fatta nel combattimento si può disfare ----
  const campTracker = () => (location.hash.match(/^#\/campagna\/([^/?]+)\/combattimento/) || [])[1] || '';
  function conAnnulla(nome, campId, fai) {
    const id = campId || campTracker();
    if (GIOCATORE || SCHERMO || !id) { fai(); return; }
    if (annullaTracker.esegui(id, nome, fai)) aggiornaTastoAnnulla(id);
  }
  // L'azione ha già ridisegnato la pagina prima di finire nella storia: si aggiorna solo il pulsante
  function aggiornaTastoAnnulla(id) {
    const b = document.querySelector('[data-azione="inc-annulla"]');
    const nome = annullaTracker.prossima(id);
    if (b && b.dataset.camp === id) { b.disabled = !nome; b.title = nome ? `Annulla: ${nome} (Ctrl+Z)` : 'Niente da annullare'; }
  }
  azioni['inc-annulla'] = (el) => {
    const r = annullaTracker.annulla(el.dataset.camp);
    if (!r) { toast('Niente da annullare'); return; }
    salva();
    render();
    toast(`↩ Annullato: <b>${esc(r.nome)}</b>${r.saltate ? '<br>⚠ Qualcosa era già cambiato dopo: controlla' : ''}`);
  };

  // ================= Eventi =================
  // Le finestre di sola lettura (libro, breviario) non scrivono i dati: certi comandi li eseguono la finestra principale
  const canaleComandi = !window.gdr && 'BroadcastChannel' in window ? new BroadcastChannel('cronache-comandi') : null;
  function inviaComando(el) {
    const cmd = { azione: el.dataset.azione, dataset: { ...el.dataset } };
    if (window.gdr?.inviaComando) window.gdr.inviaComando(cmd); else canaleComandi?.postMessage(cmd);
  }
  const AZIONI_REMOTE = new Set(['brev-prepara', 'brev-togli', 'brev-lancia', 'brev-ripristina', 'sf-lancia', 'dnd-prepara', 'dnd-brev-prepara', 'dnd-brev-togli']);
  function eseguiComando(cmd) {
    if (SCHERMO || !cmd || !AZIONI_REMOTE.has(cmd.azione) || !azioni[cmd.azione]) return;
    azioni[cmd.azione]({ dataset: cmd.dataset, closest: () => null });
  }
  if (window.gdr?.suComando) window.gdr.suComando(eseguiComando);
  else if (canaleComandi) canaleComandi.onmessage = (e) => eseguiComando(e.data);
  // Stream Deck: i tasti chiamano il server locale dell'app, che passa qui il comando (solo la finestra principale)
  if (window.gdr?.suStreamDeck && window.StreamDeck && !SCHERMO && !GIOCATORE) {
    // anche i comandi dei tasti si possono annullare
    const conStoria = new Proxy(azioni, { get: (t, k) => (typeof t[k] === 'function' ? (el, e) => conAnnulla(k, el?.dataset?.camp, () => t[k](el, e)) : t[k]) });
    const sd = window.StreamDeck.crea({ campagne: campagneVere, campagna: (id) => campagneVere().find((c) => c.id === id), sessione, personaggio, nave, azioni: conStoria, eseguiTiro, toast,
      hash: () => location.hash, vai: (h) => { location.hash = h; }, nomeCombattente: pf1.nomeCombattente });
    window.gdr.suStreamDeck((cmd) => sd.esegui(cmd));
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-azione]');
    if (el && SCHERMO && el.dataset.remoto !== undefined) { e.preventDefault(); inviaComando(el); return; }
    if (el && azioni[el.dataset.azione]) { e.preventDefault(); conAnnulla(el.dataset.azione, el.dataset.camp, () => azioni[el.dataset.azione](el, e)); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.id === 'form-cerca') {
      e.preventDefault();
      const q = $('#cerca-globale').value.trim();
      location.hash = `#/cerca?q=${encodeURIComponent(q)}`;
      $('#cerca-globale').value = '';
      return;
    }
    if (f.dataset.form && moduli[f.dataset.form]) { e.preventDefault(); conAnnulla(f.dataset.form, campTracker(), () => moduli[f.dataset.form](new FormData(f), f)); }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bind && !el.dataset.lista) applicaBind(el);
    // Nome di un luogo dell'equipaggiamento (borsa, casa, cavallo…): lo sceglie il giocatore
    // Tipo di una borsa conservante (I–IV): cambia peso e limiti, quindi si ridisegna
    if (el.dataset.borsaTipo) {
      const d = datiSistema(el.dataset.id, el.dataset.sistema);
      if (!d) return;
      d.borseTipi = d.borseTipi || {};
      if (el.value) d.borseTipi[el.dataset.borsaTipo] = el.value; else delete d.borseTipi[el.dataset.borsaTipo];
      salva();
      render();
      return;
    }
    if (el.dataset.luogoNome) {
      const d = datiSistema(el.dataset.id, el.dataset.sistema);
      if (!d) return;
      const nome = el.value.trim();
      const copia = (d.luoghiExtra || []).find((x) => x.id === el.dataset.luogoNome);
      if (copia) copia.nome = nome;
      else { d.luoghiNomi = d.luoghiNomi || {}; if (nome) d.luoghiNomi[el.dataset.luogoNome] = nome; else delete d.luoghiNomi[el.dataset.luogoNome]; }
      salva();
      return;
    }
    if (sg.input(el)) return;
    if (nv.input(el)) return;
    if (el.dataset.sfondoVelo) { const c = conSfondo(el, el.dataset.sfondoVelo); if (c) { c.sfondoVelo = Number(el.value); disegnaSfondo(c); salva(); } return; }
    if (prima.input(el)) return;
    if (mis.input(el)) return;
    if (gal.input(el)) return;
    if (window.Forge.input(el)) return;
    if (allegati.input(el)) return;
    if (pf1.input(el)) return;
    if (sf.input(el)) return;
    if (dnd.input(el)) return;
    if (vsb.input(el)) return;
    if (el.id === 'testo-sessione') aggiornaSuggerimenti(el);
    if (el.id === 'bibl-cerca') {
      const q = norm(el.value.trim());
      document.querySelectorAll('.bibl-libro[data-filtro]').forEach((r) => { r.hidden = !!q && !r.dataset.filtro.includes(q); });
      document.querySelectorAll('.bibl-scaffale').forEach((sez) => { sez.hidden = !!q && !sez.querySelector('.bibl-libro:not([hidden])'); });
      document.querySelectorAll('.fonti-credits, .fonti-licenze').forEach((sez) => { sez.hidden = !!q; });
      const vuoto = $('.bibl-nessuno');
      if (vuoto) vuoto.hidden = !q || !!document.querySelector('.bibl-libro:not([hidden])');
    }
    if (el.id === 'filtro-png') {
      const q = norm(el.value.trim());
      document.querySelectorAll('.riga-png[data-filtro], .riga-mostro[data-filtro], .gr-carta[data-filtro]').forEach((r) => { r.hidden = q && !r.dataset.filtro.includes(q); });
    }
    if (el.id === 'cerca-pagina') {
      $('#risultati-cerca').innerHTML = risultatiCerca(el.value);
      ultimoHash = `/cerca?q=${encodeURIComponent(el.value)}`;
      cron.sostituisci(ultimoHash);
      ling?.sostituisci(ultimoHash);
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (nv.change(el)) return;
    if ('dadiSchermo' in el.dataset) { try { localStorage.setItem('dadi-schermo', el.checked ? '1' : '0'); } catch { /* solo per ora */ } return; }
    if (el.dataset.sfondoVelo) return;
    if (el.dataset.sfondoPosto) { const c = conSfondo(el, el.dataset.sfondoPosto); if (c) { c.sfondoPosto = el.value; disegnaSfondo(c); salva(); } return; }
    if (window.Forge.input(el, true)) return;
    if (prima.change(el)) return;
    if (mis.change(el)) return;
    if (rel.change(el)) return;
    if (pf1.change(el)) return;
    if (sf.change(el)) return;
    if (dnd.change(el)) return;
    if (vsb.change(el)) return;
    if (el.dataset.lista) applicaBind(el);
    if (el.id === 'attributo-riserva') attributoRiserva = el.value;
    if (el.dataset.ridisegna !== undefined) {
      const p = location.hash.slice(1).split('?')[0].split('/').filter(Boolean);
      // Ridisegna solo se non si sta scrivendo in un campo di testo della stessa pagina
      if (el.tagName === 'SELECT' || ['mostro', 'pe'].includes(el.dataset.campo)) render(); else renderBarra(p);
    }
  });
  // Linguette: Ctrl+clic o tasto centrale su un link aprono la pagina dietro; il tasto centrale sulla linguetta la chiude; Ctrl+Tab passa alla prossima
  function chiudiLinguetta(id) {
    ling.chiudi(id);
    disegnaLinguette();
    seguiScheda(partiHash(location.hash.slice(1)));
  }
  if (ling) {
    const dietro = (e) => {
      if (e.type === 'click' ? !(e.ctrlKey || e.metaKey) : e.button !== 1) return;
      const l = e.type === 'auxclick' && e.target.closest?.('[data-linguetta]');
      if (l) { e.preventDefault(); chiudiLinguetta(Number(l.dataset.linguetta)); return; }
      const a = e.target.closest?.('a[href^="#/"]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      ling.apri(a.getAttribute('href').slice(1), true);
      disegnaLinguette();
      toast(`Aperta in una linguetta: <b>${esc(titoloPagina(a.getAttribute('href').slice(1)) || 'pagina')}</b>`);
    };
    document.addEventListener('click', dietro, true);
    document.addEventListener('auxclick', dietro, true);
    document.addEventListener('mousedown', (e) => { if (e.button === 1 && e.target.closest?.('#linguette, a[href^="#/"]')) e.preventDefault(); }); // niente scorrimento automatico
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !e.ctrlKey || e.altKey) return;
      e.preventDefault();
      const y = ling.vai(ling.accanto(e.shiftKey ? -1 : 1), $('#contenuto').scrollTop);
      if (y !== null) { $('#contenuto').scrollTop = y; disegnaLinguette(); }
    });
  }
  // Alt+← e Alt+→, e i tasti laterali del mouse: pagina di prima e pagina dopo
  document.addEventListener('keydown', (e) => {
    if (SCHERMO || !e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'ArrowLeft') cron.indietro(); else cron.avanti();
  });
  document.addEventListener('mouseup', (e) => {
    if (SCHERMO || (e.button !== 3 && e.button !== 4)) return;
    e.preventDefault();
    if (e.button === 3) cron.indietro(); else cron.avanti();
  });
  // Scorciatoie da tastiera nel combattimento (src/tracker.js): Spazio/N, Ctrl+Z, I, D, C, A, Esc, ?
  // Mentre si scrive in un campo non valgono (Ctrl+Z annulla la scrittura come sempre)
  document.addEventListener('keydown', (e) => {
    const id = campTracker();
    // con una finestra aperta sopra (informazioni, ritaglio, backup…) i tasti sono suoi
    if (!id || GIOCATORE || SCHERMO || e.defaultPrevented || document.querySelector('#info-overlay, .rit-fondo, [role="dialog"]:not(.tasti-box)')) return;
    pf1.tastiera(e, id, (az, dataset) => {
      const el = { dataset, closest: () => null };
      if (az === 'inc-annulla') azioni[az](el); else conAnnulla(az, id, () => azioni[az](el));
    });
  }, true); // prima degli altri: Esc chiude la finestra informazioni, non anche il pannello sotto
  document.addEventListener('keydown', (e) => {
    if (!ac || e.target !== ac.ta) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); ac.sel = (ac.sel + 1) % ac.voci.length; disegnaSuggerimenti(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ac.sel = (ac.sel - 1 + ac.voci.length) % ac.voci.length; disegnaSuggerimenti(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); scegliSuggerimento(ac.sel); }
    else if (e.key === 'Escape') { e.preventDefault(); acChiusoA = ac.inizio; chiudiSuggerimenti(); }
  });
  document.addEventListener('keyup', (e) => {
    if (e.target.id === 'testo-sessione' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) aggiornaSuggerimenti(e.target);
  });
  document.addEventListener('click', (e) => {
    if (!menuCopertina) return;
    const dentro = e.target.closest?.('.gr-cop-menu');
    if (dentro && !e.target.closest('[data-azione]')) { e.preventDefault(); return; }
    if (!dentro && !e.target.closest?.('[data-azione="campagna-menu"]')) { menuCopertina = null; render(); }
  });
  // Trascinamento delle copertine nella pagina delle campagne
  let campTrascinata = null;
  const pulisciCamp = () => document.querySelectorAll('.camp-prima, .camp-dopo, .camp-in-volo').forEach((x) => x.classList.remove('camp-prima', 'camp-dopo', 'camp-in-volo'));
  document.addEventListener('dragstart', (e) => {
    const m = e.target.closest?.('[data-camp-trascina]');
    if (!m) return;
    campTrascinata = m.dataset.campTrascina;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', campTrascinata);
    m.classList.add('camp-in-volo');
  });
  document.addEventListener('dragover', (e) => {
    if (!campTrascinata) return;
    const t = e.target.closest?.('[data-camp-trascina]');
    if (!t || t.dataset.campTrascina === campTrascinata) return;
    e.preventDefault();
    const r = t.getBoundingClientRect();
    const prima = e.clientX < r.left + r.width / 2;
    document.querySelectorAll('.camp-prima, .camp-dopo').forEach((x) => x !== t && x.classList.remove('camp-prima', 'camp-dopo'));
    t.classList.toggle('camp-prima', prima);
    t.classList.toggle('camp-dopo', !prima);
  });
  document.addEventListener('dragend', () => { if (campTrascinata) { campTrascinata = null; pulisciCamp(); } });
  document.addEventListener('drop', (e) => {
    if (!campTrascinata) return;
    const t = e.target.closest?.('[data-camp-trascina]');
    const id = campTrascinata;
    campTrascinata = null;
    if (!t || t.dataset.campTrascina === id) { pulisciCamp(); return; }
    e.preventDefault();
    const dopo = t.classList.contains('camp-dopo');
    pulisciCamp();
    let prima = t.dataset.campTrascina;
    if (dopo) {
      let x = t.nextElementSibling;
      while (x && (!x.dataset.campTrascina || x.dataset.campTrascina === id)) x = x.nextElementSibling;
      prima = x ? x.dataset.campTrascina : '';
    }
    if (spostaCampagna(id, { prima })) { salva(); render(); }
  });
  // Trascinamento dei blocchi della scheda personaggio (dalla maniglia ⠿)
  let bloccoTrascinato = null;
  document.addEventListener('dragstart', (e) => {
    const m = e.target.closest?.('[data-blocco-trascina]');
    if (!m) return;
    bloccoTrascinato = m.dataset.bloccoTrascina;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', bloccoTrascinato);
    m.closest('[data-blocco]')?.classList.add('blocco-in-volo');
  });
  const pulisciTrascina = () => document.querySelectorAll('.blocco-sopra, .blocco-sotto, .blocco-in-volo').forEach((x) => x.classList.remove('blocco-sopra', 'blocco-sotto', 'blocco-in-volo'));
  document.addEventListener('dragover', (e) => {
    if (!bloccoTrascinato) return;
    const t = e.target.closest?.('[data-blocco]');
    if (!t || t.dataset.blocco === bloccoTrascinato) return;
    e.preventDefault();
    const sopra = e.clientY < t.getBoundingClientRect().top + t.getBoundingClientRect().height / 2;
    document.querySelectorAll('.blocco-sopra, .blocco-sotto').forEach((x) => x !== t && x.classList.remove('blocco-sopra', 'blocco-sotto'));
    t.classList.toggle('blocco-sopra', sopra);
    t.classList.toggle('blocco-sotto', !sopra);
  });
  document.addEventListener('drop', (e) => {
    if (!bloccoTrascinato) return;
    const t = e.target.closest?.('[data-blocco]');
    const k = bloccoTrascinato;
    bloccoTrascinato = null;
    if (!t || t.dataset.blocco === k) { pulisciTrascina(); return; }
    e.preventDefault();
    const sopra = t.classList.contains('blocco-sopra');
    pulisciTrascina();
    const pid = location.hash.slice(1).split('?')[0].split('/').filter(Boolean)[1];
    const p = personaggio(pid);
    if (!p) return;
    // Prima del blocco di arrivo, oppure prima di quello che lo segue
    let prima = t.dataset.blocco;
    if (!sopra) {
      let s = t.nextElementSibling;
      while (s && (!s.dataset.blocco || s.dataset.blocco === k)) s = s.nextElementSibling;
      prima = s ? s.dataset.blocco : '';
    }
    spostaBlocco(p, k, { prima }, !t.classList.contains('salto-riga'));
  });
  document.addEventListener('dragend', () => { bloccoTrascinato = null; pulisciTrascina(); });

  // Lore: carattere e grandezza del testo selezionato (la selezione si ricorda prima di aprire il menu)
  let selLore = null;
  function ricordaSelezioneLore() {
    const sel = window.getSelection();
    const t = $('#lore-testo');
    if (t && sel?.rangeCount && t.contains(sel.getRangeAt(0).commonAncestorContainer) && !sel.isCollapsed) selLore = sel.getRangeAt(0).cloneRange();
  }
  document.addEventListener('selectionchange', ricordaSelezioneLore);
  document.addEventListener('change', (e) => {
    const s = e.target.closest?.('.lore-strumenti [data-lore-pezzo]');
    if (!s || !s.value) return;
    const t = $('#lore-testo');
    if (t && selLore && t.contains(selLore.commonAncestorContainer)) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(selLore); }
    if (!t || !window.Scrittura.stileSelezione(t, s.dataset.lorePezzo, s.value)) toast('Seleziona prima il testo da cambiare');
    s.value = '';
    t?.focus();
  });
  document.addEventListener('mousedown', (e) => {
    // Barra di formattazione della lore: agisce sul testo selezionato senza togliergli il fuoco
    if (e.target.closest('.lore-strumenti select')) ricordaSelezioneLore();
    const cmd = e.target.closest('.lore-strumenti [data-cmd]');
    if (cmd) { e.preventDefault(); document.execCommand(cmd.dataset.cmd, false, cmd.dataset.val ? `<${cmd.dataset.val}>` : null); return; }
    const s = e.target.closest('.sugg[data-indice]');
    if (s) { e.preventDefault(); scegliSuggerimento(Number(s.dataset.indice)); return; }
    if (ac && !e.target.closest('#suggerimenti') && e.target !== ac.ta) chiudiSuggerimenti();
  });
  document.addEventListener('focusout', (e) => {
    if (ac && e.target === ac.ta) setTimeout(() => { if (ac && document.activeElement !== ac.ta) chiudiSuggerimenti(); }, 100);
  });
  $('#contenuto').addEventListener('scroll', () => { if (ac) chiudiSuggerimenti(); });
  window.addEventListener('hashchange', render);

  // ================= Avvio =================
  (async () => {
    let dati = null;
    let erroreLettura = false;
    if (CW) {
      CW.avviso = (testo) => avvisoGrave(esc(testo));
      CW.suConflitto((info) => avvisoGrave(`Un altro PC ha modificato i dati della cartella mentre lavoravi: per non perdere nulla le tue ultime modifiche sono nella copia ${esc(info.copia)}. Ricarica la pagina per vedere i dati aggiornati.`));
      CW.suLucchetto((l) => avvisoGrave(`Sola lettura: i dati della cartella sono aperti su «${esc(l.pc || 'un altro PC')}». Chiudi l'app lì e ricarica questa pagina.`));
      await CW.prepara('schede').catch(() => {});
    }
    if (ACC) {
      ACC.stato.avviso = (t) => avvisoGrave(esc(t));
      ACC.stato.cambio = () => { const el = document.getElementById('acc-stato'); if (el) el.textContent = statoAccount(); };
    }
    if (ACC) {
      // Si lascia stare chi sta scrivendo o ha una finestra aperta: in quel caso si chiede al salvataggio
      ACC.stato.occupato = () => !S || !!timerSalva || !!document.querySelector('#st-overlay, .accesso-velo, .velo') || !!document.activeElement?.closest?.('input, textarea, select, [contenteditable="true"]');
      ACC.stato.sostituisci = (d, q) => {
        if (!S) return; // ancora in apertura: ci pensa l'avvio
        clearTimeout(timerSalva); timerSalva = null;
        S = normalizza(d);
        archivio.puntoFermo(S);
        acc.copie = null;
        render();
        statoSalvataggio(`Aggiornato alle ${new Date().toLocaleTimeString('it-IT')}`);
        toast(`☁ Dati aggiornati: un altro dispositivo li ha salvati il ${esc(quando(q))}`);
      };
    }
    try { dati = await archivio.carica(); } catch (e) { console.error(e); erroreLettura = true; }
    if (CW_DATI && CW.stato('dati').permesso === 'ricollega') {
      setTimeout(() => avvisoGrave(`La cartella dei dati «${esc(CW.stato('dati').nome)}» va ricollegata: finché non lo fai lavori sui dati di questo browser.
        <button data-azione="cw-ricollega" data-k="dati">🔗 Ricollega</button>`), 0);
    }
    S = normalizza(dati || statoIniziale());
    if (ACC && dati) archivio.puntoFermo(S);
    if (SCHERMO) {
      // Schermo del tracker: niente barra laterale, e si ridisegna a ogni salvataggio della finestra principale
      document.body.classList.add('modo-schermo');
      const dado = () => { if (location.hash.startsWith('#/schermo/')) window.DadoSchermo?.aggiorna(S.dadoSchermo, (t) => htmlTiro(t, false, true)); };
      const aggiorna = (d) => { if (d) { S = normalizza(d); render(); dado(); } };
      if (window.gdr?.suAggiornamento) window.gdr.suAggiornamento(aggiorna);
      else if (window.ArchivioWeb) window.ArchivioWeb.suAggiornamento(aggiorna);
      else window.addEventListener('storage', (e) => { if (e.key === 'gestore-gdr' && e.newValue) aggiorna(JSON.parse(e.newValue)); });
      render();
      dado();
      return;
    }
    if (window.gdr?.statoDati) {
      try { statoDati = await window.gdr.statoDati(); } catch { statoDati = null; }
      window.gdr.suConflitto?.((info) => {
        if (statoDati) statoDati.solaLettura = true;
        avvisoGrave(`Un altro PC ha modificato i dati mentre lavoravi: per non perdere nulla le tue ultime modifiche sono state salvate a parte (${esc(String(info?.copia || '').split(/[\\/]/).pop())}) e l'app è passata in sola lettura. Chiudi e riapri l'app.`);
      });
    }
    if (statoDati?.solaLettura) {
      avvisoGrave(`Sola lettura: i dati sono aperti su un altro PC${statoDati.lucchetto?.pc ? ` («${esc(statoDati.lucchetto.pc)}»)` : ''}. Le modifiche di questa finestra non vengono salvate.`);
    } else if (!dati && !erroreLettura) salva();
    if (statoDati?.usaLocale) toast('La cartella dati scelta non era raggiungibile: stai usando i dati locali di questo PC.', 'errore');
    statoSalvataggio(erroreLettura ? '⚠ Dati non letti' : 'Dati caricati');
    registra(`finestra pronta: ${S.campagne.length} campagne, ${S.personaggi.length} personaggi, ${S.sessioni.length} sessioni`);
    if (GIOCATORE) { document.body.classList.add('modo-giocatore'); document.title = 'Cronache del Master — Scheda del giocatore'; }
    else if (!window.gdr) avvisoGrave('Collegamento al disco non disponibile: i dati restano solo in questa finestra. Avvia l\'app dal collegamento "Cronache del Master 2.0".');
    if (erroreLettura) toast('Impossibile leggere i dati salvati: le modifiche di questa sessione potrebbero sovrascriverli. Chiudi l\'app e controlla la cartella dati.', 'errore');
    render();
    window.addEventListener('storage', (e) => { if (e.key === 'schermo-suono' && e.newValue) pf1.abbassaMusica(); }); // il cambio turno suona nella finestra dei giocatori
    window.Forge.avviaServizio(); // Audio Forge comandato dal tablet, se acceso
  })();
})();
