'use strict';
// Backup: scelta delle campagne da esportare, unione di un backup con i dati che ci sono già, lettura dei file .zip.
// L'app per PC esporta uno zip (backup.js nella cartella del programma) con dati.json, allegati/ e musica/; tablet e browser un JSON.
// La lettura dello zip sta qui perché serve sia al PC (da disco) sia al tablet e al browser (da un file scelto).
(function () {
  // ---- Zip ----
  const TAB = Uint32Array.from({ length: 256 }, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; return c >>> 0; });
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const vista = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const ROTTO = 'Il file di backup è rovinato o incompleto';
  // f = { dim, leggi(inizio, fine) → Uint8Array }: si legge solo quel che serve, anche da file molto grandi. Restituisce { nomi, estrai(nome) }
  async function apriZip(f) {
    const coda = await f.leggi(Math.max(0, f.dim - 65557), f.dim), vc = vista(coda);
    let i = coda.length - 22;
    while (i >= 0 && vc.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw new Error(ROTTO);
    const quanti = vc.getUint16(i + 10, true), dove = vc.getUint32(i + 16, true);
    const ind = await f.leggi(dove, dove + vc.getUint32(i + 12, true)), v = vista(ind), voci = new Map();
    for (let k = 0, p = 0; k < quanti; k++) {
      if (p + 46 > ind.length || v.getUint32(p, true) !== 0x02014b50) throw new Error(ROTTO);
      const ln = v.getUint16(p + 28, true);
      voci.set(new TextDecoder().decode(ind.subarray(p + 46, p + 46 + ln)), { metodo: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), comp: v.getUint32(p + 20, true), dim: v.getUint32(p + 24, true), inizio: v.getUint32(p + 42, true) });
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return {
      nomi: [...voci.keys()],
      async estrai(nome) {
        const e = voci.get(nome);
        if (!e) throw new Error(`Nel backup manca «${nome}»`);
        const t = vista(await f.leggi(e.inizio, e.inizio + 30));
        if (t.byteLength < 30 || t.getUint32(0, true) !== 0x04034b50) throw new Error(ROTTO);
        const da = e.inizio + 30 + t.getUint16(26, true) + t.getUint16(28, true);
        let b = await f.leggi(da, da + e.comp);
        if (e.metodo === 8) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
        else if (e.metodo) throw new Error(ROTTO);
        if (b.length !== e.dim || crc32(b) !== e.crc) throw new Error(ROTTO);
        return b;
      },
    };
  }
  const eZip = (b) => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
  // Backup aperto da un file: { dati, zip (null se è un JSON) }
  async function leggi(f) {
    const testo = (b) => new TextDecoder().decode(b);
    try {
      if (!eZip(await f.leggi(0, 4))) return { dati: JSON.parse(testo(await f.leggi(0, f.dim)).replace(/^\uFEFF/, '')), zip: null };
      const zip = await apriZip(f);
      return { dati: JSON.parse(testo(await zip.estrai('dati.json'))), zip };
    } catch (e) { if (e instanceof SyntaxError) throw new Error('Il file non sembra un backup di Cronache del Master'); throw e; }
  }
  const daBlob = (b) => ({ dim: b.size, leggi: async (i, j) => new Uint8Array(await b.slice(i, j).arrayBuffer()) });

  // ---- Dati ----
  const brani = (d) => (d.campagne || []).flatMap((c) => c.musica?.brani || []);
  // Anche quelli delle sessioni nel cestino: si possono ancora ripristinare
  const allegatiDi = (d) => [...(d.sessioni || []), ...(d.cestino || []).flatMap((v) => v.cosa?.sessioni || [])].flatMap((s) => s.allegati || []);
  // File usati da questi dati, divisi per cartella
  const fileUsati = (d) => ({ allegati: [...new Set(allegatiDi(d).map((x) => x.file).filter(Boolean))], musica: [...new Set(brani(d).map((b) => b.file).filter(Boolean))] });
  // Solo alcune campagne, con tutto quello che è loro (senza il codice della copia online e la sessione dal vivo, che restano a questo PC)
  function soloCampagne(S, ids) {
    const campagne = S.campagne.filter((c) => ids.includes(c.id)).map(({ dalVivo, ...c }) => c), sue = (l) => (l || []).filter((x) => ids.includes(x.campagnaId));
    return { versione: S.versione, parziale: true, regolamenti: S.regolamenti.filter((r) => campagne.some((c) => c.regolamentoId === r.id)), campagne, personaggi: sue(S.personaggi), sessioni: sue(S.sessioni), astronavi: sue(S.astronavi), tiri: [] };
  }
  // Le campagne del backup si aggiungono; quelle che ci sono già (stessa campagna) prendono per intero la versione del backup
  function unisci(S, d) {
    const ids = new Set(d.campagne.map((c) => c.id));
    const mette = (k) => { const nuovi = (d[k] || []).filter((x) => ids.has(x.campagnaId)), n = new Set(nuovi.map((x) => x.id)); return [...(S[k] || []).filter((x) => !ids.has(x.campagnaId) && !n.has(x.id)), ...nuovi]; };
    return { ...S, campagne: [...S.campagne.map((c) => { const x = d.campagne.find((y) => y.id === c.id); return !x ? c : c.dalVivo ? { ...x, dalVivo: c.dalVivo } : x; }), ...d.campagne.filter((x) => !S.campagne.some((c) => c.id === x.id))],
      regolamenti: [...S.regolamenti, ...d.regolamenti.filter((r) => !S.regolamenti.some((x) => x.id === r.id))], personaggi: mette('personaggi'), sessioni: mette('sessioni'), astronavi: mette('astronavi') };
  }
  // Se un file importato ha dovuto cambiare nome, si aggiorna chi lo usa
  function rinomina(d, nomi) {
    for (const x of allegatiDi(d)) if (nomi.allegati?.[x.file]) x.file = nomi.allegati[x.file];
    for (const b of brani(d)) if (nomi.musica?.[b.file]) b.file = nomi.musica[b.file];
  }

  // Scheda arrivata da un file, forse rovinato o ritoccato a mano: i campi della forma sbagliata si tolgono (la scheda li rifà vuoti),
  // altrimenti un solo personaggio impedirebbe di aprire la pagina della campagna
  const ELENCHI = { pf1: ['classi', 'tsCond', 'compagni', 'armi', 'armature', 'oggetti', 'capacita', 'incantatori', 'bonus', 'creazioni', 'avanzamento', 'tratti', 'lingue'],
    sf: ['classi', 'armi', 'armature', 'capacita', 'bonus', 'oggetti', 'incantesimi', 'luoghiExtra'],
    dnd: ['classi', 'armi', 'armature', 'capacita', 'oggetti', 'incantesimi', 'condizioni', 'effetti', 'stili', 'portento', 'bgAbil'],
    vsb: ['prioAttr', 'prioAbil', 'discExtra', 'pregi', 'difetti', 'salute', 'registroPx', 'rituali', 'combinate', 'attacchi', 'livSalute', 'armi'] };
  const GRUPPI = ['razza', 'pf', 'ps', 'pr', 'ca', 'ts', 'iniz', 'bmc', 'dmc', 'abil', 'monete', 'mitico', 'fede', 'crea', 'liberi', 'px', 'spec', 'fisici', 'resiste', 'vie', 'viaPrima', 'ramo', 'persi', 'attive'];
  const eOggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  function sistemaScheda(p) {
    p.nome = String(p.nome).slice(0, 200);
    p.id = String(p.id || '').replace(/[^\w-]/g, '');
    for (const k of ['alias', 'ruolo', 'giocatore', 'note']) if (p[k] !== undefined && typeof p[k] !== 'string') p[k] = typeof p[k] === 'number' ? String(p[k]) : '';
    for (const k of ['campi', 'caratteristiche', 'abilita', 'risorse']) if (!eOggetto(p[k])) p[k] = {};
    for (const k of ['documenti', 'immagini', 'ordineBlocchi']) if (p[k] !== undefined && !Array.isArray(p[k])) delete p[k];
    for (const [s, elenchi] of Object.entries(ELENCHI)) {
      if (p[s] === undefined) continue;
      if (!eOggetto(p[s])) { delete p[s]; continue; }
      for (const k of elenchi) if (p[s][k] !== undefined) { if (Array.isArray(p[s][k])) p[s][k] = p[s][k].filter((x) => x != null); else delete p[s][k]; }
      for (const k of GRUPPI) if (p[s][k] !== undefined && !eOggetto(p[s][k]) && !(s === 'vsb' && k === 'razza')) delete p[s][k];
    }
    return p;
  }

  // ---- Finestre ----
  function finestra(esc, html, tasti) {
    return new Promise((fine) => {
      const o = document.createElement('div');
      o.className = 'rit-fondo';
      o.innerHTML = `<div class="rit-finestra bk-finestra" role="dialog">${html}<div class="pf-piede">${tasti.map(([k, t, cl]) => `<button type="button" class="${cl || ''}" data-bk="${k}">${esc(t)}</button>`).join('')}</div></div>`;
      const chiudi = (k) => { document.removeEventListener('keydown', esce); o.remove(); fine({ k, scelte: [...o.querySelectorAll('input:checked')].map((x) => x.value) }); };
      const esce = (e) => { if (e.key === 'Escape') chiudi(''); };
      const controlla = () => { const b = o.querySelector('[data-bk="ok"]'); if (b && o.querySelector('input')) b.disabled = !o.querySelector('input:checked'); };
      o.addEventListener('change', controlla);
      o.addEventListener('click', (e) => { const b = e.target.closest('[data-bk]'); if (b) chiudi(b.dataset.bk); else if (e.target === o) chiudi(''); });
      document.addEventListener('keydown', esce);
      document.body.appendChild(o);
      o.querySelector('[data-bk]').focus();
    });
  }
  // Quali campagne esportare: null = annullato, altrimenti gli id scelti
  async function chiediCampagne(esc, S) {
    if (S.campagne.length < 2) return S.campagne.map((c) => c.id);
    const r = await finestra(esc, `<h3>Cosa metti nel backup?</h3><div class="bk-elenco">${S.campagne.map((c) => `<label class="riv"><input type="checkbox" value="${esc(c.id)}" checked> ${esc(c.nome)}</label>`).join('')}</div>
      <p class="muto">Ogni campagna porta con sé diario, personaggi, scontri, mappe, lore, immagini, documenti e musica.</p>`, [['ok', 'Esporta', 'primario'], ['', 'Annulla']]);
    return r.k ? r.scelte : null;
  }
  // Come importare: 'unisci', 'sostituisci' o '' (annullato)
  async function chiediImporta(esc, S, d) {
    const gia = d.campagne.filter((c) => S.campagne.some((x) => x.id === c.id));
    const r = await finestra(esc, `<h3>Importa backup</h3><p>Nel backup: <b>${d.campagne.map((c) => esc(c.nome)).join(', ') || 'nessuna campagna'}</b></p>
      ${gia.length ? `<p class="oltre">⚠ ${gia.map((c) => `«${esc(c.nome)}»`).join(', ')} c'è già qui: prenderà il posto di quella di adesso la versione del backup.</p>` : ''}
      <p class="muto">«Aggiungi» non tocca le altre campagne.${d.parziale ? '' : ' «Sostituisci tutto» cancella quelle che non sono nel backup.'}</p>`,
    [...(d.campagne.length ? [['unisci', 'Aggiungi alle mie campagne', 'primario']] : []), ...(d.parziale ? [] : [['sostituisci', 'Sostituisci tutto', 'pericolo']]), ['', 'Annulla']]);
    if (r.k === 'sostituisci' && S.campagne.length && !confirm(`Sostituire TUTTI i dati attuali (${S.campagne.length} ${S.campagne.length === 1 ? 'campagna' : 'campagne'}) con il backup?`)) return '';
    return r.k;
  }

  globalThis.Backup = { crc32, apriZip, leggi, daBlob, allegatiDi, fileUsati, soloCampagne, unisci, rinomina, sistemaScheda, chiediCampagne, chiediImporta };
})();
