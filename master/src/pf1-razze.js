'use strict';
// Razze di Pathfinder 1ª edizione, prese da Golarion Insider (golarion.altervista.org, pagina "Razze").
// Formato: nome: [gruppo, pagina wiki, modificatori alle caratteristiche, +N a una caratteristica a scelta (0 = no),
//   taglia, velocità base in metri, bonus razziali sempre attivi [bersaglio, valore, tratto], tratti razziali].
// I bonus situazionali (es. "+2 contro i giganti") non sono qui: restano nella descrizione dei tratti sul wiki.
(function () {
  const RAZZE = {"Elfo":["Razze Base","Elfo",{"DES":2,"INT":2,"COS":-2},0,"Media","9",[["abil:Percezione",2,"Sensi Acuti"]],["Visione Crepuscolare","Familiarità nelle Armi","Immunità degli Elfi","Magia degli Elfi","Sensi Acuti"]],"Gnomo":["Razze Base","Gnomo",{"COS":2,"CAR":2,"FOR":-2},0,"Piccola","6",[["abil:Percezione",2,"Sensi Acuti"]],["Visione Crepuscolare","Familiarità nelle Armi","Odio","Addestramento Difensivo","Resistenza alle Illusioni","Magia Gnomesca","Sensi Acuti","Ossessione"]],"Halfling":["Razze Base","Halfling",{"DES":2,"CAR":2,"FOR":-2},0,"Piccola","6",[["ts",1,"Fortuna Halfling"],["abil:Acrobazia",2,"Piede Saldo"],["abil:Scalare",2,"Piede Saldo"],["abil:Percezione",2,"Sensi Acuti"]],["Familiarità nelle Armi","Fortuna Halfling","Temerarietà","Piede Saldo","Sensi Acuti"]],"Mezzelfo":["Razze Base","Mezzelfo",{},2,"Media","9",[["abil:Percezione",2,"Sensi Acuti"]],["Visione Crepuscolare","Immunità degli Elfi","Sensi Acuti","Adattabilità","Doti Innate"]],"Mezzorco":["Razze Base","Mezzorco",{},2,"Media","9",[],["Scurovisione","Familiarità nelle Armi","Ferocia degli Orchi","Intimidazione"]],"Nano":["Razze Base","Nano",{"CAR":-2,"COS":2,"SAG":2},0,"Media","6",[],["Lenti e Saldi","Scurovisione","Familiarità nelle Armi","Odio","Addestramento Difensivo","Resistenza","Stabilità","Cupidigia","Esperto Minatore"]],"Umano":["Razze Base","Umano",{},2,"Media","9",[],["Esperti","Talento Bonus"]],"Aasimar":["Razze Peculiari","Razze/Aasimar",{"SAG":2,"CAR":2},0,"Media","9",[["abil:Diplomazia",2,"Abile"],["abil:Percezione",2,"Abile"]],["Scurovisione","Resistenza Celestiali","Capacità Magiche","Abile"]],"Coboldo":["Razze Peculiari","Razze/Coboldo",{"DES":2,"FOR":-4,"COS":-2},0,"Piccola","9",[],["Scurovisione","Debolezza","Armatura","Astuto"]],"Dhampir":["Razze Peculiari","Razze/Dhampir",{"DES":2,"CAR":2,"COS":-2},0,"Media","9",[],["Sensi:","Affinità all'Energia Negativa:","Sensibilità alla Luce:","Resistenza al Risucchio di Livelli (Str):","Resistenza dei Non Morti:","Capacità Magiche:","Manipolatore:"]],"Drow":["Razze Peculiari","Razze/Drow",{"DES":2,"CAR":2,"COS":-2},0,"Media","9",[["abil:Percezione",2,"Sensi Acuti"]],["Scurovisione","Familiarità nelle Armi","Uso dei Veleni","Cecità alla Luce","Immunità dei Drow","Resistenza agli Incantesimi","Capacità Magiche","Sensi Acuti"]],"Felinide":["Razze Peculiari","Razze/Felinide",{"DES":2,"SAG":-2,"CAR":2},0,"Media","9",[["abil:Furtività",2,"Cacciatore Naturale:"],["abil:Percezione",2,"Cacciatore Naturale:"],["abil:Sopravvivenza",2,"Cacciatore Naturale:"]],["Visione Crepuscolare:","Fortuna Felina (Str):","Scattante (Str):","Cacciatore Naturale:"]],"Ghermito":["Razze Peculiari","Razze/Ghermito",{"DES":2,"CAR":2,"SAG":-2},0,"Media","9",[],["Scurovisione","Visione Crepuscolare","Fondersi con le Ombre","Resistenze Ombrose","Capacità Magiche","Abile"]],"Goblin":["Razze Peculiari","Razze/Goblin",{"CAR":-2,"DES":4,"FOR":-2},0,"Piccola","9",[["abil:Cavalcare",4,"Esperto"],["abil:Furtività",4,"Esperto"]],["Veloce","Scurovisione","Esperto"]],"Hobgoblin":["Razze Peculiari","Razze/Hobgoblin",{"DES":2,"COS":2},0,"Media","9",[["abil:Furtività",4,"Furtivo"]],["Scurovisione","Furtivo"]],"Ifrit":["Razze Peculiari","Razze/Ifrit",{"DES":2,"CAR":2,"SAG":-2},0,"Media","9",[],["Scurovisione","Resistenza all'Energia","Affinità col Fuoco","Capacità Magiche"]],"Ondine":["Razze Peculiari","Razze/Ondine",{"DES":2,"FOR":-2,"SAG":2},0,"Media","9",[],["Scurovisione","Resistenza all'Energia","Affinità all'Acqua","Capacità Magiche"]],"Orco":["Razze Peculiari","Razze/Orco",{"FOR":4,"INT":-2,"SAG":-2,"CAR":-2},0,"Media","9",[],["Scurovisione","Familiarità nelle Armi","Ferocia","Sensibilità alla Luce"]],"Oreade":["Razze Peculiari","Razze/Oreade",{"FOR":2,"SAG":2,"CAR":-2},0,"Media","6",[],["Scurovisione","Resistenza all'Energia","Affinità con la Terra:","Capacità Magiche"]],"Rattoide":["Razze Peculiari","Razze/Rattoide",{"DES":2,"INT":2,"FOR":-2},0,"Piccola","6",[],["Scurovisione","Sciamare","Armeggiatore","Empatia con i Roditori"]],"Silfide":["Razze Peculiari","Razze/Silfide",{"DES":2,"INT":2,"COS":-2},0,"Media","9",[],["Scurovisione","Resistenza all'Energia","Affinità all'Aria","Capacità Magiche"]],"Tengu":["Razze Peculiari","Razze/Tengu",{"DES":2,"SAG":2,"COS":-2},0,"Media","9",[["abil:Furtività",2,"Furtivo"],["abil:Percezione",2,"Furtivo"]],["Visione Crepuscolare","Arma Naturale","Spadaccino","Furtivo","Linguista Dotato"]],"Tiefling":["Razze Peculiari","Razze/Tiefling",{"DES":2,"INT":2,"CAR":-2},0,"Media","9",[["abil:Furtività",2,"Abile"],["abil:Raggirare",2,"Abile"]],["Scurovisione","Resistenze Immonde","Capacità Magiche","Stregoneria Immonda","Abile"]],"Changeling":["Razze Insolite","Razze/Changeling",{"SAG":2,"CAR":2,"COS":-2},0,"Media","9",[],["Scurovisione","Artigli","Armatura Naturale","Tratto Razziale delle Megere","Changeling Imponente","Polmoni Marini","Vedova Verde"]],"Drow Nobile":["Razze Insolite","Razze/Drow_Nobile",{"DES":4,"INT":2,"SAG":2,"CAR":2,"COS":-2},0,"Media","9",[["abil:Percezione",2,"Sensi Acuti"]],["Scurovisione","Familiarità nelle Armi","Uso dei Veleni","Cecità alla Luce","Immunità dei Drow","Resistenza agli Incantesimi","Capacità Magiche","Sensi Acuti"]],"Duergar":["Razze Insolite","Razze/Duergar",{"CAR":-4,"COS":2,"SAG":2},0,"Media","6",[],["Lenti e Saldi","Scurovisione Superiore","Sensibilità alla Luce","Immunità dei Duergar","Stabilità","Capacità Magiche"]],"Grippli":["Razze Insolite","Razze/Grippli",{"DES":2,"SAG":2,"FOR":-2},0,"Piccola","9",[],["Andatura nelle Paludi (Str)","Scurovisione","Familiarità nelle Armi","Mimetismo"]],"Kitsune":["Razze Insolite","Razze/Kitsune",{"DES":2,"CAR":2,"FOR":-2},0,"Media","9",[["abil:Acrobazia",2,"Flessuoso (Str)"]],["Visione Crepuscolare (Str)","Armi Naturali (Str)","Cambiare Forma (Sop)","Magia dei Kitsune (Str/Mag)","Flessuoso (Str)"]],"Marinide":["Razze Insolite","Razze/Marinide",{"COS":2,"CAR":2,"DES":2},0,"Media","1.5",[],["Visione Crepuscolare","Armatura Naturale","Anfibio","Senza Gambe"]],"Nagaji":["Razze Insolite","Razze/Nagaji",{"FOR":2,"CAR":2,"INT":-2},0,"Media","9",[],["Visione Crepuscolare","Scaglie Corazzate (Str)","Percepire Serpentino (Str)","Resistente (Str)"]],"Samsaran":["Razze Insolite","Razze/Samsaran",{"INT":2,"SAG":2,"COS":-2},0,"Media","9",[],["Visione Crepuscolare","Magia dei Samsaran","Frammenti del Passato (Str)","Legame Vitale (Str)"]],"Strix":["Razze Insolite","Razze/Strix",{"DES":2,"CAR":-2},0,"Media","9",[],["Visione Crepuscolare","Scurovisione","Odio","Sospettoso","Notturno"]],"Suli":["Razze Insolite","Razze/Suli",{"FOR":2,"INT":-2,"CAR":2},0,"Media","9",[["abil:Diplomazia",2,"Negoziatore"],["abil:Intuizione",2,"Negoziatore"]],["Scurovisione","Visione Crepuscolare","Assalto Elementale (Sop)","Resistenza all'Energia","Negoziatore"]],"Svirfneblin":["Razze Insolite","Razze/Svirfneblin",{"CAR":-4,"DES":2,"FOR":-2,"SAG":2},0,"Piccola","6",[["ts",2,"Fortunato"]],["Sensi","Odio","Allenamento Difensivo","Fortunato","Resistenza agli Incantesimi","Magia Svirfneblin","Abile","Esperto Minatore"]],"Uomini Pesce":["Razze Insolite","Razze/Uomini_Pesce",{"COS":2,"CAR":2,"SAG":-2},0,"Media","9",[],["Anfibio","Dipendenza dall'Acqua","Resistenza agli Ammaliamenti"]],"Vanara":["Razze Insolite","Razze/Vanara",{"DES":2,"SAG":2,"CAR":-2},0,"Media","9",[["abil:Acrobazia",2,"Agilità:"],["abil:Furtività",2,"Agilità:"]],["Visione Crepuscolare","Agilità:","Coda Prensile:"]],"Vishkanya":["Razze Insolite","Razze/Vishkanya",{"DES":2,"CAR":2,"SAG":-2},0,"Media","9",[["abil:Artista della Fuga",2,"Flessuoso:"],["abil:Furtività",2,"Flessuoso:"],["abil:Percezione",2,"Sensi Acuti:"]],["Visione Crepuscolare","Familiarità nelle Armi","Tossico:","Resistenza al Veleno:","Uso dei Veleni:","Flessuoso:","Sensi Acuti:"]],"Wayang":["Razze Insolite","Razze/Wayang",{"DES":2,"INT":2,"SAG":-2},0,"Piccola","6",[["abil:Furtività",2,"Appostato (Str)"],["abil:Percezione",2,"Appostato (Str)"]],["Luce e Oscurità (Sop)","Magia delle Ombre (Str/Mag)","Resistenza alle Ombre (Str)","Appostato (Str)"]],"Androide":["Altre Razze","Razze/Androide",{"DES":2,"INT":2,"CAR":-2},0,"Media","9",[["abil:Percezione",2,"Sensi Eccezionali"]],["Privo di Emozioni","Impulso dei Naniti","Sensi Eccezionali"]],"Astomoi":["Altre Razze","Razze/Astomoi",{"COS":-2,"INT":2,"SAG":2},0,"Media","9",[],["Fiuto","Sensi Telepatici","Respirazione Delicata","Senza Labbra"]],"Caligni":["Altre Razze","Razze/Caligni",{"COS":2,"DES":2,"INT":-2},0,"Media","9",[],["Sensibilità alla Luce","Vedere al Buio"]],"Centauro":["Altre Razze","Razze/Centauro",{"FOR":4,"DES":2,"COS":2,"SAG":2},0,"Grande","15",[],["Armatura Naturale (Str)","Quadrupede (Str)","Scurovisione"]],"Drider":["Altre Razze","Razze/Drider",{"FOR":2,"DES":2,"COS":4,"SAG":2},0,"Grande","12",[["abil:Scalare",8,"Velocità"]],["Scurovisione","Resistenza agli Incantesimi","Armatura Naturale (Str)","Octopede (Str)"]],"Gargoyle":["Altre Razze","Razze/Gargoyle",{"FOR":2,"COS":4,"INT":-2,"SAG":-2,"CAR":-2},0,"Media","9",[],["Armatura Naturale (Str)","Armi Naturali (Str)","Immobilità (Str)","Riduzione del Danno","Scurovisione"]],"Gathlain":["Altre Razze","Razze/Gathlain",{"CAR":2,"DES":2,"COS":-2},0,"Piccola","9",[],["Visione Crepuscolare","Armatura Naturale (Str)","Capacità Magiche"]],"Ghoran":["Altre Razze","Razze/Ghoran",{"CAR":2,"COS":2,"INT":-2},0,"Media","9",[],["Armatura Naturale (Str)","Squisito","Dipendente dalla Luce","Ricordi della Vita Passata","Magia Naturale","Inseminazione Ghorus"]],"Gnoll":["Altre Razze","Razze/Gnoll",{"FOR":2,"COS":2},0,"Media","9",[],["Armatura Naturale (Str)","Scurovisione"]],"Goblin Scimmia":["Altre Razze","Razze/Goblin_Scimmia",{"CAR":-2,"DES":4,"SAG":-2},0,"Piccola","6",[["abil:Acrobazia",2,"Acrobatico"],["abil:Furtività",2,"Acrobatico"]],["Lenta","Scalatore Naturale","Visione Crepuscolare","Acrobatico","Temerarietà","Coda Prensile"]],"Ibrido Abitatore del Profondo":["Altre Razze","Razze/Ibrido_Abitatore_del_Profondo",{"COS":2,"DES":-2,"SAG":2},0,"Media","6",[["abil:Nuotare",8,"Affinità con l'Acqua (Str)"]],["Lentezza","Visione Crepuscolare","Armatura Naturale","Affinità con l'Acqua (Str)","Cambiamento Finale (Sop)","Richiamo del Mare (Str)"]],"Kasatha":["Altre Razze","Razze/Kasatha",{"DES":2,"SAG":2},0,"Media","9",[],["Addestramento Difensivo (Str)","Andatura nel Deserto (Str)","Corridore del Deserto (Str)","Molte Braccia (Str)","Predatore","Saltatore (Str)"]],"Lucertoloide":["Altre Razze","Razze/Lucertoloide",{"FOR":2,"COS":2},0,"Media","9",[["abil:Nuotare",8,"Velocità"]],["Scaglie Corazzate (Str)","Armi Naturali (Str)"]],"Munavri":["Altre Razze","Razze/Munavri",{"CAR":2,"COS":2,"DES":4,"FOR":-2,"INT":2,"SAG":2},0,"Media","9",[],["Scurovisione","Resistenza agli Incantesimi","Cecità alla Luce","Telepatia","Lettura Avanzata"]],"Naiade":["Altre Razze","Razze/Naiade",{"CAR":2,"DES":2,"FOR":-2},0,"Media","9",[],["Ispirazione (Sop)","Legame con l'Acqua (Sop)","Natura del Folletto","Sensi"]],"Ogre":["Altre Razze","Razze/Ogre",{"FOR":4,"COS":2,"INT":-2,"CAR":-2},0,"Grande","9",[],["Sensi","Portata","Armatura Naturale (Str)"]],"Orang-Pendak":["Altre Razze","Razze/Orang-Pendak",{"FOR":2,"INT":-2,"SAG":2},0,"Piccola","9",[],["Visione Crepuscolare","A Piedi","Camminatore delle Foreste","Empatia Scimmiesca","Smembrare"]],"Rougarou":["Altre Razze","Razze/Rougarou",{"FOR":2,"SAG":2,"INT":-2},0,"Media","9",[],["Visione Crepuscolare","Fiuto","Attacchi Naturali","Cambiare Forma (Sop)"]],"Trox":["Altre Razze","Razze/Trox",{"FOR":6,"INT":-2,"SAG":-2,"CAR":-2},0,"Grande","9",[],["Appendici Afferranti (Str)","Frenesia (Str)","Scurovisione"]],"Vivarano":["Altre Razze","Razze/Vivarano",{"DES":2,"INT":-2,"SAG":2},0,"Media","9",[],["Coda Sferzante (Str)","Sensi"]],"Wyrwood":["Altre Razze","Razze/Wyrwood",{"DES":2,"INT":2,"CAR":-2},0,"Piccola","9",[],["Sensi"]],"Yaddithian":["Altre Razze","Razze/Yaddithian",{"COS":2,"INT":2,"SAG":-2},0,"Media","6",[["abil:Sapienza Magica",2,"Mente Cosmica (Str)"]],["Sensi","Capacità Difensive","Artigli","Rugoso","Longevo (Str)","Mente Cosmica (Str)"]],"Yenaldooshi":["Altre Razze","Razze/Yenaldooshi",{"SAG":2,"INT":-2},0,"Media","9",[],["Visione Crepuscolare","Cambiare Forma","Affinità Animale","Capacità Magiche"]]};

  // Tratti razziali alternativi (sezione "Tratti Razziali Alternativi" delle pagine del wiki).
  // Formato: [nome, tratti sostituiti, bonus razziali sempre attivi [bersaglio, valore], nuova velocità base (o '')].
  // Se l'elenco dei sostituiti è vuoto il wiki non lo indica in modo standard: va letto nella descrizione.
  const E = 'Familiarità nelle Armi', ME = 'Magia degli Elfi', IE = 'Immunità degli Elfi', SA = 'Sensi Acuti',
    VC = 'Visione Crepuscolare', AD = 'Addestramento Difensivo', PS = 'Piede Saldo', FO = 'Ferocia degli Orchi',
    IN = 'Intimidazione', EM = 'Esperto Minatore', CM = 'Capacità Magiche', RE = "Resistenza all'Energia", TB = 'Talento Bonus';
  const DROW = [['Cospiratore Ambizioso', [SA]], ['Infiltrato in Superficie', ['Scurovisione', 'Cecità alla Luce']],
    ['Patto Blasfemo', [SA, 'Uso dei Veleni']], ['Predatore delle Lande Tenebrose', [CM]], ['Rancore Ancestrale', ['Uso dei Veleni']],
    ['Seduttore', ['Immunità dei Drow']]];
  // Razze aggiunte dal master (non prese dal wiki): stessi campi delle altre, con le descrizioni dei tratti scritte qui
  RAZZE['Umano Azlanti'] = ['Razze del Master', '', { FOR: 4, DES: 2, COS: 4, INT: 2, SAG: 4, CAR: 2 }, 0, 'Media', '9',
    [['abil:Diplomazia', 4, 'Esperti'], ['abil:Linguistica', 2, 'Linguista Dotato']],
    ["Visione Crepuscolare Avanzata","Scurovisione","Esperti","Talento Bonus","Familiarità nelle Armi","Competenza nelle Armi","Linguista Dotato","Longevità"]];
  RAZZE['Sangue di Ashardalon'] = ['Razze del Master', '', { FOR: 6, DES: 2, COS: 4, SAG: 2, CAR: 4 }, 0, 'Media', '12',
    [['ca', 1, 'Scaglie Robuste', 'armatura naturale']],
    ["Volare","Visione Crepuscolare Avanzata","Scurovisione","Scaglie Robuste","Resistenza Elementale","Talento Bonus","Familiarità nelle Armi","Memoria Draconica","Soffio di Ashardalon","Longevità"]];
  RAZZE['Celestiale'] = ['Razze del Master', '', { FOR: 2, DES: 2, COS: 4, SAG: 4, CAR: 6 }, 0, 'Media', '9', [],
    ["Volare","Visione Crepuscolare Avanzata","Scurovisione","Resistenza","Talento Bonus","Resistenza alla Corruzione","Amante dell'Arte","Competenza nelle Armi","Manifestare Ali (Str)","Immortalità"]];
  // Ibrido: due razze insieme, bonus e malus si scelgono uno per uno (PF1_IBRIDO, in fondo)
  RAZZE['Ibrido'] = ['Razze del Master', '', {}, 0, 'Media', '9', [], []];
  // Dati in più delle razze del master: resistenze all'energia [tipo, valore, tratto], volo, soffio
  const EXTRA = {
    Celestiale: { arte: true, tipo: 'Esterno (legame con il Piano Materiale)', resistenze: [['fuoco', 15, 'Resistenza']], volo: '15 m (manovrabilità buona)',
      tsCond: [['Resistenza alla Corruzione', 4, 'razziale', 'tutti', 'contro effetti di morte e di necromanzia']] },
    // contaCome: razze a cui corrisponde per i requisiti (talenti, ecc.)
    'Umano Azlanti': { contaCome: ['Umano'] },
    // Resistenze all'energia delle razze (Golarion Insider, pagine Razze/…): spariscono se il tratto è sostituito da un alternativo
    Silfide: { resistenze: [['elettricita', 5, "Resistenza all'Energia"]] },
    Ifrit: { resistenze: [['fuoco', 5, "Resistenza all'Energia"]] },
    Ondine: { resistenze: [['freddo', 5, "Resistenza all'Energia"]] },
    Oreade: { resistenze: [['acido', 5, "Resistenza all'Energia"]] },
    Suli: { resistenze: [['acido', 5, "Resistenza all'Energia"], ['elettricita', 5, "Resistenza all'Energia"], ['freddo', 5, "Resistenza all'Energia"], ['fuoco', 5, "Resistenza all'Energia"]] },
    Aasimar: { resistenze: [['acido', 5, 'Resistenza Celestiali'], ['elettricita', 5, 'Resistenza Celestiali'], ['freddo', 5, 'Resistenza Celestiali']] },
    Tiefling: { resistenze: [['elettricita', 5, 'Resistenze Immonde'], ['freddo', 5, 'Resistenze Immonde'], ['fuoco', 5, 'Resistenze Immonde']] },
    Ghermito: { resistenze: [['elettricita', 5, 'Resistenze Ombrose'], ['freddo', 5, 'Resistenze Ombrose']] },
    Yaddithian: { resistenze: [['freddo', 5, 'Capacità Difensive']] },
    'Sangue di Ashardalon': { resistenze: [['elettricita', 10, 'Resistenza Elementale']], volo: '9 m (manovrabilità media)', soffio: 'ashardalon' } };
  const TESTI = { Celestiale: [["Tipo","Esterno, con legame con il Piano Materiale."],["Volare","Le ali permettono di volare a 15 metri con manovrabilità buona."],["Visione Crepuscolare Avanzata","I Celestiali vedono due volte più lontano di un umano in condizioni di luce scarsa."],["Scurovisione","I Celestiali vedono al buio fino a 18 metri."],["Resistenza","Resistenza 15 al fuoco."],["Talento Bonus","I Celestiali hanno un talento addizionale al 1° livello."],["Resistenza alla Corruzione","Innata resistenza contro tutti gli effetti di morte e di necromanzia: +4 contro tutti questi effetti."],["Amante dell'Arte","Innato senso della melodia nella musica e nelle parole: bonus +4 alle prove che riguardano la poesia e il canto; si può scegliere anche uno strumento musicale a cui applicare questo beneficio."],["Competenza nelle Armi","Competenti in tutte le armi esotiche che hanno «Celestiale» o «Angelico» come specifica aggiuntiva."],["Manifestare Ali (Str)","Come azione standard manifestano o nascondono le ali angeliche, senza limiti; manifestarle o nasconderle richiede un intero minuto e le ali non devono essere occluse da armature o altro."],["Immortalità","I Celestiali non invecchiano e dimostrano sempre l'età di un giovane uomo."]], 'Sangue di Ashardalon': [["Volare","Le ali permettono di volare a 9 metri con manovrabilità media."],["Visione Crepuscolare Avanzata","I Sangue di Drago vedono due volte più lontano di un umano in condizioni di luce scarsa."],["Scurovisione","I Sangue di Drago vedono al buio fino a 36 metri."],["Scaglie Robuste","Armatura naturale +1."],["Resistenza Elementale","Il Sangue di Ashardalon (versione Druxxaron) ottiene resistenza 10 all'elettricità."],["Talento Bonus","I Sangue di Drago hanno un talento addizionale al 1° livello."],["Familiarità nelle Armi","Competenza nell'arma esotica Spadone Draconico."],["Memoria Draconica","Memorie ancestrali sui draghi: bonus sacro +8 alle prove di Conoscenze (arcane) su tutti gli argomenti riguardanti i draghi."],["Soffio di Ashardalon","Due tipi di soffio. Nube Sacra: nube che si estende da sé per 9 metri e infligge 1d8 danni sacri ogni 2 livelli. Soffio Elettrico: fulmine in linea di 36 metri che infligge 1d6 danni per livello. Tiro salvezza su Riflessi con CD 10 + metà dei livelli di Sangue di Ashardalon + bonus di Costituzione."],["Longevità","I Sangue di Drago vivono fino a 1500 anni e non perdono caratteristiche fisiche con l'invecchiamento."]], 'Umano Azlanti': [["Visione Crepuscolare Avanzata","Gli Umani Azlanti vedono quattro volte più lontano di un umano in condizioni di luce scarsa."],["Scurovisione","Gli Umani Azlanti vedono al buio fino a 18 metri."],["Esperti","Ottengono 1 grado di abilità aggiuntivo al 1° livello e 1 grado aggiuntivo ogni volta che avanzano di livello. Inoltre la conoscenza degli errori passati dà loro bonus +4 alle prove di Diplomazia."],["Talento Bonus","Scelgono due talenti addizionali al 1° livello."],["Familiarità nelle Armi","Sono competenti in due armi a loro scelta."],["Competenza nelle Armi","Sono competenti in tutte le armi che hanno «Azlanti» nel nome."],["Linguista Dotato","Bonus razziale +2 alle prove di Linguistica; ottengono 2 linguaggi ogni volta che prendono un grado in Linguistica anziché 1. Linguistica è sempre di classe."],["Longevità","Gli Umani Azlanti hanno una vita lunghissima, arrivando in rari casi a 1300 anni."]] };
  const ALTERNATIVI = {
    Elfo: [['Arti Lunghi', [E], [], '10.5'], ['Cacciatore Silenzioso', [ME]], ['Corridore del Deserto', [ME]], ['Custode di Segreti', [ME]],
      ['Esile', [IE]], ['Figlio della Piaga', [IE]], ['Focus Arcano', [E]], ['Inquietante', [ME]], ['Intagliatore di Legno', [ME]],
      ['Inviato', [ME]], ["Luce Contro l'Oscurità", [ME]], ['Perfezione', [IE]], ['Pièsvelto', [E, SA]], ['Portatore di Luce', [IE, ME]],
      ['Rancore Eterno', [ME]], ['Resistenza Elementale', [IE]], ['Scurovisione', [VC]], ['Spirito delle Acque', [E, ME]], ['Voce dei Sogni', [IE]]],
    Gnomo: [['Accademico', ['Ossessione']], ['Acchiappa Fate', [AD, 'Odio', SA]], ['Attitudine per i Veleni', ['Ossessione', 'Resistenza alle Illusioni']],
      ['Dono dei Linguaggi', [AD, 'Odio']], ['Esploratore', ['Odio', 'Ossessione']], ['Guardiano della Natura', [AD, 'Odio']],
      ['Indagatore', [SA, 'Ossessione'], [['abil:Artista della Fuga', 2], ['abil:Disattivare Congegni', 2]]], ['Legato alla Terra', [AD, 'Odio']],
      ['Linguista Magico', ['Magia Gnomesca', 'Resistenza alle Illusioni']], ['Magia Esiziale', ['Magia Gnomesca']], ['Maestro Armeggiatore', [AD, 'Odio']],
      ["Nemico d'Ombra", [AD, 'Odio']], ['Persecutore', [AD, 'Odio', 'Ossessione']], ['Piromane', ['Magia Gnomesca', 'Resistenza alle Illusioni']],
      ['Schivare Ombre', [AD, 'Resistenza alle Illusioni']], ['Scurovisione', [SA, VC]], ['Speranza Eterna', [AD, 'Odio']]],
    Halfling: [["All'Erta", [SA]], ['Bambola Inquietante', [SA, PS]], ['Benedetto', ['Temerarietà']], ['Cavallerizzo', [PS]], ['Colpo Basso', [SA]],
      ['Cupidigia', [SA]], ['Fortuna Adattabile', ['Fortuna Halfling']], ['Fra i Piedi', ['Fortuna Halfling']], ['Fromboliere', [PS]],
      ['Giungla Profonda', [PS, E]], ['Incoercibile', ['Temerarietà']], ['Ingegnoso', [PS, E]], ['Ladresco', [PS]],
      ['Lesto di Piedi', [PS, 'Velocità Lenta'], [], '9'], ['Ossequioso', [PS, SA]], ['Poliglotta', ['Linguaggi', SA]], ['Praticone', [PS, 'Temerarietà']],
      ['Vagabondo', ['Temerarietà', 'Fortuna Halfling']], ["Veloce come un'Ombra", [PS]], ['Vigliacco', ['Fortuna Halfling', 'Temerarietà']]],
    Mezzelfo: [['Addestramento Arcano', ['Doti Innate']], ['Armi Ancestrali', ['Adattabilità']],
      ['Diffidente', [SA], [['abil:Intuizione', 1], ['abil:Raggirare', 1]]], ['Disarmonico', [SA, VC]], ['Figlio delle Acque', ['Adattabilità', 'Doti Innate']],
      ['Figlio delle Stelle', ['Adattabilità']], ['Incantatore Poliedrico', ['Doti Innate']], ['Integrato', ['Adattabilità']],
      ['Magia Drow', ['Adattabilità', 'Doti Innate']], ['Mente Duplice', ['Adattabilità']], ['Orecchie Tonde', [SA, VC]], ['Sangue Drow', [VC]],
      ['Socievole', ['Adattabilità']], ['Sognatore', [IE]]],
    Mezzorco: [['Abile', ['Scurovisione']], ['Apprendista dello Sciamano', [IN]], ['Avvezzo alla Brutalità', [FO]],
      ['Bestiale', [FO], [['abil:Percezione', 2]]], ['Combattente con le Catene', [E]], ['Cresciuto in Città', [E]], ['Mentalità Mostruosa', [FO, IN]],
      ['Poiettare Negatività', [E, FO]], ['Resistente alle Malattie', [FO, IN]], ['Scalatore Roccioso', [IN], [['abil:Acrobazia', 1], ['abil:Scalare', 1]]],
      ['Scurovisione Acuta', [FO]], ['Signore delle Bestie', [FO], [['abil:Addestrare Animali', 2]]], ['Spaccaporte', [FO]], ['Spazzino', [IN]],
      ['Spettro di Caverna', [IN]], ['Stoico', [FO, IN]], ['Tatuaggio Sacro', [FO]], ['Tolleranza al Dolore', [FO, IN]],
      ['Viandante della Foresta', ['Scurovisione'], [['abil:Scalare', 2]]], ['Vedere nella Caligine', ['Scurovisione']], ['Zannuto', [FO]]],
    Nano: [['Antiche Inimicizie', ['Odio']], ['Artigiano', ['Cupidigia']], ['Avaro', [EM, 'Stabilità']], ['Barba di Sale', [AD, EM, 'Odio']],
      ['Cacciatore di Giganti', ['Odio']], ['Camminatore della Roccia', [EM]], ['Cantore della Pietra', [EM]], ['Cocciuto', ['Resistenza']],
      ['Custode della Sapienza', ['Cupidigia']], ['Esperto di Sopravvivenza in Superficie', ['Scurovisione']], ['Flagellato dai Dragoni', [AD, EM, 'Odio']],
      ['Guardiani dei Tumuli', [AD, 'Odio']], ['Guerriero delle Profondità', [AD]], ['Implacabile', ['Stabilità']], ['Minieravisione', ['Scurovisione']],
      ['Montanaro', ['Stabilità']], ['Percepire Aberrazioni', [EM]], ['Resistente alla Magia', ['Resistenza']], ['Sangue Viscoso', ['Resistenza']],
      ['Sentinella del Cielo', [AD, EM, 'Odio']], ['Studioso dei Tumuli', [EM]], ['Vigoroso', ['Resistenza']], ['Xenofobo', ['Linguaggi']]],
    Umano: [['Cuore Assolato', ['Esperti']], ['Cuore Campagnolo', ['Abile']], ['Cuore Cittadino', ['Esperti']], ['Cuore Innevato', ['Esperti']],
      ['Cuore Marino', ['Esperti']], ['Cuore Montanaro', ['Esperti']], ['Cuore Proletario', ['Esperti']], ['Cuore Selvaggio', ['Esperti']],
      ['Devozione', [TB]], ['Difesa Parapsichica', [TB]], ['Discendenza Acquatica', ['Esperti']], ['Discendenza dei Giganti', ['Esperti']],
      ['Discendenza dei Rettili', []], ['Doppia Dote', ['Esperti', TB]], ['Eroico', [TB]], ["Lingua d'Argento", ['Esperti']], ['Origine Adottiva', [TB]],
      ['Razionalizzare', [TB]], ['Retaggio Misto', [TB]], ['Scopritore di Talenti', [TB], [['abil:Intuizione', 2]]], ['Studio Focalizzato', [TB]]],
    Aasimar: [['Aureola', ['Scurovisione']], ['Crociato Celestiale', ['Abile', 'Resistenza Celestiali']], ["Discendente dell'Umanità", ['Linguaggio Celestiale']],
      ['Figlio del Paradiso', ['Abile', CM]], ['Incorruttibile', [CM]], ['Oratore Primevo', ['Abile']], ['Resistenza Eccelsa', ['Resistenza Celestiali']],
      ['Scintilla Immortale', ['Abile', CM]], ['Spirito Immortale', ['Resistenza Celestiali']]],
    Coboldo: [['Ali Plananti', ['Astuto']], ['Giullare', ['Astuto']], ['Legame Bestiale', ['Astuto']], ['Scaglie di Drago', ['Armatura']]],
    Dhampir: [['Diurno', [CM]], ['Empatia Vampirica', ['Manipolatore']], ['Zanne', [CM]]],
    Drow: DROW,
    'Drow Nobile': DROW,
    Felinide: [['Artigli Felini', ['Cacciatore Naturale']], ['Cascatore Agile', ['Scattante']], ['Curiosità', ['Cacciatore Naturale']],
      ['Felino Astuto', ['Cacciatore Naturale']], ['Fiuto', [VC]], ['Scalatore', ['Scattante']]],
    Ghermito: [['Emissario', ['Fondersi con le Ombre']], ['Giramondo', ['Abile']], ['Magia delle Ombra', ['Abile']], ['Sottile Manipolatore', [CM]],
      ['Tenebra Brillante', [CM]]],
    Goblin: [['Cavernicolo Strisciante', ['Veloce'], [['abil:Scalare', 8]], '6'], ['Corridore Arboreo', ['Esperto'], [['abil:Acrobazia', 4], ['abil:Scalare', 4]]],
      [E, ['Esperto']], ['Mangiatutto', ['Esperto']], ['Orecchie Sproporzionate', ['Esperto']], ['Spazzino Urbano', ['Esperto']],
      ['Testa Dura, Denti Grossi', ['Esperto']]],
    Hobgoblin: [['Cacciatore di Incantatori', ['Furtivo']], ['Cacciatore di Schiavi', ['Furtivo']], ['Capofossa', ['Furtivo']], ['Gambestorte', []],
      ['Inadatto', ['Furtivo'], [['abil:Diplomazia', 1], ['abil:Raggirare', 1]]], ['Ingegnere', ['Furtivo']], ['Sfregiato', ['Scurovisione']],
      ['Spaventoso', ['Furtivo'], [['abil:Intimidire', 4]]], ['Temprato dalla Battaglia', ['Furtivo']]],
    Ifrit: [['Appicca Roghi', ['Affinità col Fuoco']], ['Cuore Avvampante', [RE]], ['Fuoco nel Sangue', ['Affinità col Fuoco']],
      ['Intuito del Fuoco', ['Affinità col Fuoco']], ['Ipnotico', ['Affinità col Fuoco']], ['Magia degli Efreeti', [CM]],
      ['Miraggio del Deserto', ['Affinità col Fuoco']], ['Temprato dalla Forgia', [CM]]],
    Ondine: [['Anfibio', [CM]], ['Camaleonte Ambientale', [RE]], ['Carnagione Camaleontica', [RE]], ['Fascinazione della Nereide', [CM]],
      ['Percezione Acquatica', [RE]], ['Soffio Acido', [CM]], ['Soffio di Melma', [CM]], ['Visione di Profondità', ['Scurovisione']],
      ['Vitalità Idratata', ["Affinità all'Acqua"]]],
    Orco: [['Corridore Diurno', ['Sensibilità alla Luce']], ['Ferino', [E, 'Linguaggi Automatici']], ['Fiutatore', [E, 'Ferocia']], ['Squallido', ['Ferocia']]],
    Oreade: [['Crescita Ferrosa', [CM]], ['Forma Cristallina', ['Affinità con la Terra']], ['Intuito della Terra', ['Affinità con la Terra']],
      ['Nato dalla Montagna', [CM]], ['Pelle di Granito', [RE]], ['Pietra nel Sangue', ['Affinità con la Terra']], ['Suolo Fertile', ['Affinità con la Terra']],
      ['Terra Insidiosa', [CM]]],
    Rattoide: [['Agguatista', ['Armeggiatore']], ['Fiuto', ['Armeggiatore']], ['Furia Intrappolata', ['Sciamare']], ['Innaturale', ['Empatia con i Roditori']]],
    Silfide: [['Acume Meteorologico', [CM]], ['Baciato dalla Brezza', ["Affinità all'Aria"]], ['Come il Vento', [RE]], ["Intuito dell'Aria", ["Affinità all'Aria"]],
      ['Oratore del Cielo', [CM]], ['Resistenza Tonante', [RE]], ['Tempesta nel Sangue', ["Affinità all'Aria"]],
      ['Vento Sussurrante', [CM], [['abil:Furtività', 4]]]],
    Tengu: [['Addestramento nelle Armi Esotiche', ['Spadaccino']], ['Attacco con gli Artigli', ['Spadaccino']], ['Percepire Carcasse', ['Linguista Dotato']],
      ['Planare', ['Linguista Dotato']]],
    Tiefling: [['Ali Vestigiali', ['Abile'], [['abil:Volare', 4]]], ['Bugiardo Accattivante', ['Abile']], ['Coda Prensile', ['Stregoneria Immonda']],
      ['Fauci o Artigli', [CM]], ['Immondo Scattante', ['Abile']], ['Pelle Squamosa', ['Resistenze Immonde']],
      ["Veggente dell'Anima", [CM, 'Stregoneria Immonda']]],
    Changeling: [["Figlia dell'Oceano", ['Polmoni Marini']], ['Figlia della Nebbia', ['Changeling Imponente']], ['Oggetto del Desiderio', ['Vedova Verde']]],
    Duergar: [['Inimicizia di Sangue', ['Capacità Magica Invisibilità']], ['Magia delle Profondità', [CM]], ['Tratto dei Nani', []], ['Vista Diurna', []]],
    Grippli: [['Pelle Tossica (Str)', ['Andatura nelle Paludi', 'Mimetismo']], ['Veleno di Grippli', []], ['Planatore', ['Andatura nelle Paludi']],
      ['Principesco', ['Andatura nelle Paludi', E], [['abil:Diplomazia', 2], ['abil:Intimidire', 2]]], ['Saltatore', ['Mimetismo']]],
    Kitsune: [['Cambia Forma Rapido (Sop)', ['Magia dei Kitsune']], ['Socievolezza (Str)', ['Flessuoso']]],
    Marinide: [['Cantore dei Mari', [VC]], ['Coda Vigorosa', [], [], '4.5'], ['Scurovisione', [VC]]],
    Nagaji: [['Sguardo Ipnotico (Mag)', ['Percepire Serpentino']]],
    Samsaran: [['Vita Passata Mistica (Sop)', ['Frammenti del Passato']]],
    Strix: [['Ali Tarpate', [], [['abil:Diplomazia', 2], ['abil:Raggirare', 2], ['abil:Scalare', 2]]], ['Duro', ['Sospettoso']], ['Guardia Diurna', ['Notturno']],
      ['Leggiadria', ['Sospettoso']], ['Spaventare', ['Notturno'], [['abil:Intimidire', 2]]]],
    Suli: [['Colpo Energetico (Sop)', []], ['Camminata di Ghiaccio (Freddo)', []], ['Mano di Fuoco (Fuoco)', []], ['Piede di Terra (Acido)', []],
      ['Scudo Folgorante (Elettricità)', []]],
    Svirfneblin: [['Florido', ['Fortunato']], ['Veggente della Pietra', ['Magia Svirfneblin']]],
    'Uomini Pesce': [['Cacciatore di Aboleth', ['Resistenza agli Ammaliamenti']], ["Gente di Fiume", ["Dipendenza dall'Acqua"]], ['Regredito', []]],
    Vanara: [['Mantobianco', ['Coda Prensile']], ['Novizio Arboreo', ['Velocità di Scalare']]],
    Vishkanya: [['Aspetto Discreto', [VC]], ['Sensuale', [SA]]],
    Wayang: [['Figlio della Dissoluzione', ['Magia delle Ombre']]],
  };

  // Effetti dei tratti alternativi che non stanno nel formato compatto qui sopra (dalle descrizioni del wiki):
  // bonus sempre attivi [bersaglio, valore, tipo (predefinito razziale)], talento bonus (nome, o '*' = a scelta del giocatore),
  // abilità che diventano di classe, Esperti come gli umani, metri in più alla velocità base.
  // I bonus solo in certe situazioni (in un ambiente, contro certe creature…) restano nella descrizione.
  const EXTRA_ALT = {
    Elfo: { 'Pièsvelto': { bonus: [['iniz', 2]], talento: 'Correre' }, 'Intagliatore di Legno': { bonus: [['abil:Conoscenze (natura)', 1], ['abil:Sopravvivenza', 1]] } },
    Gnomo: {
      'Dono dei Linguaggi': { bonus: [['abil:Diplomazia', 1], ['abil:Raggirare', 1]] }, Esploratore: { bonus: [['abil:Scalare', 2]] },
      'Maestro Armeggiatore': { bonus: [['abil:Conoscenze (ingegneria)', 1], ['abil:Disattivare Congegni', 1]] },
    },
    Halfling: {
      Cavallerizzo: { bonus: [['abil:Addestrare Animali', 2], ['abil:Cavalcare', 2]] }, Cupidigia: { bonus: [['abil:Valutare', 2]] },
      Ladresco: { bonus: [['abil:Raggirare', 2], ['abil:Rapidità di Mano', 2]], abil: ['Rapidità di Mano'] },
      Poliglotta: { bonus: [['abil:Linguistica', 2]], abil: ['Linguistica'] },
    },
    Mezzelfo: {
      Integrato: { bonus: [['abil:Camuffare', 1], ['abil:Conoscenze (locali)', 1], ['abil:Raggirare', 1]] }, 'Mente Duplice': { bonus: [['volonta', 2]] },
      'Orecchie Tonde': { esperti: true }, 'Armi Ancestrali': { talento: '*' },
    },
    Mezzorco: {
      'Apprendista dello Sciamano': { talento: 'Resistenza Fisica' }, 'Cresciuto in Città': { bonus: [['abil:Conoscenze (locali)', 2]] },
      'Tatuaggio Sacro': { bonus: [['ts', 1, 'fortuna']] },
    },
    Umano: {
      'Discendenza dei Giganti': { bonus: [['bmc', 1, 'senza tipo'], ['dmc', 1, 'senza tipo'], ['abil:Furtività', -2, 'senza tipo']] },
      'Cuore Marino': { bonus: [['abil:Nuotare', 2], ['abil:Professione (marinaio)', 2]], abil: ['Nuotare', 'Professione (marinaio)'] },
      Devozione: { bonus: [['abil:Conoscenze (religioni)', 2]], abil: ['Conoscenze (religioni)'] }, 'Studio Focalizzato': { talento: '*' },
    },
    Coboldo: { Giullare: { bonus: [['abil:Diplomazia', 2]], abil: ['Diplomazia', 'Intrattenere'] }, 'Legame Bestiale': { bonus: [['abil:Addestrare Animali', 2], ['abil:Cavalcare', 2]], abil: ['Addestrare Animali', 'Cavalcare'] } },
    Felinide: { 'Felino Astuto': { bonus: [['abil:Diplomazia', 2], ['abil:Intuizione', 2], ['abil:Raggirare', 2]] } },
    Goblin: { 'Orecchie Sproporzionate': { bonus: [['abil:Percezione', 4]] } },
    Hobgoblin: {
      'Temprato dalla Battaglia': { bonus: [['dmc', 1]] }, Sfregiato: { bonus: [['ca', 1, 'armatura naturale']] },
      Ingegnere: { bonus: [['abil:Artigianato (alchimia)', 2], ['abil:Conoscenze (ingegneria)', 2]] },
    },
    Ifrit: { 'Cuore Avvampante': { bonus: [['iniz', 4]] } },
    Oreade: { 'Pelle di Granito': { bonus: [['ca', 1, 'armatura naturale']] } },
    Silfide: { 'Come il Vento': { velocitaPiu: 1.5 }, 'Resistenza Tonante': { resistenze: [['sonoro', 5]] } },
    Tiefling: { 'Pelle Squamosa': { bonus: [['ca', 1, 'armatura naturale']] } },
    Marinide: { 'Cantore dei Mari': { bonus: [['abil:Intrattenere (Canto)', 2]] } },
    Strix: { Duro: { bonus: [['tempra', 1]] }, Leggiadria: { bonus: [['riflessi', 1]] }, 'Guardia Diurna': { bonus: [['abil:Percezione', 2]], abil: ['Percezione'] } },
  };
  const pulisci = (s) => String(s).replace(/:\s*$/, '').trim();
  const razze = {};
  for (const [nome, [gruppo, pagina, car, scelta, taglia, velocita, bonus, tratti]] of Object.entries(RAZZE)) {
    razze[nome] = {
      nome, gruppo, pagina, car, scelta, taglia, velocita: Number(velocita),
      bonus: bonus.map(([bersaglio, valore, tratto, tipo]) => ({ bersaglio, valore, tipo: tipo || 'razziale', tratto: pulisci(tratto) })),
      ...(EXTRA[nome] || {}),
      tratti: [...new Set(tratti.map(pulisci))],
      testi: TESTI[nome] || null,
      alternativi: (ALTERNATIVI[nome] || []).map(([n, sostituiti = [], bon = [], vel = '']) => {
        const x = (EXTRA_ALT[nome] || {})[n] || {};
        return {
          nome: n, sostituiti,
          bonus: [...bon, ...(x.bonus || [])].map(([bersaglio, valore, tipo]) => ({ bersaglio, valore, tipo: tipo || 'razziale', tratto: n })),
          velocita: vel ? Number(vel) : x.velocitaPiu ? Number(velocita) + x.velocitaPiu : null,
          talento: x.talento || '', abil: x.abil || [], esperti: !!x.esperti, resistenze: x.resistenze || [],
        };
      }),
    };
  }
  window.PF1_RAZZE = razze;

  // ---- Ibrido ----
  // Nella scheda: razza.ibrido = { a, b: le due razze; presi: ['Elfo|car:DES', 'Nano|Stabilità', …]; liberi: { Umano: 'FOR' }; taglia, velocita: da quale razza }
  const chiave = (s) => String(s).replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
  const MALUS = /cecit|lenta$|lentezza|lenti e saldi|sensibilit|debolezza|dipenden|senza gambe|quadrupede|octopede|immobilit|respirazione delicata/i;
  const genitori = (x) => [...new Set([x?.a, x?.b])].filter((k) => k && k !== 'Ibrido' && razze[k]);
  // Voci tra cui scegliere, per una razza: caratteristiche e tratti, con i bonus che danno
  function voci(nome) {
    const r = razze[nome];
    if (!r) return [];
    const tratti = [...new Set([...r.tratti, ...r.bonus.map((b) => b.tratto)])];
    return [...Object.entries(r.car).map(([car, valore]) => ({ k: `${nome}|car:${car}`, car, valore, malus: valore < 0 })),
      ...(r.scelta ? [{ k: `${nome}|car:*`, car: '*', valore: r.scelta, malus: false }] : []),
      ...tratti.map((t) => { const bonus = r.bonus.filter((b) => b.tratto === t); return { k: `${nome}|${t}`, tratto: t, bonus, malus: MALUS.test(chiave(t)) || (bonus.length > 0 && bonus.every((b) => b.valore < 0)) }; })];
  }
  // Doppioni (lo stesso tratto da tutte e due le razze): resta il valore più alto
  const migliori = (l, k, v) => { const m = new Map(); for (const x of l) if (!m.has(k(x)) || v(x) > v(m.get(k(x)))) m.set(k(x), x); return [...m.values()]; };
  // La razza che ne risulta, fatta come tutte le altre
  function componi(x) {
    const due = genitori(x), presi = new Set(x?.presi || []), car = {}, base = razze.Ibrido;
    if (!due.length) return base;
    const scelte = due.map((nome) => ({ nome, r: razze[nome], v: voci(nome).filter((y) => presi.has(y.k)) }));
    for (const { nome, v } of scelte) for (const y of v) { const s = y.car === '*' ? x.liberi?.[nome] : y.car; if (s) car[s] = (car[s] || 0) + y.valore; }
    const tratti = [], visti = new Set();
    for (const y of scelte.flatMap((z) => z.v)) if (y.tratto && !visti.has(chiave(y.tratto))) { visti.add(chiave(y.tratto)); tratti.push(y.tratto); }
    const da = (r, campo, tratto) => !!r[campo] && r.tratti.some((t) => chiave(t) === chiave(tratto)) && presi.has(`${r.nome}|${r.tratti.find((t) => chiave(t) === chiave(tratto))}`);
    const trova = (campo, tratto) => due.map((k) => razze[k]).find((r) => da(r, campo, tratto))?.[campo];
    const resistenze = migliori(scelte.flatMap(({ nome, r }) => (r.resistenze || []).filter((q) => presi.has(`${nome}|${q[2]}`))), (q) => q[0], (q) => q[1]);
    const volo = trova('volo', 'Volare'), soffio = trova('soffio', 'Soffio di Ashardalon'), arte = trova('arte', "Amante dell'Arte");
    return {
      ...base, genitori: due, car: Object.fromEntries(Object.entries(car).filter(([, v]) => v)),
      taglia: razze[due.includes(x.taglia) ? x.taglia : due[0]].taglia, velocita: razze[due.includes(x.velocita) ? x.velocita : due[0]].velocita,
      bonus: migliori(scelte.flatMap((z) => z.v.flatMap((y) => y.bonus || [])), (b) => `${b.bersaglio}|${chiave(b.tratto)}`, (b) => b.valore),
      tratti, ...(resistenze.length ? { resistenze } : {}), ...(volo ? { volo } : {}), ...(soffio ? { soffio } : {}), ...(arte ? { arte } : {}),
      tsCond: migliori(scelte.flatMap(({ nome, r }) => [...((window.PF1_RAZZE_TS || {})[nome] || []), ...(r.tsCond || [])]), (t) => `${chiave(t[0])}|${t[3]}|${t[4]}`, (t) => t[1]),
      contaCome: [...new Set(due.flatMap((k) => [k, ...(razze[k].contaCome || [])]))],
      // Tratti alternativi delle due razze, se si ha ciò che sostituiscono
      alternativi: migliori(due.flatMap((k) => razze[k].alternativi.filter((a) => a.sostituiti.every((s) => visti.has(chiave(s)))).map((a) => ({ ...a, razza: k }))), (a) => a.nome, () => 0),
    };
  }
  window.PF1_IBRIDO = { genitori, voci, componi };
})();
