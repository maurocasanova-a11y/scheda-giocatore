'use strict';
// Come le condizioni cambiano i numeri di mostri, compagni e PNG senza scheda nel tracker (chi ha la scheda fa i conti lì).
// Solo calcoli: i valori di partenza non si toccano mai, così tolta la condizione tornano da soli.
//   calcola(sistema, condizioni, m, effetti) → variazioni da sommare ai valori del mostro (m = riga del bestiario, può mancare):
//     ca, iniz, perc, ts [per tiro salvezza], mischia, distanza, danniMischia, danniDistanza, bmc, dmc, caMischia, caDistanza (in più alla CA
//     solo contro quegli attacchi), contatto; D&D: modo { att, iniz, ts: [] } con 1 = vantaggio, −1 = svantaggio, e fallisce: [] (tiri salvezza persi);
//     dado(chiave) = «+1d4» da sommare al tiro; perche(chiave) = «Scosso −2, Prono −4»; note = promemoria; colpire(attacco, aDistanza) = variazione di quell'attacco.
// effetti = [{ nome, voci }] degli incantesimi e effetti a durata (src/effetti-scontro.js).
// Le condizioni di Starfinder stanno in src/sf-condizioni.js; i testi di D&D e Pathfinder 2 sono riassunti scritti a mano.
(function () {
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const seg = (v) => (v < 0 ? '−' + Math.abs(v) : '+' + v);
  // «Nauseato 2» → ['nauseato', 2]; «Sanguinante 1d6» → ['sanguinante', 1]
  function leggi(nome) {
    const m = norm(nome).match(/^(.*?)(?:\s+(\d+)(?:d\d+(?:\s*[+-]\s*\d+)?)?)?$/);
    return [m[1], /\d+d\d+/.test(nome) || !m[2] ? 1 : Math.max(1, Number(m[2]))];
  }

  const PF2 = {
    abbagliato: 'tutto ciò che vede è occultato: prova semplice CD 5 per colpire',
    accecato: 'non vede nulla: −4 a Percezione se la vista è il suo senso principale, tutto è terreno difficile',
    accelerato: 'un\'azione in più per turno, per gli usi indicati dall\'effetto',
    affascinato: '−2 a Percezione e abilità; può concentrarsi solo su ciò che lo affascina; finisce se viene attaccato',
    affaticato: '−1 a CA e tiri salvezza',
    afferrato: 'impreparato e immobilizzato; prova semplice CD 5 per le azioni di manipolazione',
    assordato: 'non sente: −2 all\'iniziativa e alle Percezioni con l\'udito; prova semplice CD 5 per le azioni uditive',
    condannato: 'muore con un valore di Morente più basso, pari a questo valore',
    confuso: 'impreparato, niente reazioni; usa tutte le azioni per colpire bersagli a caso',
    controllato: 'le sue azioni le decide chi lo controlla; niente reazioni',
    'danno persistente': 'subisce il danno alla fine del turno, poi prova semplice CD 15 per farlo cessare',
    immobilizzato: 'non può usare azioni di movimento',
    impreparato: '−2 alla CA',
    'in fuga': 'deve usare le azioni per scappare dalla fonte della paura',
    indebolito: 'penalità pari al valore a colpire, danni e abilità basati sulla Forza',
    inosservato: 'nessuno sa che è lì: chi lo subisce è impreparato contro di lui',
    invisibile: 'non si può vedere: di solito è non individuato o nascosto; chi lo subisce è impreparato contro di lui',
    maldestro: 'penalità pari al valore a CA, Riflessi, attacchi a distanza o accurati e abilità di Destrezza',
    nascosto: 'si sa dov\'è ma non si vede: prova semplice CD 11 per colpirlo; chi lo subisce è impreparato contro di lui',
    nauseato: 'penalità pari al valore a tutte le prove e le CD, CA compresa; non può mangiare né bere; un\'azione e una Tempra per ridurlo',
    'non individuato': 'non si sa in che quadretto sia; chi lo subisce è impreparato contro di lui',
    occultato: 'prova semplice CD 5 per colpirlo',
    paralizzato: 'impreparato; può solo ricordare conoscenze e usare azioni mentali',
    pietrificato: 'è una statua: non agisce; CA 9, Durezza 8',
    'privo di sensi': 'non agisce; −4 a CA, Percezione e Riflessi, in più è accecato e impreparato',
    prono: 'impreparato e −2 a colpire; può solo strisciare o alzarsi; se si mette al riparo ha copertura maggiore dagli attacchi a distanza',
    rallentato: 'perde tante azioni per turno quanto il valore',
    risucchiato: 'penalità pari al valore a Tempra; perde PF (attuali e massimi) pari al livello × il valore',
    sbigottito: 'penalità pari al valore a Volontà, Percezione, incantesimi e abilità mentali; prova semplice CD 5 + valore per lanciare',
    spaventato: 'penalità pari al valore a tutte le prove e le CD, CA compresa; scende di 1 alla fine del turno',
    stordito: 'perde in tutto tante azioni quanto il valore',
    trattenuto: 'impreparato e immobilizzato; niente attacchi né manipolazione, se non per liberarsi',
  };
  const DND = {
    accecato: 'svantaggio a colpire; chi lo attacca ha vantaggio; fallisce le prove che richiedono la vista',
    afferrato: 'velocità 0',
    affascinato: 'non può attaccare chi lo affascina, che ha vantaggio nelle prove sociali con lui',
    assordato: 'non sente nulla: fallisce le prove che richiedono l\'udito',
    avvelenato: 'svantaggio a colpire e alle prove di caratteristica (iniziativa compresa)',
    incapacitato: 'niente azioni né reazioni',
    invisibile: 'vantaggio a colpire; chi lo attacca ha svantaggio',
    paralizzato: 'non agisce; fallisce i TS di Forza e Destrezza; chi lo attacca ha vantaggio, e da 1,5 m ogni colpo è critico',
    pietrificato: 'non agisce; fallisce i TS di Forza e Destrezza; chi lo attacca ha vantaggio; resistenza a tutti i danni, immune a veleno e malattia',
    'privo di sensi': 'non agisce ed è prono; fallisce i TS di Forza e Destrezza; chi lo attacca ha vantaggio, e da 1,5 m ogni colpo è critico',
    prono: 'svantaggio a colpire; chi lo attacca da 1,5 m ha vantaggio, da più lontano svantaggio; alzarsi costa metà velocità',
    spaventato: 'svantaggio a colpire e alle prove finché vede ciò che teme; non può avvicinarsi',
    stordito: 'non agisce; fallisce i TS di Forza e Destrezza; chi lo attacca ha vantaggio',
    trattenuto: 'velocità 0; svantaggio a colpire e ai TS di Destrezza; chi lo attacca ha vantaggio',
    indebolimento: 'i livelli si sommano: 1 svantaggio alle prove, 2 velocità dimezzata, 3 svantaggio a colpire e ai TS, 4 PF massimi dimezzati, 5 velocità 0, 6 morte (scrivi «Indebolimento 3»)',
  };
  const testo = (sistema, nome) => ({ pf2: PF2, dnd: DND }[sistema]?.[leggi(nome)[0]] || '');

  const modDi = (punteggio) => Math.floor((punteggio - 10) / 2);

  // Pathfinder 1: questi bonus alla CA non valgono contro gli attacchi di contatto; questi valgono anche per la DMC
  const NO_CONTATTO = new Set(['armatura', 'scudo', 'armatura naturale', 'potenziamento arm. naturale']);
  const IN_DMC = new Set(['deviazione', 'schivare', 'cognitivo', 'fortuna', 'morale', 'profano', 'sacro', 'circostanza']);
  const SOMMANO = new Set(['senza tipo', 'schivare', 'circostanza']);

  function calcola(sistema, condizioni, m, effetti = []) {
    const voci = {}; // chiave → [{ v, nome, g }]
    const agg = (chiavi, v, nome, g = '') => { if (v) for (const k of [].concat(chiavi)) (voci[k] = voci[k] || []).push({ v, nome, g }); };
    // Delle penalità dello stesso gruppo vale solo la peggiore, dei bonus solo il migliore
    const valide = (k) => {
      const out = [];
      for (const x of voci[k] || []) {
        const i = x.g ? out.findIndex((y) => y.g === x.g && y.v < 0 === x.v < 0) : -1;
        if (i < 0) out.push(x); else if (Math.abs(x.v) > Math.abs(out[i].v)) out[i] = x;
      }
      return out;
    };
    const tot = (k) => valide(k).reduce((a, x) => a + x.v, 0);
    const modo = { att: [], iniz: [], ts: [[], [], [], [], [], []] };
    const fallisce = {};
    const note = new Set();
    const viste = new Map();
    for (const c of condizioni || []) {
      const [k, v] = leggi(typeof c === 'string' ? c : c.nome);
      if (!viste.has(k) || viste.get(k)[0] < v) viste.set(k, [v, typeof c === 'string' ? c : c.nome]);
    }
    // Starfinder: gli effetti che valgono come una condizione (Lentezza → Barcollante)
    for (const ef of effetti) for (const { cond } of ef.voci || []) {
      if (!cond) continue;
      const [k, v] = leggi(cond);
      if (!viste.has(k)) viste.set(k, [v, `${cond} (${ef.nome})`]);
      const t = (window.SF_CONDIZIONI || []).find((x) => norm(x.nome) === k)?.testo;
      if (t) note.add(`${cond} (${ef.nome}): ${t}`);
    }
    const ha = (...l) => l.filter((k) => viste.has(k));
    const nomeDi = (k) => viste.get(k)[1];
    const TS = sistema === 'dnd' ? ['ts0', 'ts1', 'ts2', 'ts3', 'ts4', 'ts5'] : ['ts0', 'ts1', 'ts2'], COLPIRE = ['mischia', 'mischiaDes', 'distanza'], DANNI = ['danniMischia', 'danniDistanza'];
    const car = m?.[18] || [];

    // ---- Incantesimi ed effetti a durata: lo stesso due volte conta una volta sola ----
    const dadi = {}; // chiave → [{ dado, s, nome }]
    const indifesa = ha('accecato', 'accovacciato', 'stordito', 'immobilizzato', 'impreparato', 'indifeso', 'paralizzato', 'privo di sensi', 'pietrificato', 'morente', 'stabilizzato').length > 0;
    const DOVE_EF = { colpire: [...COLPIRE, ...(sistema === 'pf1' ? ['bmc'] : [])], mischia: ['mischia', 'mischiaDes'], distanza: 'distanza', danni: DANNI, danniMischia: 'danniMischia', ts: TS, tempra: 'ts0', riflessi: 'ts1', volonta: 'ts2', abilita: 'perc',
      perc: sistema === 'pf2' ? ['perc', 'iniz'] : 'perc', iniz: 'iniz', ca: 'ca', bmc: 'bmc', dmc: 'dmc', FOR: 'FOR', DES: 'DES', COS: 'COS', SAG: 'SAG', tsFOR: 'ts0', tsDES: 'ts1', tsCOS: 'ts2', tsINT: 'ts3', tsSAG: 'ts4', tsCAR: 'ts5' };
    const bab = num(m?.[19]);
    const visti = new Set();
    for (const ef of effetti) {
      if (!ef.voci?.length || visti.has(norm(ef.nome))) continue;
      visti.add(norm(ef.nome));
      for (const x of ef.voci) {
        if (x.nota) { note.add(`${ef.nome}: ${x.nota}`); continue; }
        // Attacco Poderoso, Mira Letale e Maestria: dal bonus di attacco base del mostro
        if (['attaccoPoderoso', 'tiroMortale', 'maestria'].includes(x.k)) {
          if (bab == null) { note.add(`${ef.nome}: manca il bonus di attacco base, i numeri vanno contati a mano`); continue; }
          const q = 1 + Math.floor(bab / 4);
          if (x.k === 'maestria') { agg(['mischia', 'mischiaDes', 'bmc'], -q, ef.nome); if (!indifesa) agg(['ca', 'contatto', 'dmc'], q, ef.nome); }
          else if (x.k === 'tiroMortale') { agg('distanza', -q, ef.nome); agg('danniDistanza', 2 * q, ef.nome); }
          else { agg(['mischia', 'mischiaDes', 'bmc'], -q, ef.nome); agg('danniMischia', 2 * q, ef.nome); }
          continue;
        }
        const dove = DOVE_EF[x.k];
        if (!dove) continue;
        if (x.modo) {
          const l = x.k === 'colpire' ? [modo.att] : x.k === 'iniz' ? [modo.iniz] : [].concat(dove).map((k) => modo.ts[k[2]]);
          for (const y of l) y?.push([x.modo, ef.nome]);
        } else if (x.dado) for (const k of [].concat(dove)) { if (k !== 'bmc') (dadi[k] = dadi[k] || []).push({ dado: x.dado, s: x.s, nome: ef.nome }); }
        else {
          const tipo = x.tipo || 'senza tipo';
          // In Pathfinder 2 le penalità di stato delle condizioni e degli effetti sono dello stesso tipo
          const g = sistema === 'dnd' ? '' : sistema === 'pf2' ? (tipo === 'circostanza' ? 'circ' : tipo === 'senza tipo' ? '' : tipo) : x.v < 0 || SOMMANO.has(tipo) ? '' : 'b:' + tipo;
          if (x.k === 'ca' && sistema === 'pf1') {
            if (tipo === 'schivare' && x.v > 0 && indifesa) continue; // senza Destrezza non si schiva
            agg('ca', x.v, ef.nome, g);
            if (!NO_CONTATTO.has(tipo)) agg('contatto', x.v, ef.nome, g);
            if (x.v < 0 || IN_DMC.has(tipo)) agg('dmc', x.v, ef.nome, g);
            if (tipo === 'armatura' || tipo === 'scudo') note.add(`${ef.nome}: non si somma a ${tipo === 'scudo' ? 'uno scudo' : 'un\'armatura'} che ha già`);
          } else agg(dove, x.v, ef.nome, g);
        }
      }
    }

    if (sistema === 'pf1') {
      const imm = viste.has('immobilizzato');
      // Costituzione e Saggezza dagli effetti (Ira, Saggezza del Gufo)
      for (const [k, i, dove] of [['COS', 2, 'ts0'], ['SAG', 4, ['ts2', 'perc']]]) {
        const base = m ? num(car[i]) : 10;
        if (tot(k) && base != null) agg(dove, modDi(Math.max(0, base + tot(k))) - modDi(base), `${valide(k).map((x) => x.nome).join(', ')} (${k === 'COS' ? 'Costituzione' : 'Saggezza'})`);
      }
      for (const [k, [v, nome]] of viste) {
        if (['scosso', 'spaventato', 'in preda al panico'].includes(k)) agg([...COLPIRE, 'bmc', ...TS, 'perc'], -2, nome, 'paura');
        else if (k === 'infermo') agg([...COLPIRE, 'bmc', ...TS, 'perc', ...DANNI], -2, nome);
        else if (k === 'affaticato' || k === 'esausto') agg(['FOR', 'DES'], k === 'esausto' ? -6 : -2, nome, 'fatica');
        else if (k === 'intralciato' || (k === 'in lotta' && !imm)) { agg([...COLPIRE, 'bmc'], -2, nome); agg('DES', -4, nome); }
        else if (k === 'prono') { agg(['mischia', 'mischiaDes'], -4, nome); agg('caMischia', -4, nome); agg('caDistanza', 4, nome); }
        else if (k === 'accecato' || k === 'stordito' || k === 'accovacciato') agg(['ca', 'contatto', 'dmc'], -2, nome);
        else if (imm && k === 'immobilizzato') agg(['ca', 'contatto', 'dmc'], -4, nome);
        else if (k === 'abbagliato') agg([...COLPIRE, 'bmc'], -1, nome);
        else if (k === 'assordato') agg('iniz', -4, nome);
        else if (k === 'affascinato') agg('perc', -4, nome);
        else if (k === 'invisibile') agg(COLPIRE, 2, nome);
        else if (k === 'livelli negativi') { agg([...COLPIRE, 'bmc', 'dmc', ...TS, 'perc'], -v, nome); note.add(`${nome}: −${5 * v} PF, da togliere a mano`); }
      }
      // Forza e Destrezza: le penalità al punteggio diventano variazioni dei valori che ne dipendono
      const FOR = num(car[0]), DES = num(car[1]);
      const inerme = ha('indifeso', 'paralizzato', 'privo di sensi', 'pietrificato', 'morente', 'stabilizzato');
      const perde = ha('accecato', 'accovacciato', 'stordito', 'immobilizzato', 'impreparato');
      const chi = (k) => valide(k).map((x) => x.nome).join(', ');
      if (FOR != null) {
        const d = viste.has('paralizzato') ? 0 : modDi(Math.max(0, FOR + tot('FOR'))) - modDi(FOR);
        agg(['mischia', 'danniMischia', 'bmc', 'dmc'], d, chi('FOR') + ' (Forza)');
      } else if (tot('FOR')) agg(['mischia', 'danniMischia'], m ? 0 : modDi(10 + tot('FOR')), chi('FOR') + ' (Forza)');
      if (DES != null || !m) {
        const prima = DES == null ? 0 : modDi(DES);
        const dopo = inerme.length ? -5 : modDi(Math.max(0, (DES ?? 10) + tot('DES')));
        const nome = [...inerme.map(nomeDi), ...(inerme.length ? [] : valide('DES').map((x) => x.nome))].join(', ') + ' (Destrezza)';
        agg(['iniz', 'ts1', 'distanza', 'mischiaDes'], dopo - prima, nome);
        // Nella CA la Destrezza conta solo fin dove la lascia arrivare l'armatura: lo dice la differenza con la CA da impreparato
        const perso = num(m?.[8]) != null && num(m?.[10]) != null ? Math.max(0, m[8] - m[10]) : Math.max(0, prima);
        const inCa = prima > 0 ? Math.min(prima, perso) : prima;
        const resta = dopo > 0 && perso < prima ? Math.min(dopo, perso) : dopo;
        agg(['ca', 'contatto'], resta - inCa, nome);
        agg('dmc', dopo - prima, nome);
        if (perde.length || inerme.length) {
          // Senza bonus di Destrezza (e di schivare): quello che era rimasto se ne va
          const quanto = -(Math.max(0, resta) + Math.max(0, perso - Math.max(0, inCa)));
          const n2 = [...perde, ...inerme].map(nomeDi).join(', ') + ' (senza DES)';
          agg(['ca', 'contatto'], quanto, n2);
          agg('dmc', -Math.max(0, dopo), n2);
        }
        if (!m && perde.length) note.add(`${perde.map(nomeDi).join(', ')}: perde anche il bonus di Destrezza alla CA, che qui non è scritto`);
      }
      if (inerme.length) note.add('Chi lo attacca in mischia ha +4; si può dargli il colpo di grazia');
      if (viste.has('prono')) note.add('Prono: non può usare armi a distanza, tranne la balestra');
      if (viste.has('accecato')) note.add('Accecato: 50% di mancare chiunque attacchi');
    } else if (sistema === 'sf') {
      const DOVE = { ca: 'ca', colpire: ['mischia', 'mischiaDes', 'distanza'], colpireMischia: ['mischia', 'mischiaDes'], danni: DANNI, danniMischia: 'danniMischia', ts: TS, riflessi: 'ts1', iniz: 'iniz', abilita: 'perc', 'abil:Percezione': 'perc' };
      for (const [k, [, nome]] of viste) {
        const c = (window.SF_CONDIZIONI || []).find((x) => norm(x.nome) === k);
        for (const [dove, v, g] of c?.eff || []) {
          // Destrezza a −5: cambia quanto lo separa dal suo modificatore
          if (dove === 'DES0') agg(['ca', 'ts1', 'iniz', 'distanza'], -5 - (num(car[1]) ?? 0), nome + ' (Destrezza)', 'DES0');
          else if (DOVE[dove]) agg(DOVE[dove], v, nome, g || '');
        }
        if (k === 'prono') { agg('caMischia', -4, nome); agg('caDistanza', 4, nome); }
      }
      if (ha('indifeso', 'addormentato', 'privo di sensi').length) note.add('Chi lo attacca in mischia ha +4');
      if (viste.has('accecato')) note.add('Accecato: 50% di mancare chiunque attacchi');
    } else if (sistema === 'pf2') {
      const st = (k, v, nome) => agg(k, v, nome, 'stato');
      for (const [k, [v, nome]] of viste) {
        if (k === 'spaventato' || k === 'nauseato') st(['ca', ...COLPIRE, ...TS, 'perc', 'iniz'], -v, nome);
        else if (k === 'maldestro') st(['ca', 'ts1', 'distanza', 'mischiaDes'], -v, nome);
        else if (k === 'indebolito') st(['mischia', 'danniMischia'], -v, nome);
        else if (k === 'risucchiato') { st('ts0', -v, nome); const l = num(m?.[1]); note.add(`${nome}: −${l != null ? Math.max(1, l) * v : 'livello × ' + v} PF, da togliere a mano`); }
        else if (k === 'sbigottito') st(['ts2', 'perc', 'iniz'], -v, nome);
        else if (k === 'affaticato') st(['ca', ...TS], -1, nome);
        else if (k === 'accecato') st(['perc', 'iniz'], -4, nome);
        else if (k === 'affascinato') st(['perc', 'iniz'], -2, nome);
        else if (k === 'assordato') st('iniz', -2, nome);
        else if (k === 'privo di sensi') st(['ca', 'ts1', 'perc', 'iniz'], -4, nome);
        if (['impreparato', 'afferrato', 'trattenuto', 'prono', 'paralizzato', 'privo di sensi', 'confuso'].includes(k)) agg('ca', -2, k === 'impreparato' ? nome : nome + ' (impreparato)', 'circ');
        if (k === 'prono') agg(COLPIRE, -2, nome, 'circ');
        if (k === 'pietrificato') note.add('Pietrificato: CA 9, Durezza 8');
        if (k === 'abbagliato' || k === 'accecato') note.add(`${nome}: prova semplice CD ${k === 'accecato' ? 11 : 5} per colpire chi non percepisce bene`);
      }
    } else if (sistema === 'dnd') {
      const liv = viste.get('indebolimento')?.[0] || 0;
      for (const [k, [, nome]] of viste) {
        if (['accecato', 'avvelenato', 'prono', 'spaventato', 'trattenuto'].includes(k) || (k === 'indebolimento' && liv >= 3)) modo.att.push([-1, nome]);
        if (k === 'invisibile') modo.att.push([1, nome]);
        if (['avvelenato', 'spaventato', 'indebolimento'].includes(k)) { modo.iniz.push([-1, nome]); agg('perc', -5, nome, 'svantaggio'); }
        if (k === 'trattenuto') modo.ts[1].push([-1, nome]);
        if (k === 'indebolimento' && liv >= 3) modo.ts.forEach((l) => l.push([-1, nome]));
        if (['paralizzato', 'pietrificato', 'privo di sensi', 'stordito'].includes(k)) for (const i of [0, 1]) fallisce[i] = [...(fallisce[i] || []), nome];
      }
      const vant = ha('accecato', 'paralizzato', 'pietrificato', 'privo di sensi', 'stordito', 'trattenuto');
      if (vant.length && viste.has('invisibile')) note.add('Chi lo attacca tira normale: vantaggio e svantaggio si annullano');
      else if (vant.length) note.add(`Chi lo attacca ha vantaggio (${vant.map(nomeDi).join(', ')})`);
      else if (viste.has('invisibile')) note.add('Chi lo attacca ha svantaggio (Invisibile)');
      if (ha('paralizzato', 'privo di sensi').length) note.add('Ogni colpo da 1,5 m è critico');
      if (viste.has('prono') && !vant.length) note.add('Chi lo attacca da 1,5 m ha vantaggio, da più lontano svantaggio');
    }

    // Il bestiario lo dice immune? («immunità Veleno…», «immune a accecato, assordato»)
    const difese = String(m?.[14] || '').split(';').filter((x) => /immun/i.test(x)).map(norm).join(' ');
    if (difese) for (const [k, [, nome]] of viste) if (k.length > 4 && difese.includes(k)) note.add(`⚠ Nel bestiario è immune a ${nome}`);

    const netto = (l) => Math.sign((l.some((x) => x[0] > 0) ? 1 : 0) - (l.some((x) => x[0] < 0) ? 1 : 0));
    const d = { ts: TS.map((k) => tot(k)), modo: { att: netto(modo.att), iniz: netto(modo.iniz), ts: modo.ts.map(netto) }, fallisce: Object.keys(fallisce).map(Number), note: [...note] };
    for (const k of ['ca', 'contatto', 'iniz', 'perc', 'mischia', 'mischiaDes', 'distanza', 'danniMischia', 'danniDistanza', 'bmc', 'dmc', 'caMischia', 'caDistanza']) d[k] = tot(k);
    const segnoDado = (x) => (x.s < 0 ? '-' : '+') + x.dado;
    d.dado = (k) => (dadi[k] || []).map(segnoDado).join('');
    d.dadi = Object.fromEntries(Object.keys(dadi).map((k) => [k, d.dado(k)]));
    const nomi = (l) => l.map(([v, nome]) => `${nome}: ${v > 0 ? 'vantaggio' : 'svantaggio'}`).join(', ');
    d.perche = (k) => (k === 'modo.att' ? nomi(modo.att) : k === 'modo.iniz' ? nomi(modo.iniz) : /^modo\.ts/.test(k) ? nomi(modo.ts[k.slice(8)]) : /^fallisce/.test(k) ? `${(fallisce[k.slice(9)] || []).join(', ')}: fallisce da solo`
      : [...valide(k).map((x) => `${x.nome} ${seg(x.v)}`), ...(dadi[k] || []).map((x) => `${x.nome} ${segnoDado(x)}`)].join(', '));
    // In mischia con la Destrezza: chi non ha Forza e chi, più agile che forte, ha un bonus che torna con la Destrezza
    d.conDes = (primo) => {
      const f = num(car[0]), s = num(car[1]);
      if (s == null) return false;
      if (f == null) return true;
      if (s <= f) return false;
      if (sistema !== 'pf1') return sistema === 'pf2';
      const resto = primo - (num(m[19]) ?? 0);
      return Math.abs(resto - modDi(s)) < Math.abs(resto - modDi(f));
    };
    d.chiaveColpire = (primo, aDistanza) => (aDistanza ? 'distanza' : d.conDes(primo) ? 'mischiaDes' : 'mischia');
    d.cambia = !!(d.note.length || Object.keys(dadi).length || d.fallisce.length || d.modo.att || d.modo.iniz || d.modo.ts.some(Boolean) || Object.keys(voci).some((k) => !['FOR', 'DES', 'COS', 'SAG'].includes(k) && tot(k)));
    return d;
  }

  // «1d20+5» con vantaggio (1) o svantaggio (−1); se ce n'è già uno dei due, quello opposto lo annulla
  function tiro(espr, modo) {
    const m = String(espr).match(/^(?:1d20|2d20k([hl])1)(?!\d)/);
    if (!m) return { espr, modo: 0 };
    const gia = m[1] === 'h' ? 1 : m[1] === 'l' ? -1 : 0;
    const netto = gia && modo && gia !== modo ? 0 : gia || modo;
    return { espr: (netto > 0 ? '2d20kh1' : netto < 0 ? '2d20kl1' : '1d20') + espr.slice(m[0].length), modo: netto };
  }
  // «1d8+3» −2 → «1d8+1»
  function danni(espr, v) {
    const m = String(espr).match(/^(\d*d\d+)\s*([+-]\s*\d+)?$/);
    if (!m || !v) return espr;
    const t = Number((m[2] || '0').replace(/\s/g, '')) + v;
    return m[1] + (t ? (t > 0 ? '+' : '') + t : '');
  }

  window.CondizioniMostri = { calcola, testo, tiro, danni, leggi, TESTI: { pf2: PF2, dnd: DND } };
})();
