'use strict';
// Punti esperienza e ricompense, senza disegnare niente: soglie dei livelli, divisione di PE e monete, lettura del bottino scritto a mano,
// oggetti cercati nei cataloghi. Usato dalla scheda (src/app.js) e dalla fine dello scontro (src/fine-scontro.js).
// I PE stanno nel personaggio: p.pe (vuoto = non ancora usati) e, solo in Pathfinder 1, p.peVia = 'lenta' | 'media' | 'rapida'.
(function () {
  const n = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? 0 : Number(v));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  // PE totali per arrivare al 2°, 3°… 20° livello
  const LENTA = [3000, 7500, 14000, 23000, 35000, 53000, 77000, 115000, 160000, 235000, 330000, 475000, 665000, 955000, 1350000, 1900000, 2700000, 3850000, 5350000];
  const MEDIA = [2000, 5000, 9000, 15000, 23000, 35000, 51000, 75000, 105000, 155000, 220000, 315000, 445000, 635000, 890000, 1300000, 1800000, 2550000, 3600000];
  const RAPIDA = [1300, 3300, 6000, 10000, 15000, 23000, 34000, 50000, 71000, 105000, 145000, 210000, 295000, 425000, 600000, 850000, 1200000, 1700000, 2400000];
  const DND = [300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
  const VIE = { lenta: LENTA, media: MEDIA, rapida: RAPIDA };
  const tabella = (sistema, via) => (sistema === 'pf1' ? VIE[via] || MEDIA : sistema === 'sf' ? RAPIDA : sistema === 'dnd' ? DND : null);
  const livelloDi = (p, sistema) => (sistema === 'pf2' ? n(p?.pf2?.livello) : (p?.[sistema]?.classi || []).reduce((a, x) => a + n(x.livello), 0)) || 1;
  // PE con cui si entra in un livello: un personaggio creato già di 6° parte da lì (in Pathfinder 2 si riparte da 0 a ogni livello)
  const inizio = (sistema, via, livello) => (livello <= 1 ? 0 : n(tabella(sistema, via)?.[Math.min(20, livello) - 2]));
  // { livello, pe, base, scritti, prossimo (PE del livello dopo, 0 al 20°), sale }; null se il regolamento non ha una tabella
  function stato(p, sistema) {
    const t = tabella(sistema, p?.peVia);
    if (!t && sistema !== 'pf2') return null;
    const livello = livelloDi(p, sistema);
    const base = inizio(sistema, p.peVia, livello);
    const scritti = p.pe !== '' && p.pe != null;
    const pe = scritti ? n(p.pe) : base;
    const prossimo = livello >= 20 ? 0 : t ? t[livello - 1] : 1000;
    return { livello, pe, base, scritti, prossimo, sale: scritti && prossimo > 0 && pe >= prossimo };
  }
  // A testa: diviso tra i presenti; in Pathfinder 2 il valore degli incontri è per un gruppo di 4, e ognuno lo prende intero
  const aTesta = (sistema, totale, quanti) => (quanti > 0 ? Math.floor(sistema === 'pf2' ? (n(totale) * 4) / quanti : n(totale) / quanti) : 0);
  function assegna(p, sistema, pe) {
    const s = stato(p, sistema);
    if (!s || !pe) return false;
    p.pe = s.pe + pe;
    return true;
  }

  // ---- Monete ----
  const TAGLI = [['mp', 10], ['mo', 10], ['ma', 10], ['mr', 1]];
  const monete = (sistema) => (sistema === 'sf' ? ['crediti'] : ['mp', 'mo', 'ma', 'mr']);
  // Parti uguali: ciò che avanza si cambia nella moneta più piccola; gli ultimi pezzi vanno uno a testa ai primi
  function dividi(sistema, borsa, quanti) {
    const parti = Array.from({ length: quanti }, () => ({}));
    if (!quanti) return parti;
    const tagli = sistema === 'sf' ? [['crediti', 1]] : TAGLI;
    let resto = 0;
    tagli.forEach(([k, cambio], i) => {
      const tot = Math.max(0, Math.floor(n(borsa[k]))) + resto;
      const ultimo = i === tagli.length - 1;
      parti.forEach((x, j) => { const q = Math.floor(tot / quanti) + (ultimo && j < tot % quanti ? 1 : 0); if (q) x[k] = q; });
      resto = (tot % quanti) * cambio;
    });
    return parti;
  }
  const testoMonete = (x) => ['crediti', 'mp', 'mo', 'ma', 'mr'].filter((k) => n(x?.[k]) > 0).map((k) => `${n(x[k]).toLocaleString('it-IT')} ${k}`).join(', ');
  // d = dati della scheda
  function versa(d, x) {
    for (const k of Object.keys(x)) {
      if (!n(x[k])) continue;
      if (k === 'crediti') d.crediti = n(d.crediti) + x[k];
      else { d.monete = d.monete || {}; d.monete[k] = n(d.monete[k]) + x[k]; }
    }
  }

  // ---- Bottino scritto a mano, una cosa per riga: «150 mo, 30 ma», «Pozione di Cura x2», «3x Torcia» ----
  function soldi(s) {
    const m = String(s).trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)\s*(mp|mo|ma|mr|crediti|credito|cr)\.?$/i);
    return m ? [/^cr/i.test(m[2]) ? 'crediti' : m[2].toLowerCase(), Number(m[1].replace(/\./g, ''))] : null;
  }
  function leggiBottino(testo) {
    const borsa = {};
    const oggetti = [];
    for (const riga of String(testo || '').split('\n').map((x) => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean)) {
      const pezzi = riga.split(/\s*[,+]\s*|\s+e\s+/).map(soldi);
      if (pezzi.every(Boolean)) { for (const [k, q] of pezzi) borsa[k] = n(borsa[k]) + q; continue; }
      const dopo = riga.match(/^(.+?)(?:\s+x\s*|\s*×\s*)(\d{1,3})$/i);
      const prima = riga.match(/^(\d{1,3})\s*[x×]\s+(.+)$/i);
      const [nome, qta] = dopo ? [dopo[1], Number(dopo[2])] : prima ? [prima[2], Number(prima[1])] : [riga, 1];
      oggetti.push({ nome: nome.trim(), qta: Math.max(1, qta) });
    }
    return { borsa, oggetti };
  }

  // ---- Cataloghi: [nome, descrizione breve, campi da mettere nello zaino] ----
  const kg = (v) => { const m = String(v ?? '').match(/(\d+(?:[.,]\d+)?)/); return m ? Number(m[1].replace(',', '.')) : ''; };
  const note = (...l) => l.filter(Boolean).join(' · ');
  const numero = (p) => (/^\d{1,3}(\.\d{3})*$|^\d+$/.test(String(p).trim()) ? Number(String(p).replace(/\./g, '')) : '');
  const FONTI = {
    sf: (w) => (w.SF_EQUIP?.catalogo || []).map(([gruppo, nome, liv, prezzo, volume, dett]) => {
      const v = numero(prezzo), vol = /^(L|\d+)$/.test(volume);
      return [nome, note(gruppo, liv && `liv. ${liv}`, prezzo && `${prezzo} cr`), { ingombro: vol ? volume : '', valore: v, note: note(liv && `liv. ${liv}`, v === '' && prezzo && `prezzo ${prezzo}`, !vol && volume && `volume ${volume}`, dett) }];
    }),
    pf1: (w) => [...(w.PF1_MERCI?.catalogo || []).map(([gruppo, nome, costo, peso, dett, valore]) => [nome, note(gruppo, costo), { peso, valore, note: note(valore === '' && costo && `costo ${costo}`, dett) }]),
      ...(w.PF1_OGGETTI || []).map(([nome, , slot, prezzo, peso]) => [nome, note('magico', prezzo), { peso: kg(peso), note: note(slot && slot !== 'Nessuno' && `slot ${slot}`, prezzo) }])],
    dnd: (w) => [...(w.DND_EQUIP?.catalogo || []).map(([gruppo, nome, costo, peso, dett, valore]) => [nome, note(gruppo, costo), { valore, note: note(peso !== '' && `${String(peso).replace('.', ',')} kg`, valore === '' && costo && `costo ${costo}`, dett) }]),
      ...(w.DND_CONTENUTI?.oggetti || []).map((o) => [o[0], note(o[1], o[2]), { note: `${o[1]}, ${o[2]}`, magico: true, sintonia: !!o[3], sintonizzato: false }])],
    pf2: (w) => (w.PF2_CONTENUTI?.oggetti || []).map(([nome, tipo, livello, prezzo, ingombro]) => [nome, note(tipo, livello && `liv. ${livello}`, prezzo), { livello: livello || '', ingombro, note: [tipo, prezzo].filter(Boolean).join(', '), wiki: true }]),
  };
  const elenchi = {};
  const catalogo = (sistema) => elenchi[sistema] || (elenchi[sistema] = FONTI[sistema]?.(window) || []);
  const voceDi = (sistema, nome) => { const k = norm(nome); return catalogo(sistema).find((x) => norm(x[0]) === k) || null; };
  // Mette un oggetto nello zaino: se c'è già lo stesso aumenta la quantità, altrimenti una riga nuova con i dati del catalogo
  function nelloZaino(d, sistema, { nome, qta, valore }, uid) {
    d.oggetti = d.oggetti || [];
    const q = Math.max(1, Math.floor(n(qta)) || 1);
    const voce = voceDi(sistema, nome);
    const messo = valore === '' || valore == null ? voce?.[2].valore ?? '' : n(valore);
    const gia = d.oggetti.find((o) => norm(o.nome) === norm(nome) && (o.dove || 'zaino') === 'zaino' && !o.bonusId && n(o.valore) === n(messo));
    if (gia) { gia.qta = (gia.qta === '' || gia.qta == null ? 1 : n(gia.qta)) + q; return gia; }
    const o = { id: uid(), nome: voce ? voce[0] : nome, qta: q, note: '', dove: 'zaino', ...(sistema === 'pf1' ? { peso: '' } : sistema === 'dnd' ? {} : { ingombro: '' }), ...(voce ? voce[2] : {}) };
    if (messo !== '') o.valore = messo;
    d.oggetti.push(o);
    return o;
  }

  window.Esperienza = { VIE: Object.keys(VIE), tabella, stato, aTesta, assegna, monete, dividi, testoMonete, versa, leggiBottino, catalogo, voceDi, nelloZaino };
})();
