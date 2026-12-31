'use strict';
// Scheda di D&D 5ª edizione (regole 2014) con calcoli automatici. Dati in src/dnd-dati.js (wiki Fandom italiano).
// Struttura come le schede PF1 e Starfinder: campi legati con data-dnd="percorso", data-ridisegna-dnd ridisegna,
// valori calcolati con data-dndcalc.
window.creaDND = function creaDND(ctx) {
  const { esc, uid, norm } = ctx;
  const D = window.DND_DATI || { abilita: [], classi: {}, razze: {} };
  // Fatti del Manuale del Giocatore (src/dnd-manuale.js): hanno la precedenza sui dati del wiki
  const MAN = window.DND_MANUALE || { classi: {}, razze: {}, background: {} };
  const RAZZE = Object.keys(MAN.razze).length ? MAN.razze : D.razze;
  const WIKI = 'https://dungeonsanddragons.fandom.com/it/wiki/';
  const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v));
  const segno = (v) => (v >= 0 ? '+' : '') + v;
  const opz = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const CARS = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const NOMI_CAR = { FOR: 'Forza', DES: 'Destrezza', COS: 'Costituzione', INT: 'Intelligenza', SAG: 'Saggezza', CAR: 'Carisma' };
  const ABIL_CAR = { Acrobazia: 'DES', 'Addestrare Animali': 'SAG', Arcano: 'INT', Atletica: 'FOR', Furtività: 'DES', Indagare: 'INT', Inganno: 'CAR', Intimidire: 'CAR', Intrattenere: 'CAR', Intuizione: 'SAG', Medicina: 'SAG', Natura: 'INT', Percezione: 'SAG', Persuasione: 'CAR', 'Rapidità di Mano': 'DES', Religione: 'INT', Sopravvivenza: 'SAG', Storia: 'INT' };
  const ABILITA = Object.keys(ABIL_CAR);
  // Background del Manuale del Giocatore (il wiki ha solo l'Accolito, gli altri sono homebrew): solo i dati di regola
  const BACKGROUND = Object.keys(MAN.background || {}).length ? MAN.background : {
    Accolito: { abil: ['Intuizione', 'Religione'], strumenti: '', lingue: 2, privilegio: 'Rifugio dei Fedeli' },
    'Artigiano di Gilda': { abil: ['Intuizione', 'Persuasione'], strumenti: 'un tipo di strumenti da artigiano', lingue: 1, privilegio: 'Membro di una Gilda' },
    Ciarlatano: { abil: ['Inganno', 'Rapidità di Mano'], strumenti: 'kit per il camuffamento, kit da falsario', lingue: 0, privilegio: 'Falsa Identità' },
    Criminale: { abil: ['Furtività', 'Inganno'], strumenti: 'un tipo di set da gioco, arnesi da scasso', lingue: 0, privilegio: 'Contatto Criminale' },
    Eremita: { abil: ['Medicina', 'Religione'], strumenti: 'kit da erborista', lingue: 1, privilegio: 'Scoperta' },
    'Eroe Popolare': { abil: ['Addestrare Animali', 'Sopravvivenza'], strumenti: 'un tipo di strumenti da artigiano, veicoli (terrestri)', lingue: 0, privilegio: 'Ospitalità Rustica' },
    Forestiero: { abil: ['Atletica', 'Sopravvivenza'], strumenti: 'un tipo di strumento musicale', lingue: 1, privilegio: 'Viandante' },
    Intrattenitore: { abil: ['Acrobazia', 'Intrattenere'], strumenti: 'kit per il camuffamento, un tipo di strumento musicale', lingue: 0, privilegio: 'A Grande Richiesta' },
    Marinaio: { abil: ['Atletica', 'Percezione'], strumenti: 'strumenti da navigatore, veicoli (acquatici)', lingue: 0, privilegio: 'Passaggio su Nave' },
    Monello: { abil: ['Furtività', 'Rapidità di Mano'], strumenti: 'kit per il camuffamento, arnesi da scasso', lingue: 0, privilegio: 'Segreti della Città' },
    Nobile: { abil: ['Persuasione', 'Storia'], strumenti: 'un tipo di set da gioco', lingue: 1, privilegio: 'Posizione Privilegiata' },
    Sapiente: { abil: ['Arcano', 'Storia'], strumenti: '', lingue: 2, privilegio: 'Ricercatore' },
    Soldato: { abil: ['Atletica', 'Intimidire'], strumenti: 'un tipo di set da gioco, veicoli (terrestri)', lingue: 0, privilegio: 'Grado Militare' },
  };
  // Fatti del regolamento base (2014) usati dove il wiki è incompleto o formattato in modo irregolare
  const BASE = {
    Artefice: { dado: 8, ts: ['COS', 'INT'], inc: 'INT', tipo: 'mezzo-su', sotto: 3, sottoclassi: ['Alchimista', 'Armaiolo', 'Artigliere', 'Fabbro da Battaglia'] },
    Barbaro: { dado: 12, ts: ['FOR', 'COS'], sotto: 3 },
    Bardo: { dado: 8, ts: ['DES', 'CAR'], inc: 'CAR', tipo: 'pieno', abil: ABILITA, quante: 3, sotto: 3 },
    Chierico: { dado: 8, ts: ['SAG', 'CAR'], inc: 'SAG', tipo: 'pieno', sotto: 1 },
    Druido: { dado: 8, ts: ['INT', 'SAG'], inc: 'SAG', tipo: 'pieno', sotto: 2 },
    Guerriero: { dado: 10, ts: ['FOR', 'COS'], sotto: 3 },
    Ladro: { dado: 8, ts: ['DES', 'INT'], sotto: 3 },
    Mago: { dado: 6, ts: ['INT', 'SAG'], inc: 'INT', tipo: 'pieno', abil: ['Arcano', 'Indagare', 'Intuizione', 'Medicina', 'Religione', 'Storia'], quante: 2, sotto: 2 },
    Monaco: { dado: 8, ts: ['FOR', 'DES'], sotto: 3 },
    Paladino: { dado: 10, ts: ['SAG', 'CAR'], inc: 'CAR', tipo: 'mezzo', sotto: 3 },
    Ranger: { dado: 10, ts: ['FOR', 'DES'], inc: 'SAG', tipo: 'mezzo', sotto: 3 },
    Stregone: { dado: 6, ts: ['COS', 'CAR'], inc: 'CAR', tipo: 'pieno', abil: ['Arcano', 'Inganno', 'Intimidire', 'Intuizione', 'Persuasione', 'Religione'], quante: 2, sotto: 1 },
    Warlock: { dado: 8, ts: ['SAG', 'CAR'], inc: 'CAR', tipo: 'patto', sotto: 1 },
  };
  // Multiclasse (Manuale del Giocatore, cap. 6): punteggi minimi per entrare in una classe e per uscire da quelle che si hanno.
  // Ogni voce è un elenco di alternative; ogni alternativa è un elenco di caratteristiche che devono essere tutte almeno 13
  const PREREQ_MULTI = {
    Artefice: [['INT']], Barbaro: [['FOR']], Bardo: [['CAR']], Chierico: [['SAG']], Druido: [['SAG']], Guerriero: [['FOR'], ['DES']], Ladro: [['DES']],
    Mago: [['INT']], Monaco: [['DES', 'SAG']], Paladino: [['FOR', 'CAR']], Ranger: [['DES', 'SAG']], Stregone: [['CAR']], Warlock: [['CAR']],
  };
  // Cosa ottiene in più chi prende la classe in multiclasse, oltre ad armi e armature (abilità e strumenti da segnare a mano)
  const ALTRO_MULTI = {
    Artefice: 'attrezzi da scasso, strumenti da inventore', Bardo: "un'abilità a scelta, uno strumento musicale a scelta",
    Ladro: "un'abilità dalla lista del ladro, attrezzi da scasso", Ranger: "un'abilità dalla lista del ranger",
  };
  // Prerequisito mancante di una classe ('' se c'è): «FOR 13 e CAR 13», «FOR 13 o DES 13»
  function mancaPrereq(punteggio, classe) {
    const alt = PREREQ_MULTI[classe];
    if (!alt || alt.some((tutte) => tutte.every((x) => n(punteggio[x]) >= 13))) return '';
    return alt.map((tutte) => tutte.map((x) => `${x} 13`).join(' e ')).join(' o ');
  }
  // Si può prendere un livello in una nuova classe? Servono i minimi della nuova classe e di tutte quelle che si hanno già
  function multiclasseVietato(d, punteggio, nuova) {
    const motivi = [];
    const m = mancaPrereq(punteggio, nuova);
    if (m) motivi.push(`${nuova}: serve ${m}`);
    for (const cl of d.classi) {
      const k = classeDi(cl.nome)?.nome;
      const x = k && k !== nuova ? mancaPrereq(punteggio, k) : '';
      if (x && !motivi.some((y) => y.startsWith(k + ':'))) motivi.push(`${k} (classe attuale): serve ${x}`);
    }
    return motivi;
  }
  const classeDi = (nome) => {
    const k = Object.keys(BASE).find((x) => norm(x) === norm(String(nome || '').trim()));
    if (!k) return null;
    const w = D.classi[k] || {};
    const m = MAN.classi[k] || {};
    const abil = m.abil === null ? ABILITA : m.abil || BASE[k].abil || w.abil || [];
    return { nome: k, ...w, ...BASE[k], ...m, abil, quante: m.quante || BASE[k].quante || w.quante || 2 };
  };
  // Competenze di classe nelle armi e armature (Manuale, cap. 3) e quelle che dà una classe presa in multiclasse (cap. 6)
  const SEMPLICI_MAGO = ['Balestra Leggera', 'Bastone Ferrato', 'Dardo', 'Fionda', 'Pugnale'];
  const COMPETENZE = {
    Artefice: { armi: ['semplice'], armature: ['leggera', 'media', 'scudo'], multi: { armi: [], armature: ['leggera', 'media', 'scudo'] } },
    Barbaro: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'scudo'], multi: { armi: ['semplice', 'guerra'], armature: ['scudo'] } },
    Bardo: { armi: ['semplice', 'Balestra a Mano', 'Spada Corta', 'Spada Lunga', 'Stocco'], armature: ['leggera'], multi: { armi: [], armature: ['leggera'], abil: 1 } },
    Chierico: { armi: ['semplice'], armature: ['leggera', 'media', 'scudo'], multi: { armi: [], armature: ['leggera', 'media', 'scudo'] } },
    Druido: { armi: ['Bastone Ferrato', 'Dardo', 'Falcetto', 'Fionda', 'Giavellotto', 'Lancia', 'Mazza', 'Pugnale', 'Randello', 'Scimitarra'], armature: ['leggera', 'media', 'scudo'], multi: { armi: [], armature: ['leggera', 'media', 'scudo'] } },
    Guerriero: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'pesante', 'scudo'], multi: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'scudo'] } },
    Ladro: { armi: ['semplice', 'Balestra a Mano', 'Spada Corta', 'Spada Lunga', 'Stocco'], armature: ['leggera'], multi: { armi: [], armature: ['leggera'], abil: 1 } },
    Mago: { armi: SEMPLICI_MAGO, armature: [], multi: { armi: [], armature: [] } },
    Monaco: { armi: ['semplice', 'Spada Corta'], armature: [], multi: { armi: ['semplice', 'Spada Corta'], armature: [] } },
    Paladino: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'pesante', 'scudo'], multi: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'scudo'] } },
    Ranger: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'scudo'], multi: { armi: ['semplice', 'guerra'], armature: ['leggera', 'media', 'scudo'], abil: 1 } },
    Stregone: { armi: SEMPLICI_MAGO, armature: [], multi: { armi: [], armature: [] } },
    Warlock: { armi: ['semplice'], armature: ['leggera'], multi: { armi: ['semplice'], armature: ['leggera'] } },
  };
  // Sottoclassi che danno competenze in più (Manuale): domini del chierico, Collegio del Valore
  const COMPETENZE_SOTTO = [
    [/Dominio della (Guerra|Tempesta)/i, { armi: ['guerra'], armature: ['pesante'] }],
    [/Dominio della (Vita|Natura)/i, { armi: [], armature: ['pesante'] }],
    [/Collegio del Valore/i, { armi: ['guerra'], armature: ['media', 'scudo'] }],
    [/Armaiolo/i, { armi: [], armature: ['pesante'] }], // Artefice (wiki): Strumenti del Mestiere
    [/Fabbro da Battaglia/i, { armi: ['guerra'], armature: [] }], // Artefice: Pronto alla Battaglia
  ];
  const sottoclasse = (d, classe, re) => d.classi.some((cl) => classeDi(cl.nome)?.nome === classe && re.test(cl.sottoclasse || ''));
  // ---- Talenti e privilegi delle sottoclassi (src/dnd-privilegi.js) ----
  const PRIV = window.DndPrivilegi || { ABILITA: [], TALENTI: {}, SOTTO: {}, MANOVRE: {}, DRAGHI: {}, TERZO: null, talento: () => '', sottoclasse: () => null };
  const val = (v, x) => (typeof v === 'function' ? v(x) : v);
  // Talenti del Manuale scritti nella scheda: [{ x: voce della scheda, nome ufficiale, t: dati }]
  const talentiDi = (d) => d.capacita.filter((x) => x.tipo !== 'Tratto razziale' && x.tipo !== 'Background').map((x) => ({ x, nome: PRIV.talento(x.nome) })).filter((y) => y.nome).map((y) => ({ ...y, t: PRIV.TALENTI[y.nome] }));
  const haTal = (d, nome) => talentiDi(d).some((y) => y.nome === nome);
  const GIA = 'contato'; // il +1 di un talento era già stato scritto nei punteggi
  const sottoDiClasse = (cl) => { const k = classeDi(cl.nome)?.nome; return k ? PRIV.sottoclasse(k, cl.sottoclasse) : null; };
  // Scelte fatte in un privilegio (animale totemico, manovre, territorio…)
  const scelteDi = (d, k) => (Array.isArray(d.scelte?.[k]) ? d.scelte[k] : []).filter(Boolean);
  const haSotto = (d, classe, nome, liv) => d.classi.some((cl) => classeDi(cl.nome)?.nome === classe && n(cl.livello) >= liv && sottoDiClasse(cl)?.nome === nome);
  // Warlock: livello, dono del patto e suppliche valide (le altre non hanno effetto finché manca il prerequisito)
  function warlockDi(d) {
    const L = d.classi.filter((cl) => classeDi(cl.nome)?.nome === 'Warlock').reduce((a, cl) => a + n(cl.livello), 0);
    const o = { L, patto: L >= 3 ? scelteDi(d, 'patto')[0] || '' : '', occulta: d.incantesimi.some((x) => norm(x.nome) === 'deflagrazione occulta'), suppliche: [] };
    o.puo = (nome) => { const q = PRIV.SUPPLICHE?.[nome]; return !!q && L >= Math.max(2, n(q.l)) && (!q.patto || q.patto === o.patto) && (!q.occulta || o.occulta); };
    const voce = PRIV.PER_CLASSE?.Warlock.find((v) => v.scelta?.k === 'suppliche');
    if (voce && L >= 2) o.suppliche = scelteDi(d, 'suppliche').slice(0, voce.scelta.quante({ L: Math.min(20, L) })).filter(o.puo);
    return o;
  }
  // Elenchi di incantesimi tra cui scegliere in un privilegio
  const ELENCHI_INC = {
    mago12: () => INCANTESIMI.filter((v) => (v.livello === 1 || v.livello === 2) && v.classi.includes('Mago')),
    mago3: () => INCANTESIMI.filter((v) => v.livello === 3 && v.classi.includes('Mago')),
    trucchetti: () => INCANTESIMI.filter((v) => v.livello === 0), rituali1: () => INCANTESIMI.filter((v) => v.rituale && v.livello === 1),
    rituali: (L) => INCANTESIMI.filter((v) => v.rituale && v.livello >= 1 && v.livello <= Math.ceil(L / 2)),
  };
  // Incantesimi sempre preparati (domini, giuramenti, Circolo della Terra) e trucchetti dati dalla sottoclasse, suppliche e doni del warlock: stanno tra gli
  // incantesimi con «sempre» = da dove vengono; se il giocatore li aveva già, la voce resta sua e torna com'era quando non servono più
  function allineaSempre(d) {
    const vuole = new Map();
    for (const cl of d.classi) {
      const k = classeDi(cl.nome)?.nome, s = sottoDiClasse(cl), L = n(cl.livello);
      if (!s || L < BASE[k].sotto) continue;
      const q = s.inc || s.terre?.[scelteDi(d, 'terra')[0]] || {};
      const nomi = [...Object.entries(q).filter(([l]) => L >= Number(l)).flatMap(([, v]) => v), ...(s.trucchetti || [])];
      for (const nome of nomi) { const v = incantesimoDi(nome); if (v) vuole.set(`${k}|${norm(nome)}`, { classe: k, nome: v.nome, livello: v.livello, sempre: s.nome, conta: !!s.contaTrucchetti }); }
    }
    // modo: 'volonta' senza slot, 'una' con uno slot del patto una volta per riposo lungo, 'rituale' solo come rituale, 'famiglio' anche come rituale
    const w = warlockDi(d);
    const dona = (nome, sempre, modo) => { const v = incantesimoDi(nome); const ch = `Warlock|${norm(nome)}`; if (v && !vuole.has(ch)) vuole.set(ch, { classe: 'Warlock', nome: v.nome, livello: v.livello, sempre, conta: false, modo }); };
    if (w.patto === 'Patto della Catena') dona('Trova Famiglio', w.patto, 'famiglio');
    if (w.patto === 'Patto del Tomo') for (const x of scelteDi(d, 'tomo').slice(0, 3)) dona(x, 'Libro delle Ombre', '');
    for (const x of w.suppliche) if (PRIV.SUPPLICHE[x].inc) dona(PRIV.SUPPLICHE[x].inc, x, PRIV.SUPPLICHE[x].modo);
    if (w.suppliche.includes('Libro degli Antichi Segreti')) for (const x of [...scelteDi(d, 'rituali').slice(0, 2), ...scelteDi(d, 'trascritti')]) dona(x, 'Libro delle Ombre', 'rituale');
    if (!vuole.size && !d.incantesimi.some((x) => x.sempre)) return;
    d.incantesimi = d.incantesimi.filter((x) => {
      const ch = `${x.classe}|${norm(x.nome)}`;
      const v = vuole.get(ch);
      if (v) { if (!x.sempre) x.mio = { preparato: !!x.preparato }; x.sempre = v.sempre; x.conta = v.conta; x.preparato = true; if (v.modo) x.modo = v.modo; else delete x.modo; vuole.delete(ch); return true; }
      if (!x.sempre) return true;
      if (!x.mio) return false;
      x.preparato = x.mio.preparato; delete x.mio; delete x.sempre; delete x.conta; delete x.modo;
      return true;
    });
    for (const v of vuole.values()) d.incantesimi.push({ id: `sempre-${norm(v.classe)}-${norm(v.nome)}`.replace(/[^a-z0-9]+/g, '-'), ...v, preparato: true });
  }
  // Cosa manca per un talento ('' se il prerequisito c'è)
  function mancaTalento(nome, c) {
    const q = PRIV.TALENTI[nome]?.pre;
    if (!q) return '';
    if (q.inc) return c.incantatori.length ? '' : 'saper lanciare almeno un incantesimo';
    if (q.arm) return c.competenze.armature.has(q.arm) ? '' : `competenza nelle armature ${{ leggera: 'leggere', media: 'medie', pesante: 'pesanti' }[q.arm]}`;
    return q.car.some((s) => c.punteggio[s] >= q.min) ? '' : `${q.car.map((s) => NOMI_CAR[s]).join(' o ')} ${q.min}`;
  }

  function competenzeDi(d) {
    const armi = new Set(), armature = new Set();
    d.classi.forEach((cl, i) => {
      const k = classeDi(cl.nome)?.nome;
      const c = COMPETENZE[k];
      if (!c) return;
      const fonte = i === 0 ? c : c.multi;
      fonte.armi.forEach((x) => armi.add(x));
      fonte.armature.forEach((x) => armature.add(x));
      for (const [re, extra] of COMPETENZE_SOTTO) if (re.test(cl.sottoclasse || '')) { extra.armi.forEach((x) => armi.add(x)); extra.armature.forEach((x) => armature.add(x)); }
    });
    const r = razzaDi(d), s = sottoDi(d);
    for (const x of [...(r?.armi || []), ...(s?.armi || [])]) armi.add(x);
    for (const x of [...(r?.armature || []), ...(s?.armature || [])]) armature.add(x);
    for (const y of talentiDi(d)) {
      for (const x of { 'Corazze Leggere': ['leggera'], 'Corazze Medie': ['media', 'scudo'], 'Corazze Pesanti': ['pesante'] }[y.nome] || []) armature.add(x);
      if (y.nome === "Maestro d'Armi") for (const x of y.x.scelte || []) if (x) armi.add(x);
    }
    return { armi, armature };
  }
  // Competenza in un'arma: per categoria (semplice / da guerra) o per nome
  function competenteArma(comp, nome) {
    const a = ARMI_BASE.find((x) => norm(x[0]) === norm(nome || ''));
    if (!a) return null; // arma non del manuale: decide il giocatore
    return comp.armi.has(a[0]) || (/^semplice/.test(a[1]) && comp.armi.has('semplice')) || (/^da guerra/.test(a[1]) && comp.armi.has('guerra'));
  }
  // Slot incantesimo per livello d'incantatore (tabella dell'incantatore multiclasse) e Magia del Patto del warlock
  const SLOT = [[], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  const PATTO = (L) => (L ? { slot: L >= 17 ? 4 : L >= 11 ? 3 : L >= 2 ? 2 : 1, livello: Math.min(5, Math.ceil(L / 2)) } : null);
  const TAGLIE = ['Minuscola', 'Piccola', 'Media', 'Grande', 'Enorme'];
  const CONDIZIONI = ['Accecato', 'Afferrato', 'Affascinato', 'Assordato', 'Avvelenato', 'Incapacitato', 'Invisibile', 'Paralizzato', 'Pietrificato', 'Privo di sensi', 'Prono', 'Spaventato', 'Stordito', 'Trattenuto'];
  const CAMPI_CALCOLATI = new Set(['Specie / Razza', 'Classe', 'Livello', 'Classe Armatura', 'Velocità', 'Bonus di competenza']);

  // ---- Contenuti: incantesimi e oggetti magici dal wiki (src/dnd-contenuti.js), armi e armature del regolamento base ----
  const C = window.DND_CONTENUTI || { incantesimi: [], oggetti: [] };
  // Scelta dal catalogo dell'equipaggiamento: gruppo → oggetto → aggiungi (con costo, peso e contenuto nelle note)
  function sceltaCatalogo(p, d) {
    if (!CATALOGO_DND.length) return '';
    const id = p.id;
    const gruppo = GRUPPI_DND.includes(d.catalogoGruppo) ? d.catalogoGruppo : GRUPPI_DND[0];
    const voci = CATALOGO_DND.map((x, i) => [x, i]).filter(([x]) => x[0] === gruppo);
    const scelta = CATALOGO_DND[d.catalogoVoce]?.[0] === gruppo ? CATALOGO_DND[d.catalogoVoce] : null;
    return `<div class="sf-catalogo"><h4>Equipaggiamento dal Manuale <small class="muto">(${CATALOGO_DND.length} oggetti: attrezzatura, strumenti, dotazioni, cavalcature, merci…)</small></h4>
      <div class="pf-riga">
        <label>Gruppo <select data-dnd="catalogoGruppo" data-id="${id}" data-ridisegna-dnd>${opz(GRUPPI_DND.map((g) => [g, `${g} (${CATALOGO_DND.filter((x) => x[0] === g).length})`]), gruppo)}</select></label>
        <label class="pf-largo">Oggetto <select data-dnd="catalogoVoce" data-id="${id}" data-ridisegna-dnd><option value="">— scegli —</option>${voci.map(([x, i]) => `<option value="${i}"${scelta === x ? ' selected' : ''}>${esc(x[1])} · ${esc(x[2] || '—')}${x[3] !== '' ? ` · ${String(x[3]).replace('.', ',')} kg` : ''}</option>`).join('')}</select></label>
        <button class="btn-piccolo" data-azione="dnd-catalogo-aggiungi" data-id="${id}">Aggiungi</button>
      </div>
      ${scelta ? `<div class="muto pf-aiuto">${esc([scelta[2] && `costo ${scelta[2]}`, scelta[3] !== '' && `peso ${String(scelta[3]).replace('.', ',')} kg`, scelta[4]].filter(Boolean).join(' · '))}</div>` : ''}
    </div>`;
  }
  // Equipaggiamento del Manuale del Giocatore (src/dnd-equip.js): [gruppo, nome, costo, peso in kg, dettagli, valore in mo]
  const CATALOGO_DND = window.DND_EQUIP?.catalogo || [];
  const GRUPPI_DND = [...new Set(CATALOGO_DND.map((x) => x[0]))];
  // Lista degli incantesimi dell'Artefice (wiki Fandom, pagina «Incantesimi Artefice 5e»): quelli presenti nel catalogo
  const ARTEFICE_INC = new Set(["Dardo di Fuoco", "Fiotto Acido", "Frusta di Spine", "Guida", "Lama Verdefiamma", "Luce", "Luci Danzanti", "Mano Magica", "Messaggio", "Prestidigitazione", "Raggio di Gelo", "Resistenza", "Riparare", "Salvare i Morenti", "Spruzzo Velenoso", "Stretta Folgorante", "Allarme", "Caduta Morbida", "Camuffare Se Stesso", "Cura Ferite", "Identificare", "Individuazione del Magico", "Luminescenza", "Passo Veloce", "Purificare Cibo e Bevande", "Ritirata Rapida", "Saltare", "Santuario", "Unto", "Vita Falsata", "Aiuto", "Alterare Se Stesso", "Arma Magica", "Bocca Magica", "Caratteristica Potenziata", "Fiamma Perenne", "Ingrandire/Ridurre", "Invisibilità", "Levitazione", "Movimenti del Ragno", "Protezione dai Veleni", "Ragnatela", "Riscaldare il Metallo", "Ristorare Inferiore", "Scurovisione", "Serratura Arcana", "Sfocatura", "Trucco della Corda", "Vedere Invisibilità", "Arma Elementale", "Camminare sull'Acqua", "Creare Cibo e Acqua", "Dissolvi Magie", "Glifo di Interdizione", "Intermittenza", "Protezione dall'Energia", "Fabbricare", "Libertà di Movimento", "Occhio Arcano", "Pelle di Pietra", "Santuario Privato di Mordenkainen", "Scolpire Pietra", "Scrigno Segreto di Leomund", "Segugio Fedele di Mordenkainen", "Sfera Elastica di Otiluke", "Animare Oggetti", "Creazione", "Mano di Bigby", "Muro di Pietra", "Ristorare Superiore"]);
  const INCANTESIMI = C.incantesimi.map(([nome, livello, scuola, tempo, gittata, componenti, durata, conc, rituale, classi, wiki]) => ({ nome, livello, scuola, tempo, gittata, componenti, durata, conc, rituale, classi: [...classi.split(','), ...(ARTEFICE_INC.has(nome) ? ['Artefice'] : [])], wiki: wiki === undefined ? nome : wiki }));
  // Incantesimi senza pagina sul wiki Fandom ma con la descrizione su Dungeon e Draghi (dungeonedraghi.it, regole libere SRD):
  // indirizzo della pagina, con il nome SRD dove è diverso da quello del Manuale. Controllato sull'elenco completo del sito (307 incantesimi).
  const DUNGEONEDRAGHI = 'https://dungeonedraghi.it/compendio/incantesimi/';
  const PAGINE_DD = {
    Allarme: 'allarme', Simbolo: 'simbolo',
    'Aura Magica di Nystul': 'aura-magica-dellarcanista', 'Capanna di Leomund': 'capanna', 'Mano di Bigby': 'mano-arcana', 'Spada di Mordenkainen': 'spada-arcana',
  };
  // Pulsante "i": pagina del wiki se c'è, poi Dungeon e Draghi, altrimenti solo i dati dell'incantesimo (dal manuale)
  const infoInc = (v, nome) => {
    const dati = v ? [v.scuola, v.tempo && `tempo: ${v.tempo}`, v.gittata && `gittata: ${v.gittata}`, v.componenti && `componenti: ${v.componenti}`, v.durata && `durata: ${v.durata}`].filter(Boolean).join(' · ') : '';
    const dd = v && !v.wiki && PAGINE_DD[v.nome];
    return v?.wiki ? `<a class="btn-mini" href="${esc(WIKI + v.wiki.replace(/ /g, '_'))}" target="_blank" rel="noopener" title="${esc(dati ? dati + ' — ' : '')}Descrizione sul wiki">i</a>`
      : dd ? `<a class="btn-mini" href="${esc(DUNGEONEDRAGHI + dd + '/')}" target="_blank" rel="noopener" title="${esc(dati ? dati + ' — ' : '')}Descrizione su Dungeon e Draghi">i</a>`
        : `<span class="btn-mini dnd-info-inc" title="${esc(dati || nome)} (descrizione sul Manuale del Giocatore)">i</span>`;
  };
  const incantesimoDi = (nome) => INCANTESIMI.find((x) => norm(x.nome) === norm(nome || '')) || null;
  // Lista di incantesimi usata da una classe (Cavaliere Mistico e Mistificatore Arcano usano quella del mago)
  const terzoDi = (cl) => !!cl.terzo || /Cavaliere Mistico|Mistificatore Arcano/i.test(cl.sottoclasse || '');
  const listaDi = (cl) => { const k = classeDi(cl.nome)?.nome; return BASE[k]?.inc ? k : terzoDi(cl) ? 'Mago' : ''; };
  // Incantatori che preparano gli incantesimi ogni giorno (gli altri li conoscono)
  const PREPARANO = { Chierico: 1, Druido: 1, Mago: 1, Paladino: 0.5, Artefice: 0.5 };
  // [nome, categoria, danni, tipo di danno, proprietà]
  const ARMI_BASE = [
    ['Ascia', 'semplice da mischia', '1d6', 'taglienti', 'leggera, lancio (6/18 m)'], ['Bastone Ferrato', 'semplice da mischia', '1d6', 'contundenti', 'versatile (1d8)'],
    ['Falcetto', 'semplice da mischia', '1d4', 'taglienti', 'leggera'], ['Giavellotto', 'semplice da mischia', '1d6', 'perforanti', 'lancio (9/36 m)'],
    ['Lancia', 'semplice da mischia', '1d6', 'perforanti', 'lancio (6/18 m), versatile (1d8)'], ['Martello Leggero', 'semplice da mischia', '1d4', 'contundenti', 'leggera, lancio (6/18 m)'],
    ['Mazza', 'semplice da mischia', '1d6', 'contundenti', ''], ['Pugnale', 'semplice da mischia', '1d4', 'perforanti', 'accurata, leggera, lancio (6/18 m)'],
    ['Randello', 'semplice da mischia', '1d4', 'contundenti', 'leggera'], ['Randello Pesante', 'semplice da mischia', '1d8', 'contundenti', 'a due mani'],
    ['Arco Corto', 'semplice a distanza', '1d6', 'perforanti', 'munizioni (24/96 m), a due mani'], ['Balestra Leggera', 'semplice a distanza', '1d8', 'perforanti', 'munizioni (24/96 m), ricarica, a due mani'],
    ['Dardo', 'semplice a distanza', '1d4', 'perforanti', 'accurata, lancio (6/18 m)'], ['Fionda', 'semplice a distanza', '1d4', 'contundenti', 'munizioni (9/36 m)'],
    ['Alabarda', 'da guerra da mischia', '1d10', 'taglienti', 'pesante, portata, a due mani'], ['Ascia Bipenne', 'da guerra da mischia', '1d12', 'taglienti', 'pesante, a due mani'],
    ['Ascia da Battaglia', 'da guerra da mischia', '1d8', 'taglienti', 'versatile (1d10)'], ['Falcione', 'da guerra da mischia', '1d10', 'taglienti', 'pesante, portata, a due mani'],
    ['Frusta', 'da guerra da mischia', '1d4', 'taglienti', 'accurata, portata'], ['Lancia da Cavaliere', 'da guerra da mischia', '1d12', 'perforanti', 'portata, speciale'],
    ['Maglio', 'da guerra da mischia', '2d6', 'contundenti', 'pesante, a due mani'], ['Martello da Guerra', 'da guerra da mischia', '1d8', 'contundenti', 'versatile (1d10)'],
    ['Mazzafrusto', 'da guerra da mischia', '1d8', 'contundenti', ''], ['Morning Star', 'da guerra da mischia', '1d8', 'perforanti', ''],
    ['Picca', 'da guerra da mischia', '1d10', 'perforanti', 'pesante, portata, a due mani'], ['Piccone da Guerra', 'da guerra da mischia', '1d8', 'perforanti', ''],
    ['Scimitarra', 'da guerra da mischia', '1d6', 'taglienti', 'accurata, leggera'], ['Spada Corta', 'da guerra da mischia', '1d6', 'perforanti', 'accurata, leggera'],
    ['Spada Lunga', 'da guerra da mischia', '1d8', 'taglienti', 'versatile (1d10)'], ['Spadone', 'da guerra da mischia', '2d6', 'taglienti', 'pesante, a due mani'],
    ['Stocco', 'da guerra da mischia', '1d8', 'perforanti', 'accurata'], ['Tridente', 'da guerra da mischia', '1d6', 'perforanti', 'lancio (6/18 m), versatile (1d8)'],
    ['Arco Lungo', 'da guerra a distanza', '1d8', 'perforanti', 'munizioni (45/180 m), pesante, a due mani'], ['Balestra a Mano', 'da guerra a distanza', '1d6', 'perforanti', 'munizioni (9/36 m), leggera, ricarica'],
    ['Balestra Pesante', 'da guerra a distanza', '1d10', 'perforanti', 'munizioni (30/120 m), pesante, ricarica, a due mani'], ['Cerbottana', 'da guerra a distanza', '1', 'perforanti', 'munizioni (7,5/30 m), ricarica'],
    ['Rete', 'da guerra a distanza', '', '', 'speciale, lancio (1,5/4,5 m)'],
  ];
  // [nome, tipo, CA base, svantaggio a Furtività, Forza richiesta] (Manuale, cap. 5)
  const ARMATURE_BASE = [
    ['Imbottita', 'leggera', 11, 1], ['Cuoio', 'leggera', 11, 0], ['Cuoio Borchiato', 'leggera', 12, 0],
    ['Pelle', 'media', 12, 0], ['Giaco di Maglia', 'media', 13, 0], ['Corazza di Scaglie', 'media', 14, 1], ['Corazza di Piastre', 'media', 14, 0], ['Mezza Armatura', 'media', 15, 1],
    ['Corazza ad Anelli', 'pesante', 14, 1], ['Cotta di Maglia', 'pesante', 16, 1, 13], ['Corazza a Strisce', 'pesante', 17, 1, 15], ['Armatura Completa', 'pesante', 18, 1, 15],
    ['Scudo', 'scudo', 2, 0],
  ];
  const sfoglia = {}; // classe -> livello mostrato nell'elenco
  const filtroInc = {}; // classe -> testo cercato
  const tutteClassi = {}; // classe -> elenco con gli incantesimi di tutte le classi (Segreti Magici)

  // ---- Dati del personaggio ----
  const predefiniti = () => ({
    razza: { nome: '', sotto: '', scelte: [], inclusi: false }, background: '', classi: [],
    pf: { attuali: '', temp: '', metodo: 'media', varie: '' }, dadiUsati: {}, ispirazione: false, morte: { successi: 0, fallimenti: 0 }, indebolimento: 0,
    ts: {}, abil: {}, iniz: { varie: '' }, ca: { varie: '' }, armi: [], armature: [], capacita: [], oggetti: [], monete: { mp: '', mo: '', ma: '', mr: '' },
    slotUsati: {}, pattoUsati: 0, incantesimi: [], condizioni: [], risorseUsate: {}, effetti: [], stili: [], ira: false, scelte: {}, noteScelte: {}, portento: [], frenesia: false, forma: null, formaScelta: '',
  });
  // Nome che indica uno scudo (anche scritto a mano in una riga lasciata come armatura)
  const pareScudo = (nome) => /\b(scud[oi]|buckler|brocchier[eio])\b/i.test(String(nome || '')) && !/\bincantesimo\b/i.test(String(nome || ''));
  // Riga che diventa scudo: la CA lasciata al valore di una riga nuova (11) diventa quella dello scudo (+2)
  const faiScudo = (a) => { a.tipo = 'scudo'; a.furtivita = false; if (a.ca === '' || a.ca == null || n(a.ca) === 11) a.ca = 2; };
  function dati(p) {
    if (!p.dnd) {
      p.dnd = predefiniti();
      const r = Object.keys(RAZZE).find((k) => norm(k) === norm(p.campi?.['Specie / Razza'] || ''));
      if (r) { p.dnd.razza.nome = r; p.dnd.razza.inclusi = true; }
      const k = classeDi(p.campi?.Classe);
      if (k) p.dnd.classi.push({ id: uid(), nome: k.nome, livello: Math.max(1, parseInt(p.campi?.Livello, 10) || 1), sottoclasse: '', terzo: false });
      p.dnd.background = p.campi?.Background || '';
    }
    const d = p.dnd;
    const def = predefiniti();
    for (const key of Object.keys(def)) if (d[key] === undefined) d[key] = def[key];
    // Schede vecchie: scudi rimasti come armatura (contavano al posto dell'armatura vera). Una volta sola
    if (!d.scudiSistemati) {
      for (const a of d.armature) if (a && a.tipo !== 'scudo' && pareScudo(a.nome)) faiScudo(a);
      d.scudiSistemati = true;
    }
    // Nomi delle sottorazze come nel Manuale (le schede vecchie usavano quelli del wiki)
    if (d.razza.sotto === 'Gnomo della foresta') d.razza.sotto = 'Gnomo delle Foreste';
    if (d.razza.nome && RAZZE[d.razza.nome] && d.razza.sotto && !RAZZE[d.razza.nome].sotto?.[d.razza.sotto]) d.razza.sotto = '';
    if (d.forma && d.condizioni.includes('Privo di sensi')) d.forma = null; // da privo di sensi la Forma Selvatica finisce
    allineaSempre(d);
    return d;
  }
  const razzaDi = (d) => RAZZE[d.razza?.nome] || null;
  const sottoDi = (d) => razzaDi(d)?.sotto?.[d.razza?.sotto] || null;
  const livelloTot = (d) => d.classi.reduce((a, c) => a + n(c.livello), 0);
  const competenza = (liv) => 2 + Math.floor((Math.max(1, liv) - 1) / 4);
  const rigaClasse = (cl) => { const k = classeDi(cl.nome); return k?.righe?.[Math.min(20, n(cl.livello)) - 1] || null; };

  // ---- Vantaggi e svantaggi da condizioni, indebolimento e armatura (Manuale, appendice A e cap. 5) ----
  // att = tiri per colpire, prove = prove di caratteristica (iniziativa e abilità comprese)
  const EFF_COND = { Accecato: { att: -1 }, Avvelenato: { att: -1, prove: -1 }, Invisibile: { att: 1 }, Prono: { att: -1 }, Spaventato: { att: -1, prove: -1 }, Trattenuto: { att: -1, tsDes: -1 } };
  const FALLISCE_TS = ['Paralizzato', 'Pietrificato', 'Privo di sensi', 'Stordito']; // falliscono i TS di Forza e Destrezza
  const FERMO = ['Afferrato', 'Trattenuto', ...FALLISCE_TS]; // velocità 0
  // cond: condizioni in corso; arm: { nonCompetente, furtivita }. Restituisce (tipo, caratteristica, abilità) → { piu, meno, fallisce } con i motivi
  function modificatori(cond, indebolimento, arm) {
    return (tipo, car, abilita = '') => {
      const piu = [], meno = [], fallisce = [];
      for (const x of cond) {
        const e = EFF_COND[x] || {};
        const v = tipo === 'att' ? e.att : tipo === 'prova' ? e.prove : tipo === 'ts' && car === 'DES' ? e.tsDes : 0;
        if (v) (v > 0 ? piu : meno).push(x);
        if (tipo === 'ts' && (car === 'FOR' || car === 'DES') && FALLISCE_TS.includes(x)) fallisce.push(x);
      }
      if (indebolimento >= (tipo === 'prova' ? 1 : 3)) meno.push(`Indebolimento ${indebolimento}`);
      if (arm.nonCompetente && (car === 'FOR' || car === 'DES')) meno.push('armatura senza competenza');
      if (abilita === 'Furtività' && arm.furtivita) meno.push('armatura');
      return { piu, meno, fallisce };
    };
  }

  // Stili di combattimento (Manuale, cap. 3): quali può scegliere ogni classe
  const STILI = {
    'Armi Possenti': 'ripete gli 1 e i 2 nei danni con le armi da mischia a due mani', 'Due Armi': 'modificatore anche ai danni della seconda arma', Difesa: '+1 alla CA con un\'armatura',
    Duellare: '+2 ai danni con un\'arma da mischia in una mano e nessun\'altra arma', Protezione: 'reazione con lo scudo: svantaggio a chi attacca un alleato entro 1,5 m', Tiro: '+2 a colpire con le armi a distanza',
  };
  const STILI_CLASSE = { Guerriero: Object.keys(STILI), Paladino: ['Armi Possenti', 'Difesa', 'Duellare', 'Protezione'], Ranger: ['Due Armi', 'Difesa', 'Duellare', 'Tiro'] };
  const DANNI = window.DndDanni || { VOCI: {}, tiri: () => [], critico: (x) => x };
  // Una voce per ogni stile da scegliere: guerriero 1° (e un secondo al 10° con il Campione), paladino e ranger 2°
  function sceltaStili(d, livDi) {
    const s = [];
    if (livDi('Guerriero') >= 1) s.push('Guerriero');
    if (livDi('Guerriero') >= 10 && sottoclasse(d, 'Guerriero', /Campione/i)) s.push('Guerriero');
    if (livDi('Paladino') >= 2) s.push('Paladino');
    if (livDi('Ranger') >= 2) s.push('Ranger');
    return s;
  }
  // Dadi della Punizione Divina: 2d8 con uno slot di 1°, +1d8 per livello (massimo 5d8), +1d8 contro non morti e immondi
  const punizione = (slot, empio) => `${Math.min(5, 1 + slot) + (empio ? 1 : 0)}d8`;

  // ---- Oggetti magici (src/dnd-oggetti.js) ----
  const OGG = window.DndOggetti || { ARMI: {}, ARMATURE: {}, OGGETTI: {}, di: () => null };
  const CON_SINTONIA = new Set((C.oggetti || []).filter((o) => o[3]).flatMap((o) => [norm(o[0]), norm(OGG.di(o[0])?.nome || o[0])]));
  const NUMERICI = ['punt', 'piu', 'ca', 'caSola', 'caBase', 'ts', 'prove', 'comp', 'incAtt', 'incCd', 'abil', 'vant', 'vel', 'archi'];
  const vuoleSintonia = (o) => (o.sintonia === undefined ? CON_SINTONIA.has(norm(o.nome || '')) : !!o.sintonia);

  // ---- Parti del corpo degli oggetti indossati (figura come nella scheda PF1, immagine src/img/sagoma-slot.webp 683×1024) ----
  // In 5e non ci sono slot veri: la Guida del DM dice solo che non si indossa più di un paio di calzature, di guanti, di bracciali,
  // un'armatura, un copricapo e un mantello. La parte si ricava dal nome dell'oggetto e si può cambiare nella sua riga.
  // [chiave, nome, punto sul corpo (x, y) nell'immagine]
  const SLOT_DND = [
    ['testa', 'Testa', 340, 108], ['occhi', 'Occhi', 352, 150], ['collo', 'Collo', 340, 207], ['spalle', 'Spalle (mantello)', 425, 245],
    ['corpo', 'Corpo (veste)', 322, 350], ['armatura', 'Armatura', 365, 395], ['cintura', 'Cintura', 340, 470], ['polsi', 'Polsi', 482, 490],
    ['mani', 'Mani', 492, 522], ['anello1', 'Anello 1', 497, 545], ['anello2', 'Anello 2', 185, 545], ['scudo', 'Scudo', 215, 430], ['piedi', 'Piedi', 368, 905],
  ];
  const SLOT_NOME_DND = [
    ['anello', /^Anello\b/i], ['testa', /^(Elmo|Cappello|Copricapo|Cerchietto|Diadema|Corona|Fascetta|Fascia)\b/i], ['occhi', /^(Lenti|Occhiali)\b/i],
    ['collo', /^(Amuleto|Collana|Medaglione|Scarabeo|Fermaglio|Talismano (della Salute|della Rimarginazione|Anti-Veleno))\b/i],
    ['spalle', /^(Cappa|Mantello|Mantella|Manto|Ali del Volo)\b/i], ['corpo', /^(Tunica|Vestaglia|Veste)\b/i], ['cintura', /^(Cintura|Cinta)\b/i],
    ['polsi', /^Bracciali\b/i], ['mani', /^(Guanti|Guanto|Manopole)\b/i], ['piedi', /^(Stivali|Pantofole|Calzari|Sandali)\b/i],
  ];
  const slotAutoDnd = (o) => (SLOT_NOME_DND.find(([, re]) => re.test(String(o.nome || '').trim())) || [''])[0];
  // Per ogni parte gli oggetti nel luogo «Indossato» (armatura e scudo indossati compresi); gli anelli vanno nelle due mani in ordine
  function slotIndossatiDnd(d) {
    const L = window.Luoghi;
    const per = Object.fromEntries(SLOT_DND.map(([k]) => [k, []]));
    const anelli = [];
    for (const o of d.oggetti || []) {
      if (L && L.tipoDi(L.luogo(o, d), d).k !== 'indossato') continue;
      const s = o.slot === 'nessuno' ? '' : o.slot || slotAutoDnd(o);
      if (s === 'anello') anelli.push(o.nome || 'anello');
      else if (per[s]) per[s].push(o.nome || 'oggetto');
    }
    for (const nome of anelli) (per.anello1.length <= per.anello2.length ? per.anello1 : per.anello2).push(nome);
    for (const a of (d.armature || []).filter((x) => x.indossata)) per[a.tipo === 'scudo' ? 'scudo' : 'armatura'].push(a.nome || (a.tipo === 'scudo' ? 'scudo' : 'armatura'));
    return per;
  }
  function schemaSlotDnd(d) {
    const per = slotIndossatiDnd(d);
    const pieni = SLOT_DND.filter(([k]) => per[k].length).length;
    // Doppioni: due anelli per mano vanno bene (uno per dito), il resto no
    const doppi = SLOT_DND.filter(([k]) => per[k].length > 1 && !/^anello/.test(k));
    const riga = 40;
    const alto = 18 + SLOT_DND.length * riga;
    const S = alto / 850, OX = 150, OY = 80, LARGO = Math.round(380 * S), TESTI = LARGO + 170, LARGHEZZA = TESTI + 330;
    const px = (x) => Math.round((x - OX) * S * 10) / 10;
    const py = (y) => Math.round((y - OY) * S * 10) / 10;
    const voci = SLOT_DND.map(([k, nome, ix, iy], i) => {
      const x = px(ix), y = py(iy);
      const ly = 18 + i * riga;
      const og = per[k];
      const stato = og.length > 1 && !/^anello/.test(k) ? 'doppio' : og.length ? 'pieno' : 'vuoto';
      const testo = og.length ? og.join(', ') : '—';
      const breve = testo.length > 40 ? `${testo.slice(0, 38)}…` : testo;
      return `<g class="slot-${stato}"><title>${esc(nome)}: ${esc(testo)}</title>
        <polyline points="${x},${y} ${LARGO + 10},${y} ${TESTI - 60},${ly} ${TESTI - 8},${ly}" class="slot-linea"/>
        <circle cx="${x}" cy="${y}" r="5" class="slot-punto"/>
        <text x="${TESTI}" y="${ly - 3}" class="slot-nome">${esc(nome)}${stato === 'doppio' ? ' ⚠' : ''}</text>
        <text x="${TESTI}" y="${ly + 13}" class="slot-ogg">${esc(breve)}</text></g>`;
    }).join('');
    const sagoma = `<defs>
        <clipPath id="slot-ritaglio-dnd"><rect x="0" y="0" width="${LARGO}" height="${alto}" rx="10"/></clipPath>
        <linearGradient id="slot-sfuma-dnd" x1="0" x2="1" y1="0" y2="0"><stop offset="0.72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
      </defs>
      <g clip-path="url(#slot-ritaglio-dnd)">
        <image href="src/img/sagoma-slot.webp" x="${-OX * S}" y="${-OY * S}" width="${683 * S}" height="${1024 * S}" preserveAspectRatio="none"/>
        <rect x="0" y="0" width="${LARGO}" height="${alto}" fill="url(#slot-sfuma-dnd)"/>
      </g>
      <rect x="0.5" y="0.5" width="${LARGO - 1}" height="${alto - 1}" rx="10" class="slot-cornice"/>`;
    return `<div class="slot-box">
        <svg class="slot-schema" viewBox="0 0 ${LARGHEZZA} ${alto}" role="img" aria-label="Oggetti indossati per parte del corpo">${sagoma}${voci}</svg>
        <p class="muto pf-aiuto">${pieni} parti su ${SLOT_DND.length} occupate · contano gli oggetti nel luogo «Indossato», l'armatura e lo scudo indossati.
          ${doppi.length ? `<span class="oltre">⚠ Due oggetti sulla stessa parte: ${esc(doppi.map(([, nm]) => nm).join(', '))} — non si indossano due paia di calzature, guanti o bracciali, due copricapi, due mantelli o due armature.</span>` : ''}
          La parte si ricava dal nome dell'oggetto; per gli altri sceglila nella riga dell'oggetto.</p>
      </div>`;
  }
  // Oggetto della sezione Equipaggiamento: { nome, tipo, x: effetti (con la variante scelta), numerico, attivo, manca }
  function magicoDi(o, d) {
    const q = OGG.di(o.nome);
    if (!q) return null;
    if (q.tipo !== 'oggetto') return { nome: q.nome, tipo: q.tipo, x: q.x, numerico: false, attivo: false, manca: '' };
    const varianti = q.x.scelta?.da || null;
    const prima = varianti && Object.keys(varianti)[0];
    const variante = !varianti ? '' : varianti[o.scelta] ? o.scelta : varianti[prima].bevi ? prima : ''; // le pozioni di guarigione partono dalla normale
    const x = { ...q.x, ...(variante ? varianti[variante] : {}) };
    const numerico = [q.x, ...Object.values(varianti || {})].some((y) => NUMERICI.some((k) => y[k] !== undefined));
    const L = window.Luoghi, dove = L ? L.luogo(o, d) : 'indossato', sint = vuoleSintonia(o);
    const indossato = dove === 'indossato' || (d.luoghiExtra || []).some((y) => y.id === dove && y.tipo === 'indossato');
    const ovunque = q.x.libro || /^Pozione/.test(q.nome);
    const manca = o.conta === false ? 'non conta nei numeri' : varianti && !variante ? `scegli prima ${q.x.scelta.et.toLowerCase()}` : sint && !o.sintonizzato ? 'serve la sintonia' : q.x.acceso && !o.acceso ? `manca la spunta «${q.x.acceso}»`
      : ovunque ? '' : sint ? (L && !L.porta(o, d) ? 'non è con te' : '') : indossato ? '' : 'mettilo in «Indossato»';
    return { nome: q.nome, tipo: q.tipo, x, numerico, attivo: !manca, manca, variante };
  }
  // Arma o armatura speciale: attiva = vale il bonus magico (con la sintonia, se serve)
  function specialeDi(a, dove) {
    const x = a?.speciale ? OGG[dove][a.speciale] : null;
    return x ? { nome: a.speciale, x, attivo: !x.sint || x.sint === 'facoltativa' || !!a.sintonizzato } : null;
  }
  const magiaDi = (a, dove) => { const s = specialeDi(a, dove); return Math.max(n(a.magia), s?.attivo ? n((a.acceso && s.x.mSe) || s.x.m) : 0); };
  const nomeArma = (a) => (a.speciale ? `${a.speciale}${a.nome ? ` (${String(a.nome).toLowerCase()})` : ''}` : a.nome || '');
  // Effetti attivi da sommare; due oggetti uguali contano una volta sola (Guida del Dungeon Master, cap. 7)
  // In Forma Selvatica l'equipaggiamento è fuso nella bestia: restano solo i manuali già letti
  function magieAttive(d) {
    const voci = [], visti = new Set();
    const metti = (nome, x, variante = '') => { const k = `${nome}|${variante}`; if (!visti.has(k)) { visti.add(k); voci.push({ nome: variante ? `${nome} (${variante})` : nome, base: nome, x }); } };
    for (const o of d.oggetti) { const q = magicoDi(o, d); if (q?.attivo && q.numerico && (!d.forma || q.x.libro)) metti(q.nome, q.x, q.variante); }
    for (const a of d.forma ? [] : d.armi) { const s = specialeDi(a, 'ARMI'); if (s?.attivo && (s.x.sint !== 'facoltativa' || a.sintonizzato)) metti(s.nome, s.x); }
    for (const a of d.forma ? [] : d.armature) { const s = a.indossata ? specialeDi(a, 'ARMATURE') : null; if (s?.attivo) metti(s.nome, s.x); }
    const vant = {};
    for (const y of voci) for (const [k, se] of Object.entries(y.x.vant || {})) (vant[k] ||= []).push({ nome: y.nome, se });
    return {
      voci, vant,
      somma: (k) => voci.reduce((t, y) => t + n(y.x[k]), 0),
      chi: (k) => voci.filter((y) => y.x[k]).map((y) => y.nome),
      piu: voci.filter((y) => y.x.piu && (y.x.con || []).every((nome) => voci.some((z) => z.base === nome))),
      abil: (a) => voci.reduce((t, y) => t + n(y.x.abil?.[a]), 0),
      inc: (k, classe) => voci.reduce((t, y) => t + (!y.x.incClasse || y.x.incClasse.includes(classe) ? n(y.x[k]) : 0), 0),
    };
  }
  // Righe sotto un oggetto, un'arma o un'armatura magica: cosa fa, se è attivo, cariche, sintonia
  const spunta = (p, perc, val, testo, titolo = '') => `<label class="pf-chk"${titolo ? ` title="${esc(titolo)}"` : ''}><input type="checkbox" data-dnd="${esc(perc)}" data-id="${p.id}" ${val ? 'checked' : ''} data-ridisegna-dnd> ${esc(testo)}</label>`;
  const contaCariche = (p, lista, a, x) => {
    if (!x.car) return '';
    const b = (dd, segnoB, titolo) => `<button class="btn-mini" data-azione="dnd-cariche" data-id="${p.id}" data-lista="${lista}" data-elem="${a.id}" data-d="${dd}" title="${titolo}">${segnoB}</button>`;
    return `<span class="chip" title="${!x.ric ? 'Le cariche non tornano' : x.ric === 'tutte' ? 'Tornano col riposo lungo' : `Col riposo lungo tornano ${x.ric} cariche`}">⚡ <b>${Math.max(0, x.car - n(a.speso))}</b>/${x.car} ${b(1, '−', 'Spendi una carica')}${b(-1, '+', 'Rendi una carica')}</span>`;
  };
  const menuSpeciale = (p, lista, a, nomi) => `<label title="Arma, armatura o scudo magico della Guida del Dungeon Master: i suoi effetti entrano nei numeri">Speciale <select data-dnd="${lista}#${a.id}|speciale" data-id="${p.id}" data-ridisegna-dnd>${opz([['', '— nessuna —'], ...nomi.map((x) => [x, x])], a.speciale || '')}</select></label>`;
  function rigaSpeciale(p, lista, a, dove) {
    const s = specialeDi(a, dove);
    if (!s) return '';
    const x = s.x;
    return `<div class="pf-riga ogg-magico${s.attivo ? ' attivo' : ''}">${x.sint ? spunta(p, `${lista}#${a.id}|sintonizzato`, a.sintonizzato, 'sintonia', 'Sintonizzato (massimo 3 oggetti)') : ''}
      ${x.quando ? spunta(p, `${lista}#${a.id}|acceso`, a.acceso, `${x.quando}${x.dadi ? ` (+${x.dadi})` : ''}`, 'Spuntala quando vale: entra nei tiri') : ''}
      ${x.difesa && s.attivo ? `<label title="Quanto del bonus passa dalla spada alla CA in questo turno">alla CA <select data-dnd="${lista}#${a.id}|difesa" data-id="${p.id}" data-tipo="numero" data-ridisegna-dnd>${opz([0, 1, 2, 3].map((v) => [v, `+${v}`]), n(a.difesa))}</select></label>` : ''}${contaCariche(p, lista, a, x)}
      <small class="muto">${x.m ? `<b>+${x.m}</b> · ` : ''}${esc(x.r)}${s.attivo ? '' : ' <b class="oltre">Non attiva: serve la sintonia.</b>'}</small></div>`;
  }
  function rigaMagico(p, d, o) {
    const q = magicoDi(o, d);
    if (!q) return '';
    if (q.tipo !== 'oggetto') return `<div class="pf-riga ogg-magico"><button class="btn-piccolo" data-azione="dnd-ogg-usa" data-id="${p.id}" data-elem="${o.id}">${q.tipo === 'arma' ? '⚔ Mettila tra gli attacchi' : '🛡 Mettila tra le armature'}</button><small class="muto">${esc(q.x.r)} Qui non conta nei numeri.</small></div>`;
    const b = OGG.OGGETTI[q.nome], x = q.x;
    return `<div class="pf-riga ogg-magico${q.numerico && q.attivo ? ' attivo' : ''}">${b.scelta ? `<label>${esc(b.scelta.et)} <select data-dnd="oggetti#${o.id}|scelta" data-id="${p.id}" data-ridisegna-dnd>${opz([...(x.bevi ? [] : [['', '— scegli —']]), ...Object.keys(b.scelta.da).map((k) => [k, k])], q.variante)}</select></label>` : ''}
      ${b.acceso ? spunta(p, `oggetti#${o.id}|acceso`, o.acceso, b.acceso) : ''}${x.bevi ? `<button class="btn-piccolo" data-azione="dnd-bevi" data-id="${p.id}" data-elem="${o.id}">🧪 Bevi${x.bevi.cura ? ` (${x.bevi.cura})` : ''}</button>` : ''}${contaCariche(p, 'oggetti', o, x)}
      ${q.numerico ? spunta(p, `oggetti#${o.id}|conta`, o.conta !== false, 'conta nei numeri', 'Toglila se il bonus di questo oggetto è già scritto a mano nella scheda') : ''}
      <small class="muto">${q.numerico && q.attivo ? '✓ ' : ''}${esc(x.r)}${q.numerico && q.manca && o.conta !== false ? ` <b class="oltre">Non attivo: ${esc(q.manca)}.</b>` : ''}</small></div>`;
  }
  // Voce di un'arma o di un'armatura del manuale; indossando una nuova armatura (non scudo) si toglie quella di prima
  const armaBase = ([nome, cat, danni, tipoDanno, prop]) => ({ ...NUOVI.armi(), nome, car: /accurata/.test(prop) ? 'accurata' : /distanza/.test(cat) ? 'DES' : 'FOR', danni, tipoDanno, proprieta: prop });
  function armaturaBase(d, a) {
    if (a[1] !== 'scudo') for (const x of d.armature) if (x.tipo !== 'scudo') x.indossata = false;
    return { ...NUOVI.armature(), nome: a[0], tipo: a[1], ca: a[2], furtivita: !!a[3], ...(a[4] ? { forza: a[4] } : {}) };
  }
  // Mette tra gli attacchi o le armature un'arma o armatura speciale con i dati della sua base
  const baseSpeciale = (q) => q.x.base || (q.tipo === 'arma' ? 'Spada Lunga' : 'Cotta di Maglia');
  function aggiungiSpeciale(d, q, altro = {}) {
    const trova = (elenco) => elenco.find((x) => x[0] === baseSpeciale(q));
    if (q.tipo === 'arma') d.armi.push({ ...armaBase(trova(ARMI_BASE)), speciale: q.nome, ...altro });
    else d.armature.push({ ...armaturaBase(d, trova(ARMATURE_BASE)), speciale: q.nome, ...altro });
    return `${q.tipo === 'arma' ? '⚔' : '🛡'} <b>${esc(q.nome)}</b> tra ${q.tipo === 'arma' ? 'gli attacchi' : 'le armature'} come ${esc(baseSpeciale(q).toLowerCase())}${q.x.sint ? ' · richiede sintonia: spuntala per attivarla' : ''}. Se è di un altro tipo, aggiungi quello dal manuale e scegli «${esc(q.nome)}» nel menu Speciale`;
  }

  // ---- Forma Selvatica del druido (Manuale, cap. 3; bestie in src/dnd-bestie.js, con il bestiario del master se c'è) ----
  const MD = window.MostriDnd || null;
  const gradoDi = (g) => { const [a, b] = String(g).split('/').map(Number); return b ? a / b : a; };
  let elencoBestie = null;
  const bestie = () => {
    if (elencoBestie) return elencoBestie;
    const base = window.DND_BESTIE || [], nomi = new Set(base.map((m) => norm(m[0])));
    const altre = (window.DND_MOSTRI || []).filter((m) => /^bestia/i.test(m[3]) && m[1] !== '' && gradoDi(m[1]) <= 6 && n(m[11]) && (m[16] || m[17]) && !nomi.has(norm(m[0])));
    elencoBestie = [...base, ...altre].sort((a, b) => gradoDi(a[1]) - gradoDi(b[1]) || a[0].localeCompare(b[0], 'it'));
    return elencoBestie;
  };
  const livDruido = (d) => d.classi.filter((cl) => classeDi(cl.nome)?.nome === 'Druido').reduce((a, cl) => a + n(cl.livello), 0);
  const lunare = (d, L) => haSotto(d, 'Druido', 'Circolo della Luna', L);
  // Grado di sfida, nuoto e volo secondo il livello; il Circolo della Luna cambia solo il grado di sfida
  function limitiForma(d) {
    const L = livDruido(d);
    const gs = lunare(d, 2) ? (L >= 6 ? Math.floor(L / 3) : 1) : L >= 8 ? 1 : L >= 4 ? 0.5 : 0.25;
    return { L, gs, gsTesto: gs === 0.5 ? '1/2' : gs === 0.25 ? '1/4' : String(gs), nuoto: L >= 4, volo: L >= 8, ore: Math.floor(L / 2), elementali: lunare(d, 10) };
  }
  const eElementale = (m) => /^elementale/i.test(m[3]);
  function formePossibili(d) {
    const q = limitiForma(d);
    if (q.L < 2) return [];
    return bestie().filter((m) => (eElementale(m) ? q.elementali : gradoDi(m[1]) <= q.gs && (q.volo || !/volare/i.test(m[15])) && (q.nuoto || !/nuotare/i.test(m[15]))));
  }
  // Forma in corso: { m: scheda della bestia, mod, ts, ab: { abilità: bonus }, pfMax }
  function formaDi(d) {
    const m = d.forma?.m;
    if (!Array.isArray(m)) return null;
    const perCar = (v) => Object.fromEntries(CARS.map((s, i) => [s, n(v?.[i])]));
    const ab = Object.fromEntries([...String(m[24]?.ab || '').matchAll(/([A-ZÀ-Ý][^,+−-]*?)\s*([+-]\d+)/g)].map((x) => [x[1].trim(), Number(x[2])]));
    return { m, nome: m[0], mod: perCar(m[18]), ts: perCar(m[13]), ab, pfMax: n(m[11]), vel: parseFloat(String(m[15]).replace(',', '.')) || 0 };
  }
  // Attacchi della bestia, con gli effetti dello scontro e l'ira
  function attacchiForma(F, { E, dadiCritico, ira }) {
    const x = F.m[24] || {}, comp = n(x.b) || 2;
    const voci = (testo) => [...String(testo || '').matchAll(/([^,;()]+?)\s+([+-]\d+)\s*\(([^)]*)\)/g)].map((t) => [t[1].trim(), Number(t[2]), t[3]]);
    const lontano = voci(F.m[17]), daLontano = new Set(lontano.map((v) => v[0]));
    return [...voci(F.m[16]).filter((v) => !daLontano.has(v[0])), ...lontano].map(([nome, bonus, dettaglio], i) => {
      const mischia = !daLontano.has(nome);
      const car = bonus === F.mod.FOR + comp || bonus !== F.mod.DES + comp ? 'FOR' : 'DES';
      const v = MD?.varianti(dettaglio)[0] || { testo: dettaglio, espr: (dettaglio.match(/^\d+(?:d\d+)?(?:[+-]\d+)?/) || [''])[0] };
      const piu = E.v('danni') + (ira && mischia && car === 'FOR' ? ira : 0), dove = ['colpire', mischia ? 'mischia' : 'distanza'];
      const coda = `${piu ? segno(piu) : ''}${E.dado('danni')}`, espr = `${v.espr}${coda}`, uno = espr.match(/d(\d+)/);
      const g = x.g?.[nome];
      return { id: `forma${i}`, nome, colpo: bonus + E.v(dove), dado: E.dado(dove), comp: true, auto: true, car, mischia, dueMani: false, puoRischiare: false, rischio: false, accurata: false, patto: false, due: null,
        danni: `${v.testo}${coda ? ` ${coda}` : ''}`, espr, critico: uno ? DANNI.critico(espr) + (mischia && dadiCritico ? `+${dadiCritico}d${uno[1]}` : '') : '', effetto: g ? { ...g, n: nome, s: g.n } : null };
    });
  }
  // Scheda breve di una bestia, per scegliere
  const riassuntoBestia = (m) => `CA ${m[8]} · ${m[11]} PF · ${m[15]} · ${[m[16], m[17] && !String(m[16]).includes(m[17]) ? m[17] : ''].filter(Boolean).join(', ') || 'nessun attacco'}${m[24]?.m ? ` · ${m[24].m}` : ''}`;
  const opzForme = (d) => {
    const l = formePossibili(d), gradi = [...new Set(l.map((m) => (eElementale(m) ? 'e' : m[1])))];
    return gradi.map((g) => `<optgroup label="${g === 'e' ? 'Elementali (2 usi)' : `Grado di sfida ${g}`}">${l.filter((m) => (eElementale(m) ? 'e' : m[1]) === g).map((m) => `<option value="${esc(m[0])}"${m[0] === d.formaScelta ? ' selected' : ''}>${esc(m[0])} (CA ${m[8]}, ${m[11]} PF)</option>`).join('')}</optgroup>`).join('');
  };
  const usiForma = (c, d) => { const r = c.risorse.find((x) => x.chiave === 'forma'); return !r ? 0 : r.max ? Math.max(0, r.max - n(d.risorseUsate.forma)) : Infinity; };
  // Pulsanti per la scheda e per il combattimento
  function tastiForma(p, d, c) {
    if (livDruido(d) < 2) return '';
    const usi = usiForma(c, d), b = (azione, testo, titolo, extra = '') => `<button class="btn-piccolo${azione === 'dnd-forma-fine' ? ' attivo' : ''}" data-azione="${azione}" data-id="${p.id}" title="${esc(titolo)}" ${extra}>${testo}</button>`;
    if (!c.forma) return b('dnd-forma', `🐾 Forma Selvatica${usi === Infinity ? '' : ` (${usi}/2)`}`, `${lunare(d, 2) ? 'Azione bonus' : 'Azione'}: scegli la bestia`, usi ? '' : 'disabled');
    return `${b('dnd-forma-fine', `🐾 ${esc(c.forma.nome)}: torna te stesso`, 'Azione bonus: riprendi la tua forma e i tuoi PF')}${lunare(d, 2) ? b('dnd-forma-cura', '❤ Cura con uno slot', 'Azione bonus: 1d8 PF per livello dello slot') : ''}`;
  }
  function boxForma(p, d, c) {
    const q = limitiForma(d), F = c.forma;
    if (!F) {
      const m = formePossibili(d).find((x) => x[0] === d.formaScelta);
      return `<div class="pf-riga"><label>Bestia <select data-dnd="formaScelta" data-id="${p.id}" data-ridisegna-dnd><option value="">— scegli —</option>${opzForme(d)}</select></label>
        <button class="primario" data-azione="dnd-forma" data-id="${p.id}" data-slot="scelta" ${m && usiForma(c, d) ? '' : 'disabled'}>🐾 Trasformati</button></div>
        ${m ? `<p class="pf-mini">${esc(riassuntoBestia(m))}</p>` : ''}
        <p class="muto pf-aiuto">${lunare(d, 2) ? 'Azione bonus' : 'Azione'}, fino a ${q.ore} ${q.ore === 1 ? 'ora' : 'ore'}. Bestie che hai già visto, grado di sfida fino a ${q.gsTesto}${q.volo ? '' : q.nuoto ? ', senza velocità di volo' : ', senza velocità di volo o nuoto'}${q.elementali ? '; con due usi un elementale' : ''}.</p>`;
    }
    const x = F.m[24] || {};
    const voce = (v) => `<div class="pf-riga"><b>${esc(v.n)}</b>${(v.d || []).map((t) => { const e = (String(t).match(/^\d+d\d+(?:[+-]\d+)?/) || [])[0]; return e ? `<button class="btn-piccolo" data-azione="dnd-tira" data-id="${p.id}" data-tiro="forma:${esc(e)}:${esc(v.n)}">🎲 ${esc(t)}</button>` : `<small>${esc(t)}</small>`; }).join('')}<small class="muto">${esc([MD?.regola(v), v.uso, v.s].filter(Boolean).join(' · '))}</small></div>`;
    return `<div class="pf-riga">${tastiForma(p, d, c)} <label>PF di ${esc(F.nome.toLowerCase())} <input type="number" data-tipo="numero" class="pf-corto" min="0" data-dnd="forma|pf" data-id="${p.id}" value="${esc(c.pfAtt)}" data-ridisegna-dnd> / ${c.pfMax}</label> <small class="muto">i tuoi: ${c.pfMio.att}/${c.pfMio.max}</small></div>
      <p class="pf-mini">${esc([`Velocità ${F.m[15]}`, x.sensi, x.m && `multiattacco: ${x.m}`, F.m[14]].filter(Boolean).join(' · '))}</p>
      ${[...c.armi.map((a) => a.effetto).filter(Boolean), ...(x.t || []), ...(x.a || []), ...(x.r || [])].map(voce).join('')}
      <p class="muto pf-aiuto">Forza, Destrezza e Costituzione, PF, CA, velocità e attacchi sono della bestia; Intelligenza, Saggezza, Carisma e competenze restano i tuoi. A 0 PF torni te stesso e i danni in eccesso passano a te. ${q.L >= 18 ? 'Incantesimi Bestiali: puoi lanciare incantesimi senza componenti materiali.' : 'Non lanci incantesimi, ma mantieni la concentrazione.'} L'equipaggiamento è fuso nella forma: armature e oggetti magici non contano. Dura fino a ${q.ore} ore.</p>`;
  }

  // ---- Calcoli ----
  function calcola(p) {
    const d = dati(p);
    const E = window.EffettiScontro.somma(d.effetti, 'dnd'); // incantesimi ed effetti dello scontro in corso
    const razza = razzaDi(d);
    const sotto = sottoDi(d);
    const liv = livelloTot(d);
    const mag = magieAttive(d); // oggetti magici in uso
    const F = formaDi(d); // Forma Selvatica
    const comp = competenza(liv) + mag.somma('comp');
    const base = {}, punteggio = {}, m = {}, naturale = {}, maxCar = {};
    // Campione Primordiale (barbaro 20°): +4 a Forza e Costituzione, massimo 24
    const campioneP = d.classi.filter((cl) => classeDi(cl.nome)?.nome === 'Barbaro').reduce((a, cl) => a + n(cl.livello), 0) >= 20;
    for (const s of CARS) {
      const v = p.caratteristiche?.[s];
      base[s] = v === '' || v == null ? 10 : n(v);
      const mr = razza && !d.razza.inclusi ? n(razza.car[s]) + n(sotto?.car?.[s]) + (d.razza.scelte.includes(s) ? 1 : 0) : 0;
      punteggio[s] = Math.min(30, base[s] + mr);
      // +1 dei talenti, fino a un massimo di 20
      for (const y of talentiDi(d)) if (y.t.car && y.x.car === s && y.t.car.includes(s) && punteggio[s] < 20) punteggio[s]++;
      if (campioneP && (s === 'FOR' || s === 'COS')) punteggio[s] = Math.min(24, punteggio[s] + 4);
      // Oggetti: manuali e tomi (alzano anche il massimo), poi i +2 fino a 20, poi i punteggi fissi se più alti, infine il Martello dei Fulmini
      const piu = mag.piu.filter((y) => y.x.piu[s]);
      const libri = piu.filter((y) => y.x.libro).length;
      punteggio[s] = Math.min(30, punteggio[s] + 2 * libri);
      naturale[s] = punteggio[s]; maxCar[s] = (campioneP && (s === 'FOR' || s === 'COS') ? 24 : 20) + 2 * libri;
      for (const y of piu) if (!y.x.max) punteggio[s] = Math.max(punteggio[s], Math.min(20, punteggio[s] + y.x.piu[s]));
      for (const y of mag.voci) punteggio[s] = Math.max(punteggio[s], n(y.x.punt?.[s]));
      for (const y of piu) if (y.x.max && !y.x.libro) punteggio[s] = Math.min(y.x.max, punteggio[s] + y.x.piu[s]);
      m[s] = Math.floor((punteggio[s] - 10) / 2);
    }
    // Forma Selvatica: Forza, Destrezza e Costituzione della bestia
    const cosMia = m.COS;
    if (F) for (const s of ['FOR', 'DES', 'COS']) { m[s] = F.mod[s]; punteggio[s] = 10 + 2 * F.mod[s]; }
    const prima = classeDi(d.classi[0]?.nome);
    const livDi = (nome) => d.classi.filter((cl) => classeDi(cl.nome)?.nome === nome).reduce((a, cl) => a + n(cl.livello), 0);
    const ha = (nome) => haTal(d, nome);
    const pietra = haSotto(d, 'Mago', 'Scuola di Trasmutazione', 6) ? scelteDi(d, 'pietra')[0] : '';
    const { voci: privilegi, usabili, colpi } = privilegiDi(d, { liv, comp, m, punteggio, mag });
    const esaurimento = n(d.indebolimento);
    // Tiri salvezza: competenze della prima classe (regola del multiclasse) più quelle segnate a mano;
    // Anima Adamantina (monaco 14°): competenza in tutti; Aura di Protezione (paladino 6°): + mod. di Carisma (minimo +1)
    const animaAdamantina = livDi('Monaco') >= 14;
    const aura = livDi('Paladino') >= 6 ? Math.max(1, m.CAR) : 0;
    const ts = {};
    for (const s of CARS) {
      const auto = !!prima?.ts.includes(s) || animaAdamantina || (s === 'SAG' && livDi('Ladro') >= 15) || talentiDi(d).some((y) => y.nome === 'Resiliente' && y.x.car === s) || (s === 'COS' && pietra === 'TS Costituzione');
      const c = auto || !!d.ts[s]?.comp;
      const mio = m[s] + (c ? comp : 0); // in Forma Selvatica vale anche la competenza della bestia, se dà di più
      ts[s] = { comp: c, auto, tot: (F && F.ts[s] > F.mod[s] ? Math.max(mio, m[s] + comp, F.ts[s]) : mio) + aura + mag.somma('ts') + n(d.ts[s]?.varie) + E.v(['ts', 'ts' + s]), dado: E.dado(['ts', 'ts' + s]) };
    }
    // Abilità: competenze della razza (automatiche), segnate a mano (classe, background…), maestria (doppia);
    // Factotum del bardo dal 2° livello: metà competenza (per difetto) alle prove senza competenza;
    // Atleta Straordinario del Campione (guerriero 7°): metà competenza (per eccesso) alle prove di FOR, DES e COS senza competenza
    const factotum = livDi('Bardo') >= 2;
    const atleta = livDi('Guerriero') >= 7 && sottoclasse(d, 'Guerriero', /Campione/i);
    const daRazza = new Set([...(razza?.abil || []), ...(sotto?.abil || [])]);
    // Abilità scelte con un talento (Abile) o un privilegio della sottoclasse: 1 = competenza, 2 = competenza doppia
    const daPriv = {};
    for (const y of talentiDi(d)) if (y.nome === 'Abile') for (const a of y.x.scelte || []) if (ABIL_CAR[a]) daPriv[a] = Math.max(1, daPriv[a] || 0);
    for (const b of privilegi) for (const v of b.voci) if (v.scelta?.abil) for (const a of scelteDi(d, v.scelta.k).slice(0, v.scelta.quanteOra)) if (ABIL_CAR[a]) daPriv[a] = Math.max(v.scelta.abil, daPriv[a] || 0);
    const occulto = warlockDi(d);
    for (const x of occulto.suppliche) for (const a of PRIV.SUPPLICHE[x].abil || []) daPriv[a] = Math.max(1, daPriv[a] || 0);
    // Armatura indossata: competenza, Forza richiesta, svantaggio alla Furtività
    const competenze = competenzeDi(d);
    const arm = F ? undefined : d.armature.filter((a) => a.indossata && a.tipo !== 'scudo')[0];
    const scudiIndossati = F ? [] : d.armature.filter((a) => a.indossata && a.tipo === 'scudo');
    const nonCompetente = [arm, ...scudiIndossati].filter((a) => a && d.classi.length && !competenze.armature.has(a.tipo) && !specialeDi(a, 'ARMATURE')?.x.comp).map((a) => a.nome || a.tipo);
    const svantaggioFurtivita = [arm, ...scudiIndossati].some((a) => a?.furtivita && !specialeDi(a, 'ARMATURE')?.x.leggera && !(a.tipo === 'media' && ha('Maestro delle Armature Medie')));
    // Ira del barbaro: finisce da svenuto; con un'armatura pesante non dà benefici
    const modi = (tipo, car, abilita) => {
      const r = modificatori(condOra, esaurimento, { nonCompetente: nonCompetente.length > 0, furtivita: svantaggioFurtivita })(tipo, car, abilita);
      if (iraAttiva && car === 'FOR' && tipo !== 'att') r.piu.push('Ira');
      if (tipo === 'prova' && mag.vant[abilita]) r.piu.push(...mag.vant[abilita].map((y) => `${y.nome}${y.se ? `, ${y.se}` : ''}`));
      if (tipo === 'att' && abilita) { const a = d.armi.find((y) => y.id === abilita), s = specialeDi(a, 'ARMI'); if (s?.attivo && s.x.vantSe && a.acceso) r.piu.push(s.x.quando); }
      return r;
    };
    const stili = new Set(sceltaStili(d, livDi).map((k, i) => (STILI_CLASSE[k].includes(d.stili[i]) ? d.stili[i] : '')).filter(Boolean));
    const abil = {};
    for (const a of ABILITA) {
      const s = d.abil[a] || {};
      const razziale = daRazza.has(a);
      const molt = s.maestria || daPriv[a] === 2 ? 2 : s.comp || razziale || daPriv[a] ? 1 : 0;
      const fisico = ['FOR', 'DES', 'COS'].includes(ABIL_CAR[a]);
      const meta = !molt ? (atleta && fisico ? Math.ceil(comp / 2) : factotum ? Math.floor(comp / 2) : 0) : 0;
      abil[a] = { comp: !!s.comp || razziale || !!daPriv[a], razziale, priv: daPriv[a] || 0, maestria: !!s.maestria || daPriv[a] === 2, tot: (F && F.ab[a] !== undefined ? Math.max(m[ABIL_CAR[a]] + Math.max(1, molt) * comp, F.ab[a]) : m[ABIL_CAR[a]] + molt * comp + meta) + mag.somma('prove') + mag.abil(a) + n(s.varie) + E.v(a === 'Percezione' ? ['abilita', 'perc'] : 'abilita'), svantaggio: false };
    }
    // Punti ferita: massimo del dado al 1° livello, poi media (dado/2 + 1) o massimo per livello, + COS per livello;
    // Robustezza Nanica (+1/livello), Resilienza Draconica dello stregone (+1 per livello da stregone), talento Robusto (+2/livello)
    let pfMax = 0;
    d.classi.forEach((cl, i) => {
      const k = classeDi(cl.nome);
      const dado = k?.dado || 8;
      for (let l = 0; l < n(cl.livello); l++) pfMax += i === 0 && l === 0 ? dado : d.pf.metodo === 'massimo' ? dado : Math.floor(dado / 2) + 1;
    });
    pfMax += cosMia * liv + n(d.pf.varie);
    if (d.razza.sotto === 'Nano delle Colline') pfMax += liv;
    const draconico = sottoclasse(d, 'Stregone', /Discendenza Draconica/i);
    if (draconico) pfMax += livDi('Stregone');
    if (ha('Robusto')) pfMax += 2 * liv;
    pfMax += liv * mag.somma('pfLiv');
    pfMax = Math.max(liv ? 1 : 0, pfMax);
    if (esaurimento >= 4) pfMax = Math.floor(pfMax / 2); // indebolimento 4: PF massimi dimezzati
    let pfAtt = d.pf.attuali === '' ? pfMax : Math.min(pfMax, n(d.pf.attuali));
    // In Forma Selvatica i PF sono quelli della bestia; i propri (pfMio) tornano alla fine
    const pfMio = { max: pfMax, att: pfAtt };
    if (F) { pfMax = esaurimento >= 4 ? Math.floor(F.pfMax / 2) : F.pfMax; pfAtt = d.forma.pf === '' || d.forma.pf == null ? pfMax : Math.min(pfMax, n(d.forma.pf)); }
    // Condizioni in corso: a 0 PF è anche privo di sensi
    const condOra = [...d.condizioni.filter((x) => CONDIZIONI.includes(x)), ...(pfMax > 0 && pfAtt <= 0 && !d.condizioni.includes('Privo di sensi') ? ['Privo di sensi'] : [])];
    const inIra = !!d.ira && livDi('Barbaro') > 0 && !condOra.includes('Privo di sensi');
    const iraAttiva = inIra && arm?.tipo !== 'pesante';
    for (const a of ABILITA) { const x = modi('prova', ABIL_CAR[a], a); abil[a].motivi = x.meno; abil[a].svantaggio = x.meno.length > 0; abil[a].vantaggio = x.piu; }
    // Percezione passiva: −5 con svantaggio alle prove, +5 con un vantaggio che vale sempre
    const passiva = 10 + abil.Percezione.tot + (ha('Osservatore') ? 5 : 0) - (abil.Percezione.svantaggio ? 5 : 0) + (mag.vant.Percezione?.some((y) => !y.se) ? 5 : 0);
    // Classe armatura: armatura indossata (leggera + DES, media + DES max 2, pesante), scudo, difese senza armatura
    const scudo = scudiIndossati.reduce((a, x) => a + n(x.ca) + magiaDi(x, 'ARMATURE'), 0);
    const opzioni = [];
    if (arm) opzioni.push([n(arm.ca) + magiaDi(arm, 'ARMATURE') + (arm.tipo === 'leggera' ? m.DES : arm.tipo === 'media' ? Math.min(ha('Maestro delle Armature Medie') ? 3 : 2, m.DES) : 0), nomeArma(arm) || 'armatura']);
    else {
      opzioni.push(F ? [n(F.m[8]), `forma di ${F.nome.toLowerCase()}`] : [10 + m.DES, 'senza armatura']);
      // Multiclasse: Difesa Senza Armatura si ottiene una volta sola, dalla prima delle due classi presa
      const difesa = d.classi.map((cl) => classeDi(cl.nome)?.nome).find((k) => k === 'Barbaro' || k === 'Monaco');
      if (difesa === 'Barbaro') opzioni.push([10 + m.DES + m.COS, 'Difesa Senza Armatura (barbaro)']);
      if (difesa === 'Monaco' && !scudo) opzioni.push([10 + m.DES + m.SAG, 'Difesa Senza Armatura (monaco)']);
      if (draconico && !F) opzioni.push([13 + m.DES, 'Resilienza Draconica']);
      for (const y of mag.voci) if (y.x.caBase) opzioni.push([y.x.caBase + m.DES, y.nome]);
    }
    const migliore = opzioni.reduce((a, b) => (b[0] > a[0] ? b : a));
    const dueArmi = !F && ha('Combattente a Due Armi') && d.armi.length > 1 && d.armi.some((a) => a.seconda);
    const solo = !arm && !scudiIndossati.length; // Bracciali della Difesa
    const difesaSpada = (F ? [] : d.armi).reduce((t, a) => { const s = specialeDi(a, 'ARMI'); return t + (s?.attivo && s.x.difesa ? Math.min(n(a.difesa), magiaDi(a, 'ARMI')) : 0); }, 0);
    const caOggetti = mag.somma('ca') + (solo ? mag.somma('caSola') : 0) + difesaSpada;
    const ca = migliore[0] + scudo + caOggetti + (arm && stili.has('Difesa') ? 1 : 0) + (dueArmi ? 1 : 0) + n(d.ca.varie) + E.v('ca');
    // Iniziativa: DES, Factotum / Atleta Straordinario (è una prova di Destrezza), talento Allerta (+5)
    const iniz = m.DES + (atleta ? Math.ceil(comp / 2) : factotum ? Math.floor(comp / 2) : 0) + (ha('Allerta') ? 5 : 0) + mag.somma('prove') + n(d.iniz.varie) + E.v('iniz');
    // Velocità: razza; armatura pesante senza la Forza richiesta −3 m (non per i nani); Movimento Veloce del barbaro (5°, senza
    // armatura pesante); Movimento Senza Armatura del monaco (2°, senza armatura né scudo); indebolimento 2 (dimezzata) e 5 (0)
    let vel = F ? F.vel : n(sotto?.vel) || n(razza?.vel) || 9;
    const note = F ? [`${F.nome}: ${F.m[15]}`] : [];
    const molleggiati = mag.voci.find((y) => n(y.x.vel));
    const forzaRichiesta = arm && arm.tipo === 'pesante' && !molleggiati && !specialeDi(arm, 'ARMATURE')?.x.leggera ? n(arm.forza) || n(ARMATURE_BASE.find((x) => norm(x[0]) === norm(arm.nome || ''))?.[4]) : 0;
    if (forzaRichiesta && punteggio.FOR < forzaRichiesta && !razza?.pesante) { vel -= 3; note.push(`armatura pesante senza FOR ${forzaRichiesta}: −3 m`); }
    if (livDi('Barbaro') >= 5 && arm?.tipo !== 'pesante') { vel += 3; note.push('Movimento Veloce +3 m'); }
    const lm = livDi('Monaco');
    if (lm >= 2 && !arm && !scudo) { const extra = lm >= 18 ? 9 : lm >= 14 ? 7.5 : lm >= 10 ? 6 : lm >= 6 ? 4.5 : 3; vel += extra; note.push(`Movimento Senza Armatura +${String(extra).replace('.', ',')} m`); }
    if (ha('Mobilità')) { vel += 3; note.push('talento Mobilità +3 m'); }
    if (pietra === 'Velocità +3 m') { vel += 3; note.push('Pietra del Trasmutatore +3 m'); }
    if (molleggiati && vel < molleggiati.x.vel) { vel = molleggiati.x.vel; note.push(`${molleggiati.nome}: almeno ${vel} m`); }
    for (const y of mag.voci) if (y.x.vel === 'doppia') { vel *= 2; note.push(`${y.nome}: velocità doppia`); }
    if (esaurimento >= 5) { vel = 0; note.push('indebolimento 5: velocità 0'); } else if (esaurimento >= 2) { vel = vel / 2; note.push('indebolimento: velocità dimezzata'); }
    const fermo = condOra.filter((x) => FERMO.includes(x));
    if (fermo.length) { vel = 0; note.push(`${fermo.join(', ')}: velocità 0`); } else if (condOra.includes('Prono')) note.push('Prono: alzarsi costa metà velocità');
    // Attacchi: FOR (o DES per armi a distanza/accurate), + competenza se competente, + bonus magico.
    // Le armi del manuale sono competenti o no in base a classe e razza (si può forzare a mano)
    // Critico: 20 (19 o 18 per il Campione); in mischia dadi in più dell'arma (Critico Brutale del barbaro, Attacchi Selvaggi del mezzorco)
    const lbar = livDi('Barbaro');
    const campione = sottoclasse(d, 'Guerriero', /Campione/i);
    const critico = campione && livDi('Guerriero') >= 15 ? 18 : campione && livDi('Guerriero') >= 3 ? 19 : 20;
    const dadiCritico = (lbar >= 17 ? 3 : lbar >= 13 ? 2 : lbar >= 9 ? 1 : 0) + ((razza?.tratti || []).includes('Attacchi Selvaggi') ? 1 : 0);
    const danniIra = lbar >= 16 ? 4 : lbar >= 9 ? 3 : 2;
    const secondaInUso = d.armi.some((a) => a.seconda);
    const armi = F ? attacchiForma(F, { E, dadiCritico, ira: iraAttiva ? danniIra : 0 }) : d.armi.map((a) => {
      // Arma speciale attiva (Lingua di Fiamme, Ammazzadraghi…); con la Spada Difensiva parte del bonus va alla CA
      const sp = specialeDi(a, 'ARMI'), q = sp?.attivo ? sp.x : {};
      const magico = magiaDi(a, 'ARMI') - (q.difesa ? Math.min(n(a.difesa), magiaDi(a, 'ARMI')) : 0);
      const arco = /^arco (lungo|corto)$/.test(norm(a.nome || '')) ? mag.voci.find((y) => y.x.archi) : null; // Bracciali dell'Arciere
      const car = a.car === 'accurata' || q.accurata ? (m.DES > m.FOR ? 'DES' : 'FOR') : a.car || 'FOR';
      const prop = a.proprieta || '';
      const auto = arco || q.compSe?.some((x) => competenteArma(competenze, x)) ? true : competenteArma(competenze, a.nome);
      const mischia = !(a.car === 'DES' || /munizioni/i.test(prop) || /distanza/.test(ARMI_BASE.find((x) => norm(x[0]) === norm(a.nome || ''))?.[1] || ''));
      const dove = ['colpire', mischia ? 'mischia' : 'distanza'];
      // Arma del patto del warlock: sempre competente; con la supplica Succhiavita il Carisma ai danni (necrotici)
      const patto = !!a.patto && mischia && occulto.patto === 'Patto della Lama';
      const ok = a.compForzata === true || a.compForzata === false ? a.compForzata : patto || (auto ?? a.comp !== false);
      const succhia = patto && occulto.suppliche.includes('Succhiavita') ? Math.max(1, m.CAR) : 0;
      // Maestro d'Armi Possenti (pesanti in mischia) e Tiratore Scelto (a distanza), con competenza: −5 a colpire e +10 ai danni a scelta
      const puoRischiare = ok && (mischia ? /pesante/i.test(prop) && ha("Maestro d'Armi Possenti") : ha('Tiratore Scelto'));
      const rischio = puoRischiare && !!a.rischio;
      const colpo = (rischio ? -5 : 0) + m[car] + (ok ? comp : 0) + magico + n(a.bonus) + (!mischia && stili.has('Tiro') ? 2 : 0) + E.v(dove);
      // Danni: seconda arma senza il modificatore (se positivo) a meno dello stile Due Armi; Duellare, Ira, Punizione Divina Migliorata (paladino 11°)
      const dueMani = /due mani/i.test(prop);
      const modDanni = a.seconda && !stili.has('Due Armi') ? Math.min(0, m[car]) : m[car];
      const migliorata = mischia && livDi('Paladino') >= 11 ? '+1d8' : '';
      const b0 = (rischio ? 10 : 0) + modDanni + magico + (arco ? arco.x.archi : 0) + n(a.bonusDanni) + (iraAttiva && mischia && car === 'FOR' ? danniIra : 0) + succhia + E.v('danni');
      const duello = mischia && !dueMani && !secondaInUso && stili.has('Duellare') ? 2 : 0;
      const [, dadi, coda] = String(a.danni || '1d4').match(/^\s*((?:\d*d\d+|\d+)(?:\s*[+-]\s*(?:\d*d\d+|\d+))*)?(.*)$/);
      // Dadi dell'arma speciale (sempre, o solo con la casella spuntata) e danni fissi in più con un 20
      const extra = q.dadi && (!q.quando || a.acceso) ? `+${q.dadi}` : '';
      const fisso = n((a.acceso && q.fissoSe) || q.fisso);
      // due = impugnata a due mani (dado della proprietà versatile o arma a due mani)
      const tiro = (base, bonus, due) => {
        if (!base) return { espr: '', critico: '' };
        const pulito = base.replace(/\s/g, '');
        const arma = due && mischia && stili.has('Armi Possenti') ? pulito.replace(/d(\d+)/g, 'd$1r2') : pulito;
        const resto = `${bonus ? segno(bonus) : ''}${E.dado('danni')}${migliorata}${extra}`;
        const uno = arma.match(/d(\d+)(r2)?/); // un dado dell'arma
        return { espr: arma + resto, critico: DANNI.critico(arma + resto) + (mischia && dadiCritico && uno ? `+${dadiCritico}d${uno[1]}${uno[2] || ''}` : '') + (fisso ? `+${fisso}` : '') };
      };
      const una = tiro(dadi, b0 + duello, dueMani);
      const versatile = mischia && prop.match(/versatile\s*\((\d*d\d+)\)/i)?.[1];
      const tipo = `${coda}${q.danno || a.tipoDanno ? ' ' + (q.danno || a.tipoDanno) : ''}`;
      return { id: a.id, nome: nomeArma(a), colpo, dado: E.dado(dove), comp: ok, auto, car, mischia, dueMani, puoRischiare, rischio, accurata: a.car === 'accurata' || !!q.accurata || !mischia, danni: `${una.espr}${tipo}${migliorata ? ' (1d8 radiosi)' : ''}${extra && q.tipo ? ` (${q.dadi} ${q.tipo})` : ''}${succhia ? ` (${succhia} necrotici)` : ''}`, patto, espr: una.espr, critico: una.critico,
        due: versatile ? tiro(versatile, b0, true) : null };
    });
    // Incantesimi: CD e attacco per classe; slot dalla tabella dell'incantatore multiclasse
    let livInc = 0;
    const incantatori = [];
    const soloUno = d.classi.filter((cl) => { const k = classeDi(cl.nome); return k?.tipo && k.tipo !== 'patto' || terzoDi(cl); }).length === 1;
    for (const cl of d.classi) {
      const k = classeDi(cl.nome);
      const L = n(cl.livello);
      if (!k) continue;
      if (k.tipo === 'pieno') livInc += L;
      else if (k.tipo === 'mezzo') livInc += soloUno ? (L >= 2 ? Math.ceil(L / 2) : 0) : Math.floor(L / 2);
      else if (k.tipo === 'mezzo-su') livInc += Math.ceil(L / 2);
      else if (terzoDi(cl)) livInc += soloUno ? (L >= 3 ? Math.ceil(L / 3) : 0) : Math.floor(L / 3);
      const car = k.inc || (terzoDi(cl) ? 'INT' : '');
      if (car) {
        // Quanti incantesimi preparare (mod. + livello, o metà livello per paladino e artefice) o quanti se ne conoscono (tabella di classe)
        const riga = rigaClasse(cl) || [];
        const col = (re) => { const i = (k.colonne || []).findIndex((x) => re.test(x)); return i >= 0 ? n(String(riga[i]).replace(/[^\d]/g, '')) : null; };
        // paladino: metà livello per difetto; artefice: metà livello per eccesso
        const prep = PREPARANO[k.nome] ? Math.max(1, m[car] + Math.floor(L * PREPARANO[k.nome])) : null;
        const st = sottoDiClasse(cl);
        // Cavaliere Mistico e Mistificatore Arcano hanno la loro tabella; Circolo della Terra un trucchetto in più, Collegio della Sapienza due incantesimi
        const terzo = !k.inc && PRIV.TERZO && L >= 3 ? { trucchetti: PRIV.TERZO.trucchetti[k.nome]?.[L >= 10 ? 1 : 0] ?? null, conosciuti: PRIV.TERZO.conosciuti[Math.min(20, L) - 3] } : null;
        const trucchetti = terzo ? terzo.trucchetti : col(/Trucchetti/i);
        const conosciuti = prep ? null : terzo ? terzo.conosciuti : col(/Incantesimi Conosciuti/i);
        const sapienza = haSotto(d, 'Bardo', 'Collegio della Sapienza', 6) && k.nome === 'Bardo';
        incantatori.push({ classe: k.nome, idClasse: cl.id, lista: listaDi(cl), car, cd: 8 + comp + m[car] + mag.inc('incCd', k.nome), attacco: comp + m[car] + mag.inc('incAtt', k.nome) + E.v('colpire'), dado: E.dado('colpire'), prep,
          trucchetti: trucchetti == null ? null : trucchetti + (st && L >= k.sotto ? n(st.trucchettiExtra) : 0), conosciuti: conosciuti == null ? null : conosciuti + (sapienza ? 2 : 0),
          ampliati: st?.ampliati ? { nomi: Object.values(st.ampliati).flat(), da: st.nome } : null, segreti: k.nome === 'Bardo' && (L >= 10 || sapienza) });
      }
    }
    const slot = SLOT[Math.min(20, livInc)] || [];
    const lw = d.classi.find((cl) => classeDi(cl.nome)?.nome === 'Warlock');
    const patto = lw ? PATTO(n(lw.livello)) : null;
    // Dadi vita per tipo
    const dadi = {};
    for (const cl of d.classi) { const k = classeDi(cl.nome); if (k) dadi[k.dado] = (dadi[k.dado] || 0) + n(cl.livello); }
    // Privilegi e talenti che cambiano danni e cure degli incantesimi (usati da tiriInc)
    const lch = livDi('Chierico');
    const draco = PRIV.DRAGHI[scelteDi(d, 'antenato')[0]]?.r;
    const magia = {
      vita: haSotto(d, 'Chierico', 'Dominio della Vita', 1), suprema: haSotto(d, 'Chierico', 'Dominio della Vita', 17),
      potenti: lch >= 8 && (haSotto(d, 'Chierico', 'Dominio della Conoscenza', 8) || haSotto(d, 'Chierico', 'Dominio della Luce', 8)) ? Math.max(0, m.SAG) : 0,
      trucchettoPotente: haSotto(d, 'Mago', 'Scuola di Invocazione', 6), invocazione: haSotto(d, 'Mago', 'Scuola di Invocazione', 10) ? Math.max(0, m.INT) : 0,
      affinita: draco && haSotto(d, 'Stregone', 'Discendenza Draconica', 6) ? { tipo: draco, v: Math.max(0, m.CAR) } : null,
      adepto: talentiDi(d).filter((y) => y.nome === 'Adepto Elementale').map((y) => y.x.scelte?.[0]).filter(Boolean),
    };
    const berserker = haSotto(d, 'Barbaro', 'Cammino del Berserker', 3);
    const iraResiste = haSotto(d, 'Barbaro', 'Cammino del Combattente Totemico', 3) && scelteDi(d, 'totem3')[0] === 'Orso' ? 'dimezza tutti i danni tranne quelli psichici' : 'dimezza i danni contundenti, perforanti e taglienti';
    return { forma: F, pfMio, mag, naturale, maxCar, privilegi, usabili, colpi, magia, occulto, berserker, iraResiste, tenace: ha('Tenace') ? Math.max(2, 2 * m.COS) : 0, concVantaggio: ha('Incantatore da Guerra'),
      E, modi, condOra, base, punteggio, m, liv, comp, ts, abil, passiva, pfMax, pfAtt, ca, caFonte: migliore[1] + (dueArmi ? ', Combattente a Due Armi' : '') + (caOggetti ? `, ${[...mag.chi('ca'), ...(solo ? mag.chi('caSola') : []), ...(difesaSpada ? ['Spada Difensiva'] : [])].join(', ')} +${caOggetti}` : ''), iniz, vel, noteVel: note, armi, incantatori, slot, patto, dadi, factotum, atleta,
      competenze, nonCompetente, aura, animaAdamantina, stili, scelteStili: sceltaStili(d, livDi), critico, dadiCritico, inIra, iraAttiva, danniIra,
      furtivo: livDi('Ladro') ? `${Math.ceil(livDi('Ladro') / 2)}d6` : '', punizione: livDi('Paladino') >= 2, risorse: [...risorseDi(d, m, livDi, comp), ...risorsePriv(d, privilegi)] };
  }
  // Privilegi delle sottoclassi e talenti con i valori di questo personaggio:
  // voci = [{ cl, classe, nome, voci }], usabili = { chiave: cosa fa il pulsante «Usa» }, colpi = danni in più una volta per turno
  function privilegiDi(d, { liv, comp, m, punteggio, mag }) {
    const voci = [], usabili = {}, colpi = [];
    const livB = d.classi.filter((cl) => classeDi(cl.nome)?.nome === 'Bardo').reduce((a, cl) => a + n(cl.livello), 0);
    const base = { liv, comp, m, p: punteggio, cd: (s) => 8 + comp + m[s], ispirazione: `1d${livB >= 15 ? 12 : livB >= 10 ? 10 : livB >= 5 ? 8 : 6}` };
    const cdManovre = 8 + comp + Math.max(m.FOR, m.DES);
    const manovra = (nome) => { const q = PRIV.MANOVRE[nome]; if (q) usabili[`manovra:${nome}`] = { nome, r: q.r, manovra: true, piu: q.mod ? m[q.mod] : 0, et: `${q.et}${q.ts ? ` · CD ${cdManovre}` : ''}` }; return `manovra:${nome}`; };
    for (const cl of d.classi) {
      const k = classeDi(cl.nome), s = sottoDiClasse(cl), L = n(cl.livello);
      const diClasse = PRIV.PER_CLASSE?.[k?.nome];
      if (!k || (!s && !diClasse)) continue;
      const carInc = k.inc || (terzoDi(cl) ? 'INT' : 'SAG');
      const w = k.nome === 'Warlock' ? warlockDi(d) : null;
      const x = { ...base, L: Math.min(20, L), cdInc: 8 + comp + m[carInc] + mag.inc('incCd', k.nome), patto: w?.patto || '', suppliche: w?.suppliche || [], scelte: (y) => scelteDi(d, y) };
      const elenca = (priv) => priv.filter((v) => L >= v.l && (!v.se || v.se(x))).map((v) => {
        const o = { l: v.l, nome: v.n, testo: val(v.r, x), azioni: [], ris: null, scelta: null, portento: val(v.portento, x) || 0, tiri: v.tiri || '', nota: v.nota || '', fonte: !!v.fonte };
        if (v.ris) o.ris = { chiave: v.ris.k, nome: v.ris.nome || v.n, max: val(v.ris.max, x), riposo: v.ris.riposo, nota: val(v.ris.nota, x) || '', numero: !!v.ris.numero };
        const usa = v.usa || (v.ris && !v.ris.muto ? [v.ris.k, 1] : null);
        if (usa || v.dadi || v.cura || v.temp) {
          const chiave = `${k.nome}:${v.n}`;
          usabili[chiave] = { nome: v.n, r: o.testo, usa, dadi: val(v.dadi, x) || '', et: v.et || '', cura: val(v.cura, x) || 0, temp: val(v.temp, x) || 0, seMeta: !!v.seMeta, slotPatto: !!v.slotPatto };
          o.azioni.push(chiave);
        }
        if (v.colpo) colpi.push({ k: v.colpo.k, nome: v.n, dadi: val(v.colpo.dadi, x), tipo: v.colpo.tipo });
        if (v.scelta) {
          const quante = val(v.scelta.quante, x);
          const nomi = ELENCHI_INC[v.scelta.da] ? ELENCHI_INC[v.scelta.da](x.L).map((y) => y.nome).sort((a, b) => a.localeCompare(b, 'it')) : v.scelta.da;
          const da = Array.isArray(nomi) ? Object.fromEntries(nomi.map((y) => [y, {}])) : nomi;
          o.scelta = { ...v.scelta, quanteOra: quante, da, L, opzioni: Object.entries(da).filter(([nome, y]) => (da === PRIV.SUPPLICHE ? w.puo(nome) : L >= n(y.l))).map(([y]) => y) };
          o.prese = scelteDi(d, v.scelta.k).slice(0, quante).filter((y) => o.scelta.opzioni.includes(y)).map((nome) => {
            const y = da[nome];
            if (y.colpo) colpi.push({ k: y.colpo.k, nome, dadi: val(y.colpo.dadi, x), tipo: y.colpo.tipo });
            let chiave = '';
            if (da === PRIV.MANOVRE) chiave = manovra(nome);
            else if (da === PRIV.METAMAGIA) { chiave = `metamagia:${nome}`; usabili[chiave] = { nome, r: val(y.r, x), usa: y.usa, dadi: '', et: '', livelli: !!y.livelli, metamagia: true }; }
            else if (y.usa) { chiave = `${k.nome}:${nome}`; usabili[chiave] = { nome, r: y.r, usa: y.usa, dadi: y.dadi || '', et: `${y.et || ''}${y.et ? ` · CD ${8 + comp + m.SAG}` : ''}` }; }
            return { nome, testo: val(y.r, x) || '', chiave, ris: y.modo === 'una' ? { chiave: `supplica-${norm(nome)}`, nome, max: 1, riposo: 'lungo', nota: y.inc.toLowerCase() } : null };
          });
        }
        return o;
      });
      if (diClasse) voci.push({ cl: cl.id, classe: k.nome, nome: k.nome, base: true, voci: elenca(diClasse) });
      if (s) voci.push({ cl: cl.id, classe: k.nome, nome: s.nome, voci: elenca(s.priv) });
    }
    for (const y of talentiDi(d)) {
      if (y.nome === 'Adepto Marziale') for (const nome of (y.x.scelte || []).slice(0, 2)) manovra(nome);
      else if (y.t.ris) usabili[`talento:${y.nome}`] = { nome: y.nome, r: val(y.t.r, base), usa: [`talento-${norm(y.nome)}`, 1], dadi: y.t.ris.dadi || '', et: y.t.ris.et || '' };
    }
    return { voci, usabili, colpi };
  }
  // Risorse date da sottoclassi e talenti
  function risorsePriv(d, privilegi) {
    const r = privilegi.flatMap((b) => b.voci.flatMap((v) => [v.ris, ...(v.prese || []).map((y) => y.ris)]).filter(Boolean));
    for (const y of talentiDi(d)) { const q = y.t.ris, chiave = `talento-${norm(y.nome)}`; if (q && !r.some((z) => z.chiave === chiave)) r.push({ chiave, nome: q.nome, max: q.max, riposo: q.riposo, nota: q.nota || '' }); }
    return r;
  }
  // Risorse di classe da segnare (Manuale, cap. 3): usi, dado o riserva; si recuperano con un riposo breve o lungo
  function risorseDi(d, m, livDi, comp) {
    const r = [];
    const add = (chiave, nome, max, riposo, nota = '') => { if (max) r.push({ chiave, nome, max, riposo, nota }); };
    const lb = livDi('Barbaro');
    if (lb >= 20) r.push({ chiave: 'ira', nome: 'Ira', max: 0, riposo: '', nota: "ire illimitate · danni dell'ira +4" });
    else if (lb) add('ira', 'Ira', lb >= 17 ? 6 : lb >= 12 ? 5 : lb >= 6 ? 4 : lb >= 3 ? 3 : 2, 'lungo', `danni dell'ira ${lb >= 16 ? '+4' : lb >= 9 ? '+3' : '+2'}`);
    const lbd = livDi('Bardo');
    if (lbd) add('ispirazione', 'Ispirazione Bardica', Math.max(1, m.CAR), lbd >= 5 ? 'breve' : 'lungo', `dado d${lbd >= 15 ? 12 : lbd >= 10 ? 10 : lbd >= 5 ? 8 : 6}${lbd >= 2 ? ` · Canto di Riposo d${lbd >= 17 ? 12 : lbd >= 13 ? 10 : lbd >= 9 ? 8 : 6}` : ''}`);
    const lc = livDi('Chierico');
    // Multiclasse chierico + paladino: una sola riserva di Incanalare Divinità (gli usi del chierico), con gli effetti di tutte e due
    const lpI = livDi('Paladino');
    if (lc >= 2) add('incanalare-chierico', 'Incanalare Divinità', lc >= 18 ? 3 : lc >= 6 ? 2 : 1, 'breve', [lc >= 5 ? `Distruggere Non Morti GS ${lc >= 17 ? 4 : lc >= 14 ? 3 : lc >= 11 ? 2 : lc >= 8 ? 1 : '1/2'}` : '', lpI >= 3 ? 'vale anche per gli effetti del paladino (stessi usi, non si sommano)' : ''].filter(Boolean).join(' · '));
    if (lc >= 10) add('intervento', 'Intervento Divino', 1, 'lungo', lc >= 20 ? 'riesce sempre' : `riesce con d100 ≤ ${lc}; se riesce, 7 giorni di attesa`);
    const ld = livDi('Druido');
    if (ld >= 20) r.push({ chiave: 'forma', nome: 'Forma Selvatica', max: 0, riposo: '', nota: 'usi illimitati (Arcidruido)' });
    const qf = limitiForma(d);
    if (ld >= 2 && ld < 20) add('forma', 'Forma Selvatica', 2, 'breve', `GS massimo ${qf.gsTesto}${ld >= 8 ? ', volo' : ld >= 4 ? ', nuoto' : ''}`);
    const lg = livDi('Guerriero');
    if (lg) add('recuperare', 'Recuperare Energie', 1, 'breve', `1d10 + ${lg} PF`);
    if (lg >= 2) add('impetuosa', 'Azione Impetuosa', lg >= 17 ? 2 : 1, 'breve');
    if (lg >= 9) add('indomito', 'Indomito', lg >= 17 ? 3 : lg >= 13 ? 2 : 1, 'lungo');
    const lm = livDi('Monaco');
    if (lm >= 2) add('ki', 'Punti Ki', lm, 'breve', `arti marziali ${lm >= 17 ? '1d10' : lm >= 11 ? '1d8' : lm >= 5 ? '1d6' : '1d4'} · CD ki ${8 + comp + m.SAG}`);
    const lp = livDi('Paladino');
    if (lp) { add('mani', 'Imposizione delle Mani', 5 * lp, 'lungo', 'riserva di PF'); add('divino', 'Percezione del Divino', 1 + Math.max(0, m.CAR), 'lungo'); }
    if (lp >= 3 && lc < 2) add('incanalare-paladino', 'Incanalare Divinità', 1, 'breve');
    const ls = livDi('Stregone');
    if (ls >= 2) add('stregoneria', 'Punti Stregoneria', ls, 'lungo');
    const lw = livDi('Warlock');
    for (const [L, liv] of [[11, 6], [13, 7], [15, 8], [17, 9]]) if (lw >= L) add(`arcanum${liv}`, `Arcanum Mistico (${liv}°)`, 1, 'lungo');
    const lmg = livDi('Mago');
    if (lmg) add('recupero', 'Recupero Arcano', 1, 'lungo', `slot per un totale di ${Math.ceil(lmg / 2)} livell${Math.ceil(lmg / 2) === 1 ? 'o' : 'i'} (nessuno di 6° o più)`);
    const ll = livDi('Ladro');
    if (ll) r.push({ chiave: 'furtivo', nome: 'Attacco Furtivo', max: 0, riposo: '', nota: `${Math.ceil(ll / 2)}d6 una volta per turno` });
    return r;
  }
  function mappa(c) {
    const o = { liv: String(c.liv), comp: segno(c.comp), ca: String(c.ca), iniz: segno(c.iniz), pfmax: String(c.pfMax), passiva: String(c.passiva) };
    for (const s of CARS) { o['mod:' + s] = segno(c.m[s]); o['eff:' + s] = c.forma && ['FOR', 'DES', 'COS'].includes(s) ? '🐾' : c.punteggio[s] !== c.base[s] ? `→ ${c.punteggio[s]}` : ''; o['ts:' + s] = segno(c.ts[s].tot) + c.ts[s].dado; }
    for (const [k, v] of Object.entries(c.abil)) o['abil:' + k] = segno(v.tot);
    for (const a of c.armi) { o[`arma:${a.id}:colpo`] = segno(a.colpo) + a.dado; o[`arma:${a.id}:danni`] = a.danni; o[`arma:${a.id}:due`] = a.due?.espr || ''; }
    return o;
  }
  function aggiorna(p) {
    const v = mappa(calcola(p));
    document.querySelectorAll('[data-dndcalc]').forEach((el) => { if (el.dataset.dndcalc in v) el.textContent = v[el.dataset.dndcalc]; });
  }
  function trova(radice, percorso) {
    const parti = percorso.split('|');
    let o = radice;
    for (let i = 0; i < parti.length - 1; i++) {
      const [k, id] = parti[i].split('#');
      o = id ? (o[k] || []).find((x) => x.id === id) : (o[k] = o[k] ?? {});
      if (!o) return null;
    }
    return [o, parti[parti.length - 1]];
  }
  const valoreDa = (el) => (el.type === 'checkbox' ? el.checked : el.dataset.tipo === 'numero' ? (el.value === '' ? '' : Number(el.value)) : el.value);

  // ---- Vista della scheda ----
  const chiuse = new Set();
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el.classList?.contains('dnd-sez')) { if (el.open) chiuse.delete(el.dataset.sez); else chiuse.add(el.dataset.sez); }
  }, true);
  let salita = null;

  // Cosa cambiano condizioni, indebolimento e armatura: già nei tiri
  function riassuntoModi(c) {
    const m = (tipo, car) => c.modi(tipo, car);
    const voci = [];
    const agg = (nome, x) => { if (x.piu.length) voci.push(`vantaggio ${nome} (${x.piu.join(', ')})`); if (x.meno.length) voci.push(`svantaggio ${nome} (${x.meno.join(', ')})`); };
    agg('a colpire', m('att', 'INT')); agg('alle prove', m('prova', 'INT')); agg('a tutti i TS', m('ts', 'INT'));
    if (c.iraAttiva) voci.push(`Ira: +${c.danniIra} ai danni in mischia con la Forza, vantaggio a prove e TS di Forza`);
    const des = m('ts', 'DES');
    if (des.meno.includes('Trattenuto')) voci.push('svantaggio ai TS di Destrezza (Trattenuto)');
    if (des.meno.includes('armatura senza competenza')) voci.push('svantaggio a colpire, prove e TS di Forza e Destrezza (armatura senza competenza)');
    if (des.fallisce.length) voci.push(`fallisce i TS di Forza e Destrezza (${des.fallisce.join(', ')})`);
    const male = voci.some((x) => /svantaggio|fallisce/.test(x));
    return voci.length ? `<div class="${male ? 'oltre' : 'muto'} pf-mini">Già contato nei tiri: ${esc(voci.join(' · '))}.${male ? ' <span class="muto">Maiusc annulla uno svantaggio che non vale in quel momento.</span>' : ''}</div>` : '';
  }
  function vistaScheda(p) {
    const d = dati(p);
    const c = calcola(p);
    const v = mappa(c);
    const id = p.id;
    const k = (chiave) => `<span data-dndcalc="${esc(chiave)}">${esc(v[chiave] ?? '')}</span>`;
    const campo = (perc, val, extra = '') => `<input data-dnd="${esc(perc)}" data-id="${id}" value="${esc(val ?? '')}" ${extra}>`;
    const num = (perc, val, extra = '') => campo(perc, val, `type="number" data-tipo="numero" ${extra}`);
    const chk = (perc, val, extra = '') => `<input type="checkbox" data-dnd="${esc(perc)}" data-id="${id}" ${val ? 'checked' : ''} ${extra}>`;
    const sel = (perc, lista, val, extra = '') => `<select data-dnd="${esc(perc)}" data-id="${id}" ${extra}>${opz(lista, val)}</select>`;
    const togli = (lista, elem) => `<button class="btn-x" data-azione="dnd-rimuovi" data-id="${id}" data-lista="${esc(lista)}" data-elem="${esc(elem)}" title="Rimuovi">×</button>`;
    const aggiungi = (lista, testo) => `<button class="btn-piccolo" data-azione="dnd-aggiungi" data-id="${id}" data-lista="${lista}">+ ${testo}</button>`;
    const dado = (tiro, titolo) => `<button class="btn-dado" data-azione="dnd-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)} (Maiusc = vantaggio, Ctrl = svantaggio)">🎲</button>`;
    const sezione = (chiave, titolo, corpo, extra = '') => `<details class="pannello pf-sez dnd-sez" data-sez="${chiave}" ${window.SchedaParti.sezione(chiave)} ${chiuse.has(chiave) ? '' : 'open'}><summary><h3>${titolo}</h3>${extra}</summary>${corpo}</details>`;
    const wiki = (pagina, testo = '📖 wiki') => (pagina ? `<a class="btn-piccolo" href="${esc(WIKI + pagina.replace(/ /g, '_'))}" target="_blank" rel="noopener" title="Apri la pagina sul wiki">${testo}</a>` : '');
    const razza = razzaDi(d);
    const sotto = sottoDi(d);

    // Razza e background
    const sceltaCar = razza?.scelta ? `<div class="pf-riga"><span class="muto">+1 a ${razza.scelta} caratteristiche a scelta:</span> ${CARS.filter((s) => !n(razza.car[s])).map((s) => `<label class="pf-chk"><input type="checkbox" data-azione="dnd-scelta-car" data-id="${id}" data-car="${s}" ${d.razza.scelte.includes(s) ? 'checked' : ''}> ${s}</label>`).join('')} <span class="muto">${d.razza.scelte.length}/${razza.scelta}</span></div>` : '';
    const corpoRazza = `<div class="pf-riga">
        <label>Razza ${sel('razza|nome', [['', '— scegli —'], ...Object.keys(RAZZE).map((x) => [x, x])], d.razza.nome, 'data-ridisegna-dnd')}</label>
        ${razza && Object.keys(razza.sotto).length ? `<label>${esc(razza.etichettaSotto || 'Sottorazza')} ${sel('razza|sotto', [['', '— scegli —'], ...Object.keys(razza.sotto).map((x) => [x, x])], d.razza.sotto, 'data-ridisegna-dnd')}</label>` : ''}
        ${razza ? wiki(d.razza.nome) : ''}
        <label>Background ${sel('background', [['', '— scegli —'], ...Object.keys(BACKGROUND).map((x) => [x, x]), ...(d.background && !BACKGROUND[d.background] ? [[d.background, d.background]] : []), ['…', 'Altro (scrivi tu)']], d.background, 'data-ridisegna-dnd')}</label>
        ${d.bgLibero || (d.background && !BACKGROUND[d.background]) ? `<label>Nome del background ${campo('background', d.background, 'class="pf-largo" placeholder="es. Cacciatore di Taglie" data-ridisegna-dnd')}</label>` : ''}
        ${d.background === 'Accolito' ? wiki('Personalità e Background') : ''}
      </div>${sceltaCar}
      ${BACKGROUND[d.background] ? (() => { const b = BACKGROUND[d.background]; return `<div class="fede-righe"><div><span class="muto">Competenze</span> ${esc(b.abil.join(', '))}${b.strumenti ? ` · <span class="muto">Strumenti</span> ${esc(b.strumenti)}` : ''}${b.lingue ? ` · <span class="muto">Linguaggi</span> ${b.lingue === 1 ? 'uno' : 'due'} a scelta` : ''}</div>
        <div><span class="muto">Privilegio</span> ${esc(b.privilegio)}</div></div>`; })() : ''}
      ${razza ? `<div class="fede-righe"><div><span class="muto">Aumenti</span> ${esc(Object.entries({ ...razza.car }).map(([s, x]) => `${NOMI_CAR[s]} +${x}`).concat(Object.entries(sotto?.car || {}).map(([s, x]) => `${NOMI_CAR[s]} +${x} (sottorazza)`)).join(', ') || '—')}
        · <span class="muto">Taglia</span> ${esc(razza.taglia)} · <span class="muto">Velocità</span> ${String(c.vel).replace('.', ',')} m</div>
        <div><span class="muto">Tratti</span> ${esc([...razza.tratti, ...(sotto?.tratti || [])].join(', ') || '—')}</div>
        ${[...(razza.abil || []), ...(sotto?.abil || [])].length ? `<div><span class="muto">Competenza</span> ${esc([...(razza.abil || []), ...(sotto?.abil || [])].join(', '))} <small class="muto">(automatica)</small></div>` : ''}
        ${razza.abilScelta ? `<div class="muto">Competenza in ${razza.abilScelta === 1 ? "un'abilità" : `${razza.abilScelta} abilità`} a scelta: spuntala tra le abilità.</div>` : ''}
        ${razza.talento ? '<div class="muto">Un talento a scelta al 1° livello: sceglilo in «Privilegi, talenti e capacità».</div>' : ''}</div>` : ''}
      <label class="pf-chk pf-mini">${chk('razza|inclusi', d.razza.inclusi, 'data-ridisegna-dnd')} I punteggi inseriti comprendono già gli aumenti della razza</label>`;

    // Classi
    const classi = d.classi.map((cl) => {
      const kk = classeDi(cl.nome);
      return `<div class="pf-riga">
        ${sel(`classi#${cl.id}|nome`, [['', '— classe —'], ...Object.keys(BASE).map((x) => [x, x])], kk?.nome || cl.nome, 'data-ridisegna-dnd')}
        ${window.MODALITA_GIOCATORE && !window.gdr ? `<span class="pf-liv-fisso" title="Nella scheda del giocatore i livelli si prendono uno alla volta con «⬆ Sali di livello»">Livello <b>${Number(cl.livello) || 1}</b></span>`
          : `<label>Livello ${num(`classi#${cl.id}|livello`, cl.livello, 'min="1" max="20" class="pf-corto" data-ridisegna-dnd')}</label>`}
        <label>Sottoclasse ${campo(`classi#${cl.id}|sottoclasse`, cl.sottoclasse, `placeholder="${kk ? `dal ${kk.sotto}° livello` : ''}" list="dnd-sotto-${esc(kk?.nome || '')}" data-ridisegna-dnd`)}</label>
        ${kk?.sottoclassi ? `<datalist id="dnd-sotto-${esc(kk.nome)}">${kk.sottoclassi.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}
        ${kk && !kk.inc && !/Cavaliere Mistico|Mistificatore Arcano/i.test(cl.sottoclasse || '') ? `<label class="pf-chk" title="Cavaliere Mistico o Mistificatore Arcano: incantatore a un terzo (INT)">${chk(`classi#${cl.id}|terzo`, cl.terzo, 'data-ridisegna-dnd')} incantatore (⅓)</label>` : ''}
        ${kk ? `<span class="muto">d${kk.dado}</span>${wiki(kk.nome)}` : ''}${togli('classi', cl.id)}</div>`;
    }).join('');
    const kp = classeDi(d.classi[0]?.nome);
    const compClassi = kp ? `<div class="fede-righe"><div><span class="muto">Competenze (${esc(kp.nome)})</span> armature: ${esc(kp.armature || '—')} · armi: ${esc(kp.armi || '—')}${kp.attrezzi && kp.attrezzi !== 'Nessuno' ? ` · strumenti: ${esc(kp.attrezzi)}` : ''} · tiri salvezza: ${esc((kp.ts || []).map((x) => NOMI_CAR[x]).join(', '))}</div>${d.classi.length > 1 ? '<div class="muto">Le classi prese in multiclasse danno solo alcune competenze (Manuale, cap. 6): la scheda le conta da sola.</div>' : ''}</div>` : '';
    const corpoClassi = `${classi || '<p class="muto">Nessuna classe.</p>'}${compClassi}
      <div class="pf-piede">${window.MODALITA_GIOCATORE && !window.gdr && d.classi.length ? '<span class="muto">Le altre classi si aggiungono con «⬆ Sali di livello».</span>' : aggiungi('classi', 'Classe')}<span class="muto">Livello <b>${k('liv')}</b> · Bonus di competenza <b>${k('comp')}</b></span>
        ${GIOCATORE && mancaPerSalire(p, d).length ? '<button class="primario" disabled title="Completa prima il livello attuale">⬆ Sali di livello</button>' : `<button class="primario" data-azione="dnd-livello-apri" data-id="${id}">⬆ Sali di livello</button>`}</div>
      ${GIOCATORE && salita?.pgId !== id ? boxDaCompletare(mancaPerSalire(p, d), d.classi.length ? c.liv : 0) : ''}`;

    // Caratteristiche e tiri salvezza
    const notaTs = [c.aura ? `Aura di Protezione: +${c.aura} a tutti i tiri salvezza` : '', c.animaAdamantina ? 'Anima Adamantina: competenza in tutti i tiri salvezza' : '', c.mag.voci.length ? `Oggetti magici in uso, già nei numeri: ${c.mag.voci.map((y) => y.nome).join(', ')}` : ''].filter(Boolean).join(' · ');
    const car = CARS.map((s) => `<div class="car">
        <div class="car-sigla">${s}</div>
        <div class="car-valori"><input type="number" value="${esc(p.caratteristiche?.[s] ?? 10)}" data-bind="personaggio" data-id="${id}" data-sez="caratteristiche" data-chiave="${s}" data-tipo="numero" aria-label="${NOMI_CAR[s]}">
          <span class="car-eff">${k('eff:' + s)}</span></div><div class="car-mod">${k('mod:' + s)}</div><div class="car-nome">${NOMI_CAR[s]}</div>${dado('car:' + s, NOMI_CAR[s])}
        <div class="dnd-ts"><label class="pf-chk" title="${c.ts[s].auto ? 'Competenza della prima classe' : 'Competenza nel tiro salvezza'}">${chk(`ts|${s}|comp`, c.ts[s].comp, `${c.ts[s].auto ? 'disabled' : ''} data-ridisegna-dnd`)} TS</label> <b>${k('ts:' + s)}</b>${dado('ts:' + s, `TS su ${NOMI_CAR[s]}`)}</div></div>`).join('');

    // Salute
    const dadiVita = Object.entries(c.dadi).map(([dv, tot]) => `<span class="chip">d${dv}: <b>${tot - n(d.dadiUsati[dv])}</b>/${tot}
      <button class="btn-mini" data-azione="dnd-dado-vita" data-id="${id}" data-dado="${dv}" title="Spendi un dado vita (riposo breve): tira 1d${dv} + COS">🎲</button></span>`).join(' ');
    const pallini = (k2, quanti) => Array.from({ length: 3 }, (_, i) => `<button class="pallino${i < quanti ? ' usato' : ''}" data-azione="dnd-morte" data-id="${id}" data-k="${k2}" data-i="${i + 1}" title="${k2}"></button>`).join('');
    const corpoSalute = `<div class="pf-griglia">
      <div class="pf-box"><div class="pf-etich">Punti ferita${c.forma ? ` · 🐾 ${esc(c.forma.nome)}` : ''}</div>
        <div class="pf-pf">${c.forma ? num('forma|pf', c.pfAtt, 'class="pf-grande" data-ridisegna-dnd') : num('pf|attuali', d.pf.attuali, `class="pf-grande" placeholder="${c.pfMax}"`)} <span class="muto">/</span> <b class="pf-max">${k('pfmax')}</b>${c.forma ? ` <small class="muto">i tuoi: ${c.pfMio.att}/${c.pfMio.max}</small>` : ''}</div>
        <div class="pf-mini"><label>Temporanei ${num('pf|temp', d.pf.temp, 'class="pf-corto"')}</label><label>Varie ${num('pf|varie', d.pf.varie, 'class="pf-corto"')}</label>
          <label>Dopo il 1° liv. ${sel('pf|metodo', [['media', 'media'], ['massimo', 'massimo']], d.pf.metodo, 'data-ridisegna-dnd')}</label></div>
        <div class="pf-mini"><input type="number" min="0" class="dnd-quanti mini" placeholder="0"><button class="btn-piccolo" data-azione="dnd-danno" data-id="${id}" data-segno="-1">Danno</button><button class="btn-piccolo" data-azione="dnd-danno" data-id="${id}" data-segno="1">Cura</button></div>
        <div class="muto pf-mini">Il danno toglie prima i PF temporanei.</div></div>
      <div class="pf-box"><div class="pf-etich">Dadi vita</div><div class="pf-riga">${dadiVita || '<span class="muto">—</span>'}</div>
        <button class="btn-piccolo" data-azione="dnd-riposo-breve" data-id="${id}" title="Slot del patto e risorse che si recuperano con un riposo breve (Ki, Incanalare Divinità, Recuperare Energie…); i dadi vita si spendono qui sopra">☕ Riposo breve</button>
        <button class="btn-piccolo" data-azione="dnd-riposo-lungo" data-id="${id}" title="PF al massimo, metà dei dadi vita, slot, risorse, tiri contro la morte e un livello di indebolimento">🌙 Riposo lungo</button></div>
      <div class="pf-box"><div class="pf-etich">Tiri contro la morte</div>
        <div class="pf-riga"><span class="muto">Successi</span> <span class="pf-pallini">${pallini('successi', n(d.morte.successi))}</span></div>
        <div class="pf-riga"><span class="muto">Fallimenti</span> <span class="pf-pallini">${pallini('fallimenti', n(d.morte.fallimenti))}</span></div>
        <button class="btn-piccolo" data-azione="dnd-tira-morte" data-id="${id}">🎲 Tira contro la morte</button></div>
      <div class="pf-box"><div class="pf-etich">Altro</div>
        <label class="pf-chk">${chk('ispirazione', d.ispirazione, 'data-ridisegna-dnd')} Ispirazione</label>
        <label>Indebolimento ${sel('indebolimento', [0, 1, 2, 3, 4, 5, 6].map((x) => [x, x ? `livello ${x}` : 'nessuno']), d.indebolimento, 'data-tipo="numero" data-ridisegna-dnd')}</label>
        ${n(d.indebolimento) ? `<div class="muto pf-mini">${['', 'svantaggio alle prove di caratteristica', '+ velocità dimezzata', '+ svantaggio a tiri per colpire e tiri salvezza', '+ PF massimi dimezzati', '+ velocità ridotta a 0', 'morte'][n(d.indebolimento)]}</div>` : ''}
        <div class="pf-riga">${CONDIZIONI.map((x) => `<label class="pf-chk"><input type="checkbox" data-azione="dnd-condizione" data-id="${id}" data-nome="${x}" ${d.condizioni.includes(x) ? 'checked' : ''}> ${x}</label>`).join(' ')}</div>${riassuntoModi(c)}</div>
    </div>`;

    // Difese
    const corpoDifese = `<div class="pf-griglia">
      <div class="pf-box"><div class="pf-etich">Classe armatura</div><div class="pf-valore">${k('ca')}</div><div class="muto pf-mini">${esc(c.caFonte)}</div>${c.nonCompetente.length ? `<div class="oltre pf-mini" title="Senza competenza: svantaggio alle prove, ai tiri salvezza e ai tiri per colpire con FOR o DES, e niente incantesimi">⚠ senza competenza: ${esc(c.nonCompetente.join(', '))}</div>` : ''}<div class="pf-mini"><label>Varie ${num('ca|varie', d.ca.varie, 'class="pf-corto"')}</label></div></div>
      <div class="pf-box"><div class="pf-etich">Iniziativa ${dado('iniz', 'Iniziativa')}</div><div class="pf-valore">${k('iniz')}</div><div class="pf-mini"><label>Varie ${num('iniz|varie', d.iniz.varie, 'class="pf-corto"')}</label></div></div>
      <div class="pf-box"><div class="pf-etich">Velocità</div><div class="pf-valore">${String(c.vel).replace('.', ',')} m</div>${c.noteVel.length ? `<div class="muto pf-mini">${esc(c.noteVel.join(' · '))}</div>` : ''}</div>
      <div class="pf-box"><div class="pf-etich">Percezione passiva</div><div class="pf-valore">${k('passiva')}</div></div>
    </div>`;

    // Abilità
    const prima = classeDi(d.classi[0]?.nome);
    const sceltiClasse = prima ? prima.abil.filter((a) => d.abil[a]?.comp && !(d.bgAbil || []).includes(a) && !c.abil[a].razziale).length : 0;
    const VA = window.VistaAbilita;
    const corpoAbil = `${VA ? VA.barra({ filtro: 'Con competenza', legenda: '<i class="abil-punto"></i> competenza · ★ maestria' }) : ''}<p class="muto pf-aiuto">Spunta le competenze (●) e la maestria (★, competenza doppia).${prima ? ` ${esc(prima.nome)}: scegli ${prima.quante} tra ${esc(prima.abil.length === ABILITA.length ? 'tutte le abilità' : prima.abil.join(', '))} — scelte <b class="${sceltiClasse > prima.quante ? 'oltre' : ''}">${sceltiClasse}/${prima.quante}</b>.` : ''}${d.bgAbil?.length ? ` Dal background: ${esc(d.bgAbil.join(', '))}.` : ''}${c.factotum && !c.atleta ? " Factotum: metà competenza alle prove senza competenza (anche l'iniziativa)." : ''}${c.atleta ? " Atleta Straordinario: metà competenza (per eccesso) alle prove di FOR, DES e COS senza competenza (anche l'iniziativa)." : ''}</p>
      <div class="${VA ? VA.classi() : 'pf-griglia-abil'}">${ABILITA.map((a) => `<div class="pf-abil${c.abil[a].comp ? ' di-classe' : ' senza'}${c.abil[a].maestria ? ' maestria' : ''}">
        <label class="pf-chk" title="${c.abil[a].razziale ? 'Competenza della razza' : c.abil[a].priv ? 'Competenza da un talento o dalla sottoclasse' : 'Competenza'}">${chk(`abil|${a}|comp`, c.abil[a].comp, `${c.abil[a].razziale || c.abil[a].priv ? 'disabled' : ''} data-ridisegna-dnd`)}</label>
        <label class="pf-chk" title="Maestria">${chk(`abil|${a}|maestria`, c.abil[a].maestria, `${c.abil[a].priv === 2 ? 'disabled' : ''} data-ridisegna-dnd`)}★</label>
        <span class="pf-abil-nome">${esc(a)} <small class="muto">${ABIL_CAR[a]}</small>${c.abil[a].svantaggio ? ` <small class="oltre" title="Già contato nel tiro: ${esc(c.abil[a].motivi.join(', '))}">svantaggio</small>` : ''}${c.abil[a].vantaggio.length ? ` <small class="abil-vant" title="Già contato nel tiro: ${esc(c.abil[a].vantaggio.join(' · '))}. Ctrl lo annulla quando non vale">vantaggio</small>` : ''}${VA ? VA.dettaglio(0, d.abil[a]?.varie) : ''}</span>
        <label title="Varie">vari ${num(`abil|${a}|varie`, d.abil[a]?.varie, 'class="pf-corto"')}</label>
        <b class="pf-tot">${k('abil:' + a)}</b>${dado('abil:' + a, a)}</div>`).join('')}</div>`;

    // Attacchi
    const crit = (tiro, espr) => (espr ? `<button class="btn-dado" data-azione="dnd-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Colpo critico: ${esc(espr)}">💥</button>` : '');
    const armi = c.forma ? c.armi.map((a) => `<div class="pf-arma"><div class="pf-arma-tiri"><b>🐾 ${esc(a.nome)}</b><span>Colpire <b>${k(`arma:${a.id}:colpo`)}</b> ${dado('colpo:' + a.id, a.nome)}</span><span>Danni <b>${k(`arma:${a.id}:danni`)}</b> ${dado('danni:' + a.id, 'danni')}${crit('critico:' + a.id, a.critico)}</span></div></div>`).join('') : d.armi.map((a) => {
      const x = c.armi.find((y) => y.id === a.id);
      const usi = `${x?.mischia && !x.dueMani ? `<label class="pf-chk" title="Combattere con due armi: attacco con l'azione bonus, senza il modificatore ai danni (a meno dello stile Due Armi)">${chk(`armi#${a.id}|seconda`, a.seconda, 'data-ridisegna-dnd')} seconda arma</label>` : ''}${x?.puoRischiare ? `<label class="pf-chk" title="${x.mischia ? "Maestro d'Armi Possenti" : 'Tiratore Scelto'}: già nei tiri quando è spuntato">${chk(`armi#${a.id}|rischio`, a.rischio, 'data-ridisegna-dnd')} −5 a colpire, +10 ai danni</label>` : ''}${x?.mischia && c.occulto.patto === 'Patto della Lama' ? `<label class="pf-chk" title="Patto della Lama: arma magica in cui sei sempre competente">${chk(`armi#${a.id}|patto`, a.patto, 'data-ridisegna-dnd')} arma del patto</label>` : ''}`;
      return window.Luoghi.riga({ id: a.id, nome: a.nome, vuoto: 'Arma senza nome', classe: 'arma-riga',
        testa: `${x && !x.comp ? '<span class="ogg-slot manca" title="Il bonus di competenza non si somma">non competente</span>' : ''}<span class="pf-arma-tiri"><span>Colpire <b>${k(`arma:${a.id}:colpo`)}</b> ${dado('colpo:' + a.id, 'attacco')}</span> <span>Danni <b>${k(`arma:${a.id}:danni`)}</b> ${dado('danni:' + a.id, 'danni')}${crit('critico:' + a.id, x?.critico)}</span>
          ${x?.due ? `<span>A due mani <b>${k(`arma:${a.id}:due`)}</b> ${dado('due:' + a.id, 'danni a due mani')}${crit('duecritico:' + a.id, x.due.critico)}</span>` : ''}</span>${usi ? `<span class="arma-usi">${usi}</span>` : ''}`,
        corpo: `<div class="pf-riga">
        <input class="pf-largo" data-dnd="armi#${a.id}|nome" data-id="${id}" value="${esc(a.nome)}" placeholder="Arma">
        <label>Caratteristica ${sel(`armi#${a.id}|car`, [['FOR', 'FOR (mischia)'], ['DES', 'DES (distanza)'], ['accurata', 'accurata (la migliore)'], ...['INT', 'SAG', 'CAR'].map((x) => [x, x])], a.car, 'data-ridisegna-dnd')}</label>
        <label>Danni ${campo(`armi#${a.id}|danni`, a.danni, 'class="pf-corto" placeholder="1d8"')}</label>
        <label>Tipo ${campo(`armi#${a.id}|tipoDanno`, a.tipoDanno, 'class="pf-corto" placeholder="taglienti"')}</label>
        ${(() => { const forzata = a.compForzata === true || a.compForzata === false; return `<label class="pf-chk" title="${x?.auto === null ? 'Arma non del manuale: decidi tu' : `Secondo classe e razza: ${x?.auto ? 'competente' : 'non competente'}`}">${chk(`armi#${a.id}|compForzata`, x?.comp, 'data-ridisegna-dnd')} competente${x?.auto !== null && forzata && a.compForzata !== x?.auto ? ' <small class="oltre">(a mano)</small>' : ''}</label>`; })()}
        <label>Magia ${num(`armi#${a.id}|magia`, a.magia, 'class="pf-corto" min="0" max="3"')}</label>${menuSpeciale(p, 'armi', a, Object.keys(OGG.ARMI))}
        <label>Proprietà ${campo(`armi#${a.id}|proprieta`, a.proprieta, 'class="pf-largo" placeholder="versatile, lancio (6/18 m)…"')}</label>
        ${window.ScambioOggetti?.tasto(id, 'armi', a.id) || ''}${togli('armi', a.id)}</div>` }) + rigaSpeciale(p, 'armi', a, 'ARMI');
    }).join('');
    const gruppiArmi = [...new Set(ARMI_BASE.map((a) => a[1]))];
    const sceltaArma = `<span class="pf-dal-wiki">dal manuale: <select id="dnd-scelta-arma-${id}"><option value="">— scegli —</option>${gruppiArmi.map((g) => `<optgroup label="Armi ${esc(g)}">${ARMI_BASE.filter((a) => a[1] === g).map((a) => `<option value="${esc(a[0])}">${esc(a[0])} (${esc(a[2] || '—')})</option>`).join('')}</optgroup>`).join('')}</select>
      <button class="btn-piccolo" data-azione="dnd-arma-base" data-id="${id}">Aggiungi</button></span>`;
    // Stili di combattimento, Ira, Attacco Furtivo e Punizione Divina
    const stili = c.scelteStili.map((kl, i) => `<label>Stile (${esc(kl.toLowerCase())}) ${sel(`stili|${i}`, [['', '— scegli —'], ...STILI_CLASSE[kl].map((x) => [x, x])], d.stili[i] || '', 'data-ridisegna-dnd')}</label>${STILI[d.stili[i]] ? `<small class="muto">${esc(STILI[d.stili[i]])}</small>` : ''}`).join(' ');
    const ira = c.risorse.find((x) => x.chiave === 'ira');
    const privAttacco = [
      ira ? `<button class="${c.inIra ? 'primario' : ''}" data-azione="dnd-ira" data-id="${id}" title="Azione bonus, dura 1 minuto">😡 ${c.inIra ? 'In ira: termina' : 'Entra in ira'}${ira.max && !c.inIra ? ` (${Math.max(0, ira.max - n(d.risorseUsate.ira))}/${ira.max})` : ''}</button>${c.inIra ? `<small class="muto">${c.iraAttiva ? `+${c.danniIra} ai danni in mischia con la Forza, vantaggio a prove e TS di Forza; ${c.iraResiste}${d.frenesia ? ' · in frenesia: attacco bonus in mischia a ogni turno, poi un livello di indebolimento' : ''}` : 'con l\'armatura pesante non dà benefici'}</small>` : ''}` : '',
      c.berserker && !c.inIra ? `<button data-azione="dnd-ira" data-id="${id}" data-frenesia="1" title="Entra in ira con la frenesia: attacco bonus in mischia a ogni turno, un livello di indebolimento alla fine">🔥 Entra in frenesia</button>` : '',
      ...c.colpi.map((x) => `<span title="Una volta per turno, quando colpisci con un'arma">${esc(x.nome)} <b>${esc(x.dadi)}</b> <small class="muto">${esc(x.tipo)}</small> ${dado('extra:' + x.k, x.nome)}${crit(`extra:${x.k}:c`, DANNI.critico(x.dadi))}</span>`),
      c.furtivo ? `<span title="Una volta per turno, con un'arma accurata o a distanza e vantaggio a colpire (o un altro nemico del bersaglio entro 1,5 m da lui)">Attacco Furtivo <b>${c.furtivo}</b> ${dado('furtivo', 'Attacco Furtivo')}${crit('furtivo:c', DANNI.critico(c.furtivo))}</span>` : '',
      c.punizione ? `<button data-azione="dnd-punizione" data-id="${id}" title="Quando colpisci in mischia: spendi uno slot per danni radiosi in più">⚡ Punizione Divina</button>` : '',
    ].filter(Boolean).join(' ');
    const notaCritico = [c.critico < 20 ? `critico con ${c.critico}–20` : '', c.dadiCritico ? `${c.dadiCritico === 1 ? 'un dado' : `${c.dadiCritico} dadi`} dell'arma in più nei critici in mischia` : ''].filter(Boolean).join(' · ');
    const corpoAttacchi = `${stili || privAttacco ? `<div class="pf-riga dnd-attacco">${stili}${privAttacco}</div>` : ''}${armi || `<p class="muto">${c.forma ? 'Questa bestia non ha attacchi.' : 'Nessuna arma.'}</p>`}<div class="pf-piede">${c.forma ? '<span class="muto">In Forma Selvatica: le tue armi tornano quando riprendi la tua forma.</span>' : `${aggiungi('armi', 'Arma')}${sceltaArma}`}<span class="muto">Colpire = caratteristica + competenza + magia; danni = caratteristica + magia. 💥 = danni di un colpo critico: dadi doppi${notaCritico ? ` (${esc(notaCritico)})` : ''}.</span></div>`;

    // Incantesimi: per classe CD e attacco, incantesimi conosciuti/preparati e elenco del wiki
    const slotUsati = d.slotUsati || {};
    const maxSlot = Math.max(c.slot.length, c.patto ? c.patto.livello : 0, ...c.risorse.map((x) => n(String(x.chiave).match(/^arcanum(\d)/)?.[1])));
    const blocchiInc = c.incantatori.map((x) => {
      const noti = d.incantesimi.filter((s) => s.classe === x.classe).sort((a, b) => a.livello - b.livello || a.nome.localeCompare(b.nome, 'it'));
      const contati = noti.filter((s) => !s.sempre || s.conta); // quelli della sottoclasse sono fuori dal conteggio
      const nTrucchetti = contati.filter((s) => s.livello === 0).length;
      const nPrep = contati.filter((s) => s.livello > 0 && s.preparato).length;
      const nNoti = contati.filter((s) => s.livello > 0).length;
      // Mago: gli incantesimi di 1° livello e oltre sono il suo libro; ne prepara una parte ogni giorno (Manuale del Giocatore)
      const mago = x.classe === 'Mago';
      const Lmago = mago ? n(d.classi.find((cl) => cl.id === x.idClasse)?.livello) : 0;
      const maxMago = mago ? Math.min(9, Math.ceil(Lmago / 2)) : 0;
      const gratuiti = mago ? 6 + 2 * Math.max(0, Lmago - 1) : 0;
      const conta = [x.trucchetti != null ? `trucchetti <b class="${nTrucchetti > x.trucchetti ? 'oltre' : ''}">${nTrucchetti}/${x.trucchetti}</b>` : '',
        mago ? `libro <b>${nNoti}</b> incantesimi <span title="6 al 1° livello, poi 2 a ogni livello; gli altri si copiano">(${gratuiti} gratuiti)</span>` : '',
        x.prep ? `preparati <b class="${nPrep > x.prep ? 'oltre' : ''}">${nPrep}/${x.prep}</b>` : x.conosciuti != null ? `conosciuti <b class="${nNoti > x.conosciuti ? 'oltre' : ''}">${nNoti}/${x.conosciuti}</b>` : ''].filter(Boolean).join(' · ');
      const chipInc = (s, L) => {
        const v = incantesimoDi(s.nome);
        const troppo = mago && L > maxMago;
        return `<span class="chip${x.prep && L > 0 && !s.preparato && !s.sempre ? ' muto' : ''}${troppo ? ' oltre' : ''}" title="${esc([v ? [v.scuola, v.tempo, v.gittata, v.componenti, v.durata].filter(Boolean).join(' · ') : '', troppo ? `nel libro, ma prepari incantesimi fino al ${maxMago}° livello` : ''].filter(Boolean).join(' — '))}">
          ${s.sempre ? `<small title="${s.modo ? MODO_INC[s.modo] : s.livello ? 'Sempre preparato' : 'Trucchetto'}: ${esc(s.sempre)}">◆</small> ` : x.prep && L > 0 ? `<input type="checkbox" data-azione="dnd-prepara" data-id="${id}" data-inc="${s.id}" ${s.preparato ? 'checked' : ''} title="Preparato">` : ''}${esc(s.nome)}${v?.conc ? ' <small title="Concentrazione">Ⓒ</small>' : ''}${v?.rituale ? ' <small title="Rituale">Ⓡ</small>' : ''}
          ${infoInc(v, s.nome)}
          <button class="btn-mini" data-azione="dnd-lancia" data-id="${id}" data-inc="${s.id}" title="${L > 0 ? 'Lancia: scegli lo slot' : 'Lancia il trucchetto (a volontà)'}">✨</button>${DANNI.VOCI[s.nome] ? `<button class="btn-mini" data-azione="dnd-inc-apri" data-id="${id}" data-inc="${s.id}" title="Tiri: ${esc(tiriInc(c, d, s).map((r) => r.espr).join(', '))} (senza consumare slot)">🎲</button>` : ''}
          ${s.sempre ? '' : `<button class="chip-x" data-azione="dnd-rimuovi" data-id="${id}" data-lista="incantesimi" data-elem="${s.id}" title="${mago && L > 0 ? 'Togli dal libro' : 'Togli'}">×</button>`}</span>`;
      };
      const rigaLiv = (lista) => [...new Set(lista.map((s) => s.livello))].map((L) => `<div class="pf-riga"><b>${L ? L + '°' : 'Trucchetti'}</b> ${lista.filter((s) => s.livello === L).map((s) => chipInc(s, L)).join(' ')}</div>`).join('');
      const perLiv = mago
        ? `${rigaLiv(noti.filter((s) => s.livello === 0))}
          <div class="dnd-libro"><div class="pf-riga"><b>📖 Preparati oggi</b> <span class="muto">${nPrep}/${x.prep} · si cambiano dopo un riposo lungo</span>
            <button class="btn-piccolo" data-azione="dnd-apri-libro" data-id="${id}" data-classe="Mago" title="Apre il libro in una finestra a parte, da sfogliare con i segnalibri">📖 Apri il libro</button></div>
            ${rigaLiv(noti.filter((s) => s.livello > 0 && (s.preparato || s.sempre))) || '<p class="muto">Nessuno: spunta nel libro quelli da preparare.</p>'}
            <div class="pf-riga"><b>📕 Libro degli incantesimi</b> <span class="muto">${nNoti} incantesimi${nNoti < gratuiti ? ` · puoi ancora aggiungerne ${gratuiti - nNoti} gratuiti` : ''} · prepari fino al ${maxMago}° livello</span></div>
            ${rigaLiv(noti.filter((s) => s.livello > 0)) || '<p class="muto">Libro vuoto: aggiungi gli incantesimi dall\'elenco qui sotto.</p>'}
            <p class="muto pf-aiuto">Al 1° livello il libro ha 6 incantesimi da mago di 1° livello, e a ogni livello ne aggiungi 2 di un livello che puoi preparare. Quelli trovati (pergamene, altri libri) si copiano: 2 ore e 50 mo per livello dell'incantesimo. Gli incantesimi rituali (Ⓡ) del libro si lanciano come rituali anche senza prepararli.</p></div>`
        : rigaLiv(noti);
      const Lv = sfoglia[x.classe] ?? '';
      const q = norm(filtroInc[x.classe] || '');
      const elenco = x.lista && Lv !== '' ? INCANTESIMI.filter((v) => (v.classi.includes(x.lista) || x.ampliati?.nomi.includes(v.nome) || (x.segreti && tutteClassi[x.classe])) && v.livello === Number(Lv) && (!q || norm(v.nome).includes(q))) : [];
      return `<h4>${esc(x.classe)} <small class="muto">${NOMI_CAR[x.car]} · CD ${x.cd} · attacco ${segno(x.attacco)}${x.dado}${conta ? ' · ' : ''}${conta}</small> ${dado('incatt:' + x.classe, `attacco con incantesimo (${x.classe})`)}</h4>
        ${noti.some((s) => s.sempre) ? `<p class="muto pf-aiuto">◆ ${esc([...new Set(noti.filter((s) => s.sempre).map((s) => s.sempre))].join(', '))}: li aggiunge la scheda${noti.some((s) => s.sempre && !s.conta) ? ', fuori dal conteggio' : ''}.</p>` : ''}${x.ampliati ? `<p class="muto pf-aiuto">${esc(x.ampliati.da)}: nell'elenco ci sono anche gli incantesimi della sua lista ampliata.</p>` : ''}
        ${x.classe === 'Stregone' && puntiStreg(c, d) ? `<div class="pf-riga">${tastoFonte(p, d, c)} ${rigaMetamagia(p, d, c)}</div>` : ''}
        ${CLASSI_BREVIARIO.includes(x.classe) ? `<div class="pf-riga brev-apri"><button class="btn-piccolo" data-azione="dnd-apri-libro" data-id="${id}" data-classe="${esc(x.classe)}" data-tipo="breviario" title="Apre il breviario in una finestra a parte: scegli e prepara gli incantesimi del giorno">✠ Apri il breviario</button></div>` : ''}
        ${perLiv || '<p class="muto">Nessun incantesimo: aggiungili dall\'elenco qui sotto.</p>'}
        ${x.lista ? `<div class="pf-elenco-inc"><div class="pf-riga"><b>Incantesimi da ${esc(x.lista.toLowerCase())}${mago ? ' · + aggiunge al libro (i trucchetti tra quelli conosciuti)' : ''}</b>
          <label>Livello <select data-dnd-sfoglia="${esc(x.classe)}">${opz([['', '— chiuso —'], ...Array.from({ length: maxSlot + 1 }, (_, i) => [String(i), i ? `${i}°` : 'trucchetti'])], Lv)}</select></label>
          ${Lv !== '' ? `<label>Cerca <input type="search" data-dnd-cerca="${esc(x.classe)}" value="${esc(filtroInc[x.classe] || '')}"></label><span class="muto">${elenco.length} incantesimi</span>${x.segreti ? `<label class="pf-chk" title="Segreti Magici: incantesimi di qualsiasi classe"><input type="checkbox" data-azione="dnd-inc-tutte" data-classe="${esc(x.classe)}" ${tutteClassi[x.classe] ? 'checked' : ''}> di tutte le classi (Segreti Magici)</label>` : ''}` : `<span class="muto">${INCANTESIMI.filter((v) => v.classi.includes(x.lista)).length} incantesimi (Manuale del Giocatore)</span>`}</div>
          ${elenco.length ? `<div class="pf-voci-inc">${elenco.map((v) => {
            const preso = noti.some((s) => s.nome === v.nome);
            return `<div class="pf-voce-inc${preso ? ' presa' : ''}"><button class="btn-mini" data-azione="dnd-inc-aggiungi" data-id="${id}" data-classe="${esc(x.classe)}" data-nome="${esc(v.nome)}" data-livello="${v.livello}" ${preso ? 'disabled' : ''}>+</button>
              <span>${esc(v.nome)}${v.conc ? ' <small>Ⓒ</small>' : ''}${v.rituale ? ' <small>Ⓡ</small>' : ''}</span><small class="muto">${esc(v.scuola)}</small>
              ${infoInc(v, v.nome)}</div>`;
          }).join('')}</div>` : ''}</div>` : ''}`;
    }).join('');
    const corpoInc = c.incantatori.length || c.patto ? `${riquadroTiri(p, c, d)}${blocchiInc}
      ${c.slot.length ? `<div class="pf-riga gr-slot-riga">${c.slot.map((tot, i) => { const resto = Math.max(0, tot - n(slotUsati[i + 1])); return `<span class="chip gr-slot" title="Slot di ${i + 1}° livello: ${resto} di ${tot}">${i + 1}° <span class="pf-pallini">${Array.from({ length: tot }, (_, j) => `<button class="pallino${j < resto ? '' : ' usato'}" data-azione="dnd-slot" data-id="${id}" data-l="${i + 1}" data-d="${j < resto ? 1 : -1}" title="${j < resto ? 'Usa uno slot' : 'Recupera uno slot'}"></button>`).join('')}</span> <b>${resto}</b>/${tot}</span>`; }).join(' ')}</div>` : ''}
      ${c.patto ? `<div class="pf-riga"><b>Magia del Patto</b> <span class="chip">${c.patto.slot - n(d.pattoUsati)}/${c.patto.slot} slot di ${c.patto.livello}° <button class="btn-mini" data-azione="dnd-patto" data-id="${id}" data-d="1">−</button><button class="btn-mini" data-azione="dnd-patto" data-id="${id}" data-d="-1">+</button></span> <span class="muto">si recuperano con un riposo breve</span></div>` : ''}
      <p class="muto pf-aiuto">Slot calcolati con la tabella dell'incantatore multiclasse (incantatori completi, a metà e a un terzo); il warlock ha gli slot del patto a parte.</p>` : '';

    // Capacità: privilegi dalle tabelle di classe + talenti e capacità scritte
    const privilegi = d.classi.map((cl) => {
      const kk = classeDi(cl.nome);
      const righe = kk?.righe?.slice(0, n(cl.livello)) || [];
      const iP = (kk?.colonne || []).findIndex((x) => /Privileg/i.test(x));
      const tutti = iP < 0 ? [] : [...new Set(righe.flatMap((r) => String(r[iP]).split(/,\s*/)).map((x) => x.replace(/"/g, '').trim()).filter((x) => x && !/^[-—─]+$/.test(x) && !(sottoDiClasse(cl) && /^Privilegio de/.test(x))))]; // quelli della sottoclasse sono elencati sotto
      return tutti.length ? `<div class="priv-classe"><span class="muto">${esc(kk.nome)}${cl.sottoclasse ? ` (${esc(cl.sottoclasse)})` : ''}:</span> ${tutti.map(esc).join(', ')}</div>` : '';
    }).join('');
    const capacita = d.capacita.map((x) => `<div class="cap-voce" data-cap="${x.id}">${window.Luoghi.rigaCapacita({ id: x.id, nome: x.nome, tipo: x.tipo, testo: x.descrizione, corpo: `<div class="pf-riga">
        <input class="pf-largo" data-dnd="capacita#${x.id}|nome" data-id="${id}" value="${esc(x.nome)}" placeholder="Talento, privilegio, tratto" data-ridisegna-dnd>
        ${sel(`capacita#${x.id}|tipo`, ['Talento', 'Privilegio di classe', 'Tratto razziale', 'Background', 'Altro'].map((t) => [t, t]), x.tipo, 'data-ridisegna-dnd')}${togli('capacita', x.id)}</div>
        <textarea rows="2" data-dnd="capacita#${x.id}|descrizione" data-id="${id}" placeholder="Effetto, usi…">${esc(x.descrizione || '')}</textarea>` })}${rigaTalento(p, d, c, x)}</div>`).join('');
    const corpoCap = `${privilegi ? `<h4>Privilegi di classe <small class="muto">dalle tabelle</small></h4>${privilegi}` : ''}${c.privilegi.map((b) => boxSottoclasse(p, d, c, b)).join('')}<h4>Talenti e capacità</h4>${capacita ? `<div class="cap-lista">${capacita}</div>` : '<p class="muto">Nessuna.</p>'}<div class="pf-piede"><span class="pf-dal-wiki">dal manuale: <select id="dnd-scelta-talento-${id}"><option value="">— scegli un talento —</option>${opzTalenti(d, c)}</select> <button class="btn-piccolo" data-azione="dnd-talento-aggiungi" data-id="${id}">Aggiungi</button></span>${aggiungi('capacita', 'Altra capacità')}</div>`;

    // Equipaggiamento
    const armature = d.armature.map((a) => window.Luoghi.riga({ id: a.id, nome: a.nome, vuoto: 'Armatura senza nome', classe: `prot-riga${a.indossata ? '' : ' spento'}`,
        prima: `<label class="pf-chk" title="Indossata">${chk(`armature#${a.id}|indossata`, a.indossata, 'data-ridisegna-dnd')}</label>`,
        testa: `<span class="ogg-slot">${esc(a.tipo || '')}</span><span class="prot-dati"><span>CA <b>${a.tipo === 'scudo' ? segno(n(a.ca)) : n(a.ca)}</b>${n(a.magia) ? ` ${segno(n(a.magia))}` : ''}</span>${a.furtivita ? '<span title="Svantaggio alle prove di Furtività">svant. Furtività</span>' : ''}</span>`,
        corpo: `<div class="pf-riga">
        <input class="pf-largo" data-dnd="armature#${a.id}|nome" data-id="${id}" value="${esc(a.nome)}" placeholder="Armatura o scudo">
        ${sel(`armature#${a.id}|tipo`, [['leggera', 'leggera (+DES)'], ['media', 'media (+DES max 2)'], ['pesante', 'pesante'], ['scudo', 'scudo']], a.tipo, 'data-ridisegna-dnd')}
        <label>CA ${num(`armature#${a.id}|ca`, a.ca, 'class="pf-corto" data-ridisegna-dnd')}</label><label>Magia ${num(`armature#${a.id}|magia`, a.magia, 'class="pf-corto" data-ridisegna-dnd')}</label>${menuSpeciale(p, 'armature', a, Object.keys(OGG.ARMATURE).filter((x) => x.startsWith('Scudo') === (a.tipo === 'scudo')))}
        <label class="pf-chk" title="Svantaggio alle prove di Furtività">${chk(`armature#${a.id}|furtivita`, a.furtivita, 'data-ridisegna-dnd')} svantaggio Furtività</label>${window.ScambioOggetti?.tasto(id, 'armature', a.id) || ''}${togli('armature', a.id)}</div>` }) + rigaSpeciale(p, 'armature', a, 'ARMATURE')).join('');
    const L = window.Luoghi;
    const rigaOggetto = (o) => {
      const q = magicoDi(o, d);
      const segni = `${o.magico ? `<a class="btn-mini" href="${esc(WIKI + o.nome.replace(/ /g, '_'))}" target="_blank" rel="noopener" title="Descrizione sul wiki">i</a>` : ''}
        ${vuoleSintonia(o) ? `<label class="pf-chk" title="Sintonizzato (massimo 3 oggetti)">${chk(`oggetti#${o.id}|sintonizzato`, o.sintonizzato, 'data-ridisegna-dnd')} sintonia</label>` : ''}${q?.tipo === 'oggetto' && q.numerico && o.conta !== false ? `<span class="ogg-attivo${q.attivo ? '' : ' no'}">${q.attivo ? '✓ attivo' : 'non attivo'}</span>` : ''}`;
      const corpo = `<div class="pf-riga luogo-riga"><input class="pf-largo" data-dnd="oggetti#${o.id}|nome" data-id="${id}" value="${esc(o.nome)}" placeholder="Oggetto">
        <label>Qtà ${num(`oggetti#${o.id}|qta`, o.qta, 'class="pf-corto"')}</label>
        <label title="Valore di un pezzo in monete d'oro (per la vendita)">Valore ${num(`oggetti#${o.id}|valore`, o.valore, `class="pf-corto" min="0" step="0.01" placeholder="${L?.valoreDi(o) || 'mo'}" data-ridisegna-dnd`)}</label>${campo(`oggetti#${o.id}|note`, o.note, 'class="pf-largo" placeholder="note"')}
        ${L ? L.vendita(o, id, 'dnd') : ''}
        ${L ? `<label class="luogo-dove" title="Dove si trova"><select data-dnd="oggetti#${o.id}|dove" data-id="${id}" data-ridisegna-dnd>${L.opzioni(L.luogo(o, d), d)}</select></label>` : ''}
        ${!L || L.tipoDi(L.luogo(o, d), d).k === 'indossato' ? (() => {
          const auto = slotAutoDnd(o);
          const nomeAuto = auto === 'anello' ? 'Anello' : SLOT_DND.find((s) => s[0] === auto)?.[1] || '';
          return `<label class="pf-slot" title="Parte del corpo su cui è indossato (figura in cima all'equipaggiamento)">parte <select data-dnd="oggetti#${o.id}|slot" data-id="${id}" data-ridisegna-dnd>
            ${opz([['', nomeAuto ? `auto (${nomeAuto})` : '— nessuna —'], ['anello', 'Anello'], ...SLOT_DND.filter(([k]) => !/^anello|^armatura$|^scudo$/.test(k)).map(([k, nm]) => [k, nm]), ['nessuno', 'nessuna parte']], o.slot || '')}</select></label>`;
        })() : ''}${window.ScambioOggetti?.tasto(id, 'oggetti', o.id) || ''}${togli('oggetti', o.id)}</div>${rigaMagico(p, d, o)}`;
      if (!L) return segni + corpo;
      const parte = o.slot || slotAutoDnd(o);
      const nomeParte = parte === 'anello' ? 'Anello' : parte === 'nessuno' ? 'nessuna parte' : SLOT_DND.find((s) => s[0] === parte)?.[1] || '';
      return L.rigaOggetto({ o, segni, slot: L.tipoDi(L.luogo(o, d), d).k === 'indossato' ? (nomeParte ? { nome: nomeParte } : { manca: true }) : null, corpo });
    };
    const oggetti = L ? L.sezione({
      oggetti: d.oggetti, riga: rigaOggetto, dati: d, pg: id, sistema: 'dnd',
      aggiungi: (k) => `<button class="btn-mini" data-azione="dnd-aggiungi" data-id="${id}" data-lista="oggetti" data-dove="${k}" title="Aggiungi un oggetto qui">+</button>`,
      extra: (k) => {
        if (k !== 'indossato') return '';
        const fissi = [...d.armature.filter((a) => a.nome).map((a) => `🛡 ${esc(nomeArma(a))}`), ...(d.armi || []).filter((a) => a.nome).map((a) => `⚔ ${esc(nomeArma(a))}`)];
        return fissi.length ? `<div class="luogo-fissi" title="Armi e armature (si modificano nelle loro sezioni)">${fissi.map((x) => `<span class="luogo-fisso">${x}</span>`).join('')}</div>` : '';
      },
    }) : d.oggetti.map(rigaOggetto).join('');
    const sceltaArmatura = `<span class="pf-dal-wiki">dal manuale: <select id="dnd-scelta-armatura-${id}"><option value="">— scegli —</option>${['leggera', 'media', 'pesante', 'scudo'].map((t) => `<optgroup label="${t === 'scudo' ? 'Scudi' : `Armature ${t === 'leggera' ? 'leggere' : t === 'media' ? 'medie' : 'pesanti'}`}">${ARMATURE_BASE.filter((a) => a[1] === t).map((a) => `<option value="${esc(a[0])}">${esc(a[0])} (CA ${t === 'scudo' ? '+' : ''}${a[2]})</option>`).join('')}</optgroup>`).join('')}</select>
      <button class="btn-piccolo" data-azione="dnd-armatura-base" data-id="${id}">Aggiungi</button></span>`;
    const sintonia = d.oggetti.filter((o) => vuoleSintonia(o) && o.sintonizzato).length + d.armi.filter((a) => a.sintonizzato && OGG.ARMI[a.speciale]?.sint).length + d.armature.filter((a) => a.sintonizzato && OGG.ARMATURE[a.speciale]?.sint).length;
    const sceltaOggetto = `<span class="pf-dal-wiki">oggetto magico dal wiki: <input id="dnd-scelta-oggetto-${id}" list="dnd-oggetti-magici" class="pf-largo" placeholder="scrivi per cercare (${C.oggetti.length})">
      <button class="btn-piccolo" data-azione="dnd-oggetto-magico" data-id="${id}">Aggiungi</button></span>
      <datalist id="dnd-oggetti-magici">${C.oggetti.map((o) => `<option value="${esc(o[0])}">${esc(`${o[1]}, ${o[2]}${o[3] ? ', sintonia' : ''}`)}</option>`).join('')}</datalist>`;
    const corpoEquip = `<h4>Oggetti indossati</h4>${schemaSlotDnd(d)}
      <h4>Armature e scudi</h4>${armature || '<p class="muto">Nessuna (CA senza armatura).</p>'}<div class="pf-piede">${aggiungi('armature', 'Armatura o scudo')}${sceltaArmatura}</div>
      <h4>Oggetti <small class="${sintonia > 3 ? 'oltre' : 'muto'}">sintonia ${sintonia}/3</small> <small class="muto">· divisi per luogo</small></h4>${oggetti || '<p class="muto">Nessun oggetto.</p>'}<div class="pf-piede">${aggiungi('oggetti', 'Oggetto')}${sceltaOggetto}</div>
      ${sceltaCatalogo(p, d)}
      <div class="pf-riga"><label>mp ${num('monete|mp', d.monete.mp, 'class="pf-corto"')}</label><label>mo ${num('monete|mo', d.monete.mo, 'class="pf-corto"')}</label><label>ma ${num('monete|ma', d.monete.ma, 'class="pf-corto"')}</label><label>mr ${num('monete|mr', d.monete.mr, 'class="pf-corto"')}</label></div>`;

    // Progressione
    const corpoProg = d.classi.map((cl) => {
      const kk = classeDi(cl.nome);
      if (!kk?.righe?.length) return '';
      const L = n(cl.livello);
      return `<h4>${esc(kk.nome)} <small class="muto">livello ${L}</small></h4><div class="prog-scorri"><table class="prog-tabella"><thead><tr><th>Liv</th>${kk.colonne.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>
        ${kk.righe.map((r, i) => `<tr class="${i + 1 === L ? 'prog-attuale' : i + 1 > L ? 'prog-futuro' : ''}"><td><b>${i + 1}°</b></td>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }).join('') + "<p class=\"muto pf-aiuto\">Tabelle del Manuale del Giocatore (l'Artefice dal wiki Fandom italiano).</p>";

    return `<div ${window.SchedaParti.radice('dnd', 'pf1-scheda')} data-dnd-scheda="${id}">
      ${window.SchedaParti.testata({ sis: 'dnd', id, presenti: new Set(['personaggio', 'combattimento', 'abilita', 'equip', ...(corpoInc ? ['magia'] : []), ...(c.risorse.length ? ['classe'] : [])]), comandi: `<button data-azione="dnd-riposo-lungo" data-id="${id}" title="Riposo lungo: PF al massimo, metà dei dadi vita, slot, risorse, tiri contro la morte e un livello di indebolimento" aria-label="Riposo lungo">🌙 Riposo <span class="testo-medio">lungo</span></button>${GIOCATORE && mancaPerSalire(p, d).length ? '' : `<button class="primario" data-azione="dnd-livello-apri" data-id="${id}" title="Avanzamento guidato al livello successivo">⬆ Sali <span class="testo-stretto">di livello</span></button>`}`, menu: `<button data-azione="dnd-riposo-breve" data-id="${id}" title="Slot del patto e risorse che si recuperano con un riposo breve">☕ Riposo breve</button>` })}
      ${window.EffettiScontro.riquadro(d.effetti, 'dnd', esc, 'dnd-effetto-x', id)}
      ${salita?.pgId === id ? sezioneSalita(p, d, c) : ''}
      ${sezione('razza', 'Razza e background', corpoRazza)}
      ${sezione('classi', 'Classi e livelli', corpoClassi)}
      ${sezione('caratteristiche', 'Caratteristiche e tiri salvezza', `<div class="griglia-car">${car}</div>${notaTs ? `<p class="muto pf-aiuto">${esc(notaTs)}</p>` : ''}`)}
      ${sezione('salute', 'Salute', corpoSalute, `<span class="ts-sommario">PF <b>${c.pfAtt}${n(d.pf.temp) ? `+${n(d.pf.temp)}` : ''}/${c.pfMax}</b>${d.ispirazione ? ' · ✨ ispirazione' : ''}${n(d.indebolimento) ? ` · indebolimento ${d.indebolimento}` : ''}${d.condizioni.length ? ` · ${esc(d.condizioni.join(', '))}` : ''}</span>`)}
      ${sezione('difese', 'Difese', corpoDifese, `<span class="ts-sommario">CA <b>${c.ca}</b> · iniz. <b>${segno(c.iniz)}</b></span>`)}
      ${c.risorse.length ? sezione('risorse', 'Risorse di classe', corpoRisorse(p, d, c)) : ''}
      ${livDruido(d) >= 2 || c.forma ? sezione('forma', 'Forma Selvatica', boxForma(p, d, c), `<span class="ts-sommario">${c.forma ? `🐾 <b>${esc(c.forma.nome)}</b>` : usiForma(c, d) === Infinity ? 'usi illimitati' : `usi <b>${usiForma(c, d)}/2</b>`}</span>`) : ''}
      ${sezione('abilita', 'Abilità', corpoAbil)}
      ${sezione('attacchi', 'Attacchi', corpoAttacchi)}
      ${corpoInc ? sezione('incantesimi', 'Incantesimi', corpoInc) : ''}
      ${sezione('capacita', 'Privilegi, talenti e capacità', corpoCap)}
      ${sezione('progressione', 'Progressione di classe', corpoProg)}
      ${sezione('equip', 'Equipaggiamento', corpoEquip)}
    </div>`;
  }

  // Risorse di classe: pallini per gli usi (fino a 20), un campo numerico per le riserve grandi (Imposizione delle Mani)
  // Talenti da scegliere: senza il prerequisito o già presi non si possono prendere
  function opzTalenti(d, c, sel = '') {
    const presi = new Set(talentiDi(d).map((y) => y.nome));
    return Object.keys(PRIV.TALENTI).map((nome) => {
      const manca = mancaTalento(nome, c), gia = presi.has(nome) && !PRIV.TALENTI[nome].piu;
      return `<option value="${esc(nome)}" ${manca || gia ? 'disabled' : ''} ${nome === sel ? 'selected' : ''}>${esc(nome)}${gia ? ' (già preso)' : manca ? ` (serve ${esc(manca)})` : ''}</option>`;
    }).join('');
  }
  // Menu delle scelte di un talento o di un privilegio; attr = attributi con {i} al posto del numero
  function menuScelte(da, quante, prese, attr, altro = '') {
    return Array.from({ length: quante }, (_, i) => { const v = prese[i] || ''; return `<select ${attr.replace('{i}', i)}>${opz([['', '— scegli —'], ...da.filter((o) => o === v || !prese.slice(0, quante).includes(o)).map((o) => [o, o]), ...(altro ? [[altro, altro]] : []), ...(v && !da.includes(v) && v !== altro ? [[v, v]] : [])], v)}</select>`; }).join(' ');
  }
  // Pulsante «Usa» di un privilegio: costo, dadi o PF
  function tastoUsa(p, d, c, chiave) {
    const u = c.usabili[chiave];
    if (!u) return '';
    const r = u.manovra ? null : u.usa && c.risorse.find((x) => x.chiave === u.usa[0]);
    const dadoM = u.manovra ? pagaManovra(c, d)?.dado || dadiManovra(c)[0]?.dado || '' : '';
    const costo = u.manovra ? `un dado di superiorità${dadoM ? ` (${dadoM})` : ''}` : u.usa && r ? `${u.usa[1]} ${r.nome}${r.max ? `, ne restano ${Math.max(0, r.max - n(d.risorseUsate[r.chiave]))} su ${r.max}` : ''}` : '';
    const cosa = u.cura ? `❤ +${u.cura} PF` : u.temp ? `🛡 ${u.temp} PF temporanei` : u.manovra ? `🎲 ${dadoM}${u.piu ? segno(u.piu) : ''}` : u.dadi ? `🎲 ${u.dadi}` : '✨ Usa';
    const finito = u.manovra ? !pagaManovra(c, d) : r && r.max && r.max - n(d.risorseUsate[r.chiave]) < u.usa[1];
    return `<button class="btn-piccolo" data-azione="dnd-usa" data-id="${p.id}" data-voce="${esc(chiave)}" ${finito ? 'disabled' : ''} title="${esc([u.et, costo && `costa ${costo}`].filter(Boolean).join(' · ') || u.nome)}">${esc(cosa)}</button>${u.usa && !u.manovra && r && r.nome !== u.nome ? ` <small class="muto">${u.usa[1]} ${esc(r.nome)}</small>` : ''}`;
  }
  // Dadi di superiorità: quelli del Maestro di Battaglia, poi quello del talento Adepto Marziale
  const dadiManovra = (c) => ['superiorita', 'talento-adepto marziale'].map((k) => c.risorse.find((x) => x.chiave === k)).filter(Boolean).map((x) => ({ ...x, dado: `1${x.nota.match(/d\d+/)[0]}` }));
  const pagaManovra = (c, d) => dadiManovra(c).find((x) => n(d.risorseUsate[x.chiave]) < x.max) || null;
  function rigaTalento(p, d, c, x) {
    if (x.tipo === 'Tratto razziale' || x.tipo === 'Background') return '';
    const nome = PRIV.talento(x.nome), t = PRIV.TALENTI[nome];
    if (!t) return '';
    const manca = mancaTalento(nome, c);
    const testo = val(t.r, { liv: c.liv, comp: c.comp, m: c.m, p: c.punteggio, cd: (s) => 8 + c.comp + c.m[s] });
    const attr = `data-dnd-scelta="talento" data-id="${p.id}" data-k="${esc(x.id)}" data-i="{i}"`;
    const da = !t.scelta ? [] : t.scelta.da === 'armi' ? ARMI_BASE.map((a) => a[0]) : Array.isArray(t.scelta.da) ? t.scelta.da : Object.keys(t.scelta.da);
    const manovre = t.scelta?.da === PRIV.MANOVRE ? (x.scelte || []).filter((m) => PRIV.MANOVRE[m]) : [];
    return `<div class="priv-voce">${esc(testo)}
      ${t.car ? `<label>+1 a ${t.car.length > 1 || !x.car ? `<select data-dnd="capacita#${esc(x.id)}|car" data-id="${p.id}" data-ridisegna-dnd>${opz([['', '— scegli —'], ...t.car.map((s) => [s, NOMI_CAR[s]]), [GIA, 'già scritto nei punteggi']], x.car || '')}</select>` : x.car === GIA ? `${t.car.map((s) => NOMI_CAR[s]).join()} <small class="muto">(già scritto nei punteggi)</small>` : `<b>${NOMI_CAR[x.car] || ''}</b> <small class="muto">(già contato)</small>`}</label>` : ''}
      ${t.scelta ? `<span class="priv-scelta"><span class="muto">${esc(t.scelta.et)}</span> ${menuScelte(da, t.scelta.quante, x.scelte || [], attr, t.scelta.altro)}</span>` : ''}
      ${c.usabili[`talento:${nome}`] ? tastoUsa(p, d, c, `talento:${nome}`) : ''}
      ${manovre.map((m) => `<div class="priv-opzione"><b>${esc(m)}</b> ${esc(PRIV.MANOVRE[m].r)} ${tastoUsa(p, d, c, `manovra:${m}`)}</div>`).join('')}
      ${manca ? `<div class="oltre pf-mini">⚠ Prerequisito: ${esc(manca)}</div>` : ''}</div>`;
  }
  const input = (percorso, v, attr, id) => `<input data-dnd="${esc(percorso)}" data-id="${id}" value="${esc(v)}" ${attr}>`;
  // Ranger: prove con vantaggio sul nemico prescelto e con competenza doppia nel terreno prescelto
  const doppia = (c, a) => c.abil[a].comp && !c.abil[a].maestria;
  function tiriRanger(p, c, quali) {
    const abil = quali === 'nemico' ? ['Sopravvivenza', 'Arcano', 'Natura', 'Religione', 'Storia'] : ABILITA.filter((a) => ['INT', 'SAG'].includes(ABIL_CAR[a]) && doppia(c, a));
    if (!abil.length) return '<small class="muto">Nessuna abilità di Intelligenza o Saggezza con competenza.</small>';
    return `<span class="muto">${quali === 'nemico' ? 'Con vantaggio' : 'Nel terreno'}</span> ${abil.map((a) => `<button class="btn-piccolo" data-azione="dnd-tira" data-id="${p.id}" data-tiro="${quali}:${esc(a)}" title="${quali === 'nemico' ? 'Contro un nemico prescelto: vantaggio' : 'Nel terreno prescelto: competenza doppia'}">🎲 ${esc(a)} ${segno(c.abil[a].tot + (quali === 'terreno' ? c.comp : 0))}</button>`).join(' ')}`;
  }
  // Stregone: punti rimasti e scambio tra punti e slot
  const puntiStreg = (c, d) => { const r = c.risorse.find((x) => x.chiave === 'stregoneria'); return r ? { max: r.max, resto: Math.max(0, r.max - n(d.risorseUsate.stregoneria)) } : null; };
  const tastoFonte = (p, d, c) => { const q = puntiStreg(c, d); return q ? `<button class="btn-piccolo" data-azione="dnd-fonte" data-id="${p.id}" title="Incantesimi Flessibili, azione bonus: punti in uno slot o uno slot in punti">⇄ Punti e slot</button> <small class="muto">${q.resto}/${q.max} punti</small>` : ''; };
  // Metamagie scelte, accanto agli incantesimi e nel tracker
  function rigaMetamagia(p, d, c) {
    const q = puntiStreg(c, d), m = Object.entries(c.usabili).filter(([, u]) => u.metamagia);
    if (!q || !m.length) return '';
    return `<small class="muto" title="Punti stregoneria rimasti">metamagia (${q.resto})</small> ${m.map(([k, u]) => `<button class="btn-piccolo" data-azione="dnd-usa" data-id="${p.id}" data-voce="${esc(k)}" ${q.resto < u.usa[1] ? 'disabled' : ''} title="${esc(`${u.r}${u.livelli ? '' : ` · ${u.usa[1]} punt${u.usa[1] === 1 ? 'o' : 'i'}`}`)}">${esc(u.nome.replace(/^Incantesimo /, ''))} <small>${u.livelli ? 'liv.' : u.usa[1]}</small></button>`).join(' ')}`;
  }
  // Privilegi della sottoclasse ottenuti finora, con scelte e pulsanti
  function boxSottoclasse(p, d, c, b) {
    const id = p.id;
    if (!b.voci.length) return '';
    return `<h4>${esc(b.nome)} <small class="muto">${b.base ? 'scelte di classe' : esc(b.classe.toLowerCase())}</small></h4>${b.voci.map((v) => `<div class="priv-voce"><b>${esc(v.nome)}</b> <small class="muto">${v.l}°</small> ${esc(v.testo)} ${v.azioni.map((k) => tastoUsa(p, d, c, k)).join(' ')}${v.fonte ? tastoFonte(p, d, c) : ''}
      ${v.scelta ? `<span class="priv-scelta"><span class="muto">${esc(v.scelta.et)}</span> ${menuScelte(v.scelta.opzioni, v.scelta.quanteOra, scelteDi(d, v.scelta.k), `data-dnd-scelta="sotto" data-id="${id}" data-k="${esc(v.scelta.k)}" data-i="{i}"`)}</span>` : ''}
      ${(v.prese || []).filter((y) => y.testo || y.chiave).map((y) => `<div class="priv-opzione">${v.prese.length > 1 || y.chiave ? `<b>${esc(y.nome)}</b> ` : ''}${esc(y.testo)} ${y.chiave ? tastoUsa(p, d, c, y.chiave) : ''}</div>`).join('')}
      ${v.nota ? `<label class="priv-scelta"><span class="muto">Note</span> ${input(`noteScelte|${v.scelta.k}`, d.noteScelte[v.scelta.k] || '', `class="pf-largo" placeholder="${esc(v.nota)}"`, id)}</label>` : ''}
      ${v.tiri && v.prese.length ? `<span class="priv-scelta">${tiriRanger(p, c, v.tiri)}</span>` : ''}
      ${v.portento ? `<span class="priv-scelta">${d.portento.length ? d.portento.map((y, i) => `<button class="btn-piccolo" data-azione="dnd-portento-usa" data-id="${id}" data-i="${i}" ${y.usato ? 'disabled' : ''} title="${y.usato ? 'Già usato' : 'Usa questo risultato al posto di un tiro'}">🔮 ${y.v}${y.usato ? ' ✔' : ''}</button>`).join(' ') : `<button class="btn-piccolo" data-azione="dnd-portento" data-id="${id}" title="Dopo un riposo lungo">🎲 Tira i portenti (${v.portento}d20)</button>`}</span>` : ''}</div>`).join('')}`;
  }
  function corpoRisorse(p, d, c) {
    const id = p.id;
    const righe = c.risorse.map((x) => {
      const usati = n(d.risorseUsate[x.chiave]);
      const resto = Math.max(0, x.max - usati);
      const quando = x.riposo === 'breve' ? 'riposo breve' : x.riposo === 'lungo' ? 'riposo lungo' : '';
      let ctrl = '';
      if (x.max > 20 || x.numero) ctrl = `<label>restano <input type="number" class="pf-corto" min="0" max="${x.max}" value="${resto}" data-dnd-risorsa="${esc(x.chiave)}" data-id="${id}" data-max="${x.max}"> / ${x.max}</label>`;
      else if (x.max) ctrl = `<span class="pf-pallini">${Array.from({ length: x.max }, (_, i) => `<button class="pallino${i < usati ? ' usato' : ''}" data-azione="dnd-risorsa" data-id="${id}" data-k="${esc(x.chiave)}" data-i="${i + 1}" title="${i < usati ? 'Usato' : 'Disponibile'}"></button>`).join('')}</span> <b>${resto}/${x.max}</b>`;
      return `<div class="pf-riga dnd-risorsa"><b>${esc(x.nome)}</b> ${ctrl} ${quando ? `<small class="muto">si recupera con un ${quando}</small>` : ''} ${x.nota ? `<span class="muto">· ${esc(x.nota)}</span>` : ''}</div>`;
    }).join('');
    return `${righe}<p class="muto pf-aiuto">Clicca un pallino per segnare un uso (o per toglierlo). I riposi nella sezione Salute le ricaricano.</p>`;
  }

  // ---- Salita di livello ----
  function anteprimaSalita(p, d, c) {
    let esistente = d.classi.find((x) => x.id === salita.classe);
    let k = classeDi(esistente ? esistente.nome : salita.classe);
    // Classe tolta dalla scheda col pannello aperto, o ancora senza nome: si passa alla prima riconosciuta
    if (!k) { esistente = d.classi.find((x) => classeDi(x.nome)); salita.classe = esistente?.id || 'Guerriero'; k = classeDi(esistente?.nome || 'Guerriero'); }
    const prima = esistente ? n(esistente.livello) : 0;
    const dopo = prima + 1;
    const livTot = c.liv + 1;
    const iP = (k?.colonne || []).findIndex((x) => /Privileg/i.test(x));
    const riga = k?.righe?.[dopo - 1];
    const privilegi = iP >= 0 && riga ? String(riga[iP]).split(/,\s*/).map((x) => x.replace(/"/g, '').trim()).filter((x) => x && !/^[-—─]+$/.test(x)) : [];
    const asi = privilegi.some((x) => /Aumento dei Punteggi/i.test(x));
    const pf = (c.liv === 0 ? k.dado : d.pf.metodo === 'massimo' ? k.dado : Math.floor(k.dado / 2) + 1) + c.m.COS + (d.razza.sotto === 'Nano delle Colline' ? 1 : 0)
      + (k.nome === 'Stregone' && /Discendenza Draconica/i.test(esistente?.sottoclasse || '') ? 1 : 0) + (haTal(d, 'Robusto') ? 2 : 0);
    // Multiclasse: minimi di 13 della nuova classe e di quelle attuali; competenze ridotte della nuova classe
    const nuova = !esistente && d.classi.length > 0;
    const vietato = nuova ? multiclasseVietato(d, c.punteggio, k.nome) : [];
    const cm = nuova ? COMPETENZE[k.nome]?.multi : null;
    const NOMI_ARM = { leggera: 'armature leggere', media: 'armature medie', pesante: 'armature pesanti', scudo: 'scudi' };
    const NOMI_ARMI = { semplice: 'armi semplici', guerra: 'armi da guerra' };
    const compMulti = cm ? [...cm.armature.map((x) => NOMI_ARM[x] || x), ...cm.armi.map((x) => NOMI_ARMI[x] || x.toLowerCase()), ALTRO_MULTI[k.nome] || ''].filter(Boolean) : null;
    // Privilegi della sottoclasse (quella già scelta o quella che si sta scegliendo)
    const st = dopo >= k.sotto ? PRIV.sottoclasse(k.nome, esistente?.sottoclasse || (dopo === k.sotto ? salita.sottoclasse : '')) : null;
    const nuovi = st ? st.priv.filter((v) => v.l === dopo).map((v) => v.n) : [];
    // Scelte in più a questo livello (suppliche, metamagia, manovre, nemici…)
    const w = warlockDi(d);
    const xL = (L) => ({ L, liv: livTot, comp: c.comp, m: c.m, p: c.punteggio, patto: w.patto, suppliche: w.suppliche, scelte: (y) => scelteDi(d, y) });
    const quante = (v, L) => (L >= v.l ? val(v.scelta.quante, xL(L)) : 0);
    const inPiu = [...(PRIV.PER_CLASSE?.[k.nome] || []), ...(st?.priv || [])].filter((v) => v.scelta && !v.scelta.facoltativa && !v.se && quante(v, dopo) > quante(v, dopo - 1)).map((v) => `${v.n}: ${quante(v, dopo) - quante(v, dopo - 1)} da scegliere`);
    return { inPiu, st, nuovi, k, esistente, dopo, livTot, privilegi, asi, pf, compPrima: c.comp, compDopo: competenza(livTot), sotto: dopo === k.sotto, nuova, vietato, compMulti };
  }
  // Scheda del giocatore (kit): si sale di livello solo dopo aver completato quello attuale. Restituisce cosa manca.
  const GIOCATORE = !!window.MODALITA_GIOCATORE && !window.gdr;
  function mancaPerSalire(p, d) {
    const manca = [];
    const razza = razzaDi(d);
    if (!razza) manca.push('scegli la razza');
    else if (Object.keys(razza.sotto || {}).length && !d.razza.sotto) manca.push('scegli la sottorazza');
    if (!d.background) manca.push('scegli il background');
    if (!d.classi.length || !d.classi.some((cl) => classeDi(cl.nome))) { manca.push('scegli la classe di 1° livello'); return manca; }
    for (const cl of d.classi) {
      const kk = classeDi(cl.nome);
      if (kk && n(cl.livello) >= n(kk.sotto) && n(kk.sotto) > 0 && !String(cl.sottoclasse || '').trim()) manca.push(`scegli la sottoclasse di ${kk.nome} (dal ${kk.sotto}° livello)`);
    }
    // Abilità di classe scelte (oltre a quelle di background e razza) e talento dell'umano variante
    const k0 = classeDi(d.classi[0]?.nome);
    if (k0) {
      const scelte = k0.abil.filter((a) => d.abil[a]?.comp && !(d.bgAbil || []).includes(a) && !(razza?.abil || []).includes(a)).length;
      if (scelte < k0.quante) manca.push(`scegli le abilità di classe (${scelte}/${k0.quante})`);
      // Multiclasse: bardo, ladro e ranger presi dopo la prima classe danno un'abilità in più ciascuno
      const extra = d.classi.slice(1).filter((cl) => COMPETENZE[classeDi(cl.nome)?.nome]?.multi?.abil).length;
      const tutte = ABILITA.filter((a) => d.abil[a]?.comp && !(d.bgAbil || []).includes(a) && !(razza?.abil || []).includes(a)).length;
      if (extra && scelte >= k0.quante && tutte < k0.quante + extra) manca.push(`scegli l'abilità del multiclasse (${tutte - k0.quante}/${extra})`);
    }
    if (razza?.talento && !d.capacita.some((x) => x.tipo === 'Talento' && x.nome && !/^Talento \(livello/.test(x.nome))) manca.push("scegli il talento dell'umano (variante)");
    for (const x of d.capacita || []) {
      const m = String(x.nome || '').match(/^Talento \(livello (\d+)\)$/);
      if (m) manca.push(`scegli quale talento hai preso al ${m[1]}° livello (in "Privilegi, talenti e capacità")`);
    }
    for (const y of talentiDi(d)) {
      if (y.t.car && !y.x.car) manca.push(`scegli la caratteristica del talento ${y.nome}`);
      if (y.t.scelta && (y.x.scelte || []).filter(Boolean).length < y.t.scelta.quante) manca.push(`completa le scelte del talento ${y.nome}`);
    }
    for (const b of calcola(p).privilegi) for (const v of b.voci) if (v.scelta && !v.scelta.facoltativa && v.prese.length < Math.min(v.scelta.quanteOra, v.scelta.opzioni.length)) manca.push(`${v.nome} (${b.nome}): ${v.scelta.et.toLowerCase()} ${v.prese.length}/${v.scelta.quanteOra}`);
    return manca;
  }
  const boxDaCompletare = (manca, liv) => (manca.length ? `<div class="pannello pf-da-completare"><b>${liv ? `Per completare il ${liv}° livello` : 'Per iniziare'}</b>${liv ? ' (poi potrai salire al successivo)' : ''}:<ul>${manca.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');
  function sceltaTalento(d, c) {
    const t = PRIV.TALENTI[salita.nomeTalento];
    return `<div class="pf-riga"><label>Talento <select data-dnd-salita="nomeTalento"><option value="">— lo scelgo dopo —</option>${opzTalenti(d, c, salita.nomeTalento)}</select></label>
      ${t?.car?.length > 1 ? `<label>+1 a <select data-dnd-salita="carTalento">${opz([['', '— scegli —'], ...t.car.map((s) => [s, NOMI_CAR[s]])], salita.carTalento || '')}</select></label>` : t?.car ? `<span class="muto">+1 a ${NOMI_CAR[t.car[0]]}</span>` : ''}</div>
      ${t ? `<p class="muto pf-aiuto">${esc(val(t.r, { liv: c.liv + 1, comp: c.comp, m: c.m, p: c.punteggio, cd: (s) => 8 + c.comp + c.m[s] }))}</p>` : ''}`;
  }
  function sezioneSalita(p, d, c) {
    const a = anteprimaSalita(p, d, c);
    const id = p.id;
    const opzClassi = [...d.classi.filter((x) => classeDi(x.nome)).map((x) => [x.id, `${x.nome} ${x.livello} → ${n(x.livello) + 1}`]), ...Object.keys(BASE).filter((x) => !d.classi.some((y) => classeDi(y.nome)?.nome === x))
      .map((x) => [x, `${x} (nuova, 1°)${d.classi.length && multiclasseVietato(d, c.punteggio, x).length ? ' — prerequisiti mancanti' : ''}`])];
    const sc = salita.car || [];
    return `<div class="pannello salita"><div class="pf-riga"><h3>⬆ Sali al livello ${a.livTot}</h3>
        <label>Classe <select data-dnd-salita="classe">${opz(opzClassi, salita.classe)}</select></label>
        <button class="btn-x" data-azione="dnd-livello-chiudi" title="Annulla">×</button></div>
      ${a.livTot > 20 ? '<p class="oltre">Già al 20° livello.</p>' : `<div class="salita-griglia">
        <div><h4>Cosa ottieni</h4><ul>
          <li><b>${esc(a.k.nome)} ${a.dopo}°</b> · livello del personaggio ${a.livTot}</li>
          <li><b>+${a.pf} PF</b> (d${a.k.dado} ${c.liv === 0 ? 'massimo' : d.pf.metodo} + COS) · un dado vita d${a.k.dado} in più</li>
          ${a.compDopo > a.compPrima ? `<li>Bonus di competenza <b>${segno(a.compDopo)}</b></li>` : ''}
          ${a.compMulti ? `<li>Competenze del multiclasse: <b>${esc(a.compMulti.length ? a.compMulti.join(', ') : 'nessuna')}</b> <small class="muto">(non tutte quelle della classe; niente tiri salvezza né equipaggiamento iniziale)</small></li>` : ''}
          <li>${a.privilegi.length ? `Privilegi: <b>${esc(a.privilegi.join(', '))}</b>` : 'Nessun privilegio nuovo in tabella'}</li>
          ${a.nuovi.length ? `<li>${esc(a.st.nome)}: <b>${esc(a.nuovi.join(', '))}</b></li>` : ''}
        </ul></div>
        <div><h4>Scelte da fare</h4><ul>
          ${a.vietato.length ? `<li class="oltre">⚠ <b>Multiclasse non possibile</b>: ${esc(a.vietato.join('; '))}. Servono i minimi sia della nuova classe sia di quelle che hai già.</li>` : ''}
          ${a.sotto && !a.esistente?.sottoclasse ? `<li><label><b>Sottoclasse</b> <select data-dnd-salita="sottoclasse">${opz([['', '— la scelgo dopo —'], ...(a.k.sottoclassi || []).map((x) => [x, x])], salita.sottoclasse || '')}</select></label></li>` : ''}
          ${a.asi ? `<li><b>Aumento dei punteggi di caratteristica</b>: +2 a una o +1 a due (oppure un talento al posto dell'aumento)
            <div class="pf-riga">${CARS.map((s) => `<label class="pf-chk"><input type="checkbox" data-azione="dnd-salita-car" data-car="${s}" ${sc.filter((x) => x === s).length ? 'checked' : c.naturale[s] >= c.maxCar[s] ? `disabled title="Già al massimo di ${c.maxCar[s]}"` : ''}> ${s} <small class="muto">${c.naturale[s]}</small>${sc.filter((x) => x === s).length === 2 ? ' +2' : ''}</label>`).join('')}
            <button class="btn-mini" data-azione="dnd-salita-car-doppio" title="+2 alla stessa caratteristica: spunta una caratteristica e premi">+2</button> <span class="muto">${sc.length}/2 punti</span>
            <label class="pf-chk"><input type="checkbox" data-azione="dnd-salita-talento" ${salita.talento ? 'checked' : ''}> prendo un talento</label></div>${salita.talento ? sceltaTalento(d, c) : ''}</li>` : ''}
          ${a.inPiu.length && a.dopo <= 20 ? `<li><b>${esc(a.inPiu.join(' · '))}</b></li>` : ''}
          ${a.privilegi.length || a.inPiu.length ? '<li>Le scelte dei nuovi privilegi si fanno in "Privilegi, talenti e capacità"</li>' : ''}
        </ul></div></div>
      <div class="pf-piede"><button class="primario" data-azione="dnd-livello-conferma" data-id="${id}" ${a.vietato.length ? 'disabled title="Mancano i prerequisiti del multiclasse"' : a.asi && !salita.talento && sc.length !== 2 ? 'disabled title="Assegna i 2 punti o scegli un talento"' : ''}>Conferma il livello ${a.livTot}</button></div>`}
    </div>`;
  }

  // ---- Slot e tiri degli incantesimi ----
  // Slot utilizzabili per un incantesimo: i normali dal livello richiesto in su, quelli del patto e l'Arcanum Mistico del warlock
  function slotPer(c, d, livello, classe = '') {
    const o = c.slot.map((tot, i) => ({ v: String(i + 1), liv: i + 1, resto: tot - n(d.slotUsati[i + 1]), nome: `slot di ${i + 1}°` })).filter((x) => x.liv >= livello && x.resto > 0);
    const patto = c.patto && c.patto.livello >= livello && c.patto.slot > n(d.pattoUsati) ? [{ v: 'patto', liv: c.patto.livello, resto: c.patto.slot - n(d.pattoUsati), nome: `slot del patto di ${c.patto.livello}°` }] : [];
    if (classe === 'Warlock' && livello >= 6) {
      const a = c.risorse.find((x) => x.chiave === `arcanum${livello}`);
      return a && n(d.risorseUsate[a.chiave]) < a.max ? [{ v: 'arcanum', liv: livello, resto: 1, nome: `Arcanum Mistico di ${livello}°` }] : [];
    }
    return classe === 'Warlock' ? [...patto, ...o] : [...o, ...patto];
  }
  const usaSlot = (d, x) => {
    if (x.v === 'patto') d.pattoUsati = n(d.pattoUsati) + 1;
    else if (x.v === 'arcanum') d.risorseUsate[`arcanum${x.liv}`] = 1;
    else if (x.v === 'supplica') { d.pattoUsati = n(d.pattoUsati) + 1; d.risorseUsate[x.unica] = 1; }
    else if (!['rituale', 'volonta'].includes(x.v)) d.slotUsati[x.v] = n(d.slotUsati[x.v]) + 1;
  };
  const MODO_INC = { volonta: 'A volontà, senza slot', una: 'Una volta per riposo lungo, con uno slot del patto', rituale: 'Solo come rituale', famiglio: 'Anche come rituale' };
  const RITUALI = ['Artefice', 'Bardo', 'Chierico', 'Druido', 'Mago']; // classi che lanciano i rituali
  // Finestra con i modi di pagare: ogni pulsante ripete l'azione con data-slot
  function chiediSlot(titolo, testo, azione, dataset, opzioni, extra = '') {
    document.getElementById('st-overlay')?.remove();
    const attr = Object.entries(dataset).filter(([k]) => ['id', 'inc', 'voce'].includes(k)).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    const ov = document.createElement('div');
    ov.id = 'st-overlay';
    ov.innerHTML = `<div class="info-box ia-box" role="dialog" aria-label="${esc(titolo)}">
      <div class="info-testa"><h2>${esc(titolo)}</h2><button class="btn-x" data-azione="lancio-chiudi" title="Annulla">×</button></div>
      <div class="info-corpo"><p class="muto">${esc(testo)}</p>${extra}
        <div class="pf-piede dnd-slot-scelta">${opzioni.map((x, i) => `<button class="${i ? '' : 'primario'}" data-azione="${azione}" ${attr} data-slot="${x.v}">${esc(x.nome[0].toUpperCase() + x.nome.slice(1))}${x.dadi ? ` · <b>${esc(x.dadi)}</b>` : ''}${x.resto ? ` <small>(${x.resto === 1 ? 'ne resta 1' : `ne restano ${x.resto}`})</small>` : ''}</button>`).join('')}</div>
        <div class="pf-piede"><button data-azione="lancio-chiudi">Annulla</button></div></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
  }
  // Danni e cure di un incantesimo con lo slot dell'ultimo lancio
  const tiriInc = (c, d, s, slot = n(s.slot)) => {
    const x = c.incantatori.find((y) => y.classe === s.classe);
    const tiri = DANNI.tiri(s.nome, { base: s.livello, slot: Math.max(s.livello, slot), liv: c.liv, mod: x ? c.m[x.car] : 0, agonizzante: c.occulto.suppliche.includes('Deflagrazione Agonizzante') || d.capacita.some((y) => /deflagrazione agonizzante/i.test(y.nome || '')) ? c.m.CAR : 0 });
    if (s.nome === 'Deflagrazione Occulta') { const q = [c.occulto.suppliche.includes('Deflagrazione Respingente') && 'spinge di 3 m', c.occulto.suppliche.includes('Lancia Occulta') && 'gittata 90 m'].filter(Boolean); if (q.length) for (const r of tiri) r.nota = [r.nota, ...q].filter(Boolean).join(' · '); }
    return potenzia(tiri, c, s, Math.max(s.livello, slot));
  };
  // Privilegi e talenti sui danni e sulle cure: il bonus va a un solo tiro (con più raggi o dardi lo ricorda la nota)
  const somma = (espr, b) => { const m = espr.match(/^(.*?)(?:\+(\d+))?$/); return /^\d+$/.test(espr) ? String(Number(espr) + b) : `${m[1]}${n(m[2]) + b ? segno(n(m[2]) + b) : ''}`; };
  function potenzia(tiri, c, s, slot) {
    const g = c.magia, scuola = incantesimoDi(s.nome)?.scuola || '';
    let dato = false;
    return tiri.map((r) => {
      let { espr, meta, nota = '' } = r;
      if (r.come === 'cura' && s.livello > 0 && s.nome !== 'Aiuto') {
        if (g.suprema) espr = String(espr.split('+').reduce((a, t) => { const q = t.match(/^(\d*)d(\d+)/); return a + (q ? Number(q[1] || 1) * Number(q[2]) : Number(t) || 0); }, 0));
        if (g.vita) espr = somma(espr, 2 + slot);
        return { ...r, espr };
      }
      if (!r.t || r.conta || !['att', 'ts', ''].includes(r.come)) return r;
      if (!dato) {
        const b = (s.classe === 'Chierico' && s.livello === 0 ? g.potenti : 0) + (s.classe === 'Mago' && /invocazione/i.test(scuola) ? g.invocazione : 0)
          + (g.affinita && new RegExp(g.affinita.tipo, 'i').test(r.t) ? g.affinita.v : 0);
        if (b && r.colpi) nota = [nota, `+${b} a uno solo`].filter(Boolean).join(' · ');
        else if (b) espr = somma(espr, b);
        if (b) dato = true;
      }
      if (g.trucchettoPotente && s.classe === 'Mago' && s.livello === 0 && r.come === 'ts') meta = true;
      if (g.adepto.some((t) => new RegExp(t, 'i').test(r.t))) espr = espr.replace(/(\d*d\d+)(?![\dr])/g, '$1m2');
      return { ...r, espr, meta, nota, critico: r.critico ? DANNI.critico(espr) : '' };
    });
  }
  // Riga con i tiri di un incantesimo, nella scheda e nel tracker
  function rigaTiriInc(p, c, d, s) {
    const x = c.incantatori.find((y) => y.classe === s.classe);
    const b = (cosa, testo, titolo) => `<button class="btn-piccolo comb-tiro" data-azione="dnd-tira" data-id="${p.id}" data-tiro="inc:${esc(s.id)}:${cosa}" title="${esc(titolo)}">${testo}</button>`;
    const righe = tiriInc(c, d, s);
    const voci = righe.map((r, i) => {
      const cosa = r.come === 'cura' ? 'PF recuperati' : r.come === 'temp' ? 'PF temporanei' : r.t;
      const fisso = !/d/.test(r.espr);
      const note = [r.colpi ? `per ciascuno dei ${r.colpi} ${r.unita}` : '', r.come === 'ts' ? `TS ${NOMI_CAR[r.car]} CD ${x?.cd ?? '?'}${r.meta ? ', metà se riesce' : ', niente se riesce'}` : '', r.come === 'arma' ? 'in più al colpo con l\'arma' : '', r.nota || ''].filter(Boolean).join(' · ');
      return `<span class="dnd-tiro-inc">${r.nome ? `<small class="muto">${esc(r.nome)}</small> ` : ''}${fisso ? `<b>${esc(r.espr)}</b> ${esc(cosa)}` : b(i, `${r.come === 'cura' || r.come === 'temp' ? '❤' : '🎲'} ${esc(r.espr)} ${esc(cosa)}`, 'Tira')}${r.critico && !fisso ? b(`${i}c`, '💥', `Colpo critico: ${r.critico}`) : ''}${note ? ` <small class="muto">${esc(note)}</small>` : ''}</span>`;
    }).join('');
    return `${righe.some((r) => r.come === 'att') ? b('att', `Colpire ${segno(x?.attacco ?? 0)}${x?.dado || ''}`, 'Attacco con incantesimo (Maiusc = vantaggio, Ctrl = svantaggio)') : ''}${voci}`;
  }
  // Riquadro dell'incantesimo aperto: si cambia lo slot senza consumarlo
  function riquadroTiri(p, c, d) {
    const s = d.incantesimi.find((x) => x.id === d.incAperto);
    if (!s || !DANNI.VOCI[s.nome]) return '';
    const maxL = Math.max(s.livello, c.slot.length, c.patto?.livello || 0, n(s.slot));
    return `<div class="pf-box dnd-tiri-inc"><div class="pf-riga"><b>${esc(s.nome)}</b>
      ${s.livello ? `<label>con uno slot di <select data-dnd="incantesimi#${esc(s.id)}|slot" data-id="${p.id}" data-tipo="numero" data-ridisegna-dnd>${opz(Array.from({ length: maxL - s.livello + 1 }, (_, i) => [s.livello + i, `${s.livello + i}°`]), Math.max(s.livello, n(s.slot)))}</select></label>` : '<small class="muto">trucchetto</small>'}
      <button class="btn-x" data-azione="dnd-inc-apri" data-id="${p.id}" data-inc="${esc(s.id)}" title="Chiudi">×</button></div>
      <div class="pf-riga">${rigaTiriInc(p, c, d, s)}</div></div>`;
  }

  // ---- Tiri ----
  // Maiusc = vantaggio (2d20, il più alto), Ctrl = svantaggio (il più basso)
  let modoTiro = '';
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-azione="dnd-tira"]')) modoTiro = e.shiftKey ? 'kh1' : e.ctrlKey ? 'kl1' : ''; }, true);
  function tira(p, chiave) {
    const c = calcola(p);
    const d = dati(p);
    const [tipo, arg] = chiave.split(/:(.*)/s);
    // Vantaggio e svantaggio (tasti ed effetti dello scontro) si annullano; dado: «+1d4» di Benedizione
    // regola = [tipo, caratteristica, abilità] per condizioni, indebolimento e armatura
    const t = (b, et, dado = '', chiavi = [], regola = null, critico = 0) => {
      const { piu, meno } = c.E.modi(chiavi);
      const r = regola ? c.modi(...regola) : { piu: [], meno: [], fallisce: [] };
      const modo = (modoTiro === 'kh1' || piu || r.piu.length ? 1 : 0) - (modoTiro === 'kl1' || meno || r.meno.length ? 1 : 0);
      const perche = modo > 0 ? r.piu : modo < 0 ? r.meno : [];
      if (r.fallisce.length) et += ` · fallisce comunque: ${r.fallisce.join(', ')}`;
      return ctx.eseguiTiro(`${modo ? `2d20${modo > 0 ? 'kh1' : 'kl1'}` : '1d20'}${b ? (b > 0 ? '+' : '') + b : ''}${dado}`, `${p.nome} · ${et}${modo ? ` (${modo > 0 ? 'vantaggio' : 'svantaggio'}${perche.length ? `: ${perche.join(', ')}` : ''})` : ''}`, critico ? { critico } : {});
    };
    const danni = (espr, et) => (espr ? ctx.eseguiTiro(espr, `${p.nome} · ${et}`) : null);
    if (tipo === 'car') return t(c.m[arg] + c.mag.somma('prove'), NOMI_CAR[arg], '', [], ['prova', arg]);
    if (tipo === 'ts') return t(c.ts[arg].tot, `TS ${NOMI_CAR[arg]}`, c.ts[arg].dado, ['ts', 'ts' + arg], ['ts', arg]);
    if (tipo === 'iniz') return t(c.iniz, 'Iniziativa', '', ['iniz'], ['prova', 'DES', 'Iniziativa']);
    if (tipo === 'abil') return t(c.abil[arg]?.tot ?? 0, arg, '', [], ['prova', ABIL_CAR[arg], arg]);
    if (tipo === 'nemico' && c.abil[arg]) { const prima = modoTiro; if (!modoTiro) modoTiro = 'kh1'; const r = t(c.abil[arg].tot, `${arg}, nemico prescelto`, '', [], ['prova', ABIL_CAR[arg], arg]); modoTiro = prima; return r; }
    if (tipo === 'terreno' && c.abil[arg]) return t(c.abil[arg].tot + (doppia(c, arg) ? c.comp : 0), `${arg}, terreno prescelto`, '', [], ['prova', ABIL_CAR[arg], arg]);
    if (tipo === 'incatt') { const x = c.incantatori.find((y) => y.classe === arg); return t(x?.attacco ?? 0, `attacco con incantesimo`, x?.dado, ['colpire'], ['att', x?.car], 20); }
    // Incantesimo: inc:<id>:att per colpire, inc:<id>:<n> danni o cure, inc:<id>:<n>c con un critico
    if (tipo === 'inc') {
      const [idInc, cosa] = arg.split(':');
      const s = d.incantesimi.find((y) => y.id === idInc);
      const x = c.incantatori.find((y) => y.classe === s?.classe);
      if (!s) return null;
      if (cosa === 'att') return t(x?.attacco ?? 0, s.nome, x?.dado, ['colpire'], ['att', x?.car], 20);
      const r = tiriInc(c, d, s)[parseInt(cosa, 10)];
      const crit = /c$/.test(cosa);
      return r ? danni(crit ? r.critico : r.espr, `${s.nome}${r.nome ? ` (${r.nome})` : ''} · ${r.come === 'cura' ? 'PF recuperati' : r.come === 'temp' ? 'PF temporanei' : `${r.conta ? '' : 'danni '}${r.t}`}${crit ? ' · critico' : ''}`) : null;
    }
    // Danni in più una volta per turno (Colpo Divino, Sterminatore di Colossi): extra:<chiave>[:c]
    if (tipo === 'extra') {
      const [kk, cr] = arg.split(':');
      const x = c.colpi.find((y) => y.k === kk);
      return x ? danni(cr ? DANNI.critico(x.dadi) : x.dadi, `${x.nome} · danni ${x.tipo}${cr ? ' · critico' : ''}`) : null;
    }
    // TS per mantenere la concentrazione (vantaggio con Incantatore da Guerra)
    if (tipo === 'conc') { if (c.concVantaggio && !modoTiro) modoTiro = 'kh1'; const r = t(c.ts.COS.tot, 'TS Costituzione, concentrazione', c.ts.COS.dado, ['ts', 'tsCOS'], ['ts', 'COS']); modoTiro = ''; return r; }
    if (tipo === 'forma') { const [e, nome] = arg.split(/:(.*)/s); return danni(e, `${nome} (${c.forma?.nome || 'Forma Selvatica'})`); }
    if (tipo === 'furtivo' && c.furtivo) return danni(arg ? DANNI.critico(c.furtivo) : c.furtivo, `Attacco Furtivo${arg ? ' · critico' : ''}`);
    const a = c.armi.find((x) => x.id === arg);
    const nome = a?.nome || 'arma';
    if (tipo === 'colpo' && a) return t(a.colpo, `${nome}${a.rischio ? ' (−5 a colpire, +10 ai danni)' : ''}`, a.dado, ['colpire'], ['att', a.car, a.id], c.critico);
    if (tipo === 'danni' && a) return danni(a.espr, `danni ${nome}`);
    if (tipo === 'critico' && a) return danni(a.critico, `danni ${nome} · critico`);
    if (tipo === 'due' && a?.due) return danni(a.due.espr, `danni ${nome} a due mani`);
    if (tipo === 'duecritico' && a?.due) return danni(a.due.critico, `danni ${nome} a due mani · critico`);
    return null;
  }
  // L'ira finisce; se era in frenesia (Berserker), un livello di indebolimento
  function fineIra(d) {
    const f = d.ira && d.frenesia;
    if (f) d.indebolimento = Math.min(6, n(d.indebolimento) + 1);
    d.ira = false; d.frenesia = false;
    return f;
  }
  // Danno: prima i PF temporanei; cura fino al massimo. Restituisce cosa succede a chi è a terra ('' = niente di particolare):
  // danni a 0 PF = un fallimento contro la morte (due se è un critico); danni in eccesso pari ai PF massimi = morte sul colpo
  function applicaDanno(p, q, modo) {
    const d = dati(p);
    const c = calcola(p);
    // Forma Selvatica: prima i PF temporanei, poi quelli della bestia; a 0 torna se stesso e i danni in eccesso passano a lui
    if (c.forma) {
      if (modo > 0) { d.forma.pf = Math.min(c.pfMax, c.pfAtt + q); return ''; }
      const t = Math.min(n(d.pf.temp), q), resto = q - t;
      if (t) d.pf.temp = n(d.pf.temp) - t || '';
      if (resto < c.pfAtt) { d.forma.pf = c.pfAtt - resto; return ''; }
      const oltre = resto - c.pfAtt;
      d.forma = null;
      const esito = oltre ? applicaDanno(p, oltre, -1) : '';
      const dopo = calcola(p).pfAtt;
      return `${esito || dopo > 0 ? '' : '🩸 '}${esito ? `${esito} · ` : ''}🐾 ${p.nome} perde la forma di ${c.forma.nome.toLowerCase()} e torna se stesso${oltre ? `: ${oltre} danni in eccesso, PF ${dopo}` : ` con ${dopo} PF`}${dopo <= 0 ? ', a terra' : ''}`;
    }
    if (modo < 0) {
      let resto = q;
      const t = n(d.pf.temp);
      if (t) { const via = Math.min(t, resto); d.pf.temp = t - via || ''; resto -= via; }
      d.pf.attuali = Math.max(0, c.pfAtt - resto);
      if (d.pf.attuali <= 0) fineIra(d); // chi cade privo di sensi non è più in ira
      if (resto > 0 && c.pfMax > 0 && resto >= c.pfAtt && !(c.pfAtt <= 0 && n(d.morte.fallimenti) >= 3)) {
        if (resto - c.pfAtt >= c.pfMax) { d.morte = { successi: 0, fallimenti: 3 }; return `☠ ${p.nome} muore sul colpo: i danni in eccesso (${resto - c.pfAtt}) arrivano ai suoi PF massimi`; }
        if (c.pfAtt > 0) d.morte = { successi: 0, fallimenti: 0 };
        else {
          const f = Math.min(3, n(d.morte.fallimenti) + 1);
          d.morte = { successi: n(d.morte.successi) >= 3 ? 0 : n(d.morte.successi), fallimenti: f }; // chi era stabile non lo è più
          return f >= 3 ? `☠ ${p.nome} è a 0 PF e subisce danni: terzo fallimento, muore` : `🩸 ${p.nome} è a 0 PF e subisce danni: un fallimento contro la morte (${f}/3). Se era un critico, o un colpo da 1,5 m, segnane un altro`;
        }
      }
    } else {
      d.pf.attuali = Math.min(c.pfMax, c.pfAtt + q);
      if (c.pfAtt <= 0 && q > 0) d.morte = { successi: 0, fallimenti: 0 };
    }
    if (d.pf.attuali === c.pfMax) d.pf.attuali = '';
    return '';
  }

  // ---- Azioni ----
  const NUOVI = {
    classi: () => ({ id: uid(), nome: '', livello: 1, sottoclasse: '', terzo: false }),
    armi: () => ({ id: uid(), nome: '', car: 'FOR', danni: '1d6', tipoDanno: '', comp: true, magia: '', proprieta: '' }),
    armature: () => ({ id: uid(), nome: '', tipo: 'leggera', ca: 11, magia: '', indossata: true, furtivita: false }),
    capacita: () => ({ id: uid(), nome: '', tipo: 'Talento', descrizione: '' }),
    oggetti: () => ({ id: uid(), nome: '', qta: 1, note: '', dove: 'zaino' }),
  };
  // Voce di un talento del Manuale; se il +1 ha una sola caratteristica possibile è già scelto
  const nuovoTalento = (nome, car = '') => { const t = PRIV.TALENTI[nome]; return { ...NUOVI.capacita(), nome, ...(t.car ? { car: t.car.length === 1 ? t.car[0] : t.car.includes(car) ? car : '' } : {}), ...(t.scelta ? { scelte: [] } : {}) }; };
  const azioni = {
    'dnd-talento-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const nome = el.dataset.nome || document.getElementById(`dnd-scelta-talento-${p.id}`)?.value;
      if (!PRIV.TALENTI[nome]) { ctx.toast('Scegli prima un talento', 'errore'); return; }
      const d = dati(p), manca = mancaTalento(nome, calcola(p));
      if (manca) { ctx.toast(`${esc(nome)}: serve ${esc(manca)}`, 'errore'); return; }
      if (haTal(d, nome) && !PRIV.TALENTI[nome].piu) { ctx.toast(`${esc(nome)} c'è già`, 'errore'); return; }
      // Prende il posto del promemoria lasciato salendo di livello, se c'è
      const i = d.capacita.findIndex((x) => /^Talento \(livello \d+\)$/.test(x.nome || ''));
      const x = nuovoTalento(nome);
      if (i >= 0) d.capacita[i] = { ...x, id: d.capacita[i].id, descrizione: d.capacita[i].descrizione || '' }; else d.capacita.push(x);
      ctx.salva(); ctx.render();
      ctx.toast(`⭐ Talento <b>${esc(nome)}</b> aggiunto${(x.car === '' || x.scelte) ? ': completa le sue scelte' : ''}`);
    },
    'dnd-inc-tutte'(el) { tutteClassi[el.dataset.classe] = !tutteClassi[el.dataset.classe]; ctx.render(); },
    // Usa un privilegio o una manovra: consuma la risorsa, poi cura, dà PF temporanei, tira o ricorda l'effetto
    'dnd-usa'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p), c = calcola(p), u = c.usabili[el.dataset.voce];
      if (!u) return;
      if (u.seMeta && (c.pfAtt <= 0 || c.pfAtt > c.pfMax / 2)) { ctx.toast(`${esc(u.nome)}: vale solo con metà dei PF o meno, e almeno 1`, 'errore'); return; }
      let dadi = u.dadi, quanti = u.usa?.[1];
      // Incantesimo Raddoppiato: costa il livello dell'incantesimo
      if (u.livelli) {
        const q = puntiStreg(c, d);
        if (!q?.resto) { ctx.toast('Nessun punto stregoneria rimasto', 'errore'); return; }
        if (el.dataset.slot === undefined) {
          const max = Math.min(q.resto, Math.max(1, c.slot.length, c.patto?.livello || 0));
          chiediSlot(`✨ ${u.nome}`, `Livello dell'incantesimo lanciato (ti restano ${q.resto} punti stregoneria)`, 'dnd-usa', { id: p.id, voce: el.dataset.voce }, Array.from({ length: max + 1 }, (_, i) => ({ v: String(i), nome: i ? `${i}° livello · ${i} punt${i === 1 ? 'o' : 'i'}` : 'trucchetto · 1 punto' })));
          return;
        }
        document.getElementById('st-overlay')?.remove();
        quanti = Math.max(1, n(el.dataset.slot));
      }
      if (u.manovra) {
        const r = pagaManovra(c, d);
        if (!r) { ctx.toast('Nessun dado di superiorità rimasto: tornano con un riposo breve', 'errore'); return; }
        d.risorseUsate[r.chiave] = n(d.risorseUsate[r.chiave]) + 1;
        dadi = `${r.dado}${u.piu ? segno(u.piu) : ''}`;
      } else if (u.usa) {
        const r = c.risorse.find((x) => x.chiave === u.usa[0]);
        if (!r) { ctx.toast(`${esc(u.nome)}: manca la risorsa da spendere`, 'errore'); return; }
        if (r.max) {
          if (r.max - n(d.risorseUsate[r.chiave]) < quanti) { ctx.toast(`${esc(r.nome)}: non ne restano abbastanza, tornano con un riposo ${r.riposo}`, 'errore'); return; }
          d.risorseUsate[r.chiave] = n(d.risorseUsate[r.chiave]) + quanti;
        }
      }
      if (u.cura) applicaDanno(p, u.cura, 1);
      if (u.slotPatto) d.pattoUsati = 0;
      if (u.temp) d.pf.temp = Math.max(n(d.pf.temp), u.temp);
      ctx.salva(); ctx.render();
      if (dadi) ctx.eseguiTiro(dadi, `${p.nome} · ${u.nome}${u.et ? ` · ${u.et}` : ''}`);
      else ctx.toast(`✨ <b>${esc(u.nome)}</b>: ${u.cura ? `+${u.cura} PF` : u.temp ? `${d.pf.temp} PF temporanei` : esc(u.r)}`);
    },
    // Fonte di Magia dello stregone: punti in uno slot (svanisce col riposo lungo) o uno slot in punti
    'dnd-fonte'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p), c = calcola(p), q = puntiStreg(c, d);
      if (!q) return;
      const crea = Object.entries(PRIV.CREA_SLOT).filter(([l, costo]) => c.slot[l - 1] && costo <= q.resto).map(([l, costo]) => ({ v: `crea${l}`, l, costo, nome: `crea uno slot di ${l}° · −${costo} punti` }));
      const cedi = q.resto < q.max ? slotPer(c, d, 1).map((x) => ({ ...x, v: `cedi${x.v}`, da: x, piu: Math.min(x.liv, q.max - q.resto), nome: `cedi uno ${x.nome} · +${Math.min(x.liv, q.max - q.resto)} punt${Math.min(x.liv, q.max - q.resto) === 1 ? 'o' : 'i'}` })) : [];
      if (el.dataset.slot === undefined) {
        if (!crea.length && !cedi.length) { ctx.toast('Niente da scambiare: servono punti per creare uno slot, o uno slot libero e qualche punto già speso', 'errore'); return; }
        chiediSlot('⇄ Incantesimi Flessibili', `Azione bonus. Punti stregoneria: ${q.resto}/${q.max}.`, 'dnd-fonte', { id: p.id }, [...crea, ...cedi]);
        return;
      }
      document.getElementById('st-overlay')?.remove();
      const x = [...crea, ...cedi].find((y) => y.v === el.dataset.slot);
      if (!x) { ctx.toast('Questo scambio non è più possibile', 'errore'); return; }
      if (x.da) { usaSlot(d, x.da); d.risorseUsate.stregoneria = n(d.risorseUsate.stregoneria) - x.piu; } else { d.slotUsati[x.l] = n(d.slotUsati[x.l]) - 1; d.risorseUsate.stregoneria = n(d.risorseUsate.stregoneria) + x.costo; }
      ctx.salva(); ctx.render();
      ctx.toast(x.da ? `⇄ +${x.piu} punti stregoneria` : `⇄ Uno slot di ${x.l}° in più, fino al prossimo riposo lungo`);
    },
    // Portento (Scuola di Divinazione): i d20 tirati dopo il riposo lungo
    'dnd-portento'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p), q = calcola(p).privilegi.flatMap((b) => b.voci).find((v) => v.portento)?.portento;
      if (!q || d.portento.length) return;
      const t = [];
      for (let i = 0; i < q; i++) t.push({ v: ctx.eseguiTiro('1d20', `${p.nome} · Portento ${i + 1}`)?.totale ?? 10, usato: false });
      d.portento = t;
      ctx.salva(); ctx.render();
    },
    'dnd-portento-usa'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = dati(p).portento[Number(el.dataset.i)];
      if (!x || x.usato) return;
      x.usato = true;
      ctx.salva(); ctx.render();
      ctx.toast(`🔮 <b>Portento</b>: un tiro per colpire, un TS o una prova vale <b>${x.v}</b> sul d20`);
    },
    // Forma Selvatica: dalla scheda con la bestia già scelta, dal combattimento con una finestra
    'dnd-forma'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p), c = calcola(p), usi = usiForma(c, d);
      if (c.forma) return;
      if (c.condOra.includes('Privo di sensi')) { ctx.toast('Da privo di sensi non ti trasformi', 'errore'); return; }
      if (!usi) { ctx.toast('Forma Selvatica: usi finiti, tornano con un riposo breve o lungo', 'errore'); return; }
      if (!el.dataset.slot) {
        chiediSlot('🐾 Forma Selvatica', `${lunare(d, 2) ? 'Azione bonus' : 'Azione'}. Scegli una bestia che hai già visto.`, 'dnd-forma', { id: p.id }, [{ v: 'finestra', nome: 'trasformati' }], `<div class="pf-riga"><label>Bestia <select id="dnd-forma-sel">${opzForme(d)}</select></label></div>`);
        return;
      }
      const nome = el.dataset.slot === 'finestra' ? document.getElementById('dnd-forma-sel')?.value : d.formaScelta;
      document.getElementById('st-overlay')?.remove();
      const m = formePossibili(d).find((x) => x[0] === nome);
      if (!m) { ctx.toast('Scegli prima una bestia', 'errore'); return; }
      const costo = eElementale(m) ? 2 : 1;
      if (usi < costo) { ctx.toast('Per un elementale servono due usi di Forma Selvatica', 'errore'); return; }
      if (usi !== Infinity) d.risorseUsate.forma = n(d.risorseUsate.forma) + costo;
      d.formaScelta = nome;
      d.forma = { nome, pf: n(m[11]), m: JSON.parse(JSON.stringify(m)) };
      ctx.salva(); ctx.render();
      ctx.toast(`🐾 <b>${esc(p.nome)}</b> diventa ${esc(nome.toLowerCase())}: ${m[11]} PF, CA ${calcola(p).ca}, fino a ${limitiForma(d).ore} ore`);
    },
    'dnd-forma-fine'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p);
      if (!d.forma) return;
      d.forma = null;
      ctx.salva(); ctx.render();
      ctx.toast(`🐾 <b>${esc(p.nome)}</b> torna se stesso con ${calcola(p).pfAtt} PF`);
    },
    // Circolo della Luna: trasformato, uno slot per 1d8 PF per livello dello slot
    'dnd-forma-cura'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p), c = calcola(p);
      if (!c.forma || !lunare(d, 2)) return;
      const modi = slotPer(c, d, 1);
      if (!modi.length) { ctx.toast('Nessuno slot rimasto', 'errore'); return; }
      if (!el.dataset.slot) { chiediSlot('❤ Cura in Forma Selvatica', `Azione bonus. PF della bestia: ${c.pfAtt}/${c.pfMax}.`, 'dnd-forma-cura', { id: p.id }, modi.map((y) => ({ ...y, dadi: `${y.liv}d8` }))); return; }
      document.getElementById('st-overlay')?.remove();
      const x = modi.find((y) => y.v === el.dataset.slot);
      if (!x) { ctx.toast('Quello slot non è più disponibile', 'errore'); return; }
      usaSlot(d, x);
      const tot = ctx.eseguiTiro(`${x.liv}d8`, `${p.nome} · cura in Forma Selvatica, ${x.nome}`)?.totale ?? 0;
      applicaDanno(p, tot, 1);
      ctx.salva(); ctx.render();
    },
    'dnd-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const nuovo = NUOVI[el.dataset.lista]();
      if (el.dataset.dove) nuovo.dove = el.dataset.dove;
      dati(p)[el.dataset.lista].push(nuovo);
      ctx.salva();
      ctx.render();
    },
    'dnd-rimuovi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const t = trova(dati(p), el.dataset.lista + '|x');
      const arr = t?.[0];
      if (!Array.isArray(arr)) return;
      const i = arr.findIndex((x) => x.id === el.dataset.elem);
      if (i >= 0) arr.splice(i, 1);
      ctx.salva(); ctx.render();
    },
    'dnd-effetto-x'(el) { const p = ctx.personaggio(el.dataset.id); if (p) { const d = dati(p); d.effetti = d.effetti.filter((x) => x.id !== el.dataset.ef); ctx.salva(); ctx.render(); } },
    'dnd-tira'(el) { const p = ctx.personaggio(el.dataset.id); if (p) tira(p, el.dataset.tiro); },
    'dnd-scelta-car'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const s = el.dataset.car;
      const max = razzaDi(d)?.scelta || 0;
      d.razza.scelte = d.razza.scelte.includes(s) ? d.razza.scelte.filter((x) => x !== s) : d.razza.scelte.length < max ? [...d.razza.scelte, s] : d.razza.scelte;
      ctx.salva(); ctx.render();
    },
    'dnd-condizione'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.condizioni = d.condizioni.includes(el.dataset.nome) ? d.condizioni.filter((x) => x !== el.dataset.nome) : [...d.condizioni, el.dataset.nome];
      ctx.salva(); ctx.render();
    },
    'dnd-danno'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const q = n(el.closest('.pf-box').querySelector('.dnd-quanti').value);
      if (!q) return;
      const esito = applicaDanno(p, q, Number(el.dataset.segno));
      ctx.salva(); ctx.render();
      if (esito) ctx.toast(esc(esito), 'errore');
    },
    'dnd-dado-vita'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      const dv = el.dataset.dado;
      if (n(d.dadiUsati[dv]) >= n(c.dadi[dv])) { ctx.toast(`Nessun d${dv} rimasto`, 'errore'); return; }
      const r = ctx.eseguiTiro(`1d${dv}${c.m.COS ? (c.m.COS > 0 ? '+' : '') + c.m.COS : ''}`, `${p.nome} · dado vita`);
      const cura = Math.max(c.tenace, r?.totale ?? 0); // Tenace: almeno il doppio della Costituzione
      d.dadiUsati[dv] = n(d.dadiUsati[dv]) + 1;
      applicaDanno(p, cura, 1);
      ctx.salva(); ctx.render();
      ctx.toast(`❤ Dado vita: +${cura} PF${c.tenace && cura > (r?.totale ?? 0) ? ' (Tenace)' : ''}`);
    },
    'dnd-riposo-lungo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      d.forma = null;
      d.pf.attuali = '';
      d.pf.temp = '';
      // Recupera dadi vita fino a metà del totale (minimo 1)
      let rec = Math.max(1, Math.floor(c.liv / 2));
      for (const dv of Object.keys(c.dadi).sort((a, b) => b - a)) { const via = Math.min(rec, n(d.dadiUsati[dv])); d.dadiUsati[dv] = n(d.dadiUsati[dv]) - via; rec -= via; }
      d.slotUsati = {};
      d.pattoUsati = 0;
      d.risorseUsate = {};
      d.portento = [];
      // Oggetti magici: cariche che tornano all'alba, effetti a tempo finiti
      const ricaricati = [];
      const ricarica = (a, nome, x) => {
        if (!x?.car || !x.ric || !n(a.speso)) return;
        const q = Math.min(n(a.speso), x.ric === 'tutte' ? x.car : window.Dadi.tira(x.ric).totale);
        a.speso = n(a.speso) - q;
        ricaricati.push(`${nome} +${q}`);
      };
      for (const o of d.oggetti) { const q = magicoDi(o, d); if (!q) continue; ricarica(o, q.nome, q.x); if (o.acceso && !q.x.libro) o.acceso = false; }
      for (const a of d.armi) ricarica(a, a.speciale, specialeDi(a, 'ARMI')?.x);
      fineIra(d);
      d.morte = { successi: 0, fallimenti: 0 };
      if (n(d.indebolimento) > 0) d.indebolimento = n(d.indebolimento) - 1;
      ctx.salva(); ctx.render();
      ctx.toast('🌙 Riposo lungo: PF al massimo, slot, risorse e metà dei dadi vita recuperati' + (ricaricati.length ? ` · ⚡ cariche: ${esc(ricaricati.join(', '))}` : ''));
    },
    // Riposo breve: slot del patto e risorse che si recuperano con un riposo breve (i dadi vita si spendono a parte)
    'dnd-riposo-breve'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      d.pattoUsati = 0;
      fineIra(d);
      const brevi = c.risorse.filter((x) => x.riposo === 'breve');
      for (const x of brevi) delete d.risorseUsate[x.chiave];
      // Ripristino Stregonesco (stregone 20°)
      const ripristino = d.classi.some((cl) => classeDi(cl.nome)?.nome === 'Stregone' && n(cl.livello) >= 20) ? Math.min(4, n(d.risorseUsate.stregoneria)) : 0;
      if (ripristino) { d.risorseUsate.stregoneria = n(d.risorseUsate.stregoneria) - ripristino; brevi.push({ nome: `${ripristino} Punti Stregoneria` }); }
      ctx.salva(); ctx.render();
      ctx.toast(`☕ Riposo breve${c.patto ? ': slot del patto' : ''}${brevi.length ? `${c.patto ? ',' : ':'} ${esc(brevi.map((x) => x.nome).join(', '))}` : ''} recuperati. Spendi i dadi vita per curarti.`);
    },
    'dnd-risorsa'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const k = el.dataset.k;
      const i = Number(el.dataset.i);
      d.risorseUsate[k] = n(d.risorseUsate[k]) >= i ? i - 1 : i;
      ctx.salva(); ctx.render();
    },
    'dnd-morte'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const k = el.dataset.k;
      const i = Number(el.dataset.i);
      d.morte[k] = n(d.morte[k]) >= i ? i - 1 : i;
      ctx.salva(); ctx.render();
    },
    'dnd-tira-morte'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      // È un tiro salvezza: contano anche gli effetti su tutti i TS (Benedizione, Anatema); 1 e 20 sono quelli del d20
      const c = calcola(p), E = c.E, b = E.v('ts') + c.mag.somma('ts'), m = E.modi('ts');
      const piu = m.piu, meno = m.meno || c.modi('ts', '').meno.length > 0;
      const r = ctx.eseguiTiro(`${piu === meno ? '1d20' : piu ? '2d20kh1' : '2d20kl1'}${b ? segno(b) : ''}${E.dado('ts')}`, `${p.nome} · tiro contro la morte`);
      const v = r?.totale ?? 10;
      const nat = r?.parti?.[0]?.sub ?? v;
      if (nat === 20) { d.pf.attuali = 1; d.morte = { successi: 0, fallimenti: 0 }; ctx.toast('✨ 20 naturale: torna cosciente con 1 PF'); }
      else if (nat === 1) d.morte.fallimenti = Math.min(3, n(d.morte.fallimenti) + 2);
      else if (v >= 10) d.morte.successi = Math.min(3, n(d.morte.successi) + 1);
      else d.morte.fallimenti = Math.min(3, n(d.morte.fallimenti) + 1);
      if (n(d.morte.successi) >= 3) ctx.toast('Stabilizzato (3 successi)');
      if (n(d.morte.fallimenti) >= 3) ctx.toast('💀 3 fallimenti: il personaggio muore', 'errore');
      ctx.salva(); ctx.render();
    },
    'dnd-slot'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      const L = el.dataset.l;
      d.slotUsati[L] = Math.max(Math.min(0, n(d.slotUsati[L])), Math.min(c.slot[L - 1] || 0, n(d.slotUsati[L]) + Number(el.dataset.d)));
      ctx.salva(); ctx.render();
    },
    'dnd-patto'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      d.pattoUsati = Math.max(0, Math.min(c.patto?.slot || 0, n(d.pattoUsati) + Number(el.dataset.d)));
      ctx.salva(); ctx.render();
    },
    'dnd-inc-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const L = Number(el.dataset.livello);
      const prepara = !!PREPARANO[el.dataset.classe];
      d.incantesimi.push({ id: uid(), classe: el.dataset.classe, nome: el.dataset.nome, livello: L, preparato: L === 0 || !prepara });
      ctx.salva(); ctx.render();
    },
    async 'dnd-apri-libro'(el) {
      try { await ctx.apriLibro?.(el.dataset.id, el.dataset.classe, el.dataset.tipo || 'grimorio'); } catch (e) { ctx.toast(`Libro non aperto: ${esc(e.message)}`, 'errore'); }
    },
    'dnd-libro-livello'(el) { libro.livello = Number(el.dataset.l); libro.incantesimo = null; ctx.render(); },
    'dnd-libro-inc'(el) { libro.incantesimo = el.dataset.nome && libro.incantesimo !== el.dataset.nome ? el.dataset.nome : null; ctx.render(); },
    'dnd-brev-prepara'(el) { const p = ctx.personaggio(el.dataset.id); if (p) preparaBreviario(p, el.dataset.classe, el.dataset.nome); },
    'dnd-brev-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const s = d.incantesimi.find((y) => y.classe === el.dataset.classe && norm(y.nome) === norm(el.dataset.nome) && !y.sempre);
      if (!s) return;
      d.incantesimi = d.incantesimi.filter((y) => y !== s);
      ctx.salva(); ctx.render();
    },
    'dnd-prepara'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const s = d.incantesimi.find((x) => x.id === el.dataset.inc);
      // Mago: si prepara dal libro solo fino al livello di slot che ha, e non più di INT + livello
      if (s && !s.preparato && s.classe === 'Mago') {
        const cl = d.classi.find((y) => classeDi(y.nome)?.nome === 'Mago');
        const max = Math.min(9, Math.ceil(n(cl?.livello) / 2));
        const x = calcola(ctx.personaggio(el.dataset.id)).incantatori.find((y) => y.classe === 'Mago');
        const gia = d.incantesimi.filter((y) => y.classe === 'Mago' && y.livello > 0 && y.preparato && (!y.sempre || y.conta)).length;
        if (s.livello > max) { ctx.toast(`Prepari incantesimi fino al ${max}° livello`, 'errore'); ctx.render(); return; }
        if (x?.prep && gia >= x.prep) { ctx.toast(`Hai già preparato ${x.prep} incantesimi (INT + livello da mago): togline uno prima`, 'errore'); ctx.render(); return; }
      }
      if (s) s.preparato = !s.preparato;
      ctx.salva(); ctx.render();
    },
    // Apre o chiude i tiri di un incantesimo (danni, cure, tiro per colpire)
    'dnd-inc-apri'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.incAperto = d.incAperto === el.dataset.inc ? '' : el.dataset.inc;
      ctx.salva(); ctx.render();
    },
    'dnd-lancia'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      const s = d.incantesimi.find((x) => x.id === el.dataset.inc);
      if (!s) return;
      document.getElementById('st-overlay')?.remove();
      const v = incantesimoDi(s.nome);
      const x = c.incantatori.find((y) => y.classe === s.classe);
      if (c.inIra) { ctx.toast('In ira non si lanciano incantesimi: prima termina l\'ira', 'errore'); return; }
      if (c.forma && livDruido(d) < 18) { ctx.toast('In Forma Selvatica non si lanciano incantesimi: prima torna te stesso', 'errore'); return; }
      // Con che cosa si paga: slot di livello pari o superiore, patto, Arcanum o rituale (senza slot, 10 minuti in più)
      let scelta = null;
      if (s.livello > 0) {
        const pronto = !x?.prep || s.preparato || !!s.sempre;
        const rituale = v?.rituale && ((RITUALI.includes(s.classe) && (pronto || s.classe === 'Mago')) || ['rituale', 'famiglio'].includes(s.modo) || (s.classe === 'Warlock' && c.occulto.suppliche.includes('Libro degli Antichi Segreti')));
        // Suppliche del warlock: senza slot, o una volta con uno slot del patto. Con gli altri slot solo se l'incantesimo è anche tra i suoi
        const suo = !s.modo || s.modo === 'famiglio' || !!s.mio;
        const unica = `supplica-${norm(s.sempre || '')}`;
        const daSupplica = s.modo === 'volonta' ? [{ v: 'volonta', liv: s.livello, resto: 0, nome: `a volontà (${s.sempre})` }]
          : s.modo === 'una' && c.patto && c.patto.slot > n(d.pattoUsati) && !n(d.risorseUsate[unica]) ? [{ v: 'supplica', liv: Math.max(s.livello, c.patto.livello), resto: 0, nome: `slot del patto (${s.sempre}, una volta per riposo lungo)`, unica }] : [];
        if (!pronto && !rituale) { ctx.toast(`${esc(s.nome)} non è tra gli incantesimi preparati: spuntalo per prepararlo`, 'errore'); return; }
        const modi = [...daSupplica, ...(pronto && suo ? slotPer(c, d, s.livello, s.classe) : []), ...(rituale ? [{ v: 'rituale', liv: s.livello, resto: 0, nome: 'come rituale (10 minuti in più, senza slot)' }] : [])];
        if (!modi.length) { ctx.toast(s.modo === 'una' && n(d.risorseUsate[unica]) ? `${esc(s.sempre)}: già usata, torna con un riposo lungo` : s.classe === 'Warlock' && s.livello >= 6 ? `Arcanum Mistico di ${s.livello}° già usato: torna con un riposo lungo` : `Nessuno slot di ${s.livello}° livello o superiore rimasto`, 'errore'); return; }
        if (el.dataset.slot) {
          scelta = modi.find((y) => y.v === el.dataset.slot);
          if (!scelta) { ctx.toast('Quello slot non è più disponibile', 'errore'); return; }
        } else if (modi.length > 1 && !el.dataset.conferma) {
          chiediSlot(`✨ ${s.nome}`, `Incantesimo di ${s.livello}° livello: con che cosa lo lanci?`, 'dnd-lancia', { id: p.id, inc: s.id },
            modi.map((y) => ({ ...y, dadi: tiriInc(c, d, s, y.liv).map((r) => `${r.espr}${r.colpi ? ` × ${r.colpi}` : ''}`)[0] || '' })));
          return;
        } else scelta = modi[0];
      }
      // Dal vivo si scelgono prima i bersagli
      const l = window.Lancio ? window.Lancio.prepara(ctx, p, el, 'dnd-lancia', { nome: s.nome, voce: v, livello: c.liv, sistema: 'dnd', conc: !!v?.conc }) : { su: '', dur: '', extra: {} };
      if (!l) return;
      const tiri = !!DANNI.VOCI[s.nome];
      const fine = ` · CD ${x?.cd ?? ''}${v?.conc ? ' · concentrazione' : ''}${l.dur}${tiri ? ' · 🎲 i tiri sono nella scheda' : ''}`;
      if (tiri) d.incAperto = s.id;
      if (!scelta) {
        if (tiri) { ctx.salva(); ctx.render(); }
        ctx.toast(`✨ <b>${esc(s.nome)}</b> lanciato${l.su} (trucchetto)${fine}`, '', l.extra);
        return;
      }
      usaSlot(d, scelta);
      s.slot = scelta.liv;
      ctx.salva(); ctx.render();
      const come = scelta.v === 'rituale' ? 'come rituale (10 minuti in più)' : scelta.v === 'arcanum' ? `con l'${scelta.nome}` : scelta.v === 'volonta' ? scelta.nome : `con uno ${scelta.nome}${scelta.v !== 'patto' && scelta.liv > s.livello ? ' (livello superiore)' : ''}`;
      ctx.toast(`✨ <b>${esc(s.nome)}</b>${l.su} ${come}${fine}`, '', l.extra);
    },
    // Ira del barbaro: entrare costa un uso (dal 20° livello sono illimitate)
    'dnd-ira'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      if (c.inIra) { const f = fineIra(d); ctx.salva(); ctx.render(); ctx.toast(`${esc(p.nome)} non è più in ira${f ? `: finita la frenesia, indebolimento ${d.indebolimento}` : ''}`, f ? 'errore' : ''); return; }
      const r = c.risorse.find((x) => x.chiave === 'ira');
      if (!r) return;
      if (c.condOra.includes('Privo di sensi')) { ctx.toast('Da privo di sensi non si entra in ira', 'errore'); return; }
      if (r.max) {
        if (n(d.risorseUsate.ira) >= r.max) { ctx.toast('Nessuna ira rimasta: tornano con un riposo lungo', 'errore'); return; }
        d.risorseUsate.ira = n(d.risorseUsate.ira) + 1;
      }
      d.ira = true;
      d.frenesia = c.berserker && el.dataset.frenesia === '1';
      ctx.salva(); ctx.render();
      const ok = calcola(p).iraAttiva;
      ctx.toast(`😡 <b>${esc(p.nome)}</b> entra in ${d.frenesia ? 'frenesia' : 'ira'} (1 minuto)${ok ? `: +${c.danniIra} ai danni in mischia con la Forza, vantaggio a prove e TS di Forza, ${c.iraResiste}${d.frenesia ? '. In frenesia: un attacco in mischia come azione bonus a ogni turno' : ''}` : ': con l\'armatura pesante non ha benefici'}`, ok ? '' : 'errore');
    },
    // Punizione Divina: si sceglie lo slot, poi si tirano i danni radiosi
    'dnd-punizione'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p);
      const empio = !!document.getElementById('dnd-pun-empio')?.checked || el.dataset.empio === '1';
      const critico = !!document.getElementById('dnd-pun-critico')?.checked || el.dataset.critico === '1';
      const modi = slotPer(c, d, 1);
      if (!modi.length) { ctx.toast('Nessuno slot rimasto per la Punizione Divina', 'errore'); return; }
      if (!el.dataset.slot) {
        chiediSlot('⚡ Punizione Divina', 'Dopo aver colpito in mischia: quale slot spendi? Danni radiosi in più a quelli dell\'arma.', 'dnd-punizione', { id: p.id }, modi.map((y) => ({ ...y, dadi: punizione(y.liv, false) })),
          '<div class="pf-riga"><label class="pf-chk"><input type="checkbox" id="dnd-pun-empio"> non morto o immondo (+1d8)</label><label class="pf-chk"><input type="checkbox" id="dnd-pun-critico"> colpo critico (dadi doppi)</label></div>');
        return;
      }
      document.getElementById('st-overlay')?.remove();
      const scelta = modi.find((y) => y.v === el.dataset.slot);
      if (!scelta) { ctx.toast('Quello slot non è più disponibile', 'errore'); return; }
      usaSlot(d, scelta);
      ctx.salva(); ctx.render();
      const dadi = punizione(scelta.liv, empio);
      ctx.eseguiTiro(critico ? DANNI.critico(dadi) : dadi, `${p.nome} · Punizione Divina, ${scelta.nome} · danni radiosi${critico ? ' · critico' : ''}`);
    },
    'dnd-arma-base'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = ARMI_BASE.find((x) => x[0] === document.getElementById(`dnd-scelta-arma-${p.id}`)?.value);
      if (!a) { ctx.toast('Scegli prima un\'arma', 'errore'); return; }
      dati(p).armi.push(armaBase(a));
      ctx.salva(); ctx.render();
    },
    'dnd-armatura-base'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = ARMATURE_BASE.find((x) => x[0] === document.getElementById(`dnd-scelta-armatura-${p.id}`)?.value);
      if (!a) { ctx.toast('Scegli prima un\'armatura o uno scudo', 'errore'); return; }
      const d = dati(p);
      d.armature.push(armaturaBase(d, a));
      ctx.salva(); ctx.render();
    },
    'dnd-catalogo-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const gruppo = GRUPPI_DND.includes(d.catalogoGruppo) ? d.catalogoGruppo : GRUPPI_DND[0];
      const x = CATALOGO_DND[d.catalogoVoce];
      if (!x || x[0] !== gruppo) { ctx.toast('Scegli prima un oggetto dal catalogo', 'errore'); return; }
      const [, nome, costo, peso, dettagli, valore] = x;
      d.oggetti.push({ ...NUOVI.oggetti(), nome, valore: valore === '' ? '' : valore,
        note: [peso !== '' ? `${String(peso).replace('.', ',')} kg` : '', valore === '' && costo ? `costo ${costo}` : '', dettagli].filter(Boolean).join(' · ') });
      ctx.salva(); ctx.render();
      ctx.toast(`🎒 <b>${esc(nome)}</b> aggiunto agli oggetti`);
    },
    'dnd-oggetto-magico'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const o = C.oggetti.find((x) => norm(x[0]) === norm(document.getElementById(`dnd-scelta-oggetto-${p.id}`)?.value || ''));
      if (!o) { ctx.toast('Scrivi o scegli un oggetto magico dall\'elenco', 'errore'); return; }
      const d = dati(p), q = OGG.di(o[0]);
      if (q && q.tipo !== 'oggetto') { const avviso = aggiungiSpeciale(d, q); ctx.salva(); ctx.render(); ctx.toast(avviso); return; }
      const nuovo = { ...NUOVI.oggetti(), nome: o[0], note: `${o[1]}, ${o[2]}`, magico: true, sintonia: !!o[3], sintonizzato: false };
      const x = q && magicoDi(nuovo, d);
      if (x?.numerico && !x.x.libro && !/^Pozione/.test(x.nome)) nuovo.dove = 'indossato';
      d.oggetti.push(nuovo);
      ctx.salva(); ctx.render();
      ctx.toast(`✨ <b>${esc(o[0])}</b> aggiunto${o[3] ? ' · richiede sintonia' : ''}${/^(arma|armatura|scudo) ?\+/i.test(o[0]) ? ' · per contarla nei numeri aggiungi l\'arma o l\'armatura dal manuale e scrivi il bonus nel campo Magia' : ''}`);
    },
    // Un'arma o armatura magica finita tra gli oggetti (bottino, schede vecchie) passa negli attacchi o nelle armature
    'dnd-ogg-usa'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p), o = d.oggetti.find((x) => x.id === el.dataset.elem), q = o && OGG.di(o.nome);
      if (!q || q.tipo === 'oggetto') return;
      const avviso = aggiungiSpeciale(d, q, { ...(o.sintonizzato ? { sintonizzato: true } : {}), ...(n(o.valore) ? { valore: o.valore } : {}) });
      if (n(o.qta) > 1) o.qta = n(o.qta) - 1; else d.oggetti = d.oggetti.filter((x) => x !== o);
      ctx.salva(); ctx.render(); ctx.toast(avviso);
    },
    'dnd-cariche'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p), lista = el.dataset.lista, a = (d[lista] || []).find((x) => x.id === el.dataset.elem);
      const x = !a ? null : lista === 'oggetti' ? magicoDi(a, d)?.x : specialeDi(a, lista === 'armi' ? 'ARMI' : 'ARMATURE')?.x;
      if (!x?.car) return;
      const v = Number(el.dataset.d);
      if (v > 0 && n(a.speso) >= x.car) { ctx.toast(`Nessuna carica rimasta${x.ric ? ': tornano col riposo lungo' : ''}`, 'errore'); return; }
      a.speso = Math.max(0, Math.min(x.car, n(a.speso) + v));
      const slot = x.slotPatto && v > 0 && n(d.pattoUsati) > 0; // Verga del Patto Rispettato
      if (slot) d.pattoUsati = n(d.pattoUsati) - 1;
      ctx.salva(); ctx.render();
      if (slot) ctx.toast('⚡ Recuperi uno slot del patto');
    },
    'dnd-bevi'(el) {
      const p = ctx.personaggio(el.dataset.id), d = dati(p), o = d.oggetti.find((x) => x.id === el.dataset.elem), q = o && magicoDi(o, d), b = q?.x.bevi;
      if (!b) return;
      const tot = b.cura ? ctx.eseguiTiro(b.cura, `${p.nome} · ${q.nome}${q.variante && q.variante !== 'guarigione' ? ` ${q.variante}` : ''} · PF recuperati`)?.totale ?? 0 : 0;
      if (tot) applicaDanno(p, tot, 1);
      if (b.temp) d.pf.temp = Math.max(n(d.pf.temp), b.temp);
      if (n(o.qta) > 1) o.qta = n(o.qta) - 1; else d.oggetti = d.oggetti.filter((x) => x !== o);
      ctx.salva(); ctx.render();
      ctx.toast(`🧪 <b>${esc(q.nome)}</b>: ${b.cura ? `+${tot} PF` : `${d.pf.temp} PF temporanei e benedizione (+1d4 a colpire e TS) per 1 ora`}`);
    },
    'dnd-livello-apri'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      if (d.forma) { ctx.toast('Prima torna alla tua forma: sei in Forma Selvatica', 'errore'); return; }
      if (GIOCATORE) { const manca = mancaPerSalire(ctx.personaggio(el.dataset.id), d); if (manca.length) { ctx.toast(`Completa prima il livello attuale: ${esc(manca.join('; '))}`, 'errore'); return; } }
      const classe = d.classi.find((x) => classeDi(x.nome));
      if (d.classi.length && !classe) { ctx.toast('Scegli prima il nome della classe nella scheda', 'errore'); return; }
      salita = { pgId: el.dataset.id, classe: classe?.id || 'Guerriero', car: [], talento: false };
      ctx.render();
    },
    'dnd-livello-chiudi'() { salita = null; ctx.render(); },
    'dnd-salita-car'(el) {
      if (!salita) return;
      const s = el.dataset.car;
      salita.car = salita.car.includes(s) ? salita.car.filter((x) => x !== s) : salita.car.length < 2 ? [...salita.car, s] : salita.car;
      salita.ultima = s;
      ctx.render();
    },
    'dnd-salita-car-doppio'() {
      if (!salita?.car.length) return;
      const s = salita.car[0], p = ctx.personaggio(salita.pgId);
      const x = p && calcola(p);
      if (x && x.naturale[s] >= x.maxCar[s] - 1) { ctx.toast(`${NOMI_CAR[s]} arriverebbe oltre ${x.maxCar[s]}: dai +1 a due caratteristiche`, 'errore'); return; }
      salita.car = [s, s];
      ctx.render();
    },
    'dnd-salita-talento'() { if (salita) { salita.talento = !salita.talento; if (salita.talento) salita.car = []; } ctx.render(); },
    'dnd-livello-conferma'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p || !salita) return;
      const d = dati(p);
      const c = calcola(p);
      const a = anteprimaSalita(p, d, c);
      if (a.livTot > 20) return;
      if (a.vietato.length) { ctx.toast(`Multiclasse non possibile: ${esc(a.vietato.join('; '))}`, 'errore'); return; }
      if (a.esistente) a.esistente.livello = n(a.esistente.livello) + 1;
      else d.classi.push({ ...NUOVI.classi(), nome: a.k.nome });
      const cl = a.esistente || d.classi[d.classi.length - 1];
      if (a.sotto && !cl.sottoclasse && salita.sottoclasse) cl.sottoclasse = salita.sottoclasse;
      if (a.asi && !salita.talento) {
        p.caratteristiche = p.caratteristiche || {};
        // Il massimo è 20 contando anche l'aumento della razza
        for (const s of salita.car) {
          const ora = p.caratteristiche[s] === '' || p.caratteristiche[s] == null ? 10 : n(p.caratteristiche[s]);
          if (ora + (c.naturale[s] - c.base[s]) < c.maxCar[s]) p.caratteristiche[s] = ora + 1;
        }
      }
      const tal = PRIV.TALENTI[salita.nomeTalento];
      if (a.asi && salita.talento) d.capacita.push(tal ? nuovoTalento(salita.nomeTalento, salita.carTalento) : { ...NUOVI.capacita(), nome: 'Talento (livello ' + a.livTot + ')' });
      p.campi = p.campi || {};
      p.campi.Livello = String(c.liv + 1);
      p.campi.Classe = d.classi.map((x) => `${x.nome} ${x.livello}`).join(' / ');
      salita = null;
      ctx.salva(); ctx.render();
      ctx.toast(`⬆ <b>${esc(p.nome)}</b> è ora di ${c.liv + 1}° livello (+${a.pf} PF)${a.sotto && !cl.sottoclasse ? ' · scegli la sottoclasse' : ''}`);
    },
  };

  function applica(el) {
    const p = ctx.personaggio(el.dataset.id);
    if (!p) return;
    const d = dati(p);
    const t = trova(d, el.dataset.dnd);
    if (!t) return;
    t[0][t[1]] = valoreDa(el);
    p.campi = p.campi || {};
    if (el.dataset.dnd === 'razza|nome') { d.razza.sotto = ''; d.razza.scelte = []; p.campi['Specie / Razza'] = d.razza.nome; }
    if (el.dataset.dnd === 'background') {
      if (d.background === '…') { d.background = ''; d.bgLibero = true; }
      else if (el.tagName === 'SELECT') d.bgLibero = false;
      // Le competenze date dal background precedente si tolgono, quelle del nuovo si spuntano; il privilegio va tra le capacità
      for (const a of d.bgAbil || []) if (d.abil[a]) d.abil[a].comp = false;
      d.capacita = d.capacita.filter((x) => !(x.tipo === 'Background' && x.daBackground));
      const b = BACKGROUND[d.background];
      d.bgAbil = [];
      if (b) {
        for (const a of b.abil) { d.abil[a] = d.abil[a] || {}; if (!d.abil[a].comp) { d.abil[a].comp = true; d.bgAbil.push(a); } }
        d.capacita.push({ ...NUOVI.capacita(), nome: `Privilegio: ${b.privilegio}`, tipo: 'Background', daBackground: true, descrizione: [b.strumenti && `Strumenti: ${b.strumenti}`, b.lingue && `Linguaggi: ${b.lingue === 1 ? 'uno' : 'due'} a scelta`].filter(Boolean).join(' · ') });
      }
      p.campi.Background = d.background;
    }
    if (/^classi#/.test(el.dataset.dnd)) { p.campi.Classe = d.classi.map((x) => `${x.nome} ${x.livello}`).join(' / '); p.campi.Livello = String(livelloTot(d)); }
    // La maestria richiede la competenza
    const mm = el.dataset.dnd.match(/^abil\|(.+)\|maestria$/);
    if (mm && el.checked) d.abil[mm[1]].comp = true;
    p.modificato = Date.now();
    ctx.salva();
    aggiorna(p);
  }

  // ---- Libro degli incantesimi del mago e breviario di chierico, druido e paladino, in una finestra a parte (come in Pathfinder 1) ----
  const libro = { p: null, classe: null, livello: null, incantesimo: null, filtro: '' };
  const NOMI_LIV = ['Trucchetti', 'Primo livello', 'Secondo livello', 'Terzo livello', 'Quarto livello', 'Quinto livello', 'Sesto livello', 'Settimo livello', 'Ottavo livello', 'Nono livello'];
  const NOMI_PREG = ['Trucchetti', 'Preghiere di 1° livello', 'Preghiere di 2° livello', 'Preghiere di 3° livello', 'Preghiere di 4° livello', 'Preghiere di 5° livello', 'Preghiere di 6° livello', 'Preghiere di 7° livello', 'Preghiere di 8° livello', 'Preghiere di 9° livello'];
  const ROMANI = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const CLASSI_BREVIARIO = ['Chierico', 'Druido', 'Paladino'];
  // Livello massimo degli incantesimi che la classe prepara (Manuale del Giocatore: tabelle di classe)
  const livelloMaxInc = (classe, L) => (classe === 'Paladino' ? (L < 2 ? 0 : Math.min(5, Math.ceil(L / 4))) : Math.min(9, Math.ceil(L / 2)));
  const linkDescrizione = (v) => (v?.wiki ? WIKI + v.wiki.replace(/ /g, '_') : v && PAGINE_DD[v.nome] ? `${DUNGEONEDRAGHI}${PAGINE_DD[v.nome]}/` : '');
  // Dati dell'incantesimo scelto (pagina destra del libro)
  const paginaIncantesimo = (v, nome, extra = '') => `<h2 class="grim-titolo">${esc(nome)}</h2>
      ${v ? `<div class="grim-dati"><div><i>Livello</i> ${v.livello ? `${v.livello}°` : 'trucchetto'} · ${esc(v.scuola || '')}</div>
        ${v.tempo ? `<div><i>Tempo di lancio</i> ${esc(v.tempo)}${v.rituale ? ' (rituale)' : ''}</div>` : ''}${v.gittata ? `<div><i>Gittata</i> ${esc(v.gittata)}</div>` : ''}
        ${v.componenti ? `<div><i>Componenti</i> ${esc(v.componenti)}</div>` : ''}${v.durata ? `<div><i>Durata</i> ${v.conc ? 'concentrazione, ' : ''}${esc(v.durata)}</div>` : ''}
        <div><i>Classi</i> ${esc(v.classi.join(', '))}</div></div>` : ''}
      ${extra}
      <div class="grim-fregio">❧</div>
      <div class="grim-testo">${linkDescrizione(v) ? `<p><a href="${esc(linkDescrizione(v))}" target="_blank" rel="noopener">Descrizione completa ↗</a></p>` : '<p class="grim-carica">La descrizione è sul Manuale del Giocatore.</p>'}</div>`;
  function datiLibro(p, classe) {
    const d = dati(p);
    const c = calcola(p);
    const x = c.incantatori.find((y) => y.classe === classe);
    const L = n(d.classi.find((cl) => classeDi(cl.nome)?.nome === classe)?.livello);
    const voci = d.incantesimi.filter((s) => s.classe === classe);
    const contati = voci.filter((s) => !s.sempre || s.conta);
    return { d, c, x, L, voci, max: livelloMaxInc(classe, L), nPrep: contati.filter((s) => s.livello > 0 && s.preparato).length, nTrucchetti: contati.filter((s) => s.livello === 0).length };
  }
  function vistaGrimorio(p) {
    if (!p) return '<p class="vuoto">Personaggio non trovato.</p>';
    const { x, L: Lcl, voci, max, nPrep } = datiLibro(p, 'Mago');
    if (!x) return '<p class="vuoto">Questo personaggio non è un mago.</p>';
    if (globalThis.document) document.title = `Libro degli incantesimi — ${p.nome}`;
    const perLiv = (k) => voci.filter((s) => s.livello === k).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    if (libro.p !== p.id || libro.classe !== 'Mago' || libro.livello == null) Object.assign(libro, { p: p.id, classe: 'Mago', livello: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].find((k) => perLiv(k).length) ?? 1, incantesimo: null });
    const L = libro.livello;
    const lista = perLiv(L);
    const nastri = Array.from({ length: 10 }, (_, k) => `<button class="grim-nastro nastro-${k}${k === L ? ' aperto' : ''}${k <= max ? '' : ' lontano'}${perLiv(k).length ? '' : ' vuoto'}" data-azione="dnd-libro-livello" data-l="${k}" title="${NOMI_LIV[k]}: ${perLiv(k).length}${k <= max ? '' : ' (non ancora preparabili)'}">
        <span class="stoffa"><b>${k}°</b>${perLiv(k).length ? `<small>${perLiv(k).length}</small>` : ''}</span></button>`).join('');
    const elenco = lista.map((s) => {
      const v = incantesimoDi(s.nome);
      return `<button class="grim-voce${libro.incantesimo === s.nome ? ' scelta' : ''}" data-azione="dnd-libro-inc" data-nome="${esc(s.nome)}">
        <span class="grim-voce-nome">${esc(s.nome)}${v?.rituale ? ' <small title="Rituale">Ⓡ</small>' : ''}${v?.conc ? ' <small title="Concentrazione">Ⓒ</small>' : ''}</span>
        ${v ? `<small class="grim-scuola">${esc(v.scuola || '')}</small>` : ''}
        ${L > 0 && (s.preparato || s.sempre) ? '<span class="grim-prep" title="Preparato oggi">✦</span>' : ''}</button>`;
    }).join('');
    const sinistra = `<div class="grim-intestazione"><div class="grim-capolettera">${L}</div>
        <div><h2>${NOMI_LIV[L]}</h2><div class="grim-sotto">${lista.length} ${L ? 'incantesimi scritti' : 'trucchetti conosciuti'}${L && L > max ? ' · non ancora preparabili' : ''}</div></div></div>
      <div class="grim-fregio">❦</div>
      <div class="grim-elenco">${elenco || `<p class="grim-vuota">${L ? 'Nessun incantesimo di questo livello è scritto nel libro.' : 'Nessun trucchetto.'}</p>`}</div>`;
    const scelto = libro.incantesimo && lista.find((s) => s.nome === libro.incantesimo);
    const prepara = scelto && L > 0 && !scelto.sempre
      ? `<div class="brev-centro"><button class="brev-prepara grande" data-azione="dnd-prepara" data-remoto data-id="${p.id}" data-inc="${scelto.id}">${scelto.preparato ? '✕ Non prepararlo più' : '✦ Prepara per oggi'}</button></div>
        <p class="grim-sotto brev-centro">Preparati ${nPrep}/${x.prep ?? '?'} · si cambiano dopo un riposo lungo${incantesimoDi(scelto.nome)?.rituale ? ' · come rituale si lancia anche senza prepararlo' : ''}</p>` : '';
    const destra = scelto ? paginaIncantesimo(incantesimoDi(scelto.nome), scelto.nome, prepara)
      : `<div class="grim-frontespizio">
          <div class="grim-fregio grande">✠</div>
          <h1>Libro degli incantesimi</h1>
          <div class="grim-di">di</div>
          <h2>${esc(p.nome)}</h2>
          <div class="grim-fregio">❦</div>
          <p>Mago di livello ${Lcl} · prepara fino al ${max}° livello</p>
          <p>${voci.filter((s) => s.livello > 0).length} incantesimi scritti · ${nPrep}/${x.prep ?? '?'} preparati oggi</p>
          <p class="grim-consiglio">Scegli un segnalibro in alto e un incantesimo dalla pagina di sinistra.</p>
        </div>`;
    return `<div class="grimorio">
      <div class="grim-libro">
        <div class="grim-nastri">${nastri}</div>
        <div class="grim-pagina grim-sinistra">${sinistra}</div>
        <div class="grim-dorso" aria-hidden="true"></div>
        <div class="grim-pagina grim-destra">${destra}<div class="grim-numero">${L * 2 + 2}</div></div>
      </div>
      <p class="grim-nota">Il libro si aggiorna da solo quando modifichi la scheda; gli incantesimi nuovi si scrivono nel libro dalla scheda del personaggio.</p>
    </div>`;
  }
  function vistaBreviario(p, classe) {
    if (!p) return '<p class="vuoto">Personaggio non trovato.</p>';
    const d0 = dati(p);
    classe = CLASSI_BREVIARIO.includes(classe) ? classe : CLASSI_BREVIARIO.find((k) => d0.classi.some((cl) => classeDi(cl.nome)?.nome === k));
    const { x, L: Lcl, voci, max, nPrep, nTrucchetti } = classe ? datiLibro(p, classe) : {};
    if (!x) return '<p class="vuoto">Questo personaggio non prepara incantesimi divini.</p>';
    if (globalThis.document) document.title = `Breviario — ${p.nome}`;
    const minimo = x.trucchetti != null ? 0 : 1;
    if (libro.p !== p.id || libro.classe !== classe || libro.livello == null) Object.assign(libro, { p: p.id, classe, livello: max >= 1 ? 1 : minimo, incantesimo: null, filtro: '' });
    const L = libro.livello;
    const preparati = voci.filter((s) => s.livello === L && (L === 0 || s.preparato || s.sempre)).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const attr = `data-remoto data-id="${p.id}" data-classe="${esc(classe)}"`;
    const nastri = Array.from({ length: 10 }, (_, k) => {
      if (k === 0 && minimo) return '';
      const q = voci.filter((s) => s.livello === k && (k === 0 || s.preparato || s.sempre)).length;
      return `<button class="grim-nastro sacro-${k}${k === L ? ' aperto' : ''}${k <= max ? '' : ' lontano'}" data-azione="dnd-libro-livello" data-l="${k}" title="${NOMI_PREG[k]}${k <= max ? `: ${q}` : ' (non ancora concesse)'}">
        <span class="stoffa"><b>${ROMANI[k]}</b>${k <= max && q ? `<small>${q}</small>` : ''}</span></button>`;
    }).join('');
    const riga = (s) => `<div class="brev-prep"><button class="brev-nome" data-azione="dnd-libro-inc" data-nome="${esc(s.nome)}">${esc(s.nome)}</button>
        ${s.sempre ? `<small class="muto" title="Sempre preparato: ${esc(s.sempre)}">◆ ${esc(s.sempre)}</small>` : `<button class="brev-tasto meno" data-azione="dnd-brev-togli" ${attr} data-nome="${esc(s.nome)}" title="${L ? 'Non prepararla più' : 'Togli il trucchetto'}">−</button>`}</div>`;
    const sinistra = `<div class="brev-intestazione"><div class="brev-raggiera">${ROMANI[L]}</div>
        <h2>${NOMI_PREG[L]}</h2>
        <div class="grim-sotto">${L === 0 ? `trucchetti conosciuti ${nTrucchetti}/${x.trucchetti ?? '?'}` : L > max ? 'non ancora concesse' : `preparate in tutto ${nPrep}/${x.prep ?? '?'} · si cambiano dopo un riposo lungo`}</div></div>
      <div class="brev-fregio">✠</div>
      <h3 class="brev-titoletto">${L ? 'Preparate per oggi' : 'Conosciuti'}</h3>
      ${preparati.map(riga).join('') || '<p class="grim-vuota">Nessuna ancora: sceglile dalla pagina a destra.</p>'}`;
    const scelta = libro.incantesimo ? incantesimoDi(libro.incantesimo) : null;
    const filtro = norm(libro.filtro || '');
    const lista = INCANTESIMI.filter((v) => (v.classi.includes(x.lista) || x.ampliati?.nomi.includes(v.nome)) && v.livello === L && (!filtro || norm(v.nome).includes(filtro))).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const gia = (nome) => voci.find((s) => norm(s.nome) === norm(nome) && (s.livello === 0 || s.preparato || s.sempre));
    const tasto = (v, grande) => (L > max ? '' : gia(v.nome) ? `<span class="brev-prepara${grande ? ' grande' : ''} presa" title="Già ${L ? 'preparata' : 'conosciuto'}">✦</span>`
      : `<button class="brev-prepara${grande ? ' grande' : ''}" data-azione="dnd-brev-prepara" ${attr} data-nome="${esc(v.nome)}">${grande ? `✠ ${L ? 'Prepara per oggi' : 'Impara il trucchetto'}` : '✠'}</button>`);
    const destra = scelta
      ? `<button class="brev-indietro" data-azione="dnd-libro-inc" data-nome="">← torna all'elenco</button>
        ${paginaIncantesimo(scelta, scelta.nome, scelta.livello === L ? `<div class="brev-centro">${tasto(scelta, true)}</div>` : '')}`
      : `<h2 class="brev-lista-titolo">${L ? 'Le preghiere concesse' : 'I trucchetti'}</h2>
        <div class="grim-sotto brev-centro">${lista.length} incantesimi da ${esc(x.lista.toLowerCase())} di ${L ? `${L}° livello` : 'livello 0'}</div>
        <input class="brev-cerca" data-dnd-brev-filtro placeholder="Cerca…" value="${esc(libro.filtro || '')}">
        <div class="brev-lista">${lista.map((v) => `<div class="brev-voce${gia(v.nome) ? ' presa' : ''}">
            <button class="brev-nome" data-azione="dnd-libro-inc" data-nome="${esc(v.nome)}">${esc(v.nome)}</button>${v.rituale ? ' <small title="Rituale">Ⓡ</small>' : ''}
            <small class="grim-scuola">${esc(v.scuola || '')}</small>${tasto(v, false)}</div>`).join('') || '<p class="grim-vuota">Nessun incantesimo trovato.</p>'}</div>`;
    return `<div class="grimorio sacro">
      <div class="grim-libro">
        <div class="grim-nastri">${nastri}</div>
        <div class="grim-pagina grim-sinistra"><div class="brev-cornice">${sinistra}</div></div>
        <div class="grim-dorso" aria-hidden="true"></div>
        <div class="grim-pagina grim-destra"><div class="brev-cornice">${destra}</div></div>
      </div>
      <p class="grim-nota">✠ Breviario di ${esc(p.nome)} · ${esc(classe)} di livello ${Lcl} · le scelte vengono scritte nella scheda del personaggio.</p>
    </div>`;
  }
  // Prepara (o impara, se trucchetto) dal breviario: controlla livello e quanti
  function preparaBreviario(p, classe, nome) {
    const { d, x, voci, max, nPrep, nTrucchetti } = datiLibro(p, classe);
    const v = incantesimoDi(nome);
    if (!x || !v) return;
    if (v.livello > max) return ctx.toast(`Prepari incantesimi fino al ${max}° livello`, 'errore');
    const s = voci.find((y) => norm(y.nome) === norm(v.nome));
    if (s && (s.sempre || s.preparato || v.livello === 0)) return;
    if (v.livello === 0 && x.trucchetti != null && nTrucchetti >= x.trucchetti) return ctx.toast(`Conosci già ${x.trucchetti} trucchetti`, 'errore');
    if (v.livello > 0 && x.prep && nPrep >= x.prep) return ctx.toast(`Hai già preparato ${x.prep} incantesimi: togline uno prima`, 'errore');
    if (s) s.preparato = true;
    else d.incantesimi.push({ id: uid(), classe, nome: v.nome, livello: v.livello, preparato: true });
    ctx.salva(); ctx.render();
  }

  return {
    CAMPI_CALCOLATI,
    dati,
    vistaScheda,
    vistaGrimorio,
    vistaBreviario,
    azioni,
    moduli: {},
    calcola: (p) => calcola(p),
    // Oggetti indossati per parte del corpo (usato dalle prove)
    slotIndossati: (p) => slotIndossatiDnd(dati(p)),
    bonusDi: (p) => dati(p).effetti,
    tira: (p, k) => tira(p, k),
    danno: (p, q, modo) => applicaDanno(p, q, modo),
    infoCombattimento(p) {
      const c = calcola(p);
      const d = dati(p);
      return { modIniz: c.iniz, inizModo: Number(!!c.E.modi('iniz').piu || c.modi('prova', 'DES', 'Iniziativa').piu.length > 0) - Number(c.E.modi('iniz').meno || c.modi('prova', 'DES').meno.length > 0), morte: { ...d.morte }, modi: riassuntoModi(c), ca: c.ca, pfMax: c.pfMax, pfAtt: c.pfAtt, temp: n(d.pf.temp), ts: Object.fromEntries(CARS.map((s) => [s, c.ts[s].tot])), tsDadi: Object.fromEntries(CARS.map((s) => [s, c.ts[s].dado])),
        forma: tastiForma(p, d, c), formaEffetti: c.forma ? c.armi.filter((a) => a.effetto).map((a) => `${a.nome}: ${[MD?.regola(a.effetto), ...(a.effetto.d || [])].filter(Boolean).join(' · ')}`) : [], multi: c.forma?.m[24]?.m || '',
        armi: c.forma ? c.armi : d.armi.map((a) => { const x = c.armi.find((y) => y.id === a.id); return { id: a.id, nome: nomeArma(a) || 'Arma', colpo: x?.colpo ?? 0, dado: x?.dado || '', danni: x?.danni || '', critico: x?.critico || '', due: x?.due || null, rischio: !!x?.rischio }; }), condizioni: d.condizioni,
        furtivo: c.furtivo, furtivoCritico: c.furtivo ? DANNI.critico(c.furtivo) : '', punizione: c.punizione, colpi: c.colpi.map((x) => ({ ...x, critico: DANNI.critico(x.dadi) })), manovre: Object.entries(c.usabili).filter(([, u]) => u.manovra).map(([k, u]) => ({ k, nome: u.nome, r: u.r, et: u.et })), dadoManovra: pagaManovra(c, d)?.dado || '', dadiManovra: dadiManovra(c).reduce((a, x) => a + Math.max(0, x.max - n(d.risorseUsate[x.chiave])), 0), iraResiste: c.iraResiste, metamagia: rigaMetamagia(p, d, c), fonte: puntiStreg(c, d) ? tastoFonte(p, d, c) : '', berserker: c.berserker, concVantaggio: c.concVantaggio, inIra: c.inIra, ire: c.risorse.some((x) => x.chiave === 'ira'),
        incantesimo: (() => { const s = d.incantesimi.find((y) => y.id === d.incAperto); return s && DANNI.VOCI[s.nome] ? { nome: s.nome, tiri: rigaTiriInc(p, c, d, s) } : null; })() };
    },
    migraRegolamento(r) { r.risorse = []; },
    input(el) {
      if (el.dataset.dndBrevFiltro !== undefined) {
        libro.filtro = el.value;
        const pos = el.selectionStart;
        ctx.render();
        const nuovo = document.querySelector('[data-dnd-brev-filtro]');
        if (nuovo) { nuovo.focus(); nuovo.setSelectionRange(pos, pos); }
        return true;
      }
      if (el.dataset.dndSfoglia !== undefined) { sfoglia[el.dataset.dndSfoglia] = el.value; ctx.render(); return true; }
      if (el.dataset.dndCerca !== undefined) { filtroInc[el.dataset.dndCerca] = el.value; return true; }
      if (el.dataset.dndSalita) { if (salita) { salita[el.dataset.dndSalita] = el.value; if (el.dataset.dndSalita === 'classe') { salita.car = []; salita.sottoclasse = ''; } if (el.dataset.dndSalita === 'nomeTalento') salita.carTalento = ''; } ctx.render(); return true; }
      if (el.dataset.dndScelta !== undefined) {
        const p = ctx.personaggio(el.dataset.id);
        if (p) {
          const d = dati(p);
          const voce = el.dataset.dndScelta === 'talento' ? d.capacita.find((x) => x.id === el.dataset.k) : null;
          if (el.dataset.dndScelta === 'talento' && !voce) return true;
          const l = [...((voce ? voce.scelte : scelteDi(d, el.dataset.k)) || [])];
          while (l.length < Number(el.dataset.i)) l.push('');
          l[Number(el.dataset.i)] = el.value;
          if (voce) voce.scelte = l; else d.scelte[el.dataset.k] = l.filter(Boolean);
          ctx.salva();
        }
        return true;
      }
      if (el.dataset.dndRisorsa !== undefined) { const p = ctx.personaggio(el.dataset.id); if (p) { const d = dati(p); const max = n(el.dataset.max); d.risorseUsate[el.dataset.dndRisorsa] = Math.max(0, Math.min(max, max - n(el.value))); ctx.salva(); } return true; }
      if (el.dataset.dnd) { applica(el); return true; }
      const sch = el.closest('[data-dnd-scheda]');
      if (sch) { const p = ctx.personaggio(sch.dataset.dndScheda); if (p) aggiorna(p); }
      return false;
    },
    change(el) {
      if (el.dataset.dndSfoglia !== undefined) return true;
      // La ricerca negli incantesimi si applica alla conferma (Invio o uscita dal campo), così il campo non perde il fuoco mentre si scrive
      if (el.dataset.dndCerca !== undefined) { filtroInc[el.dataset.dndCerca] = el.value; ctx.render(); return true; }
      if (el.dataset.dndSalita) return true;
      if (el.dataset.dndScelta !== undefined) { ctx.render(); return true; }
      if (el.dataset.dndRisorsa !== undefined) { ctx.render(); return true; }
      // Scrivendo il nome di uno scudo in una riga di Armature, la riga diventa «scudo» (si somma all'armatura)
      const armM = el.dataset.dnd && el.dataset.dnd.match(/^armature#([^|]+)\|nome$/);
      if (armM) {
        const p = ctx.personaggio(el.dataset.id);
        const a = p && dati(p).armature.find((x) => x.id === armM[1]);
        if (a && a.tipo !== 'scudo' && pareScudo(a.nome)) { faiScudo(a); ctx.salva(); ctx.render(); }
        return true;
      }
      if (el.dataset.dnd) { if (el.dataset.ridisegnaDnd !== undefined) ctx.render(); return true; }
      return false;
    },
  };
};
