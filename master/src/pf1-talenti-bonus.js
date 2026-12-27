'use strict';
// Bonus che i talenti di Pathfinder 1ª edizione danno SEMPRE, senza condizioni: la scheda li somma da sola (src/pf1.js, effettiTalenti).
// Regole prese dalla pagina di ogni talento di Golarion Insider. Quelli che dipendono da scelte di combattimento sono in src/pf1.js.
// Effetto: [bersaglio, valore, tipo di bonus]. Bersagli: iniz, ts, tempra, riflessi, volonta, ca, proveCar, abil:Nome, vel (metri),
// «car:CAR» = tutte le abilità di quella caratteristica, «fam:Conoscenze» = tutta la famiglia. Con «s» al posto del tipo: +2 che diventa +4 con 10 gradi.
window.PF1_TALENTI_BONUS = (() => {
  const s2 = (...abil) => abil.map((a) => ['abil:' + a, 2, 's']);
  const piu = (v, ...abil) => abil.map((a) => ['abil:' + a, v]);
  const FISSI = {
    'Iniziativa Migliorata': [['iniz', 4]], 'Tempra Possente': [['tempra', 2]], 'Riflessi Fulminei': [['riflessi', 2]], 'Volontà di Ferro': [['volonta', 2]],
    Schivare: [['ca', 1, 'schivare']], 'Schivare (Mitico)': [['ca', 1, 'schivare']],
    'Prete Combattente': [['iniz', 1]], 'Mente Distorta': [['iniz', 2], ['volonta', 1]],
    'Lupo Solitario': [['tempra', 1]], 'Nato nel Paese': [['volonta', 1]], 'Nato in Città': [['riflessi', 1]], Indimenticato: [['volonta', 1]],
    'Nefandezza Velata': [['volonta', 1], ...piu(1, 'Diplomazia', 'Intimidire')], 'Pellegrino Religioso': [['volonta', 1, 'sacro'], ['abil:Diplomazia', 1, 'sacro'], ['abil:Sopravvivenza', 1, 'sacro']],
    'Pelle di Ferro': [['ca', 1, 'armatura naturale']], 'Armatura della Fossa': [['ca', 2, 'armatura naturale']], 'Anima di Roccia': [['ca', 1, 'armatura naturale+']],
    'Carne Contorta': [['ca', 1, 'armatura naturale'], ['abil:Intimidire', 2], ['car:CAR', -1], ['tempra', -1]],
    'Carni Angeliche': piu(-2, 'Camuffare', 'Furtività'),
    // +2 a due abilità, +4 a quella con almeno 10 gradi
    Allerta: s2('Percezione', 'Intuizione'), Atletico: s2('Nuotare', 'Scalare'), Acrobatico: s2('Acrobazia', 'Volare'), Ingannevole: s2('Raggirare', 'Camuffare'),
    'Affinità Animale': s2('Addestrare Animali', 'Cavalcare'), Manolesta: s2('Disattivare Congegni', 'Rapidità di Mano'), Autosufficiente: s2('Guarire', 'Sopravvivenza'),
    Furtivo: s2('Artista della Fuga', 'Furtività'), Persuasivo: s2('Diplomazia', 'Intimidire'), 'Vocazione Magica': s2('Sapienza Magica', 'Utilizzare Congegni Magici'),
    'Intuito Oracolare': s2('Intuizione', 'Sapienza Magica'), 'Intelligenza da Strada': s2('Conoscenze (locali)', 'Intuizione'), 'Ricercatore Arcano': s2('Sapienza Magica'),
    'Vero Amore': s2('Intuizione'), 'Passato Dimenticato': s2('Percezione'), 'Sangue Innocente': s2('Intimidire'), 'Respingere il Mietitore': s2('Guarire'),
    'Costruttore di Monumenti': s2('Conoscenze (ingegneria)'),
    'Gambe da Marinaio': piu(2, 'Acrobazia', 'Nuotare', 'Scalare'), 'Saldo e Agile': [['abil:Acrobazia', 2, 'razziale'], ['abil:Scalare', 2, 'razziale']],
    'Sensi Accurati': [['abil:Percezione', 2, 'razziale']], // +4 al posto del +2 di Sensi Acuti, che la razza dà già
    'Stile del Serpente': piu(2, 'Intuizione'), 'Maestro Alchimista': piu(2, 'Artigianato (alchimia)'), 'Mastro Birraio': piu(2, 'Artigianato (alchimia)', 'Professione (birraio)'),
    'Occhio del Dissotterratore': piu(2, 'Valutare'), 'Iniziata delle Fanciulle Grigie': piu(1, 'Conoscenze (locali)', 'Diplomazia'),
    'Nobile Rampollo': piu(2, 'Conoscenze (nobiltà)'), 'Retaggio Perduto': [['car:CAR', 1]], 'Grande Esperienza': [['fam:Conoscenze', 2], ['fam:Professione', 2]],
    Agile: [['vel', 1.5]], 'Agile (Mitico)': [['vel', 1.5]],
  };
  // Versione mitica dei talenti da +2 a due abilità: il bonus aumenta di 2
  for (const k of ['Allerta', 'Atletico', 'Acrobatico', 'Ingannevole', 'Affinità Animale', 'Manolesta', 'Autosufficiente', 'Furtivo', 'Persuasivo', 'Vocazione Magica']) {
    FISSI[`${k} (Mitico)`] = FISSI[k].map(([a]) => [a, 2]);
  }
  // Talenti in cui si sceglie una voce tra quelle del manuale: «Nome (voce)»
  const OPZIONI = {
    'Nato in Città': { Magnimar: piu(2, 'Diplomazia'), Korvosa: piu(2, 'Intimidire'), Riddleport: piu(2, 'Raggirare') },
    'Cicatrici Tribali': { 'Pelle d\'Orso': [['tempra', 1], ...piu(2, 'Intimidire')], 'Grandi Zanne': [...piu(2, 'Cavalcare'), ['man:Oltrepassare', 2], ['man:Spingere', 2]],
      'Baratro di Ghiaccio': [['riflessi', 1], ...piu(2, 'Scalare')], 'Caccia Notturna': piu(2, 'Percezione', 'Sopravvivenza'),
      'Piuma di Rapace': [['vel', 1.5], ...piu(2, 'Acrobazia')], 'Mandibola da Bradipo': [['volonta', 1], ...piu(2, 'Addestrare Animali')] },
    'Spirito Totem': { 'Clan della Luna': [['volonta', 1], ...piu(2, 'Percezione')], 'Clan dell\'Ascia': piu(2, 'Intimidire'), 'Clan del Falco': [['iniz', 2], ...piu(2, 'Cavalcare')],
      'Clan della Guglia': [['tempra', 1], ...piu(2, 'Percezione')], 'Clan del Sole': [['riflessi', 1], ...piu(2, 'Acrobazia')], 'Clan del Teschio': piu(2, 'Guarire'),
      'Clan del Vento': [['vel', 1.5], ...piu(2, 'Acrobazia')] },
    'Nobile Rampollo': { 'delle Arti': [['fam:Intrattenere', 1]], 'della Magia': [], 'della Pace': [], 'di Guerra': [] }, // di Guerra: iniziativa con CAR, in calcola
    'Aspetto della Bestia': { 'Sensi della Notte': [], 'Artigli della Bestia': [], 'Balzo del Predatore': [], 'Istinto Selvaggio': [['iniz', 2], ...piu(2, 'Sopravvivenza')] },
    'Cranio Allungato': { 'Carisma e Saggezza −1, Intelligenza +2': [['car:CAR', -1], ['car:SAG', -1], ['car:INT', 2]], 'Carisma e Intelligenza −1, Saggezza +2': [['car:CAR', -1], ['car:INT', -1], ['car:SAG', 2]] },
    'Carni Angeliche': { Acciaio: [['ca', 1, 'armatura naturale']], Argenteo: [], 'altro metallo': [] },
    'Dono della Madre': { 'Artigli della Megera': [], 'Durezza Sorprendente': [['ca', 1, 'armatura naturale+']], 'Resistenza Prodigiosa': [] },
  };
  // Abilità rese di classe
  const DI_CLASSE = { 'Intelligenza da Strada': ['Conoscenze (locali)'], 'Nobile Rampollo': ['Conoscenze (nobiltà)'] };
  // Bonus ai tiri salvezza che valgono solo in certe situazioni: [tiro (o «tutti»), valore, tipo, situazione]
  const st = 'senza tipo';
  const paura = 'contro effetti di paura';
  const TS = {
    'Affinità Necromantica': ['tutti', 2, st, 'contro energia negativa, livelli negativi e danni o penalità alle caratteristiche'], 'Allerta Prodigiosa': ['tutti', 2, st, 'contro sonno e charme'],
    'Amore Distorto': ['tutti', 2, st, 'contro ammaliamenti'], 'Anima di Ferro': ['tutti', 4, 'razziale', 'contro incantesimi e capacità magiche (sostituisce Resistenza)'],
    Apprensura: ['volonta', 1, st, 'contro ammaliamenti'], 'Armi Roventi': ['tutti', 2, st, 'contro fuoco e luce'], 'Camminatore delle Cenge': ['tutti', 4, st, 'contro ciò che fa cadere proni'],
    'Curiosità Intrepida': ['tutti', 1, st, 'contro effetti di emozione'], 'Destino Impavido': ['tutti', 1, st, 'contro effetti di emozione'], 'Sicurezza Intimidatrice': ['tutti', 1, st, 'contro effetti di emozione'],
    'Disciplina Focalizzata': ['tutti', 2, st, paura], 'Disciplina Molthune': ['tutti', 2, st, paura], 'Domatore del Fuoco': ['tutti', 2, st, 'contro incantesimi di fuoco'],
    'Esiliatore Vendicativo': ['tutti', 2, st, 'contro demoni e loro adoratori'], 'Forza del Diamante': ['tutti', 2, st, paura], 'Guardare Oltre': ['tutti', 2, st, paura],
    'Lettore Accorto': ['tutti', 4, st, 'contro magie scritte (rune, glifi, simboli)'], 'Mangia Carogne': ['tutti', 2, 'razziale', 'contro malattie e veleni da ingestione'],
    'Marine della Compagnia delle Sciabole': ['tutti', 2, st, paura], 'Movenze del Ragno': ['tutti', 4, st, 'contro ragnatele'],
    'Obbedienza Agonizzante': ['tutti', 4, st, 'contro trame illusorie e attacchi con lo sguardo'], 'Occhi Acuti': ['tutti', 2, 'razziale', 'contro illusioni'],
    'Oratore Accorto': ['volonta', 2, st, 'contro chi scruta o legge la mente'], 'Passo Arioso': ['tutti', 2, st, 'contro aria ed elettricità'],
    'Resistenza Necromantica': ['tutti', 2, st, 'contro la necromanzia'], 'Risoluzione dell\'Aquila': ['tutti', 1, st, 'contro effetti di influenza mentale'],
    Risorto: ['tutti', 2, st, 'contro effetti di morte e paura'], Robusto: ['tutti', 2, st, 'contro danni da freddo'], 'Sangue Angelico': ['tutti', 2, st, 'contro effetti con descrittore male'],
    'Sangue dello Sciacallo': ['tutti', 4, st, 'contro sonno'], 'Sferzato dalla Tempesta': ['tutti', 2, st, 'contro elettricità'], 'Sguardo Senza Vita': ['volonta', 2, 'cognitivo', 'contro effetti di emozione'],
    'Sopravvissuto a Prova di Fuoco': ['tutti', 2, st, 'contro il fuoco'], 'Spirito Libero': ['tutti', 2, 'morale', 'contro effetti di influenza mentale'],
    'Stile del Drago': ['tutti', 2, st, 'contro paralisi, sonno e stordimento'], 'Stile del Pugno Mortale': ['tutti', 2, st, paura], Stoico: ['tutti', 1, st, paura],
    'Stomaco di Ferro': ['tutti', 2, 'razziale', 'contro infermo, nauseato e veleni da ingestione'], 'Testa Dura': ['tutti', 2, st, 'contro barcollante e stordito'],
    'Trapanazione Cranica': ['tutti', 2, 'cognitivo', 'contro maledizioni, possessione e compulsione'], 'Trovatello Fatato': ['tutti', 2, st, 'contro effetti di morte'],
    'Visto e Non Visto': ['tutti', 2, st, 'contro scrutamento e divinazione'], 'Resistenza Fisica': ['tempra', 4, st, 'contro caldo, freddo, fame, sete e soffocamento'],
    'Resistenza Ampliata': ['tutti', 2, 'razziale', 'contro la scuola di magia scelta'], 'Euforia da Pesh': ['tutti', 2, st, 'contro effetti di emozione e paura'],
    'Cavaliere Bruciato': ['riflessi', 4, st, 'per non prendere fuoco'], 'Culto Nemico': ['tutti', 2, 'resistenza', 'contro creature dell\'allineamento scelto'],
    'Faro Spirituale': ['volonta', 1, 'cognitivo', 'contro gli spiriti della categoria scelta'], 'Impianto Cranico': ['tutti', 1, st, 'contro incantesimi di emozione o paura'],
  };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const perNome = (o) => new Map(Object.entries(o).map(([k, v]) => [norm(k), v]));
  return { fissi: perNome(FISSI), opzioni: perNome(OPZIONI), diClasse: perNome(DI_CLASSE), ts: perNome(TS) };
})();
