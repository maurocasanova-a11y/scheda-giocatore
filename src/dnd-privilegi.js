'use strict';
// D&D 5ª edizione: talenti, privilegi delle sottoclassi e scelte di classe (suppliche, metamagia, nemico prescelto), ricontrollati sul Manuale del Giocatore (cap. 3 e 6).
// Solo i fatti di regola, riassunti in breve. I conti li fa src/dnd.js.
//
// Talento: { r: riassunto, car: caratteristiche tra cui scegliere il +1, pre: prerequisito ({ car: [...], min } | { inc: true } | { arm: tipo }),
//   scelta: { et, quante, da }, ris: { max, riposo }, piu: si può prendere più volte }
// Privilegio: { l: livello di classe, n: nome, r: riassunto, scelta: { k, et, quante, da }, ris: { k, max, riposo }, usa: [risorsa, quanti],
//   dadi: tiro che fa il pulsante Usa, et: che cosa sono i dadi, cura / temp: PF recuperati / temporanei }
// I valori possono essere funzioni di x = { L: livello nella classe, liv: livello totale, comp, m: modificatori, cd(car): 8 + comp + mod, cdInc: CD degli incantesimi }.
// «da» è una lista di nomi oppure { nome: { r, l, usa, dadi, et } }.
(function () {
  const min1 = (v) => Math.max(1, v);
  const ABILITA = ['Acrobazia', 'Addestrare Animali', 'Arcano', 'Atletica', 'Furtività', 'Indagare', 'Inganno', 'Intimidire', 'Intrattenere', 'Intuizione', 'Medicina', 'Natura', 'Percezione', 'Persuasione', 'Rapidità di Mano', 'Religione', 'Sopravvivenza', 'Storia'];
  const ELEMENTI = ['acido', 'freddo', 'fulmine', 'fuoco', 'tuono'];
  const CLASSI_INC = ['Bardo', 'Chierico', 'Druido', 'Mago', 'Stregone', 'Warlock'];

  // ---- Manovre del Maestro di Battaglia (anche per il talento Adepto Marziale): danni = il dado si aggiunge ai danni ----
  const MANOVRE = {
    'Attacco Adescante': { r: 'Colpendo: dado ai danni; TS Saggezza o ha svantaggio ad attaccare altri fino alla fine del tuo prossimo turno.', ts: 1, et: 'danni in più' },
    'Attacco con Affondo': { r: 'Portata +1,5 m per quell\'attacco in mischia; se colpisce, dado ai danni.', et: 'danni in più' },
    'Attacco con Finta': { r: 'Azione bonus: vantaggio al prossimo attacco in questo turno contro una creatura entro 1,5 m; se colpisce, dado ai danni.', et: 'danni in più' },
    'Attacco con Manovra': { r: 'Colpendo: dado ai danni; un alleato usa la reazione per muoversi di metà velocità senza attacchi di opportunità dal bersaglio.', et: 'danni in più' },
    'Attacco con Spazzata': { r: 'Colpendo in mischia: un\'altra creatura entro 1,5 m dal bersaglio e nella tua portata subisce il dado, se il tiro colpirebbe anche lei.', et: 'danni al secondo bersaglio' },
    'Attacco con Spinta': { r: 'Colpendo: dado ai danni; se è Grande o più piccolo, TS Forza o è spinto fino a 4,5 m.', ts: 1, et: 'danni in più' },
    'Attacco Disarmante': { r: 'Colpendo: dado ai danni; TS Forza o lascia cadere un oggetto a tua scelta.', ts: 1, et: 'danni in più' },
    'Attacco Minaccioso': { r: 'Colpendo: dado ai danni; TS Saggezza o è spaventato fino alla fine del tuo prossimo turno.', ts: 1, et: 'danni in più' },
    'Attacco Preciso': { r: 'Aggiungi il dado al tiro per colpire, prima o dopo averlo tirato.', et: 'da sommare al tiro per colpire' },
    'Attacco Sbilanciante': { r: 'Colpendo: dado ai danni; se è Grande o più piccolo, TS Forza o cade prono.', ts: 1, et: 'danni in più' },
    'Colpo del Comandante': { r: 'Rinunci a un attacco e usi l\'azione bonus: un alleato attacca con la sua reazione e aggiunge il dado ai danni.', et: 'danni in più dell\'alleato' },
    'Colpo Distraente': { r: 'Colpendo: dado ai danni; il prossimo attacco di un altro contro il bersaglio, prima del tuo turno, ha vantaggio.', et: 'danni in più' },
    Incoraggiamento: { r: 'Azione bonus: un alleato ottiene PF temporanei pari al dado + il tuo Carisma.', mod: 'CAR', et: 'PF temporanei dell\'alleato' },
    Parata: { r: 'Reazione a un colpo in mischia: riduci i danni del dado + la tua Destrezza.', mod: 'DES', et: 'danni evitati' },
    Replica: { r: 'Reazione a un attacco in mischia che ti manca: attacchi in mischia e, se colpisci, aggiungi il dado ai danni.', et: 'danni in più' },
    'Scarto Elusivo': { r: 'Mentre ti muovi, aggiungi il dado alla CA finché non ti fermi.', et: 'CA in più durante il movimento' },
  };

  // ---- Discipline della Via dei Quattro Elementi ----
  const ki = (q, r, x = {}) => ({ r, usa: ['ki', q], ...x });
  const DISCIPLINE = {
    'Cavalcare il Vento': ki(4, 'Lanci volare su te stesso.', { l: 11 }),
    'Colpo della Cenere Turbinante': ki(2, 'Lanci mani brucianti.', { dadi: '3d6', et: 'danni da fuoco, TS Destrezza dimezza' }),
    'Difesa della Montagna Eterna': ki(5, 'Lanci pelle di pietra su te stesso.', { l: 17 }),
    'Fiamme della Fenice': ki(4, 'Lanci palla di fuoco.', { l: 11, dadi: '8d6', et: 'danni da fuoco, TS Destrezza dimezza' }),
    'Fiume della Fiamma Famelica': ki(5, 'Lanci muro di fuoco.', { l: 17, dadi: '5d8', et: 'danni da fuoco, TS Destrezza dimezza' }),
    'Forma del Fiume Fluente': ki(1, 'Azione: in un\'area di 9 m per lato entro 36 m muti l\'acqua in ghiaccio e viceversa e modelli il ghiaccio.'),
    'Frusta d\'Acqua': ki(2, 'Azione, entro 9 m: TS Destrezza o danni e il bersaglio cade prono o è tirato fino a 7,5 m; metà danni se riesce. +1d10 per ogni punto ki in più.', { dadi: '3d10', et: 'danni contundenti, TS Destrezza dimezza' }),
    'Gong della Sommità': ki(3, 'Lanci frantumare.', { l: 6, dadi: '3d8', et: 'danni da tuono, TS Costituzione dimezza' }),
    'Morsa del Vento del Nord': ki(3, 'Lanci blocca persone.', { l: 6 }),
    'Onda della Terra Tumultuosa': ki(6, 'Lanci muro di pietra.', { l: 17 }),
    'Postura della Nebbia': ki(4, 'Lanci forma gassosa su te stesso.', { l: 11 }),
    'Pugno dei Quattro Tuoni': ki(2, 'Lanci onda tonante.', { dadi: '2d8', et: 'danni da tuono, TS Costituzione dimezza' }),
    'Pugno dell\'Aria Inviolabile': ki(2, 'Azione, entro 9 m: TS Forza o danni, spinta fino a 6 m e cade prono; metà danni se riesce. +1d10 per ogni punto ki in più.', { dadi: '3d10', et: 'danni contundenti, TS Forza dimezza' }),
    'Soffio dell\'Inverno': ki(6, 'Lanci cono di freddo.', { l: 17, dadi: '8d8', et: 'danni da freddo, TS Costituzione dimezza' }),
    'Spiriti della Burrasca Impetuosa': ki(2, 'Lanci folata di vento.'),
    'Zanne del Serpente di Fuoco': ki(1, 'Con l\'azione di Attacco: +3 m di portata ai colpi senz\'armi per il turno, danni da fuoco; 1 punto ki in più per ogni colpo a segno: +1d10.', { dadi: '1d10', et: 'danni da fuoco in più, se spendi un altro punto ki' }),
  };

  // ---- Talenti ----
  const FD = ['FOR', 'DES'];
  const TALENTI = {
    Abile: { r: 'Competenza in tre abilità o strumenti a scelta.', scelta: { et: 'Abilità', quante: 3, da: ABILITA, altro: 'uno strumento' } },
    'Adepto Elementale': { r: 'I tuoi incantesimi ignorano la resistenza al tipo di danno scelto, e ogni 1 nei dadi di quei danni conta come 2.', pre: { inc: true }, piu: true, scelta: { et: 'Tipo di danno', quante: 1, da: ELEMENTI } },
    'Adepto Marziale': { r: 'Due manovre del Maestro di Battaglia e un dado di superiorità d6.', scelta: { et: 'Manovre', quante: 2, da: MANOVRE }, ris: { max: 1, riposo: 'breve', nome: 'Dado di Superiorità (Adepto Marziale)', nota: 'd6' } },
    'Aggressore Selvaggio': { r: 'Una volta per turno ripeti i dadi dei danni di un attacco in mischia e tieni il risultato che preferisci.' },
    Allerta: { r: '+5 all\'iniziativa; non puoi essere sorpreso da cosciente; chi non vedi non ha vantaggio contro di te.' },
    Appostato: { r: 'Puoi nasconderti in un\'area leggermente oscurata; un attacco a distanza mancato non rivela dove sei; la luce fioca non dà svantaggio alla Percezione.', pre: { car: ['DES'], min: 13 } },
    Atleta: { r: 'Rialzarsi da prono costa 1,5 m; scalare non costa movimento in più; salti con rincorsa dopo soli 1,5 m.', car: FD },
    Attore: { r: 'Vantaggio a Inganno e Intrattenere per spacciarti per un altro; imiti voci e versi sentiti per almeno 1 minuto.', car: ['CAR'] },
    Carica: { r: 'Dopo uno Scatto, azione bonus per un attacco in mischia o una spinta; con almeno 3 m in linea retta: +5 ai danni o spinta di 3 m.' },
    'Cecchino Magico': { r: 'Gittata doppia per gli incantesimi con tiro per colpire; ignori metà e tre quarti di copertura; impari un trucchetto che richiede un tiro per colpire.', pre: { inc: true } },
    'Combattente a Due Armi': { r: '+1 alla CA con un\'arma da mischia in ogni mano; le due armi possono non essere leggere; estrai o rinfoderi due armi insieme.' },
    'Combattente in Sella': { r: 'In sella: vantaggio in mischia contro chi è a piedi e più piccolo della cavalcatura; devii su di te gli attacchi contro di lei; i suoi TS Destrezza che dimezzano azzerano i danni se riescono.' },
    'Condottiero Ispiratore': { r: (x) => `In 10 minuti dai ${min1(x.liv + x.m.CAR)} PF temporanei a un massimo di sei creature entro 9 m (ciascuna una volta per riposo).`, pre: { car: ['CAR'], min: 13 } },
    'Corazze Leggere': { r: 'Competenza nelle armature leggere.', car: FD },
    'Corazze Medie': { r: 'Competenza nelle armature medie e negli scudi.', car: FD, pre: { arm: 'leggera' } },
    'Corazze Pesanti': { r: 'Competenza nelle armature pesanti.', car: ['FOR'], pre: { arm: 'media' } },
    'Duellante Difensivo': { r: (x) => `Con un'arma accurata in cui sei competente: reazione per avere +${x.comp} alla CA contro un attacco in mischia che ti colpisce.`, pre: { car: ['DES'], min: 13 } },
    'Esperto di Balestre': { r: 'Ignori la ricarica delle balestre; niente svantaggio a distanza con un nemico entro 1,5 m; attaccando con un\'arma a una mano, azione bonus con la balestra a mano.' },
    'Esperto di Dungeon': { r: 'Vantaggio per trovare porte segrete e ai TS contro le trappole; resistenza ai loro danni; cerchi trappole a passo normale.' },
    Fortunato: { r: 'Punti fortuna: tira un d20 in più per un tuo attacco, prova o TS, o per un attacco contro di te, e scegli quale usare.', ris: { max: 3, riposo: 'lungo', nome: 'Punti fortuna', nota: 'talento Fortunato', dadi: '1d20', et: 'd20 del punto fortuna: scegli quale usare' } },
    Guaritore: { r: 'Stabilizzando con la borsa del guaritore dai anche 1 PF; con un\'azione e un suo utilizzo curi 1d6 + 4 + i Dadi Vita della creatura (una volta per riposo).' },
    'Incantatore da Guerra': { r: 'Vantaggio ai TS Costituzione per mantenere la concentrazione; componenti somatiche anche con armi o scudo in mano; un incantesimo al posto dell\'attacco di opportunità.', pre: { inc: true } },
    'Incantatore Rituale': { r: 'Un libro dei rituali con due incantesimi rituali di 1° livello della classe scelta; ne aggiungi altri fino a metà del tuo livello (2 ore e 50 mo per livello).', pre: { car: ['INT', 'SAG'], min: 13 }, scelta: { et: 'Classe', quante: 1, da: CLASSI_INC } },
    'Iniziato alla Magia': { r: 'Due trucchetti e un incantesimo di 1° livello della classe scelta; l\'incantesimo si lancia una volta per riposo lungo.', scelta: { et: 'Classe', quante: 1, da: CLASSI_INC }, ris: { max: 1, riposo: 'lungo', nome: 'Iniziato alla Magia', nota: 'incantesimo di 1° livello' } },
    Linguista: { r: (x) => `Tre linguaggi; crei codici cifrati (per decifrarli: Intelligenza CD ${x.p.INT + x.comp}).`, car: ['INT'] },
    Lottatore: { r: 'Vantaggio a colpire chi stai afferrando; con un\'azione e un\'altra prova di lotta lo immobilizzi (siete trattenuti entrambi).', pre: { car: ['FOR'], min: 13 } },
    'Lottatore da Taverna': { r: 'Competenza nelle armi improvvisate; colpo senz\'armi d4; dopo un colpo così, azione bonus per afferrare.', car: ['FOR', 'COS'] },
    'Maestro d\'Armi': { r: 'Competenza in quattro armi semplici o da guerra a scelta.', car: FD, scelta: { et: 'Armi', quante: 4, da: 'armi' } },
    'Maestro d\'Armi Possenti': { r: 'Dopo un critico o un nemico portato a 0 PF in mischia, un attacco in mischia come azione bonus; con un\'arma pesante puoi attaccare con −5 a colpire e +10 ai danni.' },
    'Maestro degli Scudi': { r: 'Con lo scudo: spinta come azione bonus dopo l\'Attacco; il bonus dello scudo ai TS Destrezza contro effetti rivolti solo a te; reazione per non subire danni se riesci un TS Destrezza che dimezza.' },
    'Maestro delle Armature Medie': { r: 'Con un\'armatura media niente svantaggio a Furtività e fino a +3 di Destrezza alla CA.', pre: { arm: 'media' } },
    'Maestro delle Armature Pesanti': { r: 'Con un\'armatura pesante, i danni contundenti, perforanti e taglienti delle armi non magiche calano di 3.', car: ['FOR'], pre: { arm: 'pesante' } },
    'Maestro delle Armi su Asta': { r: 'Con alabarda, bastone ferrato o falcione: attacco bonus con l\'altra estremità (d4 contundente); con queste armi e la picca, attacco di opportunità contro chi entra nella tua portata.' },
    'Mente Acuta': { r: 'Sai sempre dov\'è il nord e quante ore mancano all\'alba o al tramonto; ricordi tutto ciò che hai visto o sentito nell\'ultimo mese.', car: ['INT'] },
    Mobilità: { r: 'Velocità +3 m; con lo Scatto il terreno difficile non rallenta; chi attacchi in mischia non ha attacchi di opportunità contro di te in quel turno.' },
    Osservatore: { r: 'Leggi le labbra; +5 a Percezione e Indagare passive.', car: ['INT', 'SAG'] },
    Resiliente: { r: 'Competenza nei tiri salvezza della caratteristica scelta.', car: ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'] },
    Robusto: { r: '+2 PF massimi per ogni livello.' },
    Sentinella: { r: 'Chi colpisci con un attacco di opportunità resta fermo per il turno; lo provoca anche chi usa Disimpegno; reazione per attaccare chi, entro 1,5 m, attacca un altro.' },
    'Sterminatore di Maghi': { r: 'Reazione per attaccare chi lancia entro 1,5 m; chi ferisci ha svantaggio alla concentrazione; vantaggio ai TS contro gli incantesimi lanciati entro 1,5 m.' },
    Tenace: { r: (x) => `Un Dado Vita speso per curarti fa recuperare almeno ${Math.max(2, 2 * x.m.COS)} PF.`, car: ['COS'] },
    'Tiratore Scelto': { r: 'Niente svantaggio a gittata lunga; ignori metà e tre quarti di copertura; con un\'arma a distanza puoi attaccare con −5 a colpire e +10 ai danni.' },
  };
  // Nomi usati nelle schede più vecchie o su altre traduzioni
  const ALIAS_TALENTI = { Mobile: 'Mobilità', 'Esperto delle Armature Medie': 'Maestro delle Armature Medie', 'Esperto delle Armature Pesanti': 'Maestro delle Armature Pesanti', 'Maestro di Armi Possenti': 'Maestro d\'Armi Possenti', 'Maestro delle Armi Possenti': 'Maestro d\'Armi Possenti', 'Maestro di Armi': 'Maestro d\'Armi', 'Maestro delle Armi ad Asta': 'Maestro delle Armi su Asta', 'Esperto di Scudi': 'Maestro degli Scudi', Duro: 'Robusto', 'Uccisore di Maghi': 'Sterminatore di Maghi' };

  // ---- Sottoclassi ----
  const colpoDivino = (tipo, k) => ({ l: 8, n: 'Colpo Divino', r: (x) => `Una volta per turno, un tuo colpo con un'arma infligge ${x.L >= 14 ? 2 : 1}d8 danni ${tipo} in più.`, colpo: { k, dadi: (x) => `${x.L >= 14 ? 2 : 1}d8`, tipo } });
  const INC_CH = 'incanalare-chierico', INC_PA = 'incanalare-paladino';
  const potenti = { l: 8, n: 'Incantesimi Potenti', r: (x) => `+${Math.max(0, x.m.SAG)} (Saggezza) ai danni dei trucchetti da chierico: già nei tiri.` };
  const sapiente = (nome, scuola) => ({ l: 2, n: nome, r: `Copiare un incantesimo di ${scuola} nel libro costa metà tempo e metà denaro.` });
  const ANIMALI = (a, l, o) => ({ Aquila: { r: a }, Lupo: { r: l }, Orso: { r: o } });
  // Antenato draconico: il tipo di danno
  const DRAGHI = { Argento: { r: 'freddo' }, Bianco: { r: 'freddo' }, Blu: { r: 'fulmine' }, Bronzo: { r: 'fulmine' }, Nero: { r: 'acido' }, Oro: { r: 'fuoco' }, Ottone: { r: 'fuoco' }, Rame: { r: 'acido' }, Rosso: { r: 'fuoco' }, Verde: { r: 'veleno' } };

  // Infusioni dell'Artefice (Tasha, riassunte): livello minimo, oggetto e cosa fa
  const INFUSIONI = {
    'Arma Incantata': { l: 2, r: (x) => `Arma semplice o da guerra: +${x.L >= 10 ? 2 : 1} ai tiri per colpire e per i danni.` },
    'Arma Ritornante': { l: 2, r: 'Arma semplice o da guerra con la proprietà lancio: +1 a colpire e ai danni, torna in mano dopo il lancio.' },
    'Colpo a Ripetizione': { l: 2, r: 'Arma con munizioni (sintonia): +1 a colpire e ai danni a distanza, ignora ricarica e crea da sola le munizioni.' },
    'Difesa Incantata': { l: 2, r: (x) => `Armatura o scudo: +${x.L >= 10 ? 2 : 1} alla CA.` },
    'Focus Arcano Incantato': { l: 2, r: (x) => `Verga, bastone o bacchetta (sintonia): +${x.L >= 10 ? 2 : 1} agli attacchi con incantesimo, che ignorano la mezza copertura.` },
    'Mente Aguzza': { l: 2, r: 'Armatura o veste, 4 cariche: fallito il TS per la concentrazione, 1 carica lo trasforma in successo; 1d4 cariche all’alba.' },
    'Replicare Oggetto Magico': { l: 2, r: 'Crea uno degli oggetti magici replicabili del tuo livello; si può imparare più volte, un oggetto ogni volta.' },
    'Servitore Omuncolo': { l: 2, r: (x) => `Gemma o cristallo da 100 mo: un omuncolo che agisce dopo di te (PF ${1 + x.m.INT + x.L}).` },
    'Anello Restituisci Incantesimi': { l: 6, r: 'Anello (sintonia): una volta al giorno recuperi uno slot di 3° livello o inferiore.' },
    'Arma Radiante': { l: 6, r: 'Arma semplice o da guerra (sintonia): +1, luce a comando; 4 cariche per accecare chi ti colpisce (TS Costituzione).' },
    'Armatura Resistente': { l: 6, r: 'Armatura (sintonia): resistenza a un tipo di danno scelto infondendola.' },
    'Scudo Repulsivo': { l: 6, r: 'Scudo (sintonia): +1 alla CA; 4 cariche per respingere di 4,5 m chi ti colpisce in mischia.' },
    'Stivali del Sentiero Tortuoso': { l: 6, r: 'Stivali (sintonia): azione bonus, ti teletrasporti fino a 4,5 m in uno spazio occupato nel turno.' },
    'Armatura della Forza Magica': { l: 2, r: 'Armatura (sintonia), 6 cariche: + mod. INT alle prove e ai TS di Forza, o reazione per non cadere prono.' },
    'Elmo della Consapevolezza': { l: 10, r: 'Elmo (sintonia): vantaggio all’iniziativa e non puoi essere sorpreso se non incapacitato.' },
    'Armatura Propulsiva Arcana': { l: 14, r: 'Armatura (sintonia): +1,5 m di velocità, guanti come armi da mischia (1d8 forza, lancio 6/18 m), sostituisce gli arti mancanti.' },
  };
  const SOTTO = {
    Artefice: {
      Alchimista: { re: /alchimist/i, inc: { 3: ['Parola Guaritrice', 'Raggio di Infermità'], 5: ['Freccia Acida di Melf', 'Sfera Infuocata'], 9: ['Forma Gassosa', 'Parola Guaritrice di Massa'], 13: ['Inaridire', 'Interdizione alla Morte'], 17: ['Nube Mortale', 'Rianimare Morti'] }, priv: [
        { l: 3, n: 'Competenza negli Strumenti', r: 'Scorte da alchimista (o un altro strumento da artigiano se l’avevi già).' },
        { l: 3, n: 'Elisir Sperimentale', r: (x) => `Dopo un riposo lungo crei ${x.L >= 15 ? 3 : x.L >= 6 ? 2 : 1} elisir (tira 1d6: guarigione 2d4 + ${x.m.INT}, rapidità +3 m, resilienza +1 CA, coraggio +1d4, volo 3 m, trasformazione). Altri spendendo uno slot.`, dadi: '1d6', et: 'elisir' },
        { l: 5, n: 'Alchemico Sapiente', r: (x) => `Con le scorte da alchimista come focus: +${Math.max(1, x.m.INT)} a un tiro di cure o di danni da acido, fuoco, necrotici o veleno.` },
        { l: 9, n: 'Reagenti Ristorativi', r: (x) => `Chi beve un tuo elisir ottiene 2d6 + ${Math.max(1, x.m.INT)} PF temporanei. Ristorare Inferiore senza slot.`, ris: { k: 'reagenti', nome: 'Ristorare Inferiore (Reagenti Ristorativi)', max: (x) => Math.max(1, x.m.INT), riposo: 'lungo' } },
        { l: 15, n: 'Maestria nella Chimica', r: 'Resistenza ad acido e veleno, immune ad avvelenato. Ristorare Superiore e Guarigione una volta ciascuno per riposo lungo, senza slot.' },
      ] },
      Armaiolo: { re: /armaiol/i, inc: { 3: ['Dardo Incantato', 'Onda Tonante'], 5: ['Frantumare', 'Immagine Speculare'], 9: ['Fulmine', 'Trama Ipnotica'], 13: ['Invisibilità Superiore', 'Scudo di Fuoco'], 17: ['Muro di Forza', 'Passapareti'] }, priv: [
        { l: 3, n: 'Strumenti del Mestiere', r: 'Armature pesanti (già contate) e strumenti da fabbro.' },
        { l: 3, n: 'Armatura Arcana', r: 'Azione: l’armatura indossata diventa arcana: niente requisito di Forza, focus da incantatore, non si toglie contro la tua volontà.' },
        { l: 3, n: 'Modello di Armatura', r: (x) => `Guardiano: guanti del tuono 1d8 tuono (svantaggio agli attacchi contro altri), Campo Difensivo azione bonus ${x.L} PF temporanei. Infiltrato: lanciatore di fulmini 1d6 fulmine (27/90 m, +1d6 una volta per turno), +1,5 m di velocità, vantaggio a Furtività. Attacchi con INT.`,
          ris: { k: 'campo-difensivo', nome: 'Campo Difensivo (Guardiano)', max: (x) => x.comp, riposo: 'lungo' }, temp: (x) => x.L },
        { l: 5, n: 'Attacco Extra', r: 'Due attacchi con l’azione di Attacco.' },
        { l: 9, n: 'Modifiche all’Armatura', r: 'L’armatura conta come quattro oggetti per le infusioni (corazza, stivali, elmo, arma) e due infusioni in più, solo su di essa.' },
        { l: 15, n: 'Armatura Perfezionata', r: (x) => `Guardiano: reazione quando una creatura Enorme o più piccola finisce il turno entro 9 m: TS Forza CD ${x.cd('INT')} o la attiri di 7,5 m e, se arriva entro 1,5 m, la attacchi. Infiltrato: chi è colpito dal lanciatore di fulmini brilla e ha svantaggio contro di te; il prossimo attacco contro di lui ha vantaggio e +1d6 fulmine.`,
          ris: { k: 'armatura-perfezionata', nome: 'Armatura Perfezionata (reazione del Guardiano)', max: (x) => x.comp, riposo: 'lungo' } },
      ] },
      Artigliere: { re: /artiglier/i, inc: { 3: ['Onda Tonante', 'Scudo'], 5: ['Frantumare', 'Raggio Rovente'], 9: ['Muro di Vento', 'Palla di Fuoco'], 13: ['Muro di Fuoco', 'Tempesta di Ghiaccio'], 17: ['Cono di Freddo', 'Muro di Forza'] }, priv: [
        { l: 3, n: 'Competenza negli Strumenti', r: 'Strumenti da intagliatore.' },
        { l: 3, n: 'Cannone Occulto', r: (x) => `Azione: crei un cannone (CA 18, ${5 * x.L} PF) per 1 ora; azione bonus per attivarlo. Balista della Forza: attacco con incantesimo ${x.L >= 9 ? '3d8' : '2d8'} forza e spinge 1,5 m. Lanciafiamme: cono 4,5 m, TS Destrezza CD ${x.cd('INT')}, ${x.L >= 9 ? '3d8' : '2d8'} fuoco. Protettore: 1d8 + ${Math.max(1, x.m.INT)} PF temporanei entro 3 m. Altri cannoni spendendo uno slot.`,
          ris: { k: 'cannone', nome: 'Cannone Occulto (senza slot)', max: 1, riposo: 'lungo' } },
        { l: 5, n: 'Arma da Fuoco Arcana', r: 'Bacchetta, bastone o verga incisa: +1d8 a un tiro di danni degli incantesimi da artefice lanciati con essa.' },
        { l: 9, n: 'Cannone Esplosivo', r: (x) => `I danni del cannone salgono di 1d8 (già scritti). Azione: lo fai esplodere entro 18 m, TS Destrezza CD ${x.cd('INT')}, 3d8 forza entro 6 m.` },
        { l: 15, n: 'Posizione Fortificata', r: 'Mezza copertura entro 3 m dal cannone; puoi avere due cannoni e attivarli con la stessa azione bonus.' },
      ] },
      'Fabbro da Battaglia': { re: /fabbro/i, inc: { 3: ['Eroismo', 'Scudo'], 5: ['Punizione Marchiante', 'Vincolo di Interdizione'], 9: ['Aura di Vitalità', 'Evoca Raffica'], 13: ['Aura di Purezza', 'Scudo di Fuoco'], 17: ['Punizione Esiliante', 'Cura Ferite di Massa'] }, priv: [
        { l: 3, n: 'Competenza negli Strumenti', r: 'Strumenti da fabbro.' },
        { l: 3, n: 'Pronto alla Battaglia', r: 'Armi da guerra (già contate); con le armi magiche usi INT per colpire e per i danni.' },
        { l: 3, n: 'Difensore d’Acciaio', r: (x) => `Costrutto Medio, agisce dopo di te: CA 15, ${2 + x.m.INT + 5 * x.L} PF, Squarcio Potenziato 1d8 + ${x.comp} forza (attacco +${x.comp + x.m.INT}), reazione per dare svantaggio a un attacco vicino, ripara 2d8 + ${x.comp} PF tre volte al giorno.` },
        { l: 5, n: 'Attacco Extra', r: 'Due attacchi con l’azione di Attacco.' },
        { l: 9, n: 'Scarica Arcana', r: (x) => `Colpendo con un’arma magica (tua o del difensore): ${x.L >= 15 ? '4d6' : '2d6'} danni da forza, oppure curi una creatura entro 9 m dal bersaglio di ${x.L >= 15 ? '4d6' : '2d6'}.`,
          ris: { k: 'scarica-arcana', max: (x) => Math.max(1, x.m.INT), riposo: 'lungo' }, dadi: (x) => (x.L >= 15 ? '4d6' : '2d6'), et: 'forza o cure' },
        { l: 15, n: 'Difensore Migliorato', r: 'Scarica Arcana a 4d6 (già scritto); il difensore ha +2 alla CA e la sua reazione infligge 1d4 + INT forza a chi attacca.' },
      ] },
    },
    Barbaro: {
      'Cammino del Berserker': { re: /berserker/i, priv: [
        { l: 3, n: 'Frenesia', r: 'Entrando in ira puoi entrare in frenesia: un attacco in mischia come azione bonus in ogni turno; quando l\'ira finisce, un livello di indebolimento.' },
        { l: 6, n: 'Ira Incontenibile', r: 'In ira non puoi essere affascinato o spaventato; se lo eri, l\'effetto è sospeso.' },
        { l: 10, n: 'Presenza Intimidatoria', r: (x) => `Azione, entro 9 m: TS Saggezza CD ${x.cd('CAR')} o è spaventato fino alla fine del tuo prossimo turno (si prolunga con altre azioni). Se riesce, immune per 24 ore.` },
        { l: 14, n: 'Ritorsione', r: 'Reazione quando ti ferisce una creatura entro 1,5 m: un attacco in mischia contro di lei.' },
      ] },
      'Cammino del Combattente Totemico': { re: /totemic|totem/i, priv: [
        { l: 3, n: 'Cercatore di Spiriti', r: 'Lanci percezione delle bestie e parlare con gli animali, solo come rituali.' },
        { l: 3, n: 'Spirito Totemico', r: 'In ira, secondo l\'animale scelto.', scelta: { k: 'totem3', et: 'Animale', quante: 1, da: ANIMALI('Senza armatura pesante: svantaggio agli attacchi di opportunità contro di te e Scatto come azione bonus.', 'I tuoi amici hanno vantaggio in mischia contro i nemici entro 1,5 m da te.', 'Resistenza a tutti i danni tranne quelli psichici.') } },
        { l: 6, n: 'Aspetto della Bestia', r: 'Un beneficio sempre attivo.', scelta: { k: 'totem6', et: 'Animale', quante: 1, da: ANIMALI('Vedi dettagli fino a 1,5 km; la luce fioca non dà svantaggio alla Percezione.', 'Segui le tracce a passo veloce e ti muovi furtivo a passo normale.', 'Capacità di trasporto doppia; vantaggio alla Forza per spingere, tirare, sollevare o spezzare.') } },
        { l: 10, n: 'Viandante Spirituale', r: 'Lanci comunione con la natura, solo come rituale.' },
        { l: 14, n: 'Sintonia Totemica', r: 'In ira, secondo l\'animale scelto.', scelta: { k: 'totem14', et: 'Animale', quante: 1, da: ANIMALI('Voli alla tua velocità (a fine turno devi avere un appoggio).', 'Colpendo in mischia, azione bonus per gettare prono chi è Grande o più piccolo.', 'I nemici entro 1,5 m hanno svantaggio ad attaccare altri che non siano te.') } },
      ] },
    },
    Bardo: {
      'Collegio della Sapienza': { re: /sapienza/i, priv: [
        { l: 3, n: 'Competenze Bonus', r: 'Competenza in tre abilità a scelta.', scelta: { k: 'sapienza', et: 'Abilità', quante: 3, da: ABILITA, abil: 1 } },
        { l: 3, n: 'Parole Taglienti', r: 'Reazione, entro 18 m: togli il dado di Ispirazione da un tiro per colpire, una prova o un tiro per i danni.', usa: ['ispirazione', 1], dadi: (x) => x.ispirazione, et: 'da togliere al tiro della creatura' },
        { l: 6, n: 'Segreti Magici Aggiuntivi', r: 'Due incantesimi da qualsiasi classe, oltre a quelli conosciuti (già contati).' },
        { l: 14, n: 'Abilità Impareggiabile', r: 'Spendi un\'Ispirazione per sommare il dado a una tua prova di caratteristica.', usa: ['ispirazione', 1], dadi: (x) => x.ispirazione, et: 'da sommare alla tua prova' },
      ] },
      'Collegio del Valore': { re: /valore/i, priv: [
        { l: 3, n: 'Competenze Bonus', r: 'Armature medie, scudi e armi da guerra (già contate).' },
        { l: 3, n: 'Ispirazione in Combattimento', r: 'Chi ha il tuo dado può sommarlo ai danni di un\'arma o, con la reazione, alla CA contro un attacco.' },
        { l: 6, n: 'Attacco Extra', r: 'Due attacchi con l\'azione di Attacco.' },
        { l: 14, n: 'Magia da Battaglia', r: 'Lanciato un incantesimo da bardo con l\'azione, un attacco con un\'arma come azione bonus.' },
      ] },
    },
    Chierico: {
      'Dominio della Conoscenza': { re: /conoscenza/i, inc: { 1: ['Comando', 'Identificare'], 3: ['Presagio', 'Suggestione'], 5: ['Anti-Individuazione', 'Parlare con i Morti'], 7: ['Confusione', 'Occhio Arcano'], 9: ['Conoscenza delle Leggende', 'Scrutare'] }, priv: [
        { l: 1, n: 'Benedizioni della Conoscenza', r: 'Due linguaggi; competenza doppia in due abilità.', scelta: { k: 'conoscenza', et: 'Abilità', quante: 2, da: ['Arcano', 'Natura', 'Religione', 'Storia'], abil: 2 } },
        { l: 2, n: 'Conoscenze Secolari', r: 'Azione: per 10 minuti competenza in un\'abilità o uno strumento.', usa: [INC_CH, 1] },
        { l: 6, n: 'Lettura del Pensiero', r: (x) => `Azione, entro 18 m: TS Saggezza CD ${x.cdInc} o per 1 minuto ne leggi i pensieri; puoi chiudere l'effetto lanciando suggestione senza slot (fallisce il TS). Se lo supera, non puoi ritentare con lei fino al tuo riposo lungo.`, usa: [INC_CH, 1] },
        potenti,
        { l: 17, n: 'Visioni del Passato', r: 'Meditando vedi eventi legati a un oggetto o a un luogo, fino a tanti giorni quanto la tua Saggezza.', ris: { k: 'visioni', max: 1, riposo: 'breve' } },
      ] },
      'Dominio della Guerra': { re: /guerra/i, inc: { 1: ['Favore Divino', 'Scudo della Fede'], 3: ['Arma Magica', 'Arma Spirituale'], 5: ['Guardiani Spirituali', 'Manto del Crociato'], 7: ['Libertà di Movimento', 'Pelle di Pietra'], 9: ['Blocca Mostri', 'Colpo Infuocato'] }, priv: [
        { l: 1, n: 'Competenze Bonus', r: 'Armi da guerra e armature pesanti (già contate).' },
        { l: 1, n: 'Sacerdote di Guerra', r: 'Con l\'azione di Attacco, un attacco con un\'arma come azione bonus.', ris: { k: 'sacerdote', max: (x) => min1(x.m.SAG), riposo: 'lungo' } },
        { l: 2, n: 'Colpo Guidato', r: '+10 a un tuo tiro per colpire, dopo averlo visto.', usa: [INC_CH, 1] },
        { l: 6, n: 'Benedizione del Dio della Guerra', r: 'Reazione: +10 al tiro per colpire di una creatura entro 9 m.', usa: [INC_CH, 1] },
        colpoDivino('dello stesso tipo dell\'arma', 'divino'),
        { l: 17, n: 'Avatar della Battaglia', r: 'Resistenza ai danni contundenti, perforanti e taglienti delle armi non magiche.' },
      ] },
      'Dominio dell\'Inganno': { re: /inganno/i, inc: { 1: ['Camuffare Se Stesso', 'Charme su Persone'], 3: ['Immagine Speculare', 'Passare Senza Tracce'], 5: ['Dissolvi Magie', 'Intermittenza'], 7: ['Metamorfosi', 'Porta Dimensionale'], 9: ['Dominare Persone', 'Modificare Memoria'] }, priv: [
        { l: 1, n: 'Benedizione dell\'Ingannatore', r: 'Azione: tocchi un altro, che per 1 ora ha vantaggio a Furtività.' },
        { l: 2, n: 'Invocare Duplicato', r: 'Azione: un duplicato illusorio entro 9 m per 1 minuto (concentrazione); lanci da lì e hai vantaggio a colpire chi siete entrambi entro 1,5 m. Con un\'azione bonus lo sposti fino a 9 m, restando entro 36 m da te.', usa: [INC_CH, 1] },
        { l: 6, n: 'Manto di Ombre', r: 'Azione: invisibile fino alla fine del tuo prossimo turno, se non attacchi e non lanci.', usa: [INC_CH, 1] },
        colpoDivino('da veleno', 'divino'),
        { l: 17, n: 'Duplicato Migliorato', r: 'Fino a quattro duplicati; con un\'azione bonus ne muovi quanti vuoi.' },
      ] },
      'Dominio della Luce': { re: /luce/i, trucchetti: ['Luce'], inc: { 1: ['Luminescenza', 'Mani Brucianti'], 3: ['Raggio Rovente', 'Sfera Infuocata'], 5: ['Luce Diurna', 'Palla di Fuoco'], 7: ['Guardiano della Fede', 'Muro di Fuoco'], 9: ['Colpo Infuocato', 'Scrutare'] }, priv: [
        { l: 1, n: 'Trucchetto Bonus', r: 'Conosci luce.' },
        { l: 1, n: 'Lampo di Interdizione', r: 'Reazione: svantaggio all\'attacco di una creatura entro 9 m contro di te.', ris: { k: 'lampo', max: (x) => min1(x.m.SAG), riposo: 'lungo' } },
        { l: 2, n: 'Fulgore dell\'Alba', r: (x) => `Azione: dissolvi l'oscurità magica entro 9 m; i nemici lì subiscono i danni, metà con un TS Costituzione CD ${x.cdInc}.`, usa: [INC_CH, 1], dadi: (x) => `2d10+${x.L}`, et: 'danni radiosi' },
        { l: 6, n: 'Lampo Migliorato', r: 'Usi Lampo di Interdizione anche quando è attaccato un altro.' },
        potenti,
        { l: 17, n: 'Corona di Luce', r: 'Azione: per 1 minuto luce intensa entro 18 m; lì i nemici hanno svantaggio ai TS contro incantesimi di fuoco o radiosi.' },
      ] },
      'Dominio della Natura': { re: /natura/i, inc: { 1: ['Amicizia con gli Animali', 'Parlare con gli Animali'], 3: ['Crescita di Spine', 'Pelle Coriacea'], 5: ['Crescita Vegetale', 'Muro di Vento'], 7: ['Dominare Bestie', 'Rampicante Afferrante'], 9: ['Piaga degli Insetti', 'Traslazione Arborea'] }, priv: [
        { l: 1, n: 'Accolito della Natura', r: 'Un trucchetto da druido e competenza in un\'abilità.', scelta: { k: 'natura', et: 'Abilità', quante: 1, da: ['Addestrare Animali', 'Natura', 'Sopravvivenza'], abil: 1 } },
        { l: 1, n: 'Competenza Bonus', r: 'Armature pesanti (già contate).' },
        { l: 2, n: 'Charme su Animali e Vegetali', r: (x) => `Azione: bestie e vegetali entro 9 m, TS Saggezza CD ${x.cdInc} o affascinati per 1 minuto o finché non subiscono danni.`, usa: [INC_CH, 1] },
        { l: 6, n: 'Mitigare Elementi', r: 'Reazione, entro 9 m: resistenza ai danni da acido, freddo, fulmine, fuoco o tuono appena subiti.' },
        colpoDivino('da freddo, fulmine o fuoco', 'divino'),
        { l: 17, n: 'Maestro della Natura', r: 'Azione bonus: comandi gli animali e i vegetali che hai affascinato.' },
      ] },
      'Dominio della Tempesta': { re: /tempesta/i, inc: { 1: ['Nube di Nebbia', 'Onda Tonante'], 3: ['Folata di Vento', 'Frantumare'], 5: ['Invocare il Fulmine', 'Tempesta di Nevischio'], 7: ['Controllare Acqua', 'Tempesta di Ghiaccio'], 9: ['Onda Distruttiva', 'Piaga degli Insetti'] }, priv: [
        { l: 1, n: 'Competenze Bonus', r: 'Armi da guerra e armature pesanti (già contate).' },
        { l: 1, n: 'Collera della Tempesta', r: (x) => `Reazione quando ti colpisce una creatura entro 1,5 m: danni da fulmine o tuono, metà con un TS Destrezza CD ${x.cdInc}.`, ris: { k: 'collera', max: (x) => min1(x.m.SAG), riposo: 'lungo' }, dadi: '2d8', et: 'danni da fulmine o tuono' },
        { l: 2, n: 'Collera Distruttiva', r: 'I danni da fulmine o tuono che stai tirando sono al massimo.', usa: [INC_CH, 1] },
        { l: 6, n: 'Colpo del Tuono e del Fulmine', r: 'Quando infliggi danni da fulmine a chi è Grande o più piccolo puoi spingerlo di 3 m.' },
        colpoDivino('da tuono', 'divino'),
        { l: 17, n: 'Nato dalla Tempesta', r: 'Voli alla tua velocità quando non sei sottoterra o al chiuso.' },
      ] },
      'Dominio della Vita': { re: /vita/i, inc: { 1: ['Benedizione', 'Cura Ferite'], 3: ['Arma Spirituale', 'Ristorare Inferiore'], 5: ['Faro di Speranza', 'Rinascita'], 7: ['Guardiano della Fede', 'Interdizione alla Morte'], 9: ['Cura Ferite di Massa', 'Rianimare Morti'] }, priv: [
        { l: 1, n: 'Competenza Bonus', r: 'Armature pesanti (già contate).' },
        { l: 1, n: 'Discepolo della Vita', r: 'I tuoi incantesimi curano 2 + il livello dello slot PF in più: già nei tiri.' },
        { l: 2, n: 'Preservare Vita', r: (x) => `Azione: dividi ${5 * x.L} PF tra creature entro 9 m, senza superare metà dei loro PF massimi (non costrutti e non morti).`, usa: [INC_CH, 1] },
        { l: 6, n: 'Guaritore Benedetto', r: 'Quando curi un altro con un incantesimo di 1° o più, recuperi anche tu 2 + il livello dello slot PF.' },
        colpoDivino('radiosi', 'divino'),
        { l: 17, n: 'Guarigione Suprema', r: 'I dadi delle cure dei tuoi incantesimi danno sempre il massimo: già nei tiri.' },
      ] },
    },
    Druido: {
      'Circolo della Terra': { re: /terra/i, terre: {
        Artico: { 3: ['Blocca Persone', 'Crescita di Spine'], 5: ['Lentezza', 'Tempesta di Nevischio'], 7: ['Libertà di Movimento', 'Tempesta di Ghiaccio'], 9: ['Comunione con la Natura', 'Cono di Freddo'] },
        Costa: { 3: ['Immagine Speculare', 'Passo Velato'], 5: ['Camminare sull\'Acqua', 'Respirare sott\'Acqua'], 7: ['Controllare Acqua', 'Libertà di Movimento'], 9: ['Evoca Elementale', 'Scrutare'] },
        Deserto: { 3: ['Sfocatura', 'Silenzio'], 5: ['Creare Cibo e Acqua', 'Protezione dall\'Energia'], 7: ['Inaridire', 'Terreno Illusorio'], 9: ['Muro di Pietra', 'Piaga degli Insetti'] },
        Foresta: { 3: ['Movimenti del Ragno', 'Pelle Coriacea'], 5: ['Crescita Vegetale', 'Invocare il Fulmine'], 7: ['Divinazione', 'Libertà di Movimento'], 9: ['Comunione con la Natura', 'Traslazione Arborea'] },
        Montagna: { 3: ['Crescita di Spine', 'Movimenti del Ragno'], 5: ['Fondersi nella Pietra', 'Fulmine'], 7: ['Pelle di Pietra', 'Scolpire Pietra'], 9: ['Muro di Pietra', 'Passapareti'] },
        Palude: { 3: ['Freccia Acida di Melf', 'Oscurità'], 5: ['Camminare sull\'Acqua', 'Nube Maleodorante'], 7: ['Libertà di Movimento', 'Localizza Creatura'], 9: ['Piaga degli Insetti', 'Scrutare'] },
        Prateria: { 3: ['Invisibilità', 'Passare Senza Tracce'], 5: ['Luce Diurna', 'Velocità'], 7: ['Divinazione', 'Libertà di Movimento'], 9: ['Piaga degli Insetti', 'Sogno'] },
        Underdark: { 3: ['Movimenti del Ragno', 'Ragnatela'], 5: ['Forma Gassosa', 'Nube Maleodorante'], 7: ['Invisibilità Superiore', 'Scolpire Pietra'], 9: ['Nube Mortale', 'Piaga degli Insetti'] },
      }, trucchettiExtra: 1, priv: [
        { l: 2, n: 'Trucchetto Bonus', r: 'Un trucchetto da druido in più (già contato).' },
        { l: 2, n: 'Recupero Naturale', r: (x) => `In un riposo breve recuperi slot per un totale di ${Math.ceil(x.L / 2)} ${Math.ceil(x.L / 2) === 1 ? 'livello' : 'livelli'} (nessuno di 6° o più).`, ris: { k: 'recupero-naturale', max: 1, riposo: 'lungo' } },
        { l: 3, n: 'Incantesimi del Circolo', r: 'Secondo il territorio: sempre preparati, fuori dal conteggio.', scelta: { k: 'terra', et: 'Territorio', quante: 1, da: ['Artico', 'Costa', 'Deserto', 'Foresta', 'Montagna', 'Palude', 'Prateria', 'Underdark'] } },
        { l: 6, n: 'Andatura sul Territorio', r: 'Il terreno difficile non magico e i vegetali non ti rallentano; vantaggio ai TS contro i vegetali magici che ostacolano.' },
        { l: 10, n: 'Interdizione della Natura', r: 'Elementali e folletti non possono affascinarti o spaventarti; immune a veleni e malattie.' },
        { l: 14, n: 'Rifugio della Natura', r: (x) => `Bestie e vegetali che ti attaccano: TS Saggezza CD ${x.cdInc} o cambiano bersaglio (o mancano). Chi lo supera è immune per 24 ore.` },
      ] },
      'Circolo della Luna': { re: /luna/i, priv: [
        { l: 2, n: 'Forma Selvatica da Combattimento', r: 'Forma Selvatica come azione bonus; trasformato, azione bonus e uno slot per recuperare 1d8 PF per livello dello slot.' },
        { l: 2, n: 'Forme del Circolo', r: (x) => `Bestie fino a grado di sfida ${x.L >= 6 ? Math.floor(x.L / 3) : 1}.` },
        { l: 6, n: 'Colpo Primordiale', r: 'In forma bestiale i tuoi attacchi contano come magici.' },
        { l: 10, n: 'Forma Selvatica Elementale', r: 'Con due usi diventi un elementale di acqua, aria, fuoco o terra: lo scegli in «Forma Selvatica».' },
        { l: 14, n: 'Mille Forme', r: 'Lanci alterare se stesso a volontà.' },
      ] },
    },
    Guerriero: {
      Campione: { re: /campione/i, priv: [
        { l: 3, n: 'Critico Migliorato', r: 'Critico con 19–20 (già nei tiri).' },
        { l: 7, n: 'Atleta Straordinario', r: 'Metà competenza alle prove fisiche senza competenza (già contata); salto in lungo più 30 cm per punto di Forza.' },
        { l: 10, n: 'Stile di Combattimento Aggiuntivo', r: 'Un secondo stile: si sceglie negli attacchi.' },
        { l: 15, n: 'Critico Superiore', r: 'Critico con 18–20 (già nei tiri).' },
        { l: 18, n: 'Sopravvissuto', r: 'All\'inizio di ogni turno, con metà PF o meno e almeno 1, recuperi PF.', cura: (x) => 5 + x.m.COS, seMeta: true },
      ] },
      'Maestro di Battaglia': { re: /maestro di battaglia/i, priv: [
        { l: 3, n: 'Superiorità in Combattimento', r: (x) => `Manovre alimentate dai dadi di superiorità; una per attacco. CD delle manovre ${Math.max(x.cd('FOR'), x.cd('DES'))}.`, ris: { k: 'superiorita', nome: 'Dadi di Superiorità', max: (x) => (x.L >= 15 ? 6 : x.L >= 7 ? 5 : 4), riposo: 'breve', nota: (x) => `d${x.L >= 18 ? 12 : x.L >= 10 ? 10 : 8} · CD manovre ${Math.max(x.cd('FOR'), x.cd('DES'))}`, muto: true }, scelta: { k: 'manovre', et: 'Manovre', quante: (x) => (x.L >= 15 ? 9 : x.L >= 10 ? 7 : x.L >= 7 ? 5 : 3), da: MANOVRE } },
        { l: 3, n: 'Studioso di Guerra', r: 'Competenza in un tipo di strumenti da artigiano.' },
        { l: 7, n: 'Conosci il Tuo Nemico', r: 'Osservando una creatura per 1 minuto sai se è pari, superiore o inferiore a te in due tratti (FOR, DES, COS, CA, PF, livelli).' },
        { l: 10, n: 'Superiorità in Combattimento Migliorata', r: 'I dadi diventano d10 (già contato).' },
        { l: 15, n: 'Implacabile', r: 'Tirando l\'iniziativa senza dadi di superiorità ne recuperi uno.' },
        { l: 18, n: 'Superiorità in Combattimento Migliorata', r: 'I dadi diventano d12 (già contato).' },
      ] },
      'Cavaliere Mistico': { re: /cavaliere mistico/i, priv: [
        { l: 3, n: 'Incantesimi', r: 'Dalla lista del mago, soprattutto abiurazione e invocazione (di qualsiasi scuola al 3°, 8°, 14° e 20°).' },
        { l: 3, n: 'Arma Vincolata', r: 'Con un rituale di 1 ora vincoli fino a due armi: non puoi esserne disarmato e le richiami in mano con un\'azione bonus.' },
        { l: 7, n: 'Magia da Guerra', r: 'Lanciato un trucchetto con l\'azione, un attacco con un\'arma come azione bonus.' },
        { l: 10, n: 'Colpo Mistico', r: 'Chi colpisci con un\'arma ha svantaggio al prossimo TS contro un tuo incantesimo, entro la fine del tuo prossimo turno.' },
        { l: 15, n: 'Carica Arcana', r: 'Con Azione Impetuosa ti teletrasporti fino a 9 m.' },
        { l: 18, n: 'Magia da Guerra Migliorata', r: 'L\'attacco bonus vale dopo qualsiasi incantesimo lanciato con l\'azione.' },
      ] },
    },
    Ladro: {
      Furfante: { re: /furfante|^\s*ladro\s*$/i, priv: [
        { l: 3, n: 'Mani Veloci', r: 'Con Azione Scaltra: Rapidità di Mano, arnesi da scasso o Usare un Oggetto.' },
        { l: 3, n: 'Lavoro al Secondo Piano', r: 'Scalare non costa movimento in più; salto in lungo più 30 cm per punto di Destrezza.' },
        { l: 9, n: 'Furtività Suprema', r: 'Vantaggio a Furtività se nel turno ti muovi di metà velocità o meno.' },
        { l: 13, n: 'Usare Oggetto Magico', r: 'Ignori i requisiti di classe, razza e livello degli oggetti magici.' },
        { l: 17, n: 'Riflessi da Furfante', r: 'Nel primo round hai due turni: il secondo alla tua iniziativa meno 10 (non se sei sorpreso).' },
      ] },
      Assassino: { re: /assassin/i, priv: [
        { l: 3, n: 'Competenze Bonus', r: 'Trucchi per il camuffamento e sostanze da avvelenatore.' },
        { l: 3, n: 'Assassinare', r: 'Vantaggio contro chi non ha ancora agito nello scontro; ogni colpo contro chi è sorpreso è un critico.' },
        { l: 9, n: 'Maestro Infiltrato', r: 'Con 7 giorni e 25 mo crei un\'identità fittizia credibile.' },
        { l: 13, n: 'Impostore', r: 'Dopo 3 ore di studio imiti voce, scrittura e modi di una persona; vantaggio a Inganno contro chi sospetta.' },
        { l: 17, n: 'Colpo Mortale', r: (x) => `Chi colpisci mentre è sorpreso: TS Costituzione CD ${x.cd('DES')} o subisce danni doppi.` },
      ] },
      'Mistificatore Arcano': { re: /mistificatore/i, trucchetti: ['Mano Magica'], contaTrucchetti: true, priv: [
        { l: 3, n: 'Incantesimi', r: 'Mano magica e altri dalla lista del mago, soprattutto ammaliamento e illusione (di qualsiasi scuola al 3°, 8°, 14° e 20°).' },
        { l: 3, n: 'Gioco di Prestigio della Mano Magica', r: 'La mano può essere invisibile, mettere o togliere oggetti addosso agli altri e usare gli arnesi da scasso; la comandi con Azione Scaltra.' },
        { l: 9, n: 'Imboscata Magica', r: 'Se sei nascosto da chi bersagli, ha svantaggio ai TS contro quell\'incantesimo nel turno.' },
        { l: 13, n: 'Ingannatore Versatile', r: 'Azione bonus: vantaggio contro una creatura entro 1,5 m dalla mano magica fino a fine turno.' },
        { l: 17, n: 'Ladro di Incantesimi', r: (x) => `Reazione a un incantesimo che ti riguarda: TS con la caratteristica da incantatore CD ${x.cdInc} o l'effetto su di te è annullato e per 8 ore lo conosci tu.`, ris: { k: 'ladro-inc', max: 1, riposo: 'lungo' } },
      ] },
    },
    Mago: {
      'Scuola di Abiurazione': { re: /abiurazione/i, priv: [
        sapiente('Abiuratore Sapiente', 'abiurazione'),
        { l: 2, n: 'Interdizione Arcana', r: 'Lanciando un incantesimo di abiurazione di 1° o più crei una protezione che subisce i danni al posto tuo; altri incantesimi così le ridanno il doppio del loro livello. Segna i suoi PF nelle risorse.', ris: { k: 'interdizione', nome: 'Interdizione Arcana', max: (x) => Math.max(1, 2 * x.L + x.m.INT), riposo: 'lungo', nota: 'PF della protezione', muto: true, numero: true } },
        { l: 6, n: 'Interdizione Proiettata', r: 'Reazione: la protezione assorbe i danni di una creatura entro 9 m.' },
        { l: 10, n: 'Abiurazione Migliorata', r: (x) => `+${x.comp} alle prove di caratteristica degli incantesimi di abiurazione (controincantesimo, dissolvi magie).` },
        { l: 14, n: 'Resistenza agli Incantesimi', r: 'Vantaggio ai TS contro incantesimi e resistenza ai loro danni.' },
      ] },
      'Scuola di Ammaliamento': { re: /ammaliamento/i, priv: [
        sapiente('Ammaliatore Sapiente', 'ammaliamento'),
        { l: 2, n: 'Sguardo Ipnotico', r: (x) => `Azione, entro 1,5 m: TS Saggezza CD ${x.cdInc} o è affascinato, incapacitato e fermo fino alla fine del tuo prossimo turno (si prolunga con altre azioni; finisce se subisce danni o vi allontanate). Poi non funziona più su di lui fino al tuo riposo lungo.` },
        { l: 6, n: 'Fascino Istintivo', r: (x) => `Reazione a un attacco entro 9 m contro di te: TS Saggezza CD ${x.cdInc} o colpisce la creatura a lui più vicina. Se lo supera, non puoi ritentare con lui fino al tuo riposo lungo.` },
        { l: 10, n: 'Ammaliamento Condiviso', r: 'Un incantesimo di ammaliamento di 1° o più con un solo bersaglio ne prende due.' },
        { l: 14, n: 'Alterare Ricordi', r: (x) => `Chi affascini può non accorgersene; con un'azione: TS Intelligenza CD ${x.cdInc} o dimentica fino a ${Math.max(1, 1 + x.m.CAR)} ore.` },
      ] },
      'Scuola di Divinazione': { re: /divinazione/i, priv: [
        sapiente('Divinatore Sapiente', 'divinazione'),
        { l: 2, n: 'Portento', r: (x) => `Dopo un riposo lungo tiri ${x.L >= 14 ? 'tre' : 'due'} d20: uno di quei risultati può sostituire un attacco, un TS o una prova di chi vedi, deciso prima del tiro (uno per turno).`, portento: (x) => (x.L >= 14 ? 3 : 2) },
        { l: 6, n: 'Divinazione Esperta', r: 'Lanciando un incantesimo di divinazione di 2° o più recuperi uno slot speso di livello inferiore (massimo 5°).' },
        { l: 10, n: 'Terzo Occhio', r: 'Azione, fino al prossimo riposo: leggere ogni linguaggio, scurovisione 18 m, vedere l\'invisibile entro 3 m o il Piano Etereo entro 18 m.', ris: { k: 'terzo-occhio', max: 1, riposo: 'breve' } },
        { l: 14, n: 'Portento Superiore', r: 'Tre d20 invece di due (già contato).' },
      ] },
      'Scuola di Evocazione': { re: /evocazione/i, priv: [
        sapiente('Evocatore Sapiente', 'evocazione'),
        { l: 2, n: 'Evocazione Minore', r: 'Azione: crei per 1 ora un oggetto non magico già visto, fino a 90 cm e 5 kg.' },
        { l: 6, n: 'Trasposizione Benevola', r: 'Azione: ti teletrasporti fino a 9 m, o scambi il posto con una creatura consenziente. Torna anche lanciando un incantesimo di evocazione di 1° o più.', ris: { k: 'trasposizione', max: 1, riposo: 'lungo' } },
        { l: 10, n: 'Evocazione Focalizzata', r: 'I danni non interrompono la concentrazione sui tuoi incantesimi di evocazione.' },
        { l: 14, n: 'Evocazioni Perduranti', r: 'Le creature che evochi o crei con un incantesimo di evocazione hanno 30 PF temporanei.' },
      ] },
      'Scuola di Illusione': { re: /illusione/i, trucchetti: ['Illusione Minore'], priv: [
        sapiente('Illusionista Sapiente', 'illusione'),
        { l: 2, n: 'Illusione Minore Migliorata', r: 'Conosci illusione minore, fuori dal conteggio, e crei insieme suono e immagine. Se la conoscevi già, un altro trucchetto da mago.' },
        { l: 6, n: 'Illusioni Duttili', r: 'Azione: cambi un\'illusione che dura almeno 1 minuto e che vedi.' },
        { l: 10, n: 'Sosia Illusorio', r: 'Reazione a un attacco contro di te: ti manca.', ris: { k: 'sosia', max: 1, riposo: 'breve' } },
        { l: 14, n: 'Realtà Illusoria', r: 'Azione bonus: un oggetto inanimato della tua illusione diventa reale per 1 minuto (non può ferire).' },
      ] },
      'Scuola di Invocazione': { re: /\binvocazione/i, priv: [
        sapiente('Invocatore Sapiente', 'invocazione'),
        { l: 2, n: 'Plasmare Incantesimi', r: 'Nei tuoi incantesimi di invocazione proteggi 1 + il livello dell\'incantesimo creature: superano il TS e non subiscono i danni dimezzati.' },
        { l: 6, n: 'Trucchetto Potente', r: 'Chi supera il TS contro un tuo trucchetto subisce comunque metà danni: già nelle note dei tiri.' },
        { l: 10, n: 'Invocazione Potente', r: (x) => `+${Math.max(0, x.m.INT)} (Intelligenza) a un tiro per i danni di un incantesimo di invocazione da mago: già nei tiri.` },
        { l: 14, n: 'Saturazione Magica', r: 'Danni massimi con un incantesimo da mago dal 1° al 5°. Dalla seconda volta tra due riposi lunghi: 2d12 danni necrotici a te per livello dell\'incantesimo, e 1d12 in più ogni volta successiva.', ris: { k: 'saturazione', max: 1, riposo: 'lungo', nota: 'uso senza danni' } },
      ] },
      'Scuola di Necromanzia': { re: /ne[cg]romanzia/i, priv: [
        sapiente('Negromante Sapiente', 'necromanzia'),
        { l: 2, n: 'Raccolto Macabro', r: 'Una volta per turno, uccidendo con un incantesimo di 1° o più recuperi PF pari al doppio del suo livello (il triplo se è di necromanzia; non con costrutti e non morti).' },
        { l: 6, n: 'Servitori Non Morti', r: (x) => `Animare morti nel libro, con un bersaglio in più; i non morti che crei hanno +${x.L} PF massimi e +${x.comp} ai danni con le armi.` },
        { l: 10, n: 'Impervio alla Non Morte', r: 'Resistenza ai danni necrotici; i tuoi PF massimi non possono essere ridotti.' },
        { l: 14, n: 'Comandare Non Morti', r: (x) => `Azione, entro 18 m: un non morto, TS Carisma CD ${x.cdInc} o ti obbedisce (vantaggio con Intelligenza 8 o più; con 12 o più ripete ogni ora).` },
      ] },
      'Scuola di Trasmutazione': { re: /trasmutazione/i, priv: [
        sapiente('Trasmutatore Sapiente', 'trasmutazione'),
        { l: 2, n: 'Alchimia Minore', r: 'In 10 minuti muti per 1 ora (concentrazione) un cubo di 30 cm di legno, pietra, ferro, rame o argento in un altro di questi materiali.' },
        { l: 6, n: 'Pietra del Trasmutatore', r: 'In 8 ore crei una pietra; chi la tiene ha un beneficio, che puoi cambiare lanciando un incantesimo di trasmutazione di 1° o più.', scelta: { k: 'pietra', et: 'Beneficio', quante: 1, facoltativa: true, da: { Scurovisione: { r: 'entro 18 m' }, 'Velocità +3 m': { r: 'senza ingombro' }, 'TS Costituzione': { r: 'competenza nei tiri salvezza' }, 'Resistenza ad acido': {}, 'Resistenza a freddo': {}, 'Resistenza a fulmine': {}, 'Resistenza a fuoco': {}, 'Resistenza a tuono': {}, 'Ce l\'ha un altro': {} } } },
        { l: 10, n: 'Mutaforma', r: 'Metamorfosi nel libro; la lanci senza slot su di te, per diventare una bestia di grado di sfida 1 o meno.', ris: { k: 'mutaforma', max: 1, riposo: 'breve' } },
        { l: 14, n: 'Maestro Trasmutatore', r: 'Azione: consumi la pietra per una grande trasmutazione, guarire del tutto una creatura, riportare in vita un morto o ringiovanire.', ris: { k: 'maestro-trasm', max: 1, riposo: 'lungo' } },
      ] },
    },
    Monaco: {
      'Via della Mano Aperta': { re: /mano aperta/i, priv: [
        { l: 3, n: 'Tecnica della Mano Aperta', r: (x) => `Ogni colpo a segno della Raffica di Colpi: TS Destrezza CD ${x.cd('SAG')} o prono; oppure TS Forza o spinto di 4,5 m; oppure niente reazioni fino alla fine del tuo prossimo turno.` },
        { l: 6, n: 'Integrità del Corpo', r: 'Azione: recuperi PF.', ris: { k: 'integrita', max: 1, riposo: 'lungo' }, cura: (x) => 3 * x.L },
        { l: 11, n: 'Tranquillità', r: (x) => `Finito un riposo lungo sei sotto l'effetto di santuario (CD ${x.cd('SAG')}) fino al riposo lungo successivo.` },
        { l: 17, n: 'Palmo Tremante', r: (x) => `Colpendo senz'armi lasci vibrazioni per ${x.L} giorni; con un'azione le scateni: TS Costituzione CD ${x.cd('SAG')} o scende a 0 PF; se riesce, i danni.`, usa: ['ki', 3], dadi: '10d10', et: 'danni necrotici se supera il TS' },
      ] },
      'Via dell\'Ombra': { re: /ombra/i, priv: [
        { l: 3, n: 'Arti dell\'Ombra', r: 'Azione: lanci oscurità, passare senza tracce, scurovisione o silenzio. Conosci illusione minore.', usa: ['ki', 2] },
        { l: 6, n: 'Passo dell\'Ombra', r: 'In luce fioca o oscurità, azione bonus: teletrasporto fino a 18 m in un\'altra ombra, poi vantaggio al primo attacco in mischia del turno.' },
        { l: 11, n: 'Manto di Ombre', r: 'In luce fioca o oscurità, azione: invisibile finché non attacchi, lanci o entri in luce intensa.' },
        { l: 17, n: 'Opportunista', r: 'Reazione quando un altro colpisce una creatura entro 1,5 m da te: un attacco in mischia contro di lei.' },
      ] },
      'Via dei Quattro Elementi': { re: /quattro elementi|elementi/i, priv: [
        { l: 3, n: 'Discepolo degli Elementi', r: (x) => `Conosci Sintonia Elementale e altre discipline. CD ${x.cd('SAG')}.${x.L >= 5 ? ` Punti ki in più alzano il livello dell'incantesimo: al massimo ${x.L >= 17 ? 6 : x.L >= 13 ? 5 : x.L >= 9 ? 4 : 3} in tutto.` : ''}`, scelta: { k: 'discipline', et: 'Discipline', quante: (x) => (x.L >= 17 ? 4 : x.L >= 11 ? 3 : x.L >= 6 ? 2 : 1), da: DISCIPLINE } },
        { l: 3, n: 'Sintonia Elementale', r: 'Azione: piccolo effetto innocuo di un elemento, accendere o spegnere una fiammella, scaldare o raffreddare 0,5 kg, modellare un cubo di 30 cm per 1 minuto.' },
        ...[6, 11, 17].map((l) => ({ l, n: 'Nuova Disciplina', r: 'Una disciplina in più (già contata); puoi anche sostituirne una.' })),
      ] },
    },
    Paladino: {
      'Giuramento di Devozione': { re: /devozione/i, inc: { 3: ['Protezione dal Bene e dal Male', 'Santuario'], 5: ['Ristorare Inferiore', 'Zona di Verità'], 9: ['Dissolvi Magie', 'Faro di Speranza'], 13: ['Guardiano della Fede', 'Libertà di Movimento'], 17: ['Colpo Infuocato', 'Comunione'] }, priv: [
        { l: 3, n: 'Arma Consacrata', r: (x) => `Azione: per 1 minuto +${min1(x.m.CAR)} a colpire con un'arma, che è magica e fa luce.`, usa: [INC_PA, 1] },
        { l: 3, n: 'Scacciare i Sacrileghi', r: (x) => `Azione: immondi e non morti entro 9 m, TS Saggezza CD ${x.cdInc} o scacciati per 1 minuto o finché non subiscono danni.`, usa: [INC_PA, 1] },
        { l: 7, n: 'Aura di Devozione', r: (x) => `Tu e gli amici entro ${x.L >= 18 ? 9 : 3} m non potete essere affascinati.` },
        { l: 15, n: 'Purezza di Spirito', r: 'Sei sempre sotto l\'effetto di protezione dal bene e dal male.' },
        { l: 20, n: 'Nube Sacra', r: 'Azione: per 1 minuto luce intensa entro 9 m, 10 danni radiosi ai nemici che vi iniziano il turno; vantaggio ai TS contro gli incantesimi di immondi e non morti.', ris: { k: 'giuramento20', nome: 'Nube Sacra', max: 1, riposo: 'lungo' } },
      ] },
      'Giuramento degli Antichi': { re: /antichi/i, inc: { 3: ['Colpo Intrappolante', 'Parlare con gli Animali'], 5: ['Bagliore Lunare', 'Passo Velato'], 9: ['Crescita Vegetale', 'Protezione dall\'Energia'], 13: ['Pelle di Pietra', 'Tempesta di Ghiaccio'], 17: ['Comunione con la Natura', 'Traslazione Arborea'] }, priv: [
        { l: 3, n: 'Collera della Natura', r: (x) => `Azione, entro 3 m: TS Forza o Destrezza CD ${x.cdInc} o è trattenuto da rampicanti (ripete a fine turno).`, usa: [INC_PA, 1] },
        { l: 3, n: 'Scacciare gli Infedeli', r: (x) => `Azione: folletti e immondi entro 9 m, TS Saggezza CD ${x.cdInc} o scacciati per 1 minuto o finché non subiscono danni.`, usa: [INC_PA, 1] },
        { l: 7, n: 'Aura di Interdizione', r: (x) => `Tu e gli amici entro ${x.L >= 18 ? 9 : 3} m avete resistenza ai danni degli incantesimi.` },
        { l: 15, n: 'Sentinella Imperitura', r: 'Scendendo a 0 PF senza morire sul colpo resti a 1 PF; non invecchi.', ris: { k: 'sentinella', max: 1, riposo: 'lungo' } },
        { l: 20, n: 'Campione degli Antichi', r: 'Azione, per 1 minuto: recuperi 10 PF a ogni tuo turno, lanci come azione bonus, i nemici entro 3 m hanno svantaggio ai TS contro di te.', ris: { k: 'giuramento20', nome: 'Campione degli Antichi', max: 1, riposo: 'lungo' } },
      ] },
      'Giuramento di Vendetta': { re: /vendetta/i, inc: { 3: ['Anatema', 'Marchio del Cacciatore'], 5: ['Blocca Persone', 'Passo Velato'], 9: ['Protezione dall\'Energia', 'Velocità'], 13: ['Esilio', 'Porta Dimensionale'], 17: ['Blocca Mostri', 'Scrutare'] }, priv: [
        { l: 3, n: 'Abiurare Nemico', r: (x) => `Azione, entro 18 m: TS Saggezza CD ${x.cdInc} (svantaggio per immondi e non morti) o è spaventato e fermo per 1 minuto o finché non subisce danni; se riesce, velocità dimezzata.`, usa: [INC_PA, 1] },
        { l: 3, n: 'Giuramento di Inimicizia', r: 'Azione bonus, entro 3 m: per 1 minuto vantaggio a colpire quella creatura.', usa: [INC_PA, 1] },
        { l: 7, n: 'Vendicatore Implacabile', r: 'Colpendo con un attacco di opportunità ti muovi di metà velocità senza provocarne.' },
        { l: 15, n: 'Anima di Vendetta', r: 'Reazione quando attacca chi è sotto il tuo Giuramento di Inimicizia: un attacco in mischia.' },
        { l: 20, n: 'Angelo Vendicatore', r: (x) => `Azione, per 1 ora: voli a 18 m; i nemici entro 9 m, TS Saggezza CD ${x.cdInc} o spaventati per 1 minuto, con vantaggio a colpirli.`, ris: { k: 'giuramento20', nome: 'Angelo Vendicatore', max: 1, riposo: 'lungo' } },
      ] },
    },
    Ranger: {
      Cacciatore: { re: /cacciatore/i, priv: [
        { l: 3, n: 'Preda del Cacciatore', r: '', scelta: { k: 'preda', et: 'Scelta', quante: 1, da: { 'Devastatore dell\'Orda': { r: 'Una volta per turno, un altro attacco con la stessa arma contro una creatura diversa entro 1,5 m dalla prima.' }, 'Sterminatore di Colossi': { r: 'Una volta per turno, 1d8 danni in più a chi non ha tutti i PF.', colpo: { k: 'colossi', dadi: '1d8', tipo: 'in più (bersaglio già ferito)' } }, 'Uccisore di Giganti': { r: 'Reazione quando chi è Grande o più entro 1,5 m ti attacca: lo attacchi.' } } } },
        { l: 7, n: 'Tattiche Difensive', r: '', scelta: { k: 'tattiche', et: 'Scelta', quante: 1, da: { 'Difesa dal Multiattacco': { r: 'Chi ti colpisce trova +4 alla tua CA per gli altri attacchi del turno.' }, 'Sfuggire all\'Orda': { r: 'Svantaggio agli attacchi di opportunità contro di te.' }, 'Volontà d\'Acciaio': { r: 'Vantaggio ai TS contro lo spavento.' } } } },
        { l: 11, n: 'Multiattacco', r: '', scelta: { k: 'multiattacco', et: 'Scelta', quante: 1, da: { 'Attacco Turbinante': { r: 'Azione: un attacco in mischia contro ogni creatura entro 1,5 m.' }, Raffica: { r: 'Azione: un attacco a distanza contro ogni creatura entro 3 m da un punto in gittata.' } } } },
        { l: 15, n: 'Difesa del Cacciatore Superiore', r: '', scelta: { k: 'difesa15', et: 'Scelta', quante: 1, da: { Elusione: { r: 'TS Destrezza che dimezzano: niente danni se riescono, metà se falliscono.' }, 'Opporsi alla Marea': { r: 'Reazione a un attacco in mischia che ti manca: lo ripete contro un altro a tua scelta.' }, 'Schivata Prodigiosa': { r: 'Reazione: dimezzi i danni di un attacco di chi vedi.' } } } },
      ] },
      'Signore delle Bestie': { re: /bestie/i, priv: [
        { l: 3, n: 'Compagno del Ranger', r: (x) => `Una bestia Media o più piccola con grado di sfida 1/4 o meno: +${x.comp} a CA, colpire, danni, TS e abilità in cui è competente; PF massimi ${4 * x.L} (o i suoi, se di più). Agisce alla tua iniziativa, ai tuoi ordini.` },
        { l: 7, n: 'Addestramento Straordinario', r: 'Se la bestia non attacca, azione bonus per farle usare Aiuto, Disimpegno, Scatto o Schivata.' },
        { l: 11, n: 'Furia Bestiale', r: 'Con l\'azione di Attacco la bestia attacca due volte, o usa il Multiattacco.' },
        { l: 15, n: 'Condividere Incantesimi', r: 'Un incantesimo su di te vale anche per la bestia entro 9 m.' },
      ] },
    },
    Stregone: {
      'Discendenza Draconica': { re: /draconic/i, priv: [
        { l: 1, n: 'Antenato Draconico', r: 'Parli Draconico; competenza doppia alle prove di Carisma con i draghi.', scelta: { k: 'antenato', et: 'Drago', quante: 1, da: DRAGHI } },
        { l: 1, n: 'Resilienza Draconica', r: '+1 PF per livello da stregone; senza armatura CA 13 + Destrezza (già contati).' },
        { l: 6, n: 'Affinità Elementale', r: (x) => `+${Math.max(0, x.m.CAR)} (Carisma) a un tiro per i danni del tipo del tuo antenato: già nei tiri. Con 1 punto stregoneria, resistenza a quel danno per 1 ora.`, usa: ['stregoneria', 1] },
        { l: 14, n: 'Ali di Drago', r: 'Azione bonus: voli alla tua velocità (non con un\'armatura non adatta).' },
        { l: 18, n: 'Presenza Draconica', r: (x) => `Azione, per 1 minuto (concentrazione): i nemici che iniziano il turno entro 18 m, TS Saggezza CD ${x.cdInc} o affascinati o spaventati, a tua scelta. Chi lo supera è immune per 24 ore.`, usa: ['stregoneria', 5] },
      ] },
      'Magia Selvaggia': { re: /selvaggia/i, priv: [
        { l: 1, n: 'Impulso di Magia Selvaggia', r: 'Dopo un incantesimo da stregone di 1° o più il DM può farti tirare un d20: con 1, un d100 sulla tabella degli impulsi.', dadi: '1d20', et: 'impulso selvaggio con 1' },
        { l: 1, n: 'Onde di Caos', r: 'Vantaggio a un attacco, una prova o un TS. Torna anche quando il DM ti fa tirare un impulso.', ris: { k: 'caos', max: 1, riposo: 'lungo' } },
        { l: 6, n: 'Piegare la Fortuna', r: 'Reazione: sommi o togli 1d4 al tiro di un\'altra creatura.', usa: ['stregoneria', 2], dadi: '1d4', et: 'da sommare o togliere al suo tiro' },
        { l: 14, n: 'Caos Controllato', r: 'Sulla tabella degli impulsi tiri due volte e scegli.' },
        { l: 18, n: 'Bombardamento Magico', r: 'Una volta per turno, se un dado dei danni di un incantesimo dà il massimo, ne ritiri uno e lo aggiungi.' },
      ] },
    },
    Warlock: {
      'Il Signore Fatato': { re: /fatat/i, ampliati: { 1: ['Luminescenza', 'Sonno'], 2: ['Allucinazione di Forza', 'Calmare Emozioni'], 3: ['Crescita Vegetale', 'Intermittenza'], 4: ['Dominare Bestie', 'Invisibilità Superiore'], 5: ['Dominare Persone', 'Sembrare'] }, priv: [
        { l: 1, n: 'Presenza Fatata', r: (x) => `Azione, cubo di 3 m da te: TS Saggezza CD ${x.cdInc} o affascinati o spaventati fino alla fine del tuo prossimo turno.`, ris: { k: 'presenza-fatata', max: 1, riposo: 'breve' } },
        { l: 6, n: 'Fuga Velata', r: 'Reazione ai danni: teletrasporto fino a 18 m e invisibile fino al tuo prossimo turno, se non attacchi e non lanci.', ris: { k: 'fuga-velata', max: 1, riposo: 'breve' } },
        { l: 10, n: 'Difese Seducenti', r: (x) => `Non puoi essere affascinato; reazione per ritorcere il tentativo: TS Saggezza CD ${x.cdInc} o affascinato per 1 minuto o finché non subisce danni.` },
        { l: 14, n: 'Delirio Oscuro', r: (x) => `Azione, entro 18 m: TS Saggezza CD ${x.cdInc} o per 1 minuto (concentrazione) è affascinato o spaventato e perso in un'illusione.`, ris: { k: 'delirio', max: 1, riposo: 'breve' } },
      ] },
      'L\'Immondo': { re: /immondo/i, ampliati: { 1: ['Comando', 'Mani Brucianti'], 2: ['Cecità/Sordità', 'Raggio Rovente'], 3: ['Nube Maleodorante', 'Palla di Fuoco'], 4: ['Muro di Fuoco', 'Scudo di Fuoco'], 5: ['Colpo Infuocato', 'Santificare'] }, priv: [
        { l: 1, n: 'Benedizione dell\'Oscuro', r: 'Portando un nemico a 0 PF ottieni PF temporanei.', temp: (x) => Math.max(1, x.m.CAR + x.L) },
        { l: 6, n: 'Fortuna dell\'Oscuro', r: 'Sommi 1d10 a una tua prova o TS, dopo aver visto il tiro.', ris: { k: 'fortuna', max: 1, riposo: 'breve' }, dadi: '1d10', et: 'da sommare alla prova o al TS' },
        { l: 10, n: 'Resilienza Immonda', r: 'A ogni riposo scegli un tipo di danno: resistenza, tranne contro armi magiche o argentate.', scelta: { k: 'resilienza', et: 'Danno', quante: 1, facoltativa: true, da: ['acido', 'contundente', 'forza', 'freddo', 'fulmine', 'fuoco', 'necrotico', 'perforante', 'psichico', 'radioso', 'tagliente', 'tuono', 'veleno'] } },
        { l: 14, n: 'Scagliare all\'Inferno', r: 'Colpendo, mandi il bersaglio nei piani inferiori fino alla fine del tuo prossimo turno; se non è un immondo, i danni.', ris: { k: 'inferno', max: 1, riposo: 'lungo' }, dadi: '10d10', et: 'danni psichici' },
      ] },
      'Il Grande Antico': { re: /grande antico/i, ampliati: { 1: ['Risata Incontenibile di Tasha', 'Sussurri Dissonanti'], 2: ['Allucinazione di Forza', 'Individuazione dei Pensieri'], 3: ['Chiaroveggenza', 'Inviare'], 4: ['Dominare Bestie', 'Tentacoli Neri di Evard'], 5: ['Dominare Persone', 'Telecinesi'] }, priv: [
        { l: 1, n: 'Mente Risvegliata', r: 'Parli con la mente a chi vedi entro 9 m, se capisce almeno un linguaggio.' },
        { l: 6, n: 'Interdizione Entropica', r: 'Reazione: svantaggio a un attacco contro di te; se ti manca, vantaggio al tuo prossimo attacco contro di lui entro la fine del tuo turno dopo.', ris: { k: 'entropica', max: 1, riposo: 'breve' } },
        { l: 10, n: 'Scudo del Pensiero', r: 'Nessuno ti legge la mente; resistenza ai danni psichici, che ricadono uguali su chi te li infligge.' },
        { l: 14, n: 'Creare Servitore', r: 'Azione: un umanoide incapacitato che tocchi è affascinato finché non lo liberano o non usi di nuovo il privilegio; gli parli con la mente.' },
      ] },
    },
  };

  // ---- Suppliche occulte del warlock (Manuale, p. 118): l = livello da warlock, patto = dono del patto richiesto, occulta = serve il
  // trucchetto Deflagrazione Occulta, inc = incantesimo che dà, modo = 'volonta' (senza slot) o 'una' (uno slot del patto, una volta per riposo lungo)
  const aVolonta = (inc, x = {}, dopo = '') => ({ r: `Lanci ${inc.toLowerCase()}${dopo} a volontà, senza slot: è tra gli incantesimi.`, inc, modo: 'volonta', ...x });
  const unaVolta = (inc, l) => ({ r: `Lanci ${inc.toLowerCase()} con uno slot del patto, una volta per riposo lungo: è tra gli incantesimi.`, inc, modo: 'una', l });
  const SUPPLICHE = {
    'Armatura delle Ombre': aVolonta('Armatura Magica', {}, ' su te stesso'),
    'Balzo Ultraterreno': aVolonta('Saltare', { l: 9 }, ' su te stesso'),
    'Catene di Carceri': aVolonta('Blocca Mostri', { l: 15, patto: 'Patto della Catena' }, ' su un celestiale, un immondo o un elementale (la stessa creatura una volta per riposo lungo)'),
    'Deflagrazione Agonizzante': { r: 'Deflagrazione occulta aggiunge il tuo Carisma ai danni di ogni raggio: già nei tiri.', occulta: 1 },
    'Deflagrazione Respingente': { r: 'Chi colpisci con deflagrazione occulta può essere spinto via fino a 3 m in linea retta.', occulta: 1 },
    'Fardello Mentale': unaVolta('Lentezza', 5),
    'Influenza Seducente': { r: 'Competenza in Inganno e Persuasione: già nelle abilità.', abil: ['Inganno', 'Persuasione'] },
    'Ladro dei Cinque Fati': unaVolta('Anatema'),
    'Lama Assetata': { r: 'Con l\'azione di Attacco colpisci due volte con l\'arma del patto.', l: 5, patto: 'Patto della Lama' },
    'Lancia Occulta': { r: 'Deflagrazione occulta ha gittata 90 m.', occulta: 1 },
    'Libro degli Antichi Segreti': { r: 'Scrivi nel Libro delle Ombre due rituali di 1° di qualsiasi classe, e altri che trovi; lanci come rituali anche i tuoi incantesimi da warlock che lo permettono.', patto: 'Patto del Tomo' },
    'Lingue delle Bestie': aVolonta('Parlare con gli Animali'),
    'Maestro di Mille Forme': aVolonta('Alterare Se Stesso', { l: 15 }),
    'Maschera dei Molti Volti': aVolonta('Camuffare Se Stesso'),
    'Occhi del Custode delle Rune': { r: 'Leggi ogni forma di scrittura.' },
    'Parola Temibile': unaVolta('Confusione', 7),
    'Passo Ascendente': aVolonta('Levitazione', { l: 9 }, ' su te stesso'),
    'Presagio di Sventura': unaVolta('Scagliare Maledizione', 5),
    'Scultore della Carne': unaVolta('Metamorfosi', 7),
    'Servitori del Caos': unaVolta('Evoca Elementale', 9),
    'Sguardo delle Due Menti': { r: 'Azione: tocchi un umanoide consenziente e percepisci con i suoi sensi fino alla fine del tuo prossimo turno (lo prolunghi con un\'azione); intanto sei cieco e sordo a ciò che hai intorno.' },
    Succhiavita: { r: (x) => `I colpi con l'arma del patto infliggono +${min1(x.m.CAR)} danni necrotici (Carisma, almeno 1): già nei tiri delle armi segnate «del patto».`, l: 12, patto: 'Patto della Lama' },
    'Sussurri dalla Tomba': aVolonta('Parlare con i Morti', { l: 9 }),
    'Sussurri Stregati': unaVolta('Compulsione', 7),
    'Tutt\'Uno con le Ombre': { r: 'Azione, in luce fioca o oscurità: invisibile finché non ti muovi e non fai azioni o reazioni.', l: 5 },
    'Vigore Immondo': aVolonta('Vita Falsata', {}, ' su te stesso, come incantesimo di 1°,'),
    'Visione dei Reami Lontani': aVolonta('Occhio Arcano', { l: 15 }),
    'Visioni Velate': aVolonta('Immagine Silenziosa'),
    'Vista del Diavolo': { r: 'Vedi normalmente nell\'oscurità, anche magica, fino a 36 m.' },
    'Vista dell\'Occulto': aVolonta('Individuazione del Magico'),
    'Vista Stregata': { r: 'Vedi la vera forma di mutaforma e creature celate da illusioni o trasmutazioni entro 9 m.', l: 15 },
    'Voce del Signore delle Catene': { r: 'Parli con la mente al famiglio, percepisci con i suoi sensi e parli con la tua voce attraverso di lui, sullo stesso piano.', patto: 'Patto della Catena' },
  };
  const PATTI = {
    'Patto della Catena': { r: 'Conosci trova famiglio, anche come rituale e fuori dal conteggio; il famiglio può essere un imp, uno pseudodrago, un quasit o uno spiritello. Rinunciando a un tuo attacco, il famiglio attacca con la sua reazione.' },
    'Patto della Lama': { r: 'Azione: crei nella mano vuota un\'arma da mischia magica, della forma che vuoi, in cui sei competente. Un rituale di 1 ora lega così un\'arma magica. Segna l\'arma «del patto» negli attacchi.' },
    'Patto del Tomo': { r: 'Il Libro delle Ombre ti dà tre trucchetti di qualsiasi classe, fuori dal conteggio, finché lo porti con te.' },
  };

  // ---- Metamagia dello stregone (Manuale, p. 110): livelli = costa il livello dell'incantesimo (1 per un trucchetto) ----
  const pt = (q, r, x = {}) => ({ r, usa: ['stregoneria', q], ...x });
  const METAMAGIA = {
    'Incantesimo Celato': pt(1, 'Lanci senza componenti verbali e somatiche.'),
    'Incantesimo Distante': pt(1, 'Gittata doppia, oppure 9 m se è a contatto.'),
    'Incantesimo Esteso': pt(1, 'Durata doppia (da almeno 1 minuto, fino a 24 ore).'),
    'Incantesimo Intensificato': pt(3, 'Un bersaglio ha svantaggio al primo TS contro l\'incantesimo.'),
    'Incantesimo Potenziato': pt(1, (x) => `Ripeti fino a ${min1(x.m.CAR)} dad${min1(x.m.CAR) === 1 ? 'o' : 'i'} dei danni e tieni i nuovi risultati; si può sommare a un'altra metamagia.`),
    'Incantesimo Preciso': pt(1, (x) => `Fino a ${min1(x.m.CAR)} creatur${min1(x.m.CAR) === 1 ? 'a' : 'e'} a tua scelta riescono nel TS contro l'incantesimo.`),
    'Incantesimo Raddoppiato': pt(1, 'Un incantesimo che può bersagliare una sola creatura ne bersaglia anche una seconda. Costa il livello dell\'incantesimo (1 per un trucchetto).', { livelli: true }),
    'Incantesimo Rapido': pt(2, 'Da 1 azione a 1 azione bonus.'),
  };
  const CREA_SLOT = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 }; // punti stregoneria per creare uno slot

  // ---- Privilegi di classe con una scelta o un pulsante. se = condizione; x.patto e x.suppliche = scelte del warlock, x.scelte(k) = le altre ----
  const PER_CLASSE = {
    Artefice: [
      { l: 1, n: 'Invenzione Magica', r: (x) => `Azione: dai a un oggetto minuscolo una proprietà (luce, messaggio, odore o suono, immagine); fino a ${Math.max(1, x.m.INT)} oggetti alla volta.` },
      { l: 2, n: 'Infondere negli Oggetti', r: (x) => `Dopo un riposo lungo infondi fino a ${x.L >= 18 ? 6 : x.L >= 14 ? 5 : x.L >= 10 ? 4 : x.L >= 6 ? 3 : 2} oggetti, una infusione per oggetto; svaniscono ${Math.max(1, x.m.INT)} giorni dopo la tua morte.`,
        scelta: { k: 'infusioni', et: 'Infusioni conosciute', quante: (x) => (x.L >= 18 ? 12 : x.L >= 14 ? 10 : x.L >= 10 ? 8 : x.L >= 6 ? 6 : 4), da: INFUSIONI } },
      { l: 3, n: 'Lo Strumento Più Adatto', r: 'Con 1 ora di lavoro (anche durante un riposo) crei un set di strumenti da artigiano.' },
      { l: 6, n: 'Maestria negli Strumenti', r: 'Bonus di competenza doppio nelle prove con gli strumenti in cui sei competente.' },
      { l: 7, n: 'Lampo di Genio', r: (x) => `Reazione: +${Math.max(1, x.m.INT)} a una prova di caratteristica o a un TS tuo o di una creatura entro 9 m.`, ris: { k: 'lampo-genio', max: (x) => Math.max(1, x.m.INT), riposo: 'lungo' } },
      { l: 10, n: 'Adepto degli Oggetti Magici', r: 'Sintonia con 4 oggetti; oggetti comuni e non comuni in un quarto del tempo e a metà prezzo.' },
      { l: 11, n: 'Oggetto che Custodisce Incantesimi', r: (x) => `Dopo un riposo lungo metti un incantesimo da artefice di 1° o 2° (azione) in un’arma o un focus: chi lo tiene lo lancia con la tua caratteristica, ${2 * Math.max(1, x.m.INT)} volte.`,
        ris: { k: 'custodisce', nome: 'Oggetto che Custodisce Incantesimi', max: (x) => 2 * Math.max(1, x.m.INT), riposo: 'lungo' } },
      { l: 14, n: 'Sapiente degli Oggetti Magici', r: 'Sintonia con 5 oggetti; ignori i requisiti di classe, razza, incantesimo e livello degli oggetti magici.' },
      { l: 18, n: 'Maestro degli Oggetti Magici', r: 'Sintonia con 6 oggetti.' },
      { l: 20, n: 'Anima dell’Artificio', r: '+1 ai TS per ogni oggetto in sintonia. A 0 PF, reazione: termini un’infusione e resti a 1 PF.' },
    ],
    Barbaro: [
      { l: 11, n: 'Ira Implacabile', r: 'In ira, sceso a 0 PF senza morire: TS Costituzione per restare a 1 PF. CD 10, +5 per ogni uso successivo; torna 10 con un riposo breve o lungo.',
        ris: { k: 'implacabile', nome: 'Ira Implacabile (usi dall’ultimo riposo)', max: 6, riposo: 'breve', nota: 'CD 10 + 5 per ogni uso già segnato' } },
      { l: 18, n: 'Potenza Indomabile', r: 'Se il totale di una prova di Forza è inferiore al tuo punteggio di Forza, puoi usare il punteggio.' },
      { l: 20, n: 'Campione Primordiale', r: '+4 a Forza e Costituzione, fino a un massimo di 24: già nei punteggi.' },
    ],
    Bardo: [
      { l: 20, n: 'Ispirazione Superiore', r: 'Tirando l’iniziativa senza usi di Ispirazione Bardica rimasti, ne recuperi uno.' },
    ],
    Ladro: [
      { l: 11, n: 'Dote Affidabile', r: 'Nelle prove di abilità in cui hai competenza, un 9 o meno sul d20 conta come 10.' },
      { l: 14, n: 'Percezione Cieca', r: 'Sai dove si trova una creatura nascosta o invisibile entro 3 m, se puoi sentire.' },
      { l: 15, n: 'Mente Sfuggente', r: 'Competenza nei tiri salvezza di Saggezza: già nei TS.' },
      { l: 18, n: 'Inafferrabile', r: 'Nessun tiro per colpire ha vantaggio contro di te, finché non sei incapacitato.' },
      { l: 20, n: 'Colpo di Fortuna', r: 'Un attacco mancato contro un bersaglio entro portata diventa un colpo, oppure una prova di caratteristica fallita diventa un 20.', ris: { k: 'colpo-fortuna', max: 1, riposo: 'breve' } },
    ],
    Monaco: [
      { l: 3, n: 'Deviare Proiettili', r: (x) => `Reazione a un attacco con arma a distanza che ti colpisce: riduci i danni di 1d10 + ${x.m.DES + x.L}. Se arrivano a 0 e hai una mano libera lo afferri; con 1 ki lo rilanci subito (attacco con competenza, gittata 6/18 m).`,
        dadi: (x) => `1d10+${x.m.DES + x.L}`, et: 'danni evitati' },
      { l: 5, n: 'Colpo Stordente', r: (x) => `Colpito un bersaglio con un attacco in mischia con un'arma: 1 ki, TS Costituzione CD ${x.cd('SAG')} o è stordito fino alla fine del tuo prossimo turno.`, usa: ['ki', 1] },
      { l: 7, n: 'Mente Lucida', r: 'Azione: termini un effetto che ti affascina o ti spaventa.' },
      { l: 10, n: 'Purezza del Corpo', r: 'Immune alle malattie e al veleno.' },
      { l: 15, n: 'Corpo Senza Tempo', r: 'Non subisci gli effetti dell’età e non hai bisogno di cibo né d’acqua.' },
      { l: 18, n: 'Corpo Vuoto', r: '4 ki: invisibile per 1 minuto e resistenza a tutti i danni tranne forza. 8 ki: proiezione astrale su te stesso, senza componenti.', usa: ['ki', 4] },
      { l: 20, n: 'Perfezione Interiore', r: 'Tirando l’iniziativa senza punti ki, ne recuperi 4.' },
    ],
    Paladino: [
      { l: 14, n: 'Tocco Purificatore', r: 'Azione: termini un incantesimo su te stesso o su una creatura consenziente che tocchi.', ris: { k: 'tocco-purificatore', max: (x) => Math.max(1, x.m.CAR), riposo: 'lungo' } },
      { l: 18, n: 'Aure Migliorate', r: 'Le aure del paladino arrivano a 9 m.' },
    ],
    Mago: [
      { l: 18, n: 'Maestria negli Incantesimi', r: 'Un incantesimo di 1° e uno di 2° del libro, da preparati, si lanciano al loro livello senza spendere slot, quante volte vuoi. Con 8 ore di studio li cambi.',
        scelta: { k: 'maestria-inc', et: 'Incantesimi (uno di 1° e uno di 2°)', quante: 2, da: 'mago12' } },
      { l: 20, n: 'Incantesimi Personali', r: 'Due incantesimi di 3° del libro sempre preparati, che non contano tra i preparati; ognuno si lancia una volta al 3° livello senza slot, di nuovo dopo un riposo breve o lungo.',
        scelta: { k: 'personali', et: 'Incantesimi di 3°', quante: 2, da: 'mago3' }, ris: { k: 'personali', nome: 'Incantesimi Personali (lanci senza slot)', max: 2, riposo: 'breve', muto: true } },
    ],
    Ranger: [
      { l: 1, n: 'Nemico Prescelto', r: 'Vantaggio alle prove di Sopravvivenza per seguirne le tracce e a quelle di Intelligenza per ricordare cose su di lui; per ogni nemico, un linguaggio che parla.', tiri: 'nemico', nota: 'razze di umanoidi e linguaggi',
        scelta: { k: 'nemico', et: 'Nemici', quante: (x) => (x.L >= 14 ? 3 : x.L >= 6 ? 2 : 1), da: ['Aberrazioni', 'Bestie', 'Celestiali', 'Costrutti', 'Draghi', 'Elementali', 'Folletti', 'Giganti', 'Immondi', 'Melme', 'Mostruosità', 'Non morti', 'Umanoidi (due razze)', 'Vegetali'] } },
      { l: 1, n: 'Esploratore Nato', r: 'Nel terreno prescelto la competenza è doppia nelle prove di Intelligenza e Saggezza; in viaggio il gruppo ignora il terreno difficile e non si perde, resti allerta, da solo vai furtivo a passo normale, trovi cibo doppio e dalle tracce capisci numero, taglia e tempo.', tiri: 'terreno',
        scelta: { k: 'terreno', et: 'Terreni', quante: (x) => (x.L >= 10 ? 3 : x.L >= 6 ? 2 : 1), da: ['Artico', 'Costa', 'Deserto', 'Foresta', 'Montagna', 'Palude', 'Prateria', 'Underdark'] } },
      { l: 20, n: 'Sterminatore di Nemici', r: (x) => `Una volta per turno sommi ${Math.max(0, x.m.SAG)} (Saggezza) al tiro per colpire o ai danni contro un nemico prescelto.` },
    ],
    Stregone: [
      { l: 2, n: 'Fonte di Magia', r: 'Azione bonus: trasformi punti stregoneria in uno slot, fino al 5°, che svanisce con un riposo lungo, oppure uno slot in tanti punti quanto il suo livello.', fonte: true },
      { l: 3, n: 'Metamagia', r: 'Una sola opzione per incantesimo, quando lo lanci.', scelta: { k: 'metamagia', et: 'Opzioni', quante: (x) => (x.L >= 17 ? 4 : x.L >= 10 ? 3 : 2), da: METAMAGIA } },
      { l: 20, n: 'Ripristino Stregonesco', r: 'Con un riposo breve recuperi 4 punti stregoneria: lo fa il pulsante del riposo.' },
    ],
    Warlock: [
      { l: 2, n: 'Suppliche Occulte', r: 'Nell\'elenco ci sono quelle di cui hai già i prerequisiti: livello, dono del patto, trucchetto deflagrazione occulta. A ogni livello puoi cambiarne una.',
        scelta: { k: 'suppliche', et: 'Suppliche', quante: (x) => [0, 0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8][x.L], da: SUPPLICHE } },
      { l: 3, n: 'Dono del Patto', r: '', scelta: { k: 'patto', et: 'Dono', quante: 1, da: PATTI } },
      { l: 3, n: 'Libro delle Ombre', r: 'Trucchetti di qualsiasi classe: li trovi tra gli incantesimi.', se: (x) => x.patto === 'Patto del Tomo', scelta: { k: 'tomo', et: 'Trucchetti', quante: 3, da: 'trucchetti' } },
      { l: 3, n: 'Rituali del Libro delle Ombre', r: 'Due rituali di 1° di qualsiasi classe: si lanciano solo come rituali.', se: (x) => x.suppliche.includes('Libro degli Antichi Segreti'), scelta: { k: 'rituali', et: 'Rituali', quante: 2, da: 'rituali1' } },
      { l: 3, n: 'Rituali trascritti', r: (x) => `Rituali trovati e copiati nel libro, fino al ${Math.ceil(x.L / 2)}° livello: 2 ore e 50 mo per livello dell'incantesimo.`, se: (x) => x.suppliche.includes('Libro degli Antichi Segreti'), scelta: { k: 'trascritti', et: 'Rituali', facoltativa: true, quante: (x) => x.scelte('trascritti').length + 1, da: 'rituali' } },
      { l: 20, n: 'Maestro dell\'Occulto', r: 'In 1 minuto recuperi tutti gli slot del patto.', ris: { k: 'maestro-occulto', max: 1, riposo: 'lungo' }, slotPatto: true },
    ],
  };

  // Trucchetti e incantesimi conosciuti di Cavaliere Mistico e Mistificatore Arcano, dal 3° al 20° livello
  const TERZO = { conosciuti: [3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13], trucchetti: { Guerriero: [2, 3], Ladro: [3, 4] } };

  const pulito = (s) => String(s || '').trim().toLowerCase().replace(/[’`]/g, '\'').replace(/\s+/g, ' ');
  const perNome = {};
  for (const k of Object.keys(TALENTI)) perNome[pulito(k)] = k;
  for (const [a, k] of Object.entries(ALIAS_TALENTI)) perNome[pulito(a)] = k;
  // Nome ufficiale di un talento scritto nella scheda («Resiliente (COS)», «Talento: Robusto»), '' se non è del Manuale
  const talento = (nome) => perNome[pulito(nome)] || perNome[pulito(String(nome || '').replace(/^\s*talento\s*:\s*/i, '').replace(/\s*[([:–—].*$/, ''))] || '';
  // Sottoclasse del Manuale scritta nella scheda, anche con un nome abbreviato: { nome, ...dati } o null
  function sottoclasse(classe, testo) {
    const l = Object.entries(SOTTO[classe] || {});
    const t = String(testo || '');
    const x = t.trim() && (l.find(([k]) => pulito(k) === pulito(t)) || l.find(([, v]) => v.re.test(t)));
    return x ? { nome: x[0], ...x[1] } : null;
  }
  window.DndPrivilegi = { INFUSIONI, ABILITA, TALENTI, SOTTO, MANOVRE, DISCIPLINE, DRAGHI, TERZO, SUPPLICHE, PATTI, METAMAGIA, CREA_SLOT, PER_CLASSE, talento, sottoclasse };
})();
