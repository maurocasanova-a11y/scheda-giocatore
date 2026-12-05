'use strict';
// Che numeri cambiano gli incantesimi e gli effetti a durata del tracker (Benedizione, Lentezza…), e i numeri scritti a mano dal master.
// Un effetto diventa un elenco di voci:
//   { k, v, tipo }  valore da sommare, con il tipo di bonus · { k, dado: '1d4', s: 1 | -1 }  dado da sommare al tiro
//   { cond: 'Infermo' }  Starfinder: vale come quella condizione, e non si somma alla stessa condizione già segnata
//   { k, modo: 1 | -1 }  D&D: vantaggio o svantaggio · { nota }  promemoria, senza numeri
// Chiavi (k): quelle dei bonus delle schede (FOR DES COS SAG ca colpire danni ts tempra riflessi volonta abilita iniz bmc dmc),
// più mischia, distanza, perc e, in D&D, tsFOR … tsCAR. Li applicano src/tracker.js (schede) e src/condizioni-mostri.js (mostri).
(function () {
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
  const V = (k, v, tipo = 'senza tipo') => ({ k, v, tipo });
  const D = (k, dado, s = 1) => ({ k, dado, s });
  const M = (k, modo) => ({ k, modo });
  // Oltre ai bonus già pronti della scheda di Pathfinder 1 (PRESET_BONUS in src/pf1.js). Numeri dalle pagine del wiki Golarion Insider
  // Protezione dal Male (e simili): +2 deviazione alla CA e +2 resistenza ai TS, solo contro le creature di quell'allineamento
  const PROTEZIONE = (contro) => [V('ca', 2, 'deviazione'), V('ts', 2, 'resistenza'), { nota: `solo contro creature ${contro}: se il nemico non lo è, togli i numeri con ✎` }];
  const PF1 = {
    Anatema: [V('colpire', -1), { nota: '−1 anche ai tiri salvezza contro la paura' }],
    Lentezza: [V('colpire', -1), V('ca', -1), V('riflessi', -1), { nota: 'una sola azione standard o di movimento, metà velocità' }],
    'Disperazione Opprimente': [V('colpire', -2), V('danni', -2), V('ts', -2), V('abilita', -2)],
    'Ingrandire Persone': [V('FOR', 2, 'taglia'), V('DES', -2, 'taglia'), V('colpire', -1), V('ca', -1), { nota: 'una taglia in più: cambiano i dadi dei danni' }],
    'Ridurre Persone': [V('DES', 2, 'taglia'), V('FOR', -2, 'taglia'), V('colpire', 1), V('ca', 1), { nota: 'una taglia in meno: cambiano i dadi dei danni' }],
    Aiuto: [V('colpire', 1, 'morale'), { nota: 'PF temporanei 1d8 + livello, da aggiungere a mano' }],
    Scudo: [V('ca', 4, 'scudo')],
    'Eroismo Superiore': [V('colpire', 4, 'morale'), V('ts', 4, 'morale'), V('abilita', 4, 'morale')],
    'Buone Speranze': [V('colpire', 2, 'morale'), V('danni', 2, 'morale'), V('ts', 2, 'morale'), V('abilita', 2, 'morale'), V('proveCar', 2, 'morale')],
    // L'incantesimo Ira (non l'ira del barbaro, che nella scheda è «Ira (barbaro)»)
    Ira: [V('FOR', 2, 'morale'), V('COS', 2, 'morale'), V('volonta', 1, 'morale'), V('ca', -2), { nota: 'non può fare azioni che richiedono pazienza o concentrazione' }],
    Resistenza: [V('ts', 1, 'resistenza')],
    'Protezione dal Male': PROTEZIONE('malvagie'), 'Protezione dal Bene': PROTEZIONE('buone'),
    'Protezione dal Caos': PROTEZIONE('caotiche'), 'Protezione dalla Legge': PROTEZIONE('legali'),
    Sfocatura: [{ nota: '20% di probabilità che chi lo attacca lo manchi (occultamento)' }],
  };
  // Incantesimi di Pathfinder 1 che crescono con il livello dell'incantatore (li)
  const SCALA_PF1 = {
    'favore divino': (li) => { const k = Math.max(1, Math.min(3, Math.floor(li / 3))); return [V('colpire', k, 'fortuna'), V('danni', k, 'fortuna')]; },
    'scudo della fede': (li) => [V('ca', Math.min(5, 2 + Math.floor(li / 6)), 'deviazione')],
    'pelle coriacea': (li) => [V('ca', Math.min(5, 2 + Math.max(0, Math.floor((li - 3) / 3))), 'potenziamento arm. naturale')],
  };
  const scalaPf1 = (nome, li) => (SCALA_PF1[norm(nome)] && li > 0 ? SCALA_PF1[norm(nome)](li) : null);
  const C = (cond) => ({ cond });
  const DOLORE = [V('colpire', -2), V('abilita', -2), { nota: 'con Volontà superata dura 1 round' }];
  const RICABLARE = [C('Impreparato'), { nota: 'metà velocità, 3d6 danni a ogni suo turno (Tempra dimezza), −2 a Intuizione e alle prove di Carisma e Destrezza' }];
  // Incantesimi di Starfinder: numeri dalle pagine del wiki Absalom Outsider
  const SF = {
    Affaticamento: [C('Affaticato')],
    'Banco di Smog': [C('Infermo'), { nota: 'finché resta nella nube e per 1d4+1 round dopo' }],
    'Blocca Mostri': [C('Paralizzato'), { nota: 'a ogni suo turno, con un\'azione completa, può ritentare il tiro salvezza' }],
    'Blocca Persone': [C('Paralizzato'), { nota: 'a ogni suo turno, con un\'azione completa, può ritentare il tiro salvezza' }],
    'Canzone del Cosmo': [C('Affascinato')],
    'Canzone del Cosmo Superiore': [C('Abbagliato'), C('Affascinato')],
    'Combattente Infestato': [V('colpire', -1), { nota: 'non vale per le armi naturali' }],
    Confusione: [C('Confuso')], 'Confusione Inferiore': [C('Confuso')],
    Distorsione: [{ nota: '50% di probabilità che chi lo attacca lo manchi' }],
    Frastornare: [C('Frastornato')], 'Frastornare Mostri': [C('Frastornato')],
    'Impulso Sinaptico': [C('Stordito')],
    'Impulso Sinaptico Superiore': [C('Stordito'), { nota: 'con Volontà superata è solo Infermo per 1 round' }],
    'Infettare il Sangue': [C('Infermo'), { nota: '3d8 danni a ogni round (Tempra dimezza)' }],
    Infiammare: [C('Scosso'), { nota: 'se subisce danni contundenti, perforanti o taglienti le bolle esplodono: 4d6 da acido a lui e agli adiacenti' }],
    'Infliggere Dolore': DOLORE, 'Infliggere Dolore di Massa': DOLORE,
    'Iniettare Nanorobot': [C('Confuso'), { nota: 'Volontà all\'inizio di ogni suo turno per liberarsi' }],
    'Laccio di Rottami': [C('Intralciato')],
    Lentezza: [C('Barcollante'), { nota: 'metà velocità' }],
    'Luci Affascinanti': [V('perc', -2)],
    Miasma: [C('Nauseato'), { nota: 'finché è nell\'area; chi lo attacca lì dentro ha il 20% di mancare. Se ha fallito Tempra, uscendo diventa Infermo' }],
    Paranoia: [{ nota: 'tratta tutti come nemici; è Scosso se ha accanto più di una creatura' }],
    Paura: [C('Spaventato'), { nota: 'Volontà superata: solo Scosso per 1 round. Al 3° livello è In Preda al Panico: cambialo con ✎' }],
    'Polimorfismo Malevolo': [V('ca', -1), V('colpire', -1), V('danniMischia', -1), V('riflessi', -1), { nota: '−1 anche alle prove di Forza e Destrezza; dal 2° livello le penalità sono maggiori: cambiale con ✎' }],
    'Raggio di Esaurimento': [C('Esausto'), { nota: 'con Tempra superata è solo Affaticato: cambialo con ✎' }],
    'Ricablare la Carne': RICABLARE, 'Ricablare la Carne di Massa': RICABLARE,
    'Rigettare Impianti': [C('Infermo')],
    'Scagliare Maledizione': [V('colpire', -4), V('ts', -4), V('abilita', -4), { nota: 'se hai scelto l\'altra maledizione (50% di non agire) scrivi 0 con ✎' }],
    'Sensi Acuti': [V('perc', 2, 'cognitivo')],
    'Sonno Profondo': [C('Addormentato'), { nota: 'i rumori normali non lo svegliano' }],
    'Strangolamento Psicocinetico': [C('Immobilizzato'), { nota: '3d8 danni a round; può comunque attaccare e lanciare incantesimi. Tempra: metà danni e non è immobilizzato' }],
    'Tentacoli d\'Ombra': [C('Intralciato'), { nota: '4d6 danni a ogni round nell\'area' }],
    'Velocità': [{ nota: '+9 m di movimento (al massimo il doppio); con un attacco completo può anche muoversi' }],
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
    Eroismo: [V('colpire', 1, 'stato'), V('ts', 1, 'stato'), V('perc', 1, 'stato'), V('abilita', 1, 'stato'), { nota: '+2 se lanciato al 6° livello, +3 al 9°: cambia i numeri con ✎' }],
    Scudo: [V('ca', 1, 'circostanza')],
  };
  const TAB = { pf1: PF1, sf: SF, dnd: DND, pf2: PF2 };
  const trova = (t, nome) => { const k = Object.keys(t || {}).find((x) => norm(x) === norm(nome)); return k ? t[k] : null; };

  // preset: bonus pronti della scheda di Pathfinder 1 ({ nome: [{ bersaglio, valore, tipo }] }); avverso: chi lancia è un nemico del bersaglio
  // li: livello dell'incantatore di chi lancia (se si conosce), per gli incantesimi che crescono con il livello
  function voci(sistema, nome, { preset = {}, avverso = false, li = 0 } = {}) {
    if (sistema === 'pf1' && avverso && norm(nome) === 'preghiera') return ['colpire', 'danni', 'ts', 'abilita'].map((k) => V(k, -1));
    const scala = sistema === 'pf1' ? scalaPf1(nome, li) : null;
    if (scala) return scala;
    const p = sistema === 'pf1' ? trova(preset, nome) : null;
    return p ? p.map((e) => V(e.bersaglio, e.valore, e.tipo)) : trova(TAB[sistema], nome) || [];
  }
  const noti = (sistema, preset = {}) => [...(sistema === 'pf1' ? Object.keys(preset) : []), ...Object.keys(TAB[sistema] || {})];

  // ---- Numeri scritti a mano: «CA +2 deviazione, colpire −1, TS +1d4, TS DES vantaggio» ----
  const NOMI = { ca: 'CA', colpire: 'colpire', mischia: 'mischia', distanza: 'distanza', danni: 'danni', danniMischia: 'danni in mischia', ts: 'TS', tempra: 'Tempra', riflessi: 'Riflessi', volonta: 'Volontà', perc: 'Percezione', abilita: 'abilità', iniz: 'iniziativa', bmc: 'BMC', dmc: 'DMC',
    FOR: 'FOR', DES: 'DES', COS: 'COS', SAG: 'SAG', INT: 'INT', CAR: 'CAR', tsFOR: 'TS FOR', tsDES: 'TS DES', tsCOS: 'TS COS', tsINT: 'TS INT', tsSAG: 'TS SAG', tsCAR: 'TS CAR',
    proveCar: 'prove di caratteristica',
    attaccoPoderoso: 'Attacco Poderoso', tiroMortale: 'Mira Letale', maestria: 'Maestria in Combattimento' };
  const SPECIALI = new Set(['attaccoPoderoso', 'tiroMortale', 'maestria']);
  const ALTRI = { attacco: 'colpire', attacchi: 'colpire', 'tiri per colpire': 'colpire', 'colpire in mischia': 'mischia', 'colpire a distanza': 'distanza', danno: 'danni', 'tiri salvezza': 'ts', tem: 'tempra', rif: 'riflessi', vol: 'volonta',
    'classe armatura': 'ca', forza: 'FOR', destrezza: 'DES', costituzione: 'COS', saggezza: 'SAG', 'ts forza': 'tsFOR', 'ts destrezza': 'tsDES', 'ts costituzione': 'tsCOS', 'ts intelligenza': 'tsINT', 'ts saggezza': 'tsSAG', 'ts carisma': 'tsCAR' };
  const CHIAVI = new Map([...Object.entries(NOMI).map(([k, t]) => [norm(t), k]), ...Object.entries(ALTRI)]);
  // «prove di caratteristica» (proveCar) solo in Pathfinder 1, l'unica scheda che le calcola
  const AMMESSE = { pf1: (k) => !/^ts[A-Z]|^danniMischia$/.test(k), sf: (k) => !/^ts[A-Z]|^[A-Z]{3}$|^[bd]mc$|^proveCar$/.test(k) && !SPECIALI.has(k), pf2: (k) => !/^ts[A-Z]|^[A-Z]{3}$|^[bd]mc$|^danniMischia$|^proveCar$/.test(k) && !SPECIALI.has(k),
    dnd: (k) => !/^[A-Z]{3}$|^[bd]mc$|^(tempra|riflessi|volonta|danniMischia|proveCar)$/.test(k) && !SPECIALI.has(k) };
  const condizione = (nome) => (window.SF_CONDIZIONI || []).find((x) => norm(x.nome) === norm(nome));
  // Restituisce { voci, errori: [pezzi non capiti] }; «0» o «nessuno» = nessun numero
  function leggi(testo, sistema) {
    const out = { voci: [], errori: [] };
    const t = String(testo || '').trim();
    if (!t || /^(0|no|niente|nessuno)$/i.test(t)) return out;
    for (const pezzo of t.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)) {
      const cond = sistema === 'sf' && condizione(pezzo);
      if (cond) { out.voci.push(C(cond.nome)); continue; }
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
  const testo = (l, sistema) => l.filter((x) => x.cond || (x.k && NOMI[x.k])).map((x) => (x.cond ? x.cond : SPECIALI.has(x.k) ? NOMI[x.k] : `${NOMI[x.k]} ${x.dado ? (x.s < 0 ? '−' : '+') + x.dado : x.modo ? (x.modo > 0 ? 'vantaggio' : 'svantaggio')
    : (x.v < 0 ? '−' + Math.abs(x.v) : '+' + x.v) + (x.tipo && x.tipo !== 'senza tipo' && !(sistema === 'pf2' && x.tipo === 'stato') ? ' ' + x.tipo : '')}`)).join(', ');

  // Penalità di una condizione di Starfinder per la scheda: la stessa condizione da due parti conta una volta sola (gruppo)
  const effCondizione = (nome) => { const c = condizione(nome); return (c?.eff || []).map(([bersaglio, valore, gruppo]) => ({ bersaglio, valore, tipo: 'senza tipo', gruppo: gruppo || c.nome })); };
  // Per le schede con i bonus attivabili (Pathfinder 1 e Starfinder): solo ciò che la scheda sa calcolare
  function perScheda(l, sistema) {
    const k = (x) => (x.k === 'perc' ? 'abil:Percezione' : x.k === 'mischia' ? (sistema === 'sf' ? 'colpireMischia' : '') : x.k === 'distanza' ? '' : x.k);
    return l.flatMap((x) => (x.cond ? effCondizione(x.cond) : x.k && x.v !== undefined && k(x) ? [{ bersaglio: k(x), valore: x.v, tipo: x.tipo || 'senza tipo' }] : []));
  }

  // Schede di D&D e Pathfinder 2: gli effetti dello scontro stanno in effetti: [{ id, nome, voci }] e si sommano qui.
  // v(chiavi, extra) = numero; dado(chiavi) = «+1d4»; modi(chiavi) = { piu, meno } (vantaggio, svantaggio).
  // Lo stesso effetto due volte conta una volta. Pathfinder 2: di ogni tipo il bonus migliore e la penalità peggiore.
  function somma(effetti, sistema) {
    const visti = new Set(), tutte = [];
    for (const ef of Array.isArray(effetti) ? effetti : []) {
      const nome = norm(ef?.nome);
      if (!Array.isArray(ef?.voci) || visti.has(nome)) continue;
      visti.add(nome);
      tutte.push(...ef.voci.filter((x) => x?.k));
    }
    const di = (chiavi) => tutte.filter((x) => [].concat(chiavi).includes(x.k));
    return {
      v(chiavi, extra = []) {
        const tipi = new Map();
        let tot = 0;
        for (const x of [...di(chiavi), ...extra]) {
          const v = Number(x.v) || 0, tipo = x.tipo || 'senza tipo';
          if (sistema !== 'pf2' || tipo === 'senza tipo') { tot += v; continue; }
          const g = tipo + (v < 0 ? '-' : '+');
          if (Math.abs(v) > Math.abs(tipi.get(g) || 0)) tipi.set(g, v);
        }
        return [...tipi.values()].reduce((a, b) => a + b, tot);
      },
      dado: (chiavi) => di(chiavi).filter((x) => /^\d{1,2}d\d{1,3}$/.test(x.dado || '')).map((x) => (x.s < 0 ? '-' : '+') + x.dado).join(''),
      modi: (chiavi) => ({ piu: di(chiavi).some((x) => x.modo > 0), meno: di(chiavi).some((x) => x.modo < 0) }),
    };
  }
  // Riquadro in cima alla scheda: quali effetti sono già contati; × toglie quelli rimasti per sbaglio
  function riquadro(effetti, sistema, esc, azione, id) {
    const l = (Array.isArray(effetti) ? effetti : []).filter((x) => Array.isArray(x?.voci));
    if (!l.length) return '';
    return `<div class="ef-scheda"><span class="muto">Effetti dello scontro, già contati:</span> ${l.map((x) => {
      const note = x.voci.map((y) => y.nota).filter(Boolean).join('; ');
      return `<span class="chip chip-effetto" title="${esc(note)}">✨ <b>${esc(x.nome)}</b> <small class="ef-numeri">${esc(testo(x.voci, sistema) || note)}</small> <button class="chip-x" data-azione="${azione}" data-id="${esc(id)}" data-ef="${esc(x.id)}" title="Togli dalla scheda">×</button></span>`;
    }).join(' ')}</div>`;
  }

  window.EffettiScontro = { somma, riquadro, voci, noti, leggi, testo, perScheda, effCondizione, TAB, scalaPf1 };
})();
