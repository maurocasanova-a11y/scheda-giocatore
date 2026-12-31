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

  // Storia dei Cainiti, da Caino alla Guerra dei Principi: riassunto scritto da noi (il racconto completo è nel manuale, capitolo uno)
  const STORIA = [
    ['Caino, il primo assassino', 'Le leggende cainite partono dal racconto biblico: Caino uccide il fratello Abele e viene maledetto da Dio. Esiliato nella terra di Nod, vaga solo e soffre, condannato a temere il sole e il fuoco e a nutrirsi di sangue. Diventa così il primo vampiro, il Terzo Mortale, l’Oscuro Padre di tutti i Cainiti. Le storie su di lui sono raccolte nel Libro di Nod, di cui circolano molte versioni che non concordano su nulla.', 32],
    ['Enoch, la Prima Città', 'Caino fonda una grande città, Enoch, e vi accoglie i suoi infanti: secondo i più erano tre, la Seconda Generazione. Questi a loro volta Abbracciano la Terza Generazione, gli Antidiluviani, fondatori dei tredici clan. Da qui vengono le Tradizioni che regolano ancora oggi la società dei Dannati. Presto la città si riempie di invidie e faide di sangue, forse con i primi casi di Morte Ultima e di amaranto.', 33],
    ['Il Diluvio', 'Il Diluvio spazza via Enoch. Molti credono che la Seconda Generazione sia morta allora, altrimenti oggi sarebbe una forza inimmaginabile. Gli Antidiluviani sopravvivono, si disperdono e fondano una Seconda Città, che però cade a sua volta tra tradimenti e ribellioni. Caino si ritira e di lui si perdono le tracce: si dice che dorma e che si risveglierà alla fine del mondo.', 33],
    ['La Guerra dei Secoli', 'Da allora gli Antidiluviani si combattono di nascosto, usando come pedine i propri discendenti, i clan, le città e i regni mortali. Nessuno sa quanti siano ancora in vita: forse dormono, forse sono solo leggenda, ma ogni sventura dei Cainiti viene attribuita ai loro piani. Sotto di loro muovono i Matusalemme di Quarta e Quinta Generazione, i loro strumenti più potenti.', 33],
    ['Cartagine e Roma', 'Nel mondo antico i Cainiti seguono gli imperi dei mortali. A Cartagine i Brujah tentano di ricreare il sogno della Prima Città, una società in cui vampiri e mortali convivono; la città cade sotto Roma, e con essa i loro ideali. I Ventrue si legano a Roma e al suo potere, mentre i Veri Brujah, sopravvissuti alla caduta, rivendicano ancora il nome del clan.', 44],
    ['La Lunga Notte', 'Dopo la caduta di Roma l’Europa entra in un periodo buio e relativamente tranquillo per i Cainiti, che chiamano Lunga Notte. Gli anziani si nascondono tra nobili, chiese e monasteri e tirano le fila da lontano; l’Eresia Cainita si diffonde nella Chiesa. Molte stirpi si perdono o si confondono, e i Salubri, che fondavano la loro autorità sul mito di Caino, cominciano a declinare.', 36],
    ['La Crociata Amara', 'La Quarta Crociata, con il sacco di Costantinopoli nel 1204, sconvolge anche il mondo dei Cainiti e chiude la Lunga Notte. Gli equilibri saltano e gli anziani tornano allo scoperto per contendersi le province.', 36],
    ['La Guerra dei Principi', 'È il tempo del gioco. I Principi e i lord combattono per territori, greggi, prestigio e talvolta per noia, Abbracciando infanti solo per mandarli a morire contro quelli dei rivali. I Tremere, clan giovane nato dalla magia rubata all’immortalità, sono in guerra con gli Tzimisce e danno la caccia ai Salubri; Lasombra e Ventrue si contendono la Chiesa e le corti. Alcuni giovani rifiutano l’autorità degli anziani e si radunano in segreto.', 24],
    ['Le età dei Cainiti', 'I novellini sono ancora sotto la tutela del sire; i neonati sono liberati ma sacrificabili; gli ancillae hanno uno o due secoli e fame di potere; gli anziani superano i duecento anni e governano i domini, per lo più di Sesta e Settima Generazione; i Matusalemme sono i più antichi ancora attivi. Oltre la Dodicesima Generazione si parla di Sangue Debole, a stento vampiri.', 25],
    ['Leggende e paure', 'La Gehenna sono le Ultime Notti, quando Caino e gli Antidiluviani si risveglieranno per divorare i loro figli. La Golconda è la pace leggendaria tra l’anima e la Bestia, che libererebbe dalla fame e dal sole. Il Wassail è la frenesia ultima di chi si arrende del tutto alla Bestia. L’amaranto, il bere l’anima di un altro Cainita, è il peccato più temuto di tutti.', 35],
  ];

  // Descrizione dei clan e delle linee di sangue: soprannomi e un ritratto breve scritto da noi (i dettagli sono nel manuale, alla pagina del clan)
  const DESCRIZIONI_CLAN = {
    Assamiti: ['Figli di Haqim, Saraceni', 'Si considerano i giudici dei Cainiti e i custodi della legge del loro Fondatore. Guerrieri, visir e stregoni vivono nelle terre arabe e guardano agli altri clan con sospetto, pronti a punire chi trasgredisce; con i secoli la loro pelle si scurisce sempre di più.'],
    Brujah: ['Zeloti, Re-Filosofi, Feccia', 'Eredi di un sogno perduto, quello di una città dove Cainiti e mortali convivevano, vivono di ideali e di passione. Scelgono infanti forti e istruiti, amano la folla e i dibattiti e trascinano gli altri con la parola o con la forza; la loro rabbia è sempre vicina alla superficie.'],
    Cappadoci: ['Clan della Morte', 'Studiosi della morte in tutte le sue forme, la contemplano come la più grande delle domande. Pallidi come cadaveri, frequentano cripte, monasteri e ossari e cercano nelle ossa e negli spiriti dei morti le risposte sull’anima e sulla dannazione.'],
    Gangrel: ['Fuorilegge, Teste di Lupo', 'Vivono ai margini della civiltà e rifiutano le aspettative degli altri, parlando e cacciando solo come vogliono loro. Pratici e diretti, dormono in capanni, avamposti o nella terra stessa, e ogni frenesia lascia su di loro un segno della bestia che portano dentro.'],
    Lasombra: ['Magister', 'Un clan potente e diviso tra fedi diverse, che tira le fila della Chiesa e delle corti dall’ombra. Eleganti e ambiziosi, vestono le stoffe più ricche e nascondono la loro natura dietro famiglie, possedimenti e congregazioni; non hanno riflesso e il buio risponde al loro comando.'],
    Malkavi: ['Cassandra, Figli di Malkav, Veggenti', 'La follia del sangue li ha toccati tutti, ma dietro la follia vedono ciò che sfugge agli altri. Imparano presto a sembrare del tutto normali e si nascondono nei luoghi più ordinari, mentre presagi e intuizioni li guidano verso verità che nessuno vuole sentire.'],
    Nosferatu: ['Priori', 'Il sangue li ha resi mostruosi, e ogni Nosferatu porta una deformità tutta sua. Vivono in fogne, catacombe e rovine dimenticate, raccolgono segreti, voci e documenti e li scambiano come la più preziosa delle monete.'],
    Ravnos: ['Cercatori, Ciarlatani, Indesiderati, Modellatori, Vagabondi', 'Viaggiatori senza un posto nel mondo, credono di vedere oltre l’illusione della realtà e la piegano ai loro scopi. Si spostano con le carovane e di locanda in locanda, trattati da criminali ovunque arrivino, e la loro famiglia vendica chi li tratta troppo male.'],
    'Seguaci di Set': ['Setiti, Serpenti', 'Sostengono di discendere dal dio egizio Set e non da Caino, e vogliono riportarne il culto nel mondo minando le fedi cristiana e islamica. Sono in gran parte egiziani o nordafricani, si radunano in templi sotterranei e caverne e conoscono bene i vizi di chi vogliono corrompere.'],
    Toreador: ['Artigiani, Esteti, Vanitas', 'Mecenati e collezionisti, inseguono la bellezza che non possono più creare come un tempo. Abbracciano artisti, amanti e muse, vivono circondati di opere preziose e restano vicini al mondo dei mortali, ma la loro passione è volubile quanto intensa.'],
    Tremere: ['Usurpatori, Tremori', 'Un clan nato da poco da maghi mortali che hanno rubato l’immortalità con la magia del sangue. Pochi e senza veri alleati, si affidano a una gerarchia rigida e ai patti con altri clan, soprattutto i Ventrue; studiano nelle città universitarie o viaggiano vestiti da monaci, e sono in guerra con gli Tzimisce.'],
    Tzimisce: ['Demoni', 'Signori delle montagne della Transilvania, legati alla loro terra e alle famiglie di ghoul che servono da generazioni. Modellano la carne propria e altrui con la Vicissitudine, si presentano come sovrani e osservano l’antica tradizione dell’ospitalità, mentre la guerra preme sui loro confini.'],
    Ventrue: ['Detentori del Potere, Ambitiones, Patrizi', 'Si considerano i fratelli maggiori di tutti i Cainiti e i loro capi naturali. Nobili, ricchi e orgogliosi, governano feudi e corti, vivono dove c’è molta gente da comandare e possono nutrirsi solo di un tipo preciso di mortale.'],
    Ahrimane: ['Valchirie', 'Una linea di sangue tutta femminile, nata da una vendetta e legata agli spiriti della natura. Vivono come preferiscono, lontane dalle regole degli altri clan.'],
    Anda: ['Tartari', 'Cainiti al seguito dell’Orda mongola, vicini per sangue ai Gangrel. Proteggono le loro famiglie e seguono con onore il codice dello Yasa.'],
    Baali: ['Diavoli', 'Seguaci di un male antico, precedente perfino a Satana. Si nascondono e tentano gli altri a peccare, servendo forze che preferiscono restino senza nome.'],
    Bonsam: ['Inosservati, Predatori', 'Cacciatori solitari nati dalla disperazione e dalle tenebre, che sopportano a fatica qualunque compagnia. Nella loro vera forma terrorizzano i mortali.'],
    Danava: ['Figli di Danu', 'Portano nelle vene il potere di un’antica dea indiana e ne traggono una magia del sangue impressionante.'],
    'Figli di Osiride': ['Penitenti, Faraoni', 'Cainiti di clan diversi che hanno abbracciato gli insegnamenti di Osiride per redimersi. Sono capi naturali e guidano i loro seguaci, ma non sempre con mezzi puri; dopo l’iniziazione non possono più Abbracciare.'],
    Gargoyle: ['Grotesque', 'Creature di pietra e sangue create dalla magia dei Tremere come prima linea nella guerra contro gli Tzimisce. Forti e fedeli, alcuni iniziano a desiderare una vita propria.'],
    Giovani: ['Giovanotti', 'Discendenti dei Cappadoci, invece di contemplare la morte cercano di dominarla. Famiglia di mercanti e banchieri veneziani, usano la Necromanzia e le ricchezze per crescere in potere.'],
    Impundulu: ['Stregati, Famigli', 'Vivono legati a una stirpe di streghe africane, che li sostiene e li comanda. Isolati dal resto dei Cainiti, cominciano a cercare altrove come sopravvivere.'],
    Kiasyd: ['Eccentrici, Bizzarri, Farfalle Spezzate', 'Un incrocio tra Cainiti e creature fatate, alti e pallidi, studiosi di cose strane. Sopravvivono rendendosi utili agli altri vampiri; il ferro freddo li ferisce.'],
    Lamie: ['Gorgoni, Lilin', 'Una linea di sangue femminile che venera Lilith, fatta di guerriere e sacerdotesse. Proteggono i Cappadoci, con cui hanno un legame antico.'],
    Lhiannan: ['Streghe', 'Rinunciano alla violenza per vivere in solitudine tra boschi e luoghi antichi, custodi di una magia celtica che passa da sire a infante.'],
    Nagaraja: ['Divoratori di Carne', 'Si nutrono di carne oltre che di sangue e tramano con i morti per raccogliere l’antico sapere di Nod.'],
    Niktuku: ['Gli Affamati', 'Legati alla strega Baba Yaga, possono saziarsi davvero solo del sangue di altri Cainiti.'],
    Ramanga: ['Burattinai, Sanguisughe', 'Figli dell’ambizione e di consigli demoniaci, preferiscono comandare restando dietro le quinte.'],
    'Salubri (Casta dei Guaritori)': ['Unicorni, Pastori, Divoratori di Anime', 'Una delle tre caste morenti dei Salubri, dedicata a curare corpo e anima. Portano un terzo occhio sulla fronte e sono cacciati come demoni.'],
    'Salubri (Casta dei Guerrieri)': ['Ciclopi, Uccisori di Fratelli, Divoratori di Anime', 'La casta guerriera dei Salubri, che difende i fratelli e combatte il male con la spada. Anche loro portano il terzo occhio.'],
    'Salubri (Casta degli Osservatori)': ['', 'La casta che osserva dall’ombra, studia e protegge i segreti dei Salubri. Il loro Valeren serve a vedere e a disinnescare il pericolo.'],
    'Veri Brujah': ['Sapienti, Accademici', 'Sopravvissuti alla caduta di Cartagine, freddi e razionali al contrario degli Zeloti. Vogliono riprendersi il posto che spetta loro tra i grandi clan.'],
  };

  // Sentieri e Vie: le due Virtù (la terza è sempre Coraggio), aura, gerarchia dei peccati riassunta (dal punteggio 10 in giù).
  // Le Vie minori danno solo i peccati che cambiano ({ punteggio: peccato }): gli altri sono quelli della Via principale del Sentiero.
  const V = (virtu, peccati = []) => ({ virtu, peccati });
  const CI = ['Convinzione', 'Istinto'];
  const CA = ['Convinzione', 'Autocontrollo'];
  const COA = ['Coscienza', 'Autocontrollo'];
  const SENTIERI = {
    'Sentiero della Bestia': { pag: 115, aura: 'Minaccia', vie: {
      'Via Bestiae': V(CI, ['Mettere a rischio la propria vita', 'Riconoscere un capo', 'Uccidere per divertimento', 'Preferire l’ordine al caos', 'Crudeltà gratuita',
        'Fare qualcosa senza averne nulla in cambio', 'Non uccidere quando è in gioco la sopravvivenza', 'Non difendere ciò che è tuo', 'Non avere nulla di tuo', 'Rifiutare il nutrimento quando si ha fame']),
      'Via del Cacciatore': V(CI, { 8: 'Ignorare le minacce alla propria caccia', 7: 'Agire senza un piano', 2: 'Cacciare senza prepararsi con il rituale' }),
      'Via della Liberazione': V(CI, { 8: 'Non far capire a qualcuno una verità scomoda', 6: 'Agire senza un piano', 1: 'Cacciare senza prepararsi con il rituale' }),
      'Via dei Viaggi': V(CA, { 8: 'Rinunciare a esplorare', 6: 'Legarsi a un territorio o a un popolo' }) } },
    'Sentiero di Lilith': { pag: 119, aura: 'Incisa e sanguinante', vie: { 'Derech Lilit': V(CI),
      'Via delle Spine': V(CI, { 9: 'Entrare in una comunità di folli', 5: 'Prendere uno studente alla prima occasione', 2: 'Anteporre lo studio altrui al proprio' }),
      'Via dei Veli': V(CI, { 9: 'Accettare una legge di Caino o di Dio', 8: 'Non distruggere le opere dei mentitori noddisti', 4: 'Soffocare chi vuole ardere più forte' }),
      'Via della Creazione': V(CI, { 10: 'Rifiutare ciò che offrono i demoni', 7: 'Abbandonare qualcosa perché brutto o spaventoso', 5: 'Lasciare ai profani un segreto divino della creazione', 1: 'Rifiutare ciò che offrono gli angeli' }) } },
    'Sentiero della Metamorfosi': { pag: 122, aura: 'Disumana', vie: {
      'Via Mutationis': V(CI, ['Non riuscire a uscire dalla frenesia', 'Offrire conoscenze non richieste', 'Lasciarsi distrarre da emozioni o piaceri', 'Cercare il sapere negli altri',
        'Negarsi il nutrimento', 'Piegarsi alla morale comune quando c’è da imparare', 'Anteporre gli altri alla propria ricerca', 'Rinunciare a un esperimento per pietà o per paura',
        'Amare qualcuno', 'Trascurare di modificare il proprio corpo']),
      'Via della Carne': V(CI, {}), 'Via dello Spirito': V(CI, {}) } },
    'Sentiero del Paradiso': { pag: 124, aura: 'Sacralità', vie: {
      'Via di Cristo': V(COA, ['Tacere davanti alla corruzione e al peccato', 'Cedere a orgoglio, avidità, lussuria o altri impulsi', 'Dire il falso', 'Nuocere a una persona pia',
        'Nutrirsi di un innocente senza permesso', 'Blasfemia o eresia', 'Uccidere degli innocenti', 'Adorare falsi idoli', 'Aiutare demoni o forze maligne', 'Non diffondere il Vangelo']),
      'Derech Chaim': V(COA, ['Perdere la purezza rituale', 'Frequentare senza bisogno chi non è ebreo', 'Non cercare il giudizio di un rabbino o non rispettarlo',
        'Violare leggi e usanze della comunità ebraica', 'Perdere il legame con la comunità ebraica', 'Bere sangue proibito', 'Adorare idoli', 'Violenza sessuale',
        'Omicidio', 'Mettere in pericolo la comunità ebraica']),
      'Via del Profeta': V(COA, ['Mancare di rispetto agli anziani', 'Non curarsi degli indifesi', 'Essere disonesti o ingiusti negli accordi', 'Rompere una promessa',
        'Arroganza o vanagloria', 'Nutrirsi di un non musulmano', 'Uccidere ingiustamente', 'Riconoscere un dio diverso da Allah', 'Spezzare l’unità dell’islam',
        'Non sottomettersi alla volontà di Allah']) } },
    'Sentiero del Peccato': { pag: 126, aura: 'Tentazione', vie: {
      'Via Peccati': V(CI, ['Riconoscere un’autorità sopra la propria', 'Negarsi un desiderio nuovo', 'Trattenersi dalla frenesia', 'Rinunciare a piaceri duraturi per piaceri brevi',
        'Mettere i bisogni altrui davanti ai propri piaceri', 'Fare un giuramento', 'Non reagire a chi vuole vincolarti', 'Rifiutare di nutrirsi o di uccidere quando serve',
        'Sostenere i princìpi di un altro Sentiero', 'Agire contro il proprio interesse']),
      'Via del Piacere': V(CI, ['Vergognarsi delle proprie azioni', 'Negarsi un desiderio nuovo', 'Trattenersi dalla frenesia', 'Mostrare modestia',
        'Mettere i bisogni altrui davanti ai propri piaceri', 'Fare un giuramento', 'Legarsi a chi non dà piacere', 'Rifiutare di nutrirsi o di uccidere quando serve',
        'Sostenere i princìpi di un altro Sentiero', 'Agire contro il proprio interesse']),
      'Via del Diavolo': V(CA, ['Riconoscere le leggi di Dio o degli uomini', 'Negarsi un desiderio nuovo', 'Trattenersi dalla frenesia', 'Non aiutare un’anima perduta e bisognosa',
        'Rinunciare a un piacere che non nuoce a nessuno', 'Fare un giuramento', 'Non reagire a chi vuole vincolarti', 'Rifiutare di nutrirsi o di uccidere quando serve',
        'Cercare il guadagno a scapito di scopi più alti', 'Sostenere le false virtù o chi le serve']),
      'Via delle Urla': V(CI, ['Riconoscere una legge che non sia dell’Inferno', 'Negarsi un desiderio nuovo', 'Trattenersi dalla frenesia', 'Rifiutare di nutrirsi o di uccidere quando serve',
        'Impedire che qualcuno si ferisca', 'Mostrare pietà o misericordia', 'Non agire in nome dell’Inferno', 'Gesti altruisti', 'Agire contro i servitori dell’Inferno',
        'Sostenere la virtù o chi la serve']) } },
    'Sentiero dei Re': { pag: 130, aura: 'Comando', vie: {
      'Via Regalis': V(CA, ['Trascurare i propri doveri', 'Mancare di rispetto a un pari', 'Anteporre i propri desideri al dovere', 'Trattare un inferiore da pari', 'Uccidere senza motivo',
        'Mostrarsi deboli davanti agli inferiori', 'Non raccogliere una sfida al proprio onore', 'Mancare di rispetto a un superiore', 'Non mantenere la parola data', 'Cedere alla Bestia']),
      'Via della Cavalleria': V(COA, ['Venire meno ai propri doveri', 'Atti disonorevoli (tradimento, omicidio…)', 'Mancare di rispetto a qualcuno', 'Comportarsi ingiustamente',
        'Non aiutare chi ne ha bisogno', 'Mancare di rispetto ai superiori', 'Anteporre i propri desideri al dovere', 'Non raccogliere una sfida al proprio onore',
        'Non mantenere la parola data', 'Rompere un giuramento']),
      'Via del Devaraja': V(CA, ['Non riconoscere il divino', 'Trascurare i propri doveri', 'Mancare di rispetto a qualcuno', 'Trattare un inferiore da pari',
        'Anteporre i propri desideri al dovere', 'Non prendere il potere quando si può', 'Non raccogliere una sfida al proprio onore', 'Uccidere senza motivo',
        'Non mantenere la parola o un giuramento', 'Cedere alla Bestia']),
      'Via del Daena': V(CA, ['Venire meno ai propri doveri', 'Violare la legge', 'Mancare di rispetto a qualcuno', 'Comportarsi ingiustamente', 'Uccidere senza motivo',
        'Non aiutare chi ne ha bisogno', 'Mancare di rispetto a un superiore', 'Non far rispettare la legge', 'Non mantenere la parola o un giuramento', 'Cedere alla Bestia']) } },
    'Sentiero dell’Umanità': { pag: 134, aura: 'Punti luminosi tremolanti', vie: {
      'Via Humanitas': V(COA, ['Pensieri egoisti', 'Piccoli gesti egoisti', 'Ferire qualcuno', 'Rubare', 'Ferire qualcuno per sbaglio', 'Distruzione gratuita',
        'Ferire qualcuno con passione', 'Ferire qualcuno a sangue freddo', 'Ferire qualcuno senza motivo', 'Gli atti più mostruosi']),
      'Via della Comunità': V(COA, { 7: 'Distruggere per sbaglio beni comuni', 4: 'Rubare', 1: 'Minacciare la sopravvivenza o la crescita di una comunità' }),
      'Via dell’Illuminazione': V(COA, { 10: 'Fermarsi dove il viaggio non trae vantaggio', 7: 'Impedire a un Cainita di seguirti nel viaggio', 1: 'Lasciar vincere le tenebre, accettare il Male' }),
      'Via del Respiro': V(CA, { 10: 'Pensare o agire da vampiro', 7: 'Lasciar soffrire un umano di proposito', 1: 'Passare una notte senza contatti umani' }),
      'Via dell’Ottuplice Ruota': V(COA, ['Non passare un po’ di tempo da solo nella natura', 'Tradire un segreto', 'Non curarsi dei deboli e dei malati', 'Lasciare che l’orgoglio vinca sulla giustizia',
        'Non onorare gli spiriti della natura', 'Non onorare gli dèi', 'Rompere una promessa', 'Turbare l’equilibrio della natura', 'Comportarsi senza onore', 'Non cercare di conoscere se stessi']),
      'Via degli Dèi Guardiani': V(COA, ['Trascurare i sacrifici', 'Mentire', 'Offendere dèi o spiriti con la violenza', 'Agire senza onore', 'Rubare offerte o sacrifici',
        'Non onorare i sacerdoti', 'Uccidere un animale sacro', 'Profanare un luogo consacrato', 'Rovinare un’immagine degli dèi', 'Oltraggiare gli dèi']) } },
    'Sentiero del Servizio': { pag: 139, aura: '', vie: { 'Sentiero del Servizio': V(CI, ['Disobbedire a un ordine diretto della Grande Madre', 'Disobbedire a un ordine diretto di un altro creatore',
      'Disobbedire a un ordine diretto di un padrone Tremere', 'Stravolgere il senso di un ordine', 'Disobbedire a un padrone', 'Non punire un insulto a un padrone',
      'Non vendicare un crimine contro un padrone', 'Far notare gli errori dei padroni', 'Esitare per paura di essere feriti', 'Esitare per paura di morire']) } },
    'Sentiero delle Ossa': { pag: 139, aura: 'Silenzio', vie: { 'Sentiero delle Ossa': V(CA, ['Negare il sapere a chi lo merita', 'Distruzione e crudeltà gratuite',
      'Rifiutarsi di uccidere quando serve', 'Farsi guidare dalle emozioni', 'Cedere alla frenesia', 'Cercare potere, prestigio o beni invece del sapere',
      'Lasciarsi muovere da compassione o pietà', 'Impedire una morte senza motivo', 'Mostrare paura della morte', 'Distruggere una fonte di sapere insostituibile']),
      'Via dell’Accademico': V(CA, {}), 'Via della Morte e dell’Anima': V(CA, {}) } },
    'Sentiero dello Yasa': { pag: 141, aura: 'Fiducia', vie: { 'Sentiero dello Yasa': V(CA, ['Ignorare un insulto', 'Insultare qualcuno che non lo merita', 'Mentire a chi è stato onesto',
      'Maltrattare il proprio gregge', 'Avere pietà di chi non si è sottomesso', 'Perdere una battaglia per orgoglio', 'Colpire in frenesia famiglia, altri Anda, gregge o alleati',
      'Disobbedire al proprio noyan', 'Tradire la propria famiglia', 'Tradire i Fratelli di Sangue']) } },
  };

  // Vie minori: i peccati mancanti sono quelli della prima Via del Sentiero ('' se il manuale non ne dà una)
  for (const s of Object.values(SENTIERI)) {
    const base = Object.values(s.vie).find((v) => Array.isArray(v.peccati) && v.peccati.length)?.peccati || [];
    for (const v of Object.values(s.vie)) {
      if (Array.isArray(v.peccati)) continue;
      const mod = v.peccati;
      v.cambia = Object.keys(mod).map(Number);
      v.peccati = base.length || v.cambia.length ? Array.from({ length: 10 }, (_, i) => mod[10 - i] || base[i] || '') : [];
    }
  }

  // Generazione: [Caratteristica massima, Punti Sangue massimi, Punti Sangue spendibili per turno] (pag. 342)
  const GENERAZIONI = { 4: [9, 50, 10], 5: [8, 40, 8], 6: [7, 30, 6], 7: [6, 20, 4], 8: [5, 15, 3], 9: [5, 14, 2], 10: [5, 13, 1], 11: [5, 12, 1], 12: [5, 11, 1], 13: [5, 10, 1] };
  // Livelli di salute e penalità alla riserva di dadi (pag. 352); dopo Inabilitato viene il Torpore
  const SALUTE = [['Contuso', 0], ['Graffiato', -1], ['Leso', -1], ['Ferito', -2], ['Straziato', -2], ['Menomato', -5], ['Inabilitato', null]];

  window.VSB_DATI = {
    DESCRIZIONI_CLAN, STORIA,
    ATTRIBUTI, ABILITA, DISCIPLINE, BACKGROUND, ARCHETIPI, CLAN, SENTIERI, GENERAZIONI, SALUTE,
    // Creazione del personaggio (pag. 152-156)
    CREAZIONE: { attributi: [7, 5, 3], abilita: [13, 9, 5], maxAbilita: 3, discipline: 4, background: 5, virtu: 7, liberi: 15, maxDifetti: 7 },
    // Costo per pallino dei punti liberi (pag. 158)
    COSTI_LIBERI: { attr: 5, abil: 2, disc: 7, bg: 1, virtu: 2, sentiero: 2, volonta: 1 },
    // Esperienza (pag. 177): costo per pallino; «x» = moltiplica il punteggio attuale
    COSTI_PX: { nuovaAbil: 3, nuovaDisc: 10, attr: 4, abil: 2, discClan: 5, disc: 7, virtu: 2, volonta: 1, sentiero: 2, specializzazione: 1 },
    DIFFICOLTA: [[3, 'Facile'], [4, 'Comune'], [5, 'Semplice'], [6, 'Normale'], [7, 'Impegnativo'], [8, 'Difficile'], [9, 'Estremamente difficile'], [10, 'Quasi impossibile']],
    GRADI: ['Marginale', 'Moderato', 'Completo', 'Eccezionale', 'Fenomenale'],
    // Pregi e Difetti (pag. 419-429): punti possibili, pagina e un riassunto breve dell'effetto (parole nostre).
    // tipo: P pregio, D difetto, A ambivalente (Pregio o Difetto secondo il punteggio di Sentiero). I Pregi costano punti liberi, i Difetti ne danno (al massimo 7).
    PREGI_DIFETTI: [
      // Fisici
      { nome: 'Ambidestro', tipo: 'P', cat: 'Fisici', punti: [1], pag: 420, effetto: 'Nessuna penalità usando la mano non dominante (le azioni multiple si dividono come sempre).' },
      { nome: 'Mangiare Cibo', tipo: 'P', cat: 'Fisici', punti: [1], pag: 420, effetto: 'Può mangiare cibo mortale (senza nutrirsene, poi va espulso): aiuta a sembrare umano.' },
      { nome: 'Colorito Sano', tipo: 'P', cat: 'Fisici', punti: [2], pag: 420, effetto: 'Pelle tiepida e colorita: passa per mortale salvo esami attenti; tiri per sembrare umano più facili.', vietato: ['Cappadoci', 'Nosferatu'] },
      { nome: 'Senza Traccia', tipo: 'P', cat: 'Fisici', punti: [2], pag: 420, effetto: 'Nelle terre selvagge non lascia tracce né odore: chi lo segue normalmente fallisce, con poteri soprannaturali +2 alla difficoltà.' },
      { nome: 'Metabolismo Efficiente', tipo: 'P', cat: 'Fisici', punti: [3], pag: 421, effetto: '+1 Punto Sangue ogni 2 bevuti.' },
      { nome: 'Robusto', tipo: 'P', cat: 'Fisici', punti: [4], pag: 421, effetto: 'Un livello di salute Contuso in più (la scheda ne aggiunge uno).', auto: true },
      { nome: 'Andatura Strana', tipo: 'D', cat: 'Fisici', punti: [1], pag: 421, effetto: 'Si muove a metà della velocità normale ed è riconoscibile dal passo.' },
      { nome: 'Morso Irregolare', tipo: 'D', cat: 'Fisici', punti: [2], pag: 421, effetto: 'Il morso lascia ferite che si infettano: la vittima tira Costituzione (difficoltà danno + 5).' },
      { nome: 'Sporco', tipo: 'D', cat: 'Fisici', punti: [2, 3, 1], pag: 421, effetto: 'Pelle piagata come quella di un lebbroso: scacciato da città ed edifici. Ai Nosferatu dà solo 1 punto.' },
      { nome: 'Dipendenza', tipo: 'D', cat: 'Fisici', punti: [3], pag: 421, effetto: 'Deve nutrirsi da chi condivide il suo vizio: il resto del sangue nutre per metà.' },
      { nome: 'Ferita Permanente', tipo: 'D', cat: 'Fisici', punti: [3], pag: 421, effetto: 'Ogni notte si risveglia Ferito; il sangue la guarisce solo fino alla notte dopo.' },
      { nome: 'Guarigione Lenta', tipo: 'D', cat: 'Fisici', punti: [3], pag: 421, effetto: '2 Punti Sangue per guarire un livello; 5 giorni in più per ogni livello aggravato.' },
      { nome: 'Mostruoso', tipo: 'D', cat: 'Fisici', punti: [3], pag: 421, effetto: 'Aspetto 0 per sempre (la scheda lo blocca); i mortali fuggono.', auto: true, vietato: ['Nosferatu'] },
      { nome: 'Bambino', tipo: 'D', cat: 'Fisici', punti: [4], pag: 421, effetto: 'Forza e Costituzione al massimo 2 (la scheda lo blocca); +2 alla difficoltà per comandare adulti mortali.', auto: true },
      { nome: 'Muto', tipo: 'D', cat: 'Fisici', punti: [4], pag: 421, effetto: 'Non parla: +3 alla difficoltà per comunicare con gli estranei.' },
      { nome: 'Senso Alterato', tipo: 'D', cat: 'Fisici', punti: [4], pag: 421, effetto: 'Un senso difettoso: +3 alla difficoltà dei tiri che lo usano.' },
      { nome: 'Carne Cadaverica', tipo: 'D', cat: 'Fisici', punti: [5], pag: 422, effetto: 'Le ferite guarite restano visibili: non passa per umano, tiri Sociali più difficili.' },
      // Mentali
      { nome: 'Alfabetizzato', tipo: 'P', cat: 'Mentali', punti: [1], pag: 422, effetto: 'Sa leggere e scrivere nelle sue lingue (se nella cronaca è scontato, Analfabeta diventa un Difetto da 1).' },
      { nome: 'Buon Senso', tipo: 'P', cat: 'Mentali', punti: [1], pag: 422, effetto: 'Può chiedere al Narratore quale sia la scelta più prudente.' },
      { nome: 'Sintonia Celeste', tipo: 'P', cat: 'Mentali', punti: [1], pag: 422, effetto: 'Sa sempre l’ora, l’alba e il tramonto con pochi minuti di scarto.' },
      { nome: 'Lingua Straniera', tipo: 'P', cat: 'Mentali', punti: [2, 3, 4, 5, 6], pag: 422, effetto: 'Parla bene altre lingue (o gerghi, codici, segni): 2 punti, +1 per ogni lingua in più, fino a una per pallino di Intelligenza.' },
      { nome: 'Memoria Eidetica', tipo: 'P', cat: 'Mentali', punti: [2], pag: 422, effetto: 'Ricorda tutto nei dettagli; sotto pressione serve Percezione + Consapevolezza.' },
      { nome: 'Sonno Leggero', tipo: 'P', cat: 'Mentali', punti: [2], pag: 422, effetto: 'Mentre dorme non può essere colto di sorpresa dai normali attacchi.' },
      { nome: 'Esclusione di Preda', tipo: 'D', cat: 'Mentali', punti: [1], pag: 422, effetto: 'Non beve da un tipo di persone: se lo fa va in frenesia e rischia la Degenerazione.' },
      { nome: 'Incubi', tipo: 'D', cat: 'Mentali', punti: [1], pag: 422, effetto: 'Al risveglio tiro di Volontà: se fallisce, −1 dado a tutto fino al sonno seguente.' },
      { nome: 'Sonno Pesante', tipo: 'D', cat: 'Mentali', punti: [1], pag: 422, effetto: '+2 alla difficoltà per svegliarsi di giorno.' },
      { nome: 'Amnesia', tipo: 'D', cat: 'Mentali', punti: [2], pag: 422, effetto: 'Ricorda poco o nulla del passato: lo decidono giocatore e Narratore.' },
      { nome: 'Divieto Etico', tipo: 'D', cat: 'Mentali', punti: [2, 4], pag: 422, effetto: 'A 2 punti beve solo sangue animale; a 4 rifiuta di nutrirsi se non è indispensabile.' },
      { nome: 'Mangiacarne', tipo: 'D', cat: 'Mentali', punti: [2], pag: 422, effetto: 'Crede di dover mangiare anche la carne delle vittime; per trattenere il sangue senza farlo serve Volontà a difficoltà 8.' },
      { nome: 'Vendicativo', tipo: 'D', cat: 'Mentali', punti: [2], pag: 423, effetto: 'Deve inseguire chi lo ha offeso quando lo incontra, salvo spendere 1 Volontà.' },
      // Sociali
      { nome: 'In Compagnia di Santi ed Eroi', tipo: 'P', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Conosce figure celebri: −1 alla difficoltà quando vantarne l’amicizia serve.' },
      { nome: 'Lingua Franca', tipo: 'P', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Un miscuglio di lingue che gli basta per farsi capire quasi ovunque.' },
      { nome: 'Sire Prestigioso', tipo: 'P', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Agendo per il sire, −1 alla difficoltà dei tiri Sociali con i Cainiti.' },
      { nome: 'Debito di Gratitudine', tipo: 'P', cat: 'Sociali', punti: [1, 3], pag: 423, effetto: 'Un anziano gli deve un favore (1) o la non vita (3).' },
      { nome: 'Protettore', tipo: 'P', cat: 'Sociali', punti: [1, 2, 3, 4, 5], pag: 423, effetto: 'Un potente lo sostiene con mezzi materiali; i punti dicono quanto è potente e vicino.' },
      { nome: 'Identità Scambiata', tipo: 'D', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Un malfattore gli somiglia e le colpe ricadono su di lui.' },
      { nome: 'Odore della Tomba', tipo: 'D', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Odora di sepoltura: +1 alla difficoltà dei tiri Sociali con i mortali.' },
      { nome: 'Risentimento del Sire', tipo: 'D', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Il sire lo disprezza e forse trama contro di lui.' },
      { nome: 'Segreto Oscuro', tipo: 'D', cat: 'Sociali', punti: [1], pag: 423, effetto: 'Un segreto che, se scoperto, gli rovinerebbe la reputazione.' },
      { nome: 'Sire Famigerato', tipo: 'D', cat: 'Sociali', punti: [1], pag: 424, effetto: 'La cattiva fama del sire ricade su di lui.' },
      { nome: 'Straniero', tipo: 'D', cat: 'Sociali', punti: [1], pag: 424, effetto: 'Viene da lontano: +1 alla difficoltà dei tiri Sociali con la gente del posto.' },
      { nome: 'Volgare', tipo: 'D', cat: 'Sociali', punti: [1], pag: 424, effetto: 'Maleducato: +1 alla difficoltà quando servono garbo e buone maniere.' },
      { nome: 'Nemico', tipo: 'D', cat: 'Sociali', punti: [1, 2, 3, 4, 5], pag: 424, effetto: 'Qualcuno lo vuole morto o rovinato; più punti, più è potente.' },
      { nome: 'Rivalità', tipo: 'D', cat: 'Sociali', punti: [1, 2, 3, 4, 5], pag: 425, effetto: 'Un rivale che non lo vuole morto ma vuole rendergli la vita impossibile.' },
      { nome: 'Apostata', tipo: 'D', cat: 'Sociali', punti: [2], pag: 425, effetto: 'Ha rinnegato in pubblico il vecchio Sentiero: odiato da quelli e guardato con sospetto dai nuovi.' },
      { nome: 'Territoriale', tipo: 'D', cat: 'Sociali', punti: [2], pag: 425, effetto: 'Se un vampiro caccia nel suo territorio, tiro di frenesia immediato.' },
      { nome: 'Apertamente Eretico', tipo: 'D', cat: 'Sociali', punti: [4], pag: 425, effetto: 'Professa un’eresia: accuse, persecuzioni, fino a +3 ai tiri Sociali con i credenti.' },
      { nome: 'Cacciato', tipo: 'D', cat: 'Sociali', punti: [4], pag: 425, effetto: 'Un cacciatore di streghe è sulle sue tracce.' },
      { nome: 'Condannato a Morte', tipo: 'D', cat: 'Sociali', punti: [4], pag: 425, effetto: 'Una corte di sangue lo ha condannato: i Cainiti gli danno la caccia.' },
      { nome: 'Traditore', tipo: 'D', cat: 'Sociali', punti: [4], pag: 425, effetto: 'Ha tradito un giuramento: fino a +3 ai tiri Sociali per farsi credere.' },
      { nome: 'Innominato', tipo: 'D', cat: 'Sociali', punti: [5], pag: 425, effetto: 'Ogni traccia di lui è cancellata: niente Pregi sociali di reputazione.' },
      // Soprannaturali
      { nome: 'Inoffensivo verso gli Animali', tipo: 'P', cat: 'Soprannaturali', punti: [1], pag: 425, effetto: 'Gli animali comuni non lo temono.' },
      { nome: 'Fortunato', tipo: 'P', cat: 'Soprannaturali', punti: [1, 2, 3, 4, 5], pag: 425, effetto: 'Ogni giorno ritira un dado per punto (non nei tiri del Sentiero) e tiene il secondo risultato.' },
      { nome: 'Apostata del Clan', tipo: 'P', cat: 'Soprannaturali', punti: [2], pag: 426, effetto: 'Ha subito il rito dei Baali: una Disciplina di clan diventa Daimonion e ne prende anche la debolezza.' },
      { nome: 'Medium', tipo: 'P', cat: 'Soprannaturali', punti: [2], pag: 426, effetto: 'Parla con fantasmi e spiriti, che aiutano in cambio di favori.' },
      { nome: 'Capacità Oracolare', tipo: 'P', cat: 'Soprannaturali', punti: [3], pag: 426, effetto: 'Riconosce presagi; per interpretarli Percezione o Intelligenza + Enigmi.' },
      { nome: 'Invincolabile', tipo: 'P', cat: 'Soprannaturali', punti: [3], pag: 426, effetto: 'Non può subire il Vincolo di Sangue (non per i Tremere).', vietato: ['Tremere'] },
      { nome: 'Spirito Guida', tipo: 'P', cat: 'Soprannaturali', punti: [3], pag: 426, effetto: 'Un fantasma lo consiglia e protegge come un mentore.' },
      { nome: 'Vero Amore', tipo: 'P', cat: 'Soprannaturali', punti: [4], pag: 426, effetto: 'Una volta per storia supera un tiro qualsiasi per difendere chi ama.' },
      { nome: 'Nove Vite', tipo: 'P', cat: 'Soprannaturali', punti: [6], pag: 426, effetto: 'Fino a nove volte ripete un tiro che lo ucciderebbe.' },
      { nome: 'Iniziato del Sentiero', tipo: 'D', cat: 'Soprannaturali', punti: [1], pag: 426, effetto: 'Nuovo al Sentiero: +1 alla difficoltà contro frenesia e Rötschreck, nessuna aura.' },
      { nome: 'Nessun Riflesso', tipo: 'D', cat: 'Soprannaturali', punti: [1], pag: 426, effetto: 'Non si riflette: chi è distratto se ne accorge con Percezione + Consapevolezza.' },
      { nome: 'Repulsione per l’Aglio', tipo: 'D', cat: 'Soprannaturali', punti: [1], pag: 426, effetto: 'L’odore dell’aglio lo fa fuggire se fallisce un tiro di Volontà.' },
      { nome: 'Tocco di Gelo', tipo: 'D', cat: 'Soprannaturali', punti: [1], pag: 426, effetto: 'Fa appassire le piante e gelare l’acqua: +1 alla difficoltà per nascondersi.' },
      { nome: 'Maledetto', tipo: 'D', cat: 'Soprannaturali', punti: [1, 2, 3, 4, 5], pag: 427, effetto: 'Una maledizione, tanto più grave quanti più punti; si toglie riconciliandosi con chi l’ha lanciata.' },
      { nome: 'Perseguitato da un Demone', tipo: 'D', cat: 'Soprannaturali', punti: [1, 2, 3, 4, 5], pag: 427, effetto: 'Un demone lo tenta e lo tormenta; più punti, più è potente.' },
      { nome: 'Sfortunato', tipo: 'D', cat: 'Soprannaturali', punti: [1, 2, 3, 4, 5], pag: 427, effetto: 'Ogni giorno il Narratore può fargli ripetere un tiro riuscito, una volta per punto.' },
      { nome: 'Incapace di Abbracciare', tipo: 'D', cat: 'Soprannaturali', punti: [2], pag: 427, effetto: 'Non può generare progenie.' },
      { nome: 'Presenza Lugubre', tipo: 'D', cat: 'Soprannaturali', punti: [2], pag: 427, effetto: '+2 alla difficoltà dei tiri Sociali con i mortali, tranne Intimidire.' },
      { nome: 'Ripugnante per gli Animali', tipo: 'D', cat: 'Soprannaturali', punti: [2], pag: 427, effetto: 'Gli animali fuggono o aggrediscono: Affinità Animale non basta per calmarli.' },
      { nome: 'Tredicesima Generazione', tipo: 'D', cat: 'Soprannaturali', punti: [2], pag: 427, effetto: 'È di 13ª generazione (la scheda la usa): +1 alla difficoltà per attivare le Discipline.', auto: true },
      { nome: 'Terzo Occhio Permanente', tipo: 'D', cat: 'Soprannaturali', punti: [2, 4], pag: 427, effetto: 'Il terzo occhio resta aperto; a 4 punti si chiude per una scena solo con un tiro di Volontà.', soloClan: ['Salubri', 'Tremere'] },
      { nome: 'Avvolto nell’Ombra', tipo: 'D', cat: 'Soprannaturali', punti: [3], pag: 427, effetto: 'Ombre innaturali lo avvolgono: +1 alla difficoltà dei tiri Sociali con i vampiri.' },
      { nome: 'Infestato', tipo: 'D', cat: 'Soprannaturali', punti: [3], pag: 427, effetto: 'Un fantasma vendicativo lo tormenta.' },
      { nome: 'Impossibilità di Attraversare l’Acqua Corrente', tipo: 'D', cat: 'Soprannaturali', punti: [4], pag: 427, effetto: 'Per attraversare acqua corrente profonda serve un tiro di Coraggio, e costa un livello di danno.' },
      { nome: 'Ombra Animata', tipo: 'D', cat: 'Soprannaturali', punti: [3], pag: 428, effetto: 'La sua ombra ha volontà propria e malvagia: −2 dadi nei tiri Sociali con i Lasombra che lo sanno.' },
      { nome: 'Stretta del Dannato', tipo: 'D', cat: 'Soprannaturali', punti: [4], pag: 428, effetto: 'Le vittime restano lucide e terrorizzate: per nutrirsi deve lottare.' },
      { nome: 'Destino Segnato', tipo: 'D', cat: 'Soprannaturali', punti: [5], pag: 428, effetto: 'Una rovina leggendaria lo attende e non si può evitare.' },
      { nome: 'Fotosensibilità', tipo: 'D', cat: 'Soprannaturali', punti: [5], pag: 428, effetto: 'Doppio danno dal sole; anche la luna gli infligge danno letale.' },
      { nome: 'Messaggero dell’Abisso', tipo: 'D', cat: 'Soprannaturali', punti: [5], pag: 428, effetto: 'Le tenebre lo seguono e spengono le fiamme; comprende Tocco di Gelo e Presenza Lugubre.', esclude: ['Tocco di Gelo', 'Presenza Lugubre'] },
      { nome: 'Sangue Debole', tipo: 'D', cat: 'Soprannaturali', punti: [5], pag: 428, effetto: 'Discipline al massimo 4 (la scheda lo blocca), poteri al doppio del sangue; non crea ghoul né infanti.', auto: true },
      // Ambivalenti: Pregio o Difetto secondo il Sentiero; il modificatore va ai tiri in cui conta l'aura
      { nome: 'Aura Debole', tipo: 'A', cat: 'Soprannaturali', punti: [2], pag: 429, effetto: 'L’aura del Sentiero si vede poco. Pregio con Sentiero 4 o meno, Difetto con 5 o più.', pregioSe: (s) => s <= 4, aura: (s) => (s >= 9 ? 1 : s >= 3 ? 0 : -1) },
      { nome: 'Aura Potente', tipo: 'A', cat: 'Soprannaturali', punti: [3], pag: 429, effetto: 'L’aura del Sentiero è forte e si fa notare. Pregio con Sentiero 5 o più, Difetto con 4 o meno.', pregioSe: (s) => s >= 5, aura: (s) => (s >= 10 ? -3 : s >= 8 ? -2 : s >= 6 ? -1 : s === 5 ? 0 : s >= 3 ? 1 : s === 2 ? 2 : 3) },
    ],
    // Cosa chiedere nel campo di dettaglio di un Pregio o Difetto (gli altri hanno un campo libero generico)
    NOTE_PD: {
      'Lingua Straniera': 'quali lingue', 'Dipendenza': 'quale vizio', 'Senso Alterato': 'quale senso', 'Sporco': 'com’è il tuo aspetto',
      'Esclusione di Preda': 'quale preda escludi', 'Divieto Etico': 'cosa non puoi fare', 'Vendicativo': 'contro chi e perché', 'Amnesia': 'cosa hai dimenticato',
      'In Compagnia di Santi ed Eroi': 'quali figure conosci', 'Sire Prestigioso': 'chi è il tuo sire', 'Debito di Gratitudine': 'quale anziano e quale debito',
      'Protettore': 'chi ti protegge', 'Identità Scambiata': 'chi ti somiglia', 'Risentimento del Sire': 'perché ti odia', 'Segreto Oscuro': 'quale segreto',
      'Sire Famigerato': 'chi è e cosa ha fatto', 'Straniero': 'da dove vieni', 'Nemico': 'chi è il nemico', 'Rivalità': 'chi è il rivale',
      'Apostata': 'quale Sentiero hai lasciato', 'Territoriale': 'quale territorio', 'Apertamente Eretico': 'quale eresia', 'Cacciato': 'chi ti caccia',
      'Condannato a Morte': 'quale corte e perché', 'Traditore': 'chi hai tradito', 'Apostata del Clan': 'quale Disciplina diventa Daimonion',
      'Medium': 'quali spiriti ti parlano', 'Capacità Oracolare': 'quale divinazione', 'Spirito Guida': 'chi è lo spirito', 'Vero Amore': 'chi ami',
      'Maledetto': 'quale maledizione e chi l’ha lanciata', 'Perseguitato da un Demone': 'quale demone', 'Infestato': 'quale fantasma', 'Destino Segnato': 'quale destino',
      'Iniziato del Sentiero': 'quale Sentiero hai lasciato', 'Repulsione per l’Aglio': 'quanto è forte', 'Fortunato': 'ritiri usati oggi',
    },
    // Sottoposti di un vampiro: ghoul (pag. 399), animali ghoul (pag. 395 e 399), ritornanti Tzimisce (pag. 453) e vampiri vincolati
    SOTTOPOSTI: {
      TIPI: [['ghoul', 'Ghoul'], ['animale', 'Animale ghoul'], ['ritornante', 'Ritornante'], ['vampiro', 'Vampiro sottomesso']],
      sangue: 10, // massimo per i ghoul, qualunque sia la generazione del domitor; 1 per turno
      discSempre: ['Potenza', 'Robustezza', 'Velocità'], // gli animali imparano solo queste
      // Massimo di una Disciplina per un ghoul, secondo la generazione del domitor (dall'8ª in su: solo il primo pallino)
      maxDisc: (gen) => (gen >= 8 ? 1 : gen === 7 ? 2 : gen === 6 ? 3 : gen === 5 ? 4 : 5),
      // PE dei ghoul: nuova Disciplina 20, poi 25 × il punteggio (15 × per le Discipline di clan del domitor)
      px: { nuovaDisc: 20, disc: 25, discDomitor: 15 },
      // Il manuale non dà i punti di creazione dei ghoul: questi sono i valori dei mortali della V20, si possono cambiare con la modifica libera
      CREAZIONE: { attributi: [6, 4, 3], abilita: [11, 7, 4], maxAbilita: 3, discipline: 0, background: 5, virtu: 7, liberi: 21, maxDifetti: 7 },
      sangueAnimali: [['Grande come un uomo', 10], ['Cavallo', 14], ['Cane grande', 6], ['Bradipo o piccolo', 4]],
      // Vincolo di Sangue (pag. 342): effetti riassunti per ogni sorso
      VINCOLO: [
        'Nessun sorso',
        '1° sorso: attrazione discontinua verso il regnante, nessun effetto nei tiri',
        '2° sorso: il regnante diventa centrale; per agire contro di lui serve un tiro di Volontà; i tiri Sociali del regnante su di lui hanno difficoltà −1',
        '3° sorso: vincolo completo; il regnante può usare Dominazione senza guardarlo negli occhi, i suoi tiri Sociali hanno difficoltà −2 e resistere al suo controllo costa +2 alla difficoltà',
      ],
      RITORNANTI: {
        Barsab: { disc: ['Animalità', 'Ascendente', 'Dominazione'], sangue: 10, debolezza: 'Aglio e simboli sacri li respingono: davanti a entrambi serve un tiro di Volontà per non allontanarsi.' },
        Bratovich: { disc: ['Animalità', 'Potenza', 'Vicissitudine'], sangue: 10, debolezza: 'Vanno in frenesia come i Brujah.' },
        Danislav: { disc: ['Auspex', 'Proteide', 'Vicissitudine'], sangue: 10, debolezza: 'L’argento infligge loro danni aggravati.' },
        Grimaldi: { disc: ['Dominazione', 'Robustezza', 'Velocità'], sangue: 8, debolezza: 'Sangue Tzimisce debole: solo 8 Punti Sangue.' },
        Obertus: { disc: ['Auspex', 'Oscurazione', 'Vicissitudine'], sangue: 10, debolezza: 'Ognuno ha un campo di studio che vale come l’alienazione Ossessione.' },
        Szantovich: { disc: ['Ascendente', 'Auspex', 'Vicissitudine'], sangue: 10, debolezza: 'Ogni piacere intenso diventa una dipendenza: per resisterle serve un tiro di Volontà, senza spendere Volontà.' },
        Vlaszy: { disc: ['Animalità', 'Ascendente', 'Potenza'], sangue: 10, debolezza: 'Da adulti stringono un Vincolo di Sangue con uno Tzimisce.' },
        Khavi: { disc: ['Animalità', 'Oscurazione', 'Vicissitudine'], sangue: 10, debolezza: 'La luce del sole li ferisce come un Cainita, ma con danno contundente che si può assorbire.' },
      },
    },
  };
})();
