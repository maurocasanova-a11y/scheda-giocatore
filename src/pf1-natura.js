'use strict';
// Druido, Scaldo e Sciamano di Pathfinder 1 (Golarion Insider): forme selvatiche e domini del druido, canti dello scaldo,
// spiriti e fatture dello sciamano. Effetti riassunti con parole nostre.
// Nei testi: L = livello nella classe, cd = 10 + ½ livello + caratteristica della classe, m = modificatori di caratteristica.
(() => {
  // ---- Druido: bonus delle forme (Forma Ferina I-III, Corpo Elementale I-IV, Forma di Vegetale I-III) ----
  // liv = livello da druido da cui si può prendere; FOR/DES/COS di taglia, nat = armatura naturale
  const FORME = {
    Animale: {
      Minuta: { liv: 8, DES: 6, FOR: -4, nat: 1 }, Minuscola: { liv: 6, DES: 4, FOR: -2, nat: 1 }, Piccola: { liv: 4, DES: 2, nat: 1 },
      Media: { liv: 4, FOR: 2, nat: 2 }, Grande: { liv: 6, FOR: 4, DES: -2, nat: 4 }, Enorme: { liv: 8, FOR: 6, DES: -4, nat: 6 },
    },
    Vegetale: {
      Piccola: { liv: 8, COS: 2, nat: 2 }, Media: { liv: 8, FOR: 2, COS: 2, nat: 2, cosPot: true }, Grande: { liv: 10, FOR: 4, COS: 2, nat: 4 }, Enorme: { liv: 12, FOR: 8, DES: -2, COS: 4, nat: 6 },
    },
    "Elementale dell'Acqua": { Piccola: { liv: 6, COS: 2, nat: 4 }, Media: { liv: 8, COS: 4, nat: 5 }, Grande: { liv: 10, FOR: 2, DES: -2, COS: 6, nat: 6 }, Enorme: { liv: 12, FOR: 4, DES: -2, COS: 8, nat: 6 } },
    "Elementale dell'Aria": { Piccola: { liv: 6, DES: 2, nat: 2 }, Media: { liv: 8, DES: 4, nat: 3 }, Grande: { liv: 10, FOR: 2, DES: 4, nat: 4 }, Enorme: { liv: 12, FOR: 4, DES: 6, nat: 4 } },
    'Elementale del Fuoco': { Piccola: { liv: 6, DES: 2, nat: 2 }, Media: { liv: 8, DES: 4, nat: 3 }, Grande: { liv: 10, DES: 4, COS: 2, nat: 4 }, Enorme: { liv: 12, DES: 6, COS: 4, nat: 4 } },
    'Elementale della Terra': { Piccola: { liv: 6, FOR: 2, nat: 4 }, Media: { liv: 8, FOR: 4, nat: 5 }, Grande: { liv: 10, FOR: 6, DES: -2, COS: 2, nat: 6 }, Enorme: { liv: 12, FOR: 8, DES: -2, COS: 4, nat: 6 } },
  };
  // Cosa si prende dalla forma, oltre ai bonus (velocità speciali al massimo quelle dell'incantesimo)
  const SENSI = {
    "Elementale dell'Acqua": 'nuotare 18 m (36 m se Enorme), scurovisione 18 m, vortice, respira sott’acqua',
    "Elementale dell'Aria": 'volare 18 m perfetta (36 m se Enorme), scurovisione 18 m, turbine',
    'Elementale del Fuoco': 'scurovisione 18 m, resistenza al fuoco 20 (già nelle Resistenze), vulnerabile al freddo, bruciare',
    'Elementale della Terra': 'scavare 6 m, scurovisione 18 m, scorrere sulla terra',
  };

  // ---- Domini propri del druido: [nome, ancora, poteri [nome, tipo, livello], incantesimi dal 1° al 9°] ----
  const DOMINI = Object.fromEntries([
    ['Acquatico', 'Dominio_Acquatico', [['Signore del Mare', 'Sop', 1], ['Colpo del Mare', 'Sop', 6]], ['Spinta Idraulica', 'Risucchio', "Respirare Sott'Acqua", 'Libertà di Movimento', 'Tentacoli Neri', 'Sfera Congelante', 'Forme Animali (solo creature acquatiche)', 'Manto del Mare', 'Tsunami']],
    ['Aquila', "Dominio_dell'Aquila", [['Famiglio (falco)', 'Str', 1], ['Occhio di Falco', 'Sop', 1], ['Eludere Aereo', 'Str', 6]], ['Aspetto del Falco', "Splendore dell'Aquila", 'Volare', 'Fiume di Vento', 'Volo Giornaliero', "Nido d'Aquila", 'Forme Animali (solo uccelli)', 'Esplosione Solare', 'Venti di Vendetta']],
    ['Artico', "Dominio_dell'Artico", [['Richiamare il Freddo', 'Sop', 1], ['Bandire Fiamme', 'Sop', 6]], ['Congelamento', "Aspetto dell'Orso", 'Tempesta di Nevischio', 'Muro di Ghiaccio', 'Aspetto del Lupo', 'Sfera Congelante', 'Camminare nel Vento', 'Raggio Polare', 'Mezzanotte Polare']],
    ['Caverna', 'Dominio_della_Caverna', [['Cavernavisione', 'Mag', 1], ['Percezione Tellurica', 'Str', 6]], ['Individuazione delle Aberrazioni', 'Richiamare Pietre', 'Oscurità Profonda', 'Ecolocazione', 'Muro di Pietra', 'Evoca Protoplasma Nero', 'Statua', 'Terremoto', 'Imprigionare']],
    ['Deserto', 'Dominio_del_Deserto', [['Calda Luminosità', 'Sop', 1], ['Servitore delle Sabbie', 'Mag', 8]], ['Manto delle Ombre', 'Sabbie Mobili', 'Coppa di Polvere', 'Terreno Illusorio', 'Trasmutare Roccia in Fango', 'Scirocco', 'Bagliore Solare', 'Esplosione Solare', 'Orrido Avvizzimento']],
    ['Giungla', 'Dominio_della_Giungla', [['Brachiazione', 'Str', 1], ['Percepire Trappole', 'Str', 3]], ['Planare', 'Palla di Catrame', 'Proiettile Velenoso', 'Martello Arboreo', 'Benedizione della Salamandra', 'Pelle di Sciami', 'Piaga Strisciante', 'Muro di Lava', 'Cumulo Strisciante']],
    ['Lupo', 'Dominio_del_Lupo', [['Sbilanciare Migliorato', 'talento', 1], ['Tattiche del Branco', 'Str', 8]], ['Ululato del Cacciatore', 'Segugio', 'Aspetto del Lupo', 'Fauci Robuste', 'Inseguitori Instancabili', 'Scopri il Percorso', 'Forme Animali (solo canidi)', 'Vendetta Fantasma', 'Libertà']],
    ['Montagna', 'Dominio_della_Montagna', [['Appiglio', 'Sop', 1], ['Aria Rarefatta', 'Sop', 8]], ['Pugni di Pietra', 'Richiamare Pietre', 'Manto dei Venti', 'Pelle di Pietra', 'Geyser', 'Asfissia', 'Carne in Pietra', 'Inversione della Gravità', 'Rocce Cozzanti']],
    ['Palude', 'Dominio_della_Palude', [['Guarigione Naturale', 'Sop', 1], ['Cacciatore del Canneto', 'Str', 6]], ['Spinta Idraulica', 'Esplosione di Ortiche', 'Passo sulle Ninfee', 'Cappa di Vespe', 'Piaga degli Insetti', 'Suppurazione di Massa', 'Animare Vegetali', 'Foschia di Sangue', 'Cumulo Strisciante']],
    ['Pianura', 'Dominio_della_Pianura', [['Mandria Migrante', 'Sop', 1], ['Balzare', 'Str', 6]], ['Cavalcatura', 'Passo del Camaleonte', 'Velocità', 'Aspetto del Cervo', 'Controllare Venti', 'Scopri il Percorso', 'Turbine', 'Forme Animali', 'Onda del Mondo']],
    ['Rana', 'Dominio_della_Rana', [['Famiglio (rospo)', 'Str', 1], ['Colpo Appiccicoso', 'Sop', 1], ['Piedi Palmati', 'Str', 6]], ['Saltare', 'Ritarda Veleno', 'Passo sulle Ninfee', 'Grido', 'Benedizione della Salamandra', 'Confusione', 'Forme Animali (solo anfibi)', 'Grido Superiore', 'Evoca Froghemoth']],
    ['Scimmia', 'Dominio_della_Scimmia', [['Famiglio (scimmia)', 'Str', 1], ['Atletica della Scimmia', 'Sop', 1], ['Prestidigitazione a Distanza', 'Sop', 6]], ['Dono Seducente', 'Movimenti del Ragno', 'Richiamo Cacofonico', 'Libertà di Movimento', 'Evoca Alleato Naturale V (solo Gorilla Crudele o Girallon)', 'Confusione', 'Forme Animali (solo gorilla e scimmie)', 'Pugno Serrato', 'Previsione']],
    ['Serpente', 'Dominio_del_Serpente', [['Famiglio (vipera)', 'Str', 1], ['Strisciare', 'Str', 1], ['Immunità ai Veleni', 'Str', 6]], ['Charme su Animali', 'Trance Animale', 'Veleno', 'Fauci Robuste', 'Bastone Serpente', 'Charme sui Mostri', 'Forme Animali (solo rettili e serpenti)', 'Trama Scintillante', 'Mano Stritolatrice']],
  ].map(([nome, ancora, poteri, incantesimi]) => [nome, { nome, pagina: 'Druido/Domini', ancora, druido: true, poteri: poteri.map(([n, tipo, livello]) => ({ nome: n, tipo, livello })), incantesimi, sottodomini: {} }]));
  const DOMINI_FAMIGLIO = ['Aquila', 'Rana', 'Scimmia', 'Serpente'];
  const DOMINI_INCANALA = { Acquatico: 'Signore del Mare (solo creature d’acqua)', Artico: 'Richiamare il Freddo (solo creature del freddo)', Palude: 'Guarigione Naturale (animali, parassiti, piante)' };

  // ---- Scaldo ----
  const CANTI = [
    ['Ira Ispirata', 1, (a) => `alleati che lo ascoltano: +${a.forCos} morale a FOR e COS, +${a.vol} alla Volontà${a.ca ? ', −1 alla CA' : ''}${a.rd ? `, RD ${a.rd}/—` : ''}${a.L < 20 ? '; non usano abilità di CAR, DES e INT (salvo Acrobazia, Cavalcare, Intimidire, Volare)' : ', un attacco in più nell’attacco completo'}`],
    ['Canzone della Marcia', 3, () => '1 round: per 1 ora gli alleati entro 18 m vanno veloci senza stancarsi'],
    ['Canzone della Forza', 6, (a) => `una volta a round +${Math.floor(a.L / 2)} a una prova di FOR o di un’abilità di FOR, alleati entro 18 m`],
    ['Ispirare Terrore', 10, () => 'i nemici entro 9 m sono scossi finché dura'],
    ['Canzone dei Caduti', 14, () => '1 round a testa per ogni round: un alleato morto entro 18 m torna a combattere, barcollante'],
  ];
  // Poteri d'ira che chiedono un'azione standard o round d'ira: lo scaldo non può prenderli
  const IRA_VIETATI = ['Ali del Totem Draconico', 'Cavalcatura Feroce', 'Cavalcatura Feroce Superiore', 'Grido Terrificante', 'Marchio del Buon Auspicio', 'Reazione Aggressiva', 'Spacca Terra', 'Spacca Terra Superiore'];

  // ---- Sciamano: fatture [nome, effetto(L, cd, m), si può riprendere] ----
  const passo = (L, da = 1) => da + (L >= 8 ? 1 : 0) + (L >= 16 ? 1 : 0); // cresce all'8° e al 16°
  const min1 = (v) => Math.max(1, v);
  const round = (v) => `${v} round`;
  const giorno = ' · una volta ogni 24 ore per bersaglio';
  const FATTURE = [
    ['Cambiaforma', (L) => `${L} minuti al giorno come ${L >= 20 ? 'Forma Ferina IV' : L >= 16 ? 'Forma Ferina III' : L >= 12 ? 'Forma Ferina II' : L >= 8 ? 'Forma Ferina I' : 'Alterare Se Stesso'}`],
    ['Cantilena', () => 'azione di movimento: allunga di 1 round le sue Charme, Fortuna, Furia, Malocchio e Sfortuna entro 9 m'],
    ['Charme', (L, cd, m) => `migliora di ${L >= 8 ? 2 : 1} l’atteggiamento di un animale o umanoide per ${round(min1(m.SAG))} (Volontà CD ${cd})${giorno}`],
    ['Fattura da Fattucchiere', () => 'una fattura del fattucchiere, non maggiore (scrivi quale), con SAG e il livello da sciamano', 1],
    ['Feticcio', () => 'talento bonus Creare Oggetti Meravigliosi; +4 cognitivo a Sapienza Magica per identificare oggetti'],
    ['Fortuna', (L) => `una creatura ritira un tiro e tiene il migliore, per ${round(passo(L))}${giorno}`],
    ['Furia', (L, cd, m) => `+${passo(L, 2)} morale a colpire e +${passo(L, 2)} resistenza ai TS contro paura per ${round(min1(m.SAG))}${giorno}`],
    ['Guarigione', (L) => `Cura Ferite ${L >= 5 ? 'Moderate' : 'Leggere'} al tocco, LI ${L}${giorno}`],
    ['Interdizione', (L) => `su un altro: +${passo(L, 2)} deviazione alla CA e +${passo(L, 2)} resistenza ai TS finché non è colpito o fallisce un TS; una per volta`],
    ['Linguaggi', (L) => `${L} minuti al giorno: capisce ${L >= 5 ? 'e parla ' : ''}ogni lingua`],
    ['Malocchio', (L, cd, m) => `−${L >= 8 ? 4 : 2} a CA, attacchi, TS, abilità o caratteristiche per ${round(min1(3 + m.SAG))} (Volontà CD ${cd}: 1 round)`],
    ['Segreto', () => 'un talento di metamagia bonus (scrivi quale)'],
    ['Sfortuna', (L, cd) => `tira due volte e tiene il peggiore per ${round(passo(L))} (Volontà CD ${cd})${giorno}`],
  ].map(([nome, eff, piu]) => ({ nome, eff, piu: !!piu, spiriti: null }));

  const cha3 = (L, m) => 3 + m.CAR;
  const tocco = (danno, arma) => (L) => `contatto in mischia: ${danno.replace(/^\S+/, (x) => `${x}+${Math.floor(L / 2)}`)}${L >= 11 ? `; le sue armi contano come ${arma}` : ''}`;
  const elementale = (quale) => ['Forma Elementale', () => 1, (L) => `Corpo Elementale IV (${quale}) per ${L} ore`];
  // Spiriti: animale (cosa ottiene l'animale spirituale), cap = capacità base, superiore e pura [nome, usi al giorno o 0, effetto], man = manifestazione del 20°
  const SPIRITI = {
    Battaglia: { animale: '+2 all’armatura naturale', cap: [
      ['Spirito della Battaglia', cha3, (L) => `round: lui e gli alleati entro 9 m +${passo(L)} morale a colpire e ai danni`],
      ['Anatema dei Nemici', cha3, () => 'azione veloce: l’arma è Anatema contro un tipo a scelta per 1 minuto'],
      ['Esemplare da Battaglia', cha3, () => 'Ingrandire Persone e Juggernaut Letale insieme per 1 minuto']],
    man: 'attacco completo e movimento insieme, critici che ignorano la RD, muore solo al doppio della COS in negativo',
    fatture: [['Fattura Ostacolante', (L, cd) => `−${L >= 8 ? 4 : 2} a CA e DMC per ${round(L)} (Volontà CD ${cd}: 1 round)${giorno}`],
      ['Interdizione da Battaglia', (L) => `deviazione +${passo(L, 3)} alla CA contro il primo attacco, poi 1 in meno a ogni attacco${giorno}`],
      ['Maestro della Battaglia', (L) => `un attacco di opportunità in più a round${L >= 8 ? '; Arma Specializzata' : ''}${L >= 16 ? ' e Arma Focalizzata Superiore' : ''}${L >= 8 ? ' con l’arma scelta' : ''} (scrivi l’arma)`],
      ['Maledizione della Sofferenza', (L) => `1 danno in più dai sanguinamenti e cure dimezzate per ${round(L)}${giorno}`],
      ['Occhi da Battaglia', (L) => `${L} volte al giorno, azione veloce: +10 cognitivo a Percezione contro gli invisibili, o ignora la copertura`]] },
    Cieli: { animale: 'pelle che mostra le stelle; volare 1,5 m (o +3 m)', cap: [
      ['Polvere di Stelle', cha3, (L) => `una creatura entro 9 m brilla: niente occultamento, −${1 + Math.floor(L / 4)} a colpire e a Percezione per ${round(min1(Math.floor(L / 2)))}`],
      ['Adattamento al Vuoto', 0, () => 'scurovisione 18 m (o +9 m), vede nel buio soprannaturale, Contrastare Elementi, non respira'],
      ['Sfoggio Fantasmagorico', () => 1, (L) => `Muro Prismatico e Spruzzo Prismatico, uno ciascuno, LI ${L}`]],
    man: 'SAG a tutti i TS (mettila nella colonna «varie»), immune alla paura, critici sempre confermati, rinasce dopo la morte',
    fatture: [['Attrazione dei Cieli', (L) => `nessuna traccia${L >= 5 ? ', fluttua a 15 cm' : ''}${L >= 10 ? `, Volare ${L} minuti al giorno` : ''}`],
      ['Balzo dei Cieli', () => 'sposta sé o un alleato entro 9 m come Balzo del Saltimbanco' + giorno],
      ['Stellardente', (L, cd, m) => `${min1(m.CAR)} al giorno: ${min1(Math.floor(L / 2))}d6 da fuoco (Tempra CD ${cd} dimezza), poi 1d4 round di attesa`],
      ['Stella Guida', (L, cd, m) => `sotto il cielo notturno +${Math.max(0, m.SAG)} alle abilità di CAR; una volta a notte un incantesimo con metamagia gratis`],
      ['Vuoto Avvolgente', (L, cd) => `il bersaglio vede la luce due gradi più bassa per ${round(L)} (Volontà CD ${cd})${giorno}`]] },
    Fiamma: { animale: 'immune al fuoco, vulnerabile al freddo; luce di candela', cap: [
      ['Tocco della Fiamma', cha3, tocco('1d6 da fuoco', 'Infuocate')],
      ['Anima Infuocata', () => 3, (L, cd) => `resistenza al fuoco 10 (già nelle Resistenze); cono di 4,5 m: ${L}d4 da fuoco, Riflessi CD ${cd} dimezza, poi 1d4 round di attesa`],
      elementale('fuoco')],
    man: 'resistenza al fuoco 30 e una metamagia gratis sugli incantesimi di fuoco',
    fatture: [['Danza della Cenere', (L) => `velocità +3 m (già in alto)${L >= 5 ? '; Passo Leggero' : ''}${L >= 10 ? ' e Passo Acrobatico' : ''}`],
      ['Interdizione di Fiamme', (L) => `chi colpisce il protetto in mischia subisce 1d6+${Math.floor(L / 2)} da fuoco, per ${passo(L)} attacc${L >= 8 ? 'hi' : 'o'} entro 1 minuto${giorno}`],
      ['Maledizione della Fiamma', (L) => `vulnerabile al fuoco per ${round(passo(L))}${giorno}`],
      ['Nimbo di Fuoco', (L, cd) => `niente occultamento e −2 ai TS contro il fuoco per ${round(L)} (Volontà CD ${cd})${giorno}`],
      ['Sguardo delle Fiamme', (L) => `vede tra fiamme, fumo e nebbia${L >= 7 ? `; ${L} round al giorno guarda da un fuoco entro ${3 * L} m` : ''}`]] },
    Mammut: { animale: '+2 intrinseco alla FOR', cap: [
      ['Colpo Potente', cha3, (L, cd, m) => `colpo senz’armi: Tempra CD ${10 + Math.floor(L / 2) + m.CAR} o stordito 1 round`],
      ['Forza della Bestia', 0, () => 'bonus di potenziamento alla FOR, già nella scheda'],
      ['Compagno Megafauna', 0, (L) => `l’animale spirituale diventa un compagno animale preistorico, livello da druido ${L}`]],
    man: 'si trasforma quando vuole in megafauna o elefante, come Forma Ferina IV',
    fatture: [['Fardello della Bestia', (L, cd) => `carico aumentato di un grado per ${round(L)} (Volontà CD ${cd})${giorno}`],
      ['Pelle di Mammut', (L, cd, m) => `${Math.max(0, 3 + m.CAR)} al giorno, un alleato: +${L >= 15 ? 4 : L >= 9 ? 3 : 2} all’armatura naturale e resistenza al freddo ${L >= 15 ? 15 : L >= 9 ? 10 : 5} per 10 minuti`],
      ['Pestone dello Spirito', (L) => `−4 alla DMC contro Spingere, Oltrepassare e Sbilanciare e −4 alla concentrazione per ${round(L)}, senza TS${giorno}`],
      ['Oratore Primitivo', (L, cd) => `parla con mammut e megafauna${L >= 5 ? `; +${Math.floor(L / 2)} ad Addestrarli` : ''}${L >= 10 ? `; Charme su Animali (Volontà CD ${cd})` : ''}`],
      ['Piede Tonante', (L) => `per Oltrepassare il livello vale come BAB${L >= 7 ? '; Oltrepassare Migliorato' : ''}${L >= 11 ? ' e Superiore' : ''}`]] },
    Natura: { animale: 'ignora sottobosco e terreno difficile naturale; vola senza penalità per il vento', cap: [
      ['Tempesta', cha3, (L) => `il bersaglio entro 9 m manca il 20% dei colpi per ${round(1 + Math.floor(L / 4))}${L >= 11 ? '; le sue armi contano come Tonanti' : ''}`],
      ['Spirito della Natura', 0, (L) => `sotto 0 PF si stabilizza e ha guarigione rapida ${L >= 15 ? 3 : 1} per 1d4 round`],
      ['Animale Compagno', 0, (L) => `l’animale spirituale diventa un compagno animale, livello da druido ${L}`]],
    man: '1 al giorno: un bozzolo di 8 ore cambia il suo tipo e lo guarisce del tutto',
    fatture: [['Affiatamento con gli Animali', (L, cd, m) => `lancia spontaneamente gli Evoca Alleato Naturale; animali entro 9 m +${Math.max(0, m.CAR)} sacro ai TS`],
      ['Camminare nella Tempesta', () => 'nessuna penalità da nebbia, pioggia, neve e simili'],
      ["Maledizione dell'Erosione", (L, cd) => `${min1(Math.floor(L / 2))}d6 a un oggetto o costrutto, ignora durezza e RD (Riflessi CD ${cd} dimezza)${giorno}`],
      ["Maledizione dell'Intralcio", (L, cd, m) => `intralciato per ${round(min1(m.CAR))} (Riflessi CD ${cd})${giorno}`],
      ['Parlare con gli Animali', (L) => `con ${1 + Math.floor(L / 3)} specie a scelta`]] },
    Onde: { animale: 'talento Mobilità, respira sott’acqua', cap: [
      ['Colpo d’Onda', cha3, tocco('1d6 non letali', 'Estingui Fuoco')],
      ['Padronanza dei Fluidi', () => 3, (L, cd) => `nuota alla sua velocità e respira sott’acqua; cono di 4,5 m: ${min1(Math.floor(L / 2))}d4 da freddo e spinge (Riflessi CD ${cd}), poi 1d4 round di attesa`],
      elementale('acqua')],
    man: 'resistenza al freddo 30 e una metamagia gratis sugli incantesimi di acqua e freddo',
    fatture: [['Gelo Fiaccante', () => 'per 1 minuto ogni danno da freddo lo intralcia per 1 round' + giorno],
      ['Magia Fluida', () => 'prepara gli incantesimi dello spirito anche negli slot normali'],
      ['Onde Percussive', (L, cd) => `incantesimi d’acqua a LI +${L >= 8 ? 2 : 1}; se fanno danni, Tempra CD ${cd} o prono`],
      ['Sudario di Foschia', (L) => `Sfocatura finché non fa mancare ${passo(L)} attacc${L >= 8 ? 'hi' : 'o'}, massimo 1 minuto${giorno}`],
      ['Vista Acquatica', (L) => `vede tra nebbia e foschia${L >= 7 ? `; ${L >= 15 ? 'Scrutare Superiore' : 'Scrutare'} da una polla d’acqua` : ''}`]] },
    Ossa: { animale: 'sempre sotto Sfocatura', cap: [
      ['Tocco del Sepolcro', cha3, tocco('1d4 da energia negativa', 'Sacrileghe')],
      ['Frammento d’Anima', () => 3, (L, cd) => `<b>RD ${3 + Math.floor(Math.max(0, L - 8) / 4)}/magia</b>; esplosione di 3 m: ${min1(Math.floor(L / 2))}d6 perforanti (Riflessi CD ${cd} dimezza), poi 1d4 round di attesa`],
      ['Forma Spoglia', (L) => L, () => 'round: incorporeo, armi con Tocco Fantasma']],
    man: 'Animare Morti a volontà senza costo, 1 al giorno Parola del Potere, Uccidere; sotto 0 PF si stabilizza',
    fatture: [['Blocco delle Ossa', (L, cd) => `barcollante per ${round(L >= 8 ? L : 1)} (Tempra CD ${cd})`],
      ['Essere Letale', (L) => `l’energia negativa lo cura e la positiva lo ferisce${L >= 8 ? '; +4 ai TS contro morte e risucchio (nei Tiri salvezza)' : ''}`],
      ["Interdizione d'Ossa", (L) => `+${passo(L, 2)} deviazione alla CA per ${L >= 16 ? '1 ora' : L >= 8 ? '1 minuto' : round(L)}${giorno}`],
      ['Occhiataccia', (L, cd) => `${L >= 16 ? 'in preda al panico' : L >= 8 ? 'spaventato' : 'scosso'} 1 round (Volontà CD ${cd})${giorno}`],
      ['Tombavisione', (L) => `${L} round al giorno: vede vita, morte, non morte, veleni e malattie entro 9 m`]] },
    Pietra: { animale: 'RD 5/adamantio', cap: [
      ['Tocco dell’Acido', cha3, tocco('1d6 da acido', 'Corrosive')],
      ['Corpo di Terra', () => 3, (L, cd) => `<b>RD ${2 + Math.floor(Math.max(0, L - 8) / 4)}/adamantio</b>; esplosione di 3 m: ${min1(Math.floor(L / 2))}d6 perforanti (Riflessi CD ${cd} dimezza), poi 1d4 round di attesa`],
      elementale('terra')],
    man: 'resistenza all’acido 30 e una metamagia gratis sugli incantesimi di acido e terra',
    fatture: [['Interdizione di Pietra', (L) => `RD 5/adamantio contro ${passo(L)} attacc${L >= 8 ? 'hi' : 'o'} in mischia entro 1 minuto${giorno}`],
      ['Maledizione del Metallo', (L, cd) => `carico aumentato di un grado per ${round(L)} (Volontà CD ${cd})${giorno}`],
      ['Magnetite', (L) => `−${2 * passo(L)} alla CA contro le armi di metallo per ${round(passo(L))}${giorno}`],
      ['Stabilità della Pietra', (L) => `+4 alla DMC contro Spingere e Sbilanciare${L >= 5 ? '; Sbilanciare Migliorato' : ''}${L >= 10 ? ' e Superiore' : ''}`],
      ['Vista Cristallina', (L) => `${L} round al giorno: vede attraverso ${30 * L} cm di pietra o ${String(2.5 * L).replace('.', ',')} cm di metallo`]] },
    Sapere: { animale: '+2 all’iniziativa e +4 a Furtività', cap: [
      ['Acume Mostruoso', cha3, (L) => `identifica una creatura con +${L} cognitivo; per 1 minuto +2 cognitivo a colpirla e alla CA contro di lei`],
      ['Scrittura Automatica', (L) => 1 + Math.floor(Math.max(0, L - 8) / 4), () => '10 minuti: come Divinazione, esatta al 90%'],
      ['Perfetta Conoscenza', 0, () => 'Linguaggi sempre; +10 competenza a Conoscenze, Linguistica e Sapienza Magica (già nelle Abilità)']],
    man: 'prende 20 a tutte le Conoscenze; Desiderio 1 al giorno',
    fatture: [['Beneficio della Saggezza', () => 'SAG al posto di INT nelle abilità di INT, quando conviene (già nelle Abilità)'],
      ['Condividere Conoscenza', (L, cd, m) => `un alleato usa le sue lingue e Conoscenze per ${min1(m.CAR)} minut${m.CAR > 1 ? 'i' : 'o'}${giorno}`],
      ['Illuminazione Arcana', (L, cd, m) => `${min1(m.CAR)} incantesim${m.CAR > 1 ? 'i' : 'o'} da mago nella sua lista (scrivi quali)`],
      ['Maledizione della Confusione', (L, cd, m) => `confuso per ${round(min1(m.CAR))} (Volontà CD ${cd})${giorno}`],
      ['Risucchio Cerebrale', (L, cd) => `${min1(Math.floor(L / 2))}d4 danni e ruba una Conoscenza (Volontà CD ${cd})${giorno}`]] },
    Vento: { animale: 'resistenza all’elettricità 10; luce di candela', cap: [
      ['Tocco Folgorante', cha3, tocco('1d6 da elettricità', 'Folgoranti')],
      ['Anima Scintillante', () => 3, (L, cd) => `resistenza all’elettricità 10 (già nelle Resistenze); linea di 6 m: ${L}d4 da elettricità, Riflessi CD ${cd} dimezza, poi 1d4 round di attesa`],
      elementale('fulmine')],
    man: 'resistenza all’elettricità 30 e una metamagia gratis sugli incantesimi di aria ed elettricità',
    fatture: [['Aura Scintillante', (L, cd, m) => `niente occultamento e +${Math.max(0, m.CAR)} danni da elettricità da ogni arma di metallo, per ${round(min1(Math.floor(L / 2)))}${giorno}`],
      ["Barriera d'Aria", (L) => `${L} ore al giorno: +${4 + 2 * Math.max(0, Math.floor((L - 3) / 4))} di armatura alla CA${L >= 13 ? ', e i colpi a distanza mancano il 50%' : ''}`],
      ['Incantesimi Vorticanti', (L) => `chi subisce un critico da un incantesimo è barcollante ${L >= 11 ? '1d4 round' : '1 round'}`],
      ['Interdizione di Vento', (L) => `i colpi a distanza mancano il ${L >= 16 ? 50 : 20}% per ${L >= 8 ? `${L} minuti` : round(L)}${giorno}`],
      ['Visione Ventosa', (L) => `Percezione senza penalità per vento e primi 30 m${L >= 7 ? `; ${L} round al giorno Chiaroveggenza` : ''}`]] },
    Vita: { animale: 'guarigione rapida 1', cap: [
      ['Incanalare', 0, (L, cd, m) => `energia positiva come un chierico di ${L}°, ${Math.max(0, 1 + m.CAR)} al giorno: si usa nella sezione «Poteri divini»`],
      ['Tocco del Guaritore', 0, () => '+4 a Guarire (già nelle Abilità); un’azione standard stabilizza fino a sei morenti'],
      ['Guarigione Veloce', (L, m) => m.CAR, () => 'incanala o lancia una cura con azione veloce']],
    man: 'immune a sanguinamento, morte, energia negativa, esausto, affaticato, nauseato, infermo',
    fatture: [['Cure Potenziate', (L) => `le sue cure non hanno limite: aggiungono fino a +${L}`],
      ['Legame Vitale', (L) => `fino a ${L} legami: ogni round il legato ferito cura 5 PF e lui ne perde 5; entro 30 m`],
      ['Maledizione della Sofferenza', (L) => `1 danno in più dai sanguinamenti e cure dimezzate per ${round(L)}${giorno}`],
      ['Negare Soccorso', (L, cd) => `nessuna cura per ${round(min1(Math.floor(L / 2)))} (Volontà CD ${cd})${giorno}`],
      ['Visione della Vita', (L) => `${L} round al giorno: vede ferite, veleni e malattie entro 9 m${L >= 12 ? ', e percepisce i viventi come vista cieca' : ''}`]] },
  };
  for (const [spirito, s] of Object.entries(SPIRITI)) {
    for (const [nome, eff, piu] of s.fatture) {
      const gia = FATTURE.find((x) => x.nome === nome);
      if (gia) gia.spiriti.push(spirito); else FATTURE.push({ nome, eff, piu: !!piu, spiriti: [spirito] });
    }
  }

  window.PF1_NATURA = { FORME, SENSI, DOMINI, DOMINI_FAMIGLIO, DOMINI_INCANALA, CANTI, IRA_VIETATI, FATTURE, SPIRITI };
})();
