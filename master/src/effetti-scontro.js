'use strict';
// Che numeri cambiano gli incantesimi e gli effetti a durata del tracker (Benedizione, Lentezza…), e i numeri scritti a mano dal master.
// Un effetto diventa un elenco di voci:
//   { k, v, tipo }  valore da sommare, con il tipo di bonus · { k, dado: '1d4', s: 1 | -1 }  dado da sommare al tiro
//   { k, modo: 1 | -1 }  D&D: vantaggio o svantaggio · { nota }  promemoria, senza numeri
// Chiavi (k): quelle dei bonus delle schede (FOR DES COS SAG ca colpire danni ts tempra riflessi volonta abilita iniz bmc dmc),
// più mischia, distanza, perc e, in D&D, tsFOR … tsCAR. Li applicano src/tracker.js (schede) e src/condizioni-mostri.js (mostri).
(function () {
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
  const V = (k, v, tipo = 'senza tipo') => ({ k, v, tipo });
  const D = (k, dado, s = 1) => ({ k, dado, s });
  const M = (k, modo) => ({ k, modo });
  // Oltre ai bonus già pronti della scheda di Pathfinder 1 (PRESET_BONUS in src/pf1.js). Numeri dalle pagine del wiki Golarion Insider
  const PF1 = {
    Anatema: [V('colpire', -1), { nota: '−1 anche ai tiri salvezza contro la paura' }],
    Lentezza: [V('colpire', -1), V('ca', -1), V('riflessi', -1), { nota: 'una sola azione standard o di movimento, metà velocità' }],
    'Disperazione Opprimente': [V('colpire', -2), V('danni', -2), V('ts', -2), V('abilita', -2)],
    'Ingrandire Persone': [V('FOR', 2, 'taglia'), V('DES', -2, 'taglia'), V('colpire', -1), V('ca', -1), { nota: 'una taglia in più: cambiano i dadi dei danni' }],
    'Ridurre Persone': [V('DES', 2, 'taglia'), V('FOR', -2, 'taglia'), V('colpire', 1), V('ca', 1), { nota: 'una taglia in meno: cambiano i dadi dei danni' }],
    Aiuto: [V('colpire', 1, 'morale'), { nota: 'PF temporanei 1d8 + livello, da aggiungere a mano' }],
    Scudo: [V('ca', 4, 'scudo')],
    'Eroismo Superiore': [V('colpire', 4, 'morale'), V('ts', 4, 'morale'), V('abilita', 4, 'morale')],
    'Buone Speranze': [V('colpire', 2, 'morale'), V('danni', 2, 'morale'), V('ts', 2, 'morale'), V('abilita', 2, 'morale')],
  };
  const SF = {
    Fiancheggiare: [V('colpire', 2)], Carica: [V('colpire', 2), V('ca', -2)],
    'Combattere sulla difensiva': [V('colpire', -4), V('ca', 2)], 'Difesa totale': [V('ca', 4)],
  };
  const DND = {
    Benedizione: [D('colpire', '1d4'), D('ts', '1d4')],
    Anatema: [D('colpire', '1d4', -1), D('ts', '1d4', -1)],
    'Velocità': [V('ca', 2), M('tsDES', 1), { nota: 'velocità raddoppiata e un\'azione in più' }],
    Lentezza: [V('ca', -2), V('tsDES', -2), { nota: 'metà velocità, niente reazioni, un solo attacco, azione o azione bonus' }],
    'Scudo della Fede': [V('ca', 2)], Scudo: [V('ca', 5)],
    'Favore Divino': [D('danni', '1d4')],
    'Faro di Speranza': [M('tsSAG', 1)],
    Luminescenza: [{ nota: 'chi lo attacca ha vantaggio, se lo vede' }],
    Sfocatura: [{ nota: 'chi lo attacca ha svantaggio' }],
  };
  const PF2 = {
    Benedizione: [V('colpire', 1, 'stato')], Anatema: [V('colpire', -1, 'stato')],
    'Ispirare Coraggio': [V('colpire', 1, 'stato'), V('danni', 1, 'stato'), { nota: '+1 anche ai tiri salvezza contro la paura' }],
    'Ispirare Difesa': [V('ca', 1, 'stato'), V('ts', 1, 'stato')],
    Eroismo: [V('colpire', 1, 'stato'), V('ts', 1, 'stato'), V('perc', 1, 'stato'), { nota: '+2 se lanciato al 6° livello, +3 al 9°: cambia i numeri con ✎' }],
    Scudo: [V('ca', 1, 'circostanza')],
  };
  const TAB = { pf1: PF1, sf: SF, dnd: DND, pf2: PF2 };
  const trova = (t, nome) => { const k = Object.keys(t || {}).find((x) => norm(x) === norm(nome)); return k ? t[k] : null; };

  // preset: bonus pronti della scheda di Pathfinder 1 ({ nome: [{ bersaglio, valore, tipo }] }); avverso: chi lancia è un nemico del bersaglio
  function voci(sistema, nome, { preset = {}, avverso = false } = {}) {
    if (sistema === 'pf1' && avverso && norm(nome) === 'preghiera') return ['colpire', 'danni', 'ts', 'abilita'].map((k) => V(k, -1));
    const p = sistema === 'pf1' ? trova(preset, nome) : null;
    return p ? p.map((e) => V(e.bersaglio, e.valore, e.tipo)) : trova(TAB[sistema], nome) || [];
  }
  const noti = (sistema, preset = {}) => [...(sistema === 'pf1' ? Object.keys(preset) : []), ...Object.keys(TAB[sistema] || {})];

  // ---- Numeri scritti a mano: «CA +2 deviazione, colpire −1, TS +1d4, TS DES vantaggio» ----
  const NOMI = { ca: 'CA', colpire: 'colpire', mischia: 'mischia', distanza: 'distanza', danni: 'danni', ts: 'TS', tempra: 'Tempra', riflessi: 'Riflessi', volonta: 'Volontà', perc: 'Percezione', abilita: 'abilità', iniz: 'iniziativa', bmc: 'BMC', dmc: 'DMC',
    FOR: 'FOR', DES: 'DES', COS: 'COS', SAG: 'SAG', INT: 'INT', CAR: 'CAR', tsFOR: 'TS FOR', tsDES: 'TS DES', tsCOS: 'TS COS', tsINT: 'TS INT', tsSAG: 'TS SAG', tsCAR: 'TS CAR',
    attaccoPoderoso: 'Attacco Poderoso', tiroMortale: 'Mira Letale', maestria: 'Maestria in Combattimento' };
  const SPECIALI = new Set(['attaccoPoderoso', 'tiroMortale', 'maestria']);
  const ALTRI = { attacco: 'colpire', attacchi: 'colpire', 'tiri per colpire': 'colpire', 'colpire in mischia': 'mischia', 'colpire a distanza': 'distanza', danno: 'danni', 'tiri salvezza': 'ts', tem: 'tempra', rif: 'riflessi', vol: 'volonta',
    'classe armatura': 'ca', forza: 'FOR', destrezza: 'DES', costituzione: 'COS', saggezza: 'SAG', 'ts forza': 'tsFOR', 'ts destrezza': 'tsDES', 'ts costituzione': 'tsCOS', 'ts intelligenza': 'tsINT', 'ts saggezza': 'tsSAG', 'ts carisma': 'tsCAR' };
  const CHIAVI = new Map([...Object.entries(NOMI).map(([k, t]) => [norm(t), k]), ...Object.entries(ALTRI)]);
  const AMMESSE = { pf1: (k) => !/^ts[A-Z]/.test(k), sf: (k) => !/^ts[A-Z]|^[A-Z]{3}$|^[bd]mc$/.test(k) && !SPECIALI.has(k), pf2: (k) => !/^ts[A-Z]|^[A-Z]{3}$|^[bd]mc$/.test(k) && !SPECIALI.has(k),
    dnd: (k) => !/^[A-Z]{3}$|^[bd]mc$|^(tempra|riflessi|volonta)$/.test(k) && !SPECIALI.has(k) };
  // Restituisce { voci, errori: [pezzi non capiti] }; «0» o «nessuno» = nessun numero
  function leggi(testo, sistema) {
    const out = { voci: [], errori: [] };
    const t = String(testo || '').trim();
    if (!t || /^(0|no|niente|nessuno)$/i.test(t)) return out;
    for (const pezzo of t.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)) {
      const m = pezzo.replace(/[−–]/g, '-').match(/^(.+?)\s*(?:([+-])\s*(\d*d\d+|\d+)\s*(.*)|\s(s?vantaggio))$/i);
      const speciale = CHIAVI.get(norm(pezzo));
      const k = m ? CHIAVI.get(norm(m[1])) : SPECIALI.has(speciale) ? speciale : '';
      const ok = k && (AMMESSE[sistema] || (() => true))(k);
      if (!ok || (m && SPECIALI.has(k))) { out.errori.push(pezzo); continue; }
      if (!m) { out.voci.push(V(k, 0)); continue; }
      if (m[5]) {
        // Vantaggio e svantaggio: solo in D&D, su attacchi, iniziativa e tiri salvezza
        if (sistema !== 'dnd' || !/^(colpire|iniz|ts|ts[A-Z]{3})$/.test(k)) out.errori.push(pezzo); else out.voci.push(M(k, /^s/i.test(m[5]) ? -1 : 1));
        continue;
      }
      const s = m[2] === '-' ? -1 : 1;
      const tipo = norm(m[4]);
      if (/d/i.test(m[3])) {
        if (!/^(colpire|mischia|distanza|danni|ts|tempra|riflessi|volonta|ts[A-Z]{3})$/.test(k) || tipo) out.errori.push(pezzo); else out.voci.push(D(k, m[3].toLowerCase().replace(/^d/, '1d'), s));
      } else out.voci.push(V(k, s * Number(m[3]), tipo || (sistema === 'pf2' ? 'stato' : 'senza tipo')));
    }
    return out;
  }
  const testo = (l, sistema) => l.filter((x) => x.k && NOMI[x.k]).map((x) => (SPECIALI.has(x.k) ? NOMI[x.k] : `${NOMI[x.k]} ${x.dado ? (x.s < 0 ? '−' : '+') + x.dado : x.modo ? (x.modo > 0 ? 'vantaggio' : 'svantaggio')
    : (x.v < 0 ? '−' + Math.abs(x.v) : '+' + x.v) + (x.tipo && x.tipo !== 'senza tipo' && !(sistema === 'pf2' && x.tipo === 'stato') ? ' ' + x.tipo : '')}`)).join(', ');

  // Per le schede con i bonus attivabili (Pathfinder 1 e Starfinder): solo ciò che la scheda sa calcolare
  function perScheda(l, sistema) {
    const k = (x) => (x.k === 'perc' ? 'abil:Percezione' : x.k === 'mischia' ? (sistema === 'sf' ? 'colpireMischia' : '') : x.k === 'distanza' ? '' : x.k);
    return l.filter((x) => x.k && x.v !== undefined && k(x)).map((x) => ({ bersaglio: k(x), valore: x.v, tipo: x.tipo || 'senza tipo' }));
  }

  window.EffettiScontro = { voci, noti, leggi, testo, perScheda, TAB };
})();
