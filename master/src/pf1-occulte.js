'use strict';
// Classi occulte di Pathfinder 1 (Golarion Insider): Cineta, Medium, Mesmerista, Occultista, Parapsichico, Spiritista.
// Effetti riassunti con parole nostre; il testo completo si apre con «i» sul wiki.
// Nei testi: L = livello nella classe, cd = 10 + ½ livello + caratteristica della classe, m = modificatori di caratteristica.
(() => {
  const meta = (L) => Math.floor(L / 2);
  const ogni = (L, da, passo) => (L >= da ? 1 + Math.floor((L - da) / passo) : 0);

  // ==================== Cineta ====================
  // difesa: talento di difesa; semplici: ondate tra cui scegliere; base: dote istintiva base
  const ELEMENTI = {
    Acqua: { abil: ['Conoscenze (natura)', 'Nuotare'], semplici: ['Acqua', 'Freddo'], base: 'Idrocinesi Base', difesa: 'Sudario di Acqua' },
    Aria: { abil: ['Conoscenze (natura)', 'Volare'], semplici: ['Aria', 'Elettrica'], base: 'Aerocinesi Base', difesa: 'Venti Avvolgenti' },
    Etere: { abil: ['Conoscenze (ingegneria)', 'Rapidità di Mano'], semplici: ['Telecinetica'], base: 'Telecinesi Base', difesa: 'Interdizione di Forza' },
    Fuoco: { abil: ['Artista della Fuga', 'Conoscenze (natura)'], semplici: ['Fuoco'], base: 'Pirocinesi Base', difesa: 'Carne Incandescente' },
    Legno: { abil: ['Addestrare Animali', 'Conoscenze (natura)'], semplici: ['Legno', 'Positiva'], base: 'Fitocinesi Base', difesa: 'Carne Lignea' },
    Terra: { abil: ['Conoscenze (dungeon)', 'Scalare'], semplici: ['Terra'], base: 'Geocinesi Base', difesa: 'Carne di Pietra' },
  };
  // Ondate semplici: en = di energia (contatto, metà COS)
  const SEMPLICI = {
    Acqua: { nome: 'Ondata di Acqua', danno: 'contundente' }, Freddo: { nome: 'Ondata di Freddo', en: true, danno: 'freddo' },
    Aria: { nome: 'Ondata di Aria', danno: 'contundente' }, Elettrica: { nome: 'Ondata Elettrica', en: true, danno: 'elettricità' },
    Fuoco: { nome: 'Ondata di Fuoco', en: true, danno: 'fuoco' }, Legno: { nome: 'Ondata di Legno', danno: 'contundente, perforante o tagliente' },
    Positiva: { nome: 'Ondata Positiva', en: true, danno: 'energia positiva' }, Terra: { nome: 'Ondata di Terra', danno: 'contundente, perforante o tagliente' },
    Telecinetica: { nome: 'Ondata Telecinetica', danno: 'contundente, perforante o tagliente' },
  };
  // Ondate composite: da = le due ondate semplici richieste; doppio = elemento primario ampliato con se stesso
  const COMPOSITE = {
    'Mistura Positiva': { nome: 'Mistura Positiva', en: true, danno: 'energia positiva e l’altra energia', positiva: true },
    'Acqua Carica': { nome: 'Ondata di Acqua Carica', da: ['Acqua', 'Elettrica'], danno: 'metà contundente, metà elettricità' },
    Autunno: { nome: 'Ondata di Autunno', da: ['Legno', 'Terra'], danno: 'fisico' },
    Estate: { nome: 'Ondata di Estate', da: ['Fuoco', 'Legno'], danno: 'metà fisico, metà fuoco' },
    Fango: { nome: 'Ondata di Fango', da: ['Acqua', 'Terra'], danno: 'contundente' },
    'Fiamme Blu': { nome: 'Ondata di Fiamme Blu', en: true, doppio: 'Fuoco', danno: 'fuoco' },
    Forza: { nome: 'Ondata di Forza', en: true, doppio: 'Etere', danno: 'forza', comeSemplice: true },
    Ghiaccio: { nome: 'Ondata di Ghiaccio', doppio: 'Acqua', danno: 'metà perforante, metà freddo' },
    Inverno: { nome: 'Ondata di Inverno', da: ['Freddo', 'Legno'], danno: 'metà fisico, metà freddo' },
    Magma: { nome: 'Ondata di Magma', da: ['Fuoco', 'Terra'], danno: 'metà contundente, metà fuoco' },
    Metallo: { nome: 'Ondata di Metallo', doppio: 'Terra', danno: 'contundente, perforante o tagliente' },
    Plasma: { nome: 'Ondata di Plasma', da: ['Aria', 'Fuoco'], danno: 'metà contundente, metà fuoco' },
    Primavera: { nome: 'Ondata di Primavera', da: ['Aria', 'Legno'], danno: 'fisico' },
    'Tempesta di Sabbia': { nome: 'Ondata di Tempesta di Sabbia', da: ['Aria', 'Terra'], danno: 'perforante e tagliente' },
    Tormenta: { nome: 'Ondata di Tormenta', da: ['Aria', 'Freddo'], danno: 'metà perforante, metà freddo' },
    Vapore: { nome: 'Ondata di Vapore', da: ['Acqua', 'Fuoco'], danno: 'metà contundente, metà fuoco' },
    Eterica: { nome: 'Ondata Eterica', da: ['Telecinetica'], ampliato: true, danno: 'quello dell’ondata semplice infusa' },
    Temporalesca: { nome: 'Ondata Temporalesca', doppio: 'Aria', danno: 'metà contundente, metà elettricità' },
    Verdeggiante: { nome: 'Ondata Verdeggiante', doppio: 'Legno', danno: 'fisico, anche positiva se conviene' },
  };
  // [nome, elementi (vuoto = universale), livello del talento, Bruciare, tipo, ondate associate (vuoto = tutte), prerequisiti, tiro salvezza, effetto]
  const INFUSIONI = [
    ["Infusione Accecante",["Fuoco"],4,3,"sostanza",["Fiamme Blu","Plasma"],"","Volontà nega","acceca per 1 round"],
    ["Infusione a Flusso",["Acqua","Aria","Fuoco"],3,2,"forma",["Acqua","Acqua Carica","Aria","Fango","Fiamme Blu","Fuoco","Magma","Plasma","Tempesta di Sabbia","Temporalesca","Tormenta","Vapore"],"","Riflessi dimezza","linea di 9 m, danno dimezzato (pieno se di energia)"],
    ["Infusione a Frammentazione",["Acqua","Terra"],7,4,"forma",["Ghiaccio","Metallo","Terra"],"","","36 m, danno pieno al bersaglio e metà entro 6 m"],
    ["Infusione a Frusta Cinetica",[],3,2,"forma",[],"Infusione a Lama Cinetica","","come la lama, ma con portata, fino al turno dopo"],
    ["Infusione a Lama Cinetica",[],1,1,"forma",[],"","","arma di energia o materia: attacchi in mischia con il danno dell’ondata"],
    ["Infusione a Muro",[],5,3,"forma",[],"","","muro entro 9 m: un quarto del danno (metà se di energia) a chi lo attraversa"],
    ["Infusione a Pugno Cinetico",[],1,1,"forma",[],"","","+1d6 ogni 3 dadi dell’ondata agli attacchi naturali e senz’armi"],
    ["Infusione a Raffica",[],3,2,"forma",[],"Infusione Estendi Raggio","","due ondate da 1° livello entro 36 m (tre al 10°)"],
    ["Infusione a Serpente",[],3,2,"forma",[],"Infusione Estendi Raggio","","percorso libero fino a 36 m, evita la copertura"],
    ["Infusione a Spruzzo",["Acqua"],4,3,"forma",["Acqua","Acqua Carica"],"","Riflessi dimezza","cono di 9 m, danno dimezzato"],
    ["Infusione a Uncino di Forza",["Etere"],3,2,"forma",["Forza"],"","","trascina il cineta accanto al bersaglio"],
    ["Infusione a Ventaglio di Fiamme",["Fuoco"],1,1,"forma",["Fiamme Blu","Fuoco"],"","Riflessi dimezza","cono di 4,5 m"],
    ["Infusione Brillante",["Fuoco"],6,4,"sostanza",["Fiamme Blu","Fuoco","Plasma"],"Infusione Accecante","","illumina l’area del colpo"],
    ["Infusione Bruciante",["Fuoco"],1,1,"sostanza",["Fiamme Blu","Fuoco","Magma","Plasma"],"","Riflessi nega","il bersaglio prende fuoco (1d6 a round)"],
    ["Infusione Ciclonica",["Aria"],4,3,"forma",["Aria","Tempesta di Sabbia","Temporalesca","Tormenta"],"","Riflessi dimezza","6 m attorno al cineta, danno dimezzato"],
    ["Infusione Concatenante",["Aria"],5,3,"forma",["Elettrica"],"","","salta su altri bersagli entro 9 m, 1d6 in meno ogni salto"],
    ["Infusione Detonante",["Fuoco"],7,4,"forma",["Fiamme Blu","Fuoco"],"Infusione Estendi Raggio","Riflessi dimezza","esplosione da 1 a 6 m entro 36 m"],
    ["Infusione di Metalli Rari",["Terra"],3,2,"sostanza",["Metallo"],"","","supera la RD come adamantio, argento o ferro freddo"],
    ["Infusione di Terra Letale",["Terra"],6,4,"forma",["Fango","Magma","Metallo","Terra"],"Infusione Estendi Raggio","","terreno pericoloso di 6 m di raggio entro 36 m"],
    ["Infusione Disfacente",["Fuoco"],5,3,"sostanza",["Fiamme Blu","Fuoco"],"","","tenta un Dissolvi Magie mirato sul bersaglio"],
    ["Infusione Disintegrante",["Etere"],6,4,"sostanza",["Forza"],"","Tempra parziale","danno doppio alle creature (metà del normale se superano il TS)"],
    ["Infusione Eruttiva",["Fuoco"],3,2,"forma",["Fiamme Blu","Fuoco","Magma","Vapore"],"Infusione Estendi Raggio","Riflessi dimezza","colonna di 3 m di raggio e 12 m d’altezza entro 36 m"],
    ["Infusione Estendi Raggio",[],1,1,"forma",[],"","","raggio di 36 m"],
    ["Infusione Estinguente",["Acqua"],1,1,"sostanza",["Acqua","Acqua Carica"],"","","spegne i fuochi normali (con 2 di Bruciare anche i magici)"],
    ["Infusione Estremizza Raggio",[],3,2,"forma",[],"Infusione Estendi Raggio","","raggio di 144 m"],
    ["Infusione di Fiamme Pure",["Fuoco"],7,4,"sostanza",["Fiamme Blu"],"","","ignora la resistenza agli incantesimi"],
    ["Infusione Impalante",["Acqua","Terra"],3,2,"forma",["Ghiaccio","Metallo","Terra"],"","","un solo tiro contro tutti in una linea di 9 m"],
    ["Infusione Intralciante",["Acqua","Terra"],2,2,"sostanza",["Fango","Freddo","Ghiaccio","Magma","Metallo","Tempesta di Sabbia","Terra","Tormenta"],"","Riflessi nega","intralciato per 1 minuto"],
    ["Infusione Lottatrice",[],5,3,"sostanza",[],"","","muro, nube o terra letale afferrano chi danneggiano"],
    ["Infusione Magnetica",["Aria","Terra"],3,2,"sostanza",["Acqua Carica","Elettrica","Metallo","Plasma","Temporalesca"],"","","+4 agli attacchi con armi di metallo contro il bersaglio"],
    ["Infusione Mobilizzante",[],3,2,"forma",[],"","Riflessi nega","massa mobile entro 9 m: un quarto del danno (metà se di energia)"],
    ["Infusione Multiscagliante",["Etere"],8,4,"forma",["Telecinetica"],"Infusione Estendi Raggio","","un bersaglio per livello entro 36 m"],
    ["Infusione Nubilosa",["Acqua","Aria"],7,4,"forma",["Tempesta di Sabbia","Temporalesca","Tormenta","Vapore"],"Infusione Estendi Raggio","","nube di 6 m di raggio entro 36 m, un quarto del danno"],
    ["Infusione Percussiva",["Etere","Terra"],2,2,"sostanza",["Fango","Magma","Metallo","Telecinetica","Terra"],"","","tenta di sbilanciare con la COS"],
    ["Infusione Raggelante",["Acqua"],5,3,"sostanza",["Freddo","Ghiaccio","Tormenta"],"","Tempra nega","barcollante per 1 round"],
    ["Infusione Risucchiante",[],1,1,"sostanza",[],"","Tempra parziale","contro creature del suo elemento: assorbe energia per l’attacco dopo"],
    ["Infusione Sbuffante",["Aria"],1,1,"sostanza",["Aria","Tempesta di Sabbia","Temporalesca","Tormenta"],"","Tempra nega","come una Folata di Vento"],
    ["Infusione Scaglia Nemici",["Etere"],3,2,"forma",["Telecinetica"],"","Tempra nega","scaglia una creatura Grande o più piccola contro un’altra"],
    ["Infusione Spingente",["Acqua","Aria","Etere","Terra"],1,1,"forma",["Acqua","Acqua Carica","Aria","Fango","Magma","Metallo","Telecinetica","Tempesta di Sabbia","Terra","Tormenta","Vapore"],"","","tenta di spingere di 1,5 m con la COS"],
    ["Infusione Tonante",["Aria"],1,1,"sostanza",["Elettrica","Temporalesca"],"","Tempra nega","assorda"],
    ["Infusione Tossica",["Legno"],4,3,"sostanza",["Autunno","Estate","Inverno","Legno","Primavera"],"","Tempra nega","inferma per 1 round"],
    ["Infusione Tossica Superiore",["Legno"],4,3,"sostanza",["Autunno","Estate","Inverno","Legno","Primavera"],"Infusione Tossica","Tempra nega","veleno: 1d2 a FOR o DES, o 1 a COS, per 6 round"],
  ];
  // [nome, elementi (vuoto = universale), livello del talento, Bruciare, prerequisiti]
  const UTILITA = [
    ["Accuratezza Telecinetica",["Etere"],1,0,""],
    ["Adattamento Aereo",["Aria"],1,0,""],
    ["Adattamento al Caldo",["Acqua","Fuoco"],1,0,""],
    ["Adattamento al Freddo",["Acqua","Fuoco"],1,0,""],
    ["Ali di Aria",["Aria"],3,0,"Cuscino di Aria o Balzo dell'Aria"],
    ["Arrampicarsi sulla Terra",["Terra"],2,0,""],
    ["Assedio della Foresta",["Legno"],9,0,""],
    ["Autotelecinesi",["Etere"],3,0,""],
    ["Autotelecinesi Superiore",["Etere"],5,0,"Autotelecinesi"],
    ["Balzo dell'Aria",["Aria"],1,0,""],
    ["Barriera di Forza",["Etere"],5,0,"Interdizione di Forza"],
    ["Brachiazione",["Legno"],3,0,""],
    ["Calura",["Fuoco"],3,1,"Adattamento al Caldo, Carne Incandescente"],
    ["Camminare sulla Terra",["Terra"],1,0,""],
    ["Camuffamento Vegetale",["Legno"],4,0,""],
    ["Carico Telecinetico",["Etere"],2,0,"Telecinesi Base"],
    ["Carne Dentata",["Terra"],3,1,"Carne di Pietra"],
    ["Carne Spinosa",["Legno"],3,1,""],
    ["Cavalcare l'Ondata",[],6,0,""],
    ["Celerità",["Aria"],3,0,""],
    ["Cineta Abile",[],1,0,""],
    ["Cineta Abile Superiore",[],2,0,"Cineta Abile"],
    ["Colpo di Freddo",["Acqua"],3,1,"Adattamento al Freddo, Sudario di Acqua"],
    ["Contattovisione",["Etere"],3,0,""],
    ["Contattovisione Reattiva",["Etere"],5,0,"Contattovisione"],
    ["Contattovisione Spia",["Etere"],4,0,"Contattovisione"],
    ["Copertura Cinetica",["Acqua","Etere","Terra"],1,0,""],
    ["Crescita Selvaggia",["Legno"],5,0,""],
    ["Cuscino di Aria",["Aria"],1,0,""],
    ["Danzare sull'Acqua",["Acqua"],3,0,""],
    ["Danzare sull'Acqua Superiore",["Acqua"],5,0,"Danzare sull'Acqua"],
    ["Deformare Legno",["Legno"],3,0,""],
    ["Deviare Incantesimi",["Etere"],7,0,""],
    ["Deviazione Telecinetica",["Etere"],8,0,""],
    ["Difesa Espansa",[],4,0,""],
    ["Eludere Aereo",["Aria"],3,1,""],
    ["Focovisione",["Fuoco"],3,0,""],
    ["Fogliame Pietoso",["Legno"],2,0,""],
    ["Forma Cinetica",[],5,1,""],
    ["Furia del Fuoco",["Fuoco"],1,0,""],
    ["Fuso alla Terra",["Terra"],4,0,"Arrampicarsi sulla Terra"],
    ["Globo Telecinetico",["Etere"],8,0,"Barriera di Forza, Interdizione di Forza"],
    ["Guaritore Cinetico",["Etere","Acqua"],1,1,""],
    ["Invisibilità Telecinetica",["Etere"],3,0,""],
    ["Lingua Verde",["Legno"],6,0,""],
    ["Manipolare il Vento",["Aria"],6,0,"Venti Avviluppanti"],
    ["Manipolare l'Acqua",["Acqua"],3,0,"Copertura Cinetica"],
    ["Manovre Telecinetiche",["Etere"],4,0,""],
    ["Marionetta di Etere",["Etere"],5,0,""],
    ["Marionetta Vegetale",["Legno"],5,0,""],
    ["Miraggio Splendente",["Acqua"],5,1,"Sudario di Acqua"],
    ["Onda di Marea",["Acqua"],9,1,""],
    ["Padrone del Tempo Atmosferico",["Aria"],8,0,""],
    ["Padrone della Sismicità",["Terra"],9,0,""],
    ["Passo nel Bosco",["Legno"],1,0,""],
    ["Passo nel Bosco Superiore",["Legno"],5,0,"Passo nel Bosco"],
    ["Percezione Acquatica",["Acqua"],4,0,""],
    ["Percezione Acquatica Superiore",["Acqua"],5,0,"Percezione Acquatica"],
    ["Percezione Tellurica",["Terra"],3,0,""],
    ["Percezione Tellurica Superiore",["Terra"],5,0,"Percezione Tellurica"],
    ["Percorso di Ghiaccio",["Acqua"],6,0,"Viandante dei Ghiacci"],
    ["Plasmare il Legno",["Legno"],1,0,""],
    ["Presa Elementale",[],3,0,""],
    ["Propulsione Fiammante",["Fuoco"],3,0,""],
    ["Propulsione Fiammante Superiore",["Fuoco"],3,0,"Propulsione Fiammante"],
    ["Radici",["Legno"],1,0,""],
    ["Risorgere dalle Ceneri",["Fuoco"],9,2,""],
    ["Scia di Fiamme",["Fuoco"],5,0,""],
    ["Scintilla Vitale",[],5,0,""],
    ["Scivoloso",["Acqua"],1,0,""],
    ["Scorrere sulla Terra",["Terra"],5,0,"Arrampicarsi sulla Terra"],
    ["Scudo di Fiamme",["Fuoco"],5,1,"Carne Incandescente"],
    ["Scultore del Fuoco",["Fuoco"],1,0,"Carne Incandescente"],
    ["Scultore del Ghiaccio",["Acqua"],4,0,""],
    ["Scultore della Pietra",["Terra"],5,0,""],
    ["Soffocare",["Acqua","Aria","Etere"],6,0,""],
    ["Soldati di Legno",["Legno"],8,1,""],
    ["Spostamento Inverso",[],8,0,""],
    ["Spostare Terra",["Terra"],4,0,"Copertura Cinetica"],
    ["Spostare Terra Superiore",["Terra"],7,0,"Copertura Cinetica, Spostare Terra"],
    ["Sudario di Aria",["Aria"],1,0,""],
    ["Sudario di Aria Superiore",["Aria"],5,0,"Sudario di Aria"],
    ["Sussurri Elementali",[],1,0,""],
    ["Sussurri Elementali Superiori",[],3,0,"Sussurri Elementali"],
    ["Tempesta di Fumo",["Fuoco"],3,0,""],
    ["Terra Durevole",["Terra"],4,0,""],
    ["Trappola della Fiamma",["Fuoco"],2,0,""],
    ["Vegevisione",["Legno"],4,0,""],
    ["Velo di Foschia",["Acqua"],2,0,""],
    ["Venti Avviluppanti",["Aria"],3,0,"Venti Avvolgenti"],
    ["Ventovisione",["Aria"],3,0,""],
    ["Ventovisione Superiore",["Aria"],5,0,"Ventovisione"],
    ["Viandante dei Ghiacci",["Acqua"],1,0,""],
    ["Volata dell'Aria",["Aria"],1,0,""],
    ["Voce del Vento",["Aria"],1,0,""],
    ["Voce del Vento Superiore",["Aria"],2,0,"Voce del Vento"],
  ];

  // ==================== Medium ====================
  // bonus: effetti del bonus dello spirito (b); pen: effetti della penalità di influenza; poteri: [nome, testo(L, m, b)] dal 1°, 6°, 11° e 17°
  const abilCar = (car) => `car:${car}`;
  const SPIRITI = {
    Arcimago: {
      bonus: [abilCar('INT'), 'prove:INT'], testoBonus: 'prove di concentrazione, prove di INT e abilità basate su INT', dono: '+2 danni agli incantesimi che ne infliggono', slotMesmerista: true,
      pen: [abilCar('FOR'), 'colpire', 'danni'], testoPen: 'prove e abilità di FOR, prove di COS, colpire e danni non di incantesimi',
      poteri: [['Segreto dell’Arcimago', () => 'usa gli slot al giorno del Mesmerista e aggiunge un incantesimo da mago per ogni livello che può lanciare'], ['Impeto Arcano', () => '+1 influenza: lancia un incantesimo da medium senza slot, con LI e CD +1'],
        ['Segreto Sfrenato', () => '+1 influenza: lancia un incantesimo da mago qualsiasi, usando lo slot'], ['Arcimago Leggendario', () => 'una volta al giorno un incantesimo da mago di qualsiasi livello, senza slot né influenza', 1]],
    },
    Campione: {
      bonus: ['colpire', 'danni', 'prove:FOR', abilCar('FOR'), 'tempra'], testoBonus: 'colpire, danni con le armi, prove e abilità di FOR, Tempra', dono: '+2 ai danni non di incantesimi', donoEff: [['danni', 2]],
      pen: [abilCar('INT')], testoPen: 'prove e abilità di INT e livello dell’incantatore',
      poteri: [['Prodezza del Campione', () => 'competente nelle armi da guerra e in un’arma esotica a scelta'], ['Attacco Repentino', () => 'un attacco in più al massimo bonus quando attacca a round completo'],
        ['Carica Agile', () => 'con azione veloce e round completo si muove della sua velocità e fa un attacco completo'], ['Campione Leggendario', (L) => `due talenti di combattimento a scelta ogni giorno; BAB ${L} per qualificarsi`]],
    },
    Gerofante: {
      bonus: ['prove:SAG', abilCar('SAG'), 'volonta'], testoBonus: 'prove e abilità di SAG, Volontà', dono: '+2 PF curati da incantesimi e capacità', slotMesmerista: true, incanala: true,
      pen: [], testoPen: 'prove e abilità di CAR con chi segue un’altra fede',
      poteri: [['Impulso Divino', () => 'usa gli slot al giorno del Mesmerista e aggiunge un incantesimo da chierico per ogni livello che può lanciare'], ['Fonte di Energia', (L, m) => `incanala energia ${Math.max(0, 1 + m.CAR)} volte al giorno, ${Math.ceil(L / 2)}d6; aggiunge gli incantesimi di cura o infliggi`],
        ['Grazia Prorompente', () => 'chi cura fino al massimo dei PF ha +1 a colpire, prove e TS per 1 round'], ['Gerofante Leggendario', () => 'una volta al giorno un miracolo minore', 1]],
    },
    Maresciallo: {
      bonus: ['prove:CAR', abilCar('CAR')], testoBonus: 'prove e abilità di CAR, e ai tiri di impulso', dono: 'un dono a scelta tra quelli degli altri spiriti', impulso: true,
      pen: ['prove:SAG', abilCar('SAG')], testoPen: 'prove e abilità di SAG',
      poteri: [['Ordine del Maresciallo', () => 'usa l’impulso anche sui tiri degli alleati della seduta entro 9 m'], ['Richiamo Ispirante', (L, m, b) => `+${b} di competenza ai TS, oppure a colpire e danni, a tutti gli alleati per 1 round (azione ${L >= 17 ? 'veloce' : L >= 11 ? 'di movimento' : 'standard'})`],
        ['Colpo Decisivo', () => '+1 influenza: un alleato entro 9 m fa subito un attacco'], ['Maresciallo Leggendario', () => 'un impulso da 1d6 senza cedere influenza, ogni volta che vuole']],
    },
    Mistificatore: {
      bonus: ['prove:DES', 'abilita', 'riflessi'], testoBonus: 'prove di DES, tutte le abilità, Riflessi', dono: '+1 a un’abilità, che diventa di classe', donoAbil: true, acutezza: true,
      pen: [], testoPen: 'non conta come alleato né come bersaglio consenziente',
      poteri: [['Acutezza del Mistificatore', (L) => `due abilità di classe con ${L} gradi in più (al massimo il livello del personaggio)`], ['Colpo a Sorpresa', (L) => `+${meta(L)}d6 di precisione contro chi ha perso la DES alla CA`],
        ['Trasferire Magia', () => '+1 influenza: con un contatto ruba un incantesimo benefico'], ['Mistificatore Leggendario', () => 'una volta al giorno sceglie il d20 di una prova di abilità; Metamorfosi Superiore a volontà', 1]],
    },
    Protettore: {
      bonus: ['ca', 'tempra', 'riflessi', 'prove:COS'], testoBonus: 'CA, prove di COS, Tempra e Riflessi', dono: '+1 DMC', donoEff: [['dmc', 1]], assorbe: true,
      pen: ['danni'], testoPen: 'danni; combatte e lancia sempre sulla difensiva',
      poteri: [['Scudo del Protettore', () => 'competente in armature pesanti e in tutti gli scudi'], ['Assorbire Colpi', (L) => `RD ${meta(L)}/— e resistenza ${meta(L)} ad acido, elettricità, freddo, fuoco e sonoro`],
        ['Blocco Improvviso', () => 'usa l’impulso per alzare la CA sua o di chi gli è adiacente; se il colpo manca, attacca'], ['Protettore Leggendario', () => 'una volta al giorno ignora un attacco o un incantesimo', 1]],
    },
  };
  // Spiriti leggendari: come lo spirito base, tranne quello che è scritto qui (poteri per posizione)
  const con = (base, x, p = {}) => ({ ...SPIRITI[base], ...x, base, poteri: SPIRITI[base].poteri.map((v, i) => p[i] || v) });
  Object.assign(SPIRITI, {
    Macellaio: con('Campione', {}, { 0: ['Mannaia Affilata', () => 'competente in armi da guerra taglienti e catena chiodata; con queste ha Letale e i critici fanno sanguinare'], 1: ['Trucidatore', () => 'un’arma tagliente diventa affilata, incalzante o feritrice; +1 influenza: vorpal fino a fine turno'] }),
    Ingannatore: con('Mistificatore', { bonus: ['prove:CAR', abilCar('CAR')], testoBonus: 'prove e abilità di CAR, TS contro compulsioni e divinazioni', raggirare: true, acutezza: false },
      { 0: ['Abile Ingannatore', (L) => `+${Math.max(1, meta(L))} a Raggirare`], 2: ['Scaricare la Colpa', () => 'devia su un altro un attacco di opportunità; +1 influenza: fa credere che sia stato qualcun altro'] }),
    Eretico: con('Gerofante', { bonus: ['prove:CAR', abilCar('CAR'), 'volonta'], testoBonus: 'prove e abilità di CAR, Volontà', dono: 'conta come seguace della divinità del giuramento' },
      { 0: ['Eresia', () => 'slot al giorno del Mesmerista e un incantesimo fisso da inquisitore per livello'], 1: ['Fonte Ingannevole', (L, m) => `incanala energia positiva ${Math.max(0, 1 + m.CAR)} volte al giorno, ${Math.ceil(L / 2)}d6; aggiunge gli incantesimi di cura`], 2: ['Grazia Rubata', () => '+1 influenza: lancia un incantesimo da chierico chiesto da un fedele'] }),
    Lich: con('Arcimago', { dono: '+4 ai danni degli incantesimi di necromanzia' }, { 0: ['Segreto del Necromante', () => 'slot al giorno del Mesmerista e un incantesimo fisso di necromanzia per livello'], 2: ['Lich Minore', () => 'con un proto-filatterio (10.000 mo) torna in vita dopo 1d10 giorni'] }),
    Falcidiatore: con('Protettore', { assorbe: false }, { 0: ['Esangue', () => 'si stabilizza da solo e muore solo al doppio della COS sotto zero; +1 influenza: ferma sanguinamenti e dolore'], 1: ['Assassino Impassibile', () => 'immune agli effetti di emozione, ma niente bonus morali o esibizioni'] }),
    Guerrafondaio: con('Maresciallo', {}, { 0: ['Nessuna Pietà', () => 'impulso ai tiri per colpire suoi e degli alleati della seduta entro 9 m, anche per attacchi di opportunità in più'], 1: ['Via del Guerrafondaio', () => 'aggiunge incantesimi di guerra (Comando Omicida, Ira, Confusione…)'],
      2: ['Richiamo Ispirante', (L, m, b) => `+${b} di competenza ai TS, oppure a colpire e danni, a tutti gli alleati per 1 round (azione ${L >= 17 ? 'veloce' : 'di movimento'})`] }),
    'Principe Doppiamente Dannato': con('Mistificatore', {}, { 2: ['Maestro Duellista', () => '+3 di schivare in CA in mischia con un’arma leggera o perforante; il Colpo a Sorpresa vale anche ai fianchi'] }),
  });
  // [nome, livello, testo(L, m), usi al giorno]
  const MEDIUM = [
    ['Seduta Spiritica Condivisa', 2, () => 'chi partecipa alla seduta ha il dono dello spirito per 24 ore'],
    ['Incanalare Infestazioni', 3, (L) => `agisce sempre nel round di sorpresa contro un’infestazione e le fa ${meta(L)}d6 danni con un tocco`],
    ['Canale Ubicativo', 5, () => 'con una seduta dove una persona è morta, o in un posto a lei caro, il suo spirito risponde per bocca del medium (Richiamare Spirito)'],
    ['Canale Connettivo', 7, () => 'il Canale Ubicativo funziona ovunque, se c’è un legame con il defunto'],
    ['Propiziazione', 9, () => 'una volta al giorno un rito di 10 minuti toglie 1 punto di influenza', 1],
    ['Chiedere agli Spiriti', 13, () => 'Contattare Altri Piani a volontà verso il Piano Astrale, senza rischi'],
    ['Viaggio Astrale', 14, () => 'Proiezione Astrale solo su di sé'],
    ['Trance dei Tre', 15, (L) => `+1 influenza, azione veloce: per ${L} round ha anche il potere intermedio di un’altra leggenda`],
    ['Anima Spaziosa', 18, () => 'azione immediata: accoglie lo spirito di un alleato della seduta che muore'],
    ['Padronanza degli Spiriti', 19, () => 'due impulsi gratuiti in più al giorno, e quattro per ogni potere a cui rinuncia'],
    ['Faro Astrale', 20, () => 'azione gratuita: per 1 round i poteri intermedi, superiori e supremi di un’altra leggenda'],
  ];

  // ==================== Mesmerista ====================
  const T = (nome, eff, liv = 0, req = '') => ({ nome, liv, req, eff, gruppo: liv ? 'Trucchi da Maestro (2 usi)' : 'Trucchi', info: 'pf1-info-scelta' });
  const TRUCCHI = [
    T('Alacrità Forzata', (L) => `si muove di ${String(Math.min(9, 3 + 1.5 * Math.floor(L / 4))).replace('.', ',')} m gratis e senza attacchi di opportunità`),
    T('Apparire Debole', (L) => `il nemico mancato può attaccare solo lui, che ha +${2 + Math.floor(L / 5)} di schivare per 1 round`),
    T('Dissimulare', () => 'finta con Raggirare per l’attacco del soggetto'),
    T('Dono di Volontà', (L, cd, m) => `usa la Volontà del mesmerista, o +${m.CAR} morale a Intuizione e contro Intimidire`),
    T('Elusività Sbalorditiva', (L) => `nessun danno se supera un TS che dimezza${L >= 12 ? ', metà se fallisce' : ''}`),
    T('Falso Fiancheggiatore', () => 'un duplicato fiancheggia il nemico'),
    T("Frammento d'Ombra", (L, cd, m) => `riduce il danno di ${Math.max(0, 3 + m.CAR)} e lo passa a un’altra creatura`),
    T('Fumo Spettrale', (L) => `nube di 3 m per ${L} round`),
    T('Impulso Psicosomatico', (L) => `1d8+${meta(L)} PF temporanei (un altro 1d8 se sarebbe sceso a 0)`),
    T('Levitazione Respingente', () => 'solleva o spinge via i nemici adiacenti'),
    T('Mascherare Miseria', () => 'ignora una condizione minore per 1d4 round'),
    T('Mimica Mesmerica', (L, cd, m) => `usa l’abilità del mesmerista, o +${m.CAR} morale, in una prova di FOR o DES`),
    T('Reazione Congiunta', () => 'agiscono tutti e due nel round di sorpresa'),
    T('Riflesso di Debolezza', (L, cd) => `il nemico subisce lo stesso effetto (Volontà CD ${cd})`),
    T('Sembianze Terribili', () => 'aspetto camuffato; quando attacca, Intimidire per demoralizzare'),
    T('Specchio Mesmerico', (L) => `${1 + Math.floor(L / 5)} ${L >= 5 ? 'immagini speculari' : 'immagine speculare'}`),
    T('Vanificare Freccia', () => 'Rapidità di Mano contro Percezione: il proiettile manca'),
    T('Anticipare Incantesimo', () => 'un incantesimo caricato nel trucco colpisce l’incantatore nemico', 12),
    T('Corpo Libero', () => 'Libertà di Movimento per 1 minuto', 12),
    T('Falsa Morte', (L) => `sembra morto ed è invisibile per ${L} round`, 12),
    T('Fuga Aviaria', () => 'si trasforma in un corvo', 12),
    T('Mascherare Miseria Superiore', () => 'Mascherare Miseria anche per le condizioni gravi', 12, 'Mascherare Miseria'),
    T('Ripiego Mentale', () => 'uno charme o una compulsione nemica passa sotto il controllo del mesmerista', 12),
    T('Sanzione Maledetta', (L, cd) => `l’attaccante ha −4 a colpire, TS e prove per ${L} minuti (Volontà CD ${cd})`, 12),
    T('Scambio Spaziale', () => 'si scambia di posto con il soggetto entro 30 m', 12),
    T('Visione di Sangue', (L, cd) => `il bersaglio colpito è stordito 1 round (Volontà CD ${cd}; nessun TS sui critici)`, 12),
  ];
  const O = (nome, eff) => ({ nome, liv: 0, req: '', eff, gruppo: 'Occhiata Audace' });
  const OCCHIATE = [
    O('Attrattività', (L) => `anche a iniziativa e Percezione (−${L >= 8 ? 3 : 2})`), O('Disorientamento', (L) => `anche ai tiri per colpire (−${L >= 8 ? 3 : 2})`),
    O('Fiacchezza Magica', (L) => `anche a CD degli incantesimi e RI (−${L >= 8 ? 3 : 2})`), O('Indolenza', (L) => `velocità −1,5 m e Riflessi −${L >= 8 ? 3 : 2}`),
    O('Principio Parapsichico', () => 'funziona anche su chi è senza mente o immune all’influenza mentale'), O('Suscettibilità', (L) => `anche a Intuizione contro Raggirare; Diplomazia e Intimidire contro di lui più facili (${L >= 8 ? 3 : 2})`),
    O('Timidezza', (L) => `anche ai danni (−${L >= 8 ? 3 : 2})`),
  ];

  // ==================== Occultista ====================
  // risonante: testo(f = focus investito, L); base e poteri: { nome, liv, eff }
  const P = (scuola, nome, liv, eff) => ({ nome, liv, req: '', eff, gruppo: scuola, scuola, info: 'pf1-info-scelta' });
  const armaL = (L) => Math.min(4, 1 + Math.floor(L / 6));
  const max4 = (f, L) => Math.min(Math.floor(f / 2), 1 + Math.floor(L / 4));
  const SCUOLE = {
    Abiurazione: { oggetti: 'amuleto, armatura, bracciali, campanella, fermaglio, mantello, scudo, simbolo sacro', risonante: ['Talismano Protettivo', (f, L) => `+${max4(f, L)} di resistenza ai TS`], base: ['Corazza Mentale', (L) => `1 focus, azione veloce: assorbe ${2 * L} danni fino al turno dopo`] },
    Ammaliamento: { oggetti: 'collana, corona, elmo, incensiere, strumento musicale', risonante: ['Presenza Gloriosa', (f, L) => `+${max4(f, L)} di competenza a prove e abilità di CAR`], base: ['Obnubilare Mente', (L, cd) => `1 focus: frastornato 1 round (barcollante se ha più di ${L} DV), Volontà CD ${cd}`] },
    Divinazione: { oggetti: 'fascia, lenti, libro, mazzo di carte, occhiali, planchette, sfera di cristallo', risonante: ['Terzo Occhio', (f, L) => `+${Math.min(Math.floor(f / 2), L)} cognitivo a Percezione`], base: ['Intuizione Subitanea', (L) => `1 focus: +${Math.max(1, meta(L))} cognitivo a un tiro per colpire o una prova`] },
    Evocazione: { oggetti: 'braciere, bussola, catino, lanterna, specchio, statuina', risonante: ['Focus di Lancio', (f, L) => `+${Math.min(Math.floor(f / 2), L)} al livello dell’incantatore per la durata delle evocazioni`], base: ['Servitore', (L) => `1 focus: Evoca Mostri ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][Math.min(6, L >= 4 ? 1 + Math.floor((L - 4) / 3) : 0)]}, una creatura per 1 minuto`] },
    Illusione: { oggetti: 'anello, cappello, cristallo, maschera, prisma', risonante: ['Stortura', (f, L) => `azione standard: ${Math.min(5 * f, 5 + 5 * meta(L))}% di essere mancato finché non attacca`], base: ['Finzione Minore', (L) => `1 focus: Suono Fantasma o Immagine Minore per ${L} ${L >= 7 ? 'minuti' : 'round'}`] },
    Invocazione: { oggetti: 'bacchetta, bastone, guanti, verga', risonante: ['Focalizzazione Intensificata', (f, L) => `+${Math.min(Math.floor(f / 2), 1 + meta(L))} danni alle invocazioni istantanee`], base: ['Raggio di Energia', (L) => `1 focus: contatto a distanza 9 m, ${Math.min(10, 1 + Math.floor((L - 1) / 2))}d6 di acido, elettricità, freddo o fuoco`] },
    Necromanzia: { oggetti: 'bambola, moneta, osso, teschio, tunica', risonante: ['Focus Necromantico', (f, L) => `controlla ${Math.min(2 * f, 4 * L)} DV di non morti in più`], base: ['Paura Mentale', (L, cd) => `1 focus: spaventato 1d4 round (scosso se ha più di ${L} DV), Volontà CD ${cd}`] },
    Trasmutazione: { oggetti: 'arma, cintura, sandali, stivali, veste', risonante: ['Potenziamento Fisico', (f, L) => `+${Math.min(2 * Math.floor(f / 3), 2 + 2 * Math.floor(L / 6))} di potenziamento a una caratteristica fisica`], base: ['Arma del Legato', (L) => `1 focus: +${armaL(L)} di potenziamento a un’arma per 1 minuto`] },
  };
  const POTERI = [
    P('Abiurazione', 'Egida', 0, (L) => `+${armaL(L)} di potenziamento a un’armatura o uno scudo per 1 minuto`), P('Abiurazione', 'Globo di Negazione', 11, (L) => `3 focus: annulla fino a ${L} livelli di incantesimi`),
    P('Abiurazione', 'Interdizione Planare', 0, () => '2 focus: gli extraplanari hanno −4 a colpirlo e lui +4 ai TS contro la loro magia, 1 minuto'), P('Abiurazione', 'Scudo di Energia', 3, (L) => `assorbe ${5 * L} danni da energia`),
    P('Abiurazione', 'Sentinella Locale', 0, (L, cd) => `area di ${String(3 + 1.5 * L).replace('.', ',')} m: frastorna chi entra (Volontà CD ${cd})`), P('Abiurazione', 'Smantellare', 5, () => 'Dissolvi Magie mirato su un effetto adiacente'),
    P('Ammaliamento', 'Alleanza Forzata', 5, (L, cd) => `la creatura lo vede come alleato (Volontà CD ${cd}; 2 focus se è di un altro tipo)`), P('Ammaliamento', 'Assalto Ispirato', 0, (L) => `+${armaL(L)} morale a colpire e contro la paura per 1 minuto`),
    P('Ammaliamento', 'Discordia Mentale', 0, (L, cd) => `non può concentrarsi (Volontà CD ${cd})`), P('Ammaliamento', 'Obbedire', 0, (L, cd) => `come Comando (Volontà CD ${cd})`),
    P('Ammaliamento', 'Sonno Mentale', 3, (L, cd) => `sogna a occhi aperti (Volontà CD ${cd})`), P('Ammaliamento', 'Trama Legante', 7, (L, cd) => `paralizza ${2 * meta(L)} round (Volontà CD ${cd})`),
    P('Divinazione', 'Connessione Potente', 0, () => 'raddoppia la penalità al TS di chi scruta, o CD +2'), P('Divinazione', 'Occhio Mentale', 5, () => 'un sensore volante attraverso cui vede e sente'),
    P('Divinazione', 'Occhio Vigile', 0, (L) => `sorveglia un quadretto per ${10 * L} minuti`), P('Divinazione', 'Sguardo sul Futuro', 0, (L) => `come Presagio, LI ${L}`),
    P('Divinazione', 'Veggente degli Oggetti', 7, () => 'una domanda sulla storia o i poteri di un oggetto'), P('Divinazione', 'Visione Pericolosa', 3, (L) => `azione immediata: +${meta(L)} cognitivo a CA o a un TS`),
    P('Evocazione', 'Destriero Mentale', 0, (L) => `cavallo spettrale per ${10 * L} minuti`), P('Evocazione', 'Defilarsi', 7, (L) => `si teletrasporta entro ${3 * L} m come parte del movimento`),
    P('Evocazione', 'Epurare Corruzione', 5, () => 'cura un veleno o una malattia'), P('Evocazione', 'Evocare Catalizzatore', 0, () => 'fa apparire uno dei suoi catalizzatori'),
    P('Evocazione', 'Nebbia Parapsichica', 3, (L) => `nube di nebbia per ${L} minuti${L >= 7 ? ' (2 focus: solida)' : ''}`), P('Evocazione', 'Riparare Carni', 3, (L) => `cura ${1 + Math.max(0, Math.floor((L - 3) / 4))}d8+${L}`),
    P('Illusione', "Bestia d'Ombra", 9, () => 'Evoca Mostri d’ombra, reali al 50%'), P('Illusione', 'Fascio di Colori', 0, (L) => `contatto a distanza: accecato 1 round (abbagliato se ha più di ${L} DV)`),
    P('Illusione', 'Immagine Coprente', 0, (L) => `Camuffare Se Stesso per ${L} minuti`), P('Illusione', 'Inosservato', 3, (L) => `invisibile per ${L} minuti`),
    P('Illusione', 'Mascherata', 7, (L) => `prende l’aspetto di chi tocca, +${L + 10} a Camuffare`), P('Illusione', 'Miraggio', 5, (L) => `cambia l’aspetto di un cubo di ${String(1.5 * L).replace('.', ',')} m`),
    P('Invocazione', 'Esplosione di Energia', 5, (L, cd) => `2 focus: ${5 + Math.max(0, Math.floor((L - 5) / 2))}d6 in 6 m di raggio (Riflessi CD ${cd} dimezza)`), P('Invocazione', 'Interdizione di Energia', 7, () => 'resistenza 10 a un’energia; chi lo colpisce in mischia subisce 1d6'),
    P('Invocazione', 'Matrice di Luce', 0, () => 'globo di luce che si muove entro 9 m'), P('Invocazione', 'Muro di Potere', 9, (L) => `muro lungo ${String(1.5 * L).replace('.', ',')} m: 2d6+${L} a chi lo attraversa`),
    P('Invocazione', 'Padronanza delle Forme', 0, (L, cd, m) => `esclude fino a ${Math.max(0, m.INT)} quadretti da un’invocazione ad area`), P('Invocazione', 'Radianza', 0, (L) => `un’arma splende per ${L} minuti`),
    P('Necromanzia', 'Burattino Lega Anima', 0, (L) => `un famiglio da osso, bambola o teschio, livello ${L}`), P('Necromanzia', 'Maledizione Parapsichica', 5, (L, cd) => `blocco mentale, visione della morte o vuoto di memoria (Volontà CD ${cd})`),
    P('Necromanzia', 'Marcire Carni', 3, (L) => `contatto: ${1 + Math.max(0, Math.floor((L - 3) / 4))}d8+${L} danni`), P('Necromanzia', 'Onda di Dolore', 7, (L, cd) => `6 m di raggio: inferme ${L} round (Volontà CD ${cd}: 1 round)`),
    P('Necromanzia', 'Servitore Necromantico', 0, (L) => `scheletro o zombi per ${10 * L} minuti, metà dei PF dell’occultista`), P('Necromanzia', 'Sudario Spirituale', 3, (L) => `1d6+${L} PF temporanei per ${L} minuti`),
    P('Trasmutazione', 'Alterazione della Taglia', 0, (L, cd) => `una taglia in più o in meno per ${L} round (Tempra CD ${cd} se ostile)`), P('Trasmutazione', 'Maestria Telecinetica', 9, (L) => `Telecinesi per ${L} round, senza concentrarsi`),
    P('Trasmutazione', 'Mente Batte Gravità', 7, (L) => `vola 18 m, manovrabilità perfetta, ${L} minuti`), P('Trasmutazione', 'Rapidità', 5, (L) => `Velocità con +2 a CA e Riflessi per ${L} round`),
    P('Trasmutazione', 'Tocco Filosofale', 0, (L) => `${1 + Math.floor(L / 4)} ${L >= 4 ? 'armi contano' : 'arma conta'} come argento o ferro freddo per ${L} minuti`), P('Trasmutazione', 'Velocità Improvvisa', 0, () => 'azione veloce: +9 m di velocità per 1 minuto'),
  ];
  // [nome, livello, testo(L, cd, m), usi al giorno(L, m)]
  const OCCULTISTA = [
    ["Lettura dell'Oggetto", 2, () => 'con 1 minuto di esame capisce proprietà e ultimo proprietario di un oggetto'],
    ['Traslare Focus', 4, () => 'sposta focus da un catalizzatore a un altro, perdendo 1 punto'],
    ["Visione dell'Aura", 5, () => 'azione standard: come Visione dell’Aura per 1 round'],
    ['Cerchi Magici', 8, () => '1 minuto e 1 focus: un cerchio magico permanente contro un allineamento'],
    ['Contatto Esterno', 8, (L) => `con un cerchio e 1 focus in più chiama un esterno di cui sa il nome (ne conosce ${1 + Math.floor((L - 8) / 4)}, ${L >= 12 ? `${1 + Math.floor((L - 8) / 4)} domande` : 'una domanda'})`],
    ['Cerchi Vincolanti', 12, () => '1 focus in più: il cerchio è una trappola che trattiene chi vi entra'],
    ['Cerchi Rapidi', 16, (L) => `traccia un cerchio con un round completo; dura ${L} minuti`],
  ];

  // ==================== Parapsichico ====================
  const A = (nome, eff, liv = 0) => ({ nome, liv, req: '', eff, gruppo: liv ? 'Amplificazioni maggiori' : 'Amplificazioni freniche', info: 'pf1-info-scelta' });
  const AMPLIFICAZIONI = [
    A('Armatura Evocata', (L) => `1 punto: +${L >= 15 ? 4 : L >= 8 ? 3 : 2} di deviazione a chi evoca`), A('Blindamente', () => '1 punto: +2 morale a Volontà del bersaglio (2 punti: +4)'),
    A('Contromisure Complesse', () => '1 punto: +2 alle CD per dissolvere o superare l’incantesimo'), A('Difesa in Atto', () => '1 punto: 1 round in più alle difese parapsichiche'),
    A('Focalizzazione Intensificata', () => '1 punto: +2 alla concentrazione (2 punti: +4)'), A('Forza Focalizzata', () => '1 punto: dado dei danni da forza più grande'),
    A('Impulso di Incantesimi Ridotti', () => '2 punti per ogni livello in più di un incantesimo ridotto'), A('Lancio Implacabile', () => '1 punto: tira due volte per superare la RI'),
    A('Mente Soverchiante', (L) => `2 punti: CD +1 di Volontà${L >= 8 ? ' (4 punti: +2' : ''}${L >= 15 ? ', 6 punti: +3' : ''}${L >= 8 ? ')' : ''}`), A('Pronostico Difensivo', () => '1 punto su una divinazione: +2 cognitivo alla CA (2 punti: +4)'),
    A('Tocco Mentale', () => '1 punto: legge i pensieri superficiali del bersaglio'), A('Volontà della Morte', () => '2 punti: l’influenza mentale funziona sui non morti'),
    A('Doppia Amplificazione', () => '1 punto più i costi: due amplificazioni insieme', 11), A('Imitare Metamagia', () => 'applica uno di due talenti di metamagia: 2 punti per livello in più', 11),
    A('Incantesimo Lacera Spazio', () => 'si teletrasporta di 3 m per punto', 11), A('Incantesimo Subordinato', () => 'lancia su di sé un secondo incantesimo più debole', 11),
    A('Pulsazione Dissolvente', () => '3 punti: aggiunge un Dissolvi Magie mirato', 11), A('Shock Sinaptico', () => '1 punto: confuso 1 round alla fine dell’incantesimo', 11), A('Scudo Deflettore', () => 'punti pari al livello: Riflettere Incantesimo', 11),
  ];
  // car = caratteristica della riserva; inc = incantesimi bonus (1°, 4°, 6°… 18°); poteri = [nome, livello, testo(L, m, cd), usi(L, m), recupera]
  const D = (car, inc, poteri) => ({ car, inc: inc.split(', '), poteri });
  const DISCIPLINE = {
    Abominio: D('CAR', 'Raggio di Indebolimento, Alterare Se Stesso, Deformazione Straziante, Tentacoli Neri, Esplosione Cranica, Repulsione, Demenza, Globo del Vuoto, Tempesta Telecinetica', [
      ['Metà Oscura', 1, (L) => `azione veloce: CD degli incantesimi +1, +2 morale a Volontà, immune alla paura; i danni fanno sanguinare ${L >= 13 ? '1d6' : L >= 5 ? 2 : 1}`], ['Forma Morfica', 5, () => 'RD 5 nella metà oscura, superata da un tipo di danno a caso'], ['Salvaguardia Psichica', 13, (L) => `RI ${8 + L} (${16 + L} nella metà oscura)`]]),
    Autoperfezionamento: D('SAG', 'Ritirata Rapida, Resistenza dell’Orso, Velocità, Libertà di Movimento, Ecolocazione, Trasformazione Arcana, Transizione Eterea, Corpo di Ferro, Forma Akashica', [
      ['Bonus alla CA', 1, (L, m) => `+${Math.max(0, m.SAG)} (SAG) a CA e DMC senza armatura, già nella scheda`], ['Sforzo Fisico', 1, (L, m) => `+${Math.max(0, m.SAG)} a una prova di FOR, DES o COS; se riesce recupera 1 punto`, (L, m) => m.SAG], ['Epurare Corpo', 5, () => 'd8 al giorno per curarsi, 2 dadi per togliere una condizione', (L) => 3 + Math.floor((L - 5) / 2)], ['Corpo Puro', 13, () => 'immune a malattie e veleni']]),
    Dolore: D('CAR', 'Pungolo Persuasivo, Colpo Doloroso, Tocco del Vampiro, Colpo Doloroso di Massa, Sovraccarico delle Sinapsi, Infliggi Dolore di Massa, Onde di Esaurimento, Orrido Avvizzimento, Asfissia di Massa', [
      ['Promemoria Doloroso', 1, (L) => `azione veloce: ${L >= 15 ? 3 : L >= 8 ? 2 : 1}d6 non letali a chi ha appena ferito con un incantesimo; con almeno 5 danni recupera 1 punto`, (L, m) => 3 + m.CAR], ['Concedere Vita', 5, (L) => `Imposizione delle Mani su di sé come un paladino di ${L - 3}°`], ['Ferita Agonizzante', 13, (L, m, cd) => `chi ferisce è infermo o spaventato ${Math.max(1, m.CAR)} round (Volontà CD ${cd})`, (L, m) => 3 + m.CAR]]),
    Fede: D('SAG', 'Benedizione, Arma Spirituale, Veste Magica, Guardiano della Fede, Comunione, Chirurgia Parapsichica, Scrutare Superiore, Alleato Planare Superiore, Miracolo', [
      ['Energia Divina', 1, () => 'una volta al giorno per livello converte uno slot in cura o infliggi e recupera 1 punto'], ['Resistenza della Fede', 5, (L) => `+${2 + Math.floor((L - 5) / 5)} di resistenza ai TS, già nella scheda`], ['Aura di Preghiera', 13, () => 'come Preghiera, round al giorno', (L) => L]]),
    Intesa: D('CAR', 'Charme su Persone, Estasiare, Sforzi Coordinati, Costrizione Inferiore, Telepatia, Legame di Battaglia, Blocca Persone di Massa, Charme sui Mostri di Massa, Presenza Soverchiante', [
      ['Legame Emotivo', 1, (L, m) => `con ${Math.max(1, m.CAR)} alleati, sente il loro stato d’animo`], ['Sforzo Emotivo', 1, (L, m) => `+${Math.max(0, m.CAR)} a un TS suo o di un alleato legato`, (L) => 1 + Math.floor(L / 4)], ['Condividere Memoria', 5, () => 'a volontà con chi è consenziente'], ['Gioco di Squadra', 5, (L) => `${L >= 13 ? 'due talenti' : 'un talento'} di squadra bonus`], ['Condividere Abilità', 13, () => 'gli alleati legati usano una sua abilità di INT o CAR']]),
    Psichedelico: D('SAG', 'Panacea Polivalente, Allucinazione Folle, Sinestesia, Visione della Morte, Miraggio Arcano, Estasi Gioiosa, Onde di Estasi, Tranquillità Euforica, Proiezione Astrale', [
      ['Resistenza alla Droga', 1, () => 'metà dei danni alle caratteristiche dalle droghe, +4 contro la dipendenza'], ['Cognatogeno', 1, (L) => `+4 alchemico a una caratteristica mentale, −2 a una fisica, +2 armatura naturale per ${L} minuti`, () => 1], ['Cervello Contorto', 5, (L, m, cd) => `chi usa influenza mentale su di lui è nauseato 1 round (Volontà CD ${cd})`], ['Aura Allucinogena', 13, (L, m, cd) => `entro 9 m confusi 1d4 round (Volontà CD ${cd})`]]),
    Rivethun: D('CAR', 'Consapevolezza Intensificata, Resistenza dell’Orso, Visione dell’Aura, Vigore Persistente, Visione del Vero, Scudo ai Pensieri V, Vuoto Mentale, Corpo di Ferro, Forma Akashica', [
      ['Metamorfosi', 1, (L) => `nuovo aspetto dopo 24 ore: +${1 + Math.floor(L / 5)} di potenziamento a FOR, DES o COS; senza, 1 punto in più nella riserva`], ['Incanalare Spirito', 5, () => 'nella metamorfosi ospita uno spirito da sciamano con la sua capacità di 1°'], ['Incanalare Spirito Superiore', 13, () => 'anche la capacità superiore dello spirito']]),
    Sapere: D('SAG', 'Comprensione dei Linguaggi, Ipercognizione, Dissolvi Magie, Sondaggio Mentale, Retrocognizione, Conoscenza delle Leggende, Vista Arcana Superiore, Momento di Prescienza, Ripartire Mente', [
      ['Risposte Illuminanti', 1, (L, m) => `recupera 1 punto quando una divinazione risponde (al massimo ${Math.max(0, m.SAG)} al giorno)`], ['Deposito Mnemonico', 1, (L) => `ricorda ${10 + 5 * (L - 1)} pagine o ${30 + 5 * (L - 1)} minuti`], ['Scrittura Automatica Superiore', 5, (L, m) => `Scrittura Automatica con ${L + m.SAG} gradi`], ['Palazzo Mnemonico', 13, () => 'una biblioteca extradimensionale in cui studiare']]),
    Sogno: D('CAR', 'Sonno, Orrore Onirico, Sonno Profondo, Sonnambulismo, Incubo, Manto dei Sogni, Transizione Eterea, Viaggio Onirico, Microcosmo', [
      ['Salasso Onirico', 1, (L, m, cd) => `da chi dorme lì accanto: +4 a Diplomazia, Intimidire e Raggirare contro di lui e 1 punto recuperato (Volontà CD ${cd})`, (L, m) => m.CAR], ['Oniromanzia', 1, () => 'usa Diplomazia o Intimidire su chi dorme'], ['Rapina Mentale', 5, () => 'Individuazione dei Pensieri su chi dorme', (L, m) => m.CAR], ['Camminare in Sogno', 13, (L) => `controlla un dormiente entro 9 m per ${L} ore`, (L, m) => m.CAR]]),
    Tranquillità: D('SAG', 'Proiezione Telempatica, Silenzio, Manto di Calma, Frastornare di Massa, Serenità, Chirurgia Parapsichica, Vuoto Mentale, Tranquillità Euforica, Fermare il Tempo', [
      ['Placidità Mentale', 1, () => 'azione immediata: +2 a Volontà (+1 agli alleati); se riesce recupera 1 punto', (L, m) => m.SAG], ['Presenza Calmante', 5, () => 'Calmare Emozioni', (L, m) => m.SAG], ['Epurare Inquietudine', 13, () => 'immune a paura e confusione, le sopprime in un alleato']]),
  };

  // ==================== Spiritista e apparizione ====================
  // righe per livello: DV, BAB, TS buono, TS scarso, gradi, talenti, armatura, DES/CAR, schianto, speciale
  const APPARIZIONE = [
    [1,1,2,0,2,1,0,0,"1d6","Condividere Incantesimi, Legame, Scurovisione"],
    [2,2,3,0,4,1,2,1,"1d6",""],
    [3,3,3,1,6,2,2,1,"1d6","Trasmettere Incantesimi a Contatto (9 m)"],
    [3,3,3,1,6,2,2,1,"1d6","Attacchi Magici"],
    [4,4,4,1,8,2,4,2,"1d8","Aumento di Caratteristica"],
    [5,5,4,1,10,3,4,2,"1d8","Devozione"],
    [6,6,5,2,12,3,6,2,"1d8",""],
    [6,6,5,2,12,3,6,3,"1d8",""],
    [7,7,5,2,14,4,6,3,"1d10","Volo Incorporeo"],
    [8,8,6,2,16,4,8,4,"1d10","Aumento di Caratteristica"],
    [9,9,6,3,18,5,8,4,"1d10",""],
    [9,9,6,3,18,5,10,5,"1d10","Trasmettere Incantesimi a Contatto (15 m)"],
    [10,10,7,3,20,5,10,5,"2d6",""],
    [11,11,7,3,22,6,10,5,"2d6",""],
    [12,12,8,4,24,6,12,6,"2d6","Aumento di Caratteristica"],
    [12,12,8,4,24,6,12,6,"2d6",""],
    [13,13,8,4,26,7,14,7,"2d8",""],
    [14,14,9,4,28,7,14,7,"2d8",""],
    [15,15,9,5,30,8,14,7,"2d8",""],
    [15,15,9,5,30,8,16,8,"2d8",""]
  ];
  const SCHIANTO = { Piccola: ['1d4', '1d6', '1d8', '1d10', '2d6'], Media: ['1d6', '1d8', '1d10', '2d6', '2d8'], Grande: ['1d8', '2d6', '2d8', '3d6', '3d8'], Enorme: ['2d6', '3d6', '3d8', '4d6', '4d8'] };
  // abil: due abilità; buoni: tiri salvezza buoni; talento: bonus; cap: [nome, livello dello spiritista, testo(cd, dv)]
  const FOCUS = {
    Devozione: { abil: ['Diplomazia', 'Intuizione'], buoni: ['riflessi', 'volonta'], talento: 'Volontà di Ferro', cap: [['Colpo Doveroso', 1, () => '+2 a colpire e danni di una taglia in più contro chi attacca lo spiritista'], ['Aura Difensiva', 7, () => 'alleati entro 3 m: +2 di deviazione in CA, +2 a DMC e TS'], ['Servitore Devoto', 12, () => 'si manifesta da sola se lo spiritista è sorpreso'], ['Devozione Incrollabile', 17, () => 'immune a influenza mentale, possessione ed esilio']] },
    Disperazione: { abil: ['Furtività', 'Intimidire'], buoni: ['tempra', 'volonta'], cap: [['Potere dalla Disperazione', 1, () => '+2 a colpire e danni contro chi è scosso, spaventato, in preda al panico o accovacciato'], ['Colpo Avvilente', 1, (cd) => `chi colpisce ha −2 a colpire e danni per 1 round (Volontà CD ${cd})`], ['Aura di Disperazione', 7, () => 'nemici entro 3 m: −2 ai TS'], ['Grido Disperato', 12, (cd) => `3 volte al giorno, Disperazione Opprimente CD ${cd}`], ['Disperazione Inevitabile', 17, () => 'il Colpo Avvilente non ha TS']] },
    Gelosia: { abil: ['Valutare', 'Raggirare'], buoni: ['riflessi', 'volonta'], talento: 'Ingannevole', cap: [['Combattente Geloso', 1, () => 'chi colpisce ha −2 a colpire chiunque altro per 1 round'], ['Aura di Risentimento', 7, (cd) => `entro 6 m, chi non la include nell’attacco è barcollante (Volontà CD ${cd})`], ['Castigo', 12, () => '+2d8 di precisione contro chi attacca lo spiritista'], ['Mio da Prendere', 17, () => 'una volta al giorno si scambia di posto con lo spiritista']] },
    Odio: { abil: ['Acrobazia', 'Percezione'], buoni: ['riflessi', 'tempra'], talento: 'Arma Accurata', cap: [['Bersaglio Odiato', 1, (cd, dv) => `+2 a colpire e +${Math.max(1, Math.floor(dv / 2))} danni contro un nemico, −2 a colpire gli altri`], ['Aura di Odio', 7, () => 'entro 3 m, chi ferisce lei o lo spiritista subisce danni pari al suo CAR'], ['Attacco Furtivo', 12, (cd, dv, L) => `+${L >= 18 ? 5 : 3}d6 contro il bersaglio odiato`], ['Odio Condiviso', 17, () => 'anche gli alleati: +2 a colpire e +4 danni contro il bersaglio odiato']] },
    Paura: { abil: ['Furtività', 'Intimidire'], buoni: ['riflessi', 'volonta'], talento: 'Furtivo', cap: [['Colpo Orripilante', 1, (cd) => `chi colpisce è scosso 1d4 round (Volontà CD ${cd})`], ['Incrementare Paura', 7, (cd) => `entro 6 m la paura dei nemici peggiora di un grado (Volontà CD ${cd})`], ['Attacco Spaventoso', 12, () => 'chi colpisce può essere spaventato anziché scosso'], ['Riparo per gli Alleati', 17, () => 'gli alleati nell’aura e lo spiritista sono immuni alla paura']] },
    Rabbia: { abil: ['Intimidire', 'Sopravvivenza'], buoni: ['tempra', 'volonta'], talento: 'Attacco Poderoso', forza: true, cap: [['Focalizzato sulla Forza', 1, () => '+2 FOR, −2 DES; i bonus di livello vanno alla FOR e non alla DES'], ['Assalto Poderoso', 1, () => 'schianti di una taglia in più, già nel danno'], ['Aura di Furia', 7, () => 'entro 6 m: +2 a colpire in mischia, −2 CA'], ['Aria Feroce', 12, () => 'una volta al giorno cresce di una taglia e va in ira'], ['Lamento Furioso', 17, (cd) => `una volta al giorno, Lamento della Banshee CD ${cd}`]] },
    Zelo: { abil: ['Acrobazia', 'Sopravvivenza'], buoni: ['riflessi', 'tempra'], cap: [['Seguire Tracce', 1, (cd, dv) => `+${Math.max(1, Math.floor(dv / 2))} a Sopravvivenza per seguire tracce`], ['Combattente Spietato', 1, (cd, dv, L) => `schianti con critico 19–20/×${L >= 11 ? 3 : 2}`], ['Aura di Determinazione', 7, () => 'alleati entro 6 m: +2 di competenza a colpire e TS'], ['Servitore Incrollabile', 12, () => 'resta manifestata anche se lo spiritista è svenuto o dorme'], ['Risoluzione dello Zelo', 17, () => '3 volte al giorno ritira un attacco o un TS fallito']] },
  };
  // [nome, livello, testo(L), usi al giorno(L)]
  const SPIRITISTA = [
    ['Sensi Legati', 2, () => 'usa i sensi dell’apparizione, round al giorno', (L) => L],
    ['Individuazione dei Non Morti', 5, () => 'a volontà'],
    ['Richiamare Apparizione', 6, () => 'azione veloce o immediata: la richiama accanto a sé o nella coscienza', (L) => 1 + Math.floor((L - 6) / 4)],
    ['Calmare Spirito', 7, () => 'come capacità magica', (L) => Math.min(4, 1 + Math.floor(Math.max(0, L - 7) / 4))],
    ['Vedere Invisibilità', 9, () => '10 minuti', () => 1],
    ['Coscienza Fusa', 10, () => 'Sensi Legati sempre attivo; tiene abilità e bonus dell’apparizione anche quando è manifestata'],
    ['Legame Spirituale', 14, () => 'i danni che lo porterebbero sotto 0 PF passano all’apparizione'],
    ['Richiamare Spirito', 16, () => 'come capacità magica', () => 1],
    ['Coscienza Potenziata', 20, () => 'con l’apparizione nella coscienza è immune a influenza mentale e possessione'],
  ];

  window.PF1_OCCULTE = { ELEMENTI, SEMPLICI, COMPOSITE, INFUSIONI, UTILITA, SPIRITI, MEDIUM, TRUCCHI, OCCHIATE, SCUOLE, POTERI, OCCULTISTA, AMPLIFICAZIONI, DISCIPLINE, APPARIZIONE, SCHIANTO, FOCUS, SPIRITISTA, ogni };
})();
