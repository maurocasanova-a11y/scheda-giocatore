'use strict';
// Dati di Vampiri: Secoli Bui (edizione 20° anniversario, manuale italiano). Solo numeri di gioco, nomi ufficiali
// e riassunti brevi scritti a parole nostre: per il testo completo si rimanda alla pagina del manuale (pag).
(function () {
  const ATTRIBUTI = {
    Fisici: [['FOR', 'Forza'], ['DES', 'Destrezza'], ['COS', 'Costituzione']],
    Sociali: [['CAR', 'Carisma'], ['PER', 'Persuasione'], ['ASP', 'Aspetto']],
    Mentali: [['PCZ', 'Percezione'], ['INT', 'Intelligenza'], ['PRO', 'Prontezza']],
  };
  const ABILITA = {
    Attitudini: ['Atletica', 'Autorità', 'Consapevolezza', 'Empatia', 'Espressività', 'Intimidire', 'Rapidità di Mano', 'Rissa', 'Sesto Senso', 'Sotterfugio'],
    Capacità: ['Affinità Animale', 'Armi da Mischia', 'Cavalcare', 'Commercio', 'Espressione Artistica', 'Furtività', 'Galateo', 'Manualità', 'Sopravvivenza', 'Tiro con l’Arco'],
    Conoscenze: ['Accademiche', 'Enigmi', 'Governo Domestico', 'Investigare', 'Legge', 'Medicina', 'Occulto', 'Politica', 'Saggezza Popolare', 'Teologia'],
  };
  const DISCIPLINE = ['Abombwe', 'Animalità', 'Ascendente', 'Auspex', 'Bardo', 'Chimerismo', 'Daimonion', 'Demenza', 'Dominazione', 'Misticismo Abissale',
    'Mytherceria', 'Necromanzia', 'Ogham', 'Oscurazione', 'Ottenebramento', 'Potenza', 'Proteide', 'Quietus', 'Robustezza', 'Serpentis', 'Spiritus',
    'Stregoneria Koldunica', 'Taumaturgia', 'Temporis', 'Valeren', 'Velocità', 'Vicissitudine', 'Volo'];
  const BACKGROUND = ['Alleati', 'Contatti', 'Dominio', 'Fama', 'Generazione', 'Gregge', 'Identità Alternativa', 'Influenza', 'Mentore', 'Risorse', 'Seguaci', 'Status'];
  const ARCHETIPI = ['Altruista', 'Architetto', 'Autocrate', 'Bambino', 'Bullo', 'Burbero', 'Camaleonte', 'Competitore', 'Conformista', 'Cospiratore', 'Deviato',
    'Dilettante', 'Enigmatico', 'Entusiasta', 'Fanatico', 'Filosofo', 'Furfante', 'Galante', 'Gaudente', 'Giudice', 'Giullare', 'Guru', 'Idealista', 'Martire',
    'Masochista', 'Mercenario', 'Mostro', 'Occhio del Ciclone', 'Paladino', 'Pedagogo', 'Penitente', 'Perfezionista', 'Ribelle', 'Ripugnante', 'Sadico',
    'Soldato', 'Solitario', 'Sopravvissuto', 'Temerario', 'Tiranno', 'Tradizionalista', 'Visionario'];

  // Clan e linee di sangue: discipline di clan, debolezza in breve, pagina del manuale.
  // «liberi»: discipline del clan d’origine da scegliere (Figli di Osiride, Kiasyd)
  const C = (disc, debolezza, pag, extra = {}) => ({ disc, debolezza, pag, ...extra });
  const CLAN = {
    Assamiti: C(['Ascendente', 'Auspex', 'Quietus'], 'I visir hanno un’ossessione legata alla loro Abilità creativa o intellettuale più alta, che agisce come un’alienazione; con i secoli la pelle si scurisce.', 42),
    Brujah: C(['Ascendente', 'Potenza', 'Velocità'], '+2 alla difficoltà per resistere alla frenesia; non possono spendere Volontà per evitarla, solo per interromperla.', 44),
    Cappadoci: C(['Auspex', 'Necromanzia', 'Robustezza'], 'Aspetto cadaverico che il sangue non riesce a nascondere e che peggiora con l’età.', 46),
    Gangrel: C(['Animalità', 'Proteide', 'Robustezza'], 'Ogni frenesia può lasciare un tratto animale, fisico o mentale.', 48),
    Lasombra: C(['Dominazione', 'Ottenebramento', 'Potenza'], 'Non si riflettono; la luce del sole infligge loro un livello di danno aggravato in più.', 50),
    Malkavi: C(['Auspex', 'Demenza', 'Oscurazione'], 'Un’alienazione permanente scelta alla creazione; la Volontà la tiene a bada solo un turno alla volta.', 52),
    Nosferatu: C(['Animalità', 'Oscurazione', 'Potenza'], 'Aspetto 0, che non può salire; falliscono le prime impressioni (tranne per intimidire).', 54, { aspettoZero: true }),
    Ravnos: C(['Animalità', 'Chimerismo', 'Robustezza'], 'Un tratto della personalità, scelto alla creazione, a cui non sanno resistere quando ne hanno l’occasione.', 56),
    'Seguaci di Set': C(['Ascendente', 'Oscurazione', 'Serpentis'], 'Subiscono il doppio dei danni aggravati dalla luce del sole.', 58),
    Toreador: C(['Ascendente', 'Auspex', 'Velocità'], 'Davanti alla bellezza tirano Autocontrollo o Istinto (difficoltà 5) o ne restano rapiti finché dura la scena.', 60),
    Tremere: C(['Auspex', 'Dominazione', 'Taumaturgia'], 'Il primo sorso di sangue cainita conta doppio per il vincolo; il clan conserva una fiala del loro sangue.', 62),
    Tzimisce: C(['Animalità', 'Auspex', 'Vicissitudine'], 'Riposano con due manciate di terra natia, altrimenti ogni giorno le riserve di dadi si dimezzano.', 64),
    Ventrue: C(['Ascendente', 'Dominazione', 'Robustezza'], 'Si nutrono solo di un tipo preciso di mortale: il resto non li sazia.', 66),
    Ahrimane: C(['Animalità', 'Potenza', 'Spiritus'], 'Non possono creare vincoli di sangue né ghoul.', 70, { linea: true }),
    Anda: C(['Animalità', 'Proteide', 'Robustezza'], 'Nella prima ora dopo il tramonto e nell’ultima prima dell’alba le riserve sono limitate dal Sentiero.', 72, { linea: true }),
    Baali: C(['Ascendente', 'Daimonion', 'Oscurazione'], 'Chi brandisce un simbolo religioso contro di loro conta come se avesse 1 punto in più di Vera Fede.', 74, { linea: true }),
    Bonsam: C(['Abombwe', 'Oscurazione', 'Potenza'], 'Nella vera forma terrorizzano i mortali che falliscono un tiro di Coraggio (difficoltà 7).', 76, { linea: true }),
    Danava: C(['Dominazione', 'Robustezza', 'Taumaturgia'], 'Il sangue animale non li nutre.', 78, { linea: true }),
    'Figli di Osiride': C(['Bardo'], 'La debolezza del clan d’origine; dopo l’iniziazione non possono più Abbracciare.', 80, { linea: true, liberi: 2 }),
    Gargoyle: C(['Potenza', 'Robustezza', 'Volo'], 'Creature sociali: soffrono se restano davvero soli al mondo.', 82, { linea: true }),
    Giovani: C(['Auspex', 'Necromanzia', 'Robustezza'], 'Pelle cinerea come i Cappadoci; il loro Bacio è doloroso.', 84, { linea: true }),
    Impundulu: C(['Ascendente', 'Necromanzia', 'Robustezza'], 'Si sostengono solo grazie alla strega con cui sono legati.', 86, { linea: true }),
    Kiasyd: C(['Mytherceria'], 'Si riconoscono più facilmente come creature ultraterrene; il ferro freddo li ferisce con danni aggravati e può scatenare la frenesia.', 88, { linea: true, liberi: 2 }),
    Lamie: C(['Necromanzia', 'Potenza', 'Robustezza'], 'Un legame con la morte diverso da quello dei Cappadoci: vedi il manuale.', 90, { linea: true }),
    Lhiannan: C(['Animalità', 'Ascendente', 'Ogham'], 'Portano dentro di sé il frammento di uno spirito.', 92, { linea: true }),
    Nagaraja: C(['Auspex', 'Dominazione', 'Necromanzia'], 'Devono mangiare carne cruda e fresca; hanno i Difetti Morso Irregolare e Mangiacarne senza compenso.', 94, { linea: true }),
    Niktuku: C(['Auspex', 'Potenza', 'Velocità'], 'Dal sangue mortale traggono 1 punto ogni 3; perdono un pallino di Aspetto per secolo.', 96, { linea: true }),
    Ramanga: C(['Ascendente', 'Oscurazione', 'Ottenebramento'], '+1 alla difficoltà di Ascendente e Aizina sugli altri, se non hanno una parte del corpo della vittima.', 98, { linea: true }),
    'Salubri (Casta dei Guaritori)': C(['Ascendente', 'Auspex', 'Valeren'], 'Terzo occhio con Valeren; per nutrirsi di chi non vuole serve un tiro di Volontà (difficoltà 6).', 100, { linea: true }),
    'Salubri (Casta dei Guerrieri)': C(['Auspex', 'Robustezza', 'Valeren'], 'Terzo occhio con Valeren; per nutrirsi di qualcuno serve un tiro di Volontà (difficoltà 6).', 102, { linea: true }),
    'Salubri (Casta degli Osservatori)': C(['Auspex', 'Oscurazione', 'Valeren'], 'Terzo occhio con Valeren: vedi il manuale.', 104, { linea: true }),
    'Veri Brujah': C(['Ascendente', 'Potenza', 'Temporis'], '+2 alla difficoltà dei tiri di Coscienza e Convinzione (massimo 9).', 106, { linea: true }),
  };

  // Sentieri e Vie: le due Virtù (la terza è sempre Coraggio), aura, gerarchia dei peccati riassunta (dal punteggio 10 in giù)
  const V = (virtu, peccati = []) => ({ virtu, peccati });
  const CI = ['Convinzione', 'Istinto'];
  const CA = ['Convinzione', 'Autocontrollo'];
  const COA = ['Coscienza', 'Autocontrollo'];
  const SENTIERI = {
    'Sentiero della Bestia': { pag: 115, aura: 'Minaccia', vie: {
      'Via Bestiae': V(CI, ['Mettere a rischio la propria vita', 'Riconoscere un capo', 'Uccidere per divertimento', 'Preferire l’ordine al caos', 'Crudeltà gratuita',
        'Fare qualcosa senza averne nulla in cambio', 'Non uccidere quando è in gioco la sopravvivenza', 'Non difendere ciò che è tuo', 'Non avere nulla di tuo', 'Rifiutare il nutrimento quando si ha fame']),
      'Via del Cacciatore': V(CI), 'Via della Liberazione': V(CI), 'Via dei Viaggi': V(CA) } },
    'Sentiero di Lilith': { pag: 119, aura: 'Incisa e sanguinante', vie: { 'Derech Lilit': V(CI), 'Via delle Spine': V(CI), 'Via dei Veli': V(CI), 'Via della Creazione': V(CI) } },
    'Sentiero della Metamorfosi': { pag: 122, aura: 'Disumana', vie: {
      'Via Mutationis': V(CI, ['Non riuscire a uscire dalla frenesia', 'Offrire conoscenze non richieste', 'Lasciarsi distrarre da emozioni o piaceri', 'Cercare il sapere negli altri',
        'Negarsi il nutrimento', 'Piegarsi alla morale comune quando c’è da imparare', 'Anteporre gli altri alla propria ricerca', 'Rinunciare a un esperimento per pietà o per paura',
        'Amare qualcuno', 'Trascurare di modificare il proprio corpo']) } },
    'Sentiero del Paradiso': { pag: 124, aura: 'Sacralità', vie: {
      'Via Caeli': V(COA, ['Tacere davanti alla corruzione e al peccato', 'Cedere a orgoglio, avidità, lussuria o altri impulsi', 'Dire il falso', 'Nuocere a una persona pia',
        'Nutrirsi di un innocente senza permesso', 'Blasfemia o eresia', 'Uccidere degli innocenti', 'Adorare falsi idoli', 'Aiutare demoni o forze maligne']) } },
    'Sentiero del Peccato': { pag: 126, aura: 'Tentazione', vie: {
      'Via Peccati': V(CI, ['Riconoscere un’autorità sopra la propria', 'Negarsi un desiderio nuovo', 'Trattenersi dalla frenesia', 'Rinunciare a piaceri duraturi per piaceri brevi',
        'Mettere i bisogni altrui davanti ai propri piaceri', 'Fare un giuramento', 'Non reagire a chi vuole vincolarti', 'Rifiutare di nutrirsi o di uccidere quando serve',
        'Sostenere i princìpi di un altro Sentiero', 'Agire contro il proprio interesse']),
      'Via del Piacere': V(CI), 'Via del Diavolo': V(CA), 'Via delle Urla': V(CI) } },
    'Sentiero dei Re': { pag: 130, aura: 'Comando', vie: {
      'Via Regalis': V(CA, ['Trascurare i propri doveri', 'Mancare di rispetto a un pari', 'Anteporre i propri desideri al dovere', 'Trattare un inferiore da pari', 'Uccidere senza motivo',
        'Mostrarsi deboli davanti agli inferiori', 'Non raccogliere una sfida al proprio onore', 'Mancare di rispetto a un superiore', 'Non mantenere la parola data', 'Cedere alla Bestia']),
      'Via della Cavalleria': V(COA), 'Via del Devaraja': V(CA), 'Via del Daena': V(CA) } },
    'Sentiero dell’Umanità': { pag: 134, aura: 'Punti luminosi tremolanti', vie: {
      'Via Humanitas': V(COA, ['Pensieri egoisti', 'Piccoli gesti egoisti', 'Ferire qualcuno', 'Rubare', 'Ferire qualcuno per sbaglio', 'Distruzione gratuita',
        'Ferire qualcuno con passione', 'Ferire qualcuno a sangue freddo', 'Ferire qualcuno senza motivo', 'Gli atti più mostruosi']),
      'Via della Comunità': V(COA), 'Via dell’Illuminazione': V(COA), 'Via del Respiro': V(CA) } },
    'Sentiero del Servizio': { pag: 139, aura: '', vie: { 'Sentiero del Servizio': V(CI) } },
    'Sentiero delle Ossa': { pag: 139, aura: 'Silenzio', vie: { 'Sentiero delle Ossa': V(CA) } },
    'Sentiero dello Yasa': { pag: 141, aura: '', vie: { 'Sentiero dello Yasa': V(CA) } },
  };

  // Generazione: [Caratteristica massima, Punti Sangue massimi, Punti Sangue spendibili per turno] (pag. 342)
  const GENERAZIONI = { 4: [9, 50, 10], 5: [8, 40, 8], 6: [7, 30, 6], 7: [6, 20, 4], 8: [5, 15, 3], 9: [5, 14, 2], 10: [5, 13, 1], 11: [5, 12, 1], 12: [5, 11, 1], 13: [5, 10, 1] };
  // Livelli di salute e penalità alla riserva di dadi (pag. 352); dopo Inabilitato viene il Torpore
  const SALUTE = [['Contuso', 0], ['Graffiato', -1], ['Leso', -1], ['Ferito', -2], ['Straziato', -2], ['Menomato', -5], ['Inabilitato', null]];

  window.VSB_DATI = {
    ATTRIBUTI, ABILITA, DISCIPLINE, BACKGROUND, ARCHETIPI, CLAN, SENTIERI, GENERAZIONI, SALUTE,
    // Creazione del personaggio (pag. 152-156)
    CREAZIONE: { attributi: [7, 5, 3], abilita: [13, 9, 5], maxAbilita: 3, discipline: 4, background: 5, virtu: 7, liberi: 15, maxDifetti: 7 },
    // Costo per pallino dei punti liberi (pag. 158)
    COSTI_LIBERI: { attr: 5, abil: 2, disc: 7, bg: 1, virtu: 2, sentiero: 2, volonta: 1 },
    // Esperienza (pag. 177): costo per pallino; «x» = moltiplica il punteggio attuale
    COSTI_PX: { nuovaAbil: 3, nuovaDisc: 10, attr: 4, abil: 2, discClan: 5, disc: 7, virtu: 2, volonta: 1, sentiero: 2, specializzazione: 1 },
    DIFFICOLTA: [[3, 'Facile'], [4, 'Comune'], [5, 'Semplice'], [6, 'Normale'], [7, 'Impegnativo'], [8, 'Difficile'], [9, 'Estremamente difficile'], [10, 'Quasi impossibile']],
    GRADI: ['Marginale', 'Moderato', 'Completo', 'Eccezionale', 'Fenomenale'],
  };
})();
