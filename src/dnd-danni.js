'use strict';
// D&D 5ª edizione: dadi di danni e cure degli incantesimi, ricontrollati sul Manuale del Giocatore (cap. 11).
// Solo i numeri: e = dadi di base, t = tipo di danno, su = aumento per ogni livello di slot sopra quello dell'incantesimo
// (ogni: 2 = ogni due livelli), come = 'att' (tiro per colpire) | 'ts' (tiro salvezza, con car; meta = metà danni se riesce) | 'cura' |
// 'temp' (PF temporanei) | '' (automatico), mod = si aggiunge il modificatore da incantatore, colpi = quanti raggi o dardi (colpiSu per slot),
// fisso = trucchetto che non aumenta con il livello, max = massimo di dadi, nome = a cosa serve il tiro, nota = promemoria.
(function () {
  const att = (e, t, su = '', x = {}) => ({ come: 'att', e, t, su, ...x });
  const ts = (car, e, t, su = '', x = {}) => ({ come: 'ts', car, meta: true, e, t, su, ...x }); // metà se riesce
  const ts0 = (car, e, t, su = '', x = {}) => ({ come: 'ts', car, e, t, su, ...x }); // niente se riesce
  const auto = (e, t, su = '', x = {}) => ({ come: '', e, t, su, ...x });
  const cura = (e, su = '', x = {}) => ({ come: 'cura', e, t: '', su, ...x });
  const colpo = (e, t, su = '', x = {}) => ({ come: 'arma', e, t, su, ...x }); // danni in più al colpo con un'arma: raddoppiano con un critico

  const VOCI = {
    // Trucchetti: un dado in più al 5°, 11° e 17° livello del personaggio
    'Beffa Crudele': [ts0('SAG', '1d4', 'psichici')],
    'Dardo di Fuoco': [att('1d10', 'da fuoco')],
    'Deflagrazione Occulta': [att('1d10', 'da forza', '', { raggi: true })],
    'Fiamma Sacra': [ts0('DES', '1d8', 'radiosi')],
    'Fiotto Acido': [ts0('DES', '1d6', 'da acido')],
    'Frusta di Spine': [att('1d6', 'perforanti')],
    'Parola Radiosa': [ts0('COS', '1d6', 'radiosi')],
    'Produrre Fiamma': [att('1d8', 'da fuoco')],
    'Raggio di Gelo': [att('1d8', 'da freddo')],
    'Spruzzo Velenoso': [ts0('COS', '1d12', 'da veleno')],
    'Stretta Folgorante': [att('1d8', 'da fulmine', '', { nota: 'vantaggio a colpire chi indossa un\'armatura di metallo' })],
    'Tocco Gelido': [att('1d8', 'necrotici')],
    // 1° livello
    'Armatura di Agathys': [{ come: 'temp', e: '5', t: '', su: '5' }, auto('5', 'da freddo', '5', { nome: 'a chi ti colpisce in mischia' })],
    'Braccia di Hadar': [ts('FOR', '2d6', 'necrotici', '1d6')],
    'Colpo dello Zefiro': [colpo('1d8', 'da forza')],
    'Colpo Intrappolante': [auto('1d6', 'perforanti', '1d6', { nome: 'all\'inizio di ogni suo turno' })],
    'Cura Ferite': [cura('1d8', '1d8', { mod: true })],
    'Dardo di Caos': [att('2d8+1d6', 'del tipo scelto da uno dei d8', '1d6')],
    'Dardo Incantato': [auto('1d4+1', 'da forza', '', { colpi: 3, colpiSu: 1, uno: 'dardo', tanti: 'dardi' })],
    'Dardo Stregato': [att('1d12', 'da fulmine', '1d12'), auto('1d12', 'da fulmine', '', { nome: 'nei turni dopo' })],
    'Dardo Tracciante': [att('4d6', 'radiosi', '1d6')],
    'Globo Cromatico': [att('3d8', 'del tipo scelto', '1d8')],
    'Infliggi Ferite': [att('3d10', 'necrotici', '1d10')],
    'Intimorire Infernale': [ts('DES', '2d10', 'da fuoco', '1d10')],
    'Mani Brucianti': [ts('DES', '3d6', 'da fuoco', '1d6')],
    'Marchio del Cacciatore': [colpo('1d6', 'in più')],
    'Onda Tonante': [ts('COS', '2d8', 'da tuono', '1d8')],
    'Parola Guaritrice': [cura('1d4', '1d4', { mod: true })],
    'Punizione Collerica': [colpo('1d6', 'psichici')],
    'Punizione Incandescente': [colpo('1d6', 'da fuoco', '1d6'), ts0('COS', '1d6', 'da fuoco', '', { nome: 'all\'inizio di ogni suo turno' })],
    'Punizione Tonante': [colpo('2d6', 'da tuono')],
    'Raffica di Spine': [ts('DES', '1d10', 'perforanti', '1d10', { max: 6 })],
    'Raggio di Infermità': [att('2d8', 'da veleno', '1d8')],
    Sonno: [auto('5d8', 'PF di creature', '2d8', { conta: true })],
    Sortilegio: [colpo('1d6', 'necrotici')],
    'Spruzzo Colorato': [auto('6d10', 'PF di creature', '2d10', { conta: true })],
    'Sussurri Dissonanti': [ts('SAG', '3d6', 'psichici', '1d6')],
    'Vita Falsata': [{ come: 'temp', e: '1d4+4', t: '', su: '5' }],
    // 2° livello
    'Aculeo Mentale': [ts('SAG', '3d8', 'psichici', '1d8')],
    Aiuto: [cura('5', '5', { nome: 'PF attuali e massimi' })],
    'Allucinazione di Forza': [auto('1d6', 'psichici', '', { nome: 'a ogni round' })],
    'Arma Spirituale': [att('1d8', 'da forza', '1d8', { ogni: 2, mod: true })],
    'Bagliore Lunare': [ts('COS', '2d10', 'radiosi', '1d10')],
    'Cordone di Frecce': [ts0('DES', '1d6', 'perforanti')],
    'Crescita di Spine': [auto('2d4', 'perforanti', '', { nome: 'ogni 1,5 m percorsi' })],
    Frantumare: [ts('COS', '3d8', 'da tuono', '1d8')],
    'Freccia Acida di Melf': [att('4d4', 'da acido', '1d4', { nota: 'metà dei danni iniziali se manca' }), auto('2d4', 'da acido', '1d4', { nome: 'alla fine del suo turno dopo' })],
    'Ghiaccio vincolante di Rime': [ts('COS', '3d8', 'da freddo', '1d8')],
    'Lama Infuocata': [att('3d6', 'da fuoco', '1d6', { ogni: 2 })],
    'Nube di Pugnali': [auto('4d4', 'taglienti', '2d4')],
    'Preghiera di Guarigione': [cura('2d8', '1d8', { mod: true })],
    'Punizione Marchiante': [colpo('2d6', 'radiosi', '1d6')],
    'Raggio Rovente': [att('2d6', 'da fuoco', '', { colpi: 3, colpiSu: 1, uno: 'raggio', tanti: 'raggi' })],
    'Riscaldare il Metallo': [auto('2d8', 'da fuoco', '1d8')],
    'Sfera Infuocata': [ts('DES', '2d6', 'da fuoco', '1d6')],
    // 3° livello
    'Aura di Vitalità': [cura('2d6')],
    'Evoca Raffica': [ts('DES', '3d8', 'del tipo dell\'arma')],
    'Fame di Hadar': [auto('2d6', 'da freddo', '', { nome: 'a inizio turno' }), ts0('DES', '2d6', 'da acido', '', { nome: 'a fine turno' })],
    'Freccia Folgorante': [colpo('4d8', 'da fulmine', '1d8', { nota: 'al posto dei danni dell\'arma; metà se manca' }), ts('DES', '2d8', 'da fulmine', '1d8', { nome: 'entro 3 m dal bersaglio' })],
    Fulmine: [ts('DES', '8d6', 'da fulmine', '1d6')],
    'Glifo di Interdizione': [ts('DES', '5d8', 'del tipo scelto', '1d8')],
    'Guardiani Spirituali': [ts('SAG', '3d8', 'radiosi o necrotici', '1d8')],
    'Invocare il Fulmine': [ts('DES', '3d10', 'da fulmine', '1d10', { nota: '+1d10 con una tempesta già in corso' })],
    'Muro di Vento': [ts('FOR', '3d8', 'contundenti')],
    'Palla di Fuoco': [ts('DES', '8d6', 'da fuoco', '1d6')],
    'Parola Guaritrice di Massa': [cura('1d4', '1d4', { mod: true })],
    'Punizione Accecante': [colpo('3d8', 'radiosi')],
    'Scagliare Maledizione': [colpo('1d8', 'necrotici', '', { nota: 'solo con la maledizione che aumenta i danni' })],
    'Tocco del Vampiro': [att('3d6', 'necrotici', '1d6', { nota: 'recuperi metà dei danni inferti' })],
    // 4° livello
    'Allucinazione Mortale': [ts0('SAG', '4d10', 'psichici', '1d10')],
    'Controllare Acqua': [ts('FOR', '2d8', 'contundenti', '', { nome: 'gorgo' })],
    'Guardiano della Fede': [ts('DES', '20', 'radiosi')],
    Inaridire: [ts('COS', '8d8', 'necrotici', '1d8')],
    'Muro di Fuoco': [ts('DES', '5d8', 'da fuoco', '1d8')],
    'Punizione Demoralizzante': [colpo('4d6', 'psichici')],
    'Scudo di Fuoco': [auto('2d8', 'da fuoco o da freddo', '', { nome: 'a chi ti colpisce in mischia' })],
    'Segugio Fedele di Mordenkainen': [att('4d8', 'perforanti')],
    'Tempesta di Ghiaccio': [ts('DES', '2d8+4d6', 'contundenti (d8) e da freddo (d6)', '1d8')],
    'Tentacoli Neri di Evard': [ts0('DES', '3d6', 'contundenti')],
    // 5° livello
    'Colpo Infuocato': [ts('DES', '4d6+4d6', 'da fuoco e radiosi', '1d6')],
    'Cono di Freddo': [ts('COS', '8d8', 'da freddo', '1d8')],
    Costrizione: [auto('5d10', 'psichici', '', { nome: 'se disobbedisce' })],
    'Cura Ferite di Massa': [cura('3d8', '1d8', { mod: true })],
    'Evoca Pioggia di Armi': [ts('DES', '8d8', 'del tipo dell\'arma')],
    'Mano di Bigby': [att('4d8', 'da forza', '2d8', { nome: 'pugno serrato' }), auto('2d6', 'contundenti', '2d6', { mod: true, nome: 'mano stritolatrice' })],
    'Nube Mortale': [ts('COS', '5d8', 'da veleno', '1d8')],
    'Onda Distruttiva': [ts('COS', '5d6', 'radiosi o necrotici', '', { nota: 'l\'edizione inglese aggiunge altri 5d6 da tuono' })],
    'Piaga degli Insetti': [ts('COS', '4d10', 'perforanti', '1d10')],
    // 6° livello
    'Bagliore Solare': [ts('COS', '6d8', 'radiosi')],
    'Barriera di Lame': [ts('DES', '6d10', 'taglienti')],
    'Catena di Fulmini': [ts('DES', '10d8', 'da fulmine')],
    'Cerchio di Morte': [ts('COS', '8d6', 'necrotici', '2d6')],
    Disintegrazione: [ts0('DES', '10d6+40', 'da forza', '3d6')],
    Ferire: [ts('COS', '14d6', 'necrotici')],
    Guarigione: [cura('70', '10')],
    'Muro di Ghiaccio': [ts('DES', '10d6', 'da freddo', '2d6', { nome: 'quando compare' }), ts('COS', '5d6', 'da freddo', '1d6', { nome: 'attraversare l\'aria gelida' })],
    'Muro di Spine': [ts('DES', '7d8', 'perforanti', '1d8', { nome: 'quando compare' }), ts('DES', '7d8', 'taglienti', '1d8', { nome: 'dentro il muro' })],
    'Sfera Congelante di Otiluke': [ts('COS', '10d6', 'da freddo', '1d6')],
    // 7° livello
    'Dito della Morte': [ts('COS', '7d8+30', 'necrotici')],
    'Palla di Fuoco Ritardata': [ts('DES', '12d6', 'da fuoco', '1d6', { nota: '+1d6 per ogni tuo turno di attesa' })],
    Rigenerazione: [cura('4d8+15')],
    'Spada di Mordenkainen': [att('3d10', 'da forza')],
    'Spruzzo Prismatico': [ts('DES', '10d6', 'del colore uscito')],
    'Tempesta di Fuoco': [ts('DES', '7d10', 'da fuoco')],
    // 8° e 9° livello
    'Esplosione Solare': [ts('COS', '12d6', 'radiosi')],
    'Nube Incendiaria': [ts('DES', '10d8', 'da fuoco')],
    'Regressione Mentale': [auto('4d6', 'psichici')],
    Tsunami: [ts('FOR', '6d10', 'contundenti', '', { nota: '1d10 in meno a ogni round' })],
    Fatale: [ts0('SAG', '4d10', 'psichici', '', { nome: 'alla fine di ogni suo turno' })],
    'Muro Prismatico': [ts('DES', '10d6', 'per ogni strato che fa danni')],
    'Sciame di Meteore': [ts('DES', '20d6+20d6', 'da fuoco e contundenti')],
    'Tempesta di Vendetta': [ts0('COS', '2d6', 'da tuono', '', { nome: '1° round' }), auto('1d6', 'da acido', '', { nome: '2° round' }), ts('DES', '10d6', 'da fulmine', '', { nome: '3° round' }), auto('2d6', 'contundenti', '', { nome: '4° round' }), auto('1d6', 'da freddo', '', { nome: 'dal 5° round' })],
  };

  const termini = (s) => String(s).split('+').map((x) => { const m = x.trim().match(/^(\d*)d(\d+)(.*)$/); return m ? { q: Number(m[1] || 1), f: Number(m[2]), r: m[3] } : { v: Number(x) || 0 }; });
  const scrivi = (l) => l.filter((x) => x.f || x.v).map((x) => (x.f ? `${x.q}d${x.f}${x.r || ''}` : String(x.v))).join('+') || '0';
  const fascia = (liv) => 1 + (liv >= 5) + (liv >= 11) + (liv >= 17);

  // Colpo critico: si raddoppiano i dadi, non i modificatori; «extra» dadi in più (Critico Brutale, Attacchi Selvaggi)
  const critico = (espr, extra = '') => String(espr).replace(/(\d*)d(\d+)/g, (_, q, f) => `${2 * Number(q || 1)}d${f}`) + (extra ? `+${extra}` : '');

  // Tiri di un incantesimo: base = suo livello, slot = livello dello slot usato, liv = livello del personaggio, mod = modificatore da incantatore
  function tiri(nome, { base, slot, liv = 1, mod = 0, agonizzante = 0 }) {
    return (VOCI[nome] || []).map((v) => {
      const l = termini(v.e);
      let colpi = v.colpi || 0;
      if (base === 0) { if (v.raggi) colpi = fascia(liv); else if (!v.fisso) for (const x of l) if (x.f) x.q *= fascia(liv); }
      const passi = base === 0 ? 0 : Math.max(0, Math.floor((Math.max(base, slot) - base) / (v.ogni || 1)));
      if (colpi && v.colpiSu) colpi += v.colpiSu * passi;
      if (v.su && passi) for (const a of termini(v.su)) {
        const gia = l.find((x) => (a.f ? x.f === a.f : !x.f));
        if (gia && a.f) gia.q += a.q * passi; else if (gia) gia.v += a.v * passi; else l.push(a.f ? { ...a, q: a.q * passi } : { v: a.v * passi });
      }
      if (v.max) for (const x of l) if (x.f) x.q = Math.min(v.max, x.q);
      const piu = (v.mod ? mod : 0) + (v.raggi ? agonizzante : 0);
      if (piu > 0) l.push({ v: piu });
      let espr = scrivi(l);
      if (piu < 0) espr += String(piu);
      return { ...v, espr, colpi: colpi > 1 ? colpi : 0, unita: v.raggi ? 'raggi' : v.tanti || '', critico: v.come === 'att' || v.come === 'arma' ? critico(espr) : '' };
    });
  }
  window.DndDanni = { VOCI, tiri, critico };
})();
