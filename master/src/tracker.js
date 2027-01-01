'use strict';
// Tracker di combattimento, per tutti i regolamenti: turni, danni, condizioni, effetti a durata, volo, musica, registro,
// schermo dei giocatori e ciò che arriva dalla sessione dal vivo. Le schede le leggono ctx.sf(), ctx.dnd(), ctx.vsb() e,
// per Pathfinder 1, le funzioni ricevute da src/pf1.js («scheda»), che lo crea e ne rimanda l'interfaccia a app.js.
// I dati dello scontro stanno nella campagna (c.incontro).
window.creaTracker = function creaTracker(ctx, scheda) {
  const { esc, uid, norm } = ctx;
  // Calcoli e dati della scheda di Pathfinder 1
  const { calcola, dati, TS, PRESET_BONUS, E, modificaPf, impostaLivNeg, listaDi, calcolaCompagno, TIPI_COMPAGNO, CONDIZIONI, EFFETTI_CONDIZIONI } = scheda;
  // Incantesimi e mostri
  const { incantesimoDi, INCANTESIMI, mostroPersonalizzato, NUOVO_MOSTRO, CM } = scheda;
  // Finestre con le descrizioni dal wiki
  const { apriInfo, fatto, blocchiTesto, estraiIncantesimo, paginaWiki, paginaCondizione } = scheda;
  // Aiuti comuni
  const { n, segno, fmtMod, opz, trova, valoreDa } = scheda;
  // Elenchi in cui si aggiungono le azioni e i moduli del tracker
  const { azioni, moduli } = scheda;

  function incontroDi(c) {
    if (!c.incontro) c.incontro = { round: 0, attivo: null, combattenti: [] };
    sceneDi(c.incontro); // la vecchia immagine di scena (una stringa) diventa la prima dell'elenco
    c.incontro.sistema = sistemaDi(c);
    // Vampiri: Secoli Bui: iniziativa con 1d10 anche per chi non ha la scheda
    if (ctx.regDi({ campagnaId: c.id }).scheda === 'vsb') c.incontro.dadoIniz = '1d10'; else delete c.incontro.dadoIniz;
    return c.incontro;
  }
  // Personaggio che entra nello scontro. Un PNG senza scheda compilata (es. PNG veloce) entra con i PF
  // scritti alla creazione o sulla sua pagina («PF nello scontro»: numero o dadi, tirati ogni volta)
  function pfDaTesto(espr) {
    const e = String(espr ?? '').trim();
    if (!e) return '';
    if (/d/i.test(e)) { try { return Math.max(1, Dadi.tira(e).totale); } catch { return ''; } }
    return Number.isFinite(Number(e)) ? Math.max(0, n(e)) : '';
  }
  // PF scritti sulla scheda di un PNG senza classi (riquadro «Punti ferita»): massimo e attuali, se ci sono
  function pfDallaScheda(p) {
    try {
      const r = ctx.regDi(p);
      if (r.scheda === 'pf1') { const c = calcola(p, r); return { max: c.pfMax, att: c.pfAtt }; }
      const mod = r.scheda === 'dnd' ? ctx.dnd?.() : r.scheda === 'sf' ? ctx.sf?.() : r.scheda === 'vsb' ? ctx.vsb?.() : null;
      if (mod && p[r.scheda]) { const s = mod.infoCombattimento(p); return { max: s.pfMax, att: s.pfAtt }; }
    } catch { /* scheda non leggibile: si scrivono nel tracker */ }
    return null;
  }
  const PP = window.PngPronti;
  function combattentePersonaggio(p) {
    const cb = { id: uid(), pgId: p.id, iniz: '', modIniz: 0, ca: '', pfMax: '', pf: '', condizioni: [] };
    if (p.tipo !== 'PG' && !info(cb).scheda) {
      // Prima «PF nello scontro» (anche dadi), se no i PF scritti sulla scheda
      const pf = pfDaTesto(p.pfScontro), pronto = PP?.rigaDi(p);
      if (pronto) Object.assign(cb, { modIniz: n(pronto[6]), ca: pronto[8], pfMax: pronto[11], pf: pronto[11] });
      const sch = pf === '' ? pfDallaScheda(p) : null;
      if (pf !== '') { cb.pfMax = pf; cb.pf = pf; } else if (sch && sch.max > 0) { cb.pfMax = sch.max; cb.pf = Math.min(sch.att, sch.max); }
    }
    return cb;
  }
  // Valori della scheda corretti nel tracker prima dello scontro (CA, CA cinetica, modificatore d'iniziativa): valgono
  // solo in questo scontro e non toccano la scheda
  const fissato = (v) => v !== '' && v != null;
  function info(cb) {
    const i = infoScheda(cb);
    if (cb && i.pg && i.scheda) {
      if (fissato(cb.caFissa)) i.ca = n(cb.caFissa);
      if (fissato(cb.cacFissa) && i.scheda === 'sf') i.cac = n(cb.cacFissa);
      if (fissato(cb.inizFisso)) i.modIniz = n(cb.inizFisso);
    }
    return i;
  }
  function infoScheda(cb) {
    if (cb.pgId) {
      const p = ctx.personaggio(cb.pgId);
      if (p) {
        const r = ctx.regDi(p);
        const tipo = p.tipo === 'PG' ? 'PG' : 'PNG';
        // I PNG usano la scheda PF1 solo se è compilata (almeno una classe); altrimenti valori scritti nel tracker
        if (r.scheda === 'pf1' && (tipo === 'PG' || p.pf1?.classi?.length)) {
          const c = calcola(p, r);
          return { nome: p.nome, pg: true, tipo, scheda: 'pf1', p, c, modIniz: c.init, ca: c.ca, pfMax: c.pfMax, pf: c.pfAtt };
        }
        // Starfinder: CAE/CAC, Punti Stamina e Punti Ferita dalla scheda (src/sf.js)
        // D&D 5e: CA, PF (e temporanei), tiri salvezza e armi dalla scheda (src/dnd.js)
        // Vampiri: Secoli Bui: i «PF» sono i 7 livelli di salute; iniziativa Destrezza + Prontezza + Velocità meno le ferite (src/vsb.js)
        if (r.scheda === 'vsb' && ctx.vsb && (tipo === 'PG' || p.vsb)) {
          const s = ctx.vsb().infoCombattimento(p);
          return { nome: p.nome, pg: true, tipo, scheda: 'vsb', p, s, modIniz: s.modIniz, ca: '', pfMax: s.pfMax, pf: s.pfAtt };
        }
        if (r.scheda === 'dnd' && ctx.dnd && (tipo === 'PG' || p.dnd?.classi?.length)) {
          const s = ctx.dnd().infoCombattimento(p);
          return { nome: p.nome, pg: true, tipo, scheda: 'dnd', p, s, modIniz: s.modIniz, ca: s.ca, pfMax: s.pfMax, pf: s.pfAtt };
        }
        if (r.scheda === 'sf' && ctx.sf && (tipo === 'PG' || p.sf?.classi?.length)) {
          const s = ctx.sf().infoCombattimento(p);
          return { nome: p.nome, pg: true, tipo, scheda: 'sf', p, s, modIniz: s.modIniz, ca: s.cae, cac: s.cac, pfMax: s.pfMax, pf: s.pfAtt, psMax: s.psMax, ps: s.psAtt };
        }
        return { nome: p.nome, pg: true, tipo, scheda: false, p, modIniz: n(cb.modIniz), ca: cb.ca, pfMax: n(cb.pfMax), pf: n(cb.pf) };
      }
    }
    return { nome: cb.nome || '?', pg: false, scheda: false, modIniz: n(cb.modIniz), ca: cb.ca, pfMax: n(cb.pfMax), pf: n(cb.pf) };
  }
  const valIniz = (cb) => (cb.iniz === '' || cb.iniz == null ? -Infinity : n(cb.iniz));
  // A terra: PG e PNG con scheda sono inabili/morenti, gli altri sconfitti
  // Starfinder («Ferite e Morte»): i PG sono morenti, privi di sensi o morti; mostri e PNG senza PR a 0 PF muoiono, salvo danno non letale
  const FERITE_MOSTRO = { morto: 'Morto', svenuto: 'Privo di sensi', agonia: 'In agonia' };
  const feritaMostro = (i, cb, inc) => (inc.sistema === 'sf' && !i.scheda && i.pf <= 0 && cb.pf !== '' && cb.pf != null ? (FERITE_MOSTRO[cb.ferite] ? cb.ferite : 'morto') : '');
  const statoPf = (i, cb, inc) => (i.scheda === 'vsb' ? i.s.stato : i.scheda === 'sf' ? i.s.ferito?.nome || '' : inc.sistema === 'sf' ? FERITE_MOSTRO[feritaMostro(i, cb, inc)] || '' : i.pf <= 0 && (i.pfMax > 0 || cb.pf !== '') ? (i.scheda || i.tipo === 'PG' ? (i.pf === 0 ? 'Inabile' : 'Morente') : 'Sconfitto') : '');
  // Salute "a parole" per lo schermo dei giocatori (i PF dei mostri restano segreti)
  function salute(i) {
    if (!(i.pfMax > 0)) return '';
    const r = i.pf / i.pfMax;
    return r >= 1 ? 'Illeso' : r > 0.5 ? 'Ferito' : r > 0.25 ? 'Gravemente ferito' : r > 0 ? 'In fin di vita' : 'A terra';
  }
  // ---- Schermo del tracker per i giocatori (seconda finestra, sola lettura) ----
  // Immagine di un combattente-mostro: quella caricata sulla sua scheda della campagna (se c'è), poi quella presa dal wiki
  function immagineMostroCb(cb) {
    const sch = cb.schedaMostro && ctx.personaggio?.(cb.schedaMostro)?.immagine;
    if (sch && /^data:image\//.test(sch)) return sch;
    return cb.immagine && /^data:image\//.test(cb.immagine) ? cb.immagine : '';
  }
  // Mostri della campagna (schede) con quel nome; se qualcuna ha l'immagine, solo quelle
  function schedeMostro(c, nome) {
    const q = norm(String(nome || '').trim());
    const l = q ? ctx.personaggiDi(c.id).filter((p) => p.tipo === 'Mostro' && norm(String(p.nome || '').trim()) === q) : [];
    const conImg = l.filter((p) => /^data:image\//.test(p.immagine || ''));
    return conImg.length ? conImg : l;
  }
  // Più schede con lo stesso nome (tre Goblin, ognuno con la sua immagine): una per ciascuno, in ordine
  function spartisciSchede(c, nome, l, da = 0) {
    const schede = schedeMostro(c, nome);
    if (schede.length > 1) l.forEach((cb, i) => { cb.schedaMostro = schede[(da + i) % schede.length].id; });
    return l;
  }
  // Un combattente entrato senza la sua scheda (dal riquadro del tracker, o da uno scontro preparato prima di crearla) la ritrova
  // dal nome, e con lei l'immagine
  function collegaSchede(c, inc) {
    const visti = new Map();
    for (const cb of inc.combattenti) {
      if (cb.pgId || cb.compagnoId) continue;
      const sua = cb.schedaMostro && ctx.personaggio?.(cb.schedaMostro);
      if (sua?.immagine) { visti.set(norm(sua.nome), (visti.get(norm(sua.nome)) || 0) + 1); continue; }
      const nome = String(cb.nome || '').replace(/\s+\d+$/, '');
      const suo = schedeMostro(c, cb.nome).length ? cb.nome : schedeMostro(c, nome).length ? nome : cb.mostro;
      const l = schedeMostro(c, suo);
      if (!l.length) continue;
      const k = norm(suo), quale = visti.get(k) || 0;
      visti.set(k, quale + 1);
      if (!cb.schedaMostro || l[quale % l.length].immagine) cb.schedaMostro = l[quale % l.length].id;
    }
  }
  // Ritratto piccolo per le righe compatte (vista a pannello)
  function ritrattoMini(cb, i) {
    if (i.pg) return i.p?.immagine && ctx.ritratto ? `<span class="ritratto ritratto-mini">${ctx.ritratto(i.p)}</span>` : '';
    const img = immagineMostroCb(cb);
    return img || cb.mostro ? `<span class="ritratto ritratto-mini"${img ? '' : ` data-img-mostro="${esc(cb.mostro)}"`}>${img ? `<img src="${img}" alt="">` : '<span class="ritratto-iniziali">👹</span>'}</span>` : '';
  }
  // La stessa immagine da sola, senza HTML (per i giocatori collegati dal vivo)
  function figuraCb(cb, i) {
    const img = i.p?.immagine || immagineMostroCb(cb);
    return img && RE_IMMAGINE.test(img) ? img : '';
  }
  function immagineCb(cb, i) {
    if (i.p?.immagine && ctx.ritratto) return ctx.ritratto(i.p);
    if (immagineMostroCb(cb)) return `<img src="${immagineMostroCb(cb)}" alt="">`;
    const iniz = String(i.nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
    return `<span class="ritratto-iniziali">${cb.mostro ? '👹' : esc(iniz)}</span>`;
  }
  // ---- Musica dello scontro (per campagna): file copiati nella cartella dati, link audio diretti, link esterni (YouTube, Spotify…) ----
  const ESTERNI = /youtube\.com|youtu\.be|spotify\.com|soundcloud\.com|deezer\.com|music\.apple\.com|tabletopaudio|bandcamp/i;
  const suono = { audio: null, campagna: null, brano: null };
  const musicaDi = (c) => { c.musica = c.musica || { brani: [], volume: 0.6, ripeti: 'lista' }; return c.musica; };
  function lettore() {
    if (suono.audio) return suono.audio;
    const a = document.createElement('audio');
    a.preload = 'auto';
    a.addEventListener('ended', () => {
      const c = suono.campagna && ctx.campagna(suono.campagna);
      if (!c) return;
      const m = musicaDi(c);
      if (m.ripeti === 'brano') { a.currentTime = 0; a.play().catch(() => {}); return; }
      const suonabili = m.brani.filter((b) => b.tipo !== 'esterno');
      const i = suonabili.findIndex((b) => b.id === suono.brano);
      const prossimo = suonabili[i + 1] || (m.ripeti === 'lista' ? suonabili[0] : null);
      if (prossimo) suona(c, prossimo); else { suono.brano = null; ridisegnaMusica(); }
    });
    a.addEventListener('error', () => { if (suono.brano) ctx.toast('🎵 Impossibile riprodurre il brano: il file non c\'è più o il link non è un file audio', 'errore'); });
    a.addEventListener('play', () => ridisegnaMusica());
    a.addEventListener('pause', () => ridisegnaMusica());
    document.body.appendChild(a);
    suono.audio = a;
    return a;
  }
  function suona(c, b) {
    const a = lettore();
    suono.campagna = c.id;
    suono.brano = b.id;
    clearTimeout(musicaBassa);
    // I file copiati nella cartella dati si salvano per nome: l'indirizzo si ricostruisce su ogni PC
    a.src = ctx.urlMusica ? ctx.urlMusica(b) : b.url;
    a.volume = Math.max(0, Math.min(1, Number(musicaDi(c).volume ?? 0.6)));
    a.play().catch(() => ctx.toast('🎵 Il brano non si avvia: controlla il file o il link', 'errore'));
    ridisegnaMusica();
  }
  // Aggiorna solo il riquadro della musica (senza ridisegnare la pagina)
  function ridisegnaMusica() {
    const box = document.getElementById('box-musica');
    const c = box && ctx.campagna(box.dataset.camp);
    if (c) box.outerHTML = sezioneMusica(c, `data-camp="${c.id}"`);
  }
  function sezioneMusica(c, attr) {
    const m = musicaDi(c);
    const a = suono.audio;
    const mia = suono.campagna === c.id && a && suono.brano;
    const inCorso = mia ? m.brani.find((b) => b.id === suono.brano) : null;
    const suonando = mia && !a.paused;
    const brani = m.brani.map((b) => {
      const attuale = inCorso?.id === b.id;
      const icona = b.tipo === 'esterno' ? '↗' : attuale && suonando ? '🔊' : '▶';
      return `<span class="chip brano${attuale ? ' attuale' : ''}${b.temporaneo ? ' muto' : ''}" title="${esc(b.tipo === 'esterno' ? 'Si apre nel browser: ' + b.url : b.tipo === 'link' ? b.url : b.temporaneo ? 'File valido solo fino alla chiusura (anteprima)' : 'File copiato nella cartella dati')}">
        <button class="btn-mini" data-azione="inc-musica-play" ${attr} data-brano="${b.id}" title="${b.tipo === 'esterno' ? 'Apri nel browser' : 'Suona'}">${icona}</button>${esc(b.nome)}
        <button class="chip-x" data-azione="inc-musica-x" ${attr} data-brano="${b.id}" title="Togli dalla lista">×</button></span>`;
    }).join(' ');
    return `<div class="inc-musica" id="box-musica" data-camp="${c.id}">
      <div class="pf-riga"><button class="btn-mini" data-azione="inc-musica-apri" ${attr} aria-expanded="${!m.chiusa}" title="${m.chiusa ? 'Apri: volume, lista dei brani e aggiunta' : 'Chiudi la casella (la musica continua)'}">${m.chiusa ? '▾' : '▴'}</button><b>🎵 Musica</b>
        ${inCorso ? `<span class="musica-ora">${suonando ? 'In riproduzione' : 'In pausa'}: <b>${esc(inCorso.nome)}</b></span>` : '<span class="muto">ferma</span>'}
        <button class="btn-piccolo" data-azione="inc-musica-prec" ${attr} title="Brano precedente">⏮</button>
        <button class="btn-piccolo" data-azione="inc-musica-pausa" ${attr} title="${suonando ? 'Pausa' : 'Suona'}">${suonando ? '⏸' : '▶'}</button>
        <button class="btn-piccolo" data-azione="inc-musica-succ" ${attr} title="Brano successivo">⏭</button>
        <button class="btn-piccolo" data-azione="inc-musica-stop" ${attr} title="Ferma">⏹</button>
        ${m.chiusa ? '</div></div>' : `<label title="Volume">🔉 <input type="range" min="0" max="1" step="0.05" value="${esc(m.volume ?? 0.6)}" data-musica-volume="${c.id}"></label>
        <label>Ripeti <select data-musica-ripeti="${c.id}">${opz([['lista', 'tutta la lista'], ['brano', 'il brano'], ['no', 'no']], m.ripeti)}</select></label></div>
      <div class="pf-riga">${brani || '<span class="muto">Nessun brano: aggiungi un file audio o un link.</span>'}</div>
      <div class="pf-riga">
        <button class="btn-piccolo" data-azione="inc-musica-file" ${attr}>+ File audio</button>
        <input type="url" class="pf-largo" id="musica-link-${c.id}" placeholder="oppure incolla un link (mp3, YouTube, Spotify…)">
        <button class="btn-piccolo" data-azione="inc-musica-link" ${attr}>+ Link</button>
        <span class="muto pf-mini">I link YouTube e Spotify si aprono nel browser; i file e i link diretti a un file audio suonano qui.</span></div>
    </div>`}`;
  }

  // ---- Volo nel tracker: chi vola (incantesimo, ali, levitazione) e a che altezza è in ogni round ----
  const MODI_VOLO = { volare: ['🪽', 'Volare'], ali: ['🦅', 'Ali'], levitazione: ['🎈', 'Levitazione'], altro: ['☁️', 'In volo'] };
  const roundCorrente = (inc) => (inc.fase === 'sorpresa' ? 0 : n(inc.round));
  const fmtM = (v) => `${String(Math.round(n(v) * 10) / 10).replace('.', ',')} m`;
  // Altezza a inizio round precedente (per mostrare se sale o scende)
  function variazioneVolo(cb, inc) {
    const v = cb.volo;
    if (!v) return null;
    const r = roundCorrente(inc);
    const prima = Object.keys(v.storia || {}).map(Number).filter((k) => k < r).sort((a, b) => b - a)[0];
    if (prima === undefined) return null;
    const d = n(v.altezza) - n(v.storia[prima]);
    return { d, round: prima };
  }
  function registraAltezza(inc, cb) {
    const v = cb.volo;
    if (!v) return;
    v.altezza = Math.max(0, Math.round(n(v.altezza) * 10) / 10);
    v.storia = v.storia || {};
    v.storia[roundCorrente(inc)] = v.altezza;
    if (!inc.fase) return;
    // Nel registro una sola riga per partecipante e round (l'ultima altezza)
    const testo = `${MODI_VOLO[v.modo]?.[0] || '🪽'} ${nomeCb(cb)} è a ${fmtM(v.altezza)} di altezza`;
    const prefisso = `${nomeCb(cb)} è a `;
    const stessa = (inc.registro || []).find((x) => x.round === roundCorrente(inc) && x.testo.slice(x.testo.indexOf(' ') + 1).startsWith(prefisso));
    if (stessa) stessa.testo = testo;
    else annota(inc, testo);
  }
  function chipVolo(cb, inc, grande = false) {
    const v = cb.volo;
    if (!v) return '';
    const [ic, nome] = MODI_VOLO[v.modo] || MODI_VOLO.altro;
    const varr = variazioneVolo(cb, inc);
    const freccia = varr && varr.d ? ` <small class="volo-delta">${varr.d > 0 ? '▲' : '▼'} ${fmtM(Math.abs(varr.d))}</small>` : '';
    return `<span class="chip chip-volo${grande ? ' grande' : ''}" title="${esc(nome)}: altezza in questo round${varr ? ` (round ${varr.round || 'di sorpresa'}: ${fmtM(v.storia[varr.round])})` : ''}">${ic} ${esc(nome)} · <b>${fmtM(v.altezza)}</b>${freccia}</span>`;
  }
  function voloTracker(cb, inc, attr) {
    const v = cb.volo;
    if (!v) {
      return `<div class="comb-volo"><select class="inc-volo-sel" aria-label="Tipo di volo">${Object.entries(MODI_VOLO).map(([k, [ic, nome]]) => `<option value="${k}">${ic} ${k === 'volare' ? 'Volare (incantesimo)' : k === 'ali' ? 'Vola con le ali' : nome}</option>`).join('')}</select>
        <button class="btn-piccolo" data-azione="inc-volo" ${attr} data-cb="${cb.id}" title="Segna che sta volando: l'altezza appare anche sullo schermo dei giocatori">In volo</button></div>`;
    }
    const varr = variazioneVolo(cb, inc);
    return `<div class="comb-volo in-volo">${chipVolo(cb, inc)}
      <button class="btn-mini" data-azione="inc-altezza" ${attr} data-cb="${cb.id}" data-d="-1.5" title="Scende di 1,5 m">▼</button>
      <label>Altezza <input type="number" step="1.5" min="0" class="mini" value="${esc(v.altezza)}" data-inc="combattenti#${cb.id}|volo|altezza" ${attr} data-tipo="numero"> m</label>
      <button class="btn-mini" data-azione="inc-altezza" ${attr} data-cb="${cb.id}" data-d="1.5" title="Sale di 1,5 m">▲</button>
      ${varr ? `<small class="muto">round ${varr.round || 'sorpresa'}: ${fmtM(v.storia[varr.round])}</small>` : ''}
      ${v.modo === 'levitazione' ? '<small class="muto" title="Levitazione: solo su e giù, fino a 6 m per round con un\'azione di movimento">solo su/giù, 6 m/round</small>' : ''}
      <button class="btn-piccolo" data-azione="inc-atterra" ${attr} data-cb="${cb.id}" title="Torna a terra">Atterra</button></div>`;
  }

  // ---- Schermo dei giocatori: dati già filtrati (nascosti, sconosciuti, niente numeri dei PF) e disegno ----
  // datiSchermo serve sia alla finestra locale (con immagini) sia ai telefoni dei giocatori (sessione dal vivo, senza immagini).
  // Meteo sullo schermo dei giocatori (solo grafica, src/grafica.css)
  const METEO = [['', 'Nessuno'], ['pioggia', '🌧 Pioggia'], ['neve', '❄ Neve'], ['nebbia', '🌫 Nebbia'], ['cenere', '🔥 Cenere'], ['tempesta', '⛈ Tempesta']];
  // Condizioni che si vedono sul ritratto dello schermo dei giocatori
  const CONDIZIONI_RITRATTO = [[/^pron/, 'prono'], [/^invisibil/, 'invisibile'], [/^avvelenat/, 'avvelenato'], [/^(paralizzat|pietrificat|trattenut|bloccat)/, 'paralizzato'],
    [/^(spaventat|terrorizzat|scoss|in preda al panico|panico)/, 'spaventato'], [/^(accecat)/, 'accecato']];
  const classiCondizioni = (x) => [...new Set((x.condizioni || []).map((k) => CONDIZIONI_RITRATTO.find(([re]) => re.test(norm(String(k.nome || ''))))?.[1]).filter(Boolean))]
    .map((k) => ` gr-c-${k}`).join('');
  // figura = (immagine) => sigla: ai telefoni i ritratti viaggiano a parte, una volta sola; qui resta la sigla
  function datiSchermo(c, { immagini = true, figura = null } = {}) {
    const fig = (cb, i) => { const img = figura && !cb.ignoto ? figuraCb(cb, i) : ''; return img ? { fig: figura(img) } : {}; };
    const inc = incontroDi(c);
    allineaLivNeg(inc);
    const mappa = scena_.perSchermo(c, { immagini, figura }); // la scena del master prende il posto delle immagini di scena
    const sceneViste = mappa ? [] : sceneSchermo(inc);
    const visibile = (cb) => cb && !cb.nascosto;
    const nomeVisto = (cb, i) => (cb.ignoto ? 'Creatura misteriosa' : i.nome);
    const ordine = ordineTurno(inc).filter(visibile);
    const attivoTutto = inc.combattenti.find((x) => x.id === inc.attivo);
    const attivo = visibile(attivoTutto) ? attivoTutto : null;
    const iA = attivo ? ordine.indexOf(attivo) : -1;
    const prossimo = attivo ? prossimi(inc, 1, ordine)[0] || null : null;
    // Chi è fuori combattimento scende in fondo, compresso
    const giu = (cb) => fuoriGioco(cb, inc);
    const carte = [...inc.combattenti.filter((cb) => visibile(cb) && !giu(cb)), ...inc.combattenti.filter((cb) => visibile(cb) && giu(cb))].map((cb) => {
      const i = info(cb);
      const r = i.pfMax > 0 ? i.pf / i.pfMax : null;
      const vita = i.pfMax > 0 && !inc.vitaNascosta && !vitaNascostaDi(cb) ? {
        perc: i.pf <= 0 ? 100 : Math.max(3, Math.min(100, Math.round(r * 100))), colore: i.pf <= 0 ? 'nera' : r > 0.5 ? 'verde' : r > 0.25 ? 'gialla' : 'rossa',
        titolo: salute(i), temp: pfTempDi(cb, i) > 0, ps: i.psMax > 0 ? Math.max(0, Math.min(100, Math.round((i.ps / i.psMax) * 100))) : null,
      } : null;
      const ignoto = !!cb.ignoto;
      return {
        id: cb.id, pgId: cb.pgId || '', parte: ignoto || parteDi(cb) === 'mostro' ? 'nemico' : 'alleato', iniz: cb.iniz === '' || cb.iniz == null ? '' : String(cb.iniz), nome: nomeVisto(cb, i),
        badge: i.pg ? i.tipo : ignoto ? '?' : cb.mostro ? 'Mostro' : 'PNG', badgePg: i.pg && i.tipo === 'PG',
        ...fig(cb, i), img: immagini && !ignoto ? immagineCb(cb, i) : '', iniziali: ignoto ? '❓' : cb.mostro ? '👹' : String(i.nome || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join(''),
        attivo: cb.id === inc.attivo, aTerra: !!statoPf(i, cb, inc), sconfitto: giu(cb), stato: giu(cb) ? statoPf(i, cb, inc) : '', sorpreso: inc.fase === 'sorpresa' && cb.consapevole === false, impreparato: impreparato(inc, cb), attesa: !!cb.ritardo, remoto: !!(cb.pgId && (inc.collegati || []).includes(cb.pgId)),
        // Starfinder: morente, privo di sensi o morto si vede anche sullo schermo dei giocatori
        condizioni: [...(inc.sistema === 'sf' && statoPf(i, cb, inc) ? [{ nome: statoPf(i, cb, inc) }] : []), ...(cb.condizioni || [])].map((x) => ({ nome: String(x.nome), durata: x.durata === '' || x.durata == null ? '' : String(x.durata),
          titolo: cosaComporta(inc.sistema, x.nome) })),
        effetti: (inc.effetti || []).filter((ef) => ef.bersagli.includes(cb.id)).map((ef) => ({ nome: String(ef.nome), rimanenti: ef.rimanenti === '' || ef.rimanenti == null ? '' : String(ef.rimanenti) })),
        voloHtml: immagini && cb.volo ? chipVolo(cb, inc, true) : '', vita,
        conc: concentrazioniDi(inc, cb).map((x) => String(x.nome)).slice(0, 2), // aura di concentrazione sul ritratto
      };
    });
    const azioni = attivo ? azioniDi(inc).filter(([k]) => inc.fase !== 'sorpresa' || k !== 'movimento')
      .map(([k, nome]) => [inc.fase === 'sorpresa' && k === 'standard' ? 'Standard o movimento' : nome, !!(attivo.azioni || {})[k]]) : [];
    return {
      campagna: String(c.nome || ''), fase: inc.fase || '', round: Number(inc.round) || 0,
      attivo: attivo ? { id: attivo.id, pgId: attivo.pgId || '', nome: nomeVisto(attivo, info(attivo)), ...fig(attivo, info(attivo)), img: immagini && !attivo.ignoto ? immagineCb(attivo, info(attivo)) : '',
        iniziali: carte.find((x) => x.id === attivo.id)?.iniziali || '?', azioni } : null,
      prossimo: prossimo && prossimo !== attivo ? nomeVisto(prossimo, info(prossimo)) : '',
      ...(mappa ? { mappa } : {}),
      scena: immagini ? sceneViste[0]?.img || '' : '',
      scenaNome: String(sceneViste[0]?.nome || ''), // la didascalia viaggia anche verso i telefoni (l'immagine va a parte)
      scene: immagini ? sceneViste.map((x) => ({ img: x.img, nome: String(x.nome || ''), pedine: pedineScena(inc, x) })) : [],
      pedine: sceneViste[0] ? pedineScena(inc, sceneViste[0]) : [], // anche verso i telefoni (solo posizioni e tag)
      sfondo: immagini ? sfondoDi(inc) : '',
      messaggio: String(inc.messaggio || ''),
      tiri: inc.tiriPubblici ? (inc.tiriSchermo || []).slice(0, 5) : [],
      azioni: (inc.azioniSchermo || []).slice(0, 3).map((x) => String(x.testo || '').slice(0, 300)),
      dueColonne: !!inc.dueColonne, // come nel tracker del master (tasto «▥ Due colonne»)
      meteo: METEO.some(([k]) => k === inc.meteo) ? inc.meteo : '', // effetto sopra la scena (pioggia, neve…)
      // Riepilogo animato di fine scontro (per un minuto dopo la chiusura)
      vittoria: c.vittoria && Date.now() - n(c.vittoria.quando) < 60000 ? c.vittoria : null,
      carte,
    };
  }
  // Disegno dello schermo. fidato = dati prodotti da questa finestra (immagini e HTML del volo ammessi);
  // dai telefoni dei giocatori arrivano dalla sessione dal vivo e si usano solo come testo.
  let turnoAnnunciato = null;
  let scenaVista = null;
  let vittoriaVista = null; // ultimo riepilogo di fine scontro mostrato // scena mostrata l’ultima volta (per la dissolvenza)
  function renderSchermo(s, { fidato = true, scena = '', sfondo = '', mioPg = '', figure = {} } = {}) {
    if (!s) return '<div class="schermo"><p class="vuoto">In attesa del master…</p></div>';
    const sceneVere = fidato ? (Array.isArray(s.scene) ? s.scene : []).filter((x) => x && RE_IMMAGINE.test(String(x.img || ''))) : [];
    const imgScena = fidato ? sceneVere[0]?.img || (s.scena && RE_IMMAGINE.test(s.scena) ? s.scena : '') : scena && RE_IMMAGINE.test(scena) ? scena : '';
    const didascalia = (t) => (t ? `<figcaption>${esc(t)}</figcaption>` : '');
    // Immagine con le pedine sopra (posizioni da 0 a 1, come sulla mappa del master)
    const conPedine = (img, alt, pedine) => (Array.isArray(pedine) && pedine.length ? `<span class="sch-mappa"><img src="${img}" alt="${alt}">${pedine.map((p) => `<span class="sch-pedina sch-pedina-${['pg', 'png', 'mostro'].includes(p.tipo) ? p.tipo : 'mostro'}${p.turno ? ' turno' : ''}${p.terra ? ' terra' : ''}" style="left:${Number(p.x) * 100}%;top:${Number(p.y) * 100}%" title="${esc(p.nome || '')}">${esc(String(p.tag || '?').slice(0, 4))}</span>`).join('')}</span>` : `<img src="${img}" alt="${alt}">`);
    const imgSfondo = fidato ? (s.sfondo && RE_IMMAGINE.test(s.sfondo) ? s.sfondo : '') : sfondo && RE_IMMAGINE.test(sfondo) ? sfondo : '';
    const figuraDi = (x) => (!fidato && typeof x.fig === 'string' && Object.hasOwn(figure, x.fig) && RE_IMMAGINE.test(String(figure[x.fig])) ? figure[x.fig] : '');
    const ritratto = (x) => (fidato && x.img ? x.img : figuraDi(x) ? `<img src="${figuraDi(x)}" alt="">` : `<span class="ritratto-iniziali">${esc(x.iniziali || '?')}</span>`);
    const carte = (s.carte || []).map((x) => (x.sconfitto === true ? `<div class="sch-carta sch-sconfitta${x.attivo ? ' attivo' : ''}" data-gr-ordine="${esc(String(x.id || x.nome))}">
        <div class="sch-iniz">${x.iniz === '' ? '—' : esc(x.iniz)}</div>
        <span class="ritratto sch-img gr-ritratto-morto">${ritratto(x)}</span><div class="sch-nome"><span class="sch-nome-testo">${esc(x.nome)}</span> <span class="muto">${esc(x.stato || 'fuori combattimento')}</span></div>
      </div>` : `<div class="sch-carta${x.attivo ? ' attivo' : ''}${x.attesa ? ' in-attesa' : ''}${x.aTerra ? ' a-terra' : ''}${x.sorpreso ? ' sorpreso' : ''}${mioPg && x.pgId === mioPg ? ' mio' : ''}${classiCondizioni(x)}${Array.isArray(x.conc) && x.conc.length ? ' gr-conc' : ''}${x.vita && ['gialla', 'rossa'].includes(x.vita.colore) ? ` gr-led gr-led-${x.vita.colore}" style="--gr-led-da:-${Date.now() % (x.vita.colore === 'rossa' ? 1400 : 2600)}ms` : ''}" data-gr-ordine="${esc(String(x.id || x.nome))}"${x.vita && Number.isFinite(Number(x.vita.perc)) ? ` data-gr-id="${esc(String(x.id || x.nome))}" data-gr-pf="${Number(x.vita.colore === 'nera' ? 0 : x.vita.perc)}" data-gr-num="0"` : ''}>
        <div class="sch-iniz">${x.iniz === '' ? '—' : esc(x.iniz)}</div>
        <span class="ritratto sch-img"${Array.isArray(x.conc) && x.conc.length ? ` title="In concentrazione: ${esc(x.conc.join(', '))}"` : ''}>${ritratto(x)}</span>
        <div class="sch-nome"><span class="sch-nome-testo">${esc(x.nome)}</span> <span class="badge ${x.pgId ? (x.badgePg ? 'badge-pg' : '') : 'badge-mostro'}">${esc(x.badge)}</span>${x.remoto ? '<span class="badge-remoto" title="Collegato dal vivo">📡</span>' : ''}
          ${x.sorpreso ? '<span class="badge badge-sorpreso">sorpreso</span>' : ''}${x.impreparato ? '<span class="badge badge-impreparato">impreparato</span>' : ''}${x.attesa ? '<span class="badge badge-attesa">⏸ in attesa</span>' : ''}</div>
        <div class="sch-col-vita">${x.vita ? `${x.vita.ps != null ? `<div class="sch-vita sch-vita-ps" title="Stamina"><span style="width:${Number(x.vita.ps) || 0}%"></span></div>` : ''}<div class="sch-vita sch-vita-${['verde', 'gialla', 'rossa', 'nera'].includes(x.vita.colore) ? x.vita.colore : 'verde'}" title="${esc(x.vita.titolo)}"><span style="width:${Number(x.vita.perc) || 0}%"></span></div>${x.vita.temp ? '<div class="sch-vita-scudo" title="Ha PF temporanei">🛡 PF temporanei</div>' : ''}` : ''}</div>
        <div class="sch-col-stato sch-chips">${fidato && x.voloHtml ? `<span class="sch-volo">${x.voloHtml}</span>` : ''}${(x.condizioni || []).map((k) => `<span class="chip sch-cond" title="${esc(k.titolo)}">${esc(k.nome)}${k.durata ? ` <b>${esc(k.durata)} r</b>` : ''}</span>`).join('')}${(x.effetti || []).map((ef) => `<span class="chip chip-effetto">✨ ${esc(ef.nome)}${ef.rimanenti ? ` <b>${esc(ef.rimanenti)} r</b>` : ''}</span>`).join('')}</div>
      </div>`)).join('');
    const a = s.attivo;
    const tiri = (s.tiri || []).length ? `<aside class="sch-tiri"><h3>🎲 Tiri</h3>${s.tiri.map((t) => `<div class="sch-tiro${Number(t.nat) === 20 ? ' nat20' : Number(t.nat) === 1 ? ' nat1' : ''}"><span>${esc(t.etichetta || t.espr)}</span><b>${esc(t.totale)}</b></div>`).join('')}</aside>` : '';
    // Fuori dallo scontro: modalità scena (immagine a tutto schermo) o attesa
    const inScontro = !!s.fase;
    const mappa = s.mappa && typeof s.mappa === 'object' ? s.mappa : null; // scena del master (src/scena.js)
    const scenaGrande = mappa?.foglio === true || (!inScontro && (imgScena || mappa)); // un foglio da leggere prende tutto lo schermo
    // Annuncio del turno: solo quando cambia (e non alla prima apertura)
    const chiave = inScontro && a ? `${s.round}:${a.id}` : null;
    if (chiave && turnoAnnunciato !== null && chiave !== turnoAnnunciato) {
      const mio = mioPg && a.pgId === mioPg;
      setTimeout(() => annunciaTurno(mio ? 'È il tuo turno!' : `Tocca a ${a.nome}`, mio || !mioPg), 0);
    }
    turnoAnnunciato = chiave ?? turnoAnnunciato ?? '';
    if (s.vittoria && s.vittoria.quando !== vittoriaVista) { const v = s.vittoria; if (vittoriaVista !== null) setTimeout(() => globalThis.Grafica?.vittoria(v), 0); vittoriaVista = v.quando; }
    if (vittoriaVista === null) vittoriaVista = s.vittoria?.quando ?? '';
    // Cambio di scena: dissolvenza (non alla prima apertura)
    const chiaveScena = mappa ? `${String((fidato ? mappa.img : scena) || '').length}:${JSON.stringify(mappa.zona || '')}` : sceneVere.map((x) => x.img.length + ':' + x.img.slice(-24)).join('|') || (imgScena ? imgScena.length + ':' + imgScena.slice(-24) : '');
    const dissolvi = scenaVista !== null && chiaveScena && chiaveScena !== scenaVista;
    scenaVista = chiaveScena;
    const pgATerra = inScontro && (s.carte || []).some((x) => x.pgId && (x.aTerra || x.sconfitto === true));
    setTimeout(() => document.querySelector('.sch-carta.attivo')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    return `<div class="schermo tabellone${scenaGrande ? ' modo-scena' : ''}${imgSfondo ? ' con-sfondo' : ''}${pgATerra ? ' pg-a-terra' : ''}${dissolvi ? ' gr-dissolvi' : ''}" style="--sch-scala:${scalaSchermo()}${imgSfondo ? `;--sfondo:url('${imgSfondo}')` : ''}">
      <header class="sch-testa">
        <div class="sch-round">${s.fase === 'sorpresa' ? 'Round di sorpresa' : inScontro ? `Round ${s.round}` : scenaGrande ? esc(s.campagna) : 'In attesa dello scontro'}</div>
        ${inScontro && a ? `<div class="sch-turno"><span class="ritratto sch-img-grande">${ritratto(a)}</span>
          <div><div class="muto">Tocca a</div><div class="sch-turno-nome">${esc(a.nome)}</div>
          ${s.prossimo ? `<div class="muto">poi ${esc(s.prossimo)}</div>` : ''}
          <div class="sch-azioni">${(a.azioni || []).map(([nome, usata]) => `<span class="sch-azione${usata ? ' usata' : ''}">${esc(nome)}</span>`).join('')}</div></div></div>` : ''}
        ${scenaGrande ? '' : `<div class="muto sch-camp">${esc(s.campagna)}</div>`}
        <div class="sch-scala">${cursoreTurno()}<button class="btn-mini" data-azione="sch-scala" data-d="-1" title="Testo più piccolo">A−</button><button class="btn-mini" data-azione="sch-scala" data-d="1" title="Testo più grande">A+</button></div>
      </header>
      ${METEO.some(([k]) => k && k === s.meteo) ? `<div class="gr-meteo gr-meteo-${s.meteo}" aria-hidden="true"><i></i><i></i><i></i></div>` : ''}
      ${s.messaggio ? `<div class="sch-messaggio">📢 ${esc(s.messaggio)}</div>` : ''}
      ${inScontro && (s.azioni || []).length ? `<div class="sch-ultime-azioni">${s.azioni.map((t, k) => `<div class="sch-ultima${k ? '' : ' recente'}">${esc(t)}</div>`).join('')}</div>` : ''}
      ${mappa ? scena_.disegnaSchermo(mappa, { fidato, img: scena, grande: scenaGrande, figuraDi }) : sceneVere.length > 1 ? `<div class="sch-scena sch-scene-griglia${scenaGrande ? ' grande' : ''}" style="--n-scene:${Math.min(sceneVere.length, 4)}">${sceneVere.map((x) => `<figure>${conPedine(x.img, esc(x.nome || 'Scena'), x.pedine)}${didascalia(x.nome)}</figure>`).join('')}</div>`
        : imgScena ? `<div class="sch-scena${scenaGrande ? ' grande' : ''}"><figure>${conPedine(imgScena, esc((fidato ? sceneVere[0]?.nome : s.scenaNome) || 'Scena'), fidato ? sceneVere[0]?.pedine || s.pedine : s.pedine)}${didascalia(fidato ? sceneVere[0]?.nome : s.scenaNome)}</figure></div>` : ''}
      ${scenaGrande ? '' : `<div class="sch-corpo-lista"><div class="sch-lista${s.dueColonne === true && (s.carte || []).length > 1 ? ' due-colonne' : ''}">${carte ? '<div class="sch-intest" aria-hidden="true"><span>Iniz</span><span></span><span>Nome</span><span>Salute</span><span>Stato</span></div>' : ''}${carte || '<p class="vuoto">Nessuno in combattimento.</p>'}</div>${tiri}</div>`}
    </div>`;
  }
  // Grandezza del testo dello schermo (per la TV): resta in questo dispositivo
  function scalaSchermo() { try { return Math.min(2, Math.max(0.7, Number(localStorage.getItem('schermo-scala')) || 1)); } catch { return 1; } }
  // Volume del suono di cambio turno, da 0 (muto) a 100: resta in questo dispositivo (la finestra dei giocatori sullo stesso PC usa lo stesso)
  function volumeTurno() { try { const v = localStorage.getItem('schermo-volume'); return v == null || v === '' || !Number.isFinite(Number(v)) ? 50 : Math.min(100, Math.max(0, Number(v))); } catch { return 50; } }
  const guadagnoTurno = (v) => Math.min(0.95, 0.25 * (v / 50) ** 2); // a metà corsa il suono di sempre, al massimo quasi quattro volte più forte
  const cursoreTurno = () => { const v = volumeTurno(); return `<label class="cursore-turno" title="Volume del suono di cambio turno, su questo dispositivo (tutto a sinistra: muto)">🔔 <span class="cursore-turno-et">Suono del turno</span> <input type="range" min="0" max="100" step="5" value="${v}" data-volume-turno aria-label="Volume del suono di cambio turno"></label><button class="btn-mini" data-azione="sch-suono-prova" title="Fa sentire il suono di cambio turno">Prova</button>`; };
  // Musica più bassa mentre suona il cambio turno, poi torna com'era. Il suono parte di solito dalla finestra dei giocatori:
  // la finestra del master, dove sta la musica, lo sa dalla memoria comune (evento «storage», in app.js)
  let musicaBassa = null;
  function abbassaMusica() {
    window.Forge?.abbassa?.();
    const a = suono.audio;
    if (!a || a.paused || !suono.brano) return;
    clearTimeout(musicaBassa);
    const pieno = () => { const c = ctx.campagna(suono.campagna); return c ? Math.max(0, Math.min(1, Number(musicaDi(c).volume ?? 0.6))) : a.volume; };
    a.volume = pieno() * 0.25;
    const sali = (k) => { a.volume = pieno() * k; musicaBassa = k < 1 ? setTimeout(sali, 80, Math.min(1, k + 0.15)) : null; };
    musicaBassa = setTimeout(sali, 900, 0.4);
  }
  function suonoTurno() {
    const forza = guadagnoTurno(volumeTurno());
    if (!forza) return;
    abbassaMusica();
    try { localStorage.setItem('schermo-suono', String(Date.now())); } catch { /* niente */ }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ac = new Ctx();
      ac.resume?.();
      [[660, 0], [880, 0.16]].forEach(([f, t]) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(forza, ac.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.35);
        o.connect(g).connect(ac.destination);
        o.start(ac.currentTime + t);
        o.stop(ac.currentTime + t + 0.4);
      });
      setTimeout(() => ac.close(), 1000);
    } catch { /* audio non disponibile */ }
  }
  // «Tocca a…» a tutto schermo per qualche secondo, con un breve suono
  function annunciaTurno(testo, suona) {
    document.getElementById('sch-annuncio')?.remove();
    const el = document.createElement('div');
    el.id = 'sch-annuncio';
    el.textContent = testo;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
    if (suona) suonoTurno();
  }
  function vistaSchermo(c) {
    if (!c) return '<p class="vuoto">Campagna non trovata.</p>';
    return renderSchermo(datiSchermo(c));
  }
  // Tiri pubblici: se nello scontro di una campagna è attivo «tiri sullo schermo», il tiro appena fatto va sullo schermo
  function tiroSulloSchermo(campagne, tiro) {
    const c = campagne.find((x) => x.incontro?.tiriPubblici && x.incontro.fase);
    if (!c || !tiro) return;
    const inc = c.incontro;
    inc.tiriSchermo = [{ etichetta: String(tiro.etichetta || '').slice(0, 80), espr: String(tiro.espr || ''), totale: String(tiro.totale), ...(globalThis.Grafica?.naturale(tiro) ? { nat: globalThis.Grafica.naturale(tiro) } : {}) }, ...(inc.tiriSchermo || [])].slice(0, 5);
  }
  // PNG pronti di Pathfinder 1 (src/png-pronti.js): stesse righe del bestiario, riconosciute dalla chiave «png:pagina»
  const nomeRiga = (m) => m.chiave || m[0];
  const prontoDi = (cb) => (cb.pgId && !cb.compagnoId && PP ? PP.rigaDi(ctx.personaggio(cb.pgId)) : null);
  // Compagno di un PG (animale, famiglio, eidolon): i numeri della scheda del padrone nella forma dei mostri, così attacchi,
  // tiri salvezza, bersaglio e condizioni funzionano come per loro
  function statCompagno(cb) {
    const p = ctx.padroneDi?.(cb.compagnoId);
    if (!p) return null;
    const d = dati(p), x = d.compagni.find((y) => y.id === cb.compagnoId), s = calcolaCompagno(d, calcola(p, ctx.regDi(p)), x);
    if (!s.L) return null;
    const testo = (l) => l.map((a) => `${a.quanti > 1 ? `${a.quanti} ` : ''}${a.nome.replace(/[,;()]/g, ' ')}${a.secondo ? ' (2°)'.replace(/[()]/g, '') : ''} ${segno(a.colpo)} (${[`${a.danni || '—'}${a.critico ? `/${a.critico}` : ''}`, a.nota.replace(/[()]/g, '')].filter(Boolean).join(' più ')})`).join(', ');
    const m = [x.nome || x.specie || '', '', '', TIPI_COMPAGNO.find((t) => t[0] === x.tipo)?.[1] || 'Compagno', s.taglia, '', s.iniz, s.abilita?.find((a) => a.nome === 'Percezione')?.tot ?? '', s.ca, s.contatto, s.sorpresa, s.pf, '',
      [s.ts.tempra, s.ts.riflessi, s.ts.volonta], '', s.vel, testo(s.attacchi.filter((a) => !a.distanza)), testo(s.attacchi.filter((a) => a.distanza)), ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k) => s.car[k]), s.bab, s.bmc, s.dmc, ''];
    m.compagno = true;
    return m;
  }
  const statDi = (cb) => (cb.compagnoId ? statCompagno(cb) : cb.mostro ? mostroDi(cb.mostro, cb.sistema) : prontoDi(cb));
  // PNG pronti schierati come nemici: anche loro danno PE
  const pngNemico = (cb) => (parteDi(cb) === 'mostro' && prontoDi(cb)) || null;
  // ---- Mostri del bestiario (dati in src/pf1-mostri.js) ----
  // Più i mostri ufficiali non ancora tradotti su Golarion Insider (src/pf1-mostri-extra.js, da d20pfsrd)
  const MOSTRI = [...(window.PF1_MOSTRI || []), ...(window.PF1_MOSTRI_EXTRA || [])];
  // Bestiario per regolamento: mostri PF1 o alieni di Starfinder (src/sf-alieni.js, stesso schema)
  const bestiario = (sistema) => (sistema === 'sf' ? window.SF_ALIENI || [] : sistema === 'dnd' ? window.DND_MOSTRI || [] : MOSTRI);
  // D&D: i nomi cambiati nel bestiario si ritrovano con gli alias (scontri salvati prima)
  const mostroDi = (nome, sistema) => (PP?.eChiave(nome) ? PP.rigaChiave(nome) : null) || bestiario(sistema).find((m) => norm(m[0]) === norm(nome || ''))
    || (sistema === 'dnd' ? bestiario(sistema).find((m) => m[0] === window.DND_MOSTRI_ALIAS?.get(String(nome || '').trim().toLowerCase())) : null)
    || ((sistema || 'pf1') === 'pf1' ? mostroPersonalizzato(nome) : null) || null;
  const sistemaDi = (c) => ({ pf1: 'pf1', sf: 'sf', dnd: 'dnd' }[ctx.regDi({ campagnaId: c.id }).scheda] || '');
  // Dove la scheda tiene gli effetti dello scontro: bonus attivabili (PF1, Starfinder) o elenco a parte (D&D, Pathfinder 2)
  function bonusDi(p) {
    const sc = ctx.regDi(p).scheda;
    if (sc === 'pf1') return dati(p).bonus;
    if (sc === 'sf' && ctx.sf) return ctx.sf().bonusDi(p);
    if (sc === 'dnd' && ctx.dnd && p.dnd) return ctx.dnd().bonusDi(p);
    return null;
  }
  function togliBonus(p, id) {
    const l = p ? bonusDi(p) : null;
    if (!l) return;
    const i = l.findIndex((b) => b.id === id);
    if (i >= 0) l.splice(i, 1);
  }
  const CONDIZIONI_DND = ['Accecato', 'Afferrato', 'Affascinato', 'Assordato', 'Avvelenato', 'Incapacitato', 'Invisibile', 'Paralizzato', 'Pietrificato', 'Privo di sensi', 'Prono', 'Spaventato', 'Stordito', 'Trattenuto', 'Indebolimento'];
  // D&D nel tracker: CA, PF temporanei, i sei tiri salvezza, armi (Maiusc/Ctrl per vantaggio/svantaggio) e tiri contro la morte
  // Starfinder: condizioni in src/sf-condizioni.js. «Sanguinante 1d6» → la voce Sanguinante, con i danni scritti nel nome
  const CONDIZIONI_SF = window.SF_CONDIZIONI || [];
  const RE_DANNO_COND = /\s+(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)$/i;
  const condSf = (nome) => CONDIZIONI_SF.find((x) => norm(x.nome) === norm(String(nome).replace(RE_DANNO_COND, '').trim()));
  const condizioniDi = (sistema) => (sistema === 'dnd' ? CONDIZIONI_DND : sistema === 'sf' ? CONDIZIONI_SF.map((x) => x.nome) : CONDIZIONI);
  const cosaComporta = (sistema, nome) => (sistema === 'sf' ? condSf(nome)?.testo || '' : sistema === 'pf1' ? EFFETTI_CONDIZIONI[norm(String(nome).replace(/\s+\d+$/, ''))] || '' : window.CondizioniMostri.testo(sistema, nome));
  // Quanto le condizioni cambiano i numeri di chi non ha la scheda (src/condizioni-mostri.js); extra = altre condizioni da contare
  const CMo = window.CondizioniMostri;
  const MD = window.MostriDnd; // D&D: capacità dei mostri (src/mostri-dnd.js)
  const variazioni = (inc, cb, extra = []) => CMo.calcola(inc.sistema || cb.sistema, [...(cb.condizioni || []), ...extra], statDi(cb), effettiSu(inc, cb));
  // Incantesimi ed effetti a durata che lo hanno tra i bersagli, con i numeri che cambiano (src/effetti-scontro.js)
  const ES = window.EffettiScontro;
  const effettiSu = (inc, cb) => (inc.effetti || []).filter((ef) => ef.bersagli.includes(cb.id)).map((ef) => ({ nome: ef.nome, voci: vociEffetto(inc, ef, cb) }));
  // Da che parte sta: PG e compagni da una parte, mostri del bestiario e personaggi di tipo «Mostro» dall'altra.
  // I PNG li sceglie il master (🤝 alleato / ⚔ nemico, cb.parte): finché non lo fa sono alleati dei PG
  const ePng = (cb) => !!cb.pgId && !cb.compagnoId && !['PG', 'Mostro'].includes(ctx.personaggio(cb.pgId)?.tipo);
  // Barra della vita sullo schermo dei giocatori: di base nascosta per i nemici, visibile per PG, compagni e PNG alleati;
  // il master la cambia combattente per combattente (cb.vitaNascosta true/false)
  const vitaNascostaDi = (cb) => (typeof cb.vitaNascosta === 'boolean' ? cb.vitaNascosta : parteDi(cb) === 'mostro');
  const parteDi = (cb) => {
    if (cb.compagnoId) return 'pg';
    if (!cb.pgId) return 'mostro';
    const tipo = ctx.personaggio(cb.pgId)?.tipo;
    if (tipo === 'PG') return 'pg';
    if (tipo === 'Mostro') return 'mostro';
    return cb.parte === 'mostro' ? 'mostro' : 'pg';
  };
  // I numeri scritti dal master (ef.numeri) valgono al posto di quelli automatici
  function vociEffetto(inc, ef, cb) {
    if (String(ef.numeri || '').trim()) return ES.leggi(ef.numeri, inc.sistema).voci;
    const lanc = inc.combattenti.find((x) => x.id === ef.lanciatoreId);
    const [a, b] = [lanc ? parteDi(lanc) : '', cb ? parteDi(cb) : ''];
    // Livello dell'incantatore di chi lancia, dalla sua scheda di Pathfinder 1 (Favore Divino, Scudo della Fede… crescono con il livello)
    const pl = inc.sistema === 'pf1' && lanc?.pgId ? ctx.personaggio(lanc.pgId) : null;
    const li = pl?.pf1 ? Math.max(0, ...calcola(pl, ctx.regDi(pl)).incantatori.map((x) => n(x.cl))) : 0;
    return ES.voci(inc.sistema, ef.nome, { preset: PRESET_BONUS, avverso: !!a && !!b && a !== b, li });
  }
  // Mostri uguali: stesso nome del bestiario (o della scheda della campagna) e stesso modificatore, anche se aggiunti in momenti diversi
  function specieDi(cb) {
    if (cb.pgId || cb.compagnoId) return '';
    const senzaNumero = (t) => norm(String(t || '').trim().replace(/\s+\d+$/, ''));
    return senzaNumero((cb.schedaMostro && ctx.personaggio?.(cb.schedaMostro)?.nome) || cb.mostro || cb.nome);
  }
  // «stessa iniziativa» tolta a mano quando si aggiungono: ognuno tira per sé
  const inizDaSolo = (cb) => cb.inizGruppo === false || (!!cb.gruppo && !cb.inizGruppo);
  const stessaIniz = (a, b) => !inizDaSolo(a) && !inizDaSolo(b)
    && ((!!a.gruppo && a.gruppo === b.gruppo) || (!!specieDi(a) && specieDi(a) === specieDi(b) && info(a).modIniz === info(b).modIniz));
  // Iniziativa: modificatore e, in D&D, vantaggio o svantaggio
  function tiraIniz(inc, cb, i) {
    // Mostri uguali, un tiro solo: se uno l'ha già, è la sua
    const compagno = inc.combattenti.find((x) => x !== cb && x.iniz !== '' && x.iniz != null && stessaIniz(cb, x));
    if (compagno) return n(compagno.iniz);
    const v = i.scheda ? null : variazioni(inc, cb);
    if (i.scheda === 'vsb' || inc.dadoIniz) return Dadi.tira(inc.dadoIniz || '1d10').totale + i.modIniz + (v?.iniz || 0);
    return Dadi.tira(CMo.tiro('1d20', v?.modo.iniz || i.s?.inizModo || 0).espr).totale + i.modIniz + (v?.iniz || 0);
  }
  // Danni a ogni turno di una condizione (sanguinante, in fiamme): dado o numero, '' se non ne fa o non sono scritti
  const dannoCond = (nome) => { const c = condSf(nome); return c && c.danno !== undefined ? (String(nome).match(RE_DANNO_COND) || [])[1]?.replace(/\s/g, '') || c.danno : ''; };
  // Condizioni di Starfinder che subisce: quelle segnate e quelle degli effetti a durata (Lentezza → Barcollante)
  const subisceSf = (inc, cb) => {
    const l = [...(cb.condizioni || [])];
    if (inc?.sistema === 'sf') for (const ef of effettiSu(inc, cb)) for (const { cond } of ef.voci) if (cond && !l.some((x) => condSf(x.nome)?.nome === cond)) l.push({ nome: cond });
    return l;
  };
  const impreparatoSf = (inc, cb) => subisceSf(inc, cb).some((x) => (condSf(x.nome)?.eff || []).some((e) => e[2] === 'impreparato'));
  // Perché non può usare la reazione ('' = può)
  const senzaReazione = (inc, cb) => {
    if (impreparato(inc, cb)) return 'Non ha ancora agito: niente reazioni';
    const i = info(cb);
    if (statoPf(i, cb, inc)) return 'È a 0 PF';
    const x = subisceSf(inc, cb).find((y) => condSf(y.nome)?.noReazione);
    return x ? `${x.nome}: niente reazioni` : '';
  };
  // Descrizione di una condizione dalla pagina «Condizioni» del wiki: dal suo titolo a quello successivo
  const estraiCondSf = (nome) => (doc) => {
    const r = blocchiTesto(doc).map((x) => x.replace(/\s*\[[^\]]*\]$/, ''));
    const titoli = new Set([...CONDIZIONI_SF.map((x) => x.nome), 'Morente', 'Morto', 'Rotto', 'Stabile'].map(norm));
    const i = r.findIndex((x) => norm(x) === norm(nome));
    if (i < 0) return '';
    const j = r.findIndex((x, k) => k > i && (titoli.has(norm(x)) || /^Fonte\s*:/i.test(x)));
    return r.slice(i + 1, j < 0 ? i + 8 : j).join('\n\n');
  };
  // PE totali dei mostri, solo il numero
  const peDi = (sistema, mostri) => mostri.reduce((a, nome) => a + n(mostroDi(nome, sistema)?.[2]), 0);
  // PE di un gruppo di mostri (nomi del bestiario) per i personaggi indicati
  function testoPe(sistema, mostri, pers, titolo = 'PE dei mostri in combattimento') {
    const pe = peDi(sistema, mostri, pers);
    const dif = pe && window.Difficolta ? window.Difficolta.html(sistema, mostri.map((x) => n(mostroDi(x, sistema)?.[2])), pers) : '';
    return pe ? `<p class="muto inc-pe">${titolo}: <b>${pe.toLocaleString('it-IT')}</b>${pers.length ? ` · a testa (${pers.length} PG): <b>${Math.floor(pe / pers.length).toLocaleString('it-IT')}</b>` : ''}${dif}</p>` : '';
  }
  // Vampiri: Secoli Bui nel tracker: livello di salute e penalità, tipo del prossimo danno, Volontà, sangue, tiri
  function schedaVsbCombattimento(i, cb, attr) {
    const { p, s } = i;
    const tipo = cb.tipoDanno || 'L';
    const tasto = (tiro, testo, titolo) => `<button class="btn-piccolo comb-tiro" data-azione="vsb-tira" data-id="${p.id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">${testo}</button>`;
    const tipi = [['C', '/ contundente'], ['L', 'X letale'], ['A', '✱ aggravato']].map(([k, t]) => `<button class="btn-piccolo${tipo === k ? ' attivo' : ''}" data-azione="inc-vsb-tipo" ${attr} data-cb="${cb.id}" data-tipo="${k}" aria-pressed="${tipo === k}" title="Il danno del tasto − sarà ${esc(t.slice(2))}">${esc(t)}</button>`).join('');
    return `<div class="comb-scheda">
      <span class="muto">Salute</span> <b class="${s.stato ? 'oltre' : ''}">${esc(s.salute)}</b>${s.bestia ? ` <b class="oltre">🐺 ${s.bestia === 'frenesia' ? 'in frenesia' : 'Rötschreck'}</b>` : ''}${s.penalita ? ` <small class="muto">${s.penalita} ai dadi</small>` : ''} <small class="muto">Assorbe ${s.assorbi ? `${s.assorbi.C} / · ${s.assorbi.L} X · ${s.assorbi.A} ✱` : s.assorbimento}</small>
      <span class="comb-gruppo"><small class="muto">Danno:</small> ${tipi}</span>
      <span class="comb-gruppo"><small class="muto">Volontà ${s.volontaAtt}/${s.volonta} · Sangue ${s.sangueAtt === '' ? '—' : s.sangueAtt}/${s.sangueMax}${s.sanguePerTurno ? ` (${s.sanguePerTurno} per turno)` : ''}</small> ${tasto('riserva', '🎲 tiro', 'la riserva scelta nella scheda')}${tasto('volonta', 'Volontà', 'Volontà')}</span>
      ${s.fisici?.length ? `<span class="comb-gruppo"><small class="muto">🩸 speso ${s.spesoTurno}/${s.sanguePerTurno}:</small> ${s.fisici.map(([k, v, piu]) => `<button class="btn-piccolo${piu ? ' attivo' : ''}" data-azione="vsb-g-alza" data-id="${p.id}" data-k="${k}" title="1 Punto Sangue: +1 per la scena">${k} ${v} +1</button>`).join('')}<button class="btn-piccolo" data-azione="vsb-g-guarisci" data-id="${p.id}" ${s.feribile ? '' : 'disabled'} title="1 Punto Sangue: guarisce un danno contundente o letale">❤ guarisci</button></span>` : ''}
      ${ctx.vsb().lotta?.vistaTracker(p) || ''}
    </div>`;
  }
  function schedaDndCombattimento(i) {
    const { p, s } = i;
    const tasto = (tiro, testo, titolo) => `<button class="btn-piccolo comb-tiro" data-azione="dnd-tira" data-id="${p.id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)} (Maiusc = vantaggio, Ctrl = svantaggio)">${testo}</button>`;
    const ts = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k) => tasto('ts:' + k, `${k} ${segno(s.ts[k])}${s.tsDadi[k]}`, `TS ${k}`)).join('');
    const armi = s.armi.map((a) => `${tasto('colpo:' + a.id, `${esc(a.nome)} ${segno(a.colpo)}${a.dado}${a.rischio ? ' <small>−5/+10</small>' : ''}`, `attacco con ${a.nome}`)}${a.danni ? tasto('danni:' + a.id, esc(a.danni), `danni ${a.nome}`) : ''}${a.critico ? tasto('critico:' + a.id, '💥', `danni di un colpo critico, ${a.critico}`) : ''}${a.due ? `${tasto('due:' + a.id, `2 mani ${esc(a.due.espr)}`, `danni ${a.nome} a due mani`)}${tasto('duecritico:' + a.id, '💥', `critico a due mani, ${a.due.critico}`)}` : ''}`).join('');
    const priv = [s.forma || '', s.ire ? `<button class="btn-piccolo${s.inIra ? ' attivo' : ''}" data-azione="dnd-ira" data-id="${p.id}" title="${s.inIra ? 'Termina l\'ira' : 'Entra in ira: azione bonus, consuma un uso'}">😡 ${s.inIra ? `in ira: ${esc(s.iraResiste || 'dimezza i danni contundenti, perforanti e taglienti')}` : 'ira'}</button>` : '',
      s.berserker && !s.inIra ? `<button class="btn-piccolo" data-azione="dnd-ira" data-id="${p.id}" data-frenesia="1" title="Ira con la frenesia: attacco bonus in mischia a ogni turno, un livello di indebolimento alla fine">🔥 frenesia</button>` : '',
      ...(s.colpi || []).map((x) => `${tasto(`extra:${x.k}`, `${esc(x.nome)} ${esc(x.dadi)}`, `${esc(x.nome)}, danni ${esc(x.tipo)}, una volta per turno`)}${tasto(`extra:${x.k}:c`, '💥', `${esc(x.nome)} con un critico, ${x.critico}`)}`),
      s.manovre?.length ? `<small class="muto" title="Dadi di superiorità rimasti">manovre (${s.dadiManovra})</small>${s.manovre.map((x) => `<button class="btn-piccolo" data-azione="dnd-usa" data-id="${p.id}" data-voce="${esc(x.k)}" ${s.dadoManovra ? '' : 'disabled'} title="${esc(`${x.r} (${x.et})`)}">${esc(x.nome)}</button>`).join('')}` : '',
      s.metamagia || '', s.fonte || '',
      s.furtivo ? `${tasto('furtivo', `Furtivo ${s.furtivo}`, 'Attacco Furtivo')}${tasto('furtivo:c', '💥', `Attacco Furtivo con un critico, ${s.furtivoCritico}`)}` : '',
      s.punizione ? `<button class="btn-piccolo" data-azione="dnd-punizione" data-id="${p.id}" title="Punizione Divina: spendi uno slot dopo aver colpito in mischia">⚡ Punizione</button>` : ''].filter(Boolean).join('');
    const morte = s.pfAtt <= 0 ? n(s.morte?.fallimenti) >= 3 ? '<span class="oltre">☠ morto</span>' : n(s.morte?.successi) >= 3 ? '<span class="muto">a terra, stabile</span>' : `<span class="oltre">a terra · contro la morte ✔ ${n(s.morte?.successi)} ✖ ${n(s.morte?.fallimenti)}</span> <button class="btn-piccolo comb-tiro" data-azione="dnd-tira-morte" data-id="${p.id}">🎲 morte</button>` : '';
    return `<div class="comb-scheda">
      <span class="muto">CA</span> <b>${s.ca}</b>${s.temp ? ` <small class="muto">PF temporanei ${s.temp}</small>` : ''} ${morte}
      <span class="comb-gruppo">${ts}</span>
      ${armi ? `<span class="comb-gruppo">${armi}</span>` : ''}${s.multi ? `<small class="muto">multiattacco: ${esc(s.multi)}</small>` : ''}${s.formaEffetti?.length ? `<small class="muto">${esc(s.formaEffetti.join(' — '))}</small>` : ''}
      ${priv ? `<span class="comb-gruppo">${priv}</span>` : ''}
      ${s.incantesimo ? `<span class="comb-gruppo"><small class="muto">✨ ${esc(s.incantesimo.nome)}</small>${s.incantesimo.tiri}</span>` : ''}
      ${s.condizioni.length ? `<small class="muto">Condizioni: ${esc(s.condizioni.join(', '))}</small>` : ''}${s.modi || ''}
    </div>`;
  }
  // Starfinder nel tracker: CAE/CAC, PS/PF/PR, TS e armi della scheda, tirabili
  function schedaSfCombattimento(i) {
    const { p, s } = i;
    const tasto = (tiro, testo, titolo) => `<button class="btn-piccolo comb-tiro" data-azione="sf-tira" data-id="${p.id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">${testo}</button>`;
    const ts = [['tempra', 'Tem'], ['riflessi', 'Rif'], ['volonta', 'Vol']].map(([k, nome]) => tasto('ts:' + k, `${nome} ${segno(s.ts[k])}`, nome)).join('');
    const armi = s.armi.map((a) => `${tasto('colpo:' + a.id, `${esc(a.nome)} ${segno(a.colpo)}`, `attacco con ${a.nome}`)}${a.danni ? tasto('danni:' + a.id, esc(a.danni), `danni ${a.nome}`) : ''}`).join('');
    return `<div class="comb-scheda">
      <span class="muto">CAE</span> <b>${s.cae}</b> <span class="muto">CAC</span> <b>${s.cac}</b> <small class="muto">manovre ${s.cac + 8} · PS ${s.psAtt}/${s.psMax} · PR ${s.prAtt}/${s.prMax}</small>
      <span class="comb-gruppo">${ts}</span>
      ${armi ? `<span class="comb-gruppo">${armi}</span>` : ''}
      ${s.bonusAttivi.length ? `<small class="muto">Bonus attivi: ${esc(s.bonusAttivi.join(', '))}</small>` : ''}
    </div>`;
  }
  // "Spada Corta +2 (1d4/19-20), morso +1 (1d3)" -> attacchi tirabili
  // D&D: tutti i dadi del colpo («1d8+2 perforanti più 2d6 da veleno») e, a parte, i danni alternativi (a due mani…)
  function attacchiMostro(testo, sistema) {
    return [...String(testo || '').matchAll(/([^,;()]+?)\s+([+-]\d+(?:\/[+-]\d+)*)\s*\(([^)]*)\)/g)].map((m) => {
      const danni = (m[3].match(/^\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)/) || [])[1]?.replace(/\s/g, '') || '';
      const varianti = sistema === 'dnd' && MD ? MD.varianti(m[3]) : null;
      return { nome: m[1].replace(/^(?:o|e)\s+/i, '').trim(), bonus: m[2], primo: Number(m[2].split('/')[0]), danni, dettaglio: m[3], varianti };
    });
  }
  // Immagini dei mostri: prese una volta dal wiki (prima illustrazione della pagina), rimpicciolite e salvate sul combattente
  const immaginiMostri = new Map(); // nome mostro -> data URL (o '' se il wiki non ne ha)
  function riduciDataUrl(url, lato = 96) {
    return new Promise((ok, ko) => {
      const img = new Image();
      img.onerror = () => ko(new Error('immagine non leggibile'));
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
      img.src = url;
    });
  }
  async function immagineMostro(m, sistema = 'pf1') {
    const chiave = `${sistema}:${nomeRiga(m)}`;
    if (immaginiMostri.has(chiave)) return immaginiMostri.get(chiave);
    immaginiMostri.set(chiave, ''); // segna il tentativo: niente richieste ripetute
    try {
      if (sistema === 'dnd') return ''; // le immagini del wiki Fandom stanno su un altro dominio
      const sito = sistema === 'sf' ? 'sf' : 'pf1';
      const html = await ctx.wiki(paginaWiki(m[22] || m[0]), sito);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      // Nella copia locale i percorsi sono relativi (../../images/…)
      const src = [...doc.querySelectorAll('#mw-content-text img')].map((i) => (i.getAttribute('src') || '').replace(/^(?:\.\.\/)+images\//, '/images/')).find((s) => /^\/images\//.test(s));
      if (!src) return '';
      const url = await riduciDataUrl(await ctx.wikiImmagine(src.split('?')[0], sito));
      immaginiMostri.set(chiave, url);
      return url;
    } catch { return ''; }
  }
  // Dopo il disegno del tracker: carica le immagini mancanti e le inserisce senza ridisegnare la pagina
  function caricaImmaginiMostri(c) {
    const inc = incontroDi(c);
    for (const cb of inc.combattenti) {
      if (!cb.mostro || immagineMostroCb(cb)) continue; // ha già un'immagine (sua o della scheda del mostro)
      const m = mostroDi(cb.mostro, cb.sistema);
      if (m?.personalizzato) continue; // i mostri creati non hanno una pagina nel wiki
      const chiave = `${cb.sistema || 'pf1'}:${m && nomeRiga(m)}`;
      if (!m || (immaginiMostri.has(chiave) && !immaginiMostri.get(chiave))) continue;
      immagineMostro(m, cb.sistema).then((url) => {
        if (!url) return;
        let cambiato = false;
        for (const x of inc.combattenti) if (x.mostro === nomeRiga(m) && !immagineMostroCb(x)) { x.immagine = url; cambiato = true; }
        if (!cambiato) return;
        ctx.salva();
        document.querySelectorAll(`[data-img-mostro="${CSS.escape(nomeRiga(m))}"]`).forEach((el) => { el.innerHTML = `<img src="${url}" alt="">`; });
      });
    }
  }
  const CHIAVI_CM = [['ca', 'CA'], ['caMischia', 'CA contro la mischia'], ['caDistanza', 'CA contro gli attacchi a distanza'], ['mischia', 'colpire in mischia'], ['distanza', 'colpire a distanza'], ['danniMischia', 'danni in mischia'], ['danniDistanza', 'danni a distanza'],
    ['ts0', 'Tempra'], ['ts1', 'Riflessi'], ['ts2', 'Volontà'], ['iniz', 'iniziativa'], ['perc', 'Percezione']];
  // Perché i numeri sono cambiati: i mostri del bestiario li hanno già nei pulsanti, per gli altri questo elenco è il conto da fare
  function riepilogoCondizioni(v, m, cb) {
    const val = (k) => (/^ts\d/.test(k) ? v.ts[k[2]] : v[k]);
    const dnd = v.ts.length === 6;
    const chiavi = dnd ? [...CHIAVI_CM.filter(([k]) => !/^ts/.test(k)), ...['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((x, i) => [`ts${i}`, `TS ${x}`])] : CHIAVI_CM;
    const voci = chiavi.filter(([k]) => val(k)).map(([k, nome]) => `<span title="${esc(v.perche(k))}">${nome} <b class="${val(k) < 0 ? 'cm-meno' : 'cm-piu'}">${/^ca[MD]/.test(k) && cb.ca !== '' && cb.ca != null ? n(cb.ca) + v.ca + v[k] : segno(val(k))}</b></span>`);
    for (const [k, nome] of chiavi) if (v.dadi[k]) voci.push(`<span title="${esc(v.perche(k))}">${nome} <b class="${v.dadi[k][0] === '-' ? 'cm-meno' : 'cm-piu'}">${v.dadi[k]}</b></span>`);
    const md = (x, k, nome) => { if (x) voci.push(`<span title="${esc(v.perche(k))}">${nome}: <b class="${x < 0 ? 'cm-meno' : 'cm-piu'}">${x < 0 ? 'svantaggio' : 'vantaggio'}</b></span>`); };
    md(v.modo.att, 'modo.att', 'colpire'); md(v.modo.iniz, 'modo.iniz', 'iniziativa e prove');
    if (!m) { v.modo.ts.forEach((x, i) => md(x, `modo.ts.${i}`, `TS ${['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'][i]}`)); if (v.fallisce.length) voci.push('TS FOR e DES: <b class="cm-meno">falliti</b>'); }
    return `<div class="cm-riepilogo">${voci.length ? `<div><span class="muto">${m ? 'Già contato nei tiri:' : 'Con condizioni ed effetti:'}</span> ${voci.join(' · ')}</div>` : ''}${v.note.map((x) => `<div class="muto">${esc(x)}</div>`).join('')}</div>`;
  }
  function schedaMostro(cb, m, v, inc, attr) {
    const tiro = (espr, etich, testo, cambio = 0, perche = '', colpire = false) => `<button class="btn-piccolo comb-tiro${cambio ? (cambio < 0 ? ' cm-meno' : ' cm-piu') : ''}" data-azione="inc-tira" ${attr} data-cb="${cb.id}" data-tipo-tiro="${colpire ? 'colpo' : /^danni\b/.test(etich) && !/critico/.test(etich) ? 'danni' : ''}"${colpire && cb.sistema === 'dnd' ? ' data-critico="20"' : ''} data-espr="${esc(espr)}" data-etich="${esc(`${cb.nome} · ${etich}`)}"${perche ? ` title="${esc(perche)}"` : ''}>${testo}</button>`;
    // Numero con le condizioni: evidenziato, con il valore di partenza e il perché al passaggio del mouse
    const num = (base, cambio, k, f = (x) => x) => (cambio && base !== '' && base != null ? `<span class="${cambio < 0 ? 'cm-meno' : 'cm-piu'}" title="${esc(`di base ${f(n(base))}: ${v.perche(k)}`)}">${f(n(base) + cambio)}</span>` : f === segno ? segno(base) : base);
    const versoDado = (d) => (!d ? 0 : d[0] === '-' ? -1 : 1);
    const freccia = (x) => (x < 0 ? ' ▼' : x > 0 ? ' ▲' : '');
    const tsTasto = (k, i) => {
      if (ts[i] == null) return '';
      if (v.fallisce.includes(i)) return `<span class="comb-fallito" title="${esc(v.perche(`fallisce.${i}`))}">${k} fallito</span>`;
      const cambio = v.ts[i] || 0, md = v.modo.ts[i], tot = n(ts[i]) + cambio, dado = v.dado(`ts${i}`);
      return tiro(CMo.tiro(`1d20${fmtMod(tot)}${dado}`, md).espr, `${k}${md ? (md < 0 ? ' (svantaggio)' : ' (vantaggio)') : ''}`, `${k} ${segno(tot)}${dado}${freccia(md)}`, cambio || versoDado(dado) || md, [cambio || dado ? `di base ${segno(ts[i])}: ${v.perche(`ts${i}`)}` : '', md ? v.perche(`modo.ts.${i}`) : ''].filter(Boolean).join(' · '));
    };
    // Attacchi: il bonus, e i danni se cambia la Forza, già con le condizioni
    const colpo = (a, aDistanza) => {
      const k = v.chiaveColpire(a.primo, aDistanza), kd = aDistanza ? 'danniDistanza' : 'danniMischia';
      const cambio = v[k], md = v.modo.att;
      const dado = v.dado(k), dadoDanni = v.dado(kd);
      const danni = a.danni && (v[kd] || dadoDanni) ? CMo.danni(a.danni, v[kd]) + dadoDanni : a.danni;
      const titolo = [cambio || dado ? `di base ${a.bonus}: ${v.perche(k)}` : '', md ? v.perche('modo.att') : ''].filter(Boolean).join(' · ');
      const cambiaDanni = v[kd] || dadoDanni, percheDanni = (base) => (cambiaDanni ? `di base ${base}: ${v.perche(kd)}` : '');
      const danniDnd = (a.varianti || []).map((x) => {
        const primi = v[kd] && /d/.test(x.prima) ? CMo.danni(x.prima, v[kd]) : x.prima, espr = primi + (x.resto ? `+${x.resto}` : '') + dadoDanni;
        return tiro(espr, `danni ${a.nome}`, esc(x.testo.replace(x.prima, primi) + dadoDanni), v[kd] || versoDado(dadoDanni), percheDanni(x.espr))
          + (window.DndDanni && /d\d/.test(espr) ? tiro(window.DndDanni.critico(espr), `danni critici ${a.nome}`, '💥', 0, `Colpo critico: ${window.DndDanni.critico(espr)}`) : '');
      }).join('');
      return { bonus: a.bonus.split('/').map((b) => Number(b) + cambio), cambio: cambio || versoDado(dado) || md, md, titolo, dado,
        danni: a.varianti ? danniDnd
          : a.danni ? tiro(danni, `danni ${a.nome}`, esc(danni === a.danni ? a.dettaglio : a.dettaglio.replace(/^\s*\d+d\d+(?:\s*[+-]\s*\d+)?/, danni)), v[kd] || versoDado(dadoDanni), percheDanni(a.danni)) : '' };
    };
    const tutti = () => [...attacchiMostro(mischia, cb.sistema).map((a) => [a, colpo(a, false)]), ...attacchiMostro(distanza, cb.sistema).map((a) => [a, colpo(a, true)])];
    const [nome, gs, pe, tipo, taglia, , , perc, ca, contatto, impreparato, , dv, ts, difese, vel, mischia, distanza, , , bmc, dmc] = m;
    const sf = cb.sistema === 'sf';
    // CA da impreparato: quanto le condizioni la cambiano rispetto a chi è solo impreparato
    const caImprCon = (l) => CMo.calcola(cb.sistema || 'pf1', [...l, 'Impreparato'], m, effettiSu(inc, cb)).ca;
    const vImpr = caImprCon(cb.condizioni || []) - CMo.calcola(cb.sistema || 'pf1', ['Impreparato'], m).ca;
    const dnd = cb.sistema === 'dnd';
    // D&D: tiri salvezza su tutte e sei le caratteristiche
    const nomiTs = dnd ? ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'] : ['Tem', 'Rif', 'Vol'];
    const tsBtn = nomiTs.map(tsTasto).join('');
    // D&D: ogni colpo con i suoi danni vicini, e la portata o la gittata al passaggio del mouse
    const nMischia = attacchiMostro(mischia).length, inMischia = new Set(attacchiMostro(mischia).map((a) => a.nome));
    const att = tutti().map(([a, x], i) => {
      const lancio = dnd && i >= nMischia && inMischia.has(a.nome) ? ' (a distanza)' : '';
      const b = `${tiro(CMo.tiro(`1d20${fmtMod(x.bonus[0])}${x.dado}`, x.md).espr, `${a.nome}${lancio}${x.md ? (x.md < 0 ? ' (svantaggio)' : ' (vantaggio)') : ''}`, `${esc(a.nome)}${lancio} ${x.bonus.map(segno).join('/')}${x.dado}${freccia(x.md)}`, x.cambio, [x.titolo, m[24]?.g?.[a.nome]?.p].filter(Boolean).join(' · '), true)}${x.danni}`;
      return dnd ? `<span class="comb-colpi">${b}</span>` : b;
    }).join('');
    // Starfinder: CAE/CAC e ruolo (nel campo "impreparato" dello schema PF1)
    const difesa = dnd
      ? `<span class="muto">CA</span> <b>${num(ca, v.ca, 'ca')}</b> <small class="muto">${perc !== '' ? `Percezione passiva ${num(n(perc) + 10, v.perc, 'perc')}` : ''}${vel ? ` · ${esc(vel)}` : ''}${dv ? ` · PF ${esc(dv)}` : ''}</small>`
      : sf
      ? `<span class="muto">CAE</span> <b>${num(ca, v.ca, 'ca')}</b> <span class="muto">CAC</span> <b>${num(contatto, v.ca, 'ca')}</b> <small class="muto">manovre ${num(n(contatto) + 8, v.ca, 'ca')}${impreparato ? ` · ${esc(impreparato)}` : ''}${perc !== '' ? ` · Percezione ${num(perc, v.perc, 'perc', segno)}` : ''}${vel ? ` · ${esc(vel)}` : ''}</small>`
      : `<span class="muto">CA</span> <b>${num(ca, v.ca, 'ca')}</b> <small class="muto">contatto ${num(contatto, v.contatto, 'contatto')} · impreparato ${num(impreparato, vImpr, 'ca')}${dmc !== '' ? ` · BMC ${num(bmc, v.bmc, 'bmc', segno)} · DMC ${num(dmc, v.dmc, 'dmc')}` : ''}${perc !== '' ? ` · Percezione ${num(perc, v.perc, 'perc', segno)}` : ''}${vel ? ` · ${esc(vel)}` : ''}</small>`;
    // Bersaglio degli attacchi: il tiro per colpire si confronta con la sua CA, e se colpisce i danni tirati vanno a lui
    const bersagli = inc.combattenti.filter((x) => x.id !== cb.id && !fuoriGioco(x, inc));
    const scegliBersaglio = att ? `<label class="comb-bersaglio" title="Scegli chi attacca: il tiro per colpire si confronta con la sua CA e, se colpisce, i danni che tiri dopo gli vengono tolti">🎯 <select data-inc="combattenti#${cb.id}|bersaglio" ${attr}><option value="">— bersaglio —</option>${bersagli.map((x) => `<option value="${x.id}"${x.id === cb.bersaglio ? ' selected' : ''}>${esc(nomeCb(x))}${caAttuale(inc, x) !== '' ? ` (CA ${caAttuale(inc, x)})` : ''}</option>`).join('')}</select></label>${cb.colpo ? ` <span class="badge badge-turno" title="L'ultimo attacco ha colpito: tira i danni">💥 ha colpito ${esc(nomeCb(inc.combattenti.find((x) => x.id === cb.colpo.bersaglio) || { nome: '' }))}${cb.colpo.critico ? ' (critico)' : ''}</span>` : ''}` : '';
    return `<div class="comb-scheda">
      <small class="muto">${m.compagno ? `${esc(tipo)} · ${esc(taglia)}` : `GS ${esc(gs)} · ${esc(pe)} PE · ${esc(taglia)} ${esc(tipo)}`}${dv && !dnd ? ` · DV ${esc(dv)}` : ''}</small>
      ${difesa}
      <span class="comb-gruppo">${tsBtn}</span>
      ${scegliBersaglio}
      ${att ? `<span class="comb-gruppo">${att}</span>` : ''}
      ${difese ? `<small class="muto">${esc(difese)}</small>` : ''}
      ${m.compagno ? '' : `<button class="btn-mini" data-azione="inc-info-mostro" data-nome="${esc(m.chiave || nome)}" data-sistema="${esc(cb.sistema || 'pf1')}" title="${m[24] ? 'Tutta la scheda del mostro' : 'Blocco statistiche dal wiki'}">i</button>`}
      ${dnd && MD ? MD.scheda(cb, m, { tiro: (espr, etich, testo, perche) => tiro(espr, etich, testo, 0, perche), attr }) : ''}
    </div>`;
  }
  // Riga compatta dei valori della scheda PF1 nel tracker: TS, CA completa, attacchi e bonus attivi, tutti tirabili
  function schedaInCombattimento(i) {
    const { p, c } = i;
    const d = dati(p);
    const tasto = (tiro, testo, titolo) => `<button class="btn-piccolo comb-tiro" data-azione="pf1-tira" data-id="${p.id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">${testo}</button>`;
    const ts = TS.map(([k, nome]) => tasto('ts:' + k, `${nome.slice(0, 3)} ${segno(c.ts[k].tot)}`, nome)).join('');
    const armi = d.armi.map((a) => {
      const x = c.armi.find((y) => y.id === a.id);
      return x ? `${tasto('colpo:' + a.id, `${esc(a.nome || 'Arma')} ${x.sequenza}`, `attacco con ${a.nome || 'arma'}`)}${tasto('danni:' + a.id, esc(x.danni), `danni ${a.nome || 'arma'}`)}` : '';
    }).join('');
    return `<div class="comb-scheda">
      <span class="muto">CA</span> <b>${c.ca}</b> <small class="muto">contatto ${c.contatto} · impreparato ${c.sorpresa} · DMC ${c.dmc}</small>
      <span class="comb-gruppo">${ts}</span>
      ${armi ? `<span class="comb-gruppo">${armi}</span>` : ''}
      ${c.bonusAttivi.length ? `<small class="muto">Bonus attivi: ${esc(c.bonusAttivi.join(', '))}</small>` : ''}
    </div>`;
  }
  // Condizioni con effetti numerici: aggiunte a un PG con scheda PF1 diventano un bonus attivo, tolte spariscono
  const CONDIZIONI_EFFETTI = {
    scosso: () => PRESET_BONUS.Scosso, spaventato: () => PRESET_BONUS.Scosso, 'in preda al panico': () => PRESET_BONUS.Scosso,
    infermo: () => PRESET_BONUS.Infermo, affaticato: () => PRESET_BONUS.Affaticato, esausto: () => PRESET_BONUS.Esausto,
    intralciato: () => [E('colpire', -2), E('DES', -4)], prono: () => [E('colpire', -4)],
    accecato: () => [E('ca', -2)], stordito: () => [E('ca', -2)], 'in lotta': () => [E('colpire', -2), E('DES', -4)],
    abbagliato: () => [E('colpire', -1)], assordato: () => [E('iniz', -4)], accovacciato: () => [E('ca', -2)], immobilizzato: () => [E('ca', -4)],
  };
  // ---- Livelli negativi (Pathfinder 1): «Livelli Negativi 3» ----
  // Per chi ha la scheda il numero sta lì e resta anche a scontro finito; per gli altri nella condizione, con i PF tolti dalla riga
  const RE_LIVNEG = /^livell[oi] negativ[oi](?:\s+(\d+))?$/;
  const eLivNeg = (x) => RE_LIVNEG.test(norm(String(x?.nome || '').trim()));
  const quantiLivNeg = (x) => n(norm(String(x.nome).trim()).match(RE_LIVNEG)[1]) || 1;
  // La riga del tracker segue la scheda (il giocatore può cambiarli da lì, o entrare nello scontro avendone già)
  function allineaLivNeg(inc) {
    for (const cb of inc.combattenti) {
      const i = cb.pgId ? info(cb) : null;
      if (i?.scheda !== 'pf1') continue;
      const l = (cb.condizioni || []).filter(eLivNeg);
      const vecchia = l.find((x) => x.bonusId); // messa con una versione precedente: era un bonus della scheda
      if (vecchia) { togliBonus(i.p, vecchia.bonusId); delete vecchia.bonusId; impostaLivNeg(i.p, quantiLivNeg(vecchia)); }
      const q = Math.max(0, n(dati(i.p).livelliNegativi));
      if (!q) { if (l.length) cb.condizioni = cb.condizioni.filter((x) => !eLivNeg(x)); continue; }
      if (l.length) l[0].nome = `Livelli Negativi ${q}`;
      else cb.condizioni = [...(cb.condizioni || []), { id: uid(), nome: `Livelli Negativi ${q}`, durata: '' }];
    }
  }
  const livNegDi = (cb) => { const i = info(cb), x = (cb.condizioni || []).find(eLivNeg); return i.scheda === 'pf1' ? n(dati(i.p).livelliNegativi) : x ? quantiLivNeg(x) : 0; };
  function mettiLivNeg(inc, cb, quanti) {
    const q = Math.min(99, Math.max(0, quanti)), i = info(cb);
    let dv;
    if (i.scheda === 'pf1') { impostaLivNeg(i.p, q); allineaLivNeg(inc); dv = i.c.liv; } else {
      const x = (cb.condizioni || []).find(eLivNeg) || { id: uid(), durata: '' };
      const prima = n(x.livNeg), pieno = n(cb.pfMax) + n(x.pfTolti);
      if (n(cb.pfMax) > 0) { x.pfTolti = Math.min(5 * q, pieno - 1); cb.pfMax = pieno - x.pfTolti; }
      if (cb.pf !== '' && cb.pf != null) { cb.pf = n(cb.pf) - 5 * (q - prima); if (q < prima && n(cb.pfMax) > 0) cb.pf = Math.min(n(cb.pfMax), cb.pf); }
      Object.assign(x, { nome: `Livelli Negativi ${q}`, livNeg: q });
      cb.condizioni = (cb.condizioni || []).filter((y) => y !== x && !eLivNeg(y));
      if (q) cb.condizioni.push(x);
      dv = [...String(statDi(cb)?.[12] || '').matchAll(/(\d+)d\d+/g)].reduce((a, y) => a + Number(y[1]), 0);
    }
    if (inc.fase) annota(inc, `${nomeCb(cb)}: ${q ? `livelli negativi ${q} (−${q} a prove e tiri, −${5 * q} PF)` : 'niente più livelli negativi'}`);
    ctx.toast(`<b>${esc(nomeCb(cb))}</b>: ${q ? `livelli negativi ${q}<br>−${q} a prove, tiri per colpire e tiri salvezza, −${5 * q} PF` : 'niente più livelli negativi'}${q && dv > 0 && q >= dv ? `<br>☠ Sono pari ai suoi ${dv} dadi vita: muore` : ''}`, q && dv > 0 && q >= dv ? 'errore' : undefined);
  }
  // Scelti dall'elenco, il campo accanto chiede quanti
  globalThis.document?.addEventListener?.('change', (e) => {
    if (!e.target?.matches?.('.inc-cond-sel')) return;
    const campo = e.target.closest('.comb-cond')?.querySelector('.inc-cond-nome');
    if (!campo) return;
    const quanti = eLivNeg({ nome: e.target.value });
    campo.placeholder = quanti ? 'quanti? (1)' : 'o scrivi';
    if (quanti) campo.focus();
  });
  function collegaCondizione(cb, cond) {
    const p = cb.pgId ? ctx.personaggio(cb.pgId) : null;
    // D&D: la condizione si spunta sulla scheda (le sue regole le applica il master)
    if (p?.dnd && ctx.regDi(p).scheda === 'dnd') {
      const d = p.dnd; d.condizioni = d.condizioni || [];
      // Indebolimento: il livello va sulla scheda e ci resta anche a scontro finito («Indebolimento» da solo = un livello in più)
      const ind = String(cond.nome).trim().match(/^indebolimento(?:\s+(\d+))?$/i);
      if (ind) {
        const prima = n(d.indebolimento);
        d.indebolimento = Math.min(6, Math.max(prima, ind[1] ? n(ind[1]) : prima + 1));
        cond.nome = `Indebolimento ${d.indebolimento}`;
        cond.dndIndeb = d.indebolimento - prima;
        return true;
      }
      const nome = CONDIZIONI_DND.find((x) => norm(x) === norm(cond.nome));
      if (!nome) return false;
      if (!d.condizioni.includes(nome)) { d.condizioni.push(nome); cond.dndNome = nome; }
      return true;
    }
    const lista = p ? bonusDi(p) : null;
    if (!lista) return false;
    // Starfinder: penalità della sua tabella (quelle dello stesso gruppo non si sommano)
    const sf = p.sf && ctx.regDi(p).scheda === 'sf';
    const eff = sf ? (condSf(cond.nome)?.eff ? ES.effCondizione(condSf(cond.nome).nome) : null) : CONDIZIONI_EFFETTI[norm(cond.nome)]?.();
    if (!eff) return false;
    const b = { id: uid(), nome: `${cond.nome} (combattimento)`, attivo: true, effetti: eff.map((e) => ({ id: uid(), ...e })) };
    lista.push(b);
    cond.bonusId = b.id;
    return true;
  }
  function scollegaCondizione(cb, cond) {
    if (cond.dndNome && cb.pgId) { const d = ctx.personaggio(cb.pgId)?.dnd; if (d) d.condizioni = (d.condizioni || []).filter((x) => x !== cond.dndNome); return; }
    const p = cond.bonusId && cb.pgId ? ctx.personaggio(cb.pgId) : null;
    if (p) togliBonus(p, cond.bonusId);
  }
  function ordina(inc) {
    // "scarto": spostamento minimo di chi è rientrato dopo aver ritardato (agisce subito prima del prossimo)
    const v = (cb) => valIniz(cb) + (Number(cb.scarto) || 0);
    inc.combattenti.sort((a, b) => v(b) - v(a) || info(b).modIniz - info(a).modIniz || info(a).nome.localeCompare(info(b).nome));
  }

  // Immagine di sfondo dello scontro (dietro il tracker e lo schermo dei giocatori): solo immagini come data URL
  const RE_IMMAGINE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  const sfondoDi = (inc) => (inc?.sfondo && RE_IMMAGINE.test(inc.sfondo) ? inc.sfondo : '');
  // ---- Immagini di scena: un elenco (una per mostro, la mappa…) [{ id, img, nome, cb }], mostrate una alla volta o in griglia ----
  // inc.scenaModo: 'una' (inc.scenaAttiva), 'griglia' o 'nessuna'; inc.scenaTurno: al turno di un combattente compare la sua
  function sceneDi(inc) {
    if (!inc) return [];
    if (typeof inc.scena === 'string') {
      const vecchia = inc.scena;
      delete inc.scena;
      if (/^data:image\//.test(vecchia)) {
        const x = { id: uid(), img: vecchia, nome: '', cb: '' };
        inc.scene = [x, ...(Array.isArray(inc.scene) ? inc.scene : [])];
        inc.scenaAttiva = x.id;
        if (!inc.scenaModo) inc.scenaModo = 'una';
      }
    } else if ('scena' in inc) delete inc.scena;
    if (!Array.isArray(inc.scene)) inc.scene = [];
    return inc.scene;
  }
  // L'immagine collegata a chi è nascosto o «sconosciuto» non si mostra: lo rivelerebbe
  const scenaSegreta = (inc, x) => { const cb = x.cb && inc.combattenti.find((y) => y.id === x.cb); return !!cb && !!(cb.nascosto || cb.ignoto); };
  // Le scene che vedono i giocatori adesso, solo immagini vere
  // Pedine sullo schermo dei giocatori (tasto «♟ Pedine» della mappa): solo i combattenti visibili, con il loro tag;
  // i segni del master (trappole, porte, appunti) e chi è nascosto non compaiono, chi è sconosciuto è «?»
  function pedineScena(inc, x) {
    const mp = x.mappa && (inc.mappe || []).find((m) => m.id === x.mappa);
    if (!mp?.pedine) return [];
    return (mp.segni || []).filter((g) => !g.tipo).map((g) => {
      const cb = inc.combattenti.find((y) => y.id === g.chi);
      if (!cb || cb.nascosto) return null;
      const i = info(cb);
      const tipo = i.pg ? (i.tipo === 'PG' ? 'pg' : 'png') : 'mostro';
      const nome = cb.ignoto ? '' : i.nome;
      return { x: Math.max(0, Math.min(1, Number(g.x) || 0)), y: Math.max(0, Math.min(1, Number(g.y) || 0)), tag: cb.ignoto ? '?' : String(cb.tag || nome.split(/\s+/).map((w) => w[0]).join('').slice(0, 3) || '?'), nome, tipo,
        turno: cb.id === inc.attivo, terra: i.pfMax > 0 && i.pf <= 0 };
    }).filter(Boolean);
  }
  function sceneSchermo(inc) {
    const l = sceneDi(inc).filter((x) => RE_IMMAGINE.test(String(x.img || '')) && !scenaSegreta(inc, x));
    if (inc.scenaTurno && inc.fase) { const sua = l.find((x) => x.cb && x.cb === inc.attivo); if (sua) return [sua]; }
    if (inc.scenaModo === 'nessuna') return [];
    if (inc.scenaModo === 'griglia') return l;
    return [l.find((x) => x.id === inc.scenaAttiva) || l[0]].filter(Boolean);
  }
  // Pannello delle scene nel menu «Schermo giocatori» del master
  function pannelloScene(c, inc, attr) {
    const l = sceneDi(inc);
    const viste = new Set(sceneSchermo(inc).map((x) => x.id));
    const modo = inc.scenaModo || 'una';
    const tastoModo = (k, t, d) => `<button class="btn-piccolo${modo === k ? ' acceso' : ''}" data-azione="inc-scena-modo" ${attr} data-modo="${k}" aria-pressed="${modo === k}" title="${d}">${t}</button>`;
    const opzCb = (sel) => `<option value="">nessun combattente</option>${inc.combattenti.map((cb) => `<option value="${cb.id}"${cb.id === sel ? ' selected' : ''}>${esc(nomeCb(cb))}</option>`).join('')}`;
    const voci = l.map((x, k) => `<div class="inc-scena-voce${viste.has(x.id) ? ' vista' : ''}" data-scena="${x.id}">
        <span class="inc-scena-mini"${RE_IMMAGINE.test(String(x.img || '')) ? ` style="background-image:url('${x.img}')"` : ''}></span>
        <input class="inc-scena-nome" value="${esc(x.nome || '')}" data-inc="scene#${x.id}|nome" ${attr} placeholder="Didascalia (facoltativa)" aria-label="Didascalia della scena">
        <select data-inc="scene#${x.id}|cb" ${attr} aria-label="Combattente collegato" title="Collegala a un combattente: al suo turno compare la sua (se «Al suo turno» è acceso)">${opzCb(x.cb)}</select>
        ${scenaSegreta(inc, x) ? '<span class="muto" title="Il combattente collegato è nascosto o sconosciuto: sullo schermo non compare">🙈</span>' : ''}
        <button class="btn-mini${viste.has(x.id) ? ' acceso' : ''}" data-azione="inc-scena-mostra" ${attr} data-scena="${x.id}" title="Mostra solo questa ai giocatori">👁</button>
        <button class="btn-mini" data-azione="inc-scena-sposta" ${attr} data-scena="${x.id}" data-d="-1" title="Più su" ${k ? '' : 'disabled'}>↑</button>
        <button class="btn-mini" data-azione="inc-scena-sposta" ${attr} data-scena="${x.id}" data-d="1" title="Più giù" ${k < l.length - 1 ? '' : 'disabled'}>↓</button>
        <button class="chip-x" data-azione="inc-scena-x" ${attr} data-scena="${x.id}" title="Togli questa immagine">×</button></div>`).join('');
    return `<div class="inc-scene">
        <div class="inc-meteo"><span class="muto">🌦 Meteo sullo schermo:</span>${METEO.map(([k, t]) => `<button class="btn-mini${(inc.meteo || '') === k ? ' acceso' : ''}" data-azione="inc-meteo" ${attr} data-m="${k}" aria-pressed="${(inc.meteo || '') === k}">${t}</button>`).join('')}</div>
        ${scena_.perSchermo(c, { immagini: false }) ? `<div class="inc-avviso"><span>🎭 I giocatori vedono ${scena_.fogli.mostrato(c) ? 'un’immagine o un documento' : 'la mappa'} della <a href="#/campagna/${c.id}/scena">Scena</a>, al posto di queste immagini. Mostrandone una qui, prende il suo posto.</span></div>` : ''}
        <span class="muto">🖼 Scene${l.length ? ` (${l.length})` : ''}:</span>
        <button class="btn-piccolo" data-azione="inc-scena" ${attr} title="Aggiungi un’immagine o una mappa (per esempio una per ogni mostro)">+ Immagine di scena</button>
        ${l.length ? `${tastoModo('una', 'Una alla volta', 'I giocatori vedono una scena; scorri con ◀ ▶')}${modo === 'una' && l.length > 1 ? `<button class="btn-mini" data-azione="inc-scena-scorri" ${attr} data-d="-1" title="Scena precedente">◀</button><button class="btn-mini" data-azione="inc-scena-scorri" ${attr} data-d="1" title="Scena successiva">▶</button>` : ''}
        ${tastoModo('griglia', 'Tutte in griglia', 'I giocatori vedono tutte le scene insieme')}${tastoModo('nessuna', 'Nessuna', 'Sullo schermo non c’è nessuna scena (restano qui)')}
        <button class="btn-piccolo${inc.scenaTurno ? ' acceso' : ''}" data-azione="inc-scena-turno" ${attr} aria-pressed="${!!inc.scenaTurno}" title="Al turno di un combattente collegato a una scena, sullo schermo compare la sua">🎯 Al suo turno, la sua</button>
        <div class="inc-scene-lista">${voci}</div>` : ''}
      </div>`;
  }
  // Mette un'immagine tra le scene (senza doppioni) e la mostra da sola ai giocatori
  function mostraScena(inc, img, nome = '', mappa = '') {
    const l = sceneDi(inc);
    let x = l.find((y) => y.img === img);
    if (!x) { x = { id: uid(), img, nome, cb: '' }; l.push(x); }
    if (mappa) x.mappa = mappa; // scena che è una mappa del tracker: può portare con sé le pedine
    inc.scenaAttiva = x.id;
    inc.scenaModo = 'una';
    return x;
  }
  // Per i telefoni collegati dal vivo: una sola immagine, quella principale
  const scenaPrincipale = (c) => scena_.perTelefoni(c) ?? (sceneSchermo(incontroDi(c))[0]?.img || '');
  function vistaIncontro(c) {
    collegaSchede(c, incontroDi(c));
    allineaLivNeg(incontroDi(c));
    const sfondo = sfondoDi(incontroDi(c));
    const html = `<div class="inc-tracker${incontroDi(c).grande ? ' inc-grande' : ''}">${corpoIncontro(c)}</div>`;
    return sfondo ? `<div class="con-sfondo inc-con-sfondo" style="--sfondo:url('${sfondo}')">${html}</div>` : html;
  }
  // Vista a pannello: la scheda a destra resta in vista scorrendo l'elenco; se è più alta della finestra si ferma sul fondo, così si legge tutta
  function fermaScheda() {
    const d = globalThis.document?.querySelector?.('.inc-dettaglio');
    if (!d?.style) return;
    const testata = document.querySelector('.inc-testata')?.offsetHeight || 0, sotto = document.querySelector('.inc-linguette')?.offsetHeight || 0;
    d.style.top = `${Math.min(testata - 14, window.innerHeight - sotto - 20 - d.offsetHeight)}px`;
  }
  function corpoIncontro(c) {
    const inc = incontroDi(c);
    setTimeout(() => { caricaImmaginiMostri(c); fermaScheda(); }, 0);
    const presenti = new Set(inc.combattenti.map((x) => x.pgId).filter(Boolean));
    const daAggiungere = ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG' && !presenti.has(p.id));
    const attr = `data-camp="${c.id}"`;
    const giu = new Set(inc.combattenti.filter((cb) => fuoriGioco(cb, inc)).map((cb) => cb.id));
    // Durante lo scontro chi è di turno sta in cima: l'elenco «gira» (prima lui e chi viene dopo, poi chi ha già agito
    // in questo round), così il master lo vede subito. L'ordine di iniziativa non cambia.
    const vivi = inc.combattenti.filter((cb) => !giu.has(cb.id));
    const iA = vivi.findIndex((cb) => cb.id === inc.attivo);
    const ruota = inc.inCima !== false && iA > 0;
    const giaAgito = new Set(ruota ? vivi.slice(0, iA).map((cb) => cb.id) : []);
    const inVista = [...(ruota ? [...vivi.slice(iA), ...vivi.slice(0, iA)] : vivi), ...inc.combattenti.filter((cb) => giu.has(cb.id))];
    // Vista a pannello (durante lo scontro): elenco compatto a sinistra, scheda completa di chi è scelto (o di turno) a destra
    const pannello = !!inc.fase && inc.vista !== 'elenco';
    const sel = selezionatoDi(c, inc);
    const rigaComb = (cb, k, forza = null) => {
      const sconf = giu.has(cb.id);
      const sep = forza != null ? '' : sconf && (k === 0 || !giu.has(inVista[k - 1].id)) ? `<div class="comb-sep">💀 Fuori combattimento <small>(${giu.size})</small></div>`
        : giaAgito.has(cb.id) && (k === 0 || !giaAgito.has(inVista[k - 1].id)) ? `<div class="comb-sep comb-sep-round">↻ Hanno già agito in questo round <small>(${giaAgito.size})</small></div>` : '';
      const tastiSconfitto = (apri) => `<button class="btn-mini" data-azione="inc-sconfitto-apri" ${attr} data-cb="${cb.id}" title="${apri ? 'Mostra tutta la riga' : 'Comprimi la riga'}">${apri ? '▾ riapri' : '▴ comprimi'}</button><button class="btn-mini" data-azione="inc-sconfitto-ordine" ${attr} data-cb="${cb.id}" title="Riportalo al suo posto nell’ordine di iniziativa: i turni non lo saltano più">↺ nell’ordine</button>`;
      if (sconf && !sconfittiAperti.has(cb.id) && forza == null) {
        const ic = info(cb);
        return `${sep}<div class="comb plancia comb-compatto sconfitto${cb.id === inc.attivo ? ' attivo' : ''}" data-cb="${cb.id}">
          <span class="comb-iniz-mini" title="Iniziativa">${esc(cb.iniz ?? '—')}</span><span class="comb-nome-mini">${esc(ic.nome)}</span><b class="stato-pf">${esc(statoPf(ic, cb, inc))}</b>
          <span class="muto">PF ${ic.pf}${ic.pfMax ? `/${ic.pfMax}` : ''}</span><span class="inc-barra-spazio"></span>${tastiSconfitto(true)}
          <button class="btn-x" data-azione="inc-rimuovi" ${attr} data-cb="${cb.id}" title="Togli dal combattimento">×</button></div>`;
      }
      const i = info(cb);
      const perc = i.pfMax > 0 ? Math.max(0, Math.min(100, (i.pf / i.pfMax) * 100)) : 0;
      const stato = statoPf(i, cb, inc);
      const effettiCond = (nome) => cosaComporta(inc.sistema, nome);
      const condizioni = (cb.condizioni || []).map((x) => `<span class="chip chip-cond" title="${esc(effettiCond(x.nome))}">${inc.sistema === 'pf1' && eLivNeg(x) ? `<button class="btn-mini" data-azione="inc-liv-neg" ${attr} data-cb="${cb.id}" data-d="-1" title="Un livello negativo in meno">−</button> ${esc(x.nome)} <button class="btn-mini" data-azione="inc-liv-neg" ${attr} data-cb="${cb.id}" data-d="1" title="Un livello negativo in più">+</button>` : esc(x.nome)}${inc.sistema === 'sf' && dannoCond(x.nome) ? `<button class="btn-mini" data-azione="inc-cond-danno" ${attr} data-cb="${cb.id}" data-cond="${x.id}" title="Tira e applica i danni di questo turno">🎲 ${esc(dannoCond(x.nome))}</button>` : ''}${inc.sistema === 'pf1' || (inc.sistema === 'sf' && condSf(x.nome)) ? `<button class="btn-mini" data-azione="inc-cond-info" data-nome="${esc(x.nome)}" data-sistema="${esc(inc.sistema || 'pf1')}" title="Cosa comporta (dal wiki)">i</button>` : ''}${x.durata !== '' && x.durata != null ? ` <small>${x.durata} r</small>` : ''}<button class="chip-x" data-azione="inc-cond-x" ${attr} data-cb="${cb.id}" data-cond="${x.id}" title="Rimuovi">×</button></span>`).join('');
      const modificabile = !i.scheda;
      // Impreparato finché non agisce; sorpreso se non è consapevole durante il round di sorpresa
      const impr = impreparato(inc, cb);
      const sorpreso = (inc.fase === 'sorpresa' && cb.consapevole === false) || !!cb.sorpresoDnd;
      const mo = statDi(cb);
      // In Starfinder l'impreparato ha −2 alla CA invece di perdere la DES
      const v = modificabile ? variazioni(inc, cb) : null;
      const haCa = modificabile && cb.ca !== '' && cb.ca != null;
      const caImpr = impr ? (modificabile ? (haCa && (mo || inc.sistema === 'sf') ? n(cb.ca) + variazioni(inc, cb, ['Impreparato']).ca : '') : i.scheda === 'pf1' ? i.c.sorpresa : i.scheda === 'sf' ? (impreparatoSf(inc, cb) ? `${i.ca}/${i.cac}` : `${i.ca - 2}/${i.cac - 2}`) : '') : '';
      const caOra = haCa && v.ca ? n(cb.ca) + v.ca : '';
      const stati = `${sorpreso ? '<span class="badge badge-sorpreso" title="Non agisce nel round di sorpresa">sorpreso</span>' : ''}${impr ? `<span class="badge badge-impreparato" title="Non ha ancora agito: ${inc.sistema === 'sf' ? '−2 alla CA e niente reazioni' : 'niente bonus di DES alla CA'}${caImpr !== '' ? ` (CA ${caImpr})` : ''}">impreparato${caImpr !== '' ? ` · CA ${caImpr}` : ''}</span>` : ''}`;
      const attivoOra = cb.id === inc.attivo;
      const aperto = forza ?? (attivoOra ? !dettagliChiusi.has(cb.id) : dettagliAperti.has(cb.id));
      // Effetti a durata che hanno questo combattente tra i bersagli
      const suoiEffetti = (inc.effetti || []).filter((ef) => ef.bersagli.includes(cb.id)).map((ef) => {
        const r = ef.rimanenti === '' || ef.rimanenti == null ? null : n(ef.rimanenti);
        const inRound = ef.inRound !== false;
        return `<span class="chip chip-effetto chip-piccolo${inRound && r === 1 ? ' in-scadenza' : ''}" title="${esc(ef.nota || 'Effetto a durata')}">✨ ${esc(ef.nome)}${r == null ? '' : ` <b>${inRound ? `${r} r` : r >= 600 ? `~${Math.ceil(r / 600)} h` : `~${Math.ceil(r / 10)} min`}</b>`}</span>`;
      }).join('');
      const caCella = modificabile ? `<input type="number" class="mini" value="${esc(cb.ca ?? '')}" data-inc="combattenti#${cb.id}|ca" ${attr} data-tipo="numero" aria-label="CA">${caOra !== '' ? `<div class="comb-ca-ora ${v.ca < 0 ? 'cm-meno' : 'cm-piu'}" title="Con condizioni ed effetti: ${esc(v.perche('ca'))}. Finiti quelli, torna ${esc(cb.ca)}">→ <b>${caOra}</b></div>` : ''}`
        // PG con scheda: la CA si corregge qui anche durante lo scontro (scudo perso, incantesimo...), solo per questo scontro;
        // l'iniziativa solo prima che cominci
        : i.scheda !== 'vsb' ? `<input type="number" class="mini${fissato(cb.caFissa) ? ' cambiato' : ''}" value="${esc(cb.caFissa ?? '')}" placeholder="${esc(infoScheda(cb).ca)}" data-inc="combattenti#${cb.id}|caFissa" ${attr} data-tipo="numero" aria-label="CA" title="CA dalla scheda: ${esc(infoScheda(cb).ca)}. Scrivi un valore per questo scontro (vuoto = quello della scheda)">${i.scheda === 'sf' ? `<input type="number" class="mini${fissato(cb.cacFissa) ? ' cambiato' : ''}" value="${esc(cb.cacFissa ?? '')}" placeholder="${esc(infoScheda(cb).cac)}" data-inc="combattenti#${cb.id}|cacFissa" ${attr} data-tipo="numero" aria-label="CA cinetica" title="CA cinetica dalla scheda: ${esc(infoScheda(cb).cac)}">` : ''}
            ${!inc.round ? `<input type="number" class="mini${fissato(cb.inizFisso) ? ' cambiato' : ''}" value="${esc(cb.inizFisso ?? '')}" placeholder="${esc(segno(infoScheda(cb).modIniz))}" data-inc="combattenti#${cb.id}|inizFisso" ${attr} data-tipo="numero" aria-label="Modificatore d'iniziativa" title="Iniziativa dalla scheda: ${esc(segno(infoScheda(cb).modIniz))}. Scrivi un modificatore per questo scontro (vuoto = quello della scheda)">` : ''}`
          : i.scheda === 'sf' ? `<b${fissato(cb.caFissa) ? ' class="cambiato" title="Corretta nel tracker"' : ''}>${i.ca}</b><small class="muto">/${i.cac}</small>` : `<b${fissato(cb.caFissa) ? ' class="cambiato" title="Corretta nel tracker"' : ''}>${i.ca}</b>`;
      // Come compare sullo schermo dei giocatori: nella riga solo ciò che è attivo, tutti i tasti nei dettagli (▾)
      const tastiSchermo = (tutti) => [
        [true, 'inc-nascondi', cb.nascosto, cb.nascosto ? '🙈 nascosto' : '👁 visibile', cb.nascosto ? 'Nascosto: non compare sullo schermo dei giocatori. Clicca per rivelarlo' : 'Nascondilo dallo schermo dei giocatori (imboscata, invisibile)'],
        [ePng(cb), 'inc-parte', cb.parte === 'mostro', cb.parte === 'mostro' ? '⚔ nemico' : '🤝 alleato', cb.parte === 'mostro' ? 'PNG nemico dei PG: gli incantesimi come Preghiera lo trattano da nemico. Clicca per farlo alleato' : 'PNG alleato dei PG: gli incantesimi come Preghiera lo trattano da alleato. Clicca per farlo nemico'],
        [!i.pg, 'inc-ignoto', cb.ignoto, cb.ignoto ? '❓ sconosciuto' : '❓ identificato', cb.ignoto ? 'Sullo schermo compare come «Creatura misteriosa». Clicca quando i personaggi lo identificano' : 'Mostralo come «Creatura misteriosa» finché non viene identificato'],
        [true, 'inc-vita-schermo', vitaNascostaDi(cb) || (tutti && inc.vitaNascosta), vitaNascostaDi(cb) ? '💔 vita nascosta' : '❤ vita visibile', inc.vitaNascosta ? 'La salute è nascosta per tutti (menu «Schermo giocatori»)' : vitaNascostaDi(cb) ? 'Barra della vita nascosta sullo schermo dei giocatori. Clicca per mostrarla' : 'Nascondi la sua barra della vita sullo schermo dei giocatori'],
      ].filter(([si, az, acceso]) => si && (tutti || (az === 'inc-vita-schermo' ? vitaNascostaDi(cb) !== (parteDi(cb) === 'mostro') : acceso)))
        .map(([, az, acceso, testo, titolo]) => `<button class="btn-mini${acceso ? ' acceso' : ''}" data-azione="${az}" ${attr} data-cb="${cb.id}" title="${titolo}">${testo}</button>`).join('');
      const pfTemp = pfTempDi(cb, i) > 0;
      const areaQui = area?.camp === c.id;
      const inArea = areaQui && area.tiri.has(cb.id);
      const tsArea = inArea ? area.tiri.get(cb.id) : '';
      const strisciaArea = areaQui ? `<div class="comb-area${area.cura ? ' cura' : ''}">
          <button class="btn-mini${inArea ? ' acceso' : ''}" data-azione="inc-area-sel" ${attr} data-cb="${cb.id}" aria-pressed="${inArea}" title="${area.cura ? (inArea ? 'Non curarlo' : 'Curalo') : inArea ? 'Toglilo dall’area' : 'Mettilo nell’area dell’incantesimo o dell’effetto'}">${inArea ? '☑' : '☐'} ${area.cura ? 'da curare' : 'nell’area'}</button>
          ${inArea ? vociArea().map(([k, t, d]) => `<button class="btn-mini${tsArea === k ? ' acceso' : ''}" data-azione="inc-area-ts" ${attr} data-cb="${cb.id}" data-ts="${k}" aria-pressed="${tsArea === k}" title="${d}">${t}</button>`).join('') : ''}
          ${inArea ? `<span class="comb-area-quanto" data-ts="${tsArea}">${quantoArea(area.danno, tsArea)}</span>` : ''}
        </div>` : '';
      // Dettagli: tutti di seguito nell'elenco classico; nella vista a pannello le azioni e una parte alla volta
      const dettagli = () => {
        const scheda = `${i.scheda === 'pf1' ? schedaInCombattimento(i) : i.scheda === 'sf' ? schedaSfCombattimento(i) : i.scheda === 'dnd' ? schedaDndCombattimento(i) : i.scheda === 'vsb' ? schedaVsbCombattimento(i, cb, attr) : mo ? schedaMostro(cb, mo, v, inc, attr) : ''}`;
        const riepilogo = `${v?.cambia ? riepilogoCondizioni(v, mo, cb) : ''}`;
        const cond = `<div class="comb-cond">
            <select class="inc-cond-sel" title="Condizione dal wiki"><option value="">+ condizione…</option>${condizioniDi(inc.sistema).map((x) => `<option value="${esc(x)}" title="${esc(effettiCond(x))}">${esc(x)}</option>`).join('')}</select>
            <input class="inc-cond-nome" list="pf1-condizioni" placeholder="o scrivi"${inc.sistema === 'sf' ? ' title="Per Sanguinante e In Fiamme scegli la condizione e scrivi qui i danni, es. 1d6"' : ''}>
            <input class="inc-cond-durata mini" type="number" min="1" placeholder="round">
            <button class="btn-piccolo" data-azione="inc-cond" ${attr} data-cb="${cb.id}">+</button>
            ${(cb.condizioni || []).map((x) => effettiCond(x.nome) ? `<div class="cond-effetto"><b>${esc(x.nome)}</b>: ${esc(effettiCond(x.nome))}</div>` : '').join('')}
          </div>`;
        const altro = `<div class="comb-sotto comb-schermo"><span>Schermo dei giocatori:</span>${tastiSchermo(true)}</div>
          ${pfTemp ? '' : `<div class="comb-sotto">${campoPfTemp(cb, i, attr)}</div>`}
          ${modificabile ? `<div class="comb-sotto">Mod. iniziativa <input type="number" class="mini" value="${esc(cb.modIniz ?? '')}" data-inc="combattenti#${cb.id}|modIniz" ${attr} data-tipo="numero"> · PF max <input type="number" class="mini" value="${esc(cb.pfMax ?? '')}" data-inc="combattenti#${cb.id}|pfMax" ${attr} data-tipo="numero"></div>` : `<div class="comb-sotto">Mod. iniziativa <b>${segno(i.modIniz)}</b>${i.scheda === 'sf' ? ` · CAE <b>${i.ca}</b> / CAC <b>${i.cac}</b>` : ''}</div>`}`;
        const azioni = inc.fase ? pulsantiAzioni(inc, cb, attr) : '', volo = voloTracker(cb, inc, attr);
        if (!forza) return `<div class="comb-dettagli">${altro}${cond}${scheda}${riepilogo}${azioni}${volo}</div>`;
        const parte = parteScheda.get(c.id) || 'attacchi', quante = (cb.condizioni || []).length;
        return `<div class="comb-dettagli">${azioni}
          <div class="comb-parti" role="group" aria-label="Parti della scheda">${[['attacchi', 'Attacchi e tiri'], ['condizioni', `Condizioni${quante ? ` (${quante})` : ''}`], ['altro', `Altro${cb.volo ? ' 🪽' : ''}`]].map(([k, nome]) => `<button class="btn-linguetta${parte === k ? ' acceso' : ''}" data-azione="inc-parte-scheda" ${attr} data-k="${k}" aria-pressed="${parte === k}">${nome}</button>`).join('')}</div>
          ${parte === 'condizioni' ? cond + riepilogo : parte === 'altro' ? altro + volo : scheda || '<p class="muto">Nessuna statistica: questo combattente è stato scritto a mano.</p>'}</div>`;
      };
      const coloreVita = i.pfMax > 0 ? (perc > 50 ? 'verde' : perc > 25 ? 'gialla' : 'rossa') : 'verde';
      return `${sep}<div data-gr-id="${cb.id}" data-gr-pf="${i.pf}" data-gr-tipo="${tipiRecenti.get(cb.id) || ''}" class="comb plancia${sconf ? ' sconfitto' : ''}${attivoOra ? ' attivo' : ''}${cb.ritardo ? ' in-attesa' : ''}${stato ? ' a-terra' : ''}${sorpreso ? ' sorpreso' : ''}${aperto ? ' aperta' : ''}${forza ? ' comb-pannello' : ''}${inArea ? ` in-area${area.cura ? ' in-cura' : ''}` : ''}" data-cb="${cb.id}">
        <input class="comb-iniz" type="number" value="${esc(cb.iniz ?? '')}" data-inc="combattenti#${cb.id}|iniz" ${attr} data-tipo="numero" title="Iniziativa" placeholder="—">
        <div class="comb-nome">
          ${i.pg ? `<div class="comb-nome-riga">${i.p?.immagine && ctx.ritratto ? `<span class="ritratto ritratto-mini">${ctx.ritratto(i.p)}</span>` : ''}<a href="#/personaggio/${cb.pgId}${i.scheda === 'pf1' ? '/tavolo' : ''}">${esc(i.nome)}</a> <span class="badge ${i.tipo === 'PG' ? 'badge-pg' : ''}">${i.tipo}</span>${(inc.collegati || []).includes(cb.pgId) ? '<span class="badge-remoto" title="Collegato dal vivo dalla sua scheda (tablet o telefono)">📡</span>' : ''}</div>`
            : `<div class="comb-nome-riga">${cb.mostro || immagineMostroCb(cb) ? `<span class="ritratto ritratto-mostro"${immagineMostroCb(cb) ? '' : ` data-img-mostro="${esc(cb.mostro)}"`}>${immagineMostroCb(cb) ? `<img src="${immagineMostroCb(cb)}" alt="">` : '<span class="ritratto-iniziali">👹</span>'}</span>` : ''}<input value="${esc(cb.nome)}" data-inc="combattenti#${cb.id}|nome" ${attr} class="comb-nome-in"> <span class="badge badge-mostro">${cb.mostro ? 'Mostro' : 'PNG'}</span></div>`}
          <div class="comb-sotto">${sconf ? tastiSconfitto(false) : cb.inOrdine && statoPf(i, cb, inc) ? `<span class="badge" title="Riportato nell’ordine dal master">↺ nell’ordine</span>` : ''}${attivoOra && inc.fase && !cb.ritardo ? '<span class="badge badge-turno">▶ di turno</span>' : ''}${cb.tag ? `<span class="badge badge-tag" title="Tag sulla mappa">${esc(cb.tag)}</span>` : ''}${stati}${tastiSchermo(false)}
            ${cb.ritardo ? `<span class="badge badge-attesa" title="Ha ritardato l'iniziativa: i turni lo saltano finché non rientra">⏸ in attesa</span><button class="btn-piccolo primario" data-azione="inc-rientra" ${attr} data-cb="${cb.id}" title="Rientra adesso: agisce subito, e la sua iniziativa diventa quella del momento in cui rientra">▶ Agisce ora</button>` : ''}
            ${attivoOra && inc.fase && !cb.ritardo ? `<button class="primario btn-fine-turno" data-azione="inc-turno" ${attr} title="Finisce il turno di ${esc(nomeCb(cb))} e passa al prossimo (come «Turno successivo» in cima)">⏭ Fine turno</button>` : ''}
            ${attivoOra && inc.fase && !cb.ritardo ? `<button class="btn-piccolo" data-azione="inc-ritarda" ${attr} data-cb="${cb.id}" title="Ritarda l'iniziativa: resta in attesa e il turno passa al prossimo; rientra quando vuoi con «▶ Agisce ora»">⏸ Ritarda</button>` : ''}</div>
        </div>
        <div class="comb-ca" title="${impr && caImpr !== '' ? `Impreparato: CA ${caImpr}` : 'Classe Armatura'}">${caCella}</div>
        <div class="comb-pf">
          <div class="barra-pf pf-${coloreVita}"><span style="width:${perc}%"></span></div>
          ${i.psMax > 0 ? `<div class="muto">PS <b>${i.ps}</b> / ${i.psMax}</div>` : ''}${i.scheda === 'vsb'
            ? `<div title="Livelli di salute liberi (Vampiri: Secoli Bui); si segnano anche dalla scheda">Salute <b>${i.pf}</b> / ${i.pfMax} · ${esc(i.s.salute)}${i.s.penalita ? ` <small>${i.s.penalita}</small>` : ''}${stato ? ` <b class="stato-pf">${esc(stato)}</b>` : ''}</div>`
            : i.scheda && i.p
            ? `<div class="comb-pf-mod">${i.psMax > 0 ? 'PF ' : ''}<input type="number" class="mini" value="${i.pf}" data-pf-png="pf" data-cb="${cb.id}" ${attr} aria-label="PF attuali" title="PF attuali ${i.tipo === 'PG' ? 'del PG' : 'del PNG'}: scritti qui vanno sulla sua scheda"> / <input type="number" class="mini" min="1" value="${i.pfMax}" data-pf-png="pfMax" data-cb="${cb.id}" ${attr} aria-label="PF massimi" title="PF massimi ${i.tipo === 'PG' ? 'del PG' : 'del PNG'}: scritti qui vanno sulla sua scheda come PF «varie» in più o in meno (se non è ferito, resta al massimo)"> ${stato ? `<b class="stato-pf">${stato}</b>` : ''}</div>`
            : modificabile
            ? `<div class="comb-pf-mod"><input type="number" class="mini" value="${esc(cb.pf ?? '')}" data-inc="combattenti#${cb.id}|pf" ${attr} data-tipo="numero" aria-label="PF attuali" title="PF attuali: scrivili a mano"> / <input type="number" class="mini" min="0" value="${esc(cb.pfMax ?? '')}" data-inc="combattenti#${cb.id}|pfMax" ${attr} data-tipo="numero" aria-label="PF massimi" title="PF massimi: scrivili a mano (se non è ancora ferito, cambiano anche gli attuali)"> ${stato ? `<b class="stato-pf">${stato}</b>` : ''}</div>`
            : `<div>${i.psMax > 0 ? 'PF ' : ''}<b>${i.pf}</b> / ${i.pfMax || '?'} ${stato ? `<b class="stato-pf">${stato}</b>` : ''}</div>`}
          ${pfTemp ? campoPfTemp(cb, i, attr) : ''}
        </div>
        <div class="comb-effetti">${condizioni}${suoiEffetti}${!aperto && cb.volo ? chipVolo(cb, inc) : ''}${condizioni || suoiEffetti || (!aperto && cb.volo) || !aperto ? '' : '<span class="muto comb-vuoto">—</span>'}
          ${!aperto ? `<button class="btn-mini comb-cond-apri${condAperte.has(cb.id) ? ' acceso' : ''}" data-azione="inc-cond-apri" ${attr} data-cb="${cb.id}" aria-expanded="${condAperte.has(cb.id)}" title="${inc.round ? 'Aggiungi una condizione (con i round di durata, se serve)' : 'Condizione già presente prima dello scontro (es. prono, invisibile, spaventato)'}">+ condizione</button>` : ''}</div>
        <div class="comb-azioni">
          <input type="text" inputmode="text" class="inc-quanti mini" placeholder="−12 / +8" aria-label="Danno o cura" title="Scrivi −12 per un danno o +8 per una cura e premi Invio (senza segno è un danno); oppure scrivi il numero e usa − o +">
          <button data-azione="inc-pf" data-segno="-1" ${attr} data-cb="${cb.id}" title="Danno: toglie i PF scritti a sinistra (tasto D per chi è di turno)" aria-label="Danno">${forza ? '− Danno' : '−'}</button>
          ${inc.sistema === 'sf' ? `<button data-azione="inc-pf" data-segno="-1" data-nonletale="1" ${attr} data-cb="${cb.id}" title="Danno non letale: a 0 PF resta privo di sensi ma stabile" aria-label="Danno non letale">− NL</button>` : ''}
          <button data-azione="inc-pf" data-segno="1" ${attr} data-cb="${cb.id}" title="Cura: aggiunge i PF scritti a sinistra (tasto C per chi è di turno)" aria-label="Cura">${forza ? '+ Cura' : '+'}</button>
        </div>
        ${forza ? '' : `<button class="btn-mini comb-apri" data-azione="inc-dettagli" ${attr} data-cb="${cb.id}" aria-expanded="${aperto}" title="${aperto ? 'Chiudi i dettagli' : 'Tiri, azioni, volo e condizioni'}">${aperto ? '▴' : '▾'}</button>`}
        <button class="btn-x" data-azione="inc-rimuovi" ${attr} data-cb="${cb.id}" title="Togli dal combattimento">×</button>
        ${inc.sistema === 'sf' ? riquadroFerito(i, cb, inc, attr) : ''}
        ${!aperto && condAperte.has(cb.id) ? `<div class="comb-cond comb-cond-rapida" data-cb="${cb.id}"><select class="inc-cond-sel"><option value="">+ condizione…</option>${condizioniDi(inc.sistema).map((x) => `<option value="${esc(x)}" title="${esc(effettiCond(x))}">${esc(x)}</option>`).join('')}</select><input class="inc-cond-nome mini" list="pf1-condizioni" placeholder="o scrivi"><input class="inc-cond-durata mini" type="number" min="1" placeholder="round"><button class="btn-piccolo" data-azione="inc-cond" ${attr} data-cb="${cb.id}" title="Aggiungi la condizione">Aggiungi</button></div>` : ''}
        ${strisciaArea}
        ${aperto ? dettagli() : ''}
      </div>`;
    };
    const righe = pannello ? '' : inVista.map((cb, k) => rigaComb(cb, k)).join('');
    // Riga compatta dell'elenco a sinistra (i membri di un gruppo di mostri vicini stanno in una riga sola)
    const rigaLista = (cb, k) => {
      const sconf = giu.has(cb.id);
      const sep = sconf && (k === 0 || !giu.has(inVista[k - 1].id)) ? `<div class="comb-sep">💀 Fuori combattimento <small>(${giu.size})</small></div>`
        : giaAgito.has(cb.id) && (k === 0 || !giaAgito.has(inVista[k - 1].id)) ? `<div class="comb-sep comb-sep-round">↻ Hanno già agito <small>(${giaAgito.size})</small></div>` : '';
      const i = info(cb);
      const perc = i.pfMax > 0 ? Math.max(0, Math.min(100, (i.pf / i.pfMax) * 100)) : 0;
      const colore = i.pfMax > 0 ? (perc > 50 ? 'verde' : perc > 25 ? 'gialla' : 'rossa') : 'verde';
      const stato = statoPf(i, cb, inc);
      const ca = caAttuale(inc, cb);
      const areaQui = area?.camp === c.id, inArea = areaQui && area.tiri.has(cb.id), tsArea = inArea ? area.tiri.get(cb.id) : '';
      const cond = [...(cb.condizioni || []).map((x) => `<span class="chip chip-cond chip-piccolo" title="${esc(cosaComporta(inc.sistema, x.nome))}">${esc(x.nome)}${x.durata ? ` <b>${x.durata}</b>` : ''}</span>`),
        ...(inc.effetti || []).filter((ef) => ef.bersagli.includes(cb.id)).map((ef) => `<span class="chip chip-effetto chip-piccolo" title="${esc(ef.nota || 'Effetto a durata')}">✨ ${esc(ef.nome)}</span>`)].join('');
      return `${sep}<div data-gr-id="${cb.id}" data-gr-pf="${i.pf}" data-gr-tipo="${tipiRecenti.get(cb.id) || ''}" class="comb comb-lista${cb.id === inc.attivo ? ' attivo' : ''}${cb.id === sel ? ' selez' : ''}${sconf ? ' sconfitto' : ''}${cb.ritardo ? ' in-attesa' : ''}${inArea ? ` in-area${area.cura ? ' in-cura' : ''}` : ''}" data-cb="${cb.id}">
        <span class="comb-iniz-mini" title="Iniziativa">${esc(cb.iniz ?? '—')}</span>
        <button class="comb-lista-nome" data-azione="inc-seleziona" ${attr} data-cb="${cb.id}" title="Mostra la sua scheda a destra">${k < 9 ? `<kbd>${k + 1}</kbd> ` : ''}${ritrattoMini(cb, i)}${cb.id === inc.attivo ? '▶ ' : ''}${esc(i.nome)}${cb.nascosto ? ' 🙈' : ''}${cb.ritardo ? ' ⏸' : ''}</button>
        <span class="comb-lista-ca" title="Classe Armatura (con condizioni ed effetti)">${ca === '' ? '' : `CA <b>${ca}</b>`}</span>
        <span class="comb-lista-pf"><span class="barra-pf pf-${colore}"><span style="width:${perc}%"></span></span><small>${i.pf}${i.pfMax ? `/${i.pfMax}` : ''}${stato ? ` <b class="stato-pf">${esc(stato)}</b>` : ''}</small></span>
        <span class="comb-lista-cond">${cond}</span>
        ${areaQui ? `<div class="comb-area${area.cura ? ' cura' : ''}"><button class="btn-mini${inArea ? ' acceso' : ''}" data-azione="inc-area-sel" ${attr} data-cb="${cb.id}" aria-pressed="${inArea}">${inArea ? '☑' : '☐'} ${area.cura ? 'da curare' : 'colpito'}</button>
          ${inArea ? vociArea().map(([kk, t, d]) => `<button class="btn-mini${tsArea === kk ? ' acceso' : ''}" data-azione="inc-area-ts" ${attr} data-cb="${cb.id}" data-ts="${kk}" title="${d}">${t}</button>`).join('') : ''}
          ${inArea ? `<span class="comb-area-quanto" data-ts="${tsArea}">${quantoArea(area.danno, tsArea)}</span>` : ''}</div>` : ''}
      </div>`;
    };
    const rigaGruppo = (membri, k) => {
      const primo = membri[0];
      const ca = caAttuale(inc, primo);
      const diversi = new Set(membri.map(immagineMostroCb)).size > 1; // immagini diverse: ognuno la sua
      return `<div class="comb comb-lista comb-gruppo-riga${membri.some((x) => x.id === inc.attivo) ? ' attivo' : ''}${membri.some((x) => x.id === sel) ? ' selez' : ''}" data-cb="${primo.id}">
        <span class="comb-iniz-mini" title="Iniziativa">${esc(primo.iniz ?? '—')}</span>
        <span class="comb-lista-nome">${diversi ? '' : ritrattoMini(primo, info(primo))}<b>${esc(nomeCb(primo).replace(/\s+\d+$/, ''))} ×${membri.length}</b>${membri.some((x) => x.id === inc.attivo) ? ' ▶' : ''}</span>
        <span class="comb-lista-ca">${ca === '' ? '' : `CA <b>${ca}</b>`}</span>
        <span class="comb-membri">${membri.map((x, j) => {
          const i = info(x);
          const perc = i.pfMax > 0 ? Math.max(0, Math.min(100, (i.pf / i.pfMax) * 100)) : 0;
          const colore = perc > 50 ? 'verde' : perc > 25 ? 'gialla' : 'rossa';
          return `<button class="comb-membro${x.id === inc.attivo ? ' attivo' : ''}${x.id === sel ? ' selez' : ''}" data-azione="inc-seleziona" ${attr} data-cb="${x.id}" data-gr-id="${x.id}" data-gr-pf="${i.pf}" data-gr-tipo="${tipiRecenti.get(x.id) || ''}" title="${esc(i.nome)}: PF ${i.pf}/${i.pfMax}${(x.condizioni || []).length ? ` · ${esc(x.condizioni.map((y) => y.nome).join(', '))}` : ''}">
            ${k + j < 9 ? `<kbd>${k + j + 1}</kbd>` : ''}${diversi ? ritrattoMini(x, i) : ''}<span class="barra-pf pf-${colore}"><span style="width:${perc}%"></span></span><small>n° ${esc(String(i.nome).match(/\d+$/)?.[0] || String(j + 1))} · ${i.pf}/${i.pfMax} PF</small></button>`;
        }).join('')}</span>
      </div>`;
    };
    const elencoPannello = () => {
      let out = '';
      for (let k = 0; k < inVista.length; k++) {
        const cb = inVista[k];
        const membri = [cb];
        while (cb.gruppo && area?.camp !== c.id && !giu.has(cb.id) && k + membri.length < inVista.length) {
          const y = inVista[k + membri.length];
          if (y.gruppo !== cb.gruppo || giu.has(y.id) || giaAgito.has(y.id) !== giaAgito.has(cb.id)) break;
          membri.push(y);
        }
        if (membri.length > 1) {
          const sep = giaAgito.has(cb.id) && (k === 0 || !giaAgito.has(inVista[k - 1].id)) ? `<div class="comb-sep comb-sep-round">↻ Hanno già agito <small>(${giaAgito.size})</small></div>` : '';
          out += sep + rigaGruppo(membri, k);
          k += membri.length - 1;
        } else out += rigaLista(cb, k);
      }
      return out;
    };
    const scelto = inc.combattenti.find((x) => x.id === sel);
    const vistaPannello = () => `<div class="inc-pannello">
        <div class="inc-lista">${elencoPannello()}</div>
        <div class="inc-dettaglio">${scelto ? `${scelto.id !== inc.attivo ? `<div class="muto inc-dett-testa">Scheda di <b>${esc(nomeCb(scelto))}</b> · <button class="btn-mini" data-azione="inc-seleziona" ${attr} data-cb="${esc(inc.attivo || '')}">torna a chi è di turno</button></div>` : ''}${rigaComb(scelto, 0, true)}` : '<p class="muto">Scegli un combattente dall\'elenco.</p>'}</div>
      </div>`;
    const attivo = inc.combattenti.find((x) => x.id === inc.attivo);
    // Dopo lo scontro: la bozza appena scritta si apre da qui
    const bz = !inc.fase && c.ultimaBozza?.vista && ctx.sessione ? ctx.sessione(c.ultimaBozza.sessione) : null;
    const notaBozza = bz ? `<div class="inc-avviso inc-bozza"><span>📝 «${esc(c.ultimaBozza.titolo)}» è nel diario, sessione ${esc(bz.nome)}</span><a class="bottone primario" href="#/sessione/${esc(bz.id)}/modifica">Apri e completa</a><button class="chip-x" data-azione="inc-bozza-x" ${attr} title="Nascondi">×</button></div>` : '';
    const menuAperto = menuSchermo.has(c.id), vistaAperta = menuVista.has(c.id);
    const nascosti = inc.combattenti.filter((cb) => cb.nascosto).length;
    const mancaIniz = inc.combattenti.some((cb) => cb.iniz === '' || cb.iniz == null);
    const dalVivo = ctx.pannelloDalVivo ? ctx.pannelloDalVivo(c) : '';
    const dalVivoAperto = /dv-master aperta/.test(dalVivo);
    // Barra del danno o della cura ad area: sta nella testata fissa, così «Applica» resta a portata scorrendo
    const areaBarra = area?.camp === c.id ? (() => {
        const dentro = inc.combattenti.filter((cb) => area.tiri.has(cb.id));
        const chiCurare = (cb) => {
          const i = info(cb), ts = area.tiri.get(cb.id);
          return `<button class="inc-bersaglio${ts ? ' acceso' : ''}" data-azione="inc-area-sel" ${attr} data-cb="${cb.id}" aria-pressed="${!!ts}" title="${ts ? 'Non curarlo' : 'Curalo'}">${ts ? '☑' : '☐'} <b>${esc(nomeCb(cb))}</b>${i.pfMax > 0 ? ` <span class="${i.pf < i.pfMax ? 'ferito' : 'muto'}">${i.pf}/${i.pfMax}</span>` : ''}${ts === 'superato' ? ' · metà' : ''}</button>`;
        };
        const gruppo = (titolo, l) => (l.length ? `<div class="inc-bersagli" role="group" aria-label="${titolo}"><span class="muto">${titolo}</span>${l.map(chiCurare).join('')}</div>` : '');
        const amici = inc.combattenti.filter((cb) => !nemicoArea(cb));
        if (area.cura) return `<div class="inc-barra inc-area inc-area-cura">
        <b>💚 Cura ad area</b>
        <label>PF <input type="number" class="mini" min="0" id="inc-area-danno-${c.id}" data-area-danno="${c.id}" value="${esc(area.danno ?? '')}" placeholder="0" aria-label="PF da curare a ognuno"></label>
        <span class="muto">a ognuno. Chi curare:</span>
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="pg" title="Solo i personaggi dei giocatori">PG</button>
        ${amici.some((cb) => !pgArea(cb)) ? `<button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="alleati" title="PG, compagni e PNG alleati">PG e alleati</button>` : ''}
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="tutti">Tutti</button>
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="nessuno">Nessuno</button>
        <span class="inc-barra-spazio"></span>
        <span class="muto">${dentro.length ? `${dentro.length} da curare` : 'nessuno scelto'}</span>
        <button class="primario btn-cura" data-azione="inc-area-applica" ${attr} ${dentro.length ? '' : 'disabled'} title="Cura tutti quelli scelti (un solo Annulla la toglie)">💚 Cura</button>
        <button class="btn-piccolo" data-azione="inc-area-cura" ${attr} title="Chiudi senza curare (Esc)">Chiudi</button>
        ${gruppo(amici.every(pgArea) ? 'PG' : 'PG e alleati', amici)}${gruppo('Altri', inc.combattenti.filter(nemicoArea))}
      </div>`;
        return `<div class="inc-barra inc-area">
        <b>💥 Danno ad area</b>
        <label>Danno <input type="number" class="mini" min="0" id="inc-area-danno-${c.id}" data-area-danno="${c.id}" value="${esc(area.danno ?? '')}" placeholder="0" aria-label="Danno ad area"></label>
        <span class="muto">Spunta chi è colpito (☐ nell’area) e il suo tiro salvezza: superato = metà, per difetto.</span>
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="nemici">Tutti i nemici</button>
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="tutti">Tutti</button>
        <button class="btn-piccolo" data-azione="inc-area-chi" ${attr} data-chi="nessuno">Nessuno</button>
        <span class="inc-barra-spazio"></span>
        <span class="muto">${dentro.length ? `${dentro.length} nell’area` : 'nessuno nell’area'}</span>
        <button class="primario btn-danno" data-azione="inc-area-applica" ${attr} ${dentro.length ? '' : 'disabled'} title="Applica il danno a tutti quelli nell’area (un solo Annulla lo toglie)">💥 Applica</button>
        <button class="btn-piccolo" data-azione="inc-area" ${attr} title="Chiudi senza applicare (Esc)">Chiudi</button>
      </div>`; })() : '';
    const fasce = () => ({ aggiungi: `<div class="inc-aggiungi">
      <h3 class="inc-sotto-titolo">➕ Aggiungi al combattimento</h3>
      ${daAggiungere.length ? `<div class="inc-pg"><span class="muto">PG:</span> ${daAggiungere.map((p) => `<button class="btn-piccolo" data-azione="inc-pg" ${attr} data-pg="${p.id}">+ ${esc(p.nome)}</button>`).join('')}
        ${daAggiungere.length > 1 ? `<button class="btn-piccolo" data-azione="inc-pg" ${attr} data-pg="*">+ Tutti i PG</button>` : ''}</div>` : ''}
      ${pngDa(c).length ? `<div class="inc-pg"><span class="muto">PNG della campagna:</span>
        <select id="inc-png-${c.id}">${opz(pngDa(c).map((p) => [p.id, p.nome + (p.immagine ? ' 🖼' : '')]))}</select>
        <button class="btn-piccolo" data-azione="inc-png" ${attr}>+ Aggiungi PNG</button></div>` : ''}
      ${compagniDa(c).length ? `<div class="inc-pg"><span class="muto">Compagni:</span> <button class="btn-piccolo" data-azione="inc-compagni" ${attr}>+ Compagni dei PG (${compagniDa(c).length})</button></div>` : ''}
      <form class="riga-form inc-mostro" data-form="inc-mostro" autocomplete="off">
        <input type="hidden" name="camp" value="${c.id}">
        <input name="nome" list="pf1-bestiario" placeholder="Mostro o PNG (es. Goblin): scrivi per cercare nel bestiario" required>
        ${window.MostriDnd?.scelta(sistemaDi(c)) || ''}
        <label>Quanti <input name="qta" type="number" min="1" max="30" value="1"></label>
        <label title="Per i mostri del bestiario si riempiono da soli: lascia vuoto">Iniz <input name="modIniz" type="number" placeholder="auto"></label>
        <label title="Per i mostri del bestiario si riempiono da soli: lascia vuoto">CA <input name="ca" type="number" placeholder="auto"></label>
        <label title="Vuoto = PF medi del bestiario; un'espressione (es. 2d8+4) si tira">PF <input name="pf" placeholder="medi o 2d8+4"></label>
        <label class="pf-chk" title="Tira i dadi vita del bestiario per ogni mostro invece dei PF medi"><input type="checkbox" name="tira"> tira i PF</label>
        <label class="pf-chk" title="Un solo tiro d'iniziativa per tutti i mostri uguali, anche quelli aggiunti dopo: agiscono di fila (e nella vista a pannello sta in una riga sola)"><input type="checkbox" name="inizGruppo" checked> stessa iniziativa</label>
        <label title="Un nome per ogni mostro, separati da virgola (es. Capo, Arciere, Sentinella). Vuoto = numerati: Goblin 1, Goblin 2…">Nomi <input name="nomi" placeholder="facoltativi, separati da virgola"></label>
        <button>Aggiungi</button>
      </form>
      ${testoPe(inc.sistema, inc.combattenti.map((cb) => cb.mostro || pngNemico(cb)?.chiave).filter(Boolean), inc.combattenti.filter((cb) => cb.pgId && !pngNemico(cb)).map((cb) => ctx.personaggio(cb.pgId)))}
      </div>`,
    scontri: scontri.sezione(c, inc, attr),
    vivo: dalVivoAperto ? '' : dalVivo,
    musica: sezioneMusica(c, attr),
    forge: window.Forge?.sezione(c) || '' });
    // Vista a pannello: gli strumenti stanno in linguette sotto l'elenco e la scheda, aperti uno alla volta
    const strumenti = () => {
      const f = fasce(), aperta = linguettaDi(c.id), effetti = (inc.effetti || []).length;
      const mappa = scena_.nelTracker(c) + scontri.mappaInCampo(c, inc);
      const voci = [['effetti', `✨ Effetti${effetti ? ` (${effetti})` : ''}`, () => sezioneScontro(c, inc, attr, 'effetti')],
        ['registro', '📜 Registro', () => sezioneScontro(c, inc, attr, 'registro')],
        ['aggiungi', '➕ Aggiungi', () => window.Fasce.disponi({ aggiungi: f.aggiungi, scontri: f.scontri })],
        ['mappa', `🗺 Mappa${mappa.trim() ? ' •' : ''}`, () => mappa.trim() ? mappa : `<p class="muto">Nessuna mappa in campo. Le mappe si preparano negli scontri («➕ Aggiungi») o nella pagina <a href="#/campagna/${c.id}/scena">Scena</a>.</p>`],
        ['musica', '🎵 Musica', () => window.Fasce.disponi({ musica: f.musica, forge: f.forge })],
        ['schermo', `🖥 Schermo giocatori${dalVivoAperto ? ' 📡' : ''}`, () => menuDelloSchermo() + dalVivo]];
      const scelta = voci.find(([k]) => k === aperta);
      return `<div class="inc-linguette" role="group" aria-label="Strumenti del master">${voci.map(([k, nome]) => `<button class="btn-linguetta${k === aperta ? ' acceso' : ''}" data-azione="${k === 'schermo' ? 'inc-menu-schermo' : 'inc-linguetta'}" ${attr} data-k="${k}" aria-expanded="${k === aperta}">${nome}</button>`).join('')}</div>
        ${scelta ? `<div class="inc-strumento" data-strumento="${aperta}">${scelta[2]()}</div>` : ''}`;
    };
    const menuDelloSchermo = () => `<div class="inc-barra inc-schermo-extra">
        <button class="btn-piccolo" data-azione="inc-schermo" ${attr} title="Apre il tracker in una seconda finestra da spostare su un altro monitor per i giocatori">🖥 Apri la finestra</button>
        <button class="btn-piccolo" data-azione="inc-sfondo" ${attr} title="Immagine di sfondo dietro il tracker e lo schermo dei giocatori (scurita per leggere bene)">🌄 ${inc.sfondo ? 'Cambia sfondo' : 'Immagine di sfondo'}</button>
        ${inc.sfondo ? `<button class="btn-piccolo" data-azione="inc-sfondo-x" ${attr} title="Togli l’immagine di sfondo">× sfondo</button>` : ''}
        <button class="btn-piccolo${inc.vitaNascosta ? '' : ' acceso'}" data-azione="inc-vita-schermo" ${attr} title="Barre della vita sullo schermo dei giocatori: spegnile per tutti. Di base quelle dei nemici sono nascoste: le mostri (o nascondi) una per una dai dettagli (▾) di ogni riga">❤ Salute sullo schermo: <b>${inc.vitaNascosta ? 'no' : 'sì'}</b></button>
        <button class="btn-piccolo${inc.tiriPubblici ? ' acceso' : ''}" data-azione="inc-tiri-pubblici" ${attr} title="Durante lo scontro i tiri che fai (anche dei mostri) compaiono sullo schermo dei giocatori">🎲 Tiri sullo schermo: <b>${inc.tiriPubblici ? 'sì' : 'no'}</b></button>
        ${pannelloScene(c, inc, attr)}
        <span class="inc-suono-turno">${cursoreTurno()}</span>
        <span class="inc-msg-campo"><input id="inc-msg-${c.id}" class="pf-largo" value="${esc(inc.messaggio || '')}" placeholder="Messaggio da mostrare (es. «Il ponte crolla tra 2 round!»)">
        <button class="btn-piccolo" data-azione="inc-messaggio" ${attr}>📢 Mostra</button></span>
      </div>`;
    const classico = () => `${dalVivoAperto ? dalVivo : ''}
      ${sezioneScontro(c, inc, attr)}
      <div class="lista-comb${inc.dueColonne && inc.combattenti.length > 1 ? ' due-colonne' : ''}">${righe ? `<div class="comb-testa" aria-hidden="true"><span>Iniz</span><span>Nome</span><span>CA</span><span>Punti ferita</span><span>Condizioni ed effetti</span><span>Danno / cura</span><span></span><span></span></div>` : ''}${righe ||'<p class="vuoto">Nessuno in combattimento. Aggiungi i PG e i mostri qui sotto, poi tira l\'iniziativa.</p>'}</div>
      ${inc.fase ? `<details class="inc-strumenti"${strumentiAperti.has(c.id) ? ' open' : ''}><summary data-azione="inc-strumenti" ${attr}>🧰 Aggiungi combattenti · scontri preparati · campagna online · musica</summary>` : ''}
      ${window.Fasce.disponi(fasce())}
      ${inc.fase ? '</details>' : ''}
      ${scena_.nelTracker(c)}
      ${scontri.mappaInCampo(c, inc)}`;
    const tastoTermina = `<button class="pericolo inc-termina" data-azione="inc-termina" ${attr} title="Chiude lo scontro e prepara il riassunto" aria-label="Termina incontro"><span class="testo-medio">Termina</span></button>`;
    const tastoTurno = `${inc.fase ? `<button class="primario" data-azione="inc-turno" ${attr} title="Passa a chi viene dopo (Spazio o N)" aria-label="Turno successivo">Turno <span class="testo-medio">successivo</span> →</button>` : `<button class="primario" data-azione="inc-prepara" ${attr} aria-label="Inizia lo scontro">⚔ Inizia <span class="testo-medio">lo scontro</span></button>`}`;
    return `${notaBozza}<div class="inc-testata"><div class="inc-barra inc-barra-turno${pannello ? ' inc-barra-unica' : ''}">
        ${inc.fase && attivo ? `<div class="gr-ritratto-turno gr-parte-${parteDi(attivo) === 'mostro' ? 'nemico' : 'alleato'}" title="Di turno: ${esc(nomeCb(attivo))}">${immagineCb(attivo, info(attivo))}</div>` : ''}
        <div class="inc-round">${inc.fase === 'sorpresa' ? '<b>Round di sorpresa</b>' : `Round <b>${inc.round || '—'}</b>`}${attivo ? `<div class="muto inc-turno-di">turno di <b>${esc(nomeCb(attivo))}</b></div>` : ''}${inc.fase && attivo ? (() => { const p = prossimi(inc); return p.length ? `<div class="muto inc-poi" title="Chi viene dopo, in ordine di iniziativa (saltando chi ritarda o è fuori combattimento)">poi ${p.map((x) => `<span class="inc-poi-nome">${esc(nomeCb(x))}</span>`).join(' · ')}</div>` : ''; })() : ''}</div>
        ${pannello ? '' : tastoTurno}
        ${mancaIniz ? `<button data-azione="inc-iniziativa" ${attr} title="Tira l’iniziativa di chi non ce l’ha ancora (I)" aria-label="Tira iniziativa">🎲 <span class="testo-stretto">Tira iniziativa</span></button>` : ''}
        ${(() => { const da = ctx.daAnnullare?.(c.id) || ''; return `<button data-azione="inc-annulla" ${attr} title="${da ? `Annulla: ${esc(da)} (Ctrl+Z)` : 'Niente da annullare'}" aria-label="Annulla" ${da ? '' : 'disabled'}>↩ <span class="testo-medio">Annulla</span></button>`; })()}
        <button class="${area?.camp === c.id && !area.cura ? 'acceso' : ''}" data-azione="inc-area" ${attr} aria-pressed="${area?.camp === c.id && !area.cura}" title="Danno ad area: scegli chi è colpito, scrivi il danno una volta e applicalo a tutti (tasto A)" aria-label="Danno ad area">💥 <span class="testo-stretto">Area</span></button>
        <button class="${area?.camp === c.id && area.cura ? 'acceso' : ''}" data-azione="inc-area-cura" ${attr} aria-pressed="${!!(area?.camp === c.id && area.cura)}" title="Cura ad area: scegli chi curare, scrivi i PF una volta e applicali a tutti (tasto G)" aria-label="Cura ad area">💚 <span class="testo-stretto">Cura</span></button>
        <span class="inc-barra-spazio"></span>
        ${pannello ? '' : `<button class="${vistaAperta ? 'acceso' : ''}" data-azione="inc-menu-vista" ${attr} aria-expanded="${vistaAperta}" title="Come si vede il tracker: ordine, colonne, pannello, tasti grandi, scorciatoie" aria-label="Vista">⚙ <span class="testo-medio">Vista</span> <span class="testo-stretto">${vistaAperta ? '▴' : '▾'}</span></button>
        <button class="${menuAperto ? 'acceso' : ''}" data-azione="inc-menu-schermo" ${attr} aria-expanded="${menuAperto}" title="Finestra per i giocatori, scena, sfondo, messaggio, salute e tiri sullo schermo" aria-label="Schermo giocatori">🖥 <span class="testo-largo">Schermo giocatori</span> <span class="testo-stretto">${menuAperto ? '▴' : '▾'}</span></button>`}
        ${inc.messaggio ? `<span class="chip inc-msg-ora" title="Messaggio sullo schermo dei giocatori">📢 ${esc(inc.messaggio)}<button class="chip-x" data-azione="inc-messaggio-x" ${attr} title="Togli il messaggio">×</button></span>` : ''}
        ${nascosti ? `<button class="btn-piccolo acceso" data-azione="inc-rivela" ${attr} title="Compaiono tutti sullo schermo dei giocatori">👁 Rivela i nascosti (${nascosti})</button>` : ''}
        ${pannello ? `${tastoTurno}
        <button class="${vistaAperta ? 'acceso' : ''}" data-azione="inc-menu-vista" ${attr} aria-expanded="${vistaAperta}" title="Altro: come si vede il tracker, tasti grandi, scorciatoie, termina lo scontro" aria-label="Altro">⚙ <span class="testo-largo">Altro</span> ${vistaAperta ? '▴' : '▾'}</button>` : tastoTermina}
      </div>
      ${vistaAperta ? `<div class="inc-barra inc-vista-extra">
        <button class="${inc.inCima !== false ? 'acceso' : ''}" data-azione="inc-in-cima" ${attr} title="${inc.inCima !== false ? 'Chi è di turno sta in cima all’elenco (chi ha già agito va in fondo): clic per tenere l’ordine fisso di iniziativa' : 'Ordine fisso di iniziativa: clic per mettere in cima chi è di turno'}">${inc.inCima !== false ? '⤒ Di turno in cima' : '☰ Ordine fisso'}</button>
        <button class="${inc.dueColonne ? 'acceso' : ''}" data-azione="inc-colonne" ${attr} title="${inc.dueColonne ? 'Torna a una colonna sola' : 'Mette i combattenti su due colonne, in forma compatta, quando sono tanti, anche sullo schermo dei giocatori (l’ordine di iniziativa scende nella prima colonna e continua nella seconda)'}">${inc.dueColonne ? '▤ Una colonna' : '▥ Due colonne'}</button>
        ${inc.fase ? `<button class="${pannello ? 'acceso' : ''}" data-azione="inc-vista" ${attr} title="${pannello ? 'Vista a pannello: elenco compatto a sinistra e scheda a destra. Clic per l\'elenco classico' : 'Elenco classico. Clic per la vista a pannello (elenco compatto + scheda)'}">▥ Pannello</button>` : ''}
        <button class="${inc.grande ? 'acceso' : ''}" data-azione="inc-grande" ${attr} title="Pulsanti e testi più grandi, per il tablet o lo schermo a sfioramento">🖐 Tablet</button>
        <button class="btn-piccolo" data-azione="inc-tasti" ${attr} title="Scorciatoie da tastiera (?)" aria-label="Scorciatoie da tastiera">⌨${pannello ? ' Scorciatoie' : ''}</button>
        ${pannello ? `<span class="inc-barra-spazio"></span>${tastoTermina}` : ''}
      </div>` : ''}
      ${areaBarra}</div>
      ${menuAperto && !pannello ? menuDelloSchermo() : ''}
      ${inc.fase && attivo && inc.promemoria?.cb === inc.attivo && inc.promemoria.voci?.length ? `<div class="inc-avviso inc-promemoria"><span>📌 <b>Turno di ${esc(nomeCb(attivo))}</b>: ${inc.promemoria.voci.map(esc).join(' · ')}</span></div>` : ''}
      ${fine.sezione(c, inc, attr)}
      ${pannello ? `${sezioneScontro(c, inc, attr, 'avvisi')}${vistaPannello()}${strumenti()}` : classico()}
      ${sistemaDi(c) ? `<datalist id="pf1-bestiario">${bestiario(sistemaDi(c)).map((m) => `<option value="${esc(m[0])}">${window.MostriDnd?.sotto(m) ? `${window.MostriDnd.sotto(m)} · ` : ''}GS ${esc(m[1])} · ${esc(m[3])}</option>`).join('')}</datalist>` : ''}
      ${aiutoTasti ? `<div class="tasti-fondo" data-azione="inc-tasti" ${attr}><div class="tasti-box" role="dialog" aria-label="Scorciatoie da tastiera">
        <h3>⌨ Scorciatoie del tracker</h3>
        ${gruppiTasti().map((g) => `<h4>${esc(g.dove)}</h4><dl>${g.tasti.map(([k, d]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(d)}</dd>`).join('')}</dl>`).join('')}
        <p class="muto"><a href="#/help">Tutte le scorciatoie dell’app</a></p>
        <p class="muto">Non valgono mentre scrivi in un campo. Clicca o premi Esc per chiudere.</p></div></div>` : ''}
      <datalist id="pf1-condizioni">${condizioniDi(inc.sistema).map((x) => `<option value="${x}">`).join('')}</datalist>`;
  }

  // PNG della campagna non ancora nello scontro
  function pngDa(c) {
    const presenti = new Set(incontroDi(c).combattenti.map((x) => x.pgId).filter(Boolean));
    return ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PNG' && !presenti.has(p.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  }
  // Compagni (animale, famiglio, eidolon) dei PG con scheda PF1 non ancora in combattimento
  function compagniDa(c) {
    const inc = incontroDi(c);
    const presenti = new Set(inc.combattenti.map((x) => x.compagnoId).filter(Boolean));
    const out = [];
    for (const p of ctx.personaggiDi(c.id).filter((x) => x.tipo === 'PG')) {
      const r = ctx.regDi(p);
      if (r.scheda !== 'pf1') continue;
      const d = dati(p);
      for (const x of d.compagni || []) if (!presenti.has(x.id)) out.push({ p, d, r, x });
    }
    return out;
  }

  // ---- Starfinder: ferite e morte nel tracker (le regole dei personaggi sono in src/sf.js) ----
  function riquadroFerito(i, cb, inc, attr) {
    if (i.scheda === 'sf') return i.s.ferito ? ctx.sf().riquadroFerito(i.p) : '';
    const st = feritaMostro(i, cb, inc);
    if (!st) return '';
    const tasto = (fa, testo, titolo) => `<button class="btn-piccolo" data-azione="inc-ferito" ${attr} data-cb="${cb.id}" data-fa="${fa}" title="${esc(titolo)}">${testo}</button>`;
    const testo = { morto: 'Senza Punti Risolutezza, a 0 PF per danni letali si muore subito.',
      svenuto: 'A 0 PF per danni non letali: non può agire. Un danno letale lo uccide.',
      agonia: `Muore tra ${n(cb.agonia)} round se non viene curato; altri danni lo uccidono subito.` }[st];
    return `<div class="riq-ferito ${{ morto: 'morto', svenuto: 'stabile', agonia: 'morente' }[st]}" role="status"><div class="riq-ferito-testa"><b>${{ morto: '☠ MORTO', svenuto: '💤 PRIVO DI SENSI', agonia: '🩸 IN AGONIA' }[st]}</b><span>${testo}</span>
      ${st === 'morto' ? tasto('agonia', '⏳ Muore in 3 round', 'A scelta del master, per chi si vuole prendere vivo') : st === 'agonia' ? tasto('svenuto', '🩹 Stabilizzato', 'Non muore più: resta privo di sensi') : ''}</div></div>`;
  }
  // Danni e cure su mostri e PNG di Starfinder senza scheda; restituisce cosa succede a chi è a 0 PF
  function dannoMostroSf(cb, i, inc, delta, nonLetale) {
    const st = feritaMostro(i, cb, inc);
    cb.pf = Math.max(0, delta > 0 && i.pfMax > 0 ? Math.min(i.pf + delta, i.pfMax) : i.pf + delta);
    if (cb.pf > 0) { cb.ferite = ''; cb.agonia = 0; return st ? `💚 ${i.nome} torna in piedi con ${cb.pf} PF` : ''; }
    if (st === 'morto') return '';
    if (st === 'svenuto' && nonLetale) return '';
    cb.ferite = nonLetale && !st ? 'svenuto' : 'morto';
    return cb.ferite === 'svenuto' ? `💤 ${i.nome} va a 0 PF per danni non letali: privo di sensi` : `☠ ${i.nome} muore`;
  }
  // Fine del turno: il morente perde Punti Risolutezza, il mostro in agonia si avvicina alla morte
  // Danno (segno −1) o cura (+1) di q PF a un combattente: PF temporanei, schede, ferite di Starfinder, registro, concentrazione.
  // Usata dal danno singolo e dal danno ad area; restituisce gli avvisi da mostrare ([html, tipo])
  function dannoCura(inc, cb, segno, q, { nonLetale = false, tipo = '' } = {}) {
    const avvisi = [];
    if (segno < 0) tipiRecenti.set(cb.id, tipo || '');
    const i = info(cb);
    let delta = segno * q;
    // Senza scheda: il danno toglie prima i PF temporanei scritti nella riga (con la scheda ci pensa la scheda)
    let assorbiti = 0;
    if (!i.scheda && delta < 0 && n(cb.pfTemp) > 0) {
      assorbiti = Math.min(n(cb.pfTemp), -delta);
      cb.pfTemp = n(cb.pfTemp) - assorbiti || '';
      delta += assorbiti;
    }
    const tempPrima = i.scheda ? pfTempDi(cb, i) : 0;
    let ferita = ''; // Starfinder: cosa succede a chi arriva (o è già) a 0 PF
    if (i.scheda === 'pf1') modificaPf(i.p, delta);
    // Starfinder: il danno toglie prima i Punti Stamina, poi i Punti Ferita; la cura va ai PF
    else if (i.scheda === 'sf') ferita = ctx.sf().danno(i.p, Math.abs(delta), delta < 0 ? -1 : 1, { nonLetale });
    else if (i.scheda === 'dnd') ferita = ctx.dnd().danno(i.p, Math.abs(delta), delta < 0 ? -1 : 1);
    else if (i.scheda === 'vsb') ctx.vsb().danno(i.p, Math.abs(delta), delta < 0 ? -1 : 1, cb.tipoDanno || 'L');
    else if (!delta) { /* tutto assorbito dai PF temporanei */ }
    else if (inc.sistema === 'sf') ferita = dannoMostroSf(cb, i, inc, delta, nonLetale);
    else {
      let nuovo = i.pf + delta;
      if (delta > 0 && i.pfMax > 0) nuovo = Math.min(nuovo, i.pfMax);
      cb.pf = nuovo;
    }
    if (inc.fase) {
      const dopo = info(cb).pf;
      const daTemp = assorbiti || Math.max(0, tempPrima - pfTempDi(cb));
      annota(inc, `${i.nome} ${segno < 0 ? `subisce ${q} danni${nonLetale ? ' non letali' : ''}${daTemp ? ` (${daTemp} ai PF temporanei)` : ''}` : `recupera ${q} PF`} (PF ${dopo}${i.pfMax ? '/' + i.pfMax : ''})${!ferita && dopo <= 0 && i.pf > 0 ? ' — a terra!' : ''}`);
      if (ferita) annota(inc, ferita);
      const conc = segno < 0 ? dannoConcentrato(inc, cb, q, dopo) : '';
      if (conc) avvisi.push([`🧠 ${esc(conc)}`, 'errore']);
    }
    // Danni fatti e subiti, per il riepilogo di fine scontro: li fa chi è di turno (se non è il bersaglio)
    if (inc.fase && segno < 0 && q > 0) {
      const st = (inc.statistiche = inc.statistiche || {});
      const conta = (id, k) => { st[id] = st[id] || { fatti: 0, subiti: 0 }; st[id][k] += q; };
      conta(cb.id, 'subiti');
      if (inc.attivo && inc.attivo !== cb.id && inc.combattenti.some((x) => x.id === inc.attivo)) conta(inc.attivo, 'fatti');
    }
    if (segno > 0 && cb.inOrdine && info(cb).pf > 0) delete cb.inOrdine;
    // Chi cade mentre era in attesa torna nell'ordine dei turni (da morente deve perdere PR)
    if (ferita && cb.ritardo && info(cb).pf <= 0) cb.ritardo = false;
    if (ferita) avvisi.push([esc(ferita), /^(🩸|☠)/.test(ferita) ? 'errore' : undefined]);
    return avvisi;
  }

  function fineTurnoFerite(inc, cb) {
    if (inc.sistema !== 'sf' || !cb) return '';
    const i = info(cb);
    let testo = '';
    if (i.scheda === 'sf') testo = ctx.sf().fineTurnoFerito(i.p, inc.fase === 'sorpresa' ? 0 : n(inc.round));
    else if (feritaMostro(i, cb, inc) === 'agonia') {
      cb.agonia = n(cb.agonia) - 1;
      if (cb.agonia <= 0) { cb.ferite = 'morto'; testo = `☠ ${i.nome} muore`; } else testo = `🩸 ${i.nome} è in agonia: muore tra ${cb.agonia} round`;
    }
    if (testo) annota(inc, testo);
    return testo;
  }

  // ---- Motore dello scontro: sorpresa, round, turni, effetti a durata, registro ----
  let preparaScontro = null; // id della campagna con il pannello "Inizia lo scontro" aperto

  // ---- Scorciatoie da tastiera del tracker (solo nella vista dell'incontro, mai mentre si scrive in un campo) ----
  // Elenco dei tasti: src/scorciatoie.js, lo stesso della pagina Help
  const gruppiTasti = () => (window.SCORCIATOIE || []).filter((g) => g.id === 'tracker' || g.id === 'riga');
  // Danno o cura scritti nel campo della riga: «-12» danno, «+8» cura, «12» = predef (danno, o cura se aperto con C). null se non è un numero
  function leggiQuanti(testo, predef = -1) {
    const m = String(testo ?? '').trim().replace(/^[−–]/, '-').match(/^([+-])?\s*(\d+)(?:\s+([a-zà-ù]+))?$/i);
    if (!m || !(Number(m[2]) > 0)) return null;
    return { segno: m[1] === '+' ? 1 : m[1] === '-' ? -1 : predef < 0 ? -1 : 1, q: Number(m[2]), tipo: tipoDanno(m[3]) };
  }
  // Tipo di danno da un testo («12 fuoco», «1d6 taglienti», «danni necrotici»): per il colore del numero che sale
  const TIPI_DANNO = [[/fuoc|fiamm|incendi/, 'fuoco'], [/fredd|gel|ghiacc/, 'freddo'], [/elettric|fulmin|folgor/, 'elettricita'], [/acid/, 'acido'], [/velen/, 'veleno'],
    [/necrot|negativ/, 'necrotico'], [/radios|positiv|sacr/, 'radioso'], [/psichic|mental/, 'psichico'], [/tuon|sonor/, 'tuono'], [/forza/, 'forza']];
  const tipoDanno = (t) => TIPI_DANNO.find(([re]) => re.test(String(t || '').toLowerCase()))?.[1] || '';
  const tipiRecenti = new Map(); // combattente → tipo dell'ultimo danno (solo in memoria)
  // Quale scorciatoia è il tasto premuto ('' = nessuna)
  function scorciatoia(e) {
    const t = e.target || {};
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(String(t.tagName || '').toUpperCase()) || t.isContentEditable || t.closest?.('[contenteditable=""], [contenteditable="true"]')) return '';
    if (e.altKey || e.repeat) return ''; // tenendo premuto non si passano dieci turni
    const k = String(e.key || '');
    if (e.ctrlKey || e.metaKey) return !e.shiftKey && k.toLowerCase() === 'z' ? 'annulla' : '';
    if (k === 'Escape') return 'esc';
    if (k === '?') return 'aiuto';
    // sullo spazio un pulsante con il fuoco si preme da solo, come sempre
    if (k === ' ' || k === 'Spacebar') return /^(BUTTON|A|SUMMARY)$/.test(String(t.tagName || '').toUpperCase()) ? '' : 'turno';
    if (/^[1-9]$/.test(k)) return 'sel' + k;
    return { n: 'turno', i: 'iniziativa', d: 'danno', c: 'cura', a: 'area', g: 'areaCura' }[k.toLowerCase()] || '';
  }
  // Chiude il pannello aperto più in alto: aiuto, area, menu dello schermo, preparazione, dettagli delle righe
  function chiudiPannello(campId) {
    if (aiutoTasti) { aiutoTasti = false; return true; }
    if (area?.camp === campId) { area = null; return true; }
    if (menuVista.has(campId)) { menuVista.delete(campId); return true; }
    if (menuSchermo.has(campId)) { menuSchermo.delete(campId); return true; }
    if (preparaScontro === campId) { preparaScontro = null; return true; }
    if (inPannello(campId)) { if (!linguettaDi(campId)) return false; linguette.set(campId, ''); return true; }
    const inc = incontroDi(ctx.campagna(campId));
    const aperti = inc.combattenti.filter((cb) => (cb.id === inc.attivo ? !dettagliChiusi.has(cb.id) : dettagliAperti.has(cb.id)));
    if (!aperti.length) return false;
    for (const cb of aperti) { dettagliAperti.delete(cb.id); if (cb.id === inc.attivo) dettagliChiusi.add(cb.id); }
    return true;
  }
  // Esegue la scorciatoia del tasto premuto; esegui(azione, dataset) passa dall'Annulla dell'app. true se il tasto è usato
  function tastiera(e, campId, esegui) {
    const c = ctx.campagna(campId);
    if (!c) return false;
    const inc = incontroDi(c);
    const t = e.target || {};
    // Nel campo della riga: Invio applica «-12» (danno), «+8» (cura) o il numero (danno, o cura se aperto con C); Esc lascia perdere
    if (t.classList?.contains('inc-quanti')) {
      const riga = t.closest('.comb');
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = leggiQuanti(t.value, Number(t.dataset?.tasto) || -1);
        if (!v) { if (String(t.value).trim()) ctx.toast('Scrivi un numero: −12 per un danno, +8 per una cura', 'errore'); return true; }
        esegui('inc-pf', { camp: campId, cb: riga?.dataset.cb, segno: String(v.segno), quanti: String(v.q), tipo: v.tipo || '' });
        return true;
      }
      if (e.key === 'Escape' && t.dataset?.tasto) { delete t.dataset.tasto; riga?.classList.remove('tasto-danno', 'tasto-cura'); t.blur(); return true; }
      return false;
    }
    const k = scorciatoia(e);
    if (!k) return false;
    if (k === 'turno') { if (!inc.fase) return false; esegui('inc-turno', { camp: campId }); }
    else if (k === 'annulla') esegui('inc-annulla', { camp: campId });
    else if (k === 'iniziativa') esegui('inc-iniziativa', { camp: campId });
    else if (k === 'area') esegui('inc-area', { camp: campId });
    else if (k === 'areaCura') esegui('inc-area-cura', { camp: campId });
    else if (k === 'aiuto') { aiutoTasti = !aiutoTasti; ctx.render(); }
    else if (k === 'esc') { if (!chiudiPannello(campId)) return false; ctx.render(); }
    else if (k.startsWith('sel')) {
      // Il numero accanto al nome nell'elenco compatto
      const voci = [...(globalThis.document?.querySelectorAll?.('.inc-lista [data-azione="inc-seleziona"]') || [])];
      const x = voci[Number(k.slice(3)) - 1];
      if (!x) return false;
      selezionati.set(campId, x.dataset.cb);
      ctx.render();
    } else {
      const pann = !!inc.fase && inc.vista !== 'elenco';
      const att = inc.combattenti.find((x) => x.id === (pann ? selezionatoDi(c, inc) : inc.attivo));
      if (!att) { ctx.toast('Nessuno è di turno'); e.preventDefault(); return true; }
      const campo = document.querySelector(`.comb[data-cb="${att.id}"] .inc-quanti`);
      const riga = campo?.closest('.comb');
      if (!campo) return false;
      campo.dataset.tasto = k === 'danno' ? '-1' : '1';
      campo.placeholder = k === 'danno' ? 'danno ↵' : 'cura ↵';
      riga.classList.remove('tasto-danno', 'tasto-cura');
      riga.classList.add(`tasto-${k}`);
      campo.focus();
      campo.select?.();
    }
    e.preventDefault();
    return true;
  }
  // Plancia del tracker: dettagli (tiri, azioni, volo, condizioni) aperti a mano; quello di turno è aperto se non lo chiudi
  const dettagliAperti = new Set();
  const condAperte = new Set(); // righe con i campi per aggiungere una condizione aperti
  const dettagliChiusi = new Set();
  // Campagne con il menu «Schermo giocatori» del tracker aperto (non si salva)
  const menuSchermo = new Set();
  const parteScheda = new Map(); // campagna → parte della scheda a destra: attacchi, condizioni, altro (non si salva)
  const linguette = new Map(); // campagna → strumento aperto nella vista a pannello ('' = nessuno); di base gli effetti
  const linguettaDi = (id) => linguette.get(id) ?? 'effetti';
  const inPannello = (id) => { const inc = incontroDi(ctx.campagna(id)); return !!inc.fase && inc.vista !== 'elenco'; };
  function apriLinguetta(id, k) {
    linguette.set(id, linguettaDi(id) === k ? '' : k);
    ctx.render();
    if (linguettaDi(id)) globalThis.document?.querySelector?.('.inc-strumento')?.scrollIntoView?.({ block: 'nearest' });
  }
  const menuVista = new Set(); // campagne col menu «⚙ Vista» aperto
  // Sconfitti con la riga riaperta (non si salva)
  const sconfittiAperti = new Set();
  // Danno ad area (non si salva): campagna, danno scritto e, per chi è nell'area, com'è andato il tiro salvezza
  // Con cura = true è la «Cura ad area»: stessa scelta, ma i PF si recuperano ('fallito' = cura intera, 'superato' = metà)
  let area = null; // { camp, cura, danno, tiri: Map(id combattente → 'fallito' | 'superato' | 'nessuno') }
  const TS_AREA = [['fallito', 'TS fallito', 'danno intero'], ['superato', 'TS superato', 'metà danno, per difetto'], ['nessuno', 'nessun danno', 'evita del tutto il danno']];
  const QUOTE_CURA = [['fallito', 'intera', 'cura intera'], ['superato', 'metà', 'metà della cura, per difetto']];
  const vociArea = () => (area?.cura ? QUOTE_CURA : TS_AREA);
  const dannoArea = (danno, ts) => (ts === 'fallito' ? danno : ts === 'superato' ? Math.floor(danno / 2) : 0);
  const quantoArea = (danno, ts) => (n(danno) > 0 ? `→ <b>${dannoArea(n(danno), ts)}</b> ${area?.cura ? 'PF' : 'danni'}` : '');
  // Apre il pannello del danno o della cura ad area; ripremuto si chiude, l'altro tasto passa dall'uno all'altra
  function apriArea(id, cura) {
    area = area?.camp === id && !!area.cura === cura ? null : { camp: id, cura, danno: '', tiri: new Map() };
    ctx.render();
    if (area) setTimeout(() => document.getElementById(`inc-area-danno-${id}`)?.focus?.(), 0);
  }
  // Da una sagoma sulla mappa (src/scena-tattica.js): bersagli già scelti, resta da scrivere il danno
  function areaDaMappa(id, ids, cura) {
    area = { camp: id, cura, danno: '', tiri: new Map(ids.map((x) => [x, 'fallito'])) };
    ctx.render();
    setTimeout(() => document.getElementById(`inc-area-danno-${id}`)?.focus?.(), 150);
  }
  const nemicoArea = (cb) => parteDi(cb) === 'mostro';
  const pgArea = (cb) => !!cb.pgId && !cb.compagnoId && ctx.personaggio(cb.pgId)?.tipo === 'PG';
  // Aiuto delle scorciatoie da tastiera aperto
  let aiutoTasti = false;
  // Vista a pannello: chi è mostrato a destra (per campagna; vuoto = chi è di turno) e strumenti aperti durante lo scontro
  const selezionati = new Map();
  const strumentiAperti = new Set();
  const selezionatoDi = (c, inc) => { const id = selezionati.get(c.id); return id && inc.combattenti.some((x) => x.id === id) ? id : inc.attivo || inc.combattenti[0]?.id || ''; };
  // CA di adesso (con condizioni ed effetti per chi non ha la scheda); '' se non si sa
  function caAttuale(inc, cb) {
    const i = info(cb);
    if (i.scheda === 'vsb') return '';
    if (i.scheda) return i.ca ?? '';
    if (cb.ca === '' || cb.ca == null) return '';
    return n(cb.ca) + (variazioni(inc, cb).ca || 0);
  }
  const nomeCb = (cb) => info(cb).nome;
  function annota(inc, testo) {
    inc.registro = inc.registro || [];
    inc.registro.push({ round: inc.fase === 'sorpresa' ? 0 : n(inc.round), testo });
  }
  // Nel round di sorpresa agiscono solo i consapevoli
  const ordineTurno = (inc) => (inc.fase === 'sorpresa' ? inc.combattenti.filter((cb) => cb.consapevole !== false) : inc.combattenti);
  // Fuori combattimento: nemici e PNG a 0 PF (o morti, privi di sensi), PG morti. I PG morenti restano al loro posto (TS contro la morte),
  // e così i mostri di Starfinder in agonia. Il master può riportarne uno nell'ordine (cb.inOrdine)
  function fuoriGioco(cb, inc) {
    if (!cb || cb.inOrdine) return false;
    const i = info(cb);
    const stato = statoPf(i, cb, inc);
    if (!stato) return false;
    if (i.pg && i.tipo === 'PG') return /morto/i.test(stato);
    return stato !== FERITE_MOSTRO.agonia;
  }
  // I prossimi a cui tocca dopo chi è di turno, saltando chi ritarda o è fuori combattimento (anche nel round dopo)
  function prossimi(inc, quanti = 3, tutti = inc.combattenti) {
    const ok = (x) => !x.ritardo && !fuoriGioco(x, inc) && tutti.includes(x);
    const lista = ordineTurno(inc);
    const i = lista.findIndex((x) => x.id === inc.attivo);
    const out = lista.slice(i + 1).filter(ok);
    for (const x of inc.combattenti) if (out.length < quanti && ok(x) && !out.includes(x) && x.id !== inc.attivo) out.push(x);
    return out.slice(0, quanti);
  }
  // In D&D non esiste la condizione di impreparato (la sorpresa fa saltare il primo turno)
  const impreparato = (inc, cb) => !!inc.fase && !cb.agito && inc.sistema !== 'dnd' && !inc.dadoIniz; // in Vampiri non esiste
  function tiraIniziative(inc) {
    const tirati = [];
    for (const cb of inc.combattenti) {
      if (cb.iniz !== '' && cb.iniz != null) continue;
      const i = info(cb);
      cb.iniz = tiraIniz(inc, cb, i);
      tirati.push(`${i.nome} ${cb.iniz}`);
    }
    return tirati;
  }
  // Collega/scollega i bonus di un effetto (es. Benedizione) alle schede dei PG bersaglio
  function collegaEffetto(inc, ef) {
    const preset = Object.keys(PRESET_BONUS).find((k) => norm(k) === norm(ef.nome)) || ef.nome;
    ef.bonus = ef.bonus || {};
    let quanti = 0;
    for (const id of ef.bersagli) {
      const cb = inc.combattenti.find((x) => x.id === id);
      const p = cb?.pgId ? ctx.personaggio(cb.pgId) : null;
      // Mostri e PNG senza scheda li conta il tracker da sé
      if (p && inc.sistema === 'dnd') {
        const voci = info(cb).scheda === inc.sistema ? vociEffetto(inc, ef, cb) : [];
        const l = voci.length ? bonusDi(p) : null;
        if (!l) continue;
        const x = { id: uid(), nome: ef.nome, voci: voci.map((y) => ({ ...y })) };
        l.push(x);
        ef.bonus[id] = x.id;
        quanti++;
        continue;
      }
      const lista = p ? bonusDi(p) : null;
      const effetti = lista ? ES.perScheda(vociEffetto(inc, ef, cb), inc.sistema) : [];
      if (!effetti.length) continue;
      const b = { id: uid(), nome: `${preset} (scontro)`, attivo: true, effetti: effetti.map((e) => ({ id: uid(), ...e })) };
      lista.push(b);
      ef.bonus[id] = b.id;
      quanti++;
    }
    return quanti;
  }
  function scollegaEffetto(inc, ef) {
    for (const [cbId, bId] of Object.entries(ef.bonus || {})) {
      const cb = inc.combattenti.find((x) => x.id === cbId);
      const p = cb?.pgId ? ctx.personaggio(cb.pgId) : null;
      if (p) togliBonus(p, bId);
    }
  }
  function terminaEffetto(inc, ef, motivo) {
    scollegaEffetto(inc, ef);
    // Finisce un volo magico: chi è ancora in aria va avvisato (Volare: scende lentamente; Levitazione: cade)
    for (const cb of inc.combattenti) {
      if (cb.volo?.efId !== ef.id) continue;
      if (n(cb.volo.altezza) > 0) {
        inc.avvisi = inc.avvisi || [];
        inc.avvisi.push({ id: uid(), efId: `volo-${ef.id}-${cb.id}`, tipo: 'scaduto', round: n(inc.round),
          testo: `${nomeCb(cb)} non è più sotto ${ef.nome} ed è a ${fmtM(cb.volo.altezza)} di altezza${cb.volo.modo === 'volare' && inc.sistema !== 'dnd' ? ' — con Volare scende di 18 m per round per 1d6 round, poi cade' : ' — cade!'}` });
        cb.volo.efId = '';
      } else delete cb.volo;
    }
    inc.effetti = (inc.effetti || []).filter((x) => x !== ef);
    if (inc.avvisi) inc.avvisi = inc.avvisi.filter((a) => a.conc !== ef.id);
    annota(inc, `✨ Termina ${ef.nome}${motivo ? ` (${motivo})` : ''}`);
  }
  // ---- Azioni del turno: standard, movimento, veloce, immediata, attacchi di opportunità ----
  const AZIONI = [['standard', 'Standard'], ['movimento', 'Movimento'], ['veloce', 'Veloce'], ['immediata', 'Immediata']];
  const AZIONI_DND = [['azione', 'Azione'], ['bonus', 'Azione bonus'], ['movimento', 'Movimento'], ['reazione', 'Reazione']];
  const AZIONI_SF = [['standard', 'Standard'], ['movimento', 'Movimento'], ['rapida', 'Rapida'], ['reazione', 'Reazione']];
  const azioniDi = (inc) => inc.sistema === 'sf' ? AZIONI_SF : inc.sistema === 'dnd' ? AZIONI_DND : AZIONI;
  // Attacchi di opportunità per round: 1, più il mod. di DES con Riflessi in Combattimento
  function maxAdo(cb) {
    const i = info(cb);
    if (i.scheda !== 'pf1') return 1;
    const rc = dati(i.p).capacita.some((x) => norm(x.nome).startsWith('riflessi in combattimento'));
    return 1 + (rc ? Math.max(0, i.c.m.DES) : 0);
  }
  // A inizio turno tutto torna disponibile; un'azione immediata usata fuori turno consuma la veloce di questo turno
  function nuoveAzioni(cb) {
    if (cb.sistemaDnd) return { azione: false, bonus: false, movimento: false, reazione: false };
    if (cb.sistemaSf) return { standard: false, movimento: false, rapida: false, reazione: false };
    const fuori = !!cb.azioni?.immediataFuori;
    return { standard: false, movimento: false, veloce: fuori, immediata: fuori, immediataFuori: false, ado: 0 };
  }
  function pulsantiAzioni(inc, cb, attr) {
    const a = cb.azioni || nuoveAzioni({});
    const suo = inc.attivo === cb.id;
    const sorpresa = inc.fase === 'sorpresa';
    const tastoDnd = (k, nome, titolo, disattivo) => `<button class="azione-turno${a[k] ? ' usata' : ''}" data-azione="inc-azione" ${attr} data-cb="${cb.id}" data-k="${k}" title="${esc(titolo)}" ${disattivo ? 'disabled' : ''}>${a[k] ? '✔ ' : ''}${nome}</button>`;
    if (inc.sistema === 'dnd') return `<div class="comb-turno">
      ${tastoDnd('azione', 'Azione', 'Azione (attacco, lancio, Scatto, Disimpegno, Schivata…)', !suo)}
      ${tastoDnd('bonus', 'Azione bonus', 'Azione bonus (solo se un privilegio o incantesimo la concede)', !suo)}
      ${tastoDnd('movimento', 'Movimento', 'Movimento fino alla velocità', !suo)}
      ${tastoDnd('reazione', 'Reazione', 'Reazione (es. attacco di opportunità): una per round, torna disponibile all\'inizio del proprio turno', !!cb.sorpresoDnd)}
    </div>`;
    // Starfinder: standard, movimento e rapida, oppure un'azione completa che le usa tutte; una reazione per round
    if (inc.sistema === 'sf') {
      const no = senzaReazione(inc, cb);
      const completa = a.standard && a.movimento && a.rapida;
      return `<div class="comb-turno">
        ${tastoDnd('standard', 'Standard', sorpresa ? 'Round di sorpresa: standard OPPURE movimento' : 'Azione standard: un attacco, un incantesimo… Si può usare anche per una di movimento o rapida', !suo)}
        ${tastoDnd('movimento', 'Movimento', sorpresa ? 'Round di sorpresa: standard OPPURE movimento' : 'Azione di movimento: muoversi, passo difensivo, ricaricare, estrarre un\'arma, alzarsi…', !suo)}
        ${tastoDnd('rapida', 'Rapida', 'Azione rapida: cadere prono, cambiare impugnatura…', !suo)}
        <button class="azione-turno${completa ? ' usata' : ''}" data-azione="inc-azione" ${attr} data-cb="${cb.id}" data-k="completa" title="Azione completa (attacco completo con −4, carica, corsa, ritirarsi…): usa standard, movimento e rapida" ${!suo || sorpresa ? 'disabled' : ''}>${completa ? '✔ ' : ''}Completa</button>
        ${tastoDnd('reazione', 'Reazione', no || 'Reazione (attacco di opportunità…): una per round, torna all\'inizio del proprio turno', !!no && !a.reazione)}
      </div>`;
    }
    const max = maxAdo(cb);
    const tasto = (k, nome, titolo, disattivo = false) => `<button class="azione-turno${a[k] ? ' usata' : ''}" data-azione="inc-azione" ${attr} data-cb="${cb.id}" data-k="${k}" title="${esc(titolo)}" ${disattivo ? 'disabled' : ''}>${a[k] ? '✔ ' : ''}${nome}</button>`;
    return `<div class="comb-turno">
      ${tasto('standard', 'Standard', sorpresa ? 'Round di sorpresa: standard OPPURE movimento' : 'Azione standard', !suo)}
      ${tasto('movimento', 'Movimento', sorpresa ? 'Round di sorpresa: standard OPPURE movimento' : 'Azione di movimento', !suo)}
      <button class="azione-turno${a.standard && a.movimento ? ' usata' : ''}" data-azione="inc-azione" ${attr} data-cb="${cb.id}" data-k="completo" title="Azione di round completo (usa standard e movimento)" ${!suo || sorpresa ? 'disabled' : ''}>Round completo</button>
      ${tasto('veloce', 'Veloce', 'Azione veloce (una per turno; esclude l\'immediata)', !suo)}
      ${tasto('immediata', 'Immediata', suo ? 'Azione immediata: nel proprio turno conta come la veloce' : 'Azione immediata fuori turno: consuma la veloce del prossimo turno')}
      <span class="azione-ado${a.ado >= max ? ' usata' : ''}" title="Attacchi di opportunità in questo round">AdO <b>${a.ado}/${max}</b>
        <button class="btn-mini" data-azione="inc-ado" ${attr} data-cb="${cb.id}" data-d="1" ${a.ado >= max ? 'disabled' : ''}>+</button><button class="btn-mini" data-azione="inc-ado" ${attr} data-cb="${cb.id}" data-d="-1" ${a.ado <= 0 ? 'disabled' : ''}>−</button></span>
    </div>`;
  }
  function avviaTurno(inc, cb) {
    inc.attivo = cb.id;
    if (cb.pgId && ctx.vsb) { const q = ctx.personaggio(cb.pgId); if (q?.vsb) { const g = ctx.vsb().gioco; if (g) g.nuovoTurno(q); else q.vsb.spesoTurno = 0; } } // Vampiri: sangue speso, difese e Discipline pagate nel turno
    cb.agito = true; // da qui non è più impreparato
    cb.azioni = nuoveAzioni({ ...cb, sistemaDnd: inc.sistema === 'dnd', sistemaSf: inc.sistema === 'sf' });
    // D&D: chi è sorpreso non può muoversi né agire nel suo primo turno, né reagire finché il turno non finisce
    const sorpresoDnd = inc.sistema === 'dnd' && cb.sorpresoDnd;
    if (sorpresoDnd) { cb.azioni = { azione: true, bonus: true, movimento: true, reazione: true }; annota(inc, `😲 ${nomeCb(cb)} è sorpreso: salta il turno`); }
    // Chi vola: l'altezza a inizio turno resta nello storico del round (per vedere se sale o scende)
    if (cb.volo) { cb.volo.storia = cb.volo.storia || {}; if (cb.volo.storia[roundCorrente(inc)] === undefined) cb.volo.storia[roundCorrente(inc)] = n(cb.volo.altezza); }
    const finite = [];
    cb.condizioni = (cb.condizioni || []).filter((x) => {
      if (x.durata === '' || x.durata == null) return true;
      x.durata = n(x.durata) - 1;
      if (x.durata <= 0) { finite.push(x.nome); if (inc.sistema === 'pf1' && eLivNeg(x)) mettiLivNeg(inc, cb, 0); else scollegaCondizione(cb, x); annota(inc, `${nomeCb(cb)}: finisce ${x.nome}`); return false; }
      return true;
    });
    // Le durate degli incantesimi si contano sul turno di chi li ha lanciati.
    // Avvisi (che restano finché non si chiudono) solo per le durate espresse in round.
    const inScadenza = [];
    for (const ef of [...(inc.effetti || [])]) {
      if (ef.lanciatoreId !== cb.id || ef.rimanenti === '' || ef.rimanenti == null) continue;
      ef.rimanenti = n(ef.rimanenti) - 1;
      const inRound = ef.inRound !== false;
      if (ef.rimanenti <= 0) {
        if (inRound) { finite.push(ef.nome); avvisaEffetto(inc, ef, 'scaduto'); }
        terminaEffetto(inc, ef, 'durata finita');
      } else if (inRound && ef.rimanenti === 1) { inScadenza.push(ef.nome); avvisaEffetto(inc, ef, 'ultimo'); }
    }
    const nome = esc(nomeCb(cb));
    const voci = [];
    for (const x of cb.condizioni || []) if (n(x.durata) === 1) voci.push(`ultimo round di ${x.nome}`);
    for (const x of cb.condizioni || []) if (!x.durata && cosaComporta(inc.sistema, x.nome)) voci.push(`${x.nome}: ${cosaComporta(inc.sistema, x.nome)}`);
    for (const x of (inc.effetti || []).filter((y) => y.conc && y.lanciatoreId === cb.id)) voci.push(`è in concentrazione su ${x.nome}`);
    for (const x of inScadenza) voci.push(`ultimo round di ${x}`);
    // Pathfinder e Starfinder: guarigione rapida e rigenerazione del mostro, applicate a inizio turno (in D&D ci pensa la scheda del mostro)
    const mo = inc.sistema !== 'dnd' ? statDi(cb) : null;
    const rig = mo ? String(mo[14] || '').match(/(guarigione rapida|rigenerazione)\s+(\d+)/i) : null;
    if (rig && cb.pfMax !== '' && n(cb.pf) < n(cb.pfMax) && !(/guarigione/i.test(rig[1]) && /morto/i.test(statoPf(info(cb), cb, inc)))) {
      const q = Math.min(n(rig[2]), n(cb.pfMax) - n(cb.pf));
      cb.pf = n(cb.pf) + q;
      annota(inc, `${nomeCb(cb)}: ${rig[1].toLowerCase()} +${q} PF`);
      voci.push(`${rig[1].toLowerCase()}: +${q} PF (già applicati)`);
    }
    inc.promemoria = { cb: cb.id, voci };
    // D&D: il mostro riprende le azioni leggendarie e tira le ricariche dei soffi
    const delMostro = inc.sistema === 'dnd' && MD && cb.mostro && !statoPf(info(cb), cb, inc) ? MD.inizioTurno(cb, mostroDi(cb.mostro, cb.sistema), () => Dadi.tira('1d6').totale) : [];
    for (const x of delMostro) if (/ricarica 1d6/.test(x)) annota(inc, `${nomeCb(cb)} · ${x}`);
    // Starfinder: a inizio turno si ricorda cosa sta subendo chi è a 0 PF
    const chi = inc.sistema === 'sf' ? info(cb) : null;
    const fer = chi?.s?.ferito;
    const ferito = fer ? `<br><b>${esc(fer.nome)}</b>: ${esc(fer.stato === 'stabile' ? fer.rimedi[0] : fer.subisce[0])}` : chi && statoPf(chi, cb, inc) ? `<br><b>${esc(statoPf(chi, cb, inc))}</b>` : '';
    // Starfinder: cosa limita il turno e i danni da subire subito (sanguinante, in fiamme)
    const limiti = inc.sistema === 'sf' ? subisceSf(inc, cb).filter((x) => condSf(x.nome)?.turno).map((x) => `<br>${condSf(x.nome).danno !== undefined ? '🩸' : '⛔'} <b>${esc(x.nome)}</b>: ${esc(condSf(x.nome).turno)}${dannoCond(x.nome) ? ' (🎲 accanto alla condizione)' : condSf(x.nome).danno === '' ? ' (danni non scritti)' : ''}`).join('') : '';
    ctx.toast(`⚔ ${inc.fase === 'sorpresa' ? 'Round di sorpresa · ' : `Round ${inc.round} · `}turno di <b>${nome}</b>${ferito}${limiti}${sorpresoDnd ? '<br>😲 Sorpreso: non può muoversi né agire in questo turno' : ''}${inc.fase === 'sorpresa' ? '<br>Solo un\'azione standard o di movimento' : ''}${delMostro.map((x) => `<br>👹 ${esc(x)}`).join('')}${finite.length ? `<br>⏰ Scaduto: ${finite.map(esc).join(', ')}` : ''}${inScadenza.length ? `<br>⚠ Ultimo round: ${inScadenza.map(esc).join(', ')}` : ''}`);
  }
  // Attacco di un mostro verso il bersaglio scelto: colpito o mancato contro la sua CA; i danni tirati dopo un colpo gli vengono tolti
  function esitoAttacco(el, tiro) {
    const tipo = el.dataset?.tipoTiro;
    if (!tiro || !tipo || !el.dataset.camp) return;
    const inc = incontroDi(ctx.campagna(el.dataset.camp));
    const cb = inc.combattenti.find((x) => x.id === el.dataset.cb);
    const bers = cb?.bersaglio && inc.combattenti.find((x) => x.id === cb.bersaglio);
    if (!bers) return;
    if (tipo === 'colpo') {
      const ca = caAttuale(inc, bers);
      if (ca === '') { ctx.toast(`🎯 ${esc(nomeCb(bers))}: CA sconosciuta, decidi tu se colpisce`); return; }
      const nat = tiro.parti?.[0]?.facce === 20 ? n(tiro.parti[0].sub) : 0;
      const critico = !!el.dataset.critico && nat >= Number(el.dataset.critico);
      const colpisce = nat === 1 ? false : nat === 20 || tiro.totale >= ca;
      cb.colpo = colpisce ? { bersaglio: bers.id, critico } : null;
      if (inc.fase) annota(inc, `${nomeCb(cb)} attacca ${nomeCb(bers)}: ${tiro.totale} contro CA ${ca}, ${colpisce ? `colpito${critico ? ' (critico)' : ''}` : 'mancato'}`);
      ctx.toast(`🎯 ${esc(nomeCb(bers))} (CA ${ca}): ${colpisce ? `<b>colpito</b>${critico ? ' — critico: tira i danni da critico (💥)' : ''}. Tira i danni e glieli tolgo.` : '<b>mancato</b>'}`, colpisce ? 'ok' : '');
    } else if (tipo === 'danni' || tipo === 'critico') {
      if (cb.colpo?.bersaglio !== bers.id) return;
      cb.colpo = null;
      const avvisi = dannoCura(inc, bers, -1, Math.max(0, tiro.totale), { tipo: tipoDanno(`${tiro.etichetta || ''} ${el.textContent || ''}`) });
      ctx.toast(`🎯 ${esc(nomeCb(bers))} subisce <b>${Math.max(0, tiro.totale)}</b> danni (PF ${info(bers).pf}${info(bers).pfMax ? `/${info(bers).pfMax}` : ''})`, 'ok');
      for (const [t, k] of avvisi) ctx.toast(t, k);
    }
    ctx.salva();
    ctx.render();
  }
  // Avvisi di scadenza degli incantesimi in round: restano in cima al tracker finché il master non li chiude
  function avvisaEffetto(inc, ef, tipo) {
    const lanc = inc.combattenti.find((x) => x.id === ef.lanciatoreId);
    const su = (ef.bersagli || []).map((id) => inc.combattenti.find((x) => x.id === id)).filter(Boolean).map(nomeCb);
    inc.avvisi = (inc.avvisi || []).filter((a) => a.efId !== ef.id); // l'avviso nuovo sostituisce quello di "ultimo round"
    inc.avvisi.push({
      id: uid(), efId: ef.id, tipo, round: n(inc.round),
      testo: tipo === 'scaduto'
        ? `${ef.nome} è scaduto${su.length ? ` (su ${su.join(', ')})` : ''}${lanc ? ` — lanciato da ${nomeCb(lanc)}` : ''}`
        : `${ef.nome}: ultimo round${su.length ? ` su ${su.join(', ')}` : ''} — scade all'inizio del prossimo turno di ${lanc ? nomeCb(lanc) : 'chi l\'ha lanciato'}`,
    });
  }
  // Durata in round letta dal testo "Durata" del wiki, con il livello dell'incantatore
  function roundDaDurata(testo, li) {
    const t = norm(testo);
    let m;
    // valore e unità come scritti (round, minuti, ore), più l'equivalente in round per il conteggio
    const r = (valore, unita, nota = testo) => ({ round: valore * ({ round: 1, minuti: 10, ore: 600 }[unita]), valore, unita, nota });
    if ((m = t.match(/(\d+)\s*round\s*\/\s*livell/))) return r(n(m[1]) * li, 'round');
    if ((m = t.match(/(\d+)\s*min(?:ut[oi])?\.?\s*\/\s*livell/))) return r(n(m[1]) * li, 'minuti');
    if ((m = t.match(/(\d+)\s*or[ae]\s*\/\s*livell/))) return r(n(m[1]) * li, 'ore');
    // Durate a dadi (es. "1d4+1 round"): si tirano
    if ((m = t.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*round/))) {
      try { return r(Math.max(1, Dadi.tira(m[1].replace(/\s/g, '')).totale), 'round', `${testo} (tirato)`); } catch { return { round: '', nota: testo }; }
    }
    if ((m = t.match(/(\d+)\s*round/))) return r(n(m[1]), 'round');
    if ((m = t.match(/(\d+)\s*minut/))) return r(n(m[1]), 'minuti');
    if ((m = t.match(/(\d+)\s*or[ae]\b/))) return r(n(m[1]), 'ore');
    return { round: '', nota: testo };
  }
  // Incantesimo con durata in round (src/pf1-incantesimi-durata.js), calcolata con il livello dell'incantatore; null se dura
  // in minuti, ore, è istantaneo o non è nel catalogo
  const DURATE_INC = new Map(Object.entries(window.PF1_INCANTESIMI_DURATA || {}).map(([k, v]) => [norm(k), v]));
  // Incantesimo del catalogo anche con il nome scritto a metà sulla scheda (es. «velocit» → Velocità):
  // il nome più corto che inizia così, se ci mancano al massimo 3 lettere
  function incantesimoSimile(nome) {
    const v = incantesimoDi(nome);
    if (v) return v;
    const k = norm(String(nome || '').trim());
    if (k.length < 4) return null;
    let meglio = null;
    for (const [kk, vv] of INCANTESIMI) if (kk.startsWith(k) && (!meglio || kk.length < meglio[0].length)) meglio = [kk, vv];
    return meglio && meglio[0].length - k.length <= 3 ? meglio[1] : null;
  }
  // Durata a tempo di un incantesimo lanciato (round, minuti o ore) con il livello dell'incantatore; null se istantaneo,
  // permanente o a concentrazione senza tempo. «sconosciuto»: non è nel catalogo (il master lo segna a durata libera)
  function effettoLancio(nomeInc, li) {
    const v = incantesimoSimile(nomeInc);
    if (!v) return { nome: String(nomeInc || '').trim().slice(0, 80), sconosciuto: true };
    const [durata, raggio] = DURATE_INC.get(norm(v.nome)) || [];
    const r = durata ? roundDaDurata(durata, Math.max(1, n(li))) : { round: '' };
    const base = { nome: v.nome, durata: durata || '', raggio: raggio || '' };
    if (!['round', 'minuti', 'ore'].includes(r.unita) || !(r.round > 0)) return base;
    return { ...base, round: r.round, inRound: r.unita === 'round', valore: r.valore, unita: r.unita };
  }
  function effettoInRound(nomeInc, li) {
    const v = incantesimoSimile(nomeInc);
    const [durata, raggio] = DURATE_INC.get(norm(v ? v.nome : String(nomeInc || '').trim())) || [];
    if (!durata) return null;
    const r = roundDaDurata(durata, Math.max(1, n(li)));
    if (r.unita !== 'round' || !(r.round > 0)) return null;
    return { nome: v ? v.nome : String(nomeInc).trim(), round: r.round, durata, raggio: raggio || '' };
  }
  // Dal vivo: un giocatore ha lanciato dalla sua scheda un incantesimo in round → effetto nel tracker, lanciato dal suo PG
  function effettoDalVivo(c, pgId, e) {
    const inc = c?.incontro;
    if (!inc?.fase || !e || typeof e !== 'object') return false;
    const nome = String(e.nome || '').trim().slice(0, 80);
    const round = Math.round(Number(e.round));
    if (!nome || !(round >= 1 && round <= 1000)) return false;
    const cb = (inc.combattenti || []).find((x) => x.pgId && x.pgId === pgId);
    if (!cb) return false;
    const raggio = String(e.raggio || '').slice(0, 120);
    const durata = String(e.durata || '').slice(0, 120);
    const ef = { id: uid(), nome, lanciatoreId: cb.id, bersagli: /^personale/i.test(raggio) ? [cb.id] : [], rimanenti: round, inRound: true, bonus: {},
      nota: `Dalla scheda del giocatore · durata ${durata}${raggio ? ` · raggio ${raggio}` : ''}` };
    inc.effetti = inc.effetti || [];
    inc.effetti.push(ef);
    if (ef.rimanenti === 1) avvisaEffetto(inc, ef, 'ultimo');
    collegaEffetto(inc, ef);
    annota(inc, `✨ ${nomeCb(cb)}: ${nome} nel tracker per ${round} round`);
    return true;
  }
  // ---- D&D: concentrazione (un incantesimo alla volta; i danni la mettono a rischio) ----
  const concDnd = (nome) => !!(window.DND_CONTENUTI?.incantesimi || []).find((v) => norm(v[0]) === norm(nome || ''))?.[7];
  const concentrazioniDi = (inc, cb) => (inc.effetti || []).filter((x) => x.conc && x.lanciatoreId === cb.id);
  function finisceConcentrazione(inc, cb, motivo) { for (const x of concentrazioniDi(inc, cb)) terminaEffetto(inc, x, motivo); }
  // Chi è concentrato ha subito danni: a 0 PF perde la concentrazione, altrimenti avviso con la CD del tiro salvezza
  function dannoConcentrato(inc, cb, danni, pfDopo) {
    const l = concentrazioniDi(inc, cb);
    if (!l.length || !(danni > 0)) return '';
    if (pfDopo <= 0) { finisceConcentrazione(inc, cb, 'a 0 PF la concentrazione finisce'); return ''; }
    const cd = Math.max(10, Math.floor(danni / 2));
    const testo = `${nomeCb(cb)} è in concentrazione su ${l[0].nome}: tiro salvezza su Costituzione CD ${cd}`;
    annota(inc, `🧠 ${testo}`);
    inc.avvisi = [...(inc.avvisi || []).filter((a) => a.conc !== l[0].id), { id: uid(), efId: `conc-${l[0].id}-${uid()}`, conc: l[0].id, pg: cb.pgId || '', tipo: 'ultimo', round: n(inc.round), testo: `${testo}, o l'incantesimo finisce` }];
    return testo;
  }
  // Dal vivo, con i bersagli scelti dal giocatore: effetto nel tracker (se dura in round) e azione sullo schermo del tavolo.
  // bersagli: "io" = chi lancia, gli altri sono id dei combattenti (solo quelli visibili ai giocatori). Restituisce il testo dell'azione.
  // Dal vivo: il giocatore ha premuto «Fine turno» sul telefono. Vale solo se è davvero il turno del suo PG
  function fineTurnoDalVivo(c, pgId) {
    const inc = c?.incontro;
    const cb = inc?.fase ? (inc.combattenti || []).find((x) => x.id === inc.attivo) : null;
    if (!cb || !cb.pgId || cb.pgId !== pgId) return '';
    annota(inc, `⏭ ${nomeCb(cb)} finisce il turno`);
    azioni['inc-turno']({ dataset: { camp: c.id } });
    return nomeCb(cb);
  }
  // ---- Attacchi, danni e cure tirati dal giocatore sulla sua scheda, con il bersaglio scelto da lui ----
  const vistoDaPg = (x) => (x.ignoto ? 'Creatura misteriosa' : nomeCb(x));
  const caContatto = (inc, cb) => {
    const i = info(cb);
    if (i.scheda) return i.c?.contatto ?? '';
    const m = statDi(cb);
    return m && m[9] !== '' && m[9] != null ? n(m[9]) + (variazioni(inc, cb).contatto || 0) : '';
  };
  // Il colpo si confronta con la CA; danni e cure restano in attesa: li applica il master (interi, a metà o per niente).
  // Restituisce { per, righe: [{ nome (come lo vede il giocatore), vero, colpito: true | false | null }] } o null
  function tiroDalVivo(c, pgId, t) {
    const inc = c?.incontro;
    const chi = inc?.fase && t?.per ? inc.combattenti.find((x) => x.pgId && x.pgId === pgId) : null;
    if (!chi) return null;
    const su = [...new Set((t.bersagli || []).map((b) => (b === 'io' ? chi.id : b)))].map((id) => inc.combattenti.find((x) => x.id === id && !x.nascosto)).filter(Boolean);
    if (!su.length) return null;
    if (t.per === 'colpo') {
      const contatto = inc.sistema !== 'dnd' && inc.sistema !== 'sf' && /contatto/i.test(t.etichetta);
      chi.colpiVivi = {};
      const righe = su.map((b) => {
        const ca = contatto ? caContatto(inc, b) : caAttuale(inc, b);
        const cac = inc.sistema === 'sf' ? (info(b).scheda ? info(b).cac ?? '' : caContatto(inc, b)) : ca; // Starfinder: energia contro CAE, cinetica contro CAC
        const mira = inc.sistema === 'sf' ? `CAE ${ca}, CAC ${cac}` : `CA${contatto ? ' di contatto' : ''} ${ca}`;
        const passa = (x) => t.totale >= x;
        const colpito = ca === '' ? null : t.nat === 1 ? false : t.nat === 20 ? true : cac === '' || passa(ca) === passa(cac) ? passa(ca) : null;
        chi.colpiVivi[b.id] = colpito;
        const come = ca === '' ? 'CA sconosciuta, decidi tu' : `contro ${mira}, ${colpito === null ? 'colpisce solo la più bassa: decidi tu' : colpito ? `colpito${/critico/i.test(t.esito) ? ' (critico)' : ''}` : 'mancato'}`;
        annota(inc, `📡 ${nomeCb(chi)} attacca ${nomeCb(b)} (${t.etichetta || t.espr}): ${t.totale} ${come}`);
        return { nome: vistoDaPg(b), vero: nomeCb(b), colpito, come };
      });
      return { per: 'colpo', righe };
    }
    const q = Math.max(0, Math.round(t.totale));
    const g = su.length > 1 ? uid() : ''; // stesso tiro su più bersagli: il master li può applicare insieme
    inc.danniVivi = [...(inc.danniVivi || []), ...su.map((b) => ({ id: uid(), ...(g ? { g } : {}), chi: nomeCb(chi), per: t.per, etichetta: t.etichetta || t.espr, q, su: b.id, colpito: t.per === 'danni' ? chi.colpiVivi?.[b.id] ?? null : null }))].slice(-60);
    return { per: t.per, righe: su.map((b) => ({ nome: vistoDaPg(b), vero: nomeCb(b), colpito: null })) };
  }
  function boxDanniVivi(inc, attr) {
    const l = inc.fase ? (inc.danniVivi || []).map((x) => [x, inc.combattenti.find((cb) => cb.id === x.su)]).filter(([, cb]) => cb) : [];
    if (!l.length) return '';
    const fatti = new Set();
    const insieme = (x) => { // prima riga di un tiro su più bersagli: tutti in un colpo solo
      const altri = x.g && !fatti.has(x.g) ? l.filter(([y]) => y.g === x.g) : [];
      fatti.add(x.g);
      if (altri.length < 2) return '';
      const cura = x.per === 'cura', b = (modo, testo, cl) => `<button class="btn-piccolo ${cl}" data-azione="inc-vivo-tutti" ${attr} data-g="${esc(x.g)}" data-modo="${modo}">${testo}</button>`;
      return `<div class="inc-avviso inc-vivo-gruppo"><span>📡 <b>${esc(x.chi)}</b> → <b>${altri.length} bersagli</b> · ${esc(x.etichetta)}</span>
        ${b('si', cura ? `+${x.q} a tutti` : `−${x.q} a tutti`, 'primario')}${cura ? '' : b('meta', `½ −${Math.floor(x.q / 2)} a tutti`, '')}${b('no', '× Ignora tutti', '')}</div>`;
    };
    return `<div class="inc-avvisi inc-danni-vivi">${l.map(([x, cb]) => {
      const cura = x.per === 'cura', b = (modo, testo, titolo, cl) => `<button class="btn-piccolo ${cl}" data-azione="inc-vivo-danno" ${attr} data-vd="${esc(x.id)}" data-modo="${modo}" title="${titolo}">${testo}</button>`;
      return `${insieme(x)}<div class="inc-avviso"><span>📡 <b>${esc(x.chi)}</b> → <b>${esc(nomeCb(cb))}</b> · ${esc(x.etichetta)}${x.colpito === false ? ' <small class="oltre">attacco mancato</small>' : x.colpito ? ' <small class="cm-piu">colpito</small>' : ''}</span>
        ${b('si', cura ? `+${x.q} cura` : `−${x.q} danni`, cura ? 'Applica la cura' : 'Applica i danni', 'primario')}${cura ? '' : b('meta', `½ −${Math.floor(x.q / 2)}`, 'Metà danni (tiro salvezza riuscito, resistenza)', '')}
        ${b('no', '×', 'Ignora', '')}</div>`;
    }).join('')}</div>`;
  }
  function applicaVivo(inc, x, modo) {
    inc.danniVivi = (inc.danniVivi || []).filter((y) => y !== x);
    const cb = inc.combattenti.find((y) => y.id === x.su), q = modo === 'meta' ? Math.floor(x.q / 2) : x.q;
    if (!cb || modo === 'no') return;
    const avvisi = dannoCura(inc, cb, x.per === 'cura' ? 1 : -1, q, { tipo: tipoDanno(x.etichetta) });
    annota(inc, `📡 ${x.chi}: ${q} ${x.per === 'cura' ? 'PF curati a' : 'danni a'} ${nomeCb(cb)} (${x.etichetta}${modo === 'meta' ? ', dimezzati' : ''})`);
    for (const [t, k] of avvisi) ctx.toast(t, k);
  }
  function lancioDalVivo(c, pgId, l) {
    const inc = c?.incontro;
    if (!inc?.fase || !l || typeof l !== 'object') return '';
    const nome = String(l.nome || '').trim().slice(0, 80);
    const cb = (inc.combattenti || []).find((x) => x.pgId && x.pgId === pgId);
    if (!nome || !cb) return '';
    const ids = [...new Set((Array.isArray(l.bersagli) ? l.bersagli : []).slice(0, 20).map((b) => (b === 'io' ? cb.id : String(b))))]
      .filter((id) => inc.combattenti.some((x) => x.id === id && !x.nascosto));
    const visto = (x) => (x.ignoto ? 'Creatura misteriosa' : nomeCb(x));
    const su = ids.map((id) => inc.combattenti.find((x) => x.id === id)).map((x) => (x === cb ? 'sé' : visto(x)));
    const round = Math.round(Number(l.round));
    let durata = '';
    // Effetto a durata: in round, in minuti/ore (contati in round, senza avviso di scadenza) o, per un incantesimo
    // che non è nel catalogo, a durata libera (lo chiude il master)
    const aTempo = round >= 1 && round <= 100000;
    // D&D: ci si concentra su un incantesimo alla volta, il nuovo fa finire il precedente
    if (l.conc) finisceConcentrazione(inc, cb, 'concentrazione spostata su un altro incantesimo');
    if (aTempo || l.sconosciuto || l.libera) {
      const raggio = String(l.raggio || '').slice(0, 120);
      const inRound = aTempo ? l.inRound !== false : false;
      const ef = { id: uid(), nome, lanciatoreId: cb.id, bersagli: ids.length ? ids : /^personale/i.test(raggio) ? [cb.id] : [], rimanenti: aTempo ? round : '', inRound, bonus: {}, ...(l.conc ? { conc: true } : {}),
        nota: `Dalla scheda del giocatore · ${l.conc ? 'concentrazione · ' : ''}${l.sconosciuto && !aTempo ? 'non è nel catalogo: durata libera, chiudilo tu' : l.libera && !aTempo ? `durata «${String(l.durata || '').slice(0, 120)}»: chiudilo tu quando finisce` : `durata ${String(l.durata || '').slice(0, 120)}`}${raggio ? ` · raggio ${raggio}` : ''}` };
      inc.effetti = inc.effetti || [];
      inc.effetti.push(ef);
      if (inRound && ef.rimanenti === 1) avvisaEffetto(inc, ef, 'ultimo');
      collegaEffetto(inc, ef);
      durata = !aTempo ? '' : inRound ? ` (${round} round)` : round >= 600 ? ` (${Math.round(round / 600)} ore)` : ` (${Math.round(round / 10)} minuti)`;
    }
    const elenco = su.map((x, k) => (x === 'sé' && k === 0 ? 'di sé' : x));
    const unisci = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : l[0] || '');
    const testo = `✨ ${visto(cb)} lancia ${nome}${su.length ? ` su ${unisci(elenco)}` : ''}${durata}`;
    annota(inc, testo);
    // Ultime azioni sullo schermo dei giocatori (la più recente in alto)
    inc.azioniSchermo = [{ testo, round: n(inc.round) }, ...(inc.azioniSchermo || [])].slice(0, 3);
    return testo;
  }
  // Livello dell'incantatore di un combattente: dalla scheda per i PG (la classe che conosce l'incantesimo, se c'è)
  function liDi(cb, nomeInc) {
    const p = cb?.pgId ? ctx.personaggio(cb.pgId) : null;
    if (!p || ctx.regDi(p).scheda !== 'pf1') return 0;
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    const v = incantesimoDi(nomeInc);
    const adatto = d.incantatori.find((inc) => v && v.livelli[listaDi(inc)] !== undefined);
    const ci = adatto ? c.incantatori.find((x) => x.id === adatto.id) : null;
    return ci ? ci.cl : Math.max(0, ...c.incantatori.map((x) => x.cl));
  }
  // Numeri di un effetto, per il chip: quelli del primo bersaglio (o quelli automatici, se non ne ha ancora)
  const testoNumeri = (inc, ef) => ES.testo(vociEffetto(inc, ef, inc.combattenti.find((x) => ef.bersagli.includes(x.id))), inc.sistema);
  // Accanto all'effetto: se i bersagli hanno numeri diversi (Preghiera: +1 agli alleati, −1 ai nemici) li dice per gruppo
  function testoNumeriChip(inc, ef) {
    const gruppi = new Map();
    for (const cb of inc.combattenti.filter((x) => ef.bersagli.includes(x.id))) {
      const t = ES.testo(vociEffetto(inc, ef, cb), inc.sistema);
      if (!gruppi.has(t)) gruppi.set(t, []);
      gruppi.get(t).push(nomeCb(cb));
    }
    if (gruppi.size <= 1) return testoNumeri(inc, ef);
    return [...gruppi].filter(([t]) => t).map(([t, chi]) => `${chi.join(', ')}: ${t}`).join(' · ');
  }
  const AIUTO_NUMERI = 'Scrivili separati da virgole: CA +2, colpire −1, danni +1d4, TS +1, Riflessi −1, Percezione −2, iniziativa +4. In D&amp;D anche «colpire svantaggio» o «TS DES vantaggio»; in Starfinder anche una condizione, per esempio «Infermo». Vuoto = automatici; 0 = nessuno';
  let numeriDi = ''; // effetto con bersagli e numeri aperti
  function editorNumeri(c, inc) {
    const ef = (inc.effetti || []).find((x) => x.id === numeriDi);
    if (!ef) return '';
    return `<form class="riga-form ef-editor" data-form="inc-effetto-numeri" autocomplete="off"><input type="hidden" name="camp" value="${c.id}"><input type="hidden" name="ef" value="${ef.id}">
      <b>✨ ${esc(ef.nome)}</b><label class="ef-campo" title="${AIUTO_NUMERI}">Numeri <input id="ef-numeri" name="numeri" value="${esc(ef.numeri || testoNumeri(inc, ef))}" placeholder="es. CA +2, colpire −1"></label>
      <div class="inc-bersagli"><span class="muto">Bersagli:</span> ${inc.combattenti.map((cb) => `<label class="pf-chk"><input type="checkbox" name="bersagli" value="${cb.id}" ${ef.bersagli.includes(cb.id) ? 'checked' : ''}> ${esc(nomeCb(cb))}</label>`).join('')}</div>
      <button class="primario">Applica</button><button type="button" data-azione="inc-effetto-numeri" data-camp="${c.id}" data-ef="${ef.id}">Chiudi</button></form>`;
  }
  // Numeri scritti male: avviso, e non si cambia niente
  function numeriOk(inc, testo) {
    const { errori } = ES.leggi(testo, inc.sistema);
    if (errori.length) ctx.toast(`Non capisco ${errori.map((x) => `«${esc(x)}»`).join(', ')}. Scrivi per esempio: CA +2, colpire −1, TS +1`, 'errore');
    return !errori.length;
  }
  function sezioneScontro(c, inc, attr, parte = '') {
    // Pannello di preparazione: chi è consapevole dei nemici
    if (preparaScontro === c.id && !inc.fase) {
      return `<div class="pannello inc-prepara"><h3>⚔ Inizia lo scontro</h3>
        <p class="muto">Spunta chi è <b>consapevole</b> dei nemici. Se qualcuno non lo è, c'è un <b>round di sorpresa</b> in cui agiscono solo i consapevoli (un'azione standard o di movimento). Le iniziative mancanti si tirano da sole.</p>
        <div class="riv-griglia">${inc.combattenti.map((cb) => `<label class="riv"><input type="checkbox" data-azione="inc-consapevole" ${attr} data-cb="${cb.id}" ${cb.consapevole !== false ? 'checked' : ''}> ${esc(nomeCb(cb))}</label>`).join('')}</div>
        <div class="pf-piede"><button class="primario" data-azione="inc-avvia" ${attr}>⚔ Avvia lo scontro</button><button data-azione="inc-prepara-chiudi" ${attr}>Annulla</button></div></div>`;
    }
    if (!inc.fase) return '';
    // Effetti attivi e modulo per un nuovo effetto
    const effetti = (inc.effetti || []).map((ef) => {
      const lanc = inc.combattenti.find((x) => x.id === ef.lanciatoreId);
      const su = ef.bersagli.map((id) => inc.combattenti.find((x) => x.id === id)).filter(Boolean).map(nomeCb);
      const inRound = ef.inRound !== false;
      const r = ef.rimanenti === '' || ef.rimanenti == null ? null : n(ef.rimanenti);
      const durata = r == null ? '∞' : inRound ? `${r} r` : r >= 600 ? `~${Math.ceil(r / 600)} h` : `~${Math.ceil(r / 10)} min`;
      return `<span class="chip chip-effetto${inRound && r === 1 ? ' in-scadenza' : ''}" title="${esc(ef.nota || '')}${inRound && r === 1 ? ' — ultimo round' : !inRound && r != null ? ' — durata lunga: nessun avviso di scadenza' : ''}">✨ <b>${esc(ef.nome)}</b>${lanc ? ` <small>da ${esc(nomeCb(lanc))}</small>` : ''}${su.length ? ` <small>su ${esc(su.join(', '))}</small>` : ''}
        <b class="chip-durata">${inRound && r === 1 ? '⚠ ' : ''}${durata}</b>${Object.keys(ef.bonus || {}).length ? ' <small title="Bonus attivo sulle schede dei PG bersaglio">📋</small>' : ''}${(() => { const t = testoNumeriChip(inc, ef); return t ? ` <small class="ef-numeri" title="Numeri che cambia ai bersagli${ef.numeri ? ', scritti da te' : ''}">${esc(t)}</small>` : ''; })()}
        <button class="btn-mini" data-azione="inc-effetto-numeri" ${attr} data-ef="${ef.id}" title="Bersagli e numeri di questo effetto">✎</button>
        <button class="chip-x" data-azione="inc-effetto-x" ${attr} data-ef="${ef.id}" title="Termina l'effetto">×</button></span>`;
    }).join('');
    const opzLanc = inc.combattenti.map((cb) => [cb.id, nomeCb(cb)]);
    const registro = inc.registro || [];
    const perRound = [...new Set(registro.map((x) => x.round))].map((r) => `<div class="reg-round"><b>${r === 0 ? 'Sorpresa' : `Round ${r}`}</b><ul>${registro.filter((x) => x.round === r).map((x) => `<li>${esc(x.testo)}</li>`).join('')}</ul></div>`).join('');
    const avvisi = (inc.avvisi || []).map((a) => `<div class="inc-avviso ${a.tipo}">
        <span>${a.conc ? '🧠' : a.tipo === 'scaduto' ? '⏰' : '⚠'} ${esc(a.testo)} <small class="muto">(round ${a.round || '—'})</small></span>
        ${a.conc && a.pg ? `<button class="btn-piccolo comb-tiro" data-azione="dnd-tira" data-id="${a.pg}" data-tiro="conc" title="Tiro salvezza su Costituzione (Maiusc = vantaggio, Ctrl = svantaggio)">🎲 TS</button>` : ''}${a.conc ? `<button class="btn-piccolo" data-azione="inc-effetto-x" ${attr} data-ef="${a.conc}" data-motivo="concentrazione persa" title="Tiro salvezza fallito: l'incantesimo finisce">Fallito</button><button class="btn-piccolo" data-azione="inc-avviso-x" ${attr} data-avv="${a.id}" title="Tiro salvezza superato: resta in concentrazione">Superato</button>` : ''}
        <button class="chip-x" data-azione="inc-avviso-x" ${attr} data-avv="${a.id}" title="Chiudi l'avviso">×</button></div>`).join('');
    const boxAvvisi = `${boxDanniVivi(inc, attr)}${avvisi ? `<div class="inc-avvisi">${avvisi}${(inc.avvisi || []).length > 1 ? `<button class="btn-piccolo" data-azione="inc-avviso-x" ${attr} data-avv="" title="Chiude tutti gli avvisi">Chiudi tutti</button>` : ''}</div>` : ''}`;
    const boxEffetti = `<div class="inc-effetti-lista">${effetti || '<span class="muto">Nessun effetto a durata attivo.</span>'}</div>
        ${editorNumeri(c, inc)}<details class="inc-nuovo-effetto"><summary>✨ Aggiungi incantesimo o effetto a durata</summary>
          <form class="riga-form" data-form="inc-effetto" autocomplete="off">
            <input type="hidden" name="camp" value="${c.id}">
            <label>Lanciato da <select name="lanciatore">${opz(opzLanc, inc.attivo)}</select></label>
            <input name="nome" list="pf1-effetti" placeholder="Incantesimo o effetto (es. Benedizione)" required>
            <label title="Livello dell'incantatore: per i PG si prende dalla scheda">LI <input name="li" type="number" min="0" class="mini" placeholder="auto"></label>
            <label title="Solo gli effetti in round danno l'avviso di scadenza">Durata <input name="durata" type="number" min="1" class="mini" placeholder="∞">
              <select name="unita"><option value="round">round</option><option value="minuti">minuti</option><option value="ore">ore</option></select></label>
            <button type="button" class="btn-piccolo" data-azione="inc-durata-wiki" ${attr} title="Legge la durata dal wiki e la calcola dal livello dell'incantatore">📖 dal wiki</button>
            <span class="muto inc-durata-nota"></span>
            <label class="ef-campo" title="${AIUTO_NUMERI}">Numeri <input name="numeri" placeholder="vuoto = automatici, se li conosco"></label>
            <div class="inc-bersagli"><span class="muto">Bersagli:</span> ${inc.combattenti.map((cb) => `<label class="pf-chk"><input type="checkbox" name="bersagli" value="${cb.id}"> ${esc(nomeCb(cb))}</label>`).join('')}</div>
            <button class="primario">Aggiungi effetto</button>
          </form>
        </details>`;
    const boxRegistro = `${perRound || '<p class="muto">Ancora vuoto.</p>'}
          ${registro.length ? `<div class="pf-piede"><button class="btn-piccolo primario" data-azione="inc-registro-bozza" ${attr} title="Chi c'era, i momenti importanti round per round, com'è finita: da completare nel diario">📝 Scrivi la bozza nel diario</button> <button class="btn-piccolo" data-azione="inc-registro-diario" ${attr} title="Tutte le righe, così come sono">📜 Copia il registro completo</button></div>` : ''}`;
    const elenco = `<datalist id="pf1-effetti">${(ES.TAB[inc.sistema] ? ES.noti(inc.sistema, PRESET_BONUS) : Object.keys(PRESET_BONUS)).map((k) => `<option value="${esc(k)}">numeri automatici</option>`).join('')}${[...INCANTESIMI.values()].map((v) => `<option value="${esc(v.nome)}">`).join('')}</datalist>`;
    if (parte === 'avvisi') return boxAvvisi ? `<div class="inc-effetti">${boxAvvisi}</div>` : '';
    if (parte === 'effetti') return `<div class="inc-effetti">${boxEffetti}</div>${elenco}`;
    if (parte === 'registro') return `<div class="inc-registro">${boxRegistro}</div>`;
    return `<div class="inc-effetti">
        ${boxAvvisi}
        ${boxEffetti}
        <details class="inc-registro"><summary>📜 Registro dello scontro <small class="muto">(${registro.length})</small></summary>
          ${boxRegistro}
        </details>
      </div>
      ${elenco}`;
  }

  const cbDa = (el) => {
    const c = ctx.campagna(el.dataset.camp);
    const inc = incontroDi(c);
    return { c, inc, cb: inc.combattenti.find((x) => x.id === el.dataset.cb) };
  };

  Object.assign(azioni, {
    'inc-pg'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      const presenti = new Set(inc.combattenti.map((x) => x.pgId));
      const pgs = ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG' && !presenti.has(p.id) && (el.dataset.pg === '*' || p.id === el.dataset.pg));
      for (const p of pgs) inc.combattenti.push(combattentePersonaggio(p));
      ordina(inc);
      ctx.salva();
      ctx.render();
    },
    // Maiusc = vantaggio, Ctrl = svantaggio (2d20, il più alto o il più basso)
    'inc-tira'(el, e) {
      const t = CMo.tiro(el.dataset.espr, e?.shiftKey ? 1 : e?.ctrlKey ? -1 : 0);
      const tiro = ctx.eseguiTiro(t.espr, el.dataset.etich.replace(/ \((?:s?vantaggio)\)$/, '') + (t.modo > 0 ? ' (vantaggio)' : t.modo < 0 ? ' (svantaggio)' : ''), el.dataset.critico ? { critico: Number(el.dataset.critico) } : {});
      esitoAttacco(el, tiro);
    },
    // Danni e cure tirati da un giocatore collegato: il master li applica al bersaglio scelto
    'inc-vivo-danno'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const x = (inc.danniVivi || []).find((y) => y.id === el.dataset.vd);
      if (!x) return;
      applicaVivo(inc, x, el.dataset.modo);
      ctx.salva();
      ctx.render();
    },
    // Tutti i bersagli dello stesso tiro; chi è stato mancato dall'attacco resta da decidere a mano
    'inc-vivo-tutti'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp)), modo = el.dataset.modo;
      for (const x of (inc.danniVivi || []).filter((y) => y.g && y.g === el.dataset.g && (modo === 'no' || y.colpito !== false))) applicaVivo(inc, x, modo);
      ctx.salva();
      ctx.render();
    },
    // D&D: usi, ricariche, azioni leggendarie e rigenerazione del mostro (src/mostri-dnd.js)
    'inc-md'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb || !MD) return;
      const riga = MD.usa(cb, el.dataset, () => Dadi.tira('1d6').totale);
      if (riga) { if (inc.fase) annota(inc, `${nomeCb(cb)} · ${riga}`); if (/ricarica 1d6/.test(riga)) ctx.toast(`👹 ${esc(riga)}`); }
      ctx.salva();
      ctx.render();
    },
    'inc-png'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      const id = document.getElementById(`inc-png-${c.id}`)?.value;
      const p = id ? ctx.personaggio(id) : null;
      if (!p) return;
      inc.combattenti.push(combattentePersonaggio(p));
      if (inc.fase) annota(inc, `${p.nome} entra nello scontro`);
      ordina(inc);
      ctx.salva();
      ctx.render();
    },
    async 'inc-schermo'(el) {
      try { await ctx.apriSchermo(el.dataset.camp); } catch (e) { ctx.toast(`Schermo non aperto: ${esc(e.message)}`, 'errore'); }
    },
    'inc-azione'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      const a = cb.azioni = cb.azioni || nuoveAzioni({});
      const k = el.dataset.k;
      const suo = inc.attivo === cb.id;
      if (k === 'completa') { const v = !(a.standard && a.movimento && a.rapida); a.standard = v; a.movimento = v; a.rapida = v; }
      else if (k === 'completo') { const v = !(a.standard && a.movimento); a.standard = v; a.movimento = v; }
      else if ((k === 'standard' || k === 'movimento') && inc.fase === 'sorpresa') { const v = !a[k]; a.standard = v; a.movimento = v; }
      else if (k === 'immediata') {
        a.immediata = !a.immediata;
        if (suo) a.veloce = a.immediata;
        else a.immediataFuori = a.immediata;
      } else if (k === 'veloce') { a.veloce = !a.veloce; a.immediata = a.veloce; }
      else a[k] = !a[k];
      ctx.salva();
      ctx.render();
    },
    'inc-ado'(el) {
      const { cb } = cbDa(el);
      if (!cb) return;
      const a = cb.azioni = cb.azioni || nuoveAzioni({});
      a.ado = Math.max(0, Math.min(maxAdo(cb), n(a.ado) + Number(el.dataset.d)));
      ctx.salva();
      ctx.render();
    },
    async 'inc-scena'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      try {
        const url = await ctx.scegliImmagine(1280);
        if (!url) return;
        scena_.togli(ctx.campagna(el.dataset.camp)); // solo a immagine scelta: annullando, la scena resta
        const x = { id: uid(), img: url, nome: '', cb: '' };
        sceneDi(inc).push(x);
        inc.scenaAttiva = x.id;
        if (!inc.scenaModo || inc.scenaModo === 'nessuna') inc.scenaModo = 'una';
        ctx.salva();
        ctx.render();
        ctx.toast(`🖼 Immagine di scena aggiunta${inc.scenaModo === 'griglia' ? ' alla griglia' : ''} sullo schermo dei giocatori`);
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    async 'inc-musica-file'(el) {
      const c = ctx.campagna(el.dataset.camp);
      try {
        const scelti = await ctx.scegliMusica();
        if (!scelti?.length) return;
        const m = musicaDi(c);
        for (const s of scelti) m.brani.push({ id: uid(), nome: s.nome, ...(s.file ? { file: s.file } : { url: s.url }), tipo: 'file', ...(s.temporaneo ? { temporaneo: true } : {}) });
        ctx.salva();
        ridisegnaMusica();
        ctx.toast(`🎵 ${scelti.length} bran${scelti.length > 1 ? 'i aggiunti' : 'o aggiunto'}`);
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'inc-musica-link'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const campo = document.getElementById(`musica-link-${c.id}`);
      const url = (campo?.value || '').trim();
      if (!/^https?:\/\/\S+$/i.test(url)) { ctx.toast('Incolla un link che inizi con http:// o https://', 'errore'); return; }
      let nome = url;
      try { const u = new URL(url); nome = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.hostname).replace(/\.[a-z0-9]{2,4}$/i, '') || u.hostname; if (ESTERNI.test(u.hostname)) nome = `${u.hostname.replace(/^www\./, '')}${u.searchParams.get('v') ? ' · ' + u.searchParams.get('v') : ''}`; } catch { /* resta il link */ }
      musicaDi(c).brani.push({ id: uid(), nome, url, tipo: ESTERNI.test(url) ? 'esterno' : 'link' });
      ctx.salva();
      ridisegnaMusica();
    },
    'inc-musica-play'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const b = musicaDi(c).brani.find((x) => x.id === el.dataset.brano);
      if (!b) return;
      if (b.tipo === 'esterno') { window.open(b.url, '_blank', 'noopener'); return; }
      if (suono.brano === b.id && suono.audio && suono.campagna === c.id) { if (suono.audio.paused) suono.audio.play().catch(() => {}); else suono.audio.pause(); return; }
      suona(c, b);
    },
    'inc-musica-pausa'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const a = suono.audio;
      if (a && suono.brano && suono.campagna === c.id) { if (a.paused) a.play().catch(() => {}); else a.pause(); return; }
      const primo = musicaDi(c).brani.find((b) => b.tipo !== 'esterno');
      if (primo) suona(c, primo); else ctx.toast('Aggiungi prima un file audio o un link diretto', 'errore');
    },
    // Casella chiusa: resta una riga con i comandi; la scelta vale per la campagna
    'inc-musica-apri'(el) {
      const m = musicaDi(ctx.campagna(el.dataset.camp));
      m.chiusa = !m.chiusa;
      ctx.salva();
      ridisegnaMusica();
    },
    'inc-musica-stop'() { if (suono.audio) { suono.audio.pause(); suono.audio.currentTime = 0; } suono.brano = null; ridisegnaMusica(); },
    'inc-musica-succ'(el) { cambiaBrano(el, 1); },
    'inc-musica-prec'(el) { cambiaBrano(el, -1); },
    'inc-musica-x'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const m = musicaDi(c);
      if (suono.brano === el.dataset.brano && suono.audio) { suono.audio.pause(); suono.brano = null; }
      m.brani = m.brani.filter((b) => b.id !== el.dataset.brano);
      ctx.salva();
      ridisegnaMusica();
    },
    // Con una scena: la toglie dall'elenco. Senza (Stream Deck «via-scena»): non ne mostra più nessuna, l'elenco resta
    'inc-scena-x'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      if (el.dataset.scena) inc.scene = sceneDi(inc).filter((x) => x.id !== el.dataset.scena);
      else inc.scenaModo = 'nessuna';
      ctx.salva();
      ctx.render();
    },
    'inc-scena-modo'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      if (!['una', 'griglia', 'nessuna'].includes(el.dataset.modo)) return;
      inc.scenaModo = el.dataset.modo;
      ctx.salva();
      ctx.render();
    },
    'inc-scena-mostra'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      if (!sceneDi(inc).some((x) => x.id === el.dataset.scena)) return;
      inc.scenaAttiva = el.dataset.scena;
      inc.scenaModo = 'una';
      ctx.salva();
      ctx.render();
    },
    // Avanti e indietro tra le scene che si possono mostrare (non quelle di chi è nascosto o sconosciuto)
    'inc-scena-scorri'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const l = sceneDi(inc).filter((x) => !scenaSegreta(inc, x));
      if (!l.length) return;
      const i = Math.max(0, l.findIndex((x) => x.id === (sceneSchermo(inc)[0]?.id || inc.scenaAttiva)));
      inc.scenaAttiva = l[(i + Number(el.dataset.d || 1) + l.length) % l.length].id;
      inc.scenaModo = 'una';
      ctx.salva();
      ctx.render();
    },
    'inc-scena-sposta'(el) {
      const l = sceneDi(incontroDi(ctx.campagna(el.dataset.camp)));
      const i = l.findIndex((x) => x.id === el.dataset.scena);
      const j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      ctx.salva();
      ctx.render();
    },
    'inc-scena-turno'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.scenaTurno = !inc.scenaTurno;
      ctx.salva();
      ctx.render();
    },
    async 'inc-sfondo'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      try {
        const url = await ctx.scegliImmagine(1600);
        if (!url) return;
        inc.sfondo = url;
        ctx.salva();
        ctx.render();
        ctx.toast('🌄 Immagine di sfondo messa dietro il tracker e lo schermo dei giocatori');
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'inc-sfondo-x'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      delete inc.sfondo;
      ctx.salva();
      ctx.render();
    },
    // ---- Schermo dei giocatori: nascosti, sconosciuti, messaggio, tiri pubblici, grandezza del testo ----
    'inc-nascondi'(el) {
      const cb = incontroDi(ctx.campagna(el.dataset.camp)).combattenti.find((x) => x.id === el.dataset.cb);
      if (!cb) return;
      cb.nascosto = !cb.nascosto;
      ctx.salva();
      ctx.render();
    },
    'inc-rivela'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      for (const cb of inc.combattenti) delete cb.nascosto;
      ctx.salva();
      ctx.render();
    },
    // PNG alleato o nemico dei PG: gli effetti già attivi che lo toccano si ricalcolano (Preghiera: da +1 a −1)
    'inc-parte'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const cb = inc.combattenti.find((x) => x.id === el.dataset.cb);
      if (!cb || !ePng(cb)) return;
      cb.parte = cb.parte === 'mostro' ? 'pg' : 'mostro';
      for (const ef of inc.effetti || []) {
        if (ef.numeri || (ef.lanciatoreId !== cb.id && !ef.bersagli.includes(cb.id))) continue;
        scollegaEffetto(inc, ef);
        ef.bonus = {};
        collegaEffetto(inc, ef);
      }
      annota(inc, `${nomeCb(cb)} è ${cb.parte === 'mostro' ? 'nemico' : 'alleato'} dei PG`);
      ctx.salva();
      ctx.render();
    },
    'inc-ignoto'(el) {
      const cb = incontroDi(ctx.campagna(el.dataset.camp)).combattenti.find((x) => x.id === el.dataset.cb);
      if (!cb) return;
      cb.ignoto = !cb.ignoto;
      ctx.salva();
      ctx.render();
    },
    'inc-messaggio'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.messaggio = String(document.getElementById(`inc-msg-${el.dataset.camp}`)?.value || '').trim().slice(0, 200);
      ctx.salva();
      ctx.render();
      ctx.toast(inc.messaggio ? '📢 Messaggio sullo schermo dei giocatori' : 'Messaggio tolto');
    },
    'inc-messaggio-x'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      delete inc.messaggio;
      ctx.salva();
      ctx.render();
    },
    'inc-in-cima'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.inCima = inc.inCima === false;
      ctx.salva();
      ctx.render();
    },
    'inc-meteo'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.meteo = METEO.some(([k]) => k === el.dataset.m) ? el.dataset.m : '';
      ctx.salva();
      ctx.render();
    },
    'inc-colonne'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.dueColonne = !inc.dueColonne;
      ctx.salva();
      ctx.render();
    },
    'inc-tiri-pubblici'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.tiriPubblici = !inc.tiriPubblici;
      if (!inc.tiriPubblici) delete inc.tiriSchermo;
      ctx.salva();
      ctx.render();
    },
    'sch-suono-prova'() {
      if (!volumeTurno()) ctx.toast('Il suono di cambio turno è a zero: alza il volume per sentirlo');
      suonoTurno();
    },
    'sch-scala'(el) {
      const v = Math.round(Math.min(2, Math.max(0.7, scalaSchermo() + 0.1 * Number(el.dataset.d))) * 10) / 10;
      try { localStorage.setItem('schermo-scala', String(v)); } catch { /* niente */ }
      document.querySelector('.schermo')?.style.setProperty('--sch-scala', v);
    },
    // ---- Editor dei mostri personalizzati ----
    'mc-crea'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      p.creatoMostro = NUOVO_MOSTRO();
      ctx.salva();
      ctx.render();
    },
    'mc-elimina'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p?.creatoMostro || !confirm('Togliere le statistiche create per questo mostro?')) return;
      delete p.creatoMostro;
      ctx.salva();
      ctx.render();
    },
    'mc-ts'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p?.creatoMostro;
      if (!x) return;
      const max = CM.TIPI[x.tipo]?.ts;
      const l = (x.tsScelti || []).filter((k) => k !== el.dataset.k);
      if (!(x.tsScelti || []).includes(el.dataset.k)) l.push(el.dataset.k);
      x.tsScelti = typeof max === 'number' ? l.slice(-max) : l;
      ctx.salva();
      ctx.render();
    },
    'mc-taglia'(el) {
      const x = ctx.personaggio(el.dataset.id)?.creatoMostro;
      if (!x) return;
      const tg = CM.TAGLIE[x.taglia] || CM.TAGLIE.Media;
      x.car = { ...x.car, FOR: tg[2], DES: tg[3], COS: x.tipo === 'Costrutto' || x.tipo === 'Non Morto' ? '' : tg[4] };
      ctx.salva();
      ctx.render();
    },
    'mc-aggiungi'(el) {
      const x = ctx.personaggio(el.dataset.id)?.creatoMostro;
      if (!x) return;
      const lista = el.dataset.lista;
      x[lista] = x[lista] || [];
      x[lista].push(lista === 'attacchi' ? { id: uid(), nome: '', tipo: 'mischia', dadi: '1d6', bonusColpire: '', bonusDanni: '', secondario: false } : { id: uid(), nome: '', ts: 'Riflessi', car: 'COS' });
      ctx.salva();
      ctx.render();
    },
    'mc-togli'(el) {
      const x = ctx.personaggio(el.dataset.id)?.creatoMostro;
      if (!x) return;
      x[el.dataset.lista].splice(Number(el.dataset.i), 1);
      ctx.salva();
      ctx.render();
    },
    'inc-info-mostro'(el) {
      const sf = el.dataset.sistema === 'sf';
      const dnd = el.dataset.sistema === 'dnd';
      const m = mostroDi(el.dataset.nome, el.dataset.sistema);
      if (!m) return;
      // PNG pronto: tutta la scheda (anche incantesimi, talenti e oggetti), poi tattiche e descrizione
      if (m.chiave && PP.bloccoDi) { apriInfo(m[0], PP.bloccoDi(m.chiave), paginaWiki(m[22]), PP.testoDi); return; }
      const car = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k, i) => `${k} ${m[18][i] == null ? '—' : sf || dnd ? segno(m[18][i]) : m[18][i]}`).join(', ');
      apriInfo(m[0], `<div class="info-fatti">${fatto('GS / PE', `${m[1]} / ${m[2]}`)}${fatto('Tipo', `${m[4]} ${m[3]} · ${m[5]}`)}${sf ? fatto('Ruolo', m[10]) : ''}
        ${fatto('CA', dnd ? String(m[8]) : sf ? `CAE ${m[8]}, CAC ${m[9]}` : `${m[8]}, contatto ${m[9]}, impreparato ${m[10]}`)}
        ${fatto('PF', sf ? String(m[11]) : `${m[11]} (${m[12]})`)}${fatto('TS', el.dataset.sistema === 'dnd' ? ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k, i) => `${k} ${segno(m[13][i] ?? 0)}`).join(', ') : `Tem ${segno(m[13][0] ?? 0)}, Rif ${segno(m[13][1] ?? 0)}, Vol ${segno(m[13][2] ?? 0)}`)}${fatto('Difese', m[14])}
        ${fatto('Velocità', m[15])}${fatto('Mischia', m[16])}${fatto('Distanza', m[17])}${fatto(sf || dnd ? 'Modificatori di caratteristica' : 'Caratteristiche', car)}${dnd && m[23] ? fatto('Fonte', `${m[23]} (descrizione sul manuale)`) : ''}${sf || dnd ? '' : fatto('BAB / BMC / DMC', `${segno(m[19] || 0)} / ${segno(m[20] || 0)} / ${m[21]}`)}</div>${dnd && MD ? MD.testo(m) : ''}`,
        m.personalizzato ? '' : paginaWiki(m[22] || m[0]), (doc) => {
          // Descrizione del mostro: i paragrafi di testo della pagina, senza il blocco statistiche
          const righe = blocchiTesto(doc).filter((r) => r.length > 60 && !/^(PE|Iniziativa|CA|PF|Tiri Salvezza|Velocità|Mischia|Caratteristiche|Talenti|Abilità)\b/.test(r));
          return righe.slice(0, 8).join('\n\n');
        }, { sf: 'sf', dnd: 'dnd' }[el.dataset.sistema] || 'pf1');
    },
    'inc-compagni'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      for (const { p, d, r, x } of compagniDa(c)) {
        const s = calcolaCompagno(d, calcola(p, r), x);
        const tipo = TIPI_COMPAGNO.find((t) => t[0] === x.tipo)?.[1] || 'Compagno';
        const pf = x.pfAttuali === '' || x.pfAttuali == null ? s.pf : n(x.pfAttuali);
        inc.combattenti.push({ id: uid(), compagnoId: x.id, nome: `${x.nome || x.specie || tipo} (${p.nome})`, iniz: '', modIniz: s.iniz, ca: s.ca, pfMax: s.pf, pf, condizioni: [] });
      }
      ordina(inc);
      ctx.salva();
      ctx.render();
    },
    'inc-iniziativa'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      const tirati = [];
      for (const cb of inc.combattenti) {
        if (cb.iniz !== '' && cb.iniz != null) continue;
        const i = info(cb);
        cb.iniz = tiraIniz(inc, cb, i);
        tirati.push(`${esc(i.nome)} ${cb.iniz}`);
      }
      if (!tirati.length) { ctx.toast("Tutti hanno già l'iniziativa. Per ritirarla, svuota il campo."); return; }
      ordina(inc);
      ctx.salva();
      ctx.render();
      ctx.toast(`🎲 Iniziativa: ${tirati.join(' · ')}`);
    },
    'inc-prepara'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      if (!inc.combattenti.length) { ctx.toast('Aggiungi prima PG, PNG e mostri allo scontro', 'errore'); return; }
      preparaScontro = el.dataset.camp;
      ctx.render();
    },
    'inc-prepara-chiudi'() { preparaScontro = null; ctx.render(); },
    'inc-consapevole'(el) {
      const { cb } = cbDa(el);
      if (cb) cb.consapevole = cb.consapevole === false;
      ctx.salva();
      ctx.render();
    },
    'inc-avvia'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      const tirati = tiraIniziative(inc);
      ordina(inc);
      for (const cb of inc.combattenti) { cb.agito = false; delete cb.ritardo; delete cb.scarto; cb.azioni = nuoveAzioni({ sistemaDnd: inc.sistema === 'dnd', sistemaSf: inc.sistema === 'sf' }); delete cb.sorpresoDnd; }
      if (inc.sistema === 'sf') for (const cb of inc.combattenti) { const i = info(cb); if (i.scheda === 'sf') ctx.sf().nuovoScontro(i.p); }
      inc.registro = [];
      inc.statistiche = {}; // danni fatti e subiti, per il riepilogo di fine scontro
      inc.avviato = Date.now(); // distingue uno scontro dall'altro per la bozza del diario
      inc.avvisi = [];
      delete inc.danniVivi;
      inc.effetti = inc.effetti || [];
      const consapevoli = inc.combattenti.filter((cb) => cb.consapevole !== false);
      const sorpresi = inc.combattenti.filter((cb) => cb.consapevole === false);
      if (!consapevoli.length) { ctx.toast('Almeno qualcuno deve essere consapevole per iniziare', 'errore'); return; }
      if (sorpresi.length && inc.sistema === 'dnd') {
        // D&D 5e: niente round di sorpresa, i sorpresi perdono il loro primo turno
        inc.fase = 'normale';
        inc.round = 1;
        for (const cb of sorpresi) cb.sorpresoDnd = true;
        annota(inc, `Inizio dello scontro. Iniziativa: ${inc.combattenti.map((cb) => `${nomeCb(cb)} ${cb.iniz}`).join(', ')}`);
        annota(inc, `Sorpresi (saltano il primo turno, niente reazioni fino ad allora): ${sorpresi.map(nomeCb).join(', ')}`);
      } else if (sorpresi.length) {
        inc.fase = 'sorpresa';
        inc.round = 0;
        annota(inc, `Inizio dello scontro. Iniziativa: ${inc.combattenti.map((cb) => `${nomeCb(cb)} ${cb.iniz}`).join(', ')}`);
        annota(inc, `Round di sorpresa: agiscono ${consapevoli.map(nomeCb).join(', ')}; sorpresi ${sorpresi.map(nomeCb).join(', ')}`);
      } else {
        inc.fase = 'normale';
        inc.round = 1;
        annota(inc, `Inizio dello scontro (nessuna sorpresa). Iniziativa: ${inc.combattenti.map((cb) => `${nomeCb(cb)} ${cb.iniz}`).join(', ')}`);
      }
      preparaScontro = null;
      avviaTurno(inc, ordineTurno(inc)[0]);
      ctx.salva();
      ctx.render();
      if (tirati.length) setTimeout(() => ctx.toast(`🎲 Iniziativa tirata: ${tirati.map(esc).join(' · ')}`), 1600);
    },
    // Vista a pannello: chi mostrare a destra; elenco classico o pannello; modalità tablet; strumenti durante lo scontro
    'inc-seleziona'(el) {
      if (!el.dataset.cb) selezionati.delete(el.dataset.camp); else selezionati.set(el.dataset.camp, el.dataset.cb);
      ctx.render();
    },
    'inc-vista'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.vista = inc.vista === 'elenco' ? 'pannello' : 'elenco';
      ctx.salva(); ctx.render();
    },
    'inc-grande'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.grande = !inc.grande;
      ctx.salva(); ctx.render();
    },
    'inc-strumenti'(el, e) {
      e?.preventDefault?.();
      if (strumentiAperti.has(el.dataset.camp)) strumentiAperti.delete(el.dataset.camp); else strumentiAperti.add(el.dataset.camp);
      ctx.render();
    },
    'inc-turno'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      if (!inc.combattenti.length) { ctx.toast('Aggiungi prima qualcuno al combattimento', 'errore'); return; }
      if (!inc.fase) {
        // Scontro iniziato con una versione precedente: si continua normalmente
        if (inc.attivo) inc.fase = 'normale';
        else { preparaScontro = c.id; ctx.render(); return; }
      }
      ordina(inc);
      const lista = ordineTurno(inc);
      const i = lista.findIndex((x) => x.id === inc.attivo);
      // Chi ha ritardato l'iniziativa è in attesa: si salta finché il master non lo fa rientrare
      let prossimo = lista.slice(i + 1).find((x) => !x.ritardo && !fuoriGioco(x, inc));
      if (!inc.combattenti.some((x) => !x.ritardo)) { ctx.toast('Sono tutti in attesa: fai rientrare qualcuno con «▶ Agisce ora»', 'errore'); return; }
      // D&D: finito il turno da sorpreso, la reazione torna disponibile
      const prec = lista[i];
      const ferita = fineTurnoFerite(inc, prec);
      if (prec?.sorpresoDnd) { delete prec.sorpresoDnd; if (prec.azioni) prec.azioni.reazione = false; }
      if (!prossimo) {
        // Fine del round: dal round di sorpresa si passa al round 1, poi si conta
        inc.round = inc.fase === 'sorpresa' ? 1 : n(inc.round) + 1;
        inc.fase = 'normale';
        annota(inc, `— Inizia il round ${inc.round} —`);
        prossimo = inc.combattenti.find((x) => !x.ritardo && !fuoriGioco(x, inc)) || inc.combattenti.find((x) => !x.ritardo);
      }
      avviaTurno(inc, prossimo);
      selezionati.delete(el.dataset.camp);
      ctx.salva();
      ctx.render();
      if (ferita) ctx.toast(esc(ferita), 'errore');
      // Dal pulsante sulla scheda: la pagina scorre fino a chi tocca adesso, così il suo «Fine turno» è sotto mano
      if (el.classList?.contains('btn-fine-turno')) setTimeout(() => globalThis.document?.querySelector?.(`.comb[data-cb="${inc.attivo}"]`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 0);
    },
    // Ritardare: chi è di turno si mette in attesa e il turno passa al prossimo
    'inc-ritarda'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const cb = inc.combattenti.find((x) => x.id === el.dataset.cb);
      if (!cb || cb.id !== inc.attivo) return;
      if (inc.sistema === 'sf' && statoPf(info(cb), cb, inc)) { ctx.toast('È a 0 PF: non può ritardare l\'iniziativa', 'errore'); return; }
      if (!inc.combattenti.some((x) => x !== cb && !x.ritardo)) { ctx.toast('Non c\'è nessun altro che possa agire', 'errore'); return; }
      cb.ritardo = true;
      annota(inc, `⏸ ${nomeCb(cb)} ritarda l'iniziativa (in attesa)`);
      azioni['inc-turno'](el);
    },
    // Rientro: agisce subito, e da qui la sua iniziativa è quella del momento in cui è rientrato
    'inc-rientra'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const cb = inc.combattenti.find((x) => x.id === el.dataset.cb);
      if (!cb?.ritardo) return;
      ordina(inc);
      const lista = ordineTurno(inc);
      const i = lista.findIndex((x) => x.id === inc.attivo);
      const prossimo = lista.slice(i + 1).find((x) => !x.ritardo && x !== cb);
      const rif = prossimo || [...lista].reverse().find((x) => x !== cb);
      cb.ritardo = false;
      if (rif) {
        cb.iniz = rif.iniz;
        // subito prima del prossimo (o in fondo al round, se non c'è nessun altro dopo)
        cb.scarto = (Number(rif.scarto) || 0) + (prossimo ? 0.001 : -0.001);
      }
      ordina(inc);
      const ferita = fineTurnoFerite(inc, inc.combattenti.find((x) => x.id === inc.attivo && x !== cb));
      if (ferita) ctx.toast(esc(ferita), 'errore');
      annota(inc, `▶ ${nomeCb(cb)} rientra e agisce ora (iniziativa ${cb.iniz === '' || cb.iniz == null ? '—' : cb.iniz})`);
      avviaTurno(inc, cb);
      ctx.salva();
      ctx.render();
    },
    'inc-vita-schermo'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      if (el.dataset.cb) {
        const cb = inc.combattenti.find((x) => x.id === el.dataset.cb);
        if (cb) cb.vitaNascosta = !vitaNascostaDi(cb);
      } else inc.vitaNascosta = !inc.vitaNascosta;
      ctx.salva();
      ctx.render();
    },
    'inc-termina'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = incontroDi(c);
      // A scontro iniziato si passa dal pannello con PE, bottino e diario
      if (inc.fase) { fine.apri(c); ctx.render(); document.querySelector('.fs-pannello')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      if (!confirm("Terminare l'incontro? I mostri vengono tolti; i PF dei PG restano sulle schede, condizioni ed effetti dello scontro spariscono.")) return;
      chiudiScontro(c);
    },
    'inc-effetto-numeri'(el) { numeriDi = numeriDi === el.dataset.ef ? '' : el.dataset.ef; ctx.render(); document.getElementById('ef-numeri')?.focus(); },
    'inc-effetto-x'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const ef = (inc.effetti || []).find((x) => x.id === el.dataset.ef);
      if (ef) terminaEffetto(inc, ef, el.dataset.motivo || 'interrotto');
      ctx.salva();
      ctx.render();
    },
    async 'inc-durata-wiki'(el) {
      const f = el.closest('form');
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const v = incantesimoDi(f.nome.value);
      const nota = f.querySelector('.inc-durata-nota');
      if (!v) { nota.textContent = 'Non è un incantesimo dell\'elenco: scrivi la durata a mano.'; return; }
      const cb = inc.combattenti.find((x) => x.id === f.lanciatore.value);
      const li = n(f.li.value) || liDi(cb, v.nome);
      nota.textContent = 'Leggo la durata dal wiki…';
      try {
        const doc = new DOMParser().parseFromString(await ctx.wiki(paginaWiki(v.pagina)), 'text/html');
        const testo = (doc.querySelector('#mw-content-text')?.textContent || '').replace(/\s+/g, ' ');
        const durata = (testo.match(/Durata\s*:?\s*(.+?)(?=Tiro Salvezza|Resistenza agli Incantesimi|Descrizione|$)/i) || [])[1]?.trim() || '';
        if (!durata) { nota.textContent = 'Durata non trovata nella pagina: scrivila a mano.'; return; }
        const r = roundDaDurata(durata, li);
        if (r.round) { f.durata.value = r.valore; f.unita.value = r.unita; }
        if (!f.li.value && li) f.li.value = li;
        nota.textContent = `Durata: ${durata}${/livell/i.test(durata) ? ` (LI ${li || '?'})` : ''}${r.round ? ` → ${r.valore} ${r.unita}${r.unita !== 'round' ? ` (${r.round} round, senza avviso di scadenza)` : ''}` : ' → durata non a tempo: lascia vuoto o scrivila tu'}`;
      } catch (e) {
        nota.textContent = `Wiki non raggiungibile (${e.message}): scrivi la durata a mano.`;
      }
    },
    'inc-avviso-x'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      inc.avvisi = el.dataset.avv ? (inc.avvisi || []).filter((a) => a.id !== el.dataset.avv) : [];
      ctx.salva();
      ctx.render();
    },
    'inc-registro-bozza'(el) { bozzaDiario(ctx.campagna(el.dataset.camp)); ctx.render(); },
    'inc-bozza-x'(el) { const c = ctx.campagna(el.dataset.camp); if (c.ultimaBozza) c.ultimaBozza.vista = false; ctx.salva(); ctx.render(); },
    'inc-registro-diario'(el) {
      const c = ctx.campagna(el.dataset.camp);
      copiaRegistro(c);
    },
    'inc-rimuovi'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      if (inc.attivo === cb.id) {
        const i = inc.combattenti.indexOf(cb);
        const altro = inc.combattenti[i + 1] || inc.combattenti[0];
        inc.attivo = altro && altro !== cb ? altro.id : null;
      }
      for (const x of cb.condizioni || []) scollegaCondizione(cb, x);
      // Gli effetti che aveva lanciato finiscono; da quelli che lo avevano come bersaglio esce
      for (const ef of [...(inc.effetti || [])]) {
        if (ef.lanciatoreId === cb.id) terminaEffetto(inc, ef, `${nomeCb(cb)} lascia lo scontro`);
        else if (ef.bersagli.includes(cb.id)) {
          const bId = ef.bonus?.[cb.id];
          const p = cb.pgId && bId ? ctx.personaggio(cb.pgId) : null;
          if (p) togliBonus(p, bId);
          ef.bersagli = ef.bersagli.filter((x) => x !== cb.id);
        }
      }
      // Un nemico tolto da sconfitto conta per i PE di fine scontro
      if (inc.fase && (!cb.pgId || pngNemico(cb)) && !cb.compagnoId && sconfitto(cb, inc)) (inc.sconfittiTolti = inc.sconfittiTolti || []).push({ id: cb.id, nome: nomeCb(cb), mostro: cb.mostro || pngNemico(cb)?.chiave || '' });
      if (inc.fase) annota(inc, `${nomeCb(cb)} lascia lo scontro`);
      inc.combattenti.splice(inc.combattenti.indexOf(cb), 1);
      ctx.salva();
      ctx.render();
    },
    'inc-ferito'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb || !feritaMostro(info(cb), cb, inc)) return;
      cb.ferite = el.dataset.fa === 'agonia' ? 'agonia' : 'svenuto';
      cb.agonia = cb.ferite === 'agonia' ? 3 : 0;
      if (inc.fase) annota(inc, cb.ferite === 'agonia' ? `🩸 ${nomeCb(cb)} è in agonia: muore tra 3 round` : `🩹 ${nomeCb(cb)} è stato stabilizzato`);
      ctx.salva();
      ctx.render();
    },
    'inc-pf'(el) {
      const { inc, cb } = cbDa(el);
      // la quantità arriva dal campo della riga, o già scritta nel pulsante (Stream Deck)
      // (nel campo: «12», «-12» o «+8»; il segno lo decide il pulsante)
      const letto = leggiQuanti(el.closest?.('.comb')?.querySelector('.inc-quanti')?.value);
      const q = el.dataset.quanti != null ? Math.abs(n(el.dataset.quanti)) : letto?.q || 0;
      if (!cb || !q) return;
      for (const [h, tipo] of dannoCura(inc, cb, Number(el.dataset.segno), q, { nonLetale: !!el.dataset.nonletale, tipo: el.dataset.tipo ?? letto?.tipo ?? '' })) ctx.toast(h, tipo);
      ctx.salva();
      ctx.render();
    },
    'inc-cond-apri'(el) {
      const id = el.dataset.cb;
      const apri = !condAperte.has(id);
      condAperte.clear(); // una alla volta
      if (apri) condAperte.add(id);
      ctx.render();
      if (apri) globalThis.document?.querySelector(`.comb-cond-rapida[data-cb="${id}"] .inc-cond-sel`)?.focus();
    },
    'inc-cond'(el) {
      const { cb } = cbDa(el);
      // I campi accanto al tasto premuto (nella riga prima dello scontro, o nei dettagli ▾)
      const riga = el.closest('.comb-cond') || el.closest('.comb');
      const scritto = riga.querySelector('.inc-cond-nome').value.trim();
      const scelto = riga.querySelector('.inc-cond-sel')?.value || '';
      let nome = scritto || scelto;
      if (!cb || !nome) return;
      condAperte.delete(cb.id);
      // Condizioni con un valore («Nauseato 1»): nel campo si può scrivere solo il numero
      if (scelto && /^\d+$/.test(scritto) && cbDa(el).inc.sistema !== 'sf') nome = `${scelto.replace(/\s+\d+$/, '')} ${scritto}`;
      if (cbDa(el).inc.sistema === 'sf') {
        // Sanguinante e In Fiamme: scelta la condizione, nel campo si possono scrivere solo i danni
        if (scelto && RE_DANNO_COND.test(' ' + scritto) && condSf(scelto)?.danno !== undefined) nome = `${scelto} ${scritto}`;
        // Chi è già affaticato e si affatica ancora diventa esausto
        const gia = (cb.condizioni || []).find((x) => norm(x.nome) === 'affaticato');
        if (gia && norm(nome) === 'affaticato') { scollegaCondizione(cb, gia); cb.condizioni = cb.condizioni.filter((x) => x !== gia); nome = 'Esausto'; }
      }
      const durata = riga.querySelector('.inc-cond-durata').value;
      // Livelli negativi: si sommano a quelli che ha già
      if (cbDa(el).inc.sistema === 'pf1' && eLivNeg({ nome })) {
        mettiLivNeg(cbDa(el).inc, cb, livNegDi(cb) + quantiLivNeg({ nome }));
        const messa = cb.condizioni.find(eLivNeg);
        if (messa && durata !== '') messa.durata = Math.max(1, n(durata));
        ctx.salva();
        ctx.render();
        return;
      }
      cb.condizioni = cb.condizioni || [];
      const cond = { id: uid(), nome, durata: durata === '' ? '' : Math.max(1, n(durata)) };
      const collegata = collegaCondizione(cb, cond);
      cb.condizioni.push(cond);
      const { inc } = cbDa(el);
      // D&D: chi non può agire perde la concentrazione
      if (inc.sistema === 'dnd' && /^(incapacitato|paralizzato|pietrificato|privo di sensi|stordito)$/.test(norm(nome))) finisceConcentrazione(inc, cb, `${nomeCb(cb)} è ${nome.toLowerCase()}: la concentrazione finisce`);
      if (inc.fase) annota(inc, `${info(cb).nome}: ${nome}${cond.durata ? ` (${cond.durata} round)` : ''}`);
      ctx.salva();
      ctx.render();
      if (collegata) ctx.toast(`<b>${esc(nome)}</b>: penalità applicate alla scheda di ${esc(info(cb).nome)}`);
    },
    'inc-liv-neg'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      mettiLivNeg(inc, cb, livNegDi(cb) + Number(el.dataset.d));
      ctx.salva();
      ctx.render();
    },
    'inc-volo'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      const modo = el.closest('.comb-volo')?.querySelector('.inc-volo-sel')?.value || 'volare';
      cb.volo = { modo, altezza: 0, storia: {} };
      registraAltezza(inc, cb);
      ctx.salva();
      ctx.render();
    },
    'inc-altezza'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb?.volo) return;
      cb.volo.altezza = n(cb.volo.altezza) + Number(el.dataset.d);
      registraAltezza(inc, cb);
      ctx.salva();
      ctx.render();
    },
    'inc-atterra'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb?.volo) return;
      if (inc.fase) annota(inc, `${nomeCb(cb)} atterra${n(cb.volo.altezza) ? ` (era a ${fmtM(cb.volo.altezza)})` : ''}`);
      delete cb.volo;
      ctx.salva();
      ctx.render();
    },
    // Danni del turno di Sanguinante e In Fiamme: si tirano e si applicano
    'inc-cond-danno'(el) {
      const { inc, cb } = cbDa(el);
      const x = (cb?.condizioni || []).find((y) => y.id === el.dataset.cond);
      const espr = x && dannoCond(x.nome);
      if (!espr) return;
      const q = /d/i.test(espr) ? Math.max(0, Dadi.tira(espr).totale) : n(espr);
      const chi = nomeCb(cb);
      const fuoco = norm(condSf(x.nome).nome) === 'in fiamme';
      if (inc.fase) annota(inc, `${fuoco ? '🔥' : '🩸'} ${chi}: ${x.nome}, ${q} danni`);
      ctx.toast(`${fuoco ? '🔥' : '🩸'} <b>${esc(chi)}</b> subisce ${q} danni (${esc(x.nome)})${fuoco ? `<br>A fine round: Riflessi CD ${10 + q} per spegnere le fiamme` : ''}`);
      // dopo il toast: se i danni fanno cadere qualcuno, resta visibile quell'avviso
      azioni['inc-pf']({ dataset: { camp: el.dataset.camp, cb: cb.id, segno: '-1', quanti: String(q) }, closest: () => null });
    },
    'inc-cond-info'(el) {
      const nome = el.dataset.nome;
      if (el.dataset.sistema === 'sf') {
        const c = condSf(nome);
        if (c) apriInfo(c.nome, `<div class="info-fatti">${fatto('In breve', c.testo)}</div>`, 'Condizioni', estraiCondSf(c.nome), 'sf');
        return;
      }
      const breve = EFFETTI_CONDIZIONI[norm(String(nome).replace(/\s+\d+$/, ''))] || '';
      apriInfo(nome, breve ? `<div class="info-fatti">${fatto('In breve', breve)}</div>` : '', paginaWiki(paginaCondizione(nome)), estraiIncantesimo, 'pf1');
    },
    'inc-sconfitto-apri'(el) { const id = el.dataset.cb; if (sconfittiAperti.has(id)) sconfittiAperti.delete(id); else sconfittiAperti.add(id); ctx.render(); },
    'inc-sconfitto-ordine'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      cb.inOrdine = true;
      sconfittiAperti.delete(cb.id);
      annota(inc, `${nomeCb(cb)} torna nell’ordine di iniziativa`);
      ctx.salva();
      ctx.render();
    },
    'inc-tasti'() { aiutoTasti = !aiutoTasti; ctx.render(); },
    'inc-area'(el) { apriArea(el.dataset.camp, false); },
    'inc-area-cura'(el) { apriArea(el.dataset.camp, true); },
    'inc-area-sel'(el) {
      if (area?.camp !== el.dataset.camp) return;
      if (area.tiri.has(el.dataset.cb)) area.tiri.delete(el.dataset.cb); else area.tiri.set(el.dataset.cb, 'fallito');
      ctx.render();
    },
    'inc-area-ts'(el) {
      if (area?.camp !== el.dataset.camp || !vociArea().some(([k]) => k === el.dataset.ts)) return;
      area.tiri.set(el.dataset.cb, el.dataset.ts);
      ctx.render();
    },
    'inc-area-chi'(el) {
      if (area?.camp !== el.dataset.camp) return;
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const prima = area.tiri;
      area.tiri = new Map(inc.combattenti.filter((cb) => el.dataset.chi === 'tutti' || (el.dataset.chi === 'nemici' && nemicoArea(cb)) || (el.dataset.chi === 'alleati' && !nemicoArea(cb)) || (el.dataset.chi === 'pg' && pgArea(cb))).map((cb) => [cb.id, prima.get(cb.id) || 'fallito']));
      ctx.render();
    },
    // Un solo clic, un solo passo di Annulla: ognuno passa dal danno singolo (temporanei, ferite, concentrazione, registro)
    'inc-area-applica'(el) {
      const c = ctx.campagna(el.dataset.camp);
      if (!c || area?.camp !== c.id) return;
      const inc = incontroDi(c);
      const danno = n(el.dataset.quanti ?? (document.getElementById(`inc-area-danno-${c.id}`)?.value || area.danno));
      const chi = inc.combattenti.filter((cb) => area.tiri.has(cb.id));
      const cura = !!area.cura;
      if (!(danno > 0) || !chi.length) { ctx.toast(danno > 0 ? (cura ? 'Scegli chi curare' : 'Nessuno nell’area') : cura ? 'Scrivi quanti PF curare' : 'Scrivi il danno ad area'); return; }
      if (cura) {
        if (inc.fase) annota(inc, `💚 Cura ad area ${danno}: ${chi.map((cb) => `${nomeCb(cb)}${area.tiri.get(cb.id) === 'superato' ? ' (metà)' : ''}`).join(', ')}`);
        const avvisi = [];
        for (const cb of chi) { const q = dannoArea(danno, area.tiri.get(cb.id)); if (q > 0) avvisi.push(...dannoCura(inc, cb, 1, q)); }
        area = null;
        ctx.toast(`💚 Cura ad area ${danno} PF a <b>${chi.length}</b> ${chi.length === 1 ? 'combattente' : 'combattenti'}`);
        for (const [h, tipo] of avvisi) ctx.toast(h, tipo);
        ctx.salva();
        ctx.render();
        return;
      }
      if (inc.fase) annota(inc, `💥 Danno ad area ${danno}: ${chi.map((cb) => `${nomeCb(cb)} (${TS_AREA.find(([k]) => k === area.tiri.get(cb.id))[1]})`).join(', ')}`);
      const avvisi = [];
      for (const cb of chi) {
        const q = dannoArea(danno, area.tiri.get(cb.id));
        if (q > 0) avvisi.push(...dannoCura(inc, cb, -1, q));
        else if (inc.fase) annota(inc, `${nomeCb(cb)} non subisce danni`);
      }
      area = null;
      ctx.toast(`💥 Danno ad area ${danno} a <b>${chi.length}</b> ${chi.length === 1 ? 'combattente' : 'combattenti'}`);
      for (const [h, tipo] of avvisi) ctx.toast(h, tipo);
      ctx.salva();
      ctx.render();
    },
    'inc-parte-scheda'(el) { parteScheda.set(el.dataset.camp, el.dataset.k); ctx.render(); },
    'inc-linguetta'(el) { apriLinguetta(el.dataset.camp, el.dataset.k); },
    'inc-menu-schermo'(el) {
      const id = el.dataset.camp;
      if (inPannello(id)) return apriLinguetta(id, 'schermo');
      if (menuSchermo.has(id)) menuSchermo.delete(id); else menuSchermo.add(id);
      ctx.render();
      // La barra resta in cima mentre si scorre: il menu, che le sta sotto, si porta in vista
      if (menuSchermo.has(id)) globalThis.document?.querySelector?.('.inc-schermo-extra')?.scrollIntoView?.({ block: 'nearest' });
    },
    'inc-menu-vista'(el) {
      const id = el.dataset.camp;
      if (menuVista.has(id)) menuVista.delete(id); else menuVista.add(id);
      ctx.render();
    },
    'inc-dettagli'(el) {
      const inc = incontroDi(ctx.campagna(el.dataset.camp));
      const id = el.dataset.cb;
      const aperto = el.getAttribute('aria-expanded') === 'true';
      if (id === inc.attivo) { if (aperto) dettagliChiusi.add(id); else dettagliChiusi.delete(id); }
      if (aperto) dettagliAperti.delete(id); else dettagliAperti.add(id);
      ctx.render();
    },
    // Vampiri: Secoli Bui: tipo del danno che il tasto − segna sui livelli di salute
    'inc-vsb-tipo'(el) {
      const { cb } = cbDa(el);
      if (!cb) return;
      cb.tipoDanno = el.dataset.tipo;
      ctx.salva();
      ctx.render();
    },
    'inc-cond-x'(el) {
      const { inc, cb } = cbDa(el);
      if (!cb) return;
      for (const x of (cb.condizioni || []).filter((y) => y.id === el.dataset.cond)) {
        if (inc.sistema === 'pf1' && eLivNeg(x)) { mettiLivNeg(inc, cb, 0); continue; }
        scollegaCondizione(cb, x);
        // Tolto a mano: i livelli di indebolimento dati qui lasciano la scheda
        const d = x.dndIndeb && cb.pgId ? ctx.personaggio(cb.pgId)?.dnd : null;
        if (d) d.indebolimento = Math.max(0, n(d.indebolimento) - x.dndIndeb);
      }
      cb.condizioni = (cb.condizioni || []).filter((x) => x.id !== el.dataset.cond);
      ctx.salva();
      ctx.render();
    },
  });

  function cambiaBrano(el, verso) {
    const c = ctx.campagna(el.dataset.camp);
    const l = musicaDi(c).brani.filter((b) => b.tipo !== 'esterno');
    if (!l.length) return;
    const i = l.findIndex((b) => b.id === suono.brano);
    suona(c, l[(i + verso + l.length) % l.length] || l[0]);
  }
  // Copia il registro dello scontro in fondo al diario dell'ultima sessione della campagna
  function copiaRegistro(c) {
    const reg = incontroDi(c).registro || [];
    if (!reg.length) { ctx.toast('Il registro è vuoto'); return; }
    const righe = [];
    let corrente = null;
    for (const x of reg) {
      if (x.round !== corrente) { corrente = x.round; righe.push(x.round === 0 ? 'Round di sorpresa' : `Round ${x.round}`); }
      if (!/^— Inizia il round/.test(x.testo)) righe.push(`- ${x.testo}`);
    }
    const s = ctx.aggiungiAlDiario(c.id, `⚔ Registro dello scontro\n${righe.join('\n')}`);
    ctx.toast(`📜 Registro copiato nel diario della sessione <b>${esc(s.nome)}</b>`);
  }
  // Bozza del diario (src/riassunto-scontro.js): chi c'era, i momenti importanti, com'è finita. Rifatta per lo stesso scontro, sostituisce la precedente
  function bozzaDiario(c, ricompense = []) {
    const inc = incontroDi(c);
    const registro = inc.registro || [];
    if (!registro.length) { ctx.toast('Il registro è vuoto'); return; }
    const combattenti = inc.combattenti.map((cb) => {
      const i = info(cb);
      return { nome: i.nome, tipo: i.pg && i.tipo === 'PG' ? 'PG' : parteDi(cb) === 'mostro' ? 'nemico' : 'altro', giu: statoPf(i, cb, inc), parte: i.pfMax > 0 ? i.pf / i.pfMax : null };
    });
    const { titolo, testo } = window.RiassuntoScontro.crea({ nome: inc.nome || '', registro, round: n(inc.round), combattenti, personaggi: ctx.personaggiDi(c.id).map((p) => p.nome), ricompense });
    const chiave = String(inc.avviato || registro[0].testo);
    const s = ctx.aggiungiAlDiario(c.id, testo, { titolo, vecchio: c.ultimaBozza?.chiave === chiave ? c.ultimaBozza : null });
    c.ultimaBozza = { chiave, sessione: s.id, testo, titolo, vista: true };
    ctx.salva();
    ctx.toast(`📝 Bozza scritta nel diario, sessione <b>${esc(s.nome)}</b> <a href="#/sessione/${s.id}/modifica">Apri e completa</a>`);
  }

  const sconfitto = (cb, inc) => !!statoPf(info(cb), cb, inc);
  // Per il riepilogo di fine scontro: round giocati e danni fatti e subiti da ogni PG (contati da dannoCura)
  function riepilogoScontro(c) {
    const inc = incontroDi(c);
    const st = inc.statistiche || {};
    const pg = inc.combattenti.filter((cb) => { const i = info(cb); return i.pg && i.tipo === 'PG'; })
      .map((cb) => ({ nome: info(cb).nome, fatti: st[cb.id]?.fatti || 0, subiti: st[cb.id]?.subiti || 0 }));
    return { round: inc.fase === 'sorpresa' ? 0 : n(inc.round), sorpresa: (inc.registro || []).some((x) => x.round === 0) || inc.fase === 'sorpresa', pg };
  }
  // Lo scontro finisce: condizioni ed effetti lasciano le schede e il tracker torna vuoto
  function chiudiScontro(c, diario = false, ricompense = []) {
    const inc = incontroDi(c);
    if (diario) bozzaDiario(c, ricompense);
    for (const cb of inc.combattenti) for (const x of cb.condizioni || []) scollegaCondizione(cb, x);
    for (const ef of inc.effetti || []) scollegaEffetto(inc, ef);
    for (const cb of inc.combattenti) { const p = cb.pgId ? ctx.personaggio(cb.pgId) : null; if (p?.dnd?.ira) p.dnd.ira = false; } // l'ira dura un minuto
    c.incontro = { round: 0, attivo: null, combattenti: [] };
    preparaScontro = null;
    ctx.salva();
    ctx.render();
  }

  // Nuovo effetto a durata (incantesimo o altro) lanciato da un combattente su uno o più bersagli
  moduli['inc-effetto'] = (f) => {
    const c = ctx.campagna(f.get('camp'));
    const inc = incontroDi(c);
    const nome = f.get('nome').trim();
    const numeri = String(f.get('numeri') || '').trim();
    if (!nome || !numeriOk(inc, numeri)) return;
    const durata = f.get('durata');
    const unita = ['minuti', 'ore'].includes(f.get('unita')) ? f.get('unita') : 'round';
    const v = incantesimoDi(nome);
    // Si conta sempre in round; "inRound" = durata espressa in round, l'unica che dà l'avviso di scadenza
    const ef = { id: uid(), nome: v ? v.nome : nome, lanciatoreId: f.get('lanciatore'), bersagli: f.getAll('bersagli'),
      rimanenti: durata === '' || durata == null ? '' : Math.max(1, n(durata)) * ({ round: 1, minuti: 10, ore: 600 }[unita]), inRound: unita === 'round' && durata !== '' && durata != null, bonus: {}, ...(numeri ? { numeri } : {}) };
    // D&D: se l'incantesimo richiede concentrazione, quello su cui ci si concentrava finisce
    const chiLancia = inc.combattenti.find((x) => x.id === ef.lanciatoreId);
    if (inc.sistema === 'dnd' && chiLancia && concDnd(ef.nome)) { finisceConcentrazione(inc, chiLancia, 'concentrazione spostata su un altro incantesimo'); ef.conc = true; }
    inc.effetti = inc.effetti || [];
    inc.effetti.push(ef);
    if (ef.inRound && ef.rimanenti === 1) avvisaEffetto(inc, ef, 'ultimo');
    // Volare / Levitazione: i bersagli risultano in volo (altezza da segnare)
    const modoVolo = /^(volare|volo|volare superiore|volare di massa)$/.test(norm(ef.nome)) ? 'volare' : /^levitazione$/.test(norm(ef.nome)) ? 'levitazione' : '';
    if (modoVolo) {
      for (const id of ef.bersagli) {
        const cb = inc.combattenti.find((x) => x.id === id);
        if (!cb) continue;
        if (!cb.volo) { cb.volo = { modo: modoVolo, altezza: 0, storia: {} }; registraAltezza(inc, cb); }
        cb.volo.efId = ef.id;
      }
    }
    const collegati = collegaEffetto(inc, ef);
    const lanc = inc.combattenti.find((x) => x.id === ef.lanciatoreId);
    const su = ef.bersagli.map((id) => inc.combattenti.find((x) => x.id === id)).filter(Boolean).map(nomeCb);
    annota(inc, `✨ ${lanc ? nomeCb(lanc) : '?'} lancia ${ef.nome}${su.length ? ` su ${su.join(', ')}` : ''} (${ef.rimanenti === '' ? 'durata libera' : `${durata} ${unita}`})`);
    ctx.salva();
    ctx.render();
    const altri = ef.bersagli.map((id) => inc.combattenti.find((x) => x.id === id)).filter((x) => x && !info(x).scheda && vociEffetto(inc, ef, x).length).length;
    if (collegati || altri) ctx.toast(`✨ <b>${esc(ef.nome)}</b>: ${[collegati ? `attivo su ${collegati === 1 ? '1 scheda' : `${collegati} schede`} di personaggi` : '', altri ? `attivo su ${altri} tra mostri e PNG` : ''].filter(Boolean).join(', ')}. Finisce da solo alla scadenza`);
    else if (ef.bersagli.some((id) => { const x = inc.combattenti.find((y) => y.id === id); return x && !info(x).scheda; })) ctx.toast(`✨ <b>${esc(ef.nome)}</b> è nel tracker. Se cambia dei numeri, scrivili con ✎ accanto al suo nome`);
  };
  // Bersagli e numeri cambiati dopo (anche per gli incantesimi arrivati dal vivo)
  moduli['inc-effetto-numeri'] = (f) => {
    const inc = incontroDi(ctx.campagna(f.get('camp')));
    const ef = (inc.effetti || []).find((x) => x.id === f.get('ef'));
    let numeri = String(f.get('numeri') || '').trim();
    if (!ef || !numeriOk(inc, numeri)) return;
    const prima = ef.bersagli;
    const nuovi = f.getAll('bersagli');
    // Lasciati come quelli automatici: restano automatici (una Preghiera aiuta gli uni e ostacola gli altri)
    if (!ef.numeri && numeri === testoNumeri(inc, ef)) numeri = '';
    scollegaEffetto(inc, ef);
    ef.bonus = {};
    ef.bersagli = nuovi;
    if (numeri) ef.numeri = numeri; else delete ef.numeri;
    for (const cb of inc.combattenti) if (cb.volo?.efId === ef.id && !nuovi.includes(cb.id)) cb.volo.efId = '';
    collegaEffetto(inc, ef);
    const arrivati = nuovi.filter((id) => !prima.includes(id)).map((id) => inc.combattenti.find((x) => x.id === id)).filter(Boolean).map(nomeCb);
    if (inc.fase && arrivati.length) annota(inc, `✨ ${ef.nome} ora vale anche per ${arrivati.join(', ')}`);
    numeriDi = '';
    ctx.salva();
    ctx.render();
  };

  // Combattenti per un mostro del bestiario (iniziativa, CA e PF dal blocco statistiche, se non scritti a mano) o inventato.
  // comeNome: nome da mostrare (mostri della campagna); gia: combattenti presenti, per continuare la numerazione.
  // Errore se l'espressione dei PF non è valida
  function creaMostri(c, { nome, qta, modIniz, ca, pf: pfScritti, tira, scheda: schedaMostro, comeNome = '', gia = [], inizGruppo = true }) {
    const quanti = Math.min(30, Math.max(1, n(qta) || 1));
    const gruppo = quanti > 1 ? uid() : '';
    const sistema = sistemaDi(c);
    const m = sistema ? mostroDi(nome, sistema) : null;
    const dadiVita = m?.[12] && /\d+d\d+/.test(m[12]) ? m[12].match(/\d+d\d+(?:\s*[+-]\s*\d+)?/)[0].replace(/\s/g, '') : '';
    // PF: quelli scritti qui, se no quelli fissati sulla scheda del mostro della campagna, se no medi (o tirati) del bestiario
    const pfScheda = schedaMostro ? String(ctx.personaggio?.(schedaMostro)?.pfScontro ?? '').trim() : '';
    const espr = String(pfScritti ?? '').trim() || pfScheda || (m && tira && dadiVita ? dadiVita : '');
    const vuoto = (x) => x === '' || x == null;
    const base = comeNome || (m ? m[0] : nome);
    const numeri = gia.filter((x) => !x.pgId).map((x) => String(x.nome).match(/^(.*?)(?:\s+(\d+))?$/)).filter((x) => x && norm(x[1]) === norm(base)).map((x) => n(x[2]) || 1);
    const da = Math.max(0, ...numeri);
    return Array.from({ length: quanti }, (_, i) => {
      let pf = m && !espr ? n(m[11]) : '';
      if (espr) {
        if (!/d/i.test(espr) && !Number.isFinite(Number(espr))) throw new Error(`«${espr}» non è un numero`);
        pf = /d/i.test(espr) ? Math.max(1, Dadi.tira(espr).totale) : n(espr);
      }
      return {
        id: uid(), nome: quanti > 1 || da ? `${base} ${da + i + 1}` : base, mostro: m ? nomeRiga(m) : '', sistema: m ? sistema : '', iniz: '',
        modIniz: vuoto(modIniz) ? (m ? n(m[6]) : 0) : n(modIniz),
        ca: vuoto(ca) ? (m ? m[8] : '') : n(ca), pfMax: pf, pf, condizioni: [], ...(schedaMostro ? { schedaMostro } : {}), ...(gruppo ? { gruppo } : {}), ...(gruppo || !inizGruppo ? { inizGruppo: !!inizGruppo } : {}),
      };
    });
  }
  moduli['inc-mostro'] = (f) => {
    const c = ctx.campagna(f.get('camp'));
    const inc = incontroDi(c);
    try {
      // Il nome di un mostro della campagna porta con sé la scheda: statistiche, PF fissati e immagine
      const scritto = f.get('nome').trim(), sua = schedeMostro(c, scritto)[0];
      const nuovi = creaMostri(c, { nome: sua ? sua.mostro || sua.nome : scritto, scheda: sua?.id || '', comeNome: sua?.nome || '', qta: f.get('qta'), modIniz: f.get('modIniz'), ca: f.get('ca'), pf: f.get('pf'), tira: !!f.get('tira'), gia: inc.combattenti, inizGruppo: !!f.get('inizGruppo') });
      if (sua) spartisciSchede(c, sua.nome, nuovi, inc.combattenti.filter((x) => norm(ctx.personaggio?.(x.schedaMostro)?.nome || '') === norm(sua.nome)).length);
      // Nomi scelti per ognuno (in ordine); quelli che mancano restano numerati
      String(f.get('nomi') || '').split(',').map((x) => x.trim()).forEach((x, i) => { if (x && nuovi[i]) nuovi[i].nome = x; });
      inc.combattenti.push(...nuovi);
    } catch (e) { ctx.toast(esc(e.message), 'errore'); return; }
    ordina(inc);
    ctx.salva();
    ctx.render();
  };

  // ---- Scontri preparati prima della partita (src/scontri.js) ----
  // Dal segnalino sulla mappa alla riga del combattente, con i dettagli aperti
  function vaiA(id) {
    dettagliAperti.add(id);
    dettagliChiusi.delete(id);
    ctx.render();
    [...document.querySelectorAll('.comb[data-cb]')].find((x) => x.dataset.cb === id)?.scrollIntoView({ block: 'start' });
  }
  const scontri = window.creaScontri(ctx, { n, opz, RE_IMMAGINE, sceneDi, incontroDi, sistemaDi, bestiario, mostroDi, testoPe, creaMostri, combattentePersonaggio, ordina, annota, suona, info, vaiA, mostraScena, spartisciSchede });
  Object.assign(azioni, scontri.azioni);
  Object.assign(moduli, scontri.moduli);
  // ---- Scena: mappa con le pedine per raccontare fuori dal combattimento, legata al tracker (src/scena.js) ----
  const scena_ = window.creaScena(ctx, { RE_IMMAGINE, incontroDi, info, sistemaDi, bestiario, mostroDi, creaMostri, combattentePersonaggio, schedeMostro, immagineMostroCb, ordina, annota, areaDaMappa });
  Object.assign(azioni, scena_.azioni);
  Object.assign(moduli, scena_.moduli);
  // Chi mostra un'immagine del tracker (o toglie quella che c'è) vuole vedere quella: la scena lascia il posto
  for (const k of ['inc-scena-mostra', 'inc-scena-scorri', 'inc-scena-modo', 'inc-scena-x', 'sm-mostra']) {
    const era = azioni[k];
    azioni[k] = (el, e) => { if (k !== 'inc-scena-x' || !el.dataset.scena) scena_.togli(ctx.campagna(el.dataset.camp)); return era(el, e); };
  }
  // ---- Fine dello scontro: PE, bottino e diario (src/fine-scontro.js) ----
  const fine = window.creaFineScontro(ctx, { n, opz, incontroDi, sistemaDi, peDi, sconfitto, pngNemico, info, riepilogo: riepilogoScontro, chiudi: chiudiScontro });
  Object.assign(azioni, fine.azioni);
  Object.assign(moduli, fine.moduli);

  // PG e PNG con la scheda compilata: PF attuali e massimi scritti nel tracker finiscono sulla sua scheda
  // (la differenza del massimo va nei PF «varie», così il calcolo automatico resta; PF1 col massimo a mano: cambia quello)
  // PF temporanei: di chi ha la scheda stanno sulla scheda (pf.temp, li scrive anche il giocatore), degli altri nel combattente
  function pfTempDi(cb, i = info(cb)) {
    return n(i.scheda && i.p ? i.p[i.scheda]?.pf?.temp : cb.pfTemp);
  }
  function campoPfTemp(cb, i, attr) {
    const val = i.scheda && i.p ? (i.p[i.scheda]?.pf?.temp ?? '') : (cb.pfTemp ?? '');
    const dove = i.scheda && i.p ? `data-pf-png="temp" data-cb="${cb.id}"` : `data-inc="combattenti#${cb.id}|pfTemp" data-tipo="numero"`;
    return `<label class="comb-pf-temp${n(val) > 0 ? ' attivi' : ''}" title="PF temporanei: il danno li toglie per primi${i.scheda ? ' (sono gli stessi della scheda)' : ''}">Temp. <input type="number" class="mini" min="0" placeholder="0" value="${esc(val)}" ${dove} ${attr} aria-label="PF temporanei"></label>`;
  }
  function impostaPfPng(cb, campo, valore) {
    const i = info(cb);
    if (!i.scheda || !i.p) return false;
    const d = i.p[i.scheda];
    if (!d) return false;
    d.pf = d.pf || {};
    // PF temporanei: per PG, PNG e compagni; vuoto o 0 li toglie
    if (campo === 'temp') { const t = Math.max(0, n(valore)); if (String(d.pf.temp ?? '') === String(t || '')) return false; d.pf.temp = t || ''; return true; }
    if (String(valore).trim() === '') return false;
    const v = Math.max(0, n(valore));
    if (campo === 'pf') d.pf.attuali = v;
    else if (campo === 'pfMax') {
      if (v < 1 || v === i.pfMax) return false;
      if (i.scheda === 'pf1' && d.pfCalc?.auto) d.pfCalc.varie = n(d.pfCalc.varie) + (v - i.pfMax) || '';
      else if (i.scheda === 'pf1') d.pf.max = v;
      else d.pf.varie = n(d.pf.varie) + (v - i.pfMax);
    } else return false;
    return true;
  }
  function applicaIncontro(el) {
    const c = ctx.campagna(el.dataset.camp);
    if (!c) return;
    const t = trova(incontroDi(c), el.dataset.inc);
    if (!t) return;
    const prima = t[0][t[1]];
    t[0][t[1]] = valoreDa(el);
    // Cambiando i PF massimi di un mostro non ancora ferito (PF attuali vuoti o pari ai vecchi massimi), adegua anche quelli attuali
    if (t[1] === 'pfMax' && (t[0].pf === '' || t[0].pf == null || String(t[0].pf) === String(prima))) t[0].pf = t[0].pfMax;
    ctx.salva();
  }

  // =====================================================================
  // Per la scheda di Pathfinder 1 e per app.js
  // =====================================================================
  return {
    // Usati dalla scheda: durata degli incantesimi lanciati, mostri creati messi nello scontro
    effettoInRound, effettoLancio, incontroDi, sistemaDi, mostroDi, ordina, creaMostri,
    interfaccia: {
      // PNG pronti di Vampiri (src/vsb-png.js): personaggi già creati che entrano nello scontro come nemici
      personaggiAlloScontro(c, lista) {
        const inc = incontroDi(c);
        for (const p of lista) { inc.combattenti.push({ ...combattentePersonaggio(p), parte: 'mostro' }); if (inc.fase) annota(inc, `${p.nome} entra nello scontro`); }
        ordina(inc);
      },
      // Vampiri (src/vsb-lotta.js): danno già assorbito su un personaggio dello scontro, con registro e statistiche; false se non vi partecipa
      dannoVsb(c, pgId, q, tipo) {
        const inc = c.incontro, cb = inc?.combattenti?.find((x) => x.pgId === pgId);
        if (!cb) return false;
        const prima = cb.tipoDanno;
        cb.tipoDanno = tipo;
        for (const [h, t] of dannoCura(inc, cb, -1, q)) ctx.toast(h, t);
        if (prima === undefined) delete cb.tipoDanno; else cb.tipoDanno = prima;
        return true;
      },
      bestiario: (c) => (sistemaDi(c) ? bestiario(sistemaDi(c)) : []),
      mostroDi: (nome, c) => (sistemaDi(c) ? mostroDi(nome, sistemaDi(c)) : null),
      sistemaDi,
      vistaIncontro,
      sceneDi,
      scenaPrincipale,
      vistaScena: (c) => scena_.vista(c),
      mostraScena,
      scorciatoia,
      tastiera,
      vistaSchermo,
      // Schermo dei giocatori: dati (anche per la sessione dal vivo), disegno, tiri pubblici
      datiSchermo, renderSchermo, riduciDataUrl, tiroSulloSchermo, abbassaMusica,
      nomeCombattente: (cb) => nomeCb(cb),
      // Pagina «Prima della sessione» (src/prima.js)
      infoPersonaggio: (p) => { try { return info({ pgId: p.id }); } catch { return null; } },
      scontriPreparati: (c) => scontri.preparati(c),
      // Sessione dal vivo (app.js): PF del personaggio come li vede il tracker, e una riga nel registro dello scontro in corso
      pfDalVivo: (pgId) => { try { const i = info({ pgId }); return { pf: i.pf, pfMax: i.pfMax, ps: i.ps, psMax: i.psMax, ferito: i.s?.ferito?.nome || '', pr: i.s?.prAtt }; } catch { return null; } },
      effettoDalVivo, effettoInRound, tiroDalVivo, lancioDalVivo, fineTurnoDalVivo,
      // PF persi segnati dal giocatore sulla sua scheda: in D&D mettono a rischio la concentrazione
      dannoDalVivo: (c, pgId, danni, pfDopo) => { const inc = c.incontro; const cb = inc?.fase ? inc.combattenti.find((x) => x.pgId === pgId) : null; return cb ? dannoConcentrato(inc, cb, danni, pfDopo) : ''; },
      // Iniziativa tirata dal giocatore: 'messa' nel tracker, 'gia' se lo scontro è iniziato e ce l'ha già, '' se non partecipa
      iniziativaDalVivo: (c, pgId, totale) => {
        const inc = c.incontro;
        const cb = inc?.combattenti?.find((x) => x.pgId === pgId);
        if (!cb || !Number.isFinite(totale)) return '';
        if (inc.fase && cb.iniz !== '' && cb.iniz != null) return 'gia';
        cb.iniz = totale;
        delete cb.scarto;
        ordina(inc);
        if (inc.fase) annota(inc, `🎲 ${nomeCb(cb)}: iniziativa ${totale}`);
        return 'messa';
      },
      annotaDalVivo: (c, testo) => { const inc = c.incontro; if (inc?.fase) annota(inc, testo); },
    },
    // Campi della pagina del combattimento: restituiscono true se l'evento riguardava il tracker
    input(el) {
      if (scena_.input(el) || scontri.input(el) || fine.input(el)) return true;
      if (el.dataset.volumeTurno !== undefined) {
        try { localStorage.setItem('schermo-volume', String(Number(el.value) || 0)); } catch { /* niente */ }
        return true;
      }
      if (el.dataset.musicaVolume) {
        const c = ctx.campagna(el.dataset.musicaVolume);
        musicaDi(c).volume = Number(el.value);
        clearTimeout(musicaBassa);
        if (suono.audio && suono.campagna === c.id) suono.audio.volume = Number(el.value);
        ctx.salva();
        return true;
      }
      if (el.dataset.musicaRipeti) { musicaDi(ctx.campagna(el.dataset.musicaRipeti)).ripeti = el.value; ctx.salva(); return true; }
      if (el.dataset.inc && el.dataset.camp) { applicaIncontro(el); return true; }
      if (el.dataset.pfPng) return true; // si applica a campo finito (change)
      if (el.dataset.areaDanno !== undefined) {
        if (area?.camp !== el.dataset.areaDanno) return true;
        area.danno = el.value;
        // anteprima di quanto subisce ognuno, senza ridisegnare (si sta scrivendo)
        document.querySelectorAll('.comb-area-quanto').forEach((x) => { x.innerHTML = quantoArea(area.danno, x.dataset.ts); });
        return true;
      }
      return false;
    },
    change(el) {
      if (scena_.change(el) || scontri.change(el) || fine.change(el)) return true;
      if (el.dataset.musicaVolume || el.dataset.musicaRipeti || el.dataset.volumeTurno !== undefined) return true;
      if (el.dataset.pfPng && el.dataset.camp) {
        const cb = incontroDi(ctx.campagna(el.dataset.camp)).combattenti.find((x) => x.id === el.dataset.cb);
        if (cb && impostaPfPng(cb, el.dataset.pfPng, el.value)) ctx.salva();
        ctx.render();
        return true;
      }
      if (el.dataset.inc && el.dataset.camp) {
        if (el.dataset.inc.endsWith('|iniz')) { ordina(incontroDi(ctx.campagna(el.dataset.camp))); ctx.salva(); }
        // Altezza scritta a mano: entra nello storico del round e nel registro
        const voloM = el.dataset.inc.match(/^combattenti#([^|]+)\|volo\|altezza$/);
        if (voloM) {
          const inc = incontroDi(ctx.campagna(el.dataset.camp));
          const cb = inc.combattenti.find((x) => x.id === voloM[1]);
          if (cb) { registraAltezza(inc, cb); ctx.salva(); }
        }
        ctx.render();
        return true;
      }
      return false;
    },
  };
};
