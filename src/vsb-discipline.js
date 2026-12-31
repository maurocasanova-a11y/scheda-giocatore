'use strict';
// Poteri delle Discipline di Vampiri: Secoli Bui (V20, manuale italiano): livello, nome, costo, tiro, difficoltà e un riassunto
// breve scritto a parole nostre, con la pagina dove leggere il testo completo.
// Una riga per potere: livello|nome|costo|tiro|difficoltà|effetto|pagina
//   costo: s1 = 1 Punto Sangue, v1 = 1 Punto Volontà, s1+ = da 1 in su (si sceglie), V = un pallino di Volontà permanente
//   tiro: ATTRIBUTO+Abilità; VOL = Volontà, SEN = Sentiero, V2 = Autocontrollo o Istinto; vuoto = nessun tiro
//   difficoltà: un numero, oppure il testo di come si calcola (il numero si scrive sul momento)
(function () {
  const leggi = (testo) => testo.trim().split('\n').map((r) => {
    const [liv, nome, costo, tiro, diff, effetto, pag] = r.split('|');
    return { liv: Number(liv), nome, costo, tiro, diff: /^\d+$/.test(diff) ? Number(diff) : diff, effetto, pag: Number(pag) };
  });
  const VB = 'Volontà attuale del bersaglio';

  const POTERI = {
    Abombwe: `
1|Comunione del Predatore|s1|||Per la scena percepisci predatori e rivali soprannaturali nei dintorni. Per sapere dove sono di preciso: Percezione + Sopravvivenza (diff. 6).|189
2|Invocare il Predatore|s1|||In un turno prendi un tratto animale: artigli da Forza + 1 letali, una coda per l’equilibrio… I tratti più strani chiedono Intelligenza + Sopravvivenza (diff. 7).|189
3|Ibernazione Impercettibile|s1|||In un turno ti fondi con terra, piante o rocce e riposi appena sopra il torpore; chi ti cerca ha +2 alla difficoltà. Sentiero (diff. 6) per alzarti prima.|189
4|Potere dalla Tenebra|s2|||La tenebra ti ricopre per la scena e ti dà un potere (es. pugni da Forza + 1 aggravati). Uno alla volta; +1 alla difficoltà contro il Rötschreck.|190
5|Trasformazione del Predatore|s1|COS+Sopravvivenza|7|Dopo averne consumato una parte, diventi il predatore ucciso (grande almeno come un gatto), senza i suoi poteri soprannaturali.|190
6|Incarnare la Tenebra|s3|||Diventi una massa d’ombra in una forma alata (40 km/h), insettoide (scavi e ti arrampichi) o brutale.|191`,
    Animalità: `
1|Sussurri Ferini||PER+Affinità Animale|6|Guardandolo negli occhi parli con un animale senza tirare; il tiro serve per dargli un ordine, tanto più difficile quanto più è semplice la bestia.|191
2|Richiamo della Foresta||CAR+Sopravvivenza|6|Chiami una specie o un animale preciso; i successi dicono quanti di quelli a portata d’orecchio rispondono.|191
3|Canzone di Serenità||PER+Empatia|7|Prova prolungata: con successi pari alla Volontà della vittima ne plachi la Bestia e le passioni. Con la paura si usa Persuasione + Intimidire.|192
4|Comunione di Spiriti||PER+Affinità Animale|8|Incroci lo sguardo e possiedi un animale; il tuo corpo resta immobile. Dopo, tic animaleschi per tante notti quanti i successi, o 1 Volontà per liberartene.|192
5|Estirpare la Bestia||PER+V2|8|Trasferisci la tua frenesia a chi guardi negli occhi: con 3+ successi scegli la vittima, con 1 la Bestia va a caso, se fallisci è tua.|192
6|Anima Condivisa||PCZ+Affinità Animale|6|Toccando un animale ne condividi mente e ricordi: 1 Volontà per turno; dieci turni meno i successi per un legame permanente.|193
6|Lingua delle Bestie||||Parli con un’intera famiglia di animali per volta, senza guardarli negli occhi.|193
6|Succulenza Animale||||Sempre attivo: ogni Punto Sangue preso da un animale ne vale 2. Ogni tre pasti animali +1 alla difficoltà contro la frenesia, finché non bevi da un umano o un vampiro.|193
7|Frammento di Bestia||CAR+V2|5 + il numero di bersagli|Come Estirpare la Bestia ma su più persone, senza guardarle; i vampiri resistono alla frenesia a +2.|193
7|Gli Artigli del Diavolo|v1|||Entri in frenesia quando vuoi. Per uscirne: 1 Volontà e un tiro di Autocontrollo o Istinto (diff. minima 4).|194
8|Gli Aculei della Bestia|s1|PER+V2|8|Per la scena chi ti colpisce in mischia rischia di ricevere la tua frenesia, come con Estirpare la Bestia.|194
8|Piaga di Bestie||CAR+Affinità Animale|8|Tutti gli animali entro 1,5 km per successo accorrono e obbediscono a ordini molto semplici.|194`,
    Ascendente: `
1|Soggezione|s1|CAR+Espressione Artistica|7|Scegli l’impressione da dare (onesto, generoso…): i successi dicono quante persone ne restano prese.|195
2|Sguardo Terrificante||CAR+Intimidire|Prontezza + Coraggio della vittima|La vittima si spaventa; con 3+ successi fugge o cerca una via d’uscita a ogni costo.|195
3|Incanto|s1|ASP+Empatia|${VB}|La vittima ti serve volentieri; la durata cresce con i successi.|195
4|Convocazione|s1|CAR+Sotterfugio|5|Chiami a te chiunque tu abbia già incontrato, a ogni distanza. Difficoltà 7 se l’incontro fu breve, 4 se l’hai già ammaliato, 8 se avevi fallito.|196
5|Maestà|v1|||Per la scena nessuno osa mancarti di rispetto senza superare un tiro di Coraggio (diff. il tuo Carisma + Intimidire, massimo 9).|197
6|Amore|s1|CAR+Sotterfugio|${VB}|La vittima si sente legata a te come da un Vincolo di Sangue: −1 dado per successo ai suoi tiri Sociali contro di te.|197
6|Incoronazione|s1|PER+Empatia|7|Presti la tua presenza a un altro: riceve dadi pari al tuo Ascendente nei tiri Sociali. Difficoltà 5 se vi conoscete bene.|197
6|Scintilla di Rabbia|s1|PER+Sotterfugio|8|Accendi liti in tante persone quanti i successi; un vampiro spende 1 Volontà o rischia la frenesia.|198
6|Sguardo Paralizzante||PER+Intimidire|${VB}|Chi guardi negli occhi crolla in uno stato catatonico di terrore.|198
7|Cooperazione|s1|CAR+Autorità|8|Tante persone quanti i successi si trattano da amici per la scena.|198
8|Comando Inflessibile||||Sempre attivo: i mortali non possono spendere Volontà contro il tuo Ascendente; gli esseri soprannaturali devono prima superare un tiro di Volontà.|199
9|Polso della Popolazione|v1|CAR+Autorità|9|Cambi l’umore di un’intera zona, da un isolato a una regione, secondo i successi.|199`,
    Auspex: `
1|Sensi Amplificati||||Attivi uno o più sensi: raddoppiano la portata e la difficoltà dei tiri sui sensi cala di un punto per pallino di Auspex.|200
2|Leggere l’Anima||PCZ+Empatia|8|Leggi l’aura: ogni successo rivela una sfumatura (umore, natura, tracce di amaranto).|201
3|Il Tocco degli Spiriti||PCZ+Empatia|6|Toccando un oggetto vedi chi l’ha usato e che emozioni vi ha lasciato. Difficoltà secondo l’età e la forza dell’impronta.|202
4|Invadere la Mente||INT+Sotterfugio|${VB}|Con 1 successo impianti un pensiero; ogni altro successo ti fa cogliere pensieri e segreti più profondi.|202
5|Volo dell’Anima|v1|INT+Sesto Senso|6|Lasci il corpo e viaggi come spirito. Difficoltà 4 per un luogo in vista, 6 se familiare, di più se ignoto.|203
6|Il Desiderio del Cuore|s1|PCZ+Empatia|${VB}|Scopri che cosa vuole sentirsi dire: i successi diventano dadi, o meno difficoltà (minimo 4), nella prossima azione Sociale con lui.|203
6|Percezione a Distanza||PCZ+Empatia|6|Vedi e senti una persona o un luogo che conosci per un turno per successo, con gli altri poteri di Auspex.|203
6|Vincolo dell’Anima|v1|INT+Occulto|7 (o la Volontà della persona, se è più alta)|Un’ora di meditazione per tiro; con 5 successi (per una persona, tanti quanti chiede il manuale) senti sempre quella persona, luogo o cosa.|203
7|Estasi Brutale||||Sempre attivo: le penalità delle ferite diventano dadi in più; ogni danno subito da Inabilitato ti rende 1 Volontà.|204
7|Presagire Vittoria|s1|PCZ+Rissa|Persuasione + l’Abilità del bersaglio|Prevedi le mosse dell’avversario (usa l’Abilità che sta usando lui): i successi ti avvantaggiano contro di lui.|204
7|Un Raduno di Anime|v1|||Porti altri con te nel Volo dell’Anima. Chi è d’accordo spende 1 Volontà; gli altri si staccano dal corpo con una prova contro di loro.|204
8|Onniscienza|v1|PCZ+Sesto Senso|6|Per la scena usi insieme i primi quattro poteri di Auspex su tutti quelli vicini, con un solo tiro.|204
8|Spada dell’Anima|s3 v1|INT+Intimidire|Volontà della vittima (tiro contrapposto)|Uccidi o ferisci la mente di chi tocchi o guardi. Contro un umano basta 1 Punto Sangue.|205
8|Falso Sonno||||In torpore il tuo spirito resta libero, come nel Volo dell’Anima.|205`,
    Bardo: `
1|Ripristinare Humanitas||||Entro una settimana puoi recuperare senza PE l’ultimo pallino di Umanità perso, con un’azione decisa e un tiro (vedi manuale).|205
2|Dissoluzione di Thoth|s1|DES+Occulto|7|«Schivi» un attacco mistico: togli i tuoi successi a quelli dell’attaccante. Non ferma i colpi fisici.|206
3|Dono di Api||||Sempre attivo: il sangue animale ti nutre come quello umano, con tanti punti quanti sono i livelli di salute della bestia.|206
4|Colonna di Osiride|||5|Con un rituale di una notte crei un luogo di pace. La difficoltà va da 5 (luogo puro) in su (teatro di delitti).|206
5|Rivelazione|v1|PER+Occulto|Volontà più alta tra chi ascolta|Chi ti ascolta resta immobile a meditare per la scena, finché qualcuno non usa violenza.|207
6|Favore di Anubi|v1|SEN|6|Il bersaglio non può essere Abbracciato per tanti mesi quanti i successi; per sempre se sacrifichi un pallino di Volontà.|207`,
    Chimerismo: `
1|Ignis Fatuus|v1|||Un’illusione immobile che inganna un solo senso, in circa 7 m³ per pallino.|207
2|Chimera|v1 s1|||Un’illusione immobile che inganna più sensi, ferma o legata a una persona o a un oggetto.|208
3|Apparizioni|s1|||Fai muovere e parlare un’illusione già creata, finché ti concentri.|208
4|Permanenza|s1|||L’illusione resta finché non la togli tu, anche quelle con movimenti già decisi.|209
5|Orrida Realtà|v2|PER+Sotterfugio|Percezione + Autocontrollo/Istinto della vittima|Per la scena una sola vittima subisce davvero l’illusione: 1 danno letale per successo, non assorbibile.|209
6|Incubo Condiviso|v2 s1+|PER+Sotterfugio|Percezione + Autocontrollo/Istinto di ciascuno|Come Orrida Realtà su più vittime: 1 Punto Sangue per bersaglio, un solo tiro per tutti.|209
6|Padronanza del Fatuus||||I primi tre poteri non costano più nulla e muovi tante illusioni quanta è la tua Intelligenza.|209
7|Fatuus Remoto||PCZ+Sotterfugio|6 se il luogo è familiare, fino a 9|Crei illusioni in un luogo lontano che conosci.|209
7|Interruzione della Realtà||PER+Sotterfugio|7|Per la scena fai sembrare finti oggetti o persone reali.|210
7|Lama dei Demoni|v1 s1+|||Una lama d’illusione che dura la scena e fa danni aggravati: Forza + 1 dado per Punto Sangue speso.|210
8|Sinestesia|v1|PER+Sotterfugio|${VB}; 7 contro una folla|Mescoli i sensi della vittima: −1 alla Percezione per successo.|210
8|Visioni degli Asura|v1|PER+Sotterfugio|${VB} (+1 se ha un’alienazione)|Una notte di visioni per successo; ogni notte la vittima perde 1 Volontà.|210
9|Creazione|s5 v1|PER+Sotterfugio|6 per gli oggetti, la Volontà per chi pensa|Cambi o crei davvero cose e creature, per breve tempo.|211`,
    Daimonion: `
1|Percepire il Peccato||PCZ+Empatia|Autocontrollo/Istinto del bersaglio + 4|Scopri la sua debolezza: 1 successo una Virtù bassa o un fatto recente, 2 un vizio o un segreto, 3+ un’alienazione o la paura più profonda.|211
2|Paura del Vuoto||PRO+Intimidire|Coraggio della vittima + 4|Dopo Percepire il Peccato: panico; con 2 successi la vittima fugge come in Rötschreck, con 3+ crolla.|212
3|Essenza Tormentata|s1+|DES+Occulto|6|Scagli un dardo di dolore: 1 dado di danno aggravato per Punto Sangue speso.|212
4|Psicomachia||||Dopo Percepire il Peccato la vittima tira la sua Virtù più bassa (diff. la tua Volontà): se fallisce combatte un’apparizione del suo vizio.|213
5|Condanna||INT+Occulto|Volontà del bersaglio|Una maledizione: dividi i successi tra durata (da una settimana a per sempre) e gravità.|213
6|Accordo Infernale||||Un patto permanente: spesso l’immunità al fuoco, altri poteri con il Narratore.|213
6|Esca Diabolica|v1|PER+Empatia|${VB}|La lingua dell’Inferno segna e corrompe la vittima, turno dopo turno.|214
7|Scatenare la Piaga|s5|PER+Occulto|6 (contro Costituzione + Robustezza)|Una malattia contagiosa: 1 danno aggravato al giorno, non assorbibile, finché la vittima non se ne libera.|214
7|Servitore Demoniaco|s1+ v1|||Evochi un demone di uno dei sette peccati; ogni Punto Sangue oltre il primo gli dà un pallino.|214
8|Ira di Adramelech|v1|INT+Occulto|Sentiero della vittima|Un turno per successo la vittima brucia come sotto il sole; 3 Punti Sangue per turno per mantenerla.|215
8|Richiamare l’Araldo dell’Inferno|s5|PER+Occulto|7|Evochi un essere potentissimo che non controlli; ogni successo ti infligge 1 danno aggravato non assorbibile.|215
9|Spalancare la Fossa||||Ti sacrifichi per aprire un varco: ne esce una creatura inarrestabile, per un minuto per pallino di Sentiero.|216`,
    Demenza: `
1|Umore da Incubo||PER+Empatia|Sentiero del vampiro o Volontà del mortale|Accendi un umore già presente: la durata cresce con i successi e sposta di 1-2 punti i tiri di frenesia e di Virtù.|216
2|Tormentare l’Anima|s1|PER+Empatia|Percezione + Autocontrollo/Istinto della vittima|Dopo tre turni di conversazione la vittima ha visioni: da una notte (1 successo) a un anno (6+).|217
3|Occhi del Caos||PCZ+Enigmi|6|Leggi schemi nascosti in un evento complesso, in una trama o nel sangue versato.|217
4|Voce di Fuoco||PER+Empatia|7|Dopo tre turni di parole, una vittima per successo cade in preda alla passione o alla follia che scegli.|218
5|Togliersi la Maschera|s1|PER+Intimidire|${VB}|Dopo un turno di attenzione la vittima prende cinque alienazioni; i successi dicono per quanto.|218
6|La Chiamata||PCZ+Empatia|6|Solo tra Malkavi: parli da mente a mente con uno di generazione pari o inferiore.|218
7|Macchiare l’Anima|v1|PER+Empatia|${VB}|Dai una nuova alienazione; la vittima può spendere Volontà per cancellare i successi uno a uno.|219
7|La Spada di Malkav|v1|INT+Intimidire|${VB}|Guardandola negli occhi cambi una verità fondamentale della vittima.|220
7|Pavimentare il Sentiero||PER+Sotterfugio|Prontezza + Sotterfugio del bersaglio|Con successi almeno pari al suo Istinto/Autocontrollo cambi una delle sue Virtù.|220
8|Prigione della Mente||CAR+Intimidire|8 (contro Prontezza + Coraggio)|Con il tuo sangue addosso e uno sguardo, la vittima resta chiusa in un mondo immaginario.|220
9|Dono del Fratello|v1|||Toccandolo liberi qualcuno da ogni alienazione e influsso mentale; recupera la Volontà e per una settimana ha 1 dado in più nei tiri Mentali.|221`,
    Dominazione: `
1|Comando||PER+Intimidire|${VB}|Guardandolo negli occhi dai un ordine di una sola parola; con 3+ successi obbedisce appieno.|221
2|Suggestione||PER+Autorità|${VB}|Impianti un ordine complesso, subito o per dopo. Non può farsi del male né tradire la sua Natura.|221
3|L’Oblio della Mente||PRO+Sotterfugio|${VB}|Togli o riscrivi i ricordi: da uno per un giorno (1 successo) a intere scene (4) o periodi di vita (5).|222
4|Condizionamento||CAR+Autorità|${VB}|Prova prolungata, per mesi: servono da 5 a 10 volte l’Autocontrollo/Istinto del bersaglio. Poi ti obbedisce sempre.|222
5|Possessione||CAR+Intimidire|7 (contro la Volontà del bersaglio, diff. 7)|I tuoi successi netti ne consumano la Volontà; a 0 entri nel suo corpo mentre il tuo giace in torpore. Solo sui mortali.|223
6|Incatenare la Psiche|s1|PER+Intimidire|Costituzione + Empatia del bersaglio|Un servo disobbediente si contorce per un turno per successo e subisce ogni volta 1 danno contundente.|223
6|Lealtà||||Sempre attivo: +3 alla difficoltà per chi cerca di dominare chi è già tuo.|223
6|Obbedienza||||Non serve più lo sguardo: basta il tocco o la voce.|223
7|Immobilizzare la Carne Mortale||PER+Medicina|Volontà attuale della vittima + 2|Fermi una funzione del corpo per un turno per successo. Impossibile oltre 10.|223
7|Manipolazione di Massa||||Usi un tuo potere sul più forte di una folla: ogni successo in più coinvolge un’altra persona.|223
8|Dominio a Distanza|v1|PCZ+Empatia|Prontezza + Furtività del bersaglio|Usi Dominazione su chi conosci, ovunque sia; 1 Volontà in più sugli esseri soprannaturali.|224
9|Parlare attraverso il Sangue|V|PER+Autorità|4 + generazioni da attraversare|Dai un ordine ai tuoi discendenti di sangue, tramandato di generazione in generazione.|224`,
    Mytherceria: `
1|Bazzecola||||Usando l’azione del turno sai se qualcuno sta mentendo, ma non quale sia la verità.|224
2|Vista Fatata||||Riconosci le fate, chi ne è toccato e la magia che non viene dai morti.|225
3|Assorbire l’Aura||PCZ+Empatia|secondo l’età e la forza della traccia|Assorbi le impressioni da un oggetto: ogni successo un’immagine o un tratto di chi l’ha avuto; la traccia sparisce.|225
4|Simbolo delle Fate||INT+Rapidità di Mano|7 per gli oggetti, Volontà + 2 per le persone|Un sigillo che confonde: chi entra o tocca perde 2 dadi d’Intelligenza.|225
5|Indovinello Fantastico||PER+Occulto|${VB}|La vittima medita sull’enigma finché non raccoglie il triplo dei tuoi successi con Prontezza + Occulto (diff. 8).|226
6|Furto Mentale||PCZ+Sotterfugio|${VB}|Rubi pensieri e ricordi senza che la vittima se ne accorga.|226`,
    Ogham: `
1|Consacrazione di Esus|s1|DES+Occulto|5|Un sacrificio e un albero vivo: le piante dell’area legano e colpiscono i nemici.|226
2|Guerriero di Toutatis|s1|COS+Occulto|6|Dal sacrificio di un guerriero ricavi un guado che ti irrobustisce in battaglia.|227
3|Mhallacht del Cyhyraeth|s1|CAR+Occulto|7|Incidi il nome del nemico sul corpo di una persona a lui cara: lo colpisce una maledizione.|228
4|Guado di Taranis|s5|COS+Occulto|8|Tre notti di preparazione. Finché dura niente Rötschreck; fuoco e sole fanno danni letali che assorbi. Il sigillo ti infligge 1 danno aggravato.|228
5|Sete di Donn|s1|FOR+Occulto|9 (−1 per ogni vittima oltre la prima, minimo 4)|Per la notte bevi dalla terra: ogni turno 1 Sangue e 1 Volontà, rendendo sterile il terreno attorno.|229`,
    Oscurazione: `
1|Il Silenzio della Morte||||Nessun rumore nasce entro 7 metri da te; quelli da fuori si sentono. Con 2 Punti Sangue leghi il silenzio a un luogo.|230
2|Presenza Inosservata||PRO+Furtività|5-9 secondo quanto ti fai notare|Passi inosservato senza tirare; il tiro serve solo se parli, urti qualcosa o attiri l’attenzione.|230
3|Maschera dei Mille Volti||PER+Espressione Artistica|7|Gli altri vedono un altro volto; per imitarne uno preciso devi averlo studiato.|230
4|Svanire dall’Occhio della Mente||INT+Furtività|Prontezza + Consapevolezza di chi guarda|Sparisci davanti a tutti: con 1-3 successi sbiadisci, con più di 3 scompari.|231
5|Ammantare le Moltitudini||||Estendi un tuo potere di Oscurazione a una persona in più per pallino di Furtività.|231
6|Mascherare il Diavolo||||La tua aura e la tua Bestia non si vedono: i poteri che le cercano falliscono.|231
7|Fortezza del Silenzio|s1|||Ti isoli da ogni disturbo per meditare; più difficile accorgersi di ciò che accade fuori.|231
8|Mietitore del Cuore||PER+Espressione Artistica|Prontezza + Sesto Senso del bersaglio (massimo 9)|Prendi l’aspetto della persona più adatta a manipolarlo, anche senza conoscerla.|232
9|Oscurare la Creazione di Dio|V|PRO+Sotterfugio|9|Cancelli dal mondo il ricordo di te: più successi, più tracce svanite.|232`,
    Ottenebramento: `
1|Gioco d’Ombra|s1|||Per la scena +1 dado a Intimidire e Furtività; muovi, allunghi e animi le ombre.|233
2|Sudario della Notte||PER+Occulto|7|Una nube di tenebra di 3 metri (altri 3 per ogni successo in più) entro 50 metri: acceca e soffoca i suoni.|233
3|Braccia di Arimane||PER+Occulto|7|Un tentacolo d’ombra di 2 metri per successo, entro 7 metri, con Forza e Destrezza pari a Ottenebramento; altri Punti Sangue li rafforzano.|233
4|Ombre Notturne||PRO+Occulto|7|Un’immagine d’ombra per successo, o una sola molto grande; per riconoscerle serve Percezione + Prontezza (diff. 9).|234
5|Forma Tenebrosa|s3|||In tre turni diventi ombra: niente danni fisici, dati o subiti; passi dalle fessure e avvolgi i nemici.|234
6|Attraversare l’Abisso||INT+Furtività|7|Entri in un’ombra ed esci da un’altra che vedi; Intelligenza + Rissa per afferrare qualcosa attraverso.|234
6|Tenebra Interiore|s1|VOL|6|Una nube nera ti esce dalla bocca: fugge chi ha meno Coraggio dei tuoi successi.|235
7|Gemello d’Ombra|s1|VOL|8|Liberi un’ombra per un’ora per successo: ha metà degli Attributi e delle Abilità di chi l’ha proiettata.|235
8|Segreta|s1|PRO+Intimidire|7 (contro Destrezza + Occulto, diff. 7)|Chiudi la vittima in un guscio di tenebra; i mortali soffocano.|235
9|Dimora di Arimane|v2|PER+Occulto|6|Dopo tre turni la tenebra riempie l’area: danni aggravati pari ai successi a chi vi si trova.|235`,
    Potenza: `
1|Potenza||||Un dado in più per pallino nei tiri e nei danni basati sulla Forza (sempre attivo).|236
1|Forza del Sangue|s1|||Per un turno i dadi di Potenza diventano successi automatici, anche nei danni in mischia.|236
6|Schiacciare|s2|||Per la scena i colpi contro oggetti, armi e armature li distruggono.|236
7|Brutalità||||I pugni fanno danni letali e si possono solo schivare, non parare né bloccare.|236
8|Contraccolpo|s3|||I successi di Potenza restano «in attesa» nella vittima ed esplodono quando hai deciso.|237`,
    Proteide: `
1|Occhi della Bestia||||Vedi anche nel buio totale; gli occhi brillano e i mortali si spaventano.|237
2|Armi Ferine|s1|||Per la scena artigli o zanne da Forza + 1 danni aggravati; +2 dadi per arrampicarti.|237
3|Fusione con la Terra|s1|||In un turno sprofondi nel suolo e vi riposi al sicuro. Sentiero (diff. 6) per emergere se c’è un pericolo.|237
4|Forma della Bestia|s1|||In tre turni (uno in meno per Punto Sangue in più) diventi lupo, da Forza + 1 aggravati e −2 alla difficoltà di Percezione, o pipistrello che vola.|238
5|Forma di Nebbia|s1|||In tre turni (meno con altro sangue) diventi nebbia: immune ai colpi fisici, passi dalle fessure.|239
6|Adattamento|s1|||In un turno clima, freddo, cadute e disastri naturali non ti danneggiano più (non vale per sole e fuoco).|239
6|Carne di Marmo|s3|||I danni fisici contro di te si dimezzano (non fuoco, sole e danni soprannaturali).|239
6|Controllo della Terra||||Ti muovi sotto terra a metà velocità e senti ciò che accade entro 50 metri.|239
6|Dono di Loki|s2|||Prendi la forma dell’ultimo essere da cui hai bevuto.|239
6|Ripristinare il Vero Aspetto|v1|PER+Affinità Animale|${VB}|Al tocco un mutaforma torna alla sua vera forma per un turno, o più.|239
6|Sonno Effimero|v1|||Dormi tutto il giorno in Forma di Nebbia.|240
7|Corpo Spettrale|s3|||Subito incorporeo pur sembrando normale: i danni fisici non ti toccano.|240
7|Forma della Bestia Furiosa|s3|||In tre turni (meno con altro sangue) una bestia gigantesca: 7 pallini in più tra gli Attributi Fisici.|240
7|Il Segreto Strisciare della Morte||||In torpore ti sposti di un metro all’ora, se nessuno guarda.|240
8|Purificazione della Bestia Impalata|s1|VOL|8|Espelli dal corpo ogni oggetto estraneo, anche il paletto.|240
9|Estratto di Sangue di Fenice||||Distrutto, rinasci dalle ceneri dopo tante notti quanta è la tua Generazione.|240`,
    'Quietus · Cruscitus': `
1|Essenza Sanguinea|s1|VOL|9|Prova prolungata sulla vittima dissanguata: 1 danno aggravato non assorbibile per successo. Alla fine ne estrai il cuore, che conserva l’essenza.|241
2|Tocco dello Scorpione|s1+|VOL|6|Trasformi sangue in veleno, su un’arma, nella saliva o al tocco: ogni punto indebolisce la Costituzione della vittima.|241
3|Richiamo di Dagon|v1|PCZ+Sesto Senso|6 entro un’ora o pochi metri, 7 un giorno, 8 una settimana, 9 un mese, 10 oltre|Fai scoppiare i vasi di chi hai toccato, anche da lontano; poi Costituzione contro Costituzione per i danni letali.|243
4|Carezza di Baal|s1+|VOL|6|Il tuo sangue diventa acido: 1 danno aggravato per successo a chi lo tocca, anche sulle lame.|243
5|Stimolare il Sangue del Mortale||COS+Occulto|6|Dopo esserti nutrito di un mortale, ogni successo raddoppia un Punto Sangue preso.|243
6|Sapore di Morte|s2+|VOL|7|Una resina velenosa e corrosiva: 2 Punti Sangue per ciascuno convertito.|244
7|Contatto Estasiante||||Bevi attraverso la pelle: fino a 2 Punti Sangue per turno.|244
8|Sangue di Distruzione|s1|VOL|7|Tutto il tuo sangue diventa veleno o acido: guai a chi ti morde.|244
9|Indebolire il Sangue degli Antichi||VOL|Costituzione della vittima (vedi manuale)|Rubi la potenza del sangue di un altro vampiro per abbassare la tua Generazione.|244`,
    'Quietus · Hematus': `
1|Temperamento del Sangue|s1+|INT+Manualità|6|Rendi un oggetto resistente come un vampiro: 1 Punto Sangue e un turno per ogni cubo di 30 cm.|245
2|Verità del Sangue|v1|PCZ+Sotterfugio|${VB}|Con 1 Punto Sangue dell’interrogato in una ciotola, per la scena tiri a ogni sua dichiarazione: più successi, più capisci quanto è vera e perché.|245
3|Purificato nel Sangue|v1 s1|VOL|livello del potere da togliere + 4|Un’ora per potere: liberi il soggetto da condizionamenti e incanti; lui spende sangue pari al livello.|246
4|Onde nel Cuore|s1|CAR+Empatia|7 (5 se provi quell’emozione, 9 se ne provi una opposta)|Imprimi un’emozione nel sangue: la proverà chi lo beve.|246
5|Sudore Sanguigno|v1|PER+Intimidire|${VB}|Con una goccia del suo sangue e tre turni, la vittima suda 1 Punto Sangue per successo e confessa le colpe.|247
6|Risveglio del Sangue||PCZ+Empatia|7|Rivivi i ricordi di chi ti ha nutrito.|247
7|Arginare il Fiume del Cuore|s1+|VOL|5 + Punti Sangue concentrati|Concentri il sangue in un punto: niente perdite né morsi da lì; oppure blocchi il sangue di un altro.|247
8|Canto della Vitae Lontana|s4|PRO+Intimidire|${VB}|La vittima rivive tutto il dolore che ha causato nutrendosi.|248
9|Condannare i Peccati del Padre|V|PER+Occulto|4 + 1 per generazione di discendenti|Colpisci un intero lignaggio con un potere minore di Hematus; il sangue speso è pari alla difficoltà.|248`,
    Robustezza: `
1|Robustezza||||Un dado in più per pallino ai tiri di Costituzione e all’assorbimento, anche dei danni aggravati (sempre attivo).|249
1|Tempra del Sangue|s1|||Una volta per turno assorbi in automatico tanti danni quanti i pallini di Robustezza.|249
6|Anatema del Cavaliere|s2|||Per la scena un’arma che ti colpisce senza ferirti si spezza; i colpi senz’armi feriscono chi li dà.|249
7|La Benedizione della Vitalità|s1+ v1|COS+Sopravvivenza|8|Presti a un altro la tua Robustezza, 1 Punto Sangue per pallino.|249
8|Carne Corazzata|s2|||Per la scena fai Forza + Robustezza danni contundenti a mani nude e blocchi le armi con il corpo.|250`,
    Serpentis: `
1|Sguardo Incantatore||||−1 alla difficoltà dei tiri Sociali; il tuo sguardo immobilizza una persona (chi è soprannaturale se ne libera con 1 Volontà).|250
2|Fauci Tifoniche|s1|FOR|7 per colpire|Lingua e fauci mostruose: danni aggravati pari alla Forza, anche come attacco in più, e bevi da chi ferisci.|250
3|Pelle di Serpente|s1|||Assorbi a difficoltà 5 e la Costituzione assorbe anche gli aggravati (non sole e fuoco); passi dove passa la testa.|250
4|Avatar Tifonico|s1|||In tre turni (meno con altro sangue, subito con 4) sciacallo o serpente mostruoso: +2 a Forza, Destrezza e Costituzione.|251
5|Madre dei Mostri|s1+|||Generi una Bestia Tifonica che ti obbedisce; ti costa un livello di salute finché vive.|251
6|Veleno di Echidna|s1|||Il morso aggiunge danni letali pari a Serpentis; i mortali che resistono restano quasi paralizzati.|252
7|Forma della Tempesta|s2|||2 Punti Sangue per turno: diventi una tempesta di 3 metri per pallino, immune ai danni fisici.|252
8|Furia di Cerbero|s2|||Due teste in più, ciascuna con una propria azione (morso, Dominazione…).|252
9|Divinità|s3|||In un turno assumi la forma di un dio: dividi i pallini di Serpentis tra gli Attributi.|252`,
    Spiritus: `
1|Aiuto degli Spiriti|s1|PER+Occulto|6|Risvegli lo spirito di un oggetto: tanti dadi in più quanti i successi, da usare con quell’oggetto nella scena.|253
2|Evocare Spiriti Bestiali|s1|CAR+Affinità Animale|7|Uno spirito animale prende corpo e ti serve; i successi dicono per quanto.|253
3|Aspetto della Bestia|s1|PER+Occulto|7|Un turno per successo hai la dote di un animale (il balzo della rana, la corsa del cavallo…).|254
4|Fame Bestiale||PER+Intimidire|8|Consumi uno spirito: recuperi 1 Volontà per successo.|254
5|La Bestia Selvaggia|s2|||Forma felina: Forza +3, Destrezza e Costituzione +2, artigli aggravati; Aspetto 0 e Persuasione −3.|254
6|La Bestia Spirito|s1 v1|||Ti fondi con uno spirito animale: puoi camminare al sole; Intelligenza −2, Prontezza −1.|254`,
    Temporis: `
1|Clessidra della Mente||PCZ+Consapevolezza|6|Senti il tempo con precisione assoluta; il tiro serve per accorgerti di chi lo altera.|255
2|Contemplazione Ricorrente|v1|PRO+Consapevolezza|6|La tua mente esce dal tempo e ragiona con calma, anche in difesa; il corpo non agisce. Vale anche per bloccare un altro in un ricordo.|255
3|Movimento Pesante|s1|INT+Occulto|4 per un carretto, fino a 9 per una freccia veloce|Rallenti un bersaglio secondo i successi.|255
4|Pazienza delle Norne|s1 v1|INT+Occulto|come Movimento Pesante|Rallenti più bersagli insieme; oppure, con 2 Punti Sangue, ne fermi uno del tutto.|255
5|Dono di Cloto|s3|INT+Occulto|7|Un turno per successo Temporis vale come Velocità.|256
6|Bacio di Lachesi|s2|PER+Occulto|4 + Costituzione del bersaglio|Al tocco invecchi o ringiovanisci una persona o un oggetto.|256
7|Ingannare le Parche|v1 s3|PRO+Occulto|7|Esci dal tempo per un turno per successo; porti con te altri, uno per punto di Prontezza. Poi rischi danni aggravati.|257
8|Bacio di Clio|s5|COS+Occulto|8|Torni indietro nel tempo: da una settimana (1 successo) a un secolo (5).|257`,
    'Valeren · Guaritore': `
1|Percepire Vitalità||PCZ+Empatia|7|2 successi: quanti danni ha; 3: quanto sangue; 4+: malattie e maledizioni. Anche con Medicina.|258
2|Dono del Sonno||VOL|6|Al tocco togli il dolore (niente penalità per un turno per successo) o addormenti; chi resiste tira la Volontà.|258
3|Tocco del Guaritore|s1+|||Curi un altro come te stesso: 1 Punto Sangue per livello, 3 per un livello aggravato, 2 per una malattia.|258
4|Veglia del Pastore|v2|||Barriera di 3 metri attorno a te: chi vuole entrare deve vincere una prova di Volontà.|259
5|Alleggerire l’Anima Bestiale|v2|COS+Empatia|10 meno il Sentiero del soggetto|Tiri fuori l’anima e la curi: recupera Sentiero e Virtù. Non funziona con Sentiero 0.|259
6|Giudizio del Padre|v1|PER+Medicina|7 (contro la Volontà, diff. 9)|Ogni successo rende inutilizzabile 1 Punto Sangue del bersaglio, che lo libera con 1 Volontà ciascuno. Anche con Empatia.|259
7|Sguardo di Beatitudine||||Dono del Sonno e Tocco del Guaritore funzionano a vista, senza contatto.|259
8|Canto di Raziel|v1|CAR+Espressione Artistica|7|1 Volontà per ascoltatore: il canto ne placa la frenesia e ne guarisce l’animo.|260
9|Porta del Paradiso||||Riporti in vita chi è morto da meno di una settimana, non per vecchiaia (vedi manuale per il costo).|260`,
    'Valeren · Guerriero': `
1|Percepire Morte||PCZ+Medicina|7|2 successi: quanto assorbe il bersaglio; 3: quanto sangue ha un vampiro o un ghoul; 4+: malattie e maledizioni.|260
2|Colpo Anestetico||VOL|6|Come Dono del Sonno, anche insieme a un attacco di Rissa.|260
3|Tocco Ardente|s1+|DES+Rissa|6|Mentre lo tieni, −2 dadi al bersaglio per Punto Sangue e 1 danno contundente; i vampiri rischiano la frenesia.|260
4|Corazza della Furia di Caino|s1|COS+Armi da Mischia|7|Per la scena 1 punto d’armatura per successo (massimo 5); ogni 2 successi +1 dado contro il Rötschreck.|261
5|Fine della Veglia|v1|||Uccidi senza dolore chi è pronto a morire, toccandogli il cuore. Percezione + Empatia (diff. 7) per assorbirne l’anima.|261
6|Combattimento nei Sogni||VOL|7 (contro la Volontà, diff. 7)|Combatti nei sogni del bersaglio; contano gli Attributi Mentali e Sociali.|262
6|Vendetta di Samael|s3|||Il prossimo attacco in mischia riesce con tutti i dadi e fa 2 dadi di danno in più.|262
7|Infuocata Agonia||||Tocco Ardente continua anche a distanza e riduce pure la resistenza.|263
8|Canto dell’Insanguinato|v3 s5|CAR+Espressione Artistica|7|Confessi i tuoi dubbi e te ne liberi. La prima volta in un capitolo non costa e non si tira.|263`,
    'Valeren · Osservatore': `
1|Percepire Corso della Vita||||Senti quando una persona o un fatto conterà nel tuo futuro. Con 1 Volontà e Percezione + Enigmi o Empatia (diff. 7) fai una domanda per successo.|263
2|Tocco Pacificante|s1 v1|||Per tre turni chi ti è ostile ha +2 per colpirti e −2 alla difficoltà contro la frenesia.|263
3|Carezza del Reietto|s1|PER+Empatia|7|Una notte per successo gli altri respingono la vittima: +1 alla difficoltà dei suoi tiri Sociali.|264
4|Latore di Pace|v2|||Un’aura di pace in una sala, per tanti turni quanto il tuo Sentiero: chi vuole attaccare deve prima riuscire a volerlo.|264
5|Respiro dell’Anima||INT+Occulto|6 (4 con un bacio, 9 da lontano)|Bevi dal respiro 1 «Punto Sangue» per turno, per tanti turni quanti i successi.|264
6|Passaggio Sicuro||||Sempre attivo: ospitalità ovunque; −2 dadi a chi ti insegue con cattive intenzioni.|264
7|Aversione||||Carezza del Reietto funziona a vista, e la difficoltà dei tiri Sociali sale di 2.|265
8|Purificazione|v1|VOL|8 (contro la Volontà dello spirito)|Con 3 successi di vantaggio scacci uno spirito o un demone.|265
9|Scambio di Anime|v1|PER+Occulto|8|Scambi le anime di due persone che vedi: Sentiero, Virtù e Natura.|265`,
    Velocità: `
1|Velocità||||Un dado in più per pallino ai tiri di Destrezza e all’iniziativa; +1 metro per pallino di movimento (sempre attivo).|265
1|Azioni rapide|s1|||Per un turno tante azioni quanti i pallini senza aumento di difficoltà; al massimo metà (per eccesso) possono essere attacchi. La riserva si divide comunque.|265
1|Corsa|s1|||Moltiplichi il movimento per 1 + Velocità: un turno in combattimento, la scena altrimenti.|265
6|Impeto|s2|||Aggiungi Velocità come dadi a un tiro di Forza; in combattimento atterri il bersaglio.|265
6|Precisione|s1|||Velocità diventa successi automatici in un lavoro di precisione.|266
6|Proiettile|s1|||Rinunci a parte di Velocità per il turno: diventano successi automatici nei danni di un’arma lanciata.|266
7|Fiore della Morte|s4|||Per il turno Velocità dà successi automatici, non dadi, a tutti i tiri di Destrezza.|266
7|Rapidità|s1+|||Un’azione in più, come se la tua Velocità fosse più alta di un livello.|266
8|Contronatura|s5|||5 Punti Sangue per turno: attraversi muri e corpi come se non ci fossero.|267
9|Tempo Fuori dal Tempo|s3|||Ti sposti del massimo movimento prima che un attacco ti colpisca, anche dopo il suo tiro.|267`,
    Vicissitudine: `
1|Aspetto Malleabile|s1|INT+Scultura Corporea|6|Cambi il tuo aspetto o la voce. Per copiare qualcuno: Percezione + Scultura Corporea (diff. 8).|268
2|Manipolazione dell’Argilla Mortale|s1|DES+Scultura Corporea|5 per abbruttire, fino a 9 o 10 per abbellire|Modelli carne, muscoli e grasso di chi tieni fermo, anche per spostarne la protezione.|268
3|Trasformazione della Struttura Ossea|s1|FOR+Scultura Corporea|7|Modelli le ossa: come attacco 1 danno letale per successo, oppure crei spuntoni e artigli.|268
4|Risvegliare la Forma Zulo|s2|||Mostro da guerra: Attributi Fisici +3, Sociali a 0, artigli e zanne; puoi intimidire con la Forza.|268
5|Il Corpo Incauto|s1+|||Stacchi parti del corpo che si muovono da sole: 1 Punto Sangue per le piccole, 2-3 per un arto, fino a 5 per il tronco.|269
6|Chirottero Predatore|s3|||Forma zulo alata: voli a 40 km/h e afferri con gli artigli.|269
7|Sangue della Terra||||Il tuo sangue è denso e corrosivo: brucia chi lo tocca e nutre a metà velocità chi ti morde.|270
8|Sublimazione della Carne Larvale||FOR+Scultura Corporea|6 (servono 5 successi)|Strappi la carne viva di una vittima, che crolla Inabilitata, e ne fai ciò che vuoi.|270
9|L’Ultimo Dracul|s6|||Forma di drago: Forza e Costituzione doppie, armatura 4, 5 livelli Contuso in più, ali e fuoco.|270`,
    Volo: `
1|Planata||||Scendi dolcemente da ogni altezza e plani a lungo; porti al massimo 1 kg.|271
2|Volo||DES+Atletica|6|45 km/h e fino a 10 kg. Il tiro serve per ogni manovra; −2 dadi per schivare in volo.|271
3|Volo esperto||DES+Atletica|5|60 km/h e fino a 25 kg; si tira solo per le manovre difficili.|271
4|Volo veloce||||90 km/h e fino a 50 kg.|271
5|Signore dell’aria||||120 km/h e fino a 100 kg.|271`,
  };

  // Vie delle stregonerie del sangue: sangue e tiro sono quelli della stregoneria, salvo dove indicato
  const T = (testo) => testo.trim().split('\n').map((r) => { const [liv, nome, effetto, extra] = r.split('|'); return { liv: Number(liv), nome, effetto, costo: extra === 'v' ? 's1 v1' : 's1', tiro: 'VOL', diff: Number(liv) + 3 }; });
  const K = (testo) => testo.trim().split('\n').map((r) => { const [liv, nome, attr, effetto, extra] = r.split('|'); return { liv: Number(liv), nome, effetto, costo: extra === 'v' ? 's1 v1' : extra === '+' ? 's1+' : 's1', tiro: `${attr}+Occulto`, diff: Number(liv) + 4 }; });
  const STREGONERIE = {
    Taumaturgia: {
      nota: '1 Punto Sangue e un tiro di Volontà, difficoltà livello + 3. Rituali: Intelligenza + Occulto, difficoltà livello + 3 (massimo 9).',
      vie: {
        'Creatio Ignis': { pag: 297, poteri: T(`
1|Candela|Fiamma nel palmo; scagliata (Percezione + Consapevolezza) fa 1 danno aggravato per turno, assorbirlo è a difficoltà 3. 10 metri di gittata per successo.
2|Palmo di fiamma|1 danno aggravato per turno, difficoltà 4 per assorbire.
3|Fuoco da campo|2 danni aggravati per turno, difficoltà 5 per assorbire.
4|Falò|2 danni aggravati per turno, difficoltà 7 per assorbire.
5|Inferno|3 danni aggravati per turno, difficoltà 9 per assorbire.`) },
        'Iter Pernix': { pag: 297, poteri: T(`
1|Un viaggiatore|1 cavalcatura o persona viaggia a 45 km/h per un’ora per successo, senza stancarsi (non in combattimento).
2|Un carro|Fino a 6 cavalcature o 1 carro.
3|Un convoglio|Fino a 12 cavalcature o 4 carri.
4|Una colonna|Fino a 24 cavalcature, 8 carri o 1 macchina d’assedio.
5|Un esercito|Fino a 48 cavalcature, 16 carri o 4 macchine d’assedio.`) },
        'Potestas Motus': { pag: 297, poteri: T(`
1|Mezzo chilo|Muovi un oggetto a distanza, un turno per successo; con 5 successi per la scena.
2|10 kg|Puoi manovrare armi: i successi sono i colpi a segno del primo turno, con Forza pari alla Via.
3|100 kg|Sollevi te stesso o un altro e voli alla velocità di corsa; chi non vuole resiste con la Volontà.
4|250 kg|Sollevi e scagli grandi pesi.
5|500 kg|Sollevi e scagli pesi enormi.`) },
        'Potestas Tempestatum': { pag: 298, poteri: T(`
1|Nebbia o brezza|+1 alla difficoltà di Percezione, gittate dimezzate; piccoli cambi di temperatura. Una scena per successo.
2|Pioggia o neve|+2 alla difficoltà di Percezione, gittate dimezzate.
3|Forti venti|+2 agli attacchi a distanza; Destrezza (diff. 6) ogni turno per restare in piedi.
4|Tempesta|Gli effetti di pioggia e forti venti insieme.
5|Temporale|Percezione + Occulto per colpire con un fulmine: 10 dadi di danni letali.`) },
        'Potestas Elementorum': { pag: 299, poteri: T(`
1|Forza della Terra|3 punti temporanei tra Forza e Costituzione, un turno per successo (poi 1 Volontà per turno), finché tocchi terra.
2|Testimoni Lignei|Un oggetto ti racconta ciò che è successo attorno a sé: 1 successo i fatti principali, 5 i dettagli.
3|Animare gli Inanimati|Un oggetto si muove ai tuoi ordini per un’ora, finché lo vedi; al massimo tanti quanta è la tua Intelligenza.|v
4|Forma Elementale|Diventi terra, aria o acqua fino all’alba; con 3+ successi usi ancora le Discipline.
5|Evoca Elementale|Evochi silfide, gnomo, salamandra o ondina (3 in tutti gli Attributi, +1 per successo). Per comandarlo: Persuasione + Occulto, difficoltà 4 + successi.`) },
        'Potestas Exsecrabilis': { pag: 300, nota: 'Serve una parte della vittima e la maledizione va detta ad alta voce; la vittima resiste con la Volontà (diff. 7).', poteri: T(`
1|Stimmate|+2 alla difficoltà dei tiri Sociali della vittima (massimo 9) fino al tramonto dopo.
2|Malanno|−1 dado per successo (massimo −3) ai tiri di Forza, Destrezza e Costituzione, per tante notti quanta è la tua Volontà.
3|Capro Espiatorio|Una notte per successo chiunque veda la vittima la scambia per un suo nemico.
4|Corrompere Corpo|Un Attributo (Forza, Destrezza, Costituzione o Aspetto) scende a 1 e −1 dado a tutto: da una notte a un anno.
5|Accidia|La vittima perde un successo in ogni tiro e non ne può avere più di 2; durata come Corrompere Corpo, resiste a difficoltà 8.`) },
        'Potestas Vitae': { pag: 301, poteri: T(`
1|Assaggio del Sangue|Da una goccia capisci generazione, freschezza e quantità del sangue; 5 successi per tutti i dettagli.
2|Risveglio del Sangue|Al tocco il bersaglio spende 1 Punto Sangue per successo come vuoi tu (guarire o Attributi).
3|Recipiente Interno|Dividi i successi: 1 generazione in meno, o un’ora di durata, per successo.
4|Furto di Vitae|Da 50 metri rubi 1 Punto Sangue per successo; i mortali subiscono altrettanti danni letali.
5|Calderone di Sangue|Al tocco fai bollire il sangue: un mortale muore, un vampiro perde 1 Punto Sangue e subisce 1 danno aggravato per successo.`) },
      },
      rituali: `
1|Contratto di Sangue|Un patto firmato col sangue: chi firma cede Punti Sangue finché non lo rispetta.|303
1|Crittare/Decrittare Missiva|Uno scritto leggibile solo dal destinatario, oppure dadi in più per capirne uno cifrato.|303
1|Deviazione della Maledizione Lignea|Il primo paletto diretto al cuore va in polvere.|303
1|Difesa del Rifugio Consacrato|La luce del sole in una stanza chiusa diventa luce di luna.|303
1|Dominio della Vita|Per una notte sembri vivo: mangi, respiri, hai calore.|303
1|Illuminare le Tracce della Preda|Vedi brillare il percorso di chi cerchi.|303
1|Purezza della Carne|Il corpo espelle veleni, malattie, armi e impurità.|303
1|Risveglio con la Freschezza della Sera|In caso di pericolo ti svegli di giorno, senza il limite del Sentiero.|304
1|Scudo di Ambrus Kelemen|Un ciondolo con tante cariche quanta è la tua Taumaturgia: dadi per non farsi sorprendere o per assorbire.|304
1|Rito d’Introduzione|(Tremere) Ti presenti al reggente e al clan della città con il pensiero.|312
2|Arma Infuocata|3 Punti Sangue e 1 danno: l’arma fa danni aggravati per tanti colpi quanti i successi.|304|||s3
2|Cammino del Sangue|Con 1 Punto Sangue del soggetto scopri la sua generazione, il clan e un antenato per successo; con 3 successi anche i Vincoli di Sangue.|305
2|Comunione con il Cainita|Parli col pensiero con un altro vampiro a qualsiasi distanza.|305
2|Estinguere|Per la notte spegni con una parola tanti fuochi quanti i successi.|305
2|Evoca Spirito Guardiano|Uno spirito ti avverte dei pericoli per 24 ore.|305
2|Sollievo della Terra Natale|Terra natia e 2 Punti Sangue: un unguento che guarisce 1 danno aggravato a notte.|305|||s2
2|Testimone dei Sussurri|Un occhio o un orecchio che spia per te da lontano: pronto dopo una settimana, poi 1 Punto Sangue ogni volta che lo usi.|305|||s3
2|Indossare la Maschera delle Ombre|Tu e al massimo tanti compagni quanta è la tua Prontezza diventate trasparenti e silenziosi, un’ora per successo.|305
2|Tutela|Un sigillo che ferma chi, nell’Attributo che hai scelto, ha meno pallini del livello del rituale (almeno 2). Dura una settimana per successo.|305
3|Assistenti Animati|Gli oggetti di una stanza lavorano per te, una notte per successo: 1 Punto Sangue ogni 3 metri.|306|||s1+
3|Asta della Quiete Tardiva|Un paletto di sorbo che, spezzandosi, striscia da solo verso il cuore: lo raggiunge con 15 successi. Incantato una notte per successo.|306|||s3
3|Kihanah di Samira|Un genio risponde a tre domande di cui nessuno sa la risposta.|306|||s3
3|Passaggio Incorporeo|Attraverso uno specchio diventi incorporeo fino all’alba o finché non lo riattraversi.|307
3|Scrutare il Focolare|Senti chi si trova nel rifugio, una settimana per successo (Percezione + Sesto Senso, diff. 6, per sapere dove).|307|||v1
3|Specchio della Seconda Vista|Lo specchio mostra la vera forma di ogni creatura, una notte per successo.|307
3|Vincolare il Famiglio|Uno spirito prende il corpo di un animale e ti serve.|307
3|Spostamento dello Pneuma|(Setiti) Trasferisci l’anima di un mortale in un animale.|310
4|Arma Animata|Un’arma combatte da sola, cinque turni per successo.|308
4|Camminare nel Fuoco|Per una notte niente Rötschreck per le fiamme e +5 dadi per assorbirle.|308
4|Candela del Tormento|Una candela manda un poltergeist contro la vittima, per 24 ore ogni 20 minuti in cui brucia: 1 Punto Sangue ciascuno, al massimo uno per successo.|308|||s1+
4|Cuore di Pietra|Il cuore diventa roccia: quasi impossibile impalarti, ma i sentimenti si spengono.|308
4|Invisibili Catene del Vincolo|Catene invisibili bloccano tanti bersagli quanto il tuo Occulto (Forza, 2 successi a diff. 8, per liberarsi).|309
4|Scrutare|In uno specchio nero vedi e senti a distanza, un’ora per successo.|309
4|Anima dell’Omuncolo|(Tremere) Dalla tua carne nasce un omuncolo che ti obbedisce: ti costa 2 danni aggravati e un tiro di Volontà (diff. 6), poi 1 Punto Sangue a settimana.|312
5|Consacrare il Rifugio|I Rituali del Rifugio lanciati qui sono permanenti e a −3 di difficoltà.|309
5|Fuga verso un Vero Rifugio|Con 1 Volontà ti teletrasporti nel cerchio del tuo rifugio. Prepararlo richiede 6 notti da 3 Punti Sangue (una in meno ogni 2 successi).|309
5|Incantare Talismano|Un oggetto che potenzia la tua magia: +2 dadi alla Via principale, +1 ai rituali. Una prova ogni settimana per un mese (1 Volontà ciascuna): servono 20 successi.|309|INT+Occulto|8
5|Liberarsi dalle Catene|Togli un Vincolo di Sangue: 5 danni aggravati e un pallino di Volontà a chi si libera.|310
5|Sonno di Pietra|Di giorno sei pietra indistruttibile.|310
5|Riconsegnare il Cuore|(Assamiti) Per un’ora per successo il bersaglio sente le colpe come se avesse Umanità 9.|310
5|Rito di Marduk Ucciso e Risorto|(Assamiti) Se l’amaranto riesce prima dell’alba, anche il sire della vittima e i loro infanti perdono 1 Punto Sangue e 3 Volontà, che vanno all’uccisore.|310
5|Ingannare la Bilancia di Ade|(Setiti) Togli il cuore dal corpo: niente paletti né amaranto, −2 alla difficoltà contro la frenesia, ma il cuore va nascosto. Prova prolungata: 5 successi per il cuore, 12 per la mummia.|311|DES+Medicina|7`,
    },
    Necromanzia: {
      nota: 'Costo e tiro cambiano da potere a potere. Rituali: Intelligenza + Occulto, difficoltà livello + 3 (massimo 9).',
      vie: {
        'Via dei Sepolcri': { pag: 283, righe: `
1|Sbirciare oltre il Sudario||PCZ+Sesto Senso|5|Vedi i fantasmi per la scena.|283
2|Convocazione dell’Anima|s1|PER+Occulto|7 (o la Volontà del fantasma, se è più alta)|Evochi un fantasma di cui sai il nome, con un oggetto che lo riguarda; −1 con un pezzo del cadavere.|283
3|Sottomissione dell’Anima|s1|PER+Occulto|Volontà del fantasma|Il fantasma ti obbedisce; i successi decidono quanto può essere rischioso il compito.|284
4|Infestazione|s1|PER+Occulto|Volontà del fantasma|Leghi un fantasma a un luogo o a un oggetto.|285
5|Tormento||COS+Empatia|Volontà attuale del fantasma (minimo 4)|Colpisci un fantasma come se fossi negli Inferi: 1 danno letale per successo.|285` },
        'Via delle Ceneri': { pag: 277, righe: `
1|Visione del Sudario||PCZ+Sesto Senso|7|Vedi gli Inferi per la scena.|277
2|Lingua dei Regni Bui|v1|PCZ+Occulto|6|Parli con i fantasmi della zona per la scena.|278
3|Toccare gli Inferi|v1|PRO+Occulto|7|Tocchi cose e fantasmi dall’altra parte; 1 Punto Sangue per ogni scena in più.|278
4|Ex Nihilo|v2 s2|COS+Occulto|8|Entri con il corpo negli Inferi da una porta tracciata col gesso o col sangue.|278
5|Maestria del Sudario|v2|VOL|9|Ogni successo sposta di 1 la difficoltà della magia dei fantasmi entro 500 metri.|278` },
        'Via del Cadavere nel Mostro': { pag: 275, righe: `
1|Mortuus in Vultu|s1|||Sembri un cadavere: −2 a Destrezza e Aspetto, +2 dadi a Intimidire.|275
2|Algor Mortis|v1|||Per la scena niente penalità dalle ferite e dadi per resistere a chi gioca con le emozioni; +1 alla difficoltà per manipolare gli altri.|276
3|Maledizione della Vita|v1|INT+Medicina|8|Un vampiro entro 20 metri riprende tutti i fastidi della vita mortale, senza i vantaggi.|276
4|Benedictio Mortis|v1|COS+Occulto|8|Un turno per successo: niente frenesia né Rötschreck, il paletto non ti blocca, sole e fuoco fanno meno male.|276
5|Benedictio Vitae|s12|||Con 12 Punti Sangue torni quasi vivo fino all’alba successiva, conservando i poteri.|277` },
        'Via del Cenotafio': { pag: 278, righe: `
1|Tocco della Morte||PCZ+Sesto Senso|6|Senti se un fantasma ha toccato una persona o una cosa, e quanto tempo fa.|278
2|Svelare le Catene|s1|PCZ+Occulto|7|Capisci se un oggetto è una catena di un fantasma; con 3+ successi, di chi.|279
3|Camminare sulla Tomba||VOL|8|Senti quanto è sottile il Sudario in un luogo.|279
4|Campana a Morto|v1|PCZ+Occulto|7|Senti quando nasce un fantasma entro 500 metri; il tiro per trovarlo.|279
5|Vincolo Effimero|s1 v1|PER+Occulto|8|Con il sangue leghi un fantasma a un oggetto, una persona o un luogo.|279` },
        'Via del Marciume della Tomba': { pag: 280, righe: `
1|Cenere alla Cenere|s1|INT+Medicina|6|Un cadavere si disfa in 5 turni meno i successi.|280
2|Rigor Mortis|v1|INT+Medicina|6|Blocchi un bersaglio entro 25 metri per un turno per successo.|280
3|Abbraccio della Dama Cinerea|v1|DES+Rissa|6|L’arto toccato avvizzisce: 2 danni aggravati.|280
4|Dono della Malinconia|v1|INT+Medicina|6 (contro Costituzione + Robustezza)|Una malattia devastante a un bersaglio entro 20 metri.|280
5|Polvere alla Polvere|s2 v1|VOL|Costituzione del bersaglio + 3|Il tuo sangue riduce in polvere un vampiro: danni aggravati pari ai successi.|281` },
        'Via delle Ossa': { pag: 281, righe: `
1|Sigillo di Abamixtra|s1|PRO+Occulto|7|Un cadavere per successo svolge un compito semplice.|281
2|Risvegliare l’Omuncolo Servitore|s1|INT+Occulto|7|Un pezzo di cadavere diventa una spia che resta entro 100 metri.|281
3|Orda Vacillante|s1+|PRO+Occulto|8|Per ogni successo, con 1 Punto Sangue, due cadaveri combattono per te.|282
4|Malefico Esorcismo|v1|VOL|6 (contro la Volontà del bersaglio)|Scacci l’anima di un mortale dal corpo per un’ora per successo netto.|282
5|Possessione Demoniaca||||Metti un’anima in un corpo appena morto.|282` },
        'Via dei Quattro Umori': { pag: 282, righe: `
1|Bisbigliare all’Anima||||La vittima (entro 100 passi) tira la Volontà a difficoltà 8 o ha incubi e −2 dadi a tutto per tanti giorni quanta è la tua Persuasione.|282
2|Bacio della Madre Oscura|s1|||Il prossimo morso fa danni doppi.|282
3|Umori Oscuri|s2|||Trasformi il sangue in un umore che, al tocco, toglie forze o senno.|282
4|Omento del Mai Nato|s5|PCZ+Occulto|7|Dopo aver bevuto da un cadavere: +2 dadi d’assorbimento e niente penalità per la scena. Il tiro fa vedere gli Inferi.|283
5|Lamento di D’hainu|v2|COS+Atletica|7|5 metri per successo: chi fallisce la Volontà (diff. 7) è sopraffatto dalla disperazione.|283` },
        'Via del Tormento': { pag: 285, righe: `
1|Canto dei Morti|s1|PER+Occulto|Volontà del bersaglio|Una notte per successo di depressione e ansia.|285
2|Evocare Fatuo|s1|CAR+Occulto|5|Una sfera di luce spettrale che attira i mortali.|285
3|Strazio|s1|PER+Occulto|Volontà del bersaglio|Incubi della propria morte: la vittima non riposa.|286
4|Allucinazioni|s1|PER+Occulto|7|Un’apparizione per successo, fredda e senza sostanza.|286
5|Minaccia Spettrale|s1|PER+Occulto|8|Fantasmi maligni tormentano la vittima, con −1 di difficoltà per successo.|286` },
        'Via Vitrea': { pag: 287, righe: `
1|Occhi delle Presenze||PCZ+Occulto|6|Vedi la morte vicina e le ferite, come i fantasmi.|287
2|Aura di Putrefazione|s1+|||Gli oggetti entro un metro marciscono: più sangue, più in fretta.|287
3|Banchetto di Pischacha|v1|||Ti nutri dell’energia della morte e dei fantasmi.|287
4|Maledizione del Maelstrom|s1+|VOL|8|Un branco di Spettri per 500 metri, o un tocco da 1 danno aggravato (Destrezza + Occulto, diff. 7).|287
5|Grido nella Notte|v1|PER+Occulto|6|Alleati: −1 alla difficoltà per successo; nemici: 1 danno aggravato. 1 Punto Sangue per ogni bersaglio in più.|288` },
      },
      rituali: `
1|Fuoco Fatuo|Il bersaglio brilla negli Inferi: −1 di difficoltà per la magia dei fantasmi contro di lui, un’ora per successo.|288
1|Pietra della Conoscenza|Una pietra che indica dove si trova una persona, viva o morta.|288
1|Richiamo dei Morti Famelici|Il bersaglio sente le voci dei morti: +2 alla difficoltà di udito.|289
1|Vista Finale|Dagli occhi di un cadavere vedi i suoi ultimi momenti.|289
2|La Mano della Gloria|Una mano-candela che addormenta i mortali di una casa.|289
2|Memento Mori|Per una settimana la vittima ha visioni della propria morte (Coraggio, diff. 7).|289
2|Occhio della Strega|L’occhio di un morto al posto del tuo: vedi per sempre come i fantasmi; −1 ad Aspetto, +1 alla difficoltà della vista e delle Discipline che usano lo sguardo.|289
2|Preparare il Recipiente|Fino all’alba chi prova a possedere il soggetto ha 2 successi automatici.|290
2|Rifiuto di Antonio|La vittima guadagna un livello di salute fantasma per successo e non muore; alla fine quei danni diventano aggravati. Ti toglie 1 pallino di Volontà finché dura.|290
2|Totenpass|(Impundulu) Un mortale «muore» per finta: la sua anima vede gli Inferi e parla con i fantasmi, senza poterli toccare.|290
3|Scudo della Tempesta|Un cerchio che per 15 minuti i fantasmi non possono varcare (+2 alla loro magia contro chi è dentro). Prima una danza: Destrezza + Espressione Artistica, diff. 6 (7 in combattimento), e 1 danno contundente.|290|||s1
3|Strepito dei Dannati|Nessuno può origliare oltre una linea di cenere.|290
3|Tamburi dell’Incubo|I fantasmi tormentano i sogni di un nemico.|290
4|Bastone del Diavolo|Un’arma che ferisce i fantasmi; 1 Volontà per attivarla una scena.|291
4|Visione di Sant’Antonio|Tre dosi di grano per successo: chi le mangia ha la Visione del Sudario per tante ore quanta è la tua Costituzione.|291
5|Gelo dell’Oblio|Dal fuoco solo danni letali e niente Rötschreck, per tante notti quanto il tuo Occulto.|291
5|Mano del Morto|Il bersaglio marcisce insieme a una mano mozzata e perde via via tutti i livelli di salute. Costa 2 Punti Sangue per ogni suo pallino di Costituzione e Robustezza.|292|||s2+
5|Soggiorno Orfico|La tua anima vaga negli Inferi un’ora per successo.|292
5|Tesori dell’Ade|In 6 ore, bruciandone una copia, porti qui dagli Inferi una reliquia che hai già visto: resta fino alla vigilia di Ognissanti. Ognuna una volta ogni cento anni.|292`,
    },
    'Misticismo Abissale': {
      nota: 'Solo rituali: si imparano fino al livello di Misticismo Abissale. Senza altra indicazione si tira Intelligenza + Occulto.',
      vie: {},
      rituali: `
1|Occhi dell’Abisso|Evochi piccole spie d’ombra (diff. 6), dopo un danno aggravato e una prova di Rötschreck (diff. 4).|272|INT+Occulto|6
1|Penetrare il Velo|Ottieni per sempre il Pregio Scurovisione.|272|PCZ+Occulto|8
2|Comunione di Tenebre|1 Volontà: ogni successo guarisce con 1 Punto Sangue 2 danni letali o 4 contundenti.|272|COS+Occulto|8|v1 s1+
3|Il Terzo Occhio di Riccardo Argentis|Un occhio d’ombra sulla fronte: se ti colgono di sorpresa reagisci e un braccio d’ombra attacca, 1 dei Punti Sangue investiti ogni volta.|272|||s1+
3|Richiamare l’Ombra Affamata|Evochi un soldato dell’Abisso, affamato e poco obbediente.|273|INT+Occulto|9
3|Rivelazione di Baldassarre|Una moneta che fa impazzire chi la possiede.|273
4|Riflessi della Rivelazione Cava|In una sfera d’ombra vedi luoghi e persone lontani.|273|PCZ+Occulto|7
5|Sussurri al Buio|Poni una domanda all’Abisso: più conta la risposta, più è rischioso.|273|INT+Occulto|8
6|Nel Baratro|Attraversi l’Abisso per arrivare in un luogo dove sei già stato (3 Punti Sangue). Per uscirne Prontezza + Ottenebramento, diff. 6.|274|||s3
7|Invocazione della Segreta|Le ombre inghiottono una vittima che vedi (3 Punti Sangue), per tante notti quanto il tuo Ottenebramento.|274|PCZ+Occulto|6|s3
8|Rivendicazione di Lord Aludian|Prova prolungata: un’area diventa Abisso, 5 metri ogni 5 successi.|274|PER+Occulto|8
9|Urlo che Annichilisce la Luce|L’Abisso copre il cielo. Prima serve una settimana di silenzio assoluto.|275|INT+Occulto|8`,
    },
    'Stregoneria Koldunica': {
      nota: '1 Punto Sangue e Attributo + Occulto, difficoltà livello + 4 (−2 nella kraina principale). Niente sangue nei luoghi della kraina.',
      principale: -2,
      vie: {
        'Kraina della Transilvania': { pag: 293, poteri: K(`
1|Trono di Burebista|PCZ|I tuoi sensi volano lontano: la distanza cresce con i successi.
2|Ospitalità del Pietrosu|DES|Un vento gelido ti circonda, un turno per successo: 1 danno contundente per turno a chi è vicino.
3|Le Rive del Basca|FOR|L’acqua si gonfia in un’inondazione che travolge tutto.
4|Esalazioni di Kupala|COS|Getti di gas dal suolo, uno per turno (non oltre il sangue speso).|+
5|Medias l’Irrequieta|FOR|Un terremoto: 10 dadi di danni letali per turno a chi è nell’area.|v`) },
        'Kraina del Mar Nero': { pag: 295, poteri: K(`
1|Voci Danubiane|CAR|L’acqua corrente ti racconta e porta la tua voce lontano.
2|Tomba del Marea Neagra|PRO|Riposi al sicuro in fondo a uno specchio d’acqua.
3|Pontos Euxeinos|COS|Immerso, ogni successo vale come 1 Punto Sangue per guarire (5 per un danno aggravato).
4|Servitori del Marmara Profondo|PER|Dall’acqua emergono servitori mostruosi, uno per successo, fino al sangue speso.|+
5|Pontos Axeinos|INT|L’acqua diventa nemica: vortici, onde e correnti, uno per successo.`) },
        'Genius Loci': { pag: 296, poteri: [1, 2, 3, 4, 5].map((l) => ({ liv: l, nome: `Genius Loci ${l}`, effetto: 'Sai tutto ciò che accade attorno a te, una scena per successo; il raggio cresce con i pallini. Nemmeno Oscurazione ti inganna.', costo: 's1 v1', tiro: 'CAR+Occulto', diff: l + 4 })) },
      },
      rituali: '',
    },
  };
  const rituali = (testo) => testo.trim().split('\n').filter(Boolean).map((r) => {
    const [liv, nome, effetto, pag, tiro, diff, costo] = r.split('|');
    return { liv: Number(liv), nome, effetto, pag: Number(pag), costo: costo || '', tiro: tiro || 'INT+Occulto', diff: diff ? Number(diff) : Math.min(9, Number(liv) + 3), rituale: true };
  });
  for (const s of Object.values(STREGONERIE)) {
    s.rituali = rituali(s.rituali);
    for (const v of Object.values(s.vie)) { if (v.righe) { v.poteri = leggi(v.righe); delete v.righe; } for (const x of v.poteri) x.pag = x.pag || v.pag; }
  }

  // Discipline Combinate: nome|requisiti|PE|costo|tiro|difficoltà|effetto|pagina
  const COMBINATE = `
Agonia Condivisa|Chimerismo 2, Robustezza 4|28|s1|PER+Intimidire|la più alta tra Percezione e Autocontrollo del bersaglio|Passi al nemico le penalità delle tue ferite, una per successo.|312
Apocrifi di Sangue|Auspex 1, Oscurazione 1|7|s1+|||Nascondi messaggi nel sangue: 1 punto dura una notte, 5 per sempre.|313
Aura dell’Ira Maledetta|Animalità 3, Ascendente 2|21|s1|CAR+Intimidire|7|+1 per successo alla difficoltà contro la frenesia di chi ti vede.|313
Aura di Ineluttabile Verità|Ascendente 4, Dominazione 4|28||CAR+Autorità|la Volontà più alta tra i presenti|Davanti a te si può dire solo la verità, sempre più a lungo.|313
Arsenale di Carne e di Ossa|Proteide 2, Vicissitudine 3|21|s2|DES+Scultura Corporea|7|Armi di osso che fanno danni aggravati (4 Punti Sangue per quelle a due mani).|313
Buco di Memoria|Ascendente 2, Oscurazione 2|14|s1|PER+Sotterfugio|${VB}|La vittima dimentica che c’eri.|314
Cinguettio nell’Orecchio|Animalità 2, Chimerismo 2|14|v1|PER+Sotterfugio|7|Un animale porta un messaggio con la tua voce.|314
Forma di Sawafi|Proteide 3, Serpentis 5|15|s1|||Diventi una tempesta di sabbia, immune ai danni fisici.|314
Guardiano Vigile|Auspex 1, Robustezza 1, Velocità 1|7|s1|||Per la notte nessuno ti sorprende.|314
Lunga Marcia|Robustezza 2, Velocità 2|14|s1|||Per un’ora viaggi alla velocità di corsa moltiplicata per 1 + Velocità.|314
Maledizione degli Incubi|Auspex 4, Chimerismo 5|35|v1|PCZ+Intimidire|${VB}|Le paure della vittima la perseguitano, una notte per successo.|315
Mano del Maestro Artigiano|Auspex 1, Velocità 1|7|s1|||In un turno il lavoro di un’ora.|315
Manualità Effimera|Chimerismo 5, Robustezza 3|35|s3 v1|VOL|7|Un’illusione diventa un oggetto reale fino all’alba.|315
Modellare la Bestia|Valeren 5, Vicissitudine 5|20|s3 v1|PER+Empatia|il più alto tra Sentiero e Volontà del bersaglio|Modelli corpo e anima: Sentiero o Virtù salgono o scendono.|315
Occhio del Paradiso Spietato|Auspex 4, Valeren 4|28|s1 v1|V1|6|Il terzo occhio splende come il sole; costa a ogni turno e ferisce anche te. Solo con Coscienza.|315
Onore dei Comneni|Robustezza 3, Stregoneria Koldunica 2|5||||Un glifo inciso (1 danno letale): +1 dado e −1 alla difficoltà per non degenerare.|316
Recupero del Sangue Veloce|Quietus 2, Velocità 3|21||||Il sangue speso per Velocità torna, 1 punto al minuto.|316
Resilienza del Penitente|Robustezza 4, Valeren 4|28|s1|||Al sole bruci sangue invece che salute.|316
Resurrezione del Santo Insanguinato|Auspex 5, Robustezza 3, Valeren 9|35|s10|SEN|9|Riporti in vita un morto; perdi per sempre un pallino di Sentiero.|316
Sacro Scudo di Vicente|Ottenebramento 2, Robustezza 1|7|s1 v1|||Per la notte demoni e blasfemi non riescono quasi a colpirti.|316
Senno di Poi|Auspex 3, Temporis 1|10||PCZ+Sesto Senso|8 (+1 per secolo, −1 per pallino di Temporis)|Al tocco rivivi la storia di un oggetto o di una persona.|316
Sguardo Mentitore|Auspex 2, Valeren 1|14||PCZ+Empatia|6 (contro Persuasione + Sotterfugio, diff. 8)|Riconosci ogni menzogna.|317
Volto del Vero Amore|Ascendente 3, Oscurazione 3|21||CAR+Empatia|6|Per la scena appari come il vero amore della vittima.|317`.trim().split('\n').map((r) => {
    const [nome, req, pe, costo, tiro, diff, effetto, pag] = r.split('|');
    return { nome, req: req.split(', ').map((x) => { const m = x.match(/^(.*) (\d+)$/); return [m[1], Number(m[2])]; }), pe: Number(pe), costo, tiro, diff: /^\d+$/.test(diff) ? Number(diff) : diff, effetto, pag: Number(pag), combinata: true };
  });

  const P = Object.fromEntries(Object.entries(POTERI).map(([k, v]) => [k, leggi(v)]));
  // Discipline che si dividono in rami: di solito se ne segue uno solo
  const RAMI = { Quietus: ['Cruscitus', 'Hematus'], Valeren: ['Guaritore', 'Guerriero', 'Osservatore'] };
  window.VSB_POTERI = { poteri: P, rami: RAMI, stregonerie: STREGONERIE, combinate: COMBINATE };
})();
