'use strict';
// Pathfinder 1ª edizione: scheda con calcoli automatici (classi, TS, BAB, CA, BMC/DMC,
// abilità a gradi, attacchi, incantesimi, equipaggiamento, mitico, bonus attivabili con
// regole di cumulo, PF automatici) e vista da tavolo stampabile. Il tracker di combattimento è in src/tracker.js.
// app.js chiama window.creaPF1(ctx) passando le funzioni di cui il modulo ha bisogno.
window.creaPF1 = function creaPF1(ctx) {
  const { esc, uid, norm } = ctx;
  // Elenchi per l'autocompletamento che non cambiano mai (talenti, oggetti, classi, specie): si creano una volta sola
  // in un contenitore nascosto fuori dalla scheda, invece di ricostruirli a ogni ridisegno (migliaia di voci).
  function datalistFisso(id, voci) {
    if (document.getElementById(id)) return '';
    let box = document.getElementById('liste-fisse');
    if (!box) { box = document.createElement('div'); box.id = 'liste-fisse'; box.hidden = true; document.body.appendChild(box); }
    const dl = document.createElement('datalist');
    dl.id = id;
    dl.innerHTML = voci();
    box.appendChild(dl);
    return '';
  }
  const n = ctx.numero;
  const segno = (v) => (v >= 0 ? '+' : '') + v;
  const fmtMod = (v) => (!v ? '' : v > 0 ? '+' + v : String(v));
  const kg = (v) => Number(v || 0).toLocaleString('it-IT', { maximumFractionDigits: 1 });
  const opz = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');

  // =====================================================================
  // Dati di regolamento
  // =====================================================================
  const K = (...xs) => xs.map((x) => `Conoscenze (${x})`);
  const KT = K('arcane', 'dungeon', 'geografia', 'ingegneria', 'locali', 'natura', 'nobiltà', 'piani', 'religioni', 'storia');
  // Dati delle classi presi da Golarion Insider (golarion.altervista.org), che usa i nomi
  // delle edizioni italiane: [BAB, TS buoni (T/R/V), dado vita, gradi per livello,
  // abilità di classe ("*K" = tutte le Conoscenze), classe di prestigio]
  const DATI_CLASSI = {
    // Classi base
    Barbaro: ['pieno', 'T', 12, 4, 'Acrobazia;Addestrare Animali;Artigianato;Cavalcare;Conoscenze (natura);Intimidire;Nuotare;Percezione;Scalare;Sopravvivenza'],
    Bardo: ['3/4', 'RV', 8, 6, '*K;Acrobazia;Artigianato;Artista della Fuga;Camuffare;Diplomazia;Furtività;Intimidire;Intrattenere;Intuizione;Linguistica;Percezione;Professione;Raggirare;Rapidità di Mano;Sapienza Magica;Scalare;Utilizzare Congegni Magici;Valutare'],
    Chierico: ['3/4', 'TV', 8, 2, 'Artigianato;Conoscenze (arcane);Conoscenze (nobiltà);Conoscenze (piani);Conoscenze (religioni);Conoscenze (storia);Diplomazia;Guarire;Intuizione;Linguistica;Professione;Sapienza Magica;Valutare'],
    Druido: ['3/4', 'TV', 8, 4, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (geografia);Conoscenze (natura);Guarire;Nuotare;Percezione;Professione;Sapienza Magica;Scalare;Sopravvivenza;Volare'],
    Guerriero: ['pieno', 'T', 10, 2, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (dungeon);Conoscenze (ingegneria);Intimidire;Nuotare;Professione;Scalare;Sopravvivenza'],
    Ladro: ['3/4', 'R', 8, 8, 'Acrobazia;Artigianato;Artista della Fuga;Camuffare;Conoscenze (dungeon);Conoscenze (locali);Diplomazia;Disattivare Congegni;Furtività;Intimidire;Intrattenere;Intuizione;Linguistica;Nuotare;Percezione;Professione;Raggirare;Rapidità di Mano;Scalare;Utilizzare Congegni Magici;Valutare'],
    Mago: ['1/2', 'V', 6, 2, '*K;Artigianato;Linguistica;Professione;Sapienza Magica;Valutare;Volare'],
    Monaco: ['3/4', 'TRV', 8, 4, 'Acrobazia;Artigianato;Artista della Fuga;Cavalcare;Conoscenze (religioni);Conoscenze (storia);Furtività;Intimidire;Intrattenere;Intuizione;Nuotare;Percezione;Professione;Scalare'],
    Paladino: ['pieno', 'TV', 10, 2, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (nobiltà);Conoscenze (religioni);Diplomazia;Guarire;Intuizione;Professione;Sapienza Magica'],
    Ranger: ['pieno', 'TR', 10, 6, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (dungeon);Conoscenze (geografia);Conoscenze (natura);Furtività;Guarire;Intimidire;Nuotare;Percezione;Professione;Sapienza Magica;Scalare;Sopravvivenza'],
    Stregone: ['1/2', 'V', 6, 2, 'Artigianato;Conoscenze (arcane);Intimidire;Professione;Raggirare;Sapienza Magica;Utilizzare Congegni Magici;Valutare;Volare'],
    // Classi avanzate
    Alchimista: ['3/4', 'TR', 8, 4, 'Artigianato;Conoscenze (arcane);Conoscenze (natura);Disattivare Congegni;Guarire;Percezione;Professione;Rapidità di Mano;Sapienza Magica;Sopravvivenza;Utilizzare Congegni Magici;Valutare;Volare'],
    Cavaliere: ['pieno', 'T', 10, 4, 'Addestrare Animali;Artigianato;Cavalcare;Diplomazia;Intimidire;Intuizione;Nuotare;Professione;Raggirare;Scalare'],
    Convocatore: ['3/4', 'V', 8, 2, '*K;Addestrare Animali;Artigianato;Cavalcare;Linguistica;Professione;Sapienza Magica;Utilizzare Congegni Magici;Volare'],
    Fattucchiere: ['1/2', 'V', 6, 2, 'Artigianato;Conoscenze (arcane);Conoscenze (storia);Conoscenze (natura);Conoscenze (piani);Guarire;Intimidire;Professione;Sapienza Magica;Utilizzare Congegni Magici;Volare'],
    Inquisitore: ['3/4', 'TV', 8, 6, 'Artigianato;Camuffare;Cavalcare;Conoscenze (arcane);Conoscenze (dungeon);Conoscenze (natura);Conoscenze (piani);Conoscenze (religioni);Diplomazia;Furtività;Guarire;Intimidire;Intuizione;Nuotare;Percezione;Professione;Raggirare;Sapienza Magica;Scalare;Sopravvivenza'],
    Magus: ['3/4', 'TV', 8, 2, 'Artigianato;Cavalcare;Conoscenze (arcane);Conoscenze (dungeon);Conoscenze (piani);Intimidire;Nuotare;Professione;Sapienza Magica;Scalare;Utilizzare Congegni Magici;Volare'],
    Morfico: ['pieno', 'TR', 10, 4, 'Acrobazia;Addestrare Animali;Artigianato;Cavalcare;Conoscenze (natura);Furtività;Nuotare;Percezione;Professione;Scalare;Sopravvivenza;Volare'],
    Oracolo: ['3/4', 'V', 8, 4, 'Artigianato;Conoscenze (piani);Conoscenze (religioni);Conoscenze (storia);Diplomazia;Guarire;Intuizione;Professione;Sapienza Magica'],
    Pistolero: ['pieno', 'TR', 10, 4, 'Acrobazia;Addestrare Animali;Artigianato;Cavalcare;Conoscenze (ingegneria);Conoscenze (locali);Guarire;Intimidire;Nuotare;Percezione;Professione;Raggirare;Rapidità di Mano;Scalare;Sopravvivenza'],
    Vigilante: ['3/4', 'RV', 8, 6, 'Acrobazia;Artigianato;Artista della Fuga;Camuffare;Cavalcare;Conoscenze (dungeon);Conoscenze (ingegneria);Conoscenze (locali);Conoscenze (nobiltà);Diplomazia;Disattivare Congegni;Furtività;Intimidire;Intrattenere;Intuizione;Nuotare;Percezione;Professione;Raggirare;Rapidità di Mano;Scalare;Sopravvivenza;Utilizzare Congegni Magici;Valutare'],
    // Classi alternative
    Antipaladino: ['pieno', 'TV', 10, 2, 'Addestrare Animali;Artigianato;Camuffare;Cavalcare;Conoscenze (religioni);Furtività;Intimidire;Intuizione;Professione;Raggirare;Sapienza Magica'],
    Ninja: ['3/4', 'R', 8, 8, 'Acrobazia;Artigianato;Artista della Fuga;Camuffare;Conoscenze (locali);Conoscenze (nobiltà);Diplomazia;Disattivare Congegni;Furtività;Intimidire;Intrattenere;Intuizione;Linguistica;Nuotare;Percezione;Professione;Raggirare;Rapidità di Mano;Scalare;Utilizzare Congegni Magici;Valutare'],
    Samurai: ['pieno', 'T', 10, 4, 'Addestrare Animali;Artigianato;Cavalcare;Diplomazia;Intimidire;Intuizione;Nuotare;Professione;Raggirare;Scalare'],
    // Classi ibride
    Arcanista: ['1/2', 'V', 6, 2, '*K;Artigianato;Linguistica;Professione;Sapienza Magica;Utilizzare Congegni Magici;Valutare;Volare'],
    Attaccabrighe: ['pieno', 'TR', 10, 4, 'Acrobazia;Addestrare Animali;Artigianato;Artista della Fuga;Cavalcare;Conoscenze (dungeon);Conoscenze (locali);Intimidire;Intuizione;Nuotare;Percezione;Professione;Scalare'],
    Cacciatore: ['3/4', 'TR', 8, 6, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (dungeon);Conoscenze (geografia);Conoscenze (natura);Furtività;Guarire;Intimidire;Nuotare;Percezione;Professione;Sapienza Magica;Scalare;Sopravvivenza'],
    Intrepido: ['pieno', 'R', 10, 4, 'Acrobazia;Artigianato;Artista della Fuga;Cavalcare;Conoscenze (locali);Conoscenze (nobiltà);Diplomazia;Intimidire;Intrattenere;Intuizione;Nuotare;Percezione;Professione;Raggirare;Rapidità di Mano;Scalare'],
    Investigatore: ['3/4', 'RV', 8, 6, '*K;Acrobazia;Artigianato;Artista della Fuga;Camuffare;Diplomazia;Disattivare Congegni;Furtività;Guarire;Intimidire;Intrattenere;Intuizione;Linguistica;Percezione;Professione;Raggirare;Rapidità di Mano;Sapienza Magica;Scalare;Utilizzare Congegni Magici;Valutare'],
    'Iracondo di Stirpe': ['pieno', 'T', 10, 4, 'Acrobazia;Addestrare Animali;Artigianato;Cavalcare;Conoscenze (arcane);Intimidire;Nuotare;Percezione;Sapienza Magica;Scalare;Sopravvivenza'],
    Predatore: ['pieno', 'TR', 10, 6, 'Acrobazia;Artigianato;Camuffare;Cavalcare;Conoscenze (geografia);Conoscenze (dungeon);Conoscenze (locali);Furtività;Guarire;Intimidire;Intuizione;Nuotare;Percezione;Professione;Raggirare;Scalare;Sopravvivenza'],
    'Sacerdote Guerriero': ['3/4', 'TV', 8, 2, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (ingegneria);Conoscenze (religioni);Diplomazia;Guarire;Intimidire;Intuizione;Nuotare;Professione;Sapienza Magica;Scalare;Sopravvivenza'],
    Scaldo: ['3/4', 'TV', 8, 4, '*K;Acrobazia;Addestrare Animali;Artigianato;Artista della Fuga;Cavalcare;Diplomazia;Intimidire;Intrattenere;Intuizione;Linguistica;Nuotare;Percezione;Professione;Raggirare;Sapienza Magica;Scalare;Utilizzare Congegni Magici;Valutare'],
    Sciamano: ['3/4', 'V', 8, 4, 'Addestrare Animali;Artigianato;Cavalcare;Conoscenze (natura);Conoscenze (piani);Conoscenze (religioni);Diplomazia;Guarire;Professione;Sapienza Magica;Sopravvivenza;Volare'],
    // Classi occulte
    Cineta: ['3/4', 'TR', 8, 4, 'Acrobazia;Artigianato;Furtività;Guarire;Intimidire;Percezione;Professione;Utilizzare Congegni Magici'],
    Medium: ['3/4', 'V', 8, 4, 'Artigianato;Conoscenze (arcane);Conoscenze (piani);Conoscenze (religioni);Diplomazia;Guarire;Intimidire;Intrattenere;Intuizione;Linguistica;Percezione;Professione;Raggirare;Sapienza Magica;Utilizzare Congegni Magici;Volare'],
    Mesmerista: ['3/4', 'RV', 8, 6, 'Artigianato;Artista della Fuga;Camuffare;Conoscenze (arcane);Conoscenze (dungeon);Conoscenze (locali);Conoscenze (nobiltà);Conoscenze (religioni);Conoscenze (storia);Diplomazia;Furtività;Intimidire;Intrattenere;Intuizione;Linguistica;Percezione;Professione;Raggirare;Rapidità di Mano;Sapienza Magica;Utilizzare Congegni Magici;Valutare'],
    Occultista: ['3/4', 'TV', 8, 4, 'Artigianato;Camuffare;Conoscenze (arcane);Conoscenze (ingegneria);Conoscenze (piani);Conoscenze (religioni);Conoscenze (storia);Diplomazia;Disattivare Congegni;Intuizione;Linguistica;Percezione;Professione;Rapidità di Mano;Sapienza Magica;Utilizzare Congegni Magici;Valutare;Volare'],
    Parapsichico: ['1/2', 'V', 6, 2, '*K;Artigianato;Diplomazia;Intimidire;Intuizione;Linguistica;Percezione;Professione;Raggirare;Sapienza Magica;Volare'],
    Spiritista: ['3/4', 'TV', 8, 4, '*K;Artigianato;Guarire;Intimidire;Intuizione;Linguistica;Professione;Raggirare;Sapienza Magica;Utilizzare Congegni Magici;Volare'],
    // Classi del Master (personalizzate): base del Chierico con capacità proprie
    'Cavaliere Benedetto di Aroden': ['3/4', 'TV', 8, 2, 'Artigianato;Cavalcare;Conoscenze (arcane);Conoscenze (nobiltà);Conoscenze (piani);Conoscenze (geografia);Conoscenze (locali);Conoscenze (religioni);Conoscenze (storia);Diplomazia;Guarire;Intimidire;Intrattenere;Intuizione;Linguistica;Nuotare;Percezione;Professione;Sapienza Magica;Valutare'],
    // Classi di prestigio
    'Arciere Arcano': ['pieno', 'TR', 10, 4, 'Cavalcare;Furtività;Percezione;Sopravvivenza', 1],
    'Guerriero Arcano': ['pieno', 'T', 10, 2, 'Cavalcare;Conoscenze (arcane);Conoscenze (nobiltà);Intuizione;Linguistica;Nuotare;Sapienza Magica;Scalare', 1],
    'Teurgo Mistico': ['1/2', 'V', 6, 2, 'Conoscenze (arcane);Conoscenze (religioni);Intuizione;Sapienza Magica', 1],
  };
  // Incantatori ([caratteristica, tipo di lancio]) e nomi alternativi riconosciuti (inglesi o usati prima)
  const EXTRA_CLASSI = {
    'Cavaliere Benedetto di Aroden': { inc: ['SAG', 'preparati'], master: true },
    Alchimista: { inc: ['INT', 'preparati'], alias: ['alchemist'] },
    Antipaladino: { inc: ['CAR', 'preparati'], alias: ['antipaladin'] },
    Arcanista: { inc: ['INT', 'preparati'], alias: ['arcanist'] },
    'Arciere Arcano': { alias: ['arcane archer'] },
    Attaccabrighe: { alias: ['brawler'] },
    Barbaro: { alias: ['barbarian'] },
    Bardo: { inc: ['CAR', 'spontanei'], alias: ['bard'] },
    Cacciatore: { inc: ['SAG', 'spontanei'], alias: ['hunter'] },
    Cavaliere: { alias: ['cavalier'] },
    Chierico: { inc: ['SAG', 'preparati'], alias: ['cleric'] },
    Cineta: { alias: ['kineticist', 'cinetista'] },
    Convocatore: { inc: ['CAR', 'spontanei'], alias: ['summoner', 'evocatore'] },
    Druido: { inc: ['SAG', 'preparati'], alias: ['druid'] },
    Fattucchiere: { inc: ['INT', 'preparati'], alias: ['witch', 'strega', 'fattucchiera'] },
    Guerriero: { alias: ['fighter'] },
    'Guerriero Arcano': { alias: ['eldritch knight', 'cavaliere mistico'] },
    Inquisitore: { inc: ['SAG', 'spontanei'], alias: ['inquisitor'] },
    Intrepido: { alias: ['swashbuckler', 'spadaccino'] },
    Investigatore: { inc: ['INT', 'preparati'], alias: ['investigator'] },
    'Iracondo di Stirpe': { inc: ['CAR', 'spontanei'], alias: ['bloodrager', 'iracondo di sangue'] },
    Ladro: { alias: ['rogue'] },
    Mago: { inc: ['INT', 'preparati'], alias: ['wizard'] },
    Magus: { inc: ['INT', 'preparati'] },
    Medium: { inc: ['CAR', 'spontanei'] },
    Mesmerista: { inc: ['CAR', 'spontanei'], alias: ['mesmerist'] },
    Monaco: { alias: ['monk'] },
    Morfico: { alias: ['shifter'] },
    Occultista: { inc: ['INT', 'spontanei'], alias: ['occultist'] },
    Oracolo: { inc: ['CAR', 'spontanei'], alias: ['oracle'] },
    Paladino: { inc: ['CAR', 'preparati'], alias: ['paladin'] },
    Parapsichico: { inc: ['INT', 'spontanei'], alias: ['psychic', 'psichico'] },
    Pistolero: { alias: ['gunslinger'] },
    Predatore: { alias: ['slayer', 'uccisore', 'sicario'] },
    Ranger: { inc: ['SAG', 'preparati'] },
    'Sacerdote Guerriero': { inc: ['SAG', 'preparati'], alias: ['warpriest'] },
    Scaldo: { inc: ['CAR', 'spontanei'], alias: ['skald'] },
    Sciamano: { inc: ['SAG', 'preparati'], alias: ['shaman'] },
    Spiritista: { inc: ['SAG', 'spontanei'], alias: ['spiritualist'] },
    Stregone: { inc: ['CAR', 'spontanei'], alias: ['sorcerer'] },
    'Teurgo Mistico': { alias: ['mystic theurge', 'mistico teurgo'] },
  };
  // Classi di prestigio dal wiki (src/pf1-prestigio.js): progressione, dado vita, abilità di classe e tabella
  const PRESTIGIO = window.PF1_PRESTIGIO || {};
  // Classe personalizzata del master: uguale al Maestro del Sapere (+1 livello di Mago per gli incantesimi: al giorno e
  // livello dell'incantatore). In più ogni suo livello conta come livello di Mago per l'accesso a talenti (prerequisiti)
  // e scoperte arcane; NON è un livello effettivo di Mago (poteri della scuola, famiglio, talenti bonus restano del Mago).
  const MS_MOD = 'Maestro del Sapere Mod';
  if (PRESTIGIO['Maestro del Sapere'] && !PRESTIGIO[MS_MOD]) {
    const b = PRESTIGIO['Maestro del Sapere'];
    PRESTIGIO[MS_MOD] = {
      ...b, fonte: 'Personalizzata dal master (variante del Maestro del Sapere)', pagina: 'Maestro_del_Sapere', personalizzata: true,
      nota: 'Come il Maestro del Sapere: +1 livello di Mago per gli incantesimi (al giorno e livello dell\'incantatore). In più i suoi livelli contano come livelli di Mago per l\'accesso ai talenti (prerequisiti) e alle scoperte arcane; non sono livelli effettivi di Mago (poteri della scuola, famiglio, talenti bonus del Mago no).',
    };
  }
  for (const [nome, v] of Object.entries(PRESTIGIO)) {
    if (!DATI_CLASSI[nome]) DATI_CLASSI[nome] = [v.bab, v.ts, v.dv || 8, v.gradi || 2, v.abil.join(';'), 1];
    if (window.PF1_PROGRESSIONE && !window.PF1_PROGRESSIONE[nome]) window.PF1_PROGRESSIONE[nome] = { colonne: v.colonne, righe: v.righe };
  }
  const CLASSI = Object.fromEntries(Object.entries(DATI_CLASSI).map(([nome, [bab, ts, dv, gradi, abil, prestigio]]) => [nome, {
    bab, ts, dv, gradi, prestigio: !!prestigio,
    abil: abil.split(';').flatMap((a) => (a === '*K' ? KT : [a])),
    ...(EXTRA_CLASSI[nome] || {}),
  }]));

  // [nome, modificatore a CA e attacco, modificatore speciale per BMC/DMC, moltiplicatore di carico]
  const TAGLIE = [
    ['Piccolissima', 8, -8, 1 / 8], ['Minuta', 4, -4, 1 / 4], ['Minuscola', 2, -2, 1 / 2], ['Piccola', 1, -1, 3 / 4],
    ['Media', 0, 0, 1], ['Grande', -1, 1, 2], ['Enorme', -2, 2, 4], ['Mastodontica', -4, 4, 8], ['Colossale', -8, 8, 16],
  ];
  // Carico pesante in libbre per Forza 0–29 (oltre: ×4 ogni 10 punti); nella scheda è in kg (lb/2)
  const PESANTE_LB = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 115, 130, 150, 175, 200, 230, 260, 300, 350, 400, 460, 520, 600, 700, 800, 920, 1040, 1200, 1400];
  // PF bonus per ogni categoria mitica, per percorso (nomi e valori da Golarion Insider)
  const PF_MITICI = { Arcimago: 3, Campione: 5, Gerofante: 4, Maresciallo: 4, Mistificatore: 4, Protettore: 5 };
  const PERCORSI_VECCHI = { Guardiano: 'Protettore', Ierofante: 'Gerofante' };
  const PERCORSI = Object.keys(PF_MITICI);
  const TIPI_CAPACITA = ['Talento', 'Scoperta arcana', 'Tratto', 'Capacità di classe', 'Capacità razziale', 'Capacità mitica', 'Altro'];
  const CONDIZIONI = ['Abbagliato', 'Accecato', 'Accovacciato', 'Affascinato', 'Affaticato', 'Assordato', 'Barcollante', 'Confuso', 'Esausto', 'Frastornato', 'Immobilizzato', 'Impreparato', 'In Lotta', 'In Preda al Panico', 'Inabile', 'Incorporeo', 'Indifeso', 'Infermo', 'Intralciato', 'Invisibile', 'Livelli Negativi', 'Morente', 'Nauseato', 'Paralizzato', 'Pietrificato', 'Privo di Sensi', 'Prono', 'Sanguinante', 'Scosso', 'Spaventato', 'Stabilizzato', 'Stordito'];
  // Effetti in breve delle condizioni (dalle pagine del wiki Golarion Insider, Condizioni); il testo completo si legge dal wiki
  const EFFETTI_CONDIZIONI = {
    abbagliato: '−1 ai tiri per colpire e alle prove di Percezione basate sulla vista',
    accecato: '−2 alla CA e perde la DES alla CA; −4 alle abilità di FOR e DES e alla Percezione contrapposta; tutti gli avversari hanno occultamento totale (50%); prova di Acrobazia CD 10 per muoversi oltre metà velocità',
    accovacciato: 'non può agire; −2 alla CA e perde la DES alla CA',
    affascinato: 'resta fermo a prestare attenzione alla fonte; −4 alle prove di abilità fatte come reazione (es. Percezione); una minaccia evidente spezza l\'effetto',
    affaticato: 'non può correre né caricare; −2 a FOR e DES; se si affatica ancora diventa esausto',
    assordato: '−4 all\'iniziativa; fallisce la Percezione basata sul suono; 20% di fallire gli incantesimi con componente verbale',
    barcollante: 'una sola azione standard o di movimento per round (più azioni gratuite, veloci e immediate); niente round completo',
    confuso: 'non distingue alleati e nemici; agisce a caso secondo la tabella del wiki; attacca chi lo ha attaccato per ultimo',
    esausto: 'velocità dimezzata; −6 a FOR e DES; dopo 1 ora di riposo diventa affaticato',
    frastornato: 'non può compiere azioni, ma nessuna penalità alla CA; di solito dura 1 round',
    immobilizzato: 'non può muoversi, è impreparato e subisce un ulteriore −4 alla CA; azioni limitate (può tentare di liberarsi)',
    impreparato: 'perde la DES alla CA e alla DMC; niente attacchi di opportunità (salvo Riflessi in Combattimento o Schivare Prodigioso)',
    'in lotta': 'non può muoversi; −4 alla DES; −2 ai tiri per colpire e alle manovre (tranne lottare o liberarsi); niente azioni a due mani',
    'in preda al panico': 'è scosso; 50% di lasciar cadere ciò che tiene; fugge dalla fonte della paura per un percorso casuale',
    inabile: 'una sola azione standard o di movimento per round; velocità dimezzata; un\'azione faticosa gli fa perdere 1 PF',
    incorporeo: 'immune agli attacchi non magici; metà danni da armi magiche, incantesimi e capacità magiche o soprannaturali; danni pieni da effetti incorporei e di forza',
    indifeso: 'DES considerata 0 (−5); +4 agli attacchi in mischia contro di lui; si può subire un colpo di grazia',
    infermo: '−2 ai tiri per colpire e ai danni delle armi, ai tiri salvezza, alle prove di abilità e di caratteristica',
    intralciato: 'velocità dimezzata, niente corsa né carica; −2 ai tiri per colpire e −4 alla DES; per lanciare incantesimi serve una prova di concentrazione',
    invisibile: '+2 al tiro per colpire contro avversari che vedono; nega loro il bonus di DES alla CA',
    'livelli negativi': 'per ogni livello: −1 a prove, tiri per colpire, tiri salvezza, BMC e DMC; −5 PF; un livello effettivo in meno',
    morente: 'privo di sensi e non può agire; ogni turno prova di COS CD 10 per stabilizzarsi, altrimenti perde 1 PF',
    nauseato: 'non può attaccare, lanciare incantesimi né concentrarsi; solo un\'azione di movimento per turno',
    paralizzato: 'FOR e DES effettive 0; indifeso; solo azioni mentali; in volo precipita',
    pietrificato: 'trasformato in pietra; è privo di sensi',
    'privo di sensi': 'abbattuto e indifeso',
    prono: '−4 ai tiri per colpire in mischia; niente armi a distanza (tranne la balestra); +4 alla CA contro attacchi a distanza e −4 contro quelli in mischia; rialzarsi è un\'azione di movimento che provoca attacchi di opportunità',
    sanguinante: 'subisce il danno indicato all\'inizio del proprio turno; si ferma con Guarire CD 15 o con una cura magica',
    scosso: '−2 (morale) ai tiri per colpire, ai tiri salvezza e alle prove',
    spaventato: 'è scosso e fugge dalla fonte della paura il più velocemente possibile; se non può fuggire combatte',
    stabilizzato: 'non perde più PF ma resta privo di sensi',
    stordito: 'lascia cadere ciò che ha in mano, non può agire; −2 alla CA e perde la DES alla CA',
  };
  // Pagina del wiki con la descrizione completa (scosso, spaventato e panico stanno sotto Paura)
  const paginaCondizione = (nome) => ({ scosso: 'Paura', spaventato: 'Paura', 'in preda al panico': 'Paura' }[norm(nome)] || String(nome).replace(/\s+\d+$/, ''));
  const CARS = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const TS = [['tempra', 'Tempra', 'COS'], ['riflessi', 'Riflessi', 'DES'], ['volonta', 'Volontà', 'SAG']];
  // campi di testo del regolamento che la scheda PF1 calcola da sola
  const CAMPI_CALCOLATI = new Set(['Classe', 'Livello', 'Classe Armatura', 'BAB', 'Tempra', 'Riflessi', 'Volontà', 'Divinità', 'Razza']);
  // ---- Razze (dati in src/pf1-razze.js) ----
  const RAZZE = window.PF1_RAZZE || {};
  // Eredità (sottocategorie di razza) da Golarion Insider: per l'Aasimar le sei discendenze di «Aasimar di Golarion».
  // Sostituiscono modificatori di caratteristica, le due abilità del tratto Abile e la capacità magica (Luce Diurna).
  const EREDITA = {
    Aasimar: [
      { nome: 'Idilliaci (Sangue di Agathion)', discendenza: 'Agathion', allineamento: 'NB', car: { COS: 2, CAR: 2 }, abil: ['Addestrare Animali', 'Sopravvivenza'], magia: 'Evoca Alleato Naturale II', tratti: ['Guerriero Illuminato', 'Linguaggio delle Terre Selvagge'] },
      { nome: 'Angelici (Sangue di Angelo)', discendenza: 'Angelo', allineamento: 'qualsiasi buono', car: { FOR: 2, CAR: 2 }, abil: ['Conoscenze (piani)', 'Guarire'], magia: 'Alterare Se Stesso', tratti: ['Segugio Celestiale', 'Visioni del Planetar'] },
      { nome: 'Legiferi (Sangue di Arconte)', discendenza: 'Arconte', allineamento: 'LB', car: { COS: 2, SAG: 2 }, abil: ['Intimidire', 'Intuizione'], magia: 'Fiamma Perenne', tratti: ['Buona Influenza', 'Spirito Lanterna'] },
      { nome: 'Toccati dalle Muse (Sangue di Azata)', discendenza: 'Azata', allineamento: 'CB', car: { DES: 2, CAR: 2 }, abil: ['Diplomazia', 'Intrattenere'], magia: 'Polvere Luccicante', tratti: ['Arpeggio del Lillend', 'Passo del Bralani'] },
      { nome: 'Piumati (Sangue di Garuda)', discendenza: 'Garuda', allineamento: 'CB', car: { DES: 2, SAG: 2 }, abil: ['Acrobazia', 'Volare'], magia: 'Vedere Invisibilità', tratti: ['Avversione ai Serpenti', 'Patito di Tiro con l\'Arco'] },
      { nome: 'Ardenti (Sangue di Peri)', discendenza: 'Peri', allineamento: 'NB', car: { INT: 2, CAR: 2 }, abil: ['Conoscenze (piani)', 'Sapienza Magica'], magia: 'Pirotecnica', tratti: ['Pelle Bruciata', 'Piromante'] },
    ],
  };
  const PAGINA_EREDITA = { Aasimar: 'Aasimar_di_Golarion' };
  const ereditaDi = (d) => (EREDITA[d.razza?.nome] || []).find((e) => e.nome === d.razza?.eredita) || null;
  // Razza della scheda, con l'eredità scelta già applicata
  const razzaDi = (d) => {
    const r = RAZZE[d.razza?.nome] || null;
    const e = r && ereditaDi(d);
    if (!e) return r;
    const abile = r.bonus.filter((b) => b.tratto === 'Abile');
    return {
      ...r, car: { ...e.car },
      bonus: [...r.bonus.filter((b) => b.tratto !== 'Abile'), ...e.abil.map((a) => ({ bersaglio: 'abil:' + a, valore: abile[0]?.valore || 2, tipo: 'razziale', tratto: 'Abile' }))],
      tratti: r.tratti.map((t) => (t === 'Capacità Magiche' ? `Capacità Magiche (${e.magia})` : t)),
    };
  };
  // Razze con il tratto Talento Bonus (quanti talenti in più al 1° livello) e razze umane con Esperti (+1 grado per livello)
  const TALENTI_RAZZA = { Umano: 1, 'Umano Azlanti': 2, 'Sangue di Ashardalon': 1, Celestiale: 1 };
  const ESPERTI = new Set(['Umano', 'Umano Azlanti']);
  // (anche i mezzelfi con Orecchie Tonde, che ottengono il tratto umano Esperti)
  const espertoUmano = (d) => (ESPERTI.has(razzaDi(d)?.nome) && !sostituitiDa(d).has(chiaveTratto('Esperti'))) || alternativiScelti(d).some((a) => a.esperti);
  // Tratti razziali alternativi scelti (solo quelli della razza attuale)
  const alternativiScelti = (d) => {
    const r = razzaDi(d);
    const scelti = d.razza?.alternativi || [];
    return r ? r.alternativi.filter((a) => scelti.includes(a.nome)) : [];
  };
  // Tratti standard sostituiti dagli alternativi scelti
  // Confronto dei nomi dei tratti senza il tipo tra parentesi, es. "Flessuoso (Str)" = "Flessuoso"
  const chiaveTratto = (s) => norm(String(s).replace(/\s*\([^)]*\)\s*$/, ''));
  const sostituitiDa = (d) => new Set(alternativiScelti(d).flatMap((a) => a.sostituiti.map(chiaveTratto)));
  // Bonus razziali sempre attivi (abilità, tiri salvezza), trattati come bonus di tipo "razziale":
  // quelli dei tratti sostituiti cadono, quelli dei tratti alternativi scelti si aggiungono
  const effettiRazza = (d) => {
    const r = razzaDi(d);
    if (!r) return [];
    const via = sostituitiDa(d);
    const arte = r.arte && !via.has(chiaveTratto("Amante dell'Arte"))
      ? ['Canto', 'Oratoria', d.razza.strumento].filter(Boolean).map((t) => ({ bersaglio: `abil:Intrattenere (${t})`, valore: 4, tipo: 'razziale', tratto: "Amante dell'Arte" }))
      : [];
    const frammenti = frammentiPassato(d).map((a) => ({ bersaglio: 'abil:' + a, valore: 2, tipo: 'razziale', tratto: 'Frammenti del Passato' }));
    return [...r.bonus.filter((b) => !via.has(chiaveTratto(b.tratto))), ...arte, ...frammenti, ...alternativiScelti(d).flatMap((a) => a.bonus)];
  };
  // Frammenti del Passato (Samsaran): due abilità di Conoscenze a scelta, +2 razziale e sempre di classe
  const haFrammenti = (d) => razzaDi(d)?.nome === 'Samsaran' && !sostituitiDa(d).has(chiaveTratto('Frammenti del Passato'));
  const frammentiPassato = (d) => (haFrammenti(d) ? [...new Set([d.razza?.frammento1, d.razza?.frammento2].filter((x) => /^Conoscenze \(/.test(x || '')))] : []);
  // Amante dell'Arte (Celestiale): il beneficio vale per canto, poesia (Oratoria) e un tipo di strumento a scelta
  const STRUMENTI_ARTE = ['Strumenti a Corda', 'Strumenti a Fiato', 'Strumenti a Percussione', 'Strumenti a Tastiera'];
  // Velocità base della razza, tenendo conto dei tratti alternativi che la cambiano
  const velocitaRazza = (d) => {
    const a = alternativiScelti(d).find((x) => x.velocita);
    return a ? a.velocita : razzaDi(d)?.velocita;
  };
  const metri = (v) => `${String(v).replace('.', ',')} m`;
  // Bonus situazionali ai tiri salvezza dai tratti razziali (dati in src/pf1-razze-ts.js): solo tratti posseduti
  function condRazza(d) {
    const r = razzaDi(d);
    if (!r) return [];
    const via = sostituitiDa(d);
    const alt = new Set(alternativiScelti(d).map((a) => chiaveTratto(a.nome)));
    const standard = new Set(r.tratti.map(chiaveTratto));
    return [...((window.PF1_RAZZE_TS || {})[r.nome] || []), ...(r.tsCond || [])].filter(([t]) => {
      const k = chiaveTratto(t);
      return alt.has(k) || (standard.has(k) && !via.has(k));
    }).map(([tratto, valore, tipo, ts, testo], i) => ({ id: `razza${i}`, testo, valore, tipo, ts, tratto, razza: true }));
  }

  // ---- Equipaggiamento dal wiki (dati in src/pf1-equip.js) ----
  // Gli attacchi naturali (src/pf1-attacchi-naturali.js) si aggiungono alle armi come gruppo a parte:
  // [nome, 'Attacchi Naturali', Primario/Secondario, costo, danni P, danni M, critico, gittata, peso, tipo, speciale, danni per taglia]
  const TAGLIE_NATURALI = ['Piccolissima', 'Minuta', 'Minuscola', 'Piccola', 'Media', 'Grande', 'Enorme', 'Mastodontica', 'Colossale'];
  const EQUIP = (() => {
    const base = window.PF1_EQUIP || { armi: [], armature: [] };
    const naturali = (window.PF1_ATTACCHI_NATURALI || []).map(([nome, attacco, tipo, t]) => [nome, 'Attacchi Naturali', attacco, '—', t[3], t[4], 'x2', '—', '—', tipo, `attacco naturale ${attacco.toLowerCase()}`, t]);
    return { ...base, armi: [...base.armi, ...naturali] };
  })();
  const numeroDa = (s) => { const m = String(s || '').replace(/\./g, '').replace(',', '.').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : ''; };
  // Tendina raggruppata + pulsanti per aggiungere un'arma o un'armatura con i valori del wiki
  function sceltaEquip(p, lista) {
    const voci = EQUIP[lista];
    if (!voci.length) return '';
    const gruppi = new Map();
    for (const v of voci) {
      const g = lista === 'armi' ? `${v[1]} · ${v[2] || 'varie'}` : v[1] || 'Altro';
      if (!gruppi.has(g)) gruppi.set(g, []);
      gruppi.get(g).push(v[0]);
    }
    const opzioni = [...gruppi].map(([g, nomi]) => `<optgroup label="${esc(g)}">${nomi.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</optgroup>`).join('');
    return `<span class="pf-dal-wiki">dal wiki: <select id="scelta-${lista}-${p.id}"><option value="">— scegli —</option>${opzioni}</select>
      <button class="btn-piccolo" data-azione="pf1-equip-wiki" data-id="${p.id}" data-lista="${lista}">Aggiungi</button>
      <button class="btn-mini" data-azione="pf1-info-equip" data-id="${p.id}" data-lista="${lista}" title="Scheda dal wiki dell'oggetto scelto">i</button></span>`;
  }
  // Valori della scheda presi da una riga della tabella del wiki
  function daTabellaArma(v, taglia) {
    const [nome, categoria, gruppo, , dP, dM, critico, gittata, peso] = v;
    // Attacco naturale: danni dalla taglia del personaggio; i secondari a −5 per colpire e con metà FOR ai danni
    if (categoria === 'Attacchi Naturali') {
      const i = TAGLIE_NATURALI.indexOf(taglia || 'Media');
      const secondario = gruppo === 'Secondario';
      return {
        nome, tipo: 'mischia', danni: v[11]?.[i < 0 ? 4 : i] || dM || '', critico: '20/×2', carDanni: secondario ? 'FOR05' : 'FOR',
        bonus: secondario ? -5 : '', peso: '', gittata: '',
      };
    }
    const distanza = /Distanza/.test(gruppo) || categoria === 'Armi da Fuoco';
    const piccola = ['Piccola', 'Minuscola', 'Minuta', 'Piccolissima'].includes(taglia);
    const crit = String(critico || '').replace(/x/g, '×');
    return {
      nome, tipo: distanza ? 'distanza' : 'mischia',
      danni: (piccola ? dP : dM) || '',
      critico: !crit || crit === '—' ? '20/×2' : crit.includes('/') ? crit : `20/${crit}`,
      carDanni: distanza ? (/Arco|Balestra/i.test(nome) || categoria === 'Armi da Fuoco' ? 'nessuno' : 'FOR') : /Due Mani/i.test(gruppo) ? 'FOR15' : 'FOR',
      peso: numeroDa(peso), gittata: gittata && gittata !== '—' ? gittata : '',
    };
  }
  // Nome che indica uno scudo (anche scritto a mano): scudo, buckler, brocchiere, o uno scudo della tabella del wiki
  const pareScudo = (nome) => {
    const t = String(nome || '').trim();
    if (!t) return false;
    const v = (window.PF1_EQUIP?.armature || []).find((x) => x[0].toLowerCase() === t.toLowerCase());
    if (v) return /Scudi/i.test(v[1]);
    return /\b(scud[oi]|buckler|brocchier[eio])\b/i.test(t) && !/\bincantesimo\b/i.test(t);
  };
  function daTabellaArmatura(v) {
    const [nome, gruppo, , bonus, desMax, penalita, fallimento, , , peso] = v;
    return {
      nome, tipo: /Scudi/i.test(gruppo) ? 'scudo' : 'armatura', bonus: numeroDa(bonus),
      desMax: numeroDa(desMax), penalita: Math.abs(numeroDa(penalita) || 0) || '', fallimento: numeroDa(fallimento), peso: numeroDa(peso),
    };
  }

  // ---- Armi e armature magiche, perfette, di materiali speciali (nomi dalla pagina "Materiali Speciali" del wiki) ----
  // perfetto: il materiale rende sempre l'oggetto perfetto; arm/arma: effetti numerici sulla scheda; nota: il resto, da ricordare
  const MATERIALI = {
    Adamantio: { perfetto: true, nota: 'armatura: RD 1/— leggera, 2/— media, 3/— pesante · arma: ignora durezza inferiore a 20' },
    'Argento Alchemico': { arma: { danni: -1 }, nota: 'supera la RD/argento; −1 ai danni (minimo 1)' },
    'Ferro Freddo': { nota: 'supera la RD/ferro freddo; costa il doppio da incantare' },
    Legnoscuro: { perfetto: true, arm: { penalita: 2 }, peso: 0.5, nota: 'solo oggetti di legno; peso dimezzato' },
    Mithral: { perfetto: true, arm: { desMax: 2, penalita: 3, fallimento: 10 }, peso: 0.5, nota: 'conta come una categoria più leggera; peso dimezzato' },
    'Pelle di Drago': { perfetto: true, nota: 'immunità a un tipo di energia se fatta col drago giusto (vedi wiki)' },
    'Acciaio Forgiato per il Fuoco': { nota: 'vedi wiki' }, 'Acciaio Forgiato per il Ghiaccio': { nota: 'vedi wiki' }, 'Acciaio Vivente': { nota: 'si ripara da solo; vedi wiki' },
    'Bronzo Eliseo': { nota: 'vedi wiki' }, 'Criniera di Grifone': { nota: 'vedi wiki' }, 'Cristallo Sanguinario': { nota: 'vedi wiki' }, Legnofrusta: { nota: 'vedi wiki' },
    Legnoverde: { nota: 'vedi wiki' }, 'Pelle di Angelo': { nota: 'vedi wiki' }, 'Pelle di Anguilla': { nota: 'vedi wiki' }, 'Radice di Wyrwood': { nota: 'vedi wiki' },
    'Stoffa di Fogliascura': { nota: 'vedi wiki' }, Viridio: { nota: 'vedi wiki' },
  };
  const OPZ_MATERIALI = [['', 'normale'], ...Object.keys(MATERIALI).sort((a, b) => a.localeCompare(b, 'it')).map((x) => [x, x])];
  const OPZ_MAGIA = [['', '—'], ...[1, 2, 3, 4, 5].map((v) => [String(v), `+${v}`])];
  const OPZ_MAGIA_ART = [...OPZ_MAGIA, ['6', '+6 (artefatto)']]; // solo gli artefatti arrivano a +6
  function armaEffettiva(a) {
    const mat = MATERIALI[a.materiale] || {};
    const pot = n(a.potenziamento);
    const perfetta = a.perfetta || mat.perfetto;
    return { colpire: pot > 0 ? pot : perfetta ? 1 : 0, danni: pot, malus: mat.arma?.danni || 0, peso: n(a.peso) * (mat.peso || 1) };
  }
  function armaturaEffettiva(a) {
    const mat = MATERIALI[a.materiale] || {};
    const perfetta = a.perfetta || mat.perfetto;
    // La riduzione della penalità del materiale comprende già quella della qualità perfetta
    const riduci = Math.max(perfetta ? 1 : 0, mat.arm?.penalita || 0);
    const desMax = a.desMax === '' || a.desMax == null ? a.desMax : n(a.desMax) + (mat.arm?.desMax || 0);
    return {
      bonus: n(a.bonus) + n(a.potenziamento), desMax,
      penalita: Math.max(0, Math.abs(n(a.penalita)) - riduci),
      fallimento: Math.max(0, n(a.fallimento) - (mat.arm?.fallimento || 0)),
      peso: n(a.peso) * (mat.peso || 1),
    };
  }
  // Riga di controlli comune: magia, perfetta, materiale (+ nota del materiale)
  const controlliMagia = (lista, x, chk, sel) => `<label title="Potenziamento magico (+6 solo per gli artefatti)">Magia ${sel(`${lista}#${x.id}|potenziamento`, n(x.potenziamento) > 5 ? OPZ_MAGIA_ART : OPZ_MAGIA, x.potenziamento ?? '', 'data-ridisegna-pf1')}</label>
    <label class="pf-chk" title="Qualità perfetta: ${lista === 'armi' ? '+1 a colpire (non si somma alla magia)' : 'penalità alla prova −1'}">${chk(`${lista}#${x.id}|perfetta`, x.perfetta, 'data-ridisegna-pf1')} Perfett${lista === 'armi' ? 'a' : 'a'}</label>
    <label>Materiale ${sel(`${lista}#${x.id}|materiale`, OPZ_MATERIALI, x.materiale || '', 'data-ridisegna-pf1')}</label>
    ${MATERIALI[x.materiale]?.nota ? `<small class="muto" title="${esc(MATERIALI[x.materiale].nota)}">ⓘ ${esc(MATERIALI[x.materiale].nota.slice(0, 60))}${MATERIALI[x.materiale].nota.length > 60 ? '…' : ''}</small>` : ''}`;

  // ---- Compagni: compagno animale, famiglio, eidolon (dati in src/pf1-compagni.js) ----
  // Famigli ufficiali che non sono sul wiki italiano (Archives of Nethys, elenco dei famigli): si aggiungono a quelli di src/pf1-compagni.js
  const FAMIGLI_EXTRA = [
    ['Petrifern', 'Il padrone guadagna bonus +1 di Armatura Naturale alla CA (Ultimate Wilderness; vegetale, anche come famiglio tumorale)'],
  ];
  const COMP = (() => {
    const base = window.PF1_COMPAGNI || { compagno: [], specie: {}, famiglio: [], famigli: [], eidolon: [], forme: {} };
    const nuovi = FAMIGLI_EXTRA.filter(([n]) => !base.famigli.some((f) => f[0] === n));
    return { ...base, famigli: [...base.famigli, ...nuovi].sort((a, b) => a[0].localeCompare(b[0], 'it')) };
  })();
  const TIPI_COMPAGNO = [['compagno', 'Compagno animale'], ['famiglio', 'Famiglio'], ['eidolon', 'Eidolon']];
  // Livello che fa avanzare il compagno: dalle classi del padrone, salvo valore scritto a mano
  function livelloPadrone(d, x) {
    if (x.livello !== '' && x.livello != null) return Math.max(0, Math.min(20, n(x.livello)));
    const L = (k) => livelloClasse(d, k);
    // Paladino con il Legame Divino della cavalcatura (dal 5°): il livello da paladino vale come livello da druido
    const cavalcatura = d.paladino?.legame === 'cavalcatura' && L('Paladino') >= 5 ? L('Paladino') : 0;
    // Più classi che danno il compagno animale (druido, cacciatore, ranger −3): i livelli effettivi da druido si sommano.
    // Il cacciatore ferino non ha compagno (Solitario); il compagno di corte non somma i livelli di altre classi.
    if (x.tipo === 'compagno') {
      const cacc = archetipoCacciatore(d, 'Cacciatore Ferino') ? 0 : L('Cacciatore');
      const somma = archetipoCacciatore(d, 'Cacciatore di Corte') ? cacc : L('Druido') + cacc + Math.max(0, L('Ranger') - 3);
      return Math.min(20, Math.max(somma, L('Cavaliere'), L('Samurai'), cavalcatura, haSpirito(d, 'Natura', 2) || haSpirito(d, 'Mammut', 2) ? L('Sciamano') : 0));
    }
    // Alchimista con la scoperta Famiglio Tumorale: il suo livello vale come livello da mago per il famiglio
    if (x.tipo === 'famiglio') return Math.min(20, L('Mago') + L('Stregone') + L('Fattucchiere') + L('Arcanista') + (haScoperta(d, 'Famiglio Tumorale') ? L('Alchimista') : 0) + (haScelta(d, 'magus', 'Famiglio') ? L('Magus') : 0)
      + (L('Sciamano') && !senzaPrivilegio(d, 'Sciamano', 'Animale Spirituale') ? L('Sciamano') : 0) + (NATURA.DOMINI_FAMIGLIO.includes(dominioDruido(d)) ? L('Druido') : 0));
    return Math.min(20, L('Convocatore'));
  }
  const speciali = (righe, i) => [...new Set(righe.slice(0, i).flatMap((r) => String(r).split(/,\s*/)).filter((s) => s && !/^[—-]$/.test(s.trim())))];
  // Talenti del compagno animale (Golarion Insider, «Druido/Compagni Animali»): la lista consigliata;
  // con Intelligenza 3 o più può prendere qualsiasi talento che riesce a usare
  const TALENTI_COMPAGNO = ['Abilità Focalizzata', 'Acrobatico', 'Arma Accurata', 'Arma Focalizzata', 'Armatura Naturale Migliorata', 'Atletico', 'Attacco Naturale Migliorato',
    'Attacco Poderoso', 'Attacco Rapido', 'Combattere alla Cieca', 'Competenza nelle Armature Leggere', 'Competenza nelle Armature Medie', 'Competenza nelle Armature Pesanti',
    'Correre', 'Duro a Morire', 'Furtivo', 'Iniziativa Migliorata', 'Manovre Agili', 'Mobilità', 'Oltrepassare Migliorato', 'Prodezza Intimidatrice', 'Resistenza Fisica',
    'Riflessi Fulminei', 'Riflessi in Combattimento', 'Robustezza', 'Schivare', 'Spingere Migliorato', 'Tempra Possente', 'Volontà di Ferro'];
  // Abilità del compagno animale (stessa pagina): queste, con l'asterisco = di classe (+3 con almeno un grado); con INT 3+ qualsiasi abilità
  const ABIL_COMPAGNO = [['Acrobazia', 'DES', true], ['Artista della Fuga', 'DES', false], ['Furtività', 'DES', true], ['Intimidire', 'CAR', false], ['Nuotare', 'FOR', true],
    ['Percezione', 'SAG', true], ['Scalare', 'FOR', true], ['Sopravvivenza', 'SAG', false], ['Volare', 'DES', true]];
  // Abilità di classe dell'eidolon (pagina «Eidolon»)
  const ABIL_EIDOLON = ['Artigianato', 'Conoscenze (piani)', 'Furtività', 'Intuizione', 'Percezione', 'Raggirare'];
  const tutteAbilita = () => (window.REGOLAMENTI_PREDEFINITI || []).find((r) => r.id === 'pf1')?.abilita || [];
  // Talenti che danno +2 a due abilità (+4 con 10 gradi)
  const TALENTI_ABIL_COMP = { acrobatico: ['Acrobazia', 'Volare'], atletico: ['Nuotare', 'Scalare'], furtivo: ['Artista della Fuga', 'Furtività'] };
  // Talenti scelti (x.talenti è un elenco o un oggetto {0: …, 1: …}), fino al numero della tabella
  const talentiCompagno = (x, quanti) => Array.from({ length: quanti }, (_, i) => String(x.talenti?.[i] || '').trim());
  // ---- Evoluzioni dell'eidolon (src/pf1-evoluzioni.js) ----
  const EVOLUZIONI = (window.PF1_EVOLUZIONI || []).map(([nome, costo, liv, piu, richiede, forme, eff, ancora]) => ({ nome, costo, liv, piu, richiede, forme, eff, ancora }));
  const evoluzione = (nome) => EVOLUZIONI.find((e) => norm(e.nome) === norm(nome));
  // Attacchi naturali delle evoluzioni: [quanti, dado Medio, Grande, Enorme, primario]
  const ATT_EVO = { Artigli: [2, '1d4', '1d6', '1d8', 1], Chele: [2, '1d6', '1d8', '2d6', 0], "Colpo d'Ala": [2, '1d4', '1d6', '1d8', 0], 'Colpo di Coda': [1, '1d6', '1d8', '2d6', 0],
    Morso: [1, '1d6', '1d8', '2d6', 1], Pungiglione: [1, '1d4', '1d6', '1d8', 1], Schianto: [1, '1d8', '2d6', '2d8', 1], Tentacolo: [1, '1d4', '1d6', '1d8', 0], Zoccoli: [2, '1d4', '1d6', '1d8', 0], Corno: [1, '1d6', '1d8', '2d6', 1] };
  const evoluzioniDi = (x) => { if (!Array.isArray(x.evoluzioni)) x.evoluzioni = []; return x.evoluzioni; };
  // Evoluzioni gratuite della forma base («Arti (gambe) (2), Morso» → nomi base)
  const evoForma = (f) => String(f?.evo || '').split(/,\s*/).filter(Boolean).flatMap((t) => { const m = t.match(/^(.*?)(?:\s*\((\d+)\))?$/); return Array(Number(m[2]) || 1).fill(m[1].replace(/\s*\((?:gambe|braccia)\)/, '').trim()); });
  // Punti evoluzione: totale della tabella, spesi (costo + punti in più), avvisi per ogni scelta
  function statoEvoluzioni(x, L, forma, bonus = 0) {
    const l = evoluzioniDi(x);
    const row = COMP.eidolon[L - 1] || [];
    const totale = n(row[8]) + bonus - n(x.aspetto);
    const spesi = l.reduce((a, v) => a + (evoluzione(v.nome)?.costo || 0) + n(v.extra), 0);
    const possedute = [...evoForma(COMP.forme[forma]), ...l.map((v) => v.nome)].map(norm);
    const avvisi = new Map();
    for (const v of l) {
      const e = evoluzione(v.nome);
      if (!e) continue;
      const a = [];
      if (e.liv > L) a.push(`dal ${e.liv}° livello del convocatore`);
      if (e.forme.length && !e.forme.includes(forma)) a.push(`solo forma ${e.forme.join(' o ')}`);
      for (const r of e.richiede) if (!possedute.includes(norm(r))) a.push(`richiede ${r}`);
      if (!e.piu && l.filter((y) => norm(y.nome) === norm(e.nome)).length > 1) a.push('si prende una volta sola');
      if (norm(e.nome) === norm('Armatura Naturale Migliorata') && l.filter((y) => norm(y.nome) === norm(e.nome)).length > 1 + Math.floor(L / 5)) a.push(`al massimo ${1 + Math.floor(L / 5)} volte a questo livello`);
      avvisi.set(v.id, a);
    }
    return { totale, spesi, resto: totale - spesi, avvisi };
  }
  // Bonus all'eidolon dal convocatore: talento Evoluzione Extra (+1 punto evoluzione ogni volta) e bonus di classe preferita
  // delle razze (punti evoluzione, PF, gradi, armatura naturale; Scudo Alleato del coboldo)
  function bonusEidolon(d) {
    const b = { evo: 0, pf: 0, gradi: 0, natArm: 0, scudo: 0, fonti: [] };
    const ee = (d.capacita || []).filter((y) => baseTalento(y.nome || '') === 'evoluzione extra').length;
    if (ee) { b.evo += ee; b.fonti.push(`Evoluzione Extra${ee > 1 ? ` ×${ee}` : ''} +${ee} punt${ee > 1 ? 'i' : 'o'}`); }
    for (const p of prefPrese(d).filter((y) => y.classe === 'Convocatore')) {
      const t = p.x.t;
      if (/riserva di evoluzione/.test(t)) {
        b.evo += p.tot;
        b.fonti.push(`classe preferita +${p.tot} punt${p.tot === 1 ? 'o' : 'i'}${/da spendere in (.*)/.test(t) ? ` (${t.match(/da spendere in (.*?)\.?$/)[1]})` : ''}`);
      } else if (/PF o \+1 grado/.test(t)) {
        const g = Math.min(p.tot, n(p.scelta));
        b.gradi += g; b.pf += p.tot - g;
        b.fonti.push(`classe preferita +${p.tot - g} PF, +${g} gradi`);
      } else if (/^\+1 PF all'eidolon/.test(t)) { b.pf += p.tot; b.fonti.push(`classe preferita +${p.tot} PF`); }
      else if (/^\+1 grado di abilità all'eidolon/.test(t)) { b.gradi += p.tot; b.fonti.push(`classe preferita +${p.tot} gradi`); }
      else if (/armatura naturale alla CA dell'eidolon/.test(t)) { b.natArm += p.tot; b.fonti.push(`classe preferita +${p.tot} armatura naturale`); }
      else if (/alleato scudo/.test(t)) b.scudo += Math.min(2, p.tot);
    }
    return b;
  }
  function calcolaCompagno(d, c, x) {
    const L = livelloPadrone(d, x);
    const extra = x.carExtra || {};
    const out = { L, car: {}, dv: 0, bab: 0, tsBase: { tempra: 0, riflessi: 0, volonta: 0 }, natArm: 0, taglia: 'Media', vel: '', att: '', qs: '', speciali: [], righe: [], dado: 8, pf: 0 };
    if (!L) return out;
    if (x.tipo === 'compagno') {
      const row = COMP.compagno[L - 1];
      const sp = COMP.specie[x.specie];
      const av = sp?.l && L >= sp.l ? sp.a : null;
      const base = { FOR: 10, DES: 10, COS: 10, INT: 2, SAG: 10, CAR: 6, ...(sp?.i.car || {}) };
      for (const [k, v] of Object.entries(av?.car || {})) if (v != null) base[k] = n(base[k]) + v;
      const fd = n(row[8]);
      Object.assign(out, {
        dv: n(row[0]), bab: n(row[1]), tsBase: { tempra: n(row[2]), riflessi: n(row[3]), volonta: n(row[4]) },
        natArm: n(sp?.i.ca) + n(av?.ca) + n(row[7]), taglia: av?.taglia || sp?.i.taglia || 'Media', vel: av?.vel || sp?.i.vel || '',
        att: av?.att || sp?.i.att || '', qs: [sp?.i.qs, av?.qs].filter(Boolean).join(', '), speciali: speciali(COMP.compagno.map((r) => r[10]), L),
        righe: [['Abilità (gradi)', row[5]], ['Talenti', row[6]], ['Comandi bonus', row[9]], ['Bonus For/Des', row[8]]], dado: 8,
      });
      for (const s of CARS) out.car[s] = base[s] == null ? null : n(base[s]) + (s === 'FOR' || s === 'DES' ? fd : 0) + n(extra[s]);
      // Animale Focalizzato del cacciatore applicato al compagno (potenziamento a FOR, DES, COS, CAR)
      const asp = aspettiCompagno(d);
      for (const a of asp) for (const e of a.eff.filter((y) => CARS.includes(y.bersaglio))) if (out.car[e.bersaglio] != null) out.car[e.bersaglio] += e.valore;
      if (asp.length) out.qs = [out.qs, `aspetto animale: ${asp.map((a) => a.testo).join('; ')}`].filter(Boolean).join(' · ');
      if (av) out.qs += `${out.qs ? ' · ' : ''}avanzamento al ${sp.l}° applicato`;
    } else if (x.tipo === 'famiglio') {
      const row = COMP.famiglio[Math.min(COMP.famiglio.length, Math.ceil(L / 2)) - 1];
      const base = x.carBase || {};
      for (const s of CARS) out.car[s] = (s === 'INT' ? Math.max(n(row[2]), n(base[s]) || 0) : (base[s] === '' || base[s] == null ? 10 : n(base[s]))) + n(extra[s]);
      // Il famiglio usa BAB e tiri salvezza base del padrone, metà dei suoi PF, e i suoi DV sono il livello del padrone
      Object.assign(out, {
        dv: L, bab: c.bab, tsBase: { tempra: c.ts.tempra.base, riflessi: c.ts.riflessi.base, volonta: c.ts.volonta.base },
        natArm: n(row[1]) + n(x.natBase), taglia: x.taglia || 'Minuscola', vel: x.vel || '', att: x.att || '',
        speciali: speciali(COMP.famiglio.map((r) => r[3]), Math.ceil(L / 2)), righe: [['Intelligenza minima', row[2]], ['Armatura naturale (bonus)', '+' + row[1]]],
        // metà dei PF del padrone; con «PF massimi» metà dei suoi PF con tutti i dadi al massimo
        pf: Math.floor((x.pfMetodo === 'massimo' ? c.pfMaxMassimo ?? c.pfMax : c.pfMax) / 2),
      });
    } else {
      const row = COMP.eidolon[L - 1];
      const f = COMP.forme[x.forma] || Object.values(COMP.forme)[0] || { car: {}, ts: {}, ca: 0 };
      const fd = n(row[7]);
      for (const s of CARS) out.car[s] = n(f.car[s] ?? 10) + (s === 'FOR' || s === 'DES' ? fd : 0) + n(extra[s]);
      const buono = n(row[2]), scarso = n(row[3]);
      Object.assign(out, {
        dv: n(row[0]), bab: n(row[1]), tsBase: { tempra: f.ts.tempra ? buono : scarso, riflessi: f.ts.riflessi ? buono : scarso, volonta: f.ts.volonta ? buono : scarso },
        natArm: n(f.ca) + n(row[6]), taglia: f.taglia || 'Media', vel: f.vel || '', att: f.att || '', qs: f.evo ? `evoluzioni gratuite: ${f.evo}` : '',
        speciali: speciali(COMP.eidolon.map((r) => r[10]), L), dado: 10,
        righe: [['Abilità (gradi)', row[4]], ['Talenti', row[5]], ['Punti evoluzione', row[8]], ['Attacchi naturali max', row[9]], ['Bonus For/Des', row[7]]],
      });
      // Evoluzioni con effetti sui numeri: armatura naturale, aumenti di caratteristica, taglia; attacchi naturali in più
      const evo = evoluzioniDi(x);
      const quante = (nome) => evo.filter((v) => norm(v.nome) === norm(nome));
      out.natArm += 2 * quante('Armatura Naturale Migliorata').length;
      for (const v of quante('Aumento di Caratteristica')) { const k = String(v.scelta || '').toUpperCase().slice(0, 3); if (CARS.includes(k)) out.car[k] += 2; }
      const grande = quante('Grande')[0];
      if (grande) {
        const enorme = n(grande.extra) >= 6;
        out.car.FOR += enorme ? 16 : 8; out.car.COS += enorme ? 8 : 4; out.car.DES -= enorme ? 4 : 2; out.natArm += enorme ? 5 : 2;
        out.taglia = enorme ? 'Enorme' : 'Grande';
      }
      const col = out.taglia === 'Enorme' ? 3 : out.taglia === 'Grande' ? 2 : 1;
      const attEvo = evo.filter((v) => ATT_EVO[evoluzione(v.nome)?.nome]).map((v) => { const a = ATT_EVO[evoluzione(v.nome).nome]; return `${a[0] > 1 ? `${a[0]} ` : ''}${evoluzione(v.nome).nome.toLowerCase()} ${a[col]} (${a[4] ? 'primario' : 'secondario'})`; });
      if (attEvo.length) out.att = [out.att, ...attEvo].filter(Boolean).join(', ');
      out.bonus = bonusEidolon(d);
      out.natArm += out.bonus.natArm;
      out.righe[2] = ['Punti evoluzione', n(row[8]) + out.bonus.evo];
      out.evo = statoEvoluzioni(x, L, x.forma, out.bonus.evo);
      out.nAttacchiMax = n(row[9]);
    }
    // Talenti del compagno animale con effetti fissi sui numeri
    // Talenti: compagno animale (lista del wiki, o tutti con INT 3+) ed eidolon (qualsiasi talento per cui è qualificato)
    out.talenti = x.tipo === 'compagno' ? talentiCompagno(x, n(COMP.compagno[L - 1][6])) : x.tipo === 'eidolon' ? talentiCompagno(x, n(COMP.eidolon[L - 1][5])) : [];
    const conta = (nome) => out.talenti.filter((y) => baseTalento(y) === norm(nome)).length;
    out.natArm += conta('Armatura Naturale Migliorata');
    const m = {};
    for (const s of CARS) m[s] = out.car[s] == null ? 0 : Math.floor((out.car[s] - 10) / 2);
    const t = TAGLIE.find((y) => y[0] === out.taglia) || TAGLIE[4];
    out.m = m;
    // PF del compagno animale e dell'eidolon: dadi vita medi, o tutti al massimo se scelto «PF massimi»
    if (!out.pf) out.pf = Math.max(1, (x.pfMetodo === 'massimo' ? out.dv * out.dado : Math.floor(out.dv * (out.dado / 2 + 0.5))) + m.COS * out.dv);
    if (conta('Robustezza')) out.pf += Math.max(3, out.dv);
    if (out.bonus) out.pf += out.bonus.pf;
    const schiva = conta('Schivare') ? 1 : 0;
    out.ca = 10 + m.DES + out.natArm + t[1] + schiva;
    out.contatto = 10 + m.DES + t[1] + schiva;
    out.sorpresa = 10 + out.natArm + t[1];
    out.ts = { tempra: out.tsBase.tempra + m.COS + (conta('Tempra Possente') ? 2 : 0), riflessi: out.tsBase.riflessi + m.DES + (conta('Riflessi Fulminei') ? 2 : 0),
      volonta: out.tsBase.volonta + m.SAG + (conta('Volontà di Ferro') ? 2 : 0) };
    out.colpire = out.bab + (conta('Arma Accurata') ? Math.max(m.FOR, m.DES) : m.FOR) + t[1];
    out.bmc = out.bab + m.FOR + t[2];
    out.dmc = 10 + out.bab + m.FOR + m.DES + t[2];
    out.iniz = m.DES + (conta('Iniziativa Migliorata') ? 4 : 0);
    // Abilità del compagno animale: gradi da spendere (tabella), al massimo uno per DV in ciascuna; taglia a Furtività (×4) e Volare (×2)
    if (x.tipo === 'compagno' || x.tipo === 'eidolon') {
      const eid = x.tipo === 'eidolon';
      const libero = eid || n(out.car.INT) >= 3;
      const gradi = x.gradi || {};
      const passi = 4 - Math.max(0, TAGLIE.indexOf(t));
      // Eidolon: sei abilità di classe, più le 4 scelte dal convocatore (e Volare se ha l'evoluzione Volare)
      const classeEid = new Set([...ABIL_EIDOLON, ...(Array.isArray(x.abilClasse) ? x.abilClasse : Object.values(x.abilClasse || {})).filter(Boolean).slice(0, 4),
        ...(evoluzioniDi(x).some((v) => norm(v.nome) === 'volare') ? ['Volare'] : [])]);
      const base = new Map(eid ? [] : ABIL_COMPAGNO.map(([nome, car, cl]) => [nome, { nome, car, classe: cl }]));
      if (libero) for (const a of tutteAbilita()) if (!base.has(a.nome)) base.set(a.nome, { nome: a.nome, car: a.car, classe: eid && classeEid.has(a.nome) });
      for (const nome of Object.keys(gradi)) if (!base.has(nome) && n(gradi[nome])) base.set(nome, { nome, car: tutteAbilita().find((a) => a.nome === nome)?.car || 'DES', classe: false, fuori: !libero });
      // Eidolon: 6 + mod. INT gradi per DV (la tabella vale con INT 7)
      out.gradiMax = eid ? Math.max(1, 6 + m.INT) * out.dv + (out.bonus?.gradi || 0) : n(COMP.compagno[L - 1][5]);
      // Evoluzione Addestrato: +8 razziale alle abilità scelte
      const addestrato = eid ? evoluzioniDi(x).filter((v) => norm(v.nome) === 'addestrato').map((v) => norm(v.scelta || '')) : [];
      out.abilita = [...base.values()].map((a) => {
        const g = Math.max(0, n(gradi[a.nome]));
        const tal = Object.entries(TALENTI_ABIL_COMP).filter(([k, l]) => l.includes(a.nome) && conta(k)).length * (g >= 10 ? 4 : 2);
        const taglia = a.nome === 'Furtività' ? 4 * passi : a.nome === 'Volare' ? 2 * passi : 0;
        return { ...a, gradi: g, oltre: g > out.dv, tot: g + m[a.car] + (a.classe && g > 0 ? 3 : 0) + tal + taglia + (addestrato.includes(norm(a.nome)) ? 8 : 0) };
      });
      out.gradiUsati = out.abilita.reduce((a, y) => a + y.gradi, 0);
    }
    return out;
  }
  // Bonus che il famiglio dà al padrone ("+2 ai Tiri Salvezza su Riflessi", "+3 alle prove di Scalare")
  function effettiFamiglio(testo, abilita) {
    let m;
    if ((m = testo.match(/\+(\d+) ai Tiri Salvezza su (Tempra|Riflessi|Volontà)/i))) return [E({ tempra: 'tempra', riflessi: 'riflessi', 'volontà': 'volonta' }[m[2].toLowerCase()], +m[1])];
    if ((m = testo.match(/\+(\d+) (?:alle prove di|all'|alla)\s*Iniziativa/i))) return [E('iniz', +m[1])];
    // «bonus +1 di Armatura Naturale alla CA», «bonus di armatura naturale +1 alla CA» (Tartaruga, Trilobita, Petrifern…)
    if ((m = testo.match(/\+(\d+) di armatura naturale|armatura naturale \+(\d+)/i))) return [E('ca', +(m[1] || m[2]), 'armatura naturale')];
    if ((m = testo.match(/\+(\d+) alle prove di ([^.,(]+)/i))) {
      const nome = abilita.find((a) => norm(a.nome) === norm(m[2].trim()));
      return nome ? [E('abil:' + nome.nome, +m[1])] : [];
    }
    return [];
  }
  // Scelta dei talenti del compagno animale: menu con la lista del wiki; con INT 3+ qualsiasi talento (campo con l'elenco completo)
  function talentiCompagnoHtml(x, s, id) {
    const eid = x.tipo === 'eidolon';
    const libero = eid || n(s.car.INT) >= 3;
    const effetti = { 'armatura naturale migliorata': '+1 armatura naturale', 'iniziativa migliorata': '+4 iniziativa', 'riflessi fulminei': '+2 Riflessi', 'tempra possente': '+2 Tempra',
      'volonta di ferro': '+2 Volontà', robustezza: `+${Math.max(3, s.dv)} PF`, schivare: '+1 CA', 'arma accurata': 'colpire con DES' };
    const righe = s.talenti.map((nome, i) => {
      const t = nome ? TALENTI.talento(baseTalento(nome)) || TALENTI.talento(nome) : null;
      const bab = t && /Bonus di Attacco Base \+1\b/i.test(t.prerequisiti || '') && s.dv < 3;
      const fuori = nome && !libero && !TALENTI_COMPAGNO.some((y) => norm(y) === baseTalento(nome));
      const scelta = libero
        ? `<input list="pf1-talenti-compagno-tutti" data-pf1="compagni#${x.id}|talenti|${i}" data-id="${id}" value="${esc(nome)}" data-ridisegna-pf1 placeholder="talento">`
        : `<select data-pf1="compagni#${x.id}|talenti|${i}" data-id="${id}" data-ridisegna-pf1>${[['', '— scegli —'], ...(fuori ? [[nome, nome]] : []), ...TALENTI_COMPAGNO.map((y) => [y, y])].map(([v, e]) => `<option value="${esc(v)}"${v === nome ? ' selected' : ''}>${esc(e)}</option>`).join('')}</select>`;
      const nota = [effetti[baseTalento(nome)] ? `<small class="muto">${effetti[baseTalento(nome)]}, già nei numeri</small>` : '',
        bab ? '<small class="pf-avviso">⚠ richiede BAB +1: si prende dal secondo talento (3 DV)</small>' : '',
        fuori ? '<small class="pf-avviso">⚠ non è nella lista del compagno (serve INT 3+ o il permesso del GM)</small>' : '',
        t ? `<button class="btn-mini" data-azione="pf1-info-talento" data-nome="${esc(t.nome)}" title="Testo del talento dal wiki">i</button>` : ''].filter(Boolean).join(' ');
      return `<div class="pf-riga"><span class="muto">${i + 1}°</span> ${scelta} ${nota}</div>`;
    }).join('');
    return `<div class="comp-talenti"><span class="muto">Talenti (${s.talenti.length})${eid ? ' · qualsiasi talento per cui è qualificato (con le appendici adatte)' : libero ? ' · INT 3+: qualsiasi talento che può usare' : ''}:</span>${righe}
      <small class="muto">${eid ? 'I talenti dell\'eidolon restano fissi anche quando le evoluzioni cambiano.' : 'Lista del compagno animale da Golarion Insider; Abilità Focalizzata e Arma Focalizzata: scrivi la scelta tra parentesi nelle note. Il GM può ampliare la lista.'}</small></div>
      ${libero ? datalistFisso('pf1-talenti-compagno-tutti', () => TALENTI.voci.map((t) => `<option value="${esc(t.nome)}">`).join('')) : ''}`;
  }
  // Gradi nelle abilità del compagno animale: con INT sotto 3 solo le sue nove, con INT 3+ tutte (le altre in un elenco a parte)
  function abilitaCompagnoHtml(x, s, id) {
    const riga = (a) => `<label class="comp-abil${a.oltre || a.fuori ? ' pf-avviso' : ''}" title="${esc(`${a.car}${a.classe ? ' · di classe (+3 con almeno un grado)' : ''}${a.oltre ? ` · al massimo ${s.dv} gradi (uno per DV)` : ''}${a.fuori ? ' · non è tra le abilità del compagno (serve INT 3+)' : ''}`)}">
        ${esc(a.nome)}${a.classe ? '*' : ''} <input type="number" min="0" class="pf-corto" data-pf1="compagni#${x.id}|gradi|${a.nome}" data-id="${id}" data-tipo="numero" value="${a.gradi || ''}" data-ridisegna-pf1 placeholder="0">
        <b>${segno(a.tot)}</b></label>`;
    const eid = x.tipo === 'eidolon';
    const sue = s.abilita.filter((a) => (eid ? a.classe : ABIL_COMPAGNO.some(([y]) => y === a.nome)) || a.gradi || a.fuori);
    const scelteClasse = eid ? Array.from({ length: 4 }, (_, i) => `<select data-pf1="compagni#${x.id}|abilClasse|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— abilità di classe —</option>${opz(tutteAbilita().filter((a) => !ABIL_EIDOLON.includes(a.nome)).map((a) => [a.nome, a.nome]), (x.abilClasse || {})[i] || '')}</select>`).join(' ') : '';
    const altre = s.abilita.filter((a) => !sue.includes(a));
    const resto = s.gradiMax - s.gradiUsati;
    return `<div class="comp-talenti"><span class="muto">Abilità · gradi <b class="${resto < 0 ? 'pf-avviso' : ''}">${s.gradiUsati}/${s.gradiMax}</b>${resto > 0 ? ` (ne restano ${resto})` : resto < 0 ? ` (${-resto} di troppo)` : ''} · massimo ${s.dv} per abilità · * di classe</span>
      ${eid ? `<div class="pf-riga"><small class="muto">4 abilità di classe in più scelte dal convocatore:</small> ${scelteClasse}</div>` : ''}
      <div class="comp-abil-griglia">${sue.map(riga).join('')}</div>
      ${altre.length ? `<details><summary class="muto">${eid ? 'Altre abilità' : 'Altre abilità (INT 3+)'}</summary><div class="comp-abil-griglia">${altre.map(riga).join('')}</div></details>` : ''}
      <small class="muto">Totali con caratteristica, +3 di classe, taglia (Furtività, Volare) e i talenti Acrobatico, Atletico e Furtivo; i bonus razziali della specie (es. fiuto) restano nelle note.</small></div>`;
  }
  // Evoluzioni scelte (con scelta e punti in più), punti spesi e menu per aggiungerne
  function evoluzioniHtml(x, s, id) {
    const e = s.evo;
    const chip = (v) => {
      const ev = evoluzione(v.nome);
      const a = e.avvisi.get(v.id) || [];
      return `<div class="comp-evo${a.length ? ' pf-avviso' : ''}"><b>${esc(v.nome)}</b> <small class="muto">${ev ? ev.costo : '?'} p.</small>
        <input class="pf-medio" data-pf1="compagni#${x.id}|evoluzioni#${v.id}|scelta" data-id="${id}" value="${esc(v.scelta || '')}" placeholder="${norm(v.nome) === norm('Aumento di Caratteristica') ? 'FOR, DES…' : 'scelta (energia, attacco…)'}" ${norm(v.nome) === norm('Aumento di Caratteristica') ? 'data-ridisegna-pf1' : ''}>
        <label class="muto" title="Punti in più spesi per migliorarla (es. 6 per Grande → Enorme, 2 per Magia 3/giorno)">+ ${`<input type="number" class="pf-corto" min="0" data-pf1="compagni#${x.id}|evoluzioni#${v.id}|extra" data-id="${id}" value="${esc(v.extra ?? '')}" data-ridisegna-pf1>`}</label>
        <button class="btn-mini" data-azione="pf1-info-evo" data-nome="${esc(v.nome)}" title="Testo dell'evoluzione">i</button>
        <button class="btn-x" data-azione="pf1-evo-togli" data-id="${id}" data-comp="${x.id}" data-evo="${v.id}" title="Togli">×</button>
        <small class="muto">${ev ? esc(ev.eff) : ''}${a.length ? ` · ⚠ ${esc(a.join('; '))}` : ''}</small></div>`;
    };
    const opzEvo = [1, 2, 3, 4].map((k) => `<optgroup label="${k} punt${k > 1 ? 'i' : 'o'}">${EVOLUZIONI.filter((v) => v.costo === k).map((v) => `<option value="${esc(v.nome)}">${esc(v.nome)}${v.liv > 1 ? ` (${v.liv}°)` : ''}${v.liv > s.L ? ' — non ancora' : ''}</option>`).join('')}</optgroup>`).join('');
    return `<div class="comp-talenti"><span class="muto">Evoluzioni · punti <b class="${e.resto < 0 ? 'pf-avviso' : ''}">${e.spesi}/${e.totale}</b>${e.resto > 0 ? ` (ne restano ${e.resto})` : e.resto < 0 ? ` (${-e.resto} di troppo)` : ''}${n(x.aspetto) ? ` · ${n(x.aspetto)} presi dal convocatore con Aspetto` : ''}
        ${s.bonus?.fonti.length ? `· dal convocatore: ${esc(s.bonus.fonti.join('; '))} ` : ''}· gratuite della forma: ${esc(COMP.forme[x.forma]?.evo || '—')} · attacchi naturali al massimo ${s.nAttacchiMax}</span>
      ${evoluzioniDi(x).map(chip).join('')}
      <div class="pf-riga"><select id="pf1-evo-${x.id}"><option value="">— aggiungi un'evoluzione —</option>${opzEvo}</select>
        <button class="btn-piccolo" data-azione="pf1-evo" data-id="${id}" data-comp="${x.id}">+ Aggiungi</button>
        <label class="muto" title="Punti evoluzione presi dal convocatore con Aspetto (10°) o Aspetto Superiore (18°)">Aspetto ${`<input type="number" class="pf-corto" min="0" max="6" data-pf1="compagni#${x.id}|aspetto" data-id="${id}" value="${esc(x.aspetto ?? '')}" data-ridisegna-pf1>`}</label></div>
      <small class="muto">Armatura naturale, aumenti di caratteristica, taglia Grande o Enorme e attacchi naturali sono già nei numeri. Il testo completo con «i».</small></div>`;
  }
  function sezioneCompagni(p, d, c, r, aiut) {
    const { chk, sel, num, campo, togli } = aiut;
    const id = p.id;
    const schede = d.compagni.map((x) => {
      const s = calcolaCompagno(d, c, x);
      const tipo = TIPI_COMPAGNO.find((t) => t[0] === x.tipo)?.[1] || 'Compagno';
      const scelta = x.tipo === 'compagno'
        ? `<label>Specie <input list="pf1-specie-compagno" data-pf1="compagni#${x.id}|specie" data-id="${id}" value="${esc(x.specie || '')}" data-ridisegna-pf1 placeholder="es. Lupo"></label>`
        : x.tipo === 'famiglio'
          ? `<label>Famiglio <input list="pf1-specie-famiglio" data-pf1="compagni#${x.id}|specie" data-id="${id}" value="${esc(x.specie || '')}" data-ridisegna-pf1 placeholder="es. Gatto"></label>`
          : `<label>Forma ${sel(`compagni#${x.id}|forma`, Object.keys(COMP.forme).map((f) => [f, f]), x.forma || Object.keys(COMP.forme)[0], 'data-ridisegna-pf1')}</label>`;
      const fam = x.tipo === 'famiglio' ? COMP.famigli.find((f) => norm(f[0]) === norm(x.specie || '')) : null;
      const carRighe = CARS.map((k) => `<div class="comp-car"><span class="muto">${k}</span><b>${s.car[k] == null ? '—' : s.car[k]}</b><small>${s.car[k] == null ? '' : segno(s.m[k])}</small>
          ${x.tipo === 'famiglio' ? `<label title="Punteggio base della specie">base ${num(`compagni#${x.id}|carBase|${k}`, x.carBase?.[k] ?? '', 'data-ridisegna-pf1 class="pf-corto"')}</label>` : ''}
          <label title="Aumenti di caratteristica, oggetti, altro">+ ${num(`compagni#${x.id}|carExtra|${k}`, x.carExtra?.[k] ?? '', 'data-ridisegna-pf1 class="pf-corto"')}</label></div>`).join('');
      // Quante volte la tabella concede "Aumento di Caratteristica" fino al livello attuale
      const nAumenti = x.tipo === 'famiglio' ? 0 : (x.tipo === 'compagno' ? COMP.compagno : COMP.eidolon).slice(0, s.L).filter((rr) => /Aumento di Caratteristica/i.test(rr[10])).length;
      return `<div class="comp-scheda">
        <div class="pf-riga"><span class="comp-ritratto-box"><button class="ritratto comp-ritratto" data-azione="pf1-comp-immagine" data-id="${id}" data-comp="${x.id}" title="${immagineOk(x.immagine) ? 'Cambia immagine' : 'Aggiungi un\'immagine'}">${immagineOk(x.immagine) ? `<img src="${x.immagine}" alt="">` : '🐾'}</button>${immagineOk(x.immagine) ? `<button class="btn-mini ritratto-togli" data-azione="pf1-comp-immagine-togli" data-id="${id}" data-comp="${x.id}" title="Togli l'immagine">×</button>` : ''}</span>
          <b class="comp-tipo">${tipo}</b>
          <input class="pf-largo" data-pf1="compagni#${x.id}|nome" data-id="${id}" value="${esc(x.nome || '')}" placeholder="Nome">
          ${scelta}
          <label title="Vuoto = calcolato dalle classi del personaggio">Livello ${num(`compagni#${x.id}|livello`, x.livello ?? '', `data-ridisegna-pf1 placeholder="${s.L}" class="pf-corto"`)}</label>
          <label title="${x.tipo === 'famiglio' ? 'Il famiglio ha metà dei PF del padrone: con «massimi» metà dei suoi PF con tutti i dadi vita al massimo' : 'Dadi vita del compagno: media (regola) o tutti al massimo'}">PF ${sel(`compagni#${x.id}|pfMetodo`, [['', x.tipo === 'famiglio' ? 'metà del padrone' : 'media'], ['massimo', 'massimi']], x.pfMetodo || '', 'data-ridisegna-pf1')}</label>
          ${togli('compagni', x.id)}</div>
        ${!s.L ? '<p class="muto">Nessun livello utile: aggiungi la classe che lo concede (o scrivi il livello a mano).</p>' : `
        <div class="comp-griglia">
          <div><span class="muto">Livello effettivo</span> <b>${s.L}</b> · <span class="muto">DV</span> <b>${s.dv}</b> · <span class="muto">PF</span> ${num(`compagni#${x.id}|pfAttuali`, x.pfAttuali ?? '', `placeholder="${s.pf}" class="pf-corto"`)} / <b>${s.pf}</b></div>
          <div><span class="muto">CA</span> <b>${s.ca}</b> <small class="muto">(contatto ${s.contatto}, impreparato ${s.sorpresa}; armatura naturale +${s.natArm})</small></div>
          <div><span class="muto">TS</span> Tem <b>${segno(s.ts.tempra)}</b> · Rif <b>${segno(s.ts.riflessi)}</b> · Vol <b>${segno(s.ts.volonta)}</b></div>
          <div><span class="muto">BAB</span> <b>${segno(s.bab)}</b> · <span class="muto">colpire in mischia</span> <b>${segno(s.colpire)}</b> · BMC <b>${segno(s.bmc)}</b> · DMC <b>${s.dmc}</b> · <span class="muto">Iniz.</span> <b>${segno(s.iniz)}</b></div>
          <div><span class="muto">Taglia</span> ${esc(s.taglia)}${s.vel ? ` · <span class="muto">Velocità</span> ${esc(s.vel)}` : ''}</div>
          ${s.att || x.tipo === 'famiglio' ? `<div><span class="muto">Attacchi</span> ${x.tipo === 'famiglio' ? campo(`compagni#${x.id}|att`, x.att || '', 'placeholder="es. 2 artigli (1d2)" class="pf-largo"') : esc(s.att)} <small class="muto">(+${Math.max(0, s.m.FOR)} danni da FOR)</small></div>` : ''}
          ${s.qs ? `<div><span class="muto">Qualità</span> ${esc(s.qs)}</div>` : ''}
          ${s.righe.map(([k2, v]) => `<span class="comp-voce"><span class="muto">${esc(k2)}</span> <b>${esc(v)}</b></span>`).join(' ')}
        </div>
        <div class="comp-cars">${carRighe}</div>
        ${nAumenti > 0 ? `<p class="muto pf-aiuto">Aumenti di caratteristica ottenuti: ${nAumenti} (+1 ciascuno): mettili nei campi "+".</p>` : ''}
        ${fam ? `<p class="pf-aiuto"><span class="muto">Al padrone:</span> ${esc(fam[1])}${x.bonusId ? ' <small class="muto">(già tra i bonus attivi)</small>' : ''}</p>` : ''}
        <div class="priv-classe"><span class="muto">Capacità:</span> ${s.speciali.map((z) => esc(z)).join(', ') || '—'}</div>
        ${x.tipo === 'eidolon' && s.evo ? evoluzioniHtml(x, s, id) : ''}
        ${(x.tipo === 'compagno' || x.tipo === 'eidolon') && s.talenti.length ? talentiCompagnoHtml(x, s, id) : ''}
        ${(x.tipo === 'compagno' || x.tipo === 'eidolon') && s.abilita ? abilitaCompagnoHtml(x, s, id) : ''}`}
        ${campo(`compagni#${x.id}|note`, x.note || '', 'placeholder="note (talenti, trucchi, evoluzioni, oggetti…)" class="pf-largo comp-note"')}
      </div>`;
    }).join('');
    return `${schede || '<p class="muto">Nessun compagno.</p>'}
      <div class="pf-piede">${TIPI_COMPAGNO.map(([k2, nome]) => `<button class="btn-piccolo" data-azione="pf1-aggiungi-compagno" data-id="${id}" data-tipo="${k2}">+ ${nome}</button>`).join(' ')}
        <span class="muto">Il livello si calcola dalle classi: Druido, Cacciatore, Cavaliere, Samurai, Ranger −3 (compagno); Mago, Stregone, Fattucchiere, Arcanista, Sciamano (famiglio); Convocatore (eidolon).</span></div>
      ${datalistFisso('pf1-specie-compagno', () => Object.keys(COMP.specie).map((s) => `<option value="${esc(s)}">`).join(''))}
      ${datalistFisso('pf1-specie-famiglio', () => COMP.famigli.map((f) => `<option value="${esc(f[0])}">${esc(f[1])}</option>`).join(''))}`;
  }

  // ---- Oggetti magici (dati in src/pf1-oggetti.js) ----
  const OGGETTI = window.PF1_OGGETTI || [];
  // Oggetti con bonus fissi: diventano un bonus attivabile con il tipo giusto (così il cumulo funziona da solo)
  const EFFETTI_OGGETTI = [
    [/^Anello di Protezione \+(\d)/, (v) => [E('ca', v, 'deviazione')]],
    [/^Mantello della Resistenza \+(\d)/, (v) => [E('ts', v, 'resistenza')]],
    [/^Amuleto dell'Armatura Naturale \+(\d)/, (v) => [E('ca', v, 'potenziamento arm. naturale')]],
    [/^Bracciali dell'Armatura \+(\d)/, (v) => [E('ca', v, 'armatura')]],
    [/^Cintura della Forza del Gigante \+(\d)/, (v) => [E('FOR', v, 'potenziamento')]],
    [/^Cintura dell'Agilità \+(\d)/, (v) => [E('DES', v, 'potenziamento')]],
    [/^Cintura del Vigore \+(\d)/, (v) => [E('COS', v, 'potenziamento')]],
    [/^Cintura della Potenza Fisica \+(\d)/, (v) => [E('FOR', v, 'potenziamento'), E('DES', v, 'potenziamento')], 'due caratteristiche fisiche a scelta: cambia quelle sbagliate'],
    [/^Cintura della Perfezione Fisica \+(\d)/, (v) => [E('FOR', v, 'potenziamento'), E('DES', v, 'potenziamento'), E('COS', v, 'potenziamento')]],
    [/^Fascia della Sapienza \+(\d)/, (v) => [E('INT', v, 'potenziamento')]],
    [/^Fascia dell'Ispirazione \+(\d)/, (v) => [E('SAG', v, 'potenziamento')]],
    [/^Fascia della Seduzione \+(\d)/, (v) => [E('CAR', v, 'potenziamento')]],
    [/^Fascia della Prodezza Mentale \+(\d)/, (v) => [E('INT', v, 'potenziamento'), E('SAG', v, 'potenziamento')], 'due caratteristiche mentali a scelta: cambia quelle sbagliate'],
    [/^Fascia della Superiorità Mentale \+(\d)/, (v) => [E('INT', v, 'potenziamento'), E('SAG', v, 'potenziamento'), E('CAR', v, 'potenziamento')]],
    // Mantelli e spallacci: resistenza a tutti i TS e di più a uno (si cumula da solo: vale il più alto)
    [/^Mantello dei Riflessi Rapidi \+(\d)\/Riflessi \+(\d)/, (v, r) => [E('ts', v, 'resistenza'), E('riflessi', r, 'resistenza')]],
    [/^Mantello della Libera Volontà \+(\d)\/Volontà \+(\d)/, (v, r) => [E('ts', v, 'resistenza'), E('volonta', r, 'resistenza')]],
    [/^Spallacci della Tempra Incrollabile \+(\d)\/Tempra \+(\d)/, (v, r) => [E('ts', v, 'resistenza'), E('tempra', r, 'resistenza')]],
    // Manuali e tomi: bonus intrinseco, per sempre dopo averli letti (anche se poi il libro finisce nello zaino)
    [/^Manuale dell'Esercizio Fisico \+(\d)/, (v) => [E('FOR', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    [/^Manuale della Velocità di Azione \+(\d)/, (v) => [E('DES', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    [/^Manuale della Salute \+(\d)/, (v) => [E('COS', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    [/^Tomo del Chiaro Pensiero \+(\d)/, (v) => [E('INT', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    [/^Tomo della Comprensione \+(\d)/, (v) => [E('SAG', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    [/^Tomo del Comando e dell'Influenza \+(\d)/, (v) => [E('CAR', v, 'intrinseco')], 'dopo la lettura, per sempre', true],
    // Oggetti del Manuale di Gioco con un bonus fisso
    [/^Pietra della Buona Fortuna$/, () => [E('ts', 1, 'fortuna'), E('abilita', 1, 'fortuna'), E('proveCar', 1, 'fortuna')]],
    [/^(Stivali Elfici|Mantello Elfico)$/, () => [E('abil:Furtività', 5, 'competenza')]],
    [/^Lenti dell'Aquila$/, () => [E('abil:Percezione', 5, 'competenza')]],
    [/^Guanti del Nuotare e Scalare$/, () => [E('abil:Nuotare', 5, 'competenza'), E('abil:Scalare', 5, 'competenza')]],
  ];
  const effettiOggetto = (nome) => {
    for (const [re, f, nota, permanente] of EFFETTI_OGGETTI) {
      const m = nome.match(re);
      if (m) return { effetti: f(...m.slice(1).map(Number)), nota: nota || '', permanente: !!permanente };
    }
    return null;
  };
  const oggettoDi = (nome) => OGGETTI.find((o) => norm(o[0]) === norm(nome)) || null;
  // Equipaggiamento comune dal wiki (src/pf1-merci.js): [gruppo, nome, costo, peso in kg, dettagli, valore in mo, fonte, pagina]
  const MERCI = window.PF1_MERCI?.catalogo || [];
  const merceDi = (nome) => MERCI.find((x) => norm(x[1]) === norm(nome || '')) || null;
  // Descrizione di un oggetto comune: la riga della tabella della pagina del gruppo (per le varianti, la riga dell'oggetto base)
  const estraiMerce = (nome) => (doc) => {
    const base = nome.replace(/\s*\([^)]*\)\s*$/, '');
    const righe = [...doc.querySelectorAll('#mw-content-text tr')];
    const riga = righe.find((r) => norm(r.cells[0]?.textContent.trim() || '') === norm(nome)) || righe.find((r) => norm(r.cells[0]?.textContent.trim() || '') === norm(base));
    if (!riga) return '';
    const testi = [...riga.cells].map((c) => c.textContent.replace(/\s+/g, ' ').trim());
    const lungo = testi.reduce((a, b) => (b.length > a.length ? b : a), '');
    return lungo.length > 40 ? lungo : '';
  };

  // ---- Slot del corpo per gli oggetti magici indossati ----
  // [chiave, nome, punto sul corpo (x, y) nello schema]
  // Slot del corpo: punto sulla figura dell'immagine src/img/sagoma-slot.webp (coordinate in pixel dell'immagine, 683×1024)
  const SLOT_CORPO = [
    ['testa', 'Testa', 340, 108], ['fronte', 'Fronte', 340, 128], ['occhi', 'Occhi', 352, 150], ['collo', 'Collo', 340, 207],
    ['spalle', 'Spalle', 425, 245], ['torace', 'Torace', 345, 290], ['corpo', 'Corpo', 322, 350], ['armatura', 'Armatura', 365, 395],
    ['cintura', 'Cintura', 340, 470], ['polsi', 'Polsi', 482, 490], ['mani', 'Mani', 492, 522], ['anello1', 'Anello 1', 497, 545],
    ['anello2', 'Anello 2', 185, 545], ['scudo', 'Scudo', 215, 430], ['piedi', 'Piedi', 368, 905],
  ];
  const SLOT_WIKI = { mani: 'mani', corpo: 'corpo', torace: 'torace', spalle: 'spalle', collo: 'collo', polsi: 'polsi', anello: 'anello', armatura: 'armatura', testa: 'testa', cintura: 'cintura', scudo: 'scudo', occhi: 'occhi', piedi: 'piedi', fronte: 'fronte' };
  // Slot automatico di un oggetto: dal database del wiki, dagli oggetti creati (anelli) o dal nome ("Anello di…")
  function slotAuto(o, d) {
    const w = oggettoDi(o.nome);
    if (w) return SLOT_WIKI[norm(w[2])] || '';
    const x = o.creazioneId ? (d.creazioni || []).find((y) => y.id === o.creazioneId) : null;
    if (x?.categoria === 'anello' || /^anello\b/i.test(o.nome || '')) return 'anello';
    return '';
  }
  // Riassunto: per ogni slot gli oggetti indossati (armature e scudi indossati compresi); gli anelli vanno nei due slot in ordine
  function slotIndossati(d) {
    const L = window.Luoghi;
    const per = Object.fromEntries(SLOT_CORPO.map(([k]) => [k, []]));
    const anelli = [];
    for (const o of d.oggetti) {
      if (L && L.tipoDi(L.luogo(o, d), d).k !== 'indossato') continue;
      const s = o.slot === 'nessuno' ? '' : o.slot || slotAuto(o, d);
      if (!s) continue;
      if (s === 'anello') anelli.push(o.nome || 'anello');
      else if (per[s]) per[s].push(o.nome || 'oggetto');
    }
    for (const nome of anelli) (per.anello1.length <= per.anello2.length ? per.anello1 : per.anello2).push(nome);
    for (const a of d.armature.filter((x) => x.indossata)) per[a.tipo === 'scudo' ? 'scudo' : 'armatura'].push(a.nome || (a.tipo === 'scudo' ? 'scudo' : 'armatura'));
    return per;
  }
  function schemaSlot(d) {
    const per = slotIndossati(d);
    const pieni = SLOT_CORPO.filter(([k]) => per[k].length).length;
    const doppi = SLOT_CORPO.filter(([k]) => per[k].length > 1);
    const riga = 40;
    const alto = 18 + SLOT_CORPO.length * riga;
    // Ritaglio dell'immagine mostrato a sinistra: la figura (x 150-530, y 80-930 dell'immagine) riempie il riquadro;
    // l'elenco degli slot sta più a destra (TESTI), con le linee che lo collegano ai punti sul corpo
    const S = alto / 850, OX = 150, OY = 80, LARGO = Math.round(380 * S), TESTI = LARGO + 170, LARGHEZZA = TESTI + 330;
    const px = (x) => Math.round((x - OX) * S * 10) / 10;
    const py = (y) => Math.round((y - OY) * S * 10) / 10;
    const voci = SLOT_CORPO.map(([k, nome, ix, iy], i) => {
      const x = px(ix), y = py(iy);
      const ly = 18 + i * riga;
      const og = per[k];
      const stato = og.length > 1 ? 'doppio' : og.length ? 'pieno' : 'vuoto';
      const testo = og.length ? og.join(', ') : '—';
      const breve = testo.length > 40 ? `${testo.slice(0, 38)}…` : testo;
      return `<g class="slot-${stato}"><title>${esc(nome)}: ${esc(testo)}</title>
        <polyline points="${x},${y} ${LARGO + 10},${y} ${TESTI - 60},${ly} ${TESTI - 8},${ly}" class="slot-linea"/>
        <circle cx="${x}" cy="${y}" r="5" class="slot-punto"/>
        <text x="${TESTI}" y="${ly - 3}" class="slot-nome">${esc(nome)}${og.length > 1 ? ' ⚠' : ''}</text>
        <text x="${TESTI}" y="${ly + 13}" class="slot-ogg">${esc(breve)}</text></g>`;
    }).join('');
    // Figura: l'immagine della sala con la sagoma luminosa, ritagliata e sfumata verso le scritte
    const sagoma = `<defs>
        <clipPath id="slot-ritaglio"><rect x="0" y="0" width="${LARGO}" height="${alto}" rx="10"/></clipPath>
        <linearGradient id="slot-sfuma" x1="0" x2="1" y1="0" y2="0"><stop offset="0.72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
      </defs>
      <g clip-path="url(#slot-ritaglio)">
        <image href="src/img/sagoma-slot.webp" x="${-OX * S}" y="${-OY * S}" width="${683 * S}" height="${1024 * S}" preserveAspectRatio="none"/>
        <rect x="0" y="0" width="${LARGO}" height="${alto}" fill="url(#slot-sfuma)"/>
      </g>
      <rect x="0.5" y="0.5" width="${LARGO - 1}" height="${alto - 1}" rx="10" class="slot-cornice"/>`;
    return `<div class="slot-box">
        <svg class="slot-schema" viewBox="0 0 ${LARGHEZZA} ${alto}" role="img" aria-label="Oggetti magici indossati per slot del corpo">${sagoma}${voci}</svg>
        <p class="muto pf-aiuto">${pieni} slot su ${SLOT_CORPO.length} occupati · contano gli oggetti nel luogo «Indossato», le armature e gli scudi indossati.
          ${doppi.length ? `<span class="oltre">⚠ Due oggetti nello stesso slot: ${esc(doppi.map(([, nm]) => nm).join(', '))} — di solito funziona solo il primo indossato.</span>` : ''}
          Lo slot si prende dal database del wiki; per gli altri oggetti sceglilo nella riga dell'oggetto.</p>
      </div>`;
  }

  // ---- Archetipi (dati in src/pf1-archetipi.js) ----
  // Archetipi che non sono sul wiki italiano, tradotti da d20pfsrd.com: stesso schema, con la pagina vuota e in fondo
  // { fonte: indirizzo in inglese, testo: [[potere, descrizione]] } da mostrare al posto della pagina del wiki
  const ARCHETIPI_TRADOTTI = {
    Investigatore: [['Interrogatore', [
      ['Ispirazione per il Sotterfugio (Str)', 1, 'Ispirazione', 'm'],
      ['Tuttologo (Str)', 2, 'Conoscenza dei Veleni', 's'],
      ['Ricordo Eidetico (dote bonus)', 5, '', ''],
      ['Doti Limitate', 3, 'Doti da Investigatore', 'm'],
    ], '', {
      fonte: 'https://www.d20pfsrd.com/classes/hybrid-classes/investigator/archetypes/paizo-investigator-archetypes/questioner-investigator-archetype/',
      testo: [
        ['', 'Dilettanti di magia arcana ed esperti di furtività e inganno, gli interrogatori sono investigatori che finiscono spesso in casi per clienti poco raccomandabili o che richiedono un tocco di discrezione in più. (Questioner, Pathfinder Player Companion: Magic Tactics Toolbox.) Nella scheda è senza il potere Incantesimi dell\'originale (incantesimi da bardo al posto dell\'Alchimia): l\'Alchimia resta.'],
        ['Ispirazione per il Sotterfugio (Str)', 'L\'interrogatore può usare l\'ispirazione senza spenderne usi nelle prove di Conoscenze, Linguistica e Furtività, purché abbia addestramento in quell\'abilità. Modifica Ispirazione (Sapienza Magica non è più gratuita).'],
        ['Tuttologo (Str)', 'Dal 2° livello, bonus +1 alle prove di tutte le abilità di Conoscenze in cui ha addestramento. Il bonus sale di 1 al 5° livello e ogni 3 livelli da investigatore successivi, fino a +6 al 17°. Se ha la dote Seguire Tracce Percettivo, lo aggiunge anche alle prove di Percezione per trovare e seguire tracce. Al 5° livello ottiene come dote bonus Ricordo Eidetico, ignorandone i prerequisiti. Sostituisce Conoscenza dei Veleni.'],
        ['Doti Limitate', 'Sceglie le doti da investigatore come al solito, ma non può prendere la dote Scoperte dell\'Alchimista. Modifica le doti da investigatore.'],
        ['Doti consigliate', 'Ispirazione Ampliata, Maestria Ispirante, Seguire Tracce Percettivo, Doti da Ladro e Ispirazione del Sottobosco Criminale.'],
      ],
    }]],
  };
  // Più gli archetipi «di Golarion» (src/pf1-archetipi-golarion.js), che hanno la loro pagina del wiki in fondo
  const ARCHETIPI = (() => {
    const out = { ...(window.PF1_ARCHETIPI || {}) };
    for (const [cl, l] of Object.entries(window.PF1_ARCHETIPI_GOLARION || {}).concat(Object.entries(ARCHETIPI_TRADOTTI))) out[cl] = [...(out[cl] || []), ...l].sort((a, b) => a[0].localeCompare(b[0], 'it'));
    return out;
  })();
  const archetipiClasse = (cl) => ARCHETIPI[nomeClasse(cl.nome)] || [];
  const archetipoDi = (cl, nome) => archetipiClasse(cl).find((a) => a[0] === nome) || null;
  const sceltiClasse = (cl) => (cl.archetipi || []).map((x) => archetipoDi(cl, x)).filter(Boolean);
  // "Addestramento nelle Armi 1 e 2, Padronanza dell'Arma" -> [{ base: 'addestramento nelle armi', nums: [1, 2] }, …]
  function vociPrivilegi(testo) {
    return String(testo || '').split(/,\s*(?=[A-ZÀ-Ý])|\s+e\s+(?=[A-ZÀ-Ý])|;\s*/).map((s) => {
      const nums = (s.match(/\d+/g) || []).map(Number);
      const base = norm(s.replace(/\(.*?\)/g, '').replace(/tutti (?:i|gli) (?:livelli|avanzamenti) (?:di|del|dello|della)/i, '')
        .replace(/\b(?:del|dal|al|ai|livell[oi]|e|°|º)\b/gi, ' ').replace(/[\d°º+.,]/g, ' ')).replace(/\s+/g, ' ').trim();
      return { base, nums, livelli: /\d\s*[°º]\s*livell/i.test(s) ? nums : null };
    }).filter((x) => x.base.length > 2);
  }
  const sovrapposte = (a, b) => a.base === b.base && (!a.nums.length || !b.nums.length || a.nums.some((x) => b.nums.includes(x)));
  // Come sovrapposte, ma «Talento Bonus del 3° livello» toglie solo la riga del 3° livello (L), non tutti i talenti bonus
  const sostituitaA = (voce, x, L) => (x.livelli && !voce.nums.length ? voce.base === x.base && x.livelli.includes(L) : sovrapposte(voce, x));
  // Privilegi toccati (sostituiti o modificati) da un archetipo
  const toccatiDa = (arc) => arc[1].filter((x) => x[2]).flatMap((x) => vociPrivilegi(x[2]));
  // Primo privilegio in comune tra due archetipi: non si possono combinare
  function conflittoArchetipi(a, b) {
    const tb = toccatiDa(b);
    const v = toccatiDa(a).find((x) => tb.some((y) => sovrapposte(x, y)));
    return v ? v.base : '';
  }
  const paginaArchetipi = (classe, nome, pagina) => pagina || `${/\(Monaco Rivisitato\)$/.test(nome) ? 'Monaco_Rivisitato' : classe.replace(/ /g, '_')}/Archetipi`;
  // Testo di un archetipo: la sezione col suo titolo nella pagina degli archetipi della classe
  // (negli archetipi «di Golarion» il titolo dell'archetipo è un h3 dentro la sezione Archetipi)
  const estraiArchetipo = (nome, livello = 'H2') => (doc) => {
    const chiave = norm(nome.replace(/\s*\(Monaco Rivisitato\)$/, ''));
    const c = doc.querySelector('#mw-content-text .mw-parser-output') || doc.querySelector('#mw-content-text');
    const titolo = (el) => norm((el.querySelector('.mw-headline')?.textContent || el.textContent).replace(/\[modifica.*$/i, ''));
    const out = [];
    let dentro = false;
    for (const el of [...(c?.children || [])]) {
      if (el.tagName === livello || (livello === 'H3' && el.tagName === 'H2')) { if (dentro) break; dentro = el.tagName === livello && titolo(el) === chiave; continue; }
      if (!dentro || el.tagName === 'TABLE' || el.classList.contains('golarion-box')) continue;
      el.querySelectorAll('br').forEach((b) => b.replaceWith('\n\n'));
      const t = el.textContent.replace(/\[modifica[^\]]*\]/gi, '').replace(/[ \t\r]+/g, ' ').trim();
      if (t) out.push(el.tagName === 'H3' ? `— ${t} —` : t);
    }
    return out.join('\n\n');
  };

  // ---- Privilegi di classe dalle tabelle di progressione (più gli archetipi) ----
  const colonnaPrivilegi = (t) => Math.max(0, t.colonne.findIndex((c) => /Privileg|Speciale/i.test(c)));
  // «1° Nemico Prescelto», «2° Bersaglio Studiato»: il numero d'ordine davanti si toglie (prima la voce veniva scartata
  // insieme ai valori numerici delle colonne, come «+1»)
  const pezziPrivilegi = (cella) => String(cella || '').split(/,\s*(?![^(]*\))/).map((x) => x.trim().replace(/^\d+\s*[°º]\s*(?=\p{L})/u, '')).filter((x) => x && !/^[+\-−]?\d/.test(x) && x !== '—');
  // Privilegi posseduti ora: per ogni privilegio si tiene la voce del livello più alto raggiunto
  function privilegiAutomatici(d) {
    const P = window.PF1_PROGRESSIONE || {};
    const out = [];
    for (const cl of d.classi) {
      const k = nomeClasse(cl.nome);
      const t = P[k];
      const liv = Math.min(20, n(cl.livello));
      const scelti = sceltiClasse(cl);
      const via = scelti.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
      const visti = new Map();
      if (t) {
        const j = 4 + colonnaPrivilegi(t);
        t.righe.slice(0, liv).forEach((r, i) => {
          for (const f of pezziPrivilegi(r[j])) {
            const voce = vociPrivilegi(f)[0];
            const chiave = voce ? voce.base : norm(f);
            const prima = visti.get(chiave); // un privilegio che si ripete (Talento Bonus) resta se almeno un livello non è sostituito
            visti.set(chiave, { nome: f, classe: k, livello: i + 1, fonte: 'classe', sostituito: !!voce && via.some((x) => sostituitaA(voce, x, i + 1)) && (!prima || prima.sostituito) });
          }
        });
      }
      for (const a of scelti) for (const [nome, L] of a[1]) if (!L || L <= liv) visti.set('arc:' + norm(nome), { nome, classe: k, livello: L, fonte: a[0], sostituito: false });
      out.push(...visti.values());
    }
    return out;
  }
  // Nomi di tutti i privilegi noti (tutte le classi e gli archetipi): servono a dire "manca" invece di "da verificare"
  let tuttiPrivilegi = null;
  function privilegioNoto(x) {
    if (!tuttiPrivilegi) {
      tuttiPrivilegi = new Set();
      for (const t of Object.values(window.PF1_PROGRESSIONE || {})) {
        const j = 4 + colonnaPrivilegi(t);
        for (const r of t.righe) for (const f of pezziPrivilegi(r[j])) tuttiPrivilegi.add(vociPrivilegi(f)[0]?.base || norm(f));
      }
    }
    return tuttiPrivilegi.has(x);
  }
  const conParola = (testo, x) => new RegExp(`(^|[\\s(])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[\\s),])`).test(testo);
  // true se il personaggio ha il privilegio, false se è un privilegio noto che non ha, null se non si sa
  function haPrivilegio(nome, d) {
    const x = norm(String(nome).replace(/\s*\((?:Str|Sop|Mag|Ex|Su|Sp)\)\s*/gi, ' ')).replace(/\s+/g, ' ').trim();
    if (!x) return null;
    if (d.capacita.some((c) => conParola(norm(c.nome), x))) return true;
    if (privilegiAutomatici(d).some((p) => !p.sostituito && conParola(norm(p.nome), x))) return true;
    const base = vociPrivilegi(nome)[0]?.base || x;
    return privilegioNoto(base) ? false : null;
  }

  // ---- Talenti (dati in src/pf1-talenti-dati.js, lettura dei prerequisiti in src/pf1-talenti.js) ----
  const TALENTI = window.PF1_TALENTI || { voci: [], requisiti: () => [], tipi: [], manuali: [], talento: () => null, norm };
  const CLASSI_ARCANE = new Set(['Mago', 'Stregone', 'Arcanista', 'Bardo', 'Scaldo', 'Magus', 'Fattucchiere', 'Convocatore', 'Iracondo di Stirpe']);
  const CLASSI_DIVINE = new Set(['Cavaliere Benedetto di Aroden', 'Chierico', 'Oracolo', 'Druido', 'Ranger', 'Paladino', 'Antipaladino', 'Inquisitore', 'Sacerdote Guerriero', 'Cacciatore', 'Sciamano']);
  // Nome del talento senza la scelta tra parentesi: "Arma Focalizzata (spada lunga)" -> "arma focalizzata"
  // (anche con una parentesi dentro la scelta: "Abilità Focalizzata (Conoscenze (arcane))" -> "abilita focalizzata")
  const baseTalento = (s) => norm(String(s).replace(/\s*\((?!mitico\))[^()]*(?:\([^()]*\))?[^()]*\)\s*$/i, ''));
  // Allineamento del personaggio dal campo di testo (anche sigle come LB, CN, N)
  function allineamentoDi(p) {
    const a = norm(p.campi?.Allineamento || '');
    if (!a) return null;
    const sigle = { lb: 'legale buono', nb: 'neutrale buono', cb: 'caotico buono', ln: 'legale neutrale', n: 'neutrale', cn: 'caotico neutrale', lm: 'legale malvagio', nm: 'neutrale malvagio', cm: 'caotico malvagio' };
    const t = sigle[a.replace(/[^a-z]/g, '')] || a;
    return {
      lc: /legale/.test(t) ? 'legale' : /caotico/.test(t) ? 'caotico' : 'neutrale',
      bm: /buono/.test(t) ? 'buono' : /malvagio/.test(t) ? 'malvagio' : 'neutrale',
    };
  }
  // Competenze nelle armi, armature e scudi date dalle classi (Manuale di Gioco e manuali successivi):
  // s armi semplici, g armi da guerra, L/M/P armature leggere/medie/pesanti, S scudi (non torre), T scudi torre.
  // Le classi che non sono qui (classi di prestigio, alcune classi occulte) lasciano il requisito da verificare a mano
  const COMPETENZE_CLASSE = {
    Barbaro: 'sgLMS', Bardo: 'sLS', Chierico: 'sLMS', Druido: 'LMS', Guerriero: 'sgLMPST', Ladro: 'sL', Mago: '', Monaco: '', Paladino: 'sgLMPS',
    Ranger: 'sgLMS', Stregone: 's', Alchimista: 'sL', Cavaliere: 'sgLMPS', Convocatore: 'sL', Fattucchiere: '', Inquisitore: 'sLMS', Magus: 'sgL',
    Oracolo: 'sLMS', Pistolero: 'sgL', Antipaladino: 'sgLMPS', Ninja: 'sL', Samurai: 'sgLMPS', Arcanista: 's', Cacciatore: 'sgLMS', Intrepido: 'sgL',
    Investigatore: 'sL', 'Iracondo di Stirpe': 'sgLMS', Predatore: 'sgLMS', 'Sacerdote Guerriero': 'sgLMPS', Scaldo: 'sgLMS', Sciamano: 'sLM', Cineta: 'sL', Parapsichico: 's',
  };
  // Competenze che un archetipo mette al posto di quelle della classe (le armi singole elencate dall'archetipo restano da verificare a mano)
  const COMPETENZE_ARCHETIPO = {
    Cacciatore: { 'Corridore dei Tetti': 'sgL' },
    'Sacerdote Guerriero': { 'Zelota della Mantide': 'sgL', 'Capo del Culto': 'sLS', 'Pugno Consacrato': '' },
  };
  const TALENTI_COMPETENZA = {
    'competenza nelle armi semplici': 's', 'competenza nelle armi da guerra': 'g', 'competenza nelle armature leggere': 'L',
    'competenza nelle armature medie': 'M', 'competenza nelle armature pesanti': 'P', 'competenza negli scudi': 'S', 'competenza negli scudi torre': 'T',
  };
  // Competenza data dalle classi: true se una classe la dà, false se nessuna (e tutte le classi sono note), null se non si sa
  function competenzaDaClasse(d, lettera) {
    const classi = d.classi.filter((cl) => n(cl.livello) > 0).map((cl) => nomeClasse(cl.nome) || cl.nome);
    // Archetipi che cambiano le competenze (es. Corridore dei Tetti: niente armature medie né scudi)
    const comp = (cl) => {
      const k = nomeClasse(cl.nome) || cl.nome;
      const a = Object.entries(COMPETENZE_ARCHETIPO[k] || {}).find(([x]) => (cl.archetipi || []).includes(x));
      return a ? a[1] : COMPETENZE_CLASSE[k] || '';
    };
    if (d.classi.filter((cl) => n(cl.livello) > 0).some((cl) => comp(cl).includes(lettera))) return true;
    return classi.length && classi.every((k) => k in COMPETENZE_CLASSE) ? false : null;
  }
  // Un singolo requisito: true soddisfatto, false mancante, null da verificare a mano
  function verificaAtomo(a, p, d, c) {
    switch (a.k) {
      case 'car': return (c.punteggio[a.c] ?? 10) >= a.v;
      case 'bab': return c.bab >= a.v;
      case 'liv': return c.liv >= a.v;
      case 'mitico': return n(d.mitico.grado) >= a.v;
      case 'li': return c.incantatori.some((x) => x.cl >= a.v);
      case 'classe': { const k = nomeClasse(a.nome); return k ? livelloAccesso(d, k) >= a.v : null; } // con il Maestro del Sapere Mod per il Mago
      // La razza del personaggio, oppure una a cui corrisponde (es. gli Umani Azlanti contano come Umani)
      case 'razza': return d.razza.nome ? d.razza.nome === a.nome || (razzaDi(d)?.contaCome || []).includes(a.nome) : null;
      case 'gradi': {
        const nomi = Object.keys(d.abil);
        const k = nomi.find((x) => norm(x) === norm(a.abil)) || nomi.find((x) => norm(a.abil).startsWith(norm(x.replace(/\s*\(.*$/, '')) + ' ('));
        if (k) return n(d.abil[k]?.gradi) >= a.v;
        if (!/\(|,/.test(a.abil)) return false;
        // Abilità con specializzazione (es. Conoscenze (arcane)): se nessuna variante ha abbastanza gradi, manca di sicuro
        const base = norm(a.abil.replace(/\s*\(.*$/, ''));
        return nomi.some((x) => norm(x.replace(/\s*\(.*$/, '')) === base && n(d.abil[x]?.gradi) >= a.v) ? null : false;
      }
      case 'tal': {
        const base = norm(a.nome);
        const presi = d.capacita.filter((x) => baseTalento(x.nome) === base || norm(x.nome) === base);
        // Competenze nelle armi, armature e scudi: le dà anche la classe (es. il guerriero è competente negli scudi)
        if (!presi.length && TALENTI_COMPETENZA[base]) return competenzaDaClasse(d, TALENTI_COMPETENZA[base]);
        if (!presi.length) return false;
        if (!a.param || /scelt|selezionat|qualsiasi|stess|propri/i.test(a.param)) return true;
        return presi.some((x) => norm(x.nome).includes(norm(a.param))) ? true : null;
      }
      case 'inc': {
        const ok = d.incantatori.filter((inc) => {
          const k = nomeClasse(inc.classe);
          if (a.tipo === 'arcani' && !CLASSI_ARCANE.has(k)) return false;
          if (a.tipo === 'divini' && !CLASSI_DIVINE.has(k)) return false;
          const ci = c.incantatori.find((x) => x.id === inc.id);
          return (ci?.livelli || []).some((l) => l.base !== '' && l.L >= (a.L || 0));
        });
        return ok.length > 0;
      }
      case 'priv': return haPrivilegio(a.nome, d);
      case 'testo': {
        // Un requisito non letto che è il nome di un privilegio di classe noto (es. "Ira") si controlla come privilegio
        const base = vociPrivilegi(a.testo)[0]?.base;
        return base && privilegioNoto(base) ? haPrivilegio(a.testo, d) : null;
      }
      case 'tratto': {
        const r = razzaDi(d);
        if (!r) return null;
        const via = sostituitiDa(d);
        const tratti = [...r.tratti.filter((t) => !via.has(chiaveTratto(t))), ...alternativiScelti(d).map((x) => x.nome)].map(chiaveTratto);
        return tratti.some((t) => t === chiaveTratto(a.nome) || t.startsWith(chiaveTratto(a.nome))) ? true : false;
      }
      case 'allin': {
        const al = allineamentoDi(p);
        if (!al) return null;
        const t = a.testo;
        const parole = ['buono', 'malvagio', 'legale', 'caotico'];
        const ha = (w) => (w === 'buono' || w === 'malvagio' ? al.bm === w : al.lc === w);
        const neg = t.match(/^(?:qualsiasi )?non (buono|malvagio|legale|caotico)$/);
        if (neg) return !ha(neg[1]);
        const w = parole.find((x) => t === x || t === 'qualsiasi ' + x);
        if (w) return ha(w);
        if (t === 'neutrale' || t === 'qualsiasi neutrale') return al.lc === 'neutrale' || al.bm === 'neutrale';
        return null;
      }
      case 'taglia': {
        const ordine = TAGLIE.map((x) => norm(x[0]));
        const io = ordine.indexOf(norm(d.taglia || 'Media'));
        const serve = ordine.indexOf(a.taglia);
        if (io < 0 || serve < 0) return null;
        return a.verso === 'superiore' ? io >= serve : a.verso === 'inferiore' ? io <= serve : io === serve;
      }
      default: return null;
    }
  }
  // Stato dei prerequisiti di un talento: 'ok', 'forse' (qualcosa da verificare a mano), 'no' (manca qualcosa)
  function statoTalento(t, p, d, c0) {
    // Astuzia dell'Attaccabrighe: per i talenti di combattimento l'Intelligenza conta almeno 13
    const astuzia = livelloClasse(d, 'Attaccabrighe') && (t.tipi || []).some((x) => /combattimento/i.test(x)) && (c0.punteggio?.INT ?? 10) < 13;
    // Accuratezza dell'Intrepido: per i talenti di combattimento il Carisma vale al posto dell'Intelligenza
    const carInt = livelloClasse(d, 'Intrepido') && (t.tipi || []).some((x) => /combattimento/i.test(x)) && (c0.punteggio?.CAR ?? 10) > (c0.punteggio?.INT ?? 10);
    const c = astuzia || carInt ? { ...c0, punteggio: { ...c0.punteggio, INT: Math.max(astuzia ? 13 : 0, carInt ? c0.punteggio.CAR : 0, c0.punteggio?.INT ?? 10) } } : c0;
    const req = TALENTI.requisiti(t).map((r) => {
      const esiti = r.alt.map((a) => verificaAtomo(a, p, d, c));
      return { testo: r.testo, esito: esiti.includes(true) ? true : esiti.every((e) => e === false) ? false : null };
    });
    return { req, stato: req.some((r) => r.esito === false) ? 'no' : req.some((r) => r.esito === null) ? 'forse' : 'ok' };
  }

  // ---- Elenco degli incantesimi (dati in src/pf1-incantesimi.js) ----
  const INC_DATI = window.PF1_INCANTESIMI_DATI || { liste: {}, voci: [] };
  const INCANTESIMI = new Map(); // nome normalizzato -> { nome, scuola, base, pagina, livelli: { codice lista: livello } }
  // Più gli incantesimi delle liste «di Golarion» che mancavano nel catalogo (src/pf1-incantesimi-extra.js)
  for (const [nome, scuola, pagina, livelli] of [...INC_DATI.voci, ...(window.PF1_INCANTESIMI_EXTRA || [])]) {
    const l = {};
    for (const x of livelli.split(' ')) { const m = x.match(/^([A-Za-z]+)(\d)$/); if (m) l[m[1]] = Number(m[2]); }
    INCANTESIMI.set(norm(nome), { nome, scuola, base: scuola.split(/[ ([]/)[0], pagina: pagina || `Incantesimi/${nome}`, livelli: l });
  }
  // Formule Alchemiche di Alchimista e Investigatore (src/pf1-formule.js): lista «Al» con il livello della formula,
  // più le formule che esistono solo per loro (misture per bombe, Formula Universale…)
  const FORMULE = window.PF1_FORMULE || { livelli: {}, nuove: [] };
  INC_DATI.liste.Al = 'Alchimista/Investigatore';
  for (const [nome, scuola, pagina] of FORMULE.nuove) {
    if (!INCANTESIMI.has(norm(nome))) INCANTESIMI.set(norm(nome), { nome, scuola, base: scuola.split(/[ ([]/)[0], pagina: pagina || `Incantesimi/${nome}`, livelli: {} });
  }
  for (const [nome, L] of Object.entries(FORMULE.livelli)) { const v = INCANTESIMI.get(norm(nome)); if (v) v.livelli.Al = L; }
  // Classe -> codice della lista di incantesimi che usa
  const LISTA_CLASSE = {
    Mago: 'M', Stregone: 'M', Arcanista: 'M', Bardo: 'B', Scaldo: 'B', Cacciatore: 'Cc', Chierico: 'C', Oracolo: 'C',
    'Sacerdote Guerriero': 'C', Convocatore: 'Cv', Druido: 'D', Fattucchiere: 'F', Inquisitore: 'I', 'Iracondo di Stirpe': 'Is',
    Magus: 'Mg', Medium: 'Md', Mesmerista: 'Ms', Occultista: 'O', Paladino: 'P', Parapsichico: 'Ps', Ranger: 'R',
    Sciamano: 'Sc', Spiritista: 'Sp', Antipaladino: 'A', 'Cavaliere Benedetto di Aroden': 'C', Alchimista: 'Al', Investigatore: 'Al',
  };
  // Lista usata da una classe da incantatore (il Convocatore rivisitato ha una lista sua)
  const listaDi = (inc) => {
    const k = nomeClasse(inc.classe);
    return k === 'Convocatore' && inc.rivisitato ? 'Cr' : LISTA_CLASSE[k] || '';
  };
  const incantesimoDi = (nome) => INCANTESIMI.get(norm(String(nome || '').trim())) || null;
  // Livelli di incantesimo a cui il personaggio accede ora: quelli con incantesimi al giorno nella tabella.
  // Con gli slot inseriti a mano valgono i livelli compilati; se non ce n'è nessuno, tutta la lista.
  const livelliAccessibili = (inc, ci) => {
    const aperti = (ci?.livelli || []).filter((l) => l.base !== '').map((l) => l.L);
    if (ci?.auto || aperti.length) return new Set(aperti);
    return new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  };
  // Incantesimi della lista della classe, solo dei livelli accessibili
  const elencoClasse = (inc, ci) => {
    const c = listaDi(inc);
    if (!c) return [];
    const ok = livelliAccessibili(inc, ci);
    return [...INCANTESIMI.values()].filter((v) => v.livelli[c] !== undefined && ok.has(v.livelli[c]));
  };
  const SCUOLE_INC = ['Abiurazione', 'Ammaliamento', 'Divinazione', 'Evocazione', 'Illusione', 'Invocazione', 'Necromanzia', 'Trasmutazione', 'Universale'];
  // Indirizzo della pagina accettato dal processo principale (spazi -> _, caratteri insoliti codificati)
  const paginaWiki = (p) => p.replace(/ /g, '_').replace(/[^\w%'’().,\-À-ÿ/]/g, (ch) => encodeURIComponent(ch));
  const livelliTesto = (v) => Object.entries(v.livelli).map(([c, L]) => `${INC_DATI.liste[c] || c} ${L}`).join(', ');
  // Aggiunge un incantesimo all'elenco di una classe; per il mago segna da solo quelli delle scuole opposte
  const aggiungiIncantesimo = (p, inc, nome, livello) => {
    const d = dati(p);
    const v = incantesimoDi(nome);
    const opposta = nomeClasse(inc.classe) === 'Mago' && !!v && (d.mago?.opposte || []).includes(v.base);
    inc.incantesimi = inc.incantesimi || [];
    inc.incantesimi.push({ id: uid(), nome, livello, preparati: inc.tipo === 'preparati' ? 1 : '', lanciati: 0, note: '', ...(opposta ? { opposta: true } : {}) });
  };
  // Limite di preparazione: per ogni livello non più incantesimi di quelli al giorno (tabella della classe + caratteristica
  // + 1 di scuola o di dominio). Lo slot di scuola è solo per incantesimi della scuola, quello di dominio solo per quelli di
  // dominio; un incantesimo di una scuola opposta occupa due slot. Restituisce il motivo del rifiuto, o '' se si può.
  function motivoNoPrep(p, inc, L, nome, dominio = false) {
    if (inc.tipo !== 'preparati' || ibrido(inc)) return '';
    const d = dati(p);
    const l = calcola(p, ctx.regDi(p)).incantatori.find((x) => x.id === inc.id)?.livelli[L];
    if (!l || l.base === '' || l.base == null) return `nessun incantesimo di ${L}° livello al giorno`;
    if (l.troppoAlto) return `serve ${inc.car} ${10 + L} per gli incantesimi di ${L}° livello`;
    const v = incantesimoDi(nome);
    const opposta = nomeClasse(inc.classe) === 'Mago' && !!v && (d.mago?.opposte || []).includes(v.base);
    const pesa = (x) => n(x.preparati) * (x.opposta ? 2 : 1);
    const delLivello = (inc.incantesimi || []).filter((x) => n(x.livello) === L && !x.talentoId && !x.stirpe && !x.alleato);
    if (dominio) {
      const usati = delLivello.filter((x) => x.note === 'dominio').reduce((a, x) => a + pesa(x), 0);
      return usati + 1 > l.dominio ? `lo slot di dominio di ${L}° livello è già occupato` : '';
    }
    const altri = delLivello.filter((x) => x.note !== 'dominio');
    const usati = altri.reduce((a, x) => a + pesa(x), 0);
    const posti = l.tot - l.dominio;
    const nuovo = opposta ? 2 : 1;
    if (usati + nuovo > posti) return `${L}° livello: già ${usati} preparati su ${posti}${opposta ? ' (una scuola opposta occupa due slot)' : ''}`;
    if (l.scuola) {
      const scuola = d.mago?.scuola;
      const fuori = altri.filter((x) => incantesimoDi(x.nome)?.base !== scuola).reduce((a, x) => a + pesa(x), 0);
      if (v?.base !== scuola && fuori + nuovo > posti - l.scuola) return `${L}° livello: l'ultimo slot è per un incantesimo di ${scuola} (scuola dello specialista)`;
    }
    return '';
  }
  // Testo dell'incantesimo: dal titolo fino alla riga di separazione (senza il menù e le tabelle)
  const estraiIncantesimo = (doc) => {
    const c = doc.querySelector('#mw-content-text .mw-parser-output') || doc.querySelector('#mw-content-text');
    const out = [];
    let dentro = false;
    for (const el of [...(c?.children || [])]) {
      if (!dentro) { if (/^H[12]$/.test(el.tagName)) dentro = true; continue; }
      if (el.tagName === 'HR') break;
      if (el.tagName === 'TABLE' || el.classList.contains('golarion-box')) continue;
      el.querySelectorAll('br').forEach((b) => b.replaceWith('\n\n'));
      const t = el.textContent.replace(/[ \t\r]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
      if (t) out.push(t);
    }
    return out.join('\n\n');
  };

  // ---- Tabelle degli incantesimi (dati in src/pf1-tabelle.js) ----
  const TABELLE_BASE = window.PF1_TABELLE || { classi: {}, alGiorno: () => '', conosciuti: () => '', bonus: (mod, L) => (L > 0 && mod >= L ? 1 + Math.floor((mod - L) / 4) : 0) };
  const TABELLE = TABELLE_BASE;
  // Cavaliere Benedetto di Aroden (classe del master): gli incantesimi al giorno del chierico con uno in meno per livello;
  // dove arriva a 0 lancia solo con gli incantesimi bonus di Saggezza e con lo slot di dominio
  if (TABELLE.classi.Chierico && !TABELLE.classi['Cavaliere Benedetto di Aroden']) {
    const ch = TABELLE.classi.Chierico;
    TABELLE.classi['Cavaliere Benedetto di Aroden'] = {
      // (le orazioni, livello 0, restano come quelle del chierico: si lanciano a volontà)
      g: [ch.g[0], ch.g[1].map((riga) => riga.split('/').map((v, j) => (v === '-' || ch.g[0][j] === 0 ? v : String(Math.max(0, Number(v) - 1)))).join('/'))],
      k: null,
    };
  }
  // Classi il cui livello incantatore è il livello di classe − 3
  const CL_MENO_3 = new Set(['Paladino', 'Ranger', 'Antipaladino', 'Iracondo di Stirpe']);
  // Classi che preparano da un libro (wiki: libro degli incantesimi, formulario, famiglio): [nome, cosa contiene]
  const LIBRI = {
    Mago: ['Libro degli incantesimi', 'incantesimi'], Magus: ['Libro degli incantesimi', 'incantesimi'], Arcanista: ['Libro degli incantesimi', 'incantesimi'],
    Alchimista: ['Formulario', 'formule'], Investigatore: ['Formulario', 'formule'], Fattucchiere: ['Famiglio', 'incantesimi custoditi'],
  };
  // Arcanista: prepara dal libro un numero limitato di incantesimi, che non si consumano: si lancia spendendo slot del livello
  const ibrido = (inc) => inc.tipo === 'preparati' && nomeClasse(inc.classe) === 'Arcanista';
  const libroDi = (inc) => (inc.tipo === 'preparati' ? LIBRI[nomeClasse(inc.classe)] || null : null);
  // Lettura del Magico si prepara a memoria anche senza averla nel libro (wiki, Mago)
  const nelLibro = (inc, nome) => norm(nome) === 'lettura del magico' || (inc.libro || []).some((s) => norm(s.nome) === norm(nome));

  // ---- Divinità e domini (dati in src/pf1-fede.js) ----
  const FEDE = window.PF1_FEDE || { divinita: {}, domini: {}, armi: {}, wiki: '' };
  // Druido, Scaldo, Sciamano: forme, domini del druido, canti, fatture e spiriti (src/pf1-natura.js)
  const NATURA = window.PF1_NATURA || { FORME: {}, SENSI: {}, DOMINI: {}, DOMINI_FAMIGLIO: [], DOMINI_INCANALA: {}, CANTI: [], IRA_VIETATI: [], FATTURE: [], SPIRITI: {} };
  Object.assign(FEDE.domini, NATURA.DOMINI);
  // Domini dei druidi (legame con la natura)
  const DOMINI_NATURA = ['Acqua', 'Animale', 'Aria', 'Fuoco', 'Terra', 'Tempo Atmosferico', 'Vegetale'];
  // Classi che scelgono domini o benedizioni: quanti, con incantesimi di dominio o no
  const CLASSI_DOMINI = {
    Chierico: { n: 2, tipo: 'dominio', incantesimi: true },
    Druido: { n: 1, tipo: 'dominio', incantesimi: true, natura: true },
    Inquisitore: { n: 1, tipo: 'dominio', incantesimi: false },
    'Sacerdote Guerriero': { n: 2, tipo: 'benedizione', incantesimi: false },
    // Classe del master: domini fissi con il loro sottodominio
    'Cavaliere Benedetto di Aroden': { n: 2, tipo: 'dominio', incantesimi: true, fissi: [['Legge', 'Lealtà'], ['Protezione', 'Purezza']] },
  };
  // Inquisizioni (wiki «Inquisitore/Inquisizioni»): l'inquisitore ne può scegliere una al posto del dominio.
  // Nessun incantesimo di dominio; CD 10 + ½ livello da inquisitore + mod. SAG. Poteri: [nome, tipo, livello, riassunto]
  const INQUISIZIONI = {
    Ammazzaincantesimi: { divinita: 'qualsiasi, con l\'approvazione del master', poteri: [['Dirompente', 'talento bonus', 1, 'anche senza i prerequisiti'], ['Trionfo sugli incantatori', 'Str', 1, 'sconfitto un nemico: +2 sacro o profano alla CA per 1 min/livello; colpendo un incantatore arcano o chi usa capacità magiche si può terminare il bonus per renderlo barcollante (TS ogni turno)']] },
    Collera: { divinita: 'Gorum, Rovagug', poteri: [['Replica Riprovevole', 'Str', 1, '1/giorno, azione immediata: colpito in mischia, si attacca subito chi ha colpito'], ['Collera Divina', 'Str', 6, 'ira come un barbaro di livello da inquisitore −3 (si somma ai livelli da barbaro), senza poteri d\'ira']] },
    Conversione: { divinita: 'qualsiasi', poteri: [['Fascino della Saggezza', 'Str', 1, 'SAG al posto del CAR per Diplomazia, Intimidire e Raggirare'], ['Parola Influente', 'Mag', 8, '1/giorno: Dominare Persone per 1 minuto su una creatura che sente (Volontà nega)']] },
    Crimine: { divinita: 'Calistria, Norgorber', poteri: [['Mente Criminale', 'Mag', 1, 'al tocco, come Crimine di Opportunità; chi cede all\'impulso ne è immune per 24 ore'], ['Anima da Ladro', 'Str', 8, 'Rubare Migliorato, Rubare Superiore e Rubare Rapido come talenti bonus']] },
    Eresia: { divinita: 'qualsiasi tranne Irori', poteri: [['Giusta Infiltrazione', 'Str', 1, 'SAG al posto del CAR per Intimidire e Raggirare'], ['Infiltrazione Benedetta', 'Str', 4, 'Diplomazia, Furtività o Raggirare: si tira due volte e si tiene il migliore, mod. SAG volte al giorno'], ['Parola di Anatema', 'Mag', 8, '1/giorno: come Scagliare Maledizione per 1 minuto, −4 a tutto (Volontà nega)']] },
    Fato: { divinita: 'Nethys, Norgorber, Pharasma', poteri: [['Presagio', 'Mag', 1, '1/giorno come capacità magica'], ['Agente del Fato', 'Sop', 8, 'dopo Presagio, un beneficio fino alla fine del prossimo combattimento secondo il responso']] },
    Fervore: { divinita: 'Calistria, Cayden Cailean, Gozreh, Shelyn', poteri: [['Fuoco della Fede', 'Mag', 1, 'contatto a distanza entro 9 m: 1d6 fuoco + ½ livello, colpisce solo chi ha un allineamento diverso'], ['Azione Fervente', 'Str', 8, '1/giorno, azione veloce: un attacco, un movimento o un incantesimo rapido di livello inferiore al massimo']] },
    Giustizia: { divinita: 'Iomedae, Pharasma', poteri: [['Forza della Giustizia', 'Sop', 1, 'azione immediata: +4 a confermare un critico per sé o alleati entro 3 m, bonus SAG volte al giorno'], ['Catene della Giustizia', 'Sop', 6, '1/giorno: lega un nemico entro 18 m, i danni subiti si dividono (Volontà nega)']] },
    Illuminazione: { divinita: 'Desna, Erastil, Irori, Sarenrae', poteri: [['Tocco Illuminante', 'Mag', 1, 'al tocco: +½ livello a un TS o a una prova di Conoscenze, Intuizione o Percezione'], ['Aura di Illuminazione', 'Sop', 4, 'luce in 9 m, alleati +2 cognitivo alle prove di abilità, round al giorno pari al livello']] },
    Imprigionamento: { divinita: 'Abadar, Asmodeus, Torag', poteri: [['Colpo Imprigionante', 'Sop', 1, 'confermato un critico, il bersaglio è intralciato 1d4 round (Tempra nega)'], ['Prigione Divina', 'Mag', 8, '1/giorno dopo un colpo in mischia: Blocca Mostri (Volontà nega)']] },
    Oblio: { divinita: 'Desna, Lamashtu, Pharasma, Zon-Kuthon', poteri: [['Ancora Vitale', 'Sop', 1, 'aura di 3 m: chi è morente aggiunge il bonus SAG alle prove per stabilizzarsi'], ['Sguardo dell\'Oblio', 'Mag', 8, 'Regressione Mentale con lo sguardo per 1d4 round (Volontà nega), 1/giorno +1 ogni 4 livelli dopo l\'8°']] },
    Ordine: { divinita: 'Abadar, Iomedae, Sarenrae', poteri: [['Manto Contro il Caos', 'Mag', 1, 'Protezione dal Caos, minuti al giorno pari al livello'], ['Ordine di Comando', 'Mag', 8, 'Comando Superiore su un solo bersaglio, 3 + bonus SAG volte al giorno']] },
    Persistenza: { divinita: 'Asmodeus, Iomedae, Urgathoa', poteri: [['Inseguire', 'talento bonus', 1, ''], ['Passo Inesorabile', 'Str', 1, 'azione veloce: +3 m di velocità (potenziamento), 3 + bonus SAG round al giorno'], ['Forza Interiore', 'Sop', 6, '1/giorno, azione veloce: cura 1d6 ogni 2 livelli e toglie una condizione (abbagliato, accecato, assordato, barcollante, confuso, infermo, scosso, spaventato)']] },
    'Polvere Nera': { divinita: 'qualsiasi, con l\'approvazione del master', poteri: [['Armaiolo e Competenza nelle Armi Esotiche (armi da fuoco)', 'talenti bonus', 1, ''], ['Colpo contro gli incantatori', 'Str', 1, 'colpendo con un\'arma da fuoco un incantatore arcano o chi usa capacità magiche: −4 alla Concentrazione per 1 round (Tempra nega)']] },
    Segreti: { divinita: 'Calistria, Norgorber', poteri: [['Individuazione dei Segreti', 'Sop', 1, 'lanciando Individuazione delle Ansie, dei Desideri o dei Pensieri si può avere l\'effetto di uno degli altri due'], ['Libro Chiuso', 'Mag', 8, 'sempre sotto Anti-individuazione']] },
    Tattiche: { divinita: 'Gorum, Irori, Torag', poteri: [['Guida dell\'Inquisitore', 'Sop', 1, 'rinunciando a tutte le azioni del round, un alleato entro 9 m ha Velocità per 1 round'], ['Concedere Iniziativa', 'Str', 8, 'l\'inquisitore e gli alleati entro 9 m aggiungono il bonus SAG all\'iniziativa']] },
    Tortura: { divinita: 'Asmodeus, Calistria, Norgorber, Zon-Kuthon', poteri: [['Presenza del Torturatore', 'Str', 1, '+2 a Intimidire, si somma a Sguardo Austero'], ['Tocco del Torturatore', 'Mag', 1, 'Tocco di Affaticamento, 3 + mod. SAG round al giorno'], ['Critico Preciso', 'Str', 8, 'spendendo un uso del Tocco: +4 a confermare un critico']] },
    Valore: { divinita: 'Cayden Cailean, Erastil, Iomedae, Sarenrae', poteri: [['Tocco di Fermezza', 'Mag', 1, 'Rimuovi Paura su una creatura, 3 + mod. SAG volte al giorno'], ['Temerarietà', 'Sop', 8, 'immune alla paura']] },
    Vendetta: { divinita: 'Calistria, Lamashtu, Norgorber, Rovagug, Urgathoa', poteri: [['Castigo Divino', 'Mag', 1, 'una disgrazia colpisce una creatura entro 9 m: 1d6 + 1 ogni 2 livelli'], ['Vendetta Finale', 'Sop', 8, '1/giorno: un attacco in mischia contro chi sta per portarlo sotto 0 PF']] },
    'Verità': { divinita: 'Iomedae, Pharasma, Sarenrae', poteri: [['Vero Corso della Giustizia', 'Mag', 1, 'al tocco: bonus cognitivo pari a ½ livello a una prova, un attacco o un TS entro il prossimo turno'], ['Stretta dell\'Onestà', 'Sop', 8, 'chi è in lotta o immobilizzato è in una Zona di Verità (Volontà nega), round al giorno pari al livello']] },
    Zelo: { divinita: 'Erastil, Nethys', poteri: [['Impulso di Zelo', 'Mag', 1, '1/giorno, sceso a 0 PF o meno: cura livello + mod. SAG'], ['Flagello del Nemico', 'Str', 8, 'una religione rivale conta come nemico prescelto (+2, poi di più dal 13°)']] },
  };
  // Tabella del wiki: inquisizioni concesse dalle divinità principali di Golarion
  const INQ_DIVINITA = {
    Erastil: 'Ammazzaincantesimi,Conversione,Eresia,Illuminazione,Polvere Nera,Valore,Zelo', Iomedae: 'Ammazzaincantesimi,Conversione,Eresia,Giustizia,Ordine,Persistenza,Polvere Nera,Verità,Valore',
    Torag: 'Ammazzaincantesimi,Conversione,Eresia,Imprigionamento,Polvere Nera,Tattiche', Sarenrae: 'Ammazzaincantesimi,Conversione,Eresia,Illuminazione,Ordine,Polvere Nera,Verità,Valore',
    Shelyn: 'Ammazzaincantesimi,Conversione,Fervore,Eresia,Polvere Nera', 'Cayden Cailean': 'Ammazzaincantesimi,Conversione,Fervore,Polvere Nera,Valore',
    Desna: 'Ammazzaincantesimi,Conversione,Eresia,Illuminazione,Oblio,Polvere Nera', Abadar: 'Ammazzaincantesimi,Conversione,Eresia,Imprigionamento,Ordine,Polvere Nera',
    Irori: 'Ammazzaincantesimi,Conversione,Illuminazione,Polvere Nera,Tattiche', Gozreh: 'Ammazzaincantesimi,Conversione,Fervore,Eresia,Polvere Nera',
    Nethys: 'Ammazzaincantesimi,Conversione,Fato,Eresia,Polvere Nera,Zelo', Pharasma: 'Ammazzaincantesimi,Conversione,Fato,Eresia,Giustizia,Oblio,Polvere Nera,Verità',
    Calistria: 'Ammazzaincantesimi,Conversione,Crimine,Fervore,Eresia,Polvere Nera,Segreti,Tortura,Vendetta', Gorum: 'Ammazzaincantesimi,Collera,Conversione,Eresia,Polvere Nera,Tattiche',
    Asmodeus: 'Ammazzaincantesimi,Conversione,Eresia,Imprigionamento,Persistenza,Polvere Nera,Tortura', 'Zon-Kuthon': 'Ammazzaincantesimi,Conversione,Eresia,Oblio,Polvere Nera,Tortura',
    Norgorber: 'Ammazzaincantesimi,Conversione,Crimine,Fato,Eresia,Polvere Nera,Segreti,Tortura,Vendetta', Urgathoa: 'Ammazzaincantesimi,Conversione,Eresia,Persistenza,Polvere Nera,Vendetta',
    Lamashtu: 'Ammazzaincantesimi,Conversione,Eresia,Oblio,Polvere Nera,Vendetta', Rovagug: 'Ammazzaincantesimi,Collera,Conversione,Eresia,Polvere Nera,Vendetta',
  };
  const PREF_INQ = 'Inquisizione: ';
  const inquisizioneDi = (scelta) => (String(scelta || '').startsWith(PREF_INQ) ? String(scelta).slice(PREF_INQ.length) : '');
  // Inquisizioni concesse: dalla tabella; per le altre divinità quelle per «qualsiasi» divinità; senza divinità tutte
  function inquisizioniAmmesse(dio) {
    if (!dio) return Object.keys(INQUISIZIONI);
    if (INQ_DIVINITA[dio.nome]) return INQ_DIVINITA[dio.nome].split(',');
    return Object.keys(INQUISIZIONI).filter((k) => /^qualsiasi/.test(INQUISIZIONI[k].divinita) && !(k === 'Eresia' && dio.nome === 'Irori'));
  }
  // Inquisizione scelta dall'inquisitore (con il livello da inquisitore), o null
  function inquisizioneScelta(d) {
    const L = livelloClasse(d, 'Inquisitore');
    if (!L) return null;
    const sc = slotFede(d).find((x) => x.classe === 'Inquisitore' && inquisizioneDi(x.scelta.dominio));
    return sc ? { nome: inquisizioneDi(sc.scelta.dominio), L } : null;
  }
  // Talenti bonus delle inquisizioni: [talento, livello da inquisitore]; contano come presi (prerequisiti e calcoli)
  const TALENTI_INQ = {
    Ammazzaincantesimi: [['Dirompente', 1]], Persistenza: [['Inseguire', 1]],
    'Polvere Nera': [['Armaiolo', 1], ['Competenza nelle Armi Esotiche (Armi da Fuoco)', 1]],
    Crimine: [['Rubare Migliorato', 8], ['Rubare Superiore', 8], ['Rubare Rapido', 8]],
  };
  // Talenti dati dagli oggetti magici creati nell'officina, finché sono indossati
  const talentiOggetti = (d) => (d.oggetti || []).filter((o) => Array.isArray(o.talenti) && (window.Luoghi ? window.Luoghi.tipoDi(o.dove, d).k : o.dove || 'indossato') === 'indossato')
    .flatMap((o) => o.talenti.map((nome) => ({ nome, fonte: o.nome || 'oggetto magico' })));
  function talentiConcessi(d) {
    const iq = inquisizioneScelta(d);
    const inq = iq ? (TALENTI_INQ[iq.nome] || []).filter(([, l]) => iq.L >= l).map(([nome]) => ({ nome, fonte: `Inquisizione ${iq.nome}` })) : [];
    const att = livelloClasse(d, 'Attaccabrighe') ? [{ nome: 'Colpo Senz\'Armi Migliorato', fonte: 'Colpo Senz’Armi (Attaccabrighe)' }] : [];
    const intr = livelloClasse(d, 'Intrepido') ? [{ nome: 'Arma Accurata', fonte: 'Accuratezza dell’Intrepido' }] : [];
    const mon = livelloClasse(d, 'Monaco') ? [{ nome: 'Colpo Senz\'Armi Migliorato', fonte: 'Colpo Senz’Armi (Monaco)' }, ...(monacoDi(d).stordente ? [{ nome: 'Pugno Stordente', fonte: 'Monaco' }] : [])] : [];
    return [...inq, ...talentiDoti(d), ...att, ...mon, ...talentiVigilante(d), ...talentiScelte(d), ...talentiNatura(d), ...intr, ...talentiOggetti(d)];
  }
  // Abilità che usano un'altra caratteristica: Conversione ed Eresia usano la SAG al posto del CAR
  const CAR_INQ = { Conversione: ['Diplomazia', 'Intimidire', 'Raggirare'], Eresia: ['Intimidire', 'Raggirare'] };
  function carAbilita(d, m) {
    const iq = inquisizioneScelta(d);
    const out = Object.fromEntries((CAR_INQ[iq?.nome] || []).map((a) => [a, { car: 'SAG', fonte: `Inquisizione ${iq.nome}` }]));
    // Sciamano, Beneficio della Saggezza: SAG nelle abilità di INT, quando è più alta
    if (m && m.SAG > m.INT && haFatturaSc(d, 'Beneficio della Saggezza')) for (const a of [...CONOSCENZE, 'Linguistica', 'Sapienza Magica', 'Valutare', 'Artigianato', ...(d.sottoAbil?.Artigianato || []).map((x) => `Artigianato (${x})`)]) out[a] = { car: 'SAG', fonte: 'Beneficio della Saggezza' };
    return out;
  }
  // Giudizi dell'inquisitore (wiki «Inquisitore»): valore al livello L e cosa fa
  const GIUDIZI = {
    Distruzione: (L) => ({ bersaglio: 'danni', valore: 1 + Math.floor(L / 3), testo: `+${1 + Math.floor(L / 3)} ai danni con le armi` }),
    Giustizia: (L) => ({ bersaglio: 'colpire', valore: 1 + Math.floor(L / 5), testo: `+${1 + Math.floor(L / 5)} ai tiri per colpire${L >= 10 ? ' (doppio per confermare i critici)' : ''}` }),
    Guarigione: (L) => ({ testo: `guarigione rapida ${1 + Math.floor(L / 3)}` }),
    Penetrante: (L) => ({ testo: `+${1 + Math.floor(L / 3)} a Concentrazione e alle prove di LI contro la RI` }),
    Protezione: (L) => ({ bersaglio: 'ca', valore: 1 + Math.floor(L / 5), testo: `+${1 + Math.floor(L / 5)} alla CA${L >= 10 ? ' (doppio contro le conferme dei critici)' : ''}` }),
    Punizione: (L) => ({ testo: `armi magiche contro la RD${L >= 6 ? ', anche di un allineamento dell’inquisitore' : ''}${L >= 10 ? ', e adamantine' : ''}` }),
    Purezza: (L) => ({ bersaglio: 'ts', valore: 1 + Math.floor(L / 5), testo: `+${1 + Math.floor(L / 5)} ai tiri salvezza${L >= 10 ? ' (doppio contro maledizioni, malattie e veleni)' : ''}` }),
    Recupero: (L) => ({ testo: `RD ${1 + Math.floor(L / 5)}/${L >= 10 ? 'allineamento opposto' : 'magia'}` }),
    Resistenza: (L) => ({ testo: `resistenza ${2 + 2 * Math.floor(L / 3)} a un’energia scelta` }),
  };
  const giudiziMax = (L) => (L >= 16 ? 3 : L >= 8 ? 2 : 1);
  const giudiziAlGiorno = (L) => 1 + Math.floor((L - 1) / 3);
  const datiInq = (d) => (d.inquisitore = d.inquisitore || { giudizi: ['', '', ''], attivo: false, usati: 0, profano: false });
  // Bonus dell'inquisitore sulla scheda: Sguardo Austero, Presenza del Torturatore, giudizi attivi
  function effettiInquisitore(d) {
    const L = livelloClasse(d, 'Inquisitore');
    if (!L) return [];
    const out = [];
    if (haPrivilegio('Sguardo Austero', d) !== false) {
      const v = Math.max(1, Math.floor(L / 2));
      for (const a of ['Intimidire', 'Intuizione']) out.push({ ...E('abil:' + a, v, 'morale'), fonte: 'Sguardo Austero (inquisitore)' });
    }
    if (inquisizioneScelta(d)?.nome === 'Tortura') out.push({ ...E('abil:Intimidire', 2), fonte: 'Presenza del Torturatore (inquisizione)' });
    const q = datiInq(d);
    if (q.attivo) {
      const tipo = q.profano ? 'profano' : 'sacro';
      for (const g of [...new Set((q.giudizi || []).slice(0, giudiziMax(L)).filter((x) => GIUDIZI[x]))]) {
        const v = GIUDIZI[g](L);
        if (v.bersaglio) out.push({ ...E(v.bersaglio, v.valore, tipo), fonte: `Giudizio: ${g}` });
      }
    }
    return out;
  }
  // ---- Stampa con le descrizioni: poteri di divinità e domini, talenti (chiesto prima di stampare o esportare il PDF) ----
  let testiStampa = null; // Map: chiave -> testo, solo mentre si stampa
  let libroInStampa = false; // libro degli incantesimi (o formulario) in fondo alla stampa
  const libriDi = (d) => d.incantatori.map((inc) => ({ inc, libro: libroDi(inc) })).filter((x) => x.libro && (x.inc.libro || []).length);
  // Pagine del libro: incantesimi per livello, con scuola, dati tecnici (src/pf1-incantesimi-scheda.js) e, se chiesta, la descrizione
  function libroPerStampa(d) {
    return libriDi(d).map(({ inc, libro }) => {
      const voci = inc.libro.slice().sort((a, b) => n(a.livello) - n(b.livello) || a.nome.localeCompare(b.nome, 'it'));
      const livelli = [...new Set(voci.map((s) => n(s.livello)))];
      return `<section class="tav-libro"><h2>${esc(libro[0])} <small>${esc(inc.classe || '')} · ${voci.length} ${esc(libro[1])}</small></h2>
        ${livelli.map((L) => `<h3 class="tav-libro-liv">${L}° livello</h3>${voci.filter((s) => n(s.livello) === L).map((s) => {
          const v = incantesimoDi(s.nome);
          const tec = datiTecnici(v?.nome || s.nome).map(([e, x]) => `<span><i>${e}</i> ${esc(x)}</span>`).join(' · ');
          return `<div class="tav-libro-voce"><b>${esc(s.nome)}</b>${v ? ` <span class="muto">${esc(v.scuola)}</span>` : ''}${tec ? `<div class="tav-libro-dati">${tec}</div>` : ''}${descStampa('inc:' + norm(s.nome))}</div>`;
        }).join('')}`).join('')}</section>`;
    }).join('');
  }
  const descStampa = (chiave) => { const t = testiStampa?.get(chiave); return t ? `<div class="tav-desc">${t.split(/\n{2,}/).map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''; };
  // Il testo si legge dal wiki (nell'app del PC dalla copia locale di Golarion Insider); se non c'è, la voce resta senza descrizione
  async function testoDalWiki(pagina, estrai) {
    try { return estrai(new DOMParser().parseFromString(await ctx.wiki(pagina, 'pf1'), 'text/html')) || ''; } catch { return ''; }
  }
  async function raccogliTestiStampa(d) {
    const out = new Map();
    const lavori = [];
    for (const sc of slotFede(d).filter((x) => x.scelta.dominio)) {
      const k = `fede:${sc.tipo}:${sc.scelta.dominio}`;
      const iq = INQUISIZIONI[inquisizioneDi(sc.scelta.dominio)];
      if (iq) { out.set(k, iq.poteri.filter(([, , l]) => l <= sc.livello).map(([pn, , , testo]) => `${pn}: ${testo}`).join('\n\n')); continue; }
      if (sc.tipo === 'benedizione') lavori.push(testoDalWiki('Sacerdote_Guerriero/Benedizioni', estraiBenedizione(sc.scelta.dominio)).then((t) => t && out.set(k, t)));
      else if (FEDE.domini[sc.scelta.dominio]) lavori.push(testoDalWiki(FEDE.domini[sc.scelta.dominio].pagina, testoDominio(FEDE.domini[sc.scelta.dominio], sc.scelta.sotto)).then((t) => t && out.set(k, t)));
    }
    for (const x of d.capacita) {
      if (String(x.descrizione || '').trim()) { out.set('cap:' + x.id, x.descrizione.trim()); continue; }
      const t = TALENTI.talento(x.nome || '') || TALENTI.talento(String(x.nome || '').replace(/\s*\([^)]*\)\s*$/, ''));
      if (t) lavori.push(testoDalWiki(paginaWiki(t.pagina), estraiIncantesimo).then((tx) => tx && out.set('cap:' + x.id, tx)));
    }
    for (const t of trattiScelti(d)) {
      const [pagina, ancora] = t.pagina.split('#');
      lavori.push(testoDalWiki(pagina, estraiSezione(ancora)).then((tx) => tx && out.set('tratto:' + t.nome, tx)));
    }
    if (libroInStampa) {
      for (const { inc } of libriDi(d)) for (const sp of inc.libro) {
        const v = incantesimoDi(sp.nome);
        if (v) lavori.push(testoDalWiki(paginaWiki(v.pagina), estraiIncantesimo).then((t) => t && out.set('inc:' + norm(sp.nome), t)));
      }
    }
    await Promise.all(lavori);
    return out;
  }
  // Chiede se aggiungere le descrizioni, le prepara, ridisegna la scheda da tavolo, stampa e torna come prima
  // Cosa mettere nella stampa: sezioni della scheda da tavolo (tutte sì di partenza), libro e descrizioni (no di partenza)
  let opzStampa = null;
  const siStampa = (k) => !opzStampa || opzStampa[k] !== false;
  const SEZIONI_STAMPA = [['attacchi', 'Attacchi'], ['incantesimi', 'Incantesimi (con quanti al giorno)'], ['abilita', 'Abilità'],
    ['poteri', 'Scuola, poteri, divinità e domini'], ['talenti', 'Talenti, tratti, capacità e lingue'], ['resistenze', 'Resistenze'],
    ['indossati', 'Oggetti magici indossati'], ['equipaggiamento', 'Equipaggiamento, monete e peso']];
  // Finestra con le caselle: restituisce le scelte, o null se si annulla
  const TITOLO_MD = 'Esporta .md';
  function chiediStampa(p, titolo) {
    const md = titolo === TITOLO_MD;
    const libri = libriDi(dati(p));
    return new Promise((ok) => {
      document.getElementById('stampa-overlay')?.remove();
      const ov = document.createElement('div');
      ov.id = 'stampa-overlay';
      const casella = (k, testo, si, nota = '') => `<label class="pf-chk stampa-voce"><input type="checkbox" name="${k}"${si ? ' checked' : ''}> ${esc(testo)}${nota ? ` <small class="muto">${esc(nota)}</small>` : ''}</label>`;
      ov.innerHTML = `<form class="info-box stampa-box">
          <div class="info-testa"><h3>${esc(titolo)}: cosa includere</h3><button type="button" class="btn-x" data-annulla title="Annulla">×</button></div>
          <div class="stampa-gruppo"><b>Sezioni della scheda</b>${SEZIONI_STAMPA.map(([k, t]) => casella(k, t, true)).join('')}</div>
          <div class="stampa-gruppo"><b>In più</b>
            ${libri.length ? casella('libro', `${libri.map(({ libro, inc }) => `${libro[0]} (${inc.libro.length} ${libro[1]})`).join(', ')}, con i dati di ogni incantesimo`, false, md ? 'in fondo' : 'in fondo, da una pagina nuova') : ''}
            ${md ? '' : casella('frontespizio', 'Frontespizio miniato', true, 'una pagina decorata all\'inizio, con il ritratto nel medaglione')}
            ${casella('descrizioni', 'Descrizioni di poteri, talenti e tratti' + (libri.length ? ' (e degli incantesimi del libro, se scelto)' : ''), false, 'lette dal wiki dove ci sono; nella versione da browser solo quelle scritte nella scheda')}</div>
          <div class="pf-piede"><button class="primario" type="submit">${md ? '📝' : '🖨'} Continua</button><button type="button" data-annulla>Annulla</button>
            <button type="button" data-tutto>Tutto</button><button type="button" data-essenziale>Solo statistiche</button></div>
        </form>`;
      const chiudi = (v) => { ov.remove(); ok(v); };
      ov.addEventListener('click', (e) => {
        if (e.target === ov || e.target.closest('[data-annulla]')) chiudi(null);
        if (e.target.closest('[data-tutto]')) ov.querySelectorAll('input[type=checkbox]').forEach((x) => { x.checked = true; });
        if (e.target.closest('[data-essenziale]')) ov.querySelectorAll('input[type=checkbox]').forEach((x) => { x.checked = false; });
      });
      ov.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        chiudi(Object.fromEntries([...ov.querySelectorAll('input[type=checkbox]')].map((x) => [x.name, x.checked])));
      });
      document.body.appendChild(ov);
      ov.querySelector('button[type=submit]').focus();
    });
  }
  // scelteDate: le scelte già fatte (nelle prove automatiche, senza la finestra)
  async function stampaConDescrizioni(p, stampa, titolo = 'Stampa', scelteDate = null) {
    if (!p) return stampa();
    const scelte = scelteDate || await chiediStampa(p, titolo);
    if (!scelte) return null;
    opzStampa = scelte;
    libroInStampa = !!scelte.libro;
    if (scelte.descrizioni) {
      ctx.toast('📖 Preparo le descrizioni…');
      testiStampa = await raccogliTestiStampa(dati(p));
    }
    ctx.render();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    try { return await stampa(); } finally { testiStampa = null; libroInStampa = false; opzStampa = null; ctx.render(); }
  }


  // ---- Tratti dei personaggi (src/pf1-tratti.js, Golarion Insider: Tratti e sottopagine) ----
  const TRATTI = (window.PF1_TRATTI || []).map(([nome, categoria, gruppo, requisito, pagina, effetti]) => ({ nome, categoria, gruppo, requisito, pagina, effetti }));
  // Lista del tratto: non se ne può prendere più di uno dalla stessa (i Tratti Base sono quattro liste: Magici, Marziali, Mistici, Sociali)
  const listaTratto = (t) => (t.categoria === 'Base' ? `Tratti ${t.gruppo}` : t.categoria === 'Inconvenienti' ? 'Inconvenienti' : `Tratti ${t.categoria}`);
  const RAZZE_TRATTI = { Elfi: ['Elfo'], Gnomi: ['Gnomo'], Halfling: ['Halfling'], Mezzelfi: ['Mezzelfo'], Mezzorchi: ['Mezzorco'], Nani: ['Nano'], Umani: ['Umano', 'Mezzelfo', 'Mezzorco'] };
  const trattiDi = (d) => { if (!Array.isArray(d.tratti)) d.tratti = []; return d.tratti; };
  const trattoDi = (nome) => TRATTI.find((t) => t.nome === String(nome).split(':')[0].trim());
  const trattiScelti = (d) => trattiDi(d).map(trattoDi).filter(Boolean);
  function effettiTratti(d) {
    const out = [];
    for (const t of trattiScelti(d)) for (const e of t.effetti) {
      if (e[0] === 'abil') out.push({ ...E('abil:' + e[1], e[2], 'tratto'), fonte: `Tratto ${t.nome}` });
      else if (e[0] === 'iniz') out.push({ ...E('iniz', e[1], 'tratto'), fonte: `Tratto ${t.nome}` });
      else if (e[0] === 'ts') out.push({ ...E(e[1], e[2], 'tratto'), fonte: `Tratto ${t.nome}` });
    }
    return out;
  }
  // Avvisi: stessa lista due volte, razza o divinità diverse da quelle richieste
  function avvisiTratto(d, t, scelti) {
    const out = [];
    if (scelti.filter((x) => listaTratto(x) === listaTratto(t)).length > 1) out.push(`un solo tratto dei ${listaTratto(t).replace(/^Tratti /, '')}`);
    if (t.categoria === 'Razziali' && RAZZE_TRATTI[t.gruppo] && !RAZZE_TRATTI[t.gruppo].some((r) => norm(razzaDi(d)?.nome || d.razza?.nome || '').startsWith(norm(r)))) out.push(`solo per ${RAZZE_TRATTI[t.gruppo].join(', ')}`);
    if (t.categoria === 'Religiosi' && norm(divinitaDi(d)?.nome || '') !== norm(t.requisito)) out.push(`richiede la fede in ${t.requisito}`);
    return out;
  }
  const effettoTesto = (t) => t.effetti.map((e) => (e[0] === 'abil' ? `+${e[2]} ${e[1]}` : e[0] === 'iniz' ? `+${e[1]} iniziativa` : e[0] === 'ts' ? `+${e[2]} ${({ tempra: 'Tempra', riflessi: 'Riflessi', volonta: 'Volontà' })[e[1]]}` : `${e[1]} di classe`)).join(', ');
  function sezioneTratti(p, d) {
    const id = p.id;
    const scelti = trattiScelti(d);
    const nomi = trattiDi(d);
    const extra = d.capacita.filter((x) => baseTalento(x.nome || '') === norm('Tratti Addizionali')).length;
    const inconv = scelti.some((t) => t.categoria === 'Inconvenienti');
    const quanti = 2 + 2 * extra + (inconv ? 1 : 0);
    const presi = scelti.filter((t) => t.categoria !== 'Inconvenienti').length;
    const chip = (x) => {
      const t = trattoDi(x);
      const avv = t ? avvisiTratto(d, t, scelti) : [];
      return `<span class="chip${avv.length ? ' pf-avviso' : ''}" title="${esc(t ? `${listaTratto(t)}${t.requisito ? ` · ${t.requisito}` : ''}${t.effetti.length ? ` · ${effettoTesto(t)} (già nella scheda)` : ''}${avv.length ? ` · ⚠ ${avv.join('; ')}` : ''}` : '')}">${esc(x)}${t?.categoria === 'Inconvenienti' ? ' <small>inconveniente</small>' : ''}
        <button class="btn-mini" data-azione="pf1-info-tratto" data-nome="${esc(t?.nome || x)}" title="Testo del tratto">i</button>
        <button class="btn-x" data-azione="pf1-tratto-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli">×</button></span>`;
    };
    const gruppi = [...new Set(TRATTI.map((t) => (t.categoria === 'Base' ? `Base · ${t.gruppo}` : t.categoria === 'Razziali' ? `Razziali · ${t.gruppo}` : t.categoria)))];
    const opz = gruppi.map((g) => `<optgroup label="${esc(g)}">${TRATTI.filter((t) => (t.categoria === 'Base' ? `Base · ${t.gruppo}` : t.categoria === 'Razziali' ? `Razziali · ${t.gruppo}` : t.categoria) === g && !nomi.some((x) => trattoDi(x) === t))
      .map((t) => `<option value="${esc(t.nome)}">${esc(t.nome)}${t.requisito && t.categoria !== 'Razziali' ? ` (${esc(t.requisito)})` : ''}${t.effetti.length ? ` — ${esc(effettoTesto(t))}` : ''}</option>`).join('')}</optgroup>`).join('');
    const avvisi = [...new Set(scelti.flatMap((t) => avvisiTratto(d, t, scelti)))];
    return `<div class="fede-righe">
        <div><span class="muto">Tratti</span> <b>${presi}</b> / ${quanti} <small class="muto">di solito 2 (decide il master)${extra ? `, +${2 * extra} da Tratti Addizionali` : ''}${inconv ? ', +1 per l’inconveniente' : ''}; non più di uno dalla stessa lista; i bonus di tratto non si sommano tra loro</small></div>
        ${avvisi.length ? `<div class="pf-avviso">⚠ ${esc(avvisi.join(' · '))}</div>` : ''}
      </div>
      ${nomi.length ? `<div class="sch-chips">${nomi.map(chip).join('')}</div>` : ''}
      <div class="pf-riga"><select id="pf1-tratto-${id}"><option value="">— scegli un tratto —</option>${opz}</select>
        <input id="pf1-tratto-quale-${id}" placeholder="scelta (abilità, incantesimo…), se serve">
        <button class="btn-piccolo" data-azione="pf1-tratto" data-id="${id}">+ Prendi</button></div>
      <p class="muto pf-aiuto">Elenco di Golarion Insider (Tratti Base, Razziali, Regionali, Religiosi, Saga, Inconvenienti). I bonus fissi alle abilità, all'iniziativa e ai tiri salvezza e le abilità di classe sono già nella scheda; quelli con condizioni o a scelta vanno aggiunti a mano (riquadro Bonus). Il testo completo con il tasto «i».</p>`;
  }

  // ---- Vigilante (Golarion Insider, pagina «Vigilante» e doti in src/pf1-vigilante.js) ----
  const DOTI_VIG = (window.PF1_DOTI_VIGILANTE || []).map(([nome, tipo, liv, spec, req, piu, eff, ancora]) => ({ nome, tipo, liv, spec, req, piu, eff, ancora }));
  const doteVig = (x) => DOTI_VIG.find((v) => v.nome === String(x).split(':')[0].trim());
  const sceltaVig = (x) => { const i = String(x).indexOf(':'); return i < 0 ? '' : x.slice(i + 1).trim(); };
  // Talenti bonus dati dalle doti da vigilante (quelli con la scelta prendono l'arma o il talento scritto dopo «:»)
  const TALENTI_DOTI_VIG = {
    'Addestramento nelle Armature Pesanti': () => ['Competenza nelle Armature Pesanti'],
    'Arma Preferita': (q, L) => (q ? [`Arma Focalizzata (${q})`, ...(L >= 8 ? [`Arma Specializzata (${q})`] : [])] : []),
    'Colpire l\'Invisibile': (q, L) => ['Combattere alla Cieca', ...(L >= 10 ? ['Combattere alla Cieca Migliorato'] : []), ...(L >= 16 ? ['Combattere alla Cieca Superiore'] : [])],
    'Colpo Inaspettato': () => ['Estrazione Rapida'], Combattività: (q) => (q ? [q] : []), 'Gioco di Squadra': () => ['Aiutare Rapido'],
    'Grazia Letale': () => ['Arma Accurata'], Inammazzabile: () => ['Duro a Morire'], 'Pugno del Vendicatore': () => ['Colpo Senz\'Armi Migliorato'],
    'Punizione Vitale': () => ['Colpo Vitale'], 'Scudo di Lame': () => ['Attacco Poderoso'], 'Scudo Furioso': () => ['Attacco con lo Scudo Migliorato'],
  };
  function vigilanteDi(d) {
    const L = livelloClasse(d, 'Vigilante');
    const v = d.vigilante = d.vigilante || {};
    if (!Array.isArray(v.doti)) v.doti = [];
    const presa = (nome) => v.doti.some((x) => doteVig(x)?.nome === nome);
    return {
      L, v, presa, spec: v.spec || '', sociale: v.identita === 'sociale',
      nSociali: L ? 1 + Math.floor((L - 1) / 2) : 0, nVig: Math.floor(L / 2),
      nascosto: v.spec === 'persecutore' ? Math.floor((L + 1) / 2) : 0,
      rinomanza: presa('Rinomanza Incredibile') ? 8 : presa('Rinomanza Maggiore') ? 6 : presa('Rinomanza') ? 4 : 0,
      nGrazia: presa('Grazia Sociale') ? 1 + Math.floor((L - 1) / 4) : 0,
    };
  }
  function talentiVigilante(d) {
    const L = livelloClasse(d, 'Vigilante');
    if (!L) return [];
    return (d.vigilante?.doti || []).flatMap((x) => { const t = TALENTI_DOTI_VIG[doteVig(x)?.nome]; return t ? t(sceltaVig(x), L).map((nome) => ({ nome, fonte: `Dote da vigilante ${doteVig(x).nome}` })) : []; });
  }
  // Grazia Sociale (+4 nell'identità sociale alle abilità scelte) e Rinomanza (Intimidire da vigilante, vicino alla zona di rinomanza)
  function effettiVigilante(d) {
    if (!livelloClasse(d, 'Vigilante')) return [];
    const vg = vigilanteDi(d);
    const out = [];
    if (vg.sociale && vg.nGrazia) {
      const voce = vg.v.doti.find((x) => doteVig(x)?.nome === 'Grazia Sociale');
      for (const a of sceltaVig(voce || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, vg.nGrazia)) out.push({ ...E('abil:' + a, 4, 'circostanza'), fonte: 'Grazia Sociale (identità sociale)' });
    }
    if (!vg.sociale && vg.rinomanza && vg.v.inZona) out.push({ ...E('abil:Intimidire', vg.rinomanza, 'circostanza'), fonte: 'Rinomanza (identità da vigilante)' });
    return out;
  }
  function sezioneVigilante(p, d, c) {
    const id = p.id;
    const vg = vigilanteDi(d);
    const L = vg.L;
    const cd = 10 + Math.floor(L / 2) + c.m.CAR;
    const presa = vg.presa;
    const sociali = vg.v.doti.filter((x) => doteVig(x)?.tipo === 'S').length;
    const davig = vg.v.doti.filter((x) => doteVig(x)?.tipo === 'V').length;
    const avvisi = (x) => {
      const t = doteVig(x);
      if (!t) return [];
      const out = [];
      if (t.liv > L) out.push(`dal ${t.liv}° livello`);
      if (t.spec && !vg.spec.startsWith(t.spec)) out.push(`solo ${t.spec === 'vend' ? 'Vendicatore' : 'Persecutore'}`);
      for (const r of t.req) if (!presa(r)) out.push(`richiede ${r}`);
      return out;
    };
    const chip = (x) => {
      const t = doteVig(x);
      const a = avvisi(x);
      return `<span class="chip${a.length ? ' pf-avviso' : ''}" title="${esc(t ? `${t.eff}${a.length ? ` · ⚠ ${a.join('; ')}` : ''}` : '')}">${esc(x)}
        <button class="btn-mini" data-azione="pf1-info-vig" data-nome="${esc(t?.nome || x)}" title="Testo della dote">i</button>
        <button class="btn-x" data-azione="pf1-vig-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli">×</button></span>`;
    };
    const disponibili = (tipo) => DOTI_VIG.filter((t) => t.tipo === tipo && (t.piu || !presa(t.nome)) && t.liv <= L && (!t.spec || vg.spec.startsWith(t.spec)) && t.req.every(presa));
    const opzVig = (tipo) => disponibili(tipo).map((t) => `<option value="${esc(t.nome)}">${esc(t.nome)}${t.liv > 1 ? ` (${t.liv}°)` : ''} — ${esc(t.eff)}</option>`).join('');
    const elenco = vg.v.doti.map((x) => { const t = doteVig(x); return t ? `<li><b>${esc(x)}</b>: ${esc(t.eff)}</li>` : ''; }).join('');
    return `<div class="fede-righe">
        <div><span class="muto">Specializzazione</span> <select data-pf1="vigilante|spec" data-id="${id}" data-ridisegna-pf1><option value="">— scegli al 1° livello —</option>${opz([['vendicatore', 'Vendicatore'], ['persecutore', 'Persecutore']], vg.spec)}</select>
          <small class="muto">${vg.spec === 'vendicatore' ? 'BAB pari al livello da vigilante (già nella scheda)' : vg.spec === 'persecutore' ? 'attacco nascosto' : 'una volta scelta non si cambia'}</small></div>
        ${vg.nascosto ? `<div><span class="muto">Attacco nascosto</span> <b>+${vg.nascosto}d8</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="nascosto" title="Tira i danni dell'attacco nascosto">🎲</button>
          <b>+${vg.nascosto}d4</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="nascosto4" title="Tira l'attacco nascosto ridotto (d4)">🎲</button>
          <small class="muto">d8 di precisione in mischia o a distanza entro 9 m contro chi non sa che c'è, lo crede un alleato o è impreparato per l'apparizione sorprendente; d4 se lo fiancheggia o se ha perso la DES alla CA. Anche con occultamento (non totale). Una sola dote con * per attacco</small></div>` : ''}
        <div><span class="muto">Identità</span> <select data-pf1="vigilante|identita" data-id="${id}" data-ridisegna-pf1>${opz([['vigilante', 'da vigilante'], ['sociale', 'sociale']], vg.sociale ? 'sociale' : 'vigilante')}</select>
          <input data-pf1="vigilante|nomeSociale" data-id="${id}" value="${esc(vg.v.nomeSociale || '')}" placeholder="nome sociale" style="width:9em">
          <input data-pf1="vigilante|allSociale" data-id="${id}" value="${esc(vg.v.allSociale || '')}" placeholder="allineamento sociale" style="width:9em">
          <input data-pf1="vigilante|allVigilante" data-id="${id}" value="${esc(vg.v.allVigilante || '')}" placeholder="allineamento da vigilante" style="width:11em">
          <small class="muto">cambiare identità richiede 1 minuto, di nascosto; i due allineamenti distano al massimo un passo; le divinazioni trovano solo l'identità attuale. Travestimento impeccabile: +20 di circostanza a Camuffare per sembrare l'identità attuale</small></div>
        ${vg.rinomanza ? `<div><span class="muto">Rinomanza</span> <label class="pf-chk"><input type="checkbox" data-pf1="vigilante|inZona" data-id="${id}" ${vg.v.inZona ? 'checked' : ''} data-ridisegna-pf1> vicino alla zona di rinomanza</label>
          <small class="muto">+${vg.rinomanza} di circostanza a Intimidire nell'identità da vigilante (entro 1,5 km per livello)${vg.v.inZona && !vg.sociale ? ', già nella scheda' : ''}</small></div>` : ''}
        ${vg.nGrazia ? `<div><span class="muto">Grazia sociale</span> <small class="muto">+4 di circostanza nell'identità sociale a ${vg.nGrazia === 1 ? 'un\'abilità' : `${vg.nGrazia} abilità`} di INT, SAG o CAR, scritte dopo «Grazia Sociale:» separate da virgola${vg.sociale ? ' (già nella scheda)' : ''}</small></div>` : ''}
        <div><span class="muto">Doti sociali</span> <b>${sociali}</b> / ${vg.nSociali} · <span class="muto">Doti da vigilante</span> <b>${davig}</b> / ${vg.nVig}
          <small class="muto">sociali al 1° e ogni 2 livelli, da vigilante al 2° e ogni 2; usare una dote da vigilante nell'identità sociale può svelare il segreto (Camuffare contro Percezione). CD delle doti ${cd}</small></div>
        ${L >= 3 ? `<div><span class="muto">Senza paura</span> <small class="muto">+${L} alla CD delle prove di Intimidire contro di lui</small></div>` : ''}
        ${L >= 5 ? `<div><span class="muto">Apparizioni</span> <small class="muto">attaccando chi non lo ha notato: impreparato per il turno e −4 a colpirlo fino al turno dopo${L >= 11 ? `; Intimidire gratuito contro lui e i nemici entro 3 m, se riesce spaventato 1 round (Volontà CD ${cd})` : ''}${L >= 17 ? `; se colpisce, stordito fino al turno dopo (Volontà CD ${cd}, +4 se ha più DV del suo livello)` : ''}. Immune per 24 ore dopo</small></div>` : ''}
        ${L >= 20 ? `<div><span class="muto">Colpo vendicativo</span> <small class="muto">fino a 5 round di studio, ognuno +4 a colpire, +3d6 danni di precisione o +2 al risultato del dado${vg.spec === 'vendicatore' ? '; conferma sempre i critici' : vg.spec === 'persecutore' ? '; due effetti di doti con *' : ''}</small></div>` : ''}
      </div>
      ${vg.v.doti.length ? `<div class="sch-chips">${vg.v.doti.map(chip).join('')}</div><ul class="pf-doti-ladro">${elenco}</ul>` : ''}
      <div class="pf-riga"><select id="pf1-vig-dote-${id}"><option value="">— scegli una dote —</option>
          <optgroup label="Doti sociali">${opzVig('S')}</optgroup>${L >= 2 ? `<optgroup label="Doti da vigilante">${opzVig('V')}</optgroup>` : ''}</select>
        <input id="pf1-vig-quale-${id}" placeholder="scelta (abilità, arma, talento…)">
        <button class="btn-piccolo" data-azione="pf1-vig-dote" data-id="${id}">+ Prendi</button></div>
      <p class="muto pf-aiuto">Doti da Golarion Insider (Vigilante/Doti Sociali e Doti da Vigilante), con l'effetto in breve e il testo con «i». I talenti bonus delle doti contano già come presi.</p>`;
  }

  // ---- Ranger: Nemico Prescelto e Ambiente Prescelto (Golarion Insider, pagina «Ranger») ----
  const NEMICI_RANGER = ['Aberrazione', 'Animale', 'Bestia Magica', 'Costrutto', 'Drago', 'Esterno (Acqua)', 'Esterno (Aria)', 'Esterno (Buono)', 'Esterno (Caotico)',
    'Esterno (Fuoco)', 'Esterno (Legale)', 'Esterno (Malvagio)', 'Esterno (nativo)', 'Esterno (Terra)', 'Folletto', 'Melma', 'Non Morto', 'Parassita', 'Umanoide (Acquatico)',
    'Umanoide (Elfo)', 'Umanoide (Gigante)', 'Umanoide (Gnoll)', 'Umanoide (Gnomo)', 'Umanoide (Goblinoide)', 'Umanoide (Halfling)', 'Umanoide (Nano)', 'Umanoide (Orco)',
    'Umanoide (Rettile)', 'Umanoide (Umano)', 'Umanoide (altro sottotipo)', 'Umanoide Mostruoso', 'Vegetale'];
  const AMBIENTI_RANGER = ['Acquatico', 'Deserto', 'Foresta', 'Freddo', 'Giungla', 'Montagna', 'Pianura', 'Piano (uno a scelta, non il Materiale)', 'Palude', 'Sotterraneo', 'Urbano'];
  const CONOSCENZE = ['arcane', 'dungeon', 'geografia', 'ingegneria', 'locali', 'natura', 'nobiltà', 'piani', 'religioni', 'storia'].map((x) => `Conoscenze (${x})`);
  // Prescelti: nemici al 1°, 5°, 10°, 15°, 20°; ambienti al 3°, 8°, 13°, 18°. A ogni passaggio dopo il primo +2 a uno di quelli scelti
  // (anche il nuovo): «aumenti» tiene, per ogni passaggio, a quale è andato il +2.
  function prescelti(lista, aumenti, quanti) {
    const scelti = Array.from({ length: quanti }, (_, i) => lista[i] || '');
    const piu = Array.from({ length: Math.max(0, quanti - 1) }, (_, i) => aumenti[i]);
    return scelti.map((nome, i) => ({ nome, bonus: 2 + 2 * piu.filter((x) => String(x) === String(i)).length }));
  }
  function rangerDi(d) {
    const L = livelloClasse(d, 'Ranger');
    const r = d.ranger = d.ranger || {};
    for (const k of ['nemici', 'aumentiNemici', 'ambienti', 'aumentiAmbienti']) if (!Array.isArray(r[k])) r[k] = r[k] && typeof r[k] === 'object' ? Object.assign([], r[k]) : [];
    const nNem = L ? 1 + Math.floor(L / 5) : 0;
    const nAmb = L >= 3 ? 1 + Math.floor((L - 3) / 5) : 0;
    const nemici = prescelti(r.nemici, r.aumentiNemici, nNem);
    const ambienti = prescelti(r.ambienti, r.aumentiAmbienti, nAmb);
    const attivo = (lista, k) => (r[k] !== '' && r[k] != null && lista[r[k]]?.nome ? lista[r[k]] : null);
    return { L, r, nNem, nAmb, nemici, ambienti, nemico: attivo(nemici, 'nemicoAttivo'), ambiente: attivo(ambienti, 'ambienteAttivo') };
  }
  // Privilegio del ranger sostituito da un archetipo scelto («1° Nemico Prescelto» nella tabella ha il numero davanti,
  // che il controllo generale dei privilegi non legge)
  const rangerSenza = (d, nome) => d.classi.filter((cl) => nomeClasse(cl.nome) === 'Ranger').flatMap((cl) => sceltiClasse(cl))
    .some((a) => a[1].some((x) => x[2] && x[3] === 's' && vociPrivilegi(x[2]).some((v) => v.base === norm(nome))));
  function effettiRanger(d) {
    if (!livelloClasse(d, 'Ranger')) return [];
    const rg = rangerDi(d);
    const out = [];
    if (rg.nemico && !rangerSenza(d, 'Nemico Prescelto')) {
      const f = `Nemico Prescelto: ${rg.nemico.nome}`;
      out.push({ ...E('colpire', rg.nemico.bonus), fonte: f }, { ...E('danni', rg.nemico.bonus), fonte: f });
      for (const a of [...CONOSCENZE, 'Intuizione', 'Percezione', 'Raggirare', 'Sopravvivenza']) out.push({ ...E('abil:' + a, rg.nemico.bonus), fonte: f });
    }
    if (rg.ambiente && !rangerSenza(d, 'Ambiente Prescelto')) {
      const f = `Ambiente Prescelto: ${rg.ambiente.nome}`;
      out.push({ ...E('iniz', rg.ambiente.bonus), fonte: f });
      for (const a of ['Conoscenze (geografia)', 'Furtività', 'Percezione', 'Sopravvivenza']) out.push({ ...E('abil:' + a, rg.ambiente.bonus), fonte: f });
    }
    return out;
  }
  function sezioneRanger(p, d) {
    const id = p.id;
    const rg = rangerDi(d);
    const blocco = (titolo, lista, opzioni, chiave, chiaveAum, chiaveAtt, livelli, testo, quando) => {
      if (!lista.length) return '';
      const scelte = lista.map((x, i) => `<select data-pf1="ranger|${chiave}|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— ${livelli[i]}° livello —</option>${opz(opzioni.map((o) => [o, o]), x.nome)}</select> <b>+${x.bonus}</b>`).join(' ');
      const aumenti = lista.slice(1).map((_, i) => `<label>${livelli[i + 1]}°: +2 a <select data-pf1="ranger|${chiaveAum}|${i}" data-id="${id}" data-ridisegna-pf1><option value="">—</option>${opz(lista.slice(0, i + 2).map((x, j) => [String(j), x.nome || `scelta del ${livelli[j]}°`]), rg.r[chiaveAum][i] ?? '')}</select></label>`).join(' ');
      return `<div><span class="muto">${titolo}</span> ${scelte}</div>
        ${aumenti ? `<div class="pf-riga"><small class="muto">Aumenti:</small> ${aumenti}</div>` : ''}
        <div><span class="muto">${quando}</span> <select data-pf1="ranger|${chiaveAtt}" data-id="${id}" data-ridisegna-pf1><option value="">nessuno</option>${opz(lista.map((x, i) => [String(i), x.nome ? `${x.nome} (+${x.bonus})` : '']).filter(([, t]) => t), rg.r[chiaveAtt] ?? '')}</select>
          <small class="muto">${testo}</small></div>`;
    };
    return `<div class="fede-righe">
        ${rangerSenza(d, 'Nemico Prescelto') ? '<div class="muto"><small>Nemico Prescelto sostituito dall’archetipo.</small></div>' : blocco('Nemici prescelti', rg.nemici, NEMICI_RANGER, 'nemici', 'aumentiNemici', 'nemicoAttivo', [1, 5, 10, 15, 20],
          'bonus ai tiri per colpire e ai danni, e alle prove di Conoscenze, Intuizione, Percezione, Raggirare e Sopravvivenza contro quelle creature (già nella scheda mentre è scelto qui). Conoscenze anche senza addestramento per identificarle. Se una creatura rientra in più categorie vale solo il bonus più alto', 'Adesso contro')}
        ${rangerSenza(d, 'Ambiente Prescelto') ? '<div class="muto"><small>Ambiente Prescelto sostituito dall’archetipo.</small></div>' : blocco('Ambienti prescelti', rg.ambienti, AMBIENTI_RANGER, 'ambienti', 'aumentiAmbienti', 'ambienteAttivo', [3, 8, 13, 18],
          'bonus all\'iniziativa e alle prove di Conoscenze (geografia), Furtività, Percezione e Sopravvivenza (già nella scheda mentre è scelto qui). Lì non lascia tracce, salvo volerlo', 'Adesso in')}
        ${rg.L < 3 && !rangerSenza(d, 'Ambiente Prescelto') ? '<div class="muto"><small>Ambiente prescelto dal 3° livello.</small></div>' : ''}
      </div>`;
  }
  // Iniziativa: Iniziativa Astuta (mod. SAG dal 2°) e Concedere Iniziativa (inquisizione delle Tattiche, bonus SAG dall'8°)
  function inizInquisitore(d, mSag) {
    const L = livelloClasse(d, 'Inquisitore');
    let v = L >= 2 && haPrivilegio('Iniziativa Astuta', d) !== false ? mSag : 0;
    if (L >= 8 && inquisizioneScelta(d)?.nome === 'Tattiche') v += Math.max(0, mSag);
    return v;
  }
  // Classi per cui l'allineamento deve essere vicino a quello della divinità
  const CLASSI_ALLINEAMENTO = new Set(['Chierico', 'Inquisitore', 'Sacerdote Guerriero', 'Cavaliere Benedetto di Aroden']);
  const ALLINEAMENTI = { 'legale buono': 'LB', 'neutrale buono': 'NB', 'caotico buono': 'CB', 'legale neutrale': 'LN', 'neutrale': 'N', 'neutrale puro': 'N', 'caotico neutrale': 'CN', 'legale malvagio': 'LM', 'neutrale malvagio': 'NM', 'caotico malvagio': 'CM' };
  const siglaAllineamento = (s) => {
    const t = norm(String(s || '').trim());
    if (/^(lb|nb|cb|ln|n|cn|lm|nm|cm)$/.test(t)) return t.toUpperCase();
    return ALLINEAMENTI[t] || '';
  };

  // ---- Bonus: tipi, bersagli, regole di cumulo ----
  // "potenziamento arm. naturale" (es. Pelle Coriacea, amuleto dell'armatura naturale) si somma all'armatura naturale
  const TIPI_BONUS = ['senza tipo', 'alchemico', 'armatura', 'armatura naturale', 'potenziamento arm. naturale', 'circostanza', 'cognitivo', 'competenza', 'deviazione', 'fortuna', 'intrinseco', 'mitico', 'morale', 'potenziamento', 'profano', 'razziale', 'resistenza', 'sacro', 'schivare', 'scudo', 'taglia', 'tratto'];
  // Questi tipi si sommano tra loro (salvo dalla stessa fonte); tutti gli altri: vale solo il più alto.
  // Razziale: il Glossario di Golarion Insider dice che i bonus razziali si sommano anche tra loro.
  // Le penalità si sommano, salvo quelle dalla stessa fonte (es. lo stesso effetto attivo due volte: vale la peggiore).
  const CUMULABILI = new Set(['senza tipo', 'schivare', 'circostanza', 'razziale']);
  // Bonus alla CA che valgono anche per la DMC
  const TIPI_DMC = new Set(['deviazione', 'schivare', 'cognitivo', 'fortuna', 'morale', 'profano', 'sacro', 'circostanza']);
  const BERSAGLI = [
    ['FOR', 'Forza'], ['DES', 'Destrezza'], ['COS', 'Costituzione'], ['INT', 'Intelligenza'], ['SAG', 'Saggezza'], ['CAR', 'Carisma'], ['proveCar', 'Prove di caratteristica'],
    ['colpire', 'Tiri per colpire'], ['danni', 'Danni'], ['ca', 'Classe Armatura'],
    ['ts', 'Tutti i tiri salvezza'], ['tempra', 'Tempra'], ['riflessi', 'Riflessi'], ['volonta', 'Volontà'],
    ['abilita', 'Tutte le abilità'], ['iniz', 'Iniziativa'], ['bmc', 'BMC'], ['dmc', 'DMC'],
    ['attaccoPoderoso', 'Attacco Poderoso (dal BAB)'], ['tiroMortale', 'Mira Letale (dal BAB)'], ['maestria', 'Maestria in Combattimento (dal BAB)'],
  ];
  const SPECIALI = new Set(['attaccoPoderoso', 'tiroMortale', 'maestria']);
  const E = (bersaglio, valore, tipo = 'senza tipo') => ({ bersaglio, valore, tipo });
  const PRESET_BONUS = {
    // Ira del barbaro (l'incantesimo «Ira» dà meno: +2/+2/+1, è in src/effetti-scontro.js)
    'Ira (barbaro)': [E('FOR', 4, 'morale'), E('COS', 4, 'morale'), E('volonta', 2, 'morale'), E('ca', -2)],
    'Ira superiore (barbaro)': [E('FOR', 6, 'morale'), E('COS', 6, 'morale'), E('volonta', 3, 'morale'), E('ca', -2)],
    'Benedizione': [E('colpire', 1, 'morale')],
    'Preghiera': [E('colpire', 1, 'fortuna'), E('danni', 1, 'fortuna'), E('ts', 1, 'fortuna'), E('abilita', 1, 'fortuna')],
    'Eroismo': [E('colpire', 2, 'morale'), E('ts', 2, 'morale'), E('abilita', 2, 'morale')],
    'Ispirare Coraggio +1': [E('colpire', 1, 'competenza'), E('danni', 1, 'competenza')],
    'Ispirare Coraggio +2': [E('colpire', 2, 'competenza'), E('danni', 2, 'competenza')],
    'Velocità': [E('colpire', 1), E('ca', 1, 'schivare'), E('riflessi', 1, 'schivare')],
    'Buone Speranze': [E('colpire', 2, 'morale'), E('danni', 2, 'morale'), E('ts', 2, 'morale'), E('abilita', 2, 'morale'), E('proveCar', 2, 'morale')],
    'Favore Divino': [E('colpire', 1, 'fortuna'), E('danni', 1, 'fortuna')],
    'Resistenza (incantesimo)': [E('ts', 1, 'resistenza')],
    'Mantello della Resistenza +1': [E('ts', 1, 'resistenza')],
    'Mantello della Resistenza +2': [E('ts', 2, 'resistenza')],
    'Mantello della Resistenza +3': [E('ts', 3, 'resistenza')],
    'Anello di Protezione +1': [E('ca', 1, 'deviazione')],
    'Anello di Protezione +2': [E('ca', 2, 'deviazione')],
    "Amuleto dell'Armatura Naturale +1": [E('ca', 1, 'potenziamento arm. naturale')],
    "Amuleto dell'Armatura Naturale +2": [E('ca', 2, 'potenziamento arm. naturale')],
    'Forza del Toro': [E('FOR', 4, 'potenziamento')],
    'Grazia del Gatto': [E('DES', 4, 'potenziamento')],
    "Resistenza dell'Orso": [E('COS', 4, 'potenziamento')],
    'Astuzia della Volpe': [E('INT', 4, 'potenziamento')],
    'Saggezza del Gufo': [E('SAG', 4, 'potenziamento')],
    "Splendore dell'Aquila": [E('CAR', 4, 'potenziamento')],
    'Armatura Magica': [E('ca', 4, 'armatura')],
    'Scudo (incantesimo)': [E('ca', 4, 'scudo')],
    'Scudo della Fede': [E('ca', 2, 'deviazione')],
    'Pelle Coriacea': [E('ca', 2, 'potenziamento arm. naturale')],
    'Attacco Poderoso': [E('attaccoPoderoso', 0)],
    'Mira Letale': [E('tiroMortale', 0)],
    'Maestria in Combattimento': [E('maestria', 0)],
    'Combattere sulla difensiva': [E('colpire', -4), E('ca', 2, 'schivare')],
    'Difesa totale': [E('ca', 4, 'schivare')],
    'Carica': [E('colpire', 2), E('ca', -2)],
    'Fiancheggiare': [E('colpire', 2)],
    'Scosso': [E('colpire', -2), E('ts', -2), E('abilita', -2), E('proveCar', -2)],
    'Infermo': [E('colpire', -2), E('danni', -2), E('ts', -2), E('abilita', -2), E('proveCar', -2)],
    'Affaticato': [E('FOR', -2), E('DES', -2)],
    'Esausto': [E('FOR', -6), E('DES', -6)],
  };
  // Regole di cumulo di PF1:
  // - bonus dello stesso tipo non si sommano: vale il più alto;
  // - schivare, circostanza, razziale e senza tipo si sommano, ma non due volte dalla stessa fonte (es. lo stesso incantesimo lanciato due volte);
  // - le penalità si sommano, ma dalla stessa fonte conta solo la peggiore.
  // Restituisce il totale e, per ogni voce, se conta e perché no.
  function analizzaCumulo(lista) {
    const voci = lista.map((e) => ({ ...e, v: n(e.valore), tipo: e.tipo || 'senza tipo', conta: true, motivo: '' }));
    const gruppi = new Map();
    // Penalità dalla stessa fonte: conta solo la peggiore
    const peggiori = new Map();
    for (const x of voci) {
      const f = norm(x.fonte || '');
      if (x.v >= 0 || !f) continue;
      const prima = peggiori.get(f);
      if (!prima) { peggiori.set(f, x); continue; }
      const [tieni, scarta] = x.v < prima.v ? [x, prima] : [prima, x];
      scarta.conta = false;
      scarta.motivo = `stessa fonte (${tieni.fonte}): non si somma`;
      peggiori.set(f, tieni);
    }
    for (const x of voci) {
      if (x.v < 0 || x.v === 0) continue;
      const chiave = CUMULABILI.has(x.tipo) ? `${x.tipo}|${norm(x.fonte || '') || Math.random()}` : x.tipo;
      if (!gruppi.has(chiave)) gruppi.set(chiave, []);
      gruppi.get(chiave).push(x);
    }
    for (const g of gruppi.values()) {
      if (g.length < 2) continue;
      const migliore = g.reduce((a, b) => (b.v > a.v ? b : a));
      for (const x of g) {
        if (x === migliore) continue;
        x.conta = false;
        x.motivo = CUMULABILI.has(x.tipo)
          ? `stessa fonte (${migliore.fonte}): non si somma`
          : `${x.v === migliore.v ? 'uguale a' : 'superato da'} ${migliore.fonte || 'altro bonus'} (${segno(migliore.v)} ${x.tipo})`;
      }
    }
    return { totale: voci.reduce((a, x) => a + (x.conta ? x.v : 0), 0), voci };
  }
  const cumula = (lista) => analizzaCumulo(lista).totale;
  const etichettaBersaglio = (b) => (b?.startsWith('abil:') ? b.slice(5) : BERSAGLI.find((x) => x[0] === b)?.[1] || b);
  const riassuntoBonus = (b) => (b.effetti || []).map((e) => (SPECIALI.has(e.bersaglio)
    ? etichettaBersaglio(e.bersaglio)
    : `${etichettaBersaglio(e.bersaglio)} ${segno(n(e.valore))}${e.tipo && e.tipo !== 'senza tipo' ? ' ' + e.tipo : ''}`)).join(', ');

  // ---- Classi ----
  const baseBab = (tipo, l) => (tipo === 'pieno' ? l : tipo === '3/4' ? Math.floor((l * 3) / 4) : Math.floor(l / 2));
  const baseTs = (buono, l, prestigio) => {
    if (l <= 0) return 0;
    if (prestigio) return buono ? Math.floor((l + 1) / 2) : Math.floor((l + 1) / 3);
    return buono ? 2 + Math.floor(l / 2) : Math.floor(l / 3);
  };
  let indiceClassi = null; // nome o alias normalizzato -> classe (a parità vince la prima dell'elenco)
  const nomeClasse = (nome) => {
    const q = norm(String(nome || '').trim());
    if (!q) return undefined;
    if (!indiceClassi) {
      indiceClassi = new Map();
      for (const k of Object.keys(CLASSI)) for (const a of [k, ...(CLASSI[k].alias || [])]) if (!indiceClassi.has(norm(a))) indiceClassi.set(norm(a), k);
    }
    return indiceClassi.get(q);
  };
  const progressione = (k) => {
    const t = CLASSI[k];
    return { nome: k, bab: t.bab, tempra: t.ts.includes('T'), riflessi: t.ts.includes('R'), volonta: t.ts.includes('V'), dv: t.dv, gradi: t.gradi, prestigio: !!t.prestigio };
  };
  // Dado vita, BAB e TS buoni diversi da quelli della classe dell'elenco (cambiati a mano): testo dell'avviso, '' se uguali
  // Talenti che concedono una capacità speciale, che compare da sola tra le capacità
  const CAPACITA_DA_TALENTO = {
    'Olfatto Acuto': { nome: 'Fiuto (Str)', tipo: 'Altro', descrizione: 'Dal talento Olfatto Acuto. Percepisce con l’olfatto le creature entro 9 m (18 m sopravvento, 4,5 m sottovento; odori forti a distanza doppia, fortissimi tripla). Ne avverte la presenza ma non la posizione: con un’azione di movimento ne capisce la direzione, entro 1,5 m individua il quadretto. Può seguire le tracce con l’olfatto (prova di Sopravvivenza, CD 10 per tracce fresche +2 per ogni ora trascorsa).' },
  };
  const CAMPI_PROGRESSIONE = ['dv', 'bab', 'tempra', 'riflessi', 'volonta', 'prestigio'];
  const NOMI_CAMPI_PROG = { dv: 'DV', bab: 'BAB', tempra: 'Tempra', riflessi: 'Riflessi', volonta: 'Volontà', prestigio: 'prestigio' };
  function diversaDallaClasse(cl) {
    const k = nomeClasse(cl.nome);
    if (!k) return '';
    const g = progressione(k);
    const diversi = CAMPI_PROGRESSIONE.filter((x) => (x === 'dv' ? n(cl[x]) !== n(g[x]) : x === 'bab' ? cl[x] !== g[x] : !!cl[x] !== !!g[x]));
    return diversi.length ? `${diversi.map((x) => NOMI_CAMPI_PROG[x]).join(', ')} divers${diversi.length > 1 ? 'i' : 'o'} dalla classe` : '';
  }
  function nuovaClasse(nome, livello = 1) {
    const k = nomeClasse(nome);
    return { id: uid(), livello, ...(k ? progressione(k) : { nome, bab: '3/4', tempra: false, riflessi: false, volonta: false, dv: 8, gradi: 2, prestigio: false }) };
  }
  // Abilità che sono famiglie di abilità: ogni tipo ha i suoi gradi (elenchi dal wiki, pagine Artigianato e Professione)
  const ABIL_SPECIALIZZATE = {
    Intrattenere: ['Canto', 'Comicità', 'Danza', 'Oratoria', 'Recitazione', 'Strumenti a Corda', 'Strumenti a Fiato', 'Strumenti a Percussione', 'Strumenti a Tastiera'],
    Artigianato: ['Alchimia', 'Calligrafia', 'Carpenteria', 'Ceramica', 'Costruire Archi', 'Costruire Navi', 'Costruire Trappole', 'Fabbricare Armature', 'Fabbricare Armi', 'Ferramenta',
      'Intessere Ceste', 'Lavorare Pellami', 'Lavori in Muratura', 'Metallurgia', 'Pittura', 'Oreficeria', 'Rilegare Libri', 'Riparare Scarpe', 'Scultura', 'Tessitura'],
    Professione: ['Allevatore', 'Architetto', 'Avvocato', 'Barcaiolo', 'Bibliotecario', 'Birraio', 'Boscaiolo', 'Cacciatore', 'Carovaniere', 'Conciatore', 'Conestabile', 'Contabile',
      'Contadino', 'Cortigiano', 'Cuoco', 'Erborista', 'Farmacista', 'Fornaio', 'Giardiniere', "Giocatore d'Azzardo", 'Guida', 'Ingegnere', 'Levatrice', 'Locandiere', 'Macellaio',
      'Marinaio', 'Mercante', 'Minatore', 'Mugnaio', 'Pastore', 'Pescatore', 'Scrivano', 'Siniscalco', 'Soldato', 'Stalliere', 'Taglialegna'],
  };
  // Abilità della scheda: quelle del regolamento più i tipi di Artigianato, Professione e Intrattenere scelti dal personaggio.
  // La voce generica resta solo se non ci sono tipi o se ha già dei gradi (schede vecchie).
  function abilitaScheda(r, d) {
    const out = [];
    for (const a of r.abilita) {
      if (!ABIL_SPECIALIZZATE[a.nome]) { out.push(a); continue; }
      const tipi = d.sottoAbil?.[a.nome] || [];
      const s = d.abil[a.nome];
      out.push({ ...a, famiglia: true, nascosta: tipi.length > 0 && !n(s?.gradi) && !n(s?.varie) });
      for (const t of tipi) out.push({ nome: `${a.nome} (${t})`, car: a.car, padre: a.nome, tipo: t });
    }
    return out;
  }

  // Archetipi che cambiano le abilità di classe: { classe: { archetipo: { piu, meno } } }
  const ABIL_ARCHETIPO = {
    Cacciatore: {
      'Cacciatore Divino': { piu: ['Conoscenze (religioni)'], meno: ['Conoscenze (dungeon)'] },
      'Cacciatore di Corte': { piu: ['Diplomazia', 'Intuizione', 'Raggirare'], meno: ['Conoscenze (geografia)', 'Conoscenze (natura)', 'Sopravvivenza'] },
      'Corridore dei Tetti': { piu: ['Acrobazia', 'Artista della Fuga', 'Rapidità di Mano'] },
    },
    // solo: la lista dell'archetipo prende il posto di quella della classe
    'Sacerdote Guerriero': {
      'Capo del Culto': { solo: ['Acrobazia', 'Artigianato', 'Artista della Fuga', 'Camuffare', 'Conoscenze (locali)', 'Conoscenze (religioni)', 'Diplomazia', 'Furtività', 'Guarire', 'Intimidire', 'Intuizione', 'Percezione', 'Professione', 'Raggirare', 'Rapidità di Mano', 'Sapienza Magica', 'Scalare'] },
      'Pugno Consacrato': { solo: ['Acrobazia', 'Artigianato', 'Artista della Fuga', 'Cavalcare', 'Conoscenze (storia)', 'Conoscenze (religioni)', 'Diplomazia', 'Furtività', 'Guarire', 'Intimidire', 'Intuizione', 'Percezione', 'Professione', 'Nuotare', 'Sapienza Magica', 'Scalare'] },
    },
  };
  // Gradi di abilità per livello cambiati da un archetipo (si impostano quando lo si sceglie)
  const GRADI_ARCHETIPO = { 'Sacerdote Guerriero': { 'Capo del Culto': 4 } };
  function abilDiClasse(d) {
    const mappa = new Map();
    for (const cl of d.classi) {
      const k = nomeClasse(cl.nome);
      if (!k) continue;
      const ca = ABIL_ARCHETIPO[k] ? (cl.archetipi || []).map((x) => ABIL_ARCHETIPO[k][x]).filter(Boolean) : [];
      const meno = new Set(ca.flatMap((x) => x.meno || []));
      const solo = ca.find((x) => x.solo)?.solo;
      for (const a of [...(solo || CLASSI[k].abil).filter((x) => !meno.has(x)), ...ca.flatMap((x) => x.piu || [])]) { if (!mappa.has(a)) mappa.set(a, []); if (!mappa.get(a).includes(k)) mappa.get(a).push(k); }
    }
    // Tratti razziali alternativi che rendono di classe un'abilità (es. Ladresco: Rapidità di Mano)
    for (const t of alternativiScelti(d)) for (const a of t.abil || []) { if (!mappa.has(a)) mappa.set(a, []); mappa.get(a).push(t.nome); }
    // Tratti dei personaggi che rendono di classe un'abilità
    for (const t of trattiScelti(d)) for (const e of t.effetti) if (e[0] === 'classe') { if (!mappa.has(e[1])) mappa.set(e[1], []); mappa.get(e[1]).push(`tratto ${t.nome}`); }
    // Il mistero dell'oracolo aggiunge abilità di classe
    const mis = FEDE.misteri?.[d.oracolo?.mistero];
    if (mis && d.classi.some((cl) => nomeClasse(cl.nome) === 'Oracolo')) {
      for (const a of mis.abil) { if (!mappa.has(a)) mappa.set(a, []); mappa.get(a).push('Mistero ' + mis.nome); }
    }
    // Ordine del cavaliere o samurai, dote Scoprire Trappole del predatore
    for (const [a, da] of abilCombattimento(d)) { if (!mappa.has(a)) mappa.set(a, []); mappa.get(a).push(da); }
    // Samsaran (Frammenti del Passato): le due Conoscenze scelte sono sempre di classe
    for (const a of frammentiPassato(d)) { if (!mappa.has(a)) mappa.set(a, []); mappa.get(a).push('Frammenti del Passato'); }
    // Umani Azlanti (Linguista Dotato): Linguistica è sempre di classe
    if (razzaDi(d)?.nome === 'Umano Azlanti') { if (!mappa.has('Linguistica')) mappa.set('Linguistica', []); mappa.get('Linguistica').push('Linguista Dotato'); }
    // La stirpe dello stregone aggiunge un'abilità di classe ("Conoscenze (qualsiasi)": quella scelta nella sezione)
    const st = stirpeDi(d);
    if (st && d.classi.some((cl) => nomeClasse(cl.nome) === 'Stregone')) {
      const a = /qualsiasi/i.test(st.abil) ? d.stregone?.abil : st.abil;
      if (a) { if (!mappa.has(a)) mappa.set(a, []); mappa.get(a).push('Stirpe ' + st.nome); }
    }
    return mappa;
  }

  // =====================================================================
  // Dati della scheda
  // =====================================================================
  const predefiniti = () => ({
    classi: [], taglia: 'Media',
    pf: { max: '', attuali: '', temp: '', nonLetali: '' },
    ca: { naturale: '', deviazione: '', schivare: '', varie: '' },
    ts: { tempra: { varie: '' }, riflessi: { varie: '' }, volonta: { varie: '' } },
    tsCond: [], // bonus ai tiri salvezza solo in certe situazioni (es. +2 contro veleni)
    compagni: [], // compagno animale, famiglio, eidolon
    iniz:{ varie: '' }, bmc: { varie: '' }, dmc: { varie: '' },
    abil: {}, gradiExtra: '',
    armi: [], armature: [], oggetti: [], monete: { mp: '', mo: '', ma: '', mr: '' },
    capacita: [], incantatori: [],
    // car: +2 scelto alle categorie 2/4/6/8/10; scelte: capacità di percorso; primo: privilegio di 1° categoria;
    // cimenti: completati verso la prossima categoria; registro: cimenti annotati; incantesimi: incantesimi mitici
    // percorso2 / primo2: secondo percorso e suo privilegio di 1° categoria (talento Doppio Percorso)
    mitico: { grado: '', percorso: '', usati: 0, car: {}, scelte: [], primo: '', cimenti: 0, registro: [], incantesimi: [], percorso2: '', primo2: '' },
    bonus: [],
    fede: { divinita: '', slot: [], usiBenedizioni: 0 },
    oracolo: { mistero: '', maledizione: '', rivelazioni: [], extra: '' },
    fattucchiere: { fatture: [], extra: '', filtro: 'disponibili' },
    creazioni: [], // oggetti magici creati (officina)
    sottoAbil: { Artigianato: [], Professione: [] }, // tipi di Artigianato e Professione scelti (ognuno con i suoi gradi)
    avanzamento: [], // registro dei livelli presi: punto di partenza, scelte di ogni livello, aumenti di caratteristica
    talentiLivello: {}, // livello scelto a mano per un talento nel riepilogo: «Nome#n» (n-esima volta) → livello totale (0 = punto di partenza)
    prestigio: { vista: '', filtro: 'tutte' },
    maestro: { segreti: [], padronanza: '', incSegreto: '', linguaggi: ['', ''], veraUsata: false }, // Maestro del Sapere
    mistificatore: { estemporanei: 0, mistificati: 0, invisibile: 0 }, // Mistificatore Arcano: usi di oggi
    chimico: { alterEgo: '', allineamento: '', avanzati: [], drago: '', mutareUsati: 0, soffioUsato: false }, // Mastro Chimico
    resistenze: { fonti: [] }, // resistenze all'energia, RI, fortificazione: fonti aggiunte a mano { id, nome, tipo, valore, immune }
    alchimista: { scoperte: [], extra: '', bombeUsate: 0, tipoBomba: '', filtro: 'disponibili', mutageno: { tipo: 'mutageno', car: ['FOR', 'DES', 'COS'], attivo: false, bonusId: '' } },
    energia: { tipo: '', usati: {} },
    mago: { scuola: '', sotto: '', opposte: ['', ''], usati: {} },
    arcanista: { punti: null, consumati: 0, exploit: [] }, // Scorta Arcana (punti attuali; null = piena per oggi), Consumare Incantesimi, exploit scelti
    stregone: { stirpe: '', tipo: '', abil: '', usati: {} }, // stirpe dello stregone; tipo = drago/elemento scelto
    iracondo: { stirpe: '', tipo: '', usati: {} }, // stirpe dell'Iracondo di Stirpe; tipo = drago/elemento scelto
    paladino: { punireUsati: 0, indulgenze: [], legame: '', legameUsati: 0 },
    investigatore: { ispUsati: 0, studio: false, doti: [] },
    ladro: { doti: [] }, // doti da ladro scelte («Nome» o «Nome: scelta»)
    cacciatore: { aspetti: ['', ''], compagno: ['', ''], attivo: false, minuti: 0, compagnoMorto: false, giornaliero: '' }, // Animale Focalizzato // usi di Ispirazione spesi oggi, Combattimento Studiato attivo, doti scelte
    pistolero: { grinta: null, armi: [], extra: '' }, // grinta attuale (null = piena per oggi), tipi di arma da fuoco addestrati, grinta extra // Punire il Male usati oggi, indulgenze, Legame Divino
    razza: { nome: '', scelta: '', inclusi: false, alternativi: [] },
  });

  function dati(p) {
    if (!p.pf1) {
      p.pf1 = predefiniti();
      // Riprende classe e livello già scritti nei campi di testo della vecchia scheda
      const cl = String(p.campi?.Classe || '').trim();
      if (cl) p.pf1.classi.push(nuovaClasse(cl, parseInt(p.campi?.Livello, 10) || 1));
      ctx.salva();
    }
    const d = p.pf1;
    // Schede create con versioni precedenti: aggiunge i campi nuovi senza toccare quelli esistenti
    if (!d.pfCalc) d.pfCalc = { auto: d.pf?.max === '' || d.pf?.max == null, metodo: 'media', preferita: '', robustezza: false, varie: '' };
    const def = predefiniti();
    // Elementi con lo stesso codice (schede vecchie o duplicati): ognuno riceve il suo, così si modificano e si tolgono separatamente
    for (const lista of Object.values(d)) {
      if (!Array.isArray(lista)) continue;
      const visti = new Set();
      for (const x of lista) if (x && typeof x === 'object' && x.id) { if (visti.has(x.id)) x.id = uid(); visti.add(x.id); }
    }
    for (const k of Object.keys(def)) if (d[k] === undefined) d[k] = def[k];
    // Schede vecchie: scudi rimasti con il tipo «Armatura» (il bonus non si sommava a quello dell'armatura). Una volta sola,
    // così chi poi rimette «Armatura» a mano non viene corretto di nuovo
    if (!d.guerriero || !Array.isArray(d.guerriero.gruppi)) d.guerriero = { gruppi: [] }; // gruppi di Addestramento nelle Armi (1°…4°)
    if (!d.scudiSistemati) {
      for (const a of d.armature) if (a && a.tipo !== 'scudo' && pareScudo(a.nome)) a.tipo = 'scudo';
      d.scudiSistemati = true;
    }
    // Nomi aggiornati alla traduzione italiana ufficiale (es. Strega → Fattucchiere)
    for (const cl of d.classi) { const k = nomeClasse(cl.nome); if (k && k !== cl.nome) cl.nome = k; }
    for (const inc of d.incantatori) {
      const k = nomeClasse(inc.classe);
      if (k && k !== inc.classe) inc.classe = k;
      // Tabella automatica: attiva se la classe è nota e non c'erano slot inseriti a mano
      if (inc.auto === undefined) inc.auto = !!(k && TABELLE.classi[k]) && Object.values(inc.slot || {}).every((s) => s.base === '' || s.base == null);
      // Libro degli incantesimi: alla prima apertura contiene gli incantesimi già in elenco
      if (k && LIBRI[k] && !Array.isArray(inc.libro)) {
        inc.libro = [];
        for (const s of inc.incantesimi || []) if (s.nome && !inc.libro.some((x) => norm(x.nome) === norm(s.nome))) inc.libro.push({ id: uid(), nome: s.nome, livello: n(s.livello) });
      }
    }
    if (PERCORSI_VECCHI[d.mitico.percorso]) d.mitico.percorso = PERCORSI_VECCHI[d.mitico.percorso];
    // Classe preferita: le schede che avevano il solo bonus del tiefling alchimista ("Alchimista": n) passano alla prima opzione
    if (d.preferitaAlt && typeof d.preferitaAlt === 'object') {
      for (const k of Object.keys(d.preferitaAlt)) if (!k.includes('~')) { d.preferitaAlt[`${k}~0`] = n(d.preferitaAlt[`${k}~0`]) + n(d.preferitaAlt[k]); delete d.preferitaAlt[k]; }
    }
    // Stregone: gli incantesimi bonus della stirpe entrano da soli tra i conosciuti (in più rispetto al limite)
    if (!d.stregone) d.stregone = { stirpe: '', tipo: '', abil: '', usati: {} };
    sincronizzaStirpe(d);
    // Iracondo di Stirpe: lo stesso per gli incantesimi bonus della sua stirpe
    if (!d.iracondo) d.iracondo = { stirpe: '', tipo: '', usati: {} };
    sincronizzaStirpeIra(d);
    sincronizzaAlleati(d);
    // Schede mitiche precedenti: campi nuovi
    for (const [k, v] of Object.entries({ car: {}, scelte: [], primo: '', cimenti: 0, registro: [], incantesimi: [], percorso2: '', primo2: '' })) if (d.mitico[k] === undefined) d.mitico[k] = v;
    // La razza scritta nel vecchio campo di testo viene ripresa; i punteggi già inseriti si considerano
    // comprensivi dei modificatori razziali, così non vengono sommati due volte
    if (!Array.isArray(d.razza.alternativi)) d.razza.alternativi = [];
    // Scheda del giocatore: dado vita, BAB e TS delle classi dell'elenco tornano quelli della classe (non si cambiano a mano)
    if (GIOCATORE) for (const cl of d.classi || []) { const k = nomeClasse(cl.nome); if (k && diversaDallaClasse(cl)) { const g = progressione(k); for (const x of CAMPI_PROGRESSIONE) cl[x] = g[x]; } }
    // Capacità concesse da un talento (es. Olfatto Acuto → Fiuto): entrano e escono da sole col talento
    if (Array.isArray(d.capacita)) for (const [tal, cap] of Object.entries(CAPACITA_DA_TALENTO)) {
      const c = d.capacita.find((x) => x.daTalento === tal);
      if (haTalento(d, tal) && !c) d.capacita.push({ id: uid(), nome: cap.nome, tipo: cap.tipo, descrizione: cap.descrizione, daTalento: tal });
      else if (!haTalento(d, tal) && c) d.capacita = d.capacita.filter((x) => x.daTalento !== tal);
    }
    // Talento bonus dei tratti alternativi scelti prima che la scheda lo aggiungesse da sola
    for (const a of RAZZE[d.razza.nome]?.alternativi || []) {
      if (a.talento && a.talento !== '*' && d.razza.alternativi.includes(a.nome) && Array.isArray(d.capacita) && !haTalento(d, a.talento)) {
        d.capacita.push({ id: uid(), nome: a.talento, tipo: 'Talento', descrizione: `Talento bonus del tratto razziale ${a.nome}.`, razza: a.nome });
      }
    }
    if (!d.razza.nome && p.campi?.Razza) {
      const trovata = Object.keys(RAZZE).find((k) => norm(k) === norm(p.campi.Razza.trim()));
      if (trovata) { d.razza.nome = trovata; d.razza.inclusi = true; }
    }
    // La divinità scritta nel vecchio campo di testo viene ripresa se è tra quelle note
    if (!d.fede.divinita && p.campi?.['Divinità']) {
      const trovata = Object.keys(FEDE.divinita).find((k) => norm(k) === norm(p.campi['Divinità'].trim()));
      if (trovata) d.fede.divinita = trovata;
    }
    for (const b of d.bonus) {
      if (b.nome === 'Tiro Mortale') b.nome = 'Mira Letale';
      if (b.nome === 'Pelle di Corteccia') {
        b.nome = 'Pelle Coriacea';
        for (const e of b.effetti || []) if (e.bersaglio === 'ca' && e.tipo === 'armatura naturale') e.tipo = 'potenziamento arm. naturale';
      }
    }
    return d;
  }

  // =====================================================================
  // Calcoli
  // =====================================================================
  const pngVeloce = (p, d) => !!p.tipo && p.tipo !== 'PG' && !(d.classi || []).length;
  function calcola(p, r) {
    const d = dati(p);
    // Ogni effetto ricorda da dove viene: serve alla regola "stessa fonte" e a mostrare cosa conta
    const eff = [
      ...effettiRazza(d).map((e) => ({ ...e, fonte: `${e.tratto} (razza)` })),
      ...d.bonus.filter((b) => b.attivo).flatMap((b) => (b.effetti || []).filter((e) => !e.livMin || e.livMin <= livelloPersonaggio(d)).map((e) => ({ ...e, fonte: b.nome || 'bonus', fonteId: b.id }))),
      ...effettiMaestro(d, abilitaScheda(r, d)),
      ...effettiMitici(d),
      ...effettiChimico(d, abilitaScheda(r, d)),
      ...effettiPreferite(d),
      ...effettiTalenti(d, abilitaScheda(r, d)),
      ...effettiInvestigatore(d),
      ...effettiCacciatore(d),
      ...effettiFattucchiere(d, abilitaScheda(r, d)),
      ...effettiInquisitore(d),
      ...effettiRanger(d),
      ...effettiTratti(d),
      ...effettiVigilante(d),
      ...effettiTreClassi(d),
      ...effettiCombattimento(d),
      ...effettiNatura(d),
      // Scudo Alleato del Convocatore: +2 (+4 dal 12°) di circostanza ai TS entro la portata dell'eidolon
      ...(livelloClasse(d, 'Convocatore') >= 4 && d.convocatore?.scudo ? [{ ...E('ts', (livelloClasse(d, 'Convocatore') >= 12 ? 4 : 2) + bonusEidolon(d).scudo, 'circostanza'), fonte: 'Scudo Alleato (Convocatore)' }] : []),
    ];
    const gradiGratis = gradiSegretiMS(d);
    const razza = razzaDi(d);
    const per = (...bersagli) => eff.filter((e) => bersagli.includes(e.bersaglio));
    const speciale = (k) => eff.some((e) => e.bersaglio === k);

    const base = {}, punteggio = {}, m = {};
    for (const s of CARS) {
      const k = r.caratteristiche.find((x) => x.sigla === s);
      const v = p.caratteristiche?.[s] ?? k?.predefinito ?? 10;
      base[s] = v === '' ? 10 : n(v);
      // Modificatori razziali (salvo che i punteggi inseriti li comprendano già)
      const mRazza = razza && !d.razza.inclusi ? n(razza.car[s]) + (razza.scelta && d.razza.scelta === s ? razza.scelta : 0) : 0;
      punteggio[s] = base[s] + mRazza + cumula(per(s));
      m[s] = Math.floor((punteggio[s] - 10) / 2);
    }
    // Modificatore di COS senza l'ira: i round di ira al giorno non crescono con la COS dell'ira stessa
    const cosSenzaIra = Math.floor((punteggio.COS - cumula(per('COS')) + cumula(per('COS').filter((e) => !/^ira\b/i.test(e.fonte || ''))) - 10) / 2);
    const liv = d.classi.reduce((a, c) => a + n(c.livello), 0);
    // Vigilante Vendicatore: BAB pieno per i livelli da vigilante (Specializzazione da Vigilante)
    const bab = d.classi.reduce((a, c) => a + baseBab(nomeClasse(c.nome) === 'Vigilante' && d.vigilante?.spec === 'vendicatore' ? 'pieno' : c.bab, n(c.livello)), 0);
    const pen = bab >= 1 ? 1 + Math.floor(bab / 4) : 1; // Attacco Poderoso e simili
    // Attacco Poderoso scelto nel riquadro degli Attacchi (da 1 al massimo dato dal BAB); altrimenti il bonus «dal BAB» usa il massimo
    const apScelta = haTalento(d, 'Attacco Poderoso') ? Math.min(pen, Math.max(0, n(d.attaccoPoderoso))) : 0;
    const apPen = apScelta || (speciale('attaccoPoderoso') ? pen : 0);
    // Mira Letale: stessa scelta, per gli attacchi a distanza (−1 colpire / +2 danni per punto)
    const mlScelta = haTalento(d, 'Mira Letale') ? Math.min(pen, Math.max(0, n(d.miraLetale))) : 0;
    const mlPen = mlScelta || (speciale('tiroMortale') ? pen : 0);
    const t = TAGLIE.find((x) => x[0] === d.taglia) || TAGLIE[4];

    // Classe armatura: ogni fonte ha un tipo, così i bonus si cumulano secondo le regole
    // Armature e scudi indossati, con potenziamento magico, qualità perfetta e materiale speciale già applicati
    // Scudo Focalizzato (e Superiore): +1 ciascuno al bonus di scudo dello scudo imbracciato
    const gu = guerrieroDi(d); // Addestramento nelle Armature e nelle Armi
    const focusScudo = (haTalento(d, 'Scudo Focalizzato') ? 1 : 0) + (haTalento(d, 'Scudo Focalizzato Superiore') ? 1 : 0);
    const sgd = livelloClasse(d, 'Sacerdote Guerriero') ? sacerdoteDi(d) : null;
    // Morfico in forma maggiore: armatura e scudo si fondono con il corpo (salvo la proprietà Selvatica)
    const inForma = inFormaMaggiore(d) || formaDruido(d); // anche la Forma Selvatica del druido
    const indossate = d.armature.filter((a) => a.indossata && (!inForma || /selvatic/i.test(a.nome || ''))).map((a) => { const e = armaturaEffettiva(a); return { ...a, ...e, bonus: e.bonus + (a.tipo === 'scudo' ? focusScudo : 0) + (a.tipo !== 'scudo' && sgd ? sgd.extraArmatura(a) : 0) }; })
      .map((a) => armaturaMitica(d, a)).map((a) => armaturaGuerriero(gu, a));
    const limiti = indossate.map((a) => a.desMax).filter((v) => v !== '' && v != null).map(Number);
    const desMax = limiti.length ? Math.min(...limiti) : null;
    const desCA = desMax === null ? m.DES : Math.min(m.DES, desMax);
    const penalita = indossate.reduce((a, x) => a + Math.abs(n(x.penalita)), 0);
    const fallimento = indossate.reduce((a, x) => a + n(x.fallimento), 0);
    const contributi = [
      ...indossate.map((a) => ({ tipo: a.tipo === 'scudo' ? 'scudo' : 'armatura', valore: a.bonus, fonte: a.nome || (a.tipo === 'scudo' ? 'scudo' : 'armatura') })),
      { tipo: 'armatura naturale', valore: d.ca.naturale, fonte: 'Armatura naturale (Difese)' }, { tipo: 'deviazione', valore: d.ca.deviazione, fonte: 'Deviazione (Difese)' },
      { tipo: 'schivare', valore: d.ca.schivare, fonte: 'Schivare (Difese)' }, { tipo: 'senza tipo', valore: d.ca.varie, fonte: 'Varie (Difese)' },
      ...per('ca'),
    ];
    if (speciale('maestria')) contributi.push({ tipo: 'schivare', valore: pen, fonte: 'Maestria in Combattimento' });
    // Pistolero: Leggiadria (schivare, senza armatura o con armatura leggera)
    const pist = livelloClasse(d, 'Pistolero') ? pistoleroDi(d, m) : null;
    if (pist?.leggiadria) contributi.push({ tipo: 'schivare', valore: pist.leggiadria, fonte: 'Leggiadria (Pistolero)' });
    // Intrepido: Leggiadria (schivare, armatura leggera o nessuna)
    const intr = livelloClasse(d, 'Intrepido') ? intrepidoDi(d, m) : null;
    if (intr?.leggiadria) contributi.push({ tipo: 'schivare', valore: intr.leggiadria, fonte: 'Leggiadria (Intrepido)' });
    // Convocatore: Scudo Alleato (scudo alla CA) entro la portata dell'eidolon
    const conv = livelloClasse(d, 'Convocatore') ? convocatoreDi(d, m) : null;
    if (conv?.scudo) contributi.push({ tipo: 'scudo', valore: conv.scudo, fonte: 'Scudo Alleato (Convocatore)' });
    // Attaccabrighe: Bonus alla CA (schivare, anche alla DMC) con armatura leggera o senza; raffica e colpo senz'armi negli attacchi
    const att = livelloClasse(d, 'Attaccabrighe') ? attaccabrigheDi(d, m) : null;
    if (att?.ca) contributi.push({ tipo: 'schivare', valore: att.ca, fonte: 'Bonus alla CA (Attaccabrighe)' });
    // Pugno Consacrato: SAG (min 0) e +1 schivare ogni 4 livelli, senza armatura né scudo
    const pugnoCA = sgd?.pugno && !indossate.length ? Math.max(0, m.SAG) : 0;
    if (sgd?.pugno && !indossate.length) {
      contributi.push({ tipo: 'senza tipo', valore: pugnoCA, fonte: 'Bonus alla CA (Pugno Consacrato)' });
      if (sgd.L >= 4) contributi.push({ tipo: 'schivare', valore: Math.floor(sgd.L / 4), fonte: 'Bonus alla CA (Pugno Consacrato)' });
    }
    // Monaco: SAG (min 0, non due volte con il Pugno Consacrato) e +1 ogni 4 livelli, senza armatura né scudo; anche di contatto, impreparato e alla DMC
    const mon = livelloClasse(d, 'Monaco') ? monacoDi(d, m) : null;
    const monCA = mon ? (pugnoCA ? 0 : mon.caSag) + mon.caLiv : 0;
    if (monCA) contributi.push({ tipo: 'senza tipo', valore: monCA, fonte: 'Bonus alla CA (Monaco)' });
    // Morfico: Istinto Difensivo, come il bonus del monaco ma non si somma ad esso (vale il più alto)
    const morf = livelloClasse(d, 'Morfico') ? morficoDi(d, m) : null;
    const morCA = morf ? Math.max(0, morf.caSag + morf.caLiv - monCA - pugnoCA) : 0;
    if (morCA) contributi.push({ tipo: 'senza tipo', valore: morCA, fonte: 'Istinto Difensivo (Morfico)' });
    const ca = 10 + desCA + t[1] + cumula(contributi);
    const contatto = 10 + desCA + t[1] + cumula(contributi.filter((x) => !['armatura', 'scudo', 'armatura naturale', 'potenziamento arm. naturale'].includes(x.tipo)));
    const sorpresa = 10 + Math.min(desCA, 0) + t[1] + cumula(contributi.filter((x) => x.tipo !== 'schivare'));

    // Da dove viene un valore (cruscotto della scheda): le parti fisse e i bonus che contano davvero, poi «altro» se manca qualcosa
    const parti = (tot, fisse, lista = []) => {
      const voci = [...fisse.filter(([, v]) => n(v)).map(([t2, v]) => `${t2} ${segno(n(v))}`),
        ...analizzaCumulo(lista).voci.filter((x) => x.conta && x.v).map((x) => `${x.fonte || x.tipo} ${segno(x.v)}${x.tipo && x.tipo !== 'senza tipo' ? ` ${x.tipo}` : ''}`)];
      const somma = fisse.reduce((a, [, v]) => a + n(v), 0) + cumula(lista);
      if (somma !== tot) voci.push(`altro ${segno(tot - somma)}`);
      return voci.join(' · ') || 'nessun bonus';
    };
    const ts = {};
    // Grazia Divina (Paladino) / Resistenza Sacrilega (Antipaladino) dal 2° livello: modificatore di CAR (se positivo) a tutti i TS
    const grazia = livelloClasse(d, 'Paladino') >= 2 || livelloClasse(d, 'Antipaladino') >= 2 ? Math.max(0, m.CAR) : 0;
    for (const [k, , car] of TS) {
      const b = d.classi.reduce((a, c) => a + baseTs(c[k], n(c.livello), c.prestigio), 0);
      const lista = per('ts', k);
      const fisso = b + m[car] + n(d.ts[k]?.varie) + grazia;
      const bonus = cumula(lista);
      // Bonus situazionali: si cumulano con quelli attivi secondo le stesse regole (es. un +2 morale non si somma a un altro morale)
      const cond = [...condRazza(d), ...condInvestigatore(d), ...condTreClassi(d), ...condCombattimento(d), ...condNatura(d), ...(d.tsCond || [])].filter((x) => x.ts === 'tutti' || x.ts === k).map((x) => {
        const tot = fisso + cumula([...lista, { valore: x.valore, tipo: x.tipo, fonte: x.tratto || x.testo || 'situazionale' }]);
        return { id: x.id, testo: x.testo, valore: n(x.valore), tipo: x.tipo, tratto: x.tratto || '', tot, guadagno: tot - (fisso + bonus) };
      });
      ts[k] = { base: b, car: m[car], bonus, varie: n(d.ts[k]?.varie), tot: fisso + bonus, cond };
      ts[k].dett = parti(fisso + bonus, [['base', b], [car, m[car]], ['varie', d.ts[k]?.varie], ['Grazia Divina', grazia]], lista);
    }
    const init = m.DES + n(d.iniz.varie) + cumula(per('iniz')) + Math.max(pist?.iniziativa || 0, intr?.iniziativa || 0) // Iniziativa del Pistolero (grinta ≥ 1) o dell'Intrepido (eleganza ≥ 1)
      + inizInquisitore(d, m.SAG); // Iniziativa Astuta dell'inquisitore
    const babMan = mon?.manovre ? mon.bab : 0; // Addestramento alle Manovre (Monaco)
    const bmc = bab + babMan + m.FOR + t[2] + n(d.bmc.varie) + cumula(per('bmc')) - apPen; // Attacco Poderoso: la penalità vale anche per le manovre
    const dettagli = {
      ca: parti(ca, [['base', 10], ['DES', desCA], ['taglia', t[1]]], contributi),
      contatto: parti(contatto, [['base', 10], ['DES', desCA], ['taglia', t[1]]], contributi.filter((x) => !['armatura', 'scudo', 'armatura naturale', 'potenziamento arm. naturale'].includes(x.tipo))),
      init: parti(init, [['DES', m.DES], ['varie', d.iniz.varie]], per('iniz')),
      bmc: parti(bmc, [['BAB', bab], ['Addestramento alle Manovre', babMan], ['FOR', m.FOR], ['taglia', t[2]], ['varie', d.bmc.varie], ['Attacco Poderoso', -apPen]], per('bmc')),
    };
    const dmc = 10 + bab + m.FOR + m.DES + t[2] + cumula(contributi.filter((x) => TIPI_DMC.has(x.tipo))) + n(d.dmc.varie) + cumula(per('dmc')) + pugnoCA + monCA + morCA;

    const daClasse = abilDiClasse(d);
    // Dilettante Magistrale (Mistificatore): bonus di competenza pari alla categoria alle abilità senza gradi
    const gMit = datiMitici(d).g;
    const dilettante = sceltaMitica(d, 'Dilettante Magistrale') ? [{ tipo: 'competenza', valore: gMit, fonte: 'Dilettante Magistrale (mitico)' }] : [];
    const eclettico = livelloClasse(d, 'Bardo') >= 16 && bardoDi(d).eclettico >= 16; // Eclettico (Bardo): tutte le abilità sono di classe
    const abil = {};
    const diClasse = {};
    let gradiSpesi = 0;
    const carSost = carAbilita(d, m);
    for (const a of abilitaScheda(r, d)) {
      const s = d.abil[a.nome] || {};
      gradiSpesi += n(s.gradi);
      // Padronanza istantanea (Maestro del Sapere): 4 gradi gratuiti, che contano come gradi veri
      const gr = n(s.gradi) + (gradiGratis[a.nome] || 0);
      // Un tipo di Artigianato o Professione è di classe se lo è la famiglia (o se lo spunti tu)
      diClasse[a.nome] = eclettico || !!s.classe || daClasse.has(a.nome) || (!!a.padre && (daClasse.has(a.padre) || !!d.abil[a.padre]?.classe));
      abil[a.nome] = gr + (m[carSost[a.nome]?.car || a.car] || 0) + (diClasse[a.nome] && gr > 0 ? 3 : 0) + n(s.varie)
        - (a.car === 'FOR' || a.car === 'DES' ? penalita : 0) + cumula([...per('abilita', 'abil:' + a.nome), ...(gr ? [] : dilettante)])
        + (a.nome === 'Intimidire' && haTalento(d, 'Prodezza Intimidatrice') ? m.FOR : 0); // Prodezza Intimidatrice: anche la Forza
    }
    // Umani (tratto Esperti, se non sostituito): +1 grado di abilità per livello
    const esperti = espertoUmano(d);
    const gradiDisp = d.classi.reduce((a, c) => a + (Math.max(1, n(c.gradi) + m.INT) + (esperti ? 1 : 0)) * n(c.livello), 0) + n(d.gradiExtra);

    // Resoconto del cumulo, valore per valore: quali bonus contano e quali vengono scartati (e perché)
    const cumuli = [];
    const resoconto = (etichetta, lista) => {
      const utili = lista.filter((x) => n(x.valore) !== 0);
      if (utili.length) cumuli.push({ etichetta, ...analizzaCumulo(utili) });
    };
    for (const s of CARS) resoconto(NOMI_CAR[s], per(s));
    resoconto('Prove di caratteristica', per('proveCar'));
    resoconto('Classe Armatura', contributi);
    for (const [k, nome] of TS) resoconto(nome, per('ts', k));
    for (const k of ['colpire', 'danni', 'iniz', 'bmc', 'dmc']) resoconto(etichettaBersaglio(k), per(k));
    const abilToccate = new Set(eff.filter((e) => e.bersaglio?.startsWith('abil:')).map((e) => e.bersaglio.slice(5)));
    for (const a of abilToccate) resoconto(a, per('abilita', 'abil:' + a));
    if (!abilToccate.size || per('abilita').length) resoconto('Tutte le abilità', per('abilita'));

    const numAttacchi = bab >= 1 ? Math.min(4, 1 + Math.floor((bab - 1) / 5)) : 1;
    const bonusColpire = cumula(per('colpire'));
    const bonusDanni = cumula(per('danni'));
    const invStudio = d.investigatore?.studio ? investigatoreDi(d).studio : 0;
    const comb = attaccoCombattimento(d, m);
    const armi = d.armi.map((a) => {
      const mischia = a.tipo !== 'distanza';
      // Accuratezza dell'Intrepido: Arma Accurata con le armi da mischia perforanti leggere o a una mano
      const daIntrepido = !!intr && armaIntrepido(a);
      const usaDes = !mischia || a.accurata || daIntrepido;
      // Arma magica (+N a colpire e danni) o perfetta (+1 a colpire): bonus di potenziamento, che non si somma
      // con altri potenziamenti ai tiri per colpire (es. un incantesimo)
      const me0 = armaEffettiva(a);
      // Arma Consacrata (sacerdote guerriero) con il potenziamento attivo: +1 ogni 4 livelli, fino a +5 in tutto con quello dell'arma
      const potSg = sgd ? sgd.potArma(a) : 0;
      const me = comb.potenzia(a, potSg ? { ...me0, colpire: Math.max(me0.colpire, potSg), danni: Math.max(me0.danni, potSg) } : me0); // anche l'arma potenziata del magus
      const colpire = me.colpire ? cumula([...per('colpire'), { valore: me.colpire, tipo: 'potenziamento', fonte: a.nome || 'arma' }]) : bonusColpire;
      const danni = me.danni ? cumula([...per('danni'), { valore: me.danni, tipo: 'potenziamento', fonte: a.nome || 'arma' }]) : bonusDanni;
      const ta = talentiArma(d, a); // Arma Focalizzata / Specializzata sull'arma
      const ag = bonusAddestramentoArma(gu, a); // Addestramento nelle Armi (guerriero): colpo e danni
      const agi = daIntrepido ? intr.armi : 0; // Addestramento nelle Armi dell'Intrepido
      let colpo = bab + (usaDes ? m.DES : m.FOR) + t[1] + n(a.bonus) + colpire + ta.colpo + ag + agi;
      const bonusFor = a.carDanni === 'FOR15' ? (m.FOR > 0 ? Math.floor(m.FOR * 1.5) : m.FOR)
        : a.carDanni === 'FOR05' ? (m.FOR > 0 ? Math.floor(m.FOR / 2) : m.FOR)
          : a.carDanni === 'nessuno' ? 0 : m.FOR;
      // Addestramento nelle Armi da Fuoco (Pistolero): +DES ai danni con i tipi scelti
      const addestrata = pist && armaAddestrata(d.pistolero, a) ? m.DES : 0;
      let danniBonus = bonusFor + n(a.bonusDanni) + danni + me.malus + ta.danni + addestrata + ag + agi + (daIntrepido ? intr.colpoPreciso : 0);
      // Combattimento Studiato (investigatore): + ½ livello cognitivo al colpo in mischia e ai danni (di precisione) contro il bersaglio studiato
      if (mischia && invStudio) { colpo += invStudio; danniBonus += invStudio; }
      colpo += comb.colpo(mischia); // Punire il Bene, Incantesimi in Combattimento
      danniBonus += comb.danni(mischia); // sfida del cavaliere, Punire il Bene
      if (mischia && apPen) { colpo -= apPen; danniBonus += apMoltiplicatore(a) * apPen; }
      if (!mischia && mlPen) { colpo -= mlPen; danniBonus += 2 * mlPen; }
      if (mischia && speciale('maestria')) colpo -= pen;
      // Raffica dell'Attaccabrighe: −2 a tutti gli attacchi e attacchi in più (come Combattere con Due Armi, Migliorato all'8°, Superiore al 15°)
      const raffica = !!(att?.rafficaAttiva && mischia && att.armaRaffica(a));
      if (raffica) colpo -= 2;
      // Raffica del Monaco: i livelli da monaco valgono come BAB pieno, −2 e attacchi in più
      const raffMon = !raffica && !!(mon?.raffica && (mischia || mon.zen) && mon.armaRaffica(a));
      if (raffMon) colpo += mon.bab - 2;
      const nAtt = raffMon ? Math.min(4, 1 + Math.floor((Math.max(1, bab + mon.bab) - 1) / 5)) : numAttacchi;
      // Furia Focalizzata: con un'arma a due mani il primo attacco del turno non subisce la penalità di Attacco Poderoso
      const furia = mischia && apPen && aDueMani(a) && haTalento(d, 'Furia Focalizzata') ? apPen : 0;
      // Artigli del Morfico: due attacchi naturali al bonus pieno, o la Furia del Morfico con uno solo
      const artigli = comb.artigli(a);
      const iter = artigli && !(artigli.furia && artigli.mo.furia) ? [colpo, colpo]
        : Array.from({ length: artigli ? artigli.furia : nAtt }, (_, i) => colpo - i * 5 + (i === 0 ? furia : 0));
      if (raffica) iter.push(...Array.from({ length: att.extraRaffica }, (_, i) => colpo - i * 5));
      if (raffMon) iter.push(...Array.from({ length: mon.extraRaffica }, (_, i) => colpo - i * 5));
      const sequenza = iter.sort((x, y) => y - x).map(segno).join('/');
      colpo += furia; // il dado tira il primo attacco
      // Arma consacrata: dado del danno sacro se più alto di quello dell'arma
      let dadoArma = sgd && sgd.consacrata(a) && mediaDadoSacro(sgd.dado) > mediaDadoSacro(a.danni || '1d4') ? sgd.dado : a.danni || '1d4';
      // Attaccabrighe: dado del colpo senz'armi per livello e taglia; dal 5° le armi da combattimento ravvicinato usano quello di 4 livelli prima, se maggiore
      const dadoAtt = att ? att.dadoPer(a) : '';
      if (dadoAtt && mediaDadoSacro(dadoAtt) > mediaDadoSacro(dadoArma)) dadoArma = dadoAtt;
      if (mon && mischia && eSenzArmi(a) && mediaDadoSacro(mon.dado) > mediaDadoSacro(dadoArma)) dadoArma = mon.dado; // colpo senz'armi del Monaco
      const dadoNinja = mischia ? comb.dado(a) : ''; // Padronanza del Combattimento Senz'Armi (Ninja)
      if (dadoNinja && mediaDadoSacro(dadoNinja) > mediaDadoSacro(dadoArma)) dadoArma = dadoNinja;
      if (artigli) dadoArma = artigli.dado;
      return { id: a.id, colpo, sequenza, raffica: raffica || raffMon, danni: `${dadoArma}${fmtMod(danniBonus)}`, consacrata: !!(sgd && sgd.consacrata(a)), critico: artigli?.L >= 17 ? artigli.critico : critIntrepido(ta.criticoMigliorato || (daIntrepido && intr.armi > 0) ? critRaddoppiato(a.critico || '20/×2') : a.critico || '20/×2', daIntrepido && intr.L >= 20) };
    });

    const pesoMonete = (n(d.monete.mp) + n(d.monete.mo) + n(d.monete.ma) + n(d.monete.mr)) / 100;
    // Pesa solo ciò che il personaggio porta (indossato e zaino), non cavallo, casa, borse extradimensionali…
    const portato = (o) => !window.Luoghi || window.Luoghi.porta(o, d);
    const peso = d.oggetti.filter(portato).reduce((a, o) => a + n(o.peso) * (o.qta === '' || o.qta == null ? 1 : n(o.qta)), 0)
      + d.armi.reduce((a, x) => a + armaEffettiva(x).peso, 0) + d.armature.reduce((a, x) => a + armaturaEffettiva(x).peso, 0) + pesoMonete
      + (window.Luoghi?.pesoBorse ? window.Luoghi.pesoBorse(d) : 0); // le borse conservanti pesano secondo il tipo
    let f = Math.max(0, Math.floor(punteggio.FOR));
    let molt = 1;
    while (f > 29) { f -= 10; molt *= 4; }
    const pesante = (PESANTE_LB[f] * molt * t[3]) / 2;
    const leggero = Math.floor(pesante / 3);
    const medio = Math.floor((pesante * 2) / 3);
    const livelloCarico = peso <= leggero ? 'leggero' : peso <= medio ? 'medio' : peso <= pesante ? 'pesante' : 'oltre il massimo';
    const valoreMonete = n(d.monete.mp) * 10 + n(d.monete.mo) + n(d.monete.ma) / 10 + n(d.monete.mr) / 100;

    const g = n(d.mitico.grado);
    const dm = datiMitici(d);
    const mitico = { grado: g, max: dm.max, impeto: dm.impeto };

    // Punti ferita: massimo del dado al 1° livello, poi media (dado/2 + 1) o massimo
    const pc = d.pfCalc;
    let dadi = 0;
    let dadiMassimi = 0; // tutti i dadi vita al massimo (serve ai PF «massimi» del famiglio)
    let primo = true;
    for (const cl of d.classi) {
      const dv = n(cl.dv) || 8;
      dadiMassimi += dv * n(cl.livello);
      for (let i = 0; i < n(cl.livello); i++) {
        if (primo) { dadi += dv; primo = false; } else dadi += pc.metodo === 'massimo' ? dv : Math.floor(dv / 2) + 1;
      }
    }
    const pfCos = m.COS * liv;
    const pfPref = n(pc.preferita);
    // Robustezza: spuntata a mano o data dal segreto Salute segreta del Maestro del Sapere
    const pfRob = pc.robustezza || haSegreto(d, 'robustezza') || haTalento(d, 'Robustezza') ? Math.max(3, liv) : 0;
    const pfMit = g * (PF_MITICI[d.mitico.percorso] || 0);
    const pfVar = n(pc.varie) + pfMorfico(d) * liv; // Morfico, forma minore del Ghiottone: +1 per dado vita
    const pfAuto = Math.max(liv, dadi + pfCos + pfPref + pfRob + pfMit + pfVar);
    // PNG o mostro senza classi (PNG veloce): niente dadi vita da cui calcolare, il massimo si scrive a mano
    const pfMax = pc.auto && !pngVeloce(p, d) ? pfAuto : n(d.pf.max);
    const pfMaxMassimo = pc.auto && !pngVeloce(p, d) ? Math.max(liv, dadiMassimi + pfCos + pfPref + pfRob + pfMit + pfVar) : pfMax;
    const pfDett = [`dadi vita ${dadi}`, `COS ${segno(pfCos)}`, pfPref ? `classe preferita +${pfPref}` : '', pfRob ? `Robustezza +${pfRob}` : '',
      pfMit ? `mitico +${pfMit}` : '', pfVar ? `varie ${segno(pfVar)}` : ''].filter(Boolean).join(' · ');
    const pfAtt = d.pf.attuali === '' || d.pf.attuali == null ? pfMax : n(d.pf.attuali);

    const incantatori = d.incantatori.map((inc) => {
      const mm = m[inc.car] ?? 0;
      const punteggioCar = punteggio[inc.car] ?? 10;
      const classe = nomeClasse(inc.classe);
      // Con la tabella automatica gli slot base vengono dalla tabella della classe (wiki) e dal livello di classe
      const auto = !!(inc.auto && classe && TABELLE.classi[classe]);
      // Livelli di classi di prestigio che fanno avanzare gli incantesimi di questa classe
      const livPrestigio = livelliIncPrestigio(d, inc.id);
      const livClasse = classe ? livelloClasse(d, classe) + livPrestigio : 0;
      // Scoperta arcana / ulteriore (Maestro del Sapere): un incantesimo bonus di 1° / 2° livello
      const bonusScoperta = (L) => (incScopertaMS(d) === inc.id && ((L === 1 && haSegreto(d, 'inc1')) || (L === 2 && haSegreto(d, 'inc2'))) ? 1 : 0);
      const cl = auto ? Math.max(0, livClasse - (CL_MENO_3.has(classe) ? 3 : 0)) : n(inc.livello);
      // Conosciuti contati sul limite della classe (quelli di Incantesimi Aggiuntivi sono in più)
      const noti = (inc.incantesimi || []).filter((s) => !s.talentoId && !s.stirpe && !s.alleato).reduce((a, s) => { a[n(s.livello)] = (a[n(s.livello)] || 0) + 1; return a; }, {});
      const livelli = [];
      for (let L = 0; L <= 9; L++) {
        const b = auto ? TABELLE.alGiorno(classe, livClasse, L) : (inc.slot?.[L]?.base ?? '');
        const disponibile = b !== '';
        const bonus = disponibile ? TABELLE.bonus(mm, L) + bonusScoperta(L) : 0;
        // Chierici e druidi con un dominio hanno uno slot in più per ogni livello (solo incantesimi di dominio)
        const dominio = disponibile && L > 0 && slotDominio(d, inc.classe) ? 1 : 0;
        // I maghi specialisti hanno uno slot in più per livello, per incantesimi della propria scuola
        const scuola = disponibile && L > 0 && slotScuola(d, inc.classe) ? 1 : 0;
        // Per lanciare un incantesimo serve un punteggio di almeno 10 + livello dell'incantesimo
        // (anche per i trucchetti e le orazioni: con meno di 10 non si lancia nulla)
        const troppoAlto = disponibile && punteggioCar < 10 + L;
        // Arcanista: il limite degli incantesimi preparati è nella stessa tabella (colonna «conosciuti»)
        const conosciuti = auto && (inc.tipo === 'spontanei' || ibrido(inc)) ? TABELLE.conosciuti(classe, livClasse, L) : '';
        livelli.push({ L, base: b, bonus, dominio, scuola, troppoAlto, conosciuti, noti: noti[L] || 0,
          tot: disponibile && !troppoAlto ? n(b) + bonus + dominio + scuola : 0, cd: 10 + L + mm, usati: n(inc.slot?.[L]?.usati) });
      }
      return { id: inc.id, mod: mm, auto, cl, conc: cl + mm, livelli, livPrestigio };
    });

    return {
      base, punteggio, m, cosSenzaIra, liv, bab, ca, contatto, sorpresa, dettagli, desMax, penalita, fallimento, ts, init, bmc, dmc,
      abil, diClasse, daClasse, gradiSpesi, gradiDisp, armi, peso, leggero, medio, pesante, livelloCarico, valoreMonete,
      mitico, pfMax, pfMaxMassimo, pfAtt, pfDett, incantatori, cumuli, bonusColpire, bonusDanni, bonusAttivi: d.bonus.filter((b) => b.attivo).map((b) => b.nome),
      // Armature e scudi indossati, con il bonus effettivo (per la riga «Bonus attivi» in cima alla scheda)
      difeseIndossate: indossate.map((a) => `${a.nome || (a.tipo === 'scudo' ? 'Scudo' : 'Armatura')} (${a.tipo === 'scudo' ? 'scudo' : 'armatura'} ${segno(n(a.bonus))})`),
      proveCar: cumula(per('proveCar')), // bonus alle prove di caratteristica (es. Forza per sfondare una porta)
    };
  }

  // Valori calcolati da mostrare, indicizzati per chiave (aggiornati a ogni modifica senza ridisegnare)
  function mappa(c) {
    const o = { ...valoriSoffio(c) };
    for (const s of CARS) {
      o['mod:' + s] = segno(c.m[s]);
      o['prova:' + s] = n(c.proveCar) ? `prova ${segno(c.m[s] + n(c.proveCar))}` : '';
      o['eff:' + s] = c.punteggio[s] !== c.base[s] ? `→ ${c.punteggio[s]}` : '';
    }
    Object.assign(o, {
      liv: String(c.liv), bab: segno(c.bab), ca: String(c.ca), contatto: String(c.contatto), sorpresa: String(c.sorpresa),
      init: segno(c.init), bmc: segno(c.bmc), dmc: String(c.dmc),
      caNota: [c.desMax !== null ? `DES max ${segno(c.desMax)}` : '', c.penalita ? `penalità armatura −${c.penalita}` : '', c.fallimento ? `fallimento incantesimi ${c.fallimento}%` : ''].filter(Boolean).join(' · '),
      gradi: `${c.gradiSpesi} / ${c.gradiDisp}`, gradiMax: String(c.liv),
      peso: `${kg(c.peso)} kg`, carico: `${c.livelloCarico} (leggero ≤ ${kg(c.leggero)} · medio ≤ ${kg(c.medio)} · pesante ≤ ${kg(c.pesante)} kg)`,
      monete: `${kg(c.valoreMonete)} mo`,
      'mitico:max': String(c.mitico.max), 'mitico:impeto': c.mitico.impeto,
      pfmax: String(c.pfMax), pfdett: c.pfDett, pfatt: String(c.pfAtt),
      bonusAttivi: [...c.difeseIndossate, ...c.bonusAttivi].join(', ') || 'nessuno',
      'dett:ca': `CA: ${c.dettagli?.ca || ''} · contatto: ${c.dettagli?.contatto || ''}`, 'dett:init': c.dettagli?.init || '', 'dett:bmc': c.dettagli?.bmc || '',
    });
    for (const [k] of TS) {
      const t = c.ts[k];
      o['dett:ts:' + k] = t.dett || '';
      Object.assign(o, { ['ts:' + k]: segno(t.tot), ['tsb:' + k]: segno(t.base), ['tscar:' + k]: segno(t.car), ['tsbon:' + k]: segno(t.bonus) });
      for (const x of t.cond) o[`tsc:${k}:${x.id}`] = segno(x.tot);
    }
    for (const [k, v] of Object.entries(c.abil)) o['abil:' + k] = segno(v);
    for (const a of c.armi) { o[`arma:${a.id}:colpo`] = a.sequenza; o[`arma:${a.id}:danni`] = `${a.danni} (${a.critico})`; }
    for (const inc of c.incantatori) {
      o[`inc:${inc.id}:conc`] = segno(inc.conc);
      o[`inc:${inc.id}:cl`] = String(inc.cl);
      for (const l of inc.livelli) {
        o[`inc:${inc.id}:bonus:${l.L}`] = (l.bonus ? '+' + l.bonus : '—') + (l.dominio ? ' +1D' : '') + (l.scuola ? ' +1S' : '');
        o[`inc:${inc.id}:tot:${l.L}`] = l.base === '' ? '—' : l.troppoAlto ? '✕' : String(l.tot);
        o[`inc:${inc.id}:base:${l.L}`] = l.base === '' ? '—' : String(l.base);
        o[`inc:${inc.id}:cd:${l.L}`] = String(l.cd);
      }
    }
    return o;
  }

  function aggiorna(p) {
    const r = ctx.regDi(p);
    const c = calcola(p, r);
    const valori = mappa(c);
    document.querySelectorAll('[data-calc]').forEach((el) => {
      if (el.dataset.calc in valori) el.textContent = valori[el.dataset.calc];
    });
    const sp = document.querySelector('[data-gradi-avviso]');
    if (sp) sp.classList.toggle('oltre', c.gradiSpesi > c.gradiDisp);
    // Lingue: cambiando INT o i gradi di Linguistica cambia quante se ne possono scegliere
    const corpoL = document.querySelector(`[data-lingue-corpo="${p.id}"]`);
    if (corpoL && !corpoL.contains(document.activeElement)) {
      const d = dati(p);
      corpoL.outerHTML = sezioneLingue(p, d, c);
      const l = lingueDi(d, c);
      const conto = document.querySelector('[data-lingue-conto]');
      if (conto) { conto.textContent = l.iniziali.length + l.scelte.length; conto.className = l.scelte.length > l.max ? 'oltre' : 'muto'; }
    }
    // L'elenco dei talenti (se aperto) segue caratteristiche, gradi, talenti presi…
    clearTimeout(aggiorna.timer);
    aggiorna.timer = setTimeout(() => {
      const box = document.getElementById('elenco-talenti');
      if (box && box.closest('details')?.open && box.dataset.pg === p.id) box.innerHTML = listaTalentiHtml(p);
    }, 300);
  }

  // =====================================================================
  // Divinità e domini
  // =====================================================================
  const divinitaDi = (d) => FEDE.divinita[d.fede?.divinita] || null;

  // Domini o benedizioni concessi dalle classi del personaggio (uno "slot" ciascuno)
  function slotFede(d) {
    const spec = [];
    for (const cl of d.classi) {
      const k = nomeClasse(cl.nome);
      const def = CLASSI_DOMINI[k];
      const quanti = k === 'Sacerdote Guerriero' && (cl.archetipi || []).includes('Comandante Divino') ? 0
        : k === 'Sacerdote Guerriero' && (cl.archetipi || []).includes('Sacerdote della Forgia') ? 1 : def?.n;
      if (def) for (let i = 0; i < quanti; i++) spec.push({ classe: k, livello: n(cl.livello), ...def, fisso: def.fissi?.[i] || null });
    }
    while (d.fede.slot.length < spec.length) d.fede.slot.push({ dominio: '', sotto: '' });
    // Domini fissi della classe (Cavaliere Benedetto di Aroden): sempre quelli, con il loro sottodominio
    spec.forEach((s, i) => { if (s.fisso) d.fede.slot[i] = { dominio: s.fisso[0], sotto: s.fisso[1] }; });
    return spec.map((s, i) => ({ ...s, i, scelta: d.fede.slot[i] }));
  }
  // Ha uno slot di dominio in più per livello? (chierico/druido con un dominio scelto)
  function slotDominio(d, classeInc) {
    const k = nomeClasse(classeInc);
    return !!k && slotFede(d).some((s) => s.classe === k && s.incantesimi && s.scelta.dominio);
  }
  const stessoNome = (a, b) => { const x = norm(a), y = norm(b); return x === y || (y.length >= 5 && x.slice(0, 5) === y.slice(0, 5)); };
  function dominiAmmessi(sc, dio, altri) {
    const fonte = sc.tipo === 'benedizione' ? FEDE.benedizioni : FEDE.domini;
    const lista = sc.natura ? [...DOMINI_NATURA, ...Object.keys(NATURA.DOMINI)] : dio ? dio.domini.filter((x) => fonte[x]) : Object.keys(fonte).filter((x) => !fonte[x].druido);
    return lista.filter((x) => !altri.includes(x));
  }
  function sottodominiAmmessi(dominio, dio) {
    const dom = FEDE.domini[dominio];
    if (!dom) return [];
    const tutti = Object.keys(dom.sottodomini);
    // Se il wiki non indica i sottodomini della divinità, li proponiamo tutti
    if (!dio || !dio.sottodomini.length) return tutti;
    return tutti.filter((s) => dio.sottodomini.some((x) => stessoNome(x, s)));
  }
  // Poteri effettivi: quelli del dominio, con le sostituzioni del sottodominio scelto
  function poteriSlot(sc) {
    const iq = INQUISIZIONI[inquisizioneDi(sc.scelta.dominio)];
    if (iq) return iq.poteri.map(([nome, tipo, livello, testo]) => ({ nome, tipo, livello, testo }));
    const dom = FEDE.domini[sc.scelta.dominio];
    if (!dom || sc.tipo !== 'dominio') return [];
    const sub = dom.sottodomini[sc.scelta.sotto];
    return dom.poteri.map((pt) => sub?.poteri.find((x) => x.sostituisce === pt.nome) || pt);
  }
  function incantesimiSlot(sc) {
    if (inquisizioneDi(sc.scelta.dominio)) return [];
    const dom = FEDE.domini[sc.scelta.dominio];
    if (!dom || !sc.incantesimi) return [];
    const sub = dom.sottodomini[sc.scelta.sotto];
    return dom.incantesimi.map((nome, i) => sub?.incantesimi[i + 1] || nome);
  }

  // ---- Info point: dati subito, descrizione letta dal wiki ----
  function apriInfo(titolo, corpoHtml, pagina, estrai, sito = 'pf1') {
    document.getElementById('info-overlay')?.remove();
    const ov = document.createElement('div');
    ov.id = 'info-overlay';
    ov.innerHTML = `<div class="info-box" role="dialog" aria-label="${esc(titolo)}">
        <div class="info-testa"><h2>${esc(titolo)}</h2><button class="btn-x" data-azione="pf1-chiudi-info" title="Chiudi">×</button></div>
        <div class="info-corpo">${corpoHtml}</div>
        <div class="info-wiki"><span class="muto">Caricamento della descrizione dal wiki…</span></div>
        <div class="info-piede"><a href="${esc((sito === 'sf' ? 'https://starfinder.altervista.org/wiki/' : sito === 'dnd' ? 'https://dungeonsanddragons.fandom.com/it/wiki/' : FEDE.wiki) + pagina)}" target="_blank" rel="noopener">Apri la pagina completa su ${sito === 'sf' ? 'Absalom Outsider' : sito === 'dnd' ? 'il wiki di D&amp;D' : 'Golarion Insider'} ↗</a></div>
      </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    // Senza pagina del wiki italiano (es. regole solo in inglese): solo i dati, con un link alla fonte
    if (!pagina) {
      ov.querySelector('.info-wiki').remove();
      const piede = ov.querySelector('.info-piede');
      if (sito && /^https:\/\//.test(sito)) piede.innerHTML = `<a href="${esc(sito)}" target="_blank" rel="noopener">Apri la fonte in inglese ↗</a>`; else piede.remove();
      return;
    }
    ctx.wiki(pagina, sito).then((html) => {
      const box = ov.querySelector('.info-wiki');
      const testo = estrai(new DOMParser().parseFromString(html, 'text/html'));
      box.textContent = '';
      if (!testo) { box.innerHTML = '<span class="muto">Nessuna descrizione trovata nella pagina.</span>'; return; }
      // Solo testo semplice: niente HTML preso dal sito
      for (const par of testo.split(/\n{2,}/)) { const el = document.createElement('p'); el.textContent = par; box.appendChild(el); }
      const fonte = document.createElement('p');
      fonte.className = 'muto info-fonte';
      fonte.textContent = sito === 'dnd' ? 'Testo letto ora dal wiki Fandom italiano di D&D (dungeonsanddragons.fandom.com), wiki di appassionati.' : sito === 'sf' ? 'Testo letto ora da Absalom Outsider (starfinder.altervista.org), wiki non ufficiale di appassionati.' : 'Testo letto ora da Golarion Insider (golarion.altervista.org), wiki non ufficiale di appassionati.';
      box.appendChild(fonte);
    }).catch((err) => {
      // Gli errori dall'app arrivano con un prefisso tecnico ("Error invoking remote method…"): si mostra solo il motivo
      const motivo = String(err.message || err).replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '');
      ov.querySelector('.info-wiki').innerHTML = /verifica/i.test(motivo)
        ? `<span class="oltre">⚠ Il wiki in questo momento chiede una verifica anti-bot che l'app non può fare: la descrizione si legge aprendo la pagina nel browser con il link qui sotto.</span>`
        : `<span class="muto">Descrizione non disponibile (${esc(motivo)}): usa il link qui sotto.</span>`;
    });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.getElementById('info-overlay')?.remove(); });
  const blocchiTesto = (doc) => [...(doc.querySelector('#mw-content-text')?.querySelectorAll('h2, h3, h4, p, li, dd, dt') || [])]
    .filter((el) => !el.closest('#toc, .toc, table')).map((el) => el.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const estraiDivinita = (doc) => blocchiTesto(doc).filter((r) => r.length > 80).slice(0, 4).join('\n\n');
  // Testo dei due poteri di una benedizione dalla pagina «Sacerdote Guerriero/Benedizioni»
  const estraiBenedizione = (nome) => (doc) => {
    const righe = blocchiTesto(doc);
    const i = righe.findIndex((r) => /^Benedizione/.test(r) && norm(r).endsWith(norm(nome)));
    if (i < 0) return '';
    const fine = righe.findIndex((r, k) => k > i && /^Benedizione /.test(r) && r.length < 45);
    return righe.slice(i + 1, fine > i ? fine : i + 5).join('\n\n');
  };
  // Testo di una voce di una pagina lunga (titolo con l'ancora indicata), fino al titolo successivo
  const estraiSezione = (ancora, fine = /^H[1-4]$/) => (doc) => {
    const h = doc.getElementById(ancora)?.closest('h2, h3, h4');
    if (!h) return '';
    const out = [];
    for (let el = h.nextElementSibling; el && !fine.test(el.tagName); el = el.nextElementSibling) {
      const t = el.textContent.replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
    }
    return out.join('\n\n');
  };
  const testoDominio = (dom, sotto) => (dom.ancora ? estraiSezione(dom.ancora) : estraiDominio(sotto)); // i domini del druido stanno tutti in una pagina
  const estraiDominio = (sotto) => (doc) => {
    const righe = blocchiTesto(doc);
    const i = righe.findIndex((r) => /^Poteri Concessi/i.test(r));
    const j = righe.findIndex((r, k) => k > i && /^Incantesimi di Dominio/i.test(r));
    let out = i >= 0 ? righe.slice(i, j > i ? j : i + 6) : [];
    if (sotto) {
      const s = righe.findIndex((r) => /^Sottodominio/i.test(r) && norm(r).includes(norm(sotto)));
      if (s >= 0) {
        const e = righe.findIndex((r, k) => k > s && /^Sottodominio/i.test(r));
        out = out.concat(righe.slice(s, e > s ? e : s + 8));
      }
    }
    return out.join('\n\n');
  };
  // Dati tecnici dell'incantesimo dalla copia locale di Golarion (src/pf1-incantesimi-scheda.js): ci sono anche nel kit web,
  // dove la descrizione dal wiki non si può leggere
  const ETICHETTE_SCHEDA = ['Tempo di lancio', 'Componenti', 'Raggio di azione', 'Bersaglio', 'Area', 'Effetto', 'Bersaglio, area o effetto', 'Durata', 'Tiro salvezza', 'Resistenza agli incantesimi'];
  const datiTecnici = (nome) => { const r = (window.PF1_INCANTESIMI_SCHEDA || {})[nome]; return r ? ETICHETTE_SCHEDA.map((e, i) => [e, r[i]]).filter(([, v]) => v) : []; };
  const fatto = (etichetta, valore) => (valore ? `<div class="info-fatto"><span class="muto">${etichetta}</span><span>${esc(valore)}</span></div>` : '');

  function sezioneFede(p, d, c) {
    const dio = divinitaDi(d);
    const id = p.id;
    const voci = (principale, morta = false) => Object.values(FEDE.divinita).filter((x) => x.principale === principale && !!x.morta === morta)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((x) => [x.nome, `${x.nome} (${x.allineamento})`]);
    const scelta = `<label>Divinità <select data-pf1="fede|divinita" data-id="${id}" data-ridisegna-pf1>
        <option value="">— nessuna —</option>
        <optgroup label="Divinità principali">${opz(voci(true), d.fede.divinita)}</optgroup>
        <optgroup label="Altre divinità del Mare Interno">${opz(voci(false), d.fede.divinita)}</optgroup>
        <optgroup label="Divinità morte">${opz(voci(false, true), d.fede.divinita)}</optgroup>
      </select></label>`;
    const slots = slotFede(d);
    const classiPg = d.classi.map((cl) => nomeClasse(cl.nome)).filter(Boolean);
    const all = siglaAllineamento(p.campi?.Allineamento);
    const avviso = dio && all && classiPg.some((k) => CLASSI_ALLINEAMENTO.has(k)) && !dio.chierici.includes(all)
      ? `<div class="avviso-fede">⚠ Allineamento ${all}: per ${esc(dio.nome)} chierici, inquisitori e sacerdoti guerrieri devono essere ${dio.chierici.join(', ')}</div>` : '';
    const schedaDio = dio ? `<div class="fede-dio">
        <div class="pf-riga"><b class="fede-nome">${esc(dio.nome)}</b> <span class="badge">${esc(dio.allineamento)}</span> <span class="muto">${esc(dio.rango)}</span>
          <button class="btn-piccolo" data-azione="pf1-info-divinita" data-nome="${esc(dio.nome)}">ℹ Info point</button></div>
        ${dio.sfere ? `<div class="muto">${esc(dio.sfere)}</div>` : ''}
        <div class="fede-righe">
          <div><span class="muto">Arma preferita</span> <b>${esc(dio.arma || '—')}</b>
            ${dio.arma ? `<button class="btn-piccolo" data-azione="pf1-arma-divinita" data-id="${id}" title="Aggiunge l'arma agli attacchi con danni e critico">+ agli attacchi</button>` : ''}</div>
          <div><span class="muto">Domini</span> ${esc(dio.domini.join(', ') || '—')}</div>
          <div><span class="muto">Sottodomini</span> ${esc(dio.sottodomini.join(', ') || 'non indicati dal wiki')}</div>
          <div><span class="muto">Allineamenti dei chierici</span> ${esc(dio.chierici.join(', '))}</div>
        </div>
        ${avviso}
      </div>` : '';

    const righe = slots.map((sc) => {
      const altri = slots.filter((o) => o.i !== sc.i && o.classe === sc.classe).map((o) => o.scelta.dominio);
      const ammessi = dominiAmmessi(sc, dio, altri);
      const correnti = [...new Set([...ammessi, ...(sc.scelta.dominio ? [sc.scelta.dominio] : [])])];
      const inqScelta = inquisizioneDi(sc.scelta.dominio);
      const conInq = sc.classe === 'Inquisitore';
      const inqAmm = conInq ? inquisizioniAmmesse(dio) : [];
      const inqTutte = [...new Set([...inqAmm, ...(inqScelta ? [inqScelta] : [])])];
      const correntiDom = correnti.filter((x) => !inquisizioneDi(x));
      const opzDom = conInq
        ? `<option value="">— scegli —</option><optgroup label="Domini">${opz(correntiDom.map((x) => [x, ammessi.includes(x) ? x : x + ' ⚠ non concesso']), sc.scelta.dominio)}</optgroup>
          <optgroup label="Inquisizioni (al posto del dominio)">${opz(inqTutte.map((x) => [PREF_INQ + x, `Inquisizione: ${x}${inqAmm.includes(x) ? '' : ' ⚠ non concessa'}`]), sc.scelta.dominio)}</optgroup>`
        : `<option value="">— scegli —</option>${opz(correnti.map((x) => [x, ammessi.includes(x) ? x : x + ' ⚠ non concesso']), sc.scelta.dominio)}`;
      const base = `fede|slot|${sc.i}`;
      const sottos = sc.tipo === 'dominio' && sc.scelta.dominio ? sottodominiAmmessi(sc.scelta.dominio, dio) : [];
      const testa = `<div class="pf-riga">
          <span class="fede-etich">${sc.tipo === 'benedizione' ? 'Benedizione' : conInq ? 'Dominio o inquisizione' : 'Dominio'} · ${esc(sc.classe)} ${sc.livello}</span>
          ${sc.fisso ? `<b>${esc(sc.fisso[0])}</b> <span class="muto">sottodominio</span> <b>${esc(sc.fisso[1])}</b> <small class="muto">(fissi per la classe)</small>` : `<select data-pf1="${base}|dominio" data-id="${id}" data-ridisegna-pf1>${opzDom}</select>`}
          ${sottos.length && !sc.fisso ? `<label>Sottodominio <select data-pf1="${base}|sotto" data-id="${id}" data-ridisegna-pf1><option value="">— nessuno —</option>${opz(sottos.map((x) => [x, x]), sc.scelta.sotto)}</select></label>` : ''}
          ${sc.scelta.dominio && sc.tipo === 'dominio' ? `<button class="btn-piccolo" data-azione="${inqScelta ? 'pf1-info-inquisizione' : 'pf1-info-dominio'}" data-nome="${esc(inqScelta || sc.scelta.dominio)}" data-sotto="${esc(sc.scelta.sotto || '')}">📖 Testo dei poteri</button>` : ''}
          ${sc.scelta.dominio && sc.tipo === 'benedizione' ? `<button class="btn-piccolo" data-azione="pf1-info-benedizione" data-nome="${esc(sc.scelta.dominio)}">📖 Testo dei poteri</button>` : ''}
        </div>`;
      if (!sc.scelta.dominio) return `<div class="fede-slot">${testa}</div>`;
      if (sc.tipo === 'benedizione') {
        const b = FEDE.benedizioni[sc.scelta.dominio];
        if (!b) return `<div class="fede-slot">${testa}</div>`;
        return `<div class="fede-slot">${testa}<ul class="fede-poteri">
            <li><b>${esc(b.minore)}</b> <small class="muto">(potere minore)</small></li>
            <li class="${sc.livello < 10 ? 'non-ancora' : ''}"><b>${esc(b.maggiore)}</b> <small class="muto">(potere maggiore)</small> <small>dal 10° livello</small></li>
          </ul></div>`;
      }
      const poteri = poteriSlot(sc).map((pt) => `<li class="${pt.livello > sc.livello ? 'non-ancora' : ''}">
          <b>${esc(pt.nome)}</b> <small class="muto">(${esc(pt.tipo)})</small>
          ${pt.livello > 1 ? `<small>dal ${pt.livello}° livello</small>` : ''}
          ${pt.sostituisce ? `<small class="muto">— sostituisce ${esc(pt.sostituisce)}</small>` : ''}${pt.testo ? `<div class="muto">${esc(pt.testo)}</div>` : ''}</li>`).join('');
      const caster = d.incantatori.find((x) => nomeClasse(x.classe) === sc.classe);
      const ciCaster = caster && c.incantatori.find((x) => x.id === caster.id);
      const maxLiv = ciCaster ? Math.max(0, ...ciCaster.livelli.filter((l) => l.base !== '' && !l.troppoAlto).map((l) => l.L)) : Math.ceil(sc.livello / 2);
      const incantesimi = incantesimiSlot(sc).map((nome, i) => {
        const L = i + 1;
        const ok = L <= maxLiv;
        return `<div class="fede-inc${ok ? '' : ' non-ancora'}"><b>${L}°</b> <span>${esc(nome)}</span>
          ${ok && caster ? `<button class="btn-mini" data-azione="pf1-prepara-dominio" data-id="${id}" data-classe="${esc(sc.classe)}" data-livello="${L}" data-nome="${esc(nome)}" title="Aggiungi agli incantesimi">+</button>` : ''}</div>`;
      }).join('');
      return `<div class="fede-slot">${testa}
        ${inqScelta ? `<p class="muto pf-aiuto">Inquisizione al posto del dominio: niente incantesimi di dominio. CD dei poteri 10 + ½ livello da inquisitore + mod. SAG; LI delle capacità magiche pari al livello da inquisitore. Divinità: ${esc(INQUISIZIONI[inqScelta]?.divinita || '')}.</p>` : ''}
        <ul class="fede-poteri">${poteri}</ul>
        ${incantesimi ? `<div class="fede-inc-lista"><span class="muto">Incantesimi di dominio${caster ? ' (+ li aggiunge agli incantesimi)' : ''}:</span>${incantesimi}</div>` : ''}
      </div>`;
    }).join('');
    const nota = slots.length ? '' : '<p class="muto pf-aiuto">Domini e benedizioni compaiono qui se il personaggio è Chierico, Druido, Inquisitore o Sacerdote Guerriero. La divinità si può scegliere comunque.</p>';
    // Usi giornalieri delle benedizioni (in comune tra le due): 3 + metà livello da sacerdote guerriero
    const sg = slots.find((s) => s.tipo === 'benedizione');
    const usiBen = sg ? `<div class="fede-slot pf-riga">
        <span class="fede-etich">Benedizioni al giorno</span>
        <span class="pf-pallini">${pallini(3 + Math.floor(sg.livello / 2), n(d.fede.usiBenedizioni), `data-azione="pf1-uso-benedizione" data-id="${id}"`)}</span>
        <span class="muto">CD ${10 + Math.floor(sg.livello / 2) + c.m.SAG}</span>
      </div>` : '';
    return `<div class="pf-riga">${scelta}</div>${schedaDio}${usiBen}${righe}${nota}`;
  }

  // Pallini cliccabili per gli usi giornalieri (clic sull'ultimo pieno = lo libera)
  const pallini = (tot, usati, attr) => Array.from({ length: Math.max(0, tot) }, (_, i) =>
    `<button class="pallino${i < usati ? ' pieno' : ''}" ${attr} data-indice="${i}" title="Uso ${i + 1}"></button>`).join('');
  // Livelli di una classe. Il Maestro del Sapere Mod conta come Mago solo per l'accesso (prerequisiti di talenti e
  // classi, scoperte arcane): livelloAccesso; per tutto il resto vale il livello vero (livelloClasse).
  // Attaccabrighe (Addestramento Marziale): i suoi livelli contano come livelli da guerriero e da monaco per i talenti
  const CONTA_COME = { [MS_MOD]: ['Mago'], Attaccabrighe: ['Guerriero', 'Monaco'], Intrepido: ['Guerriero'] };
  const livelloClasse = (d, k) => d.classi.filter((cl) => nomeClasse(cl.nome) === k).reduce((a, cl) => a + n(cl.livello), 0);
  const livelloAccesso = (d, k) => d.classi.filter((cl) => { const x = nomeClasse(cl.nome); return x === k || !!CONTA_COME[x]?.includes(k); })
    .reduce((a, cl) => a + n(cl.livello), 0);

  // ---- Classi di prestigio da incantatore: "+1 livello di classe esistente" ----
  // Ogni livello di prestigio con quella voce conta come un livello in più per una classe da incantatore già posseduta
  // (incantesimi al giorno, conosciuti e livello dell'incantatore). Il Teurgo Mistico ne ha due: uno arcano e uno divino.
  function vociIncPrestigio(d) {
    const out = []; // { cl, k, tipo, livelli, dest }
    for (const cl of d.classi) {
      const v = PRESTIGIO[nomeClasse(cl.nome)] || PRESTIGIO[cl.nome];
      if (!v) continue;
      // "Incantesimi al giorno" o, per le classi degli alchimisti (es. Mastro Chimico), "Estratti al giorno"
      const col = (v.colonne || []).findIndex((x) => /^(incantesimi|estratti) al giorno$/i.test(x));
      if (col < 0) continue;
      const voci = [];
      for (let r = 0; r < Math.min(n(cl.livello), v.righe.length); r++) {
        String(v.righe[r][4 + col] || '').split('/').forEach((parte, k) => {
          if (!/\+\s*1 livello/i.test(parte)) return;
          const tipo = /arcan/i.test(parte) ? 'arcano' : /divin/i.test(parte) ? 'divino' : '';
          // "+1 livello di Alchimista": vale solo per quella classe
          const classe = nomeClasse((parte.match(/livello di ([A-ZÀ-Ý][\wÀ-ÿ' ]*?)\s*$/) || [])[1]) || '';
          if (!voci[k]) voci[k] = { cl, k, tipo, classe, livelli: 0 };
          voci[k].livelli++;
        });
      }
      for (const x of voci.filter(Boolean)) {
        const adatti = d.incantatori.filter((inc) => (x.classe ? nomeClasse(inc.classe) === x.classe : !x.tipo || (x.tipo === 'arcano' ? CLASSI_ARCANE : CLASSI_DIVINE).has(nomeClasse(inc.classe))));
        const scelto = cl.incPrestigio?.[x.k];
        x.adatti = adatti;
        x.dest = d.incantatori.some((inc) => inc.id === scelto) ? scelto : adatti[0]?.id || '';
        out.push(x);
      }
    }
    return out;
  }
  const livelliIncPrestigio = (d, incId) => vociIncPrestigio(d).filter((x) => x.dest === incId).reduce((a, x) => a + x.livelli, 0);

  // ---- Maestro del Sapere: segreti, sapienza, linguaggi bonus ----
  // Segreti (wiki, tabella "Segreti del Maestro del Sapere"): [requisito livello + mod. INT, nome, effetto, tipo]
  const SEGRETI_MS = [
    [1, 'Padronanza istantanea', '4 gradi in un\'abilità in cui il personaggio non ha gradi', 'gradi'],
    [2, 'Salute segreta', 'Robustezza come talento bonus', 'robustezza'],
    [3, 'Segreto della forza interiore', 'Bonus +2 ai TS su Volontà', 'volonta'],
    [4, 'Sapienza del vero vigore', 'Bonus +2 ai TS su Tempra', 'tempra'],
    [5, 'Conoscenza segreta dell\'elusività', 'Bonus +2 ai TS su Riflessi', 'riflessi'],
    [6, 'Trucco dell\'arma', 'Bonus +1 ai tiri per colpire', 'colpire'],
    [7, 'Trucco della schivata', 'Bonus di schivare +1 alla CA', 'ca'],
    [8, 'Conoscenza pratica', 'Un talento qualsiasi', 'talento'],
    [9, 'Scoperta arcana', '1 incantesimo bonus di 1° livello (come per un punteggio alto)', 'inc1'],
    [10, 'Scoperta arcana ulteriore', '1 incantesimo bonus di 2° livello (come per un punteggio alto)', 'inc2'],
  ];
  const MS = 'Maestro del Sapere';
  // Livelli che danno i privilegi del Maestro del Sapere (anche quelli della variante Mod)
  const livMS = (d) => livelloClasse(d, MS) + livelloClasse(d, MS_MOD);
  const segretoMS = (nome) => SEGRETI_MS.find((s) => s[1] === nome);
  const haSegreto = (d, tipo) => livMS(d) > 0 && (d.maestro?.segreti || []).some((nome) => segretoMS(nome)?.[3] === tipo);
  // Segreti a disposizione: 1° livello e poi ogni 2 (3°, 5°, 7°, 9°)
  const segretiDisponibiliMS = (liv) => Math.min(5, Math.ceil(liv / 2));
  // Incantatore che riceve gli incantesimi bonus delle scoperte arcane (quello scelto, o il primo)
  const incScopertaMS = (d) => (d.incantatori.some((x) => x.id === d.maestro?.incSegreto) ? d.maestro.incSegreto : d.incantatori[0]?.id || '');
  // Gradi gratuiti di Padronanza istantanea (non contano tra i gradi spesi)
  const gradiSegretiMS = (d) => (haSegreto(d, 'gradi') && d.maestro.padronanza ? { [d.maestro.padronanza]: 4 } : {});
  // Effetti sulla scheda: bonus dei segreti e Sapienza (+½ livello alle prove di Conoscenze)
  function effettiMaestro(d, abilita) {
    const liv = livMS(d);
    if (!liv) return [];
    const out = [];
    const fonte = (nome) => `${nome} (${MS})`;
    for (const nome of d.maestro?.segreti || []) {
      const s = segretoMS(nome);
      if (!s) continue;
      if (s[3] === 'volonta' || s[3] === 'tempra' || s[3] === 'riflessi') out.push({ ...E(s[3], 2), fonte: fonte(nome) });
      if (s[3] === 'colpire') out.push({ ...E('colpire', 1), fonte: fonte(nome) });
      if (s[3] === 'ca') out.push({ ...E('ca', 1, 'schivare'), fonte: fonte(nome) });
    }
    if (liv >= 2) {
      for (const a of abilita.filter((x) => /^Conoscenze \(/.test(x.nome))) out.push({ ...E('abil:' + a.nome, Math.floor(liv / 2)), fonte: fonte('Sapienza') });
    }
    return out;
  }
  function sezioneMaestro(p, d, c, r) {
    const id = p.id;
    const ms = d.maestro;
    const liv = livMS(d);
    const soglia = liv + c.m.INT;
    const tot = segretiDisponibiliMS(liv);
    const scelti = ms.segreti;
    const nomiAbil = abilitaScheda(r, d).map((a) => a.nome);
    const senzaGradi = nomiAbil.filter((a) => !n(d.abil[a]?.gradi) || a === ms.padronanza);
    const voci = SEGRETI_MS.map(([req, nome, effetto, tipo]) => {
      const preso = scelti.includes(nome);
      const no = req > soglia;
      const pieno = !preso && scelti.length >= tot;
      let extra = '';
      if (preso && tipo === 'gradi') extra = `<label class="ms-extra">Abilità <select data-pf1="maestro|padronanza" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ...senzaGradi.map((a) => [a, a])], ms.padronanza)}</select></label>`;
      if (preso && tipo === 'talento') {
        const t = d.capacita.find((x) => x.segretoMS === 'talento');
        extra = t ? `<span class="ms-extra">→ <b>${esc(t.nome)}</b> <small class="muto">(tra i talenti)</small></span>`
          : `<span class="ms-extra"><input list="ms-talenti" data-ms-talento placeholder="nome del talento"><button class="btn-mini" data-azione="ms-talento" data-id="${id}">Prendi</button></span>`;
      }
      if (preso && (tipo === 'inc1' || tipo === 'inc2') && d.incantatori.length > 1) {
        extra = `<label class="ms-extra">Per <select data-pf1="maestro|incSegreto" data-id="${id}" data-ridisegna-pf1>${opz(d.incantatori.map((x) => [x.id, x.classe || '?']), incScopertaMS(d))}</select></label>`;
      }
      return `<label class="riv alc-scop${(no || pieno) && !preso ? ' non-ancora' : ''}${preso ? ' presa' : ''}">
        <input type="checkbox" ${preso ? 'checked' : ''} ${(no || pieno) && !preso ? 'disabled' : ''} data-azione="ms-segreto" data-id="${id}" data-nome="${esc(nome)}">
        <span><b>${esc(nome)}</b> <small class="muto">(${req})</small><span class="ms-eff">${esc(effetto)}</span>${no && !preso ? ` <i class="alc-no">serve livello + INT ≥ ${req}</i>` : ''}</span>${extra}</label>`;
    }).join('');
    const nLing = (liv >= 4 ? 1 : 0) + (liv >= 8 ? 1 : 0);
    const lingue = Array.from({ length: nLing }, (_, i) => `<label>${i ? '8°' : '4°'} livello <input data-pf1="maestro|linguaggi|${i}" data-id="${id}" value="${esc(ms.linguaggi[i] || '')}" placeholder="linguaggio"></label>`).join('');
    const cap = [
      liv >= 2 ? `<li><b>Sapienza</b>: +${Math.floor(liv / 2)} (½ livello) a tutte le prove di Conoscenze, già sommato; si possono tentare anche senza gradi. Si somma a Conoscenze Bardiche.</li>` : '',
      liv >= 6 ? `<li><b>Sapienza Superiore</b> (Str): +10 di circostanza alle prove di Sapienza Magica per identificare le proprietà di un oggetto magico (Sapienza Magica ora: ${segno(c.abil['Sapienza Magica'] ?? 0)}, per identificare ${segno((c.abil['Sapienza Magica'] ?? 0) + 10)}).</li>` : '',
      liv >= 10 ? `<li><b>Vera Sapienza</b> (Str): 1 volta al giorno, effetto di <i>Conoscenza delle Leggende</i> (tempo di lancio 1 minuto) o di <i>Analizzare Dweomer</i>.
          <label class="pf-chk">${`<input type="checkbox" data-pf1="maestro|veraUsata" data-id="${id}" ${ms.veraUsata ? 'checked' : ''}>`} usata oggi</label></li>` : '',
    ].join('');
    return `<div class="alc-pannello">
        <h4>📚 Segreti <small class="${scelti.length > tot ? 'oltre' : 'muto'}">${scelti.length} / ${tot}</small>
          <small class="muto">al 1°, 3°, 5°, 7° e 9° livello · disponibili quelli fino a livello + INT = ${soglia} · non si sceglie lo stesso due volte</small></h4>
        <div class="riv-griglia alc-griglia ms-griglia">${voci}</div>
        <datalist id="ms-talenti">${TALENTI.voci.map((t) => `<option value="${esc(t.nome)}">`).join('')}</datalist>
      </div>
      ${cap ? `<ul class="ms-cap">${cap}</ul>` : '<p class="muto">Sapienza arriva al 2° livello.</p>'}
      ${nLing ? `<div class="pf-riga"><b>Linguaggi bonus</b> ${lingue}</div>` : '<p class="muto pf-aiuto">Linguaggi bonus: uno al 4° e uno all\'8° livello.</p>'}`;
  }

  // ---- Stregone: stirpi (dati in src/pf1-stirpi.js, dalla pagina «Stregone/Stirpi» del wiki) ----
  const STIRPI = window.PF1_STIRPI || [];
  const stirpeDi = (d) => STIRPI.find((s) => s.nome === d.stregone?.stirpe) || null;
  // Livello da cui si ottiene un incantesimo bonus della stirpe (3°, 5°, … 19°) -> livello dell'incantesimo (1°… 9°)
  const livIncStirpe = (livStregone) => (livStregone - 1) / 2;
  // Tipi a scelta per le stirpi che li chiedono: [nome, energia]
  const TIPI_STIRPE = {
    Draconica: [['Bianco', 'freddo'], ['Blu', 'elettricità'], ['Nero', 'acido'], ['Rosso', 'fuoco'], ['Verde', 'acido'], ['Argento', 'freddo'], ['Bronzo', 'elettricità'], ['Oro', 'fuoco'], ['Ottone', 'fuoco'], ['Rame', 'acido']],
    Elementale: [['Acqua', 'freddo'], ['Aria', 'elettricità'], ['Fuoco', 'fuoco'], ['Terra', 'acido']],
  };
  // Incantesimi bonus raggiunti: aggiunti tra i conosciuti dello stregone (segnati "stirpe", fuori dal limite);
  // cambiando stirpe o scendendo di livello quelli non più dovuti spariscono
  function sincronizzaStirpe(d) {
    const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Stregone');
    if (!inc) return;
    const st = stirpeDi(d);
    const liv = livelloClasse(d, 'Stregone');
    const dovuti = st ? st.inc.filter((x) => x.liv <= liv) : [];
    inc.incantesimi = inc.incantesimi || [];
    const prima = inc.incantesimi.length;
    inc.incantesimi = inc.incantesimi.filter((s) => !s.stirpe || dovuti.some((x) => norm(x.nome) === norm(s.nome)));
    for (const x of dovuti) {
      if (inc.incantesimi.some((s) => norm(s.nome) === norm(x.nome))) continue;
      inc.incantesimi.push({ id: uid(), nome: incantesimoDi(x.nome)?.nome || x.nome, livello: livIncStirpe(x.liv), preparati: '', lanciati: 0, note: `Stirpe ${st.nome}`, stirpe: true });
    }
    return inc.incantesimi.length !== prima;
  }
  // Cacciatore: tutti gli Evoca Alleato Naturale dei livelli che sa lanciare si aggiungono da soli ai conosciuti
  // (segnati "alleato", fuori dal limite; non si possono scambiare)
  function sincronizzaAlleati(d) {
    const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Cacciatore');
    if (!inc) return;
    const liv = livelloClasse(d, 'Cacciatore') + livelliIncPrestigio(d, inc.id);
    const dovuti = [];
    for (let L = 1; L <= 6; L++) if (TABELLE.alGiorno('Cacciatore', liv, L) !== '') dovuti.push([`Evoca Alleato Naturale ${ROMANI[L]}`, L]);
    inc.incantesimi = inc.incantesimi || [];
    inc.incantesimi = inc.incantesimi.filter((s) => !s.alleato || dovuti.some(([nome]) => norm(nome) === norm(s.nome)));
    for (const [nome, L] of dovuti) {
      if (inc.incantesimi.some((s) => norm(s.nome) === norm(nome))) continue;
      inc.incantesimi.push({ id: uid(), nome, livello: L, preparati: '', lanciati: 0, note: 'Cacciatore: conosciuto in più', alleato: true });
    }
  }
  // Usi al giorno di un potere della stirpe
  const usiPotereStirpe = (pt, liv, c) => ({ '3+CAR': Math.max(0, 3 + c.m.CAR), liv, 'round=liv': liv, 1: 1, 2: 2, 3: 3 }[pt.usi] || 0);
  // Testo di un potere dal wiki: la voce di elenco dentro la sezione della stirpe (i nomi si ripetono tra stirpi)
  const estraiPotereStirpe = (stirpe, potere) => (doc) => {
    const c = doc.querySelector('#mw-content-text .mw-parser-output') || doc.querySelector('#mw-content-text');
    const testa = (el) => (/^H[1-6]$/.test(el.tagName) ? el : el.classList?.contains('mw-heading') ? el.querySelector('h1,h2,h3,h4') : null);
    const tit = (h) => norm((h.querySelector('.mw-headline')?.textContent || h.textContent).replace(/\[modifica.*$/i, ''));
    let dentro = false;
    for (const el of [...(c?.children || [])]) {
      const h = testa(el);
      if (h && h.tagName === 'H2') { if (dentro) break; dentro = tit(h) === norm(stirpe); continue; }
      if (!dentro) continue;
      const li = [...el.querySelectorAll?.('li') || []].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find((t) => norm(t).startsWith(norm(potere) + ' (') || norm(t).startsWith(norm(potere) + ':'));
      if (li) return li;
    }
    return '';
  };
  function sezioneStirpe(p, d, c) {
    const id = p.id;
    const s = d.stregone;
    const st = stirpeDi(d);
    const liv = livelloClasse(d, 'Stregone');
    const scelta = `<div class="pf-riga"><label>Stirpe <select data-pf1="stregone|stirpe" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli la stirpe —'], ...STIRPI.map((x) => [x.nome, x.nome])], s.stirpe)}</select></label>
        ${st && TIPI_STIRPE[st.nome] ? `<label>${st.nome === 'Draconica' ? 'Drago' : 'Elemento'} <select data-pf1="stregone|tipo" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ...TIPI_STIRPE[st.nome].map(([k, en]) => [k, `${k} (${en})`])], s.tipo)}</select></label>` : ''}
        <a class="btn-piccolo" href="${esc(FEDE.wiki)}Stregone/Stirpi" target="_blank" rel="noopener" title="Pagina delle stirpi sul wiki">📖 Wiki</a></div>`;
    if (!st) return `${scelta}<p class="muto pf-aiuto">La stirpe si sceglie al 1° livello e dà un'abilità di classe, incantesimi bonus, una lista di talenti bonus, la magia della stirpe e cinque poteri (1°, 3°, 9°, 15°, 20° livello).</p>`;
    const tipo = TIPI_STIRPE[st.nome]?.find(([k]) => k === s.tipo);
    const abil = /qualsiasi/i.test(st.abil)
      ? `<label>Abilità di classe <select data-pf1="stregone|abil" data-id="${id}" data-ridisegna-pf1>${opz([['', '— quale Conoscenze? —'], ...KT.map((k) => [k, k])], s.abil)}</select></label>`
      : `<span>Abilità di classe: <b>${esc(st.abil)}</b> <small class="muto">(aggiunta alle abilità di classe)</small></span>`;
    const incs = st.inc.map((x) => `<li class="${x.liv <= liv ? 'presa' : 'futura'}"><b>${x.liv}°</b> ${esc(x.nome)} <small class="muto">(incantesimo di ${livIncStirpe(x.liv)}°${x.nota ? `; ${esc(x.nota)}` : ''})</small></li>`).join('');
    // Talenti bonus: uno al 7°, 13° e 19° livello, dalla lista della stirpe
    const dovuti = [7, 13, 19].filter((l) => l <= liv).length;
    const presi = st.talenti.filter((t) => d.capacita.some((x) => norm(x.nome) === norm(t) || baseTalento(x.nome) === baseTalento(t) && !/\(/.test(t)));
    const talenti = st.talenti.map((t) => {
      const preso = presi.includes(t);
      return `<span class="stirpe-tal${preso ? ' preso' : ''}">${preso ? '✓ ' : ''}${esc(t)}${!preso && TALENTI.talento(t.replace(/\s*\(.*$/, '')) ? ` <button class="btn-mini" data-azione="pf1-prendi-talento" data-id="${id}" data-nome="${esc(t.replace(/\s*\(.*$/, ''))}" data-scelta="${esc(sceltaTalento(t))}" title="Prendi questo talento">+</button>` : ''}</span>`;
    }).join('');
    const poteri = st.poteri.map((pt) => {
      const ok = pt.liv <= liv;
      const usi = ok ? usiPotereStirpe(pt, liv, c) : 0;
      const k = `${st.nome}:${pt.nome}`;
      return `<div class="stirpe-potere${ok ? '' : ' futuro'}">
        <b>${esc(pt.nome)}</b> <small class="muto">(${esc(pt.tipo)}, ${pt.liv}° livello${ok ? '' : ' — non ancora'})</small>
        <button class="btn-mini" data-azione="pf1-info-stirpe" data-stirpe="${esc(st.nome)}" data-nome="${esc(pt.nome)}" title="Descrizione dal wiki">i</button>
        ${usi ? `<span class="pf-pallini">${pallini(usi, n(s.usati[k]), `data-azione="pf1-uso-stirpe" data-id="${id}" data-chiave="${esc(k)}"`)}</span> <small class="muto">${pt.usi === 'round=liv' ? 'round' : pt.usi === 'liv' ? 'al giorno (pari al livello)' : 'al giorno'}</small>` : ''}
      </div>`;
    }).join('');
    return `${scelta}
      <div class="pf-riga">${abil}${tipo ? `<span>Energia della stirpe: <b>${esc(tipo[1])}</b></span>` : st && TIPI_STIRPE[st.nome] ? '<span class="oltre">⚠ scegli il tipo</span>' : ''}</div>
      <h4>Incantesimi bonus <small class="muto">si aggiungono da soli agli incantesimi conosciuti, oltre il limite della classe</small></h4>
      <ul class="stirpe-inc">${incs}</ul>
      <h4>Talenti bonus <small class="${presi.length < dovuti ? 'oltre' : 'muto'}">${dovuti ? `${Math.min(presi.length, dovuti)} / ${dovuti}` : 'dal 7° livello'} · uno al 7°, 13° e 19° livello dalla lista</small></h4>
      <div class="stirpe-talenti">${talenti}</div>
      <h4>Magia della stirpe</h4>
      <p class="stirpe-arcano">${esc(st.arcano)}</p>
      <h4>Poteri della stirpe <small class="muto">livello da stregone ${liv}</small></h4>
      ${poteri}
      <p class="muto pf-aiuto">Fonte: Golarion Insider, «Stregone/Stirpi». I poteri si leggono con «i»; gli usi si azzerano con il riposo.</p>`;
  }

  // ---- Iracondo di Stirpe: stirpi (dati in src/pf1-stirpi-iracondo.js, dalla pagina «Iracondo di Stirpe/Stirpi» del wiki) ----
  const STIRPI_IRA = window.PF1_STIRPI_IRACONDO || [];
  const stirpeIraDi = (d) => STIRPI_IRA.find((s) => s.nome === d.iracondo?.stirpe) || null;
  // Incantesimi bonus al 7°, 10°, 13°, 16° livello da iracondo -> incantesimi di 1°… 4° livello
  const livIncIra = (livIracondo) => (livIracondo - 4) / 3;
  const TALENTI_IRA = [6, 9, 12, 15, 18];
  // Usi al giorno di un potere: [dal livello, usi], vale l'ultima soglia raggiunta
  const usiPotereIra = (pt, liv) => (pt.usi || []).filter(([l]) => l <= liv).reduce((a, [, u]) => u, 0);
  function sincronizzaStirpeIra(d) {
    const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Iracondo di Stirpe');
    if (!inc) return;
    const st = stirpeIraDi(d);
    const liv = livelloClasse(d, 'Iracondo di Stirpe');
    const dovuti = st ? st.inc.filter((x) => x.liv <= liv) : [];
    inc.incantesimi = inc.incantesimi || [];
    inc.incantesimi = inc.incantesimi.filter((s) => !s.stirpe || dovuti.some((x) => norm(x.nome) === norm(s.nome)));
    for (const x of dovuti) {
      if (inc.incantesimi.some((s) => norm(s.nome) === norm(x.nome))) continue;
      inc.incantesimi.push({ id: uid(), nome: incantesimoDi(x.nome)?.nome || x.nome, livello: livIncIra(x.liv), preparati: '', lanciati: 0, note: `Stirpe ${st.nome}${x.nota ? ` (${x.nota})` : ''}`, stirpe: true });
    }
  }
  function sezioneStirpeIra(p, d, c) {
    const id = p.id;
    const s = d.iracondo;
    const st = stirpeIraDi(d);
    const liv = livelloClasse(d, 'Iracondo di Stirpe');
    const scelta = `<div class="pf-riga"><label>Stirpe <select data-pf1="iracondo|stirpe" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli la stirpe —'], ...STIRPI_IRA.map((x) => [x.nome, x.nome])], s.stirpe)}</select></label>
        ${st && TIPI_STIRPE[st.nome] ? `<label>${st.nome === 'Draconica' ? 'Drago' : 'Elemento'} <select data-pf1="iracondo|tipo" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ...TIPI_STIRPE[st.nome].map(([k, en]) => [k, `${k} (${en})`])], s.tipo)}</select></label>` : ''}
        <a class="btn-piccolo" href="${esc(FEDE.wiki)}Iracondo_di_Stirpe/Stirpi" target="_blank" rel="noopener" title="Pagina delle stirpi sul wiki">📖 Wiki</a></div>`;
    if (!st) return `${scelta}<p class="muto pf-aiuto">La stirpe si sceglie al 1° livello e dà poteri attivi durante l'ira di stirpe (1°, 4°, 8°, 12°, 16°, 20° livello), talenti bonus dal 6° livello e incantesimi bonus dal 7°.</p>`;
    const tipo = TIPI_STIRPE[st.nome]?.find(([k]) => k === s.tipo);
    const incs = st.inc.map((x) => `<li class="${x.liv <= liv ? 'presa' : 'futura'}"><b>${x.liv}°</b> ${esc(x.nome)} <small class="muto">(incantesimo di ${livIncIra(x.liv)}°${x.nota ? `; ${esc(x.nota)}` : ''})</small></li>`).join('');
    // Talenti bonus: uno al 6°, 9°, 12°, 15° e 18° livello, dalla lista della stirpe
    const dovuti = TALENTI_IRA.filter((l) => l <= liv).length;
    const presi = st.talenti.filter((t) => d.capacita.some((x) => norm(x.nome) === norm(t) || baseTalento(x.nome) === baseTalento(t) && !/\(/.test(t)));
    const talenti = st.talenti.map((t) => {
      const preso = presi.includes(t);
      return `<span class="stirpe-tal${preso ? ' preso' : ''}">${preso ? '✓ ' : ''}${esc(t)}${!preso && TALENTI.talento(t.replace(/\s*\(.*$/, '')) ? ` <button class="btn-mini" data-azione="pf1-prendi-talento" data-id="${id}" data-nome="${esc(t.replace(/\s*\(.*$/, ''))}" data-scelta="${esc(sceltaTalento(t))}" title="Prendi questo talento">+</button>` : ''}</span>`;
    }).join('');
    const poteri = st.poteri.map((pt) => {
      const ok = pt.liv <= liv;
      const usi = ok ? usiPotereIra(pt, liv) : 0;
      const k = `${st.nome}:${pt.nome}`;
      return `<div class="stirpe-potere${ok ? '' : ' futuro'}">
        <b>${esc(pt.nome)}</b> <small class="muto">(${esc(pt.tipo)}, ${pt.liv}° livello${ok ? '' : ' — non ancora'})</small>
        <button class="btn-mini" data-azione="pf1-info-stirpe-ira" data-stirpe="${esc(st.nome)}" data-nome="${esc(pt.nome)}" title="Descrizione dal wiki">i</button>
        ${usi ? `<span class="pf-pallini">${pallini(usi, n(s.usati[k]), `data-azione="pf1-uso-stirpe-ira" data-id="${id}" data-chiave="${esc(k)}"`)}</span> <small class="muto">al giorno</small>` : ''}
      </div>`;
    }).join('');
    return `${scelta}
      ${tipo ? `<div class="pf-riga"><span>Energia della stirpe: <b>${esc(tipo[1])}</b></span></div>` : TIPI_STIRPE[st.nome] ? '<div class="pf-riga"><span class="oltre">⚠ scegli il tipo</span></div>' : ''}
      <h4>Poteri della stirpe <small class="muto">livello da iracondo ${liv} · attivi solo durante l'ira di stirpe, salvo dove detto diversamente</small></h4>
      ${poteri}
      <h4>Talenti bonus <small class="${presi.length < dovuti ? 'oltre' : 'muto'}">${dovuti ? `${Math.min(presi.length, dovuti)} / ${dovuti}` : 'dal 6° livello'} · uno al 6°, 9°, 12°, 15° e 18° livello dalla lista</small></h4>
      <div class="stirpe-talenti">${talenti}</div>
      <h4>Incantesimi bonus <small class="muto">si aggiungono da soli agli incantesimi conosciuti, oltre il limite della classe</small></h4>
      <ul class="stirpe-inc">${incs}</ul>
      <p class="muto pf-aiuto">Fonte: Golarion Insider, «Iracondo di Stirpe/Stirpi». I poteri si leggono con «i»; gli usi si azzerano con il riposo.</p>`;
  }

  // ---- Mago: scuola arcana, sottoscuola, scuole opposte, poteri ----
  const SCUOLE = TABELLE.scuole || {};
  function slotScuola(d, classeInc) {
    return nomeClasse(classeInc) === 'Mago' && !!SCUOLE[d.mago?.scuola] && d.mago.scuola !== 'Universale';
  }
  // Poteri effettivi: quelli della scuola, con le sostituzioni della sottoscuola scelta
  function poteriScuola(d) {
    const sc = SCUOLE[d.mago?.scuola];
    if (!sc) return [];
    const sub = sc.sottoscuole[d.mago.sotto];
    if (!sub) return sc.poteri;
    const out = [];
    for (const pt of sc.poteri) {
      const i = sub.sostituisce.indexOf(pt.nome);
      if (i < 0) out.push(pt);
      else if (sub.poteri[i]) out.push({ ...sub.poteri[i], sostituisce: pt.nome });
    }
    return out;
  }
  // Usi al giorno di un potere: 3 + INT volte, oppure round pari al livello da mago
  const usiPotere = (pt, c, livMago) => (pt.uso === '3+INT' ? Math.max(0, 3 + c.m.INT) : pt.uso === 'round' ? livMago : 0);

  function sezioneMago(p, d, c) {
    const id = p.id;
    const m = d.mago;
    const liv = livelloClasse(d, 'Mago');
    const sc = SCUOLE[m.scuola];
    const standard = Object.values(SCUOLE).filter((x) => !x.elementale && x.nome !== 'Universale').map((x) => x.nome);
    const elementali = Object.values(SCUOLE).filter((x) => x.elementale).map((x) => x.nome);
    const testa = `<div class="pf-riga">
        <label>Scuola <select data-pf1="mago|scuola" data-id="${id}" data-ridisegna-pf1>
          <option value="">— scegli —</option>
          <option value="Universale"${m.scuola === 'Universale' ? ' selected' : ''}>Universale (nessuna specializzazione)</option>
          <optgroup label="Scuole di specializzazione">${opz(standard.map((x) => [x, x]), m.scuola)}</optgroup>
          <optgroup label="Scuole elementali">${opz(elementali.map((x) => [x, x]), m.scuola)}</optgroup>
        </select></label>
        ${sc && Object.keys(sc.sottoscuole).length ? `<label>Scuola focalizzata <select data-pf1="mago|sotto" data-id="${id}" data-ridisegna-pf1><option value="">— nessuna —</option>${opz(Object.keys(sc.sottoscuole).map((x) => [x, x]), m.sotto)}</select></label>` : ''}
        ${sc ? `<button class="btn-piccolo" data-azione="pf1-info-scuola" data-id="${id}">📖 Testo dei poteri</button>` : ''}
      </div>`;
    if (!sc) return testa + '<p class="muto pf-aiuto">Scegli la scuola: gli specialisti hanno uno slot in più per ogni livello di incantesimo e due scuole opposte.</p>';

    // Scuole opposte
    let opposte = '';
    if (m.scuola === 'Universale') opposte = '<span class="muto">Nessuna: il mago universale prepara incantesimi di tutte le scuole senza restrizioni.</span>';
    else if (sc.elementale && sc.opposto) opposte = `<b>${esc(sc.opposto)}</b> <span class="muto">(elemento contrapposto, fisso)</span>`;
    else if (sc.elementale) {
      opposte = `<select data-pf1="mago|opposte|0" data-id="${id}" data-ridisegna-pf1><option value="">— scegli —</option>${opz(elementali.filter((x) => x !== m.scuola).map((x) => [x, x]), m.opposte[0])}</select>
        <span class="muto">il wiki non indica l'elemento contrapposto di ${esc(m.scuola)}: concordalo con il master</span>`;
    } else {
      opposte = [0, 1].map((i) => `<select data-pf1="mago|opposte|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— scegli —</option>${opz(standard.filter((x) => x !== m.scuola && x !== m.opposte[1 - i]).map((x) => [x, x]), m.opposte[i])}</select>`).join(' ');
    }
    const poteri = poteriScuola(d).map((pt) => {
      const usi = usiPotere(pt, c, liv);
      const disponibile = pt.livello <= liv;
      return `<li class="${disponibile ? '' : 'non-ancora'}">
          <b>${esc(pt.nome)}</b> <small class="muto">(${esc(pt.tipo)})</small>
          ${pt.livello > 1 ? `<small>dal ${pt.livello}° livello</small>` : ''}
          ${pt.sostituisce ? `<small class="muto">— sostituisce ${esc(pt.sostituisce)}</small>` : ''}
          ${disponibile && usi ? `<span class="pf-pallini" title="${pt.uso === 'round' ? 'Round al giorno' : 'Usi al giorno'}">${pallini(usi, n(m.usati[pt.nome]), `data-azione="pf1-uso-scuola" data-id="${id}" data-nome="${esc(pt.nome)}"`)}</span>
            <small class="muto">${usi} ${pt.uso === 'round' ? 'round' : 'volte'} al giorno</small>` : ''}
        </li>`;
    }).join('');
    return `${testa}
      <div class="fede-righe">
        <div><span class="muto">Scuole opposte</span> ${opposte}</div>
        ${m.scuola !== 'Universale' ? '<div><span class="muto">Slot di scuola</span> +1 per livello di incantesimo («+1S» negli incantesimi)</div>' : ''}
      </div>
      ${m.scuola !== 'Universale' ? '<p class="muto pf-aiuto">Gli incantesimi di una scuola opposta occupano due slot: spunta «opp.» accanto a loro nella sezione Incantesimi.</p>' : ''}
      <h4>Poteri della scuola</h4>
      <ul class="fede-poteri">${poteri}</ul>`;
  }
  // Testo dei poteri dal wiki: il blocco della scuola (e della sottoscuola) nella pagina delle scuole arcane
  const estraiScuola = (scuola, sotto, elementale) => (doc) => {
    const c = doc.querySelector('#mw-content-text');
    if (!c) return '';
    const h3 = [...c.querySelectorAll('h3')].filter((h) => !h.closest('#toc, .toc'));
    const blocco = (titolo) => {
      const h = h3.find((x) => x.textContent.replace(/\[.*?\]/g, '').trim() === titolo);
      if (!h) return [];
      const righe = [];
      let el = h.nextElementSibling;
      // Si ferma al titolo successivo o alla riga di separazione; salta i riquadri laterali del wiki
      while (el && !/^(H2|H3|HR)$/.test(el.tagName) && !el.querySelector('h2, h3')) {
        const t = el.classList.contains('golarion-box') ? '' : el.textContent.replace(/\s+/g, ' ').trim();
        if (t) righe.push(t);
        el = el.nextElementSibling;
      }
      return righe;
    };
    const titoloScuola = elementale ? scuola : scuola === 'Universale' ? 'Scuola Universale' : h3.map((h) => h.textContent.trim()).find((t) => /^Scuola (?:di |dell['’]|della )?/.test(t) && t.endsWith(scuola)) || '';
    const righe = blocco(titoloScuola);
    if (sotto) righe.push(`— Scuola focalizzata: ${sotto} —`, ...blocco(sotto));
    return righe.join('\n\n');
  };

  // ---- Razza: tendina, modificatori, taglia, velocità, bonus e tratti ----
  const NOMI_CAR = { FOR: 'Forza', DES: 'Destrezza', COS: 'Costituzione', INT: 'Intelligenza', SAG: 'Saggezza', CAR: 'Carisma' };
  // Soffio di Ashardalon: Nube Sacra (9 m, 1d8 sacri ogni 2 livelli) e Soffio Elettrico (linea 36 m, 1d6 per livello);
  // Riflessi CD 10 + ½ livello + COS. Il livello è quello del personaggio (la razza non ha livelli propri)
  // I valori stanno anche in mappa(): così si aggiornano subito quando cambiano livello o Costituzione
  function valoriSoffio(c) {
    const L = c?.liv || 0;
    const nube = Math.floor(L / 2);
    return { 'soffio:nube': nube ? `${nube}d8` : '— (dal 2° livello)', 'soffio:elettrico': L ? `${L}d6` : '—', 'soffio:cd': `CD ${10 + Math.floor(L / 2) + (c ? c.m.COS : 0)}` };
  }
  function soffioAshardalon(d, c) {
    const v = valoriSoffio(c);
    const k = (chiave) => `<b data-calc="${chiave}">${esc(v[chiave])}</b>`;
    return `<div><span class="muto">Soffio di Ashardalon</span> Nube Sacra (emanazione 9 m) ${k('soffio:nube')} sacri
      · Soffio Elettrico (linea 36 m) ${k('soffio:elettrico')} elettricità · Riflessi ${k('soffio:cd')} <small class="muto">(10 + ½ livello + COS)</small></div>`;
  }
  function rigaFrammenti(p, d) {
    const conoscenze = (ctx.regDi(p)?.abilita || []).map((a) => a.nome).filter((x) => /^Conoscenze \(/.test(x));
    const sel = (k) => `<select data-pf1="razza|${k}" data-id="${p.id}" data-ridisegna-pf1><option value="">— Conoscenze a scelta —</option>${opz(conoscenze.map((x) => [x, x]), d.razza[k] || '')}</select>`;
    return `<div><span class="muto">Frammenti del Passato</span> +2 razziale e sempre abilità di classe: ${sel('frammento1')} ${sel('frammento2')}
      ${frammentiPassato(d).length < 2 ? '<small class="oltre">scegli due Conoscenze diverse</small>' : ''}</div>`;
  }
  function rigaArte(p, d) {
    const voluti = ['Canto', 'Oratoria', d.razza.strumento].filter(Boolean);
    const presenti = d.sottoAbil?.Intrattenere || [];
    const mancano = voluti.filter((t) => !presenti.some((x) => norm(x) === norm(t)));
    return `<div><span class="muto">Amante dell'Arte</span> +4 a Intrattenere (Canto), (Oratoria, per la poesia) e
      <select data-pf1="razza|strumento" data-id="${p.id}" data-ridisegna-pf1><option value="">— strumento a scelta —</option>${opz(STRUMENTI_ARTE.map((x) => [x, x]), d.razza.strumento || '')}</select>
      ${mancano.length ? `<button class="btn-mini" data-azione="pf1-arte-tipi" data-id="${p.id}" title="Aggiunge questi tipi nella sezione Abilità">+ aggiungi ${esc(mancano.join(', '))} alle abilità</button>` : '<small class="muto">(già nella sezione Abilità)</small>'}</div>`;
  }
  // ---- Lingue ----
  // Iniziali della razza (e Druidico per i druidi) sempre conosciute; le altre si scelgono:
  // una per punto di modificatore di INT (lingue bonus) e una per grado di Linguistica (due con Linguista Dotato)
  const LINGUE = () => window.PF1_LINGUE || { ordinarie: [], tutte: [], razze: {} };
  const LINGUE_CHIERICO = ['Abissale', 'Celestiale', 'Infernale'];
  const linguePerClasseDivina = (d) => livelloClasse(d, 'Chierico') || livelloClasse(d, 'Sacerdote Guerriero');
  function lingueDi(d, c) {
    const r = razzaDi(d);
    const L = LINGUE();
    const lr = r ? L.razze[r.nome] || (r.contaCome || []).map((x) => L.razze[x]).find(Boolean) || null : null;
    const iniziali = lr ? [...lr.i] : r ? ['Comune'] : [];
    // Lingua di razza da scegliere tra alcune (Tiefling: Abissale o Infernale, una sola)
    const traScelta = lr?.s || null;
    const linguaRazza = traScelta && traScelta.includes(d.razza?.lingua) ? d.razza.lingua : '';
    if (linguaRazza) iniziali.push(linguaRazza);
    if (livelloClasse(d, 'Druido') && !iniziali.includes('Druidico')) iniziali.push('Druidico');
    // Chierico e Sacerdote Guerriero: Abissale, Celestiale e Infernale conosciute in automatico
    if (linguePerClasseDivina(d)) for (const x of LINGUE_CHIERICO) if (!iniziali.includes(x)) iniziali.push(x);
    const gradi = n(d.abil?.Linguistica?.gradi);
    const dotato = !!r && (r.tratti || []).includes('Linguista Dotato') && !sostituitiDa(d).has(chiaveTratto('Linguista Dotato'));
    const daInt = Math.max(0, c ? n(c.m.INT) : 0);
    const daLing = gradi * (dotato ? 2 : 1);
    const scelte = (Array.isArray(d.lingue) ? d.lingue : []).filter((x) => !iniziali.some((y) => norm(y) === norm(x)));
    return { iniziali, traScelta, linguaRazza, bonus: lr ? lr.b || null : null, scelte, daInt, daLing, dotato, gradi, max: daInt + daLing };
  }
  function sezioneLingue(p, d, c) {
    const id = p.id;
    const l = lingueDi(d, c);
    const chips = [
      ...l.iniziali.map((x) => `<span class="chip" title="${x === 'Druidico' ? 'Lingua segreta dei druidi' : LINGUE_CHIERICO.includes(x) && linguePerClasseDivina(d) && !(LINGUE().razze[razzaDi(d)?.nome]?.i || []).includes(x) ? `Lingua del ${livelloClasse(d, 'Chierico') ? 'chierico' : 'sacerdote guerriero'}` : 'Lingua iniziale della razza'}">${esc(x)}</span>`),
      ...l.scelte.map((x) => `<span class="chip">${esc(x)} <button class="btn-x" data-azione="pf1-lingua-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli questa lingua">×</button></span>`),
    ].join(' ');
    const oltre = l.scelte.length > l.max;
    const note = [l.daInt ? `${l.daInt} dal modificatore di INT (lingue bonus)` : '', l.gradi ? `${l.daLing} da ${l.gradi} grad${l.gradi > 1 ? 'i' : 'o'} di Linguistica${l.dotato ? ' (Linguista Dotato: 2 per grado)' : ''}` : ''].filter(Boolean).join(' + ');
    const bonus = l.bonus === '*' ? 'qualsiasi lingua, tranne quelle segrete come il Druidico'
      : l.bonus ? l.bonus.join(', ') : 'non indicate dal wiki per questa razza';
    const scegli = LINGUE().tutte.filter((x) => x !== 'Druidico' && !l.iniziali.includes(x) && !l.scelte.includes(x));
    return `<div data-lingue-corpo="${id}"><div class="fede-righe">
        <div><span class="muto">Conosciute</span> ${chips || '<span class="muto">— scegli la razza —</span>'}</div>
        ${l.traScelta ? `<div><span class="${l.linguaRazza ? 'muto' : 'oltre'}">Lingua di razza</span> <select data-pf1="razza|lingua" data-id="${id}" data-ridisegna-pf1><option value="">— scegline una —</option>${opz(l.traScelta.map((x) => [x, x]), l.linguaRazza)}</select> <small class="muto">una sola tra ${esc(l.traScelta.join(' e '))}</small></div>` : ''}
        <div><span class="${oltre ? 'oltre' : 'muto'}">Scelte ${l.scelte.length} su ${l.max}</span> <small class="muto">${note || 'niente lingue in più: servono INT sopra 11 o gradi in Linguistica'}${oltre ? ' · ⚠ più lingue di quelle consentite' : ''}</small></div>
        <div><span class="muto">Lingue bonus della razza</span> <small>${esc(bonus)}</small> <small class="muto">· con i gradi di Linguistica si può imparare qualsiasi lingua</small></div>
      </div>
      <div class="pf-riga">
        <input list="lingue-${id}" id="lingua-nuova-${id}" placeholder="+ lingua…" class="pf-largo">
        <datalist id="lingue-${id}">${scegli.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
        <button class="btn-piccolo" data-azione="pf1-lingua-aggiungi" data-id="${id}">+ Aggiungi lingua</button>
      </div></div>`;
  }

  function sezioneRazza(p, d, c) {
    const id = p.id;
    const r = razzaDi(d);
    const gruppi = ['Razze Base', 'Razze Peculiari', 'Razze Insolite', 'Altre Razze', 'Razze del Master'];
    const tendina = `<label>Razza <select data-pf1="razza|nome" data-id="${id}" data-ridisegna-pf1>
        <option value="">— scegli —</option>
        ${gruppi.map((g) => `<optgroup label="${g}">${opz(Object.values(RAZZE).filter((x) => x.gruppo === g).map((x) => [x.nome, x.nome]), d.razza.nome)}</optgroup>`).join('')}
      </select></label>`;
    if (!r) return `<div class="pf-riga">${tendina}</div><p class="muto pf-aiuto">Scegli la razza: modificatori alle caratteristiche, taglia, velocità e bonus razziali si applicano da soli.</p>`;
    const mods = Object.entries(r.car).map(([s, v]) => `${NOMI_CAR[s]} ${segno(v)}`).join(', ');
    const scelta = r.scelta ? `<label>+${r.scelta} a <select data-pf1="razza|scelta" data-id="${id}" data-ridisegna-pf1><option value="">— scegli —</option>${opz(CARS.map((s) => [s, NOMI_CAR[s]]), d.razza.scelta)}</select></label>` : '';
    const nomeBonus = (b) => `${b.bersaglio === 'ts' ? 'tutti i tiri salvezza' : b.bersaglio === 'ca' ? 'CA' : etichettaBersaglio(b.bersaglio)} ${segno(b.valore)}${b.tipo && b.tipo !== 'razziale' ? ` ${b.tipo}` : ''}`;
    const bonus = effettiRazza(d).map((b) => `${nomeBonus(b)} <small class="muto">(${esc(b.tratto)})</small>`).join(' · ');
    const via = sostituitiDa(d);
    const scelti = alternativiScelti(d);
    const tratti = r.tratti.map((t) => (via.has(chiaveTratto(t)) ? `<s class="muto" title="Sostituito da un tratto alternativo">${esc(t)}</s>` : esc(t)));
    tratti.push(...scelti.map((a) => `<b>${esc(a.nome)}</b>`));
    // Un tratto standard si può sostituire una sola volta: gli alternativi che ne toccano uno già sostituito restano bloccati
    const alternativi = r.alternativi.map((a) => {
      const preso = scelti.includes(a);
      const altriVia = new Set(scelti.filter((x) => x !== a).flatMap((x) => x.sostituiti.map(chiaveTratto)));
      const conflitto = !preso && a.sostituiti.some((s) => altriVia.has(chiaveTratto(s)));
      const dettagli = [
        a.sostituiti.length ? `sostituisce ${a.sostituiti.join(', ')}` : 'tratti sostituiti: vedi descrizione',
        ...a.bonus.map(nomeBonus),
        a.talento ? `talento bonus: ${a.talento === '*' ? 'a scelta (vedi descrizione)' : a.talento}` : '',
        a.abil?.length ? `di classe: ${a.abil.join(', ')}` : '',
        a.esperti ? 'Esperti (+1 grado per livello)' : '',
        a.velocita ? `velocità ${metri(a.velocita)}` : '',
        ...(a.resistenze || []).map(([t, v]) => `resistenza ${(ENERGIE.find((e) => e[0] === t) || [t, t])[1].toLowerCase()} ${v}`),
      ].filter(Boolean).join(' · ');
      return `<div class="riv${preso ? ' presa' : ''}${conflitto ? ' non-ancora' : ''}">
        <label title="${conflitto ? 'Sostituisce un tratto già sostituito da un altro alternativo scelto' : ''}"><input type="checkbox" ${preso ? 'checked' : ''} ${conflitto ? 'disabled' : ''} data-azione="pf1-alternativo" data-id="${id}" data-nome="${esc(a.nome)}">
        ${esc(a.nome)}</label> <button class="btn-mini" data-azione="pf1-info-alternativo" data-razza="${esc(r.nome)}" data-nome="${esc(a.nome)}" title="Descrizione dal wiki">i</button>
        <small class="muto">${esc(dettagli)}</small></div>`;
    }).join('');
    const sezAlt = r.alternativi.length ? `<details class="pf-alternativi"${scelti.length ? ' open' : ''}>
        <summary>Tratti razziali alternativi <small class="muto">(${scelti.length} scelti su ${r.alternativi.length})</small></summary>
        <div class="riv-griglia">${alternativi}</div>
      </details>` : '';
    // Eredità (sottocategorie): per l'Aasimar le sei discendenze celestiali
    const eredita = EREDITA[r.nome] || [];
    const e = ereditaDi(d);
    const sceltaEredita = eredita.length ? `<label>Eredità <select data-pf1="razza|eredita" data-id="${id}" data-ridisegna-pf1>
        <option value="">${esc(r.nome)} comune</option>${opz(eredita.map((x) => [x.nome, x.nome]), d.razza.eredita || '')}</select></label>
        ${e ? `<button class="btn-mini" data-azione="pf1-info-eredita" data-razza="${esc(r.nome)}" data-nome="${esc(e.nome)}" title="Descrizione dal wiki">i</button>` : ''}` : '';
    const rigaEredita = e ? `<div><span class="muto">Eredità</span> discendenza <b>${esc(e.discendenza)}</b> · allineamento tipico ${esc(e.allineamento)} · capacità magica <b>${esc(e.magia)}</b>
        <span class="muto">· tratti dell'eredità:</span> ${e.tratti.map((t) => (d.capacita.some((x) => norm(x.nome) === norm(t)) ? `<span class="chip">✓ ${esc(t)}</span>`
          : `<button class="btn-piccolo" data-azione="pf1-tratto-eredita" data-id="${id}" data-nome="${esc(t)}" title="Aggiungi ai tratti del personaggio">+ ${esc(t)}</button>`)).join(' ')}</div>` : '';
    return `<div class="pf-riga">${tendina} ${scelta} ${sceltaEredita}
        <button class="btn-piccolo" data-azione="pf1-info-razza" data-nome="${esc(r.nome)}">📖 Tratti razziali</button></div>
      <div class="fede-righe">${rigaEredita}
        <div><span class="muto">Caratteristiche</span> ${esc(mods || (r.scelta ? `+${r.scelta} a scelta` : 'nessun modificatore'))}</div>
        <div><span class="muto">Taglia</span> ${esc(r.taglia)} · <span class="muto">Velocità</span> ${metri(velocitaRazza(d))}</div>
        ${bonus ? `<div><span class="muto">Bonus sempre attivi</span> ${bonus}</div>` : ''}
        ${r.resistenze ? `<div><span class="muto">Resistenze</span> ${r.resistenze.filter(([, , tr]) => !via.has(chiaveTratto(tr))).map(([t, v, tr]) => `${esc((ENERGIE.find((e) => e[0] === t) || [t, t])[1])} ${v} <small class="muto">(${esc(tr)}, già nelle difese)</small>`).join(' · ')}</div>` : ''}
        ${r.volo ? `<div><span class="muto">Volare</span> ${esc(r.volo)}</div>` : ''}
        ${r.tipo ? `<div><span class="muto">Tipo</span> ${esc(r.tipo)}</div>` : ''}
        ${r.arte ? rigaArte(p, d) : ''}
        ${haFrammenti(d) ? rigaFrammenti(p, d) : ''}
        ${r.soffio === 'ashardalon' ? soffioAshardalon(d, c) : ''}
        <div><span class="muto">Tratti</span> ${tratti.join(', ')}</div>
      </div>
      ${sezAlt}
      <label class="pf-chk pf-mini" title="Spunta se i punteggi inseriti nelle Caratteristiche includono già i modificatori razziali">
        ${`<input type="checkbox" data-pf1="razza|inclusi" data-id="${id}" ${d.razza.inclusi ? 'checked' : ''} data-ridisegna-pf1>`} I punteggi inseriti comprendono già i modificatori razziali</label>
      <p class="muto pf-aiuto">Taglia e velocità vengono impostate quando scegli la razza (poi puoi cambiarle). I bonus razziali solo in certe situazioni (es. contro i giganti) sono descritti nei tratti ma non entrano nei calcoli.</p>`;
  }
  // Testo dei tratti dal wiki: le righe della tabella "Tratti Razziali"
  const estraiRazza = (doc) => {
    const h = [...(doc.querySelectorAll('#mw-content-text h2') || [])].find((x) => /Tratti Razziali/i.test(x.textContent));
    const box = h?.nextElementSibling;
    if (!box) return '';
    return [...box.querySelectorAll('p, li, dd, td')].map((el) => el.textContent.replace(/\s+/g, ' ').trim())
      .filter((t, i, a) => t.length > 20 && a.indexOf(t) === i).join('\n\n');
  };

  // ---- Tabella di progressione di ogni classe (dati in src/pf1-progressione.js), livello attuale evidenziato ----
  // ---- Archetipi scelti per ogni classe: poteri, privilegi sostituiti, compatibilità ----
  function sezioneArchetipi(p, d) {
    const id = p.id;
    const blocchi = d.classi.map((cl) => {
      const k = nomeClasse(cl.nome);
      const tutti = archetipiClasse(cl);
      if (!k || !tutti.length) return '';
      const liv = n(cl.livello);
      const scelti = sceltiClasse(cl);
      const poteri = scelti.map((a) => `<div class="arc-scelto"><b>${esc(a[0])}</b>
          <button class="btn-mini" data-azione="pf1-info-archetipo" data-classe="${esc(k)}" data-nome="${esc(a[0])}" title="Descrizione dal wiki">i</button>
          <table class="arc-poteri"><tbody>${a[1].map(([nome, L, sost, tipo]) => `<tr class="${L > liv ? 'non-ancora' : ''}">
            <td class="muto">${L ? L + '°' : '—'}</td><td>${esc(nome)}</td>
            <td class="muto">${sost ? `${tipo === 'm' ? 'modifica' : 'sostituisce'} <span class="arc-sost">${esc(sost)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`).join('');
      const elenco = tutti.map((a) => {
        const preso = scelti.includes(a);
        const contro = preso ? null : scelti.map((s) => [s[0], conflittoArchetipi(a, s)]).find((x) => x[1]);
        const tocca = [...new Set(a[1].filter((x) => x[2]).map((x) => x[2]))].join('; ');
        return `<div class="riv${preso ? ' presa' : ''}${contro ? ' non-ancora' : ''}">
          <label title="${contro ? esc(`Non combinabile con ${contro[0]}: entrambi cambiano ${contro[1]}`) : ''}"><input type="checkbox" ${preso ? 'checked' : ''} ${contro ? 'disabled' : ''} data-azione="pf1-archetipo" data-id="${id}" data-classe="${cl.id}" data-nome="${esc(a[0])}"> ${esc(a[0])}</label>
          <button class="btn-mini" data-azione="pf1-info-archetipo" data-classe="${esc(k)}" data-nome="${esc(a[0])}" title="Descrizione dal wiki">i</button>
          <small class="muto">${esc(tocca ? `cambia ${tocca}` : 'privilegi cambiati: vedi descrizione')}</small></div>`;
      }).join('');
      return `<h4>${esc(k)} <small class="muto">livello ${liv}</small></h4>
        ${poteri || '<p class="muto">Nessun archetipo scelto.</p>'}
        <details class="pf-alternativi"${scelti.length ? '' : ' open'}><summary>Scegli archetipi <small class="muto">(${tutti.length} sul wiki)</small></summary>
          <div class="riv-griglia">${elenco}</div></details>`;
    }).join('');
    return blocchi ? `${blocchi}<p class="muto pf-aiuto">Più archetipi si possono combinare solo se non cambiano gli stessi privilegi di classe: quelli in conflitto con gli scelti restano bloccati. I privilegi sostituiti sono barrati nella tabella di progressione.</p>` : '';
  }

  function sezioneProgressione(d) {
    const P = window.PF1_PROGRESSIONE || {};
    return d.classi.map((cl) => {
      const k = nomeClasse(cl.nome);
      const t = P[k];
      if (!t) return '';
      const liv = n(cl.livello);
      const g = TABELLE.classi[k]?.g;
      // Archetipi: privilegi sostituiti barrati, poteri dell'archetipo in una colonna in più
      const scelti = sceltiClasse(cl);
      const via = scelti.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
      const cella = (v, L) => String(v).split(/,\s*/).map((f) => {
        const voce = vociPrivilegi(f)[0];
        return voce && via.some((x) => sostituitaA(voce, x, L)) ? `<s class="muto" title="Sostituito dall'archetipo">${esc(f)}</s>` : esc(f);
      }).join(', ');
      const testa = `<tr><th>Liv</th><th>BAB</th><th>Tem</th><th>Rif</th><th>Vol</th>${t.colonne.map((c) => `<th>${esc(c)}</th>`).join('')}${g ? `<th>Incantesimi al giorno (${g[0].map((L) => L + '°').join(' / ')})</th>` : ''}${scelti.length ? '<th>Archetipo</th>' : ''}</tr>`;
      const righe = t.righe.map((r, i) => `<tr class="${i + 1 === liv ? 'prog-attuale' : i + 1 > liv ? 'prog-futuro' : ''}">
          <td><b>${i + 1}°</b></td>${r.map((v, j) => `<td>${j >= 4 && via.length ? cella(v, i + 1) : esc(v)}</td>`).join('')}${g ? `<td>${esc(g[1][i].replace(/\//g, ' / '))}</td>` : ''}${scelti.length ? `<td>${esc(scelti.flatMap((a) => a[1].filter((x) => x[1] === i + 1).map((x) => x[0])).join(', '))}</td>` : ''}</tr>`).join('');
      return `<h4>${esc(k)} <small class="muto">livello ${liv}</small></h4><div class="prog-scorri"><table class="prog-tabella"><thead>${testa}</thead><tbody>${righe}</tbody></table></div>`;
    }).join('') + '<p class="muto pf-aiuto">Tabelle da Golarion Insider (golarion.altervista.org).</p>';
  }

  // ---- Avanzamento di livello guidato ----
  // Stato in memoria del pannello: personaggio, classe scelta (id di una classe esistente o nome di una nuova), scelte
  let salita = null;
  const CAR_LIVELLI = [4, 8, 12, 16, 20];
  // Cosa porta il prossimo livello nella classe scelta: valori, privilegi, incantesimi, scelte da fare
  // ---- Registro dell'avanzamento: un punto di partenza e una voce per ogni livello preso con la procedura guidata ----
  // Istantanea di gradi e talenti: quello che cambia tra due livelli è stato scelto in quel livello
  const istantanea = (d) => ({
    gradi: Object.fromEntries(Object.entries(d.abil || {}).filter(([, v]) => n(v?.gradi) > 0).map(([k, v]) => [k, n(v.gradi)])),
    talenti: d.capacita.filter((x) => /talent/i.test(x.tipo || '') || TALENTI.talento(x.nome)).map((x) => x.nome),
  });
  // Apre l'avanzamento guidato; la prima volta registra lo stato attuale come punto di partenza
  function apriSalita(p, classe) {
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    if (!d.avanzamento.length) {
      d.avanzamento.push({
        id: uid(), tipo: 'partenza', livTot: c.liv, quando: Date.now(),
        classi: d.classi.map((x) => `${x.nome || 'Classe'} ${n(x.livello)}`).join(', '),
        car: Object.fromEntries(CARS.map((s) => [s, c.punteggio[s]])), pfMax: c.pfMax,
        aumentiInclusi: CAR_LIVELLI.filter((l) => l <= c.liv).length, // i punteggi scritti finora comprendono già questi aumenti
        stato: istantanea(d),
      });
      ctx.salva();
    }
    salita = { pgId: p.id, classe, preferita: '', car: '', istantanea: istantanea(d) };
  }
  // Chiavi dei talenti: «Nome#1», «Nome#2»… (un talento preso più volte ha una chiave per ogni volta)
  const chiaviTalenti = (lista) => { const c = {}; return lista.map((t) => `${t}#${(c[t] = (c[t] || 0) + 1)}`); };
  // Livello di ogni talento: dedotto dalle istantanee (quello che compare tra due livelli è stato preso lì),
  // a meno che nel riepilogo non sia stato spostato a mano in un altro livello (talenti presi in disordine)
  function livelliTalenti(d) {
    const reg = d.avanzamento;
    const attuale = istantanea(d);
    const chiavi = chiaviTalenti(attuale.talenti);
    const validi = new Set(reg.filter((r) => r.tipo === 'livello').map((r) => r.livTot));
    if (reg.some((r) => r.tipo === 'partenza')) validi.add(0);
    const dove = new Map(chiavi.map((k) => [k, 0]));
    reg.forEach((r, i) => {
      if (r.tipo !== 'livello') return;
      const prima = new Set(chiaviTalenti((r.prima || { talenti: [] }).talenti));
      const dopo = reg.slice(i + 1).find((x) => x.tipo === 'livello')?.prima || attuale;
      for (const k of chiaviTalenti(dopo.talenti)) if (!prima.has(k) && dove.has(k)) dove.set(k, r.livTot);
    });
    const scelti = d.talentiLivello || {};
    for (const k of chiavi) if (scelti[k] != null && validi.has(Number(scelti[k]))) dove.set(k, Number(scelti[k]));
    return { chiavi, dove, validi: [...validi].sort((a, b) => a - b) };
  }
  const nomeDaChiave = (k) => k.replace(/#\d+$/, '');
  // Righe del riepilogo: livello per livello, con gradi dedotti dalle istantanee e talenti al loro livello
  function righeAvanzamento(d) {
    const reg = d.avanzamento;
    const attuale = istantanea(d);
    const lt = livelliTalenti(d);
    const alLivello = (liv) => lt.chiavi.filter((k) => lt.dove.get(k) === liv);
    return reg.map((r, i) => {
      if (r.tipo === 'aumento') return r;
      if (r.tipo === 'partenza') { const ch = alLivello(0); return { ...r, talentiChiavi: ch, talentiPresi: ch.map(nomeDaChiave) }; }
      const prima = r.prima || { gradi: {}, talenti: [] };
      const dopo = reg.slice(i + 1).find((x) => x.tipo === 'livello')?.prima || attuale;
      const gradi = Object.entries(dopo.gradi).map(([k, v]) => [k, v - n(prima.gradi[k])]).filter(([, v]) => v > 0);
      const ch = alLivello(r.livTot);
      return { ...r, gradiPresi: gradi, talentiChiavi: ch, talentiPresi: ch.map(nomeDaChiave), gradiTot: gradi.reduce((a, [, v]) => a + v, 0) };
    });
  }
  // Aumenti di caratteristica attesi (4°, 8°, 12°…) e quelli registrati
  function controlloAumenti(d, c) {
    const reg = d.avanzamento;
    const partenza = reg.find((r) => r.tipo === 'partenza');
    const attesi = CAR_LIVELLI.filter((l) => l <= c.liv);
    const fatti = new Map();
    for (const l of attesi) if (partenza && l <= partenza.livTot) fatti.set(l, 'compreso nei punteggi iniziali');
    for (const r of reg) if ((r.tipo === 'livello' || r.tipo === 'aumento') && r.car && CAR_LIVELLI.includes(r.livTot)) fatti.set(r.livTot, r.car);
    return { attesi, fatti, mancanti: attesi.filter((l) => !fatti.has(l)) };
  }

  function sezioneAvanzamento(p, d, c) {
    const id = p.id;
    const reg = d.avanzamento;
    const aum = controlloAumenti(d, c);
    const aumenti = aum.attesi.length ? `<div class="av-aumenti">${CAR_LIVELLI.map((l) => {
      const f = aum.fatti.get(l);
      const raggiunto = l <= c.liv;
      return `<span class="av-aumento ${!raggiunto ? 'futuro' : f ? 'fatto' : 'manca'}" title="${raggiunto ? (f ? `+1 ${esc(NOMI_CAR[f] || f)}` : 'Aumento non registrato') : 'Livello non ancora raggiunto'}"><b>${l}°</b> ${raggiunto ? (f ? (NOMI_CAR[f] ? `+1 ${f}` : '✓ incluso') : '⚠ manca') : '—'}</span>`;
    }).join('')}</div>` : '<p class="muto pf-aiuto">Il primo aumento di caratteristica arriva al 4° livello.</p>';
    const mancanti = aum.mancanti.map((l) => `<div class="pf-riga av-manca">⚠ Al <b>${l}° livello</b> manca il +1 a una caratteristica
        <select id="av-car-${l}-${id}">${opz([['', '— scegli —'], ...CARS.map((x) => [x, NOMI_CAR[x]])], '')}</select>
        <button class="btn-piccolo" data-azione="pf1-aumento-mancante" data-id="${id}" data-liv="${l}">Applica +1</button></div>`).join('');
    // Livelli presi senza la procedura guidata (es. con i pulsanti +/− della classe)
    const registrati = new Set(reg.filter((r) => r.tipo === 'livello').map((r) => r.livTot));
    const partenza = reg.find((r) => r.tipo === 'partenza');
    const nonRegistrati = partenza ? Array.from({ length: Math.max(0, c.liv - partenza.livTot) }, (_, i) => partenza.livTot + i + 1).filter((l) => !registrati.has(l)) : [];
    // Ogni talento ha un menu per spostarlo nel livello in cui è stato preso davvero
    const livTal = livelliTalenti(d);
    const partenzaLiv = reg.find((r) => r.tipo === 'partenza')?.livTot;
    const talentiCella = (r) => (r.talentiChiavi || []).map((k) => `<span class="av-talento">${esc(nomeDaChiave(k))}${livTal.validi.length > 1
      ? ` <select class="av-sposta" data-av-talento="${esc(k)}" data-id="${id}" title="Livello in cui è stato preso: cambialo se l'hai preso in disordine">${opz(livTal.validi.map((l) => [String(l), l === 0 ? `${partenzaLiv > 1 ? `1–${partenzaLiv}` : '1'}° (partenza)` : `${l}°`]), String(livTal.dove.get(k)))}</select>` : ''}</span>`).join(', ');
    const righe = righeAvanzamento(d).map((r) => {
      if (r.tipo === 'partenza') {
        return `<tr class="av-partenza"><td><b>1–${r.livTot}</b></td><td colspan="2">Punto di partenza: ${esc(r.classi || '—')}</td>
          <td>${CARS.map((s) => `${s} ${r.car?.[s] ?? '—'}`).join(' · ')}</td><td>${r.talentiPresi.length ? talentiCella(r) : '<span class="muto">nessuno</span>'}</td><td colspan="2" class="muto">PF ${r.pfMax} · ${Object.values(r.stato?.gradi || {}).reduce((a, v) => a + v, 0)} gradi già assegnati</td></tr>`;
      }
      if (r.tipo === 'aumento') return `<tr><td><b>${r.livTot}°</b></td><td colspan="2" class="muto">aumento aggiunto dopo</td><td><b>+1 ${esc(r.car)}</b></td><td colspan="3"></td></tr>`;
      const talOk = r.talentiPresi.length >= r.talentiPrevisti;
      const gradiOk = r.gradiTot >= r.gradiDisponibili;
      return `<tr>
        <td><b>${r.livTot}°</b></td>
        <td>${esc(r.classe)} ${r.livClasse}°${r.preferita ? ` <small class="muto">(classe preferita: ${r.preferita === 'pf' ? '+1 PF' : r.preferita === 'gradi' ? '+1 grado' : esc(opzioniPreferite(d, r.classe)[Number((String(r.preferita).match(/\d+/) || [0])[0])]?.t || 'bonus razziale')})</small>` : ''}</td>
        <td><b>+${r.pf}</b> <small class="muto">d${r.dv} ${r.metodoPf === 'massimo' ? 'massimo' : 'media'}, COS ${segno(r.cos)}</small></td>
        <td>${r.car ? `<b>+1 ${esc(r.car)}</b>` : '<span class="muto">—</span>'}</td>
        <td class="${talOk ? '' : 'oltre'}">${r.talentiPresi.length ? talentiCella(r) : '<span class="muto">nessuno</span>'}${r.talentiPrevisti ? ` <small>(${r.talentiPresi.length}/${r.talentiPrevisti})</small>` : ''}</td>
        <td class="${gradiOk ? '' : 'oltre'}">${r.gradiPresi.length ? esc(r.gradiPresi.map(([k2, v]) => `${k2} +${v}`).join(', ')) : '<span class="muto">nessuno</span>'} <small>(${r.gradiTot}/${r.gradiDisponibili})</small></td>
        <td class="muto av-priv">${esc((r.privilegi || []).join(', '))}${(r.incantesimi || []).length ? `${(r.privilegi || []).length ? ' · ' : ''}✨ ${esc(r.incantesimi.join('; '))}` : ''}</td>
      </tr>`;
    }).join('');
    const pfRegistrati = reg.filter((r) => r.tipo === 'livello').reduce((a, r) => a + n(r.pf), 0);
    return `<p class="muto pf-aiuto">Tutto quello che il personaggio ha scelto salendo di livello con «⬆ Sali di livello»: classe, punti ferita, aumenti di caratteristica, talenti e gradi di abilità presi in ogni livello.</p>
      <h4>Aumenti di caratteristica <small class="muto">+1 a una caratteristica al 4°, 8°, 12°, 16° e 20° livello</small></h4>
      ${aumenti}${mancanti}
      ${nonRegistrati.length ? `<p class="oltre pf-aiuto">⚠ Livell${nonRegistrati.length > 1 ? 'i' : 'o'} ${nonRegistrati.map((l) => l + '°').join(', ')} aggiunt${nonRegistrati.length > 1 ? 'i' : 'o'} senza la procedura guidata: punti ferita e scelte non sono nel registro.</p>` : ''}
      ${reg.length ? `<div class="av-tab-box"><table class="av-tab">
        <thead><tr><th>Liv.</th><th>Classe</th><th>PF</th><th>Caratteristica</th><th>Talenti</th><th>Gradi di abilità</th><th>Privilegi e incantesimi</th></tr></thead>
        <tbody>${righe}</tbody></table></div>
        <p class="muto pf-aiuto">PF guadagnati con i livelli registrati: <b>+${pfRegistrati}</b> · PF massimi attuali <b>${c.pfMax}</b>. Talenti e gradi in rosso: ne mancano rispetto a quelli del livello. Se hai preso un talento in disordine, scegli accanto al suo nome il livello giusto.</p>`
        : `<p class="muto">Il registro parte la prima volta che usi «⬆ Sali di livello»: lo stato attuale diventa il punto di partenza.</p>
          <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-av-partenza" data-id="${id}">📌 Registra ora il punto di partenza</button></div>`}`;
  }

  function anteprimaSalita(p, d, c) {
    const s = salita;
    const esistente = d.classi.find((x) => x.id === s.classe);
    const k = esistente ? nomeClasse(esistente.nome) : nomeClasse(s.classe);
    const info = k ? CLASSI[k] : null;
    const prima = esistente ? n(esistente.livello) : 0;
    const dopo = prima + 1;
    const livTot = c.liv + 1;
    const prog = k ? progressione(k) : null;
    const delta = (tipo, buono) => (prog ? baseTs(buono, dopo, prog.prestigio) - baseTs(buono, prima, prog.prestigio) : 0);
    const babPiu = prog ? baseBab(prog.bab, dopo) - baseBab(prog.bab, prima) : 0;
    // Privilegi del nuovo livello dalla tabella di progressione, con archetipi
    const t = (window.PF1_PROGRESSIONE || {})[k];
    const scelti = esistente ? sceltiClasse(esistente) : [];
    const via = scelti.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
    const privilegi = t ? pezziPrivilegi(t.righe[dopo - 1]?.[4 + colonnaPrivilegi(t)]).map((f) => {
      const voce = vociPrivilegi(f)[0];
      return { nome: f, sostituito: !!voce && via.some((x) => sostituitaA(voce, x, dopo)) };
    }) : [];
    for (const a of scelti) for (const [nome, L] of a[1]) if (L === dopo) privilegi.push({ nome: `${nome} (${a[0]})`, sostituito: false });
    // Incantesimi: livelli di incantesimo nuovi e conosciuti in più
    const incantesimi = [];
    if (k && TABELLE.classi[k]) {
      for (let L = 0; L <= 9; L++) {
        const a = TABELLE.alGiorno(k, prima, L), b = TABELLE.alGiorno(k, dopo, L);
        if (b !== '' && a === '') incantesimi.push(`nuovo livello di incantesimi: ${L}°`);
        else if (b !== '' && n(b) > n(a)) incantesimi.push(`${L}°: ${a} → ${b} al giorno`);
        const ca = TABELLE.conosciuti(k, prima, L), cb = TABELLE.conosciuti(k, dopo, L);
        if (cb !== '' && n(cb) > n(ca)) incantesimi.push(`${L}°: ${n(cb) - n(ca)} incantesim${n(cb) - n(ca) > 1 ? 'i' : 'o'} conosciut${n(cb) - n(ca) > 1 ? 'i' : 'o'} in più`);
      }
      if (k === 'Mago') incantesimi.push(dopo === 1 ? 'libro degli incantesimi: tutti i trucchetti e 3 + mod. INT incantesimi di 1° livello' : '2 incantesimi gratuiti da aggiungere al libro');
    }
    // Maestro del Sapere Mod: gli incantesimi del prossimo livello da incantatore del Mago (non i privilegi del Mago)
    for (const come of CONTA_COME[k] || []) {
      // Solo gli incantesimi del Mago (+1 livello da incantatore): i privilegi restano quelli del Mago vero
      const pc = livelloAccesso(d, come), pd = pc + 1;
      if (TABELLE.classi[come]) {
        for (let L = 0; L <= 9; L++) {
          const a = TABELLE.alGiorno(come, pc, L), b = TABELLE.alGiorno(come, pd, L);
          if (b !== '' && a === '') incantesimi.push(`${come}: nuovo livello di incantesimi ${L}°`);
          else if (b !== '' && n(b) > n(a)) incantesimi.push(`${come} ${L}°: ${a} → ${b} al giorno`);
        }
      }
    }
    // Scelte
    const dv = prog ? prog.dv : n(esistente?.dv) || 8;
    const pf = (d.pfCalc.metodo === 'massimo' ? dv : Math.floor(dv / 2) + 1) + c.m.COS + (s.preferita === 'pf' ? 1 : 0);
    const esperti = espertoUmano(d);
    const gradi = Math.max(1, n(prog ? prog.gradi : esistente?.gradi) + c.m.INT) + (s.preferita === 'gradi' ? 1 : 0) + (esperti ? 1 : 0);
    const talento = livTot % 2 === 1;
    const talentiBonus = privilegi.filter((x) => TALENTO_DI_CLASSE.test(x.nome) && !x.sostituito).length;
    const caratteristica = CAR_LIVELLI.includes(livTot);
    return { k, info, esistente, prima, dopo, livTot, babPiu, ts: prog ? { tempra: delta('tempra', prog.tempra), riflessi: delta('riflessi', prog.riflessi), volonta: delta('volonta', prog.volonta) } : null,
      privilegi, incantesimi, pf, gradi, talento, talentiBonus, caratteristica, esperti };
  }
  // Scheda del giocatore (kit): si sale un livello alla volta, e solo dopo aver completato quello attuale.
  // Restituisce l'elenco di quello che manca (vuoto = si può salire).
  const GIOCATORE = !!window.MODALITA_GIOCATORE && !window.gdr;
  // Privilegi della tabella che danno un talento in più: Talento Bonus, Talento di Squadra (cacciatore, inquisitore),
  // Talento di Stile di Combattimento (ranger), Talento della Stirpe, Compagno Preciso (cacciatore: Grande Fiancheggiatore o Tiro Preciso)
  // e Arma Focalizzata (sacerdote guerriero, 1° livello)
  const TALENTO_DI_CLASSE = /Talent[oi] (Bonus|di Squadra|di Stile|della Stirpe)|Compagno Preciso|^Arma Focalizzata$/i;
  function mancaPerSalire(p, d, c) {
    const manca = [];
    if (!razzaDi(d)) manca.push('scegli la razza');
    if (!d.classi.length) { manca.push('scegli la classe di 1° livello (sezione Classi e livelli)'); return manca; }
    const livelli = righeAvanzamento(d).filter((r) => r.tipo === 'livello');
    // Talenti: al 1° livello 1 (+1 umani, + talenti bonus di classe del 1°); poi quelli previsti dall'ultimo livello preso
    let talentiOk = true, talentiTesto = '';
    if (!livelli.length) {
      let attesi = 1;
      if (TALENTI_RAZZA[razzaDi(d)?.nome] && !sostituitiDa(d).has(chiaveTratto('Talento Bonus'))) attesi += TALENTI_RAZZA[razzaDi(d).nome];
      attesi += alternativiScelti(d).filter((a) => a.talento).length; // talenti bonus dei tratti alternativi
      const k = nomeClasse(d.classi[0].nome);
      const t = k && (window.PF1_PROGRESSIONE || {})[k];
      const via = sceltiClasse(d.classi[0]).flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
      if (t) attesi += pezziPrivilegi(t.righe[0]?.[4 + colonnaPrivilegi(t)]).filter((f) => TALENTO_DI_CLASSE.test(f))
        .filter((f) => { const v = vociPrivilegi(f)[0]; return !v || !via.some((x) => sostituitaA(v, x, 1)); }).length;
      const presi = istantanea(d).talenti.length;
      if (presi < attesi) { talentiOk = false; talentiTesto = `scegli i talenti del 1° livello (${presi}/${attesi})`; }
    } else {
      const ultimo = livelli[livelli.length - 1];
      if (ultimo.talentiPresi.length < ultimo.talentiPrevisti) { talentiOk = false; talentiTesto = `scegli i talenti del ${ultimo.livTot}° livello (${ultimo.talentiPresi.length}/${ultimo.talentiPrevisti})`; }
    }
    if (c.gradiSpesi < c.gradiDisp) manca.push(`assegna i gradi di abilità (${c.gradiSpesi}/${c.gradiDisp})`);
    if (c.gradiSpesi > c.gradiDisp) manca.push(`hai assegnato più gradi del possibile (${c.gradiSpesi}/${c.gradiDisp})`);
    if (!talentiOk) manca.push(talentiTesto);
    const aum = controlloAumenti(d, c).mancanti;
    if (aum.length) manca.push(`manca l'aumento di caratteristica del ${aum.join('°, ')}° livello`);
    return manca;
  }
  function sezioneSalita(p, d, c) {
    const s = salita;
    const a = anteprimaSalita(p, d, c);
    const id = p.id;
    const opzClassi = [...d.classi.map((x) => [x.id, `${x.nome || 'Classe'} ${x.livello} → ${n(x.livello) + 1}`]), ...Object.keys(CLASSI).filter((x) => !d.classi.some((y) => nomeClasse(y.nome) === x)).map((x) => [x, `${x} (nuova ${CLASSI[x].prestigio ? 'classe di prestigio' : 'classe'}, 1°)`])];
    const voce = (ok, testo) => `<li class="${ok ? '' : 'muto'}">${testo}</li>`;
    const multiclasse = !a.esistente && d.classi.length ? '<p class="muto pf-aiuto">Multiclasse: controlla i requisiti (es. classi di prestigio) e l\'allineamento.</p>' : '';
    return `<div class="pannello salita">
      <div class="pf-riga"><h3>⬆ Sali al livello ${a.livTot}</h3>
        <label>Classe ${`<select data-salita="classe">${opz(opzClassi, s.classe)}</select>`}</label>
        <button class="btn-x" data-azione="pf1-livello-chiudi" title="Annulla">×</button></div>
      ${a.livTot > 20 ? '<p class="oltre">Il personaggio è già al 20° livello.</p>' : `
      ${multiclasse}
      <div class="salita-griglia">
        <div><h4>Cosa ottieni</h4><ul>
          ${voce(true, `<b>${esc(a.k || s.classe)} ${a.dopo}°</b> · livello del personaggio ${a.livTot}`)}
          ${voce(a.babPiu, `BAB ${a.babPiu ? '+' + a.babPiu : 'invariato'}`)}
          ${a.ts ? voce(true, `TS: Tem ${segno(a.ts.tempra)}, Rif ${segno(a.ts.riflessi)}, Vol ${segno(a.ts.volonta)}`) : ''}
          ${voce(true, `PF <b>+${a.pf}</b> <small class="muto">(${d.pfCalc.metodo === 'massimo' ? 'massimo del dado' : 'media'} + COS${s.preferita === 'pf' ? ' + 1 classe preferita' : ''})</small>`)}
          ${a.privilegi.length ? voce(true, `Privilegi: ${a.privilegi.map((x) => (x.sostituito ? `<s class="muto">${esc(x.nome)}</s>` : `<b>${esc(x.nome)}</b>`)).join(', ')}`) : voce(false, 'Nessun privilegio nuovo in tabella')}
          ${a.incantesimi.map((x) => voce(true, `✨ ${esc(x)}`)).join('')}
        </ul></div>
        <div><h4>Scelte da fare</h4><ul>
          <li>Bonus di classe preferita: ${`<select data-salita="preferita">${opz([['', 'nessuno (non è la classe preferita)'], ['pf', '+1 punto ferita'], ['gradi', '+1 grado di abilità'], ...(a.k ? opzioniPreferite(d, a.k).map((x, i) => [`alt:${i}`, `${nomeRazza(d)}: ${x.t.length > 90 ? x.t.slice(0, 88) + '…' : x.t}`]) : [])], s.preferita)}</select>`}</li>
          <li><b>${a.gradi}</b> gradi di abilità da assegnare <small class="muto">(${esc(a.k || 'classe')} + INT${s.preferita === 'gradi' ? ' + classe preferita' : ''}${a.esperti ? ' + Esperti umani' : ''}; massimo ${a.livTot} per abilità)</small></li>
          ${a.talento ? `<li><b>1 talento</b> (livello dispari): ${sceltaTalentoHtml(p, `salita-talento-${id}`)}</li>` : ''}
          ${a.talentiBonus ? `<li><b>${a.talentiBonus} talento bonus</b> di classe${/Guerriero/i.test(a.k || '') ? ' (di combattimento)' : ''}: ${sceltaTalentoHtml(p, `salita-bonus-${id}`, /Guerriero/i.test(a.k || '') ? 'Combattimento' : '')}</li>` : ''}
          ${a.caratteristica ? `<li><b>+1 a una caratteristica</b> (livello ${a.livTot}): ${`<select data-salita="car">${opz([['', '— scegli —'], ...CARS.map((x) => [x, NOMI_CAR[x]])], s.car)}</select>`}</li>` : ''}
          ${a.privilegi.some((x) => /Dote|Potere d'Ira|Rivelazione|Scoperta|Arcano del Magus|Fattura|Inquisizione|Ardimento|Trucco/i.test(x.nome) && !x.sostituito) ? '<li>Scegli il nuovo potere di classe (doti, poteri d\'ira, rivelazioni, scoperte…) e scrivilo in Talenti e capacità</li>' : ''}
        </ul></div>
      </div>
      <div class="pf-piede"><button class="primario" data-azione="pf1-livello-conferma" data-id="${id}" ${a.caratteristica && !s.car ? 'disabled title="Scegli prima la caratteristica da aumentare"' : ''}>Conferma il livello ${a.livTot}</button>
        <span class="muto">Applica livello, PF e caratteristica; poi assegna gradi e talenti nelle loro sezioni.</span></div>`}
    </div>`;
  }

  // ---- Oracolo: mistero, rivelazioni, maledizione ----
  const LIVELLI_RIVELAZIONE = [1, 3, 7, 11, 15, 19];
  function sezioneOracolo(p, d) {
    const id = p.id;
    const liv = livelloClasse(d, 'Oracolo');
    const o = d.oracolo;
    const mis = FEDE.misteri[o.mistero];
    const testa = `<div class="pf-riga">
        <label>Mistero <select data-pf1="oracolo|mistero" data-id="${id}" data-ridisegna-pf1><option value="">— scegli —</option>${opz(Object.keys(FEDE.misteri).sort((a, b) => a.localeCompare(b, 'it')).map((x) => [x, x]), o.mistero)}</select></label>
        ${mis ? `<button class="btn-piccolo" data-azione="pf1-info-mistero" data-id="${id}">📖 Mistero e rivelazioni</button>` : ''}
        <label>Maledizione <select data-pf1="oracolo|maledizione" data-id="${id}" data-ridisegna-pf1><option value="">— scegli —</option>${opz(FEDE.maledizioni.map((x) => [x, x]), o.maledizione)}</select></label>
        ${o.maledizione ? `<button class="btn-piccolo" data-azione="pf1-info-maledizione" data-nome="${esc(o.maledizione)}">📖 Effetti</button>` : ''}
      </div>`;
    if (!mis) return testa + '<p class="muto pf-aiuto">Scegli il mistero: aggiunge abilità di classe, incantesimi bonus e l\'elenco delle rivelazioni.</p>';
    const disponibili = LIVELLI_RIVELAZIONE.filter((x) => x <= liv).length + n(o.extra);
    const scelte = o.rivelazioni || [];
    const caster = d.incantatori.find((x) => nomeClasse(x.classe) === 'Oracolo');
    const incantesimi = mis.incantesimi.map((s) => {
      const L = s.livello / 2;
      const ok = s.livello <= liv;
      return `<div class="fede-inc${ok ? '' : ' non-ancora'}"><b>${L}°</b> <span>${esc(s.nome || '(vedi wiki)')}</span> <small class="muto">dal ${s.livello}°</small>
        ${ok && caster && s.nome ? `<button class="btn-mini" data-azione="pf1-prepara-dominio" data-id="${id}" data-classe="Oracolo" data-livello="${L}" data-nome="${esc(s.nome)}" title="Aggiungi agli incantesimi conosciuti">+</button>` : ''}</div>`;
    }).join('');
    const rivelazioni = mis.rivelazioni.map((r) => {
      const presa = scelte.includes(r.nome);
      return `<label class="riv${r.livello > liv ? ' non-ancora' : ''}${presa ? ' presa' : ''}">
        <input type="checkbox" ${presa ? 'checked' : ''} data-azione="pf1-rivelazione" data-id="${id}" data-nome="${esc(r.nome)}">
        ${esc(r.nome)} <small class="muto">(${esc(r.tipo)}${r.livello > 1 ? ', dal ' + r.livello + '°' : ''})</small></label>`;
    }).join('');
    return `${testa}
      <div class="fede-righe"><div><span class="muto">Abilità di classe aggiunte</span> ${esc(mis.abil.join(', '))}</div></div>
      <h4>Rivelazioni <small class="${scelte.length > disponibili ? 'oltre' : 'muto'}">${scelte.length} / ${disponibili}</small></h4>
      <div class="riv-griglia">${rivelazioni}</div>
      <div class="pf-piede"><label title="Talento Rivelazione Extra, ecc.">Rivelazioni extra ${`<input type="number" data-pf1="oracolo|extra" data-id="${id}" data-tipo="numero" value="${esc(o.extra)}" min="0">`}</label></div>
      <h4>Incantesimi bonus del mistero</h4>
      <div class="fede-inc-lista">${incantesimi}</div>`;
  }

  // ---- Alchimista: scoperte, bombe, mutageno ----
  // Dati: window.PF1_SCOPERTE = [nome, livello, scoperte richieste, razza, modifica bomba (*), beneficio, fonte, sezione wiki, altri prerequisiti]
  const SCOPERTE = (window.PF1_SCOPERTE || []).map(([nome, livello, richieste, razza, asterisco, beneficio, fonte, sezione, altro]) =>
    ({ nome, livello, richieste, razza, asterisco: !!asterisco, beneficio, fonte, sezione, altro }));
  // Scoperte non tradotte sul wiki italiano (regole da Archives of Nethys, aonprd.com)
  const SCOPERTE_INGLESI = [
    { nome: 'Bomba Sacra', inglese: 'Holy Bombs', livello: 8, richieste: [], razza: '', asterisco: true, altro: '', sezione: '',
      beneficio: 'Le bombe infliggono danni divini (bene); i malvagi colpiti direttamente sono barcollanti nel loro turno successivo (Tempra nega); i neutrali subiscono metà danni e non barcollano; nessun effetto sulle creature buone.',
      fonte: 'Champions of Purity, pag. 24 (solo in inglese)', link: 'https://aonprd.com/AlchemistDiscoveries.aspx' },
  ];
  for (const s of SCOPERTE_INGLESI) if (!SCOPERTE.some((x) => x.nome === s.nome)) SCOPERTE.push(s);
  SCOPERTE.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const scopertaDi = (nome) => SCOPERTE.find((s) => s.nome === nome);
  // Bombe che cambiano dado o tipo di danno (le altre * aggiungono un effetto e restano a fuoco 1d6)
  const BOMBE_DANNO = {
    'Bomba Acida': ['d6', 'acido', 'un colpo diretto infligge altri 1d6 danni da acido il round successivo'],
    'Bomba Gelida': ['d6', 'freddo', 'colpo diretto: barcollante il round successivo (Tempra nega)'],
    'Bomba Folgorante': ['d6', 'elettricità', 'colpo diretto: abbagliato per 1d4 round'],
    'Bomba Concussiva': ['d4', 'sonoro', 'colpo diretto: assordato per 1 minuto (Tempra nega)'],
    'Bomba di Forza': ['d4', 'forza', 'colpo diretto: prono (Riflessi nega)'],
    'Bomba a Frammentazione': ['d6', 'perforante', ''],
    'Bomba Confondente': ['d6', 'fuoco', 'colpo diretto: confuso per 1 round per livello; danni ridotti di 2d6', 2],
    'Bomba Defoliante': ['d4', 'veleno', 'contro i vegetali 1d8 per dado invece di 1d4; distrugge la vegetazione nell\'area'],
    'Bomba Esplosiva': ['d6', 'fuoco', 'raggio di spargimento 3 m; colpo diretto: prende fuoco, 1d6 danni da fuoco a round finché non viene spento'],
    'Bomba Sacra': ['d6', 'divino (bene)', 'malvagi colpiti direttamente: barcollanti nel loro prossimo turno (Tempra nega) · neutrali: metà danni, non barcollano · buoni: nessun effetto'],
  };
  const COPPIE_MUTAGENO = { FOR: 'INT', DES: 'SAG', COS: 'CAR', INT: 'FOR', SAG: 'DES', CAR: 'COS' };
  const ESTRATTO_PERIODO = (liv) => [2, 4, 6, 8, 10, 12, 14, 16, 18].filter((x) => x <= liv).length;

  function datiAlchimista(d) {
    const a = d.alchimista;
    if (!Array.isArray(a.scoperte)) a.scoperte = [];
    if (!a.mutageno) a.mutageno = { tipo: 'mutageno', car: ['FOR', 'DES', 'COS'], attivo: false, bonusId: '' };
    if (!Array.isArray(a.mutageno.car)) a.mutageno.car = ['FOR', 'DES', 'COS'];
    return a;
  }

  // ---- Mastro Chimico (classe di prestigio, wiki «Mastro Chimico") ----
  const MC = 'Mastro Chimico';
  // Mutageni avanzati: [nome, tipo, livello effettivo di alchimista minimo, altri requisiti (testo), richiede Mutageno Ferino, estratti richiesti (uno a scelta)]
  // Nota: il wiki italiano inverte i livelli di Maggiore (16) e Superiore (12); qui si segue la regola originale (Maggiore 12, Superiore 16 e richiede il Maggiore).
  const AVANZATI_MC = [
    ['Agilità', 'Str', 0, 'in forma mutagena: bonus alchemico pari a ½ livello da mastro chimico alle prove di DES e di abilità basate su DES e alla DMC, e bonus di armatura naturale alla CA'],
    ['Cambiamento Ristoratore', 'Sop', 0, 'quando entra o esce dalla forma mutagena guarisce 1d8 + livello del personaggio'],
    ['Camuffamento', 'Str', 0, 'in forma mutagena può riprendere l\'aspetto normale (Volontà CD 20, +1 per ogni minuto in più)'],
    ['Eludere', 'Str', 0, 'come la capacità del ladro, solo in forma mutagena'],
    ['Fiuto', 'Str', 0, 'fiuto in forma mutagena'],
    ['Mente Duplice', 'Str', 10, '+2 ai TS su Volontà in entrambe le forme; ripete i TS falliti contro ammaliamenti cambiando forma (servono usi di Mutare)'],
    ['Mutageno della Crescita', 'Sop', 16, 'in forma mutagena aumenta di una taglia, come Ingrandire Persone', false, ['Ingrandire Persone', 'Forma di Gigante I', 'Metamorfosi']],
    ['Mutageno Draconico', 'Sop', 16, 'in forma mutagena: resistenza 20 all\'energia del drago scelto e un soffio da 8d8 per trasformazione (Riflessi dimezza, CD 10 + livello da mastro chimico + INT)', true, ['Forma di Drago I']],
    ['Mutageno Furioso', 'Str', 11, 'il dado dei danni di morso e artigli del mutageno ferino aumenta di una categoria', true],
    ['Mutageno Maggiore', 'Str', 12, 'come la scoperta Mutageno Maggiore (e conta come quella scoperta)'],
    ['Mutageno Superiore', 'Str', 16, 'come la scoperta Mutageno Superiore (e conta come quella scoperta); richiede Mutageno Maggiore'],
    ['Mutageno Prolungato', 'Str', 0, 'la durata della forma mutagena raddoppia'],
    ['Mutageno Ferino', 'Str', 0, 'come la scoperta Mutageno Ferino (e conta come quella scoperta)'],
    ['Prestanza Fisica', 'Str', 0, 'in forma mutagena: bonus alchemico pari a ½ livello da mastro chimico alle prove di FOR e COS, alle abilità basate su FOR, a BMC e DMC'],
    ['Visione Notturna', 'Str', 0, 'scurovisione 18 m e visione crepuscolare in forma mutagena'],
  ];
  // Draghi: [tipo, energia, forma del soffio]
  const DRAGHI_MC = [['Bianco', 'freddo', 'cono di 9 m'], ['Blu', 'elettricita', 'linea di 18 m'], ['Nero', 'acido', 'linea di 18 m'], ['Rosso', 'fuoco', 'cono di 9 m'], ['Verde', 'acido', 'cono di 9 m'],
    ['Argento', 'freddo', 'cono di 9 m'], ['Bronzo', 'elettricita', 'linea di 18 m'], ['Oro', 'fuoco', 'cono di 9 m'], ['Ottone', 'fuoco', 'linea di 18 m'], ['Rame', 'acido', 'linea di 18 m']];
  const datiChimico = (d) => {
    if (!d.chimico) d.chimico = { alterEgo: '', allineamento: '', avanzati: [], drago: '', mutareUsati: 0, soffioUsato: false };
    if (!Array.isArray(d.chimico.avanzati)) d.chimico.avanzati = [];
    return d.chimico;
  };
  const livMC = (d) => livelloClasse(d, MC);
  // Il mastro chimico ha (o conta come se avesse) una scoperta grazie a un mutageno avanzato
  const avanzatoMC = (d, nome) => livMC(d) > 0 && (d.chimico?.avanzati || []).includes(nome);
  const haScoperta = (d, nome) => (d.alchimista?.scoperte || []).includes(nome) || avanzatoMC(d, nome);
  const mutareGiorno = (liv) => (liv >= 10 ? 5 : liv >= 8 ? 4 : liv >= 5 ? 3 : liv >= 1 ? 2 : 0);
  const brutalitaMC = (liv) => (liv >= 9 ? 6 : liv >= 7 ? 4 : liv >= 3 ? 2 : 0);
  // Estratti conosciuti (formulario o elenco) per i requisiti dei mutageni avanzati
  const conosceEstratto = (d, nomi) => d.incantatori.some((inc) => [...(inc.incantesimi || []), ...(inc.libro || [])].some((s) => nomi.some((x) => norm(x) === norm(s.nome || ''))));
  function motivoNoAvanzato(d, x) {
    const [nome, , minimo, , ferino, estratti] = x;
    const eff = livelloClasse(d, 'Alchimista') + livMC(d);
    const out = [];
    if (minimo && eff < minimo) out.push(`livello effettivo da alchimista ${minimo} (ora ${eff})`);
    if (ferino && !haScoperta(d, 'Mutageno Ferino')) out.push('Mutageno Ferino');
    if (estratti && !conosceEstratto(d, estratti)) out.push(`conoscere ${estratti.join(' o ')}`);
    if (nome === 'Mutageno Superiore' && !haScoperta(d, 'Mutageno Maggiore')) out.push('Mutageno Maggiore');
    return out;
  }
  // Effetti sulla scheda: Mente Duplice sempre; in forma mutagena Agilità e Prestanza Fisica
  function effettiChimico(d, abilita) {
    const liv = livMC(d);
    if (!liv) return [];
    const ch = datiChimico(d);
    const out = [];
    const f = (nome) => `${nome} (${MC})`;
    if (ch.avanzati.includes('Mente Duplice')) out.push({ ...E('volonta', 2), fonte: f('Mente Duplice') });
    if (d.alchimista?.mutageno?.attivo) {
      const meta = Math.floor(liv / 2);
      if (meta && ch.avanzati.includes('Agilità')) {
        for (const a of abilita.filter((x) => x.car === 'DES')) out.push({ ...E('abil:' + a.nome, meta, 'alchemico'), fonte: f('Agilità') });
        out.push({ ...E('dmc', meta, 'alchemico'), fonte: f('Agilità') }, { ...E('ca', meta, 'armatura naturale'), fonte: f('Agilità') });
      }
      if (meta && ch.avanzati.includes('Prestanza Fisica')) {
        for (const a of abilita.filter((x) => x.car === 'FOR')) out.push({ ...E('abil:' + a.nome, meta, 'alchemico'), fonte: f('Prestanza Fisica') });
        out.push({ ...E('bmc', meta, 'alchemico'), fonte: f('Prestanza Fisica') }, { ...E('dmc', meta, 'alchemico'), fonte: f('Prestanza Fisica') });
      }
    }
    return out;
  }
  function sezioneChimico(p, d, c) {
    const id = p.id;
    const ch = datiChimico(d);
    const liv = livMC(d);
    const alc = livelloClasse(d, 'Alchimista');
    const a = datiAlchimista(d);
    const attivo = !!a.mutageno?.attivo;
    const usi = mutareGiorno(liv);
    const usati = n(ch.mutareUsati);
    const durata = (10 * (alc + liv) + 10 * totaleEffettoPref(d, 'mutagenoDurata')) * (ch.avanzati.includes('Mutageno Prolungato') ? 2 : 1);
    const brut = brutalitaMC(liv);
    const allPg = String(p.campi?.Allineamento || '').trim();
    const ALL = ['Legale Buono', 'Neutrale Buono', 'Caotico Buono', 'Legale Neutrale', 'Neutrale', 'Caotico Neutrale', 'Legale Malvagio', 'Neutrale Malvagio', 'Caotico Malvagio'];
    const uguale = ch.allineamento && allPg && norm(ch.allineamento) === norm(allPg);
    const totAv = Math.floor(liv / 2);
    const drago = DRAGHI_MC.find((x) => x[0] === ch.drago);
    const forma = `<div class="alc-pannello${attivo ? ' attivo' : ''}">
        <h4>🧬 Forma mutagena ${attivo ? '<small class="pf-etichetta">attiva</small>' : '<small class="muto">forma normale</small>'}</h4>
        <div class="pf-riga">
          <label>Nome dell'alter ego <input data-pf1="chimico|alterEgo" data-id="${id}" value="${esc(ch.alterEgo)}" placeholder="es. Macellaio"></label>
          <label>Allineamento dell'alter ego <select data-pf1="chimico|allineamento" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ...ALL.map((x) => [x, x])], ch.allineamento)}</select></label>
          <span class="muto">forma normale: ${esc(allPg || 'allineamento non scritto')}</span>
          ${uguale ? '<span class="oltre">⚠ deve essere diverso da quello della forma normale</span>' : ''}
        </div>
        <div class="pf-riga">
          <span><b>Mutare</b> ${usi}/giorno</span><span class="pf-pallini">${pallini(usi, usati, `data-azione="pf1-mc-usi" data-id="${id}"`)}</span>
          ${attivo
            ? `<button data-azione="pf1-mc-torna" data-id="${id}" title="Tornare prima della fine costa un uso di Mutare">↩ Torna alla forma normale (1 uso)</button>
               <button data-azione="pf1-alc-mutageno" data-id="${id}" title="La durata è finita o la magia è stata interrotta">⏹ Fine della durata</button>`
            : `<button class="primario" data-azione="pf1-mc-muta" data-id="${id}" ${usati >= usi ? 'disabled title="Usi di Mutare finiti per oggi"' : ''}>🧬 Muta (senza bere il mutageno)</button>`}
          <span class="muto">durata ${durata} minuti (livello effettivo da alchimista ${alc + liv}${ch.avanzati.includes('Mutageno Prolungato') ? ', raddoppiata' : ''})</span>
        </div>
        <p class="muto pf-aiuto">Usa le caratteristiche scelte nel pannello del mutageno qui sopra. Bere il mutageno fa assumere comunque la forma mutagena.
          Se in forma normale subisce un critico o fallisce un TS su Tempra e ha ancora usi di Mutare: <b>Volontà CD 25</b> o al turno dopo si trasforma (conta come un uso).
          ${usati < usi && !attivo ? `<button class="btn-mini" data-azione="pf1-tira" data-id="${id}" data-tiro="ts:volonta" title="Tira Volontà">🎲 Volontà</button>` : ''}</p>
      </div>`;
    const capacita = `<ul class="ms-cap">
        <li><b>Lanciatore di Bombe</b>: i dadi delle bombe usano alchimista + mastro chimico (${alc + liv} livelli: ${Math.ceil((alc + liv) / 2)}d6), già nel pannello delle bombe.</li>
        ${liv >= 2 ? '' : '<li class="muto">Mutageno avanzato dal 2° livello.</li>'}
        ${brut ? `<li><b>Brutalità</b>: in forma mutagena <b>+${brut}</b> ai danni con armi semplici e attacchi naturali${attivo ? ' <span class="pf-etichetta">attiva ora</span>' : ''} (aggiungilo ai danni di quelle armi).</li>` : '<li class="muto">Brutalità (+2 ai danni in forma mutagena) dal 3° livello.</li>'}
        <li><b>Estratti</b>: i livelli indicati nella tabella contano come livelli da alchimista per estratti al giorno e livello dell'incantatore (sezione Incantesimi).</li>
      </ul>`;
    const voci = AVANZATI_MC.map((x) => {
      const [nome, tipo, , testo] = x;
      const preso = ch.avanzati.includes(nome);
      const no = motivoNoAvanzato(d, x);
      const pieno = !preso && ch.avanzati.length >= totAv;
      return `<label class="riv alc-scop${(no.length || pieno) && !preso ? ' non-ancora' : ''}${preso ? ' presa' : ''}">
        <input type="checkbox" ${preso ? 'checked' : ''} ${(no.length || pieno) && !preso ? 'disabled' : ''} data-azione="pf1-mc-avanzato" data-id="${id}" data-nome="${esc(nome)}">
        <span><b>${esc(nome)}</b> <small class="muto">(${tipo})</small><span class="ms-eff">${esc(testo)}</span>${no.length && !preso ? ` <i class="alc-no">serve: ${esc(no.join('; '))}</i>` : ''}</span>
        ${preso && nome === 'Mutageno Draconico' ? `<span class="ms-extra"><select data-pf1="chimico|drago" data-id="${id}" data-ridisegna-pf1>${opz([['', '— drago —'], ...DRAGHI_MC.map(([k, en, sf]) => [k, `${k} (${en === 'elettricita' ? 'elettricità' : en}, ${sf})`])], ch.drago)}</select></span>` : ''}</label>`;
    }).join('');
    const soffio = ch.avanzati.includes('Mutageno Draconico') && drago ? `<div class="pf-riga mc-soffio"><b>🐉 Soffio</b> 8d8 ${drago[1] === 'elettricita' ? 'elettricità' : drago[1]}, ${drago[2]}, Riflessi CD ${10 + liv + c.m.INT} dimezza · una volta per trasformazione
        ${attivo ? `<button class="btn-piccolo" data-azione="pf1-mc-soffio" data-id="${id}" ${ch.soffioUsato ? 'disabled title="Già usato in questa trasformazione"' : ''}>🔥 Soffia</button>` : '<span class="muto">(solo in forma mutagena)</span>'}</div>` : '';
    return `${forma}${capacita}
      <h4>Mutageni avanzati <small class="${ch.avanzati.length > totAv ? 'oltre' : 'muto'}">${ch.avanzati.length} / ${totAv}</small>
        <small class="muto">al 2°, 4°, 6°, 8° e 10° livello · non si sceglie lo stesso due volte · livello effettivo da alchimista ${alc + liv}</small></h4>
      <div class="riv-griglia alc-griglia ms-griglia">${voci}</div>${soffio}`;
  }

  // ---- Attacco furtivo: dadi da tutte le classi (ladro, ninja, mistificatore arcano, assassino…), che si sommano ----
  // Si leggono dalle tabelle di progressione: per ogni classe vale la voce "Attacco Furtivo +Nd6" più alta raggiunta
  // Archetipi che danno l'attacco furtivo senza la voce nella tabella: Capo del Culto (3° e ogni 3), Zelota della Mantide (4° e ogni 4)
  function furtivoArchetipo(cl) {
    if (nomeClasse(cl.nome) !== 'Sacerdote Guerriero') return 0;
    const L = Math.min(20, n(cl.livello));
    if ((cl.archetipi || []).includes('Capo del Culto')) return L >= 3 ? Math.floor(L / 3) : 0;
    if ((cl.archetipi || []).includes('Zelota della Mantide')) return Math.floor(L / 4);
    return 0;
  }
  function attaccoFurtivoDadi(d) {
    const P = window.PF1_PROGRESSIONE || {};
    let tot = 0;
    for (const cl of d.classi) {
      const k = nomeClasse(cl.nome);
      const t = P[k];
      if (!t) continue;
      const col = 4 + colonnaPrivilegi(t);
      let max = 0;
      for (const r of t.righe.slice(0, n(cl.livello))) {
        const m = String(r[col] || '').match(/Attacco Furtivo \+(\d+)d6/i);
        if (m) max = Math.max(max, Number(m[1]));
      }
      tot += max + furtivoArchetipo(cl);
    }
    return tot;
  }

  // ---- Mistificatore Arcano (classe di prestigio, wiki «Mistificatore Arcano») ----
  const MA = 'Mistificatore Arcano';
  const livMA = (d) => livelloClasse(d, MA);
  const datiMistificatore = (d) => {
    if (!d.mistificatore) d.mistificatore = { estemporanei: 0, mistificati: 0, invisibile: 0 };
    return d.mistificatore;
  };
  const estemporaneiGiorno = (liv) => (liv >= 7 ? 2 : liv >= 3 ? 1 : 0);
  const mistificatiGiorno = (liv) => (liv >= 9 ? 5 : liv >= 7 ? 4 : liv >= 5 ? 3 : 0);
  function sezioneMistificatore(p, d, c) {
    const id = p.id;
    const m = datiMistificatore(d);
    const liv = livMA(d);
    const dadi = attaccoFurtivoDadi(d);
    const est = estemporaneiGiorno(liv);
    const mis = mistificatiGiorno(liv);
    const inv = liv >= 9 ? liv : 0;
    const usi = (tot, usati, campo, etichetta, testo) => (tot ? `<div class="pf-riga"><span><b>${etichetta}</b> ${tot}${campo === 'invisibile' ? ' round' : ''}/giorno</span>
        <span class="pf-pallini">${pallini(tot, n(usati), `data-azione="pf1-ma-usi" data-id="${id}" data-campo="${campo}"`)}</span><span class="muto">${testo}</span></div>` : '');
    const abil = (nome) => `${esc(nome)} <b>${segno(c.abil[nome] ?? 0)}</b>${n(d.abil[nome]?.gradi) ? '' : ' <small class="oltre">(serve almeno 1 grado)</small>'}`;
    return `<div class="alc-pannello">
        <h4>🗡 Attacco furtivo <b>+${dadi}d6</b> <small class="muto">somma di tutte le classi (ladro, ninja, mistificatore arcano…)</small>
          ${dadi ? `<button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="furtivo" title="Tira i danni dell'attacco furtivo">🎲</button>` : ''}</h4>
        <p class="muto pf-aiuto">Contro un bersaglio che perde il bonus di DES alla CA o che viene fiancheggiato. Le creature immuni ai critici non subiscono il danno extra.</p>
        ${usi(est, m.estemporanei, 'estemporanei', 'Attacco Furtivo Estemporaneo', 'dichiara furtivo un attacco (a distanza entro 9 m): il bersaglio perde il bonus di DES alla CA contro quell\'attacco')}
        ${usi(mis, m.mistificati, 'mistificati', 'Incantesimi Mistificati', 'lancia senza componenti verbali e somatiche (come Silenziosi e Immobili) senza aumentare livello o tempo di lancio')}
        ${usi(inv, m.invisibile, 'invisibile', 'Ladro Invisibile', 'invisibilità superiore come azione gratuita, round anche non consecutivi')}
      </div>
      <ul class="ms-cap">
        <li><b>Prestidigitazione a Distanza</b>: Disattivare Congegni e Rapidità di Mano fino a 9 m, CD +5, niente «prendere 10», oggetti fino a 2,5 kg. Ora: ${abil('Disattivare Congegni')} · ${abil('Rapidità di Mano')}.</li>
        <li><b>Incantesimi al giorno</b>: ogni livello conta come un livello della classe da incantatore scelta nella sezione Incantesimi.</li>
        ${liv >= 10 ? `<li><b>Incantesimi a Sorpresa</b>: agli incantesimi che infliggono danni aggiunge +${dadi}d6 dello stesso tipo contro bersagli impreparati (il TS che dimezza o nega vale anche per questo danno).</li>` : `<li class="muto">Più avanti: ${[liv < 3 ? 'Attacco Furtivo Estemporaneo (3°)' : '', liv < 5 ? 'Incantesimi Mistificati (5°)' : '', liv < 9 ? 'Ladro Invisibile (9°)' : '', 'Incantesimi a Sorpresa (10°)'].filter(Boolean).join(', ')}.</li>`}
      </ul>`;
  }

  // Grado del mutageno/cognatogeno secondo le scoperte possedute: 1 base, 2 maggiore, 3 superiore
  // (il Mastro Chimico può averle come mutageni avanzati, che contano come le scoperte)
  function gradoMutageno(a, tipo, d) {
    const base = tipo === 'cognatogeno' ? 'Cognatogeno' : 'Mutageno';
    const ha = (s) => a.scoperte.includes(s) || (d && base === 'Mutageno' && avanzatoMC(d, s));
    if (ha(`${base} Superiore`)) return 3;
    if (ha(`${base} Maggiore`)) return 2;
    return 1;
  }
  // Effetti sulla scheda: bonus alchemici, penalità alle caratteristiche opposte, armatura naturale
  function effettiMutageno(a, d) {
    const mu = a.mutageno;
    const grado = gradoMutageno(a, mu.tipo, d);
    const valori = [[4], [6, 4], [8, 6, 4]][grado - 1];
    const sc = mu.car.slice(0, valori.length);
    const eff = sc.map((s, i) => E(s, valori[i], 'alchemico'));
    for (const s of sc) eff.push(E(COPPIE_MUTAGENO[s], -2, 'senza tipo'));
    // Armatura naturale del mutageno, più l'eventuale bonus di classe preferita (+1/4 per livello)
    eff.push(E('ca', [2, 4, 6][grado - 1] + (d ? totaleEffettoPref(d, 'mutagenoCA') : 0), 'armatura naturale'));
    return eff.map((e) => ({ id: uid(), ...e }));
  }

  // ---- Bonus di classe preferita alternativi delle razze (src/pf1-preferite.js, da Archives of Nethys) ----
  // Ogni livello nella classe preferita si può spendere su +1 PF, +1 grado o una delle opzioni della propria razza.
  // Livelli scelti per opzione: d.preferitaAlt["Classe~indice"]; scelta del tipo di energia: d.preferitaScelta["Classe~indice"].
  const PREFERITE = window.PF1_PREFERITE || {};
  const nomeRazza = (d) => razzaDi(d)?.nome || d.razza?.nome || '';
  const opzioniPreferite = (d, classe) => PREFERITE[nomeRazza(d)]?.[classe] || [];
  const chiavePref = (classe, i) => `${classe}~${i}`;
  const livelliPref = (d, classe, i) => n(d.preferitaAlt?.[chiavePref(classe, i)]);
  // Totale di un'opzione: le frazioni si sommano e si arrotondano per difetto (es. +1/2 per 3 livelli = +1)
  const totalePref = (v, volte) => (v < 1 ? Math.floor(volte * v + 1e-9) : volte * v);
  // Tutte le opzioni prese, con il loro totale (per gli effetti calcolati)
  function prefPrese(d) {
    const out = [];
    for (const classe of new Set(d.classi.map((cl) => nomeClasse(cl.nome)).filter(Boolean))) {
      opzioniPreferite(d, classe).forEach((x, i) => {
        const volte = livelliPref(d, classe, i);
        if (volte) out.push({ classe, i, x, volte, tot: totalePref(x.v, volte), scelta: d.preferitaScelta?.[chiavePref(classe, i)] || '' });
      });
    }
    return out;
  }
  const totaleEffettoPref = (d, tipo) => prefPrese(d).filter((p) => p.x.e?.tipo === tipo).reduce((a, p) => a + p.tot, 0);
  // ---- Talenti con un bonus fisso, applicato da solo quando il talento è tra i talenti del personaggio ----
  const EFFETTI_TALENTI = {
    'iniziativa migliorata': [E('iniz', 4)], // +4 alle prove di iniziativa
    'tempra possente': [E('tempra', 2)],
    'riflessi fulminei': [E('riflessi', 2)],
    'volonta di ferro': [E('volonta', 2)],
    'schivare': [E('ca', 1, 'schivare')],
  };
  // Talenti che danno +2 a due abilità (+4 a quella in cui si hanno almeno 10 gradi)
  const TALENTI_ABILITA = {
    allerta: ['Percezione', 'Intuizione'], atletico: ['Nuotare', 'Scalare'], acrobatico: ['Acrobazia', 'Volare'],
    ingannevole: ['Raggirare', 'Camuffare'], 'affinita animale': ['Addestrare Animali', 'Cavalcare'], manolesta: ['Disattivare Congegni', 'Rapidità di Mano'],
    autosufficiente: ['Guarire', 'Sopravvivenza'], furtivo: ['Artista della Fuga', 'Furtività'], persuasivo: ['Diplomazia', 'Intimidire'],
    'vocazione magica': ['Sapienza Magica', 'Utilizzare Congegni Magici'],
  };
  const haTalento = (d, nome) => d.capacita.some((x) => baseTalento(x.nome || '') === norm(nome)) || talentiConcessi(d).some((t) => baseTalento(t.nome) === norm(nome) || norm(t.nome) === norm(nome));
  // Scelta tra parentesi di un talento (es. "Arma Focalizzata (spada lunga)" -> "spada lunga")
  const sceltaTalento = (nome) => (String(nome).match(/\(([^()]*(?:\([^()]*\))?[^()]*)\)\s*$/) || [])[1] || '';
  function effettiTalenti(d, abilita) {
    const out = [];
    const visti = new Set();
    const gradi = (a) => n(d.abil[a]?.gradi);
    for (const x of [...d.capacita, ...talentiOggetti(d)]) {
      const k = baseTalento(x.nome || '');
      const chiave = norm(x.nome || '');
      if (visti.has(chiave)) continue; // lo stesso talento preso due volte non si somma
      visti.add(chiave);
      if (EFFETTI_TALENTI[k]) out.push(...EFFETTI_TALENTI[k].map((e) => ({ ...e, fonte: x.nome })));
      if (TALENTI_ABILITA[k]) for (const a of TALENTI_ABILITA[k]) out.push({ ...E('abil:' + a, gradi(a) >= 10 ? 4 : 2), fonte: x.nome });
      // Grande Esperienza: +2 a tutte le prove di Conoscenze e Professione (si possono fare anche senza addestramento)
      if (k === 'grande esperienza') {
        for (const a of abilita.filter((y) => /^(conoscenze|professione)\b/.test(norm(y.nome)))) out.push({ ...E('abil:' + a.nome, 2), fonte: x.nome });
      }
      // Abilità Focalizzata (abilità): +3, +6 con almeno 10 gradi
      if (k === 'abilita focalizzata') {
        const s = norm(sceltaTalento(x.nome));
        const a = abilita.find((y) => norm(y.nome) === s);
        if (a) out.push({ ...E('abil:' + a.nome, gradi(a.nome) >= 10 ? 6 : 3), fonte: x.nome });
      }
    }
    return out;
  }
  // Arma Focalizzata / Specializzata (normale e Superiore) sull'arma scelta: bonus al colpo e ai danni di quell'arma.
  // L'arma si riconosce se il suo nome contiene la scelta del talento (es. talento "(spada lunga)", arma "Spada lunga +1").
  // Critico Migliorato: intervallo di minaccia raddoppiato («19-20/×2» → «17-20/×2», «20/×3» → «19-20/×3»)
  function critRaddoppiato(crit) {
    const m = String(crit).match(/^\s*(\d+)(?:\s*-\s*20)?\s*\/\s*(.+)$/);
    if (!m) return crit;
    const basso = 21 - 2 * (21 - Number(m[1]));
    return `${basso < 20 ? `${basso}-20` : '20'}/${m[2].replace(/x/g, '×')}`;
  }
  // L'arma (nome già normalizzato, senza potenziamento) è quella indicata se il nome la contiene, ma non se contiene
  // un'altra arma più lunga del wiki (es. «Arco lungo» non vale per «Arco lungo composito», che è un'arma diversa)
  function armaCombacia(nomeArma, voce) {
    const s = norm(voce);
    if (!s || !nomeArma.includes(s)) return false;
    if (nomeArma === s) return true;
    return !EQUIP.armi.some((v) => { const w = norm(v[0]); return w !== s && w.length > s.length && w.includes(s) && nomeArma.includes(w); });
  }

  // ---- Guerriero: Addestramento nelle Armature e Addestramento nelle Armi (pagina «Guerriero» di Golarion Insider) ----
  // Gruppi di armi dell'Addestramento nelle Armi; «*fuoco» = tutte le armi da fuoco, «*naturali» = attacchi naturali
  const GRUPPI_ARMI = {"Archi": ["Arco Corto", "Arco Corto Composito", "Arco Lungo", "Arco Lungo Composito"], "Armi a Lama Leggera": ["Affettacani", "Astrum", "Baionetta", "Bastone Animato", "Falcetto", "Gladio", "Hunga Munga", "Kama", "Kerambit", "Kukri", "Madu", "Pata", "Pugnale", "Pugnale Spaccaspada", "Quadrens", "Sciabola Dentata", "Scissor", "Sica", "Spada Corta", "Spada Farfalla", "Stocco", "Wakizashi"], "Armi a Lama Pesante": ["Bastone Animato a Doppia Katana", "Chakram", "Dao a Nove Anelli", "Falcata", "Falce", "Falchion", "Ji Dao Lian Doppio", "Katana", "Khopesh", "Klar", "Nodachi", "Sciabola Dentata", "Sciabola Elfica", "Scimitarra", "Shotel", "Spada a Due Lame", "Spada a Sette Rami", "Spada Aldori", "Spada Bastarda", "Spada del Tempio", "Spada Lunga", "Spada Rhoka", "Spadone", "Terbutje", "Terbutje Pesante"], "Armi ad Asta": ["Alabarda", "Alabarda Tridente", "Bec de Corbin", "Berdica", "Corsesca", "Falcione", "Falcione-Giusarma", "Forca da Prigionieri", "Giusarma", "Lancia Uncinata", "Mazzapicchio", "Naginata", "Nodachi", "Rhomphaia", "Roncone", "Squartacavalli", "Tepoztopilli", "Uncino Ogre", "Yueyachan"], "Armi d'Assedio": ["Ariete", "Balista", "Bombarda", "Catapulta", "Corvo", "Drago di Fuoco", "Dragone di Fuoco", "Mantelletto", "Ronfea", "Torre da Assiedo", "Trabucco"], "Armi da Combattimento Ravvicinato": ["Armatura Chiodata", "Baionetta", "Cestus", "Colpo Senz'Armi", "Dan Bong", "Dardo Wushu", "Emeici", "Guanto d'Arme", "Guanto d'Arme Chiodato", "Klar", "Madu", "Manganello", "Paletto di Legno", "Pennello di Ferro", "Pugnale da Mischia", "Randello Mere", "Scissor", "Scudo Chiodato Leggero", "Scudo Chiodato Pesante", "Scudo Leggero", "Scudo Pesante", "Tekko-Kagi", "Tirapugni", "Tonfa", "Ventaglio da Guerra"], "Armi da Fuoco": ["*fuoco"], "Armi da Lancio": ["Aklys", "Amentum", "Arpione", "Ascia da Lancio", "Astrum", "Bastone Fionda Halfling", "Bolas", "Boomerang", "Cerbottana", "Chakram", "Dardo", "Dardo Wushu", "Fionda", "Giavellotto", "Hunga Munga", "Kestros", "Lancia", "Lancia Corta", "Lazo", "Martello Leggero", "Pilum", "Propulsore", "Pugnale", "Randello", "Rete", "Rete da Cattura", "Scudo da Lancio", "Sheng Biao", "Shuriken", "Sibat", "Tridente", "Tubo della Polvere Velenosa"], "Armi da Monaco": ["Alabarda Tridente", "Bastone Bo", "Bastone Ferrato", "Cestus", "Colpo Senz'Armi", "Dan Bong", "Dao a Nove Anelli", "Dardo Wushu", "Doppio Kama Incatenato", "Emeici", "Frusta a Nove Sezioni", "Ji Dao Lian Doppio", "Jutte", "Kama", "Kusarigama", "Kyoketsu Shoge", "Lungchuan Tamo", "Nunchaku", "Sai", "Sansetsukon", "Shang Gou", "Sheng Biao", "Shuriken", "Siangham", "Spada a Sette Rami", "Spada a Doppia Lama a Tre Punte", "Spada del Tempio", "Spada Farfalla", "Tirapugni", "Tonfa", "Urumi", "Ventaglio da Guerra", "Yueyachan"], "Armi Doppie": ["Bastone Animato a Doppia Katana", "Bastone Bo", "Bastone Ferrato", "Doppia Ascia Orchesca", "Doppio Kama Incatenato", "Kusarigama", "Lancia con Catena", "Martello-Picco Gnomesco", "Mazzafrusto Doppio", "Spada a Due Lame", "Taiaha", "Urgrosh Nanico", "Yueyachan"], "Armi Naturali": ["Colpo Senz'Armi", "*naturali"], "Asce": ["Ascia", "Ascia Bipenne", "Ascia da Battaglia", "Ascia da Guerra Nanica", "Ascia da Lancio", "Ascia Uncinata", "Berdica", "Doppia Ascia Orchesca", "Gravina", "Noccoliera ad Ascia", "Pata", "Piccone Leggero", "Piccone Pesante"], "Balestre": ["Balestra a Mano", "Balestra a Ripetizione a Mano", "Balestra a Ripetizione Leggera", "Balestra a Ripetizione Pesante", "Balestra Doppia", "Balestra Leggera", "Balestra Pesante", "Balestra Subacquea Leggera", "Balestra Subacquea Pesante", "Tubo Lancia Frecce"], "Lance": ["Alabarda Tridente", "Amentum", "Arpione", "Giavellotto", "Lancia", "Lancia con Catena", "Lancia Corta", "Lancia da Cavaliere", "Lancia da Cinghiale", "Lancia Lunga", "Pilum", "Sibat", "Tridente"], "Martelli": ["Aklys", "Aspersorio da Battaglia", "Martello da Guerra", "Martello Leggero", "Mazza Leggera", "Mazza Pesante", "Randello", "Randello Mere", "Randello Pesante", "Spaccaterra", "Taiaha", "Tetsubo", "Wahaika"], "Mazzafrusti": ["Catena Chiodata", "Doppio Kama Incatenato", "Frusta", "Frusta a Nove Sezioni", "Frusta Scorpione", "Kusarigama", "Kyoketsu Shoge", "Lama Volante", "Lancia con Catena", "Liuxing Chui", "Mazzafrusto Doppio", "Mazzafrusto Leggero", "Mazzafrusto Pesante", "Morning Star", "Nunchaku", "Sansetsukon", "Urumi"]};
  // Gradini attivi (non sostituiti da un archetipo) dalla tabella di progressione: armature 1-4 (3°, 7°, 11°, 15°), armi 1-4 (5°, 9°, 13°, 17°)
  function guerrieroDi(d) {
    // Ogni gradino dalla tabella del Guerriero, saltando quelli che un archetipo scelto sostituisce
    const attivi = [];
    const t = (window.PF1_PROGRESSIONE || {}).Guerriero;
    for (const cl of d.classi) {
      if (nomeClasse(cl.nome) !== 'Guerriero' || !t) continue;
      const via = sceltiClasse(cl).flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
      const j = 4 + colonnaPrivilegi(t);
      t.righe.slice(0, Math.min(20, n(cl.livello))).forEach((r) => {
        for (const f of pezziPrivilegi(r[j])) {
          const voce = vociPrivilegi(f)[0];
          if (!voce || !via.some((x) => sovrapposte(voce, x))) attivi.push(f);
        }
      });
    }
    const passi = (re) => [...new Set(attivi.map((x) => String(x).trim().match(re)?.[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
    const arm = passi(/^Addestramento nelle Armature (\d)$/i);
    const armi = passi(/^Addestramento nelle Armi (\d)$/i);
    const scelti = d.guerriero?.gruppi || [];
    return {
      armature: Math.min(4, arm.length), // −1 penalità e +1 DES massimo per gradino
      movMedia: arm.includes(1), movPesante: arm.includes(2), // velocità normale con armatura media (dal 3°) e pesante (dal 7°)
      // Ogni gruppo: +1 quando lo si sceglie, +1 a ogni gradino successivo
      gruppi: armi.map((k) => ({ passo: k, gruppo: GRUPPI_ARMI[scelti[k - 1]] ? scelti[k - 1] : '', bonus: armi.filter((j) => j >= k).length })),
    };
  }
  // Armatura (non lo scudo): penalità alla prova ridotta e bonus di Destrezza massimo aumentato
  function armaturaGuerriero(gu, a) {
    if (!gu.armature || a.tipo === 'scudo') return a;
    const out = { ...a, penalita: Math.max(0, Math.abs(n(a.penalita)) - gu.armature) };
    if (a.desMax !== '' && a.desMax != null) out.desMax = n(a.desMax) + gu.armature;
    return out;
  }
  // Un'arma della scheda sta in un gruppo?
  function armaNelGruppo(a, gruppo) {
    const nome = norm(tipoArma(a));
    const v = EQUIP.armi.find((x) => norm(x[0]) === nome);
    return (GRUPPI_ARMI[gruppo] || []).some((voce) => (voce === '*fuoco' ? v?.[1] === 'Armi da Fuoco'
      : voce === '*naturali' ? v?.[1] === 'Attacchi Naturali' || /^(morso|artigli?|corna|corno|coda|ali|schianto|zoccoli?|tentacol[oi]|pungiglione|incornata)\b/.test(nome)
        : armaCombacia(nome, voce)));
  }
  // Bonus dell'Addestramento nelle Armi per un'arma: il più alto tra i gruppi che la contengono (non si sommano)
  const bonusAddestramentoArma = (gu, a) => Math.max(0, ...gu.gruppi.filter((g) => g.gruppo && armaNelGruppo(a, g.gruppo)).map((g) => g.bonus));
  function sezioneGuerriero(p, d, c) {
    const id = p.id;
    const gu = guerrieroDi(d);
    const usati = (k) => gu.gruppi.filter((g) => g.passo !== k && g.gruppo).map((g) => g.gruppo);
    const righeArmi = gu.gruppi.map((g) => {
      const armi = d.armi.filter((a) => g.gruppo && armaNelGruppo(a, g.gruppo)).map((a) => a.nome);
      return `<div class="pf-riga"><span class="muto">${['5°', '9°', '13°', '17°'][g.passo - 1]} livello</span>
        <select data-pf1="guerriero|gruppi|${g.passo - 1}" data-id="${id}" data-ridisegna-pf1><option value="">— gruppo di armi —</option>${opz(Object.keys(GRUPPI_ARMI).filter((x) => !usati(g.passo).includes(x)).map((x) => [x, x]), g.gruppo)}</select>
        <b>+${g.bonus}</b> <small class="muto">${g.gruppo ? (armi.length ? `colpo e danni con ${esc(armi.join(', '))} (già negli attacchi)` : 'nessuna arma della scheda in questo gruppo') : 'scegli il gruppo'}</small></div>`;
    }).join('');
    return `<div class="fede-righe">
        ${gu.armature ? `<div><span class="muto">Addestramento nelle Armature</span> <b>−${gu.armature}</b> penalità di armatura alla prova, <b>+${gu.armature}</b> DES massimo
          <small class="muto">(solo l'armatura, non lo scudo; già nella CA e nelle abilità) · velocità normale con armatura media${gu.movPesante ? ' e pesante' : ''}</small></div>`
          : '<div class="muto">Addestramento nelle Armature dal 3° livello (se l\'archetipo non lo sostituisce).</div>'}
        ${gu.gruppi.length ? `<div><span class="muto">Addestramento nelle Armi</span> <small class="muto">un gruppo nuovo al 5°, 9°, 13° e 17°; ogni gradino dà +1 a tutti i gruppi scelti prima. Se un'arma sta in più gruppi vale il bonus più alto. Lo stesso bonus vale nelle manovre con quelle armi e alla DMC contro Disarmare e Spezzare.</small></div>${righeArmi}`
          : '<div class="muto">Addestramento nelle Armi dal 5° livello (se l\'archetipo non lo sostituisce).</div>'}
      </div>`;
  }
  // ---- Cacciatore (pagina «Cacciatore» e «Cacciatore/Archetipi» di Golarion Insider) ----
  const archetipoCacciatore = (d, nome) => d.classi.some((cl) => nomeClasse(cl.nome) === 'Cacciatore' && (cl.archetipi || []).includes(nome));
  // Aspetti di Animale Focalizzato: [nome, effetto, valori per livello (1°-7°, 8°-14°, 15°+), cosa fa]
  // effetto: 'abil:Nome' (bonus di competenza; 'abil:Artigianato*' = tutte le Artigianato), car (potenziamento), 'natArm', o null (solo testo)
  const ASPETTI_BASE = [
    ['Cervo', null, [1.5, 3, 6], (v) => `+${v} m di potenziamento alla velocità base`],
    ['Falcone', 'abil:Percezione', [4, 6, 8], (v) => `+${v} competenza a Percezione`],
    ['Gufo', 'abil:Furtività', [4, 6, 8], (v) => `+${v} competenza a Furtività`],
    ['Lupo', null, [3, 6, 9], (v) => `fiuto entro ${v} m (doppio sopravvento, metà sottovento)`],
    ['Orso', 'COS', [2, 4, 6], (v) => `+${v} potenziamento a Costituzione`],
    ['Pipistrello', null, [18, 27, 27], (v, k) => `scurovisione ${v} m${k === 2 ? ' e percezione cieca 3 m' : ''}`],
    ['Rana', 'abil:Nuotare', [4, 6, 8], (v) => `+${v} competenza a Nuotare e ad Acrobazia per saltare`],
    ['Scimmia', 'abil:Scalare', [4, 6, 8], (v) => `+${v} competenza a Scalare`],
    ['Serpente', null, [2, 4, 6], (v) => `+${v} per colpire negli attacchi di opportunità e +${v} schivare alla CA contro di essi`],
    ['Tigre', 'DES', [2, 4, 6], (v) => `+${v} potenziamento a Destrezza`],
    ['Topo', null, [0, 0, 0], (v, k, L) => (L >= 12 ? 'eludere migliorato' : 'eludere (migliorato dal 12°)')],
    ['Toro', 'FOR', [2, 4, 6], (v) => `+${v} potenziamento a Forza`],
  ];
  // Cacciatore di Corte (Focalizzazione Raffinata): niente orso, toro, rana, scimmia, serpente, cervo, tigre, lupo; in più questi
  const ASPETTI_CORTE = [
    ['Aquila', 'CAR', [2, 4, 6], (v) => `+${v} potenziamento a Carisma`],
    ['Camaleonte', 'abil:Camuffare', [4, 6, 8], (v) => `+${v} competenza a Camuffare`],
    ['Castoro', 'abil:Artigianato*', [4, 6, 8], (v) => `+${v} competenza ad Artigianato`],
    ['Clamidosauro', 'abil:Intimidire', [4, 6, 8], (v) => `+${v} competenza a Intimidire`],
    ['Polpo', 'abil:Artista della Fuga', [4, 6, 8], (v) => `+${v} competenza ad Artista della Fuga`],
    ['Procione', 'abil:Rapidità di Mano', [4, 6, 8], (v) => `+${v} competenza a Rapidità di Mano`],
    ['Usignolo', 'abil:Intrattenere*', [4, 6, 8], (v) => `+${v} competenza a Intrattenere`],
    ['Volpe', 'abil:Raggirare', [4, 6, 8], (v) => `+${v} competenza a Raggirare`],
  ];
  // Cacciatore Parassitico (Parassita Focalizzato): solo questi
  const ASPETTI_PARASSITI = [
    ['Blatta', null, [4, 6, 8], (v) => `+${v} ai TS contro fame, sete, malattie, caldo e freddo e alle prove di COS contro il soffocamento`],
    ['Falena', null, [18, 27, 27], (v, k) => `scurovisione ${v} m${k === 2 ? ' e percezione cieca 3 m' : ''}`],
    ['Formica', 'FOR', [2, 4, 6], (v) => `+${v} potenziamento a Forza`],
    ['Granchio', 'abil:Nuotare', [4, 6, 8], (v) => `+${v} competenza a Nuotare e +${v - 2} alle manovre di lottare`],
    ['Insetto Stecco', null, [4, 6, 8], (v) => `visione crepuscolare e +${v} competenza a Furtività in foreste e pianure`],
    ['Mantide', null, [2, 4, 6], (v) => `+${v} agli attacchi di opportunità e +${v} competenza alle manovre di lottare`],
    ['Millepiedi', 'abil:Scalare', [2, 4, 6], (v) => `+${v} competenza a Scalare e +${v} alla DMC contro riposizionare, sbilanciare, spingere e trascinare`],
    ['Mosca', 'abil:Percezione', [2, 4, 6], (v) => `+${v} a Percezione e ad Acrobazia per l'equilibrio e per cadere`],
    ['Pulce', null, [4, 6, 8], (v) => `+${v} competenza ai TS contro le malattie e ad Acrobazia per saltare`],
    ['Ragno', 'abil:Furtività', [2, 4, 6], (v) => `+${v} competenza a Furtività, ai TS contro le ragnatele e per liberarsene`],
    ['Sanguisuga', null, [2, 4, 6], (v, k) => `+${v} competenza alle manovre di lottare; lottando per fare danni infligge ${[1, 3, 5][k]} di sanguinamento`],
    ['Scarabeo', 'natArm', [2, 4, 6], (v) => `+${v} potenziamento all'armatura naturale`],
    ['Scorpione', 'abil:Furtività', [4, 6, 8], (v) => `+${v} a Furtività e +${v - 2} alle manovre di lottare`],
    ['Verme', null, [25, 50, 75], (v) => `${v}% di ignorare critici e attacchi furtivi (come Fortificazione)`],
    ['Vespa', 'abil:Percezione', [4, 6, 8], (v) => `+${v} competenza a Percezione`],
  ];
  function cacciatoreDi(d) {
    const L = livelloClasse(d, 'Cacciatore');
    const ca = d.cacciatore = d.cacciatore || { aspetti: ['', ''], compagno: ['', ''], attivo: false, minuti: 0, compagnoMorto: false, giornaliero: '' };
    for (const k of ['aspetti', 'compagno']) if (!Array.isArray(ca[k])) ca[k] = ['', ''];
    const archi = d.classi.filter((cl) => nomeClasse(cl.nome) === 'Cacciatore').flatMap((cl) => sceltiClasse(cl));
    const via = archi.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
    const testiVia = archi.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').map((x) => x[2]));
    const tolto = (nome) => { const v = vociPrivilegi(nome)[0]; return (!!v && via.some((x) => sovrapposte(v, x)))
      || testiVia.some((t) => new RegExp(`(^|[^\\p{L}])${nome}(?![\\p{L}])`, 'iu').test(t)); };
    const ha = (nome) => archi.some((a) => a[0] === nome);
    const corte = ha('Cacciatore di Corte'), parassiti = ha('Cacciatore Parassitico'), ferino = ha('Cacciatore Ferino');
    const elenco = parassiti ? ASPETTI_PARASSITI
      : corte ? [...ASPETTI_BASE.filter((x) => ['Falcone', 'Gufo', 'Pipistrello', 'Topo'].includes(x[0])), ...ASPETTI_CORTE].sort((a, b) => a[0].localeCompare(b[0], 'it'))
        : ASPETTI_BASE;
    // Animale Focalizzato vero e proprio (o le sue varianti che funzionano allo stesso modo)
    const focalizzato = L >= 1 && (!tolto('Animale Focalizzato') || parassiti || ferino || ha('Capobranco'));
    const k = L >= 15 ? 2 : L >= 8 ? 1 : 0;
    const quanti = L >= 8 && !tolto('Secondo Animale Focalizzato') || (L >= 8 && ha('Capobranco')) ? 2 : 1;
    const aspetto = (nome) => {
      const x = elenco.find((y) => y[0] === nome);
      if (!x) return null;
      const v = x[2][k];
      const eff = [];
      if (x[1] && x[1].startsWith('abil:')) {
        const ab = x[1].slice(5);
        const tipo = ['Mosca', 'Scorpione'].includes(x[0]) ? 'senza tipo' : 'competenza';
        const nomi = ab.endsWith('*') ? Object.keys(d.abil || {}).filter((a) => a.startsWith(ab.slice(0, -1))) : [ab];
        for (const a of nomi) eff.push(E('abil:' + a, v, tipo));
      } else if (x[1] === 'natArm') eff.push(E('ca', v, 'potenziamento arm. naturale'));
      else if (x[1]) eff.push(E(x[1], v, 'potenziamento'));
      return { nome, eff, testo: `${nome}: ${x[3](v, k, L)}` };
    };
    return { L, ca, archi, tolto, ha, corte, parassiti, ferino, elenco, focalizzato, quanti, aspetto, minutiMax: L,
      seguireTracce: L >= 2 && !tolto('Seguire Tracce') ? Math.floor(L / 2) : 0,
      comandiBonus: L >= 7 && !tolto('Comandi Bonus') ? 1 + Math.floor((L - 7) / 6) : 0, // 7°, 13°, 19°
      talentiSquadra: L >= 3 ? Math.floor(L / 3) : 0 }; // 3°, 6°, 9°, 12°, 15°, 18°
  }
  // Aspetti attivi sul cacciatore: quelli scelti mentre è attivo (sempre per il ferino), quello del compagno morto, quello del 20°
  function aspettiSu(d) {
    if (!livelloClasse(d, 'Cacciatore')) return [];
    const cc = cacciatoreDi(d);
    if (!cc.focalizzato) return [];
    const nomi = [];
    if (cc.ca.attivo || cc.ferino) nomi.push(...cc.ca.aspetti.slice(0, cc.quanti));
    if (cc.ca.compagnoMorto && !cc.ferino) nomi.push(cc.ca.compagno[0]);
    if (cc.L >= 20 && !cc.tolto('Maestro Cacciatore')) nomi.push(cc.ca.giornaliero);
    return [...new Set(nomi.filter(Boolean))].map(cc.aspetto).filter(Boolean);
  }
  // Aspetti sul compagno animale (non contano nei minuti; finché il cacciatore non li cambia)
  function aspettiCompagno(d) {
    if (!livelloClasse(d, 'Cacciatore')) return [];
    const cc = cacciatoreDi(d);
    if (!cc.focalizzato || cc.ferino || cc.ca.compagnoMorto) return [];
    return [...new Set(cc.ca.compagno.slice(0, cc.quanti).filter(Boolean))].map(cc.aspetto).filter(Boolean);
  }
  // ---- Sacerdote Guerriero (pagina «Sacerdote_Guerriero» di Golarion Insider) ----
  const mediaDadoSacro = (s) => { const m = String(s || '').match(/(\d+)d(\d+)/); return m ? (Number(m[1]) * (Number(m[2]) + 1)) / 2 : 0; };
  // Danno dell'arma consacrata per taglia (Piccola o meno, Media, Grande o più): 1°, 5°, 10°, 15°, 20° livello
  const DANNO_SACRO = { piccola: ['1d4', '1d6', '1d8', '1d10', '2d6'], media: ['1d6', '1d8', '1d10', '2d6', '2d8'], grande: ['1d8', '2d6', '2d8', '3d6', '3d8'] };
  function sacerdoteDi(d) {
    const L = Math.min(20, livelloClasse(d, 'Sacerdote Guerriero'));
    const s = d.sacerdote = d.sacerdote || { arma: '', armaAttiva: false, armaRound: 0, armaSpeciali: 0, armaturaAttiva: false, armaturaMinuti: 0, armaturaSpeciali: 0, aspetto: false };
    const cl = d.classi.find((x) => nomeClasse(x.nome) === 'Sacerdote Guerriero');
    const archi = cl ? sceltiClasse(cl) : [];
    const ha = (nome) => archi.some((a) => a[0] === nome);
    const via = archi.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
    const tolto = (nome) => { const v = vociPrivilegi(nome)[0]; return !!v && via.some((x) => sostituitaA(v, x, 0)); };
    const armaOk = L >= 1 && !tolto('Arma Consacrata');
    // Campione della Fede: l'arma consacrata non si potenzia dal 4° (al 12° una capacità d'allineamento al giorno)
    const armaBonus = armaOk && !ha('Campione della Fede') && L >= 4 ? Math.min(5, Math.floor(L / 4)) : 0;
    const armaturaBonus = L >= 7 && !tolto('Armatura Consacrata') ? Math.min(5, 1 + Math.floor((L - 7) / 3)) : 0;
    const iT = Math.max(0, TAGLIE.findIndex((x) => x[0] === d.taglia));
    const riga = DANNO_SACRO[iT === 0 && !d.taglia ? 'media' : iT <= 3 ? 'piccola' : iT >= 5 ? 'grande' : 'media'];
    const dado = armaOk ? riga[Math.min(4, Math.floor(L / 5))] : '';
    // Armi consacrate: quelle con Arma Focalizzata e l'arma preferita della divinità
    const dio = divinitaDi(d);
    const preferite = dio?.arma ? dio.arma.split(/\s+o\s+|\s*[(),]\s*/).map((x) => x.trim()).filter(Boolean) : [];
    const consacrata = (a) => {
      if (!armaOk || !a) return false;
      const nomeArma = norm(tipoArma(a));
      return d.capacita.some((x) => baseTalento(x.nome || '') === norm('Arma Focalizzata') && armaCombacia(nomeArma, sceltaTalento(x.nome)))
        || preferite.some((x) => armaCombacia(nomeArma, x));
    };
    const parte = (B, spec) => Math.max(0, B - Math.min(B, n(spec))); // la parte del bonus non spesa in capacità speciali
    return {
      L, s, archi, ha, tolto, armaOk, armaBonus, armaturaBonus, dado, consacrata, preferite,
      pugno: ha('Pugno Consacrato'),
      roundMax: L, minutiMax: L,
      // Potenziamento totale dell'arma scelta con Arma Consacrata attiva (0 = nessun cambiamento)
      potArma: (a) => (s.armaAttiva && armaBonus && a.id === s.arma && consacrata(a) ? Math.min(5, n(a.potenziamento) + parte(armaBonus, s.armaSpeciali)) : 0),
      // Bonus in più all'armatura indossata (non agli scudi) con Armatura Consacrata attiva
      extraArmatura: (a) => (s.armaturaAttiva && armaturaBonus ? Math.max(0, Math.min(5, n(a.potenziamento) + parte(armaturaBonus, s.armaturaSpeciali)) - n(a.potenziamento)) : 0),
    };
  }
  function sezioneSacerdote(p, d, c) {
    const id = p.id;
    const sg = sacerdoteDi(d);
    const { L, s } = sg;
    const opzN = (max) => Array.from({ length: max + 1 }, (_, i) => [String(i), String(i)]);
    const armi = d.armi.filter((a) => sg.consacrata(a));
    let arma = '';
    if (sg.armaOk) {
      const att = sg.armaBonus ? `<div class="pf-riga"><span class="muto">Potenziamento +${sg.armaBonus}</span>
          <select data-pf1="sacerdote|arma" data-id="${id}" data-ridisegna-pf1><option value="">— arma —</option>${opz(armi.map((a) => [a.id, a.nome || 'arma']), s.arma)}</select>
          <button class="btn-piccolo${s.armaAttiva ? ' attivo' : ''}" data-azione="pf1-sg-arma" data-id="${id}">${s.armaAttiva ? '✔ attivo' : 'Attiva'}</button>
          <span class="pf-pallini" title="Round usati oggi">${pallini(sg.roundMax, n(s.armaRound), `data-azione="pf1-sg-round" data-id="${id}"`)}</span>
          <label title="Parte del bonus spesa in capacità speciali delle armi (Affilata, Infuocata…) invece che in potenziamento">capacità speciali <select data-pf1="sacerdote|armaSpeciali" data-id="${id}" data-ridisegna-pf1>${opz(opzN(sg.armaBonus), String(n(s.armaSpeciali)))}</select></label>
          <small class="muto">${sg.roundMax} round al giorno, anche non consecutivi · azione veloce · con il potenziamento dell'arma al massimo +5 · finisce se l'arma lascia la mano · già negli Attacchi</small></div>` : '';
      arma = `<div><span class="muto">Arma Consacrata</span> danno <b>${esc(sg.dado)}</b> <small class="muto">(usato se più alto di quello dell'arma, già negli Attacchi) · armi consacrate: ${armi.length ? esc(armi.map((a) => a.nome).join(', ')) : 'nessuna tra gli Attacchi'}${sg.preferite.length ? ` · arma preferita della divinità: ${esc(sg.preferite.join(' o '))}` : ' · scegli la divinità per la sua arma preferita'} · le altre: con Arma Focalizzata</small></div>${att}
        ${sg.ha('Campione della Fede') && L >= 12 ? '<div><small class="muto">Campione della Fede: una volta al giorno, con un\'azione veloce, l\'arma consacrata ottiene la capacità del suo allineamento (Anarchica, Assiomatica, Sacra o Sacrilega) per L round.</small></div>' : ''}`;
    } else if (L >= 1) arma = `<div><small class="muto">Arma Consacrata sostituita dall'archetipo.</small></div>`;
    const armatura = sg.armaturaBonus ? `<div class="pf-riga"><span class="muto">Armatura Consacrata +${sg.armaturaBonus}</span>
        <button class="btn-piccolo${s.armaturaAttiva ? ' attivo' : ''}" data-azione="pf1-sg-armatura" data-id="${id}">${s.armaturaAttiva ? '✔ attivo' : 'Attiva'}</button>
        <span class="pf-pallini" title="Minuti usati oggi">${pallini(sg.minutiMax, n(s.armaturaMinuti), `data-azione="pf1-sg-minuti" data-id="${id}"`)}</span>
        <label title="Parte del bonus spesa in capacità speciali delle armature (Fortificazione, Resistenza all'energia…) invece che in potenziamento">capacità speciali <select data-pf1="sacerdote|armaturaSpeciali" data-id="${id}" data-ridisegna-pf1>${opz(opzN(sg.armaturaBonus), String(n(s.armaturaSpeciali)))}</select></label>
        <small class="muto">${sg.minutiMax} minuti al giorno, a incrementi di 1 minuto · azione veloce · solo l'armatura indossata, non gli scudi · al massimo +5 · già nella CA</small></div>` : '';
    const ab = (x) => (c.abil[x] !== undefined ? ` (${segno(c.abil[x])})` : '');
    const priv = [
      [1, 'Aura', 'aura dell\'allineamento della divinità, come quella del chierico'],
      [1, 'Benedizione (minore)', `${sg.ha('Comandante Divino') ? 'nessuna (Cavalcatura)' : sg.ha('Sacerdote della Forgia') ? 'una sola benedizione' : 'due benedizioni della divinità'}: ${3 + Math.floor(L / 2)} usi al giorno in tutto (sezione Fede)`],
      [1, 'Arma Focalizzata', 'talento bonus con un’arma qualsiasi (non solo la preferita della divinità); se l’arma preferita è il colpo senz’armi, anche Colpo Senz’Armi Migliorato bonus'],
      [1, 'Lancio Spontaneo', 'perde un incantesimo preparato per lanciare un incantesimo di cura (o infliggi, secondo l\'energia) dello stesso livello o inferiore'],
      [2, 'Fervore', 'cura come Imposizione delle Mani (o ferisce i non morti); oppure, con un\'azione veloce, lancia su di sé un incantesimo da sacerdote guerriero (sezione Energia)'],
      [3, 'Talento Bonus', 'al 3° e ogni 3 livelli: talenti di combattimento; per i loro prerequisiti il livello da sacerdote guerriero vale come BAB (sommato a quello di altre classi e DV razziali) e come livello da guerriero'],
      [4, 'Incanalare Energia', 'spende 2 usi di Fervore per incanalare energia come un chierico del suo livello (sezione Energia)'],
      [20, 'Aspetto della Guerra', `una volta al giorno, per 1 minuto con un'azione veloce: livello come BAB, RD 10/—, velocità piena con ogni armatura e carico, le benedizioni non consumano usi${sg.ha('Zelota della Mantide') ? ' (Zelota della Mantide: invece della velocità, ogni attacco infligge sanguinamento pari al modificatore di DES)' : ''}`],
    ].map(([liv, nome, eff]) => {
      const via = sg.tolto(nome);
      return `<li class="${liv <= L && !via ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}°)</small> — ${via ? '<i>sostituito dall\'archetipo</i>' : esc(eff)}</li>`;
    }).join('');
    // Note degli archetipi scelti
    const arc = [];
    if (sg.ha('Campione della Fede')) arc.push(`Campione della Fede: Individuazione dell'allineamento opposto (3°, azione di movimento); Punire (4°) ${1 + Math.floor((L - 4) / 4)}/giorno con 2 usi di Fervore: + CAR al colpo e + livello ai danni contro un bersaglio dell'allineamento opposto (il doppio al primo colpo contro un esterno di quel sottotipo), supera ogni RD, + CAR deviazione alla CA contro i suoi attacchi`);
    if (sg.ha('Capo del Culto')) arc.push(`Capo del Culto: 4 gradi per livello e abilità di classe proprie (già nella scheda); Ben Nascosto +2 a Camuffare${ab('Camuffare')} e Furtività${ab('Furtività')}; attacco furtivo +${L >= 3 ? Math.floor(L / 3) : 0}d6 (sezione Attacco furtivo); Estasiare (4°) con 2 usi di Fervore; Nascondersi in Piena Vista (12°)`);
    if (sg.ha('Comandante Divino')) arc.push('Comandante Divino: niente benedizioni ma una cavalcatura (compagno animale con il livello da sacerdote guerriero come livello da druido; aggiungila nei Compagni); Tattico da Battaglia (3°, 12°), Cavalcatura Benedetta (6°), Benedire Armate (15°)');
    if (sg.ha('Disincantatore')) arc.push('Disincantatore: talenti bonus da una lista ristretta (Abilità Focalizzata (Sapienza Magica), Controincantesimo Migliorato, Incantesimi Focalizzati (Abiurazione), Riflessi Fulminei, Tempra Possente, Volontà di Ferro e simili); Interferenza Mistica (4°) al posto di Incanalare Energia; Bandire Incantamento (6°)');
    if (sg.pugno) arc.push(`Pugno Consacrato: senza armatura né scudo e con carico leggero + SAG alla CA e alla DMC${L >= 4 ? ` e +${Math.floor(L / 4)} schivare` : ''} (già nella scheda se non indossi armature); Raffica di Colpi come il monaco; Colpo Senz'Armi Migliorato bonus, danni da monaco del suo livello; Tempra Benedetta (3°, 9°); Talenti di Stile (6°, 12°, 18°); riserva ki (7°, livello − 3 da monaco)`);
    if (sg.ha('Sacerdote della Forgia')) arc.push(`Sacerdote della Forgia: una sola benedizione; incantesimi della forgia in più; +${Math.floor(L / 2)} ad Artigianato per oggetti di metallo (2°); Creare Armi e Armature Magiche bonus (3°); Legame con il Creatore (4°, 2 usi di Fervore per +1 all'arma o armatura consacrata creata da lui); resistenza al fuoco ${L >= 13 ? 10 : L >= 6 ? 5 : 0}`);
    if (sg.ha('Zelota della Mantide')) arc.push(`Zelota della Mantide: deve venerare Achaekek; competenze armi semplici, da guerra, sciabola dentata, armature leggere, niente scudi; attacco furtivo +${Math.floor(L / 4)}d6 al posto di Arma Consacrata; Riflessi Sacri (7°): Schivare Prodigioso per ${L} minuti al giorno con armatura leggera o nessuna, al posto di Armatura Consacrata`);
    return `<div class="fede-righe">${arma}${armatura}
        ${L >= 20 && !sg.tolto('Aspetto della Guerra') ? `<div class="pf-riga"><span class="muto">Aspetto della Guerra</span> <label class="pf-chk"><input type="checkbox" data-pf1="sacerdote|aspetto" data-id="${id}" data-ridisegna-pf1 ${s.aspetto ? 'checked' : ''}> usato oggi</label></div>` : ''}
      </div>
      <ul class="pf-privilegi">${priv}</ul>
      ${arc.length ? `<p class="muto pf-aiuto">${arc.map(esc).join('<br>')}</p>` : ''}
      <p class="muto pf-aiuto">Linguaggi bonus: Abissale, Celestiale e Infernale, oltre a quelli della razza.</p>`;
  }
  function effettiCacciatore(d) {
    const out = aspettiSu(d).flatMap((a) => a.eff.map((e) => ({ ...e, fonte: `Animale focalizzato: ${a.nome}` })));
    const cc = livelloClasse(d, 'Cacciatore') ? cacciatoreDi(d) : null;
    // Saltatore Naturale (Corridore dei Tetti): + ½ livello ad Acrobazia per saltare: solo nota nella sezione
    return cc ? out : [];
  }
  function sezioneCacciatore(p, d, c) {
    const id = p.id;
    const cc = cacciatoreDi(d);
    const L = cc.L;
    const ca = cc.ca;
    const opzA = (sel, attr) => `<select ${attr}><option value="">— aspetto —</option>${opz(cc.elenco.map((x) => [x[0], x[0]]), sel)}</select>`;
    const riga = (nomi) => nomi.filter(Boolean).map((x) => cc.aspetto(x)?.testo).filter(Boolean).map(esc).join(' · ');
    const nomeFoc = cc.parassiti ? 'Parassita Focalizzato' : cc.ferino ? 'Fiera Focalizzata' : cc.ha('Capobranco') ? 'Branco Focalizzato' : 'Animale Focalizzato';
    let foc = '';
    if (cc.focalizzato) {
      const scegliSe = Array.from({ length: cc.quanti }, (_, i) => opzA(ca.aspetti[i], `data-pf1="cacciatore|aspetti|${i}" data-id="${id}" data-ridisegna-pf1`)).join(' ');
      const scegliComp = Array.from({ length: cc.quanti }, (_, i) => opzA(ca.compagno[i], `data-pf1="cacciatore|compagno|${i}" data-id="${id}" data-ridisegna-pf1`)).join(' ');
      const attivi = aspettiSu(d);
      foc = `<div><span class="muto">${nomeFoc}</span> ${cc.quanti === 2 ? '<small class="muto">(due aspetti dall\'8°)</small>' : ''}</div>
        <div class="pf-riga"><span class="muto">Su di sé</span> ${scegliSe}
          ${cc.ferino ? '<small class="muto">sempre attivo, senza limite di durata (si toglie con un\'azione gratuita)</small>'
            : `<button class="btn-piccolo${ca.attivo ? ' attivo' : ''}" data-azione="pf1-cac-attivo" data-id="${id}">${ca.attivo ? '✔ attivo' : 'Attiva'}</button>
          <span class="pf-pallini" title="Minuti usati oggi">${pallini(cc.minutiMax, n(ca.minuti), `data-azione="pf1-cac-minuti" data-id="${id}"`)}</span>
          <small class="muto">${cc.minutiMax} minuti al giorno (a incrementi di 1 minuto) · azione veloce</small>`}</div>
        ${!cc.ferino ? `<div class="pf-riga"><span class="muto">Sul compagno</span> ${scegliComp}
          <label class="pf-chk"><input type="checkbox" data-pf1="cacciatore|compagnoMorto" data-id="${id}" data-ridisegna-pf1 ${ca.compagnoMorto ? 'checked' : ''}> compagno morto: ${cc.quanti === 2 ? 'il primo aspetto' : 'l\'aspetto'} del compagno vale su di sé</label>
          <small class="muto">nessun limite di durata; si cambia con la stessa azione veloce${ca.compagno.some(Boolean) && !ca.compagnoMorto ? ` · ${riga(ca.compagno.slice(0, cc.quanti))} (le caratteristiche sono già nella scheda del compagno)` : ''}</small></div>` : ''}
        ${L >= 20 && !cc.tolto('Maestro Cacciatore') ? `<div class="pf-riga"><span class="muto">Maestro Cacciatore</span> ${opzA(ca.giornaliero, `data-pf1="cacciatore|giornaliero" data-id="${id}" data-ridisegna-pf1`)} <small class="muto">un aspetto su di sé per tutto il giorno, in più</small></div>` : ''}
        <div><small>${attivi.length ? `<b>Attivi su di sé:</b> ${esc(attivi.map((a) => a.testo).join(' · '))} <span class="muto">(bonus numerici già nella scheda)</span>` : '<span class="muto">Nessun aspetto attivo su di sé.</span>'}</small></div>`;
    } else if (L >= 1) {
      foc = `<div class="muto"><small>Animale Focalizzato sostituito dall'archetipo (${esc(cc.archi.map((a) => a[0]).join(', '))}): vedi la descrizione dell'archetipo.</small></div>`;
    }
    const sopr = c.abil['Sopravvivenza'];
    const priv = [
      [1, 'Compagno Animale', cc.ferino ? 'nessuno (Solitario)' : 'livello effettivo da druido pari al livello da cacciatore (si somma ad altre classi che danno il compagno); aggiungilo nei Compagni. Morto il compagno, gli Evoca Alleato Naturale durano 1 minuto/livello (uno alla volta)'],
      [1, 'Addestramento alla Natura', 'il livello da cacciatore vale come livello da druido e da ranger per talenti, tratti e opzioni del compagno animale'],
      [1, 'Empatia Selvatica', `${segno(L + livelloClasse(d, 'Druido') + livelloClasse(d, 'Ranger') + c.m.CAR)} (livello + CAR) per migliorare l'atteggiamento di un animale (bestie magiche con INT 1-2: −4)`],
      [1, 'Incantesimi', 'spontanei con SAG dalla lista da cacciatore (druido fino al 6° e ranger, il livello più basso); orazioni; gli Evoca Alleato Naturale si aggiungono da soli ai conosciuti'],
      [2, 'Compagno Preciso', 'talento bonus: Grande Fiancheggiatore (anche al compagno) o Tiro Preciso, senza prerequisiti'],
      [2, 'Seguire Tracce', `+${Math.max(1, Math.floor(L / 2))} a Sopravvivenza per seguire tracce${sopr !== undefined ? ` (${segno(sopr + Math.floor(L / 2))})` : ''}`],
      [3, 'Tattiche del Cacciatore', 'il compagno ottiene i talenti di squadra del cacciatore senza prerequisiti'],
      [3, 'Talento di Squadra', `${cc.talentiSquadra} talenti di squadra bonus (3° e ogni 3 livelli); l'ultimo si può cambiare SAG volte al giorno (min 1) con un'azione standard`],
      [4, 'Legame Empatico Migliorato', 'legame empatico col compagno; vede con i suoi occhi (azione veloce, entro 1,5 km), intanto è accecato'],
      [5, 'Andatura nel Bosco', 'lui e il compagno attraversano il sottobosco naturale senza rallentare né subire danni'],
      [7, 'Comandi Bonus', `${cc.comandiBonus} comand${cc.comandiBonus === 1 ? 'o' : 'i'} bonus per il compagno (7°, 13°, 19°)`],
      [8, 'Secondo Animale Focalizzato', 'due aspetti su di sé e due sul compagno'],
      [8, 'Rapido Segugio', 'segue tracce a velocità normale senza −5; −10 invece di −20 a velocità doppia'],
      [10, 'Rianimare Compagno Animale', `${L >= 16 ? 'Resurrezione' : 'Rianimare Morti'} sul compagno come capacità magica; dà un livello negativo che sparisce dopo 24 ore`],
      [11, 'Parlare con il Padrone', 'lui e il compagno si parlano come in una lingua comune'],
      [14, 'Legame Empatico Superiore', 'legame empatico fino a 15 km, telepatia entro 1,5 km'],
      [17, 'Tutt\'Uno con il Selvaggio', 'gli animali dello stesso tipo degli aspetti non lo attaccano; può demoralizzarli con un\'azione veloce (1d20 + livello + CAR)'],
      [20, 'Maestro Cacciatore', 'segue le tracce a piena velocità senza penalità; un aspetto in più per tutto il giorno'],
    ].map(([liv, nome, eff]) => {
      const via = cc.tolto(nome);
      return `<li class="${liv <= L && !via ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}°)</small> — ${via ? '<i>sostituito dall\'archetipo</i>' : esc(eff)}</li>`;
    }).join('');
    const empatia = `<button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="empatia" title="Tira l'empatia selvatica">🎲</button>`;
    return `<div class="fede-righe">${foc}
        <div><span class="muto">Empatia selvatica</span> <b>${segno(L + livelloClasse(d, 'Druido') + livelloClasse(d, 'Ranger') + c.m.CAR)}</b> ${empatia}</div>
      </div>
      <ul class="pf-poteri">${priv}</ul>`;
  }

  // ---- Investigatore (pagina «Investigatore» di Golarion Insider) ----
  // Doti da investigatore: [nome, livello minimo, richiede, effetto in breve, va precisata (arma/abilità/dote scelta), si può prendere più volte]
  // L'asterisco (*) segna le doti che si aggiungono al combattimento studiato: una sola per attacco, scelta prima del tiro
  const DOTI_INVESTIGATORE = [
    ['Aiuto Senza Sforzo', 1, '', 'Aiutare un Altro come azione di movimento, o come azione veloce spendendo 1 ispirazione'],
    ['Allerta Ispirata', 1, '', 'spendendo 1 ispirazione (senza azione) ignora la condizione impreparato quando la subisce'],
    ['Colpo Didattico', 1, '', 'invece del danno del colpo studiato mostra il punto debole: il primo colpo di ogni alleato entro 9 m fa +⅓ del livello (precisione)'],
    ['Conoscenza degli Oggetti', 7, '', 'identifica proprietà e parole di comando degli oggetti magici con Sapienza Magica, senza Individuazione del Magico'],
    ['Dote dei Congegni', 1, '', 'Utilizzare Congegni Magici anche senza gradi; con i gradi, ispirazione gratuita su quell\'abilità'],
    ['Doti da Ladro', 1, '', 'una dote da ladro dell\'elenco consentito (il livello da investigatore vale come livello da ladro)', true, true],
    ['Empatia', 5, '', 'Intuizione: tira 2d20 e tiene il migliore (anche il dado di ispirazione); 1/giorno con 1 ispirazione legge i pensieri superficiali (Volontà nega)'],
    ['Fini Reconditi', 11, '', 'messaggi segreti con Raggirare e falsi con Linguistica: dado di ispirazione tirato due volte; ispirazione gratuita ai TS contro divinazioni'],
    ['Intelligenza Ispirata', 1, '', 'ispirazione gratuita a Conoscenze, Linguistica e Sapienza Magica anche senza gradi'],
    ['Intimidazione Ispirata', 1, '', 'dopo aver demoralizzato, ogni ispirazione spesa aggiunge +5 al risultato per la durata (servono gradi in Intimidire)'],
    ['Intuizione della Cronaca', 1, '', 'studia una Cronaca dei Cercatori come azione standard; con 1 ispirazione ne tiene i benefici per INT ore più un extra'],
    ['Ispirazione Ampliata', 1, '', 'ispirazione gratuita a Diplomazia, Guarire, Intuizione, Percezione e Professione (con i gradi)'],
    ['Ispirazione Combattiva', 9, '', 'ispirazione ai tiri per colpire e ai TS costa 1 uso invece di 2'],
    ['Ispirazione Combattiva Superiore', 19, 'Ispirazione Combattiva', 'con l\'arma scelta l\'ispirazione agli attacchi non costa usi, finché ne resta almeno uno', true],
    ['Ispirazione del Sottobosco Criminale', 1, '', 'ispirazione gratuita a Camuffare, Disattivare Congegni, Intimidire, Raggirare e Rapidità di Mano (con i gradi)'],
    ['Ispirazione Incredibile', 7, '', 'dado di ispirazione d8 invece di d6 (2d8 con Vera Ispirazione)'],
    ['Ispirazione non Convenzionale', 1, '', 'ispirazione gratuita all\'abilità scelta', true],
    ['Ispirazione Tenace', 13, '', 'il dado di ispirazione si tira due volte e si tiene il migliore'],
    ['Maestria Ispirante', 7, '', 'dopo aver identificato un mostro con Conoscenze, 1 ispirazione (azione veloce): alleati entro 9 m +4 cognitivo a colpire contro quel tipo di mostro per 1 round'],
    ['Offensiva Debilitante*', 7, '', 'il bersaglio studiato danneggiato è infermo per 1 round'],
    ['Offensiva Fiaccante*', 5, '', 'il bersaglio studiato danneggiato non fa attacchi di opportunità per 1 round'],
    ['Colpo Squinternante*', 9, '', 'colpo studiato: Sbilanciare gratuito, senza attacchi di opportunità'],
    ['Colpo Riposizionante*', 13, '', 'colpo studiato: Riposizionare gratuito, senza attacchi di opportunità'],
    ['Colpo Rubante*', 13, '', 'colpo studiato: Rubare gratuito, senza attacchi di opportunità'],
    ['Colpo Assordante*', 15, '', 'colpo studiato: Tempra o assordato per sempre (riuscito: 1 round)'],
    ['Colpo Accecante*', 17, '', 'colpo studiato: Tempra o accecato per sempre (riuscito: abbagliato 1d4 round)'],
    ['Colpo Confondente*', 19, '', 'colpo studiato: Tempra o confuso 1d4+1 round (riuscito: 1 round)'],
    ['Ricordo Eidetico', 11, '', 'prende sempre 10 a Conoscenze; con 1 ispirazione prende 20, anche se distratto o in pericolo'],
    ['Scoperte dell\'Alchimista', 1, '', 'una scoperta tra Cognatogeno, Combinare Estratti, Convertire Veleno, Diluizione, Elisir della Vita, Infusione, Mutageno, Pozione Estesa, Pozione Eterna, Pozione Potenziata, Veleno Concentrato (livello da investigatore come livello da alchimista)', true, true],
    ['Seguire Tracce Percettivo', 1, '', 'trova e segue tracce con Percezione invece di Sopravvivenza (servono gradi in Percezione)'],
    ['Studiare Rapidamente', 1, '', 'combattimento studiato come azione veloce invece che di movimento'],
  ];
  // Abilità con ispirazione gratuita (con i gradi, salvo Intelligenza Ispirata per le sue)
  const ISP_GRATIS = {
    '': ['Conoscenze', 'Linguistica', 'Sapienza Magica'],
    'Ispirazione Ampliata': ['Diplomazia', 'Guarire', 'Intuizione', 'Percezione', 'Professione'],
    'Ispirazione del Sottobosco Criminale': ['Camuffare', 'Disattivare Congegni', 'Intimidire', 'Raggirare', 'Rapidità di Mano'],
    'Dote dei Congegni': ['Utilizzare Congegni Magici'],
  };
  function investigatoreDi(d, c) {
    const L = livelloClasse(d, 'Investigatore');
    const iv = d.investigatore = d.investigatore || { ispUsati: 0, studio: false, doti: [] };
    if (!Array.isArray(iv.doti)) iv.doti = [];
    // Archetipi scelti: privilegi sostituiti e Interrogatore
    const archi = d.classi.filter((cl) => nomeClasse(cl.nome) === 'Investigatore').flatMap((cl) => sceltiClasse(cl));
    const via = archi.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
    // (anche dentro frasi come «Percepire Trappole al 3° livello e le Doti…»; «Alchimia» non è «Alchimia Rapida»)
    const testiVia = archi.flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').map((x) => x[2]));
    const tolto = (nome) => { const v = vociPrivilegi(nome)[0]; return (!!v && via.some((x) => sovrapposte(v, x)))
      || testiVia.some((t) => new RegExp(`(^|[^\p{L}])${nome}(?!\s+Rapida)(?![\p{L}])`, 'iu').test(t)); };
    const interrogatore = archi.some((a) => a[0] === 'Interrogatore');
    const eidetico = interrogatore && L >= 5; // Ricordo Eidetico come dote bonus
    const ha = (nome) => iv.doti.some((x) => x === nome || x.startsWith(nome + ':')) || (eidetico && nome === 'Ricordo Eidetico');
    const INT = c ? c.m.INT : 0;
    const faccia = ha('Ispirazione Incredibile') ? 'd8' : 'd6';
    return {
      L, iv, ha, tolto, interrogatore, eidetico,
      // Tuttologo (Interrogatore): +1 al 2°, +1 al 5° e ogni 3 livelli, fino a +6 al 17°
      tuttologo: interrogatore && L >= 2 ? Math.min(6, 1 + Math.floor((L - 2) / 3)) : 0,
      extra: 3 * d.capacita.filter((x) => baseTalento(x.nome || '') === norm('Ispirazione Extra')).length, // talento Ispirazione Extra: +3 usi ogni volta
      riserva: Math.max(1, Math.max(1, Math.floor(L / 2)) + INT) + 3 * d.capacita.filter((x) => baseTalento(x.nome || '') === norm('Ispirazione Extra')).length, // ½ livello (almeno 1, quindi 1 anche al 1°) + INT, minimo 1, si riempie ogni giorno
      dado: (L >= 20 ? '2' : '1') + faccia, // Vera Ispirazione al 20°: 2d6 (2d8)
      costoAttacco: ha('Ispirazione Combattiva') ? 1 : 2, // tiri per colpire e TS
      trappole: tolto('Scoprire Trappole') ? 0 : Math.max(1, Math.floor(L / 2)), // Scoprire Trappole
      veleno: L >= 11 && !tolto('Immunità al Veleno') ? 'immune' : tolto('Resistenza al Veleno') ? 0 : L >= 8 ? 6 : L >= 5 ? 4 : L >= 2 ? 2 : 0, // Resistenza al Veleno
      percepire: L >= 3 && !tolto('Percepire Trappole') ? Math.min(6, 1 + Math.floor((L - 3) / 3)) : 0, // Percepire Trappole: 3°, 6°, 9°… fino a +6 al 18°
      studio: L >= 4 && !tolto('Combattimento Studiato') ? Math.floor(L / 2) : 0, // Combattimento Studiato
      durata: Math.max(1, INT),
      colpo: L >= 4 && !tolto('Colpo Studiato') ? Math.min(9, 1 + Math.floor((L - 4) / 2)) : 0, // Colpo Studiato: 1d6 al 4°, +1d6 ogni 2 livelli, 9d6 al 20°
      nDoti: L >= 3 ? Math.floor((L - 1) / 2) : 0, // 3°, 5°, 7°…
    };
  }
  // Scoprire Trappole: + ½ livello (minimo +1) a Disattivare Congegni (a Percezione solo per trovare trappole: nota nella sezione)
  function effettiInvestigatore(d) {
    if (!livelloClasse(d, 'Investigatore')) return [];
    const iv = investigatoreDi(d);
    const out = iv.trappole ? [{ ...E('abil:Disattivare Congegni', iv.trappole), fonte: 'Scoprire Trappole (investigatore)' }] : [];
    // Tuttologo (Interrogatore): alle abilità di Conoscenze con almeno un grado
    if (iv.tuttologo) for (const [k, x] of Object.entries(d.abil || {})) if (/^Conoscenze \(/.test(k) && n(x?.gradi) > 0) out.push({ ...E('abil:' + k, iv.tuttologo), fonte: 'Tuttologo (interrogatore)' });
    return out;
  }
  // Bonus ai TS solo in certe situazioni: Resistenza al Veleno, Percepire Trappole
  function condInvestigatore(d) {
    if (!livelloClasse(d, 'Investigatore')) return [];
    const iv = investigatoreDi(d);
    return [
      typeof iv.veleno === 'number' && iv.veleno ? { id: 'inv-veleno', testo: 'contro veleni', valore: iv.veleno, tipo: 'senza tipo', ts: 'tutti', tratto: 'Resistenza al Veleno (investigatore)' } : null,
      iv.percepire ? { id: 'inv-trappole', testo: 'contro trappole', valore: iv.percepire, tipo: 'senza tipo', ts: 'riflessi', tratto: 'Percepire Trappole (investigatore)' } : null,
    ].filter(Boolean);
  }
  // ---- Inquisitore: giudizi, privilegi con i loro valori, talenti concessi dall'inquisizione ----
  function sezioneInquisitore(p, d, c) {
    const id = p.id;
    const L = livelloClasse(d, 'Inquisitore');
    const q = datiInq(d);
    const { chk } = aiutanti(p, c);
    const usi = giudiziAlGiorno(L);
    const quanti = giudiziMax(L);
    const tipo = q.profano ? 'profano' : 'sacro';
    const scelte = Array.from({ length: quanti }, (_, i) => `<label>${quanti > 1 ? `${i + 1}° giudizio` : 'Giudizio'} <select data-pf1="inquisitore|giudizi|${i}" data-id="${id}" data-ridisegna-pf1>
        <option value="">— scegli —</option>${opz(Object.keys(GIUDIZI).map((g) => [g, `${g}: ${GIUDIZI[g](L).testo}`]), (q.giudizi || [])[i] || '')}</select></label>`).join('');
    const iq = inquisizioneScelta(d);
    const sag = c.m.SAG;
    const priv = [
      [1, 'Sguardo Austero', `+${Math.max(1, Math.floor(L / 2))} morale a Intimidire e Intuizione (già nelle abilità)`],
      [1, 'Conoscenza dei Mostri', `+${sag} (mod. SAG) alle prove di Conoscenze per identificare i mostri`],
      [2, 'Iniziativa Astuta', `+${sag} (mod. SAG) all'iniziativa (già calcolato)`],
      [2, 'Individuazione dell\'Allineamento', 'bene, caos, legge o male a volontà, uno alla volta'],
      [2, 'Seguire Tracce', `+${Math.floor(L / 2)} a Sopravvivenza per seguire o identificare tracce`],
      [3, 'Talenti di Squadra', `${Math.floor(L / 3)} talenti bonus di squadra (si aggiungono tra i talenti); Tattiche Solitarie: gli alleati contano come se li avessero`],
      [5, 'Anatema', `${L} round al giorno, azione veloce: l'arma diventa anatema contro un tipo di creatura${L >= 12 ? ' (+4d6, Anatema Maggiore)' : ' (+2d6)'}`],
      [5, 'Rivela Bugie', `${L} round al giorno, azione immediata`],
      [11, 'Prestante', 'TS di Tempra e Volontà superati contro effetti parziali: nessun effetto (armatura leggera, media o nessuna)'],
      [14, 'Sfruttare Debolezze', 'i critici ignorano la RD e sospendono la rigenerazione'],
      [17, 'Uccisore', 'un giudizio conta come di 5 livelli più alto'],
      [20, 'Vero Giudizio', `Tempra CD ${10 + Math.floor(L / 2) + sag} o muore`],
    ].filter(([lv, nome]) => L >= lv && haPrivilegio(nome, d) !== false);
    const concessi = talentiConcessi(d);
    return `<div class="pf-riga"><b>Giudizio</b> <span class="muto">${usi} al giorno · azione veloce · dura fino alla fine del combattimento${quanti > 1 ? ` · ${quanti} giudizi insieme` : ''}</span>
        <span class="pf-pallini">${pallini(usi, Math.min(usi, n(q.usati)), `data-azione="pf1-inq-uso" data-id="${id}"`)}</span>
        <button class="btn-piccolo${q.attivo ? ' acceso' : ''}" data-azione="pf1-inq-giudizio" data-id="${id}" title="${q.attivo ? 'Fine del combattimento: i bonus cessano' : 'Pronuncia il giudizio: usa un utilizzo e attiva i bonus sulla scheda'}">${q.attivo ? '⚖ Attivo · termina' : '⚖ Pronuncia il giudizio'}</button></div>
      <div class="pf-riga">${scelte}
        <label class="pf-chk" title="Gli inquisitori malvagi hanno bonus profani; i neutrali scelgono una volta per tutte">${chk('inquisitore|profano', q.profano, 'data-ridisegna-pf1')} bonus profani</label></div>
      <p class="muto pf-aiuto">Con il giudizio attivo i bonus ${tipo === 'sacro' ? 'sacri' : 'profani'} di Distruzione, Giustizia, Protezione e Purezza entrano nella scheda; gli altri giudizi sono descritti accanto al nome. Si cambia giudizio con un'azione veloce.</p>
      <ul class="fede-poteri">${priv.map(([, nome, testo]) => `<li><b>${esc(nome)}</b> <span class="muto">— ${esc(testo)}</span></li>`).join('')}</ul>
      ${iq ? `<p><b>Inquisizione ${esc(iq.nome)}</b> <span class="muto">(si sceglie in Divinità e domini)</span>${CAR_INQ[iq.nome] ? ` · ${esc(CAR_INQ[iq.nome].join(', '))} con la SAG al posto del CAR` : ''}${iq.nome === 'Tortura' ? ' · +2 a Intimidire' : ''}${iq.nome === 'Tattiche' && L >= 8 ? ' · bonus SAG anche all\'iniziativa' : ''}</p>` : '<p class="muto pf-aiuto">Dominio o inquisizione si scelgono nella sezione Divinità e domini.</p>'}
      ${concessi.length ? `<p>Talenti bonus concessi: ${concessi.map((t) => `<span class="chip" title="${esc(t.fonte)}: conta come preso per prerequisiti e calcoli">${esc(t.nome)}</span>`).join(' ')}</p>` : ''}`;
  }
  // ---- Ladro: doti da ladro (src/pf1-doti-ladro.js, Golarion Insider «Ladro/Doti da Ladro») ----
  // Una al 2° livello e ogni 2 livelli (più una per ogni Dote da Ladro Extra); dal 10° anche le avanzate
  const DOTI_LADRO = (window.PF1_DOTI_LADRO || []).map(([nome, tipo, furtivo, req, eff, avanzata, fonte]) => ({ nome, tipo, furtivo: !!furtivo, req, eff, avanzata: !!avanzata, fonte }));
  // Doti che danno un talento (quelle con la scelta prendono il talento scritto: «Talento: Iniziativa Migliorata»)
  const TALENTO_DA_DOTE = { Accuratezza: 'Arma Accurata', 'Parvenza Impressionante': 'Prodezza Intimidatrice', 'Rubare in Combattimento': 'Rubare Migliorato',
    'Misticismo di Aspexia': 'Sensitività Parapsichica', Grinta: 'Pistolero Amatoriale', "Addestramento in un'Arma": (q) => (q ? `Arma Focalizzata (${q})` : ''),
    Talento: (q) => q, Espediente: (q) => q };
  const CON_SCELTA = new Set(["Addestramento in un'Arma", 'Talento', 'Espediente', 'Maestria Ambientale', 'Trucco Ninja', 'Dote da Persecutore', "Padronanza di un'Abilità", 'Magia Minore', 'Magia Maggiore', 'Scaltro Poliglotta', 'Mimetizzazione']);
  const dotiLadro = (d) => { const l = d.ladro = d.ladro || { doti: [] }; if (!Array.isArray(l.doti)) l.doti = []; return l.doti; };
  const divDote = (x) => { const i = String(x).indexOf(':'); return i < 0 ? [String(x).trim(), ''] : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; };
  function talentiDoti(d) {
    if (!livelloClasse(d, 'Ladro')) return [];
    return dotiLadro(d).map(divDote).map(([nome, q]) => { const t = TALENTO_DA_DOTE[nome]; return { nome: typeof t === 'function' ? t(q) : t, fonte: `Dote da ladro ${nome}` }; })
      .filter((x) => x.nome);
  }
  function ladroDi(d, c) {
    const L = livelloClasse(d, 'Ladro');
    const scelte = dotiLadro(d);
    const extra = d.capacita.filter((x) => baseTalento(x.nome || '') === norm('Dote da Ladro Extra')).length;
    const presa = (nome) => scelte.some((x) => divDote(x)[0] === nome);
    const razza = norm(razzaDi(d) || '');
    // Prerequisiti: altre doti (devono esserci), Intelligenza minima, razza o tratti (solo avviso)
    const manca = (v) => v.req.split(',').map((x) => x.trim()).filter(Boolean).filter((r) => {
      const intel = r.match(/^Intelligenza (\d+)/i);
      if (intel) return n(c.punteggio?.INT) < +intel[1];
      if (DOTI_LADRO.some((y) => y.nome === r)) return !presa(r);
      if (/^(Felinide|Kitsune)$/i.test(r)) return razza !== norm(r);
      return false; // tratti razziali e privilegi: da controllare a mano
    });
    return { L, scelte, n: Math.floor(L / 2) + extra, extra, presa, manca, avanzate: L >= 10 };
  }
  function sezioneLadro(p, d, c) {
    const id = p.id;
    const l = ladroDi(d, c);
    const mancano = l.n - l.scelte.length;
    const info = (nome) => DOTI_LADRO.find((v) => v.nome === nome);
    const chip = (x) => {
      const [nome, q] = divDote(x);
      const v = info(nome);
      const req = v ? l.manca(v) : [];
      return `<span class="chip${req.length ? ' pf-avviso' : ''}" title="${esc(v ? `${v.eff}${v.req ? ` · richiede ${v.req}` : ''}${req.length ? ` · ⚠ manca: ${req.join(', ')}` : ''} · ${v.fonte}` : '')}">${esc(nome)}${v?.furtivo ? '*' : ''}${q ? ` (${esc(q)})` : ''}${v?.avanzata ? ' <small>avanzata</small>' : ''}
        <button class="btn-x" data-azione="pf1-ladro-dote-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli">×</button></span>`;
    };
    const disponibili = DOTI_LADRO.filter((v) => !l.presa(v.nome) && (!v.avanzata || l.avanzate) && !l.manca(v).some((r) => DOTI_LADRO.some((y) => y.nome === r) || /^Intelligenza/i.test(r)));
    const opz = (avanzata) => disponibili.filter((v) => v.avanzata === avanzata).map((v) => `<option value="${esc(v.nome)}">${esc(v.nome)}${v.furtivo ? '*' : ''}${v.tipo ? ` (${v.tipo})` : ''} — ${esc(v.eff)}${v.req ? ` · richiede ${esc(v.req)}` : ''}</option>`).join('');
    const concessi = talentiDoti(d);
    const elenco = l.scelte.map((x) => { const [nome, q] = divDote(x); const v = info(nome); return v ? `<li><b>${esc(nome)}${v.furtivo ? '*' : ''}</b>${q ? ` (${esc(q)})` : ''}: ${esc(v.eff)}</li>` : `<li><b>${esc(x)}</b></li>`; }).join('');
    return `<div class="fede-righe">
        <div><span class="muto">Doti da ladro</span> <b>${l.scelte.length}</b> / ${l.n}${mancano > 0 ? ` <span class="oltre">${mancano} da scegliere</span>` : mancano < 0 ? ` <span class="pf-avviso">${-mancano} di troppo</span>` : ''}
          <small class="muto">una al 2° livello e ogni 2 livelli${l.extra ? ` (+${l.extra} Dote da Ladro Extra)` : ''}; dal 10° al posto di una normale si può prendere una dote avanzata; ognuna una volta sola; quelle con * si aggiungono all’attacco furtivo (una sola per attacco, scelta prima di attaccare)</small></div>
        ${concessi.length ? `<div><span class="muto">Talenti bonus</span> ${concessi.map((t) => esc(t.nome)).join(', ')} <small class="muto">(contano come presi)</small></div>` : ''}
      </div>
      ${l.scelte.length ? `<div class="sch-chips">${l.scelte.map(chip).join('')}</div><ul class="pf-doti-ladro">${elenco}</ul>` : ''}
      ${l.L >= 2 && mancano > 0 && disponibili.length ? `<div class="pf-riga"><select id="pf1-ladro-dote-${id}"><option value="">— scegli una dote —</option>
          <optgroup label="Doti da ladro">${opz(false)}</optgroup>${l.avanzate ? `<optgroup label="Doti avanzate (dal 10°)">${opz(true)}</optgroup>` : ''}</select>
        <input id="pf1-ladro-quale-${id}" placeholder="scelta (arma, talento, abilità, incantesimo…)">
        <button class="btn-piccolo" data-azione="pf1-ladro-dote" data-id="${id}">+ Prendi</button>
        <a class="btn-mini" href="https://golarion.altervista.org/wiki/Ladro/Doti_da_Ladro" target="_blank" rel="noopener" title="Pagina delle doti sul wiki">wiki</a></div>` : ''}
      <p class="muto pf-aiuto">Elenco da Golarion Insider. Gli effetti sono riassunti; i talenti dati dalle doti contano già come presi, il resto va applicato al tavolo.</p>`;
  }
  function sezioneInvestigatore(p, d, c) {
    const id = p.id;
    const iv = investigatoreDi(d, c);
    const L = iv.L;
    const gradi = (a) => Object.entries(d.abil || {}).some(([k, s]) => (k === a || k.startsWith(a + ' (')) && n(s?.gradi) > 0);
    // Ispirazione gratuita: abilità dalle doti scelte
    const gratis = [];
    for (const [dote, lista0] of Object.entries(ISP_GRATIS)) {
      if (dote && !iv.ha(dote)) continue;
      // Interrogatore (Ispirazione per il Sotterfugio): Conoscenze, Linguistica e Furtività invece di Sapienza Magica
      const lista = !dote && iv.interrogatore ? ['Conoscenze', 'Linguistica', 'Furtività'] : lista0;
      for (const a of lista) gratis.push(`${a}${!gradi(a) && !(dote === '' && iv.ha('Intelligenza Ispirata')) ? ' <small class="oltre">(senza gradi)</small>' : ''}`);
    }
    for (const x of iv.iv.doti.filter((y) => y.startsWith('Ispirazione non Convenzionale:'))) gratis.push(esc(x.split(':')[1].trim()));
    const scelte = iv.iv.doti;
    const mancano = iv.nDoti - scelte.length;
    const presa = (nome) => scelte.some((x) => x === nome || x.startsWith(nome + ':'));
    const disponibili = DOTI_INVESTIGATORE.filter(([nome, liv, req, , , piu]) => L >= liv && (piu || !presa(nome)) && (!req || presa(req))
      && !(iv.interrogatore && nome === 'Scoperte dell\'Alchimista') && !(iv.eidetico && nome === 'Ricordo Eidetico'));
    const studioOn = !!iv.iv.studio && iv.studio;
    const art = c.abil[Object.keys(c.abil).find((k) => /^artigianato \(alchimia\)$/i.test(k))];
    // Privilegi sostituiti da un archetipo scelto (barrati anche nella tabella di progressione)
    const sostituiti = ['Scoprire Trappole', 'Alchimia', 'Conoscenza dei Veleni', 'Resistenza al Veleno', 'Ricordo Arguto', 'Percepire Trappole', 'Combattimento Studiato', 'Colpo Studiato', 'Alchimia Rapida', 'Immunità al Veleno'].filter((x) => iv.tolto(x));
    const archiNote = sostituiti.length ? `<div class="muto"><small>Sostituiti dall'archetipo: ${esc(sostituiti.join(', '))}.</small></div>` : '';
    const prossimi = [[2, 'Conoscenza dei Veleni, Resistenza al Veleno'], [3, 'Doti, Ricordo Arguto, Percepire Trappole'], [4, 'Combattimento Studiato, Colpo Studiato, Alchimia Rapida'], [11, 'Immunità al Veleno'], [20, 'Vera Ispirazione']].filter(([l]) => l > L);
    return `<div class="fede-righe">
        <div><span class="muto">Ispirazione</span> <span class="pf-pallini">${pallini(iv.riserva, n(iv.iv.ispUsati), `data-azione="pf1-inv-isp" data-id="${id}"`)}</span>
          <b>+${iv.dado}</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="ispirazione" title="Tira il dado di ispirazione">🎲</button>
          <small class="muto">riserva ${iv.riserva} al giorno (½ livello + INT${iv.extra ? ` + ${iv.extra} Ispirazione Extra` : ''}) · 1 uso: +${iv.dado} a una prova di abilità o di caratteristica, deciso dopo il tiro e prima dell'esito ·
          tiri per colpire e TS: ${iv.costoAttacco} usi${iv.costoAttacco === 2 ? ' (azione immediata per i TS)' : ''}${iv.ha('Ispirazione Tenace') ? ' · Ispirazione Tenace: tira due volte e tieni il migliore' : ''}</small></div>
        <div><span class="muto">Ispirazione gratuita</span> <small>${L >= 20 ? 'tutte le prove di abilità (anche senza gradi) e di caratteristica (Vera Ispirazione)' : gratis.join(', ')}</small></div>
        ${iv.trappole ? `<div><span class="muto">Scoprire Trappole</span> <b>+${iv.trappole}</b> <small class="muto">a Disattivare Congegni (già nell'abilità, ${segno(c.abil['Disattivare Congegni'] ?? 0)}) e a Percezione per trovare trappole (${segno((c.abil['Percezione'] ?? 0) + iv.trappole)}); può disattivare anche le trappole magiche</small></div>` : ''}
        ${iv.tolto('Alchimia') ? '' : `<div><span class="muto">Alchimia</span> <small class="muto">estratti come l'alchimista (sezione Incantesimi, lista delle formule alchemiche); +${L} ad Artigianato (alchimia) per creare oggetti alchemici${art !== undefined ? ` (${segno(art + L)})` : ''}${L >= 4 ? ' · Alchimia Rapida: metà del tempo, veleno sull\'arma con un\'azione di movimento' : ''}</small></div>`}
        ${L >= 2 && iv.tuttologo ? `<div><span class="muto">Tuttologo</span> <b>+${iv.tuttologo}</b> <small class="muto">alle abilità di Conoscenze con almeno un grado (già nelle abilità)${iv.ha('Seguire Tracce Percettivo') ? ' e a Percezione per trovare e seguire tracce' : ''}${iv.eidetico ? ' · Ricordo Eidetico come dote bonus' : ' · al 5° Ricordo Eidetico come dote bonus'}</small></div>` : ''}
        ${L >= 2 && (iv.veleno || !iv.tolto('Conoscenza dei Veleni')) ? `<div><span class="muto">Veleni</span> ${iv.veleno === 'immune' ? '<b>immune ai veleni</b>' : iv.veleno ? `<b>+${iv.veleno}</b> ai TS contro veleni <small class="muto">(nei TS situazionali)</small>` : ''}
          ${iv.tolto('Conoscenza dei Veleni') ? '' : `<small class="muto">· Conoscenza dei Veleni: non si avvelena mai per sbaglio; in 1 minuto identifica un veleno con Conoscenze (natura) o, se magico, (arcane), poi in 1 minuto ne neutralizza una dose con Artigianato (alchimia) (CD = CD del veleno)</small>`}</div>` : ''}
        ${L >= 3 && !iv.tolto('Ricordo Arguto') ? `<div><span class="muto">Ricordo Arguto</span> <small class="muto">tutte le prove di Conoscenze anche senza gradi</small></div>` : ''}
        ${iv.percepire ? `<div><span class="muto">Percepire Trappole</span> <b>+${iv.percepire}</b> <small class="muto">ai Riflessi contro trappole (nei TS situazionali) e schivare alla CA contro gli attacchi delle trappole</small></div>` : ''}
        ${iv.studio ? `<div><span class="muto">Combattimento Studiato</span> <button class="btn-piccolo${studioOn ? ' attivo' : ''}" data-azione="pf1-inv-studio" data-id="${id}">${studioOn ? '✔ attivo' : 'Studia un nemico'}</button>
          <small class="muto">${iv.ha('Studiare Rapidamente') ? 'azione veloce' : 'azione di movimento'} · <b>+${iv.studio}</b> cognitivo per colpire in mischia e +${iv.studio} ai danni (precisione, non si moltiplica nei critici) contro un solo nemico;
          dura ${iv.durata} round (INT) o fino al colpo studiato. Lo stesso nemico di nuovo solo dopo 24 ore, salvo spendere 1 ispirazione.${studioOn ? ' <b>Già negli attacchi in mischia.</b>' : ''}</small></div>` : ''}
        ${iv.colpo ? `<div><span class="muto">Colpo Studiato</span> <b>+${iv.colpo}d6</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="studiato" title="Tira i danni del colpo studiato">🎲</button>
          <small class="muto">azione gratuita dopo aver colpito in mischia il bersaglio studiato; poi il combattimento studiato finisce. Precisione: niente contro chi è immune agli attacchi furtivi o occultato; non letale con armi non letali</small></div>` : ''}
        ${L >= 3 ? `<div><span class="muto">Doti da investigatore</span> <b>${scelte.length}</b> / ${iv.nDoti}${mancano > 0 ? ` <span class="oltre">${mancano} da scegliere</span>` : ''}
          <small class="muto">al 3° e ogni 2 livelli; quelle con * si aggiungono al combattimento studiato (una sola per attacco)${iv.interrogatore ? '; l’interrogatore non può prendere Scoperte dell’Alchimista' : ''}</small></div>` : ''}
        ${archiNote}
      </div>
      ${L >= 3 ? `<div class="sch-chips">${iv.eidetico ? '<span class="chip" title="Dote bonus dell’interrogatore al 5° livello, senza prerequisiti">Ricordo Eidetico (bonus)</span>' : ''}${scelte.map((x) => { const v = DOTI_INVESTIGATORE.find((y) => y[0] === x.split(':')[0]); return `<span class="chip" title="${esc(v?.[3] || '')}">${esc(x)}<button class="chip-x" data-azione="pf1-inv-dote-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli">×</button></span>`; }).join('') || '<span class="muto">Nessuna dote scelta.</span>'}</div>
        ${mancano > 0 && disponibili.length ? `<div class="pf-riga"><select id="pf1-inv-dote-${id}"><option value="">— scegli una dote —</option>${disponibili.map(([nome, liv, req, eff]) => `<option value="${esc(nome)}">${esc(nome)}${liv > 1 ? ` (${liv}°)` : ''} — ${esc(eff)}${req ? ` · richiede ${esc(req)}` : ''}</option>`).join('')}</select>
          <input id="pf1-inv-quale-${id}" placeholder="quale (per doti da ladro, scoperte, arma o abilità)">
          <button class="btn-piccolo" data-azione="pf1-inv-dote" data-id="${id}">+ Prendi</button></div>` : ''}` : ''}
      ${prossimi.length ? `<p class="muto pf-aiuto">Più avanti: ${prossimi.map(([l, t]) => `${t} (${l}°)`).join(' · ')}.</p>` : ''}`;
  }
  function talentiArma(d, a) {
    const nomeArma = norm(tipoArma(a));
    const eQuella = (scelta) => armaCombacia(nomeArma, scelta);
    const per = (talento) => d.capacita.some((x) => baseTalento(x.nome || '') === norm(talento) && eQuella(sceltaTalento(x.nome)));
    return {
      colpo: (per('Arma Focalizzata') ? 1 : 0) + (per('Arma Focalizzata Superiore') ? 1 : 0),
      danni: (per('Arma Specializzata') ? 2 : 0) + (per('Arma Specializzata Superiore') ? 2 : 0),
      criticoMigliorato: per('Critico Migliorato'),
    };
  }
  // Effetti sulla scheda dei bonus di classe preferita: abilità
  const effettiPreferite = (d) => prefPrese(d).filter((p) => p.x.e?.tipo === 'abil' && p.tot)
    .flatMap((p) => p.x.e.abil.map((a) => ({ ...E('abil:' + a, p.tot, p.x.e.bonus || 'senza tipo'), fonte: `Classe preferita (${p.classe})` })));

  // Sezione della scheda: per ogni classe base, quanti livelli sono andati su ciascun bonus e quanto vale in totale
  const ESITI_PREF = { bombe: 'danni delle bombe', bombeUsi: 'bombe al giorno', mutagenoDurata: 'minuti di mutageno', mutagenoCA: 'armatura naturale del mutageno', abil: 'abilità', resistenza: 'resistenza' };
  function sezionePreferite(p, d) {
    const id = p.id;
    const razza = nomeRazza(d);
    const pc = d.pfCalc;
    const classi = d.classi.filter((cl) => !CLASSI[nomeClasse(cl.nome)]?.prestigio && nomeClasse(cl.nome));
    const testa = `<p class="muto pf-aiuto">A ogni livello nella classe preferita si ottiene +1 PF, +1 grado di abilità oppure uno dei bonus della propria razza qui sotto. I livelli di prestigio non danno questo bonus.
        Nella salita di livello si sceglie dall'elenco; qui si possono correggere i conteggi.</p>
      <div class="pf-riga"><span>Già presi in tutto: <b>+${n(pc.preferita)} PF</b> (sezione Difese) · <b>+${n(d.gradiExtra)} gradi</b> (sezione Abilità)</span></div>`;
    if (!razza) return `${testa}<p class="muto">Scegli la razza per vedere i suoi bonus alternativi.</p>`;
    const blocchi = classi.map((cl) => {
      const k = nomeClasse(cl.nome);
      const opz = opzioniPreferite(d, k);
      if (!opz.length) return `<div class="pref-classe"><h4>${esc(k)} <small class="muto">${n(cl.livello)}° livello</small></h4><p class="muto">Nessun bonus alternativo per ${esc(razza)} in questa classe: solo +1 PF o +1 grado.</p></div>`;
      const spesi = opz.reduce((a, _, i) => a + livelliPref(d, k, i), 0);
      const righe = opz.map((x, i) => {
        const volte = livelliPref(d, k, i);
        const tot = totalePref(x.v, volte);
        const kk = chiavePref(k, i);
        const sceltaEnergia = x.e?.tipo === 'resistenza' && !x.e.energia
          ? `<select data-pf1="preferitaScelta|${kk}" data-id="${id}" data-ridisegna-pf1>${opz2((x.e.scelta || ['acido', 'elettricita', 'freddo', 'fuoco']).map((e) => [e, e === 'elettricita' ? 'elettricità' : e]), d.preferitaScelta?.[kk] || '')}</select>`
          : k === 'Convocatore' && /PF o \+1 grado/.test(x.t) && volte
            ? `<label class="muto" title="Quanti di questi livelli vanno ai gradi di abilità dell'eidolon (gli altri ai PF)">di cui ai gradi <input type="number" class="pf-corto" min="0" max="${volte}" data-pf1="preferitaScelta|${kk}" data-id="${id}" value="${esc(d.preferitaScelta?.[kk] || '')}" placeholder="0" data-ridisegna-pf1></label>` : '';
        return `<div class="pref-voce${volte ? ' presa' : ''}">
          <label class="pref-volte" title="Livelli in cui hai scelto questo bonus"><input type="number" class="pf-corto" min="0" max="${n(cl.livello)}" data-pf1="preferitaAlt|${kk}" data-id="${id}" data-tipo="numero" value="${volte || ''}" placeholder="0" data-ridisegna-pf1> ×</label>
          <span class="pref-testo">${esc(x.t)} <small class="muto">(${esc(x.f)})</small></span>
          <span class="pref-tot">${volte ? `totale <b>${x.v < 1 ? `+${tot}` : `+${tot}`}</b>${x.v < 1 && volte * x.v % 1 > 1e-9 ? ` <small class="muto">(${String(Math.round(volte * x.v * 100) / 100).replace('.', ',')})</small>` : ''}` : ''}
            ${x.e ? `<small class="pref-auto" title="La scheda lo applica da sola">✓ ${esc(ESITI_PREF[x.e.tipo] || 'calcolato')}</small>` : ''}${sceltaEnergia}</span>
        </div>`;
      }).join('');
      return `<div class="pref-classe"><h4>${esc(k)} <small class="${spesi > n(cl.livello) ? 'oltre' : 'muto'}">${spesi} livell${spesi === 1 ? 'o' : 'i'} su bonus razziali · ${n(cl.livello)}° livello</small></h4>${righe}</div>`;
    }).join('');
    return `${testa}${blocchi || '<p class="muto">Nessuna classe base.</p>'}
      <p class="muto pf-aiuto">Bonus di ${esc(razza)} dalla fonte ufficiale inglese Archives of Nethys (aonprd.com), tradotti. Le frazioni si sommano: il totale si arrotonda per difetto.</p>`;
  }
  const opz2 = (lista, val) => `<option value="">— tipo —</option>${opz(lista, val)}`;

  // Valori di una bomba: del tipo scelto nel pannello (o di quello passato, es. dal borsello delle bombe)
  function bombaDi(d, c, tipoScelto) {
    const liv = livelloClasse(d, 'Alchimista');
    const a = datiAlchimista(d);
    const richiesto = tipoScelto === undefined ? a.tipoBomba : tipoScelto;
    const tipo = a.scoperte.includes(richiesto) ? richiesto : '';
    const [dado, energia, nota, meno = 0] = BOMBE_DANNO[tipo] || ['d6', 'fuoco', ''];
    // Lanciatore di Bombe (Mastro Chimico): per i danni si sommano i livelli da alchimista e da mastro chimico
    const dadi = Math.max(1, Math.ceil((liv + livMC(d)) / 2) - meno);
    // Bombe al giorno: livello + INT, +2 per ogni talento Bombe Extra
    const extra = 2 * d.capacita.filter((x) => norm(x.nome || '') === norm('Bombe Extra')).length;
    const int = c.m.INT;
    const cd = 10 + Math.floor(liv / 2) + int;
    const t = TAGLIE.find((x) => x[0] === d.taglia) || TAGLIE[4];
    const colpo = c.bab + c.m.DES + t[1] + (c.bonusColpire || 0);
    const raggio = tipo === 'Bomba Esplosiva' ? '3 m' : '1,5 m';
    // Bonus di classe preferita (es. tiefling: +½ per livello scelto); lo spargimento è il danno minimo, quindi lo include
    const pref = totaleEffettoPref(d, 'bombe');
    return {
      liv, usi: Math.max(0, liv + int + extra + totaleEffettoPref(d, 'bombeUsi')), dadi, dado, energia, nota, cd, colpo, raggio, tipo, pref,
      danni: `${dadi}${dado}${fmtMod(int + pref)}`, spargimento: dadi + int + pref,
      rapide: a.scoperte.includes('Bombe Rapide'),
    };
  }

  // Borsello delle bombe (Equipaggiamento dell'alchimista): tutti i tipi di bomba che conosce, pronti da lanciare
  const MODIFICATORI_BOMBA = ['Bomba Persistente', 'Bombe Precise', 'Bomba Lineare', 'Bomba Ritardata', 'Bombe Rapide', 'Bomba Dissolvente', 'Bomba di Follia', 'Carica Incendiaria', 'Demolizione Subacquea', 'Soffiare Bomba'];
  function sezioneBombe(p, d, c) {
    const id = p.id;
    const a = datiAlchimista(d);
    const base = bombaDi(d, c, '');
    const usate = n(a.bombeUsate);
    const tipi = ['', ...SCOPERTE.filter((s) => s.asterisco && a.scoperte.includes(s.nome)).map((s) => s.nome)];
    const righe = tipi.map((t) => {
      const b = bombaDi(d, c, t);
      const s = t ? scopertaDi(t) : null;
      const effetto = b.nota || (s ? s.beneficio : 'danni da fuoco; chi è nello spargimento subisce i danni minimi');
      return `<tr>
        <td><b>${esc(t || 'Bomba normale')}</b>${s?.inglese ? ' <small class="muto" title="Regola solo in inglese">EN</small>' : ''}${t ? ` <button class="btn-mini" data-azione="pf1-info-scoperta" data-nome="${esc(t)}" title="Descrizione">i</button>` : ''}</td>
        <td>${esc(b.danni)} <small class="muto">${esc(b.energia)}</small></td>
        <td>${b.spargimento} <small class="muto">${b.raggio}</small></td>
        <td>${b.cd}</td>
        <td class="bombe-effetto">${esc(effetto)}</td>
        <td class="bombe-tasti">
          <button class="btn-piccolo" data-azione="pf1-bomba-lancia" data-id="${id}" data-tipo="${esc(t)}" ${usate >= b.usi ? 'disabled title="Bombe del giorno finite"' : 'title="Usa una bomba e tira colpo e danni"'}>💣 Lancia</button>
          <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="bomba:colpo:${esc(t)}" title="Tira per colpire">🎲</button>
          <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="bomba:danni:${esc(t)}" title="Tira i danni">🔥</button>
        </td></tr>`;
    }).join('');
    const modificatori = MODIFICATORI_BOMBA.filter((m) => a.scoperte.includes(m));
    return `<div class="bombe-borsello">
      <div class="pf-riga"><b>💣 Bombe</b>
        <span class="pf-pallini" title="Bombe usate oggi">${pallini(base.usi, usate, `data-azione="pf1-alc-bomba" data-id="${id}"`)}</span>
        <span class="muto">${Math.max(0, base.usi - usate)} su ${base.usi} rimaste oggi · colpo <b>${segno(base.colpo)}</b> (contatto a distanza, 6 m) · si recuperano con il riposo</span></div>
      <div class="bombe-tab-box"><table class="bombe-tab">
        <thead><tr><th>Bomba</th><th>Danni</th><th>Spargimento</th><th>CD</th><th>Effetto</th><th></th></tr></thead>
        <tbody>${righe}</tbody></table></div>
      ${modificatori.length ? `<p class="muto pf-aiuto">Sempre applicabili: ${esc(modificatori.join(', '))}. Una sola scoperta con asterisco (*) per bomba.</p>` : '<p class="muto pf-aiuto">Una sola scoperta con asterisco (*) per bomba. Le nuove bombe si sbloccano con le scoperte (sezione Alchimia).</p>'}
    </div>`;
  }

  // ---- Classe del master: Cavaliere Benedetto di Aroden (base del Chierico, testo del master) ----
  const CBA = 'Cavaliere Benedetto di Aroden';
  const LIVELLI_TALENTI_CBA = [1, 4, 7, 10, 13, 16, 20];
  function arodenDi(d) {
    const L = livelloClasse(d, CBA);
    const u = d.aroden = d.aroden || { sguardo: 0, onniscienza: 0, condottiero: 0, aura: 0 };
    return {
      L, u,
      talenti: LIVELLI_TALENTI_CBA.filter((x) => x <= L).length,
      sguardo: Math.floor(L / 4), // una volta al giorno ogni 4 livelli
      condottiero: L >= 1 ? 1 + Math.floor((L - 1) / 2) : 0, // al 1° e poi ogni 2 livelli
      aura: L >= 16 ? 2 * L : L >= 6 ? L : 0, // round al giorno
      auraEffetto: L >= 16 ? 'Eroismo Superiore Massimizzato, 64 m' : L >= 10 ? 'Eroismo Superiore Massimizzato, 36 m' : 'Eroismo, 18 m',
      baluardo: L >= 20 ? 128 : L >= 15 ? 64 : L >= 10 ? 36 : L >= 5 ? 18 : 9,
    };
  }
  function sezioneAroden(p, d) {
    const id = p.id;
    const a = arodenDi(d);
    const riga = (nome, tot, chiave, testo) => `<div><span class="muto">${nome}</span>${tot ? ` <span class="pf-pallini">${pallini(tot, n(a.u[chiave]), `data-azione="pf1-aroden-uso" data-id="${id}" data-chiave="${chiave}"`)}</span>` : ''} <small class="muto">${testo}</small></div>`;
    return `<div class="fede-righe">
        <div><span class="muto">Domini</span> <b>Legge</b> (Lealtà) e <b>Protezione</b> (Purezza), fissi — vedi Fede e domini</div>
        <div><span class="muto">Incantesimi</span> come il chierico, con uno in meno per livello (a 0: solo incantesimi bonus di Saggezza e di dominio)</div>
        <div><span class="muto">Talenti bonus</span> <b>${a.talenti}</b> <small class="muto">(1°, 4°, 7°, 10°, 13°, 16°, 20°: di Combattimento o di Squadra, come un guerriero di pari livello)</small></div>
        ${riga('Sguardo di Aroden', a.sguardo, 'sguardo', `${a.sguardo || 'dal 4° livello'} al giorno · +20 a una prova di abilità o di caratteristica (non Conoscenze), dichiarato con l'azione`)}
        ${riga('Onniscienza di Aroden', 1, 'onniscienza', '1 al giorno · azione standard: sa cosa è giusto fare (interpretazione obbligatoria)')}
        ${riga('Condottiero Benedetto', a.condottiero, 'condottiero', `${a.condottiero} al giorno · reazione: conferma una minaccia fallita o trasforma un critico subito in attacco normale (se vede e comunica)${a.L >= 9 ? '; con 3 usi una minaccia su un attacco che colpisce' : ''}`)}
        ${a.aura ? riga('Aura di Gloria', a.aura, 'aura', `${a.aura} round al giorno · azione veloce: alleati come sotto ${a.auraEffetto}`) : '<div><span class="muto">Aura di Gloria</span> <small class="muto">dal 6° livello</small></div>'}
        <div><span class="muto">Baluardo Eroico</span> <small class="muto">reazione: subisce al posto di una creatura entro <b>${a.baluardo} m</b> un attacco che può vedere</small></div>
        <div><span class="muto">Competenze</span> <small class="muto">armi semplici, armature leggere, medie e pesanti, scudi (anche torre), arma preferita della divinità</small></div>
      </div>`;
  }
  // ---- Pistolero: Grinta, Gesta, Leggiadria, Addestramento nelle Armi da Fuoco (pagina «Pistolero» di Golarion Insider) ----
  // Gesta: [nome, livello, costo in grinta, effetto in breve]
  const GESTA = [
    ['Occhio Letale', 1, '1 per incremento oltre il primo', 'oltre il primo incremento di gittata l\'attacco va contro la CA di contatto'],
    ['Riparazione Rapida', 1, 'almeno 1 (1 per farla come azione di movimento)', 'toglie la condizione Rotto dovuta a un inceppamento (azione standard)'],
    ['Schivata del Pistolero', 1, '1', 'contro un attacco a distanza: 1,5 m e +2 CA, o prono e +4 CA (solo armatura leggera o media, carico leggero)'],
    ['Colpo di Calcio', 3, '1', 'attacco in mischia con il calcio dell\'arma (1d6 a una mano, 1d10 a due mani), poi sbilanciare gratis'],
    ['Colpo di Utilità', 3, 'almeno 1', 'cauterizzare, far saltare serrature, spostare oggetti incustoditi'],
    ['Iniziativa del Pistolero', 3, 'almeno 1', '+2 all\'Iniziativa (già nella scheda con grinta ≥ 1); con Estrazione Rapida estrae l\'arma da fuoco'],
    ['Colpo Letale', 7, '1', 'round completo: tutti gli attacchi su un bersaglio, un dado di danni in più per ogni colpo oltre il primo'],
    ['Bersagliare', 7, '1', 'round completo: ali, braccia (lascia cadere), gambe (prono), testa (confuso 1 round), torso (critico 19-20)'],
    ['Colpo Sorprendente', 7, 'almeno 1', 'manca apposta il bersaglio, che resta impreparato fino al suo turno'],
    ['Esperto nella Ricarica', 11, '1', 'un\'arma Rotta che si inceppa non esplode'],
    ['Ferita Sanguinante', 11, '1 (2 per il sanguinamento di caratteristica)', 'sanguinamento pari al mod. DES, o 1 di FOR/DES/COS'],
    ['Ricarica Fulminea', 11, 'almeno 1', 'ricarica una canna come azione veloce (gratuita con Ricarica Rapida o cartucce), senza attacchi d\'opportunità'],
    ['Colpo Minaccioso', 15, '1', 'Paura in un\'esplosione di 9 m (CD 10 + ½ livello + SAG)'],
    ['Elusivo', 15, 'almeno 1', 'Eludere, Schivare Prodigioso e Schivare Prodigioso Migliorato'],
    ['Pistolero Fortunato', 15, '2 per un TS, 1 per una prova di abilità', 'ritira e tiene il secondo risultato'],
    ['Colpo della Morte', 19, '1', 'dopo un critico: Tempra (CD 10 + ½ livello + DES) o muore'],
    ['Colpo Stordente', 19, '2', 'Tempra (CD 10 + ½ livello + SAG) o stordito 1 round'],
    ['Truffare la Morte', 19, 'tutta la grinta (minimo 1)', 'a 0 PF o meno resta invece a 1 PF'],
  ];
  // Ardimenti (al posto di un talento bonus, si attivano quando la grinta arriva a 0)
  const ARDIMENTI = [
    ['Correre Disperatamente', '+3 m di velocità e DES alla CA mentre corre'], ['Eludere Disperatamente', 'Eludere (o tira due volte i TS su Riflessi)'],
    ['In Cerca di Sangue', 'intervallo di critico +1 con le armi da fuoco'], ['Leggiadria Frenetica', '+2 schivare alla CA'],
  ];
  // Categoria di un'armatura indossata dal nome (tabella del wiki): Leggere, Medie, Pesanti; '' se non si riconosce
  function categoriaArmatura(a) {
    const nome = norm(a.nome || '');
    const v = EQUIP.armature.filter((x) => x[1] !== 'Scudi' && nome.includes(norm(x[0]))).sort((x, y) => y[0].length - x[0].length)[0];
    return v ? v[1] : '';
  }
  function pistoleroDi(d, m) {
    const L = livelloClasse(d, 'Pistolero');
    const ps = d.pistolero = d.pistolero || { grinta: null, armi: [] };
    const max = Math.max(1, m.SAG) + n(ps.extra); // grinta massima (talenti come Grinta Extra: «extra»)
    const grinta = ps.grinta === null || ps.grinta === undefined || ps.grinta === '' ? max : Math.max(0, n(ps.grinta));
    const armature = d.armature.filter((a) => a.indossata && a.tipo !== 'scudo');
    const pesante = armature.some((a) => /Medie|Pesanti/.test(categoriaArmatura(a)));
    return {
      L, ps, max, grinta,
      leggiadria: L >= 2 && !pesante ? Math.min(5, 1 + Math.floor((L - 2) / 4)) : 0,
      leggiadriaPersa: L >= 2 && pesante,
      iniziativa: L >= 3 && grinta >= 1 ? 2 : 0,
      nArmi: L >= 5 ? Math.min(4, 1 + Math.floor((L - 5) / 4)) : 0, // 5°, 9°, 13°, 17°
      nTalenti: Math.floor(L / 4), // 4°, 8°, 12°, 16°, 20°
    };
  }
  // Addestramento nelle Armi da Fuoco: l'arma è di uno dei tipi scelti («Pistola +1» sì, «Pistola a Doppia Canna» no)
  const armaAddestrata = (ps, a) => (ps?.armi || []).some((t) => t && norm(tipoArma(a)) === norm(t)); // nome esatto (o arma base), senza «+1» o «perfetta»
  // ---- Attaccabrighe (Golarion Insider, pagina «Attaccabrighe») ----
  // Danni del colpo senz'armi: 1°, 4°, 8°, 12°, 16°, 20° livello
  const DANNI_SENZARMI_ATT = { Piccola: ['1d4', '1d6', '1d8', '1d10', '2d6', '2d8'], Media: ['1d6', '1d8', '1d10', '2d6', '2d8', '2d10'], Grande: ['1d8', '2d6', '2d8', '3d6', '3d8', '4d8'] };
  const gradinoSenzArmi = (L) => (L >= 20 ? 5 : L >= 16 ? 4 : L >= 12 ? 3 : L >= 8 ? 2 : L >= 4 ? 1 : 0);
  const MANOVRE_ATT = ['Disarmare', 'Lottare', 'Oltrepassare', 'Riposizionare', 'Rubare', 'Sbilanciare', 'Spezzare', 'Spingere', 'Sporco Trucco', 'Trascinare'];
  const eSenzArmi = (a) => /^colpo senz.?armi/.test(norm(tipoArma(a)));
  const inGruppo = (a, gruppo) => { const w = norm(tipoArma(a)); return (GRUPPI_ARMI[gruppo] || []).some((x) => armaCombacia(w, x)); };
  function attaccabrigheDi(d, m) {
    const L = livelloClasse(d, 'Attaccabrighe');
    const ab = d.attaccabrighe = d.attaccabrighe || { flessUsati: 0, koUsati: 0, raffica: false, manovre: [] };
    if (!Array.isArray(ab.manovre)) ab.manovre = [];
    const io = ORDINE_TAGLIE.indexOf(d.taglia || 'Media');
    const taglia = io < 0 || io === 4 ? 'Media' : io < 4 ? 'Piccola' : 'Grande';
    const tab = DANNI_SENZARMI_ATT[taglia];
    const dado = tab[gradinoSenzArmi(L)];
    const dadoRavv = L >= 5 ? tab[gradinoSenzArmi(L - 4)] : '';
    const pesante = d.armature.some((a) => a.indossata && a.tipo !== 'scudo' && /Medie|Pesanti/.test(categoriaArmatura(a)));
    const nManovre = L >= 3 ? 1 + Math.floor((L - 3) / 4) : 0;
    return {
      L, ab, taglia, dado, dadoRavv, pesante,
      // nell'ordine di scelta: la prima ha il bonus più alto
      manovre: ab.manovre.slice(0, nManovre).map((x, i) => [x, nManovre - i]).filter(([x]) => x), nManovre,
      ca: L >= 4 && !pesante ? (L >= 18 ? 4 : L >= 13 ? 3 : L >= 9 ? 2 : 1) : 0,
      fless: Math.max(4, 3 + Math.floor(L / 2)), flessTalenti: L >= 20 ? 'quanti vuole' : L >= 10 ? 3 : L >= 6 ? 2 : 1,
      ko: L >= 16 ? 3 : L >= 10 ? 2 : L >= 4 ? 1 : 0, koCD: 10 + Math.floor(L / 2) + Math.max(m.FOR, m.DES),
      talentiBonus: L >= 2 ? 1 + Math.floor((L - 2) / 3) : 0,
      raffica: L >= 2, rafficaAttiva: L >= 2 && !!ab.raffica, extraRaffica: L >= 15 ? 3 : L >= 8 ? 2 : 1,
      armaRaffica: (a) => eSenzArmi(a) || inGruppo(a, 'Armi da Combattimento Ravvicinato') || inGruppo(a, 'Armi da Monaco'),
      dadoPer: (a) => (a.tipo === 'distanza' ? '' : eSenzArmi(a) ? dado : dadoRavv && inGruppo(a, 'Armi da Combattimento Ravvicinato') ? dadoRavv : ''),
      colpo: L >= 17 ? 'magico, ferro freddo, argento, allineamento scelto e adamantio' : L >= 12 ? 'magico, ferro freddo, argento e allineamento scelto' : L >= 9 ? 'magico, ferro freddo e argento' : L >= 5 ? 'magico' : '',
    };
  }
  // ---- Barbaro, Bardo e Monaco (Golarion Insider, pagine delle classi) ----
  // Un archetipo toglie del tutto un privilegio («Eludere e il Talento Bonus del 2° livello»: il talento solo a quel livello)
  const vociTolte = (d, classe) => d.classi.filter((cl) => nomeClasse(cl.nome) === classe).flatMap((cl) => sceltiClasse(cl))
    .flatMap((a) => a[1].filter((x) => x[2] && x[3] === 's').flatMap((x) => vociPrivilegi(x[2])));
  const eVoce = (v, nome) => v.base === norm(nome) || v.base.endsWith(` ${norm(nome)}`);
  const senzaPrivilegio = (d, classe, ...nomi) => vociTolte(d, classe).some((v) => !v.nums.length && nomi.some((x) => eVoce(v, x)));
  const toltiAlLivello = (d, classe, nome, L) => new Set(vociTolte(d, classe).filter((v) => v.livelli && eVoce(v, nome)).flatMap((v) => v.livelli).filter((x) => x <= L)).size;
  const haArchetipo = (d, classe, nome) => d.classi.some((cl) => nomeClasse(cl.nome) === classe && (cl.archetipi || []).includes(nome));
  const indossaTunica = (d) => (d.oggetti || []).some((o) => /^tunica del monaco/.test(norm(o.nome || '')) && (window.Luoghi ? window.Luoghi.tipoDi(o.dove, d).k : o.dove || 'indossato') === 'indossato');
  const corazze = (d) => d.armature.filter((a) => a.indossata && a.tipo !== 'scudo');

  const POTERI_IRA = (window.PF1_POTERI_IRA || []).map(([nome, liv, req, ancora, fonte]) => ({ nome, liv, req: req.split(', ').filter(Boolean), ancora, fonte }));
  const potereIra = (nome) => POTERI_IRA.find((x) => x.nome === nome);
  function barbaroDi(d, cosSenzaIra = 0) {
    const L = livelloClasse(d, 'Barbaro');
    const bb = d.barbaro = d.barbaro || { iraUsati: 0, ira: false, poteri: [] };
    if (!Array.isArray(bb.poteri)) bb.poteri = [];
    const senza = (...x) => senzaPrivilegio(d, 'Barbaro', ...x);
    const pesante = corazze(d).some((a) => /Pesanti/.test(categoriaArmatura(a)));
    const superiore = L >= 11 && !senza('Ira Superiore');
    const possente = L >= 20 && !senza('Ira Possente');
    const rdPiu = bb.ira ? 1 * bb.poteri.filter((x) => x === 'Riduzione del Danno Aumentata').length : 0;
    const invulnerabile = haArchetipo(d, 'Barbaro', 'Iracondo Invulnerabile');
    const rd = invulnerabile ? (L >= 2 ? Math.floor(L / 2) : 0) : L >= 7 && !senza('Riduzione del Danno') ? 1 + Math.floor((L - 7) / 3) : 0;
    return {
      L, bb, senza, attiva: L > 0 && !!bb.ira,
      forCos: possente ? 8 : superiore ? 6 : 4, vol: possente ? 4 : superiore ? 3 : 2,
      round: Math.max(0, 4 + cosSenzaIra + 2 * (L - 1)) + 6 * quanteVolte(d, 'Ira Extra'),
      nPoteri: Math.max(0, Math.floor(L / 2) - toltiAlLivello(d, 'Barbaro', "Potere d'Ira", L)) + quanteVolte(d, "Potere d'Ira Extra"),
      rd: rd || rdPiu ? rd + rdPiu : 0,
      velocita: L >= 1 && !senza('Movimento Veloce', 'Veloce') && !pesante ? 3 : 0, pesante,
      trappole: senza('Percepire Trappole') ? 0 : Math.floor(L / 3),
      indomita: L >= 14 && !senza('Volontà Indomita'),
      infaticabile: L >= 17 && !senza('Ira Infaticabile'),
      schivare: L >= 2 && !senza('Schivare Prodigioso'), schivareMigl: L >= 5 && !senza('Schivare Prodigioso Migliorato'),
    };
  }

  // [esibizione, livello, testo (b = datiBardo)]
  const ESIBIZIONI = [
    ['Affascinare', 1, (b) => `fino a ${b.affascinati} creatur${b.affascinati > 1 ? 'e' : 'a'} entro 27 m; Volontà CD ${b.cd} nega`],
    ['Controcanto', 1, () => 'una prova di Intrattenere a round vale come TS degli alleati entro 9 m contro effetti sonori o di linguaggio'],
    ['Distrazione', 1, () => 'come Controcanto, contro illusioni (trama o finzione)'],
    ['Ispirare Coraggio', 1, (b) => `+${b.coraggio} competenza a colpire e danni, +${b.coraggio} morale ai TS contro paura e charme`],
    ['Ispirare Competenza', 3, (b) => `+${b.competenza} competenza a un'abilità di un alleato entro 9 m (non se stesso)`],
    ['Suggestione', 6, (b) => `su una creatura già affascinata, azione standard, non consuma round; Volontà CD ${b.cd} nega`],
    ['Ispirare Terrore', 8, () => 'i nemici entro 9 m sono scossi finché dura'],
    ['Ispirare Grandezza', 9, (b) => `${b.grandezza} alleat${b.grandezza > 1 ? 'i' : 'o'}: 2 DV bonus (2d10 + COS PF temporanei), +2 competenza a colpire, +1 competenza alla Tempra`],
    ['Musica Lenitiva', 12, (b) => `dopo 4 round: Cura Ferite Gravi di Massa (LI ${b.L}) e toglie affaticato, infermo e scosso`],
    ['Accordo Spaventoso', 14, (b) => `nemici entro 9 m spaventati; Volontà CD ${b.cd} nega`],
    ['Ispirare Eroismo', 15, (b) => `${b.eroismo} alleat${b.eroismo > 1 ? 'i' : 'o'}: +4 morale ai TS e +4 schivare alla CA`],
    ['Suggestione di Massa', 18, (b) => `come Suggestione su tutte le creature affascinate; CD ${b.cd}`],
    ['Musica Mortale', 20, (b) => `una creatura entro 9 m muore; Volontà CD ${b.cd}: solo barcollante 1d4 round`],
  ];
  const VERSATILE = { Canto: ['Intuizione', 'Raggirare'], Commedia: ['Intimidire', 'Raggirare'], Danza: ['Acrobazia', 'Volare'], Oratoria: ['Diplomazia', 'Intuizione'], Recitazione: ['Camuffare', 'Raggirare'],
    'Strumenti a Corda': ['Diplomazia', 'Raggirare'], 'Strumenti a Fiato': ['Addestrare Animali', 'Diplomazia'], 'Strumenti a Percussione': ['Addestrare Animali', 'Intimidire'], 'Strumenti a Tastiera': ['Diplomazia', 'Intimidire'] };
  function bardoDi(d, mCar = 0) {
    const L = livelloClasse(d, 'Bardo');
    const bd = d.bardo = d.bardo || { roundUsati: 0, coraggio: false, versatile: [], sapereUsati: 0 };
    if (!Array.isArray(bd.versatile)) bd.versatile = [];
    const senza = (...x) => senzaPrivilegio(d, 'Bardo', ...x);
    const archeologo = haArchetipo(d, 'Bardo', 'Archeologo'); // niente esibizioni: ha la Fortuna dell'Archeologo
    const conoscenze = L && !senza('Conoscenze Bardiche') ? Math.max(1, Math.floor(L / 2)) : 0;
    // Chi le aveva già scritte a mano nella colonna «varie» di tutte le Conoscenze: non si sommano due volte
    const varie = Math.min(...CONOSCENZE.map((k) => n(d.abil?.[k]?.varie)));
    const aMano = conoscenze && !bd.conoscenzeAuto && varie >= 1 ? varie : 0;
    const passi = (da, ogni) => (L >= da ? 1 + Math.floor((L - da) / ogni) : 0);
    return {
      L, bd, senza, archeologo, conoscenze, aMano,
      round: Math.max(0, 4 + mCar + (archeologo ? 0 : 2 * (L - 1))) + 6 * quanteVolte(d, 'Esibizione Bardica Extra'),
      cd: 10 + Math.floor(L / 2) + mCar,
      coraggio: archeologo || !senza('Ispirare Coraggio') ? 1 + Math.floor((L + 1) / 6) : 0,
      competenza: 2 + Math.floor(Math.max(0, L - 3) / 4), affascinati: passi(1, 3), grandezza: Math.min(4, passi(9, 3)), eroismo: passi(15, 3),
      azione: L >= 13 ? 'veloce' : L >= 7 ? 'di movimento' : 'standard',
      nVersatile: archeologo || senza('Esecuzione Versatile', 'Esibizione Versatile') ? 0 : Math.max(0, passi(2, 4) - toltiAlLivello(d, 'Bardo', 'Esecuzione Versatile', L)),
      avvezzo: L >= 2 && !archeologo && !senza('Avvezzo'),
      sapere: L >= 5 && !senza('Maestro del Sapere') ? Math.min(3, passi(5, 6)) : 0,
      eclettico: L >= 10 && !senza('Eclettico') ? L : 0,
      esibizioni: archeologo ? [] : ESIBIZIONI.filter(([nome]) => !senza(nome)),
    };
  }

  function monacoDi(d, m = { SAG: 0 }) {
    const L = livelloClasse(d, 'Monaco');
    const mo = d.monaco = d.monaco || { raffica: false, kiUsati: 0, stordenteUsati: 0, palmoUsato: 0 };
    const senza = (...x) => senzaPrivilegio(d, 'Monaco', ...x);
    const protetto = d.armature.some((a) => a.indossata); // armatura o scudo
    const io = ORDINE_TAGLIE.indexOf(d.taglia || 'Media');
    const taglia = io < 0 || io === 4 ? 'Media' : io < 4 ? 'Piccola' : 'Grande';
    const tunica = indossaTunica(d);
    const Leff = Math.min(20, L + (tunica ? 5 : 0));
    const zen = haArchetipo(d, 'Monaco', 'Arciere Zen');
    const sohei = haArchetipo(d, 'Monaco', 'Sohei'); // il danno senz'armi non cresce
    const pelle = haArchetipo(d, 'Monaco', 'Monaco Pelle di Ferro (Hobgoblin)'); // niente bonus alla CA
    const livTot = d.classi.reduce((a, cl) => a + n(cl.livello), 0);
    const haRaffica = L > 0 && !senza('Raffica di Colpi');
    const stordente = L > 0 && !senza('Pugno Stordente');
    const ki = L >= 4 && !senza('Riserva Ki', 'il privilegio di classe Riserva Ki');
    return {
      L, mo, senza, protetto, taglia, tunica, zen, pelle,
      dado: DANNI_SENZARMI_ATT[taglia][gradinoSenzArmi(sohei ? 1 : Leff)],
      caSag: L > 0 && !protetto && !pelle ? Math.max(0, m.SAG) : 0, caLiv: L > 0 && !protetto && !pelle ? Math.floor(Leff / 4) : 0,
      haRaffica, raffica: haRaffica && !protetto && !!mo.raffica, extraRaffica: L >= 15 ? 3 : L >= 8 ? 2 : 1,
      armaRaffica: (a) => (zen ? inGruppo(a, 'Archi') : eSenzArmi(a) || inGruppo(a, 'Armi da Monaco')),
      bab: L - baseBab('3/4', L), // i livelli da monaco contano pieni per la raffica e (dal 3°) per la BMC
      manovre: L >= 3 && !senza('Addestramento alle Manovre', 'Addestramento nelle Manovre'),
      velocita: !protetto && !senza('Movimento Veloce') ? 3 * Math.floor(L / 3) : 0,
      mente: L >= 3 && !senza('Mente Lucida'),
      stordente, stordenteUsi: stordente ? L + Math.floor((livTot - L) / 4) + (tunica ? 1 : 0) : 0, stordenteCD: 10 + Math.floor(livTot / 2) + n(m.SAG),
      ki: ki ? Math.max(0, Math.floor(L / 2) + n(m.SAG)) + 2 * quanteVolte(d, 'Ki Extra') : 0, haKi: ki,
      caduta: L >= 4 && !senza('Caduta Lenta', 'Caduta Morbida') ? (L >= 20 ? 'da qualsiasi altezza' : `${6 + 3 * Math.floor((L - 4) / 2)} m`) : '',
      ri: L >= 13 && !senza('Anima Adamantina') ? 10 + L : 0,
      palmo: L >= 15 && !senza('Palmo Tremante') ? 10 + Math.floor(L / 2) + n(m.SAG) : 0,
      talenti: Math.max(0, (L >= 2 ? 2 + Math.floor((L - 2) / 4) : L) - toltiAlLivello(d, 'Monaco', 'Talento Bonus', L)),
    };
  }
  const velocitaClasse = (d) => (livelloClasse(d, 'Barbaro') ? barbaroDi(d).velocita : 0) + (livelloClasse(d, 'Monaco') ? monacoDi(d).velocita : 0) + (livelloClasse(d, 'Morfico') ? velocitaMorfico(d) : 0) + velocitaNatura(d);

  function effettiTreClassi(d) {
    const out = [];
    if (livelloClasse(d, 'Barbaro')) {
      const b = barbaroDi(d);
      if (b.attiva) {
        const fonte = 'Ira (Barbaro)';
        const preset = d.bonus.some((x) => x.attivo && /^ira( superiore)? \(barbaro\)/.test(norm(x.nome || ''))); // la penalità alla CA non si conta due volte
        out.push({ ...E('FOR', b.forCos, 'morale'), fonte }, { ...E('COS', b.forCos, 'morale'), fonte }, { ...E('volonta', b.vol, 'morale'), fonte });
        if (!preset) out.push({ ...E('ca', -2), fonte });
      }
    }
    if (livelloClasse(d, 'Bardo')) {
      const b = bardoDi(d);
      if (b.conoscenze && !b.aMano) for (const a of CONOSCENZE) out.push({ ...E('abil:' + a, b.conoscenze), fonte: 'Conoscenze Bardiche' });
      if (b.bd.coraggio && b.coraggio) {
        const [fonte, tipo] = b.archeologo ? ["Fortuna dell'Archeologo", 'fortuna'] : ['Ispirare Coraggio (Bardo)', 'competenza'];
        for (const k of b.archeologo ? ['colpire', 'danni', 'ts', 'abilita'] : ['colpire', 'danni']) out.push({ ...E(k, b.coraggio, tipo), fonte });
      }
    }
    return out;
  }
  function condTreClassi(d) {
    const out = [];
    const metti = (id, testo, valore, ts, tratto, tipo = 'senza tipo') => out.push({ id, testo, valore, tipo, ts, tratto });
    if (livelloClasse(d, 'Barbaro')) {
      const b = barbaroDi(d);
      if (b.trappole) metti('bar-trappole', 'contro trappole', b.trappole, 'riflessi', 'Percepire Trappole (barbaro)');
      if (b.indomita && b.attiva) metti('bar-indomita', 'contro ammaliamento', 4, 'volonta', 'Volontà Indomita (barbaro)');
    }
    if (livelloClasse(d, 'Bardo')) {
      const b = bardoDi(d);
      if (b.avvezzo) metti('brd-avvezzo', 'contro esibizioni bardiche, effetti sonori o di linguaggio', 4, 'tutti', 'Avvezzo (bardo)');
      if (b.bd.coraggio && b.coraggio && !b.archeologo) metti('brd-coraggio', 'contro paura e charme', b.coraggio, 'tutti', 'Ispirare Coraggio (bardo)', 'morale');
    }
    if (livelloClasse(d, 'Monaco') && monacoDi(d).mente) metti('mon-mente', 'contro ammaliamento', 2, 'tutti', 'Mente Lucida (monaco)');
    return out;
  }

  // Contatore di round o punti: rimasti / totale, con −1 e +1
  const contatore = (id, chiave, tot, usati) => `<b class="${tot - usati <= 0 ? 'oltre' : ''}">${Math.max(0, tot - usati)}</b> / ${tot}
          <button class="btn-mini" data-azione="pf1-conta" data-id="${id}" data-chiave="${chiave}" data-max="${tot}" data-d="1" title="Spendi 1">−1</button><button class="btn-mini" data-azione="pf1-conta" data-id="${id}" data-chiave="${chiave}" data-max="${tot}" data-d="-1" title="Recupera 1">+1</button>`;
  const riga = (nome, corpo) => `<div><span class="muto">${nome}</span> ${corpo}</div>`;
  const nota = (t) => `<small class="muto">${t}</small>`;

  function sezioneBarbaro(p, d, c) {
    const id = p.id;
    const b = barbaroDi(d, c.cosSenzaIra);
    const presi = b.bb.poteri;
    const manca = (v) => [...(v.liv > b.L ? [`${v.liv}° livello`] : []), ...v.req.filter((r) => potereIra(r) && !presi.includes(r))];
    const ripetibile = (v) => v.nome === 'Riduzione del Danno Aumentata' && presi.filter((x) => x === v.nome).length < 3;
    const liberi = POTERI_IRA.filter((v) => (!presi.includes(v.nome) || ripetibile(v)) && !manca(v).length);
    const mancano = b.nPoteri - presi.length;
    const chip = (x, i) => {
      const v = potereIra(x);
      const no = v ? manca(v) : [];
      return `<span class="chip${no.length ? ' pf-avviso' : ''}"${no.length ? ` title="manca: ${esc(no.join(', '))}"` : ''}>${esc(x)}
        <button class="btn-mini" data-azione="pf1-info-ira" data-nome="${esc(x)}" title="Testo del potere">i</button><button class="btn-x" data-azione="pf1-ira-potere-togli" data-id="${id}" data-indice="${i}" title="Togli">×</button></span>`;
    };
    return `<div class="fede-righe">
        ${riga('Ira', `${contatore(id, 'barbaro|iraUsati', b.round, n(b.bb.iraUsati))}
          <button class="btn-piccolo${b.attiva ? ' primario' : ''}" data-azione="pf1-ira" data-id="${id}">${b.attiva ? '🔥 In ira — termina' : '🔥 Entra in ira'}</button>
          ${nota(`round al giorno · +${b.forCos} FOR e COS, +${b.vol} Volontà (morale), −2 CA: ${b.attiva ? '<b>già nella scheda</b>, con i PF in più della COS' : 'entrano nella scheda quando la attivi'} · togli 1 round a ogni turno · alla fine ${b.infaticabile ? 'non è affaticato' : 'affaticato per il doppio dei round passati in ira'}`)}`)}
        ${haArchetipo(d, 'Barbaro', 'Barbaro Urbano') ? riga('Ira Controllata', nota(`al posto dell’ira normale: +${b.forCos} da dividere tra FOR, DES e COS, senza bonus alla Volontà né penalità alla CA; mettila a mano tra i Bonus`)) : ''}
        ${b.senza('Movimento Veloce', 'Veloce') ? '' : riga('Movimento Veloce', b.velocita ? `<b>+3 m</b> ${nota('già nella Velocità in alto; si perde con armatura o carico pesante')}` : '<span class="oltre">perso con l’armatura pesante</span>')}
        ${b.rd ? riga('Riduzione del Danno', `<b>${b.rd}/—</b>${haArchetipo(d, 'Barbaro', 'Iracondo Invulnerabile') ? ` ${nota('doppia contro i danni non letali')}` : ''}`) : ''}
        ${b.trappole ? riga('Percepire Trappole', `<b>+${b.trappole}</b> ${nota('ai Riflessi (già nei Tiri salvezza, situazionale) e +' + b.trappole + ' schivare alla CA contro le trappole')}`) : ''}
        ${b.schivare ? riga(`Schivare Prodigioso${b.schivareMigl ? ' Migliorato' : ''}`, nota(`mai impreparato e tiene la DES alla CA contro attaccanti invisibili${b.schivareMigl ? `; non può essere attaccato ai fianchi (salvo un ladro di almeno ${b.L + 4}° livello)` : ''}`)) : ''}
        ${b.indomita ? riga('Volontà Indomita', nota('in ira +4 alla Volontà contro l’ammaliamento (nei Tiri salvezza, situazionale)')) : ''}
        ${b.nPoteri || presi.length ? riga('Poteri d’ira', `<b>${presi.length}</b> / ${b.nPoteri}${mancano > 0 ? ` <span class="oltre">${mancano} da scegliere</span>` : mancano < 0 ? ` <span class="pf-avviso">${-mancano} di troppo</span>` : ''} ${nota('uno al 2° livello e ogni 2 livelli; un solo gruppo di totem')}`) : ''}
      </div>
      ${presi.length ? `<div class="sch-chips">${presi.map(chip).join('')}</div>` : ''}
      ${mancano > 0 && liberi.length ? `<div class="pf-riga"><select id="pf1-ira-potere-${id}"><option value="">— scegli un potere d'ira —</option>${liberi.map((v) => `<option value="${esc(v.nome)}">${esc(v.nome)}${v.liv ? ` (${v.liv}°)` : ''}${v.req.length ? ` · richiede ${esc(v.req.join(', '))}` : ''}</option>`).join('')}</select>
        <button class="btn-piccolo" data-azione="pf1-ira-potere" data-id="${id}">+ Prendi</button></div>` : ''}
      <p class="muto pf-aiuto">I numeri dei poteri d'ira si applicano al tavolo; entra da sola solo la Riduzione del Danno Aumentata (in ira).</p>`;
  }

  function sezioneBardo(p, d, c) {
    const id = p.id;
    const b = bardoDi(d, c.m.CAR);
    const intr = (tipo) => { const k = Object.keys(c.abil).find((x) => norm(x) === norm(`Intrattenere (${tipo})`)); return c.abil[k || 'Intrattenere']; };
    const versatili = Array.from({ length: b.nVersatile }, (_, i) => {
      const t = b.bd.versatile[i] || '';
      const v = t ? intr(t) : null;
      const meglio = t && v !== undefined ? VERSATILE[t].map((a) => (v > n(c.abil[a]) ? `<b>${esc(a)} ${segno(v)}</b> (invece di ${segno(n(c.abil[a]))})` : `${esc(a)} ${segno(n(c.abil[a]))} (conviene il suo)`)).join(', ') : '';
      return `<select data-pf1="bardo|versatile|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— tipo di Intrattenere (${2 + 4 * i}°) —</option>${opz(Object.keys(VERSATILE).map((x) => [x, `${x}: ${VERSATILE[x].join(', ')}`]), t)}</select> ${meglio}`;
    }).join('<br>');
    const nomeUso = b.archeologo ? 'Fortuna dell’Archeologo' : 'Esibizione Bardica';
    const testoAttivo = b.archeologo ? `+${b.coraggio} fortuna a colpire, danni, TS e abilità` : `+${b.coraggio} a colpire e danni`;
    return `<div class="fede-righe">
        ${riga(nomeUso, `${contatore(id, 'bardo|roundUsati', b.round, n(b.bd.roundUsati))} ${nota(`round al giorno · ${b.archeologo ? 'azione veloce' : `si inizia con un’azione ${b.azione}`}, si mantiene con un’azione gratuita`)}`)}
        ${b.coraggio ? riga(b.archeologo ? 'Attiva' : 'Ispirare Coraggio', `<label class="pf-chk"><input type="checkbox" data-pf1="bardo|coraggio" data-id="${id}" ${b.bd.coraggio ? 'checked' : ''} data-ridisegna-pf1> attiva su di sé: <b>${testoAttivo}</b></label> ${nota(b.bd.coraggio ? '<b>già nella scheda</b>' : 'entra nella scheda quando la spunti')}`) : ''}
        ${b.conoscenze ? riga('Conoscenze Bardiche', `<b>+${b.conoscenze}</b> ${b.aMano
          ? `<span class="${b.aMano === b.conoscenze ? '' : 'oltre'}">nella colonna «varie» c’è già +${b.aMano} scritto a mano${b.aMano === b.conoscenze ? '' : ` (dovrebbe essere +${b.conoscenze})`}</span> <button class="btn-piccolo" data-azione="pf1-bardo-conoscenze" data-id="${id}" title="Toglie il valore scritto a mano e lascia che cresca da solo con il livello">Passa al calcolo automatico</button>`
          : nota('a tutte le Conoscenze, già nelle Abilità; si possono tirare anche senza gradi')}`) : ''}
        ${b.nVersatile ? riga('Esecuzione Versatile', `${versatili} ${nota('usa il bonus di Intrattenere al posto di quello dell’abilità')}`) : ''}
        ${b.sapere ? riga('Maestro del Sapere', `<span class="pf-pallini">${pallini(b.sapere, Math.min(b.sapere, n(b.bd.sapereUsati)), `data-azione="pf1-bardo-sapere" data-id="${id}"`)}</span> ${nota('prende 20 a una Conoscenza con azione standard · prende sempre 10 a quelle in cui ha gradi')}`) : ''}
        ${b.avvezzo ? riga('Avvezzo', `<b>+4</b> ${nota('ai TS contro esibizioni bardiche ed effetti sonori o di linguaggio (nei Tiri salvezza, situazionale)')}`) : ''}
        ${b.eclettico ? riga('Eclettico', nota(`usa qualsiasi abilità anche senza addestramento${b.eclettico >= 16 ? '; tutte le abilità sono di classe (già nelle Abilità)' : ''}${b.eclettico >= 19 ? '; prende 10 a qualsiasi prova' : ''}`)) : ''}
      </div>
      ${b.esibizioni.length ? `<h4>Esibizioni</h4><ul class="pf-poteri">${b.esibizioni.map(([nome, liv, f]) => `<li class="${liv <= b.L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}°)</small> — ${liv <= b.L ? esc(f(b)) : 'non ancora'}</li>`).join('')}</ul>` : ''}`;
  }

  function sezioneMonaco(p, d, c) {
    const id = p.id;
    const a = monacoDi(d, c.m);
    const L = a.L;
    const condizioni = [[4, 'affaticato'], [8, 'infermo 1 minuto'], [12, 'barcollante 1d6+1 round'], [16, 'accecato o assordato'], [20, 'paralizzato 1d6+1 round']].filter(([l]) => L >= l).map(([, t]) => t);
    const colpo = L >= 16 ? 'magico, ferro freddo, argento, legale e adamantio' : L >= 10 ? 'magico, ferro freddo, argento e legale' : L >= 7 ? 'magico, ferro freddo e argento' : 'magico';
    const altri = [[2, 'Eludere', 'nessun danno se riesce il TS sui Riflessi per dimezzare'], [5, 'Salto Sublime', `+${L} ad Acrobazia per saltare, sempre con rincorsa (1 ki: altri +20 per 1 round)`], [5, 'Purezza del Corpo', 'immune alle malattie'],
      [7, 'Integrità del Corpo', `2 ki: cura ${L} PF, azione standard`], [9, 'Eludere Migliorato', 'metà danni anche se il TS fallisce'], [11, 'Corpo Adamantino', 'immune ai veleni'], [12, 'Passo Abbondante', `2 ki: Porta Dimensionale solo per sé, LI ${L}, azione di movimento`]]
      .filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Colpo senz’armi', `<b>${a.dado}</b> ${nota(`(taglia ${a.taglia.toLowerCase()}${a.tunica ? ', con la Tunica del Monaco' : ''}) · pieno bonus di FOR · letale o non letale senza penalità`)}
          ${d.armi.some(eSenzArmi) ? nota('— già negli Attacchi') : `<button class="btn-piccolo" data-azione="pf1-att-senzarmi" data-id="${id}">+ Aggiungi agli attacchi</button>`}`)}
        ${a.haRaffica ? riga('Raffica di colpi', `${a.protetto ? '<span class="oltre">persa con armatura o scudo</span>' : `<label class="pf-chk"><input type="checkbox" data-pf1="monaco|raffica" data-id="${id}" ${a.mo.raffica ? 'checked' : ''} data-ridisegna-pf1> attacco completo con la raffica</label>`}
          ${nota(`i livelli da monaco contano come BAB pieno, −2 a tutti gli attacchi, +${a.extraRaffica} attacc${a.extraRaffica > 1 ? 'hi' : 'o'}, solo con ${a.zen ? 'l’arco' : 'colpi senz’armi o armi da monaco'}${a.raffica ? ' · <b>già negli Attacchi</b>' : ''}`)}`) : ''}
        ${a.pelle ? '' : riga('Bonus alla CA', a.protetto ? '<span class="oltre">perso con armatura o scudo</span>' : `<b>+${a.caSag + a.caLiv}</b> ${nota(`SAG +${a.caSag}, livello +${a.caLiv}: già nella CA (anche di contatto e impreparato) e nella DMC; si perde con carico medio o pesante`)}`)}
        ${L >= 3 && !a.senza('Movimento Veloce') ? riga('Movimento Veloce', a.velocita ? `<b>+${a.velocita} m</b> ${nota('già nella Velocità in alto; si perde con carico medio o pesante')}` : '<span class="oltre">perso con armatura o scudo</span>') : ''}
        ${a.manovre ? riga('Addestramento alle Manovre', nota('i livelli da monaco contano come BAB pieno per la BMC (già nella BMC)')) : ''}
        ${a.stordente ? riga('Pugno Stordente', `${contatore(id, 'monaco|stordenteUsati', a.stordenteUsi, n(a.mo.stordenteUsati))} ${nota(`al giorno · Tempra CD <b>${a.stordenteCD}</b> o stordito 1 round${condizioni.length ? `; oppure, da scegliere prima del tiro: ${condizioni.join(', ')}` : ''}`)}`) : ''}
        ${a.haKi ? riga('Riserva ki', `${contatore(id, 'monaco|kiUsati', a.ki, n(a.mo.kiUsati))} ${nota(`1 ki, azione veloce: un attacco in più nella raffica, +6 m di velocità o +4 schivare alla CA per 1 round · con almeno 1 ki i colpi senz’armi superano la RD come ${colpo}`)}`) : ''}
        ${a.mente ? riga('Mente Lucida', `<b>+2</b> ${nota('ai TS contro l’ammaliamento (nei Tiri salvezza, situazionale)')}`) : ''}
        ${a.caduta ? riga('Caduta Lenta', `<b>${a.caduta}</b> ${nota('vicino a un muro')}`) : ''}
        ${a.ri ? riga('Anima Adamantina', `<b>RI ${a.ri}</b> ${nota('già nelle Resistenze')}`) : ''}
        ${a.palmo ? riga('Palmo Tremante', `<span class="pf-pallini">${pallini(1, n(a.mo.palmoUsato), `data-azione="pf1-monaco-palmo" data-id="${id}"`)}</span> ${nota(`1 al giorno · Tempra CD <b>${a.palmo}</b> o muore, entro ${L} giorni dal colpo`)}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(t))).join('')}
        ${a.talenti ? riga('Talenti bonus', `<b>${a.talenti}</b> ${nota('al 1°, 2° e ogni 4 livelli, dall’elenco del monaco, senza prerequisiti; aggiungili tra i talenti')}`) : ''}
      </div>`;
  }

  // ---- Classi da combattimento: Cavaliere, Samurai, Ninja, Predatore, Antipaladino, Magus, Morfico (dati in src/pf1-classi-combattimento.js) ----
  const COMB = window.PF1_COMBATTIMENTO || { ORDINI: [], TRUCCHI: [], DOTI_PREDATORE: [], LADRO_PREDATORE: [], LADRO_PREDATORE_AV: [], CRUDELTA: [], SEGRETI: [], ASPETTI: [], FERINA: {} };
  // Livelli a cui un archetipo toglie una scelta («Dote da Predatore acquisita al 4° livello», «Segreti del Magus del 6°, 12° e 18° livello»)
  const sceltePerse = (d, classe, re, passo, L) => new Set(vociTolte(d, classe).filter((v) => v.livelli && re.test(v.base)).flatMap((v) => v.livelli).filter((x) => x <= L && x % passo === 0)).size;
  // Doti da ladro prese da un'altra classe: senza i doppioni (stesso nome di una voce della classe)
  const vociLadro = (gruppo, gruppoAv, gia, solo) => {
    const visti = new Set(gia.map((v) => v.nome));
    const out = [];
    for (const v of DOTI_LADRO) {
      if (visti.has(v.nome) || (solo && !solo.includes(v.nome))) continue;
      visti.add(v.nome);
      const av = solo ? COMB.LADRO_PREDATORE_AV.includes(v.nome) : !!v.avanzata;
      out.push({ nome: v.nome, liv: av ? 10 : 0, req: v.req, eff: () => v.eff, furtivo: !!v.furtivo, gruppo: av ? gruppoAv : gruppo });
    }
    return out;
  };
  const daNinja = (nome, gruppo) => COMB.TRUCCHI.filter((v) => v.nome === nome).map((v) => ({ ...v, liv: 10, gruppo }));
  // Scelte delle classi (trucchi, doti, segreti, crudeltà): d[classe][campo] è l'elenco dei nomi, con «: scelta» quando serve
  const SCELTE = {
    ninja: { classe: 'Ninja', campo: 'trucchi', cosa: 'un trucco', voci: [...COMB.TRUCCHI, ...vociLadro('Doti da ladro (al posto di un trucco)', 'Doti avanzate da ladro', COMB.TRUCCHI)],
      talenti: { 'Addestramento nelle Armi': (q) => (q ? `Arma Focalizzata (${q})` : ''), "Addestramento nel Combattimento Senz'Armi": "Colpo Senz'Armi Migliorato", 'Afferrare Frecce': 'Afferrare Frecce',
        'Deviare Frecce': 'Deviare Frecce', 'Maestro dello Stile': (q) => q } },
    predatore: { classe: 'Predatore', campo: 'doti', cosa: 'una dote', voci: [...COMB.DOTI_PREDATORE, ...vociLadro('Doti da ladro', 'Doti avanzate da ladro', COMB.DOTI_PREDATORE, [...COMB.LADRO_PREDATORE, ...COMB.LADRO_PREDATORE_AV]), ...daNinja('Eludere', 'Doti avanzate da ladro')],
      talenti: { 'Stile di Combattimento del Ranger': (q) => q } },
    antipaladino: { classe: 'Antipaladino', campo: 'crudelta', cosa: 'una crudeltà', voci: COMB.CRUDELTA, talenti: {} },
    magus: { classe: 'Magus', campo: 'segreti', cosa: 'un segreto', voci: COMB.SEGRETI, talenti: { Dirompente: 'Dirompente', Spezzaincantesimi: 'Spezzaincantesimi' } },
    scaldo: { classe: 'Scaldo', campo: 'poteri', cosa: 'un potere d’ira', talenti: {}, voci: POTERI_IRA.filter((v) => !NATURA.IRA_VIETATI.includes(v.nome))
      .map((v) => ({ nome: v.nome, liv: v.liv, req: v.req.join(', '), eff: () => '', piu: v.nome === 'Riduzione del Danno Aumentata', gruppo: 'Poteri d’ira', info: 'pf1-info-ira' })) },
    sciamano: { classe: 'Sciamano', campo: 'fatture', cosa: 'una fattura', talenti: { Feticcio: 'Creare Oggetti Meravigliosi', Segreto: (q) => q },
      voci: NATURA.FATTURE.map((v) => ({ ...v, liv: 0, req: '', gruppo: v.spiriti ? `Spirito: ${v.spiriti.join(' o ')}` : 'Fatture dello sciamano', info: 'pf1-info-scelta',
        se: (d) => (v.spiriti && !v.spiriti.includes(spiritoDi(d)) ? [`spirito ${v.spiriti.join(' o ')}`] : []) })) },
  };
  const SCELTA_SCRITTA = new Set([...CON_SCELTA, 'Addestramento nelle Armi', 'Maestro dello Stile', 'Stile di Combattimento del Ranger', 'Gesta Arcane', 'Misto di Incantesimi', 'Padronanza delle Manovre', 'Studi Estesi', 'Fattura da Fattucchiere', 'Segreto', 'Maestro della Battaglia', 'Illuminazione Arcana']);
  const datiClasse = (d, k, base) => {
    const x = d[k] = d[k] || { ...base };
    const s = SCELTE[k];
    if (s && !Array.isArray(x[s.campo])) x[s.campo] = [];
    return x;
  };
  const scelteDi = (d, k) => datiClasse(d, k, {})[SCELTE[k].campo];
  const haScelta = (d, k, nome) => livelloClasse(d, SCELTE[k].classe) > 0 && scelteDi(d, k).some((x) => divDote(x)[0] === nome);
  const mancaScelta = (d, k, v) => [...(v.liv > livelloClasse(d, SCELTE[k].classe) ? [`${v.liv}° livello`] : []),
    ...v.req.split(', ').filter((r) => SCELTE[k].voci.some((y) => y.nome === r) && !haScelta(d, k, r)), ...(v.se ? v.se(d) : [])];
  const talentiScelte = (d) => Object.keys(SCELTE).filter((k) => livelloClasse(d, SCELTE[k].classe)).flatMap((k) => scelteDi(d, k).map(divDote).map(([nome, q]) => {
    const t = SCELTE[k].talenti[nome] || (k === 'ninja' || k === 'predatore' ? TALENTO_DA_DOTE[nome] : '');
    return { nome: typeof t === 'function' ? t(q) : t, fonte: `${SCELTE[k].classe}: ${nome}` };
  })).filter((x) => x.nome);
  // Conto delle scelte, elenco con gli effetti ai numeri del personaggio, menu con quelle che si possono prendere
  function bloccoScelte(p, d, k, titolo, tot, quando, L, cd, m) {
    const s = SCELTE[k];
    const prese = scelteDi(d, k);
    const manca = tot - prese.length;
    const voce = (x) => s.voci.find((v) => v.nome === divDote(x)[0]);
    const righe = prese.map((x, i) => {
      const v = voce(x);
      const no = v ? mancaScelta(d, k, v) : [];
      return `<li><b>${esc(x)}</b>${v?.furtivo ? ' <small class="muto">* attacco furtivo</small>' : ''}${v?.eff(L, cd, m) ? ` — ${esc(v.eff(L, cd, m))}` : ''}${v?.info ? ` <button class="btn-mini" data-azione="${v.info}" data-k="${k}" data-nome="${esc(v.nome)}" title="Testo dal wiki">i</button>` : ''}${no.length ? ` <span class="oltre">manca: ${esc(no.join(', '))}</span>` : ''}
        <button class="btn-x" data-azione="pf1-scelta-togli" data-id="${p.id}" data-k="${k}" data-indice="${i}" title="Togli">×</button></li>`;
    }).join('');
    const liberi = s.voci.filter((v) => (v.piu || !prese.some((x) => divDote(x)[0] === v.nome)) && !mancaScelta(d, k, v).length);
    const menu = [...new Set(liberi.map((v) => v.gruppo))].map((g) => `<optgroup label="${esc(g)}">${liberi.filter((v) => v.gruppo === g)
      .map((v) => `<option value="${esc(v.nome)}">${esc(v.nome)}${v.furtivo ? '*' : ''}${v.eff(L, cd, m) ? ` — ${esc(v.eff(L, cd, m))}` : `${v.liv ? ` (${v.liv}°)` : ''}`}</option>`).join('')}</optgroup>`).join('');
    return `<h4>${titolo} <b>${prese.length}</b> / ${tot}${manca > 0 ? ` <span class="oltre">${manca} da scegliere</span>` : manca < 0 ? ` <span class="pf-avviso">${-manca} di troppo</span>` : ''} ${nota(quando)}</h4>
      ${righe ? `<ul class="pf-poteri">${righe}</ul>` : ''}
      ${manca > 0 && liberi.length ? `<div class="pf-riga" style="flex-wrap:wrap"><select id="pf1-scelta-${k}-${p.id}" style="max-width:100%;min-width:0"><option value="">— scegli ${s.cosa} —</option>${menu}</select>
        ${k === 'antipaladino' || k === 'scaldo' ? '' : `<input id="pf1-scelta-quale-${k}-${p.id}" placeholder="quale (arma, talento…)">`}
        <button class="btn-piccolo" data-azione="pf1-scelta" data-id="${p.id}" data-k="${k}">+ Prendi</button></div>` : ''}`;
  }
  const spunta = (id, chiave, acceso, testo) => `<label class="pf-chk"><input type="checkbox" data-pf1="${chiave}" data-id="${id}" ${acceso ? 'checked' : ''} data-ridisegna-pf1> ${testo}</label>`;
  const passiDa = (L, da, ogni, max = 99) => (L >= da ? Math.min(max, 1 + Math.floor((L - da) / ogni)) : 0);

  // Cavaliere e Samurai (classe alternativa del Cavaliere): stesso ordine e stessa sfida, in d.cavaliere
  function cavaliereDi(d) {
    const classe = livelloClasse(d, 'Samurai') > livelloClasse(d, 'Cavaliere') ? 'Samurai' : 'Cavaliere';
    const L = livelloClasse(d, classe);
    const cv = datiClasse(d, 'cavaliere', { ordine: '', sfida: false, condizione: false, sfidaUsati: 0, tatticoUsati: 0, fermezzaUsati: 0, onorevoleUsati: 0, arma: '' });
    const senza = (...x) => senzaPrivilegio(d, classe, ...x);
    const ordine = COMB.ORDINI.find((o) => o.nome === cv.ordine) || null;
    const v = !ordine ? 0 : ordine.da === 4 ? 1 + Math.floor(L / 4) : ordine.da === 5 ? 1 + Math.floor((L - 1) / 4) : ordine.fisso || 0;
    const samurai = classe === 'Samurai';
    return {
      L, cv, classe, samurai, senza, ordine, v, sfidaAttiva: L > 0 && !!cv.sfida,
      distanza: haArchetipo(d, classe, 'Cavaliere Esca'), // Sfida a Distanza
      sfide: passiDa(L, 1, 3, 7), tattico: samurai || senza('Tattico') ? 0 : 1 + Math.floor(L / 5), tatticoRound: 3 + Math.floor(L / 2),
      stendardo: L >= 5 && !senza('Stendardo') ? 1 + Math.floor((L - 5) / 5) : 0,
      fermezza: samurai ? passiDa(L, 1, 2) : 0, onorevole: samurai ? passiDa(L, 11, 5, 2) : 0,
      talenti: Math.max(0, Math.floor(L / 6) - (senza('Talenti Bonus') ? 9 : sceltePerse(d, classe, /talent[oi] bonus/, 6, L))),
    };
  }
  function ninjaDi(d, m = { CAR: 0 }) {
    const L = livelloClasse(d, 'Ninja');
    const nj = datiClasse(d, 'ninja', { kiUsati: 0, trucchi: [] });
    const senza = (...x) => senzaPrivilegio(d, 'Ninja', ...x);
    return {
      L, nj, senza, cd: 10 + Math.floor(L / 2) + m.CAR,
      ki: L >= 2 ? Math.max(0, Math.floor(L / 2) + m.CAR) + 2 * quanteVolte(d, 'Ki Extra') : 0,
      nTrucchi: Math.max(0, Math.floor(L / 2) - sceltePerse(d, 'Ninja', /trucch?[oi] ninja/, 2, L)),
      traccia: senza('Nessuna Traccia') ? 0 : Math.floor(L / 3),
      dado: L > 4 && haScelta(d, 'ninja', "Padronanza del Combattimento Senz'Armi") ? DANNI_SENZARMI_ATT[tagliaSenzArmi(d)][gradinoSenzArmi(Math.min(20, L - 4 + livelloClasse(d, 'Monaco')))] : '',
    };
  }
  const tagliaSenzArmi = (d) => { const i = ORDINE_TAGLIE.indexOf(d.taglia || 'Media'); return i < 0 || i === 4 ? 'Media' : i < 4 ? 'Piccola' : 'Grande'; };
  function predatoreDi(d, m = { INT: 0 }) {
    const L = livelloClasse(d, 'Predatore');
    const pr = datiClasse(d, 'predatore', { studiato: false, preda: false, avanzataUsati: 0, doti: [] });
    const senza = (...x) => senzaPrivilegio(d, 'Predatore', ...x);
    return {
      L, pr, senza, studio: L ? 1 + Math.floor(L / 5) : 0, cd: 10 + Math.floor(L / 2) + m.INT,
      preda: L >= 19 ? 4 : L >= 14 ? 2 : 0,
      nDoti: Math.max(0, Math.floor(L / 2) - sceltePerse(d, 'Predatore', /dot[ei] da predatore/, 2, L)) + quanteVolte(d, 'Dote da Predatore Extra'),
      tracce: L && !senza('Seguire Tracce') ? Math.max(1, Math.floor(L / 2)) : 0,
      avanzata: senza('Avanzata del Predatore') ? 0 : passiDa(L, 13, 4, 2),
      trappole: haScelta(d, 'predatore', 'Scoprire Trappole') ? Math.max(1, Math.floor(L / 2)) : 0,
    };
  }
  function antipaladinoDi(d, m = { CAR: 0 }) {
    const L = livelloClasse(d, 'Antipaladino');
    const ap = datiClasse(d, 'antipaladino', { punire: false, punireUsati: 0, dono: '', donoUsati: 0, crudelta: [] });
    const senza = (...x) => senzaPrivilegio(d, 'Antipaladino', ...x);
    return {
      L, ap, senza, car: Math.max(0, m.CAR), cd: 10 + Math.floor(L / 2) + m.CAR, attivo: L > 0 && !!ap.punire,
      punire: Math.max(0, passiDa(L, 1, 3, 7) - toltiAlLivello(d, 'Antipaladino', 'Punire il Bene', L)),
      nCrudelta: senza('Crudeltà') ? 0 : Math.floor(L / 3),
      dono: !senza('Dono Immondo'), donoUsi: passiDa(L, 5, 4, 4), donoArma: passiDa(L, 5, 3, 6), evoca: L >= 5 ? Math.min(9, 3 + Math.floor((L - 5) / 2)) : 0,
    };
  }
  function magusDi(d, m0 = { INT: 0, CAR: 0 }) {
    const L = livelloClasse(d, 'Magus');
    const mg = datiClasse(d, 'magus', { riservaUsati: 0, arma: '', proprieta: '', combattimento: false, penalita: '', segreti: [] });
    const senza = (...x) => senzaPrivilegio(d, 'Magus', ...x);
    const rampollo = haArchetipo(d, 'Magus', 'Rampollo Esoterico'); // tutto ciò che usa INT usa il CAR
    const m = rampollo ? { ...m0, INT: m0.CAR } : m0;
    const lama = haArchetipo(d, 'Magus', 'Portatore della Lama');
    const bonusArma = haArchetipo(d, 'Magus', 'Danzatore Incantato (Elfo)') || haArchetipo(d, 'Magus', 'Lama Mentale') || (rampollo && L < 4) ? 0 : passiDa(L, 1, 4, 5);
    const inComb = L > 0 && !senza('Incantesimi in Combattimento', 'Incantesimo in Combattimento');
    const pen = inComb && mg.combattimento ? Math.max(0, Math.min(Math.max(0, m.INT), n(mg.penalita))) : 0;
    const pesanti = L >= 13 && !senza('Armature Pesanti');
    const medie = L >= 7 && !senza('Armature Medie');
    const superiori = L >= 14 && !senza('Incantesimi in Combattimento Superiori');
    const proprieta = L >= 5 ? Math.min(bonusArma, n(mg.proprieta)) : 0;
    return {
      L, mg, m, senza, rampollo, cd: 10 + Math.floor(L / 2) + m.INT, bonusArma, inComb, combatte: inComb && !!mg.combattimento, pen,
      riserva: Math.max(0, Math.max(1, Math.floor(L / (lama ? 3 : 2))) + m.INT) + 2 * quanteVolte(d, 'Riserva Arcana Extra'),
      proprieta, potenzia: bonusArma && mg.arma ? bonusArma - proprieta : 0,
      conc: (L >= 8 && !senza('Incantesimi in Combattimento Migliorati') ? 2 : 0) + pen * (superiori ? 2 : 1), migliorati: L >= 8 && !senza('Incantesimi in Combattimento Migliorati'), superiori,
      nSegreti: Math.max(0, Math.floor(L / 3) - sceltePerse(d, 'Magus', /segret[oi] magus/, 3, L)) + quanteVolte(d, 'Segreto Extra'),
      medie, pesanti,
      fallimento: d.armature.filter((a) => a.indossata).reduce((s, a) => {
        const cat = a.tipo === 'scudo' ? 'scudo' : categoriaArmatura(a);
        const libera = cat === 'scudo' ? haArchetipo(d, 'Magus', 'Skirnir') : /Leggere/.test(cat) || (/Medie/.test(cat) && medie) || (/Pesanti/.test(cat) && pesanti);
        return s + (libera ? 0 : armaturaEffettiva(a).fallimento);
      }, 0),
      talenti: senza('Talenti Bonus') ? 0 : Math.max(0, passiDa(L, 5, 6, 3) - toltiAlLivello(d, 'Magus', 'Talento Bonus', L)),
    };
  }
  // Armature vietate al Morfico (metallo): dal materiale o dal nome; il giocatore può dire che non lo sono
  const diMetallo = (a) => !(/Legnoscuro|Legnoverde|Pelle|Legnofrusta|Wyrwood|Stoffa/.test(a.materiale || '') || (/legno|pelle|imbottita|osso|seta|stoffa|corno|foglie|cuoio/i.test(a.nome || '') && !/borchiat/i.test(a.nome || '')));
  const aspettoDi = (nome) => COMB.ASPETTI.find((x) => x.nome === nome) || null;
  const tiroAspetto = (L) => (L >= 15 ? 2 : L >= 8 ? 1 : 0);
  function morficoDi(d, m = { SAG: 0 }) {
    const L = livelloClasse(d, 'Morfico');
    const mo = d.morfico = d.morfico || { aspetti: [], minori: [], forma: '', minutiUsati: 0, oreUsate: 0, furia: false, nonMetallo: false };
    for (const k of ['aspetti', 'minori']) if (!Array.isArray(mo[k])) mo[k] = mo[k] && typeof mo[k] === 'object' ? Object.assign([], mo[k]) : [];
    const senza = (...x) => senzaPrivilegio(d, 'Morfico', ...x);
    const tolto = (re) => vociTolte(d, 'Morfico').some((v) => re.test(v.base));
    const conAspetti = L > 0 && !tolto(/^aspetto (morfico|metamorfo)/);
    const conArtigli = L > 0 && !tolto(/^artigli morfico/);
    const nAspetti = conAspetti ? (L >= 20 ? 5 : 1 + Math.floor(L / 5)) : 0;
    const aspetti = Array.from({ length: nAspetti }, (_, i) => mo.aspetti[i] || '');
    const nMinori = L >= 20 ? 5 : L >= 14 && !senza('Aspetto Chimerico Superiore', 'Forma Chimerica Superiore') ? 3 : L >= 9 && !senza('Aspetto Chimerico', 'Forma Chimerica') ? 2 : 1;
    const minori = conAspetti ? mo.minori.filter((x) => aspetti.includes(x)).slice(-nMinori) : [];
    const vesti = d.armature.filter((a) => a.indossata);
    const vietata = vesti.some(diMetallo) && !mo.nonMetallo;
    const istinto = L >= 2 && !tolto(/^istinto difensivo/) && !vietata;
    const forma = conAspetti && L >= 4 && aspetti.includes(mo.forma) ? aspettoDi(mo.forma) : null;
    const piccolo = tagliaSenzArmi(d) === 'Piccola';
    const g = L >= 13 ? 3 : L >= 11 ? 2 : L >= 7 ? 1 : 0;
    const sag = Math.max(0, m.SAG);
    return {
      L, mo, senza, conAspetti, conArtigli, aspetti, nMinori, minori: vietata ? [] : minori, forma: vietata ? null : forma, vesti: vesti.length > 0, vietata, tier: tiroAspetto(L),
      dado: (piccolo ? ['1d3', '1d4', '1d6', '1d8'] : ['1d4', '1d6', '1d8', '1d10'])[g], critico: L >= 17 ? '20/×3' : '20/×2',
      caSag: istinto ? (vesti.length ? Math.floor(sag / 2) : sag) : 0, caLiv: istinto ? Math.floor(L / 4) : 0, istinto,
      minuti: 3 + L, ore: Math.max(0, L + m.SAG), furia: L >= 16 ? 4 : L >= 11 ? 3 : L >= 6 ? 2 : 0,
    };
  }
  const eArtigliMorfico = (a) => /^artigli del morfico/.test(norm(a.nome || ''));
  const inFormaMaggiore = (d) => (livelloClasse(d, 'Morfico') >= 4 ? morficoDi(d).forma : null);
  const tagliaForma = (f, L) => (f.taglia15 && L >= 15 ? f.taglia15 : f.taglia);
  // PF in più del Ghiottone (forma minore): 1 per dado vita
  const pfMorfico = (d) => (livelloClasse(d, 'Morfico') && morficoDi(d).minori.some((x) => aspettoDi(x)?.pf) ? 1 : 0);
  const velocitaMorfico = (d) => { const mo = morficoDi(d); return mo.minori.reduce((a, x) => a + n(aspettoDi(x)?.vel?.[mo.tier]), 0); };
  // Attacchi naturali della forma maggiore: tutti al bonus pieno (−5 i secondari); con il danno degli artigli se è più alto
  function attacchiForma(d, c) {
    const mo = morficoDi(d, c.m);
    const f = mo.forma;
    if (!f) return [];
    const elenco = [...(f.att15 && mo.L >= 15 ? f.att15 : f.att), ...(f.att8 && mo.L >= 8 ? f.att8 : [])].map(([nome, dado, quanti, sec, mai]) => ({ nome, dado, quanti, sec: !!sec, mai: !!mai }));
    const artiglio = elenco.some((x) => /^(Artigli|Speroni)/.test(x.nome) && !x.mai);
    let restano = 2; // senza artigli: fino a due attacchi naturali usano quel danno
    const soli = elenco.reduce((a, x) => a + x.quanti, 0) === 1;
    const colpire = c.bab + c.m.FOR + (TAGLIE.find((x) => x[0] === d.taglia) || TAGLIE[4])[1] + n(c.bonusColpire);
    return elenco.map((x) => {
      const puo = mo.conArtigli && !x.mai && (artiglio ? /^(Artigli|Speroni)/.test(x.nome) : restano >= x.quanti);
      const usa = puo && mediaDadoSacro(mo.dado) > mediaDadoSacro(x.dado);
      if (usa && !artiglio) restano -= x.quanti;
      const danniFor = c.m.FOR <= 0 ? c.m.FOR : x.sec ? Math.floor(c.m.FOR / 2) : soli ? Math.floor(c.m.FOR * 1.5) : c.m.FOR;
      return { nome: x.nome, quanti: x.quanti, colpo: colpire - (x.sec ? 5 : 0), danni: `${usa ? mo.dado : x.dado}${fmtMod(danniFor + n(c.bonusDanni))}` };
    });
  }

  // Abilità di classe date dall'ordine e dalle doti
  function abilCombattimento(d) {
    const out = [];
    if (livelloClasse(d, 'Cavaliere') || livelloClasse(d, 'Samurai')) { const o = cavaliereDi(d).ordine; if (o) for (const a of o.abil) out.push([a, o.nome]); }
    if (livelloClasse(d, 'Predatore') && haScelta(d, 'predatore', 'Scoprire Trappole')) out.push(['Disattivare Congegni', 'Scoprire Trappole (Predatore)']);
    return out;
  }
  function effettiCombattimento(d) {
    const out = [];
    const metti = (fonte, ...lista) => { for (const [b, v, t] of lista) if (v) out.push({ ...E(b, v, t), fonte }); };
    if (livelloClasse(d, 'Cavaliere') || livelloClasse(d, 'Samurai')) {
      const cv = cavaliereDi(d);
      if (cv.sfidaAttiva && cv.ordine?.conta.length && cv.cv.condizione) metti(`Sfida (${cv.ordine.nome})`, ...cv.ordine.conta.map((k) => [k, cv.v, cv.ordine.tipo]));
    }
    if (livelloClasse(d, 'Predatore')) {
      const pr = predatoreDi(d);
      if (pr.pr.studiato) {
        metti('Bersaglio Studiato (Predatore)', ['colpire', pr.studio], ['danni', pr.studio],
          ...[...CONOSCENZE, 'Intuizione', 'Percezione', 'Raggirare', 'Sopravvivenza', ...(pr.L >= 7 && !pr.senza('Persecutore') ? ['Camuffare', 'Furtività', 'Intimidire'] : [])].map((a) => ['abil:' + a, pr.studio]));
      }
      if (pr.pr.preda && pr.preda) metti('Preda (Predatore)', ['colpire', pr.preda, 'cognitivo']);
      if (pr.trappole) metti('Scoprire Trappole (Predatore)', ['abil:Disattivare Congegni', pr.trappole]);
      if (haScelta(d, 'predatore', 'Vanificare Scrutinio')) metti('Vanificare Scrutinio (Predatore)', ['abil:Camuffare', 2], ['abil:Raggirare', 2]);
    }
    if (livelloClasse(d, 'Morfico')) {
      const mo = morficoDi(d);
      for (const x of mo.minori) metti(`Aspetto: ${x} (Morfico)`, ...(aspettoDi(x)?.eff || []).map(([b, v, t]) => [b, v[mo.tier], t]));
      if (mo.forma) {
        const tg = tagliaForma(mo.forma, mo.L);
        const f = COMB.FERINA[tg];
        out.push(...effettiForma(d, tg, f, `Forma di ${mo.forma.nome} (Morfico)`));
        if (mo.forma.nome === 'Deinonico' && mo.L >= 15) metti('Forma di Deinonico (Morfico)', ['ca', 1, 'schivare']);
      }
    }
    return out;
  }
  function condCombattimento(d) {
    const out = [];
    const metti = (id, testo, valore, ts, tratto, tipo = 'senza tipo') => out.push({ id, testo, valore, tipo, ts, tratto });
    if (livelloClasse(d, 'Cavaliere') || livelloClasse(d, 'Samurai')) { const cv = cavaliereDi(d); if (cv.ordine?.ts) metti('cav-ordine', cv.ordine.ts[0], cv.v, 'tutti', cv.ordine.nome, cv.ordine.ts[1]); }
    if (livelloClasse(d, 'Predatore')) {
      const pr = predatoreDi(d);
      if (pr.trappole && pr.L >= 3) metti('pre-trappole', 'contro trappole', Math.floor(pr.L / 3), 'riflessi', 'Percepire Trappole (predatore)');
      if (haScelta(d, 'predatore', 'Vanificare Scrutinio')) metti('pre-scrutinio', 'contro la lettura della mente', 2, 'volonta', 'Vanificare Scrutinio (predatore)');
    }
    return out;
  }
  // Bonus del singolo attacco: sfida (solo in mischia, o a distanza per il Cavaliere Esca), Punire il Bene, Incantesimi in Combattimento
  function attaccoCombattimento(d, m) {
    const cv = livelloClasse(d, 'Cavaliere') || livelloClasse(d, 'Samurai') ? cavaliereDi(d) : null;
    const an = livelloClasse(d, 'Antipaladino') ? antipaladinoDi(d, m) : null;
    const mg = livelloClasse(d, 'Magus') ? magusDi(d, m) : null;
    const nj = livelloClasse(d, 'Ninja') ? ninjaDi(d, m) : null;
    const mo = livelloClasse(d, 'Morfico') ? morficoDi(d, m) : null;
    return {
      potenzia: (a, me) => { if (!mg?.potenzia || mg.mg.arma !== a.id) return me; const v = Math.min(5, n(a.potenziamento) + mg.potenzia); return { ...me, colpire: Math.max(me.colpire, v), danni: Math.max(me.danni, v) }; },
      colpo: (mischia) => (an?.attivo ? an.car : 0) - (mg?.combatte && mischia ? 2 + mg.pen : 0),
      danni: (mischia) => (an?.attivo ? an.L : 0) + (cv?.sfidaAttiva && mischia !== cv.distanza ? cv.L : 0),
      dado: (a) => (nj?.dado && eSenzArmi(a) ? nj.dado : ''),
      artigli: (a) => (mo?.conArtigli && eArtigliMorfico(a) ? mo : null),
    };
  }

  const pfAzione = (id, azione, testo, acceso, extra = '') => `<button class="btn-piccolo${acceso ? ' primario' : ''}" data-azione="${azione}" data-id="${id}" ${extra}>${testo}</button>`;
  function sezioneCavaliere(p, d, c) {
    const id = p.id;
    const a = cavaliereDi(d);
    const { L, cv, v, ordine: o } = a;
    const caOrd = o?.ca ? v : 0;
    const add = [
      !a.senza('Cavalcatura') && [1, 'Cavalcatura', `compagno animale con il suo livello come livello da druido${d.compagni.some((x) => x.tipo === 'compagno') ? '' : ' — aggiungila nei Compagni'}; su di essa Cavalcare senza penalità di armatura (${segno(n(c.abil.Cavalcare) + n(c.penalita))})`],
      ...(a.samurai ? [
        [4, 'Arciere in Sella', 'a distanza solo −2 con il movimento doppio della cavalcatura, −4 quando corre'],
        [9, 'Fermezza Superiore', '1 uso, azione immediata: un critico subito diventa un colpo normale'],
        [17, 'Fermezza Pura', 'con almeno 2 usi li spende tutti per non morire: resta a −1 PF, stabile'],
      ] : [
        [3, 'Carica del Cavaliere', 'in carica in sella +4 a colpire (invece di +2) e nessun −2 alla CA'],
        [4, 'Addestratore Esperto', `+${Math.floor(L / 2)} ad Addestrare Animali con le cavalcature (${segno(n(c.abil['Addestrare Animali']) + Math.floor(L / 2))}); insegna in 1 giorno per settimana con CD +5`],
        [9, 'Tattico Superiore', 'un altro talento di squadra bonus; Tattico è un’azione veloce'],
        [11, 'Carica Possente', 'in carica in sella raddoppia l’intervallo di critico e fa una manovra gratuita (Disarmare, Sbilanciare, Spezzare, Spingere)'],
      ]),
      [12, 'Sfida Impegnativa', 'il bersaglio sfidato, nell’area minacciata, ha −2 alla CA contro tutti gli altri'],
      [14, 'Stendardo Superiore', 'alleati entro 18 m +2 morale ai TS contro charme e compulsione; azione standard: un altro TS contro un effetto in corso (1 al giorno per alleato)'],
      ...(a.samurai ? [[20, 'Resistenza Finale', 'durante la sfida le armi gli fanno danni minimi e non può essere ucciso da chi non è il bersaglio']]
        : [[17, 'Maestro Tattico', 'un altro talento di squadra bonus; Tattico ne concede due a scelta'], [20, 'Carica Suprema', `in carica in sella danni ×2 (×3 con la lancia da cavaliere); con un critico stordito 1d4 round (Volontà CD ${10 + c.bab}: barcollante)`]]),
    ].filter(Boolean).filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Ordine', `<select data-pf1="cavaliere|ordine" data-id="${id}" data-ridisegna-pf1><option value="">— scegli al 1° livello —</option>${opz(COMB.ORDINI.map((x) => [x.nome, x.nome]), cv.ordine)}</select>
          ${o ? nota(`di classe anche ${esc(o.abil.join(', '))}${o.piu(L, c.m) ? ` · ${esc(o.piu(L, c.m))}` : ''}`) : ''}`)}
        ${riga('Sfida', `${contatore(id, 'cavaliere|sfidaUsati', a.sfide, n(cv.sfidaUsati))} ${pfAzione(id, 'pf1-sfida', cv.sfida ? '⚔ Sfida in corso — termina' : '⚔ Lancia la sfida', cv.sfida)}
          ${nota(`al giorno, azione veloce · <b>+${L}</b> ai danni ${a.distanza ? 'a distanza' : 'in mischia'} contro il bersaglio${cv.sfida ? ' (<b>già negli Attacchi</b>)' : ''}`)}`)}
        ${a.distanza ? '' : riga('CA durante la sfida', `<b>${c.ca + caOrd}</b> ${nota('contro il bersaglio')} · <b>${c.ca - 2}</b> ${nota('contro tutti gli altri')}`)}
        ${o ? riga('Effetto dell’ordine', `${o.conta.length ? `<b>+${v}</b> ${esc(o.tipo)} ${o.conta.map((k) => (k === 'colpire' ? 'a colpire' : 'ai danni')).join(' e ')} ${spunta(id, 'cavaliere|condizione', cv.condizione, `${esc(o.se)}`)} ${nota('entra negli Attacchi quando la spunti, durante la sfida')}` : ''}
          ${o.testo ? esc(o.testo(v)) : ''} ${o.ca ? `+${v} schivare alla CA contro il bersaglio` : ''} ${o.ts ? `<b>+${v}</b> ai TS ${esc(o.ts[0])} ${nota('nei Tiri salvezza, situazionale')}` : ''}`) : ''}
        ${a.tattico ? riga('Tattico', `${contatore(id, 'cavaliere|tatticoUsati', a.tattico, n(cv.tatticoUsati))} ${nota(`al giorno, azione ${L >= 9 && !a.senza('Tattico Superiore') ? 'veloce' : 'standard'}: dà il suo talento di squadra agli alleati entro 9 m per <b>${a.tatticoRound} round</b>`)}`) : ''}
        ${a.fermezza ? riga('Fermezza', `${contatore(id, 'cavaliere|fermezzaUsati', a.fermezza, n(cv.fermezzaUsati))} ${nota(`al giorno, 1 torna quando sconfigge il bersaglio della sfida · <b>Determinato</b> (standard): toglie affaticato, infermo o scosso${L >= 8 ? ', oppure barcollante, esausto, nauseato o spaventato' : ''} · <b>Inarrestabile</b> (immediata): sotto 0 PF resta cosciente e stabile · <b>Risoluto</b> (immediata): tira due volte Tempra o Volontà`)}`) : ''}
        ${a.samurai && L >= 3 ? riga('Esperto dell’Arma', `<select data-pf1="cavaliere|arma" data-id="${id}" data-ridisegna-pf1><option value="">— scegli l’arma —</option>${opz(['Arco Lungo', 'Katana', 'Naginata', 'Wakizashi'].map((x) => [x, x]), cv.arma)}</select> ${nota('la estrae gratis, +2 per confermare i critici; i livelli da samurai valgono da guerriero per i talenti di quell’arma')}`) : ''}
        ${a.onorevole ? riga('Resistenza Onorevole', `${contatore(id, 'cavaliere|onorevoleUsati', a.onorevole, n(cv.onorevoleUsati))} ${nota('al giorno, azione veloce: immune a scosso, spaventato e in preda al panico, non sviene sotto 0 PF, può ritirare un TS spendendo Fermezza')}`) : ''}
        ${a.stendardo ? riga('Stendardo', `<b>+${a.stendardo + 1}</b> ${nota('morale ai TS contro paura e')} <b>+${a.stendardo}</b> ${nota('morale a colpire in carica, agli alleati entro 18 m che lo vedono')}`) : ''}
        ${add.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
        ${a.talenti ? riga('Talenti bonus', `<b>${a.talenti}</b> ${nota('di combattimento, al 6°, 12° e 18°; aggiungili tra i talenti')}`) : ''}
      </div>
      ${o ? `<h4>Capacità dell’ordine</h4><ul class="pf-poteri">${o.cap.map(([nome, f], i) => { const l = [2, 8, 15][i]; return `<li class="${l <= L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${l}°)</small> — ${l <= L ? esc(f(L, c.m)) : 'non ancora'}</li>`; }).join('')}</ul>` : ''}`;
  }

  const rigaFurtivo = (id, d) => { const dd = attaccoFurtivoDadi(d); return dd ? riga('Attacco furtivo', `<b>+${dd}d6</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="furtivo" title="Tira i danni dell'attacco furtivo">🎲</button> ${nota('a chi è fiancheggiato o senza DES alla CA; a distanza entro 9 m; mai contro chi è occultato')}`) : ''; };
  function sezioneNinja(p, d, c) {
    const id = p.id;
    const a = ninjaDi(d, c.m);
    const L = a.L;
    const altri = [[1, 'Uso dei Veleni', 'non si avvelena mai applicando il veleno'], [4, 'Schivare Prodigioso', 'mai impreparato e tiene la DES alla CA contro attaccanti invisibili'],
      [6, 'Passi Lievi', 'round completo: si muove al doppio della velocità su acqua, rami o terreno difficile, senza trappole a pressione'],
      [8, 'Schivare Prodigioso Migliorato', `non può essere attaccato ai fianchi (salvo un ladro o ninja di almeno ${L + 4}° livello)`],
      [20, 'Maestro nel Nascondersi', '2 ki, azione standard: Invisibilità Superiore che nessuna magia rivela; può scambiare dadi di attacco furtivo con una penalità a una caratteristica']].filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${rigaFurtivo(id, d)}
        ${L >= 2 ? riga('Riserva ki', `${contatore(id, 'ninja|kiUsati', a.ki, n(a.nj.kiUsati))} ${nota(`½ livello + CAR · 1 ki, azione veloce: un attacco in più nell’attacco completo, +6 m di velocità o +4 a Furtività per 1 round · con almeno 1 ki salta sempre con rincorsa${L >= 10 ? ' e CD dei salti dimezzata' : ''}${livelloClasse(d, 'Monaco') ? ' · con il monaco la riserva è una sola: vale il totale dei livelli e una sola caratteristica' : ''}`)}`) : ''}
        ${a.traccia ? riga('Nessuna Traccia', `<b>+${a.traccia}</b> ${nota(`alla CD per seguirne le tracce; cognitivo a Camuffare (${segno(n(c.abil.Camuffare) + a.traccia)}) e a Furtività (${segno(n(c.abil['Furtività']) + a.traccia)}) se resta fermo almeno 1 round`)}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
      </div>
      ${L >= 2 ? bloccoScelte(p, d, 'ninja', 'Trucchi', a.nTrucchi, `uno al 2° e ogni 2 livelli${L >= 10 ? ', anche magistrali' : '; i magistrali dal 10°'} · CD ${a.cd} · con * se ne applica uno solo per attacco furtivo`, L, a.cd, c.m) : ''}`;
  }

  function sezionePredatore(p, d, c) {
    const id = p.id;
    const a = predatoreDi(d, c.m);
    const { L, pr } = a;
    const altri = [[7, 'Persecutore', 'il bonus del bersaglio studiato vale anche per Camuffare, Furtività e Intimidire contro di lui'], [11, 'Rapido Segugio', 'segue tracce a velocità normale senza −5; al doppio solo −10'],
      [20, 'Maestro Predatore', `azione standard, un attacco contro un bersaglio studiato: Tempra CD ${a.cd + a.studio} o muore, sviene 1d4 ore o è paralizzato 2d6 round`]].filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Bersaglio Studiato', `${spunta(id, 'predatore|studiato', pr.studiato, `attacca un bersaglio studiato: <b>+${a.studio}</b> a colpire e danni`)}
          ${nota(`e a Conoscenze, Intuizione, Percezione, Raggirare, Sopravvivenza${L >= 7 ? ', Camuffare, Furtività, Intimidire' : ''}${pr.studiato ? ' — <b>già nella scheda</b>' : ''} · azione di movimento${L >= 7 ? ' o veloce' : ''}, immediata dopo un attacco furtivo · fino a ${a.studio} bersagl${a.studio > 1 ? 'i' : 'io'} insieme · le CD delle sue capacità contro di lui salgono di ${a.studio}`)}`)}
        ${rigaFurtivo(id, d)}
        ${a.tracce ? riga('Seguire Tracce', `<b>+${a.tracce}</b> ${nota(`a Sopravvivenza per seguire tracce (${segno(n(c.abil.Sopravvivenza) + a.tracce)})`)}`) : ''}
        ${a.preda ? riga('Preda', `${spunta(id, 'predatore|preda', pr.preda, `attacca la sua preda: <b>+${a.preda}</b> cognitivo a colpire`)} ${nota(`critici sempre confermati, prende ${L >= 19 ? 20 : 10} a seguirne le tracce; una sola per volta, un’altra dopo ${L >= 19 ? '10 minuti' : '24 ore (1 ora se è morta)'}${pr.preda ? ' — <b>già negli Attacchi</b>' : ''}`)}`) : ''}
        ${a.avanzata ? riga('Avanzata del Predatore', `${contatore(id, 'predatore|avanzataUsati', a.avanzata, n(pr.avanzataUsati))} ${nota('al giorno: con un’azione di movimento va al doppio della velocità, anche in Furtività (−10)')}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
      </div>
      ${L >= 2 ? bloccoScelte(p, d, 'predatore', 'Doti da predatore', a.nDoti, `una al 2° e ogni 2 livelli${L >= 10 ? ', anche avanzate' : '; le avanzate dal 10°'} · CD ${a.cd}`, L, a.cd, c.m) : ''}`;
  }

  function sezioneAntipaladino(p, d, c) {
    const id = p.id;
    const a = antipaladinoDi(d, c.m);
    const { L, ap } = a;
    const altri = [[3, 'Aura di Codardia', 'nemici entro 3 m −4 ai TS contro la paura, anche se di solito ne sono immuni'], [3, 'Portatore di Pestilenza', 'le malattie non gli fanno nulla, ma può trasmetterle'],
      [8, 'Aura di Disperazione', 'nemici entro 3 m −2 a tutti i TS (non si somma a Codardia)'], [11, 'Aura di Vendetta', '2 usi di Punire il Bene: per 1 minuto lo dà agli alleati entro 3 m, con i suoi bonus'],
      [14, 'Aura di Peccato', 'le sue armi, e gli attacchi contro nemici entro 3 m, contano come malvagi per la RD'],
      [17, 'Aura di Depravazione', `<b>RD ${L >= 20 ? 10 : 5}/bene</b>; nemici entro 3 m −4 ai TS contro la compulsione`],
      [20, 'Campione Sacrilego', `Punire il Bene esilia gli esterni buoni (LI ${L}); incanalare e Tocco di Corruzione fanno il massimo dei danni`]].filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Punire il Bene', `${contatore(id, 'antipaladino|punireUsati', a.punire, n(ap.punireUsati))} ${pfAzione(id, 'pf1-punire-bene', ap.punire ? '💀 In corso — termina' : '💀 Punisci', ap.punire)}
          ${nota(`al giorno, azione veloce · contro il bersaglio buono <b>+${a.car}</b> a colpire e <b>+${L}</b> ai danni${ap.punire ? ' (<b>già negli Attacchi</b>)' : ''}; al primo colpo <b>+${2 * L}</b> contro esterni o draghi buoni, chierici e paladini buoni · supera ogni RD`)}`)}
        ${riga('CA contro il punito', `<b>${c.ca + Math.max(0, a.car - n(d.ca.deviazione))}</b> ${nota(`+${a.car} deviazione contro i suoi attacchi (non si somma ad altra deviazione)`)}`)}
        ${L >= 2 ? riga('Resistenza Sacrilega', `<b>+${a.car}</b> ${nota('a tutti i TS, già nei Tiri salvezza')}`) : ''}
        ${L >= 2 ? riga('Tocco di Corruzione', nota(`usi e dadi nella sezione «Poteri divini»: ${Math.floor(L / 2)}d6 ai vivi, o cura i non morti${L >= 4 ? '; 2 usi per incanalare energia negativa' : ''}`)) : ''}
        ${L >= 5 && a.dono ? riga('Dono Immondo', `<select data-pf1="antipaladino|dono" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ['arma', 'Arma (spirito immondo)'], ['servitore', 'Servitore immondo']], ap.dono || '')}</select> ${contatore(id, 'antipaladino|donoUsati', a.donoUsi, n(ap.donoUsati))}
          ${nota(ap.dono === 'arma' ? `al giorno, azione standard, ${L} minuti: l’arma ha <b>+${a.donoArma}</b> da dividere tra potenziamento (massimo +5) e Affilata, Immorale, Infuocata (+1), Anarchica, Esplosione di Fiamme, Ferimento, Sacrilega (+2), Velocità (+3), Vorpal (+5)`
            : ap.dono === 'servitore' ? `al giorno, round completo: richiama una creatura caotica malvagia (o un animale immondo) da Evoca Mostri ${['III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][a.evoca - 3]}${L >= 11 ? ', con l’archetipo Avanzato' : ''}${L >= 15 ? ` e RI ${L + 11}` : ''}` : 'al giorno; una volta scelto non si cambia')}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(t))).join('')}
      </div>
      ${a.nCrudelta || ap.crudelta.length ? bloccoScelte(p, d, 'antipaladino', 'Crudeltà', a.nCrudelta, `una al 3° e ogni 3 livelli; una per ogni Tocco di Corruzione che danneggia, Tempra CD ${a.cd} nega`, L, a.cd, c.m) : ''}`;
  }

  function sezioneMagus(p, d, c) {
    const id = p.id;
    const a = magusDi(d, c.m);
    const { L, mg, m } = a;
    const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Magus');
    const conc = c.incantatori.find((x) => x.id === inc?.id)?.conc;
    const altri = [[2, 'Colpo Incantato', 'lancia un incantesimo a contatto e lo scarica con un attacco dell’arma: danni dell’arma più incantesimo; critico con l’intervallo dell’arma, ma l’incantesimo fa solo ×2'],
      [4, 'Ricordare Incantesimi', `azione veloce: recupera un incantesimo già lanciato con tanti punti quanto ${L >= 11 && !a.senza('Ricordare Incantesimi Migliorato') ? 'metà del' : 'il'} suo livello (minimo 1)`],
      [7, 'Riserva di Conoscenza', `preparando gli incantesimi, fino a ${Math.max(0, m.INT)} punti: per ognuno prepara un incantesimo da magus che non ha nel libro`],
      [10, 'Addestramento da Guerriero', `conta come guerriero di ${Math.floor(L / 2)}° per i talenti`], [11, 'Ricordare Incantesimi Migliorato', 'può anche cambiare l’incantesimo recuperato con uno dello stesso livello dal libro, a costo pieno'],
      [16, 'Contrattacco', 'chi lancia sulla difensiva nella sua portata subisce un attacco di opportunità, dopo l’incantesimo'],
      [19, 'Accesso agli Incantesimi Superiore', '14 incantesimi da mago (due per livello) nel libro, senza componente somatica'],
      [20, 'Vero Magus', 'in Incantesimi in Combattimento nessuna prova sulla difensiva; contro lo stesso bersaglio +2 alla CD, o contro la RI, o a colpire']].filter(([l, nome]) => L >= l && !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Riserva arcana', `${contatore(id, 'magus|riservaUsati', a.riserva, n(mg.riservaUsati))} ${nota(`punti al giorno (${haArchetipo(d, 'Magus', 'Portatore della Lama') ? '⅓' : '½'} livello + ${a.rampollo ? 'CAR' : 'INT'})`)}`)}
        ${a.bonusArma ? riga('Arma potenziata', `<select data-pf1="magus|arma" data-id="${id}" data-ridisegna-pf1><option value="">nessuna</option>${opz(d.armi.map((x) => [x.id, x.nome || 'arma senza nome']), mg.arma)}</select>
          <b>+${a.bonusArma}</b> ${L >= 5 ? `<label>di cui in proprietà <input type="number" min="0" max="${a.bonusArma}" data-pf1="magus|proprieta" data-id="${id}" value="${esc(mg.proprieta ?? '')}" data-ridisegna-pf1 style="width:4em"></label>` : ''}
          ${nota(`1 punto, azione veloce, 1 minuto: si somma al potenziamento dell’arma fino a +5${mg.arma ? ' (<b>già negli Attacchi</b>)' : ''}${L >= 5 ? ' · proprietà: +1 Affilata, Folgorante, Gelida, Infuocata; +2 Esplosioni; +3 Velocità; +4 Danzante; +5 Vorpal; l’arma deve avere almeno +1' : ''}`)}`) : ''}
        ${a.inComb ? riga('Incantesimi in Combattimento', `${spunta(id, 'magus|combattimento', mg.combattimento, '−2 agli attacchi in mischia')}
          ${mg.combattimento && m.INT > 0 ? `<label>penalità in più <select data-pf1="magus|penalita" data-id="${id}" data-ridisegna-pf1>${opz(Array.from({ length: m.INT + 1 }, (_, i) => [i ? String(i) : '', i ? `−${i}` : 'nessuna']), String(mg.penalita || ''))}</select></label>` : ''}
          ${nota(`round completo, una mano libera e un’arma leggera o a una mano: tutti gli attacchi più un incantesimo da magus${mg.combattimento ? ' · <b>già negli Attacchi</b>' : ''}`)}
          ${conc !== undefined ? `· concentrazione sulla difensiva <b>${segno(conc + (mg.combattimento ? a.conc : a.migliorati ? 2 : 0))}</b> ${nota(`contro CD 15 + doppio del livello dell’incantesimo${a.superiori ? ' · la penalità scelta vale doppio' : ''}`)}` : ''}`) : ''}
        ${riga('Lancio in armatura', `${a.fallimento ? `<b class="oltre">${a.fallimento}%</b> di fallimento` : '<b>nessun fallimento</b>'} ${nota(`con quello che indossa ora, per i soli incantesimi da magus: libere le armature leggere${a.medie ? ', medie' : ''}${a.pesanti ? ' e pesanti' : ''}; gli scudi no`)}`)}
        ${altri.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
        ${a.talenti ? riga('Talenti bonus', `<b>${a.talenti}</b> ${nota('di combattimento, creazione oggetto o metamagia, al 5°, 11° e 17°; aggiungili tra i talenti')}`) : ''}
      </div>
      ${a.nSegreti || mg.segreti.length ? bloccoScelte(p, d, 'magus', 'Segreti del magus', a.nSegreti, `uno al 3° e ogni 3 livelli · CD ${a.cd}`, L, a.cd, m) : ''}`;
  }

  function sezioneMorfico(p, d, c) {
    const id = p.id;
    const a = morficoDi(d, c.m);
    const { L, mo } = a;
    const liv = [1, 5, 10, 15, 20];
    const altri = [[1, 'Empatia Selvatica', `1d20 ${segno(L + c.m.CAR)} per migliorare l’atteggiamento di un animale (−4 con le bestie magiche)`],
      [2, 'Seguire Tracce', `+${Math.max(1, Math.floor(L / 2))} a Sopravvivenza per seguire tracce (${segno(n(c.abil.Sopravvivenza) + Math.max(1, Math.floor(L / 2)))})`],
      [3, 'Andatura nel Bosco', 'nel sottobosco naturale si muove a velocità piena e senza danni'], [5, 'Passo Senza Tracce', 'non lascia tracce negli ambienti naturali'],
      [18, 'Corpo Senza Tempo', 'nessuna penalità per l’età'], [18, 'Mille Volti', 'Alterare Se Stesso a volontà nella forma naturale'], [20, 'Aspetto Finale', 'quinto aspetto, tutte le forme minori insieme; forme maggiori e minori a volontà']]
      .filter(([l, nome]) => L >= l && !a.senza(nome));
    const scelteA = a.aspetti.map((x, i) => {
      const s = aspettoDi(x);
      const minore = a.minori.includes(x), maggiore = a.forma?.nome === x;
      return `<li><select data-pf1="morfico|aspetti|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— aspetto del ${liv[i]}° livello —</option>${opz(COMB.ASPETTI.filter((y) => y.nome === x || !a.aspetti.includes(y.nome)).map((y) => [y.nome, y.nome]), x)}</select>
        ${s ? `${pfAzione(id, 'pf1-morfico-minore', minore ? '🐾 Forma minore attiva' : '🐾 Forma minore', minore, `data-nome="${esc(x)}"`)} ${esc(s.min(a.tier, L))}
          ${L >= 4 ? `<br>${pfAzione(id, 'pf1-morfico-forma', maggiore ? '🐺 In forma — torna normale' : '🐺 Forma maggiore', maggiore, `data-nome="${esc(x)}"`)} ${nota(`${esc(tagliaForma(s, L).toLowerCase())} · ${esc(s.mov)}${L >= 8 ? ` · ${esc(s.cresce[0])}` : ''}${L >= 15 ? ` · ${esc(s.cresce[1])}` : ''}`)}` : ''}` : ''}</li>`;
    }).join('');
    const att = attacchiForma(d, c);
    const f = a.forma ? COMB.FERINA[tagliaForma(a.forma, L)] : null;
    return `<div class="fede-righe">
        ${d.armature.some((x) => x.indossata && diMetallo(x)) ? riga('Armatura', `${spunta(id, 'morfico|nonMetallo', mo.nonMetallo, 'quello che indossa non è di metallo')} ${a.vietata ? '<span class="oltre">con armature o scudi di metallo perde artigli, aspetti, forme e Istinto Difensivo, anche nelle 24 ore dopo</span>' : ''}`) : ''}
        ${a.conArtigli ? riga('Artigli', `due artigli da <b>${a.dado}</b>${L >= 17 ? ' (critico ×3)' : ''} ${d.armi.some(eArtigliMorfico) ? nota('— già negli Attacchi') : `<button class="btn-piccolo" data-azione="pf1-morfico-artigli" data-id="${id}">+ Aggiungi agli attacchi</button>`}
          ${nota(`azione veloce, attacchi naturali primari al bonus pieno${L >= 3 ? ` · superano la RD come ferro freddo e argento${L >= 19 ? ', e ignorano RD/adamantio e RD/—' : ''}` : ''}`)}`) : ''}
        ${a.furia && a.conArtigli ? riga('Furia del Morfico', `${spunta(id, 'morfico|furia', mo.furia, `${a.furia} attacchi con un solo artiglio, a scalare di 5`)} ${nota('al posto dei due artigli; gli altri attacchi naturali diventano secondari')}`) : ''}
        ${a.istinto ? riga('Istinto Difensivo', `<b>+${a.caSag + a.caLiv}</b> ${nota(`SAG +${a.caSag}${a.vesti ? ' (metà, con armatura o scudo)' : ''}, livello +${a.caLiv}: già nella CA, anche di contatto e impreparato, e nella DMC${livelloClasse(d, 'Monaco') ? '; non si somma a quello del monaco (vale il più alto)' : ''}`)}`) : ''}
        ${a.conAspetti ? riga('Forme minori', `${contatore(id, 'morfico|minutiUsati', a.minuti, n(mo.minutiUsati))} ${nota(`minuti al giorno, azione veloce · ${a.nMinori > 1 ? `fino a ${a.nMinori} insieme` : 'una alla volta'}; i bonus entrano nella scheda mentre è attiva`)}`) : ''}
        ${a.conAspetti && L >= 4 ? riga('Forma selvatica', `${contatore(id, 'morfico|oreUsate', a.ore, n(mo.oreUsate))} ${nota('ore al giorno, azione standard: la forma maggiore di un suo aspetto')}`) : ''}
        ${a.forma ? riga(`In forma di ${esc(a.forma.nome)}`, `${att.map((x, i) => `<b>${x.quanti > 1 ? `${x.quanti} ` : ''}${esc(x.nome)}</b> ${segno(x.colpo)} <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="forma:${i}|colpo" title="Tira per colpire">🎲</button> ${x.danni} <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="forma:${i}|danni" title="Tira i danni">🎲</button>`).join(' · ')}
          ${nota(`già nella scheda: ${[['FOR', f.FOR], ['DES', f.DES]].filter(([, v]) => v).map(([k, v]) => `${segno(v)} ${k}`).join(', ')}, +${f.nat} armatura naturale, taglia. Armatura e scudo si fondono e non contano, salvo la proprietà Selvatica scritta nel nome`)}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
      </div>
      ${a.conAspetti ? `<h4>Aspetti ${nota('al 1°, 5°, 10° e 15° livello')}</h4><ul class="pf-poteri">${scelteA}</ul>` : '<p class="muto">Gli aspetti sono sostituiti dall’archetipo: guarda la sezione Archetipi.</p>'}`;
  }

  // ---- Druido, Scaldo, Sciamano (dati in src/pf1-natura.js) ----
  // Bonus di una forma presa con la magia: caratteristiche, armatura naturale e differenza di taglia
  function effettiForma(d, tg, f, fonte) {
    const di = (nome) => TAGLIE.find((x) => x[0] === nome) || TAGLIE[4];
    const a = di(tg), b = di(d.taglia);
    const tipo = (v) => (v > 0 ? 'taglia' : undefined);
    return [['FOR', f.FOR, tipo(f.FOR)], ['DES', f.DES, tipo(f.DES)], ['COS', f.COS, f.cosPot ? 'potenziamento' : tipo(f.COS)], ['ca', f.nat, 'armatura naturale'],
      ['colpire', a[1] - b[1]], ['ca', a[1] - b[1]], ['bmc', a[2] - b[2]], ['dmc', a[2] - b[2]]].filter(([, v]) => v).map(([k, v, t]) => ({ ...E(k, v, t), fonte }));
  }
  // Forme che si possono prendere: animali e vegetali del bestiario e i quattro elementali
  const TAGLIA_F = { Minuto: 'Minuta', Minuscolo: 'Minuscola', Piccolo: 'Piccola', Medio: 'Media' };
  let formeBestiario = null;
  function formeDruido() {
    if (formeBestiario) return formeBestiario;
    const out = new Map();
    for (const x of [...(window.PF1_MOSTRI || []), ...(window.PF1_MOSTRI_EXTRA || [])]) {
      const nome = x[0];
      if (out.has(nome) || /sciame|stormo|branco|mitic/i.test(nome)) continue;
      const el = nome.match(/^(Elementale (?:dell'Acqua|dell'Aria|del Fuoco|della Terra)) (Piccolo|Medio|Grande|Enorme)$/);
      const cat = el ? el[1] : (String(x[3]).match(/^(Animale|Vegetale)\b/) || [])[1];
      const taglia = el ? TAGLIA_F[el[2]] || el[2] : TAGLIA_F[x[4]] || x[4];
      const f = NATURA.FORME[cat]?.[taglia];
      if (f) out.set(nome, { nome, cat, taglia, f, liv: f.liv, velocita: x[15], mischia: x[16] });
    }
    formeBestiario = out;
    return out;
  }
  // «2 artigli +10 (1d8+6 più Afferrare), morso +9 (2d6+6)»: nome, quanti, dado, extra; molto più basso degli altri = secondario
  function attacchiMostro(testo) {
    const out = [...String(testo || '').matchAll(/(?:(\d+) )?([^+\-−–(),\d]+?) ([+\-−–]\d+)(?:\/[+\-−–]?\d+)* \((\d+d\d+)([^)]*)\)/g)].map((x) => ({
      nome: x[2].replace(/^\s*[oe]\s+/, '').trim().replace(/^./, (y) => y.toUpperCase()), quanti: Number(x[1] || 1), tot: Number(x[3].replace(/[−–]/, '-')), dado: x[4],
      extra: (x[5].match(/(?:più|plus)\s+(.+)$/) || [])[1] || '',
    }));
    const max = Math.max(...out.map((x) => x.tot));
    return out.map((x) => ({ ...x, sec: max - x.tot >= 2 }));
  }
  function druidoDi(d) {
    const L = livelloClasse(d, 'Druido');
    const dr = datiClasse(d, 'druido', { forma: '', formaUsati: 0, livForma: '', nonMetallo: false });
    const senza = (...x) => senzaPrivilegio(d, 'Druido', ...x);
    const arc = (nome) => haArchetipo(d, 'Druido', nome);
    const meno = arc('Parlafolletto') || arc('Sciamani Animali') ? 2 : 0;
    const Lf = L < 4 || (senza('Forma Selvatica') && !meno) ? 0 : Math.max(0, Math.min(20, dr.livForma !== '' && dr.livForma != null ? n(dr.livForma) : L - meno));
    const persi = vociTolte(d, 'Druido').filter((v) => /^usi?o? addizional/.test(v.base) && /forma selvatica/.test(v.base)).length;
    const puo = (v) => v.liv <= Lf && !(v.cat.startsWith('Elementale') && (arc('Parlafolletto') || arc('Cantore degli Alberi (Elfo)'))) && !(v.cat === 'Animale' && arc('Cantore degli Alberi (Elfo)'))
      && !(arc('Sussurratore delle Terre Selvagge') && (v.cat !== 'Animale' || v.liv > 4));
    const vietata = d.armature.some((a) => a.indossata && diMetallo(a)) && !dr.nonMetallo;
    const scelta = dr.forma ? formeDruido().get(dr.forma) : null;
    const slot = slotFede(d).find((s) => s.classe === 'Druido');
    return {
      L, Lf, dr, senza, puo, vietata, forma: scelta && puo(scelta) && !vietata ? scelta : null,
      usi: Lf < 4 ? 0 : Lf >= 20 ? Infinity : Math.max(0, Math.min(8, 1 + Math.floor((Lf - 4) / 2)) - persi),
      dominio: slot?.scelta.dominio || '',
      empatia: senza('Empatia Selvatica') ? null : L + livelloClasse(d, 'Cacciatore') + livelloClasse(d, 'Ranger'),
      natura: L > 0 && !senza('Senso della Natura'),
      richiamo: L >= 4 && !senza('Resistenza al Richiamo della Natura', 'Resistere al Richiamo della Natura', 'Richiamo della Natura'),
    };
  }
  const formaDruido = (d) => (livelloClasse(d, 'Druido') >= 4 && d.druido?.forma ? druidoDi(d).forma : null);
  const dominioDruido = (d) => (livelloClasse(d, 'Druido') ? slotFede(d).find((s) => s.classe === 'Druido')?.scelta.dominio || '' : '');
  function attacchiDruido(d, c) {
    const v = formaDruido(d);
    if (!v) return [];
    const elenco = attacchiMostro(v.mischia);
    const soli = elenco.reduce((a, x) => a + x.quanti, 0) === 1;
    const colpire = c.bab + c.m.FOR + (TAGLIE.find((x) => x[0] === d.taglia) || TAGLIE[4])[1] + n(c.bonusColpire);
    const sec = haTalento(d, 'Multiattacco') ? 2 : 5;
    return elenco.map((x) => {
      const danniFor = c.m.FOR <= 0 ? c.m.FOR : x.sec ? Math.floor(c.m.FOR / 2) : soli ? Math.floor(c.m.FOR * 1.5) : c.m.FOR;
      return { nome: x.nome, quanti: x.quanti, extra: x.extra, colpo: colpire - (x.sec ? sec : 0), danni: `${x.dado}${fmtMod(danniFor + n(c.bonusDanni))}` };
    });
  }

  function scaldoDi(d, m = { CAR: 0 }) {
    const L = livelloClasse(d, 'Scaldo');
    const sc = datiClasse(d, 'scaldo', { roundUsati: 0, ira: false, poteri: [], versatile: [], intendimentoUsati: 0, sapereUsati: 0 });
    if (!Array.isArray(sc.versatile)) sc.versatile = sc.versatile && typeof sc.versatile === 'object' ? Object.assign([], sc.versatile) : [];
    const senza = (...x) => senzaPrivilegio(d, 'Scaldo', ...x);
    const canto = L > 0 && !senza('Ira Ispirata');
    const pesante = corazze(d).some((a) => /Pesanti/.test(categoriaArmatura(a)));
    return {
      L, sc, senza, canto, attiva: canto && !!sc.ira, cd: 10 + Math.floor(L / 2) + m.CAR,
      round: L ? Math.max(0, 3 + m.CAR + 2 * (L - 1)) + 6 * quanteVolte(d, 'Esibizione Bardica Extra') : 0,
      forCos: L >= 16 ? 6 : L >= 8 ? 4 : 2, vol: 1 + Math.floor(L / 4), ca: L >= 20 && !senza('Maestro Scaldo') ? 0 : -1,
      azione: L >= 13 ? 'veloce' : L >= 7 ? 'di movimento' : 'standard',
      rd: L >= 9 && !senza('Riduzione del Danno') ? passiDa(L, 9, 5, 3) : 0,
      conoscenze: L && !senza('Conoscenze Bardiche') ? Math.max(1, Math.floor(L / 2)) : 0,
      nVersatile: senza('Esecuzione Versatile') ? 0 : L >= 7 ? 2 + Math.floor((L - 7) / 5) : L >= 2 ? 1 : 0,
      nPoteri: senza("Poteri d'Ira") ? 0 : Math.max(0, Math.floor(L / 3) - sceltePerse(d, 'Scaldo', /poter[ei] d'?\s?ira/, 3, L)) + (livelloClasse(d, 'Barbaro') ? 0 : quanteVolte(d, "Potere d'Ira Extra")),
      avvezzo: L >= 2 && !senza('Avvezzo'),
      intendimento: senza('Intendimento Incantato') ? 0 : passiDa(L, 5, 6, 3), sapere: senza('Maestro del Sapere') ? 0 : passiDa(L, 7, 6, 3),
      pesante, fallimento: d.armature.filter((a) => a.indossata && a.tipo !== 'scudo' && /Pesanti/.test(categoriaArmatura(a))).reduce((s, a) => s + armaturaEffettiva(a).fallimento, 0),
    };
  }

  const incSciamano = (d) => d.incantatori.find((x) => nomeClasse(x.classe) === 'Sciamano');
  const spiritoDi = (d) => incSciamano(d)?.spirito || d.sciamano?.spirito || '';
  function sciamanoDi(d, m = { SAG: 0, CAR: 0 }) {
    const L = livelloClasse(d, 'Sciamano');
    const sm = datiClasse(d, 'sciamano', { spirito: '', errante: '', fattErranti: [], fatture: [], battaglia: false, barriera: false });
    if (!Array.isArray(sm.fattErranti)) sm.fattErranti = sm.fattErranti && typeof sm.fattErranti === 'object' ? Object.assign([], sm.fattErranti) : [];
    const senza = (...x) => senzaPrivilegio(d, 'Sciamano', ...x);
    const spirito = NATURA.SPIRITI[spiritoDi(d)] ? spiritoDi(d) : '';
    const conErrante = L >= 4 && !senza('Spirito Errante');
    const errante = conErrante && NATURA.SPIRITI[sm.errante] && sm.errante !== spirito ? sm.errante : '';
    // grado: 0 = capacità base, 1 = superiore, 2 = pura (lo spirito errante ci arriva 4 livelli dopo)
    const spiriti = [spirito && { nome: spirito, grado: L >= 16 ? 2 : L >= 8 ? 1 : 0 }, errante && { nome: errante, errante: true, grado: L >= 20 ? 2 : L >= 12 ? 1 : 0 }].filter(Boolean);
    const ammesse = NATURA.FATTURE.filter((v) => v.spiriti?.some((x) => x === spirito || x === errante)).map((v) => v.nome);
    const nErranti = L < 6 || senza('Fattura Errante') ? 0 : Math.max(0, (L >= 14 ? 2 : 1) - toltiAlLivello(d, 'Sciamano', 'Fattura Errante', L));
    return {
      L, sm, senza, spirito, errante, conErrante, spiriti, ammesse, nErranti, cd: 10 + Math.floor(L / 2) + m.SAG,
      erranti: Array.from({ length: nErranti }, (_, i) => (ammesse.includes(sm.fattErranti[i]) ? sm.fattErranti[i] : '')),
      nFatture: [2, 4, 8, 10, 12, 16, 18, 20].filter((x) => x <= L).length - sceltePerse(d, 'Sciamano', /^fattur[ae]$/, 2, L) + (livelloClasse(d, 'Fattucchiere') ? 0 : quanteVolte(d, 'Fattura Extra')),
      animale: !senza('Animale Spirituale'),
    };
  }
  // Fattura dello sciamano attiva: scelta (e ammessa dal suo spirito) o presa per oggi come fattura errante
  const fattureSciamano = (d) => {
    if (!livelloClasse(d, 'Sciamano')) return [];
    const a = sciamanoDi(d);
    return [...a.sm.fatture.map(divDote).filter(([nome]) => { const v = NATURA.FATTURE.find((x) => x.nome === nome); return v && (!v.spiriti || v.spiriti.includes(a.spirito)); }), ...a.erranti.filter(Boolean).map((x) => [x, ''])];
  };
  const haFatturaSc = (d, nome) => fattureSciamano(d).some(([x]) => x === nome);
  const haSpirito = (d, nome, grado = 0) => livelloClasse(d, 'Sciamano') > 0 && sciamanoDi(d).spiriti.some((x) => x.nome === nome && x.grado >= grado);
  const barrieraAria = (L) => 4 + 2 * Math.max(0, Math.floor((L - 3) / 4));

  function talentiNatura(d) {
    const out = [];
    const metti = (nome, fonte) => out.push({ nome, fonte });
    if (dominioDruido(d) === 'Lupo') metti('Sbilanciare Migliorato', 'Dominio del Lupo');
    if (livelloClasse(d, 'Scaldo') && !senzaPrivilegio(d, 'Scaldo', 'Scrivere Pergamene')) metti('Scrivere Pergamene', 'Scaldo');
    const L = livelloClasse(d, 'Sciamano');
    for (const [nome, q] of fattureSciamano(d)) {
      if (nome === 'Danza della Cenere') { if (L >= 5) metti('Passo Leggero', nome); if (L >= 10) metti('Passo Acrobatico', nome); }
      if (nome === 'Piede Tonante') { if (L >= 7) metti('Oltrepassare Migliorato', nome); if (L >= 11) metti('Oltrepassare Superiore', nome); }
      if (nome === 'Stabilità della Pietra') { if (L >= 5) metti('Sbilanciare Migliorato', nome); if (L >= 10) metti('Sbilanciare Superiore', nome); }
      if (nome === 'Maestro della Battaglia' && q) { if (L >= 8) metti(`Arma Specializzata (${q})`, nome); if (L >= 16) metti(`Arma Focalizzata Superiore (${q})`, nome); }
    }
    return out;
  }
  function effettiNatura(d) {
    const out = [];
    const metti = (fonte, ...lista) => { for (const [b, v, t] of lista) if (v) out.push({ ...E(b, v, t), fonte }); };
    if (livelloClasse(d, 'Druido')) {
      if (druidoDi(d).natura) metti('Senso della Natura (Druido)', ['abil:Conoscenze (natura)', 2], ['abil:Sopravvivenza', 2]);
      const v = formaDruido(d);
      if (v) out.push(...effettiForma(d, v.taglia, v.f, `Forma Selvatica: ${v.nome}`));
    }
    if (livelloClasse(d, 'Scaldo')) {
      const a = scaldoDi(d);
      if (a.conoscenze) metti('Conoscenze Bardiche (Scaldo)', ...CONOSCENZE.map((k) => ['abil:' + k, a.conoscenze]));
      if (a.attiva) metti('Ira Ispirata (Scaldo)', ['FOR', a.forCos, 'morale'], ['COS', a.forCos, 'morale'], ['volonta', a.vol, 'morale'], ...(livelloClasse(d, 'Barbaro') && d.barbaro?.ira ? [] : [['ca', a.ca]]));
    }
    const L = livelloClasse(d, 'Sciamano');
    if (L) {
      const a = sciamanoDi(d);
      if (haSpirito(d, 'Battaglia') && a.sm.battaglia) { const v = 1 + (L >= 8 ? 1 : 0) + (L >= 16 ? 1 : 0); metti('Spirito della Battaglia (Sciamano)', ['colpire', v, 'morale'], ['danni', v, 'morale']); }
      const mam = a.spiriti.find((x) => x.nome === 'Mammut' && x.grado >= 1);
      if (mam) metti('Forza della Bestia (Sciamano)', ['FOR', mam.errante ? (L >= 18 ? 4 : 2) : L >= 20 ? 6 : L >= 14 ? 4 : 2, 'potenziamento']);
      if (haSpirito(d, 'Sapere', 2)) metti('Perfetta Conoscenza (Sciamano)', ...[...CONOSCENZE, 'Linguistica', 'Sapienza Magica'].map((k) => ['abil:' + k, 10, 'competenza']));
      if (haSpirito(d, 'Vita', 1)) metti('Tocco del Guaritore (Sciamano)', ['abil:Guarire', 4]);
      if (a.sm.barriera && haFatturaSc(d, "Barriera d'Aria")) metti("Barriera d'Aria (Sciamano)", ['ca', barrieraAria(L), 'armatura']);
    }
    return out;
  }
  function condNatura(d) {
    const out = [];
    const metti = (id, testo, valore, ts, tratto, tipo = 'senza tipo') => out.push({ id, testo, valore, tipo, ts, tratto });
    if (livelloClasse(d, 'Druido') && druidoDi(d).richiamo) metti('dru-richiamo', 'contro capacità magiche dei folletti ed effetti sui vegetali', 4, 'tutti', 'Resistenza al Richiamo della Natura (druido)');
    if (livelloClasse(d, 'Scaldo') && scaldoDi(d).avvezzo) metti('sca-avvezzo', 'contro esibizioni bardiche, effetti sonori o di linguaggio', 4, 'tutti', 'Avvezzo (scaldo)');
    if (livelloClasse(d, 'Sciamano') >= 8 && haFatturaSc(d, 'Essere Letale')) metti('sci-letale', 'contro effetti di morte e risucchio di energia', 4, 'tutti', 'Essere Letale (sciamano)');
    return out;
  }
  // Resistenze all'energia: forma di elementale del fuoco, spiriti dello sciamano (30 con la manifestazione del 20°)
  function resistenzeNatura(d) {
    const out = [];
    const v = formaDruido(d);
    if (v?.cat === 'Elementale del Fuoco') out.push({ id: 'auto-druido-fuoco', nome: `Forma: ${v.nome}`, tipo: 'fuoco', valore: 20, auto: true });
    const L = livelloClasse(d, 'Sciamano');
    if (L) {
      const tutti = { Fiamma: 'fuoco', Vento: 'elettricita', Pietra: 'acido', Onde: 'freddo' };
      for (const x of sciamanoDi(d).spiriti) {
        const valore = L >= 20 && !x.errante && tutti[x.nome] ? 30 : x.grado >= 1 && (x.nome === 'Fiamma' || x.nome === 'Vento') ? 10 : 0;
        if (valore) out.push({ id: `auto-sciamano-${x.nome}`, nome: `Spirito: ${x.nome} (Sciamano)`, tipo: tutti[x.nome], valore, auto: true });
      }
    }
    return out;
  }
  const velocitaNatura = (d) => (haFatturaSc(d, 'Danza della Cenere') ? 3 : 0);

  function sezioneDruido(p, d, c) {
    const id = p.id;
    const a = druidoDi(d);
    const { L, dr, Lf } = a;
    const compagno = d.compagni.some((x) => x.tipo === 'compagno');
    const altri = [[2, 'Andatura nel Bosco', 'nel sottobosco naturale si muove a velocità piena e senza danni'], [3, 'Passo Senza Tracce', 'non lascia tracce negli ambienti naturali'], [9, 'Immunità ai Veleni', 'immune a tutti i veleni'],
      [13, 'Mille Volti', 'Alterare Se Stesso a volontà, nella forma naturale'], [15, 'Corpo Senza Tempo', 'nessuna penalità per l’età']].filter(([l, nome]) => L >= l && !a.senza(nome));
    const libere = Lf >= 4 ? [...formeDruido().values()].filter(a.puo) : [];
    const gruppi = [...new Set(Object.keys(NATURA.FORME).flatMap((cat) => Object.keys(NATURA.FORME[cat]).map((t) => `${cat}|${t}`)))].map((k) => {
      const [cat, t] = k.split('|');
      const voci = libere.filter((v) => v.cat === cat && v.taglia === t).sort((x, y) => x.nome.localeCompare(y.nome, 'it'));
      return voci.length ? `<optgroup label="${esc(cat)} · ${t.toLowerCase()}">${voci.map((v) => `<option value="${esc(v.nome)}">${esc(v.nome)}</option>`).join('')}</optgroup>` : '';
    }).join('');
    const v = a.forma;
    const max = v?.taglia === 'Minuta' || v?.taglia === 'Enorme' || Lf >= 8 ? '27 m' : Lf >= 6 ? '18 m' : '9 m';
    const usi = a.usi === Infinity ? `<b>a volontà</b>` : contatore(id, 'druido|formaUsati', a.usi, n(dr.formaUsati));
    return `<div class="fede-righe">
        ${d.armature.some((x) => x.indossata && diMetallo(x)) ? riga('Armatura', `${spunta(id, 'druido|nonMetallo', dr.nonMetallo, 'quello che indossa non è di metallo')} ${a.vietata ? '<span class="oltre">con armature o scudi di metallo non lancia incantesimi da druido né usa le capacità magiche, anche nelle 24 ore dopo</span>' : ''}`) : ''}
        ${a.senza('Legame con la Natura') ? '' : riga('Legame con la Natura', a.dominio ? `<b>Dominio: ${esc(a.dominio)}</b> ${nota(`si cambia nella sezione della fede; uno slot di dominio per livello${compagno ? ' · <span class="pf-avviso">c’è anche un compagno animale: di norma si sceglie uno dei due</span>' : ''}${NATURA.DOMINI_FAMIGLIO.includes(a.dominio) ? ' · dà anche un famiglio (aggiungilo nei Compagni)' : ''}`)}`
          : nota(compagno ? 'compagno animale: il livello si calcola da solo nei Compagni' : 'scegli un dominio nella sezione della fede, oppure aggiungi un compagno animale nei Compagni'))}
        ${a.empatia !== null ? riga('Empatia Selvatica', `<b>${segno(a.empatia + c.m.CAR)}</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="empatia" title="Tira l'empatia selvatica">🎲</button> ${nota('per migliorare l’atteggiamento di un animale; −4 con le bestie magiche')}`) : ''}
        ${a.natura ? riga('Senso della Natura', `<b>+2</b> ${nota('a Conoscenze (natura) e Sopravvivenza, già nelle Abilità')}`) : ''}
        ${a.senza('Lancio Spontaneo', 'Incantesimi Spontanei') ? '' : riga('Lancio spontaneo', nota('può perdere un incantesimo preparato (non di dominio) per un Evoca Alleato Naturale di livello pari o più basso'))}
        ${a.richiamo ? riga('Resistenza al Richiamo della Natura', `<b>+4</b> ${nota('ai TS contro la magia dei folletti e gli effetti sui vegetali (nei Tiri salvezza, situazionale)')}`) : ''}
        ${altri.map(([, nome, t]) => riga(nome, nota(esc(t)))).join('')}
        ${Lf >= 4 ? riga('Forma Selvatica', `${usi} ${nota(`al giorno, azione standard, ${Lf} ore`)} <label>${nota('livello per la forma')} <input type="number" min="0" max="20" data-pf1="druido|livForma" data-id="${id}" value="${esc(dr.livForma ?? '')}" placeholder="${Lf}" data-ridisegna-pf1 style="width:4em" title="Solo se un archetipo lo cambia (per esempio −2)"></label>`) : ''}
        ${v ? riga('Forma attuale', `<b>${esc(v.nome)}</b> ${nota(`${esc(v.taglia.toLowerCase())} · ${[['FOR', v.f.FOR], ['DES', v.f.DES], ['COS', v.f.COS]].filter(([, x]) => x).map(([k, x]) => `${segno(x)} ${k}`).join(', ')}, +${v.f.nat} armatura naturale e taglia: <b>già nella scheda</b>`)} ${pfAzione(id, 'pf1-druido-torna', '🐺 Torna normale', true)}`) : ''}
        ${v ? riga('Attacchi in forma', attacchiDruido(d, c).map((x, i) => `<b>${x.quanti > 1 ? `${x.quanti} ` : ''}${esc(x.nome)}</b> ${segno(x.colpo)} <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="formad:${i}|colpo" title="Tira per colpire">🎲</button> ${x.danni} <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="formad:${i}|danni" title="Tira i danni">🎲</button>${x.extra ? ` ${nota(`più ${esc(x.extra)}`)}` : ''}`).join(' · ') || nota('vedi il bestiario')) : ''}
        ${v ? riga('Movimento e sensi', nota(`${NATURA.SENSI[v.cat] || `${esc(v.velocita)} (volare, nuotare e scalare al massimo ${max})`}${v.cat.startsWith('Elementale') && /Grande|Enorme/.test(v.taglia) ? ` · immune a critici, furtivi e sanguinamento${v.taglia === 'Enorme' ? ', RD 5/—' : ''}` : ''} · armatura e scudo si fondono e non contano, salvo la proprietà Selvatica scritta nel nome · ${haTalento(d, 'Incantesimi Naturali') ? 'lancia incantesimi anche così (Incantesimi Naturali)' : 'per lanciare incantesimi in questa forma serve il talento Incantesimi Naturali'}`)) : ''}
      </div>
      ${Lf >= 4 && !a.vietata && gruppi ? `<div class="pf-riga" style="flex-wrap:wrap"><select id="pf1-druido-forma-${id}" style="max-width:100%;min-width:0"><option value="">— scegli una forma —</option>${gruppi}</select>
        ${pfAzione(id, 'pf1-druido-forma', '🐾 Trasformati', false)}</div>` : ''}`;
  }

  function sezioneScaldo(p, d, c) {
    const id = p.id;
    const a = scaldoDi(d, c.m);
    const { L, sc } = a;
    const intr = (tipo) => { const k = Object.keys(c.abil).find((x) => norm(x) === norm(`Intrattenere (${tipo})`)); return c.abil[k || 'Intrattenere']; };
    const versatili = Array.from({ length: a.nVersatile }, (_, i) => {
      const t = sc.versatile[i] || '';
      const v = t ? intr(t) : null;
      const meglio = t && v !== undefined ? VERSATILE[t].map((x) => (v > n(c.abil[x]) ? `<b>${esc(x)} ${segno(v)}</b> (invece di ${segno(n(c.abil[x]))})` : `${esc(x)} ${segno(n(c.abil[x]))} (conviene il suo)`)).join(', ') : '';
      return `<select data-pf1="scaldo|versatile|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— tipo di Intrattenere (${i ? 2 + 5 * i : 2}°) —</option>${opz(Object.keys(VERSATILE).map((x) => [x, `${x}: ${VERSATILE[x].join(', ')}`]), t)}</select> ${meglio}`;
    }).join('<br>');
    const migl = L >= 8 && !a.senza('Schivare Prodigioso Migliorato');
    const canti = NATURA.CANTI.filter(([nome]) => !a.senza(nome));
    return `<div class="fede-righe">
        ${riga('Canto Furioso', `${contatore(id, 'scaldo|roundUsati', a.round, n(sc.roundUsati))} ${a.canto ? pfAzione(id, 'pf1-scaldo-ira', sc.ira ? '🎵 In Ira Ispirata — termina' : '🎵 Inizia l’Ira Ispirata', sc.ira) : ''}
          ${nota(`round al giorno, si inizia con un’azione ${a.azione} e si mantiene gratis · togli 1 round a ogni turno${a.canto ? ` · ${sc.ira ? '<b>già nella scheda</b>' : 'entra nella scheda quando la inizi'}: +${a.forCos} FOR e COS, +${a.vol} Volontà (morale)${a.ca ? ', −1 CA' : ''}; alla fine non è affaticato` : ''}`)}`)}
        ${a.conoscenze ? riga('Conoscenze Bardiche', `<b>+${a.conoscenze}</b> ${nota('a tutte le Conoscenze, già nelle Abilità; si possono tirare anche senza gradi')}`) : ''}
        ${a.nVersatile ? riga('Esecuzione Versatile', `${versatili} ${nota('usa il bonus di Intrattenere al posto di quello dell’abilità')}`) : ''}
        ${a.avvezzo ? riga('Avvezzo', `<b>+4</b> ${nota('ai TS contro esibizioni bardiche ed effetti sonori o di linguaggio (nei Tiri salvezza, situazionale)')}`) : ''}
        ${L >= 4 && !a.senza('Schivare Prodigioso') ? riga(`Schivare Prodigioso${migl ? ' Migliorato' : ''}`, nota(`mai impreparato e tiene la DES alla CA contro attaccanti invisibili${migl ? `; non può essere attaccato ai fianchi (salvo chi ha attacco furtivo e almeno ${L + 4} livelli)` : ''}`)) : ''}
        ${a.intendimento ? riga('Intendimento Incantato', `${contatore(id, 'scaldo|intendimentoUsati', a.intendimento, n(sc.intendimentoUsati))} ${nota('al giorno: lancia un incantesimo da bardo, chierico o mago con uno slot da scaldo dello stesso livello, almeno 1 round completo')}`) : ''}
        ${a.sapere ? riga('Maestro del Sapere', `${contatore(id, 'scaldo|sapereUsati', a.sapere, n(sc.sapereUsati))} ${nota('al giorno prende 20 a una Conoscenza con azione standard · prende sempre 10 a quelle in cui ha gradi')}`) : ''}
        ${a.rd ? riga('Riduzione del Danno', `<b>${a.rd}/—</b> ${nota('anche agli alleati nella sua Ira Ispirata')}`) : ''}
        ${riga('Lancio in armatura', a.fallimento ? `<b class="oltre">${a.fallimento}%</b> ${nota('di fallimento con l’armatura pesante')}` : nota('nessun fallimento per gli incantesimi da scaldo con armature leggere, medie e scudi'))}
      </div>
      <h4>Canti</h4><ul class="pf-poteri">${canti.map(([nome, liv, f]) => `<li class="${liv <= L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}°)</small> — ${liv <= L ? esc(f(a)) : 'non ancora'}</li>`).join('')}</ul>
      ${a.nPoteri || sc.poteri.length ? bloccoScelte(p, d, 'scaldo', 'Poteri d’ira', a.nPoteri, `uno al 3° e ogni 3 livelli; valgono anche per gli alleati nel canto, con il suo livello${livelloClasse(d, 'Barbaro') ? '; Potere d’Ira Extra è contato nel barbaro' : ''}`, L, a.cd, c.m) : ''}`;
  }

  function sezioneSciamano(p, d, c) {
    const id = p.id;
    const a = sciamanoDi(d, c.m);
    const { L, sm, cd } = a;
    const inc = incSciamano(d);
    const nomi = Object.keys(NATURA.SPIRITI);
    const capacita = (x) => {
      const s = NATURA.SPIRITI[x.nome];
      return `<h4>Spirito${x.errante ? ' errante' : ''}: ${esc(x.nome)} <button class="btn-mini" data-azione="pf1-info-scelta" data-k="spirito" data-nome="${esc(x.nome)}" title="Testo dello spirito dal wiki">i</button></h4>
        <ul class="pf-poteri">${s.cap.map(([nome, usi, f], i) => {
    const l = (x.errante ? [4, 12, 20] : [1, 8, 16])[i];
    if (i > x.grado) return `<li class="non-ancora"><b>${esc(nome)}</b> <small class="muto">(${l}°)</small> — non ancora</li>`;
    const tot = usi ? Math.max(0, usi(L, c.m)) : 0;
    return `<li><b>${esc(nome)}</b> ${usi ? `${contatore(id, `sciamano|u_${x.nome}_${i}`, tot, n(sm[`u_${x.nome}_${i}`]))} al giorno` : ''} — ${f(L, cd, c.m)}${x.nome === 'Battaglia' && i === 0 ? ` ${spunta(id, 'sciamano|battaglia', sm.battaglia, 'attivo su di sé')}` : ''}</li>`;
  }).join('')}${x.errante ? '' : `<li class="${L >= 20 ? '' : 'non-ancora'}"><b>Manifestazione</b> <small class="muto">(20°)</small> — ${L >= 20 ? esc(s.man) : 'non ancora'}</li>`}</ul>`;
    };
    // Magia dello Spirito: uno slot per livello di incantesimi, spontaneo, dagli incantesimi dei suoi spiriti
    const listaSp = window.PF1_SPIRITI || {};
    const livelli = Array.from({ length: 9 }, (_, i) => i + 1).filter((l) => TABELLE.alGiorno('Sciamano', L, l) !== '');
    const magia = a.senza('Magia dello Spirito') || !a.spiriti.length ? '' : `<h4>Magia dello Spirito ${nota('uno slot per livello, senza prepararlo')}</h4><ul class="pf-poteri">${livelli.map((l) => {
      const voci = a.spiriti.flatMap((x) => (listaSp[x.nome] || []).filter(([y]) => y === l).map(([, nome]) => nome));
      return `<li>${l}° <span class="pf-pallini">${pallini(1, n(sm[`mag_${l}`]), `data-azione="pf1-sciamano-magia" data-id="${id}" data-l="${l}"`)}</span> ${[...new Set(voci)].map((x) => `${esc(x)}${incantesimoDi(x) ? ` <button class="btn-mini" data-azione="pf1-info-inc" data-nome="${esc(incantesimoDi(x).nome)}" title="Descrizione dal wiki">i</button>` : ''}`).join(' · ')}</li>`;
    }).join('')}</ul>`;
    const barriera = haFatturaSc(d, "Barriera d'Aria");
    const testoF = (nome) => { const v = NATURA.FATTURE.find((x) => x.nome === nome); return v ? v.eff(L, cd, c.m) : ''; };
    return `<div class="fede-righe">
        ${riga('Spirito', `<select data-pf1="${inc ? `incantatori#${inc.id}|spirito` : 'sciamano|spirito'}" data-id="${id}" data-ridisegna-pf1><option value="">— scegli al 1° livello —</option>${opz(nomi.map((x) => [x, x]), a.spirito)}</select>
          ${a.spirito && a.animale ? nota(`animale spirituale: ${esc(NATURA.SPIRITI[a.spirito].animale)}`) : ''}`)}
        ${a.conErrante ? riga('Spirito errante', `<select data-pf1="sciamano|errante" data-id="${id}" data-ridisegna-pf1><option value="">— scegli per oggi —</option>${opz(nomi.filter((x) => x !== a.spirito).map((x) => [x, x]), a.errante)}</select> ${nota('si sceglie ogni giorno quando prepara gli incantesimi')}`) : ''}
        ${a.animale ? riga('Animale spirituale', nota(`un famiglio con il livello da sciamano come livello da mago${d.compagni.some((x) => x.tipo === 'famiglio') ? '' : ' — aggiungilo nei Compagni'}; se muore non prepara incantesimi finché non lo sostituisce${L >= 3 ? '; trasmette incantesimi e fatture a contatto' : ''}`)) : ''}
        ${a.nErranti ? riga(`Fattur${a.nErranti > 1 ? 'e erranti' : 'a errante'}`, a.erranti.map((x, i) => `<select data-pf1="sciamano|fattErranti|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— scegli per oggi —</option>${opz(a.ammesse.filter((y) => y === x || !a.erranti.includes(y)).map((y) => [y, y]), x)}</select> ${x ? esc(testoF(x)) : ''}`).join('<br>')) : ''}
        ${barriera ? riga('Barriera d’Aria', `${spunta(id, 'sciamano|barriera', sm.barriera, `attiva: <b>+${barrieraAria(L)}</b> di armatura alla CA`)} ${nota('non si somma all’armatura indossata: vale la più alta')}`) : ''}
      </div>
      ${L >= 2 ? bloccoScelte(p, d, 'sciamano', 'Fatture', a.nFatture, `al 2°, 4°, 8°, 10°, 12°, 16°, 18° e 20° · CD ${cd}, azione standard, entro 9 m`, L, cd, c.m) : ''}
      ${a.spiriti.map(capacita).join('')}
      ${magia}`;
  }

  function sezioneAttaccabrighe(p, d, c) {
    const id = p.id;
    const a = attaccabrigheDi(d, c.m);
    const L = a.L;
    const haSenzArmi = d.armi.some(eSenzArmi);
    const vociManovre = Array.from({ length: a.nManovre }, (_, i) => `<select data-pf1="attaccabrighe|manovre|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— manovra (${[3, 7, 11, 15, 19][i]}°) —</option>${opz(MANOVRE_ATT.map((x) => [x, x]), a.ab.manovre[i] || '')}</select>${a.ab.manovre[i] ? ` <b>+${a.nManovre - i}</b>` : ''}`).join(' ');
    const flessivi = [[6, 'due talenti insieme (uno con azione veloce, due con azione di movimento)'], [10, 'tre talenti (uno gratuita, due veloce, tre movimento)'], [12, 'uno come azione immediata, tre come azione veloce'], [20, 'tutti quelli che vuole come azione veloce']].filter(([l]) => L >= l).map(([, t]) => t);
    return `<div class="fede-righe">
        <div><span class="muto">Colpo senz’armi</span> <b>${a.dado}</b> <small class="muto">(taglia ${a.taglia.toLowerCase()}) · Colpo Senz’Armi Migliorato bonus · pieno bonus di FOR ai danni · letale o non letale senza penalità, anche in lotta · anche con le mani occupate · conta come arma manufatta e naturale per incantesimi ed effetti${a.colpo ? ` · supera la RD come ${a.colpo}` : ''}${L >= 12 && !a.ab.allineamento ? ' (scegli l’allineamento qui sotto)' : ''}</small>
          ${haSenzArmi ? '<small class="muto">— già negli Attacchi</small>' : `<button class="btn-piccolo" data-azione="pf1-att-senzarmi" data-id="${id}">+ Aggiungi agli attacchi</button>`}</div>
        ${L >= 12 ? `<div><span class="muto">Allineamento dei colpi</span> <select data-pf1="attaccabrighe|allineamento" data-id="${id}" data-ridisegna-pf1><option value="">—</option>${opz(['buono', 'caotico', 'legale', 'malvagio'].map((x) => [x, x]), a.ab.allineamento || '')}</select> <small class="muto">non opposto al proprio allineamento</small></div>` : ''}
        ${a.dadoRavv ? `<div><span class="muto">Armi da combattimento ravvicinato</span> <b>${a.dadoRavv}</b> <small class="muto">invece del dado dell’arma se più alto (pugnale da mischia, cestus, tirapugni…); già negli Attacchi. Si può dichiarare il dado normale prima del tiro</small></div>` : ''}
        ${a.raffica ? `<div><span class="muto">Raffica dell’attaccabrighe</span> <label class="pf-chk"><input type="checkbox" data-pf1="attaccabrighe|raffica" data-id="${id}" ${a.ab.raffica ? 'checked' : ''} data-ridisegna-pf1> attacco completo con la raffica</label>
          <small class="muto">−2 a tutti gli attacchi, +${a.extraRaffica} attacc${a.extraRaffica > 1 ? 'hi' : 'o'} (come Combattere con Due Armi${L >= 15 ? ', Migliorato e Superiore' : L >= 8 ? ' e Migliorato' : ''}) con colpi senz’armi, armi da combattimento ravvicinato o da monaco; pieno bonus di FOR; si può sostituire un colpo con disarmare, sbilanciare o spezzare; niente armi naturali.${a.ab.raffica ? ' <b>Già nella sequenza degli Attacchi.</b>' : ''}</small></div>` : ''}
        <div><span class="muto">Flessibilità marziale</span> <span class="pf-pallini">${pallini(a.fless, Math.min(a.fless, n(a.ab.flessUsati)), `data-azione="pf1-att-fless" data-id="${id}"`)}</span>
          <small class="muto">${a.fless} al giorno · azione di movimento: un talento di combattimento che non ha, per 1 minuto (prerequisiti rispettati)${flessivi.length ? '; ' + flessivi.join('; ') : ''}; ogni talento conta un uso</small></div>
        ${a.ko ? `<div><span class="muto">Knockout</span> <span class="pf-pallini">${pallini(a.ko, Math.min(a.ko, n(a.ab.koUsati)), `data-azione="pf1-att-ko" data-id="${id}"`)}</span>
          <small class="muto">${a.ko} al giorno · da dichiarare prima del tiro: se colpisce e fa danni, Tempra <b>CD ${a.koCD}</b> o privo di sensi per 1d6 round (nuovo TS ogni round con azione di round completo); immuni i nemici immuni a critici o danni non letali</small></div>` : ''}
        ${a.ca || L >= 4 ? `<div><span class="muto">Bonus alla CA</span> <b>+${a.ca}</b> <small class="muto">${a.pesante ? 'perso: indossa un’armatura media o pesante' : 'schivare alla CA (anche di contatto) e alla DMC, già nella scheda'}; si perde anche con carico medio o pesante, immobilizzato o indifeso</small></div>` : ''}
        ${a.nManovre ? `<div><span class="muto">Addestramento alle manovre</span> ${vociManovre} <small class="muto">bonus alle prove di manovra e alla DMC contro quella manovra (non già nella BMC/DMC generale)</small></div>` : ''}
        ${a.talentiBonus ? `<div><span class="muto">Talenti bonus di combattimento</span> <b>${a.talentiBonus}</b> <small class="muto">al 2° e ogni 3 livelli, tra quelli che migliorano attacchi in mischia o difese; dal 5° ogni 3 livelli se ne può cambiare uno. Aggiungili tra i talenti</small></div>` : ''}
        ${L >= 16 ? `<div><span class="muto">Colpo terrificante</span> <small class="muto">${L >= 20 ? 'al posto di un attacco, contro creature di qualsiasi taglia; con un 20 naturale può confermare un critico (danni doppi)' : 'azione standard, contro creature corporee della sua taglia o più piccole'}: prova di manovra; se riesce fa i danni del colpo e scaglia il nemico 3 m, prono (1d6 a entrambi se urta un ostacolo)</small></div>` : ''}
        <div><span class="muto">Addestramento marziale</span> <small class="muto">i livelli da attaccabrighe contano come livelli da guerriero e da monaco per i talenti (es. Arma Specializzata, già nei prerequisiti) e gli oggetti come la Tunica del Monaco; Astuzia: INT conta almeno 13 per i prerequisiti dei talenti di combattimento (già nei prerequisiti)</small></div>
      </div>`;
  }
  function sezionePistolero(p, d, c) {
    const id = p.id;
    const pi = pistoleroDi(d, c.m);
    const armiFuoco = EQUIP.armi.filter((v) => v[1] === 'Armi da Fuoco').map((v) => v[0]);
    const gesta = GESTA.map(([nome, liv, costo, eff]) => `<li class="${liv <= pi.L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}° · grinta: ${esc(costo)})</small> — ${esc(eff)}</li>`).join('');
    const sceltaArmi = Array.from({ length: pi.nArmi }, (_, i) => `<select data-pf1="pistolero|armi|${i}" data-id="${id}" data-ridisegna-pf1><option value="">— tipo di arma da fuoco —</option>${opz(armiFuoco.map((x) => [x, x]), pi.ps.armi[i] || '')}</select>`).join(' ');
    return `<div class="fede-righe">
        <div><span class="muto">Grinta</span> <b>${pi.grinta}</b> / ${pi.max}
          <button class="btn-mini" data-azione="pf1-grinta" data-id="${id}" data-d="-1" title="Spendi 1 punto">−1</button><button class="btn-mini" data-azione="pf1-grinta" data-id="${id}" data-d="1" title="Riguadagna 1 punto (critico o colpo mortale con un'arma da fuoco)">+1</button>
          <label class="muto" title="Punti in più da talenti (es. Grinta Extra +2) o oggetti">extra ${aiutanti(p, c).num("pistolero|extra", pi.ps.extra ?? "", "class=\"pf-corto\" min=\"0\" data-ridisegna-pf1")}</label>
          <small class="muto">ogni giorno torna a SAG (minimo 1); si riguadagna con un critico confermato o un colpo mortale con un'arma da fuoco</small></div>
        ${pi.L >= 2 ? `<div><span class="muto">Leggiadria</span> ${pi.leggiadriaPersa ? '<span class="oltre">persa con l\'armatura media o pesante</span>' : `<b>+${pi.leggiadria}</b> schivare alla CA <small class="muto">(già nella CA; senza armatura o con armatura leggera)</small>`}</div>` : ''}
        ${pi.L >= 3 ? `<div><span class="muto">Iniziativa del Pistolero</span> ${pi.iniziativa ? '<b>+2</b> <small class="muto">(già nell\'Iniziativa)</small>' : '<span class="muto">serve almeno 1 punto grinta</span>'}</div>` : ''}
        ${pi.nArmi ? `<div><span class="muto">Addestramento nelle Armi da Fuoco</span> ${sceltaArmi}
          <small class="muto">con quei tipi: +DES ai danni (già negli attacchi), inceppamento +2 invece di +4</small></div>` : ''}
        ${pi.nTalenti ? `<div><span class="muto">Talenti bonus</span> ${pi.nTalenti} <small class="muto">(di Combattimento o di Grinta; uno può essere un ardimento)</small></div>` : ''}
        <div><span class="muto">Armiere</span> arma da fuoco iniziale malconcia (Moschetto, Pistola o Trombone) e il talento Armaiolo</div>
        ${pi.L >= 20 ? '<div><span class="muto">Vera Grinta</span> due gesta costano 1 punto grinta in meno</div>' : ''}
      </div>
      <h4>Gesta</h4><ul class="pf-poteri">${gesta}</ul>
      <details><summary class="muto">Ardimenti (al posto di un talento bonus, attivi quando la grinta finisce)</summary>
        <ul class="pf-poteri">${ARDIMENTI.map(([nome, eff]) => `<li><b>${esc(nome)}</b> — ${esc(eff)}</li>`).join('')}</ul></details>`;
  }
  // Padronanza delle Armi dell'Intrepido: moltiplicatore del critico +1
  const critIntrepido = (crit, padronanza) => (padronanza ? String(crit).replace(/[×x](\d+)/, (_, k) => `×${Number(k) + 1}`) : crit);
  // ---- Intrepido: Eleganza, Gesta, Accuratezza, Vita Affascinante, Leggiadria, Addestramento nelle Armi (pagina «Intrepido») ----
  // Gesta: [nome, livello, costo in eleganza, effetto in breve]
  const GESTA_INTREPIDO = [
    ['Eleganza Schivante', 1, '1 (azione immediata)', 'contro un attacco in mischia: si sposta di 1,5 m e ha +CAR schivare alla CA contro quell\'attacco (armatura leggera o nessuna, carico leggero)'],
    ['Parata e Risposta di Opportunità', 1, '1 e un attacco di opportunità', 'tiro per colpire contro quello dell\'attaccante (−2 per taglia in più): se è più alto l\'attacco manca; poi può contrattaccare'],
    ['Temerarietà', 1, '1', '+1d6 a Acrobazia, Artista della Fuga, Cavalcare, Nuotare, Scalare o Volare; con 6 si ritira e si somma (fino a DES volte)'],
    ['Colpo Preciso', 3, 'almeno 1 (1 per raddoppiarlo)', '+livello da intrepido ai danni di precisione (già negli attacchi con le armi adatte); niente arma nell\'altra mano né scudi diversi dal buckler'],
    ['Iniziativa dell\'Intrepido', 3, 'almeno 1', '+2 all\'Iniziativa (già nella scheda); con Estrazione Rapida estrae l\'arma con la prova d\'iniziativa'],
    ['Rialzarsi di Colpo', 3, 'almeno 1 (1 per farlo con azione veloce)', 'si alza da prono con azione di movimento senza attacchi di opportunità'],
    ['Scherma Minacciosa', 3, 'almeno 1', 'dopo un colpo, Demoralizzare con Intimidire come azione veloce'],
    ['Colpo Mirato', 7, '1', 'round completo: ali o torso (barcollante 1 round), braccia (lascia cadere un oggetto), gambe (prono), testa (confuso 1 round)'],
    ['Finta Superiore', 7, 'almeno 1', 'azione standard: manca apposta e il bersaglio perde la DES alla CA fino al suo prossimo turno'],
    ['Grazia dell\'Intrepido', 7, 'almeno 1', 'Acrobazia a velocità piena attraverso aree minacciate senza penalità'],
    ['Elusivo', 11, 'almeno 1', 'Eludere, Schivare Prodigioso e Schivare Prodigioso Migliorato'],
    ['Ferita Sanguinante', 11, '1 (2 per il sanguinamento di caratteristica)', 'sanguinamento pari al mod. DES, o 1 di FOR/DES/COS'],
    ['Lama Sottile', 11, 'almeno 1', 'immune a Disarmare, Rubare e Spezzare contro l\'arma che impugna'],
    ['Affondo Perfetto', 15, 'almeno 1', 'round completo: un attacco contro la CA di contatto che ignora la riduzione del danno'],
    ['Difesa Vertiginosa', 15, '1', 'Combattere sulla Difensiva come azione veloce: +4 schivare, −2 a colpire'],
    ['Prerogativa dell\'Intrepido', 15, 'almeno 1', 'prende 10 ad Acrobazia, Artista della Fuga, Nuotare, Cavalcare, Scalare e Volare anche se distratto'],
    ['Pugnalata Letale', 19, '1', 'dopo un critico confermato: Tempra (CD 10 + ½ livello + DES) o muore'],
    ['Pugnalata Stordente', 19, '2', 'Tempra (CD 10 + ½ livello + DES) o stordito 1 round'],
    ['Truffare la Morte', 19, 'tutta l\'eleganza (minimo 1)', 'a 0 PF o meno resta invece a 1 PF'],
  ];
  // Arma dell'intrepido: da mischia, leggera o a una mano, perforante (tabella del wiki)
  function armaIntrepido(a) {
    if (!a || a.tipo === 'distanza') return false;
    const v = EQUIP.armi.find((x) => norm(x[0]) === norm(tipoArma(a)));
    return !!v && /Leggere|a una Mano/i.test(v[2]) && /\bP\b/.test(String(v[9] || ''));
  }
  function intrepidoDi(d, m) {
    const L = livelloClasse(d, 'Intrepido');
    const it = d.intrepido = d.intrepido || { eleganza: null, vitaUsati: 0, extra: '' };
    const max = Math.max(1, m.CAR) + n(it.extra);
    const eleganza = it.eleganza === null || it.eleganza === undefined || it.eleganza === '' ? max : Math.max(0, n(it.eleganza));
    const pesante = d.armature.some((a) => a.indossata && a.tipo !== 'scudo' && /Medie|Pesanti/.test(categoriaArmatura(a)));
    return {
      L, it, max, eleganza, pesante,
      leggiadria: L >= 3 && !pesante ? Math.min(5, 1 + Math.floor((L - 3) / 4)) : 0,
      vita: L >= 2 ? 3 + Math.floor((L - 2) / 4) : 0,
      iniziativa: L >= 3 && eleganza >= 1 ? 2 : 0,
      armi: L >= 5 ? Math.min(4, 1 + Math.floor((L - 5) / 4)) : 0,
      colpoPreciso: L >= 3 && eleganza >= 1 ? L : 0,
      nTalenti: Math.floor(L / 4),
      cd: 10 + Math.floor(L / 2) + m.DES,
    };
  }
  function sezioneIntrepido(p, d, c) {
    const id = p.id;
    const it = intrepidoDi(d, c.m);
    const L = it.L;
    const gesta = GESTA_INTREPIDO.map(([nome, liv, costo, eff]) => `<li class="${liv <= L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}° · eleganza: ${esc(costo)})</small> — ${esc(eff)}</li>`).join('');
    const adatte = d.armi.filter(armaIntrepido).map((a) => a.nome).filter(Boolean);
    return `<div class="fede-righe">
        <div><span class="muto">Eleganza</span> <b>${it.eleganza}</b> / ${it.max}
          <button class="btn-mini" data-azione="pf1-eleganza" data-id="${id}" data-d="-1" title="Spendi 1 punto">−1</button><button class="btn-mini" data-azione="pf1-eleganza" data-id="${id}" data-d="1" title="Riguadagna 1 punto (critico confermato o colpo mortale con un'arma perforante leggera o a una mano)">+1</button>
          <label class="muto" title="Punti in più da talenti (es. Eleganza Extra) o oggetti">extra ${aiutanti(p, c).num('intrepido|extra', it.it.extra ?? '', 'class="pf-corto" min="0" data-ridisegna-pf1')}</label>
          <small class="muto">ogni giorno torna a CAR (minimo 1); si riguadagna con un critico confermato o un colpo mortale in mischia con un'arma perforante leggera o a una mano (non contro indifesi, ignari o con meno della metà dei suoi DV)${livelloClasse(d, 'Pistolero') ? '; con il Pistolero eleganza e grinta sono una riserva sola' : ''}</small></div>
        <div><span class="muto">Accuratezza dell'Intrepido</span> <small class="muto">Arma Accurata con le armi da mischia perforanti leggere o a una mano (DES a colpire, già negli attacchi: ${adatte.length ? esc(adatte.join(', ')) : 'nessuna arma adatta negli Attacchi'}); conta come avere Arma Accurata; CAR al posto di INT nei prerequisiti dei talenti di combattimento</small></div>
        ${it.vita ? `<div><span class="muto">Vita Affascinante</span> <span class="pf-pallini">${pallini(it.vita, Math.min(it.vita, n(it.it.vitaUsati)), `data-azione="pf1-vita-affascinante" data-id="${id}"`)}</span>
          <small class="muto">${it.vita} al giorno · azione immediata, prima del tiro: +${Math.max(0, c.m.CAR)} (CAR) a un tiro salvezza</small></div>` : ''}
        ${L >= 3 ? `<div><span class="muto">Leggiadria</span> ${it.pesante ? '<span class="oltre">persa con l\'armatura media o pesante</span>' : `<b>+${it.leggiadria}</b> schivare alla CA <small class="muto">(già nella CA; armatura leggera o nessuna; si perde con la DES alla CA)</small>`}</div>` : ''}
        ${L >= 3 ? `<div><span class="muto">Iniziativa dell'Intrepido</span> ${it.iniziativa ? '<b>+2</b> <small class="muto">(già nell\'Iniziativa)</small>' : '<span class="muto">serve almeno 1 punto eleganza</span>'}</div>
          <div><span class="muto">Colpo Preciso</span> ${it.colpoPreciso ? `<b>+${it.colpoPreciso}</b> <small class="muto">danni di precisione con le armi adatte (già negli attacchi; non si moltiplica nel critico, niente contro gli immuni agli attacchi furtivi); 1 eleganza per raddoppiarlo nel prossimo attacco</small>` : '<span class="muto">serve almeno 1 punto eleganza</span>'}</div>` : ''}
        ${it.armi ? `<div><span class="muto">Addestramento nelle Armi dell'Intrepido</span> <b>+${it.armi}</b> <small class="muto">a colpire e ai danni con le armi adatte, con Critico Migliorato (già negli attacchi)${L >= 20 ? '; Padronanza: conferma automatica dei critici e moltiplicatore +1' : ''}</small></div>` : ''}
        ${it.nTalenti ? `<div><span class="muto">Talenti bonus</span> ${it.nTalenti} <small class="muto">(di combattimento, uno può essere un ardimento; i livelli da intrepido contano come livelli da guerriero, già nei prerequisiti)</small></div>` : ''}
        <div><span class="muto">Competenze</span> <small class="muto">armi semplici e da guerra, armature leggere, buckler</small></div>
      </div>
      <h4>Gesta <small class="muto">CD ${it.cd}</small></h4><ul class="pf-poteri">${gesta}</ul>
      <details><summary class="muto">Ardimenti (al posto di un talento bonus, attivi quando l'eleganza finisce)</summary>
        <ul class="pf-poteri">${ARDIMENTI.map(([nome, eff]) => `<li><b>${esc(nome)}</b> — ${esc(nome === 'In Cerca di Sangue' ? 'intervallo di critico +1 con le armi da mischia perforanti leggere o a una mano' : eff)}</li>`).join('')}</ul></details>`;
  }
  // ---- Convocatore: Evoca Mostri, Legame Vitale, Scudo Alleato e gli altri privilegi (pagina «Convocatore») ----
  const PRIVILEGI_CONVOCATORE = [
    [1, 'Legame Vitale', 'quando l\'eidolon verrebbe rimandato, il convocatore può sacrificare PF per evitargli i danni; oltre 30 m l\'eidolon perde metà dei PF, oltre 300 m tre quarti, oltre 3 km torna sul suo piano'],
    [2, 'Sensi del Legame', 'azione standard: condivide i sensi dell\'eidolon (round al giorno pari al livello)'],
    [4, 'Scudo Alleato', 'entro la portata dell\'eidolon: +2 di scudo alla CA e +2 di circostanza ai TS (non se l\'eidolon è in lotta, indifeso, paralizzato, stordito o privo di sensi)'],
    [6, 'Richiamo del Creatore', 'azione standard: porta l\'eidolon accanto a sé (come porta dimensionale)'],
    [8, 'Trasposizione', 'con il Richiamo del Creatore può scambiarsi di posto con l\'eidolon'],
    [10, 'Aspetto', 'prende per sé fino a 2 punti evoluzione dell\'eidolon (non aumenti di caratteristica)'],
    [12, 'Scudo Alleato Superiore', 'lo Scudo Alleato vale per gli alleati entro la portata dell\'eidolon; per il convocatore diventa +4'],
    [14, 'Per la Vita', 'i danni che lo porterebbero sotto 0 PF passano all\'eidolon finché questo ha PF'],
    [16, 'Fondere Forme', 'round completo: si fonde con l\'eidolon, protetto, e lo guida (round al giorno pari al livello)'],
    [18, 'Aspetto Superiore', 'come Aspetto, fino a 6 punti; l\'eidolon ne perde 1 ogni 2 dati'],
    [20, 'Doppio Eidolon', 'azione standard: assume la forma dell\'eidolon con evoluzioni e caratteristiche fisiche (minuti al giorno pari al livello)'],
  ];
  function convocatoreDi(d, m) {
    const L = livelloClasse(d, 'Convocatore');
    const cv = d.convocatore = d.convocatore || { evocaUsati: 0, richiamoUsati: 0, scudo: false };
    return {
      L, cv, evoca: Math.max(0, 3 + m.CAR), evocaLiv: Math.min(9, Math.ceil(L / 2)),
      richiamo: L >= 6 ? 1 + Math.floor((L - 6) / 4) : 0,
      scudo: L >= 4 && cv.scudo ? (L >= 12 ? 4 : 2) + bonusEidolon(d).scudo : 0,
    };
  }
  function sezioneConvocatore(p, d, c) {
    const id = p.id;
    const cv = convocatoreDi(d, c.m);
    const L = cv.L;
    const romano = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][cv.evocaLiv - 1];
    return `<div class="fede-righe">
        <div><span class="muto">Evoca Mostri ${romano}</span> <span class="pf-pallini">${pallini(cv.evoca, Math.min(cv.evoca, n(cv.cv.evocaUsati)), `data-azione="pf1-evoca-usi" data-id="${id}"`)}</span>
          <small class="muto">${cv.evoca} al giorno (3 + CAR) · azione standard, dura 1 minuto per livello; solo quando l'eidolon non è evocato; uno alla volta${L >= 19 ? '; anche come Portale' : ''}</small></div>
        ${cv.richiamo ? `<div><span class="muto">Richiamo del Creatore</span> <span class="pf-pallini">${pallini(cv.richiamo, Math.min(cv.richiamo, n(cv.cv.richiamoUsati)), `data-azione="pf1-richiamo-usi" data-id="${id}"`)}</span> <small class="muto">${cv.richiamo} al giorno</small></div>` : ''}
        ${L >= 4 ? `<div><span class="muto">Scudo Alleato</span> <label class="pf-chk"><input type="checkbox" data-pf1="convocatore|scudo" data-id="${id}" ${cv.cv.scudo ? 'checked' : ''} data-ridisegna-pf1> entro la portata dell'eidolon</label>
          <small class="muto">+${L >= 12 ? 4 : 2} di scudo alla CA e +${L >= 12 ? 4 : 2} di circostanza ai TS${cv.scudo ? ' (già nella scheda)' : ''}</small></div>` : ''}
        ${PRIVILEGI_CONVOCATORE.map(([liv, nome, eff]) => `<div class="${liv <= L ? '' : 'non-ancora'}"><span class="muto">${esc(nome)}</span> <small class="muto">(${liv}°) ${esc(eff)}${nome === 'Sensi del Legame' || nome === 'Fondere Forme' ? ` · ${L} al giorno` : ''}</small></div>`).join('')}
        <div><span class="muto">Eidolon</span> <small class="muto">nella sezione Compagni (+ Eidolon): forma base, evoluzioni con i punti, statistiche; evocarlo richiede 1 minuto</small></div>
      </div>`;
  }
  // ---- Paladino: Punire il Male, Legame Divino, aure e immunità (pagina «Paladino» di Golarion Insider) ----
  // Indulgenze: [nome, livello da cui si può scegliere, indulgenza richiesta, effetto in breve]
  const INDULGENZE = [
    ['Affaticato', 3, '', 'il bersaglio non è più Affaticato'], ['Infermo', 3, '', 'il bersaglio non è più Infermo'], ['Scosso', 3, '', 'il bersaglio non è più Scosso'],
    ['Ammalato', 6, '', 'funge da Rimuovi Malattia (livello del paladino)'], ['Barcollante', 6, '', 'non è più Barcollante (salvo a 0 PF esatti)'], ['Frastornato', 6, '', 'il bersaglio non è più Frastornato'],
    ['Avvelenato', 9, '', 'funge da Neutralizza Veleno (livello del paladino)'], ['Esausto', 9, 'Affaticato', 'il bersaglio non è più Esausto'],
    ['Maledetto', 9, '', 'funge da Rimuovi Maledizione (livello del paladino)'], ['Nauseato', 9, 'Infermo', 'il bersaglio non è più Nauseato'],
    ['Spaventato', 9, 'Scosso', 'il bersaglio non è più Spaventato'],
    ['Accecato', 12, '', 'il bersaglio non è più Accecato'], ['Assordato', 12, '', 'il bersaglio non è più Assordato'],
    ['Paralizzato', 12, '', 'il bersaglio non è più Paralizzato'], ['Stordito', 12, '', 'il bersaglio non è più Stordito'],
  ];
  // Capacità per livello: [livello, nome, effetto in breve]
  const PRIVILEGI_PALADINO = [
    [1, 'Aura di Bene', 'aura di bene pari al livello da paladino'], [1, 'Individuazione del Male', 'a volontà, come l\'incantesimo'],
    [3, 'Aura di Coraggio', 'immune alla paura; alleati entro 3 m +4 morale ai TS contro la paura'], [3, 'Salute Divina', 'immune a tutte le malattie'],
    [8, 'Aura di Fermezza', 'immune allo charme; alleati entro 3 m +4 morale ai TS contro lo charme'],
    [11, 'Aura di Giustizia', '2 usi di Punire il Male: Punire il Male agli alleati entro 3 m'],
    [14, 'Aura di Fede', 'armi (sue e degli alleati entro 3 m contro i nemici vicini) allineate al bene contro la RD'],
    [17, 'Aura di Rettitudine', 'RD 5/male, immune alla compulsione; alleati entro 3 m +4 morale contro la compulsione'],
    [20, 'Campione Sacro', 'RD 10/male; Punire il Male esilia gli esterni malvagi; incanalare con i dadi al massimo'],
  ];
  function paladinoDi(d, c) {
    const L = livelloClasse(d, 'Paladino');
    const pa = d.paladino = d.paladino || { punireUsati: 0, indulgenze: [], legame: '', legameUsati: 0 };
    return {
      L, pa,
      punire: Math.min(7, 1 + Math.floor((L - 1) / 3)), // 1°, 4°, 7°… fino a 7 al giorno al 19°
      nIndulgenze: Math.floor(L / 3), // 3°, 6°, 9°…
      legameUsi: L >= 5 ? Math.min(4, 1 + Math.floor((L - 5) / 4)) : 0, // 5°, 9°, 13°, 17°
      legameArma: L >= 5 ? Math.min(6, 1 + Math.floor((L - 5) / 3)) : 0, // +1 al 5°, poi ogni 3 livelli, +6 al 20°
      car: Math.max(0, c.m.CAR),
    };
  }
  function sezionePaladino(p, d, c) {
    const id = p.id;
    const pl = paladinoDi(d, c);
    const scelte = pl.pa.indulgenze;
    const disponibili = INDULGENZE.filter(([nome, liv, req]) => !scelte.includes(nome) && pl.L >= liv && (!req || scelte.includes(req)));
    const mancano = pl.nIndulgenze - scelte.length;
    const privilegi = PRIVILEGI_PALADINO.map(([liv, nome, eff]) => `<li class="${liv <= pl.L ? '' : 'non-ancora'}"><b>${esc(nome)}</b> <small class="muto">(${liv}°)</small> — ${esc(eff)}</li>`).join('');
    return `<div class="fede-righe">
        <div><span class="muto">Punire il Male</span> <span class="pf-pallini">${pallini(pl.punire, n(pl.pa.punireUsati), `data-azione="pf1-punire" data-id="${id}"`)}</span>
          <small class="muto">${pl.punire} al giorno · azione veloce · contro il bersaglio malvagio: <b>+${pl.car}</b> per colpire, <b>+${pl.L}</b> ai danni
          (<b>+${2 * pl.L}</b> al primo colpo contro esterni malvagi, draghi malvagi e non morti), <b>+${pl.car}</b> deviazione alla CA contro i suoi attacchi; supera ogni RD</small></div>
        ${pl.L >= 2 ? `<div><span class="muto">Grazia Divina</span> <b>+${pl.car}</b> a tutti i tiri salvezza <small class="muto">(già nei TS)</small></div>` : ''}
        ${pl.L >= 3 ? `<div><span class="muto">Indulgenze</span> <b>${scelte.length}</b> / ${pl.nIndulgenze}${mancano > 0 ? ` <span class="oltre">${mancano} da scegliere</span>` : ''}
          <small class="muto">si aggiungono a ogni Imposizione delle Mani che cura</small></div>` : ''}
        ${pl.L >= 5 ? `<div><span class="muto">Legame Divino</span> <select data-pf1="paladino|legame" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ['arma', 'Arma (spirito celestiale)'], ['cavalcatura', 'Cavalcatura']], pl.pa.legame || '')}</select>
          <span class="pf-pallini">${pallini(pl.legameUsi, n(pl.pa.legameUsati), `data-azione="pf1-legame-uso" data-id="${id}"`)}</span>
          <small class="muto">${pl.legameUsi} al giorno · ${pl.pa.legame === 'arma' ? `l'arma ottiene <b>+${pl.legameArma}</b> (potenziamento o capacità speciali: Affilata, Assiomatica, Difensiva, Distruttiva, Energia Luminosa, Esplosione di Fiamme, Infuocata, Pietosa, Sacra, Velocità) per 1 minuto/livello`
            : pl.pa.legame === 'cavalcatura' ? `richiamo della cavalcatura (azione di round completo); è un compagno animale con il livello da paladino come livello da druido${pl.L >= 11 ? ' · archetipo Celestiale' : ''}${pl.L >= 15 ? ` · RI ${pl.L + 11}` : ''} — aggiungila nei Compagni`
              : 'una volta scelto non si cambia'}</small></div>` : ''}
      </div>
      ${pl.L >= 3 ? `<div class="sch-chips">${scelte.map((x) => { const v = INDULGENZE.find((y) => y[0] === x); return `<span class="chip" title="${esc(v?.[3] || '')}">${esc(x)}<button class="chip-x" data-azione="pf1-indulgenza-togli" data-id="${id}" data-nome="${esc(x)}" title="Togli">×</button></span>`; }).join('') || '<span class="muto">Nessuna indulgenza scelta.</span>'}</div>
        ${mancano > 0 && disponibili.length ? `<div class="pf-riga"><select id="pf1-indulgenza-${id}"><option value="">— scegli un'indulgenza —</option>${disponibili.map(([nome, liv, req, eff]) => `<option value="${esc(nome)}">${esc(nome)} (${liv}°) — ${esc(eff)}${req ? ` · richiede ${esc(req)}` : ''}</option>`).join('')}</select>
          <button class="btn-piccolo" data-azione="pf1-indulgenza" data-id="${id}">+ Prendi</button></div>` : ''}` : ''}
      <ul class="pf-poteri">${privilegi}</ul>`;
  }
  // ---- Arcanista: Scorta Arcana, Consumare Incantesimi, Exploit (dati in src/pf1-exploit.js), Supremazia Magica ----
  // [nome, tipo, superiore, livello minimo, exploit richiesti, punti di Scorta Arcana]
  const EXPLOIT = window.PF1_EXPLOIT || [];
  const exploitDi = (nome) => EXPLOIT.find((x) => norm(x[0]) === norm(nome)) || null;
  function arcanistaDi(d, c) {
    const L = livelloClasse(d, 'Arcanista');
    const a = d.arcanista = d.arcanista || { punti: null, consumati: 0, exploit: [] };
    const max = 3 + L;
    const giornaliera = Math.min(max, 3 + Math.floor(L / 2));
    const punti = a.punti === null || a.punti === undefined || a.punti === '' ? giornaliera : Math.max(0, Math.min(max, n(a.punti)));
    return {
      L, a, max, giornaliera, punti,
      consumare: Math.max(1, c.m.CAR), // usi al giorno di Consumare Incantesimi
      nExploit: L >= 1 ? 1 + Math.floor((L - 1) / 2) : 0, // 1°, 3°, 5°… 19°
      cd: 10 + Math.floor(L / 2) + c.m.CAR,
    };
  }
  // Exploit che si possono scegliere adesso: livello, superiori dall'11°, exploit richiesti già presi
  function exploitDisponibili(d, ar) {
    return EXPLOIT.filter(([nome, , sup, liv, req]) => !ar.a.exploit.includes(nome) && ar.L >= liv && (!sup || ar.L >= 11) && req.every((r) => ar.a.exploit.some((x) => norm(x) === norm(r))));
  }
  function sezioneArcanista(p, d, c) {
    const id = p.id;
    const ar = arcanistaDi(d, c);
    const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Arcanista');
    const ci = inc ? c.incantatori.find((x) => x.id === inc.id) : null;
    // Slot da consumare: livelli con almeno uno slot libero (i trucchetti no)
    const liberi = ci ? ci.livelli.filter((l) => l.L > 0 && l.tot > l.usati) : [];
    const presi = ar.a.exploit.map((nome) => {
      const x = exploitDi(nome);
      return `<span class="chip">${esc(nome)}${x?.[1] ? ` <small>(${x[1]})</small>` : ''}${x?.[5] ? ` <small class="muto">${x[5]} pt</small>` : ''}${x?.[2] ? ' <small class="muto">superiore</small>' : ''}
        <button class="btn-mini" data-azione="pf1-exploit-info" data-nome="${esc(nome)}" title="Descrizione dal wiki">i</button>
        <button class="chip-x" data-azione="pf1-exploit-togli" data-id="${id}" data-nome="${esc(nome)}" title="Togli">×</button></span>`;
    }).join('');
    const disp = exploitDisponibili(d, ar);
    const opzioni = (sup) => disp.filter((x) => !!x[2] === sup).map((x) => `<option value="${esc(x[0])}">${esc(x[0])}${x[1] ? ` (${x[1]})` : ''}${x[5] ? ` · ${x[5]} pt` : ''}${x[4].length ? ` · richiede ${esc(x[4].join(', '))}` : ''}</option>`).join('');
    const mancano = ar.nExploit - ar.a.exploit.length;
    return `<div class="fede-righe">
        <div><span class="muto">Scorta Arcana</span> <b>${ar.punti}</b> / ${ar.max} punti
          <button class="btn-mini" data-azione="pf1-scorta" data-id="${id}" data-d="-1" title="Spendi 1 punto">−1</button><button class="btn-mini" data-azione="pf1-scorta" data-id="${id}" data-d="1" title="Aggiungi 1 punto">+1</button>
          <small class="muto">ogni giorno torna a ${ar.giornaliera} (3 + ½ livello); i punti avanzati si perdono. 1 punto quando lanci: +1 al livello dell'incantatore o +1 alla CD</small></div>
        <div><span class="muto">Consumare Incantesimi</span> <span class="pf-pallini">${pallini(ar.consumare, n(ar.a.consumati), `data-azione="pf1-consumare-uso" data-id="${id}"`)}</span>
          ${liberi.length && n(ar.a.consumati) < ar.consumare ? `<select id="pf1-consuma-${id}">${liberi.map((l) => `<option value="${l.L}">slot di ${l.L}° livello (+${l.L} punt${l.L > 1 ? 'i' : 'o'})</option>`).join('')}</select>
            <button class="btn-piccolo" data-azione="pf1-consuma" data-id="${id}" title="Azione di movimento: lo slot è perso per oggi">Consuma</button>` : ''}
          <small class="muto">${ar.consumare} volte al giorno (mod. CAR, minimo 1)</small></div>
        <div><span class="muto">Exploit</span> <b>${ar.a.exploit.length}</b> / ${ar.nExploit} <small class="muto">· CD ${ar.cd} (10 + ½ livello + CAR)</small>${mancano > 0 ? ` <span class="oltre">${mancano} da scegliere</span>` : ''}</div>
        ${ar.L >= 20 ? '<div><span class="muto">Supremazia Magica</span> può lanciare incantesimi spendendo punti della Scorta Arcana al posto degli slot (vedi wiki)</div>' : ''}
      </div>
      <div class="sch-chips">${presi || '<span class="muto">Nessun exploit scelto.</span>'}</div>
      ${mancano > 0 && disp.length ? `<div class="pf-riga"><select id="pf1-exploit-${id}"><option value="">— scegli un exploit —</option>
          <optgroup label="Exploit dell'Arcanista">${opzioni(false)}</optgroup>${ar.L >= 11 ? `<optgroup label="Exploit Superiori (al posto di un exploit)">${opzioni(true)}</optgroup>` : ''}</select>
        <button class="btn-piccolo" data-azione="pf1-exploit" data-id="${id}">+ Prendi</button>
        <button class="btn-mini" data-azione="pf1-exploit-info" data-campo="pf1-exploit-${id}" title="Descrizione dal wiki">i</button></div>` : ''}`;
  }
  // Descrizione di un exploit: la riga del wiki che comincia con il suo nome in grassetto
  const estraiExploit = (nome) => (doc) => {
    const dd = [...doc.querySelectorAll('#mw-content-text dd')].find((x) => norm(x.querySelector('b')?.textContent || '').startsWith(norm(nome)));
    return dd ? dd.textContent.replace(/\s+/g, ' ').trim() : '';
  };
  function sezioneAlchimista(p, d, c) {
    const id = p.id;
    const a = datiAlchimista(d);
    const liv = livelloClasse(d, 'Alchimista');
    const razza = d.razza.nome || p.campi?.Razza || '';
    const extraTalenti = d.capacita.filter((x) => norm(x.nome || '') === norm('Scoperta Extra')).length;
    const disponibili = ESTRATTO_PERIODO(liv) + n(a.extra) + extraTalenti;
    const scelte = a.scoperte;

    // ---- Bombe ----
    const b = bombaDi(d, c);
    const tipiBomba = SCOPERTE.filter((s) => s.asterisco && scelte.includes(s.nome));
    const bombe = `<div class="alc-pannello">
        <h4>💣 Bombe <small class="muto">${b.usi} al giorno · azione standard, gittata 6 m, provoca attacchi di opportunità</small></h4>
        <div class="pf-riga"><span class="pf-pallini" title="Bombe usate oggi">${pallini(b.usi, n(a.bombeUsate), `data-azione="pf1-alc-bomba" data-id="${id}"`)}</span></div>
        <div class="pf-riga">
          ${tipiBomba.length ? `<label>Bomba <select data-pf1="alchimista|tipoBomba" data-id="${id}" data-ridisegna-pf1><option value="">Normale (fuoco)</option>${opz(tipiBomba.map((s) => [s.nome, s.nome]), b.tipo)}</select></label>` : ''}
          <span>Colpo (contatto a distanza) <b>${segno(b.colpo)}</b> <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="bomba:colpo" title="Tira per colpire con la bomba">🎲</button></span>
          <span>Danni <b>${esc(b.danni)}</b> ${esc(b.energia)} <button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="bomba:danni" title="Tira i danni della bomba">🎲</button></span>
          <span>Spargimento <b>${b.spargimento}</b> <small class="muto">raggio ${b.raggio}, Riflessi CD ${b.cd} dimezza</small></span>
        </div>
        ${b.pref ? `<p class="muto pf-aiuto">Classe preferita: +${b.pref} ai danni delle bombe (già sommato; si sceglie nella sezione «Classe preferita»).</p>` : ''}
        ${b.tipo ? `<p class="muto pf-aiuto"><b>${esc(b.tipo)}</b>: ${esc(b.nota || scopertaDi(b.tipo)?.beneficio || '')} — CD ${b.cd}. Una sola modifica (*) per bomba.</p>` : ''}
        ${b.rapide ? '<p class="muto pf-aiuto">Bombe Rapide: con un attacco completo lanci una bomba per ogni attacco.</p>' : ''}
      </div>`;

    // ---- Mutageno / cognatogeno ----
    const mu = a.mutageno;
    const haCogn = scelte.includes('Cognatogeno');
    const tipoMu = haCogn ? mu.tipo : 'mutageno';
    const grado = gradoMutageno(a, tipoMu, d);
    const fisiche = ['FOR', 'DES', 'COS'];
    const lista = tipoMu === 'cognatogeno' ? ['INT', 'SAG', 'CAR'] : fisiche;
    const valori = [[4], [6, 4], [8, 6, 4]][grado - 1];
    const nomeMu = `${tipoMu === 'cognatogeno' ? 'Cognatogeno' : 'Mutageno'}${grado === 3 ? ' Superiore' : grado === 2 ? ' Maggiore' : ''}`;
    const sceltaCar = valori.map((v, i) => `<label>+${v} <select data-pf1="alchimista|mutageno|car|${i}" data-id="${id}" data-ridisegna-pf1 ${mu.attivo ? 'disabled title="Termina prima l\'effetto"' : ''}>${opz(lista.map((s) => [s, s]), mu.car[i])}</select></label>`).join(' ');
    const doppie = new Set(mu.car.slice(0, valori.length)).size < valori.length || mu.car.slice(0, valori.length).some((s) => !lista.includes(s));
    const mutageno = `<div class="alc-pannello${mu.attivo ? ' attivo' : ''}">
        <h4>🧪 ${esc(nomeMu)} <small class="muto">durata ${10 * liv + 10 * totaleEffettoPref(d, 'mutagenoDurata')} minuti${totaleEffettoPref(d, 'mutagenoDurata') ? ' (con la classe preferita)' : ''} · bere è un'azione standard</small></h4>
        <div class="pf-riga">
          ${haCogn ? `<label>Prepara <select data-pf1="alchimista|mutageno|tipo" data-id="${id}" data-ridisegna-pf1 ${mu.attivo ? 'disabled' : ''}>${opz([['mutageno', 'Mutageno'], ['cognatogeno', 'Cognatogeno']], tipoMu)}</select></label>` : ''}
          ${sceltaCar}
          <span class="muto">armatura naturale +${[2, 4, 6][grado - 1]}, −2 a ${esc(mu.car.slice(0, valori.length).map((s) => COPPIE_MUTAGENO[s]).join(', '))}</span>
          <button class="${mu.attivo ? '' : 'primario'}" data-azione="pf1-alc-mutageno" data-id="${id}" ${doppie && !mu.attivo ? 'disabled title="Scegli caratteristiche diverse"' : ''}>${mu.attivo ? '⏹ Fine effetto' : '🧪 Bevi'}</button>
        </div>
        ${grado > 1 && tipoMu === 'cognatogeno' ? '<p class="muto pf-aiuto">Al termine dell\'effetto: 2 danni a ogni caratteristica fisica (segnali a mano).</p>' : ''}
      </div>`;

    // ---- Scoperte ----
    const motivoNo = (s) => {
      const out = [];
      if (s.livello > liv) out.push(`livello ${s.livello}`);
      const mancano = s.richieste.filter((x) => !haScoperta(d, x));
      if (mancano.length) out.push(`richiede ${mancano.join(', ')}`);
      if (s.razza && razza && norm(razza) !== norm(s.razza)) out.push(`solo ${s.razza}`);
      else if (s.razza && !razza) out.push(`razza ${s.razza}`);
      if (s.altro) out.push(s.altro);
      return out;
    };
    const filtro = a.filtro || 'disponibili';
    const voci = SCOPERTE.filter((s) => {
      if (scelte.includes(s.nome)) return true;
      const no = motivoNo(s);
      if (filtro === 'disponibili') return !no.length || (no.length === 1 && s.altro && no[0] === s.altro);
      return filtro === 'tutte';
    }).map((s) => {
      const presa = scelte.includes(s.nome);
      const no = motivoNo(s);
      return `<label class="riv alc-scop${no.length && !presa ? ' non-ancora' : ''}${presa ? ' presa' : ''}" title="${esc(s.beneficio)}${no.length ? ' — ' + esc(no.join('; ')) : ''}">
        <input type="checkbox" ${presa ? 'checked' : ''} data-azione="pf1-scoperta" data-id="${id}" data-nome="${esc(s.nome)}">
        <span>${esc(s.nome)}${s.asterisco ? '<sup title="Modifica la bomba: non si cumula con altre *">*</sup>' : ''}
        <small class="muto">${s.livello ? 'dal ' + s.livello + '° · ' : ''}${esc(s.beneficio)}${no.length ? ` <i class="alc-no">(${esc(no.join('; '))})</i>` : ''}</small></span>
        <button class="btn-mini" data-azione="pf1-info-scoperta" data-nome="${esc(s.nome)}" title="Descrizione dal wiki">i</button></label>`;
    }).join('');
    const scopertePrese = scelte.length ? `<div class="alc-prese">${scelte.map((x) => `<span class="pf-etichetta">${esc(x)}</span>`).join(' ')}</div>` : '';
    return `${bombe}${mutageno}
      <h4>Scoperte <small class="${scelte.length > disponibili ? 'oltre' : 'muto'}">${scelte.length} / ${disponibili}</small>
        <small class="muto">una al 2° livello e ogni 2 livelli · CD delle scoperte ${b.cd}</small></h4>
      ${scopertePrese}
      <div class="pf-riga">
        <label>Mostra <select data-pf1="alchimista|filtro" data-id="${id}" data-ridisegna-pf1>${opz([['disponibili', 'Solo quelle che posso prendere'], ['tutte', 'Tutte (anche non ancora disponibili)']], filtro)}</select></label>
        <label title="Talento Scoperta Extra (contato da solo se è tra i talenti) o altre fonti">Scoperte extra <input type="number" data-pf1="alchimista|extra" data-id="${id}" data-tipo="numero" value="${esc(a.extra)}" min="0"></label>
        ${extraTalenti ? `<small class="muto">+${extraTalenti} dal talento Scoperta Extra</small>` : ''}
      </div>
      <div class="riv-griglia alc-griglia">${voci || '<p class="muto">Nessuna scoperta disponibile a questo livello.</p>'}</div>`;
  }

  // ---- Classi di prestigio: requisiti controllati sulla scheda e tabella di avanzamento ----
  const BAB_TESTO = { pieno: 'pieno (come il guerriero)', '3/4': 'medio (¾ del livello)', '1/2': 'basso (½ del livello)' };
  const TS_NOMI = { T: 'Tempra', R: 'Riflessi', V: 'Volontà' };
  // Ogni riga dei requisiti del wiki diventa uno o più controlli (stesso lettore dei prerequisiti dei talenti)
  // Requisiti scritti a parole che il lettore generico non sa controllare: verifiche fatte a mano per classe.
  // Ogni funzione restituisce true (soddisfatto), false (manca) o null (da verificare).
  const REQ_SPECIALI = {
    'Maestro del Sapere': {
      // Conoscenze (due qualsiasi) 7 gradi in ciascuna
      'Abilità': (p, d) => Object.keys(d.abil).filter((k) => /^conoscenze\s*\(/.test(norm(k)) && n(d.abil[k]?.gradi) >= 7).length >= 2,
      // Tre talenti di Metamagia o di Creazione Oggetto, più Abilità Focalizzata (una Conoscenze)
      'Talenti': (p, d) => {
        const tal = d.capacita.filter((x) => x.tipo === 'Talento' || TALENTI.talento(x.nome));
        const giusti = tal.filter((x) => (TALENTI.talento(x.nome) || TALENTI.talento(String(x.nome).replace(/\s*\(.*$/, '')))?.tipi?.some((t) => t === 'Metamagia' || t === 'Creazione Oggetto'));
        const focal = tal.some((x) => norm(x.nome).startsWith(norm('Abilità Focalizzata')) && norm(x.nome).includes('conoscenze'));
        return giusti.length >= 3 && focal;
      },
      // Sette incantesimi di Divinazione diversi, uno almeno di 3° livello
      'Incantesimi': (p, d) => {
        const div = new Map();
        // Contano gli incantesimi preparati/conosciuti e quelli scritti nel libro (mago), nel formulario o nel famiglio
        for (const inc of d.incantatori) {
          for (const s of [...(inc.incantesimi || []), ...(inc.libro || [])]) {
            const v = incantesimoDi(s.nome);
            if (v && norm(v.base) === 'divinazione') div.set(norm(v.nome), Math.max(div.get(norm(v.nome)) ?? 0, n(s.livello)));
          }
        }
        if (div.size >= 7 && [...div.values()].some((L) => L >= 3)) return true;
        // Chi prepara da tutta la lista divina (chierico, druido...) non scrive ogni incantesimo che può lanciare: da verificare
        const listaIntera = d.incantatori.some((inc) => inc.tipo !== 'spontanei' && CLASSI_DIVINE.has(nomeClasse(inc.classe)));
        return listaIntera ? null : false;
      },
    },
  };

  REQ_SPECIALI[MS_MOD] = REQ_SPECIALI['Maestro del Sapere']; // stessi requisiti
  REQ_SPECIALI['Mistificatore Arcano'] = {
    // Mano Magica e almeno un incantesimo arcano di 2° livello o superiore
    'Incantesimi': (p, d, c) => {
      const arcani = d.incantatori.filter((inc) => CLASSI_ARCANE.has(nomeClasse(inc.classe)));
      if (!arcani.length) return false;
      const secondo = arcani.some((inc) => (c.incantatori.find((x) => x.id === inc.id)?.livelli || []).some((l) => l.L >= 2 && l.base !== '' && !l.troppoAlto));
      if (!secondo) return false;
      const mano = arcani.some((inc) => [...(inc.incantesimi || []), ...(inc.libro || [])].some((s) => norm(s.nome || '') === norm('Mano Magica')));
      return mano ? true : null; // senza Mano Magica scritta nella scheda: da verificare
    },
    'Speciale': (p, d) => attaccoFurtivoDadi(d) >= 2,
  };
  REQ_SPECIALI['Mastro Chimico'] = {
    // Capacità di creare estratti di 3° livello: alchimista con estratti di 3° (dal 7° livello)
    'Incantesimi': (p, d, c) => {
      const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Alchimista');
      const ci = inc && c.incantatori.find((x) => x.id === inc.id);
      if (ci) return ci.livelli.some((l) => l.L === 3 && l.base !== '' && !l.troppoAlto);
      return livelloClasse(d, 'Alchimista') >= 7 ? null : false;
    },
    // Mutageno come privilegio di classe (alchimista) o scoperta Mutageno Ferino / Mutageno Infuso
    'Speciale': (p, d) => livelloClasse(d, 'Alchimista') > 0 || haScoperta(d, 'Mutageno Ferino') || haScoperta(d, 'Mutageno Infuso'),
  };

  function requisitiPrestigio(nome, p, d, c) {
    const v = PRESTIGIO[nome];
    return v.requisiti.map(([et, val], i) => {
      const speciale = REQ_SPECIALI[nome]?.[et];
      if (speciale) return { etichetta: et, testo: val, esito: speciale(p, d, c) };
      let atomi;
      if (/attacco base|^bab$/i.test(et)) atomi = [{ alt: [{ k: 'bab', v: +(val.match(/\d+/)?.[0] || 0) }] }];
      else if (/^allineamento/i.test(et)) atomi = [{ alt: [{ k: 'allin', testo: norm(val.replace(/\.$/, '')) }] }];
      else atomi = TALENTI.requisiti({ nome: `prestigio:${nome}:${i}`, tipi: [], prerequisiti: val.replace(/\.$/, '') });
      const esiti = atomi.map((r) => {
        const e = r.alt.map((a) => verificaAtomo(a, p, d, c));
        return e.includes(true) ? true : e.every((x) => x === false) ? false : null;
      });
      const esito = !esiti.length ? null : esiti.includes(false) ? false : esiti.includes(null) ? null : true;
      return { etichetta: et, testo: val, esito };
    });
  }
  const statoPrestigio = (req) => (req.some((r) => r.esito === false) ? 'no' : req.some((r) => r.esito === null) ? 'forse' : 'ok');
  const ICONA_REQ = { true: '✓', false: '✗', null: '?' };

  function sezionePrestigio(p, d, c) {
    const id = p.id;
    const st = d.prestigio;
    const nomi = Object.keys(PRESTIGIO).sort((a, b) => a.localeCompare(b, 'it'));
    if (!nomi.length) return '<p class="muto">Dati delle classi di prestigio non caricati.</p>';
    const stati = Object.fromEntries(nomi.map((x) => [x, statoPrestigio(requisitiPrestigio(x, p, d, c))]));
    const conta = (s) => nomi.filter((x) => stati[x] === s).length;
    const filtro = st.filtro || 'tutte';
    const visibili = nomi.filter((x) => filtro === 'tutte' || (filtro === 'possibili' ? stati[x] !== 'no' : stati[x] === 'ok'));
    const etichette = { ok: 'requisiti soddisfatti', forse: 'alcuni requisiti da verificare', no: 'manca qualche requisito' };
    const chips = visibili.map((x) => {
      const liv = livelloClasse(d, x);
      return `<button class="pres-chip ${stati[x]}${st.vista === x ? ' scelta' : ''}" data-azione="pf1-prestigio-vedi" data-id="${id}" data-nome="${esc(x)}" title="${esc(etichette[stati[x]])}">
        ${ICONA_REQ[stati[x] === 'ok' ? 'true' : stati[x] === 'no' ? 'false' : 'null']} ${esc(x)}${liv ? ` <b>(${liv}°)</b>` : ''}</button>`;
    }).join('');
    const testa = `<p class="muto pf-aiuto">Le classi di prestigio si prendono salendo di livello, quando si soddisfano tutti i requisiti.
        I livelli di prestigio non danno il bonus della classe preferita. Clicca una classe per vedere requisiti e avanzamento.</p>
      <div class="pf-riga">
        <label>Mostra <select data-pf1="prestigio|filtro" data-id="${id}" data-ridisegna-pf1>${opz([['tutte', `Tutte (${nomi.length})`], ['possibili', `Accessibili o da verificare (${conta('ok') + conta('forse')})`], ['ok', `Solo con requisiti soddisfatti (${conta('ok')})`]], filtro)}</select></label>
        <span class="muto"><span class="pres-leg ok">✓ soddisfatti</span> <span class="pres-leg forse">? da verificare</span> <span class="pres-leg no">✗ mancanti</span></span>
      </div>
      <div class="pres-griglia">${chips || '<p class="muto">Nessuna classe di prestigio con questo filtro.</p>'}</div>`;
    const x = st.vista && PRESTIGIO[st.vista];
    if (!x) return testa;

    // ---- Scheda della classe scelta ----
    const nome = st.vista;
    const req = requisitiPrestigio(nome, p, d, c);
    const stato = statoPrestigio(req);
    const livAtt = livelloClasse(d, nome);
    const righeReq = req.map((r) => `<li class="pres-req ${r.esito === true ? 'ok' : r.esito === false ? 'no' : 'forse'}">
        <span class="pres-icona">${ICONA_REQ[r.esito]}</span><b>${esc(r.etichetta)}:</b> ${esc(r.testo)}</li>`).join('');
    const colonne = ['Liv.', 'BAB', 'Tempra', 'Riflessi', 'Volontà', ...x.colonne];
    const tabella = `<div class="pres-tab-box"><table class="pres-tab">
        <thead><tr>${colonne.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${x.righe.map((r, i) => `<tr class="${i + 1 === livAtt ? 'attuale' : i + 1 < livAtt ? 'fatto' : ''}"><td>${i + 1}°</td>${r.map((v) => `<td>${esc(v || '—')}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`;
    const tsBuoni = x.ts.split('').map((s) => TS_NOMI[s]).join(', ') || 'nessuno';
    const bottone = livAtt
      ? `<button class="primario" data-azione="pf1-prestigio-prendi" data-id="${id}" data-nome="${esc(nome)}">⬆ Sali al ${livAtt + 1}° livello da ${esc(nome)}</button>`
      : `<button class="primario" data-azione="pf1-prestigio-prendi" data-id="${id}" data-nome="${esc(nome)}" ${stato === 'no' ? 'disabled title="Mancano dei requisiti (✗)"' : ''}>⬆ Prendi il 1° livello da ${esc(nome)}</button>`;
    return `${testa}
      <div class="pres-scheda">
        <div class="pf-riga pres-titolo"><h3>${esc(nome)}</h3>
          <span class="pres-stato ${stato}">${esc(etichette[stato])}</span>
          ${livAtt ? `<span class="pf-etichetta">livello attuale ${livAtt}</span>` : ''}
          <button class="btn-piccolo" data-azione="pf1-prestigio-info" data-nome="${esc(nome)}">📖 Descrizione dal wiki</button>
          <button class="btn-x" data-azione="pf1-prestigio-vedi" data-id="${id}" data-nome="" title="Chiudi">×</button></div>
        <div class="fede-righe">
          <div><span class="muto">Dado vita</span> d${x.dv || '?'} · <span class="muto">BAB</span> ${esc(BAB_TESTO[x.bab] || x.bab)} · <span class="muto">TS buoni</span> ${esc(tsBuoni)} · <span class="muto">Gradi per livello</span> ${x.gradi || '?'} + INT</div>
          <div><span class="muto">Abilità di classe</span> ${esc(x.abil.map((a) => (a === '*K' ? 'Conoscenze (tutte)' : a)).join(', '))}</div>
          ${x.fonte ? `<div><span class="muto">Fonte</span> ${esc(x.fonte)}</div>` : ''}
          ${x.nota ? `<div class="pres-nota">✦ ${esc(x.nota)}</div>` : ''}
        </div>
        <h4>Requisiti</h4>
        <ul class="pres-reqs">${righeReq}</ul>
        ${stato === 'forse' ? '<p class="muto pf-aiuto">«?» = requisito che la scheda non può controllare da sola (allineamento, privilegi, linguaggi, condizioni speciali): verificalo con il master.</p>' : ''}
        <h4>Avanzamento (10 livelli)</h4>
        ${tabella}
        <div class="pf-piede">${bottone}</div>
      </div>`;
  }

  // ---- Officina: oggetti magici creati da giocatori o master ----
  // Regole dal wiki: «Creare Oggetti Magici» (tabella del valore in mo) e «Durezza» (durezza e PF di sostanze, armi, scudi, armature).
  const CAP_MAGICHE = window.PF1_CAPACITA_MAGICHE || { mischia: [], distanza: [], munizioni: [], armatura: [], scudo: [] };
  const CATEGORIE_OGG = [
    ['arma', 'Arma'], ['munizioni', 'Munizioni'], ['armatura', 'Armatura'], ['scudo', 'Scudo'], ['anello', 'Anello'],
    ['bacchetta', 'Bacchetta'], ['bastone', 'Bastone'], ['verga', 'Verga'], ['pozione', 'Pozione'], ['pergamena', 'Pergamena'],
    ['meraviglioso', 'Oggetto meraviglioso'], ['altro', 'Altro'],
  ];
  const RARITA_OGG = [['normale', 'Oggetto normale (non magico)'], ['magico', 'Oggetto magico'], ['minore', 'Artefatto minore'], ['maggiore', 'Artefatto maggiore']];
  // Durezza e PF per 2,5 cm di spessore
  const SOSTANZE = { 'Carta o stoffa': [0, 2], Corda: [0, 2], Vetro: [1, 1], Ghiaccio: [0, 3], 'Cuoio o pelle': [2, 5], Legno: [5, 10], Pietra: [8, 15], 'Ferro o acciaio': [10, 30], Mithral: [15, 30], Adamantio: [20, 40] };
  // Armi e scudi comuni (taglia Media): [durezza, PF]
  const FORME_ARMA = { 'Lama leggera': [10, 2], 'Lama a una mano': [10, 5], 'Lama a due mani': [10, 10], 'Arma leggera con impugnatura di metallo': [10, 10], 'Arma a una mano con impugnatura di metallo': [10, 20], 'Arma leggera con impugnatura': [5, 2], 'Arma a una mano con impugnatura': [5, 5], 'Arma a due mani con impugnatura': [5, 10], 'Arma da tiro': [5, 5] };
  const FORME_SCUDO = { Buckler: [10, 5], 'Scudo leggero di legno': [5, 7], 'Scudo pesante di legno': [5, 15], 'Scudo leggero di metallo': [10, 10], 'Scudo pesante di metallo': [10, 20], 'Scudo torre': [5, 20] };
  const ORDINE_TAGLIE = ['Piccolissima', 'Minuta', 'Minuscola', 'Piccola', 'Media', 'Grande', 'Enorme', 'Mastodontica', 'Colossale'];
  // Attivazione dei poteri: fattore × livello incantesimo × LI
  const ATTIVAZIONI = [['continuo', 'Continuo o ad uso', 2000], ['comando', 'Parola di comando', 1800], ['cariche', '50 cariche (attivazione)', 750], ['uso', 'Uso singolo, ad uso (pozione)', 50], ['completamento', 'Uso singolo, completamento (pergamena)', 25]];
  const DURATE_POTERE = [['', 'durata normale'], ['round', 'in round (×4)'], ['1min', '1 min/livello (×2)'], ['10min', '10 min/livello (×1,5)'], ['24h', '24 ore o più (×½)']];
  const NUOVA_CREAZIONE = () => ({
    id: uid(), nome: '', categoria: 'meraviglioso', rarita: 'magico', li: '', livelloCreazione: '', creatore: '',
    potenziamento: '', capacita: [], poteri: [], effetti: [], talenti: [], slot: true, richiedeAbilita: false, richiedeClasse: false,
    prezzoBase: '', prezzoManuale: '', componenti: '', peso: '', bonusBase: '', forma: '', sostanza: '', spessore: '', taglia: 'Media',
    pfAttuali: '', note: '', collegato: '',
  });
  const capacitaPer = (cat, x) => (cat === 'arma' ? (x.distanza ? CAP_MAGICHE.distanza : CAP_MAGICHE.mischia) : cat === 'munizioni' ? CAP_MAGICHE.munizioni : cat === 'armatura' ? CAP_MAGICHE.armatura : cat === 'scudo' ? CAP_MAGICHE.scudo : []);
  const fmtMo = (v) => `${Math.round(v).toLocaleString('it-IT')} mo`;
  const LIV_INC = (v) => (n(v) === 0 && String(v).trim() === '0' ? 0.5 : n(v)); // gli incantesimi di livello 0 valgono metà

  // Prezzo di un effetto della scheda secondo la tabella del wiki
  function prezzoEffetto(e) {
    const b = Math.abs(n(e.valore));
    if (!b) return 0;
    const t = e.tipo || 'senza tipo';
    if (CARS.includes(e.bersaglio) && t === 'potenziamento') return b * b * 1000;
    if (e.bersaglio === 'ca') {
      if (t === 'deviazione') return b * b * 2000;
      if (t === 'potenziamento arm. naturale' || t === 'armatura naturale') return b * b * 2000;
      if (t === 'armatura') return b * b * 1000;
      return b * b * 2500;
    }
    if (['ts', 'tempra', 'riflessi', 'volonta'].includes(e.bersaglio)) return b * b * (t === 'resistenza' ? 1000 : 2000);
    if (e.bersaglio === 'abilita' || String(e.bersaglio).startsWith('abil:')) return b * b * 100;
    if (e.bersaglio === 'colpire' || e.bersaglio === 'danni') return b * b * 2000;
    return b * b * 2000;
  }
  // Talento conferito da un oggetto. La tabella del wiki non ha una riga per i talenti: si confronta con gli oggetti
  // ufficiali, che danno un talento sempre attivo a 10.000 mo (Maschera del Figlio della Terra, slot testa; Pietra
  // Magica cabochon scarlatto e verde, senza slot: non raddoppia) e uno solo in certe situazioni a 4.000 mo (Amuleto del Pugno del Giusto)
  const PREZZI_TALENTO = { sempre: 10000, situazioni: 4000 };
  const prezzoTalento = (t) => (String(t?.nome || '').trim() ? (n(t.prezzo) > 0 ? n(t.prezzo) : PREZZI_TALENTO[t.quando] || PREZZI_TALENTO.sempre) : 0);
  function prezzoPotere(pw, li) {
    const att = ATTIVAZIONI.find((a) => a[0] === pw.attivazione) || ATTIVAZIONI[0];
    let v = LIV_INC(pw.livInc) * Math.max(1, n(li)) * att[2];
    if (pw.attivazione === 'continuo') v *= { round: 4, '1min': 2, '10min': 1.5, '24h': 0.5 }[pw.durata] || 1;
    // Cariche al giorno: dividere per (5 / cariche)
    const cg = n(pw.cariche);
    if (['continuo', 'comando'].includes(pw.attivazione) && cg > 0 && cg < 5) v /= 5 / cg;
    if (pw.attivazione === 'cariche' && cg > 0 && cg !== 50) v *= cg / 50;
    return v + n(pw.componente) * (pw.attivazione === 'cariche' ? Math.max(1, cg || 50) : pw.attivazione === 'continuo' ? 100 : 1);
  }

  // Pozioni, pergamene e bacchette (wiki «Bacchette», «Creare Bacchette», «Mescere Pozioni», «Scrivere Pergamene»):
  // talento richiesto, LI minimo del creatore, livello massimo dell'incantesimo
  const OGG_INCANTESIMO = {
    pozione: { talento: 'Mescere Pozioni', li: 3, max: 3, fatt: 50 },
    pergamena: { talento: 'Scrivere Pergamene', li: 1, max: 9, fatt: 25 },
    bacchetta: { talento: 'Creare Bacchette', li: 5, max: 4, fatt: 750, cariche: 50 },
  };
  // Livello dell'incantatore di una classe (come nella sezione incantesimi)
  const clDi = (d, inc) => {
    const k = nomeClasse(inc.classe);
    return inc.auto && TABELLE.classi[k] ? Math.max(0, livelloClasse(d, k) - (CL_MENO_3.has(k) ? 3 : 0)) : n(inc.livello);
  };
  // LI più basso con cui una classe lancia un incantesimo di livello L (tabella delle bacchette del wiki):
  // chierico/druido/mago 2L−1, stregone e arcanista 2L, bardo/paladino/ranger e le altre classi fino al 6° o 4° livello 3L−2
  function liMinimoClasse(inc, L) {
    if (!L) return 1;
    const k = inc ? nomeClasse(inc.classe) : 'Mago';
    const nove = !inc || TABELLE.alGiorno(k, 20, 9) !== '';
    if (!nove) return Math.max(1, 3 * L - 2);
    return inc && (inc.tipo === 'spontanei' || ibrido(inc)) ? 2 * L : 2 * L - 1;
  }
  // Incantesimo di una pozione, pergamena o bacchetta: con quale classe del personaggio si crea e a che livello
  function incantesimoOggetto(x, d) {
    const pw = (x.poteri || [])[0] || {};
    const v = incantesimoDi(pw.nome);
    const incs = (d?.incantatori || []).filter((inc) => listaDi(inc));
    const conLista = v ? incs.filter((inc) => v.livelli[listaDi(inc)] !== undefined) : [];
    // A parità di livello si usa la classe con il LI più alto
    conLista.sort((a, b) => v.livelli[listaDi(a)] - v.livelli[listaDi(b)] || clDi(d, b) - clDi(d, a));
    const inc = conLista[0] || null;
    let livAuto = inc ? v.livelli[listaDi(inc)] : null;
    if (livAuto == null && v) { const lv = Object.values(v.livelli); livAuto = lv.length ? Math.min(...lv) : null; }
    const scritto = pw.livInc !== '' && pw.livInc != null;
    return { pw, v, inc, incs, livAuto, L: scritto ? n(pw.livInc) : livAuto, scritto };
  }

  // Valori calcolati dell'oggetto creato: bonus totale, LI minimo, prezzo, costo di creazione, durezza, PF, TS
  function calcolaCreazione(x, d) {
    const cat = x.categoria;
    // Potenziamento massimo +5; solo gli artefatti arrivano a +6
    const artefatto = x.rarita === 'minore' || x.rarita === 'maggiore';
    const pot = Math.max(0, Math.min(artefatto ? 6 : 5, n(x.potenziamento)));
    const caps = (x.capacita || []).map((nome) => capacitaPer(cat, x).find((c) => c[0] === nome)).filter(Boolean);
    const bonusCap = caps.reduce((a, c) => a + c[1], 0);
    const fissoCap = caps.reduce((a, c) => a + c[2], 0);
    const bonusTot = pot + bonusCap;
    const armaArmatura = ['arma', 'munizioni', 'armatura', 'scudo'].includes(cat);
    const avvisi = [];
    if (!artefatto && n(x.potenziamento) > 5) avvisi.push('Il potenziamento +6 è riservato agli artefatti: per un oggetto magico vale al massimo +5.');
    if (armaArmatura && !artefatto && bonusTot > 10) avvisi.push('Il bonus totale (potenziamento + capacità) non può superare +10.');
    if (armaArmatura && bonusCap > 0 && pot < 1) avvisi.push('Le capacità speciali richiedono almeno un potenziamento +1.');
    let prezzo = 0;
    let nonMagico = 0; // parte del prezzo che si paga per intero anche nella creazione (oggetto base, qualità perfetta)
    let dettaglio = [];
    let liMin = armaArmatura ? 3 * bonusTot : 0; // armi e armature: 3 × bonus di potenziamento (consiglio)
    let liMotivo = liMin ? `LI minimo consigliato per un bonus +${bonusTot}: ${liMin}.` : '';
    let oi = null;
    const regole = OGG_INCANTESIMO[cat];
    if (regole && x.rarita !== 'normale') {
      oi = incantesimoOggetto(x, d);
      liMin = oi.L != null ? liMinimoClasse(oi.inc, oi.L) : 0;
      liMotivo = liMin ? `LI minimo per un incantesimo di ${oi.L}° livello${oi.inc ? ` da ${oi.inc.classe.toLowerCase()}` : ''}: ${liMin}.` : '';
    }
    if (x.rarita === 'normale') {
      prezzo = n(x.prezzoBase);
    } else if (armaArmatura) {
      const perfetta = cat === 'arma' ? 300 : cat === 'munizioni' ? 6 : 150;
      const molt = cat === 'arma' || cat === 'munizioni' ? 2000 : 1000;
      const magia = bonusTot * bonusTot * molt + fissoCap;
      prezzo = n(x.prezzoBase) + perfetta + magia;
      nonMagico = n(x.prezzoBase) + perfetta;
      dettaglio = [`base ${fmtMo(n(x.prezzoBase))}`, `perfett${cat === 'arma' ? 'a' : 'o'} ${fmtMo(perfetta)}`, `bonus +${bonusTot}² × ${molt.toLocaleString('it-IT')} = ${fmtMo(bonusTot * bonusTot * molt)}`, fissoCap ? `capacità a prezzo fisso ${fmtMo(fissoCap)}` : ''];
      if (cat === 'munizioni') dettaglio.push('prezzo per 50 munizioni');
    } else if (regole) {
      const { pw, v, inc, incs, L } = oi;
      const li = n(x.li) || liMin || 1;
      const quante = regole.cariche || 1;
      prezzo = LIV_INC(L == null ? '' : String(L)) * li * regole.fatt + n(pw.componente) * quante;
      dettaglio = [`livello incantesimo ${L ?? '?'} × LI ${li} × ${regole.fatt}`, n(pw.componente) ? `componente ${fmtMo(n(pw.componente))} × ${quante}` : ''];
      if (!x.poteri.length) avvisi.push(`Aggiungi l'incantesimo ${cat === 'pozione' ? 'della pozione' : cat === 'pergamena' ? 'della pergamena' : 'della bacchetta'}.`);
      if (L != null && L > regole.max) avvisi.push(cat === 'bacchetta' ? 'Una bacchetta contiene solo incantesimi di 4° livello o inferiore.' : 'Una pozione contiene solo incantesimi di 3° livello o inferiore.');
      if (v && incs.length && !inc) avvisi.push(`${v.nome} non è nella lista di ${incs.map((i) => i.classe).join(', ')}: per le regole si crea solo con un incantesimo che si conosce.`);
      if (d && !haTalento(d, regole.talento)) avvisi.push(`Per crearla serve il talento ${regole.talento}.`);
      if (d && incs.length && Math.max(...incs.map((i) => clDi(d, i))) < regole.li) avvisi.push(`${regole.talento} richiede un incantatore di ${regole.li}° livello.`);
    } else {
      // Effetti con bonus + poteri: si sommano; negli oggetti con slot ogni capacità in più costa +50%, senza slot tutto ×2
      // (i talenti hanno già il prezzo degli oggetti ufficiali: senza slot non raddoppiano)
      const tal = (x.talenti || []).map((t) => ({ v: prezzoTalento(t), talento: true }));
      const voci = [...(x.effetti || []).map((e) => ({ v: prezzoEffetto(e) })), ...(x.poteri || []).map((pw) => ({ v: prezzoPotere(pw, x.li) })), ...tal].filter((o) => o.v > 0).sort((a, b) => b.v - a.v);
      prezzo = voci.reduce((a, o, i) => a + o.v * (i === 0 || !x.slot ? 1 : 1.5) * (!x.slot && !o.talento ? 2 : 1), 0);
      prezzo += n(x.prezzoBase);
      nonMagico = n(x.prezzoBase);
      const nTal = voci.filter((o) => o.talento).length;
      dettaglio = voci.length ? [`${voci.length} capacità${x.slot ? (voci.length > 1 ? ' (le aggiuntive +50%)' : '') : ' · senza slot ×2'}`, nTal ? `${nTal === 1 ? 'talento' : `${nTal} talenti`} ${voci.filter((o) => o.talento).map((o) => fmtMo(o.v)).join(' + ')}${x.slot ? '' : ' (non raddoppiano)'}` : ''].filter(Boolean) : [];
      for (const t of (x.talenti || []).filter((t) => String(t.nome || '').trim())) {
        if (d && !haTalento(d, t.nome)) avvisi.push(`Requisito di solito richiesto: il talento ${t.nome} (come nella Maschera del Figlio della Terra). Senza, la CD della prova di creazione sale di +5.`);
      }
      if (cat === 'bastone') avvisi.push('I bastoni seguono le formule solo in parte: controlla il prezzo con il master.');
    }
    if (!artefatto && x.rarita !== 'normale') {
      if (x.richiedeAbilita) { prezzo *= 0.9; dettaglio.push('richiede un\'abilità −10%'); }
      if (x.richiedeClasse) { prezzo *= 0.7; dettaglio.push('richiede classe/allineamento −30%'); }
    }
    if (x.prezzoManuale !== '' && x.prezzoManuale != null) { prezzo = n(x.prezzoManuale); dettaglio = ['prezzo deciso a mano']; }
    // Costo di creazione: metà della parte magica + per intero l'oggetto base, la qualità perfetta e le componenti
    const base = Math.min(nonMagico, prezzo);
    const costo = x.rarita === 'normale' ? prezzo : (prezzo - base) / 2 + base + n(x.componenti);
    // Tempo di creazione: 1 giorno ogni 1.000 mo del prezzo (le pozioni e pergamene fino a 250 mo in 2 ore)
    const giorni = x.rarita === 'normale' || artefatto ? 0 : Math.max(1, Math.ceil((prezzo - base) / 1000));
    const tempo = !giorni ? '' : regole && cat !== 'bacchetta' && prezzo <= 250 ? '2 ore' : `${giorni} giorn${giorni === 1 ? 'o' : 'i'}`;

    // Durezza e punti ferita
    const molTaglia = 2 ** (ORDINE_TAGLIE.indexOf(x.taglia || 'Media') - 4);
    let durezza = null;
    let pf = null;
    let origine = '';
    if (cat === 'arma' && FORME_ARMA[x.forma]) { [durezza, pf] = FORME_ARMA[x.forma]; origine = x.forma; } else if (cat === 'scudo' && FORME_SCUDO[x.forma]) { [durezza, pf] = FORME_SCUDO[x.forma]; origine = x.forma; } else if (cat === 'armatura') {
      durezza = SOSTANZE[x.sostanza]?.[0] ?? null;
      pf = n(x.bonusBase) * 5;
      origine = `bonus armatura ${n(x.bonusBase)} × 5`;
    } else if (cat === 'bacchetta' && !SOSTANZE[x.sostanza]) {
      [durezza, pf] = [5, 5];
      origine = 'bacchetta tipica: CA 7, CD 16 per romperla';
    } else if (SOSTANZE[x.sostanza]) {
      const sp = Math.max(0.5, n(x.spessore) || 2.5);
      durezza = SOSTANZE[x.sostanza][0];
      pf = Math.max(1, Math.round(SOSTANZE[x.sostanza][1] * sp / 2.5));
      origine = `${x.sostanza}, ${String(sp).replace('.', ',')} cm`;
    }
    // Una sostanza scelta per armi e scudi ne cambia la durezza (es. legno 5, mithral 15, adamantio 20)
    if ((cat === 'arma' || cat === 'scudo') && SOSTANZE[x.sostanza] && durezza != null) durezza = SOSTANZE[x.sostanza][0];
    if (pf != null && cat !== 'armatura') pf = Math.max(1, Math.round(pf * molTaglia));
    if (armaArmatura && pot && durezza != null) { durezza += 2 * pot; pf += 10 * pot; }
    const ts = x.rarita !== 'normale' && n(x.li) ? 2 + Math.floor(n(x.li) / 2) : null;
    const pfAtt = x.pfAttuali === '' || x.pfAttuali == null ? pf : n(x.pfAttuali);
    const stato = artefatto ? 'indistruttibile' : pf == null ? '' : pfAtt <= 0 ? 'distrutto' : pfAtt <= pf / 2 ? 'rotto' : 'integro';
    // Bacchette: 50 cariche alla creazione; il valore scende con le cariche usate
    const cariche = cat === 'bacchetta' ? (x.cariche === '' || x.cariche == null ? 50 : Math.max(0, Math.min(50, n(x.cariche)))) : null;
    const valore = cariche != null ? prezzo * cariche / 50 : prezzo;
    return { pot, bonusCap, bonusTot, caps, prezzo, costo, dettaglio: dettaglio.filter(Boolean), avvisi, liMin, liMotivo, durezza, pf, pfAtt, origine, ts, stato, artefatto, oi, cariche, valore, tempo };
  }

  // Oggetti che crescono con il livello del personaggio (reliquie): righe raggiunte e prossima
  const livelloPersonaggio = (d) => d.classi.reduce((a, cl) => a + n(cl.livello), 0);
  function poteriCrescita(d, x) {
    const liv = livelloPersonaggio(d);
    const righe = (x.livelli || []).filter((r) => n(r.livello)).slice().sort((a, b) => n(a.livello) - n(b.livello));
    return { liv, attivi: righe.filter((r) => n(r.livello) <= liv), prossimi: righe.filter((r) => n(r.livello) > liv) };
  }
  const testoRiga = (r) => [r.testo, r.bersaglio && n(r.valore) ? `${n(r.valore) > 0 ? '+' : ''}${n(r.valore)} ${(BERSAGLI.find((b) => b[0] === r.bersaglio)?.[1] || r.bersaglio.replace(/^abil:/, '')).toLowerCase()}${r.tipo && r.tipo !== 'senza tipo' ? ` (${r.tipo})` : ''}` : '',
    n(r.resistenza) && ENERGIE.some(([k]) => r['en_' + k]) ? `resistenza ${ENERGIE.filter(([k]) => r['en_' + k]).map(([, nome]) => nome.toLowerCase()).join(', ')} ${n(r.resistenza)}` : ''].filter(Boolean).join(' · ') || '—';
  // Riassunto per la scheda: poteri attivi (il più alto di ogni bonus dello stesso tipo vale da solo) e prossimo potere
  function riassuntoCrescita(d, x) {
    if (!x?.crescita || !(x.livelli || []).length) return '';
    const { liv, attivi, prossimi } = poteriCrescita(d, x);
    const testi = attivi.filter((r) => r.testo && !(r.bersaglio && n(r.valore)) && !n(r.resistenza)).map((r) => r.testo);
    return `<div class="off-crescita-riassunto"><span class="muto">Al ${liv}° livello:</span> ${attivi.length ? esc([...new Set(testi)].join(', ') || 'bonus e resistenze attivi sulla scheda') : 'nessun potere ancora'}${prossimi[0] ? ` <span class="muto">· prossimo al ${n(prossimi[0].livello)}°: ${esc(testoRiga(prossimi[0]))}</span>` : ''}</div>`;
  }

  // Tiene allineata la voce della scheda (arma, armatura/scudo o oggetto) all'oggetto creato
  function sincronizzaCreazione(d, x) {
    const cv = calcolaCreazione(x, d);
    const nome = x.nome || 'Oggetto senza nome';
    const togliCollegato = () => {
      if (!x.collegato) return;
      d.armi = d.armi.filter((a) => a.id !== x.collegato);
      d.armature = d.armature.filter((a) => a.id !== x.collegato);
      const o = d.oggetti.find((y) => y.id === x.collegato);
      if (o?.bonusId) d.bonus = d.bonus.filter((b) => b.id !== o.bonusId);
      d.oggetti = d.oggetti.filter((y) => y.id !== x.collegato);
      x.collegato = '';
    };
    const lista = x.categoria === 'arma' ? 'armi' : ['armatura', 'scudo'].includes(x.categoria) ? 'armature' : 'oggetti';
    let voce = x.collegato ? d[lista].find((y) => y.id === x.collegato) : null;
    if (x.collegato && !voce) togliCollegato(); // ha cambiato categoria: si ricrea nella lista giusta
    if (!voce) {
      voce = { ...NUOVI[lista](), creazioneId: x.id };
      if (lista === 'oggetti') voce.dove = x.slot && x.rarita !== 'normale' ? 'indossato' : 'zaino';
      d[lista].push(voce);
      x.collegato = voce.id;
    }
    voce.nome = nome;
    voce.creazioneId = x.id;
    if (x.peso !== '' && x.peso != null) voce.peso = n(x.peso);
    const mat = { Mithral: 'Mithral', Adamantio: 'Adamantio' }[x.sostanza] || '';
    if (lista === 'armi') {
      voce.potenziamento = cv.pot ? String(cv.pot) : '';
      voce.perfetta = x.rarita !== 'normale';
      if (mat) voce.materiale = mat;
      voce.tipo = x.distanza ? 'distanza' : voce.tipo || 'mischia';
      if (x.base && voce.base !== x.base) datiArmaBase(voce, x.base, d.taglia); // arma base cambiata nell'oggetto creato
    } else if (lista === 'armature') {
      voce.tipo = x.categoria === 'scudo' ? 'scudo' : 'armatura';
      if (x.bonusBase !== '' && x.bonusBase != null) voce.bonus = n(x.bonusBase);
      voce.potenziamento = cv.pot ? String(cv.pot) : '';
      voce.perfetta = x.rarita !== 'normale';
      if (mat) voce.materiale = mat;
    } else {
      voce.note = [CATEGORIE_OGG.find((c) => c[0] === x.categoria)?.[1], RARITA_OGG.find((r) => r[0] === x.rarita)?.[1], cv.oi?.pw.nome || ''].filter(Boolean).join(' · ');
      if (x.categoria === 'bacchetta' && (x.peso === '' || x.peso == null)) voce.peso = 0.03;
      // Talenti sempre attivi: valgono sulla scheda mentre l'oggetto è indossato
      const talOgg = (x.talenti || []).filter((t) => String(t.nome || '').trim() && (t.quando || 'sempre') === 'sempre').map((t) => t.nome.trim());
      if (talOgg.length) voce.talenti = talOgg; else delete voce.talenti;
      // Effetti sulla scheda: un bonus collegato, attivo se l'oggetto è indossato
      const eff = [...(x.effetti || []).filter((e) => e.bersaglio && n(e.valore)),
        ...(x.crescita ? (x.livelli || []).filter((r) => r.bersaglio && n(r.valore)).map((r) => ({ id: r.id, bersaglio: r.bersaglio, valore: r.valore, tipo: r.tipo, livMin: n(r.livello) })) : [])];
      let b = voce.bonusId ? d.bonus.find((y) => y.id === voce.bonusId) : null;
      if (eff.length) {
        if (!b) { b = { id: uid(), nome, attivo: (voce.dove || 'indossato') === 'indossato', effetti: [] }; d.bonus.push(b); voce.bonusId = b.id; }
        b.nome = nome;
        b.effetti = eff.map((e) => ({ id: e.id || uid(), bersaglio: e.bersaglio, valore: n(e.valore), tipo: e.tipo || 'senza tipo', ...(e.livMin ? { livMin: e.livMin } : {}) }));
      } else if (b) { d.bonus = d.bonus.filter((y) => y.id !== b.id); voce.bonusId = ''; }
    }
  }

  let officinaAperta = null; // id dell'oggetto creato aperto nell'editor
  // =====================================================================
  // Eroi mitici (wiki «Eroi Mitici» e «Mitici/<Percorso>»; dati in src/pf1-mitici.js)
  // =====================================================================
  const MITICI = window.PF1_MITICI || { universali: [], percorsi: {} };
  // Capacità mitiche base, categoria per categoria (riassunto delle regole; il testo completo si legge dal wiki)
  const BASE_MITICHE = [
    [1, 'Duro da Uccidere', 'Str', 'sotto 0 PF si stabilizza da solo; muore solo a PF negativi pari al doppio della COS'],
    [1, 'Impulso', 'Sop', '1 uso del potere mitico: aggiunge il dado di impulso a un d20 appena tirato (azione immediata)'],
    [1, 'Potere Mitico', 'Sop', 'usi al giorno pari a 3 + 2 × categoria'],
    [2, 'Iniziativa Incredibile', 'Str', '+categoria all\'Iniziativa; 1 uso (azione gratuita): un\'azione standard in più nel turno, non per lanciare incantesimi, massimo 1 per round'],
    [3, 'Recupero', 'Str', 'PF al massimo dopo 8 ore di riposo; 1 uso + 1 ora di riposo: metà dei PF massimi e i privilegi a usi giornalieri (non il potere mitico)'],
    [4, 'Impulso +1d8', 'Sop', 'il dado di impulso diventa 1d8'],
    [5, 'Tiri Salvezza Mitici', 'Str', 'un TS superato contro un effetto non mitico annulla anche gli effetti parziali'],
    [6, 'Forza di Volontà', 'Str', '1 uso (azione immediata): ritira un tuo d20 o fa ritirare un d20 a una creatura non mitica; vale il secondo risultato'],
    [7, 'Impulso +1d10', 'Sop', 'il dado di impulso diventa 1d10'],
    [8, 'Inarrestabile', 'Str', '1 uso (azione gratuita, anche a inizio turno): termina una condizione come accecato, confuso, nauseato, paralizzato, spaventato, stordito…'],
    [9, 'Immortale', 'Sop', 'se ucciso torna in vita dopo 24 ore, salvo colpo di grazia o critico di una creatura mitica (al 10° solo con un artefatto)'],
    [10, 'Eroe Leggendario', 'Sop', 'recupera 1 uso del potere mitico ogni ora; impulso 1d12'],
  ];
  // Titolo della sezione sul wiki (gli impulsi potenziati sono descritti in «Impulso»)
  const titoloBase = (nome) => nome.replace(/ \+1d\d+$/, '');
  const CAT_CAR = [2, 4, 6, 8, 10]; // +2 a una caratteristica
  const CIMENTI = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 5]; // cimenti per raggiungere la categoria (indice = categoria)
  const paginaPercorso = (nome) => `Mitici/${nome}`;
  // Talento Doppio Percorso (Mitico): un secondo percorso, con il suo privilegio di 1° categoria e le sue capacità
  const haDoppioPercorso = (d) => d.capacita.some((x) => /^doppio percorso\b/.test(norm(x.nome || '')));
  const secondoPercorso = (d) => (haDoppioPercorso(d) && MITICI.percorsi[d.mitico.percorso2] && d.mitico.percorso2 !== d.mitico.percorso ? d.mitico.percorso2 : '');
  const percorsiDi = (d) => [d.mitico.percorso, secondoPercorso(d)].filter((x) => MITICI.percorsi[x]);
  // Capacità per nome: nei percorsi del personaggio (quello principale e l'eventuale secondo) o tra le universali
  const capacitaMitica = (percorsi, nome) => [].concat(percorsi).map((k) => (MITICI.percorsi[k]?.capacita || []).find((x) => x.nome === nome)).find(Boolean)
    || MITICI.universali.find((x) => x.nome === nome) || null;
  // Pagina del wiki di una capacità: quella del percorso che la contiene (o la pagina generale per le universali)
  const paginaCapacita = (percorsi, nome) => {
    const k = [].concat(percorsi).find((x) => (MITICI.percorsi[x]?.capacita || []).some((c) => c.nome === nome) || MITICI.percorsi[x]?.primo?.opzioni.some((o) => o.nome === nome) || MITICI.percorsi[x]?.decimo?.nome === nome);
    return k ? paginaPercorso(k) : 'Eroi_Mitici';
  };
  const universale = (nome) => MITICI.universali.some((x) => x.nome === nome);
  const quanteScelte = (d, nome) => (d.mitico.scelte || []).filter((x) => x.nome === nome).length;
  // Quante volte si può prendere una capacità alla categoria attuale
  function limiteMitica(x, g) {
    if (x.nome === 'Talento Mitico Extra') return Math.max(1, Math.floor(g / 2));
    if (x.nome === 'Oggetto Leggendario') return 1 + (g >= 3 ? 1 : 0) + (g >= 6 ? 1 : 0);
    if (x.nome === 'Fonte Divina') return 1 + (g >= 6 ? 1 : 0) + (g >= 9 ? 1 : 0);
    return x.volte >= 99 ? 10 : x.volte;
  }
  const talentoMitico = (x) => /\(Mitico\)\s*$/i.test(x.nome || '') || !!TALENTI.talento(x.nome)?.tipi?.includes('Mitico');
  // Riassunto numerico del mitico (usato da calcola e dalla sezione)
  function datiMitici(d) {
    const m = d.mitico;
    const g = Math.max(0, Math.min(10, n(m.grado)));
    const conta = (nome) => (m.scelte || []).filter((x) => x.nome === nome).length;
    return {
      g,
      max: g > 0 ? 3 + 2 * g + 2 * conta('Potere Mitico Extra') : 0,
      impeto: g >= 10 ? '1d12' : g >= 7 ? '1d10' : g >= 4 ? '1d8' : '1d6',
      capacitaDovute: g, // una capacità di percorso per categoria
      talentiDovuti: Math.ceil(g / 2) + conta('Talento Mitico Extra'),
      incMitici: g * conta('Incantesimi Mitici'),
    };
  }
  // Effetti sulla scheda: +2 alle caratteristiche (2°, 4°… e Potenziare Caratteristica), Iniziativa Incredibile
  function effettiMitici(d) {
    const m = d.mitico;
    const g = Math.max(0, Math.min(10, n(m.grado)));
    if (!g) return [];
    const out = [];
    for (const cat of CAT_CAR) if (cat <= g && CARS.includes(m.car?.[cat])) out.push({ ...E(m.car[cat], 2), fonte: `Categoria mitica ${cat}°` });
    (m.scelte || []).filter((x) => x.nome === 'Potenziare Caratteristica' && CARS.includes(x.car)).forEach((x, i) => out.push({ ...E(x.car, 2), fonte: `Potenziare Caratteristica ${i + 1}` }));
    if (g >= 2) out.push({ ...E('iniz', g), fonte: 'Iniziativa Incredibile (mitico)' });
    if (sceltaMitica(d, 'Maestro di Scalata')) out.push({ ...E('abil:Scalare', 8, 'razziale'), fonte: 'Maestro di Scalata (mitico)' });
    return out;
  }
  // Quante volte il personaggio ha una capacità di percorso (solo se è di un suo percorso o universale, e con almeno 1 categoria)
  const sceltaMitica = (d, nome) => (n(d.mitico?.grado) > 0 && capacitaMitica(percorsiDi(d), nome) ? quanteScelte(d, nome) : 0);
  // Categoria di un'armatura dalla tabella del wiki: 1 leggera, 2 media, 3 pesante (il mithral la alleggerisce di una); 0 se non si sa
  function pesoArmatura(a) {
    const v = (window.PF1_EQUIP?.armature || []).find((x) => x[0].toLowerCase() === String(a.nome || '').trim().toLowerCase());
    const c = { 'Armature Leggere': 1, 'Armature Medie': 2, 'Armature Pesanti': 3 }[v?.[1]] || 0;
    return c && a.materiale === 'Mithral' ? Math.max(1, c - 1) : c;
  }
  // Capacità mitiche che cambiano un'armatura o uno scudo indossato
  // Padrone dell'Armatura: niente penalità né fallimento incantesimi con scudi e armature leggere (2 volte: medie; 3 volte: pesanti),
  // e niente limite al bonus di Destrezza di quelle armature. Potenziare Armatura: bonus di armatura +50%, al massimo metà categoria (min. 1)
  function armaturaMitica(d, a) {
    const padrone = sceltaMitica(d, "Padrone dell'Armatura");
    const out = { ...a };
    if (padrone && a.tipo === 'scudo') Object.assign(out, { penalita: 0, fallimento: 0 });
    else if (padrone) { const c = pesoArmatura(a); if (c && c <= padrone) Object.assign(out, { penalita: 0, fallimento: 0, desMax: '' }); }
    if (a.tipo !== 'scudo' && sceltaMitica(d, 'Potenziare Armatura')) {
      const g = Math.max(0, Math.min(10, n(d.mitico.grado)));
      out.bonus = n(a.bonus) + Math.min(Math.floor(n(a.bonus) / 2), Math.max(1, Math.floor(g / 2)));
    }
    return out;
  }
  // Testo di una capacità dal wiki: la sezione con quel titolo, o la voce di elenco che inizia con quel nome
  const estraiMitica = (nome) => (doc) => {
    const c = doc.querySelector('#mw-content-text .mw-parser-output') || doc.querySelector('#mw-content-text');
    const chiave = norm(nome);
    const testa = (el) => (/^H[1-6]$/.test(el.tagName) ? el : el.classList?.contains('mw-heading') ? el.querySelector('h1,h2,h3,h4,h5,h6') : null);
    const tit = (h) => norm((h.querySelector('.mw-headline')?.textContent || h.textContent).replace(/\[modifica.*$/i, '').replace(/\s*\([^)]*\)\s*$/, ''));
    const figli = [...(c?.children || [])];
    const i = figli.findIndex((el) => { const h = testa(el); return h && tit(h) === chiave; });
    if (i >= 0) {
      const liv = Number(testa(figli[i]).tagName[1]);
      const out = [];
      for (const el of figli.slice(i + 1)) {
        const h = testa(el);
        if (h && Number(h.tagName[1]) <= liv) break;
        if (el.tagName === 'TABLE' || el.classList.contains('golarion-box')) continue;
        const t = el.textContent.replace(/\[modifica[^\]]*\]/gi, '').replace(/[ \t\r]+/g, ' ').trim();
        if (t) out.push(h ? `— ${t} —` : t);
      }
      return out.join('\n\n');
    }
    const li = [...(c?.querySelectorAll('li') || [])].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find((t) => norm(t).startsWith(chiave + ' (') || norm(t).startsWith(chiave + ':'));
    return li || '';
  };
  const TIPI_MIT = { Str: 'Straordinaria (Str)', Sop: 'Soprannaturale (Sop)', Mag: 'Magica (Mag)' };
  const infoMitica = (nome, pagina, tipo) => `<button class="btn-mini" data-azione="pf1-mit-info" data-nome="${esc(nome)}" data-pagina="${esc(pagina)}" data-tipo="${esc(tipo || '')}" title="Descrizione dal wiki">i</button>`;

  function sezioneMitica(p, d, c) {
    const id = p.id;
    const m = d.mitico;
    const dm = datiMitici(d);
    const g = dm.g;
    const per = MITICI.percorsi[m.percorso];
    const pagina = m.percorso ? paginaPercorso(m.percorso) : '';
    const { num, sel } = aiutanti(p, c);
    const testa = `<div class="pf-riga">
        <label>Categoria mitica ${num('mitico|grado', m.grado, 'min="0" max="10" data-ridisegna-pf1')}</label>
        <label>Percorso ${sel('mitico|percorso', [['', '—'], ...PERCORSI.map((x) => [x, x])], m.percorso, 'data-ridisegna-pf1')}</label>
        ${m.percorso ? `${infoMitica(m.percorso, pagina, '')}<span class="muto">+${PF_MITICI[m.percorso]} PF per categoria (+${g * PF_MITICI[m.percorso]} ora)</span>` : ''}
      </div>`;
    if (!g) return `${testa}<p class="muto pf-aiuto">Un personaggio diventa mitico al momento dell'ascensione (lo decide il GM): sceglie un percorso e ottiene la 1° categoria. Le categorie successive si raggiungono completando i cimenti.</p>${pannelloCimenti(p, d, dm)}`;

    // ---- Potere mitico e impulso ----
    const potere = `<div class="pf-riga mit-potere"><span>Potere mitico <b>${dm.max}</b> al giorno</span><span class="pf-pallini">${pallMitici(p, c)}</span>
        <span>Impulso <b>${dm.impeto}</b> ${`<button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="impeto" title="Tira: Impulso">🎲</button>`}</span>
        <span class="muto">Duro da uccidere: muore a <b>−${2 * (c.punteggio.COS ?? 10)}</b> PF</span>
        ${g >= 2 ? `<span class="muto">Iniziativa +${g} (già sommata)</span>` : ''}</div>`;

    // ---- Capacità base, categoria per categoria ----
    const righeBase = Array.from({ length: 10 }, (_, i) => {
      const cat = i + 1;
      const voci = BASE_MITICHE.filter((b) => b[0] === cat);
      const carSel = CAT_CAR.includes(cat) ? `<select data-pf1="mitico|car|${cat}" data-id="${id}" data-ridisegna-pf1 ${cat > g ? 'disabled' : ''}>${opz([['', '— +2 a… —'], ...CARS.map((s) => [s, `+2 ${NOMI_CAR[s]}`])], m.car?.[cat] || '')}</select>` : '';
      const talento = cat % 2 === 1 ? '<span class="mit-tal">talento mitico</span>' : '';
      return `<tr class="${cat <= g ? 'raggiunta' : 'futura'}${cat === g ? ' attuale' : ''}">
        <td><b>${cat}°</b></td>
        <td>${voci.map((b) => `<span class="mit-base" title="${esc(b[3])}">${esc(b[1])} ${infoMitica(titoloBase(b[1]), 'Eroi_Mitici', b[2])}</span>`).join(' ')}
          ${voci.length ? `<div class="muto mit-riass">${voci.map((b) => esc(b[3])).join(' · ')}</div>` : ''}</td>
        <td>${carSel}${talento}${CAT_CAR.includes(cat) && cat <= g && !m.car?.[cat] ? ' <span class="oltre">⚠ da scegliere</span>' : ''}</td>
        <td class="muto">${cat === 1 ? 'ascensione' : `${CIMENTI[cat]} ciment${CIMENTI[cat] > 1 ? 'i' : 'o'}`}</td></tr>`;
    }).join('');
    const base = `<h4>Capacità mitiche base</h4>
      <div class="prog-scorri"><table class="mit-tab"><thead><tr><th>Cat.</th><th>Capacità</th><th>Caratteristica / talento</th><th>Per salire</th></tr></thead><tbody>${righeBase}</tbody></table></div>`;

    // ---- Privilegi del percorso: scelta di 1° categoria e capacità di 10° ----
    const primo = per?.primo ? `<div class="mit-privilegio"><b>${esc(per.primo.nome)}</b> <small class="muto">(1° categoria, scelta definitiva)</small>
        <div class="mit-opzioni">${per.primo.opzioni.map((o) => `<label class="riv${m.primo === o.nome ? ' presa' : ''}"><input type="radio" name="mit-primo-${id}" data-pf1="mitico|primo" data-id="${id}" value="${esc(o.nome)}" data-ridisegna-pf1 ${m.primo === o.nome ? 'checked' : ''}>
          <span>${esc(o.nome)} <small class="muto">(${esc(o.tipo)})</small>${o.req.length ? `<small class="oltre"> ${esc(o.req.join(' '))}</small>` : ''}</span>${infoMitica(o.nome, pagina, o.tipo)}</label>`).join('')}</div>
        ${!m.primo ? '<p class="oltre pf-aiuto">⚠ Scegli una delle opzioni.</p>' : ''}</div>` : '';
    const decimo = per?.decimo ? `<div class="mit-privilegio ${g >= 10 ? '' : 'futura'}"><b>${esc(per.decimo.nome)}</b> <small class="muto">(${esc(per.decimo.tipo)}, ${g >= 10 ? 'ottenuto' : 'alla 10° categoria'})</small> ${infoMitica(per.decimo.nome, pagina, per.decimo.tipo)}</div>` : '';
    // ---- Talento Doppio Percorso: secondo percorso e il suo privilegio di 1° categoria (non quello di 10°) ----
    let doppio = '';
    if (haDoppioPercorso(d)) {
      const p2 = secondoPercorso(d);
      const per2 = MITICI.percorsi[p2];
      const pag2 = p2 ? paginaPercorso(p2) : '';
      doppio = `<div class="mit-privilegio mit-doppio"><b>Doppio Percorso</b> <small class="muto">(talento mitico: un secondo percorso, scelta definitiva)</small>
          <button class="btn-mini" data-azione="pf1-info-talento" data-nome="Doppio Percorso (Mitico)" title="Descrizione dal wiki">i</button>
          <div class="pf-riga"><label>Secondo percorso <select data-pf1="mitico|percorso2" data-id="${id}" data-ridisegna-pf1>${opz([['', '— scegli —'], ...PERCORSI.filter((x) => x !== m.percorso).map((x) => [x, x])], p2)}</select></label>
            ${p2 ? infoMitica(p2, pag2, '') : ''}</div>
          ${!p2 ? '<p class="oltre pf-aiuto">⚠ Scegli il secondo percorso: deve essere diverso da quello dell\'ascensione.</p>' : ''}
          ${per2?.primo ? `<div><b>${esc(per2.primo.nome)}</b> <small class="muto">(1° categoria del secondo percorso)</small>
            <div class="mit-opzioni">${per2.primo.opzioni.map((o) => `<label class="riv${m.primo2 === o.nome ? ' presa' : ''}"><input type="radio" name="mit-primo2-${id}" data-pf1="mitico|primo2" data-id="${id}" value="${esc(o.nome)}" data-ridisegna-pf1 ${m.primo2 === o.nome ? 'checked' : ''}>
              <span>${esc(o.nome)} <small class="muto">(${esc(o.tipo)})</small>${o.req.length ? `<small class="oltre"> ${esc(o.req.join(' '))}</small>` : ''}</span>${infoMitica(o.nome, pag2, o.tipo)}</label>`).join('')}</div>
            ${!m.primo2 ? '<p class="oltre pf-aiuto">⚠ Scegli una delle opzioni.</p>' : ''}</div>` : ''}
          ${p2 ? `<p class="muto pf-aiuto">Le capacità di percorso si possono scegliere dalle liste di ${esc(m.percorso)} e ${esc(p2)} (e dalle universali). Il privilegio di 10° categoria resta solo quello di ${esc(m.percorso)}.</p>` : ''}
        </div>`;
    }
    const privilegi = per ? `<h4>Privilegi del percorso: ${esc(m.percorso)}</h4>${primo}${decimo}${doppio}` : '<p class="oltre pf-aiuto">⚠ Scegli il percorso mitico.</p>';

    // ---- Capacità di percorso scelte ----
    const scelte = m.scelte || [];
    const percorsi = percorsiDi(d);
    const prese = scelte.map((s) => {
      const x = capacitaMitica(percorsi, s.nome);
      const uni = universale(s.nome);
      const pag = paginaCapacita(percorsi, s.nome);
      const daSecondo = !uni && secondoPercorso(d) && !(per?.capacita || []).some((c) => c.nome === s.nome);
      const sotto = s.nome === 'Potenziare Caratteristica'
        ? `<select data-pf1="mitico|scelte#${s.id}|car" data-id="${id}" data-ridisegna-pf1>${opz([['', '— caratteristica —'], ...CARS.filter((k) => k === s.car || !scelte.some((y) => y !== s && y.nome === s.nome && y.car === k)).map((k) => [k, `+2 ${NOMI_CAR[k]}`])], s.car || '')}</select>`
        : `<input data-pf1="mitico|scelte#${s.id}|dettaglio" data-id="${id}" value="${esc(s.dettaglio || '')}" placeholder="scelta / note (es. piano, scuola, nemico…)">`;
      return `<li class="mit-presa"><span><b>${esc(s.nome)}</b> <small class="muto">(${esc(x?.tipo || '')}${uni ? ', universale' : ''}${daSecondo ? `, ${esc(secondoPercorso(d))}` : ''}${x ? `, ${x.cat}° cat.` : ''}${s.cat ? `, presa alla ${s.cat}°` : ''})</small>
          ${x?.req?.length ? `<div class="muto mit-req">Requisito: ${esc(x.req.join(' '))}</div>` : ''}</span>
        ${sotto}${infoMitica(s.nome, pag, x?.tipo)}
        <button class="btn-x" data-azione="pf1-mit-togli" data-id="${id}" data-elem="${s.id}" title="Togli (la scelta normalmente non si cambia)">×</button></li>`;
    }).join('');
    const disponibile = (x) => x.cat <= g && quanteScelte(d, x.nome) < limiteMitica(x, g);
    const gruppo = (titolo, lista) => {
      const voci = lista.filter(disponibile);
      return voci.length ? `<optgroup label="${esc(titolo)}">${voci.map((x) => `<option value="${esc(x.nome)}">${esc(x.nome)} (${esc(x.tipo)})${x.req.length ? ' *' : ''}${quanteScelte(d, x.nome) ? ` — già ${quanteScelte(d, x.nome)}` : ''}</option>`).join('')}</optgroup>` : '';
    };
    const opzioni = percorsi.flatMap((k) => [1, 3, 6].map((cat) => gruppo(`${k} · ${cat}° categoria`, MITICI.percorsi[k].capacita.filter((x) => x.cat === cat)))).join('')
      + [1, 3, 6].map((cat) => gruppo(`Universali · ${cat}° categoria`, MITICI.universali.filter((x) => x.cat === cat))).join('');
    const nCap = scelte.length;
    const capacita = `<h4>Capacità di percorso <small class="${nCap > dm.capacitaDovute ? 'oltre' : 'muto'}">${nCap} / ${dm.capacitaDovute}</small>
        <small class="muto">una per categoria, dal percorso o universali · quelle di 3° e 6° categoria si sbloccano a quella categoria · * = ha un requisito</small></h4>
      ${prese ? `<ul class="mit-prese">${prese}</ul>` : '<p class="muto">Nessuna capacità di percorso scelta.</p>'}
      ${nCap < dm.capacitaDovute ? `<p class="oltre pf-aiuto">⚠ ${dm.capacitaDovute - nCap} capacità da scegliere.</p>` : ''}
      <div class="pf-riga"><select id="mit-scelta-${id}" class="pf-largo"><option value="">— scegli una capacità —</option>${opzioni}</select>
        <button class="btn-piccolo" data-azione="pf1-mit-prendi" data-id="${id}">Prendi</button>
        <button class="btn-mini" data-azione="pf1-mit-info-scelta" data-id="${id}" title="Leggi la descrizione della capacità scelta prima di prenderla">i</button></div>`;

    // ---- Talenti e incantesimi mitici ----
    const talMit = d.capacita.filter(talentoMitico);
    const talenti = `<h4>Talenti mitici <small class="${talMit.length > dm.talentiDovuti ? 'oltre' : 'muto'}">${talMit.length} / ${dm.talentiDovuti}</small></h4>
      <p class="muto pf-aiuto">Uno alla 1° categoria e uno ogni 2 (3°, 5°, 7°, 9°)${quanteScelte(d, 'Talento Mitico Extra') ? `, più ${quanteScelte(d, 'Talento Mitico Extra')} da Talento Mitico Extra` : ''}; al posto di un talento mitico si può prendere un talento normale. Si aggiungono nella sezione «Talenti e capacità» (filtro: solo mitici).
        ${talMit.length ? `<br>Presi: ${talMit.map((x) => esc(x.nome)).join(', ')}` : ''}</p>`;
    const incMit = dm.incMitici ? `<h4>Incantesimi mitici <small class="${(m.incantesimi || []).length > dm.incMitici ? 'oltre' : 'muto'}">${(m.incantesimi || []).length} / ${dm.incMitici}</small></h4>
      <p class="muto pf-aiuto">Pari alla categoria per ogni volta che si è presa «Incantesimi Mitici»; serve saper lanciare la versione normale. Si spende potere mitico per potenziarli.</p>
      ${(m.incantesimi || []).map((s) => `<div class="pf-riga"><input class="pf-largo" list="pf1-incantesimi-mitici" data-pf1="mitico|incantesimi#${s.id}|nome" data-id="${id}" value="${esc(s.nome || '')}" placeholder="Incantesimo" data-ridisegna-pf1>
        ${s.nome ? infoMitica(s.nome, `Incantesimi/${s.nome.replace(/ /g, '_')}`, '') : ''}
        <button class="btn-x" data-azione="pf1-mit-inc-togli" data-id="${id}" data-elem="${s.id}" title="Togli">×</button></div>`).join('')}
      <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-mit-inc" data-id="${id}">+ Incantesimo mitico</button></div>
      <datalist id="pf1-incantesimi-mitici">${d.incantatori.flatMap((inc) => (inc.incantesimi || []).map((s) => s.nome)).filter((v, i, a) => v && a.indexOf(v) === i).map((v) => `<option value="${esc(v)}">`).join('')}</datalist>` : '';

    return `${testa}${potere}${base}${privilegi}${capacita}${talenti}${incMit}${pannelloCimenti(p, d, dm)}
      <p class="muto pf-aiuto">Regole da Golarion Insider («Eroi Mitici» e pagine dei percorsi): le descrizioni complete si aprono con «i».</p>`;
  }
  // Cimenti: quanti ne servono per la prossima categoria, contatore e registro
  function pannelloCimenti(p, d, dm) {
    const id = p.id;
    const m = d.mitico;
    const g = dm.g;
    if (g >= 10) return '<h4>Cimenti</h4><p class="muto">Categoria massima raggiunta (10°).</p>';
    const serve = g === 0 ? 0 : CIMENTI[g + 1];
    const fatti = n(m.cimenti);
    const registro = (m.registro || []).map((r) => `<li><small class="muto">${r.cat ? `per la ${r.cat}°` : ''}</small> ${esc(r.testo)} <button class="btn-x" data-azione="pf1-mit-cim-togli" data-id="${id}" data-elem="${r.id}" title="Togli">×</button></li>`).join('');
    return `<h4>Cimenti ${g ? `<small class="muto">per la ${g + 1}° categoria: ${fatti} / ${serve}</small>` : ''}</h4>
      ${g ? `<div class="pf-riga mit-cimenti">
        <span class="pf-pallini">${Array.from({ length: serve }, (_, i) => `<span class="pallino${i < fatti ? ' pieno' : ''}"></span>`).join('')}</span>
        <input id="mit-cim-${id}" class="pf-largo" placeholder="Cimento completato (es. sconfitto il drago di Sandpoint)">
        <button class="btn-piccolo" data-azione="pf1-mit-cimento" data-id="${id}">+ Cimento</button>
        ${fatti >= serve ? `<button class="primario" data-azione="pf1-mit-sali" data-id="${id}">⬆ Sali alla ${g + 1}° categoria</button>` : ''}
      </div>` : '<p class="muto pf-aiuto">La 1° categoria si ottiene all\'ascensione: imposta la categoria a 1.</p>'}
      ${registro ? `<ul class="mit-registro">${registro}</ul>` : ''}
      <p class="muto pf-aiuto">Il GM decide cosa vale come cimento e può cambiarne il numero.</p>`;
  }

  // =====================================================================
  // Resistenze: energia, incantesimi (RI) e fortificazione contro critici e attacchi furtivi
  // Regole (wiki): fortificazione leggera 25%, moderata 50%, pesante 75%; resistenza all'energia 10 (migliorata 20,
  // superiore 30) per attacco; RI 13–19 dalle armature. Né la RI né le resistenze allo stesso tipo si sommano: vale la più alta.
  // =====================================================================
  const ENERGIE = [['acido', 'Acido', '🧪'], ['elettricita', 'Elettricità', '⚡'], ['freddo', 'Freddo', '❄️'], ['fuoco', 'Fuoco', '🔥'], ['sonoro', 'Sonoro', '🔊']];
  const FORTIFICAZIONI = [[25, 'Leggera (25%)'], [50, 'Moderata (50%)'], [75, 'Pesante (75%)'], [100, 'Totale (immune ai critici)']];
  const TIPI_RES = [...ENERGIE.map(([k, nome]) => [k, `Resistenza: ${nome.toLowerCase()}`]), ['ri', 'Resistenza agli incantesimi (RI)'], ['fortificazione', 'Fortificazione']];
  // Fonti automatiche: armature e scudi indossati, creati nell'officina o con la capacità scritta nel nome
  function fontiAutomatiche(d) {
    const out = [];
    // Resistenze all'energia date dalla razza (razze del master)
    // (non quelle del tratto sostituito da un tratto alternativo; più quelle date dai tratti alternativi scelti)
    const viaTratti = sostituitiDa(d);
    for (const [tipo, valore, tratto] of razzaDi(d)?.resistenze || []) if (!viaTratti.has(chiaveTratto(tratto))) out.push({ id: `auto-razza-${tipo}`, nome: `${tratto} (razza)`, tipo, valore, auto: true });
    for (const a of alternativiScelti(d)) for (const [tipo, valore] of a.resistenze || []) out.push({ id: `auto-razza-${tipo}`, nome: `${a.nome} (razza)`, tipo, valore, auto: true });
    const riMon = livelloClasse(d, 'Monaco') >= 13 ? monacoDi(d).ri : 0; // Anima Adamantina
    out.push(...resistenzeNatura(d));
    if (riMon) out.push({ id: 'auto-monaco-ri', nome: 'Anima Adamantina (Monaco)', tipo: 'ri', valore: riMon, auto: true });
    // Mastro Chimico con Mutageno Draconico, in forma mutagena: resistenza 20 all'energia del drago scelto
    const drago = livMC(d) && d.alchimista?.mutageno?.attivo && avanzatoMC(d, 'Mutageno Draconico') ? DRAGHI_MC.find((x) => x[0] === d.chimico?.drago) : null;
    if (drago) out.push({ id: 'auto-mc-drago', nome: `Mutageno Draconico (${drago[0]})`, tipo: drago[1], valore: 20, auto: true });
    // Bonus di classe preferita che danno resistenza all'energia (il tipo si sceglie nella sezione «Classe preferita»)
    for (const p of prefPrese(d).filter((x) => x.x.e?.tipo === 'resistenza' && x.tot)) {
      const tipo = p.x.e.energia || p.scelta;
      if (ENERGIE.some((e) => e[0] === tipo)) out.push({ id: `auto-pref-${p.classe}-${p.i}`, nome: `Classe preferita (${p.classe})`, tipo, valore: p.tot, auto: true });
    }
    for (const x of (d.creazioni || []).filter((y) => y.crescita)) {
      const o = d.oggetti.find((y) => y.creazioneId === x.id);
      const indossato = o && (window.Luoghi ? window.Luoghi.tipoDi(o.dove, d).k : o.dove) === 'indossato';
      if (!indossato) continue;
      for (const [k] of ENERGIE) {
        const v = Math.max(0, ...poteriCrescita(d, x).attivi.filter((r) => r['en_' + k]).map((r) => n(r.resistenza)));
        if (v) out.push({ id: `auto-cr-${x.id}-${k}`, nome: x.nome || 'oggetto', tipo: k, valore: v, auto: true });
      }
    }
    for (const a of d.armature.filter((x) => x.indossata)) {
      const x = a.creazioneId ? (d.creazioni || []).find((y) => y.id === a.creazioneId) : null;
      const caps = [...(x?.capacita || []), a.nome || ''];
      const nome = a.nome || x?.nome || 'armatura';
      const visti = new Set();
      for (const c of caps) {
        const t = norm(c);
        let m;
        if ((m = t.match(/fortificazione\s*\(?(leggera|moderata|media|pesante)/))) {
          const v = { leggera: 25, moderata: 50, media: 50, pesante: 75 }[m[1]];
          if (!visti.has('f')) out.push({ id: `auto-f-${a.id}`, nome, tipo: 'fortificazione', valore: v, auto: true });
          visti.add('f');
        }
        if ((m = t.match(/resistenza agli incantesimi\s*\(?(\d+)/))) {
          if (!visti.has('ri')) out.push({ id: `auto-ri-${a.id}`, nome, tipo: 'ri', valore: Number(m[1]), auto: true });
          visti.add('ri');
        }
        if (/resistenza all'energia/.test(t) && x && !visti.has('e')) {
          visti.add('e');
          const v = /superiore/.test(t) ? 30 : /migliorata/.test(t) ? 20 : 10;
          out.push({ id: `auto-e-${a.id}`, nome, tipo: ENERGIE.some((e) => e[0] === x.energia) ? x.energia : '', valore: v, auto: true, creazione: x.id });
        }
      }
    }
    return out;
  }
  // Totali: per ogni tipo vale la fonte più alta (le immunità battono tutto)
  function resistenzeDi(d) {
    const fonti = [...fontiAutomatiche(d), ...(d.resistenze?.fonti || [])];
    const migliore = (tipo) => {
      const tutte = fonti.filter((f) => f.tipo === tipo);
      const immune = tutte.find((f) => f.immune);
      if (immune) return { valore: Infinity, immune: true, fonte: immune.nome, tutte };
      const top = tutte.reduce((a, f) => (n(f.valore) > n(a?.valore) ? f : a), null);
      return { valore: top ? n(top.valore) : 0, immune: false, fonte: top?.nome || '', tutte };
    };
    const energia = Object.fromEntries(ENERGIE.map(([k]) => [k, migliore(k)]));
    const ri = migliore('ri');
    const fort = migliore('fortificazione');
    return { fonti, energia, ri, fort: { ...fort, valore: Math.min(100, fort.valore) } };
  }
  const testoRes = (r) => (r.immune ? 'immune' : r.valore ? String(r.valore) : '—');
  function sezioneResistenze(p, d, c) {
    const id = p.id;
    const R = resistenzeDi(d);
    const chip = (icona, nome, r, suffisso = '') => `<div class="res-chip${r.immune || r.valore ? ' attiva' : ''}" title="${esc(r.fonte ? `da ${r.fonte}${r.tutte.length > 1 ? ` (${r.tutte.length} fonti: vale la più alta)` : ''}` : 'nessuna fonte')}">
        <span>${icona} ${esc(nome)}</span><b>${r.immune ? 'immune' : r.valore ? `${r.valore}${suffisso}` : '—'}</b></div>`;
    const riassunto = `<div class="res-griglia">
        ${ENERGIE.map(([k, nome, ic]) => chip(ic, nome, R.energia[k])).join('')}
        ${chip('✨', 'RI', R.ri)}
        ${chip('🛡', 'Fortificazione', R.fort, '%')}
      </div>
      ${R.fort.valore ? `<div class="pf-riga res-fort"><span>Quando subisci un <b>colpo critico</b> o un <b>attacco furtivo</b>: con ${R.fort.valore >= 100 ? 'fortificazione totale è sempre negato' : `${R.fort.valore}% di probabilità viene negato e il danno si tira normalmente`}.</span>
        ${R.fort.valore < 100 ? `<button class="btn-piccolo" data-azione="pf1-fortificazione" data-id="${id}">🎲 Tira la fortificazione (d%)</button>` : ''}</div>` : ''}
      <p class="muto pf-aiuto">Resistenza all'energia: ignora quel numero di danni del tipo per ogni attacco. RI: chi lancia un incantesimo su di te deve fare 1d20 + livello dell'incantatore almeno pari alla RI${R.ri.valore ? ` (${R.ri.valore})` : ''}. Fonti dello stesso tipo non si sommano: vale la più alta.</p>`;
    const auto = R.fonti.filter((f) => f.auto).map((f) => `<div class="pf-riga res-fonte auto">
        <span class="res-auto">automatica</span><b>${esc(f.nome)}</b>
        <span>${f.tipo === 'fortificazione' ? `Fortificazione ${f.valore}%` : f.tipo === 'ri' ? `RI ${f.valore}` : `Resistenza all'energia ${f.valore}`}</span>
        ${f.creazione ? `<label>tipo <select data-pf1="creazioni#${f.creazione}|energia" data-id="${id}" data-ridisegna-pf1>${opz([['', '— quale energia? —'], ...ENERGIE.map(([k, nome]) => [k, nome])], f.tipo)}</select></label>${!f.tipo ? '<span class="oltre">⚠ scegli il tipo</span>' : ''}` : ''}
      </div>`).join('');
    const manuali = (d.resistenze.fonti || []).map((f) => {
      const P = (k) => `resistenze|fonti#${f.id}|${k}`;
      const energia = ENERGIE.some((e) => e[0] === f.tipo);
      return `<div class="pf-riga res-fonte">
        <input class="pf-largo" data-pf1="${P('nome')}" data-id="${id}" value="${esc(f.nome || '')}" placeholder="Fonte (es. razza, incantesimo, anello)">
        <select data-pf1="${P('tipo')}" data-id="${id}" data-ridisegna-pf1>${opz(TIPI_RES, f.tipo)}</select>
        ${f.tipo === 'fortificazione'
          ? `<select data-pf1="${P('valore')}" data-id="${id}" data-tipo="numero" data-ridisegna-pf1>${opz(FORTIFICAZIONI.map(([v, t]) => [v, t]), n(f.valore) || 25)}</select>`
          : `<label>${f.tipo === 'ri' ? 'RI' : 'Valore'} <input type="number" class="pf-corto" min="0" data-pf1="${P('valore')}" data-id="${id}" data-tipo="numero" value="${esc(f.valore ?? '')}" data-ridisegna-pf1 ${f.immune ? 'disabled' : ''}></label>`}
        ${energia ? `<label class="pf-chk"><input type="checkbox" data-pf1="${P('immune')}" data-id="${id}" ${f.immune ? 'checked' : ''} data-ridisegna-pf1> immunità</label>` : ''}
        <button class="btn-x" data-azione="pf1-rimuovi" data-id="${id}" data-lista="resistenze|fonti" data-elem="${f.id}" title="Togli">×</button></div>`;
    }).join('');
    return `${riassunto}
      ${auto ? `<h4>Dall'equipaggiamento indossato</h4>${auto}` : ''}
      <h4>Altre fonti</h4>${manuali || '<p class="muto">Nessuna: aggiungi razza, incantesimi (es. Resistere all\'Energia), oggetti, capacità di classe…</p>'}
      <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-res-aggiungi" data-id="${id}">+ Resistenza</button>
        <span class="muto">Le armature e gli scudi indossati con Fortificazione, Resistenza agli Incantesimi o Resistenza all'Energia (creati nell'officina o con la capacità nel nome) si contano da soli.</span></div>`;
  }

  // Cariche di una bacchetta creata, con il tasto per usarne una
  const caricheBacchetta = (id, x, cv) => `<span class="off-cariche${cv.cariche ? '' : ' oltre'}" title="${cv.cariche ? 'Cariche rimaste' : 'Scarica: ora è un bastoncino senza valore'}">🪄 <b>${cv.cariche}</b>/50
    <button class="btn-mini" data-azione="pf1-off-carica" data-id="${id}" data-off="${x.id}"${cv.cariche ? '' : ' disabled'} title="Usa una carica${cv.oi?.pw.nome ? `: ${esc(cv.oi.pw.nome)}` : ''}">−1</button></span>`;
  // Immagine di un oggetto creato: salvata ridotta dentro i dati (data URL)
  const immagineOk = (s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s);
  function sezioneOfficina(p, d, c) {
    const id = p.id;
    const { num, campo, sel, chk } = aiutanti(p, c);
    const lista = d.creazioni || [];
    const STATI_OGG = { integro: 'integro', rotto: '⚠ rotto', distrutto: '✖ distrutto', indistruttibile: '♾ indistruttibile' };
    const schede = lista.map((x) => {
      const cv = calcolaCreazione(x, d);
      const aperta = officinaAperta === x.id;
      const catNome = CATEGORIE_OGG.find((k) => k[0] === x.categoria)?.[1] || '';
      const titolo = `${esc(x.nome || 'Oggetto senza nome')}${cv.bonusTot && ['arma', 'munizioni', 'armatura', 'scudo'].includes(x.categoria) ? ` <small>+${cv.pot}${cv.bonusCap ? ` (tot. +${cv.bonusTot})` : ''}</small>` : ''}`;
      const riassunto = `<div class="off-testa">
          ${immagineOk(x.immagine) ? `<button class="off-mini" data-azione="pf1-off-immagine-vedi" data-id="${id}" data-off="${x.id}" title="Ingrandisci"><img src="${x.immagine}" alt=""></button>` : ''}
          <span class="off-cat">${esc(catNome)}</span><b class="off-nome">${titolo}</b>
          <span class="off-rar off-${x.rarita}">${esc(RARITA_OGG.find((r) => r[0] === x.rarita)?.[1] || '')}</span>
          <span class="muto">${cv.artefatto ? 'non acquistabile' : `prezzo <b>${fmtMo(cv.prezzo)}</b>${x.rarita !== 'normale' ? ` · costo di creazione ${fmtMo(cv.costo)}` : ''}`}</span>
          ${cv.cariche != null ? caricheBacchetta(id, x, cv) : ''}
          ${cv.durezza != null || cv.artefatto ? `<span class="muto">${cv.artefatto ? '' : `durezza <b>${cv.durezza ?? '—'}</b> · PF <b>${cv.pfAtt ?? '—'}/${cv.pf ?? '—'}</b> · `}<span class="off-stato off-${cv.stato}">${STATI_OGG[cv.stato] || ''}</span></span>` : ''}
          <button class="btn-piccolo" data-azione="pf1-off-apri" data-id="${id}" data-off="${x.id}">${aperta ? 'Chiudi' : '✏️ Modifica'}</button>
          <button class="btn-x" data-azione="pf1-off-togli" data-id="${id}" data-off="${x.id}" title="Elimina l'oggetto creato">×</button>
        </div>`;
      if (!aperta) return `<div class="off-scheda">${riassunto}${riassuntoCrescita(d, x)}</div>`;
      const P = (k) => `creazioni#${x.id}|${k}`;
      const armaArmatura = ['arma', 'munizioni', 'armatura', 'scudo'].includes(x.categoria);
      const spell = ['pozione', 'pergamena', 'bacchetta'].includes(x.categoria);
      const disponibili = capacitaPer(x.categoria, x).filter((k) => !(x.capacita || []).includes(k[0]));
      const capHtml = armaArmatura ? `<h4>Potenziamento e capacità speciali</h4>
        <div class="pf-riga">
          <label title="${cv.artefatto ? 'Gli artefatti possono arrivare a +6' : 'Massimo +5 (+6 solo per gli artefatti)'}">Potenziamento ${sel(P('potenziamento'), cv.artefatto || n(x.potenziamento) > 5 ? OPZ_MAGIA_ART : OPZ_MAGIA, x.potenziamento ?? '', 'data-ridisegna-pf1')}</label>
          ${x.categoria === 'arma' ? `<label title="Che arma è: danni, critico, talenti e gruppi di armi vengono da qui">Arma base ${sel(P('base'), opzioniArmaBase(), x.base || '', 'data-ridisegna-pf1')}</label>` : ''}
          ${x.categoria === 'arma' && !x.base ? `<label class="pf-chk">${chk(P('distanza'), x.distanza, 'data-ridisegna-pf1')} arma a distanza</label>` : ''}
          ${x.categoria === 'armatura' ? `<label title="Bonus di armatura dell'armatura normale (es. cotta di maglia 6)">Bonus armatura base ${num(P('bonusBase'), x.bonusBase, 'min="0" data-ridisegna-pf1')}</label>` : ''}
          ${x.categoria === 'scudo' ? `<label title="Bonus di scudo normale (es. scudo pesante 2)">Bonus scudo base ${num(P('bonusBase'), x.bonusBase, 'min="0" data-ridisegna-pf1')}</label>` : ''}
          <span class="muto">bonus totale <b class="${cv.bonusTot > 10 ? 'oltre' : ''}">+${cv.bonusTot}</b> / +10</span>
        </div>
        <div class="off-caps">${cv.caps.map((k) => `<span class="chip">${esc(k[0])} <small>${k[1] ? `+${k[1]}` : fmtMo(k[2])}</small><button class="chip-x" data-azione="pf1-off-cap-togli" data-id="${id}" data-off="${x.id}" data-nome="${esc(k[0])}" title="Togli">×</button></span>`).join('') || '<span class="muto">Nessuna capacità speciale.</span>'}</div>
        <div class="pf-riga"><select id="off-cap-${x.id}"><option value="">— aggiungi capacità speciale (${disponibili.length}) —</option>${[1, 2, 3, 4, 5, 0].map((b) => {
          const voci = disponibili.filter((k) => k[1] === b);
          return voci.length ? `<optgroup label="${b ? `Bonus +${b}` : 'Prezzo fisso'}">${voci.map((k) => `<option value="${esc(k[0])}">${esc(k[0])}${b ? '' : ` (${fmtMo(k[2])})`}</option>`).join('')}</optgroup>` : '';
        }).join('')}</select>
          <button class="btn-piccolo" data-azione="pf1-off-cap" data-id="${id}" data-off="${x.id}">Aggiungi</button>
          <button class="btn-mini" data-azione="pf1-off-cap-info" data-off="${x.id}" data-cat="${x.categoria}" title="Descrizione della capacità scelta dal wiki">i</button></div>` : '';
      const effHtml = !armaArmatura && !spell ? `<h4>Effetti sulla scheda <small class="muto">bonus che l'oggetto dà a chi lo indossa</small></h4>
        ${(x.effetti || []).map((e, i) => `<div class="pf-riga">
          ${sel(`creazioni#${x.id}|effetti|${i}|bersaglio`, [['', '— a cosa —'], ...BERSAGLI.map((b) => [b[0], b[1]]), ...ctx.regDi(p).abilita.map((a) => ['abil:' + a.nome, 'Abilità: ' + a.nome])], e.bersaglio || '', 'data-ridisegna-pf1')}
          <label>Valore ${num(`creazioni#${x.id}|effetti|${i}|valore`, e.valore, 'data-ridisegna-pf1')}</label>
          ${sel(`creazioni#${x.id}|effetti|${i}|tipo`, TIPI_BONUS.map((t) => [t, t]), e.tipo || 'senza tipo', 'data-ridisegna-pf1')}
          <span class="muto">${prezzoEffetto(e) ? fmtMo(prezzoEffetto(e)) : ''}</span>
          <button class="btn-x" data-azione="pf1-off-riga-togli" data-id="${id}" data-off="${x.id}" data-lista="effetti" data-i="${i}" title="Togli">×</button></div>`).join('')}
        <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-off-riga" data-id="${id}" data-off="${x.id}" data-lista="effetti">+ Effetto</button>
          <span class="muto">es. Anello di protezione: CA +2 deviazione · Mantello della resistenza: TS +1 resistenza</span></div>
        <h4>Talenti conferiti <small class="muto">chi indossa l'oggetto ha il talento (anche senza i prerequisiti)</small></h4>
        ${(x.talenti || []).map((t, i) => `<div class="pf-riga">
          <input list="pf1-talenti-oggetto" data-pf1="creazioni#${x.id}|talenti|${i}|nome" data-id="${id}" value="${esc(t.nome || '')}" placeholder="nome del talento" class="pf-largo" data-ridisegna-pf1>
          ${sel(`creazioni#${x.id}|talenti|${i}|quando`, [['sempre', 'sempre attivo (10.000 mo)'], ['situazioni', 'solo in certe situazioni (4.000 mo)']], t.quando || 'sempre', 'data-ridisegna-pf1')}
          <label title="Lascia vuoto per il prezzo indicato; scrivi un valore se il master decide diversamente">prezzo ${num(`creazioni#${x.id}|talenti|${i}|prezzo`, t.prezzo, 'min="0" placeholder="auto" data-ridisegna-pf1')}</label>
          <span class="muto">${prezzoTalento(t) ? fmtMo(prezzoTalento(t)) : ''}</span>
          <button class="btn-x" data-azione="pf1-off-riga-togli" data-id="${id}" data-off="${x.id}" data-lista="talenti" data-i="${i}" title="Togli">×</button></div>`).join('')}
        <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-off-riga" data-id="${id}" data-off="${x.id}" data-lista="talenti">+ Talento</button>
          <span class="muto">La tabella dei prezzi non ha i talenti: il prezzo viene dagli oggetti ufficiali che li danno (es. Maschera del Figlio della Terra, 10.000 mo; Amuleto del Pugno del Giusto, solo quando punisce, 4.000 mo).</span></div>
        ${(x.talenti || []).length ? `<datalist id="pf1-talenti-oggetto">${TALENTI.voci.map((t) => `<option value="${esc(t.nome)}">`).join('')}</datalist>` : ''}` : '';
      // Oggetti che crescono con il livello di chi li porta (reliquie): una riga per livello, con potere, bonus e resistenze
      const opzBersagli = [['', '— nessun bonus —'], ...BERSAGLI.filter((b) => !SPECIALI.has(b[0])).map((b) => [b[0], b[1]]), ...ctx.regDi(p).abilita.map((a) => ['abil:' + a.nome, 'Abilità: ' + a.nome])];
      const cr = poteriCrescita(d, x);
      const crescitaHtml = !armaArmatura && !spell ? `<h4>Cresce con il livello <small class="muto">poteri che si risvegliano quando chi lo porta sale di livello (reliquie)</small></h4>
        <label class="pf-chk">${chk(P('crescita'), x.crescita, 'data-ridisegna-pf1')} l'oggetto acquisisce poteri con il livello del personaggio</label>
        ${x.crescita ? `<div class="off-crescita">
          ${(x.livelli || []).map((r, i) => {
            const L = (k) => `creazioni#${x.id}|livelli|${i}|${k}`;
            const attivo = n(r.livello) && n(r.livello) <= cr.liv;
            return `<div class="off-cr-riga${attivo ? ' attiva' : ''}">
              <label class="off-cr-liv" title="Livello (o DV) del personaggio da cui vale">${num(L('livello'), r.livello, 'min="1" max="20" class="pf-corto" data-ridisegna-pf1')}°</label>
              ${campo(L('testo'), r.testo, 'placeholder="Potere (es. Eludere, Sostentamento, Accumula Incantesimi 10)" class="pf-largo off-cr-testo"')}
              <span class="off-cr-bonus">${sel(L('bersaglio'), opzBersagli, r.bersaglio || '', 'data-ridisegna-pf1')}
                ${r.bersaglio ? `<label>+${num(L('valore'), r.valore, 'class="pf-corto" data-ridisegna-pf1')}</label>${sel(L('tipo'), TIPI_BONUS.map((t) => [t, t]), r.tipo || 'senza tipo', 'data-ridisegna-pf1')}` : ''}</span>
              <span class="off-cr-res" title="Resistenza all'energia data da questa riga">res.
                ${ENERGIE.map(([k, nome, ic]) => `<label class="pf-chk" title="${nome}">${chk(L('en_' + k), r['en_' + k], 'data-ridisegna-pf1')}${ic}</label>`).join('')}
                ${num(L('resistenza'), r.resistenza, 'min="0" class="pf-corto" placeholder="5" data-ridisegna-pf1')}</span>
              <span class="off-cr-stato">${attivo ? '✓ attivo' : 'non ancora'}</span>
              <button class="btn-x" data-azione="pf1-off-riga-togli" data-id="${id}" data-off="${x.id}" data-lista="livelli" data-i="${i}" title="Togli">×</button></div>`;
          }).join('') || '<p class="muto">Nessun potere: aggiungi una riga per ogni livello.</p>'}
          <div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-off-riga" data-id="${id}" data-off="${x.id}" data-lista="livelli">+ Livello</button>
            <span class="muto">Livello del personaggio ora: <b>${cr.liv}</b>. Valgono le righe fino a quel livello; tra bonus dello stesso tipo (es. resistenza ai TS +1, +2, +3) e tra resistenze alla stessa energia conta il più alto. Bonus e resistenze valgono quando l'oggetto è indossato.</span></div>
        </div>` : ''}` : '';
      const potHtml = `<h4>${spell ? 'Incantesimo contenuto' : 'Poteri'} <small class="muto">${spell ? '' : 'capacità magiche dell\'oggetto'}</small></h4>
        ${(x.poteri || []).map((pw, i) => `<div class="off-potere">
          <div class="pf-riga">
            ${campo(`creazioni#${x.id}|poteri|${i}|nome`, pw.nome, `placeholder="${spell ? 'Incantesimo (es. Cura Ferite Leggere)' : 'Nome del potere o incantesimo'}" class="pf-largo" list="pf1-incantesimi-nomi"`)}
            <label title="${spell && cv.oi?.inc && cv.oi.livAuto != null ? `Dalla lista di ${esc(cv.oi.inc.classe)}: ${cv.oi.livAuto}° livello (vuoto = questo)` : 'Livello dell\'incantesimo'}">Liv. incantesimo ${num(`creazioni#${x.id}|poteri|${i}|livInc`, pw.livInc, `min="0" max="9" placeholder="${spell && cv.oi?.livAuto != null ? cv.oi.livAuto : ''}" data-ridisegna-pf1`)}</label>
            ${spell ? '' : `<label>Attivazione ${sel(`creazioni#${x.id}|poteri|${i}|attivazione`, ATTIVAZIONI.slice(0, 3).map((a) => [a[0], a[1]]), pw.attivazione || 'continuo', 'data-ridisegna-pf1')}</label>
            <label title="Cariche o usi al giorno (vuoto = illimitato)">${pw.attivazione === 'cariche' ? 'Cariche' : 'Usi/giorno'} ${num(`creazioni#${x.id}|poteri|${i}|cariche`, pw.cariche, 'min="0" data-ridisegna-pf1')}</label>
            ${(pw.attivazione || 'continuo') === 'continuo' ? `<label>${sel(`creazioni#${x.id}|poteri|${i}|durata`, DURATE_POTERE, pw.durata || '', 'data-ridisegna-pf1')}</label>` : ''}`}
            <label title="Costo della componente materiale dell'incantesimo (mo)">Componente ${num(`creazioni#${x.id}|poteri|${i}|componente`, pw.componente, 'min="0" data-ridisegna-pf1')}</label>
            ${spell ? '' : `<span class="muto">${fmtMo(prezzoPotere(pw, x.li))}</span>`}
            <button class="btn-x" data-azione="pf1-off-riga-togli" data-id="${id}" data-off="${x.id}" data-lista="poteri" data-i="${i}" title="Togli">×</button>
          </div>
          ${campo(`creazioni#${x.id}|poteri|${i}|descrizione`, pw.descrizione, 'placeholder="Cosa fa, come si attiva…" class="off-descr"')}
        </div>`).join('')}
        ${spell && cv.oi?.v ? `<p class="muto pf-aiuto">${cv.oi.inc ? `Dalla lista di ${esc(cv.oi.inc.classe)}: ${cv.oi.livAuto}° livello` : `Non è nella lista di ${esc(cv.oi.incs.map((i) => i.classe).join(', ') || 'nessuna classe del personaggio')}`}${x.categoria === 'bacchetta' ? ' · 50 cariche, ogni carica lancia l\'incantesimo una volta (attivazione di incantesimo, azione standard che non provoca attacchi di opportunità)' : ''}</p>` : ''}
        ${spell && x.poteri.length ? '' : `<div class="pf-piede"><button class="btn-piccolo" data-azione="pf1-off-riga" data-id="${id}" data-off="${x.id}" data-lista="poteri">+ ${spell ? 'Incantesimo' : 'Potere'}</button></div>`}`;
      const formeOpz = x.categoria === 'arma' ? Object.keys(FORME_ARMA) : x.categoria === 'scudo' ? Object.keys(FORME_SCUDO) : [];
      const durHtml = `<h4>Durezza e punti ferita</h4>
        ${cv.artefatto ? '<p class="muto pf-aiuto">Gli artefatti non si distruggono con i mezzi normali: ognuno ha un modo specifico per essere distrutto (scrivilo nelle note).</p>' : `<div class="pf-riga">
          ${formeOpz.length ? `<label>Forma ${sel(P('forma'), [['', '— scegli —'], ...formeOpz.map((f) => [f, f])], x.forma || '', 'data-ridisegna-pf1')}</label>` : ''}
          <label title="${x.categoria === 'armatura' ? 'La durezza delle armature dipende dal materiale' : 'Materiale (cambia la durezza)'}">Materiale ${sel(P('sostanza'), [['', '—'], ...Object.keys(SOSTANZE).map((s) => [s, s])], x.sostanza || '', 'data-ridisegna-pf1')}</label>
          ${!formeOpz.length && x.categoria !== 'armatura' ? `<label title="Spessore in cm (i PF delle sostanze sono per 2,5 cm)">Spessore cm ${num(P('spessore'), x.spessore, 'step="0.5" min="0" placeholder="2,5" data-ridisegna-pf1')}</label>` : ''}
          ${x.categoria !== 'armatura' ? `<label>Taglia ${sel(P('taglia'), ORDINE_TAGLIE.map((t) => [t, t]), x.taglia || 'Media', 'data-ridisegna-pf1')}</label>` : ''}
          <span>Durezza <b>${cv.durezza ?? '—'}</b> · PF <b>${cv.pf ?? '—'}</b></span>
          <label>PF attuali ${num(P('pfAttuali'), x.pfAttuali, `min="0" placeholder="${cv.pf ?? ''}" data-ridisegna-pf1`)}</label>
          <span class="off-stato off-${cv.stato}">${STATI_OGG[cv.stato] || ''}</span>
        </div>
        <p class="muto pf-aiuto">${esc(cv.origine)}${cv.pot && armaArmatura ? ` · +${2 * cv.pot} durezza e +${10 * cv.pot} PF per il potenziamento +${cv.pot}` : ''}${x.categoria !== 'armatura' && (x.taglia || 'Media') !== 'Media' ? ' · PF moltiplicati o divisi per 2 per ogni taglia di differenza dalla Media' : ''} · a metà PF o meno l'oggetto è rotto, a 0 è distrutto${cv.ts != null ? ` · TS dell'oggetto magico <b>+${cv.ts}</b> (2 + ½ LI)` : ''}</p>`}`;
      return `<div class="off-scheda aperta">${riassunto}
        <div class="off-editor">
          <div class="off-immagine">
            <button class="off-img-box" data-azione="pf1-off-immagine" data-id="${id}" data-off="${x.id}" title="${immagineOk(x.immagine) ? 'Cambia immagine' : 'Aggiungi un\'immagine dell\'oggetto'}">
              ${immagineOk(x.immagine) ? `<img src="${x.immagine}" alt="">` : '<span>🖼<br><small>Aggiungi immagine</small></span>'}</button>
            ${immagineOk(x.immagine) ? `<button class="btn-mini" data-azione="pf1-off-immagine-togli" data-id="${id}" data-off="${x.id}" title="Togli l'immagine">×</button>` : ''}
          </div>
          <div class="pf-riga">
            <label class="off-largo">Nome ${campo(P('nome'), x.nome, 'placeholder="es. Lama del Crepuscolo" class="pf-largo" data-ridisegna-pf1')}</label>
            <label>Tipo ${sel(P('categoria'), CATEGORIE_OGG, x.categoria, 'data-ridisegna-pf1')}</label>
            <label>Natura ${sel(P('rarita'), RARITA_OGG, x.rarita, 'data-ridisegna-pf1')}</label>
          </div>
          <div class="pf-riga">
            ${x.rarita !== 'normale' ? `<label title="Livello dell'incantatore con cui è stato fatto">LI ${num(P('li'), x.li, `min="1" max="20" placeholder="${cv.liMin || ''}" data-ridisegna-pf1`)}</label>` : ''}
            <label title="Livello del personaggio quando l'ha creato">Creato al livello ${num(P('livelloCreazione'), x.livelloCreazione, 'min="1" max="20"')}</label>
            <label>Creato da ${campo(P('creatore'), x.creatore, 'placeholder="PG o master"')}</label>
            <label>Peso kg ${num(P('peso'), x.peso, 'step="0.1" min="0" data-ridisegna-pf1')}</label>
            ${!armaArmatura && !spell && x.rarita !== 'normale' ? `<label class="pf-chk" title="Occupa uno slot del corpo (anello, testa, collo…): se no, il prezzo raddoppia">${chk(P('slot'), x.slot, 'data-ridisegna-pf1')} occupa uno slot</label>` : ''}
          </div>
          ${x.categoria === 'bacchetta' && x.rarita !== 'normale' ? `<div class="pf-riga"><label title="Una bacchetta nuova ha 50 cariche">Cariche rimaste ${num(P('cariche'), x.cariche, 'min="0" max="50" placeholder="50" data-ridisegna-pf1')} / 50</label></div>` : ''}
          ${cv.liMin && x.rarita !== 'normale' && x.li !== '' && x.li != null && n(x.li) < cv.liMin ? `<p class="oltre pf-aiuto">${esc(cv.liMotivo)}</p>` : ''}
          ${x.rarita === 'normale' ? '' : capHtml + effHtml + crescitaHtml + potHtml}
          ${durHtml}
          <h4>Prezzo e costo</h4>
          <div class="pf-riga">
            <label title="${armaArmatura ? 'Prezzo dell\'arma/armatura normale' : 'Valore aggiunto (es. gemme, oggetto di base)'}">Prezzo base ${num(P('prezzoBase'), x.prezzoBase, 'min="0" data-ridisegna-pf1')} mo</label>
            ${x.rarita !== 'normale' && !cv.artefatto ? `<label class="pf-chk">${chk(P('richiedeAbilita'), x.richiedeAbilita, 'data-ridisegna-pf1')} richiede un'abilità (−10%)</label>
            <label class="pf-chk">${chk(P('richiedeClasse'), x.richiedeClasse, 'data-ridisegna-pf1')} solo per una classe o un allineamento (−30%)</label>
            <label title="Componenti materiali aggiuntive spese nella creazione">Componenti extra ${num(P('componenti'), x.componenti, 'min="0" data-ridisegna-pf1')} mo</label>` : ''}
            <label title="Lascia vuoto per il calcolo automatico">Prezzo deciso a mano ${num(P('prezzoManuale'), x.prezzoManuale, 'min="0" placeholder="auto" data-ridisegna-pf1')}</label>
          </div>
          <div class="off-prezzo">${cv.artefatto ? '<b>Artefatto</b>: non si può comprare né creare con i mezzi dei mortali.' : `Prezzo di mercato <b>${fmtMo(cv.prezzo)}</b>${x.rarita !== 'normale' ? ` · costo di creazione <b>${fmtMo(cv.costo)}</b> (metà della parte magica + oggetto base e componenti)${cv.tempo ? ` · tempo <b>${cv.tempo}</b>` : ''} · vendita ${fmtMo(cv.valore / 2)}${cv.cariche != null && cv.cariche < 50 ? ` (${cv.cariche} cariche su 50)` : ''}` : ''}`}
            ${cv.dettaglio.length ? `<div class="muto">${esc(cv.dettaglio.join(' · '))}</div>` : ''}
            ${cv.avvisi.map((a) => `<div class="oltre">${esc(a)}</div>`).join('')}</div>
          <label class="off-note">Note e descrizione ${`<textarea data-pf1="${P('note')}" data-id="${id}" rows="3" placeholder="Aspetto, storia, come si distrugge (artefatti)…">${esc(x.note || '')}</textarea>`}</label>
          <p class="muto pf-aiuto">L'oggetto compare anche ${x.categoria === 'arma' ? 'tra gli Attacchi (con il potenziamento)' : ['armatura', 'scudo'].includes(x.categoria) ? 'tra Armature e scudi (con il potenziamento alla CA)' : 'nell\'Equipaggiamento; i suoi effetti diventano un bonus attivo quando è indossato'}.</p>
        </div></div>`;
    }).join('');
    return `<p class="muto pf-aiuto">Crea armi, armature, anelli, bacchette, bastoni e altri oggetti magici: prezzo, costo di creazione, durezza e punti ferita si calcolano con le regole del manuale (wiki Golarion Insider).</p>
      ${schede || '<p class="muto">Nessun oggetto creato.</p>'}
      <div class="pf-piede"><button class="primario" data-azione="pf1-off-nuovo" data-id="${id}">⚒ Crea un oggetto</button></div>
      ${lista.some((x) => x.id === officinaAperta) ? `<datalist id="pf1-incantesimi-nomi">${[...INCANTESIMI.values()].map((v) => `<option value="${esc(v.nome)}">`).join('')}</datalist>` : ''}`;
  }

  // ---- Fattucchiere: fatture, fatture maggiori e superiori ----
  // Dati: window.PF1_FATTURE = [nome, tipo, categoria, livello minimo, fatture richieste, limite 24 ore]
  const FATTURE = (window.PF1_FATTURE || []).map(([nome, tipo, categoria, livello, richieste, volta24]) =>
    ({ nome, tipo, categoria, livello: Math.max(livello, categoria === 'maggiore' ? 10 : categoria === 'superiore' ? 18 : 1), richieste, volta24: !!volta24 }));
  const CATEGORIE_FATTURA = [['fattura', 'Fatture', 1], ['maggiore', 'Fatture maggiori', 10], ['superiore', 'Fatture superiori', 18]];
  const fatturaDi = (nome) => FATTURE.find((f) => f.nome === nome);
  // Valori che dipendono dal livello, calcolati per le fatture più usate (il resto si legge con «i»)
  function notaFattura(nome, liv, int) {
    const durata = 1 + (liv >= 8 ? 1 : 0) + (liv >= 16 ? 1 : 0);
    switch (nome) {
      case 'Malocchio': return `−${liv >= 8 ? 4 : 2} a CA, prove, attacchi, TS o abilità (a scelta), ${Math.max(1, 3 + int)} round (1 se supera Volontà) · 9 m`;
      case 'Sfortuna': return `tira due volte e prende il peggiore per ${durata} round · Volontà nega · 9 m`;
      case 'Fortuna': return `ritira e prende il migliore per ${durata} round · 9 m`;
      case 'Volo': return ['Caduta Morbida a volontà, +4 razziale a Volare', liv >= 3 ? 'Levitazione 1/giorno' : '', liv >= 5 ? `Volare ${liv} minuti al giorno` : ''].filter(Boolean).join(' · ');
      case 'Unghie': return 'armi naturali 1d3 (1d2 se Piccolo), attacchi secondari';
      case 'Calderone': return 'talento bonus Mescere Pozioni, +4 cognitivo ad Artigianato (alchimia): conta nelle abilità se tra i tipi di Artigianato c’è Alchimia';
      default: return '';
    }
  }
  // Bonus alle abilità delle fatture scelte: Volo (+4 razziale a Volare), Calderone (+4 cognitivo ad Artigianato (alchimia))
  function effettiFattucchiere(d, abilita) {
    if (!livelloClasse(d, 'Fattucchiere')) return [];
    const scelte = Array.isArray(d.fattucchiere?.fatture) ? d.fattucchiere.fatture : [];
    const out = [];
    if (scelte.includes('Volo')) out.push({ ...E('abil:Volare', 4, 'razziale'), fonte: 'Volo (fattura)' });
    if (scelte.includes('Calderone')) {
      for (const a of abilita) if (a.padre === 'Artigianato' && /alchimia/i.test(a.tipo || '')) out.push({ ...E('abil:' + a.nome, 4, 'cognitivo'), fonte: 'Calderone (fattura)' });
    }
    return out;
  }
  function sezioneFattucchiere(p, d, c) {
    const id = p.id;
    const f = d.fattucchiere;
    if (!Array.isArray(f.fatture)) f.fatture = [];
    const liv = livelloClasse(d, 'Fattucchiere');
    const int = c.m.INT;
    const cd = 10 + Math.floor(liv / 2) + int;
    const extraTalenti = d.capacita.filter((x) => norm(x.nome || '') === norm('Fattura Extra')).length;
    const disponibili = 1 + Math.floor(liv / 2) + n(f.extra) + extraTalenti;
    const scelte = f.fatture;
    const motivoNo = (x) => {
      const out = [];
      if (x.livello > liv) out.push(`dal ${x.livello}° livello`);
      const mancano = x.richieste.filter((r) => !scelte.includes(r));
      if (mancano.length) out.push(`richiede ${mancano.join(', ')}`);
      return out;
    };
    // Fatture scelte: elenco per la scheda, con CD e valori al livello attuale
    const prese = scelte.map((nome) => {
      const x = fatturaDi(nome);
      if (!x) return '';
      const nota = notaFattura(nome, liv, int);
      return `<li><b>${esc(nome)}</b> <small class="muto">(${esc(x.tipo || '—')}${x.categoria !== 'fattura' ? ', ' + (x.categoria === 'maggiore' ? 'maggiore' : 'superiore') : ''})</small>
          ${x.volta24 ? '<small class="fat-24" title="Lo stesso bersaglio non può esserne influenzato di nuovo per 24 ore">1 volta / 24 h per bersaglio</small>' : ''}
          ${nota ? `<div class="muto fat-nota">${esc(nota)}</div>` : ''}
          <button class="btn-mini" data-azione="pf1-info-fattura" data-nome="${esc(nome)}" title="Descrizione dal wiki">i</button></li>`;
    }).join('');
    const filtro = f.filtro || 'disponibili';
    const griglie = CATEGORIE_FATTURA.map(([cat, titolo, dal]) => {
      const voci = FATTURE.filter((x) => x.categoria === cat).filter((x) => scelte.includes(x.nome) || filtro === 'tutte' || !motivoNo(x).length).map((x) => {
        const presa = scelte.includes(x.nome);
        const no = motivoNo(x);
        return `<label class="riv alc-scop${no.length && !presa ? ' non-ancora' : ''}${presa ? ' presa' : ''}">
          <input type="checkbox" ${presa ? 'checked' : ''} data-azione="pf1-fattura" data-id="${id}" data-nome="${esc(x.nome)}">
          <span>${esc(x.nome)} <small class="muto">(${esc(x.tipo || '—')})${no.length ? ` <i class="alc-no">${esc(no.join('; '))}</i>` : ''}</small></span>
          <button class="btn-mini" data-azione="pf1-info-fattura" data-nome="${esc(x.nome)}" title="Descrizione dal wiki">i</button></label>`;
      }).join('');
      if (!voci) return liv >= dal || filtro === 'tutte' ? '' : `<p class="muto pf-aiuto">${titolo}: dal ${dal}° livello (al posto di una fattura).</p>`;
      return `<h4>${titolo}${cat !== 'fattura' ? ` <small class="muto">dal ${dal}° livello, al posto di una fattura</small>` : ''}</h4><div class="riv-griglia alc-griglia">${voci}</div>`;
    }).join('');
    return `<div class="alc-pannello">
        <h4>🧹 Fatture scelte <small class="${scelte.length > disponibili ? 'oltre' : 'muto'}">${scelte.length} / ${disponibili}</small>
          <small class="muto">CD ${cd} (10 + ½ livello + INT) · azione standard, non provoca attacchi di opportunità</small></h4>
        ${prese ? `<ul class="fat-prese">${prese}</ul>` : '<p class="muto">Nessuna fattura scelta: spuntale qui sotto.</p>'}
      </div>
      <div class="pf-riga">
        <label>Mostra <select data-pf1="fattucchiere|filtro" data-id="${id}" data-ridisegna-pf1>${opz([['disponibili', 'Solo quelle che posso prendere'], ['tutte', 'Tutte (anche non ancora disponibili)']], filtro)}</select></label>
        <label title="Talento Fattura Extra (contato da solo se è tra i talenti) o altre fonti">Fatture extra <input type="number" data-pf1="fattucchiere|extra" data-id="${id}" data-tipo="numero" value="${esc(f.extra)}" min="0"></label>
        ${extraTalenti ? `<small class="muto">+${extraTalenti} dal talento Fattura Extra</small>` : ''}
        <small class="muto">una al 1° livello, poi al 2° e ogni 2 livelli</small>
      </div>
      ${griglie}`;
  }

  // ---- Energia divina e capacità a usi giornalieri ----
  // Quante volte è stato preso un talento (quelli «Extra» si possono prendere più volte)
  const quanteVolte = (d, nome) => d.capacita.filter((x) => baseTalento(x.nome || '') === norm(nome)).length;
  function risorseDivine(d, c) {
    const out = [];
    const incExtra = 2 * quanteVolte(d, 'Incanalare Extra');
    const ch = livelloClasse(d, 'Chierico') + livelloClasse(d, 'Cavaliere Benedetto di Aroden'); // il Cavaliere Benedetto di Aroden incanala come il chierico
    if (ch > 0) out.push({ chiave: 'incanalare', nome: 'Incanalare Energia', usi: 3 + c.m.CAR + incExtra, dadi: Math.ceil(ch / 2), cd: 10 + Math.floor(ch / 2) + c.m.CAR, incanala: true, pagina: 'Chierico' });
    const pal = livelloClasse(d, 'Paladino');
    if (pal >= 2) out.push({ chiave: 'mani', nome: 'Imposizione delle Mani', usi: Math.floor(pal / 2) + c.m.CAR + 2 * quanteVolte(d, 'Imposizione delle Mani Extra'), dadi: Math.floor(pal / 2), pagina: 'Paladino',
      incanalaDa: pal >= 4 ? { dadi: Math.ceil(pal / 2), cd: 10 + Math.floor(pal / 2) + c.m.CAR, nome: 'Incanalare Energia Positiva' } : null });
    const anti = livelloClasse(d, 'Antipaladino');
    if (anti >= 2) out.push({ chiave: 'corruzione', nome: 'Tocco di Corruzione', usi: Math.floor(anti / 2) + c.m.CAR + 2 * quanteVolte(d, 'Imposizione delle Mani Extra'), dadi: Math.floor(anti / 2), pagina: 'Antipaladino',
      incanalaDa: anti >= 4 ? { dadi: Math.ceil(anti / 2), cd: 10 + Math.floor(anti / 2) + c.m.CAR, nome: 'Incanalare Energia Negativa' } : null });
    const sg = livelloClasse(d, 'Sacerdote Guerriero');
    if (sg >= 2) {
      const dadi = 1 + Math.floor((sg - 2) / 3);
      out.push({ chiave: 'fervore', nome: 'Fervore', usi: Math.floor(sg / 2) + c.m.SAG, dadi, pagina: 'Sacerdote_Guerriero',
        incanalaDa: sg >= 4 ? { dadi, cd: 10 + Math.floor(sg / 2) + c.m.SAG, nome: 'Incanalare Energia' } : null });
    }
    const or = livelloClasse(d, 'Oracolo');
    if (or > 0 && d.oracolo.mistero === 'Vita' && (d.oracolo.rivelazioni || []).includes('Incanalare')) {
      out.push({ chiave: 'incanalareOracolo', nome: 'Incanalare (Mistero della Vita)', usi: 1 + c.m.CAR + incExtra, dadi: Math.ceil(or / 2), cd: 10 + Math.floor(or / 2) + c.m.CAR, incanala: true, pagina: 'Mistero_della_Vita' });
    }
    // Sciamano con lo spirito della Vita; druido con i domini Acquatico, Artico, Palude
    const sci = livelloClasse(d, 'Sciamano');
    if (haSpirito(d, 'Vita')) out.push({ chiave: 'incanalareSciamano', nome: 'Incanalare (Spirito della Vita)', usi: 1 + c.m.CAR + incExtra, dadi: Math.ceil(sci / 2), cd: 10 + Math.floor(sci / 2) + c.m.CAR, incanala: true, pagina: 'Sciamano/Spiriti' });
    const domDruido = NATURA.DOMINI_INCANALA[dominioDruido(d)];
    if (domDruido) { const L = livelloClasse(d, 'Druido'); out.push({ chiave: 'incanalareDruido', nome: domDruido, usi: 3 + c.m.CAR + incExtra, dadi: Math.ceil(L / 2), cd: 10 + Math.floor(L / 2) + c.m.CAR, incanala: true, pagina: 'Druido/Domini' }); }
    return out.map((r) => ({ ...r, usi: Math.max(0, r.usi), usati: n(d.energia.usati[r.chiave]) }));
  }
  // Energia positiva o negativa: dalla scelta del giocatore, altrimenti dall'allineamento della divinità
  function tipoEnergia(d) {
    if (d.energia.tipo) return d.energia.tipo;
    if (livelloClasse(d, 'Antipaladino') && !['Chierico', 'Paladino', 'Oracolo', 'Sacerdote Guerriero'].some((k) => livelloClasse(d, k))) return 'negativa';
    const al = divinitaDi(d)?.allineamento || '';
    return al.endsWith('M') ? 'negativa' : 'positiva';
  }
  function sezioneEnergia(p, d, c) {
    const id = p.id;
    const tipo = tipoEnergia(d);
    const righe = risorseDivine(d, c).map((r) => `<div class="energia">
        <div class="pf-riga">
          <b class="energia-nome">${esc(r.nome)}</b>
          <span class="muto">${r.usi} al giorno · ${r.dadi}d6${r.cd ? ' · CD ' + r.cd : ''}</span>
          <span class="pf-pallini">${pallini(r.usi, r.usati, `data-azione="pf1-energia-pallino" data-id="${id}" data-chiave="${r.chiave}"`)}</span>
        </div>
        <div class="pf-riga">
          <button class="btn-piccolo" data-azione="pf1-energia" data-id="${id}" data-chiave="${r.chiave}" data-modo="usa">🎲 ${r.incanala ? 'Incanala' : 'Usa'} (${r.dadi}d6)</button>
          ${r.incanalaDa ? `<button class="btn-piccolo" data-azione="pf1-energia" data-id="${id}" data-chiave="${r.chiave}" data-modo="incanala">🎲 ${esc(r.incanalaDa.nome)} (2 usi, ${r.incanalaDa.dadi}d6, CD ${r.incanalaDa.cd})</button>` : ''}
        </div>
      </div>`).join('');
    return `<div class="pf-riga"><label>Energia incanalata <select data-pf1="energia|tipo" data-id="${id}" data-ridisegna-pf1>
        ${opz([['', `automatica (${tipo})`], ['positiva', 'positiva — cura i vivi, ferisce i non morti'], ['negativa', 'negativa — ferisce i vivi, cura i non morti']], d.energia.tipo)}</select></label></div>
      ${righe}`;
  }
  function usaEnergia(p, chiave, modo) {
    const d = dati(p);
    const r = risorseDivine(d, calcola(p, ctx.regDi(p))).find((x) => x.chiave === chiave);
    if (!r) return;
    const costo = modo === 'incanala' ? 2 : 1;
    if (r.usati + costo > r.usi) { ctx.toast(`${esc(r.nome)}: usi esauriti per oggi`, 'errore'); return; }
    d.energia.usati[chiave] = r.usati + costo;
    const dadi = modo === 'incanala' ? r.incanalaDa.dadi : r.dadi;
    const nome = modo === 'incanala' ? r.incanalaDa.nome : r.nome;
    const tipo = tipoEnergia(d);
    ctx.salva();
    ctx.eseguiTiro(`${dadi}d6`, `${p.nome} · ${nome}${r.incanala || modo === 'incanala' ? ' (' + tipo + ')' : ''}`);
    ctx.render();
  }

  // Danni (prima sui PF temporanei) e cure (fino al massimo) per un PG con scheda PF1
  // Ira: i PF attuali salgono con quelli in più della COS e li perdono alla fine (non sono PF temporanei)
  const cambiaIra = (p, attiva) => cambiaConPf(p, (d) => { barbaroDi(d).bb.ira = attiva; });
  // Lo stesso per le forme del Morfico che danno COS o PF
  function cambiaConPf(p, cambia) {
    const d = dati(p);
    const prima = calcola(p, ctx.regDi(p)).pfMax;
    cambia(d);
    const diff = calcola(p, ctx.regDi(p)).pfMax - prima;
    if (d.pf.attuali !== '' && d.pf.attuali != null) d.pf.attuali = n(d.pf.attuali) + diff;
  }
  function modificaPf(p, delta) {
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    let att = c.pfAtt;
    if (delta < 0) {
      let danno = -delta;
      const temp = n(d.pf.temp);
      if (temp > 0) { const assorbiti = Math.min(temp, danno); d.pf.temp = temp - assorbiti || ''; danno -= assorbiti; }
      att -= danno;
    } else {
      att += delta;
      if (c.pfMax > 0) att = Math.min(c.pfMax, att);
    }
    d.pf.attuali = att;
  }

  // =====================================================================
  // Modifica dei dati
  // =====================================================================
  // Percorsi tipo "classi#<id>|livello" o "abil|Acrobazia|gradi": '|' separa i livelli,
  // "lista#id" seleziona l'elemento con quell'id dentro un array.
  function trova(radice, percorso) {
    const parti = percorso.split('|');
    let o = radice;
    for (let i = 0; i < parti.length - 1; i++) {
      const s = parti[i];
      if (s.includes('#')) {
        const [k, id] = s.split('#');
        o = (o[k] || []).find((x) => x.id === id);
      } else {
        if (o[s] == null || typeof o[s] !== 'object') o[s] = {};
        o = o[s];
      }
      if (!o) return null;
    }
    return [o, parti[parti.length - 1]];
  }
  function valoreDa(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.tipo === 'numero') return el.value === '' ? '' : Number(el.value);
    return el.value;
  }

  function applicaScheda(el) {
    const p = ctx.personaggio(el.dataset.id);
    if (!p) return;
    const t = trova(dati(p), el.dataset.pf1);
    if (!t) return;
    t[0][t[1]] = valoreDa(el);
    // Cambiando dominio, il sottodominio scelto prima non vale più
    if (/^fede\|slot\|\d+\|dominio$/.test(el.dataset.pf1)) t[0].sotto = '';
    // Scegliendo la razza: taglia, velocità e nome nei dati di testo; la scelta della caratteristica va rifatta
    if (el.dataset.pf1 === 'razza|nome') {
      const r = RAZZE[t[0].nome];
      t[0].scelta = '';
      t[0].alternativi = [];
      if (r) {
        dati(p).taglia = TAGLIE.some((x) => x[0] === r.taglia) ? r.taglia : 'Media';
        p.campi = p.campi || {};
        p.campi.Razza = r.nome;
        p.campi['Velocità'] = `${String(r.velocita).replace('.', ',')} m`;
      }
    }
    // Arma base scelta: danni, critico e tipo dalla tabella del wiki
    const baseM = el.dataset.pf1.match(/^armi#([^|]+)\|base$/);
    if (baseM && t[0].base) datiArmaBase(t[0], t[0].base, dati(p).taglia);
    // Famiglio: il bonus che dà al padrone diventa un bonus attivo della scheda
    const famM = el.dataset.pf1.match(/^compagni#([^|]+)\|specie$/);
    if (famM) {
      const d = dati(p);
      const x = d.compagni.find((y) => y.id === famM[1]);
      if (x?.tipo === 'famiglio') {
        if (x.bonusId) d.bonus = d.bonus.filter((b) => b.id !== x.bonusId);
        x.bonusId = '';
        const fam = COMP.famigli.find((f) => norm(f[0]) === norm(x.specie || ''));
        const eff = fam ? effettiFamiglio(fam[1], ctx.regDi(p).abilita) : [];
        if (eff.length) {
          const b = { id: uid(), nome: `Famiglio: ${fam[0]}`, attivo: true, effetti: eff.map((e) => ({ id: uid(), ...e })) };
          d.bonus.push(b);
          x.bonusId = b.id;
        }
      }
    }
    // Oggetto magico spostato: il suo bonus vale solo se è indossato
    const doveM = el.dataset.pf1.match(/^oggetti#([^|]+)\|dove$/);
    if (doveM) {
      const d = dati(p);
      const o = d.oggetti.find((y) => y.id === doveM[1]);
      const b = o?.bonusId ? d.bonus.find((x) => x.id === o.bonusId) : null;
      if (b && !b.permanente) b.attivo = (window.Luoghi ? window.Luoghi.tipoDi(o.dove, d).k : o.dove) === 'indossato';
    }
    // Oggetto creato nell'officina: la voce collegata della scheda segue le modifiche
    const crM = el.dataset.pf1.match(/^creazioni#([^|]+)\|/);
    if (crM) {
      const d = dati(p);
      const x = d.creazioni.find((y) => y.id === crM[1]);
      if (x) sincronizzaCreazione(d, x);
    }
    // Cambiando scuola arcana, sottoscuola e scuole opposte vanno riscelte
    if (el.dataset.pf1 === 'mago|scuola') { t[0].sotto = ''; t[0].opposte = ['', '']; }
    // Togliendo la tabella automatica, gli slot partono dai valori della tabella (poi si modificano a mano)
    if (/^incantatori#[^|]+\|auto$/.test(el.dataset.pf1) && !t[0].auto) {
      const inc = t[0];
      const k = nomeClasse(inc.classe);
      const lv = livelloClasse(dati(p), k);
      inc.slot = inc.slot || {};
      for (let L = 0; L <= 9; L++) {
        inc.slot[L] = inc.slot[L] || {};
        inc.slot[L].base = TABELLE.alGiorno(k, lv, L);
      }
      inc.livello = Math.max(0, lv - (CL_MENO_3.has(k) ? 3 : 0));
    }
    p.modificato = Date.now();
    ctx.salva();
    aggiorna(p);
  }

  // Scelta della classe: menu a tendina con le classi in elenco; una classe fuori elenco si scrive a mano
  // (con il pulsante per tornare all'elenco)
  function sceltaClasse(cl, id) {
    const k = nomeClasse(cl.nome);
    if (cl.nome && !k) {
      return `<input class="pf-largo" data-pf1="classi#${cl.id}|nome" data-id="${id}" value="${esc(cl.nome)}" placeholder="Nome della classe">
        <button class="btn-mini" data-azione="pf1-classe-elenco" data-id="${id}" data-cl="${cl.id}" title="Scegli una classe dall'elenco">📋 Elenco</button>`;
    }
    const nomi = Object.keys(CLASSI).sort((a, b) => a.localeCompare(b, 'it'));
    const gruppo = (titolo, lista) => `<optgroup label="${titolo}">${lista.map((x) => `<option value="${esc(x)}"${x === k ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>`;
    return `<select class="pf-largo" data-pf1="classi#${cl.id}|nome" data-id="${id}">
        <option value=""${k ? '' : ' selected'}>— scegli la classe —</option>
        ${gruppo('Classi', nomi.filter((x) => !CLASSI[x].prestigio && !CLASSI[x].master))}
        ${gruppo('Classi del Master', nomi.filter((x) => CLASSI[x].master))}
        ${gruppo('Classi di prestigio', nomi.filter((x) => CLASSI[x].prestigio))}
        <option value="Classe personalizzata">✎ Altra classe (personalizzata)…</option>
      </select>`;
  }

  function cambioScheda(el) {
    const percorso = el.dataset.pf1;
    const p = ctx.personaggio(el.dataset.id);
    if (!p) return;
    // Scrivendo il nome di una classe nota, ne applica progressione e abilità di classe
    if (/^classi#[^|]+\|nome$/.test(percorso)) {
      const [cl] = trova(dati(p), percorso);
      const k = nomeClasse(cl.nome);
      if (k) Object.assign(cl, progressione(k));
      ctx.salva();
      ctx.render();
      return;
    }
    // Scrivendo il nome di uno scudo in una riga di Armature: diventa «Scudo» (il bonus di scudo si somma a quello dell'armatura)
    // e, se è nella tabella del wiki, i valori ancora vuoti si riempiono da lì
    if (/^armature#[^|]+\|nome$/.test(percorso)) {
      const [a] = trova(dati(p), percorso);
      const v = (EQUIP.armature || []).find((x) => x[0].toLowerCase() === String(a.nome || '').trim().toLowerCase());
      let cambiato = false;
      if (v) for (const [k, val] of Object.entries(daTabellaArmatura(v))) if (k !== 'nome' && (a[k] === '' || a[k] == null || k === 'tipo') && a[k] !== val) { a[k] = val; cambiato = true; }
      if (!v && a.tipo !== 'scudo' && pareScudo(a.nome)) { a.tipo = 'scudo'; cambiato = true; }
      if (cambiato) { ctx.salva(); ctx.render(); }
      return;
    }
    // Campi che cambiano la struttura della pagina (pallini degli slot, ecc.)
    if (/\|slot\|\d\|base$|\|preparati$|^mitico\|(grado|percorso)$|^incantatori#[^|]+\|(tipo|car)$|^armi#[^|]+\|tipo$/.test(percorso)) ctx.render();
  }

  // =====================================================================
  // Vista della scheda completa
  // =====================================================================
  const chiuse = new Set(['talenti', 'cap-aggiungi']); // sezioni chiuse dall'utente (l'elenco dei talenti e il riquadro per aggiungerne partono chiusi)

  // ---- Elenco compatto dei talenti: righe aperte e righe in modifica (in memoria, non salvate) ----
  const capAperte = new Set();
  const capInModifica = new Set();
  const effettoTalento = (nome, c) => window.PF1_TALENTI_EFFETTI?.effetto(nome, { bab: c?.bab, dv: c?.liv }) || '';
  // Il bonus di questo talento è già sommato nei numeri della scheda?
  const SEMPRE_CONTATI = new Set(['robustezza', 'bombe extra', 'incanalare extra', 'evoluzione extra']);
  function talentoNeiNumeri(x, d, c) {
    if ((x.tipo || '') !== 'Talento') return false;
    const k = baseTalento(x.nome || '');
    if (SEMPRE_CONTATI.has(k)) return true;
    const scelta = norm(sceltaTalento(x.nome || ''));
    if (/^(arma focalizzata|arma specializzata|critico migliorato)/.test(k)) return !!scelta && !/\(mitico\)/i.test(x.nome) && (d.armi || []).some((a) => norm(a.nome || '').includes(scelta));
    if (/^incantesimi focalizzati/.test(k)) return !!scelta;
    return effettiTalenti({ ...d, capacita: [x] }, Object.keys(c?.abil || {}).map((nome) => ({ nome }))).some((e) => e.fonte === x.nome);
  }

  // ---- Elenco dei talenti del wiki con ricerca e filtri (filtri in memoria, non salvati) ----
  const filtriTalenti = { testo: '', tipo: '', pre: '', manuale: '', stato: '', mitici: 'no' };
  const MAX_TALENTI = 150;
  const ICONA_STATO = { ok: ['✔', 'Prerequisiti soddisfatti'], forse: ['?', 'Qualche prerequisito va verificato a mano'], no: ['✖', 'Prerequisiti non soddisfatti'] };
  function listaTalentiHtml(p) {
    if (!p) return '';
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    const f = filtriTalenti;
    const q = norm(f.testo.trim());
    const qp = norm(f.pre.trim());
    const presi = new Set(d.capacita.map((x) => norm(x.nome)));
    const filtrati = [];
    for (const t of TALENTI.voci) {
      const mitico = t.tipi.includes('Mitico');
      if (f.mitici === 'no' && mitico) continue;
      if (f.mitici === 'solo' && !mitico) continue;
      if (f.tipo && !t.tipi.includes(f.tipo)) continue;
      if (f.manuale && t.manuale !== f.manuale) continue;
      if (q && !norm(t.nome).includes(q) && !norm(t.en).includes(q)) continue;
      if (qp && !norm(t.prerequisiti).includes(qp)) continue;
      const s = statoTalento(t, p, d, c);
      if (f.stato === 'acquisibili' && s.stato === 'no') continue;
      if (f.stato === 'ok' && s.stato !== 'ok') continue;
      if (f.stato === 'no' && s.stato !== 'no') continue;
      filtrati.push([t, s]);
    }
    const righe = filtrati.slice(0, MAX_TALENTI).map(([t, s]) => {
      const preso = presi.has(norm(t.nome));
      const rip = preso ? puoRiprendere(d, t.nome) : null;
      const pre = s.req.length ? s.req.map((r) => `<span class="pre-${r.esito === true ? 'ok' : r.esito === false ? 'no' : 'forse'}">${esc(r.testo)}</span>`).join(', ') : '<span class="muto">nessuno</span>';
      const mancano = s.req.filter((r) => r.esito === false).map((r) => r.testo).join(', ');
      return `<div class="tal-riga tal-${s.stato}${preso ? ' presa' : ''}">
        <span class="tal-stato" title="${ICONA_STATO[s.stato][1]}">${ICONA_STATO[s.stato][0]}</span>
        <div class="tal-corpo">
          <div><b>${esc(t.nome)}</b> ${t.en ? `<small class="muto">${esc(t.en)}</small>` : ''} <small class="tal-tipi">${esc(t.tipi.join(', '))}</small>${preso ? ` <small class="tal-preso">già preso${rip.volte > 1 ? ` ${rip.volte} volte` : ''}</small>${rip.ok && !talentoConScelta(t.nome) ? ` <small class="muto">· si può prendere più volte${rip.max ? ` (massimo ${rip.max})` : ''}</small>` : ''}` : ''}</div>
          <div class="tal-pre"><span class="muto">Prerequisiti:</span> ${pre}</div>
        </div>
        <button class="btn-mini" data-azione="pf1-info-talento" data-nome="${esc(t.nome)}" title="Descrizione dal wiki">i</button>
        <button class="btn-piccolo" data-azione="pf1-prendi-talento" data-id="${p.id}" data-nome="${esc(t.nome)}" ${s.stato === 'no' ? `disabled title="Manca: ${esc(mancano)}"` : rip && !rip.ok ? `disabled title="${rip.max ? `Già preso ${rip.volte} volte: è il massimo` : 'Già preso: non si può prendere più di una volta'}"` : `title="${rip ? 'Prendilo ancora una volta' : 'Aggiungi ai talenti del personaggio'}"`}>+ Prendi${rip?.ok ? ' ancora' : ''}</button>
      </div>`;
    }).join('');
    const conta = `<p class="muto tal-conta">${filtrati.length} talenti${filtrati.length > MAX_TALENTI ? ` · ne mostro ${MAX_TALENTI}: restringi la ricerca` : ''}</p>`;
    return conta + (righe || '<p class="muto">Nessun talento con questi filtri.</p>');
  }
  // Menu dei talenti che il personaggio può prendere ora (prerequisiti soddisfatti o da verificare), con il tasto Prendi
  // ---- Talento Incantesimi Aggiuntivi: 1 incantesimo conosciuto in più (di un livello che si lancia),
  //      oppure 2 di almeno un livello sotto il massimo. Solo per incantatori spontanei; si può prendere più volte. ----
  const NOME_INC_AGGIUNTIVI = 'Incantesimi Aggiuntivi';
  let incAgg = null; // { pg, inc, modo: 'uno'|'due', scelte: [{ livello, nome }] }
  // Livello più alto che l'incantatore sa lanciare (con almeno un incantesimo al giorno)
  const livMaxLancio = (ci) => Math.max(-1, ...(ci?.livelli || []).filter((l) => l.base !== '' && !l.troppoAlto && (l.tot > 0 || l.L === 0)).map((l) => l.L));
  // Talenti con una scelta (un'abilità o un'arma): il nome diventa «Abilità Focalizzata (Furtività)» o
  // «Arma Focalizzata (Spada Lunga)», ed è da quel nome che la scheda calcola i bonus. Si possono prendere più volte,
  // ogni volta su una scelta diversa; i gradini superiori solo sulle armi che hanno già quelli prima (prerequisiti).
  const TALENTI_CON_SCELTA = {
    'abilita focalizzata': { tipo: 'abilita', testo: '+3 all\'abilità scelta, +6 con almeno 10 gradi' },
    'arma focalizzata': { tipo: 'arma', testo: '+1 ai tiri per colpire con l\'arma scelta' },
    'arma focalizzata superiore': { tipo: 'arma', testo: 'un altro +1 ai tiri per colpire con l\'arma scelta', richiede: ['Arma Focalizzata'] },
    'arma specializzata': { tipo: 'arma', testo: '+2 ai danni con l\'arma scelta', richiede: ['Arma Focalizzata'] },
    'arma specializzata superiore': { tipo: 'arma', testo: 'un altro +2 ai danni con l\'arma scelta', richiede: ['Arma Focalizzata', 'Arma Focalizzata Superiore', 'Arma Specializzata'] },
    'critico migliorato': { tipo: 'arma', testo: 'raddoppia l\'intervallo di minaccia dell\'arma scelta (es. 19-20 diventa 17-20)' },
    'competenza nelle armi esotiche': { tipo: 'arma', testo: 'nessuna penalità di −4 con l\'arma esotica scelta', soloEsotiche: true },
    'incantesimi focalizzati': { tipo: 'scuola', testo: '+1 alla CD dei tiri salvezza contro gli incantesimi della scuola scelta' },
    'incantesimi focalizzati superiore': { tipo: 'scuola', testo: 'un altro +1 alla CD degli incantesimi della scuola scelta', richiede: ['Incantesimi Focalizzati'] },
  };
  // Testi della finestra per tipo di scelta
  const PAROLE_SCELTA = {
    abilita: { domanda: 'Su quale abilità?', voce: 'l\'abilità', una: 'un\'abilità', richiesti: 'Abilità con i talenti richiesti' },
    arma: { domanda: 'Con quale arma?', voce: 'l\'arma', una: 'un\'arma', richiesti: 'Armi con i talenti richiesti' },
    scuola: { domanda: 'Su quale scuola di magia?', voce: 'la scuola', una: 'una scuola', richiesti: 'Scuole con i talenti richiesti' },
  };
  // Incantesimi Focalizzati (e Superiore) sulla scuola di un incantesimo: +1 alla CD per ciascuno
  const focusScuola = (d, scuola) => ['Incantesimi Focalizzati', 'Incantesimi Focalizzati Superiore']
    .filter((t) => scuola && sceltePer(d, t).some((x) => norm(String(scuola)).startsWith(norm(x)))).length;
  const talentoConScelta = (nome) => TALENTI_CON_SCELTA[norm(nome)] || null;
  // Scelte già fatte per un talento (es. le armi di «Arma Focalizzata (…)»)
  const sceltePer = (d, nomeTalento) => d.capacita.filter((x) => baseTalento(x.nome || '') === norm(nomeTalento)).map((x) => sceltaTalento(x.nome)).filter(Boolean);
  // Abilità selezionabili: quelle del regolamento, con tutti i tipi di Artigianato, Professione e Intrattenere
  function abilitaPerTalento(p) {
    const r = ctx.regDi(p);
    return (r?.abilita || []).flatMap((a) => (ABIL_SPECIALIZZATE[a.nome] ? ABIL_SPECIALIZZATE[a.nome].map((t) => `${a.nome} (${t})`) : [a.nome]));
  }
  // Nome base di un'arma della scheda: senza potenziamento né «perfetta» («Spada lunga +1» → «Spada lunga»)
  const armaBase = (nome) => String(nome || '').replace(/\s*\+\d+\s*$/, '').replace(/\s+perfett[oa]\s*$/i, '').trim();
  // Che arma è, per talenti e gruppi: l'«arma base» scelta (es. un'arma magica col suo nome proprio) o il nome senza «+N»
  // Attacco Poderoso: danni per punto di penalità (×1½ a due mani, ½ con la mano secondaria).
  // Un'arma a due mani dell'elenco (Spadone, Ascia Bipenne…) conta a due mani anche se la FOR ai danni è rimasta ×1
  const aDueMani = (a) => a?.carDanni === 'FOR15' || (a?.carDanni !== 'FOR05' && /Due Mani/i.test((EQUIP.armi.find((v) => norm(v[0]) === norm(tipoArma(a))) || [])[2] || ''));
  const apMoltiplicatore = (a) => (a?.carDanni === 'FOR05' ? 1 : aDueMani(a) ? 3 : 2);
  const tipoArma = (a) => (a?.base && EQUIP.armi.some((v) => v[0] === a.base) ? a.base : armaBase(a?.nome || ''));
  // Danni, critico, tipo e FOR ai danni presi dalla tabella del wiki per l'arma base (il nome resta)
  function datiArmaBase(voce, base, taglia) {
    const v = EQUIP.armi.find((x) => x[0] === base);
    if (!v) return;
    const t = daTabellaArma(v, taglia);
    voce.base = base;
    voce.danni = t.danni || voce.danni;
    voce.critico = t.critico;
    voce.carDanni = t.carDanni;
    voce.tipo = t.tipo;
    if (t.gittata) voce.gittata = t.gittata;
    if ((voce.peso === '' || voce.peso == null) && t.peso !== '') voce.peso = t.peso;
  }
  // Opzioni del menu «Arma base»: tutte le armi del wiki in ordine alfabetico
  let opzArmiBase = null;
  const opzioniArmaBase = () => (opzArmiBase ||= [['', '— dal nome —'], ...EQUIP.armi.filter((v) => v[1] !== 'Attacchi Naturali').map((v) => v[0])
    .sort((a, b) => a.localeCompare(b, 'it')).map((x) => [x, x])]);
  // Gruppi di scelte del talento: [[titolo, [valori]]]
  function scelteTalento(p, t) {
    const d = dati(p);
    const spec = talentoConScelta(t.nome);
    const gia = new Set(sceltePer(d, t.nome).map(norm));
    const libera = (x) => !gia.has(norm(x));
    // Gradini superiori: solo le scelte (armi, scuole) su cui ci sono già tutti i talenti richiesti
    if (spec.richiede) {
      const ok = sceltePer(d, spec.richiede[0]).filter((x) => spec.richiede.every((r) => sceltePer(d, r).some((y) => norm(y) === norm(x))));
      return [[PAROLE_SCELTA[spec.tipo].richiesti, [...new Set(ok)].filter(libera)]].filter(([, l]) => l.length);
    }
    if (spec.tipo === 'abilita') return [['Abilità', abilitaPerTalento(p).filter(libera)]].filter(([, l]) => l.length);
    if (spec.tipo === 'scuola') return [['Scuole', SCUOLE_INC.filter((x) => x !== 'Universale').filter(libera)]].filter(([, l]) => l.length);
    const esotica = (x) => EQUIP.armi.some((v) => v[1] === 'Armi Esotiche' && norm(v[0]) === norm(x));
    const mie = [...new Set(d.armi.map((a) => tipoArma(a)).filter(Boolean))].filter((x) => !spec.soloEsotiche || esotica(x));
    const gruppi = [['Le armi del personaggio', mie.filter(libera)]];
    for (const cat of spec.soloEsotiche ? ['Armi Esotiche'] : ['Armi Semplici', 'Armi da Guerra', 'Armi Esotiche', 'Armi da Fuoco']) {
      gruppi.push([cat, EQUIP.armi.filter((v) => v[1] === cat && !mie.some((m) => norm(m) === norm(v[0]))).map((v) => v[0]).filter(libera)]);
    }
    return gruppi.filter(([, l]) => l.length);
  }
  // Scelta in corso: talento già in scheda da completare (sostituisci: id della riga) o dati in più per la riga nuova (extra)
  let sceltaInCorso = null;
  function apriSceltaTalento(p, t, opz = {}) {
    document.getElementById('st-overlay')?.remove();
    sceltaInCorso = { pg: p.id, ...opz };
    const d = dati(p);
    const spec = talentoConScelta(t.nome);
    const gruppi = scelteTalento(p, t);
    const gia = sceltePer(d, t.nome);
    const P = PAROLE_SCELTA[spec.tipo];
    if (!gruppi.length) {
      ctx.toast(spec.richiede ? `Per <b>${esc(t.nome)}</b> serve prima ${esc(spec.richiede.join(', '))} sulla stessa ${spec.tipo === 'scuola' ? 'scuola' : 'arma'}` : `<b>${esc(t.nome)}</b> è già preso su tutte le scelte possibili`, 'errore');
      return;
    }
    const gradi = (a) => n(d.abil[a]?.gradi);
    const opzione = (x) => `<option value="${esc(x)}">${esc(x)}${spec.tipo === 'abilita' && gradi(x) ? ` (${gradi(x)} gradi)` : ''}</option>`;
    const ov = document.createElement('div');
    ov.id = 'st-overlay';
    ov.innerHTML = `<div class="info-box ia-box" role="dialog" aria-label="${esc(t.nome)}">
      <div class="info-testa"><h2>${esc(t.nome)}</h2><button class="btn-x" data-azione="pf1-scelta-talento-annulla" title="Annulla">×</button></div>
      <div class="info-corpo">
        <p class="muto">${esc(spec.testo[0].toUpperCase() + spec.testo.slice(1))}. Puoi prenderlo più volte, ogni volta su ${P.una} diversa${gia.length ? ` (già preso su: ${esc(gia.join(', '))})` : ''}.</p>
        <div class="pf-riga"><label class="pf-largo">${P.domanda} <select id="st-abilita"><option value="">— scegli ${P.voce} —</option>
          ${gruppi.length === 1 ? gruppi[0][1].map(opzione).join('') : gruppi.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(opzione).join('')}</optgroup>`).join('')}</select></label></div>
        <div class="pf-piede"><button class="primario" data-azione="pf1-scelta-talento-ok" data-id="${p.id}" data-nome="${esc(t.nome)}">${opz.sostituisci ? 'Conferma la scelta' : 'Prendi il talento'}</button><button data-azione="pf1-scelta-talento-annulla">Annulla</button></div>
      </div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) { ov.remove(); sceltaInCorso = null; } });
  }
  // Aggiunge il talento con la scelta (o completa la riga già in scheda, con opz.sostituisci)
  function prendiTalentoConScelta(p, t, scelta, opz = {}) {
    const d = dati(p);
    const nome = `${t.nome} (${scelta})`;
    if (d.capacita.some((x) => norm(x.nome) === norm(nome) && x.id !== opz.sostituisci)) { ctx.toast(`<b>${esc(nome)}</b> c'è già`, 'errore'); return false; }
    const riga = opz.sostituisci && d.capacita.find((x) => x.id === opz.sostituisci);
    if (riga) riga.nome = nome;
    else d.capacita.push({ id: uid(), nome, tipo: 'Talento', descrizione: '', ...(opz.extra || {}) });
    ctx.salva();
    ctx.render();
    const spec = talentoConScelta(t.nome);
    const bonus = n(d.abil[scelta]?.gradi) >= 10 ? 6 : 3;
    ctx.toast(`🎖 <b>${esc(nome)}</b> aggiunto ai talenti · ${spec.tipo === 'abilita' ? `${esc(scelta)} +${bonus}${bonus === 3 ? ' (+6 con 10 gradi)' : ''}` : esc(spec.testo)}`);
    return true;
  }
  function apriIncAggiuntivi(p) {
    const d = dati(p);
    const spontanei = d.incantatori.filter((x) => x.tipo === 'spontanei');
    if (!spontanei.length) { ctx.toast(`<b>${NOME_INC_AGGIUNTIVI}</b> si può prendere solo con una classe che lancia incantesimi spontanei (es. Stregone, Oracolo, Bardo): aggiungila prima negli Incantesimi`, 'errore'); return; }
    incAgg = { pg: p.id, inc: spontanei[0].id, modo: 'uno', scelte: [{ livello: '', nome: '' }, { livello: '', nome: '' }] };
    disegnaIncAggiuntivi();
  }
  function disegnaIncAggiuntivi() {
    document.getElementById('ia-overlay')?.remove();
    if (!incAgg) return;
    const p = ctx.personaggio(incAgg.pg);
    if (!p) { incAgg = null; return; }
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    const inc = d.incantatori.find((x) => x.id === incAgg.inc);
    const ci = c.incantatori.find((x) => x.id === inc?.id);
    const max = livMaxLancio(ci);
    const tetto = incAgg.modo === 'due' ? max - 1 : max;
    const codice = inc ? listaDi(inc) : '';
    const noti = new Set((inc?.incantesimi || []).map((s) => norm(s.nome)));
    const quanti = incAgg.modo === 'due' ? 2 : 1;
    const righe = incAgg.scelte.slice(0, quanti).map((sc, i) => {
      const L = sc.livello === '' ? '' : Number(sc.livello);
      const elenco = L === '' || !codice ? [] : [...INCANTESIMI.values()].filter((v) => v.livelli[codice] === L && !noti.has(norm(v.nome))).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
      return `<div class="ia-riga"><b>${quanti > 1 ? `${i + 1}°` : ''} incantesimo</b>
        <label>Livello <select data-ia="livello" data-i="${i}"><option value="">—</option>${Array.from({ length: Math.max(0, tetto + 1) }, (_, k) => `<option value="${k}"${L === k ? ' selected' : ''}>${k}°</option>`).join('')}</select></label>
        <label class="ia-nome">Incantesimo <input data-ia="nome" data-i="${i}" list="ia-elenco-${i}" value="${esc(sc.nome)}" placeholder="${L === '' ? 'scegli prima il livello' : `${elenco.length} incantesimi di ${L}° livello`}" ${L === '' ? 'disabled' : ''}></label>
        <datalist id="ia-elenco-${i}">${elenco.map((v) => `<option value="${esc(v.nome)}">${esc(v.base)}</option>`).join('')}</datalist></div>`;
    }).join('');
    const ov = document.createElement('div');
    ov.id = 'ia-overlay';
    ov.innerHTML = `<div class="info-box ia-box" role="dialog" aria-label="${NOME_INC_AGGIUNTIVI}">
      <div class="info-testa"><h2>${NOME_INC_AGGIUNTIVI}</h2><button class="btn-x" data-azione="ia-annulla" title="Annulla">×</button></div>
      <div class="info-corpo">
        <p class="muto">Aggiunge agli incantesimi conosciuti, oltre a quelli della classe: <b>un</b> incantesimo di un livello che sai lanciare, oppure <b>due</b> incantesimi di almeno un livello inferiore al più alto che sai lanciare. La scelta non si può cambiare.</p>
        <div class="pf-riga">
          ${d.incantatori.filter((x) => x.tipo === 'spontanei').length > 1 ? `<label>Classe <select data-ia="inc">${d.incantatori.filter((x) => x.tipo === 'spontanei').map((x) => `<option value="${x.id}"${x.id === incAgg.inc ? ' selected' : ''}>${esc(x.classe)}</option>`).join('')}</select></label>` : `<span>Classe: <b>${esc(inc?.classe || '')}</b></span>`}
          <span class="muto">livello più alto che lanci: <b>${max >= 0 ? max + '°' : '—'}</b></span>
        </div>
        <div class="ia-modi">
          <label class="pf-chk"><input type="radio" name="ia-modo" data-ia="modo" value="uno" ${incAgg.modo === 'uno' ? 'checked' : ''}> 1 incantesimo (fino al ${Math.max(0, max)}° livello)</label>
          <label class="pf-chk"><input type="radio" name="ia-modo" data-ia="modo" value="due" ${incAgg.modo === 'due' ? 'checked' : ''} ${max < 1 ? 'disabled title="Serve saper lanciare almeno incantesimi di 1° livello"' : ''}> 2 incantesimi (fino al ${Math.max(0, max - 1)}° livello)</label>
        </div>
        ${max < 0 ? '<p class="oltre">Questa classe non lancia ancora incantesimi.</p>' : righe}
        <div class="pf-piede"><button class="primario" data-azione="ia-conferma" ${max < 0 ? 'disabled' : ''}>Prendi il talento</button><button data-azione="ia-annulla">Annulla</button></div>
      </div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) { incAgg = null; ov.remove(); } });
    // Le scelte nel riquadro aggiornano lo stato e ridisegnano (il nome dell'incantesimo no: si perderebbe il cursore)
    ov.addEventListener('change', (e) => {
      const el = e.target.closest('[data-ia]');
      if (!el || !incAgg) return;
      const k = el.dataset.ia;
      if (k === 'inc') { incAgg.inc = el.value; incAgg.scelte = incAgg.scelte.map(() => ({ livello: '', nome: '' })); }
      else if (k === 'modo') incAgg.modo = el.value;
      else if (k === 'livello') { incAgg.scelte[Number(el.dataset.i)] = { livello: el.value, nome: '' }; }
      else if (k === 'nome') { incAgg.scelte[Number(el.dataset.i)].nome = el.value; return; }
      disegnaIncAggiuntivi();
    });
    ov.addEventListener('input', (e) => { const el = e.target.closest('[data-ia="nome"]'); if (el && incAgg) incAgg.scelte[Number(el.dataset.i)].nome = el.value; });
  }

  // ---- Scoperte Arcane del Mago (src/pf1-scoperte-arcane.js): si prendono al posto di un talento (normale o bonus) ----
  // [nome, tipo, livello minimo da mago, talenti richiesti, più volte]
  const SCOPERTE_ARCANE = window.PF1_SCOPERTE_ARCANE || [];
  const scopertaArcana = (nome) => SCOPERTE_ARCANE.find((x) => norm(x[0]) === norm(nome)) || null;
  const scopertePrese = (d, nome) => d.capacita.filter((x) => norm(x.scoperta || '') === norm(nome)).length;
  // Opzioni del sottomenu: disponibili (livello e talenti soddisfatti) e non ancora disponibili (disattivate, con il motivo)
  function opzioniScoperteArcane(d) {
    const mago = livelloAccesso(d, 'Mago'); // scoperte arcane: conta anche il Maestro del Sapere Mod
    if (!mago || !SCOPERTE_ARCANE.length) return '';
    const voci = SCOPERTE_ARCANE.filter(([nome, , , , piu]) => piu || !scopertePrese(d, nome)).map(([nome, tipo, liv, talenti]) => {
      const manca = [mago < liv ? `mago di ${liv}° livello` : '', ...talenti.filter((t) => !haTalento(d, t))].filter(Boolean);
      return `<option value="SA:${esc(nome)}"${manca.length ? ` disabled title="Serve: ${esc(manca.join(', '))}"` : ''}>${esc(nome)}${tipo ? ` (${tipo})` : ''} · mago ${liv}°${manca.length ? ` — serve ${esc(manca.join(', '))}` : ''}</option>`;
    });
    return voci.length ? `<optgroup label="Scoperte arcane del mago (al posto di un talento)">${voci.join('')}</optgroup>` : '';
  }
  function prendiScopertaArcana(p, nome) {
    const s = scopertaArcana(nome);
    if (!s) return;
    const d = dati(p);
    const [base, tipo, liv, talenti, piu] = s;
    const mago = livelloAccesso(d, 'Mago'); // scoperte arcane: conta anche il Maestro del Sapere Mod
    const manca = [mago < liv ? `mago di ${liv}° livello` : '', ...talenti.filter((t) => !haTalento(d, t))].filter(Boolean);
    if (manca.length) { ctx.toast(`Non puoi prendere <b>${esc(base)}</b>: serve ${esc(manca.join(', '))}`, 'errore'); return; }
    const gia = scopertePrese(d, base);
    if (gia && !piu) { ctx.toast(`<b>${esc(base)}</b> c'è già`, 'errore'); return; }
    d.capacita.push({ id: uid(), nome: `${base}${tipo ? ` (${tipo})` : ''}${gia ? ` ${gia + 1}` : ''}`, tipo: 'Scoperta arcana', scoperta: base, descrizione: '' });
    ctx.salva();
    ctx.render();
    ctx.toast(`🔮 Scoperta arcana <b>${esc(base)}</b> aggiunta al posto di un talento${piu ? ' · si può prendere più volte, ogni volta su una scelta diversa (scrivila nella descrizione)' : ''}`);
  }
  // Descrizione dal wiki: la sezione della scoperta nella pagina Mago/Scoperte_Arcane
  const estraiScoperta = (nome) => (doc) => {
    const titoli = [...doc.querySelectorAll('#mw-content-text h3')];
    const h = titoli.find((x) => norm(x.textContent).startsWith(norm(nome)));
    if (!h) return '';
    const parti = [];
    for (let el = h.nextElementSibling; el && !/^H[23]$/.test(el.tagName); el = el.nextElementSibling) { const t = el.textContent.replace(/\s+/g, ' ').trim(); if (t) parti.push(t); }
    return parti.join('\n\n');
  };
  function infoScopertaArcana(nome) {
    const s = scopertaArcana(nome);
    if (!s) return;
    apriInfo(s[0], `<div class="info-fatti">${fatto('Tipo', 'Scoperta arcana del mago, al posto di un talento')}${fatto('Prerequisiti', [`mago di ${s[2]}° livello`, ...s[3]].join(', '))}${fatto('Più volte', s[4] ? 'sì, su scelte diverse' : '')}${fatto('Manuale', 'Guida del Giocatore Avanzata')}</div>`,
      'Mago/Scoperte_Arcane', estraiScoperta(s[0]));
  }
  // Talenti che si possono prendere più volte: quelli il cui testo su Golarion Insider (riga «Speciale») lo dice,
  // tra cui quasi tutti gli «Extra» (Fattura, Ira, Ki, Bombe, Rivelazione…); Incanalare Extra per scelta del gruppo.
  // Alcuni hanno un massimo. Per quelli con una scelta (Arma Focalizzata…) ogni volta va su una scelta diversa.
  const TALENTI_RIPETIBILI = new Set([
    "Abilità Focalizzata", "Addestramento Difensivo Contro Armi", "Adepto Parapsichico", "Affiliazioni Aggiuntive", "Agile", "Amplificazione Extra",
    "Arma Focalizzata", "Arma Focalizzata Superiore", "Arma Specializzata", "Arma Specializzata Superiore", "Armatura Naturale Migliorata",
    "Armonia con le Terre Selvagge", "Assalto Elementale Extra", "Attacco Naturale Migliorato", "Benedizione Rapida", "Bombe Extra",
    "Bravura Aldori", "Bravura dell'Uccisore", "Capacità Focalizzata", "Capacità Magica Potenziata", "Capacità Magica Rapida",
    "Capacità Magiche con Portata (Mostri)", "Capacità Magiche Debilitanti (Mostri)", "Capacità Magiche Disturbatrici (Mostri)",
    "Capacità Magiche Durevoli (Mostri)", "Capacità Magiche Rafforzate (Mostri)", "Capacità Magiche Rimbalzanti (Mostri)",
    "Capacità Magiche Spaventose (Mostri)", "Capacità Magiche Traumatiche (Mostri)", "Capacità Magiche Traumatizzanti (Mostri)", "Cascatore Lento",
    "Colpo del Dominio", "Colpo della Fattura", "Colpo della Scuola", "Colpo Rivelante", "Colpo Stregonesco", "Compagno Evoluto",
    "Competenza nelle Armi da Guerra", "Competenza nelle Armi Esotiche", "Critico Migliorato", "Difesa Prescelta", "Discepolo Parapsichico",
    "Disposizione dell'Ambiente", "Dote da Investigatore Extra", "Dote da Ladro Babau", "Dote da Ladro Extra", "Dote da Predatore Extra",
    "Dote Istintiva Extra", "Eleganza Extra", "Elemento Focalizzato", "Elemento Focalizzato Superiore", "Empatia Selvatica Superiore",
    "Esibizione Bardica Extra", "Evocazioni Extra", "Exploit dell'Arcanista Extra", "Famiglio Senza Restrizioni", "Fantasma delle Ombre",
    "Fattura Extra", "Felinide Esemplare", "Focalizzare Catalizzatore", "Geometria Sacra", "Giudizio Prescelto", "Grido del Berserker",
    "Grinta Extra", "Guarigione Atea", "Imposizione delle Mani Extra", "Incanalare Allineamento", "Incanalare Elementale", "Incanalare Extra",
    "Incantatore Sperimentale", "Incantesimi Aggiuntivi", "Incantesimi Elementali", "Incantesimi Focalizzati", "Incantesimi Focalizzati Superiore",
    "Incantesimo Preferito", "Incantesimo Specializzato", "Indulgenza Extra", "Infondere Arma Migliorato", "Ira Extra", "Iracondo Esperto",
    "Ispirazione Extra", "Ki Extra", "Maestria negli Incantesimi Maggiore", "Maestria negli Incantesimi Minore", "Maestria nelle Armi Orchesche",
    "Metafocus Spontaneo", "Mostri Evocati Evoluti", "Nemesi Demoniaca", "Nemico Prescelto per gli Incantesimi", "Obbedienza Agonizzante",
    "Occhiata Estesa", "Odio Immenso", "Orazioni o Trucchetti Extra", "Ottimo Compagno", "Padronanza degli Incantesimi Spontanei Extra",
    "Palato Diverso", "Parola Extra", "Possessione Demoniaca", "Potere d'Ira Extra", "Potere di Focus Extra", "Potere Risonante Esteso",
    "Preparazione Brillante degli Incantesimi", "Prodigio", "Profondo Legame con il Catalizzatore", "Radianza Paradisiaca", "Resistenza Ampliata",
    "Resistenze Immonde Ampliate", "Retaggio Stregonesco Migliorato", "Riassegnazione Efficiente del Focus", "Riassegnazione Rapida del Focus",
    "Ricarica Rapida", "Riserva Arcana Extra", "Rivelazione Extra", "Rivelazioni Abbondanti", "Sahir-Afiyun", "Scoperta Extra", "Scorta Extra",
    "Scudo Specializzato", "Scudo Specializzato Superiore", "Segreto dello Spirito Frantuma-Acciaio", "Segreto Extra", "Stile Perfetto",
    "Stirpe Manifesta", "Tattico Esperto", "Terzo Occhio", "Trucco con l'Equipaggiamento", "Trucco del Mesmerista Extra", "Versatilità Marziale",
    "Vigoria Extra"
  ].map(norm));
  const MAX_RIPETIZIONI = { [norm('Vigoria Extra')]: 3, [norm("Disposizione dell'Ambiente")]: 4, [norm('Potere di Focus Extra')]: 7 };
  // Quante altre volte si può ancora prendere un talento (0 = già preso e non ripetibile, o arrivato al massimo)
  function puoRiprendere(d, nome) {
    const b = norm(nome);
    const volte = d.capacita.filter((x) => norm(x.nome || '') === b || baseTalento(x.nome || '') === b).length;
    if (!volte || talentoConScelta(nome)) return { volte, ok: true };
    if (!TALENTI_RIPETIBILI.has(b) && b !== norm(NOME_INC_AGGIUNTIVI)) return { volte, ok: false };
    return { volte, ok: volte < (MAX_RIPETIZIONI[b] || Infinity), max: MAX_RIPETIZIONI[b] || 0 };
  }
  function sceltaTalentoHtml(p, idSel, soloTipo = '') {
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    // I talenti ripetibili (Fattura Extra, Incantesimi Aggiuntivi…) restano nell'elenco anche se già presi
    const ok = [], forse = [];
    for (const t of TALENTI.voci) {
      if (t.tipi.includes('Mitico') || !puoRiprendere(d, t.nome).ok) continue;
      if (soloTipo && !t.tipi.includes(soloTipo)) continue;
      const s = statoTalento(t, p, d, c);
      if (s.stato === 'ok') ok.push(t); else if (s.stato === 'forse') forse.push(t);
    }
    const giaVolte = (t) => { const v = talentoConScelta(t.nome) ? 0 : puoRiprendere(d, t.nome).volte; return v ? ` · già preso${v > 1 ? ` ${v} volte` : ''}` : ''; };
    const opzioni = (l) => l.map((t) => `<option value="${esc(t.nome)}">${esc(t.nome)}${t.tipi.length ? ` (${esc(t.tipi.join(', '))})` : ''}${giaVolte(t)}</option>`).join('');
    return `<span class="tal-scelta"><select id="${idSel}"><option value="">— scegli tra ${ok.length + forse.length} talenti acquisibili —</option>
      ${ok.length ? `<optgroup label="Prerequisiti soddisfatti">${opzioni(ok)}</optgroup>` : ''}${forse.length ? `<optgroup label="Prerequisiti da verificare a mano">${opzioni(forse)}</optgroup>` : ''}${soloTipo ? '' : opzioniScoperteArcane(d)}</select>
      <button class="btn-mini" data-azione="pf1-talento-scelto" data-id="${p.id}" data-sel="${idSel}" title="Descrizione dal wiki" data-solo-info="1">i</button>
      <button class="btn-piccolo" data-azione="pf1-talento-scelto" data-id="${p.id}" data-sel="${idSel}">+ Prendi</button></span>`;
  }
  function sezioneTalenti(p) {
    const f = filtriTalenti;
    const s = (k, lista, v) => `<select data-filtro-talenti="${k}">${opz(lista, v)}</select>`;
    return `<div class="tal-filtri">
        <label>Nome <input type="search" data-filtro-talenti="testo" value="${esc(f.testo)}" placeholder="italiano o originale"></label>
        <label>Tipo ${s('tipo', [['', 'tutti'], ...TALENTI.tipi.filter((t) => t !== 'Mitico').map((t) => [t, t])], f.tipo)}</label>
        <label>Prerequisiti <input type="search" data-filtro-talenti="pre" value="${esc(f.pre)}" placeholder="es. Schivare, Forza"></label>
        <label>Manuale ${s('manuale', [['', 'tutti'], ...TALENTI.manuali.map((m) => [m, m])], f.manuale)}</label>
        <label>Mostra ${s('stato', [['', 'tutti'], ['acquisibili', 'acquisibili (anche da verificare)'], ['ok', 'solo con prerequisiti soddisfatti'], ['no', 'solo non acquisibili']], f.stato)}</label>
        <label>Mitici ${s('mitici', [['no', 'esclusi'], ['si', 'inclusi'], ['solo', 'solo mitici']], f.mitici)}</label>
      </div>
      <p class="muto pf-aiuto"><span class="pre-ok">verde</span> = soddisfatto, <span class="pre-no">rosso</span> = manca, <span class="pre-forse">giallo</span> = da verificare a mano (privilegi di classe, scelte particolari…). Un talento con un prerequisito mancante si vede ma non si può prendere.</p>
      <div id="elenco-talenti" data-pg="${p.id}">${chiuse.has('talenti') ? '' : listaTalentiHtml(p)}</div>`;
  }
  const bonusAperti = new Set(); // bonus con l'editor degli effetti aperto
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el.classList?.contains('cap-riga')) { if (el.open) capAperte.add(el.dataset.cap); else capAperte.delete(el.dataset.cap); }
    if (el.classList?.contains('pf-sez') || el.dataset?.sez === 'talenti' || el.dataset?.sez === 'cap-aggiungi') { if (el.open) chiuse.delete(el.dataset.sez); else chiuse.add(el.dataset.sez); }
    // L'elenco dei talenti si costruisce solo quando lo si apre
    if (el.dataset?.sez === 'talenti' && el.open) {
      const box = el.querySelector('#elenco-talenti');
      if (box && !box.innerHTML.trim()) box.innerHTML = listaTalentiHtml(ctx.personaggio(box.dataset.pg));
    }
  }, true);

  function aiutanti(p, c) {
    const v = mappa(c);
    const id = p.id;
    const campo = (percorso, valore, extra = '') => `<input data-pf1="${esc(percorso)}" data-id="${id}" value="${esc(valore ?? '')}" ${extra}>`;
    return {
      v,
      k: (chiave) => `<span data-calc="${esc(chiave)}">${esc(v[chiave] ?? '')}</span>`,
      campo,
      num: (percorso, valore, extra = '') => campo(percorso, valore, `type="number" data-tipo="numero" ${extra}`),
      chk: (percorso, valore, extra = '') => `<input type="checkbox" data-pf1="${esc(percorso)}" data-id="${id}" ${valore ? 'checked' : ''} ${extra}>`,
      sel: (percorso, lista, valore, extra = '') => `<select data-pf1="${esc(percorso)}" data-id="${id}" ${extra}>${opz(lista, valore)}</select>`,
      dado: (tiro, titolo) => `<button class="btn-dado" data-azione="pf1-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">🎲</button>`,
      togli: (lista, elem, extra = '') => `<button class="btn-x" data-azione="pf1-rimuovi" data-id="${id}" data-lista="${esc(lista)}" data-elem="${esc(elem)}" ${extra} title="Rimuovi">×</button>`,
      aggiungi: (lista, testo) => `<button class="btn-piccolo" data-azione="pf1-aggiungi" data-id="${id}" data-lista="${lista}">+ ${testo}</button>`,
    };
  }

  // Libro degli incantesimi / formulario / famiglio: cosa contiene, per livello, con preparazione rapida
  function vistaLibro(p, inc, libro, elenco, codice, togli) {
    const id = p.id;
    const d = dati(p);
    const voci = inc.libro || [];
    const [nomeLibro, cosa] = libro;
    const preparati = new Map((inc.incantesimi || []).map((s) => [norm(s.nome), n(s.preparati)]));
    const livelli = [...new Set(voci.map((s) => n(s.livello)))].sort((a, b) => a - b);
    const righe = livelli.map((L) => `<div class="pf-libro-liv"><b>${L}°</b><div class="pf-libro-voci">${voci.filter((s) => n(s.livello) === L)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((s) => {
        const v = incantesimoDi(s.nome);
        const prep = preparati.get(norm(s.nome)) || 0;
        return `<span class="pf-libro-voce${prep ? ' preparato' : ''}">${esc(s.nome)}${v ? ` <small class="muto" title="${esc(v.scuola)}">${esc(v.base)}</small><button class="btn-mini" data-azione="pf1-info-inc" data-nome="${esc(v.nome)}" title="Descrizione dal wiki">i</button>` : ''}
          <button class="btn-mini pf-libro-prep" data-azione="pf1-libro-prepara" data-id="${id}" data-inc="${inc.id}" data-libro="${s.id}" title="Prepara una copia per oggi${prep ? ` (già preparate: ${prep})` : ''}">${prep ? `✔${prep > 1 ? ` ${prep}` : ''}` : 'prep'}</button>${togli(`incantatori#${inc.id}|libro`, s.id)}</span>`;
      }).join('')}</div></div>`).join('');
    const mago = nomeClasse(inc.classe) === 'Mago';
    const opposte = mago ? (d.mago.opposte || []).filter(Boolean) : [];
    const trucchetti = mago ? elenco.filter((v) => v.livelli[codice] === 0 && !opposte.includes(v.base) && !voci.some((s) => norm(s.nome) === norm(v.nome))).length : 0;
    const aiuto = mago ? 'Al 1° livello: tutti i trucchetti (tranne le scuole opposte), 3 incantesimi di 1° livello più il mod. di INT; a ogni nuovo livello 2 incantesimi gratuiti. Si preparano solo quelli scritti nel libro, tranne Lettura del Magico.'
      : cosa === 'formule' ? 'Si preparano solo le formule del formulario; si aggiungono come un mago aggiunge incantesimi al suo libro.'
        : cosa === 'incantesimi custoditi' ? 'Il famiglio custodisce gli incantesimi del fattucchiere: si preparano solo quelli che conosce.'
          : 'Si preparano solo gli incantesimi scritti nel libro.';
    return `<div class="pf-libro">
      <div class="pf-riga"><b>📖 ${esc(nomeLibro)}</b> <span class="muto">${voci.length} ${esc(cosa)}</span>
        <button class="btn-piccolo" data-azione="pf1-apri-grimorio" data-id="${id}" data-inc="${inc.id}" title="Apre il libro in una finestra a parte, da sfogliare con i segnalibri">📖 Apri il libro</button>
        ${trucchetti ? `<button class="btn-piccolo" data-azione="pf1-libro-trucchetti" data-id="${id}" data-inc="${inc.id}" title="Scrive nel libro tutti i trucchetti da mago che mancano, esclusi quelli delle scuole opposte">+ tutti i trucchetti (${trucchetti})</button>` : ''}</div>
      <p class="muto pf-aiuto">${aiuto} «prep» prepara una copia per oggi; nell'«Elenco del wiki» qui sotto il tasto 📖 lo scrive qui.</p>
      ${righe || '<p class="muto">Ancora vuoto.</p>'}
      <form class="riga-form pf-form" data-form="pf1-libro" autocomplete="off">
        <input type="hidden" name="pg" value="${id}"><input type="hidden" name="inc" value="${inc.id}">
        <input name="nome" placeholder="Scrivi nel ${esc(nomeLibro.toLowerCase())}…" required${elenco.length ? ` list="elenco-inc-${inc.id}"` : ''}>
        <input name="livello" type="number" min="0" max="9" value="1" aria-label="Livello" title="Se è nell'elenco della classe, il livello viene preso da lì">
        <button>Scrivi</button>
      </form>
    </div>`;
  }

  // ---- Il libro degli incantesimi in una finestra a parte: pagine, segnalibri di stoffa da 0° a 9° ----
  const grimorio = { livello: null, incantesimo: null }; // pagina aperta (resta mentre la finestra si aggiorna)
  const testiGrimorio = new Map(); // nome incantesimo -> testo dal wiki (letto una volta)
  const NOMI_LIVELLO = ['Trucchetti', 'Primo livello', 'Secondo livello', 'Terzo livello', 'Quarto livello', 'Quinto livello', 'Sesto livello', 'Settimo livello', 'Ottavo livello', 'Nono livello'];
  // Incantesimi mitici scelti nella sezione Mitico (capacità «Incantesimi Mitici»): si riconoscono per nome
  const incMitici = (d) => (n(d.mitico?.grado) > 0 ? new Set((d.mitico.incantesimi || []).map((s) => norm(s.nome || '')).filter(Boolean)) : new Set());
  const SEGNO_MITICO = '<span class="inc-mitico" title="Incantesimo mitico: puoi spendere potere mitico quando lo lanci per la versione potenziata">✦ mitico</span>';
  const NOTA_MITICO = `<div class="grim-dati grim-mitico"><div>✦ <i>Conosci la versione mitica</i>: quando lo lanci puoi spendere usi del potere mitico per potenziarlo.
    <a href="https://aonprd.com/MythicSpells.aspx" target="_blank" rel="noopener">Elenco degli incantesimi mitici (inglese) ↗</a></div></div>`;
  function vistaGrimorio(p, incId) {
    if (!p) return '<p class="vuoto">Personaggio non trovato.</p>';
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    const inc = d.incantatori.find((x) => x.id === incId) || d.incantatori.find((x) => libroDi(x));
    if (!inc) return '<p class="vuoto">Questo personaggio non ha un libro degli incantesimi.</p>';
    const ci = c.incantatori.find((x) => x.id === inc.id);
    const [nomeLibro, cosa] = libroDi(inc) || ['Libro degli incantesimi', 'incantesimi'];
    document.title = `${nomeLibro} — ${p.nome}`;
    const voci = inc.libro || [];
    const mitici = incMitici(d);
    const accessibili = new Set((ci?.livelli || []).filter((l) => l.base !== '').map((l) => l.L));
    // "M" = segnalibro degli incantesimi mitici (di ogni livello)
    const perLivello = (L) => voci.filter((s) => (L === 'M' ? mitici.has(norm(s.nome)) : n(s.livello) === L))
      .sort((a, b) => (L === 'M' ? n(a.livello) - n(b.livello) : 0) || a.nome.localeCompare(b.nome, 'it'));
    // Pagina aperta: quella scelta, altrimenti il primo livello con qualcosa scritto
    if (grimorio.livello == null || grimorio.p !== p.id || (grimorio.livello === 'M' && !mitici.size)) {
      grimorio.p = p.id;
      grimorio.livello = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((L) => perLivello(L).length) ?? 0;
      grimorio.incantesimo = null;
    }
    const L = grimorio.livello;
    const lista = perLivello(L);
    const preparati = new Map((inc.incantesimi || []).map((s) => [norm(s.nome), n(s.preparati)]));
    const slot = L === 'M' ? null : ci?.livelli.find((l) => l.L === L);
    const nastri = Array.from({ length: 10 }, (_, k) => {
      const quanti = perLivello(k).length;
      return `<button class="grim-nastro nastro-${k}${k === L ? ' aperto' : ''}${accessibili.has(k) ? '' : ' lontano'}${quanti ? '' : ' vuoto'}" data-azione="grim-livello" data-l="${k}" title="${NOMI_LIVELLO[k]}: ${quanti} ${esc(cosa)}${accessibili.has(k) ? '' : ' (livello non ancora accessibile)'}">
        <span class="stoffa"><b>${k}°</b>${quanti ? `<small>${quanti}</small>` : ''}</span></button>`;
    }).join('') + (mitici.size ? `<button class="grim-nastro nastro-mitico${L === 'M' ? ' aperto' : ''}" data-azione="grim-livello" data-l="M" title="Incantesimi mitici: ${perLivello('M').length}">
        <span class="stoffa"><b>✦</b><small>${perLivello('M').length}</small></span></button>` : '');
    const elenco = lista.map((s) => {
      const v = incantesimoDi(s.nome);
      const prep = preparati.get(norm(s.nome)) || 0;
      return `<button class="grim-voce${grimorio.incantesimo === s.nome ? ' scelta' : ''}${mitici.has(norm(s.nome)) ? ' mitica' : ''}" data-azione="grim-inc" data-nome="${esc(s.nome)}">
        <span class="grim-voce-nome">${esc(s.nome)}${L === 'M' ? ` <small>(${n(s.livello)}°)</small>` : ''}</span>
        ${mitici.has(norm(s.nome)) && L !== 'M' ? SEGNO_MITICO : ''}
        ${v ? `<small class="grim-scuola">${esc(v.base)}</small>` : ''}
        ${prep ? `<span class="grim-prep" title="Preparat${prep > 1 ? 'e' : 'a'} oggi">${'✦'.repeat(Math.min(prep, 5))}</span>` : ''}
      </button>`;
    }).join('');
    // Incantesimi mitici scelti ma non scritti in questo libro
    const fuori = L === 'M' ? (d.mitico.incantesimi || []).filter((s) => s.nome && !voci.some((x) => norm(x.nome) === norm(s.nome))).map((s) => s.nome) : [];
    const sinistra = L === 'M'
      ? `<div class="grim-intestazione"><div class="grim-capolettera">✦</div>
          <div><h2>Incantesimi mitici</h2><div class="grim-sotto">${lista.length} scritt${lista.length === 1 ? 'o' : 'i'} in questo ${esc(nomeLibro.toLowerCase())} · si potenziano spendendo potere mitico</div></div></div>
        <div class="grim-fregio">❦</div>
        <div class="grim-elenco">${elenco || '<p class="grim-vuota">Nessuno degli incantesimi mitici scelti è scritto in questo libro.</p>'}</div>
        ${fuori.length ? `<p class="grim-vuota">Scelti come mitici ma non scritti qui: ${esc(fuori.join(', '))}.</p>` : ''}`
      : `<div class="grim-intestazione"><div class="grim-capolettera">${L}</div>
        <div><h2>${NOMI_LIVELLO[L]}</h2><div class="grim-sotto">${lista.length} ${esc(cosa)}${slot && slot.base !== '' ? ` · ${slot.tot ?? slot.base} al giorno` : accessibili.has(L) ? '' : ' · non ancora accessibile'}</div></div></div>
      <div class="grim-fregio">❦</div>
      <div class="grim-elenco">${elenco || `<p class="grim-vuota">Nessun incantesimo di questo livello è scritto nel ${esc(nomeLibro.toLowerCase())}.</p>`}</div>`;
    // Pagina destra: l'incantesimo scelto, oppure il frontespizio
    const scelto = grimorio.incantesimo && lista.find((s) => s.nome === grimorio.incantesimo);
    const v = scelto ? incantesimoDi(scelto.nome) : null;
    const listeNomi = v ? Object.entries(v.livelli).map(([cod, liv]) => `${INC_DATI.liste[cod] || cod} ${liv}`).join(', ') : '';
    const testo = scelto ? testiGrimorio.get(norm(scelto.nome)) : null;
    const destra = scelto
      ? `<h2 class="grim-titolo">${esc(scelto.nome)}</h2>
        ${v ? `<div class="grim-dati"><div><i>Scuola</i> ${esc(v.scuola)}</div><div><i>Livello</i> ${esc(listeNomi)}</div>${datiTecnici(v.nome).map(([e, x]) => `<div><i>${e}</i> ${esc(x)}</div>`).join('')}</div>` : ''}
        ${preparati.get(norm(scelto.nome)) ? `<div class="grim-dati"><div><i>Preparato oggi</i> ${preparati.get(norm(scelto.nome))} ${preparati.get(norm(scelto.nome)) > 1 ? 'volte' : 'volta'}</div></div>` : ''}
        ${mitici.has(norm(scelto.nome)) ? NOTA_MITICO : ''}
        <div class="grim-fregio">❧</div>
        <div class="grim-testo" id="grim-testo">${testo == null ? '<p class="grim-carica">Sfoglio le pagine del wiki…</p>' : testo ? testo.split(/\n{2,}/).map((x) => `<p>${esc(x)}</p>`).join('') : '<p class="grim-carica">Nessuna descrizione trovata: il testo è nel wiki.</p>'}</div>`
      : `<div class="grim-frontespizio">
          <div class="grim-fregio grande">✠</div>
          <h1>${esc(nomeLibro)}</h1>
          <div class="grim-di">di</div>
          <h2>${esc(p.nome)}</h2>
          <div class="grim-fregio">❦</div>
          <p>${esc(nomeClasse(inc.classe) || inc.classe)} · livello dell'incantatore ${ci?.cl ?? '?'}</p>
          <p>${voci.length} ${esc(cosa)} scritti</p>
          ${mitici.size ? `<p class="grim-mitici-front">✦ ${perLivello('M').length} incantesim${perLivello('M').length === 1 ? 'o' : 'i'} mitic${perLivello('M').length === 1 ? 'o' : 'i'} (segnalibro ✦)</p>` : ''}
          <p class="grim-consiglio">Scegli un segnalibro in alto e un incantesimo dalla pagina di sinistra.</p>
        </div>`;
    if (scelto && testo == null) caricaTestoGrimorio(scelto.nome);
    return `<div class="grimorio">
      <div class="grim-libro">
        <div class="grim-nastri">${nastri}</div>
        <div class="grim-pagina grim-sinistra">${sinistra}</div>
        <div class="grim-dorso" aria-hidden="true"></div>
        <div class="grim-pagina grim-destra">${destra}<div class="grim-numero">${L === 'M' ? '✦' : L * 2 + 2}</div></div>
      </div>
      <p class="grim-nota">Il libro si aggiorna da solo quando modifichi la scheda; le preparazioni si fanno nella scheda del personaggio.</p>
    </div>`;
  }
  // ---- Breviario del chierico (e degli altri incantatori divini che preparano): la memorizzazione del giorno ----
  const breviario = { livello: null, incantesimo: null, filtro: '', p: null };
  const NOMI_PREGHIERA = ['Orazioni', 'Preghiere di 1° livello', 'Preghiere di 2° livello', 'Preghiere di 3° livello', 'Preghiere di 4° livello', 'Preghiere di 5° livello', 'Preghiere di 6° livello', 'Preghiere di 7° livello', 'Preghiere di 8° livello', 'Preghiere di 9° livello'];
  const ROMANI = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  // Incantatori divini che preparano ogni giorno da tutta la lista (non da un libro)
  const haBreviario = (inc) => inc.tipo === 'preparati' && !libroDi(inc) && CLASSI_DIVINE.has(nomeClasse(inc.classe));
  function vistaBreviario(p, incId) {
    if (!p) return '<p class="vuoto">Personaggio non trovato.</p>';
    const d = dati(p);
    const c = calcola(p, ctx.regDi(p));
    const inc = d.incantatori.find((x) => x.id === incId) || d.incantatori.find(haBreviario);
    if (!inc) return '<p class="vuoto">Questo personaggio non prepara incantesimi divini.</p>';
    const ci = c.incantatori.find((x) => x.id === inc.id);
    const classe = nomeClasse(inc.classe) || inc.classe;
    const dio = d.fede?.divinita || '';
    document.title = `Breviario — ${p.nome}`;
    const codice = listaDi(inc);
    const elenco = codice ? [...INCANTESIMI.values()].filter((v) => v.livelli[codice] !== undefined) : [];
    const accessibili = (ci?.livelli || []).filter((l) => l.base !== '').map((l) => l.L);
    if (breviario.livello == null || breviario.p !== p.id) { breviario.p = p.id; breviario.livello = accessibili.includes(1) ? 1 : 0; breviario.incantesimo = null; }
    const L = breviario.livello;
    const slot = ci?.livelli.find((x) => x.L === L);
    const preparati = (inc.incantesimi || []).filter((s) => n(s.livello) === L);
    const normali = preparati.filter((s) => s.note !== 'dominio');
    const diDominio = preparati.filter((s) => s.note === 'dominio');
    const usati = normali.reduce((a, s) => a + n(s.preparati), 0);
    const totNormali = slot ? Math.max(0, n(slot.tot) - n(slot.dominio)) : 0;
    const attr = `data-remoto data-id="${p.id}" data-inc="${inc.id}"`;
    // Incantesimi di dominio di questo livello (uno per dominio)
    const domini = L > 0 ? slotFede(d).filter((sc) => sc.classe === classe && sc.incantesimi && sc.scelta.dominio).map((sc) => ({ dominio: sc.scelta.sotto || sc.scelta.dominio, nome: incantesimiSlot(sc)[L - 1] })).filter((x) => x.nome) : [];
    const nastri = Array.from({ length: 10 }, (_, k) => {
      const s2 = ci?.livelli.find((x) => x.L === k);
      const prep = (inc.incantesimi || []).filter((x) => n(x.livello) === k).reduce((a, x) => a + n(x.preparati), 0);
      const ok = accessibili.includes(k);
      return `<button class="grim-nastro sacro-${k}${k === L ? ' aperto' : ''}${ok ? '' : ' lontano'}" data-azione="brev-livello" data-l="${k}" title="${NOMI_PREGHIERA[k]}${ok ? `: ${prep}/${s2?.tot ?? 0} preparate` : ' (non ancora concesse)'}">
        <span class="stoffa"><b>${ROMANI[k]}</b>${ok ? `<small>${prep}/${s2?.tot ?? 0}</small>` : ''}</span></button>`;
    }).join('');
    const mitici = incMitici(d);
    const rigaPreparata = (s) => {
      const restanti = n(s.preparati) - n(s.lanciati);
      return `<div class="brev-prep${restanti <= 0 && L > 0 ? ' esaurita' : ''}${mitici.has(norm(s.nome)) ? ' mitica' : ''}">
        <button class="brev-nome" data-azione="brev-inc" data-nome="${esc(s.nome)}">${esc(s.nome)}</button>${mitici.has(norm(s.nome)) ? SEGNO_MITICO : ''}
        <span class="brev-copie" title="Copie preparate (barrate quelle già lanciate)">${Array.from({ length: n(s.preparati) }, (_, i) => `<i class="${i < n(s.lanciati) ? 'spenta' : ''}">✦</i>`).join('')}</span>
        ${L > 0 ? `<button class="brev-tasto" data-azione="brev-lancia" ${attr} data-sp="${s.id}" ${restanti <= 0 ? 'disabled' : ''} title="Lancia una copia">Lancia</button>` : ''}
        ${n(s.lanciati) ? `<button class="brev-tasto" data-azione="brev-ripristina" ${attr} data-sp="${s.id}" title="Annulla l'ultimo lancio">↺</button>` : ''}
        <button class="brev-tasto meno" data-azione="brev-togli" ${attr} data-sp="${s.id}" title="Togli una copia preparata">−</button>
      </div>`;
    };
    const sinistra = `<div class="brev-intestazione"><div class="brev-raggiera">${ROMANI[L]}</div>
        <h2>${NOMI_PREGHIERA[L]}</h2>
        <div class="grim-sotto">${!accessibili.includes(L) ? 'non ancora concesse dalla divinità' : L === 0 ? `${slot?.tot ?? 0} orazioni preparate, si lanciano a volontà` : `${usati} di ${totNormali} preparate${slot?.dominio ? ' · +1 di dominio' : ''}`} · CD ${slot?.cd ?? '—'}</div></div>
      <div class="brev-fregio">✠</div>
      <h3 class="brev-titoletto">Memorizzate per oggi</h3>
      ${normali.map(rigaPreparata).join('') || '<p class="grim-vuota">Nessuna preghiera ancora: sceglile dalla pagina a destra.</p>'}
      ${L > 0 && slot?.dominio ? `<h3 class="brev-titoletto">Slot di dominio</h3>
        ${diDominio.map(rigaPreparata).join('') || `<div class="brev-domini">${domini.map((x) => `<button class="brev-dominio" data-azione="brev-prepara" ${attr} data-nome="${esc(x.nome)}" data-livello="${L}" data-dominio="1" title="Prepara nello slot di dominio">☀ ${esc(x.nome)} <small>(${esc(x.dominio)})</small></button>`).join('') || '<p class="grim-vuota">Scegli i domini nella scheda (Divinità e domini).</p>'}</div>`}` : ''}
      ${usati > totNormali && L > 0 ? `<p class="brev-avviso">Hai preparato ${usati - totNormali} preghier${usati - totNormali > 1 ? 'e' : 'a'} in più degli slot disponibili.</p>` : ''}`;
    // Pagina destra: la lista della divinità (da sfogliare e preparare) o la preghiera scelta
    const scelta = breviario.incantesimo ? incantesimoDi(breviario.incantesimo) : null;
    const testo = scelta ? testiGrimorio.get(norm(scelta.nome)) : null;
    if (scelta && testo == null) caricaTestoGrimorio(scelta.nome);
    const filtro = norm(breviario.filtro || '');
    const voci = elenco.filter((v) => v.livelli[codice] === L && (!filtro || norm(v.nome).includes(filtro))).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const destra = scelta
      ? `<button class="brev-indietro" data-azione="brev-inc" data-nome="">← torna all'elenco</button>
        <h2 class="grim-titolo brev-titolo">${esc(scelta.nome)}</h2>
        <div class="grim-dati"><div><i>Scuola</i> ${esc(scelta.scuola)}</div><div><i>Livello</i> ${esc(Object.entries(scelta.livelli).map(([cod, liv]) => `${INC_DATI.liste[cod] || cod} ${liv}`).join(', '))}</div>${datiTecnici(scelta.nome).map(([e, x]) => `<div><i>${e}</i> ${esc(x)}</div>`).join('')}</div>
        ${mitici.has(norm(scelta.nome)) ? NOTA_MITICO : ''}
        ${scelta.livelli[codice] === L && accessibili.includes(L) ? `<div class="brev-centro"><button class="brev-prepara grande" data-azione="brev-prepara" ${attr} data-nome="${esc(scelta.nome)}" data-livello="${L}">✠ Prepara per oggi</button></div>` : ''}
        <div class="brev-fregio">✠</div>
        <div class="grim-testo" id="grim-testo">${testo == null ? '<p class="grim-carica">Sfoglio le pagine sacre…</p>' : testo ? testo.split(/\n{2,}/).map((x) => `<p>${esc(x)}</p>`).join('') : '<p class="grim-carica">Descrizione non disponibile qui (solo nell\'app).</p>'}</div>`
      : `<h2 class="brev-lista-titolo">Le preghiere concesse</h2>
        <div class="grim-sotto brev-centro">${voci.length} incantesimi di ${L === 0 ? 'livello 0' : `${L}° livello`} della lista ${esc(INC_DATI.liste[codice] || classe)}</div>
        <input class="brev-cerca" data-brev-filtro placeholder="Cerca una preghiera…" value="${esc(breviario.filtro || '')}">
        <div class="brev-lista">${voci.map((v) => {
          const gia = preparati.find((s) => norm(s.nome) === norm(v.nome));
          return `<div class="brev-voce${gia ? ' presa' : ''}${mitici.has(norm(v.nome)) ? ' mitica' : ''}">
            <button class="brev-nome" data-azione="brev-inc" data-nome="${esc(v.nome)}">${esc(v.nome)}</button>${mitici.has(norm(v.nome)) ? SEGNO_MITICO : ''}
            <small class="grim-scuola">${esc(v.base)}</small>
            ${accessibili.includes(L) ? `<button class="brev-prepara" data-azione="brev-prepara" ${attr} data-nome="${esc(v.nome)}" data-livello="${L}" title="Prepara per oggi${gia ? ` (già ${gia.preparati})` : ''}">${gia ? `✦${n(gia.preparati) > 1 ? n(gia.preparati) : ''} +` : '+'}</button>` : ''}
          </div>`;
        }).join('') || '<p class="grim-vuota">Nessuna preghiera trovata.</p>'}</div>`;
    return `<div class="grimorio sacro">
      <div class="grim-libro">
        <div class="grim-nastri">${nastri}</div>
        <div class="grim-pagina grim-sinistra"><div class="brev-cornice">${sinistra}</div></div>
        <div class="grim-dorso" aria-hidden="true"></div>
        <div class="grim-pagina grim-destra"><div class="brev-cornice">${destra}</div></div>
      </div>
      <p class="grim-nota">✠ Breviario di ${esc(p.nome)}${dio ? `, servitore di ${esc(dio)}` : ''} · ${esc(classe)}, livello dell'incantatore ${ci?.cl ?? '?'} · le scelte vengono scritte nella scheda del personaggio.</p>
    </div>`;
  }

  function caricaTestoGrimorio(nome) {
    const chiave = norm(nome);
    if (testiGrimorio.has(chiave) || testiGrimorio.has('…' + chiave)) return;
    testiGrimorio.set('…' + chiave, true);
    const v = incantesimoDi(nome);
    let motivo = '';
    ctx.wiki(paginaWiki(v?.pagina || `Incantesimi/${nome}`))
      .then((html) => estraiIncantesimo(new DOMParser().parseFromString(html, 'text/html')))
      .catch((e) => { motivo = String(e?.message || e); return null; })
      .then((t) => {
        // Se il wiki non ha risposto (verifica anti-bot, rete) non si memorizza nulla: si riprova la volta dopo
        if (t !== null) testiGrimorio.set(chiave, t || '');
        testiGrimorio.delete('…' + chiave);
        const box = document.getElementById('grim-testo');
        if (box && grimorio.incantesimo && norm(grimorio.incantesimo) === chiave) {
          box.innerHTML = t ? t.split(/\n{2,}/).map((x) => `<p>${esc(x)}</p>`).join('')
            : /verifica/i.test(motivo) ? '<p class="grim-carica">Il wiki ora chiede una verifica anti-bot: la descrizione si legge sul sito, nel browser.</p>'
              : /solo nell/i.test(motivo) ? '<p class="grim-carica">Descrizione non disponibile qui (solo nell\'app): usa il pulsante «i» nella scheda.</p>'
                : '<p class="grim-carica">Descrizione non disponibile in questo momento: il testo è sul wiki.</p>';
        }
      });
  }

  // ---- Organizzazione della scheda: linguette per categoria, modalità «Al tavolo», ricerca, promemoria ----
  const CATEGORIE_SCHEDA = [['tutto', 'Tutto', '📜'], ['personaggio', 'Personaggio', '🧝'], ['combattimento', 'Combattimento', '⚔'], ['abilita', 'Abilità e talenti', '🎯'],
    ['magia', 'Magia', '✨'], ['classe', 'Classe', '🛡'], ['equip', 'Equipaggiamento', '🎒']];
  const CAT_SEZ = {
    razza: 'personaggio', lingue: 'personaggio', classi: 'personaggio', preferita: 'personaggio', avanzamento: 'personaggio', prestigio: 'personaggio', archetipi: 'personaggio',
    fede: 'personaggio', mitico: 'personaggio', progressione: 'personaggio', tratti: 'abilita',
    bonus: 'combattimento', caratteristiche: 'combattimento', ts: 'combattimento', difese: 'combattimento', resistenze: 'combattimento', attacchi: 'combattimento',
    abilita: 'abilita', capacita: 'abilita', incantesimi: 'magia', energia: 'magia', mago: 'magia', stirpe: 'magia', 'stirpe-ira': 'classe', oracolo: 'magia', mistificatore: 'magia',
    fattucchiere: 'magia', arcanista: 'magia', maestro: 'magia', equip: 'equip', officina: 'equip', compagni: 'classe',
  };
  // Sezioni che servono a costruire il personaggio: «Al tavolo» si nascondono
  const SEZ_COSTRUZIONE = new Set(['razza', 'lingue', 'classi', 'preferita', 'avanzamento', 'prestigio', 'archetipi', 'progressione', 'officina', 'tratti']);
  const leggi = (k2, def) => { try { return localStorage.getItem(k2) || def; } catch { return def; } };
  const scrivi = (k2, v) => { try { localStorage.setItem(k2, v); } catch { /* vale per ora */ } };
  let catScheda = leggi('pf1-categoria', 'tutto');
  let modoScheda = leggi('pf1-modo', 'costruzione');
  let cercaScheda = '';
  // Filtra le sezioni con il testo cercato (senza ridisegnare: il campo resta com'è)
  function filtraScheda() {
    const box = document.querySelector('.pf-scheda');
    if (!box) return;
    const q = norm(cercaScheda.trim());
    box.classList.toggle('pf-cercando', !!q);
    let trovate = 0;
    for (const sz of box.querySelectorAll('.pf-sez')) {
      const si = !q || norm(sz.textContent).includes(q) || [...sz.querySelectorAll('input, select, textarea')].some((x) => norm(x.value || x.selectedOptions?.[0]?.text || '').includes(q));
      sz.classList.toggle('pf-trovata', !!q && si);
      sz.classList.toggle('pf-esclusa', !!q && !si);
      if (q && si) { trovate++; if (!sz.open) sz.open = true; }
    }
    const conto = box.querySelector('.pf-cerca-conto');
    if (conto) conto.textContent = q ? (trovate ? `${trovate} sezion${trovate > 1 ? 'i' : 'e'}` : 'nessuna sezione') : '';
  }
  document.addEventListener('input', (e) => {
    if (e.target?.id !== 'pf1-cerca') return;
    cercaScheda = e.target.value;
    filtraScheda();
  });
  // Cose da fare sulla scheda, ognuna con la sezione dove si fa
  function daFare(p, d, c) {
    const dove = (t) => (/razza/.test(t) ? 'razza' : /classe/.test(t) ? 'classi' : /gradi/.test(t) ? 'abilita' : /talent/.test(t) ? 'capacita' : /aument/.test(t) ? 'avanzamento' : '');
    const out = mancaPerSalire(p, d, c).map((t) => ({ testo: t, sez: dove(t) }));
    const l = lingueDi(d, c);
    if (l.scelte.length < l.max) out.push({ testo: `puoi scegliere ${l.max - l.scelte.length === 1 ? 'una lingua' : `${l.max - l.scelte.length} lingue`}`, sez: 'lingue' });
    if (l.scelte.length > l.max) out.push({ testo: `troppe lingue (${l.scelte.length}/${l.max})`, sez: 'lingue' });
    if (livelloClasse(d, 'Stregone') && !stirpeDi(d)) out.push({ testo: 'scegli la stirpe dello stregone', sez: 'stirpe' });
    for (const ii of d.incantatori || []) {
      if (ii.tipo === 'spontanei' || ibrido(ii)) continue;
      const ci = c.incantatori.find((x) => x.id === ii.id);
      const manca = (ci?.livelli || []).find((lv) => lv.L > 0 && lv.base !== '' && !lv.troppoAlto && n(lv.tot) > 0
        && (ii.incantesimi || []).filter((x) => n(x.livello) === lv.L).reduce((a, x) => a + n(x.preparati) * (x.opposta ? 2 : 1), 0) < n(lv.tot));
      if (manca) out.push({ testo: `${ii.classe || 'Incantesimi'}: prepara gli incantesimi di ${manca.L}° livello`, sez: 'incantesimi' });
    }
    return out;
  }
  // Il cruscotto resta fisso in alto o scorre con la scheda: scelta di questo dispositivo (sul telefono scorre sempre)
  const crLibero = () => leggi('pf1-cruscotto', 'fisso') === 'libero';
  const crTasto = (libero) => ({ testo: libero ? '📌 Fissa in alto' : '↕ Fai scorrere', titolo: libero ? 'Ora la barra scorre con la scheda: clic per tenerla sempre in alto' : 'Ora la barra resta sempre in alto: clic per farla scorrere con la scheda' });
  // Cruscotto in cima alla scheda: i numeri che servono in gioco, sempre visibili; clic sul numero = tiro, sopra = da dove viene
  function cruscotto(p, d, c, k) {
    const id = p.id;
    const voce = (etich, chiave, tiro, dett, extra = '') => `<div class="pf-cr-voce">
        ${tiro ? `<button class="pf-cr-num" data-azione="pf1-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(etich)}">${k(chiave)}</button>` : `<b class="pf-cr-num">${k(chiave)}</b>`}
        <span class="pf-cr-etich">${etich}${extra}</span>${dett ? `<span class="pf-cr-dett" role="tooltip">${k(dett)}</span>` : ''}</div>`;
    const velPiu = velocitaClasse(d); // Movimento Veloce di Barbaro e Monaco
    const vel = velocitaRazza(d) ? velocitaRazza(d) + velPiu : 0;
    return `<div class="pf-cruscotto${crLibero() ? ' pf-cr-libero' : ''}" aria-label="Valori principali">
      <div class="pf-cr-pf" title="${esc(c.pfDett || '')}">
        <span class="pf-cr-etich">PF</span>
        <span class="pf-cr-pfval"><b>${k('pfatt')}</b><small>/ ${k('pfmax')}</small></span>
        <span class="pf-cr-pfbar"><i style="width:${c.pfMax > 0 ? Math.max(0, Math.min(100, Math.round((c.pfAtt / c.pfMax) * 100))) : 0}%"></i></span>
        <span class="pf-cr-pfmod"><input type="number" class="mini pf-cr-quanti" min="1" placeholder="1" aria-label="Quanti PF">
          <button class="btn-mini" data-azione="pf1-pf-cr" data-id="${id}" data-segno="-1" title="Danno: toglie i PF scritti (1 se vuoto)">−</button>
          <button class="btn-mini" data-azione="pf1-pf-cr" data-id="${id}" data-segno="1" title="Cura: aggiunge i PF scritti (1 se vuoto), fino al massimo">+</button></span>
      </div>
      ${voce('CA', 'ca', '', 'dett:ca', ` <small>cont. ${k('contatto')} · impr. ${k('sorpresa')}</small>`)}
      ${TS.map(([k2, nome]) => voce(nome, 'ts:' + k2, 'ts:' + k2, 'dett:ts:' + k2)).join('')}
      ${voce('Iniziativa', 'init', 'init', 'dett:init')}
      ${voce('BAB', 'bab', '', '')}
      ${voce('BMC', 'bmc', 'bmc', 'dett:bmc', ` <small>DMC ${k('dmc')}</small>`)}
      ${vel ? `<div class="pf-cr-voce"><b class="pf-cr-num">${esc(metri(vel))}</b><span class="pf-cr-etich">Velocità</span>${velPiu ? `<span class="pf-cr-dett" role="tooltip">razza ${esc(metri(velocitaRazza(d)))} · Movimento Veloce +${esc(metri(velPiu))}</span>` : ''}</div>` : ''}
      <button class="btn-mini pf-cr-fissa" data-azione="pf1-cr-fissa" title="${crTasto(crLibero()).titolo}">${crTasto(crLibero()).testo}</button>
    </div>`;
  }

  function vistaScheda(p, r) {
    const d = dati(p);
    const c = calcola(p, r);
    const id = p.id;
    const { k, campo, num, chk, sel, dado, togli, aggiungi } = aiutanti(p, c);
    const sezione = (chiave, titolo, corpo, extraTesta = '') => `<details class="pannello pf-sez" data-sez="${chiave}" data-cat="${CAT_SEZ[chiave] || 'classe'}"${SEZ_COSTRUZIONE.has(chiave) ? ' data-costr="1"' : ''} ${chiuse.has(chiave) ? '' : 'open'}>
        <summary><h3>${titolo}</h3>${extraTesta}</summary>${corpo}</details>`;
    if (cercaScheda) setTimeout(filtraScheda, 0);

    // Classi
    const classi = d.classi.map((cl) => `<div class="pf-riga">
        ${sceltaClasse(cl, id)}
        ${GIOCATORE ? `<span class="pf-liv-fisso" title="Nella scheda del giocatore i livelli si prendono uno alla volta con «⬆ Sali di livello»">Livello <b>${n(cl.livello)}</b></span>`
          : `<label>Livello ${num(`classi#${cl.id}|livello`, cl.livello, 'min="1" max="20"')}</label>
        <span class="pf-liv-btn"><button class="btn-mini" data-azione="pf1-classe-liv" data-id="${id}" data-cl="${cl.id}" data-d="-1" title="Togli un livello di ${esc(cl.nome || 'questa classe')}">−</button><button class="btn-mini" data-azione="pf1-classe-liv" data-id="${id}" data-cl="${cl.id}" data-d="1" title="Aggiungi un livello (senza la procedura di salita)">+</button></span>`}
        ${GIOCATORE && nomeClasse(cl.nome)
          // Scheda del giocatore, classe dell'elenco: dado vita, BAB e TS vengono dalla classe e non si cambiano
          ? `<span class="pf-liv-fisso" title="Valori della classe (Golarion Insider)">DV <b>d${n(cl.dv)}</b> · BAB <b>${{ pieno: 'pieno', '3/4': '¾', '1/2': '½' }[cl.bab] || esc(cl.bab)}</b> · TS buoni <b>${[cl.tempra && 'Tem', cl.riflessi && 'Rif', cl.volonta && 'Vol'].filter(Boolean).join(', ') || '—'}</b> · Gradi/liv <b>${n(cl.gradi)}</b></span>`
          : `<label>DV ${sel(`classi#${cl.id}|dv`, [6, 8, 10, 12].map((x) => [x, 'd' + x]), cl.dv, 'data-tipo="numero"')}</label>
        <label>BAB ${sel(`classi#${cl.id}|bab`, [['pieno', 'pieno'], ['3/4', '¾'], ['1/2', '½']], cl.bab)}</label>
        <label class="pf-chk" title="Tempra buona">${chk(`classi#${cl.id}|tempra`, cl.tempra)} Tem</label>
        <label class="pf-chk" title="Riflessi buoni">${chk(`classi#${cl.id}|riflessi`, cl.riflessi)} Rif</label>
        <label class="pf-chk" title="Volontà buona">${chk(`classi#${cl.id}|volonta`, cl.volonta)} Vol</label>
        <label class="pf-chk" title="Classe di prestigio: TS buoni +1 al 1° livello invece di +2">${chk(`classi#${cl.id}|prestigio`, cl.prestigio)} Prestigio</label>
        <label title="Gradi di abilità per livello (senza INT)">Gradi/liv ${num(`classi#${cl.id}|gradi`, cl.gradi)}</label>
        ${diversaDallaClasse(cl) ? `<button class="btn-piccolo pericolo" data-azione="pf1-classe-ripristina" data-id="${id}" data-cl="${cl.id}" title="${esc(diversaDallaClasse(cl))}">⚠ ${esc(diversaDallaClasse(cl))} · ripristina</button>` : ''}`}
        ${!cl.nome || nomeClasse(cl.nome) ? '' : '<span class="muto" title="Classe non in elenco: imposta tu progressione e abilità di classe">personalizzata</span>'}
        <button class="btn-piccolo pf-togli-classe" data-azione="pf1-classe-togli" data-id="${id}" data-cl="${cl.id}" title="Togli questa classe con tutti i suoi livelli">🗑 Togli classe</button>
      </div>`).join('');
    const corpoClassi = `${classi || '<p class="muto">Nessuna classe. Aggiungine una: i valori si calcolano da soli.</p>'}
      <div class="pf-piede">${GIOCATORE && d.classi.length ? '<span class="muto">Le altre classi (multiclasse) si aggiungono con «⬆ Sali di livello».</span>' : aggiungi('classi', 'Classe')}<span class="muto">Livello totale <b>${k('liv')}</b> · BAB <b>${k('bab')}</b></span>
        <label>Taglia ${sel('taglia', TAGLIE.map((t) => [t[0], t[0]]), d.taglia, 'data-ridisegna-pf1')}</label></div>
`;

    // Bonus attivabili
    const opzBersagli = (scelto) => `${opz(BERSAGLI, scelto)}<optgroup label="Una sola abilità">${opz(abilitaScheda(r, d).filter((a) => !a.nascosta).map((a) => ['abil:' + a.nome, a.nome]), scelto)}</optgroup>`;
    // Effetti scartati dalle regole di cumulo, per bonus: "superato da…"
    const scartati = new Map();
    for (const r of c.cumuli) for (const x of r.voci) if (!x.conta && x.fonteId) {
      if (!scartati.has(x.fonteId)) scartati.set(x.fonteId, []);
      scartati.get(x.fonteId).push(`${r.etichetta} ${segno(x.v)} ${x.tipo}: ${x.motivo}`);
    }
    const bonus = d.bonus.map((b) => {
      const aperto = bonusAperti.has(b.id);
      const via = scartati.get(b.id);
      const effetti = (b.effetti || []).map((e) => `<div class="pf-riga">
          <select data-pf1="bonus#${b.id}|effetti#${e.id}|bersaglio" data-id="${id}" data-ridisegna-pf1>${opzBersagli(e.bersaglio)}</select>
          ${SPECIALI.has(e.bersaglio) ? '<span class="muto">calcolato dal BAB</span>'
            : `${sel(`bonus#${b.id}|effetti#${e.id}|tipo`, TIPI_BONUS.map((x) => [x, x]), e.tipo, 'data-ridisegna-pf1')}
               ${num(`bonus#${b.id}|effetti#${e.id}|valore`, e.valore, 'data-ridisegna-pf1')}`}
          ${togli(`bonus#${b.id}|effetti`, e.id)}
        </div>`).join('');
      return `<div class="pf-bonus${b.attivo ? ' attivo' : ''}">
        <div class="pf-riga">
          <label class="pf-chk" title="Attivo">${chk(`bonus#${b.id}|attivo`, b.attivo, 'data-ridisegna-pf1')}</label>
          ${aperto ? `<input class="pf-largo" data-pf1="bonus#${b.id}|nome" data-id="${id}" value="${esc(b.nome)}">` : `<b class="pf-bonus-nome">${esc(b.nome)}</b>`}
          <span class="muto pf-bonus-riass">${esc(riassuntoBonus(b)) || 'nessun effetto'}</span>
          ${via ? `<span class="oltre pf-scartato" title="${esc(via.join('\n'))}">⚠ ${via.length === (b.effetti || []).length ? 'non conta' : 'in parte non conta'}</span>` : ''}
          <button class="btn-piccolo" data-azione="pf1-espandi" data-bonus="${b.id}">${aperto ? 'Chiudi' : 'Modifica'}</button>
          ${togli('bonus', b.id)}
        </div>
        ${aperto ? `<div class="pf-effetti">${effetti}<button class="btn-piccolo" data-azione="pf1-aggiungi-effetto" data-id="${id}" data-bonus="${b.id}">+ Effetto</button></div>` : ''}
      </div>`;
    }).join('');
    // Tabella del cumulo: per ogni valore toccato, i bonus che contano e quelli scartati
    const righeCumulo = c.cumuli.map((r) => `<tr><th>${esc(r.etichetta)}</th><td class="cum-tot">${segno(r.totale)}</td><td>${r.voci.map((x) => `<span class="cum-voce${x.conta ? '' : ' scartato'}${x.v < 0 ? ' penalita' : ''}" title="${esc(x.conta ? (x.v < 0 ? 'Penalità: si somma sempre' : CUMULABILI.has(x.tipo) ? `${x.tipo}: si somma con gli altri` : `${x.tipo}: è il più alto del suo tipo`) : x.motivo)}">${esc(x.fonte || '—')} ${segno(x.v)} <small>${esc(x.tipo)}</small></span>`).join(' ')}</td></tr>`).join('');
    const corpoBonus = `<p class="muto pf-aiuto">Spunta un bonus per attivarlo: la scheda ricalcola tutto. Bonus dello stesso tipo (morale, fortuna, potenziamento, cognitivo, sacro…) non si sommano: vale solo il più alto. Si sommano invece <b>schivare</b>, <b>circostanza</b> e <b>senza tipo</b>, ma non due volte dalla stessa fonte. Le penalità si sommano sempre. Puoi usarli anche per oggetti sempre attivi (es. Cintura +2 alla FOR, potenziamento).</p>
      ${bonus || '<p class="muto">Nessun bonus.</p>'}`;
    const tabellaCumulo = righeCumulo ? `<h4>Come si sommano <small class="muto">barrati = non contano (passa sopra per il motivo)</small></h4><div class="prog-scorri"><table class="cum-tabella"><tbody>${righeCumulo}</tbody></table></div>` : '';
    const corpoBonusPiede = `
      <div class="pf-piede">
        <select id="pf1-preset-bonus" aria-label="Bonus predefinito">${opz(Object.keys(PRESET_BONUS).map((x) => [x, x]))}</select>
        <button class="btn-piccolo" data-azione="pf1-aggiungi-bonus" data-id="${id}">+ Aggiungi dall'elenco</button>
        <button class="btn-piccolo" data-azione="pf1-aggiungi-bonus" data-id="${id}" data-vuoto="1">+ Bonus personalizzato</button>
      </div>`;

    // Caratteristiche
    const car = CARS.map((s) => {
      const kk = r.caratteristiche.find((x) => x.sigla === s);
      const val = p.caratteristiche?.[s] ?? kk?.predefinito ?? 10;
      return `<div class="car">
        <div class="car-sigla">${s}</div>
        <div class="car-valori"><input type="number" value="${esc(val)}" data-bind="personaggio" data-id="${id}" data-sez="caratteristiche" data-chiave="${s}" data-tipo="numero" aria-label="${esc(kk?.nome || s)}">
          <span class="car-eff">${k('eff:' + s)}</span></div>
        <div class="car-mod">${k('mod:' + s)}</div>
        <div class="car-nome">${esc(kk?.nome || s)}</div>
        <div class="car-prova" title="Prove di caratteristica, con il bonus degli oggetti e dei bonus attivi">${k('prova:' + s)}</div>
        ${dado('car:' + s, kk?.nome || s)}
      </div>`;
    }).join('');

    // Difese e combattimento
    const pc = d.pfCalc;
    // Tiri salvezza: totale, componenti, bonus situazionali
    const tsRighe = TS.map(([k2, nome, carTs]) => {
      const t = c.ts[k2];
      const cond = t.cond.map((x) => `<div class="ts-cond">
          <span>${esc(x.testo || '(situazionale)')} <small class="muto">${segno(x.valore)} ${esc(x.tipo)}${x.tratto ? ` · ${esc(x.tratto)}` : ''}</small></span>
          <b>${k(`tsc:${k2}:${x.id}`)}</b>${x.guadagno === 0 && x.valore > 0 ? '<small class="muto" title="Lo stesso tipo è già coperto da un bonus attivo più alto">non si somma</small>' : ''}
          ${dado(`tsc:${k2}|${x.id}`, `${nome} ${x.testo}`)}</div>`).join('');
      return `<div class="ts-blocco">
        <div class="ts-testa"><span class="ts-nome">${nome}</span> <small class="muto">${esc(carTs)}</small><b class="ts-tot">${k('ts:' + k2)}</b>${dado('ts:' + k2, nome)}</div>
        <div class="ts-dett"><span title="Dalle classi (buono o scarso)">base <b>${k('tsb:' + k2)}</b></span>
          <span>${esc(carTs)} <b>${k('tscar:' + k2)}</b></span>
          <span title="Bonus attivi della sezione Bonus, già cumulati secondo le regole">bonus <b>${k('tsbon:' + k2)}</b></span>
          <label>varie ${num(`ts|${k2}|varie`, d.ts[k2]?.varie)}</label></div>
        ${cond}
      </div>`;
    }).join('');
    const condRighe = (d.tsCond || []).map((x) => `<div class="pf-riga">
        <input class="pf-largo" list="pf1-ts-situazioni" data-pf1="tsCond#${x.id}|testo" data-id="${id}" value="${esc(x.testo)}" placeholder="es. contro veleni" data-ridisegna-pf1>
        ${num(`tsCond#${x.id}|valore`, x.valore, 'data-ridisegna-pf1')}
        ${sel(`tsCond#${x.id}|tipo`, TIPI_BONUS.map((t) => [t, t]), x.tipo, 'data-ridisegna-pf1')}
        ${sel(`tsCond#${x.id}|ts`, [['tutti', 'tutti i TS'], ...TS.map(([kk, nn]) => [kk, nn])], x.ts, 'data-ridisegna-pf1')}
        ${togli('tsCond', x.id)}</div>`).join('');
    const corpoTs = `<div class="ts-griglia">${tsRighe}</div>
      <h4>Bonus situazionali <small class="muto">valgono solo in certe situazioni: ogni tiro salvezza mostra il totale con e senza</small></h4>
      ${condRazza(d).length ? `<p class="muto pf-aiuto">Dalla razza (aggiunti da soli, tolti se un tratto alternativo li sostituisce): ${condRazza(d).map((x) => `<b>${esc(x.tratto)}</b> ${segno(x.valore)} ${esc(x.tipo)} ${esc(x.testo)}${x.ts !== 'tutti' ? ` (${esc(TS.find((t) => t[0] === x.ts)?.[1] || x.ts)})` : ''}`).join(' · ')}</p>` : ''}
      ${condRighe || '<p class="muto">Nessun bonus aggiunto a mano. Esempi: +2 contro ammaliamenti da un oggetto, +4 contro paura da un talento.</p>'}
      <div class="pf-piede">${aggiungi('tsCond', 'Bonus situazionale')}</div>
      <datalist id="pf1-ts-situazioni">${['contro veleni', 'contro incantesimi e capacità magiche', 'contro paura', 'contro ammaliamenti', 'contro illusioni', 'contro malattie',
        'contro effetti di influenza mentale', 'contro sonno', 'contro paralisi e stordimento', 'contro trappole', 'contro effetti di morte', 'contro energia negativa'].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
    const difese = `<div class="pf-griglia">
        <div class="pf-box">
          <div class="pf-etich">Punti ferita</div>
          <div class="pf-pf">${num('pf|attuali', d.pf.attuali, `class="pf-grande" placeholder="${esc(c.pfMax)}" title="Vuoto = al massimo"`)} <span class="muto">/</span>
            ${pc.auto && !pngVeloce(p, d) ? `<b class="pf-max">${k('pfmax')}</b>` : num('pf|max', d.pf.max, `data-ridisegna-pf1 placeholder="max" title="PF massimi${pngVeloce(p, d) ? ' del PNG (senza classi si scrivono a mano)' : ''}"`)}</div>
          <div class="pf-mini"><label>Temporanei ${num('pf|temp', d.pf.temp)}</label><label>Non letali ${num('pf|nonLetali', d.pf.nonLetali)}</label></div>
          ${pngVeloce(p, d) ? '<p class="muto pf-mini">Senza classi i PF si scrivono qui (massimo a destra, attuali a sinistra: vuoto = al massimo). Con una classe si calcolano da soli.</p>' : `<label class="pf-chk pf-mini">${chk('pfCalc|auto', pc.auto, 'data-ridisegna-pf1')} Calcola il massimo da solo</label>`}
          ${pc.auto && !pngVeloce(p, d) ? `<div class="pf-mini">
              <label>Dopo il 1° liv. ${sel('pfCalc|metodo', [['media', 'media (dado/2+1)'], ['massimo', 'massimo']], pc.metodo)}</label>
              <label title="Livelli in cui hai scelto +1 PF come bonus di classe preferita">Classe preferita ${num('pfCalc|preferita', pc.preferita, 'min="0"')}</label>
              <label class="pf-chk" title="Talento Robustezza: +3, o +1 per livello oltre il 3°">${chk('pfCalc|robustezza', pc.robustezza)} Robustezza</label>
              <label>Varie ${num('pfCalc|varie', pc.varie)}</label>
            </div>
            <div class="pf-nota">${k('pfdett')}</div>` : ''}
        </div>
        <div class="pf-box">
          <div class="pf-etich">Classe armatura</div>
          <div class="pf-valore">${k('ca')}</div>
          <div class="muto">Contatto <b>${k('contatto')}</b> · Impreparato <b>${k('sorpresa')}</b></div>
          <div class="pf-mini"><label>Naturale ${num('ca|naturale', d.ca.naturale)}</label><label>Deviazione ${num('ca|deviazione', d.ca.deviazione)}</label><label>Schivare ${num('ca|schivare', d.ca.schivare)}</label><label>Varie ${num('ca|varie', d.ca.varie)}</label></div>
          <div class="pf-nota">${k('caNota')}</div>
        </div>
        <div class="pf-box">
          <div class="pf-etich">Iniziativa ${dado('init', 'Iniziativa')}</div>
          <div class="pf-valore">${k('init')}</div>
          <div class="pf-mini"><label>Varie ${num('iniz|varie', d.iniz.varie)}</label></div>
          <div class="pf-etich pf-spazio">Manovre ${dado('bmc', 'BMC')}</div>
          <div>BMC <b>${k('bmc')}</b> · DMC <b>${k('dmc')}</b></div>
          <div class="pf-mini"><label>BMC varie ${num('bmc|varie', d.bmc.varie)}</label><label>DMC varie ${num('dmc|varie', d.dmc.varie)}</label></div>
        </div>
      </div>`;

    // Attacchi
    const armi = d.armi.map((a) => `<div class="pf-arma">
        <div class="pf-riga">
          <input class="pf-largo" data-pf1="armi#${a.id}|nome" data-id="${id}" value="${esc(a.nome)}" placeholder="Arma">
          <label title="Che arma è (per Arma Focalizzata, Arma Specializzata, Addestramento nelle Armi…): serve se il nome è un nome proprio, es. «Spada Anatema»">Arma base ${sel(`armi#${a.id}|base`, opzioniArmaBase(), a.base || '', 'data-ridisegna-pf1')}</label>
          <label>${sel(`armi#${a.id}|tipo`, [['mischia', 'Mischia'], ['distanza', 'Distanza']], a.tipo)}</label>
          ${a.tipo === 'mischia' ? `<label class="pf-chk" title="Usa DES per colpire (Arma Accurata)">${chk(`armi#${a.id}|accurata`, a.accurata)} Accurata</label>` : ''}
          <label>Bonus colpire ${num(`armi#${a.id}|bonus`, a.bonus)}</label>
          ${togli('armi', a.id)}
        </div>
        <div class="pf-riga">
          <label>Danni ${campo(`armi#${a.id}|danni`, a.danni, 'placeholder="1d8" class="pf-corto"')}</label>
          <label>FOR ai danni ${sel(`armi#${a.id}|carDanni`, [['FOR', '×1'], ['FOR15', '×1½ (due mani)'], ['FOR05', '×½ (secondaria)'], ['nessuno', 'nessuna']], a.carDanni)}</label>
          <label>Bonus danni ${num(`armi#${a.id}|bonusDanni`, a.bonusDanni)}</label>
          <label>Critico ${campo(`armi#${a.id}|critico`, a.critico, 'placeholder="19-20/×2" class="pf-corto"')}</label>
          <label>Peso ${num(`armi#${a.id}|peso`, a.peso, 'step="0.5"')} kg</label>
        </div>
        <div class="pf-riga pf-magia">${controlliMagia('armi', a, chk, sel)}</div>
        <div class="pf-arma-tiri">
          <span>Colpire <b>${k(`arma:${a.id}:colpo`)}</b> ${dado('colpo:' + a.id, 'attacco')}</span>
          <span>Danni <b>${k(`arma:${a.id}:danni`)}</b> ${dado('danni:' + a.id, 'danni')}</span>
        </div>
      </div>`).join('');

    // Attacco Poderoso: quanto togliere al colpire (solo se si ha il talento)
    const apMax = c.bab >= 1 ? 1 + Math.floor(c.bab / 4) : 1;
    const apDueMani = d.armi.some((a) => a.tipo !== 'distanza' && aDueMani(a));
    const mira = haTalento(d, 'Mira Letale') ? `<div class="pf-riga pf-poderoso">
        <label title="Penalità ai tiri per colpire a distanza in cambio di danni a distanza (scelta prima di attaccare, dura fino al turno dopo)">🏹 Mira Letale
          ${sel('miraLetale', [['0', 'non usata'], ...Array.from({ length: apMax }, (_, i) => [String(i + 1), `−${i + 1} colpire / +${2 * (i + 1)} danni`])], String(Math.min(apMax, n(d.miraLetale))), 'data-ridisegna-pf1')}</label>
        <small class="muto">massimo −${apMax} con BAB ${segno(c.bab)} · vale per le armi a distanza, già nei totali · il bonus ai danni non vale per gli attacchi a contatto né per gli effetti che non tolgono PF</small>
      </div>` : '';
    const poderoso = haTalento(d, 'Attacco Poderoso') ? `<div class="pf-riga pf-poderoso">
        <label title="Penalità ai tiri per colpire in mischia e alle manovre, in cambio di danni in mischia (scelta prima di attaccare, dura fino al turno dopo)">⚔ Attacco Poderoso
          ${sel('attaccoPoderoso', [['0', 'non usato'], ...Array.from({ length: apMax }, (_, i) => [String(i + 1), `−${i + 1} colpire / +${2 * (i + 1)} danni${apDueMani ? ` (+${3 * (i + 1)} a due mani)` : ''}`])], String(Math.min(apMax, n(d.attaccoPoderoso))), 'data-ridisegna-pf1')}</label>
        <small class="muto">massimo −${apMax} con BAB ${segno(c.bab)} · a due mani +3 danni per punto invece di +2 (+${3 * apMax} al massimo), con la mano secondaria la metà · vale per le armi da mischia e la BMC, già nei totali${haTalento(d, 'Furia Focalizzata') ? ' · <b>Furia Focalizzata</b>: con le armi a due mani il primo attacco del turno è senza penalità (già nella sequenza; gli altri attacchi e quelli di opportunità la subiscono)' : ''}</small>
      </div>` : '';

    // Abilità
    const abil = abilitaScheda(r, d).map((a) => {
      const s = d.abil[a.nome] || {};
      const daCl = c.daClasse.get(a.padre || a.nome);
      const spunta = daCl
        ? `<input type="checkbox" checked disabled title="Abilità di classe (${esc(daCl.join(', '))})">`
        : chk(`abil|${a.nome}|classe`, s.classe, 'title="Abilità di classe extra (tratto, talento…)"');
      // Famiglia (Artigianato, Professione): riga di testa con il menu dei tipi
      const tipi = a.famiglia ? ABIL_SPECIALIZZATE[a.nome].filter((t) => !(d.sottoAbil?.[a.nome] || []).some((x) => norm(x) === norm(t))) : [];
      const menu = a.famiglia ? `<div class="abil-tipi">
          <input list="tipi-${esc(norm(a.nome))}-${id}" id="sottoabil-${esc(norm(a.nome))}-${id}" placeholder="+ tipo di ${esc(a.nome.toLowerCase())}…" class="abil-tipo-in">
          <datalist id="tipi-${esc(norm(a.nome))}-${id}">${tipi.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
          <button class="btn-mini" data-azione="pf1-sottoabil" data-id="${id}" data-padre="${esc(a.nome)}" title="Aggiungi questo tipo, con i suoi gradi">+</button>
        </div>` : '';
      if (a.nascosta) {
        return `<div class="pf-abil abil-famiglia"><label class="pf-chk">${spunta}</label>
          <span class="abil-nome">${esc(a.nome)} <small class="muto">${esc(a.car)} · ogni tipo ha i suoi gradi</small></span>${menu}</div>`;
      }
      return `<div class="pf-abil${a.padre ? ' abil-tipo' : ''}${a.famiglia ? ' abil-famiglia' : ''}">
        <label class="pf-chk">${a.padre ? (daCl ? '<input type="checkbox" checked disabled title="Di classe come la famiglia">' : spunta) : spunta}</label>
        <span class="abil-nome">${a.padre ? `↳ ${esc(a.tipo)}` : esc(a.nome)} <small class="muto">${carAbilita(d, c.m)[a.nome] ? `<span title="${esc(carAbilita(d, c.m)[a.nome].fonte)}: usa la SAG al posto del ${esc(a.car)}">SAG ✦</span>` : esc(a.car)}${a.famiglia && !a.nascosta && (d.sottoAbil?.[a.nome] || []).length ? ' · senza tipo' : ''}</small></span>
        <b class="pf-tot">${k('abil:' + a.nome)}</b>
        <label title="Gradi">gr ${num(`abil|${a.nome}|gradi`, s.gradi, 'min="0"')}</label>
        <label title="Bonus vari">var ${num(`abil|${a.nome}|varie`, s.varie)}</label>
        ${dado('abil:' + a.nome, a.nome)}
        ${a.padre ? `<button class="btn-x" data-azione="pf1-sottoabil-togli" data-id="${id}" data-padre="${esc(a.padre)}" data-tipo="${esc(a.tipo)}" title="Togli questo tipo${n(s.gradi) ? ` (e i suoi ${n(s.gradi)} gradi)` : ''}">×</button>` : ''}
        ${menu}
      </div>`;
    }).join('');
    const testaAbil = `<span class="pf-sommario${c.gradiSpesi > c.gradiDisp ? ' oltre' : ''}" data-gradi-avviso>Gradi ${k('gradi')} · max ${k('gradiMax')} per abilità</span>`;
    const corpoAbil = `<p class="muto pf-aiuto">Le abilità di classe si spuntano da sole in base alle classi (spunta grigia); quelle extra da tratti o talenti le spunti tu. Totale = gradi + caratteristica + 3 (se di classe con almeno 1 grado) + varie + bonus attivi − penalità dell'armatura (FOR e DES).</p>
      <div class="pf-griglia-abil">${abil}</div>
      <div class="pf-piede"><label>Gradi extra (classe preferita, ecc.) ${num('gradiExtra', d.gradiExtra)}</label></div>`;

    // Talenti e capacità
    const gruppi = TIPI_CAPACITA.map((tipo) => {
      const voci = d.capacita.filter((x) => (x.tipo || 'Altro') === tipo);
      if (!voci.length) return '';
      return `<h4>${tipo} <small class="muto">${voci.length}</small></h4><div class="cap-lista">${voci.map((x) => {
        // Una riga per voce: nome, effetto in breve, etichette e avvisi; aprendola prerequisiti, testo, modifica e togli
        const trovato = tipo === 'Tratto' || tipo === 'Scoperta arcana' ? null : TALENTI.talento(x.nome) || TALENTI.talento(x.nome.replace(/\s*\([^)]*\)\s*$/, ''));
        // Le capacità di classe o di razza che sono un talento (es. Armaiolo) si riconoscono solo tra quelli con l'effetto in breve
        const t = trovato && (tipo === 'Talento' || tipo === 'Capacità mitica' || effettoTalento(trovato.nome, c)) ? trovato : null;
        let avvisi = '', prerequisiti = '', info = '';
        if (t) {
          info = `<button class="btn-piccolo" data-azione="pf1-info-talento" data-nome="${esc(t.nome)}" title="Descrizione dal wiki">📖 Testo completo</button>`;
          if (tipo === 'Talento') {
            // Il talento stesso non conta come requisito di sé: si verifica senza di lui
            const s = statoTalento(t, p, { ...d, capacita: d.capacita.filter((y) => y.id !== x.id) }, c);
            const manca = s.req.filter((r) => r.esito === false).map((r) => r.testo).join(', ');
            const spec = talentoConScelta(t.nome);
            if (spec && !sceltaTalento(x.nome)) avvisi += `<button class="btn-piccolo oltre" data-azione="pf1-talento-scegli" data-id="${id}" data-cap="${x.id}" title="Senza la scelta il talento non dà nessun bonus">⚠ Scegli ${esc(PAROLE_SCELTA[spec.tipo].voce)}</button>`;
            if (s.stato === 'no') avvisi += `<span class="oltre" title="Prerequisiti non soddisfatti: ${esc(manca)}">⚠ manca ${esc(manca)}</span>`;
            prerequisiti = `<div class="cap-pre"><span class="muto">Prerequisiti:</span> ${s.req.length ? s.req.map((r) => `<span class="pre-${r.esito === true ? 'ok' : r.esito === false ? 'no' : 'forse'}">${esc(r.testo)}</span>`).join(', ') : '<span class="muto">nessuno</span>'}</div>`;
          }
        }
        // Scoperta arcana del mago: descrizione dal wiki
        const sa = tipo === 'Scoperta arcana' && scopertaArcana(x.scoperta || x.nome.replace(/\s*\((Str|Sop|Mag)\).*$|\s+\d+$/, ''));
        if (sa) info = `<button class="btn-piccolo" data-azione="pf1-info-scoperta-arcana" data-nome="${esc(sa[0])}" title="Descrizione dal wiki">📖 Testo completo</button>`;
        const breve = t ? effettoTalento(t.nome, c) : '';
        const nota = String(x.descrizione || '').trim();
        const testo = [breve ? `<span class="cap-breve">${esc(breve)}</span>` : '', nota ? `<span class="cap-nota">${esc(nota)}</span>` : ''].filter(Boolean).join(' ')
          || (t?.prerequisiti ? `<span class="muto">richiede ${esc(t.prerequisiti)}</span>` : '');
        const etichette = [talentoNeiNumeri(x, d, c) ? '<span class="cap-tag conta" title="La scheda lo somma già da sola">✓ nei numeri</span>' : '',
          t && tipo === 'Talento' ? `<span class="cap-tag">${esc(t.tipi.join(', '))}</span>` : ''].join('');
        const inModifica = capInModifica.has(x.id);
        return `<details class="pf-cap cap-riga" data-cap="${x.id}" ${capAperte.has(x.id) || inModifica ? 'open' : ''}>
          <summary><b class="cap-nome">${esc(x.nome)}</b><span class="cap-testo">${testo}</span><span class="cap-lato">${avvisi}${etichette}</span></summary>
          <div class="cap-corpo">${prerequisiti}${t?.manuale ? `<div class="muto cap-fonte">${esc(t.manuale)}${t.en ? ` · ${esc(t.en)}` : ''}</div>` : ''}
            ${inModifica ? `<div class="pf-riga">
              <input class="pf-largo" data-pf1="capacita#${x.id}|nome" data-id="${id}" value="${esc(x.nome)}" aria-label="Nome">
              ${sel(`capacita#${x.id}|tipo`, TIPI_CAPACITA.map((y) => [y, y]), x.tipo, 'data-ridisegna-pf1 aria-label="Tipo"')}
            </div>
            <textarea rows="3" data-pf1="capacita#${x.id}|descrizione" data-id="${id}" aria-label="Nota" placeholder="Effetto, scelte fatte, usi al giorno…">${esc(x.descrizione || '')}</textarea>` : ''}
            <div class="pf-riga cap-azioni">${info}
              <button class="btn-piccolo" data-azione="pf1-cap-modifica" data-cap="${x.id}">${inModifica ? '✔ Fatto' : '✏️ Modifica'}</button>
              <button class="btn-piccolo pericolo" data-azione="pf1-rimuovi" data-id="${id}" data-lista="capacita" data-elem="${x.id}">🗑 Togli</button></div>
          </div>
        </details>`;
      }).join('')}</div>`;
    }).join('');
    // Privilegi di classe presi da soli dalle tabelle di progressione e dagli archetipi scelti
    const auto = privilegiAutomatici(d);
    const perClasse = [...new Set(auto.map((x) => x.classe))].map((k) => `<div class="priv-classe"><span class="muto">${esc(k)}:</span> ${auto.filter((x) => x.classe === k)
      .map((x) => `<span class="priv${x.sostituito ? ' sostituito' : ''}${x.fonte !== 'classe' ? ' da-archetipo' : ''}" title="${esc(`${x.livello ? x.livello + '° livello' : ''}${x.fonte !== 'classe' ? ' · archetipo ' + x.fonte : ''}${x.sostituito ? ' · sostituito dall\'archetipo' : ''}`)}">${esc(x.nome)}</span>`).join(' ')}</div>`).join('');
    const corpoCap = `${perClasse ? `<h4>Privilegi di classe <small class="muto">dalle tabelle di progressione</small></h4><div class="priv-etichette">${perClasse}</div>` : ''}
      ${gruppi || '<p class="muto">Nessun talento o capacità.</p>'}
      <details class="cap-aggiungi" data-sez="cap-aggiungi" ${chiuse.has('cap-aggiungi') ? '' : 'open'}><summary class="bottone">+ Aggiungi talento o capacità</summary>
      <form class="riga-form pf-form" data-form="pf1-capacita" autocomplete="off">
        <input type="hidden" name="pg" value="${id}">
        <input name="nome" placeholder="Nome del talento (scrivi per cercare tra i talenti del wiki) o della capacità" list="pf1-talenti-wiki" required>
        <select name="tipo">${opz(TIPI_CAPACITA.map((t) => [t, t]), 'Talento')}</select>
        <button>Aggiungi</button>
      </form>
      ${datalistFisso('pf1-talenti-wiki', () => TALENTI.voci.map((t) => `<option value="${esc(t.nome)}">${esc(t.tipi.join(', '))}</option>`).join(''))}
      <div class="pf-riga tal-rapida"><b>Scegli un talento:</b> ${sceltaTalentoHtml(p, `cap-talento-${id}`)}</div>
      <details class="pf-elenco-inc tal-dentro" data-sez="talenti" ${chiuse.has('talenti') ? '' : 'open'}><summary><b>📜 Elenco completo dei talenti del wiki</b> <small class="muto">${TALENTI.voci.length} talenti, con ricerca, filtri e prerequisiti</small></summary>${sezioneTalenti(p)}</details></details>`;

    // Incantesimi
    const incantatori = d.incantatori.map((inc) => {
      const ci = c.incantatori.find((x) => x.id === inc.id);
      const spontaneo = inc.tipo === 'spontanei' || ibrido(inc); // l'arcanista lancia come lo stregone
      const incantesimi = inc.incantesimi || [];
      const ultimo = Math.max(0, ...ci.livelli.filter((l) => l.base !== '').map((l) => l.L), ...incantesimi.map((s) => n(s.livello)));
      const haTabella = !!TABELLE.classi[nomeClasse(inc.classe)];
      const mostraConosciuti = ci.auto && spontaneo;
      // Con la tabella automatica si mostrano i livelli già disponibili più il prossimo
      const ultimoVisibile = ci.auto ? Math.max(ultimo, ...ci.livelli.filter((l) => l.base !== '').map((l) => l.L)) : ultimo + 1;
      const righeSlot = ci.livelli.filter((l) => l.L <= Math.min(9, ultimoVisibile)).map((l) => `<div class="pf-slot${l.troppoAlto ? ' bloccato' : ''}"${l.troppoAlto ? ` title="Serve ${esc(inc.car)} ${10 + l.L} per lanciare incantesimi di ${l.L}° livello"` : ''}>
          <b>${l.L}°</b>
          ${ci.auto ? `<span class="pf-base" title="Dalla tabella della classe">${k(`inc:${inc.id}:base:${l.L}`)}</span>`
            : num(`incantatori#${inc.id}|slot|${l.L}|base`, l.base, 'min="0" placeholder="—" title="Incantesimi al giorno dalla tabella di classe (vuoto = livello non disponibile)"')}
          <span title="Bonus per caratteristica alta (tabella del wiki)">${k(`inc:${inc.id}:bonus:${l.L}`)}</span>
          <b title="Totale al giorno">${k(`inc:${inc.id}:tot:${l.L}`)}</b>
          <span title="CD">CD ${k(`inc:${inc.id}:cd:${l.L}`)}</span>
          <span class="pf-pallini">${l.troppoAlto ? `<span class="oltre">serve ${esc(inc.car)} ${10 + l.L}</span>` : usoSlot(p, inc, ci, l)}
            ${mostraConosciuti && l.conosciuti !== '' ? `<span class="${l.noti > l.conosciuti ? 'oltre' : 'muto'}" title="${ibrido(inc) ? 'Incantesimi preparati oggi (dal libro): nell\'elenco / massimo. Non si consumano: lanciarli usa gli slot' : 'Incantesimi conosciuti: nell\'elenco / massimo'}">${ibrido(inc) ? 'preparati' : 'conosciuti'} ${l.noti}/${l.conosciuti}</span>` : ''}</span>
        </div>`).join('');
      const perLivello = [...new Set(incantesimi.map((s) => n(s.livello)))].sort((a, b) => a - b).map((L) => `<h4>Livello ${L}</h4>` +
        incantesimi.filter((s) => n(s.livello) === L).map((s) => {
          const v = incantesimoDi(s.nome);
          return `<div class="pf-riga pf-incantesimo">
          <input class="pf-largo" data-pf1="incantatori#${inc.id}|incantesimi#${s.id}|nome" data-id="${id}" value="${esc(s.nome)}">
          ${s.nome && incMitici(d).has(norm(s.nome)) ? SEGNO_MITICO : ''}
          ${libroDi(inc) && s.nome && !nelLibro(inc, s.nome) ? `<small class="oltre" title="Non è scritto nel ${esc(libroDi(inc)[0].toLowerCase())}: non si può preparare">non nel ${libroDi(inc)[0] === 'Famiglio' ? 'famiglio' : libroDi(inc)[0] === 'Formulario' ? 'formulario' : 'libro'}</small>` : ''}
          ${v ? `<small class="pf-scuola" title="${esc(v.scuola)}">${esc(v.base)}</small><button class="btn-mini" data-azione="pf1-info-inc" data-nome="${esc(v.nome)}" title="Descrizione dal wiki">i</button>` : ''}
          ${(() => { const f = v ? focusScuola(d, v.scuola) : 0; const cdL = ci.livelli.find((l) => l.L === n(s.livello))?.cd; return f && cdL ? `<small class="pf-cd-foc" title="CD dei tiri salvezza con Incantesimi Focalizzati${f > 1 ? ' e Superiore' : ''} (+${f})">CD ${cdL + f}</small>` : ''; })()}
          ${spontaneo ? '' : `<label title="Copie preparate">prep ${num(`incantatori#${inc.id}|incantesimi#${s.id}|preparati`, s.preparati, 'min="0"')}</label><span class="muto">lanciati ${n(s.lanciati)}</span>`}
          ${!spontaneo && nomeClasse(inc.classe) === 'Mago' && d.mago.scuola && d.mago.scuola !== 'Universale' ? `<label class="pf-chk" title="Incantesimo di una scuola opposta: ogni copia preparata occupa 2 slot">${chk(`incantatori#${inc.id}|incantesimi#${s.id}|opposta`, s.opposta, 'data-ridisegna-pf1')} opp.</label>` : ''}
          ${campo(`incantatori#${inc.id}|incantesimi#${s.id}|note`, s.note, 'placeholder="note (scuola, effetto…)" class="pf-largo"')}
          <button class="btn-piccolo" data-azione="pf1-lancia" data-id="${id}" data-inc="${inc.id}" data-inc-sp="${s.id}">Lancia</button>
          ${togli(`incantatori#${inc.id}|incantesimi`, s.id)}
        </div>`;
        }).join('')).join('');
      // Elenco della classe dal wiki: suggerimenti nel campo nome e consultazione per livello e scuola
      const codice = listaDi(inc);
      // Tutta la lista della classe (0°–9°) da consultare; si aggiungono solo i livelli già accessibili
      const elenco = (codice ? [...INCANTESIMI.values()].filter((v) => v.livelli[codice] !== undefined) : [])
        .sort((a, b) => a.livelli[codice] - b.livelli[codice] || a.nome.localeCompare(b.nome, 'it'));
      const elencoOk = elencoClasse(inc, ci);
      const opposte = nomeClasse(inc.classe) === 'Mago' ? (d.mago.opposte || []).filter(Boolean) : [];
      const libro = libroDi(inc);
      const giaNoti = new Set((libro ? inc.libro || [] : incantesimi).map((s) => norm(s.nome)));
      const livMax = Math.max(0, ...elenco.map((v) => v.livelli[codice]));
      const livMin = Math.min(...elenco.map((v) => v.livelli[codice]));
      const sfoglia = inc.sfoglia ?? '';
      const voci = sfoglia === '' ? [] : elenco.filter((v) => v.livelli[codice] === Number(sfoglia) && (!inc.sfogliaScuola || v.base === inc.sfogliaScuola));
      // Fattucchiere: incantesimi del patrono · Sciamano: incantesimi della magia dello spirito
      const kInc = nomeClasse(inc.classe);
      const livK = kInc ? livelloClasse(d, kInc) : 0;
      const accessibili = livelliAccessibili(inc, ci);
      const bottoneSpeciale = (nome, L, nota, ok) => {
        const v = incantesimoDi(nome);
        const preso = giaNoti.has(norm(v?.nome || nome));
        return `<span class="pf-speciale${preso ? ' presa' : ''}${ok ? '' : ' non-ancora'}">${esc(v?.nome || nome)}
          ${v ? `<button class="btn-mini" data-azione="pf1-info-inc" data-nome="${esc(v.nome)}" title="Descrizione dal wiki">i</button>` : ''}
          ${ok && !preso ? `<button class="btn-mini" data-azione="pf1-aggiungi-speciale" data-id="${id}" data-inc="${inc.id}" data-nome="${esc(v?.nome || nome)}" data-livello="${L}" data-nota="${esc(nota)}" title="Aggiungi agli incantesimi di ${L}° livello">+</button>` : ''}</span>`;
      };
      let speciale = '';
      if (kInc === 'Fattucchiere') {
        const P = window.PF1_PATRONI || {};
        const voci = P[inc.patrono] || [];
        speciale = `<div class="pf-elenco-inc"><div class="pf-riga"><b>Patrono</b>
            ${sel(`incantatori#${inc.id}|patrono`, [['', '— scegli —'], ...Object.keys(P).map((x) => [x, x])], inc.patrono || '', 'data-ridisegna-pf1')}
            ${voci.length ? `<button class="btn-piccolo" data-azione="pf1-patrono-tutti" data-id="${id}" data-inc="${inc.id}" title="Aggiunge tutti gli incantesimi del patrono già concessi al tuo livello (quelli a scelta li scegli tu)">Aggiungi i concessi</button>` : ''}</div>
          ${voci.map(([N, nomi, nota]) => `<div class="pf-voce-inc${livK >= N ? '' : ' non-ancora'}"><span class="muto">${N}° liv · inc. ${Math.ceil(N / 2)}°</span>
            <span>${nomi.split('/').map((x) => bottoneSpeciale(x.trim(), Math.ceil(N / 2), 'patrono', livK >= N)).join(' o ')}${nota ? ` <small class="muto">(${esc(nota)})</small>` : ''}</span></div>`).join('')}</div>`;
      }
      if (kInc === 'Sciamano') {
        const S = window.PF1_SPIRITI || {};
        const voci = S[inc.spirito] || [];
        speciale = `<div class="pf-elenco-inc"><div class="pf-riga"><b>Spirito</b>
            ${sel(`incantatori#${inc.id}|spirito`, [['', '— scegli —'], ...Object.keys(S).map((x) => [x, x])], inc.spirito || '', 'data-ridisegna-pf1')}
            <span class="muto">Magia dello spirito: uno slot in più per livello, solo per l'incantesimo dello spirito: si segna nella sezione «Sciamano».</span></div>
          ${voci.map(([L, nome, nota]) => `<div class="pf-voce-inc${accessibili.has(L) ? '' : ' non-ancora'}"><span class="muto">${L}°</span>
            <span>${bottoneSpeciale(nome, L, 'spirito', accessibili.has(L))}${nota ? ` <small class="muto">(${esc(nota)})</small>` : ''}</span></div>`).join('')}</div>`;
      }
      const versione = nomeClasse(inc.classe) === 'Convocatore'
        ? `<label class="pf-chk" title="Il Convocatore rivisitato (Pathfinder Unchained) ha una lista di incantesimi sua">${chk(`incantatori#${inc.id}|rivisitato`, inc.rivisitato, 'data-ridisegna-pf1')} Convocatore rivisitato</label>` : '';
      const corpoElenco = !codice ? '' : !elenco.length ? `<div class="pf-elenco-inc"><div class="pf-riga"><b>Elenco del wiki</b> ${versione}
          <span class="muto">Nessun livello di incantesimi ancora accessibile per ${esc(inc.classe)} a questo livello.</span></div></div>` : `<div class="pf-elenco-inc">
          <div class="pf-riga"><b>Elenco del wiki</b> ${versione}
            <label>Livello ${sel(`incantatori#${inc.id}|sfoglia`, [['', '— chiuso —'], ...Array.from({ length: livMax - livMin + 1 }, (_, i) => [String(livMin + i), `${livMin + i}°${accessibili.has(livMin + i) ? '' : ' (non ancora)'}`])], sfoglia, 'data-ridisegna-pf1')}</label>
            ${sfoglia !== '' ? `<label>Scuola ${sel(`incantatori#${inc.id}|sfogliaScuola`, [['', 'tutte'], ...SCUOLE_INC.map((s) => [s, s])], inc.sfogliaScuola || '', 'data-ridisegna-pf1')}</label>
              <span class="muto">${voci.length} incantesimi</span>` : `<span class="muto">${elenco.length} incantesimi per ${esc(INC_DATI.liste[codice] || inc.classe)} (0°–${livMax}°)</span>`}
          </div>
          ${sfoglia !== '' && !accessibili.has(Number(sfoglia)) ? `<p class="muto pf-aiuto">Incantesimi di ${sfoglia}° livello: da consultare, non ancora ${libro ? 'da scrivere nel ' + esc(libro[0].toLowerCase()) : 'da aggiungere'} (serve un livello di classe più alto).</p>` : ''}
          ${voci.length ? `<div class="pf-voci-inc">${voci.map((v) => {
            const preso = giaNoti.has(norm(v.nome));
            const opp = opposte.includes(v.base);
            const ok = accessibili.has(v.livelli[codice]);
            return `<div class="pf-voce-inc${preso ? ' presa' : ''}${ok ? '' : ' non-ancora'}">
              <button class="btn-mini" data-azione="pf1-aggiungi-inc" data-id="${id}" data-inc="${inc.id}" data-nome="${esc(v.nome)}" data-livello="${v.livelli[codice]}" title="${!ok ? 'Livello non ancora accessibile' : libro ? (preso ? 'Già nel ' + esc(libro[0].toLowerCase()) : 'Scrivi nel ' + esc(libro[0].toLowerCase())) : preso ? 'Già nell\'elenco: aggiungine un\'altra copia' : 'Aggiungi'}" ${!ok || (libro && preso) ? 'disabled' : ''}>${libro ? '📖' : '+'}</button>
              <span>${esc(v.nome)}</span>
              <small class="muto" title="${esc(v.scuola)}">${esc(v.base)}${opp ? ' · <span class="oltre">opposta</span>' : ''}</small>
              <button class="btn-mini" data-azione="pf1-info-inc" data-nome="${esc(v.nome)}" title="Descrizione dal wiki">i</button>
            </div>`;
          }).join('')}</div>` : ''}
        </div>`;
      const datalist = elencoOk.length ? `<datalist id="elenco-inc-${inc.id}">${elencoOk.map((v) => `<option value="${esc(v.nome)}">${v.livelli[codice]}° · ${esc(v.base)}</option>`).join('')}</datalist>` : '';
      return `<div class="pf-inc">
        <div class="pf-riga">
          <input class="pf-largo" data-pf1="incantatori#${inc.id}|classe" data-id="${id}" value="${esc(inc.classe)}" placeholder="Classe">
          <label>Caratteristica ${sel(`incantatori#${inc.id}|car`, CARS.map((s) => [s, s]), inc.car)}</label>
          ${ci.auto ? `<span title="Calcolato dal livello di classe${CL_MENO_3.has(nomeClasse(inc.classe)) ? ' − 3' : ''}">Liv. incantatore <b>${k(`inc:${inc.id}:cl`)}</b></span>`
            : `<label>Liv. incantatore ${num(`incantatori#${inc.id}|livello`, inc.livello)}</label>`}
          ${haTabella ? `<label class="pf-chk" title="Incantesimi al giorno e conosciuti presi dalla tabella della classe (Golarion Insider)">${chk(`incantatori#${inc.id}|auto`, inc.auto, 'data-ridisegna-pf1')} Tabella del wiki</label>` : ''}
          <label>${sel(`incantatori#${inc.id}|tipo`, [['preparati', 'Prepara'], ['spontanei', 'Spontaneo']], inc.tipo)}</label>
          <span>Concentrazione <b>${k(`inc:${inc.id}:conc`)}</b> ${dado('conc:' + inc.id, 'Concentrazione')}</span>
          <button class="btn-piccolo pf-togli-classe" data-azione="pf1-rimuovi" data-id="${id}" data-lista="incantatori" data-elem="${esc(inc.id)}" data-conferma="1" title="Togli questa classe da incantatore con tutti i suoi incantesimi (es. se scelta per errore)">🗑 Togli incantatore</button>
        </div>
        <div class="pf-slot-blocco"><div class="pf-slot-tabella">
        <div class="pf-slot pf-slot-testa"><span>Liv</span><span>Base</span><span>Bonus</span><span>Tot</span><span>CD</span><span>${spontaneo ? 'Usati' : ''}</span></div>
        ${righeSlot}</div>
        ${riepilogoSlot(inc, ci, c)}</div>
        ${libro ? vistaLibro(p, inc, libro, elenco, codice, togli) : ''}
        ${haBreviario(inc) ? `<div class="pf-riga brev-apri"><button class="btn-piccolo" data-azione="pf1-apri-breviario" data-id="${id}" data-inc="${inc.id}" title="Apre il breviario in una finestra a parte: scegli e memorizza le preghiere del giorno">✠ Apri il breviario</button>
          <span class="muto">memorizza le preghiere del giorno sfogliando un libro sacro</span></div>` : ''}
        ${libro && incantesimi.length ? '<h4 class="pf-titolo-prep">Preparati oggi</h4>' : ''}
        ${perLivello}
        <form class="riga-form pf-form" data-form="pf1-incantesimo" autocomplete="off">
          <input type="hidden" name="pg" value="${id}"><input type="hidden" name="inc" value="${inc.id}">
          <input name="nome" placeholder="Nome dell'incantesimo${elenco.length ? ' (suggerimenti dall\'elenco della classe)' : ''}" required${elenco.length ? ` list="elenco-inc-${inc.id}"` : ''}>
          <input name="livello" type="number" min="0" max="9" value="1" aria-label="Livello" title="Se l'incantesimo è nell'elenco della classe, il livello viene preso da lì">
          <button>${libro ? 'Prepara' : 'Aggiungi incantesimo'}</button>
        </form>
        ${datalist}
        ${speciale}
        ${corpoElenco}
      </div>`;
    }).join('');
    // Classi di prestigio che fanno avanzare gli incantesimi: a quale classe vanno i loro livelli
    const vociPrest = vociIncPrestigio(d);
    const rigaPrest = vociPrest.length ? `<div class="pf-riga inc-prestigio"><b>Livelli da classi di prestigio</b>
      ${vociPrest.map((x) => `<label>${esc(x.cl.nome)}${x.tipo ? ` (${x.tipo})` : ''}: +${x.livelli} a
        ${x.adatti.length ? `<select data-pf1="classi#${x.cl.id}|incPrestigio|${x.k}" data-id="${id}" data-ridisegna-pf1>${opz(x.adatti.map((inc) => [inc.id, inc.classe || '?']), x.dest)}</select>` : `<i class="oltre">nessuna classe da incantatore ${x.tipo} adatta</i>`}</label>`).join('')}
      <small class="muto">contano per incantesimi al giorno, conosciuti e livello dell'incantatore (con «Tabella del wiki»)</small></div>` : '';
    const corpoInc = `${rigaPrest}${incantatori || '<p class="muto">Nessuna classe da incantatore.</p>'}
      <div class="pf-piede">${aggiungi('incantatori', 'Classe da incantatore')}<span class="muto">Con «Tabella del wiki» gli incantesimi al giorno (e i conosciuti per gli spontanei) seguono la classe e il livello; i bonus per caratteristica vengono dalla tabella delle caratteristiche. Toglila per inserire i valori a mano.</span></div>`;

    // Equipaggiamento
    const armature = d.armature.map((a) => {
      const ae = armaturaEffettiva(a);
      const cambia = n(a.potenziamento) || a.perfetta || a.materiale;
      return `<div class="pf-armatura"><div class="pf-riga">
        <label class="pf-chk" title="Indossata">${chk(`armature#${a.id}|indossata`, a.indossata)}</label>
        <input class="pf-largo" data-pf1="armature#${a.id}|nome" data-id="${id}" value="${esc(a.nome)}" placeholder="Armatura o scudo">
        ${sel(`armature#${a.id}|tipo`, [['armatura', 'Armatura'], ['scudo', 'Scudo']], a.tipo)}
        <label>CA ${num(`armature#${a.id}|bonus`, a.bonus)}</label>
        <label>DES max ${num(`armature#${a.id}|desMax`, a.desMax)}</label>
        <label>Penalità ${num(`armature#${a.id}|penalita`, a.penalita)}</label>
        <label>Fall. % ${num(`armature#${a.id}|fallimento`, a.fallimento)}</label>
        <label>Peso ${num(`armature#${a.id}|peso`, a.peso, 'step="0.5"')}</label>
        ${togli('armature', a.id)}
      </div>
      <div class="pf-riga pf-magia">${controlliMagia('armature', a, chk, sel)}
        ${cambia ? `<span class="muto">effettivi: CA <b>${segno(ae.bonus)}</b> · DES max <b>${ae.desMax === '' || ae.desMax == null ? '—' : segno(ae.desMax)}</b> · penalità <b>${ae.penalita ? '−' + ae.penalita : '0'}</b> · fall. <b>${ae.fallimento}%</b> · peso <b>${kg(ae.peso)} kg</b></span>` : ''}</div></div>`;
    }).join('');
    const L = window.Luoghi;
    const rigaOggetto = (o) => {
      const ow = oggettoDi(o.nome);
      const b = o.bonusId ? d.bonus.find((x) => x.id === o.bonusId) : null;
      const creato = o.creazioneId ? (d.creazioni || []).find((x) => x.id === o.creazioneId) : null;
      return `<div class="pf-riga luogo-riga">
        ${immagineOk(creato?.immagine) ? `<button class="off-mini" data-azione="pf1-off-immagine-vedi" data-id="${id}" data-off="${creato.id}" title="Immagine dell'oggetto"><img src="${creato.immagine}" alt=""></button>` : ''}
        <input class="pf-largo" data-pf1="oggetti#${o.id}|nome" data-id="${id}" value="${esc(o.nome)}" placeholder="Oggetto">${creato?.crescita ? riassuntoCrescita(d, creato) : ''}${creato?.categoria === 'bacchetta' && creato.rarita !== 'normale' ? caricheBacchetta(id, creato, calcolaCreazione(creato, d)) : ''}
        ${ow ? `<button class="btn-mini" data-azione="pf1-info-oggetto" data-nome="${esc(ow[0])}" title="Descrizione dal wiki">i</button>` : ''}
        ${b ? `<label class="pf-chk" title="Bonus attivo (${esc(riassuntoBonus(b))})">${chk(`bonus#${b.id}|attivo`, b.attivo, 'data-ridisegna-pf1')} attivo</label>` : ''}
        <label>Qtà ${num(`oggetti#${o.id}|qta`, o.qta, 'min="0"')}</label>
        <label>Peso cad. ${num(`oggetti#${o.id}|peso`, o.peso, 'step="0.1"')}</label>
        <label title="Valore di un pezzo in monete d'oro (per la vendita)">Valore ${num(`oggetti#${o.id}|valore`, o.valore, `min="0" step="0.01" class="pf-corto" placeholder="${L?.valoreDi(o) || 'mo'}" data-ridisegna-pf1`)}</label>
        ${campo(`oggetti#${o.id}|note`, o.note, 'placeholder="note" class="pf-largo"')}
        ${L ? L.vendita(o, id, 'pf1') : ''}
        ${L ? `<label class="luogo-dove" title="Dove si trova">${`<select data-pf1="oggetti#${o.id}|dove" data-id="${id}" data-ridisegna-pf1>${L.opzioni(L.luogo(o, d), d)}</select>`}</label>` : ''}
        ${!L || L.tipoDi(L.luogo(o, d), d).k === 'indossato' ? (() => {
          const auto = slotAuto(o, d);
          const nomeAuto = auto === 'anello' ? 'Anello' : SLOT_CORPO.find((s) => s[0] === auto)?.[1] || '';
          return `<label class="pf-slot" title="Slot del corpo occupato dall'oggetto indossato">slot <select data-pf1="oggetti#${o.id}|slot" data-id="${id}" data-ridisegna-pf1>
            ${opz([['', nomeAuto ? `auto (${nomeAuto})` : '— nessuno —'], ['anello', 'Anello'], ...SLOT_CORPO.filter(([k]) => !/^anello/.test(k)).map(([k, nm]) => [k, nm]), ['nessuno', 'senza slot']], o.slot || '')}</select></label>`;
        })() : ''}
        ${togli('oggetti', o.id)}
      </div>`;
    };
    const oggetti = L
      ? L.sezione({
        oggetti: d.oggetti, riga: rigaOggetto, unita: 'kg', dati: d, pg: id, sistema: 'pf1',
        peso: (o) => n(o.peso) * (o.qta === '' || o.qta == null ? 1 : n(o.qta)),
        aggiungi: (k) => `<button class="btn-mini" data-azione="pf1-aggiungi" data-id="${id}" data-lista="oggetti" data-dove="${k}" title="Aggiungi un oggetto qui">+</button>`,
        // Armature indossate e armi: si gestiscono nelle loro sezioni, qui sono ricordate sotto "Indossato"
        extra: (k) => {
          if (k !== 'indossato') return '';
          const fissi = [...d.armature.filter((a) => a.indossata && a.nome).map((a) => `🛡 ${esc(a.nome)}`), ...d.armi.filter((a) => a.nome).map((a) => `⚔ ${esc(a.nome)}`)];
          return fissi.length ? `<div class="luogo-fissi" title="Armi e armature indossate (si modificano nelle loro sezioni)">${fissi.map((x) => `<span class="luogo-fisso">${x}</span>`).join('')}</div>` : '';
        },
      })
      : d.oggetti.map(rigaOggetto).join('');
    const corpoEquip = `<h4>Oggetti magici indossati</h4>${schemaSlot(d)}
      ${livelloClasse(d, 'Alchimista') ? sezioneBombe(p, d, c) : ''}<h4>Armature e scudi</h4>${armature || '<p class="muto">Nessuna.</p>'}
      <div class="pf-piede">${aggiungi('armature', 'Armatura o scudo')}${sceltaEquip(p, 'armature')}</div>
      <h4>Oggetti <small class="muto">per luogo · il peso conta solo per ciò che porti addosso (indossato, zaino, faretra, porta pergamene)</small></h4>${oggetti || '<p class="muto">Nessun oggetto.</p>'}
      <div class="pf-piede">${aggiungi('oggetti', 'Oggetto (nello zaino)')}
        <span class="pf-dal-wiki">oggetto magico dal wiki: <input id="scelta-oggetto-${id}" list="pf1-oggetti-magici" placeholder="scrivi per cercare (${OGGETTI.length})" class="pf-largo">
          <button class="btn-piccolo" data-azione="pf1-oggetto-wiki" data-id="${id}">Aggiungi</button>
          <button class="btn-mini" data-azione="pf1-info-oggetto" data-campo="scelta-oggetto-${id}" title="Descrizione dal wiki dell'oggetto scritto">i</button></span>
        ${MERCI.length ? `<span class="pf-dal-wiki">equipaggiamento comune: <input id="scelta-merce-${id}" list="pf1-merci" placeholder="corda, tenda, razioni, cavallo… (${MERCI.length})" class="pf-largo">
          <button class="btn-piccolo" data-azione="pf1-merce" data-id="${id}">Aggiungi</button>
          <button class="btn-mini" data-azione="pf1-info-merce" data-campo="scelta-merce-${id}" title="Costo, peso e descrizione dal wiki">i</button></span>
        ${datalistFisso('pf1-merci', () => MERCI.map((x) => `<option value="${esc(x[1])}">${esc([x[0], x[2], x[3] !== '' ? `${String(x[3]).replace('.', ',')} kg` : ''].filter(Boolean).join(' · '))}</option>`).join(''))}` : ''}
        ${datalistFisso('pf1-oggetti-magici', () => OGGETTI.map((o) => `<option value="${esc(o[0])}">${esc(`${o[2]} · ${o[3] === '-' ? o[1] : o[3]}`)}</option>`).join(''))}</div>
      <h4>Monete</h4>
      <div class="pf-riga"><label>mp ${num('monete|mp', d.monete.mp, 'min="0"')}</label><label>mo ${num('monete|mo', d.monete.mo, 'min="0"')}</label><label>ma ${num('monete|ma', d.monete.ma, 'min="0"')}</label><label>mr ${num('monete|mr', d.monete.mr, 'min="0"')}</label><span class="muto">valore ${k('monete')}</span></div>
      <p class="pf-carico">Peso trasportato <b>${k('peso')}</b> · carico ${k('carico')}</p>`;

    // Mitico
    const corpoMitico = sezioneMitica(p, d, c);

    const fare = GIOCATORE ? [] : daFare(p, d, c);
    return `<div class="pf-scheda${modoScheda === 'tavolo' ? ' pf-modo-tavolo' : ''}" data-pf1-scheda="${id}" data-cat-vista="${esc(catScheda)}">
      ${cruscotto(p, d, c, k)}
      <nav class="pf-linguette" aria-label="Parti della scheda">
        ${CATEGORIE_SCHEDA.map(([k2, t, ic]) => `<button class="${catScheda === k2 ? 'attiva' : ''}" data-azione="pf1-categoria" data-k="${k2}" aria-pressed="${catScheda === k2}"><span aria-hidden="true">${ic}</span> ${t}</button>`).join('')}
        <span class="pf-ling-destra">
          <span class="pf-modo" role="group" aria-label="Modalità della scheda">
            <button class="${modoScheda !== 'tavolo' ? 'attiva' : ''}" data-azione="pf1-modo" data-k="costruzione" title="Tutte le sezioni, anche quelle per costruire il personaggio">🔨 Costruzione</button>
            <button class="${modoScheda === 'tavolo' ? 'attiva' : ''}" data-azione="pf1-modo" data-k="tavolo" title="Solo quello che si usa in partita: razza, classi, avanzamento, tratti e officina si nascondono">🎲 Al tavolo</button>
          </span>
          <label class="pf-cerca"><span aria-hidden="true">🔍</span><input id="pf1-cerca" type="search" value="${esc(cercaScheda)}" placeholder="Cerca nella scheda…" aria-label="Cerca nella scheda"><small class="pf-cerca-conto muto"></small></label>
        </span>
      </nav>
      ${fare.length ? `<div class="pf-da-fare"><b>📌 Da fare:</b>${fare.map((x) => `<button class="pf-fare" ${x.sez ? `data-azione="pf1-vai" data-sez="${x.sez}"` : 'disabled'}>${esc(x.testo)}</button>`).join('')}</div>` : ''}
      <div class="pf-barra">
        <span class="muto">Bonus attivi: <b class="pf-attivi">${k('bonusAttivi')}</b></span>
        <a class="bottone" href="#/personaggio/${id}/tavolo">📋 Vista da tavolo</a>
        <button data-azione="pf1-riposo" data-id="${id}" title="Recupera PF pari al livello, slot di incantesimo e potere mitico">🌙 Riposo (8 ore)</button>
        <button data-azione="scrittura-apri" title="Sfondo di Pathfinder 1, carattere e grandezza dei testi">🎨 Sfondo</button>
        ${(() => {
          if (!GIOCATORE) return `<button class="primario" data-azione="pf1-livello-apri" data-id="${id}" title="Avanzamento guidato al livello successivo">⬆ Sali di livello</button>`;
          const manca = mancaPerSalire(p, d, c);
          return manca.length ? `<button class="primario" disabled title="Completa prima il livello attuale">⬆ Sali di livello</button>`
            : `<button class="primario" data-azione="pf1-livello-apri" data-id="${id}" title="Avanzamento guidato al livello successivo">⬆ Sali di livello</button>`;
        })()}
      </div>
      ${GIOCATORE && salita?.pgId !== id ? (() => { const manca = mancaPerSalire(p, d, c); return manca.length ? `<div class="pannello pf-da-completare"><b>${d.classi.length ? `Per completare il ${c.liv}° livello` : 'Per iniziare'}</b>${d.classi.length ? ' (poi potrai salire al successivo)' : ''}:<ul>${manca.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''; })() : ''}
      ${salita?.pgId === id ? sezioneSalita(p, d, c, r) : ''}
      ${sezione('razza', 'Razza', sezioneRazza(p, d, c))}
      ${sezione('lingue', 'Lingue', sezioneLingue(p, d, c), (() => { const l = lingueDi(d, c); return `<small data-lingue-conto class="${l.scelte.length > l.max ? 'oltre' : 'muto'}">${l.iniziali.length + l.scelte.length}</small>`; })())}
      ${sezione('classi', 'Classi e livelli', corpoClassi)}
      ${sezione('preferita', 'Classe preferita', sezionePreferite(p, d), prefPrese(d).length ? `<small class="muto">${prefPrese(d).length} bonus razziali</small>` : '')}
      ${sezione('avanzamento', 'Riepilogo dell\'avanzamento', sezioneAvanzamento(p, d, c), (() => { const m = controlloAumenti(d, c).mancanti.length; return m ? `<small class="oltre">⚠ ${m} aument${m > 1 ? 'i' : 'o'} mancant${m > 1 ? 'i' : 'e'}</small>` : d.avanzamento.length ? `<small class="muto">${d.avanzamento.filter((r) => r.tipo === 'livello').length} livelli registrati</small>` : ''; })())}
      ${sezione('prestigio', 'Classi di prestigio', sezionePrestigio(p, d, c), d.classi.some((cl) => CLASSI[nomeClasse(cl.nome)]?.prestigio) ? '<small class="muto">in corso</small>' : '')}
      ${(() => { const s = sezioneArchetipi(p, d); return s ? sezione('archetipi', 'Archetipi', s) : ''; })()}
      ${sezione('fede', 'Divinità e domini', sezioneFede(p, d, c))}
      ${livelloClasse(d, 'Oracolo') ? sezione('oracolo', 'Mistero dell\'Oracolo', sezioneOracolo(p, d)) : ''}
      ${livelloClasse(d, 'Alchimista') ? sezione('alchimista', 'Alchimia: bombe, mutageno e scoperte', sezioneAlchimista(p, d, c)) : ''}
      ${livMA(d) ? sezione('mistificatore', 'Mistificatore Arcano', sezioneMistificatore(p, d, c), `<small class="muto">attacco furtivo +${attaccoFurtivoDadi(d)}d6</small>`) : ''}
      ${livMC(d) ? sezione('chimico', 'Mastro Chimico: forma mutagena e mutageni avanzati', sezioneChimico(p, d, c), d.alchimista?.mutageno?.attivo ? `<small class="pf-etichetta">${esc(datiChimico(d).alterEgo || 'forma mutagena')}</small>` : '') : ''}
      ${livelloClasse(d, 'Fattucchiere') ? sezione('fattucchiere', 'Fatture del Fattucchiere', sezioneFattucchiere(p, d, c)) : ''}
      ${livMS(d) ? sezione('maestro', 'Maestro del Sapere: segreti e sapienza', sezioneMaestro(p, d, c, r), `<small class="muto">${d.maestro.segreti.length}/${segretiDisponibiliMS(livMS(d))} segreti</small>`) : ''}
      ${livelloClasse(d, 'Mago') ? sezione('mago', 'Scuola arcana', sezioneMago(p, d, c)) : ''}
      ${livelloClasse(d, CBA) ? sezione('aroden', 'Cavaliere Benedetto di Aroden', sezioneAroden(p, d)) : ''}
      ${livelloClasse(d, 'Sacerdote Guerriero') ? sezione('sacerdote', 'Sacerdote Guerriero: arma e armatura consacrate, privilegi', sezioneSacerdote(p, d, c)) : ''}
      ${livelloClasse(d, 'Cacciatore') ? sezione('cacciatore', 'Cacciatore: animale focalizzato, compagno e privilegi', sezioneCacciatore(p, d, c)) : ''}
      ${livelloClasse(d, 'Ranger') ? sezione('ranger', 'Ranger: nemici e ambienti prescelti', sezioneRanger(p, d)) : ''}
      ${livelloClasse(d, 'Inquisitore') ? sezione('inquisitore', 'Inquisitore: giudizi e privilegi', sezioneInquisitore(p, d, c)) : ''}
      ${livelloClasse(d, 'Vigilante') ? sezione('vigilante', 'Vigilante: identità, specializzazione e doti', sezioneVigilante(p, d, c)) : ''}
      ${livelloClasse(d, 'Ladro') ? sezione('ladro', 'Ladro: doti da ladro', sezioneLadro(p, d, c)) : ''}
      ${livelloClasse(d, 'Investigatore') ? sezione('investigatore', 'Investigatore: ispirazione, combattimento studiato e doti', sezioneInvestigatore(p, d, c)) : ''}
      ${livelloClasse(d, 'Guerriero') >= 3 ? sezione('guerriero', 'Guerriero: addestramento nelle armature e nelle armi', sezioneGuerriero(p, d, c)) : ''}
      ${livelloClasse(d, 'Attaccabrighe') ? sezione('attaccabrighe', 'Attaccabrighe: colpo senz’armi, raffica, knockout', sezioneAttaccabrighe(p, d, c)) : ''}
      ${livelloClasse(d, 'Barbaro') ? sezione('barbaro', 'Barbaro: ira e poteri d’ira', sezioneBarbaro(p, d, c), d.barbaro?.ira ? '<small class="pf-etichetta">in ira</small>' : '') : ''}
      ${livelloClasse(d, 'Bardo') ? sezione('bardo', 'Bardo: esibizioni, conoscenze, esecuzione versatile', sezioneBardo(p, d, c)) : ''}
      ${livelloClasse(d, 'Monaco') ? sezione('monaco', 'Monaco: raffica, ki, pugno stordente', sezioneMonaco(p, d, c)) : ''}
      ${livelloClasse(d, 'Cavaliere') || livelloClasse(d, 'Samurai') ? sezione('cavaliere', cavaliereDi(d).samurai ? 'Samurai: ordine, sfida, fermezza' : 'Cavaliere: ordine, sfida, tattico', sezioneCavaliere(p, d, c), d.cavaliere?.sfida ? '<small class="pf-etichetta">sfida in corso</small>' : '') : ''}
      ${livelloClasse(d, 'Ninja') ? sezione('ninja', 'Ninja: ki e trucchi', sezioneNinja(p, d, c)) : ''}
      ${livelloClasse(d, 'Predatore') ? sezione('predatore', 'Predatore: bersaglio studiato e doti', sezionePredatore(p, d, c), d.predatore?.studiato ? '<small class="pf-etichetta">bersaglio studiato</small>' : '') : ''}
      ${livelloClasse(d, 'Antipaladino') ? sezione('antipaladino', 'Antipaladino: punire il bene, crudeltà, dono immondo', sezioneAntipaladino(p, d, c), d.antipaladino?.punire ? '<small class="pf-etichetta">punire il bene</small>' : '') : ''}
      ${livelloClasse(d, 'Magus') ? sezione('magus', 'Magus: riserva arcana, incantesimi in combattimento, segreti', sezioneMagus(p, d, c)) : ''}
      ${livelloClasse(d, 'Morfico') ? sezione('morfico', 'Morfico: artigli, aspetti, forma selvatica', sezioneMorfico(p, d, c), d.morfico?.forma ? `<small class="pf-etichetta">in forma di ${esc(d.morfico.forma)}</small>` : '') : ''}
      ${livelloClasse(d, 'Druido') ? sezione('druido', 'Druido: legame, empatia, forma selvatica', sezioneDruido(p, d, c), formaDruido(d) ? `<small class="pf-etichetta">in forma di ${esc(d.druido.forma)}</small>` : '') : ''}
      ${livelloClasse(d, 'Scaldo') ? sezione('scaldo', 'Scaldo: canto furioso e poteri d’ira', sezioneScaldo(p, d, c), d.scaldo?.ira ? '<small class="pf-etichetta">ira ispirata</small>' : '') : ''}
      ${livelloClasse(d, 'Sciamano') ? sezione('sciamano', 'Sciamano: spiriti, fatture, magia dello spirito', sezioneSciamano(p, d, c)) : ''}
      ${livelloClasse(d, 'Convocatore') ? sezione('convocatore', 'Convocatore: evoca mostri, legame, scudo alleato', sezioneConvocatore(p, d, c)) : ''}
      ${livelloClasse(d, 'Intrepido') ? sezione('intrepido', 'Intrepido: eleganza, gesta, leggiadria', sezioneIntrepido(p, d, c)) : ''}
      ${livelloClasse(d, 'Pistolero') ? sezione('pistolero', 'Pistolero: grinta, gesta, leggiadria', sezionePistolero(p, d, c)) : ''}
      ${livelloClasse(d, 'Paladino') ? sezione('paladino', 'Paladino: punire il male, indulgenze, legame divino', sezionePaladino(p, d, c)) : ''}
      ${livelloClasse(d, 'Arcanista') ? sezione('arcanista', 'Arcanista: Scorta Arcana ed exploit', sezioneArcanista(p, d, c)) : ''}
      ${livelloClasse(d, 'Stregone') ? sezione('stirpe', 'Stirpe dello stregone', sezioneStirpe(p, d, c), stirpeDi(d) ? `<small class="muto">${esc(stirpeDi(d).nome)}${d.stregone.tipo ? ` (${esc(d.stregone.tipo)})` : ''}</small>` : '<small class="oltre">da scegliere</small>') : ''}
      ${livelloClasse(d, 'Iracondo di Stirpe') ? sezione('stirpe-ira', 'Stirpe dell\'Iracondo di Stirpe', sezioneStirpeIra(p, d, c), stirpeIraDi(d) ? `<small class="muto">${esc(stirpeIraDi(d).nome)}${d.iracondo.tipo ? ` (${esc(d.iracondo.tipo)})` : ''}</small>` : '<small class="oltre">da scegliere</small>') : ''}
      ${risorseDivine(d, c).length ? sezione('energia', 'Poteri divini', sezioneEnergia(p, d, c)) : ''}
      ${sezione('bonus', 'Bonus e condizioni', corpoBonus + corpoBonusPiede + tabellaCumulo)}
      ${sezione('caratteristiche', 'Caratteristiche', `<div class="griglia-car">${car}</div>`)}
      ${sezione('ts', 'Tiri salvezza', corpoTs, `<span class="ts-sommario">${TS.map(([k2, nome]) => `${nome.slice(0, 3)} <b>${k('ts:' + k2)}</b>`).join(' · ')}</span>`)}
      ${sezione('difese', 'Difese', difese)}
      ${(() => { const R = resistenzeDi(d); const att = [...ENERGIE.filter(([k]) => R.energia[k].immune || R.energia[k].valore).map(([k, nome]) => `${nome.toLowerCase()} ${testoRes(R.energia[k])}`), R.ri.valore ? `RI ${R.ri.valore}` : '', R.fort.valore ? `fortificazione ${R.fort.valore}%` : ''].filter(Boolean);
        return sezione('resistenze', 'Resistenze e fortificazione', sezioneResistenze(p, d, c), att.length ? `<small class="muto">${esc(att.join(' · '))}</small>` : ''); })()}
      ${sezione('attacchi', 'Attacchi', `${poderoso}${mira}${armi || '<p class="muto">Nessuna arma.</p>'}<div class="pf-piede">${aggiungi('armi', 'Arma')}${sceltaEquip(p, 'armi')}</div>`)}
      ${sezione('abilita', 'Abilità', corpoAbil, testaAbil)}
      ${sezione('tratti', 'Tratti', sezioneTratti(p, d))}
      ${sezione('capacita', 'Talenti e capacità', corpoCap)}
      ${sezione('incantesimi', 'Incantesimi', corpoInc)}
      ${sezione('compagni', 'Compagni', sezioneCompagni(p, d, c, r, { chk, sel, num, campo, togli }), d.compagni.length ? `<small class="muto">${d.compagni.length}</small>` : '')}
      ${sezione('mitico', 'Mitico', corpoMitico, c.mitico.grado ? `<small class="muto">${esc(d.mitico.percorso || 'percorso?')} ${c.mitico.grado}° categoria</small>` : '')}
      ${d.classi.some((cl) => (window.PF1_PROGRESSIONE || {})[nomeClasse(cl.nome)]) ? sezione('progressione', 'Progressione di classe', sezioneProgressione(d)) : ''}
      ${sezione('officina', 'Oggetti magici creati', sezioneOfficina(p, d, c), d.creazioni.length ? `<small class="muto">${d.creazioni.length}</small>` : '')}
      ${sezione('equip', 'Equipaggiamento', corpoEquip)}
    </div>`;
  }

  // Pallini degli slot (spontanei) o conteggio dei preparati
  function usoSlot(p, inc, ci, l) {
    const spontaneo = inc.tipo === 'spontanei' || ibrido(inc);
    if (l.L === 0 && l.base !== '') return '<span class="muto">a volontà</span>';
    if (spontaneo && l.tot > 0) {
      return Array.from({ length: l.tot }, (_, i) => `<button class="pallino${i < l.usati ? ' pieno' : ''}" data-azione="pf1-slot" data-id="${p.id}" data-inc="${inc.id}" data-livello="${l.L}" data-indice="${i}" title="Slot ${i + 1}"></button>`).join('');
    }
    if (!spontaneo && l.tot > 0) {
      // Un incantesimo di una scuola opposta occupa due slot
      const prep = (inc.incantesimi || []).filter((s) => n(s.livello) === l.L).reduce((a, s) => a + n(s.preparati) * (s.opposta ? 2 : 1), 0);
      return `<span class="${prep > l.tot ? 'oltre' : 'muto'}">preparati ${prep}/${l.tot}</span>`;
    }
    return '';
  }
  function pallMitici(p, c) {
    const usati = n(dati(p).mitico.usati);
    return Array.from({ length: c.mitico.max }, (_, i) => `<button class="pallino${i < usati ? ' pieno' : ''}" data-azione="pf1-mitico" data-id="${p.id}" data-indice="${i}"></button>`).join('');
  }

  // =====================================================================
  // Vista da tavolo: riepilogo compatto e stampabile
  // =====================================================================
  // Riquadro accanto alla tabella: quanti incantesimi al giorno per livello e da dove vengono (classe, caratteristica, scuola o dominio)
  function riepilogoSlot(inc, ci, c) {
    const livelli = ci.livelli.filter((l) => l.base !== '' && l.base != null);
    if (!livelli.length) return '';
    const punteggio = c.punteggio?.[inc.car];
    const righe = livelli.map((l) => {
      const parti = [`${n(l.base)} di classe`];
      if (l.bonus) parti.push(`${l.bonus} ${esc(inc.car)}`);
      if (l.scuola) parti.push('1 di scuola');
      if (l.dominio) parti.push('1 di dominio');
      const noti = l.conosciuti !== '' && l.conosciuti != null ? ` <small class="muto">· ${n(l.conosciuti)} conosciuti</small>` : '';
      return `<div class="pf-riep-riga${l.troppoAlto ? ' bloccato' : ''}"><b>${l.L}°</b><span class="pf-riep-tot">${l.troppoAlto ? '—' : l.L === 0 && !n(l.base) ? '—' : l.tot}</span>
        <small>${l.troppoAlto ? `serve ${esc(inc.car)} ${10 + l.L}` : l.L === 0 ? `${n(l.base)} trucchetti${inc.tipo === 'preparati' ? ' preparati' : ''}, a volontà` : parti.join(' + ')}</small>${noti}</div>`;
    }).join('');
    const extra = [livelli.some((l) => l.scuola) ? '+1 per livello per la scuola dello specialista' : '', livelli.some((l) => l.dominio) ? '+1 per livello per il dominio' : ''].filter(Boolean).join(' · ');
    return `<div class="pf-slot-riepilogo"><div class="pf-riep-titolo">Incantesimi al giorno</div>
      <div class="muto pf-riep-sotto">${esc(inc.classe || '')} · ${esc(inc.car)} ${punteggio ?? '—'} (${segno(ci.mod)})${extra ? ` · ${extra}` : ''}</div>${righe}</div>`;
  }
  function vistaTavolo(p, r) {
    const d = dati(p);
    const c = calcola(p, r);
    const id = p.id;
    const { k, dado } = aiutanti(p, c);
    const classi = d.classi.map((cl) => `${cl.nome} ${cl.livello}`).join(' / ');
    const sotto = [p.campi?.Razza, classi, c.mitico.grado ? `Categoria mitica ${c.mitico.grado}${d.mitico.percorso ? ' (' + d.mitico.percorso + ')' : ''}` : '', p.campi?.Allineamento]
      .filter(Boolean).map(esc).join(' · ');

    const bonus = d.bonus.map((b) => `<button class="chip-bonus${b.attivo ? ' attivo' : ''}" data-azione="pf1-bonus" data-id="${id}" data-bonus="${b.id}" title="${esc(riassuntoBonus(b))}">${esc(b.nome)}</button>`).join('');
    const ts = TS.map(([k2, nome]) => `<div class="tav-riga"><span>${nome}</span><b>${k('ts:' + k2)}</b>${dado('ts:' + k2, nome)}</div>`
      + c.ts[k2].cond.map((x) => `<div class="tav-riga tav-sotto"><span>${esc(x.testo || 'situazionale')}</span><b>${k(`tsc:${k2}:${x.id}`)}</b>${dado(`tsc:${k2}|${x.id}`, `${nome} ${x.testo}`)}</div>`).join('')).join('');
    const armi = d.armi.map((a) => `<tr><td>${esc(a.nome || 'Arma')}</td><td><b>${k(`arma:${a.id}:colpo`)}</b> ${dado('colpo:' + a.id, 'attacco')}</td><td>${k(`arma:${a.id}:danni`)} ${dado('danni:' + a.id, 'danni')}</td></tr>`).join('');
    const abil = abilitaScheda(r, d).filter((a) => !a.nascosta).map((a) => {
      const s = d.abil[a.nome] || {};
      const addestrata = n(s.gradi) > 0;
      return `<div class="tav-abil${addestrata ? '' : ' non-addestrata'}"><span>${c.diClasse[a.nome] ? '●' : '○'} ${esc(a.nome)}</span><b>${k('abil:' + a.nome)}</b>${dado('abil:' + a.nome, a.nome)}</div>`;
    }).join('');
    const incantesimi = d.incantatori.map((inc) => {
      const ci = c.incantatori.find((x) => x.id === inc.id);
      const lista = inc.incantesimi || [];
      const livelli = ci.livelli.filter((l) => l.base !== '' || lista.some((s) => n(s.livello) === l.L)).map((l) => {
        const sp = lista.filter((s) => n(s.livello) === l.L).map((s) => {
          const rimasti = inc.tipo === 'preparati' && l.L > 0 ? ` <small>(${Math.max(0, n(s.preparati) - n(s.lanciati))}/${n(s.preparati)})</small>` : '';
          return `<button class="tav-sp" data-azione="pf1-lancia" data-id="${id}" data-inc="${inc.id}" data-inc-sp="${s.id}" title="Lancia">${esc(s.nome)}${rimasti}</button>`;
        }).join('');
        // Incantesimi al giorno del livello, con da dove vengono (classe + caratteristica + scuola o dominio)
        const parti = [`${n(l.base)} di classe`, l.bonus ? `${l.bonus} ${inc.car}` : '', l.scuola ? '1 di scuola' : '', l.dominio ? '1 di dominio' : ''].filter(Boolean);
        const giorno = l.troppoAlto ? `<span class="tav-giorno oltre">serve ${esc(inc.car)} ${10 + l.L}</span>`
          : l.L === 0 ? `<span class="tav-giorno"><b>${n(l.base)}</b> ${inc.tipo === 'preparati' ? 'trucchetti preparati' : 'trucchetti'}</span>`
            : `<span class="tav-giorno"><b>${l.tot}</b> al giorno <small class="muto">(${esc(parti.join(' + '))})</small></span>`;
        return `<div class="tav-liv"><b>${l.L}°</b> <span class="muto">CD ${l.cd}</span> ${giorno} <span class="pf-pallini">${usoSlot(p, inc, ci, l)}</span><div class="tav-sp-lista">${sp}</div></div>`;
      }).join('');
      return `<div class="tav-inc"><div class="tav-inc-testa"><b>${esc(inc.classe || 'Incantatore')}</b> <span class="muto">Liv. ${esc(inc.livello)} · Concentrazione ${segno(ci.conc)}</span> ${dado('conc:' + inc.id, 'Concentrazione')}</div>${livelli}</div>`;
    }).join('');
    const talenti = TIPI_CAPACITA.map((tipo) => {
      const voci = d.capacita.filter((x) => (x.tipo || 'Altro') === tipo);
      if (!voci.length) return '';
      // In stampa con le descrizioni: una voce per riga, ciascuna con il suo testo
      if (testiStampa) return voci.map((x) => `<div class="tav-cap"><b>${tipo}:</b> ${esc(x.nome)}${descStampa('cap:' + x.id)}</div>`).join('');
      return `<div class="tav-cap"><b>${tipo}:</b> ${voci.map((x) => `<span title="${esc(x.descrizione || effettoTalento(x.nome, c) || effettoTalento(baseTalento(x.nome), c))}">${esc(x.nome)}</span>`).join(', ')}</div>`;
    }).join('');
    // Tratti: in stampa con le descrizioni uno per riga con il suo testo
    const trattiTav = trattiDi(d).length ? (testiStampa
      ? trattiDi(d).map((x) => `<div class="tav-cap"><b>Tratto:</b> ${esc(x)}${descStampa('tratto:' + (trattoDi(x)?.nome || x))}</div>`).join('')
      : `<div class="tav-cap"><b>Tratti:</b> ${esc(trattiDi(d).join(', '))}</div>`) : '';
    const lingueTav = (() => { const l = lingueDi(d, c); const t = [...l.iniziali, ...l.scelte]; return t.length ? `<div class="tav-cap"><b>Lingue:</b> ${esc(t.join(', '))}</div>` : ''; })();

    const dio = divinitaDi(d);
    const slotScelti = slotFede(d).filter((sc) => sc.scelta.dominio);
    const fedeTavolo = (dio ? `<div class="tav-cap"><b>Divinità:</b> ${esc(dio.nome)} (${esc(dio.allineamento)}) · arma preferita ${esc(dio.arma || '—')}
        <button class="btn-piccolo no-stampa" data-azione="pf1-info-divinita" data-nome="${esc(dio.nome)}">ℹ</button></div>` : '')
      + slotScelti.map((sc) => {
        const ben = FEDE.benedizioni[sc.scelta.dominio];
        const poteri = sc.tipo === 'benedizione'
          ? (ben ? [ben.minore, ...(sc.livello >= 10 ? [ben.maggiore] : [])].map(esc).join(', ') : '')
          : poteriSlot(sc).filter((pt) => pt.livello <= sc.livello).map((pt) => esc(pt.nome)).join(', ');
        const iq = inquisizioneDi(sc.scelta.dominio);
        return `<div class="tav-cap"><b>${iq ? `Inquisizione ${esc(iq)}` : `${sc.tipo === 'benedizione' ? 'Benedizione' : 'Dominio'} ${esc(sc.scelta.dominio)}`}${sc.scelta.sotto && !iq ? ' (' + esc(sc.scelta.sotto) + ')' : ''}:</b> ${poteri || '<span class="muto">—</span>'}
          ${sc.tipo === 'dominio' ? `<button class="btn-piccolo no-stampa" data-azione="${iq ? 'pf1-info-inquisizione' : 'pf1-info-dominio'}" data-nome="${esc(iq || sc.scelta.dominio)}" data-sotto="${esc(sc.scelta.sotto || '')}">📖</button>` : ''}${descStampa(`fede:${sc.tipo}:${sc.scelta.dominio}`)}</div>`;
      }).join('')
      + (() => {
        const o = d.oracolo;
        if (!livelloClasse(d, 'Oracolo') || !o.mistero) return '';
        return `<div class="tav-cap"><b>Mistero ${esc(o.mistero)}</b>${o.maledizione ? ` · maledizione ${esc(o.maledizione)}` : ''}${(o.rivelazioni || []).length ? ': ' + o.rivelazioni.map(esc).join(', ') : ''}</div>`;
      })();
    // Risorse divine con pallini e tiri, utili al tavolo
    const sg = slotFede(d).find((s) => s.tipo === 'benedizione');
    const energia = risorseDivine(d, c).map((r) => `<div class="tav-energia">
        <b>${esc(r.nome)}</b> <span class="muto">${r.dadi}d6${r.cd ? ' · CD ' + r.cd : ''}</span>
        <span class="pf-pallini">${pallini(r.usi, r.usati, `data-azione="pf1-energia-pallino" data-id="${id}" data-chiave="${r.chiave}"`)}</span>
        <button class="btn-piccolo no-stampa" data-azione="pf1-energia" data-id="${id}" data-chiave="${r.chiave}" data-modo="usa">🎲</button>
        ${r.incanalaDa ? `<button class="btn-piccolo no-stampa" data-azione="pf1-energia" data-id="${id}" data-chiave="${r.chiave}" data-modo="incanala" title="${esc(r.incanalaDa.nome)}">Incanala</button>` : ''}
      </div>`).join('') + (sg ? `<div class="tav-energia"><b>Benedizioni</b> <span class="muto">CD ${10 + Math.floor(sg.livello / 2) + c.m.SAG}</span>
        <span class="pf-pallini">${pallini(3 + Math.floor(sg.livello / 2), n(d.fede.usiBenedizioni), `data-azione="pf1-uso-benedizione" data-id="${id}"`)}</span></div>` : '')
      + (() => {
        const L = livelloClasse(d, 'Inquisitore');
        if (!L) return '';
        const q = datiInq(d);
        const g = (q.giudizi || []).slice(0, giudiziMax(L)).filter((x) => GIUDIZI[x]);
        return `<div class="tav-energia"><b>Giudizio</b> <span class="muto">${esc(g.map((x) => `${x} (${GIUDIZI[x](L).testo})`).join(' · ') || 'da scegliere')}</span>
          <span class="pf-pallini">${pallini(giudiziAlGiorno(L), Math.min(giudiziAlGiorno(L), n(q.usati)), `data-azione="pf1-inq-uso" data-id="${id}"`)}</span>
          <button class="btn-piccolo no-stampa${q.attivo ? ' acceso' : ''}" data-azione="pf1-inq-giudizio" data-id="${id}">${q.attivo ? '⚖ Attivo · termina' : '⚖ Pronuncia'}</button></div>`;
      })();

    // Scuola arcana del mago, con gli usi dei poteri
    const livMago = livelloClasse(d, 'Mago');
    const scuolaTav = livMago && SCUOLE[d.mago.scuola] ? `<div class="tav-cap"><b>Scuola ${esc(d.mago.scuola)}</b>${d.mago.sotto ? ' (' + esc(d.mago.sotto) + ')' : ''}${d.mago.opposte.filter(Boolean).length || SCUOLE[d.mago.scuola].opposto ? ` · opposte: ${esc([SCUOLE[d.mago.scuola].opposto, ...d.mago.opposte].filter(Boolean).join(', '))}` : ''}
        <button class="btn-piccolo no-stampa" data-azione="pf1-info-scuola" data-id="${id}">📖</button></div>`
      + poteriScuola(d).filter((pt) => pt.livello <= livMago).map((pt) => {
        const usi = usiPotere(pt, c, livMago);
        return `<div class="tav-energia"><b>${esc(pt.nome)}</b> <span class="muto">(${esc(pt.tipo)})</span>
          ${usi ? `<span class="pf-pallini">${pallini(usi, n(d.mago.usati[pt.nome]), `data-azione="pf1-uso-scuola" data-id="${id}" data-nome="${esc(pt.nome)}"`)}</span> <small class="muto">${pt.uso === 'round' ? 'round' : 'volte'}</small>` : ''}</div>`;
      }).join('') : '';

    return `<div class="briciole no-stampa"><a href="#/personaggio/${id}">← Scheda completa</a></div>
      <div class="tavolo" data-pf1-scheda="${id}">
        ${opzStampa?.frontespizio && window.Grafica?.frontespizio ? window.Grafica.frontespizio({ nome: p.nome, sotto, ritratto: p.immagine && ctx.ritratto ? ctx.ritratto(p) : '', tema: 'pf1' }) : ''}
        <header class="tav-testa">
          <div class="tav-titolo">${p.immagine && ctx.ritratto ? `<span class="ritratto ritratto-tavolo">${ctx.ritratto(p)}</span>` : ''}
            <div><h1>${esc(p.nome)}</h1><div class="muto">${sotto}</div></div></div>
          <div class="no-stampa tav-azioni">
            <button data-azione="pf1-riposo" data-id="${id}">🌙 Riposo</button>
            <button data-azione="pf1-stampa" data-id="${id}">🖨 Stampa</button>
            <button data-azione="pf1-pdf" data-id="${id}" title="Salva questa scheda come file PDF (con il ritratto)">📄 Esporta PDF</button>
            <button data-azione="pf1-md" data-id="${id}" title="Salva questa scheda come testo Markdown (.md), da aprire con Obsidian, Notion o un editor di testo">📝 Esporta .md</button>
          </div>
        </header>
        ${d.bonus.length ? `<div class="tav-bonus"><span class="muto">Bonus:</span> ${bonus}</div>` : ''}
        <div class="tav-griglia">
          <div class="tav-box tav-pf">
            <div class="pf-etich">Punti ferita</div>
            <div class="tav-grande">${c.pfAtt}<small> / ${c.pfMax || '?'}</small></div>
            ${n(d.pf.temp) ? `<div>Temporanei <b>${n(d.pf.temp)}</b></div>` : ''}${n(d.pf.nonLetali) ? `<div>Non letali <b>${n(d.pf.nonLetali)}</b></div>` : ''}
            <div class="no-stampa tav-pf-azioni"><input type="number" class="mini tav-quanti" min="0" placeholder="0" aria-label="Quantità">
              <button data-azione="pf1-pf" data-id="${id}" data-segno="-1">Danno</button><button data-azione="pf1-pf" data-id="${id}" data-segno="1">Cura</button></div>
          </div>
          <div class="tav-box"><div class="pf-etich">Classe armatura</div><div class="tav-grande">${k('ca')}</div><div class="muto">Contatto ${k('contatto')} · Impreparato ${k('sorpresa')}</div></div>
          <div class="tav-box"><div class="pf-etich">Tiri salvezza</div>${ts}</div>
          <div class="tav-box">
            <div class="tav-riga"><span>Iniziativa</span><b>${k('init')}</b>${dado('init', 'Iniziativa')}</div>
            <div class="tav-riga"><span>BAB</span><b>${k('bab')}</b></div>
            <div class="tav-riga"><span>BMC</span><b>${k('bmc')}</b>${dado('bmc', 'BMC')}</div>
            <div class="tav-riga"><span>DMC</span><b>${k('dmc')}</b></div>
            ${p.campi?.['Velocità'] ? `<div class="tav-riga"><span>Velocità</span><b>${esc(p.campi['Velocità'])}</b></div>` : ''}
          </div>
          <div class="tav-box"><div class="pf-etich">Caratteristiche</div>
            <div class="tav-car">${CARS.map((s) => `<div><span class="muto">${s}</span> <b>${c.punteggio[s]}</b> <small>(${segno(c.m[s])})</small></div>`).join('')}</div>
          </div>
        </div>
        ${armi && siStampa('attacchi') ? `<h2>Attacchi</h2><table class="tav-tabella"><thead><tr><th>Arma</th><th>Colpire</th><th>Danni (critico)</th></tr></thead><tbody>${armi}</tbody></table>` : ''}
        ${c.mitico.grado > 0 ? `<h2>Mitico</h2><div class="pf-riga"><span>Potere mitico</span><span class="pf-pallini">${pallMitici(p, c)}</span><span>Impulso <b>${c.mitico.impeto}</b></span>${dado('impeto', 'Impulso')}</div>` : ''}
        ${incantesimi && siStampa('incantesimi') ? `<h2>Incantesimi</h2>${incantesimi}` : ''}
        ${siStampa('abilita') ? `<h2>Abilità <small class="muto">● di classe · nome in grigio: senza gradi</small></h2>
        <div class="tav-abilita">${abil}</div>` : ''}
        ${scuolaTav && siStampa('poteri') ? `<h2>Scuola arcana</h2>${scuolaTav}` : ''}
        ${energia && siStampa('poteri') ? `<h2>Poteri divini</h2>${energia}` : ''}
        ${fedeTavolo && siStampa('poteri') ? `<h2>Divinità e domini</h2>${fedeTavolo}` : ''}
        ${(talenti || lingueTav || trattiTav) && siStampa('talenti') ? `<h2>Talenti e capacità</h2>${talenti}${trattiTav}${lingueTav}` : ''}
        ${(() => {
          // Resistenze, oggetti indossati per slot ed equipaggiamento portato (utili soprattutto sulla scheda stampata)
          const R = resistenzeDi(d);
          const res = [...ENERGIE.filter(([k2]) => R.energia[k2].immune || R.energia[k2].valore).map(([k2, nome]) => `${nome} ${testoRes(R.energia[k2])}`),
            R.ri.valore ? `RI ${R.ri.valore}` : '', R.fort.valore ? `Fortificazione ${R.fort.valore}%` : ''].filter(Boolean);
          const slot = slotIndossati(d);
          const indossati = SLOT_CORPO.filter(([k2]) => slot[k2].length).map(([k2, nome]) => `<div class="tav-slot"><span>${esc(nome)}</span><b>${esc(slot[k2].join(', '))}</b></div>`).join('');
          const L = window.Luoghi;
          const portati = d.oggetti.filter((o) => (!L || L.porta(o, d)) && o.nome && (!L || L.tipoDi(L.luogo(o, d), d).k !== 'indossato' || !slotAuto(o, d) && !o.slot));
          const mon = ['mp', 'mo', 'ma', 'mr'].filter((x) => n(d.monete[x])).map((x) => `${n(d.monete[x]).toLocaleString('it-IT')} ${x}`).join(' · ');
          return `${res.length && siStampa('resistenze') ? `<h2>Resistenze</h2><div class="tav-cap">${esc(res.join(' · '))}</div>` : ''}
            ${indossati && siStampa('indossati') ? `<h2>Oggetti magici indossati</h2><div class="tav-slot-griglia">${indossati}</div>` : ''}
            ${(portati.length || mon || siStampa('equipaggiamento') && opzStampa) && siStampa('equipaggiamento') ? `<h2>Equipaggiamento</h2>
              ${portati.length ? `<div class="tav-equip">${portati.map((o) => `<span>${esc(o.nome)}${n(o.qta) > 1 ? ` <small>×${n(o.qta)}</small>` : ''}</span>`).join('')}</div>` : ''}
              <div class="tav-cap">${mon ? `<b>Monete:</b> ${mon} · ` : ''}<b>Peso portato:</b> ${k('peso')} · carico ${k('carico')}</div>` : ''}`;
        })()}
        ${libroInStampa ? libroPerStampa(d) : ''}
        <div class="tav-piede solo-stampa">Cronache del Master · ${esc(p.nome)} · ${new Date().toLocaleDateString('it-IT')}</div>
      </div>`;
  }

  // =====================================================================
  // Tiri dalla scheda
  // =====================================================================
  function tira(p, chiave) {
    const r = ctx.regDi(p);
    const c = calcola(p, r);
    const [tipo, arg] = chiave.split(/:(.*)/s);
    const nomeCar = (s) => r.caratteristiche.find((x) => x.sigla === s)?.nome || s;
    const tiro = (bonus, et) => ctx.eseguiTiro('1d20' + fmtMod(bonus), `${p.nome} · ${et}`);
    if (tipo === 'car') return tiro(c.m[arg] + n(c.proveCar), nomeCar(arg) + (n(c.proveCar) ? ' (prova)' : ''));
    if (tipo === 'ts') return tiro(c.ts[arg].tot, TS.find((x) => x[0] === arg)[1]);
    if (tipo === 'tsc') {
      const [k, id] = arg.split('|');
      const x = c.ts[k]?.cond.find((y) => y.id === id);
      if (x) return tiro(x.tot, `${TS.find((y) => y[0] === k)[1]} ${x.testo || '(situazionale)'}`);
    }
    if (tipo === 'init') return tiro(c.init, 'Iniziativa');
    if (tipo === 'bmc') return tiro(c.bmc, 'Manovra (BMC)');
    if (tipo === 'abil') return tiro(c.abil[arg] ?? 0, arg);
    if (tipo === 'conc') { const inc = c.incantatori.find((x) => x.id === arg); return tiro(inc?.conc ?? 0, 'Concentrazione'); }
    if (tipo === 'impeto') return ctx.eseguiTiro(c.mitico.impeto, `${p.nome} · Impulso mitico`);
    if (tipo === 'empatia') { const L = livelloClasse(dati(p), 'Cacciatore') + livelloClasse(dati(p), 'Druido') + livelloClasse(dati(p), 'Ranger'); return tiro(L + c.m.CAR, 'Empatia selvatica'); }
    if (tipo === 'ispirazione') { const iv = investigatoreDi(dati(p)); return iv.L ? ctx.eseguiTiro(iv.dado, `${p.nome} · Ispirazione`) : null; }
    if (tipo === 'nascosto' || tipo === 'nascosto4') { const vg = vigilanteDi(dati(p)); return vg.nascosto ? ctx.eseguiTiro(`${vg.nascosto}d${tipo === 'nascosto' ? 8 : 4}`, `${p.nome} · Attacco nascosto${tipo === 'nascosto4' ? ' (ridotto)' : ''}`) : null; }
    if (tipo === 'studiato') { const iv = investigatoreDi(dati(p)); return iv.colpo ? ctx.eseguiTiro(`${iv.colpo}d6`, `${p.nome} · Colpo studiato (precisione)`) : null; }
    if (tipo === 'forma') { // attacchi della forma maggiore del Morfico
      const [i, cosa] = arg.split('|');
      const x = attacchiForma(dati(p), c)[Number(i)];
      return x ? (cosa === 'colpo' ? tiro(x.colpo, x.nome) : ctx.eseguiTiro(x.danni, `${p.nome} · danni ${x.nome}`)) : null;
    }
    if (tipo === 'formad') { // attacchi della Forma Selvatica del druido
      const [i, cosa] = arg.split('|');
      const x = attacchiDruido(dati(p), c)[Number(i)];
      return x ? (cosa === 'colpo' ? tiro(x.colpo, x.nome) : ctx.eseguiTiro(x.danni, `${p.nome} · danni ${x.nome}`)) : null;
    }
    if (tipo === 'furtivo') { const dd = attaccoFurtivoDadi(dati(p)); return dd ? ctx.eseguiTiro(`${dd}d6`, `${p.nome} · Attacco furtivo`) : null; }
    if (tipo === 'bomba') {
      // "bomba:colpo" / "bomba:danni" (tipo scelto nel pannello) oppure "bomba:colpo:Bomba Acida" (borsello delle bombe)
      const [cosa, quale] = arg.split(/:(.*)/s);
      const b = bombaDi(dati(p), c, quale === undefined ? undefined : quale);
      const nome = b.tipo || 'Bomba';
      if (cosa === 'colpo') return tiro(b.colpo, `${nome} (contatto a distanza)`);
      return ctx.eseguiTiro(b.danni, `${p.nome} · danni ${nome} (${b.energia}; spargimento ${b.spargimento}, Riflessi CD ${b.cd})`);
    }
    const arma = c.armi.find((a) => a.id === arg);
    const nomeArma = dati(p).armi.find((a) => a.id === arg)?.nome || 'arma';
    if (tipo === 'colpo' && arma) return tiro(arma.colpo, `${nomeArma} (critico ${arma.critico})`);
    if (tipo === 'danni' && arma) return ctx.eseguiTiro(arma.danni, `${p.nome} · danni ${nomeArma}`);
    return null;
  }

  // =====================================================================
  // Azioni e moduli
  // =====================================================================
  const NUOVI = {
    classi: () => nuovaClasse('', 1),
    armi: () => ({ id: uid(), nome: '', tipo: 'mischia', accurata: false, bonus: '', danni: '1d8', carDanni: 'FOR', bonusDanni: '', critico: '20/×2', peso: '' }),
    armature: () => ({ id: uid(), nome: '', tipo: 'armatura', bonus: '', desMax: '', penalita: '', fallimento: '', peso: '', indossata: true }),
    oggetti: () => ({ id: uid(), nome: '', qta: 1, peso: '', note: '', dove: 'zaino' }),
    tsCond: () => ({ id: uid(), testo: '', valore: 2, tipo: 'senza tipo', ts: 'tutti' }),
    incantatori: (p) => {
      const cl = dati(p).classi.find((x) => CLASSI[nomeClasse(x.nome)]?.inc);
      const [car, tipo] = cl ? CLASSI[nomeClasse(cl.nome)].inc : ['INT', 'preparati'];
      const k = cl ? nomeClasse(cl.nome) : '';
      return { id: uid(), classe: k, car, tipo, livello: cl ? n(cl.livello) : 1, auto: !!TABELLE.classi[k], slot: { 0: { base: '' }, 1: { base: '' } }, incantesimi: [] };
    },
  };

  const azioni = {
    'pf1-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const lista = el.dataset.lista;
      const nuovo = NUOVI[lista](p);
      if (el.dataset.dove) nuovo.dove = el.dataset.dove; // "+" di un luogo dell'equipaggiamento
      dati(p)[lista].push(nuovo);
      ctx.salva();
      ctx.render();
    },
    'pf1-classe-liv'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const cl = d.classi.find((x) => x.id === el.dataset.cl);
      if (!cl) return;
      if (GIOCATORE) { ctx.toast('Nella scheda del giocatore i livelli si prendono uno alla volta con «⬆ Sali di livello»', 'errore'); return; }
      const nuovo = n(cl.livello) + Number(el.dataset.d);
      if (nuovo < 1) { azioni['pf1-classe-togli'](el); return; }
      if (nuovo > 20) return;
      // Togliendo un livello si toglie anche la sua voce nel registro (se era l'ultima di quella classe)
      if (Number(el.dataset.d) < 0) {
        const i = d.avanzamento.map((r, j) => [r, j]).reverse().find(([r]) => r.tipo === 'livello' && nomeClasse(r.classe) === nomeClasse(cl.nome) && r.livClasse === n(cl.livello))?.[1];
        if (i !== undefined) d.avanzamento.splice(i, 1);
      }
      cl.livello = nuovo;
      ctx.salva();
      ctx.render();
      ctx.toast(`<b>${esc(cl.nome || 'Classe')}</b> ora di livello ${nuovo}`);
    },
    'pf1-arte-tipi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      d.sottoAbil = d.sottoAbil || {};
      const lista = d.sottoAbil.Intrattenere = d.sottoAbil.Intrattenere || [];
      for (const t of ['Canto', 'Oratoria', d.razza.strumento].filter(Boolean)) if (!lista.some((x) => norm(x) === norm(t))) lista.push(t);
      ctx.salva();
      ctx.render();
    },
    'pf1-classe-elenco'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const cl = p && dati(p).classi.find((x) => x.id === el.dataset.cl);
      if (!cl) return;
      cl.nome = '';
      ctx.salva();
      ctx.render();
    },
    'pf1-classe-ripristina'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const cl = d.classi.find((x) => x.id === el.dataset.cl);
      const k = cl && nomeClasse(cl.nome);
      if (!k) return;
      const g = progressione(k);
      for (const x of CAMPI_PROGRESSIONE) cl[x] = g[x];
      ctx.salva();
      ctx.render();
      ctx.toast(`↺ ${esc(k)}: dado vita, BAB e tiri salvezza come da classe`);
    },
    'pf1-classe-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const i = d.classi.findIndex((x) => x.id === el.dataset.cl);
      if (i < 0) return;
      const cl = d.classi[i];
      if (!confirm(`Togliere la classe ${cl.nome || 'senza nome'} (livello ${n(cl.livello)})? Gli incantesimi, i talenti e le caratteristiche già scelti restano sulla scheda.`)) return;
      d.classi.splice(i, 1);
      ctx.salva();
      ctx.render();
      ctx.toast(`🗑 Classe <b>${esc(cl.nome || 'senza nome')}</b> tolta`);
    },
    'pf1-rimuovi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (el.dataset.conferma && !confirm('Rimuovere questa classe da incantatore con tutti i suoi incantesimi?')) return;
      // la lista può essere annidata, es. "incantatori#id|incantesimi": trova() restituisce l'array stesso
      const t = trova(dati(p), el.dataset.lista + '|x');
      const arr = t?.[0];
      if (!Array.isArray(arr)) return;
      const i = arr.findIndex((x) => x.id === el.dataset.elem);
      // Un oggetto magico tolto si porta via il bonus che aveva creato
      const legato = i >= 0 ? arr[i].bonusId : null;
      // Incantesimi Aggiuntivi tolto: se ne vanno anche gli incantesimi conosciuti che aveva aggiunto
      if (i >= 0 && el.dataset.lista === 'capacita' && arr[i].incAggiuntivi) {
        for (const inc of dati(p).incantatori) inc.incantesimi = (inc.incantesimi || []).filter((s) => s.talentoId !== arr[i].id);
      }
      if (i >= 0) arr.splice(i, 1);
      if (legato && (el.dataset.lista === 'oggetti' || el.dataset.lista === 'compagni')) dati(p).bonus = dati(p).bonus.filter((b) => b.id !== legato);
      ctx.salva();
      ctx.render();
    },
    'pf1-tira'(el) { const p = ctx.personaggio(el.dataset.id); if (p) tira(p, el.dataset.tiro); },
    'pf1-categoria'(el) {
      catScheda = CATEGORIE_SCHEDA.some(([k2]) => k2 === el.dataset.k) ? el.dataset.k : 'tutto';
      scrivi('pf1-categoria', catScheda);
      ctx.render();
    },
    'pf1-modo'(el) {
      modoScheda = el.dataset.k === 'tavolo' ? 'tavolo' : 'costruzione';
      scrivi('pf1-modo', modoScheda);
      ctx.render();
    },
    // Promemoria: porta alla sezione (cambiando linguetta e modalità se serve) e la apre
    'pf1-vai'(el) {
      const k2 = el.dataset.sez;
      const cat = CAT_SEZ[k2] || 'classe';
      if (catScheda !== 'tutto' && catScheda !== cat) { catScheda = cat; scrivi('pf1-categoria', cat); }
      if (modoScheda === 'tavolo' && SEZ_COSTRUZIONE.has(k2)) { modoScheda = 'costruzione'; scrivi('pf1-modo', modoScheda); }
      chiuse.delete(k2);
      ctx.render();
      setTimeout(() => {
        const sz = document.querySelector(`.pf-sez[data-sez="${k2}"]`);
        if (!sz) return;
        sz.open = true;
        sz.scrollIntoView({ block: 'start', behavior: 'smooth' });
        sz.classList.remove('pf-lampeggia'); void sz.offsetWidth; sz.classList.add('pf-lampeggia');
      }, 30);
    },
    // Cruscotto: danno o cura dei PF (il numero nel campo accanto, 1 se vuoto), come nella vista da tavolo
    'pf1-cr-fissa'(el) {
      const libero = !crLibero();
      scrivi('pf1-cruscotto', libero ? 'libero' : 'fisso');
      el.closest('.pf-cruscotto')?.classList.toggle('pf-cr-libero', libero);
      el.textContent = crTasto(libero).testo;
      el.title = crTasto(libero).titolo;
    },
    'pf1-pf-cr'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const q = Math.max(1, Math.floor(n(el.closest('.pf-cr-pfmod')?.querySelector('.pf-cr-quanti')?.value) || 1));
      modificaPf(p, (Number(el.dataset.segno) < 0 ? -1 : 1) * q);
      ctx.salva();
      ctx.render();
    },
    'pf1-slot'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      const L = el.dataset.livello;
      inc.slot[L] = inc.slot[L] || { base: '' };
      const i = Number(el.dataset.indice);
      inc.slot[L].usati = n(inc.slot[L].usati) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-mitico'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const i = Number(el.dataset.indice);
      d.mitico.usati = n(d.mitico.usati) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-lancia'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const inc = d.incantatori.find((x) => x.id === el.dataset.inc);
      const sp = inc.incantesimi.find((x) => x.id === el.dataset.incSp);
      const L = n(sp.livello);
      const ci = calcola(p, ctx.regDi(p)).incantatori.find((x) => x.id === inc.id);
      const cd = ci.livelli[L]?.cd ?? '';
      const nome = esc(sp.nome || 'Incantesimo');
      // Durata in round (dal catalogo delle durate): dal vivo l'effetto arriva nel tracker del master
      const effetto = effettoInRound(sp.nome, ci.cl);
      const el2 = effettoLancio(sp.nome, ci.cl);
      const durTxt = el2.round ? (el2.inRound ? `${el2.round} round` : `${el2.valore} ${el2.unita}`) : '';
      const dur = durTxt ? ` · ⏱ ${durTxt}` : '';
      const tot = ci.livelli[L]?.tot || 0;
      if (L > 0 && inc.tipo === 'spontanei' && n(inc.slot[L]?.usati) >= tot) { ctx.toast(`Nessuno slot di ${L}° livello rimasto`, 'errore'); return; }
      if (L > 0 && inc.tipo !== 'spontanei' && n(sp.lanciati) >= n(sp.preparati)) { ctx.toast(`<b>${nome}</b>: nessuna copia preparata rimasta`, 'errore'); return; }
      // Scheda collegata a uno scontro dal vivo: prima si scelgono i bersagli (sé stessi e/o altri combattenti)
      const raggio = el2.raggio || '';
      const personale = /^personale/i.test(raggio);
      const possibili = ctx.bersagliDalVivo ? ctx.bersagliDalVivo() : null;
      if (possibili && !el.dataset.conferma && !personale) { window.Lancio.apri(ctx, p, { nome: sp.nome, azione: 'pf1-lancia', dataset: el.dataset, possibili, raggio, durataTesto: durTxt, io: true }); return; }
      const bersagli = possibili ? (personale ? ['io'] : String(el.dataset.bersagli || '').split(',').filter(Boolean).slice(0, 20)) : null;
      const lancio = possibili ? { nome: el2.nome || String(sp.nome || 'Incantesimo').slice(0, 80), bersagli, raggio, durata: el2.durata || '', ...(el2.round ? { round: el2.round, inRound: el2.inRound } : {}), ...(el2.sconosciuto ? { sconosciuto: true } : {}) } : null;
      const su = possibili && bersagli.length ? ` su ${esc(bersagli.map((b) => (b === 'io' ? 'sé' : possibili.find((x) => x.id === b)?.nome || '?')).join(', '))}` : '';
      const extra = { effetto, lancio };
      if (L === 0) { ctx.toast(`✨ <b>${nome}</b> lanciato${su} (a volontà) · CD ${cd}${dur}`, '', extra); return; }
      if (inc.tipo === 'spontanei') {
        inc.slot[L] = inc.slot[L] || { base: '' };
        inc.slot[L].usati = n(inc.slot[L].usati) + 1;
        ctx.toast(`✨ <b>${nome}</b> lanciato${su} · CD ${cd} · slot di ${L}° rimasti: ${tot - inc.slot[L].usati}${dur}`, '', extra);
      } else {
        sp.lanciati = n(sp.lanciati) + 1;
        ctx.toast(`✨ <b>${nome}</b> lanciato${su} · CD ${cd} · copie rimaste: ${n(sp.preparati) - sp.lanciati}${dur}`, '', extra);
      }
      ctx.salva();
      ctx.render();
    },
    'pf1-riposo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      if (d.barbaro?.ira) cambiaIra(p, false); // l'ira finisce prima di riposare
      if (d.morfico && (d.morfico.minori?.length || d.morfico.forma)) cambiaConPf(p, () => { d.morfico.minori = []; d.morfico.forma = ''; });
      const c = calcola(p, ctx.regDi(p));
      let testoPf = '';
      if (c.pfMax > 0 && d.pf.attuali !== '' && d.pf.attuali != null) {
        const prima = n(d.pf.attuali);
        // Recupero (mitico, dalla 3° categoria): dopo 8 ore di riposo i PF tornano al massimo
        d.pf.attuali = c.mitico.grado >= 3 ? c.pfMax : Math.min(c.pfMax, prima + Math.max(1, c.liv));
        testoPf = `PF ${prima} → ${d.pf.attuali}, `;
      }
      d.pf.nonLetali = '';
      for (const inc of d.incantatori) {
        for (const L of Object.keys(inc.slot || {})) inc.slot[L].usati = 0;
        for (const s of inc.incantesimi || []) s.lanciati = 0;
      }
      d.mitico.usati = 0;
      d.energia.usati = {};
      d.fede.usiBenedizioni = 0;
      if (d.inquisitore) { d.inquisitore.usati = 0; d.inquisitore.attivo = false; }
      d.mago.usati = {};
      d.alchimista.bombeUsate = 0;
      // Arcanista: la Scorta Arcana torna a 3 + ½ livello (i punti avanzati si perdono), Consumare Incantesimi si ricarica
      if (d.arcanista) { d.arcanista.punti = null; d.arcanista.consumati = 0; }
      if (d.paladino) { d.paladino.punireUsati = 0; d.paladino.legameUsati = 0; }
      if (d.investigatore) { d.investigatore.ispUsati = 0; d.investigatore.studio = false; }
      if (d.sacerdote) Object.assign(d.sacerdote, { armaAttiva: false, armaRound: 0, armaturaAttiva: false, armaturaMinuti: 0, aspetto: false }); // round e minuti consacrati
      if (d.cacciatore) { d.cacciatore.minuti = 0; d.cacciatore.attivo = false; } // minuti di Animale Focalizzato // la riserva di ispirazione si riempie ogni giorno
      if (d.attaccabrighe) { d.attaccabrighe.flessUsati = 0; d.attaccabrighe.koUsati = 0; }
      if (d.barbaro) d.barbaro.iraUsati = 0;
      if (d.bardo) Object.assign(d.bardo, { roundUsati: 0, sapereUsati: 0, coraggio: false });
      if (d.monaco) Object.assign(d.monaco, { kiUsati: 0, stordenteUsati: 0, palmoUsato: 0 });
      if (d.druido?.forma || d.scaldo?.ira) cambiaConPf(p, () => { if (d.druido) d.druido.forma = ''; if (d.scaldo) d.scaldo.ira = false; });
      if (d.druido) d.druido.formaUsati = 0;
      if (d.scaldo) Object.assign(d.scaldo, { roundUsati: 0, intendimentoUsati: 0, sapereUsati: 0 });
      if (d.sciamano) { for (const k of Object.keys(d.sciamano)) if (/^(u|mag)_/.test(k)) delete d.sciamano[k]; Object.assign(d.sciamano, { battaglia: false, barriera: false }); }
      if (d.cavaliere) Object.assign(d.cavaliere, { sfida: false, condizione: false, sfidaUsati: 0, tatticoUsati: 0, fermezzaUsati: 0, onorevoleUsati: 0 });
      if (d.ninja) d.ninja.kiUsati = 0;
      if (d.predatore) Object.assign(d.predatore, { studiato: false, preda: false, avanzataUsati: 0 });
      if (d.antipaladino) Object.assign(d.antipaladino, { punire: false, punireUsati: 0, donoUsati: 0 });
      if (d.magus) Object.assign(d.magus, { riservaUsati: 0, arma: '', combattimento: false });
      if (d.morfico) Object.assign(d.morfico, { minutiUsati: 0, oreUsate: 0, furia: false });
      if (d.pistolero) d.pistolero.grinta = null; // la grinta torna a SAG (minimo 1)
      if (d.intrepido) { d.intrepido.eleganza = null; d.intrepido.vitaUsati = 0; } // l'eleganza torna a CAR (minimo 1)
      if (d.convocatore) { d.convocatore.evocaUsati = 0; d.convocatore.richiamoUsati = 0; }
      if (d.aroden) d.aroden = { sguardo: 0, onniscienza: 0, condottiero: 0, aura: 0 };
      if (d.chimico) { d.chimico.mutareUsati = 0; d.chimico.soffioUsato = false; }
      if (d.mistificatore) d.mistificatore = { estemporanei: 0, mistificati: 0, invisibile: 0 };
      if (d.stregone) d.stregone.usati = {};
      if (d.iracondo) d.iracondo.usati = {};
      ctx.salva();
      ctx.render();
      ctx.toast(`🌙 Riposo: ${testoPf}slot di incantesimo, poteri divini e potere mitico recuperati`);
    },
    // ---- Cavaliere Benedetto di Aroden ----
    'pf1-aroden-uso'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      arodenDi(d);
      const k = el.dataset.chiave;
      const i = Number(el.dataset.indice);
      d.aroden[k] = i < n(d.aroden[k]) ? i : i + 1; // clic sull'ultimo pieno = lo libera
      ctx.salva();
      ctx.render();
    },
    // ---- Convocatore ----
    'pf1-evoca-usi'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const cv = d.convocatore = d.convocatore || {};
      const i = Number(el.dataset.indice);
      cv.evocaUsati = n(cv.evocaUsati) > i ? i : i + 1;
      ctx.salva(); ctx.render();
    },
    'pf1-richiamo-usi'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const cv = d.convocatore = d.convocatore || {};
      const i = Number(el.dataset.indice);
      cv.richiamoUsati = n(cv.richiamoUsati) > i ? i : i + 1;
      ctx.salva(); ctx.render();
    },
    // ---- Intrepido ----
    'pf1-eleganza'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const it = intrepidoDi(d, calcola(p, ctx.regDi(p)).m);
      d.intrepido.eleganza = Math.max(0, Math.min(it.max, it.eleganza + Number(el.dataset.d)));
      ctx.salva();
      ctx.render();
    },
    'pf1-vita-affascinante'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const it = d.intrepido = d.intrepido || { eleganza: null, vitaUsati: 0 };
      const i = Number(el.dataset.indice);
      it.vitaUsati = n(it.vitaUsati) > i ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    // ---- Pistolero ----
    'pf1-grinta'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const pi = pistoleroDi(d, calcola(p, ctx.regDi(p)).m);
      // La grinta di solito non supera il massimo; il riposo la riporta al massimo
      d.pistolero.grinta = Math.max(0, Math.min(pi.max, pi.grinta + Number(el.dataset.d)));
      ctx.salva();
      ctx.render();
    },
    // ---- Paladino ----
    'pf1-punire'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.paladino.punireUsati = i < n(d.paladino.punireUsati) ? i : i + 1; // clic sull'ultimo pieno = lo libera
      ctx.salva();
      ctx.render();
    },
    'pf1-legame-uso'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.paladino.legameUsati = i < n(d.paladino.legameUsati) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    // ---- Sacerdote Guerriero ----
    'pf1-sg-round'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.sacerdote.armaRound = i < n(d.sacerdote.armaRound) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-sg-minuti'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.sacerdote.armaturaMinuti = i < n(d.sacerdote.armaturaMinuti) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-sg-arma'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const sg = sacerdoteDi(d);
      if (!d.sacerdote.armaAttiva) {
        if (!d.armi.some((a) => a.id === d.sacerdote.arma && sg.consacrata(a))) { ctx.toast('Scegli prima l\u2019arma consacrata da potenziare', 'errore'); return; }
        if (n(d.sacerdote.armaRound) >= sg.roundMax) { ctx.toast('Round di Arma Consacrata finiti per oggi', 'errore'); return; }
        d.sacerdote.armaRound = n(d.sacerdote.armaRound) + 1; // il round in cui si attiva
      }
      d.sacerdote.armaAttiva = !d.sacerdote.armaAttiva;
      ctx.salva();
      ctx.render();
    },
    'pf1-sg-armatura'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const sg = sacerdoteDi(d);
      if (!d.sacerdote.armaturaAttiva) {
        if (n(d.sacerdote.armaturaMinuti) >= sg.minutiMax) { ctx.toast('Minuti di Armatura Consacrata finiti per oggi', 'errore'); return; }
        d.sacerdote.armaturaMinuti = n(d.sacerdote.armaturaMinuti) + 1; // si usa a incrementi di 1 minuto
      }
      d.sacerdote.armaturaAttiva = !d.sacerdote.armaturaAttiva;
      ctx.salva();
      ctx.render();
    },
    // ---- Cacciatore ----
    'pf1-cac-minuti'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.cacciatore.minuti = i < n(d.cacciatore.minuti) ? i : i + 1; // clic sull'ultimo pieno = lo libera
      ctx.salva();
      ctx.render();
    },
    'pf1-cac-attivo'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const ca = cacciatoreDi(d);
      if (!d.cacciatore.attivo && !ca.ferino && n(d.cacciatore.minuti) >= ca.minutiMax) { ctx.toast('Minuti di Animale Focalizzato finiti per oggi', 'errore'); return; }
      d.cacciatore.attivo = !d.cacciatore.attivo;
      // Ogni attivazione consuma almeno un minuto (si usa a incrementi di 1 minuto)
      if (d.cacciatore.attivo && !ca.ferino) d.cacciatore.minuti = Math.min(ca.minutiMax, n(d.cacciatore.minuti) + 1);
      ctx.salva();
      ctx.render();
    },
    // ---- Investigatore ----
    'pf1-att-senzarmi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const v = EQUIP.armi.find((x) => /^colpo senz.?armi$/.test(norm(x[0])));
      if (!v) return;
      const { gittata, ...valori } = daTabellaArma(v, d.taglia);
      d.armi.push({ ...NUOVI.armi(), ...valori, base: v[0] });
      ctx.salva();
      ctx.render();
    },
    // ---- Barbaro, Bardo, Monaco ----
    'pf1-conta'(el) { // round di ira o di esibizione, ki, pugni stordenti
      const d = dati(ctx.personaggio(el.dataset.id));
      const [o, k] = trova(d, el.dataset.chiave);
      o[k] = Math.min(n(el.dataset.max), Math.max(0, n(o[k]) + n(el.dataset.d)));
      ctx.salva();
      ctx.render();
    },
    'pf1-ira'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p, ctx.regDi(p));
      const b = barbaroDi(d, c.cosSenzaIra);
      if (!b.bb.ira && n(b.bb.iraUsati) >= b.round) { ctx.toast('Round di ira finiti per oggi', 'errore'); return; }
      cambiaIra(p, !b.bb.ira);
      ctx.salva();
      ctx.render();
      ctx.toast(d.barbaro.ira ? '🔥 In ira: bonus e PF già nella scheda' : `Ira terminata${b.infaticabile ? '' : ': affaticato per il doppio dei round passati in ira'}`);
    },
    'pf1-ira-potere'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const nome = document.getElementById(`pf1-ira-potere-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima un potere d’ira', 'errore'); return; }
      barbaroDi(dati(p)).bb.poteri.push(nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-ira-potere-togli'(el) {
      barbaroDi(dati(ctx.personaggio(el.dataset.id))).bb.poteri.splice(Number(el.dataset.indice), 1);
      ctx.salva();
      ctx.render();
    },
    'pf1-info-ira'(el, e) {
      e?.stopPropagation?.();
      const v = potereIra(el.dataset.nome);
      if (!v) return;
      apriInfo(`Potere d'ira: ${v.nome}`, `<div class="info-fatti">${fatto('Livello', v.liv ? `${v.liv}°` : '')}${fatto('Richiede', v.req.join(', '))}${fatto('Fonte', v.fonte)}</div>`, "Barbaro/Poteri_d'Ira", v.ancora ? estraiSezione(v.ancora) : undefined);
    },
    'pf1-bardo-conoscenze'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const b = bardoDi(d);
      const via = Math.min(b.aMano, b.conoscenze);
      for (const k of CONOSCENZE) d.abil[k].varie = n(d.abil[k].varie) - via || '';
      b.bd.conoscenzeAuto = true;
      ctx.salva();
      ctx.render();
      ctx.toast(`Conoscenze Bardiche automatiche: tolto +${via} dalla colonna «varie»`);
    },
    'pf1-bardo-sapere'(el) {
      const bd = bardoDi(dati(ctx.personaggio(el.dataset.id))).bd;
      const i = Number(el.dataset.indice);
      bd.sapereUsati = i < n(bd.sapereUsati) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-monaco-palmo'(el) {
      const mo = monacoDi(dati(ctx.personaggio(el.dataset.id))).mo;
      mo.palmoUsato = mo.palmoUsato ? 0 : 1;
      ctx.salva();
      ctx.render();
    },
    // ---- Classi da combattimento: Cavaliere, Samurai, Ninja, Predatore, Antipaladino, Magus, Morfico ----
    'pf1-scelta'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const k = el.dataset.k;
      const nome = document.getElementById(`pf1-scelta-${k}-${p.id}`)?.value;
      if (!nome) { ctx.toast(`Scegli prima ${SCELTE[k].cosa}`, 'errore'); return; }
      const quale = String(document.getElementById(`pf1-scelta-quale-${k}-${p.id}`)?.value || '').trim();
      if (SCELTA_SCRITTA.has(nome) && !quale) { ctx.toast(`Scrivi la scelta di «${esc(nome)}» nel campo accanto`, 'errore'); return; }
      scelteDi(dati(p), k).push(quale ? `${nome}: ${quale}` : nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-scelta-togli'(el) {
      scelteDi(dati(ctx.personaggio(el.dataset.id)), el.dataset.k).splice(Number(el.dataset.indice), 1);
      ctx.salva();
      ctx.render();
    },
    'pf1-sfida'(el) {
      const { cv, sfide } = cavaliereDi(dati(ctx.personaggio(el.dataset.id)));
      if (!cv.sfida && n(cv.sfidaUsati) >= sfide) { ctx.toast('Sfide finite per oggi', 'errore'); return; }
      if (!cv.sfida) cv.sfidaUsati = n(cv.sfidaUsati) + 1;
      cv.sfida = !cv.sfida;
      cv.condizione = false;
      ctx.salva();
      ctx.render();
    },
    'pf1-punire-bene'(el) {
      const { ap, punire } = antipaladinoDi(dati(ctx.personaggio(el.dataset.id)));
      if (!ap.punire && n(ap.punireUsati) >= punire) { ctx.toast('Punire il Bene: usi finiti per oggi', 'errore'); return; }
      if (!ap.punire) ap.punireUsati = n(ap.punireUsati) + 1;
      ap.punire = !ap.punire;
      ctx.salva();
      ctx.render();
    },
    'pf1-morfico-minore'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = morficoDi(dati(p));
      const nome = el.dataset.nome;
      if (a.vietata) { ctx.toast('Con un’armatura di metallo non può usare gli aspetti', 'errore'); return; }
      if (!a.minori.includes(nome) && !a.minori.length && a.L < 20 && n(a.mo.minutiUsati) >= a.minuti) { ctx.toast('Minuti delle forme minori finiti per oggi', 'errore'); return; }
      cambiaConPf(p, () => { a.mo.minori = a.minori.includes(nome) ? a.minori.filter((x) => x !== nome) : [...a.minori, nome].slice(-a.nMinori); });
      ctx.salva();
      ctx.render();
    },
    'pf1-morfico-forma'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = morficoDi(dati(p), calcola(p, ctx.regDi(p)).m);
      const via = a.forma?.nome === el.dataset.nome;
      if (a.vietata) { ctx.toast('Con un’armatura di metallo non può trasformarsi', 'errore'); return; }
      if (!via && a.L < 20 && n(a.mo.oreUsate) >= a.ore) { ctx.toast('Ore di forma selvatica finite per oggi', 'errore'); return; }
      cambiaConPf(p, () => { a.mo.forma = via ? '' : el.dataset.nome; });
      ctx.salva();
      ctx.render();
    },
    'pf1-druido-forma'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = druidoDi(dati(p));
      const nome = document.getElementById(`pf1-druido-forma-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima una forma', 'errore'); return; }
      if (n(a.dr.formaUsati) >= a.usi) { ctx.toast('Forma Selvatica: usi finiti per oggi', 'errore'); return; }
      cambiaConPf(p, () => { a.dr.forma = nome; });
      if (a.usi !== Infinity) a.dr.formaUsati = n(a.dr.formaUsati) + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-druido-torna'(el) {
      cambiaConPf(ctx.personaggio(el.dataset.id), (d) => { d.druido.forma = ''; });
      ctx.salva();
      ctx.render();
    },
    'pf1-scaldo-ira'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const a = scaldoDi(dati(p), calcola(p, ctx.regDi(p)).m);
      if (!a.sc.ira && n(a.sc.roundUsati) >= a.round) { ctx.toast('Round di canto furioso finiti per oggi', 'errore'); return; }
      if (!a.sc.ira) a.sc.roundUsati = n(a.sc.roundUsati) + 1;
      cambiaConPf(p, () => { a.sc.ira = !a.sc.ira; });
      ctx.salva();
      ctx.render();
    },
    'pf1-sciamano-magia'(el) {
      const { sm } = sciamanoDi(dati(ctx.personaggio(el.dataset.id)));
      const k = `mag_${el.dataset.l}`;
      sm[k] = sm[k] ? 0 : 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-info-scelta'(el, e) { // fatture e spiriti dello sciamano: il testo dal wiki
      e?.stopPropagation?.();
      const nome = el.dataset.nome;
      if (el.dataset.k === 'spirito') { apriInfo(`Spirito: ${nome}`, '', 'Sciamano/Spiriti', estraiSezione(nome, /^H[12]$/)); return; }
      const v = NATURA.FATTURE.find((x) => x.nome === nome);
      if (!v) return;
      const cerca = norm({ 'Beneficio della Saggezza': 'Benificio della Saggezza', 'Risucchio Cerebrale': 'Risucchio Celebrale' }[nome] || nome);
      apriInfo(`Fattura: ${nome}`, `<div class="info-fatti">${fatto('Spirito', v.spiriti ? v.spiriti.join(', ') : '')}</div>`, v.spiriti ? 'Sciamano/Spiriti' : 'Sciamano',
        (doc) => blocchiTesto(doc).find((x) => norm(x).startsWith(cerca) && /^[^:]{0,60}:/.test(x)) || '');
    },
    'pf1-morfico-artigli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.armi.push({ ...NUOVI.armi(), nome: 'Artigli del Morfico', danni: morficoDi(d).dado });
      ctx.salva();
      ctx.render();
    },
    'pf1-att-fless'(el) {
      const ab = dati(ctx.personaggio(el.dataset.id)).attaccabrighe;
      const i = Number(el.dataset.indice);
      ab.flessUsati = i < n(ab.flessUsati) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-att-ko'(el) {
      const ab = dati(ctx.personaggio(el.dataset.id)).attaccabrighe;
      const i = Number(el.dataset.indice);
      ab.koUsati = i < n(ab.koUsati) ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-inv-isp'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.investigatore.ispUsati = i < n(d.investigatore.ispUsati) ? i : i + 1; // clic sull'ultimo pieno = lo libera
      ctx.salva();
      ctx.render();
    },
    'pf1-inv-studio'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      d.investigatore.studio = !d.investigatore.studio;
      ctx.salva();
      ctx.render();
      const iv = investigatoreDi(d, calcola(p, ctx.regDi(p))); // la durata dipende dall'INT
      ctx.toast(d.investigatore.studio ? `🔍 Combattimento studiato: <b>+${iv.studio}</b> per colpire e ai danni in mischia per ${iv.durata} round` : 'Combattimento studiato terminato');
    },
    'pf1-vig-dote'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-vig-dote-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima una dote', 'errore'); return; }
      const quale = String(document.getElementById(`pf1-vig-quale-${p.id}`)?.value || '').trim();
      const v = vigilanteDi(d).v;
      const t = doteVig(nome);
      if (t?.piu || !v.doti.some((x) => doteVig(x)?.nome === nome)) v.doti.push(quale ? `${nome}: ${quale}` : nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-vig-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const v = vigilanteDi(d).v;
      v.doti = v.doti.filter((x) => x !== el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-info-vig'(el, e) {
      e?.stopPropagation?.();
      const t = doteVig(el.dataset.nome);
      if (!t) return;
      apriInfo(`${t.tipo === 'S' ? 'Dote sociale' : 'Dote da vigilante'}: ${t.nome}`, `<div class="info-fatti">${fatto('Livello minimo', t.liv > 1 ? `${t.liv}°` : '')}${fatto('Specializzazione', t.spec === 'vend' ? 'Vendicatore' : t.spec === 'pers' ? 'Persecutore' : '')}${fatto('Richiede', t.req.join(', '))}${fatto('In breve', t.eff)}</div>`,
        t.tipo === 'S' ? 'Vigilante/Doti_Sociali' : 'Vigilante/Doti_da_Vigilante', estraiSezione(t.ancora));
    },
    'pf1-tratto'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-tratto-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima un tratto', 'errore'); return; }
      const quale = String(document.getElementById(`pf1-tratto-quale-${p.id}`)?.value || '').trim();
      const lista = trattiDi(d);
      if (!lista.some((x) => trattoDi(x)?.nome === nome)) lista.push(quale ? `${nome}: ${quale}` : nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-tratto-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.tratti = trattiDi(d).filter((x) => x !== el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-info-tratto'(el, e) {
      e?.stopPropagation?.();
      const t = trattoDi(el.dataset.nome);
      if (!t) return;
      const [pagina, ancora] = t.pagina.split('#');
      apriInfo(`Tratto: ${t.nome}`, `<div class="info-fatti">${fatto('Lista', listaTratto(t))}${fatto(t.categoria === 'Religiosi' ? 'Divinità' : t.categoria === 'Regionali' ? 'Regione' : 'Requisito', t.requisito)}${fatto('Nella scheda', t.effetti.length ? effettoTesto(t) : '')}</div>`,
        pagina, estraiSezione(ancora));
    },
    'pf1-ladro-dote'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-ladro-dote-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima una dote', 'errore'); return; }
      const quale = String(document.getElementById(`pf1-ladro-quale-${p.id}`)?.value || '').trim();
      if (CON_SCELTA.has(nome) && !quale) { ctx.toast(`Scrivi la scelta di «${nome}» nel campo accanto`, 'errore'); return; }
      const doti = dotiLadro(d);
      if (!doti.some((x) => divDote(x)[0] === nome)) doti.push(quale ? `${nome}: ${quale}` : nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-ladro-dote-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.ladro.doti = dotiLadro(d).filter((x) => x !== el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-inv-dote'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-inv-dote-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima una dote', 'errore'); return; }
      const v = DOTI_INVESTIGATORE.find((x) => x[0] === nome);
      const quale = String(document.getElementById(`pf1-inv-quale-${p.id}`)?.value || '').trim();
      if (v?.[4] && !quale) { ctx.toast(`Scrivi quale ${nome === 'Ispirazione non Convenzionale' ? 'abilità' : nome === 'Ispirazione Combattiva Superiore' ? 'arma' : 'scegli'} nel campo accanto`, 'errore'); return; }
      const voce = v?.[4] ? `${nome}: ${quale}` : nome;
      if (!d.investigatore.doti.includes(voce)) d.investigatore.doti.push(voce);
      ctx.salva();
      ctx.render();
    },
    'pf1-inv-dote-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const via = el.dataset.nome;
      // Togliendo Ispirazione Combattiva va via anche la Superiore, che la richiede
      d.investigatore.doti = d.investigatore.doti.filter((x) => x !== via && !(via === 'Ispirazione Combattiva' && x.startsWith('Ispirazione Combattiva Superiore')));
      ctx.salva();
      ctx.render();
    },
    'pf1-indulgenza'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-indulgenza-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima un\'indulgenza', 'errore'); return; }
      if (!d.paladino.indulgenze.includes(nome)) d.paladino.indulgenze.push(nome);
      ctx.salva();
      ctx.render();
      ctx.toast(`🙏 Indulgenza <b>${esc(nome)}</b>: si aggiunge a ogni Imposizione delle Mani che cura`);
    },
    'pf1-indulgenza-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      // Togliendone una, via anche quelle che la richiedono (Esausto, Nauseato, Spaventato)
      const via = new Set([el.dataset.nome, ...INDULGENZE.filter((x) => x[2] === el.dataset.nome).map((x) => x[0])]);
      d.paladino.indulgenze = d.paladino.indulgenze.filter((x) => !via.has(x));
      ctx.salva();
      ctx.render();
    },
    // ---- Eredità della razza (Aasimar) ----
    'pf1-info-eredita'(el) {
      const e = (EREDITA[el.dataset.razza] || []).find((x) => x.nome === el.dataset.nome);
      if (!e) return;
      apriInfo(e.nome, `<div class="info-fatti">${fatto('Discendenza', e.discendenza)}${fatto('Allineamento tipico', e.allineamento)}${fatto('Caratteristiche', Object.entries(e.car).map(([k, v]) => `${NOMI_CAR[k]} ${segno(v)}`).join(', '))}${fatto('Abilità (+2)', e.abil.join(', '))}${fatto('Capacità magica', e.magia)}${fatto('Tratti', e.tratti.join(', '))}</div>`,
        PAGINA_EREDITA[el.dataset.razza] || '', estraiArchetipo(e.nome, 'H3'));
    },
    'pf1-lingua-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const campo = document.getElementById(`lingua-nuova-${p.id}`);
      let nome = (campo?.value || '').trim();
      if (!nome) { ctx.toast('Scrivi o scegli una lingua', 'errore'); return; }
      nome = LINGUE().tutte.find((x) => norm(x) === norm(nome)) || nome.charAt(0).toUpperCase() + nome.slice(1);
      if (!Array.isArray(d.lingue)) d.lingue = [];
      const l = lingueDi(d);
      if (l.iniziali.some((x) => norm(x) === norm(nome)) || d.lingue.some((x) => norm(x) === norm(nome))) { ctx.toast(`${esc(nome)}: la conosce già`); return; }
      d.lingue.push(nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-lingua-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.lingue = (d.lingue || []).filter((x) => x !== el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-tratto-eredita'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const nome = el.dataset.nome;
      if (!d.capacita.some((x) => norm(x.nome) === norm(nome))) d.capacita.push({ id: uid(), nome, tipo: 'Tratto', descrizione: `Tratto dell'eredità ${ereditaDi(d)?.nome || ''}`.trim() });
      ctx.salva();
      ctx.render();
      ctx.toast(`<b>${esc(nome)}</b> aggiunto ai tratti`);
    },
    // ---- Arcanista ----
    'pf1-scorta'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const ar = arcanistaDi(d, calcola(p, ctx.regDi(p)));
      d.arcanista.punti = Math.max(0, Math.min(ar.max, ar.punti + Number(el.dataset.d)));
      ctx.salva();
      ctx.render();
    },
    'pf1-consumare-uso'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.arcanista.consumati = i < n(d.arcanista.consumati) ? i : i + 1; // clic sull'ultimo pieno = lo libera
      ctx.salva();
      ctx.render();
    },
    // Consumare Incantesimi: uno slot libero diventa punti della Scorta Arcana (pari al suo livello)
    'pf1-consuma'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const c = calcola(p, ctx.regDi(p));
      const ar = arcanistaDi(d, c);
      const L = Number(document.getElementById(`pf1-consuma-${p.id}`)?.value);
      const inc = d.incantatori.find((x) => nomeClasse(x.classe) === 'Arcanista');
      const l = inc && c.incantatori.find((x) => x.id === inc.id)?.livelli.find((x) => x.L === L);
      if (!l || l.tot <= l.usati || n(d.arcanista.consumati) >= ar.consumare) { ctx.toast('Nessuno slot libero da consumare, o usi di oggi finiti', 'errore'); return; }
      inc.slot = inc.slot || {};
      inc.slot[L] = inc.slot[L] || { base: '', usati: 0 };
      inc.slot[L].usati = n(inc.slot[L].usati) + 1;
      d.arcanista.consumati = n(d.arcanista.consumati) + 1;
      const prima = ar.punti;
      d.arcanista.punti = Math.min(ar.max, prima + L);
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ Slot di ${L}° livello consumato: Scorta Arcana ${prima} → <b>${d.arcanista.punti}</b>${prima + L > ar.max ? ` (massimo ${ar.max}: ${prima + L - ar.max} punti persi)` : ''}`);
    },
    'pf1-exploit'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`pf1-exploit-${p.id}`)?.value;
      if (!nome) { ctx.toast('Scegli prima un exploit', 'errore'); return; }
      d.arcanista.exploit.push(nome);
      ctx.salva();
      ctx.render();
      const x = exploitDi(nome);
      ctx.toast(`🔮 Exploit <b>${esc(nome)}</b> preso${x?.[5] ? ` · costa ${x[5]} punt${x[5] > 1 ? 'i' : 'o'} di Scorta Arcana` : ''}`);
    },
    'pf1-exploit-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.arcanista.exploit = d.arcanista.exploit.filter((x) => x !== el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-exploit-info'(el) {
      const x = exploitDi(el.dataset.nome || document.getElementById(el.dataset.campo)?.value || '');
      if (!x) { ctx.toast('Scegli prima un exploit', 'errore'); return; }
      apriInfo(x[0], `<div class="info-fatti">${fatto('Tipo', [x[1], x[2] ? 'Exploit Superiore (dall\'11° livello, al posto di un exploit)' : 'Exploit dell\'Arcanista'].filter(Boolean).join(' · '))}${fatto('Richiede', x[4].join(', '))}${fatto('Scorta Arcana', x[5] ? `${x[5]} punt${x[5] > 1 ? 'i' : 'o'}` : '')}</div>`,
        'Arcanista', estraiExploit(x[0]));
    },
    'pf1-pf'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const q = n(el.closest('.tav-pf').querySelector('.tav-quanti').value);
      if (!p || !q) return;
      modificaPf(p, Number(el.dataset.segno) * q);
      ctx.salva();
      ctx.render();
    },
    'pf1-bonus'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const b = dati(p).bonus.find((x) => x.id === el.dataset.bonus);
      if (!b) return;
      b.attivo = !b.attivo;
      ctx.salva();
      ctx.render();
    },
    'pf1-espandi'(el) {
      const id = el.dataset.bonus;
      if (bonusAperti.has(id)) bonusAperti.delete(id); else bonusAperti.add(id);
      ctx.render();
    },
    'pf1-aggiungi-bonus'(el) {
      const p = ctx.personaggio(el.dataset.id);
      let b;
      if (el.dataset.vuoto) {
        b = { id: uid(), nome: 'Nuovo bonus', attivo: false, effetti: [{ id: uid(), ...E('colpire', 1, 'morale') }] };
        bonusAperti.add(b.id);
      } else {
        const nome = document.getElementById('pf1-preset-bonus').value;
        // Favore Divino, Scudo della Fede, Pelle Coriacea: valore del proprio livello da incantatore (se ne ha uno)
        const li = Math.max(0, ...calcola(p, ctx.regDi(p)).incantatori.map((x) => n(x.cl)));
        const scala = li && window.EffettiScontro?.scalaPf1(nome, li);
        const effetti = scala ? window.EffettiScontro.perScheda(scala, 'pf1') : PRESET_BONUS[nome];
        b = { id: uid(), nome: scala ? `${nome} (LI ${li})` : nome, attivo: false, effetti: effetti.map((e) => ({ id: uid(), ...e })) };
      }
      dati(p).bonus.push(b);
      ctx.salva();
      ctx.render();
    },
    'pf1-aggiungi-effetto'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const b = dati(p).bonus.find((x) => x.id === el.dataset.bonus);
      b.effetti = b.effetti || [];
      b.effetti.push({ id: uid(), ...E('colpire', 1, 'morale') });
      ctx.salva();
      ctx.render();
    },
    async 'pf1-stampa'(el) { await stampaConDescrizioni(ctx.personaggio(el.dataset.id), async () => window.print()); },
    async 'pf1-pdf'(el) {
      const p = ctx.personaggio(el.dataset.id);
      try {
        const file = await stampaConDescrizioni(p, () => ctx.pdf(p?.nome || 'scheda'), 'Esporta PDF');
        if (file) ctx.toast(`📄 Scheda salvata in PDF: <b>${esc(file)}</b>`);
      } catch (e) {
        ctx.toast(`PDF non creato: ${esc(e.message)}. In alternativa usa Stampa → "Salva come PDF".`, 'errore');
      }
    },
    async 'pf1-md'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const html = await stampaConDescrizioni(p, async () => vistaTavolo(p, ctx.regDi(p)), TITOLO_MD);
      if (html) await ctx.salvaMd(p, html);
    },
    'pf1-chiudi-info'() { document.getElementById('info-overlay')?.remove(); },
    'pf1-info-razza'(el) {
      const r = RAZZE[el.dataset.nome];
      if (!r) return;
      apriInfo(r.nome, `<div class="info-fatti">
          ${fatto('Caratteristiche', Object.entries(r.car).map(([s, v]) => `${NOMI_CAR[s]} ${segno(v)}`).join(', ') || (r.scelta ? `+${r.scelta} a una caratteristica a scelta` : ''))}
          ${fatto('Taglia', r.taglia)}${fatto('Velocità', String(r.velocita).replace('.', ',') + ' m')}
          ${r.testi ? r.testi.map(([t, x]) => fatto(t, x)).join('') : fatto('Tratti', r.tratti.join(', '))}
        </div>`, r.pagina, estraiRazza);
    },
    'pf1-inq-uso'(el) {
      const q = datiInq(dati(ctx.personaggio(el.dataset.id)));
      const i = Number(el.dataset.indice);
      q.usati = n(q.usati) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-inq-giudizio'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const q = datiInq(d);
      if (q.attivo) { q.attivo = false; ctx.salva(); ctx.render(); ctx.toast('⚖ Giudizio terminato'); return; }
      const L = livelloClasse(d, 'Inquisitore');
      if (n(q.usati) >= giudiziAlGiorno(L)) { ctx.toast('Nessun giudizio rimasto oggi', 'errore'); return; }
      if (!(q.giudizi || []).slice(0, giudiziMax(L)).some((g) => GIUDIZI[g])) { ctx.toast('Scegli prima il giudizio', 'errore'); return; }
      q.usati = n(q.usati) + 1;
      q.attivo = true;
      ctx.salva();
      ctx.render();
      ctx.toast(`⚖ Giudizio: <b>${esc((q.giudizi || []).slice(0, giudiziMax(L)).filter((g) => GIUDIZI[g]).join(', '))}</b>`);
    },
    'pf1-uso-benedizione'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.fede.usiBenedizioni = n(d.fede.usiBenedizioni) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-energia-pallino'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.energia.usati[el.dataset.chiave] = n(d.energia.usati[el.dataset.chiave]) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-energia'(el) { const p = ctx.personaggio(el.dataset.id); if (p) usaEnergia(p, el.dataset.chiave, el.dataset.modo); },
    'pf1-uso-scuola'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const i = Number(el.dataset.indice);
      d.mago.usati[el.dataset.nome] = n(d.mago.usati[el.dataset.nome]) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-info-scuola'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const sc = SCUOLE[d.mago.scuola];
      if (!sc) return;
      const poteri = poteriScuola(d);
      apriInfo(`Scuola: ${sc.nome}${d.mago.sotto ? ' · ' + d.mago.sotto : ''}`, `<div class="info-fatti">
          ${fatto('Poteri', poteri.map((pt) => `${pt.nome} (${pt.tipo}${pt.livello > 1 ? ', dal ' + pt.livello + '°' : ''})`).join(' · '))}
          ${fatto('Scuola opposta', sc.opposto)}
        </div>`, 'Mago/Scuole_Arcane', estraiScuola(sc.nome, d.mago.sotto, sc.elementale));
    },
    'pf1-alternativo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const lista = d.razza.alternativi;
      const i = lista.indexOf(el.dataset.nome);
      if (i >= 0) lista.splice(i, 1); else lista.push(el.dataset.nome);
      // Talento bonus del tratto (es. Resistenza Fisica di Apprendista dello Sciamano): entra tra i talenti e ne esce col tratto
      const alt = razzaDi(d)?.alternativi.find((x) => x.nome === el.dataset.nome);
      if (alt?.talento && alt.talento !== '*') {
        if (i >= 0) d.capacita = d.capacita.filter((x) => x.razza !== alt.nome);
        else if (!haTalento(d, alt.talento)) d.capacita.push({ id: uid(), nome: alt.talento, tipo: 'Talento', descrizione: `Talento bonus del tratto razziale ${alt.nome}.`, razza: alt.nome });
      }
      // La velocità nel campo di testo segue il tratto alternativo (es. Arti Lunghi, Lesto di Piedi)
      const v = velocitaRazza(d);
      if (v) { p.campi = p.campi || {}; p.campi['Velocità'] = metri(v); }
      ctx.salva();
      ctx.render();
    },
    'pf1-info-alternativo'(el) {
      const r = RAZZE[el.dataset.razza];
      const a = r?.alternativi.find((x) => x.nome === el.dataset.nome);
      if (!a) return;
      apriInfo(`${a.nome} (${r.nome})`, `<div class="info-fatti">
          ${fatto('Sostituisce', a.sostituiti.join(', ') || 'vedi descrizione')}
          ${fatto('Bonus', a.bonus.map((b) => `${b.bersaglio.replace(/^abil:/, '')} ${segno(b.valore)}`).join(', '))}
          ${fatto('Talento bonus', a.talento === '*' ? 'a scelta (vedi descrizione)' : a.talento)}
          ${fatto('Velocità', a.velocita ? metri(a.velocita) : '')}
        </div>`, r.pagina, (doc) => {
        // Voce dell'elenco "Tratti Razziali Alternativi" che inizia col nome del tratto
        const voci = [...doc.querySelectorAll('#mw-content-text li, #mw-content-text p')].map((x) => x.textContent.replace(/\s+/g, ' ').trim());
        const chiave = norm(a.nome.replace(/\s*\(.*\)$/, ''));
        return voci.find((t) => norm(t).startsWith(chiave + ':') || norm(t).startsWith(chiave + ' (')) || voci.find((t) => norm(t).startsWith(chiave)) || '';
      });
    },
    'pf1-rivelazione'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const lista = d.oracolo.rivelazioni = d.oracolo.rivelazioni || [];
      const i = lista.indexOf(el.dataset.nome);
      if (i >= 0) lista.splice(i, 1); else lista.push(el.dataset.nome);
      ctx.salva();
      ctx.render();
    },
    // ---- Officina degli oggetti magici ----
    'pf1-off-nuovo'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = NUOVA_CREAZIONE();
      d.creazioni.push(x);
      officinaAperta = x.id;
      ctx.salva();
      ctx.render();
      setTimeout(() => document.querySelector('.off-scheda.aperta input')?.focus(), 50);
    },
    'pf1-off-carica'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = p && dati(p);
      const x = d?.creazioni.find((y) => y.id === el.dataset.off);
      if (!x) return;
      const prima = calcolaCreazione(x, d).cariche;
      if (!prima) return;
      x.cariche = prima - 1;
      sincronizzaCreazione(d, x);
      ctx.salva();
      ctx.render();
      ctx.toast(`🪄 <b>${esc(x.nome || 'Bacchetta')}</b>: ${x.cariche} cariche rimaste${x.cariche ? '' : ' (scarica)'}`);
    },
    'pf1-evo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).compagni.find((y) => y.id === el.dataset.comp);
      const nome = document.getElementById(`pf1-evo-${el.dataset.comp}`)?.value;
      if (!x || !nome) { ctx.toast('Scegli prima un\'evoluzione', 'errore'); return; }
      evoluzioniDi(x).push({ id: uid(), nome, scelta: '', extra: '' });
      ctx.salva();
      ctx.render();
    },
    'pf1-evo-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).compagni.find((y) => y.id === el.dataset.comp);
      if (!x) return;
      x.evoluzioni = evoluzioniDi(x).filter((v) => v.id !== el.dataset.evo);
      ctx.salva();
      ctx.render();
    },
    'pf1-info-evo'(el, e) {
      e?.stopPropagation?.();
      const v = evoluzione(el.dataset.nome);
      if (!v) return;
      apriInfo(`Evoluzione: ${v.nome}`, `<div class="info-fatti">${fatto('Costo', `${v.costo} punt${v.costo > 1 ? 'i' : 'o'}`)}${fatto('Livello minimo', v.liv > 1 ? `${v.liv}°` : '')}${fatto('Richiede', v.richiede.join(', '))}${fatto('Solo forma', v.forme.join(', '))}${fatto('In breve', v.eff)}</div>`,
        'Eidolon', estraiSezione(v.ancora));
    },
    // Ritratto del compagno animale, del famiglio o dell'eidolon (lato lungo 400 px)
    async 'pf1-comp-immagine'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).compagni.find((y) => y.id === el.dataset.comp);
      if (!x || !ctx.scegliImmagine) return;
      try {
        const img = await ctx.scegliImmagine(400);
        if (!img) return;
        x.immagine = img;
        ctx.salva();
        ctx.render();
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'pf1-comp-immagine-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).compagni.find((y) => y.id === el.dataset.comp);
      if (!x || !confirm(`Togliere l'immagine di ${x.nome || 'questo compagno'}?`)) return;
      delete x.immagine;
      ctx.salva();
      ctx.render();
    },
    'pf1-off-apri'(el) { officinaAperta = officinaAperta === el.dataset.off ? null : el.dataset.off; ctx.render(); },
    // Immagine dell'oggetto creato: scelta dal computer e ridotta (lato lungo 400 px)
    async 'pf1-off-immagine'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).creazioni.find((y) => y.id === el.dataset.off);
      if (!x || !ctx.scegliImmagine) return;
      try {
        const img = await ctx.scegliImmagine(400);
        if (!img) return;
        x.immagine = img;
        ctx.salva();
        ctx.render();
        ctx.toast(`🖼 Immagine di <b>${esc(x.nome || 'oggetto')}</b> aggiornata`);
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'pf1-off-immagine-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).creazioni.find((y) => y.id === el.dataset.off);
      if (!x || !confirm(`Togliere l'immagine di ${x.nome || 'questo oggetto'}?`)) return;
      delete x.immagine;
      ctx.salva();
      ctx.render();
    },
    'pf1-off-immagine-vedi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).creazioni.find((y) => y.id === el.dataset.off);
      if (!x || !immagineOk(x.immagine)) return;
      apriInfo(x.nome || 'Oggetto', `<div class="off-img-grande"><img src="${x.immagine}" alt="${esc(x.nome || '')}"></div>${x.note ? `<p>${esc(x.note)}</p>` : ''}`, '');
    },
    // ---- Stirpe dello stregone ----
    'pf1-uso-stirpe'(el) {
      const s = dati(ctx.personaggio(el.dataset.id)).stregone;
      const k = el.dataset.chiave;
      const i = Number(el.dataset.indice);
      s.usati[k] = n(s.usati[k]) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-info-stirpe'(el, e) {
      e?.stopPropagation?.();
      const st = STIRPI.find((x) => x.nome === el.dataset.stirpe);
      const pt = st?.poteri.find((x) => x.nome === el.dataset.nome);
      if (!pt) return;
      apriInfo(`${pt.nome} (stirpe ${st.nome})`, `<div class="info-fatti">
          ${fatto('Tipo', TIPI_MIT[pt.tipo] || pt.tipo)}${fatto('Livello', `${pt.liv}° livello da stregone`)}
          ${fatto('Usi', { '3+CAR': '3 + modificatore di Carisma al giorno', liv: 'pari al livello da stregone', 'round=liv': 'round al giorno pari al livello da stregone', 1: '1 al giorno', 2: '2 al giorno', 3: '3 al giorno' }[pt.usi] || '')}
        </div>`, 'Stregone/Stirpi', estraiPotereStirpe(st.nome, pt.nome));
    },
    // ---- Stirpe dell'Iracondo di Stirpe ----
    'pf1-uso-stirpe-ira'(el) {
      const s = dati(ctx.personaggio(el.dataset.id)).iracondo;
      const k = el.dataset.chiave;
      const i = Number(el.dataset.indice);
      s.usati[k] = n(s.usati[k]) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-info-stirpe-ira'(el, e) {
      e?.stopPropagation?.();
      const st = STIRPI_IRA.find((x) => x.nome === el.dataset.stirpe);
      const pt = st?.poteri.find((x) => x.nome === el.dataset.nome);
      if (!pt) return;
      apriInfo(`${pt.nome} (stirpe ${st.nome})`, `<div class="info-fatti">
          ${fatto('Tipo', TIPI_MIT[pt.tipo] || pt.tipo)}${fatto('Livello', `${pt.liv}° livello da Iracondo di Stirpe`)}
          ${fatto('Usi', (pt.usi || []).map(([l, u]) => `${u} al giorno dal ${l}°`).join(', '))}
        </div>`, 'Iracondo_di_Stirpe/Stirpi', estraiPotereStirpe(st.nome, pt.nome));
    },
    // ---- Mistificatore Arcano: usi giornalieri (clic sull'ultimo pieno = lo libera) ----
    'pf1-ma-usi'(el) {
      const m = datiMistificatore(dati(ctx.personaggio(el.dataset.id)));
      const k = el.dataset.campo;
      const i = Number(el.dataset.indice);
      m[k] = n(m[k]) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    // ---- Mastro Chimico ----
    'pf1-mc-usi'(el) {
      const ch = datiChimico(dati(ctx.personaggio(el.dataset.id)));
      const i = Number(el.dataset.indice);
      ch.mutareUsati = n(ch.mutareUsati) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    // Mutare: assume la forma mutagena senza bere il mutageno (un uso giornaliero)
    'pf1-mc-muta'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const ch = datiChimico(d);
      const usi = mutareGiorno(livMC(d));
      if (n(ch.mutareUsati) >= usi) { ctx.toast('Usi di Mutare finiti per oggi', 'errore'); return; }
      if (d.alchimista?.mutageno?.attivo) return;
      ch.mutareUsati = n(ch.mutareUsati) + 1;
      ch.soffioUsato = false;
      azioni['pf1-alc-mutageno'](el);
      if (ch.avanzati.includes('Cambiamento Ristoratore')) ctx.toast('Cambiamento Ristoratore: tira 1d8 + livello per i PF recuperati');
    },
    // Tornare alla forma normale prima della fine costa un altro uso di Mutare
    'pf1-mc-torna'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const ch = datiChimico(d);
      const usi = mutareGiorno(livMC(d));
      if (n(ch.mutareUsati) >= usi) { ctx.toast('Serve un uso di Mutare per tornare prima: aspetta la fine della durata', 'errore'); return; }
      ch.mutareUsati = n(ch.mutareUsati) + 1;
      azioni['pf1-alc-mutageno'](el);
    },
    'pf1-mc-avanzato'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const ch = datiChimico(d);
      const nome = el.dataset.nome;
      const i = ch.avanzati.indexOf(nome);
      if (i >= 0) {
        if (!confirm(`Togliere il mutageno avanzato «${nome}»? La scelta normalmente non si cambia.`)) { ctx.render(); return; }
        ch.avanzati.splice(i, 1);
        if (nome === 'Mutageno Draconico') ch.drago = '';
      } else {
        const x = AVANZATI_MC.find((y) => y[0] === nome);
        const no = x ? motivoNoAvanzato(d, x) : ['sconosciuto'];
        if (no.length) { ctx.toast(`«${esc(nome)}» richiede: ${esc(no.join('; '))}`, 'errore'); ctx.render(); return; }
        if (ch.avanzati.length >= Math.floor(livMC(d) / 2)) { ctx.toast('Hai già tutti i mutageni avanzati del tuo livello', 'errore'); ctx.render(); return; }
        ch.avanzati.push(nome);
      }
      ctx.salva();
      ctx.render();
    },
    'pf1-mc-soffio'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const ch = datiChimico(d);
      const drago = DRAGHI_MC.find((x) => x[0] === ch.drago);
      if (!drago || ch.soffioUsato) return;
      ch.soffioUsato = true;
      ctx.salva();
      ctx.eseguiTiro('8d8', `${p.nome} · Soffio (${drago[1] === 'elettricita' ? 'elettricità' : drago[1]})`);
      ctx.render();
    },
    // ---- Resistenze ----
    'pf1-res-aggiungi'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.resistenze.fonti = d.resistenze.fonti || [];
      d.resistenze.fonti.push({ id: uid(), nome: '', tipo: 'fuoco', valore: 10, immune: false });
      ctx.salva();
      ctx.render();
    },
    // Fortificazione: d% minore o uguale alla probabilità = critico (o attacco furtivo) negato
    'pf1-fortificazione'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const R = resistenzeDi(dati(p));
      if (!R.fort.valore) return;
      const t = ctx.eseguiTiro('1d100', `${p.nome} · Fortificazione ${R.fort.valore}%`);
      if (!t) return;
      const negato = t.totale <= R.fort.valore;
      ctx.toast(negato ? `🛡 <b>${t.totale}</b> su ${R.fort.valore}%: il colpo critico / attacco furtivo è <b>negato</b>, il danno si tira normalmente`
        : `💥 <b>${t.totale}</b> su ${R.fort.valore}%: la fortificazione non basta, il colpo critico / attacco furtivo va a segno`, negato ? '' : 'errore');
    },
    // ---- Mitico ----
    'pf1-mit-info'(el, e) {
      e?.stopPropagation?.();
      const nome = el.dataset.nome;
      const pagina = el.dataset.pagina || 'Eroi_Mitici';
      const p = ctx.personaggio(document.querySelector('[data-pf1-scheda]')?.dataset.pf1Scheda);
      const x = p ? capacitaMitica(percorsiDi(dati(p)), nome) : MITICI.universali.find((y) => y.nome === nome);
      const base = BASE_MITICHE.find((b) => titoloBase(b[1]) === nome);
      apriInfo(nome, `<div class="info-fatti">
          ${fatto('Tipo', TIPI_MIT[el.dataset.tipo] || el.dataset.tipo)}
          ${x ? fatto('Categoria minima', `${x.cat}°`) : ''}${x ? fatto('Requisito', x.req.join(' ')) : ''}
          ${x && x.volte > 1 ? fatto('Si può prendere', x.volte >= 99 ? 'più volte (vedi il testo)' : `fino a ${x.volte} volte`) : ''}
          ${base ? fatto('In breve', base[3]) : ''}
        </div>`, pagina.replace(/ /g, '_'), pagina.startsWith('Incantesimi/') ? (doc) => blocchiTesto(doc).filter((t) => t.length > 60).slice(0, 4).join('\n\n') : estraiMitica(nome));
    },
    'pf1-mit-info-scelta'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const nome = document.getElementById(`mit-scelta-${el.dataset.id}`)?.value;
      if (!p || !nome) { ctx.toast('Scegli prima una capacità dall\'elenco', 'errore'); return; }
      const percorsi = percorsiDi(dati(p));
      const x = capacitaMitica(percorsi, nome);
      const finto = { dataset: { nome, pagina: paginaCapacita(percorsi, nome), tipo: x?.tipo || '' } };
      azioni['pf1-mit-info'](finto);
    },
    'pf1-mit-prendi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = document.getElementById(`mit-scelta-${el.dataset.id}`)?.value;
      const x = nome && capacitaMitica(percorsiDi(d), nome);
      if (!x) { ctx.toast('Scegli una capacità dall\'elenco', 'errore'); return; }
      const g = datiMitici(d).g;
      if (x.cat > g) { ctx.toast(`«${esc(nome)}» si può scegliere dalla ${x.cat}° categoria`, 'errore'); return; }
      if (quanteScelte(d, nome) >= limiteMitica(x, g)) { ctx.toast(`«${esc(nome)}» è già stata presa il numero massimo di volte`, 'errore'); return; }
      if (d.mitico.scelte.length >= g && !confirm(`Hai già ${d.mitico.scelte.length} capacità di percorso (una per categoria: ${g}). Aggiungerla comunque?`)) return;
      if (x.req.length && !confirm(`Requisito di «${nome}»:\n${x.req.join('\n')}\n\nLo soddisfi?`)) return;
      d.mitico.scelte.push({ id: uid(), nome, cat: g, car: '', dettaglio: '' });
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ Capacità mitica: <b>${esc(nome)}</b>`);
    },
    'pf1-mit-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const s = d.mitico.scelte.find((x) => x.id === el.dataset.elem);
      if (!s || !confirm(`Togliere «${s.nome}»? Le capacità di percorso normalmente non si cambiano.`)) return;
      d.mitico.scelte = d.mitico.scelte.filter((x) => x !== s);
      ctx.salva();
      ctx.render();
    },
    'pf1-mit-inc'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.mitico.incantesimi.push({ id: uid(), nome: '' });
      ctx.salva();
      ctx.render();
    },
    'pf1-mit-inc-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.mitico.incantesimi = d.mitico.incantesimi.filter((x) => x.id !== el.dataset.elem);
      ctx.salva();
      ctx.render();
    },
    'pf1-mit-cimento'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const testo = (document.getElementById(`mit-cim-${el.dataset.id}`)?.value || '').trim() || 'Cimento completato';
      const g = datiMitici(d).g;
      d.mitico.cimenti = n(d.mitico.cimenti) + 1;
      d.mitico.registro.push({ id: uid(), testo, cat: g + 1, quando: Date.now() });
      ctx.salva();
      ctx.render();
      const serve = CIMENTI[g + 1] || 0;
      ctx.toast(d.mitico.cimenti >= serve ? `🏆 Cimenti completati: puoi salire alla <b>${g + 1}° categoria</b>` : `🏆 Cimento annotato (${d.mitico.cimenti}/${serve})`);
    },
    'pf1-mit-cim-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const r = d.mitico.registro.find((x) => x.id === el.dataset.elem);
      if (!r) return;
      d.mitico.registro = d.mitico.registro.filter((x) => x !== r);
      // Se era un cimento verso la prossima categoria, il contatore scende
      if (r.cat === datiMitici(d).g + 1) d.mitico.cimenti = Math.max(0, n(d.mitico.cimenti) - 1);
      ctx.salva();
      ctx.render();
    },
    'pf1-mit-sali'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const g = datiMitici(d).g;
      const serve = CIMENTI[g + 1];
      if (g >= 10 || n(d.mitico.cimenti) < serve) return;
      d.mitico.grado = g + 1;
      d.mitico.cimenti = n(d.mitico.cimenti) - serve;
      ctx.salva();
      ctx.render();
      const nuovo = g + 1;
      const cosa = ['una capacità di percorso', CAT_CAR.includes(nuovo) ? '+2 a una caratteristica' : 'un talento mitico', ...BASE_MITICHE.filter((b) => b[0] === nuovo).map((b) => b[1])];
      ctx.toast(`✨ <b>${nuovo}° categoria mitica</b>: ${esc(cosa.join(', '))}, +${PF_MITICI[d.mitico.percorso] || 0} PF`);
    },
    'pf1-off-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = d.creazioni.find((y) => y.id === el.dataset.off);
      if (!x) return;
      const collegato = [...d.armi, ...d.armature, ...d.oggetti].find((y) => y.id === x.collegato);
      if (!confirm(`Eliminare «${x.nome || 'oggetto senza nome'}» dagli oggetti creati?${collegato ? '\n\nViene tolto anche dalla scheda (attacchi, armature o equipaggiamento).' : ''}`)) return;
      if (collegato) {
        d.armi = d.armi.filter((a) => a.id !== x.collegato);
        d.armature = d.armature.filter((a) => a.id !== x.collegato);
        if (collegato.bonusId) d.bonus = d.bonus.filter((b) => b.id !== collegato.bonusId);
        d.oggetti = d.oggetti.filter((a) => a.id !== x.collegato);
      }
      d.creazioni = d.creazioni.filter((y) => y !== x);
      ctx.salva();
      ctx.render();
    },
    'pf1-off-cap'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = d.creazioni.find((y) => y.id === el.dataset.off);
      const nome = document.getElementById(`off-cap-${el.dataset.off}`)?.value;
      if (!x || !nome) return;
      x.capacita = [...new Set([...(x.capacita || []), nome])];
      sincronizzaCreazione(d, x);
      ctx.salva();
      ctx.render();
    },
    'pf1-off-cap-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = d.creazioni.find((y) => y.id === el.dataset.off);
      if (!x) return;
      x.capacita = (x.capacita || []).filter((k) => k !== el.dataset.nome);
      sincronizzaCreazione(d, x);
      ctx.salva();
      ctx.render();
    },
    'pf1-off-cap-info'(el) {
      const nome = document.getElementById(`off-cap-${el.dataset.off}`)?.value;
      if (!nome) { ctx.toast('Scegli prima una capacità dall\'elenco'); return; }
      const pagina = ['armatura', 'scudo'].includes(el.dataset.cat) ? 'Armature_Magiche' : 'Armi_Magiche';
      apriInfo(nome, '', pagina, (doc) => {
        const righe = blocchiTesto(doc);
        const i = righe.findIndex((r) => norm(r) === norm(nome) || norm(r).startsWith(norm(nome) + ':'));
        if (i < 0) return '';
        return righe[i].length > nome.length + 5 ? righe[i] : righe.slice(i + 1, i + 3).join('\n\n');
      });
    },
    'pf1-off-riga'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = d.creazioni.find((y) => y.id === el.dataset.off);
      if (!x) return;
      const lista = el.dataset.lista;
      x[lista] = x[lista] || [];
      if (lista === 'livelli') {
        // Prossimo livello libero (dopo l'ultimo scritto)
        const ultimo = Math.max(0, ...x.livelli.map((r) => n(r.livello)));
        x.livelli.push({ id: uid(), livello: Math.min(20, ultimo + 1), testo: '', bersaglio: '', valore: '', tipo: 'senza tipo', resistenza: '' });
      } else if (lista === 'talenti') x.talenti.push({ id: uid(), nome: '', quando: 'sempre', prezzo: '' });
      else x[lista].push(lista === 'effetti' ? { id: uid(), bersaglio: '', valore: '', tipo: 'senza tipo' } : { id: uid(), nome: '', livInc: '', attivazione: 'continuo', cariche: '', durata: '', componente: '', descrizione: '' });
      sincronizzaCreazione(d, x);
      ctx.salva();
      ctx.render();
    },
    'pf1-off-riga-togli'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const x = d.creazioni.find((y) => y.id === el.dataset.off);
      if (!x) return;
      x[el.dataset.lista].splice(Number(el.dataset.i), 1);
      sincronizzaCreazione(d, x);
      ctx.salva();
      ctx.render();
    },
    'pf1-scoperta'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const a = datiAlchimista(d);
      const nome = el.dataset.nome;
      const i = a.scoperte.indexOf(nome);
      if (i >= 0) {
        const dipendenti = a.scoperte.filter((x) => scopertaDi(x)?.richieste.includes(nome));
        if (dipendenti.length && !confirm(`${nome} è richiesta da ${dipendenti.join(', ')}. Toglierla comunque?`)) { ctx.render(); return; }
        a.scoperte.splice(i, 1);
        if (a.tipoBomba === nome) a.tipoBomba = '';
        if (/^Cognatogeno$/.test(nome) && a.mutageno.tipo === 'cognatogeno' && !a.mutageno.attivo) { a.mutageno.tipo = 'mutageno'; a.mutageno.car = ['FOR', 'DES', 'COS']; }
      } else a.scoperte.push(nome);
      ctx.salva();
      ctx.render();
    },
    'pf1-fattura'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const f = d.fattucchiere;
      if (!Array.isArray(f.fatture)) f.fatture = [];
      f.collegati = f.collegati || {};
      const nome = el.dataset.nome;
      const i = f.fatture.indexOf(nome);
      if (i >= 0) {
        const dipendenti = f.fatture.filter((x) => fatturaDi(x)?.richieste.includes(nome));
        if (dipendenti.length && !confirm(`${nome} è richiesta da ${dipendenti.join(', ')}. Toglierla comunque?`)) { ctx.render(); return; }
        f.fatture.splice(i, 1);
        // Toglie anche ciò che la fattura aveva aggiunto alla scheda
        const col = f.collegati[nome];
        if (col?.bonusId) d.bonus = d.bonus.filter((b) => b.id !== col.bonusId);
        if (col?.armaId) d.armi = d.armi.filter((a) => a.id !== col.armaId);
        delete f.collegati[nome];
      } else {
        f.fatture.push(nome);
        // Effetti fissi sulla scheda
        if (nome === 'Volo') {
          const b = { id: uid(), nome: 'Fattura: Volo', attivo: true, effetti: [{ id: uid(), ...E('abil:Volare', 4, 'razziale') }] };
          d.bonus.push(b);
          f.collegati[nome] = { bonusId: b.id };
        }
        if (nome === 'Unghie') {
          const piccolo = /Piccol|Minuscol|Minut/i.test(d.taglia);
          const a = { ...NUOVI.armi(), nome: 'Unghie (fattura, secondario)', danni: piccolo ? '1d2' : '1d3', bonus: -5, carDanni: 'FOR05' };
          d.armi.push(a);
          f.collegati[nome] = { armaId: a.id };
        }
      }
      ctx.salva();
      ctx.render();
    },
    'pf1-info-fattura'(el, e) {
      e?.stopPropagation?.();
      const x = fatturaDi(el.dataset.nome);
      if (!x) return;
      apriInfo(`Fattura: ${x.nome}`, `<div class="info-fatti">
          ${fatto('Tipo', x.tipo === 'Sop' ? 'Soprannaturale (Sop)' : x.tipo === 'Str' ? 'Straordinaria (Str)' : x.tipo === 'Mag' ? 'Magica (Mag)' : '')}
          ${fatto('Categoria', x.categoria === 'maggiore' ? 'Fattura maggiore (dal 10° livello)' : x.categoria === 'superiore' ? 'Fattura superiore (dal 18° livello)' : 'Fattura')}
          ${fatto('Richiede', x.richieste.join(', '))}
          ${fatto('Limite', x.volta24 ? 'Lo stesso bersaglio non può esserne influenzato di nuovo per 24 ore' : '')}
        </div>`, 'Fattucchiere', (doc) => {
        const voci = [...doc.querySelectorAll('#mw-content-text li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim());
        const chiave = norm(x.nome);
        return voci.find((t) => norm(t).startsWith(chiave + ' (') || norm(t).startsWith(chiave + ':')) || '';
      });
    },
    'pf1-bomba-lancia'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const a = datiAlchimista(d);
      const b = bombaDi(d, calcola(p, ctx.regDi(p)), el.dataset.tipo);
      if (n(a.bombeUsate) >= b.usi) { ctx.toast('Bombe del giorno finite', 'errore'); return; }
      a.bombeUsate = n(a.bombeUsate) + 1;
      ctx.salva();
      tira(p, `bomba:colpo:${el.dataset.tipo}`);
      setTimeout(() => { tira(p, `bomba:danni:${el.dataset.tipo}`); ctx.render(); }, 700);
    },
    'pf1-alc-bomba'(el) {
      const a = datiAlchimista(dati(ctx.personaggio(el.dataset.id)));
      const i = Number(el.dataset.indice);
      a.bombeUsate = n(a.bombeUsate) === i + 1 ? i : i + 1;
      ctx.salva();
      ctx.render();
    },
    'pf1-alc-mutageno'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const a = datiAlchimista(d);
      const mu = a.mutageno;
      if (mu.attivo) {
        d.bonus = d.bonus.filter((b) => b.id !== mu.bonusId);
        mu.attivo = false;
        mu.bonusId = '';
        if (d.chimico) d.chimico.soffioUsato = false;
        ctx.toast(livMC(d) ? 'Forma mutagena terminata: torni alla forma normale' : 'Effetto del mutageno terminato');
      } else {
        if (!a.scoperte.includes('Cognatogeno')) mu.tipo = 'mutageno';
        const grado = gradoMutageno(a, mu.tipo, d);
        const nomeMu = `${mu.tipo === 'cognatogeno' ? 'Cognatogeno' : 'Mutageno'}${grado === 3 ? ' Superiore' : grado === 2 ? ' Maggiore' : ''}`;
        const b = { id: uid(), nome: nomeMu, attivo: true, effetti: effettiMutageno(a, d) };
        d.bonus.push(b);
        mu.attivo = true;
        mu.bonusId = b.id;
        ctx.toast(`🧪 <b>${esc(nomeMu)}</b> attivo: ${esc(riassuntoBonus(b))}`);
      }
      ctx.salva();
      ctx.render();
    },
    'pf1-info-scoperta'(el, e) {
      e?.stopPropagation?.();
      const s = scopertaDi(el.dataset.nome);
      if (!s) return;
      apriInfo(`Scoperta: ${s.nome}`, `<div class="info-fatti">
          ${fatto('Beneficio', s.beneficio)}
          ${fatto('Livello minimo', s.livello ? s.livello + '°' : '')}
          ${fatto('Scoperte richieste', s.richieste.join(', '))}
          ${fatto('Razza', s.razza)}${fatto('Altri prerequisiti', s.altro)}
          ${fatto('Modifica della bomba', s.asterisco ? 'Sì (*): non si cumula con altre scoperte con asterisco' : '')}
          ${fatto('Fonte', s.fonte)}${fatto('Nome inglese', s.inglese)}
        </div>`, s.inglese ? '' : 'Alchimista/Scoperte', (doc) => {
        const corpo = doc.querySelector('#mw-content-text');
        if (!corpo) return '';
        const el2 = [...corpo.querySelectorAll('h2, h3, p, li, dd, dt')].filter((x) => !x.closest('#toc, .toc, table'));
        const pulito = (x) => x.textContent.replace(/\[modifica[^\]]*\]/gi, '').replace(/\s+/g, ' ').trim();
        const i = el2.findIndex((x) => x.tagName === 'H2' && norm(pulito(x)) === norm(s.sezione));
        if (i < 0) return '';
        const fine = el2.findIndex((x, k) => k > i && x.tagName === 'H2');
        return el2.slice(i + 1, fine > i ? fine : undefined).map(pulito).filter(Boolean).join('\n\n');
      }, s.link || 'pf1');
    },
    'pf1-info-benedizione'(el) {
      const b = FEDE.benedizioni[el.dataset.nome];
      if (!b) return;
      apriInfo(`Benedizione: ${el.dataset.nome}`, `<div class="info-fatti">${fatto('Potere minore (1°)', b.minore)}${fatto('Potere maggiore (10°)', b.maggiore)}</div>`,
        'Sacerdote_Guerriero/Benedizioni', estraiBenedizione(el.dataset.nome));
    },
    'pf1-info-mistero'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      const mis = FEDE.misteri[d.oracolo.mistero];
      if (!mis) return;
      const scelte = d.oracolo.rivelazioni || [];
      apriInfo(`Mistero: ${mis.nome}`, `<div class="info-fatti">
          ${fatto('Abilità di classe', mis.abil.join(', '))}
          ${fatto('Incantesimi bonus', mis.incantesimi.map((s) => `${s.nome || '?'} (${s.livello}°)`).join(', '))}
          ${fatto('Rivelazioni scelte', scelte.join(', '))}
        </div>`, mis.pagina, (doc) => {
          const righe = blocchiTesto(doc);
          // Testo delle rivelazioni scelte; se nessuna è scelta, l'inizio della pagina
          const mie = righe.filter((r) => scelte.some((s) => r.startsWith(s + ' (')));
          return (mie.length ? mie : righe.filter((r) => r.length > 80).slice(0, 3)).join('\n\n');
        });
    },
    'pf1-info-maledizione'(el) {
      const nome = el.dataset.nome;
      apriInfo(`Maledizione: ${nome}`, '', 'Oracolo', (doc) => blocchiTesto(doc).filter((r) => norm(r).startsWith(norm(nome)) && /:/.test(r.slice(0, nome.length + 3))).slice(0, 1).join('\n\n'));
    },
    'pf1-info-divinita'(el) {
      const dio = FEDE.divinita[el.dataset.nome];
      if (!dio) return;
      apriInfo(dio.nome, `<div class="info-fatti">
          ${fatto('Rango', dio.rango)}${fatto('Titoli', dio.titoli)}${fatto('Allineamento', dio.allineamento)}
          ${fatto('Sfere di influenza', dio.sfere)}${fatto('Adoratori', dio.adoratori)}${fatto('Allineamenti dei chierici', dio.chierici.join(', '))}
          ${fatto('Domini', dio.domini.join(', '))}${fatto('Sottodomini', dio.sottodomini.join(', '))}
          ${fatto('Arma preferita', dio.arma)}${fatto('Simbolo', dio.simbolo)}${fatto('Animale sacro', dio.animale)}
          ${fatto('Colori sacri', dio.colori)}${fatto('Dimora', dio.dimora)}
        </div>`, dio.pagina, estraiDivinita);
    },
    'pf1-info-inquisizione'(el) {
      const nome = el.dataset.nome;
      const iq = INQUISIZIONI[nome];
      if (!iq) return;
      apriInfo(`Inquisizione: ${nome}`, `<div class="info-fatti">
          ${fatto('Divinità', iq.divinita)}
          ${fatto('Poteri', iq.poteri.map(([pn, tipo, liv]) => `${pn} (${tipo}${liv > 1 ? ', dal ' + liv + '°' : ''})`).join(' · '))}
        </div>`, 'Inquisitore/Inquisizioni', (doc) => {
        const r = blocchiTesto(doc);
        const i = r.findIndex((x) => /^Inquisizione\b/i.test(x) && norm(x).endsWith(norm(nome)));
        if (i < 0) return '';
        const j = r.findIndex((x, k) => k > i && (/^Inquisizione\b/i.test(x) || /^Fonte\s*:/i.test(x)));
        return r.slice(i + 1, j < 0 ? i + 8 : j).join('\n\n');
      });
    },
    'pf1-info-dominio'(el) {
      const dom = FEDE.domini[el.dataset.nome];
      if (!dom) return;
      const sub = dom.sottodomini[el.dataset.sotto];
      const poteri = dom.poteri.map((pt) => sub?.poteri.find((x) => x.sostituisce === pt.nome) || pt);
      const inc = dom.incantesimi.map((s, i) => sub?.incantesimi[i + 1] || s);
      apriInfo(`Dominio: ${dom.nome}${sub ? ' · ' + sub.nome : ''}`, `<div class="info-fatti">
          ${fatto('Poteri', poteri.map((pt) => `${pt.nome} (${pt.tipo}${pt.livello > 1 ? ', dal ' + pt.livello + '°' : ''})`).join(' · '))}
          ${fatto('Incantesimi', inc.map((s, i) => `${i + 1}° ${s}`).join(' · '))}
        </div>`, dom.pagina, testoDominio(dom, sub?.nome));
    },
    'pf1-arma-divinita'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const dio = divinitaDi(dati(p));
      if (!dio?.arma) return;
      // "Mazza Leggera o Mazza Pesante", "Falchion (Kukri)": si prende la prima
      const nome = dio.arma.split(/\s+o\s+|\s*\(/)[0].trim();
      // Valori dalla tabella delle armi del wiki, se c'è; altrimenti dalla tabella delle armi preferite
      const w = EQUIP.armi.find((x) => norm(x[0]) === norm(nome));
      const s = w ? null : FEDE.armi[nome];
      const { gittata, ...daWiki } = w ? daTabellaArma(w, dati(p).taglia) : { gittata: '' };
      dati(p).armi.push({ ...NUOVI.armi(), nome, ...daWiki, ...(s ? { danni: s[0], critico: s[1], tipo: s[2], carDanni: s[3] } : {}) });
      ctx.salva();
      ctx.render();
      ctx.toast(`⚔ <b>${esc(nome)}</b> aggiunta agli attacchi${s || w ? '' : ' (inserisci danni e critico)'}`);
    },
    'pf1-aggiungi-speciale'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      if (!inc) return;
      // Fattucchiere: gli incantesimi del patrono vanno nel famiglio (si preparano poi da lì)
      if (libroDi(inc)) {
        scriviNelLibro(inc, el.dataset.nome, Number(el.dataset.livello));
        ctx.salva(); ctx.render();
        ctx.toast(`📖 <b>${esc(el.dataset.nome)}</b> aggiunto al ${esc(libroDi(inc)[0].toLowerCase())} (${esc(el.dataset.nota)})`);
        return;
      }
      aggiungiIncantesimo(p, inc, el.dataset.nome, Number(el.dataset.livello));
      inc.incantesimi[inc.incantesimi.length - 1].note = el.dataset.nota;
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ <b>${esc(el.dataset.nome)}</b> aggiunto (${esc(el.dataset.nota)}, ${el.dataset.livello}° livello)`);
    },
    'pf1-patrono-tutti'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const inc = d.incantatori.find((x) => x.id === el.dataset.inc);
      const voci = (window.PF1_PATRONI || {})[inc?.patrono] || [];
      const liv = livelloClasse(d, 'Fattucchiere');
      const libro = libroDi(inc);
      const noti = new Set((libro ? inc.libro || [] : inc.incantesimi || []).map((s) => norm(s.nome)));
      let aggiunti = 0;
      for (const [N, nomi] of voci) {
        if (N > liv || nomi.includes('/')) continue; // quelli "a scelta" li sceglie il giocatore
        const nome = incantesimoDi(nomi)?.nome || nomi;
        if (noti.has(norm(nome))) continue;
        if (libro) scriviNelLibro(inc, nome, Math.ceil(N / 2));
        else { aggiungiIncantesimo(p, inc, nome, Math.ceil(N / 2)); inc.incantesimi[inc.incantesimi.length - 1].note = 'patrono'; }
        aggiunti++;
      }
      ctx.salva();
      ctx.render();
      ctx.toast(aggiunti ? `✨ Aggiunti ${aggiunti} incantesimi del patrono` : 'Nessun nuovo incantesimo del patrono da aggiungere');
    },
    'pf1-livello-apri'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      if (GIOCATORE) {
        const manca = mancaPerSalire(p, d, calcola(p, ctx.regDi(p)));
        if (manca.length) { ctx.toast(`Completa prima il livello attuale: ${esc(manca.join('; '))}`, 'errore'); return; }
      }
      apriSalita(p, d.classi[0]?.id || 'Guerriero');
      ctx.render();
      document.querySelector('.salita')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    'pf1-livello-chiudi'() { salita = null; ctx.render(); },
    // Tipo di Artigianato o Professione (es. Artigianato (Alchimia)): una nuova abilità con i suoi gradi
    'pf1-sottoabil'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const padre = el.dataset.padre;
      const campo = document.getElementById(`sottoabil-${norm(padre)}-${p.id}`);
      let tipo = (campo?.value || '').trim().replace(/[()|#]/g, '');
      if (!tipo) { ctx.toast(`Scrivi o scegli il tipo di ${padre.toLowerCase()}`, 'errore'); return; }
      tipo = ABIL_SPECIALIZZATE[padre].find((t) => norm(t) === norm(tipo)) || tipo.charAt(0).toUpperCase() + tipo.slice(1);
      d.sottoAbil = d.sottoAbil || {};
      const lista = d.sottoAbil[padre] = d.sottoAbil[padre] || [];
      if (lista.some((t) => norm(t) === norm(tipo))) { ctx.toast(`${esc(padre)} (${esc(tipo)}) c'è già`); return; }
      lista.push(tipo);
      lista.sort((a, b) => a.localeCompare(b, 'it'));
      ctx.salva();
      ctx.render();
      ctx.toast(`🛠 Aggiunta <b>${esc(padre)} (${esc(tipo)})</b>: assegna i suoi gradi`);
    },
    'pf1-sottoabil-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const { padre, tipo } = el.dataset;
      const chiave = `${padre} (${tipo})`;
      const gradi = n(d.abil[chiave]?.gradi);
      if (gradi && !confirm(`Togliere ${chiave}? I suoi ${gradi} gradi tornano disponibili.`)) return;
      d.sottoAbil[padre] = (d.sottoAbil[padre] || []).filter((t) => t !== tipo);
      delete d.abil[chiave];
      ctx.salva();
      ctx.render();
    },
    async 'pf1-apri-grimorio'(el) {
      try { await ctx.apriLibro(el.dataset.id, el.dataset.inc); } catch (e) { ctx.toast(`Libro non aperto: ${esc(e.message)}`, 'errore'); }
    },
    // ---- Breviario: navigazione (nella sua finestra) e memorizzazione (eseguita dalla finestra principale) ----
    'brev-livello'(el) { breviario.livello = Number(el.dataset.l); breviario.incantesimo = null; ctx.render(); },
    'brev-inc'(el) { breviario.incantesimo = el.dataset.nome || null; ctx.render(); },
    async 'pf1-apri-breviario'(el) {
      try { await ctx.apriLibro(el.dataset.id, el.dataset.inc, 'breviario'); } catch (e) { ctx.toast(`Breviario non aperto: ${esc(e.message)}`, 'errore'); }
    },
    'brev-prepara'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = p && dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      if (!inc) return;
      const L = Number(el.dataset.livello);
      const dominio = el.dataset.dominio === '1';
      const no = motivoNoPrep(p, inc, L, el.dataset.nome, dominio);
      if (no) { ctx.toast(`Non puoi preparare <b>${esc(el.dataset.nome)}</b>: ${esc(no)}`, 'errore'); return; }
      inc.incantesimi = inc.incantesimi || [];
      const gia = inc.incantesimi.find((s) => norm(s.nome) === norm(el.dataset.nome) && n(s.livello) === L && (s.note === 'dominio') === dominio);
      if (gia) gia.preparati = n(gia.preparati) + 1;
      else inc.incantesimi.push({ id: uid(), nome: el.dataset.nome, livello: L, preparati: 1, lanciati: 0, note: dominio ? 'dominio' : '' });
      ctx.salva();
      ctx.render();
      ctx.toast(`✠ <b>${esc(el.dataset.nome)}</b> preparato${dominio ? ' nello slot di dominio' : ''}`);
    },
    'brev-togli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = p && dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      const s = inc?.incantesimi?.find((x) => x.id === el.dataset.sp);
      if (!s) return;
      s.preparati = n(s.preparati) - 1;
      if (n(s.lanciati) > s.preparati) s.lanciati = s.preparati;
      if (s.preparati <= 0) inc.incantesimi = inc.incantesimi.filter((x) => x !== s);
      ctx.salva();
      ctx.render();
    },
    'brev-lancia'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = p && dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      const s = inc?.incantesimi?.find((x) => x.id === el.dataset.sp);
      if (!s) return;
      azioni['pf1-lancia']({ dataset: { id: p.id, inc: inc.id, incSp: s.id } });
    },
    'brev-ripristina'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = p && dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      const s = inc?.incantesimi?.find((x) => x.id === el.dataset.sp);
      if (!s || !n(s.lanciati)) return;
      s.lanciati = n(s.lanciati) - 1;
      ctx.salva();
      ctx.render();
    },
    'grim-livello'(el) { grimorio.livello = el.dataset.l === 'M' ? 'M' : Number(el.dataset.l); grimorio.incantesimo = null; ctx.render(); },
    'grim-inc'(el) { grimorio.incantesimo = grimorio.incantesimo === el.dataset.nome ? null : el.dataset.nome; ctx.render(); },
    'pf1-av-partenza'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      apriSalita(p, '');
      salita = null;
      ctx.salva();
      ctx.render();
      ctx.toast('📌 Stato attuale registrato come punto di partenza dell\'avanzamento');
    },
    // +1 a una caratteristica non preso al 4°, 8°, 12°… (livello aggiunto senza la procedura guidata)
    'pf1-aumento-mancante'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const car = document.getElementById(`av-car-${el.dataset.liv}-${p.id}`)?.value;
      if (!car) { ctx.toast('Scegli la caratteristica da aumentare', 'errore'); return; }
      p.caratteristiche = p.caratteristiche || {};
      const k = ctx.regDi(p).caratteristiche.find((x) => x.sigla === car);
      const base = p.caratteristiche[car];
      p.caratteristiche[car] = (base === '' || base == null ? n(k?.predefinito ?? 10) : n(base)) + 1;
      const liv = Number(el.dataset.liv);
      const voce = d.avanzamento.find((r) => r.tipo === 'livello' && r.livTot === liv);
      if (voce) voce.car = car; else d.avanzamento.push({ id: uid(), tipo: 'aumento', livTot: liv, car, quando: Date.now() });
      d.avanzamento.sort((a, b) => (a.tipo === 'partenza' ? -1 : b.tipo === 'partenza' ? 1 : a.livTot - b.livTot));
      ctx.salva();
      ctx.render();
      ctx.toast(`+1 a <b>${esc(NOMI_CAR[car])}</b> per il ${liv}° livello`);
    },
    'pf1-prestigio-vedi'(el) {
      const d = dati(ctx.personaggio(el.dataset.id));
      d.prestigio.vista = d.prestigio.vista === el.dataset.nome ? '' : el.dataset.nome;
      ctx.salva();
      ctx.render();
      if (d.prestigio.vista) document.querySelector('.pres-scheda')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    // Apre l'avanzamento guidato con la classe di prestigio già scelta
    'pf1-prestigio-prendi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const nome = el.dataset.nome;
      const esistente = d.classi.find((x) => nomeClasse(x.nome) === nome);
      if (!esistente) {
        const req = requisitiPrestigio(nome, p, d, calcola(p, ctx.regDi(p)));
        const daVerificare = req.filter((r) => r.esito === null).map((r) => `• ${r.etichetta}: ${r.testo}`);
        if (daVerificare.length && !confirm(`Prima di prendere ${nome}, verifica con il master questi requisiti:\n\n${daVerificare.join('\n')}\n\nLi soddisfi?`)) return;
      }
      apriSalita(p, esistente ? esistente.id : nome);
      ctx.render();
      document.querySelector('.salita')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    'pf1-prestigio-info'(el) {
      const nome = el.dataset.nome;
      const x = PRESTIGIO[nome];
      if (!x) return;
      apriInfo(`Classe di prestigio: ${nome}`, `<div class="info-fatti">
          ${fatto('Dado vita', x.dv ? 'd' + x.dv : '')}${fatto('Bonus di attacco base', BAB_TESTO[x.bab] || x.bab)}
          ${fatto('TS buoni', x.ts.split('').map((s) => TS_NOMI[s]).join(', '))}${fatto('Gradi per livello', x.gradi ? `${x.gradi} + INT` : '')}
          ${fatto('Fonte', x.fonte)}${x.nota ? fatto('Differenza', x.nota) : ''}
        </div>`, x.pagina || nome.replace(/ /g, '_'), (doc) => {
        // Introduzione e privilegi di classe (titolo + testo), senza tabelle
        const righe = blocchiTesto(doc);
        const i = righe.findIndex((r) => /^Privilegi di Classe/i.test(r));
        const intro = righe.slice(0, i > 0 ? i : 6).filter((r) => r.length > 60 && !/^(Ruolo|Allineamento|Dado Vita|Per aspirare)/i.test(r)).slice(0, 2);
        const privilegi = i > 0 ? righe.slice(i + 1).filter((r) => !/^Competenza nelle Armi/i.test(r)) : [];
        return [...intro, ...privilegi].join('\n\n');
      });
    },
    'pf1-livello-conferma'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p || !salita) return;
      const d = dati(p);
      const c = calcola(p, ctx.regDi(p));
      const a = anteprimaSalita(p, d, c);
      if (a.livTot > 20) return;
      if (a.caratteristica && !salita.car) { ctx.toast('Scegli prima la caratteristica da aumentare', 'errore'); return; }
      // Livello di classe (o nuova classe con progressione e abilità di classe)
      let cl = a.esistente;
      if (cl) cl.livello = n(cl.livello) + 1;
      else { cl = nuovaClasse(a.k || salita.classe, 1); d.classi.push(cl); }
      // Classe preferita e caratteristica
      if (salita.preferita === 'pf') d.pfCalc.preferita = n(d.pfCalc.preferita) + 1;
      if (salita.preferita === 'gradi') d.gradiExtra = n(d.gradiExtra) + 1;
      // Bonus di classe preferita alternativo della razza: un livello in più su quell'opzione
      const alt = String(salita.preferita || '').match(/^alt:(\d+)$/);
      if (alt && a.k && opzioniPreferite(d, a.k)[Number(alt[1])]) {
        d.preferitaAlt = d.preferitaAlt || {};
        const kk = chiavePref(a.k, Number(alt[1]));
        d.preferitaAlt[kk] = n(d.preferitaAlt[kk]) + 1;
      }
      if (a.caratteristica) {
        p.caratteristiche = p.caratteristiche || {};
        const k = ctx.regDi(p).caratteristiche.find((x) => x.sigla === salita.car);
        const base = p.caratteristiche[salita.car];
        p.caratteristiche[salita.car] = (base === '' || base == null ? n(k?.predefinito ?? 10) : n(base)) + 1;
      }
      // Nuova classe da incantatore: la sua voce negli incantesimi, con la tabella del wiki
      const k = nomeClasse(cl.nome);
      if (k && CLASSI[k]?.inc && !d.incantatori.some((x) => nomeClasse(x.classe) === k)) {
        const [car, tipo] = CLASSI[k].inc;
        d.incantatori.push({ id: uid(), classe: k, car, tipo, livello: 1, auto: !!TABELLE.classi[k], slot: { 0: { base: '' }, 1: { base: '' } }, incantesimi: [] });
      }
      // PF: se calcolati a mano, si aggiunge il guadagno ai PF massimi
      if (!d.pfCalc.auto && d.pf.max !== '') d.pf.max = n(d.pf.max) + a.pf;
      // Registro dell'avanzamento: tutte le scelte di questo livello (talenti e gradi si leggono poi dalle istantanee)
      d.avanzamento.push({
        id: uid(), tipo: 'livello', livTot: a.livTot, classe: k || cl.nome, livClasse: cl.livello, quando: Date.now(),
        pf: a.pf, dv: CLASSI[k]?.dv || n(cl.dv) || 8, metodoPf: d.pfCalc.metodo, cos: c.m.COS, preferita: salita.preferita || '',
        car: a.caratteristica ? salita.car : '', gradiDisponibili: a.gradi, talentiPrevisti: (a.talento ? 1 : 0) + a.talentiBonus,
        privilegi: a.privilegi.filter((x) => !x.sostituito).map((x) => x.nome), incantesimi: a.incantesimi,
        prima: salita.istantanea || istantanea(d),
      });
      p.campi = p.campi || {};
      p.campi.Livello = String(c.liv + 1);
      const promemoria = [`${a.gradi} gradi di abilità`, a.talento ? '1 talento' : '', a.talentiBonus ? `${a.talentiBonus} talento bonus` : '', a.incantesimi.length ? 'nuovi incantesimi' : ''].filter(Boolean).join(', ');
      salita = null;
      ctx.salva();
      ctx.render();
      ctx.toast(`⬆ <b>${esc(p.nome)}</b> è ora di ${c.liv + 1}° livello (${esc(k || cl.nome)} ${cl.livello}°). Da scegliere: ${esc(promemoria)}`);
    },
    'pf1-aggiungi-compagno'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const tipo = el.dataset.tipo;
      dati(p).compagni.push({ id: uid(), tipo, nome: '', specie: '', forma: tipo === 'eidolon' ? Object.keys(COMP.forme)[0] || '' : '', livello: '', carExtra: {}, carBase: {}, pfAttuali: '', note: '' });
      ctx.salva();
      ctx.render();
    },
    'pf1-oggetto-wiki'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const campo = document.getElementById(`scelta-oggetto-${el.dataset.id}`);
      const o = oggettoDi(campo?.value || '');
      if (!p || !o) { ctx.toast('Scrivi o scegli un oggetto magico dall\'elenco', 'errore'); return; }
      const d = dati(p);
      const [nome, tipo, slot, prezzo, peso] = o;
      const voce = { ...NUOVI.oggetti(), nome, peso: numeroDa(peso), note: [slot && slot !== 'Nessuno' ? `slot ${slot}` : '', prezzo === '-' ? tipo : prezzo].filter(Boolean).join(' · ') };
      const eff = effettiOggetto(nome);
      if (eff) {
        const b = { id: uid(), nome, attivo: true, effetti: eff.effetti.map((e) => ({ id: uid(), ...e })), ...(eff.permanente ? { permanente: true } : {}) };
        d.bonus.push(b);
        voce.bonusId = b.id;
        if (!eff.permanente) voce.dove = 'indossato'; // un oggetto magico con bonus si considera indossato (non i manuali: una volta letti, valgono sempre)
      }
      d.oggetti.push(voce);
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ <b>${esc(nome)}</b> aggiunto${eff ? ` · bonus attivo: ${esc(riassuntoBonus({ effetti: eff.effetti }))}${eff.nota ? ` (${esc(eff.nota)})` : ''}` : ''}`);
    },
    'pf1-merce'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = merceDi(document.getElementById(`scelta-merce-${el.dataset.id}`)?.value);
      if (!p || !x) { ctx.toast("Scrivi o scegli un oggetto dall'elenco dell'equipaggiamento", 'errore'); return; }
      const [gruppo, nome, costo, peso, dettagli, valore] = x;
      // Animali, trasporti e alloggi non si portano addosso: «A casa», così il loro peso non conta
      const fuori = /^(Animali|Trasporti|Alloggi)/.test(gruppo);
      dati(p).oggetti.push({ ...NUOVI.oggetti(), nome, peso: peso === '' ? '' : peso, valore, dove: fuori ? 'casa' : 'zaino',
        note: [valore === '' && costo ? `costo ${costo}` : '', dettagli].filter(Boolean).join(' · ') });
      ctx.salva();
      ctx.render();
      ctx.toast(`🎒 <b>${esc(nome)}</b> aggiunto agli oggetti${costo ? ` (${esc(costo)})` : ''}`);
    },
    'pf1-info-merce'(el) {
      const x = merceDi(document.getElementById(el.dataset.campo)?.value);
      if (!x) { ctx.toast("Scrivi o scegli un oggetto dall'elenco dell'equipaggiamento", 'errore'); return; }
      apriInfo(x[1], `<div class="info-fatti">${fatto('Gruppo', x[0])}${fatto('Costo', x[2])}${fatto('Peso', x[3] !== '' ? `${String(x[3]).replace('.', ',')} kg` : '')}${fatto('Regole', x[4])}${fatto('Manuale', x[6] || 'Manuale di Gioco')}</div>`,
        x[7], estraiMerce(x[1]));
    },
    'pf1-info-oggetto'(el) {
      const nome = el.dataset.nome || document.getElementById(el.dataset.campo)?.value || '';
      const o = oggettoDi(nome);
      if (!o) { ctx.toast('Scrivi o scegli un oggetto magico dall\'elenco', 'errore'); return; }
      const eff = effettiOggetto(o[0]);
      apriInfo(o[0], `<div class="info-fatti">${fatto('Tipo', o[1])}${fatto('Slot', o[2])}${fatto('Prezzo', o[3])}${fatto('Peso', o[4] !== '—' ? o[4] : '')}${fatto('Manuale', o[5])}${fatto('Bonus nella scheda', eff ? riassuntoBonus({ effetti: eff.effetti }) : '')}</div>`,
        paginaWiki(o[6] || o[0]), estraiIncantesimo);
    },
    'pf1-equip-wiki'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const lista = el.dataset.lista;
      const nome = document.getElementById(`scelta-${lista}-${el.dataset.id}`)?.value;
      const v = EQUIP[lista].find((x) => x[0] === nome);
      if (!p || !v) { ctx.toast('Scegli prima un oggetto dalla tendina', 'errore'); return; }
      const d = dati(p);
      const { gittata, ...valori } = lista === 'armi' ? daTabellaArma(v, d.taglia) : { ...daTabellaArmatura(v), gittata: '' };
      d[lista].push({ ...NUOVI[lista](), ...valori });
      ctx.salva();
      ctx.render();
      ctx.toast(`${lista === 'armi' ? '⚔' : '🛡'} <b>${esc(nome)}</b> aggiunt${lista === 'armi' ? 'a agli attacchi' : 'a all\'equipaggiamento'}${gittata ? ` · gittata ${esc(gittata)}` : ''}${v[1] === 'Attacchi Naturali' ? (v[2] === 'Secondario' ? ' · attacco naturale secondario: −5 per colpire e ½ FOR ai danni' : ' · attacco naturale primario') + ' (con un solo attacco naturale: FOR × 1,5, da scegliere a mano)' : ''}`);
    },
    'pf1-info-equip'(el) {
      const lista = el.dataset.lista;
      const nome = document.getElementById(`scelta-${lista}-${el.dataset.id}`)?.value;
      const v = EQUIP[lista].find((x) => x[0] === nome);
      if (!v) { ctx.toast('Scegli prima un oggetto dalla tendina', 'errore'); return; }
      const fatti = lista === 'armi'
        ? [['Categoria', `${v[1]} · ${v[2]}`], ['Costo', v[3]], ['Danni (P / M)', `${v[4]} / ${v[5]}`], ['Critico', v[6]], ['Gittata', v[7]], ['Peso', v[8]], ['Tipo', v[9]], ['Speciale', v[10]]]
        : [['Gruppo', v[1]], ['Costo', v[2]], ['Bonus', v[3]], ['Bonus DES max', v[4]], ['Penalità alla prova', v[5]], ['Fallimento incantesimi', v[6]], ['Velocità (9 m / 6 m)', `${v[7]} / ${v[8]}`], ['Peso', v[9]]];
      // Attacchi naturali: danni per tutte le taglie e la pagina delle regole
      if (v[1] === 'Attacchi Naturali') {
        const perTaglia = TAGLIE_NATURALI.map((t, i) => (v[11][i] ? `${t} ${v[11][i]}` : '')).filter(Boolean).join(' · ');
        apriInfo(nome, `<div class="info-fatti">${fatto('Tipo di attacco', v[2] === 'Secondario' ? 'Secondario: BAB −5, metà FOR ai danni' : 'Primario: BAB pieno, FOR piena ai danni')}${fatto('Danni per taglia', perTaglia)}${fatto('Tipo di danno', v[9])}${fatto('Un solo attacco naturale', 'BAB pieno e FOR × 1,5 ai danni')}</div>`,
          'Attacchi_Naturali', estraiIncantesimo);
        return;
      }
      apriInfo(nome, `<div class="info-fatti">${fatti.map(([k, x]) => fatto(k, x && x !== '—' ? x : '')).join('')}</div>`,
        paginaWiki(`${lista === 'armi' ? 'Armi' : 'Armature'}/${nome}`), estraiIncantesimo);
    },
    'pf1-archetipo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const cl = dati(p).classi.find((x) => x.id === el.dataset.classe);
      if (!cl) return;
      const lista = cl.archetipi = cl.archetipi || [];
      const i = lista.indexOf(el.dataset.nome);
      const gradi = GRADI_ARCHETIPO[nomeClasse(cl.nome)]?.[el.dataset.nome];
      if (i >= 0) { lista.splice(i, 1); if (gradi) cl.gradi = CLASSI[nomeClasse(cl.nome)]?.gradi ?? cl.gradi; }
      else {
        const nuovo = archetipoDi(cl, el.dataset.nome);
        const contro = sceltiClasse(cl).map((s) => [s[0], conflittoArchetipi(nuovo, s)]).find((x) => x[1]);
        if (contro) { ctx.toast(`<b>${esc(el.dataset.nome)}</b> non si combina con ${esc(contro[0])}: entrambi cambiano ${esc(contro[1])}`, 'errore'); ctx.render(); return; }
        lista.push(el.dataset.nome);
        if (gradi) cl.gradi = gradi;
      }
      ctx.salva();
      ctx.render();
    },
    'pf1-info-archetipo'(el) {
      const a = (ARCHETIPI[el.dataset.classe] || []).find((x) => x[0] === el.dataset.nome);
      if (!a) return;
      if (a[3]) { // archetipo tradotto: descrizione nostra e link alla fonte inglese
        apriInfo(`${a[0]} (${el.dataset.classe})`, `<div class="info-fatti">${a[1].map(([nome, L, sost, tipo]) => fatto(`${L ? L + '° ' : ''}${nome}`, sost ? `${tipo === 'm' ? 'modifica' : 'sostituisce'} ${sost}` : '—')).join('')}</div>
          ${a[3].testo.map(([t, x]) => `<p>${t ? `<b>${esc(t)}</b>. ` : ''}${esc(x)}</p>`).join('')}<p class="muto info-fonte">Traduzione da d20pfsrd.com (in inglese).</p>`, '', null, a[3].fonte);
        return;
      }
      apriInfo(`${a[0]} (${el.dataset.classe})`, `<div class="info-fatti">${a[1].map(([nome, L, sost, tipo]) => fatto(`${L ? L + '° ' : ''}${nome}`, sost ? `${tipo === 'm' ? 'modifica' : 'sostituisce'} ${sost}` : '—')).join('')}</div>`,
        paginaArchetipi(el.dataset.classe, a[0], a[2]), estraiArchetipo(a[0], a[2] ? 'H3' : 'H2'));
    },
    // Maestro del Sapere: prende o toglie un segreto (togliendolo si toglie anche ciò che aveva dato)
    'ms-segreto'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const ms = d.maestro;
      const nome = el.dataset.nome;
      const s = segretoMS(nome);
      if (!s) return;
      const i = ms.segreti.indexOf(nome);
      if (i >= 0) {
        if (!confirm(`Togliere il segreto «${nome}»? La scelta dei segreti normalmente non si cambia.`)) { ctx.render(); return; }
        ms.segreti.splice(i, 1);
        if (s[3] === 'gradi') ms.padronanza = '';
        if (s[3] === 'talento') d.capacita = d.capacita.filter((x) => x.segretoMS !== 'talento');
        if (s[3] === 'robustezza') d.capacita = d.capacita.filter((x) => x.segretoMS !== 'robustezza');
      } else {
        const liv = livMS(d);
        const c = calcola(p, ctx.regDi(p));
        if (s[0] > liv + c.m.INT) { ctx.toast(`«${esc(nome)}» richiede livello + INT almeno ${s[0]}`, 'errore'); ctx.render(); return; }
        if (ms.segreti.length >= segretiDisponibiliMS(liv)) { ctx.toast(`Hai già tutti i segreti del tuo livello (${segretiDisponibiliMS(liv)})`, 'errore'); ctx.render(); return; }
        ms.segreti.push(nome);
        if (s[3] === 'robustezza') d.capacita.push({ id: uid(), nome: 'Robustezza', tipo: 'Talento', descrizione: `Talento bonus (segreto Salute segreta, ${MS})`, segretoMS: 'robustezza' });
      }
      ctx.salva();
      ctx.render();
    },
    'ms-talento'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const input = el.closest('.ms-extra')?.querySelector('[data-ms-talento]');
      const t = TALENTI.talento((input?.value || '').trim());
      if (!t) { ctx.toast('Scrivi il nome di un talento dell\'elenco', 'errore'); return; }
      const s = statoTalento(t, p, d, calcola(p, ctx.regDi(p)));
      if (s.stato === 'no') { ctx.toast(`Non puoi prendere <b>${esc(t.nome)}</b>: manca ${esc(s.req.filter((r) => r.esito === false).map((r) => r.testo).join(', '))}`, 'errore'); return; }
      const extra = { descrizione: `Talento bonus (segreto Conoscenza pratica, ${MS})`, segretoMS: 'talento' };
      if (talentoConScelta(t.nome)) { apriSceltaTalento(p, t, { extra }); return; }
      d.capacita.push({ id: uid(), nome: t.nome, tipo: 'Talento', ...extra });
      ctx.salva();
      ctx.render();
      ctx.toast(`📚 <b>${esc(t.nome)}</b> aggiunto ai talenti`);
    },
    'ia-annulla'() { incAgg = null; document.getElementById('ia-overlay')?.remove(); },
    'ia-conferma'() {
      if (!incAgg) return;
      const p = ctx.personaggio(incAgg.pg);
      const d = dati(p);
      const inc = d.incantatori.find((x) => x.id === incAgg.inc);
      const ci = calcola(p, ctx.regDi(p)).incantatori.find((x) => x.id === inc?.id);
      if (!inc) return;
      const max = livMaxLancio(ci);
      const tetto = incAgg.modo === 'due' ? max - 1 : max;
      const quanti = incAgg.modo === 'due' ? 2 : 1;
      const codice = listaDi(inc);
      const scelte = [];
      for (const sc of incAgg.scelte.slice(0, quanti)) {
        const L = sc.livello === '' ? NaN : Number(sc.livello);
        const v = incantesimoDi(sc.nome);
        if (Number.isNaN(L) || !sc.nome.trim()) { ctx.toast(`Scegli livello e nome di ${quanti > 1 ? 'entrambi gli incantesimi' : 'un incantesimo'}`, 'errore'); return; }
        if (L > tetto) { ctx.toast(`Livello troppo alto: al massimo ${tetto}°`, 'errore'); return; }
        if (v && codice && v.livelli[codice] !== undefined && v.livelli[codice] !== L) { ctx.toast(`<b>${esc(v.nome)}</b> per ${esc(inc.classe)} è di ${v.livelli[codice]}° livello, non di ${L}°`, 'errore'); return; }
        scelte.push({ nome: v ? v.nome : sc.nome.trim(), livello: L });
      }
      if (quanti === 2 && norm(scelte[0].nome) === norm(scelte[1].nome)) { ctx.toast('Scegli due incantesimi diversi', 'errore'); return; }
      const talento = { id: uid(), nome: NOME_INC_AGGIUNTIVI, tipo: 'Talento', incAggiuntivi: { inc: inc.id, scelte },
        descrizione: `${inc.classe}: ${scelte.map((s) => `${s.nome} (${s.livello}°)`).join(', ')}` };
      d.capacita.push(talento);
      inc.incantesimi = inc.incantesimi || [];
      for (const s of scelte) inc.incantesimi.push({ id: uid(), nome: s.nome, livello: s.livello, preparati: '', lanciati: 0, note: NOME_INC_AGGIUNTIVI, talentoId: talento.id });
      incAgg = null;
      document.getElementById('ia-overlay')?.remove();
      ctx.salva();
      ctx.render();
      ctx.toast(`🎖 <b>${NOME_INC_AGGIUNTIVI}</b>: ${esc(scelte.map((s) => `${s.nome} (${s.livello}°)`).join(', '))} tra gli incantesimi conosciuti di ${esc(inc.classe)}`);
    },
    'pf1-prendi-talento'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const t = TALENTI.talento(el.dataset.nome);
      if (!p || !t) return;
      const d = dati(p);
      const s = statoTalento(t, p, d, calcola(p, ctx.regDi(p)));
      if (s.stato === 'no') { ctx.toast(`Non puoi prendere <b>${esc(t.nome)}</b>: manca ${esc(s.req.filter((r) => r.esito === false).map((r) => r.testo).join(', '))}`, 'errore'); return; }
      const rip = puoRiprendere(d, t.nome);
      if (!rip.ok) { ctx.toast(rip.max ? `<b>${esc(t.nome)}</b> è già preso ${rip.volte} volte: è il massimo` : `<b>${esc(t.nome)}</b> è già tra i talenti e non si può prendere più di una volta`, 'errore'); return; }
      // Incantesimi Aggiuntivi: prima si sceglie cosa si aggiunge (classe, livello, incantesimi)
      if (norm(t.nome) === norm(NOME_INC_AGGIUNTIVI)) { apriIncAggiuntivi(p); return; }
      // Abilità Focalizzata: si chiede l'abilità (se non arriva già scelta, es. dai talenti della stirpe)
      if (talentoConScelta(t.nome)) {
        const gia = el.dataset.scelta && scelteTalento(p, t).flatMap(([, l]) => l).find((a) => norm(a) === norm(el.dataset.scelta));
        if (gia) prendiTalentoConScelta(p, t, gia); else apriSceltaTalento(p, t);
        return;
      }
      d.capacita.push({ id: uid(), nome: t.nome, tipo: 'Talento', descrizione: '' });
      ctx.salva();
      ctx.render();
      if (rip.volte) { ctx.toast(`🎖 <b>${esc(t.nome)}</b> preso di nuovo: ora ${rip.volte + 1} volte`); return; }
      const scelta = /\((?:arma|abilit|scuola|scelt)/i.test(t.prerequisiti) || (/Focalizzat|Specializzazione|Critico Migliorato|Competenza nelle Armi (?:da Guerra|Esotiche)/i.test(t.nome) && !/^Scudo Focalizzato/i.test(t.nome));
      ctx.toast(`🎖 <b>${esc(t.nome)}</b> aggiunto ai talenti${s.stato === 'forse' ? ' · controlla i prerequisiti in giallo' : ''}${scelta ? ' · scrivi la scelta tra parentesi, es. (spada lunga)' : ''}${/^doppio percorso/.test(norm(t.nome)) ? ' · scegli il secondo percorso nella sezione Mitico' : ''}`);
    },
    'pf1-scelta-talento-ok'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const t = TALENTI.talento(el.dataset.nome);
      const abil = document.getElementById('st-abilita')?.value;
      if (!p || !t) return;
      if (!abil) { ctx.toast(`Scegli prima ${PAROLE_SCELTA[talentoConScelta(t.nome)?.tipo]?.voce || 'la voce'}`, 'errore'); return; }
      const opz = sceltaInCorso?.pg === p.id ? sceltaInCorso : {};
      if (prendiTalentoConScelta(p, t, abil, opz)) { document.getElementById('st-overlay')?.remove(); sceltaInCorso = null; }
    },
    'pf1-scelta-talento-annulla'() { document.getElementById('st-overlay')?.remove(); sceltaInCorso = null; },
    // Talento con scelta già in scheda ma senza la scelta (scritto a mano o da una versione vecchia): si chiede ora
    'pf1-talento-scegli'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const x = p && dati(p).capacita.find((y) => y.id === el.dataset.cap);
      const t = x && (TALENTI.talento(x.nome) || TALENTI.talento(x.nome.replace(/\s*\([^)]*\)\s*$/, '')));
      if (t && talentoConScelta(t.nome)) apriSceltaTalento(p, t, { sostituisci: x.id });
    },
    // Riga dei talenti: apre e chiude i campi per cambiare nome, tipo e nota
    'pf1-cap-modifica'(el) {
      const k = el.dataset.cap;
      if (capInModifica.has(k)) capInModifica.delete(k); else capInModifica.add(k);
      capAperte.add(k);
      ctx.render();
    },
    'pf1-info-scoperta-arcana'(el) { infoScopertaArcana(el.dataset.nome); },
    'pf1-talento-scelto'(el) {
      const nome = document.getElementById(el.dataset.sel)?.value;
      if (!nome) { ctx.toast('Scegli prima un talento dal menu', 'errore'); return; }
      // Scoperta arcana del mago (sottomenu dei talenti)
      if (nome.startsWith('SA:')) {
        if (el.dataset.soloInfo) infoScopertaArcana(nome.slice(3)); else prendiScopertaArcana(ctx.personaggio(el.dataset.id), nome.slice(3));
        return;
      }
      if (el.dataset.soloInfo) azioni['pf1-info-talento']({ dataset: { nome } });
      else azioni['pf1-prendi-talento']({ dataset: { id: el.dataset.id, nome } });
    },
    'pf1-info-talento'(el) {
      const t = TALENTI.talento(el.dataset.nome);
      if (!t) return;
      apriInfo(t.nome, `<div class="info-fatti">${fatto('Tipo', t.tipi.join(', '))}${fatto('Prerequisiti', t.prerequisiti || 'nessuno')}${fatto('Nome originale', t.en)}${fatto('Manuale', t.manuale)}</div>`,
        paginaWiki(t.pagina), estraiIncantesimo);
    },
    'pf1-aggiungi-inc'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      if (!inc) return;
      const libro = libroDi(inc);
      if (libro) {
        scriviNelLibro(inc, el.dataset.nome, Number(el.dataset.livello));
        ctx.salva();
        ctx.render();
        ctx.toast(`📖 <b>${esc(el.dataset.nome)}</b> scritto nel ${esc(libro[0].toLowerCase())}`);
        return;
      }
      aggiungiIncantesimo(p, inc, el.dataset.nome, Number(el.dataset.livello));
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ <b>${esc(el.dataset.nome)}</b> aggiunto agli incantesimi di ${el.dataset.livello}° livello`);
    },
    'pf1-libro-prepara'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const inc = dati(p).incantatori.find((x) => x.id === el.dataset.inc);
      const s = inc?.libro?.find((x) => x.id === el.dataset.libro);
      if (!s) return;
      const gia = (inc.incantesimi || []).find((x) => norm(x.nome) === norm(s.nome));
      const no = motivoNoPrep(p, inc, n(s.livello), s.nome);
      if (no) { ctx.toast(`Non puoi preparare <b>${esc(s.nome)}</b>: ${esc(no)}`, 'errore'); return; }
      if (gia) gia.preparati = n(gia.preparati) + 1;
      else aggiungiIncantesimo(p, inc, s.nome, n(s.livello));
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ <b>${esc(s.nome)}</b> preparato${gia ? ` (${gia.preparati} copie)` : ''}`);
    },
    'pf1-libro-trucchetti'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const inc = d.incantatori.find((x) => x.id === el.dataset.inc);
      const codice = inc && listaDi(inc);
      if (!codice) return;
      const opposte = (d.mago?.opposte || []).filter(Boolean);
      let quanti = 0;
      for (const v of INCANTESIMI.values()) if (v.livelli[codice] === 0 && !opposte.includes(v.base) && scriviNelLibro(inc, v.nome, 0)) quanti++;
      ctx.salva();
      ctx.render();
      ctx.toast(`📖 ${quanti} trucchetti scritti nel libro`);
    },
    'pf1-info-inc'(el) {
      const v = incantesimoDi(el.dataset.nome);
      if (!v) return;
      apriInfo(v.nome, `<div class="info-fatti">${fatto('Scuola', v.scuola)}${fatto('Livello', livelliTesto(v))}${datiTecnici(v.nome).map(([e, x]) => fatto(e, x)).join('')}</div>`, paginaWiki(v.pagina), estraiIncantesimo);
    },
    'pf1-prepara-dominio'(el) {
      const p = ctx.personaggio(el.dataset.id);
      const d = dati(p);
      const inc = d.incantatori.find((x) => nomeClasse(x.classe) === el.dataset.classe);
      if (!inc) { ctx.toast(`Aggiungi prima la classe da incantatore (${esc(el.dataset.classe)}) nella sezione Incantesimi`, 'errore'); return; }
      const no = motivoNoPrep(p, inc, Number(el.dataset.livello), el.dataset.nome, true);
      if (no) { ctx.toast(`Non puoi preparare <b>${esc(el.dataset.nome)}</b>: ${esc(no)}`, 'errore'); return; }
      inc.incantesimi = inc.incantesimi || [];
      inc.incantesimi.push({ id: uid(), nome: el.dataset.nome, livello: Number(el.dataset.livello), preparati: inc.tipo === 'preparati' ? 1 : '', lanciati: 0, note: 'dominio' });
      ctx.salva();
      ctx.render();
      ctx.toast(`✨ <b>${esc(el.dataset.nome)}</b> aggiunto agli incantesimi di ${el.dataset.livello}° livello`);
    },
  };

  const moduli = {
    'pf1-capacita'(f) {
      const p = ctx.personaggio(f.get('pg'));
      // Un talento del wiki scritto a mano segue le stesse regole dell'elenco: senza prerequisiti non si prende
      const t = f.get('tipo') === 'Talento' ? TALENTI.talento(f.get('nome')) || TALENTI.talento(f.get('nome').replace(/\s*\([^)]*\)\s*$/, '')) : null;
      if (t) {
        const s = statoTalento(t, p, dati(p), calcola(p, ctx.regDi(p)));
        if (s.stato === 'no') { ctx.toast(`Non puoi prendere <b>${esc(t.nome)}</b>: manca ${esc(s.req.filter((r) => r.esito === false).map((r) => r.testo).join(', '))}`, 'errore'); return; }
        if (norm(t.nome) === norm(NOME_INC_AGGIUNTIVI)) { apriIncAggiuntivi(p); return; }
        // Talento con una scelta (arma, abilità, scuola): se è scritta tra parentesi si controlla, altrimenti si chiede
        const spec = talentoConScelta(t.nome);
        if (spec) {
          const scritta = sceltaTalento(f.get('nome'));
          if (!scritta) { apriSceltaTalento(p, t); return; }
          const nota = scelteTalento(p, t).flatMap(([, l]) => l).find((x) => norm(x) === norm(scritta));
          if (!nota && spec.richiede) { ctx.toast(`Per <b>${esc(t.nome)} (${esc(scritta)})</b> serve prima ${esc(spec.richiede.join(', '))} sulla stessa ${spec.tipo === 'scuola' ? 'scuola' : 'arma'}`, 'errore'); return; }
          prendiTalentoConScelta(p, t, nota || scritta);
          return;
        }
      }
      const nuova = { id: uid(), nome: f.get('nome').trim(), tipo: f.get('tipo'), descrizione: '' };
      dati(p).capacita.push(nuova);
      if (!t) capInModifica.add(nuova.id); // capacità scritta a mano: subito il campo per la sua descrizione
      ctx.salva();
      ctx.render();
    },
    'pf1-incantesimo'(f) {
      const p = ctx.personaggio(f.get('pg'));
      const inc = dati(p).incantatori.find((x) => x.id === f.get('inc'));
      // Se il nome è nell'elenco della classe, nome esatto e livello vengono dal wiki
      const v = incantesimoDi(f.get('nome'));
      const L = v?.livelli[listaDi(inc)];
      // Un incantesimo della lista di un livello non ancora accessibile non si aggiunge
      if (L !== undefined) {
        const ci = calcola(p, ctx.regDi(p)).incantatori.find((x) => x.id === inc.id);
        if (!livelliAccessibili(inc, ci).has(L)) {
          ctx.toast(`<b>${esc(v.nome)}</b> è di ${L}° livello per ${esc(inc.classe)}: non ancora accessibile`, 'errore');
          return;
        }
      }
      const nome = v && L !== undefined ? v.nome : f.get('nome').trim();
      // Chi ha un libro prepara solo quello che c'è scritto
      const libro = libroDi(inc);
      if (libro && !nelLibro(inc, nome)) { ctx.toast(`<b>${esc(nome)}</b> non è nel ${esc(libro[0].toLowerCase())}: scrivilo prima lì`, 'errore'); return; }
      const no = motivoNoPrep(p, inc, L !== undefined ? L : Math.min(9, Math.max(0, n(f.get('livello')))), nome);
      if (no) { ctx.toast(`Non puoi preparare <b>${esc(nome)}</b>: ${esc(no)}`, 'errore'); return; }
      aggiungiIncantesimo(p, inc, nome, L !== undefined ? L : Math.min(9, Math.max(0, n(f.get('livello')))));
      ctx.salva();
      ctx.render();
    },
    'pf1-libro'(f) {
      const p = ctx.personaggio(f.get('pg'));
      const inc = dati(p).incantatori.find((x) => x.id === f.get('inc'));
      if (!inc) return;
      const v = incantesimoDi(f.get('nome'));
      const L = v?.livelli[listaDi(inc)];
      if (L !== undefined) {
        const ci = calcola(p, ctx.regDi(p)).incantatori.find((x) => x.id === inc.id);
        if (!livelliAccessibili(inc, ci).has(L)) { ctx.toast(`<b>${esc(v.nome)}</b> è di ${L}° livello per ${esc(inc.classe)}: non ancora accessibile`, 'errore'); return; }
      }
      const nome = v && L !== undefined ? v.nome : f.get('nome').trim();
      if (scriviNelLibro(inc, nome, L !== undefined ? L : Math.min(9, Math.max(0, n(f.get('livello')))))) {
        ctx.salva();
        ctx.render();
      } else ctx.toast(`<b>${esc(nome)}</b> è già nel ${esc(libroDi(inc)[0].toLowerCase())}`);
    },
  };
  function scriviNelLibro(inc, nome, livello) {
    inc.libro = inc.libro || [];
    if (inc.libro.some((s) => norm(s.nome) === norm(nome))) return false;
    inc.libro.push({ id: uid(), nome, livello });
    return true;
  }

  // Aggiunge al regolamento PF1 le Conoscenze mancanti nelle versioni precedenti
  function migraRegolamento(r) {
    const nomi = new Set(r.abilita.map((a) => a.nome));
    let aggiunte = false;
    for (const nome of KT) if (!nomi.has(nome)) { r.abilita.push({ nome, car: 'INT', predefinito: '' }); aggiunte = true; }
    if (aggiunte) r.abilita.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  }

  // =====================================================================
  // Interfaccia verso app.js
  // =====================================================================
  // ---- Mostri personalizzati (regole «Creazione Mostri» del wiki, dati in src/pf1-creazione-mostri.js) ----
  const CM = window.PF1_CREAZIONE_MOSTRI || null;
  const NUOVO_MOSTRO = () => ({
    gs: '1', tipo: 'Umanoide', taglia: 'Media', dv: '', ruolo: 'combattente', allineamento: '', velocita: '', difese: '', tesoro: 'medio',
    car: { FOR: 10, DES: 10, COS: 10, INT: 10, SAG: 10, CAR: 10 }, tsScelti: [], naturale: '', armatura: '', scudo: '', deviazione: '',
    attacchi: [{ id: uid(), nome: 'Schianto', tipo: 'mischia', dadi: '1d6', bonusColpire: '', bonusDanni: '', secondario: false }],
    capacita: [],
  });
  const valoreGs = (g) => (g === '1/2' ? 0.5 : n(g));
  const mediaDadi = (espr) => {
    const m = String(espr || '').replace(/\s/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
    if (!m) return n(espr);
    return Math.floor((n(m[1]) || 1) * (CM?.MEDIA_DADO[n(m[2])] ?? (n(m[2]) + 1) / 2)) + n(m[3]);
  };
  function calcolaMostroCreato(x, nome = '') {
    const T = CM.TIPI[x.tipo] || CM.TIPI.Umanoide;
    const st = CM.STATISTICHE[x.gs] || CM.STATISTICHE['1'];
    const iGs = Math.max(0, CM.GS.indexOf(x.gs));
    const tabDv = CM.DV_PER_TIPO[x.tipo] || CM.DV_PER_TIPO.Umanoide;
    const dvSugg = tabDv[Math.min(20, iGs)];
    const dv = Math.max(1, n(x.dv) || dvSugg);
    const car = x.car || {};
    const senza = (s) => car[s] === '' || car[s] == null || car[s] === '—';
    const mod = (s) => (senza(s) ? 0 : Math.floor((n(car[s]) - 10) / 2));
    const tg = CM.TAGLIE[x.taglia] || CM.TAGLIE.Media;
    const modTaglia = tg[5];
    // PF: media del dado per DV + COS (i non morti usano il Carisma, i costrutti non hanno Costituzione)
    const modPf = x.tipo === 'Non Morto' ? mod('CAR') : x.tipo === 'Costrutto' ? 0 : mod('COS');
    const pf = Math.max(1, Math.floor(dv * CM.MEDIA_DADO[T.dado]) + dv * modPf);
    const bab = T.bab === 'veloce' ? dv : T.bab === 'medio' ? Math.floor((dv * 3) / 4) : Math.floor(dv / 2);
    const buoni = typeof T.ts === 'number' ? (x.tsScelti || []).slice(0, T.ts) : T.ts.split('').filter(Boolean);
    const tsBase = (k) => (buoni.includes(k) ? 2 + Math.floor(dv / 2) : Math.floor(dv / 3));
    const ts = { T: tsBase('T') + (x.tipo === 'Non Morto' ? mod('CAR') : mod('COS')), R: tsBase('R') + mod('DES'), V: tsBase('V') + mod('SAG') };
    const ca = 10 + mod('DES') + n(x.naturale) + n(x.armatura) + n(x.scudo) + n(x.deviazione) + modTaglia;
    const contatto = 10 + mod('DES') + n(x.deviazione) + modTaglia;
    const impreparato = ca - Math.max(0, mod('DES'));
    // Attacchi: mischia con FOR, distanza con DES; i secondari hanno −5 e metà FOR ai danni
    const attacchi = (x.attacchi || []).map((a) => {
      const dist = a.tipo === 'distanza';
      const colpo = bab + (dist ? mod('DES') : mod('FOR')) + modTaglia + n(a.bonusColpire) - (a.secondario ? 5 : 0);
      const bDanni = a.bonusDanni !== '' && a.bonusDanni != null ? n(a.bonusDanni) : dist ? 0 : a.secondario ? Math.floor(mod('FOR') / 2) : mod('FOR');
      const dadi = String(a.dadi || '1d4').replace(/\s/g, '');
      const espr = `${dadi}${bDanni ? (bDanni > 0 ? '+' : '') + bDanni : ''}`;
      return { ...a, colpo, espr, media: Math.max(1, mediaDadi(dadi) + bDanni) };
    });
    const danni = attacchi.reduce((t, a) => t + a.media, 0);
    const migliore = attacchi.length ? Math.max(...attacchi.map((a) => a.colpo)) : null;
    const cdDi = (k) => 10 + Math.floor(dv / 2) + mod(k || 'COS');
    const capacita = (x.capacita || []).map((k) => ({ ...k, cd: k.ts ? cdDi(k.car) : null }));
    const cdMax = capacita.filter((k) => k.cd != null).reduce((t, k) => Math.max(t, k.cd), 0) || null;
    const conInt = !senza('INT') && n(car.INT) > 0;
    const talenti = conInt ? 1 + Math.floor((dv - 1) / 2) : 0;
    const gradi = conInt ? Math.max(1, T.gradi + mod('INT')) * dv : 0;
    const peMo = CM.PE_MO[x.gs] || CM.PE_MO['1'];
    const velSugg = ['Piccolissima', 'Minuta', 'Minuscola', 'Piccola'].includes(x.taglia) ? '6 m' : ['Grande', 'Enorme', 'Mastodontica', 'Colossale'].includes(x.taglia) ? '12 m' : '9 m';
    // Confronto con le linee guida del GS
    const g = valoreGs(x.gs);
    const avvisi = [];
    if (tg[0] !== '' && g < tg[0]) avvisi.push(`Una creatura ${x.taglia} di solito ha almeno GS ${tg[0]}.`);
    if (tg[1] !== '' && g > tg[1]) avvisi.push(`Una creatura ${x.taglia} di solito non supera GS ${tg[1]}.`);
    if (Math.abs(ca - st.ca) > 5) avvisi.push(`La CA si discosta di più di 5 dalla media (${st.ca}): il GS potrebbe essere sbagliato.`);
    const confr = (valore, atteso, tolleranza) => {
      if (valore == null) return { stato: '', diff: '' };
      const d = valore - atteso;
      return { stato: Math.abs(d) <= tolleranza ? 'ok' : Math.abs(d) <= tolleranza * 2 ? 'vicino' : 'lontano', diff: d };
    };
    const attAtteso = x.ruolo === 'incantatore' ? st.attMin : st.attMagg;
    const confronti = [
      ['Punti ferita', pf, `${st.pf}`, confr(pf, st.pf, Math.max(3, Math.round(st.pf * 0.15)))],
      ['Classe Armatura', ca, `${st.ca}`, confr(ca, st.ca, 1)],
      [x.ruolo === 'incantatore' ? 'Attacco (minore)' : 'Attacco (maggiore)', migliore, `${attAtteso >= 0 ? '+' : ''}${attAtteso}`, confr(migliore, attAtteso, 1)],
      ['Danno medio (tutti gli attacchi)', attacchi.length ? danni : null, `${st.danniBasso}–${st.danniAlto}`, attacchi.length ? (danni >= st.danniBasso && danni <= st.danniAlto ? { stato: 'ok', diff: 0 } : confr(danni, danni < st.danniBasso ? st.danniBasso : st.danniAlto, Math.max(2, Math.round(st.danniAlto * 0.1)))) : { stato: '', diff: '' }],
      [x.ruolo === 'incantatore' ? 'CD capacità (primaria)' : 'CD capacità (secondaria)', cdMax, `${x.ruolo === 'incantatore' ? st.cdPrim : st.cdSec}`, confr(cdMax, x.ruolo === 'incantatore' ? st.cdPrim : st.cdSec, 1)],
      ...['T', 'R', 'V'].map((k) => [`TS ${{ T: 'Tempra', R: 'Riflessi', V: 'Volontà' }[k]} (${buoni.includes(k) ? 'buono' : 'scarso'})`, ts[k], `${buoni.includes(k) ? st.tsBuono : st.tsScarso}`, confr(ts[k], buoni.includes(k) ? st.tsBuono : st.tsScarso, 1)]),
    ];
    const s = (v) => (v >= 0 ? `+${v}` : String(v));
    const stringa = (lista) => lista.map((a) => `${a.nome || 'attacco'} ${s(a.colpo)} (${a.espr})`).join(', ');
    const bmc = bab + mod('FOR') - modTaglia;
    const dmc = 10 + bab + mod('FOR') + mod('DES') - modTaglia;
    const pfEspr = `${dv}d${T.dado}${dv * modPf ? (dv * modPf > 0 ? '+' : '') + dv * modPf : ''}`;
    // Stesso formato dei mostri del bestiario: così tracker e scheda li usano allo stesso modo
    const riga = [nome, x.gs, peMo[0], x.tipo, x.taglia, x.allineamento || '', mod('DES'), 0, ca, contatto, impreparato, pf, pfEspr,
      [ts.T, ts.R, ts.V], x.difese || '', x.velocita || velSugg, stringa(attacchi.filter((a) => a.tipo !== 'distanza')), stringa(attacchi.filter((a) => a.tipo === 'distanza')),
      ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k) => (senza(k) ? null : n(car[k]))), bab, bmc, dmc, ''];
    riga.personalizzato = true;
    return { T, st, dv, dvSugg, pf, bab, ts, buoni, ca, contatto, impreparato, attacchi, danni, migliore, capacita, cdDi, talenti, gradi, peMo, velSugg, avvisi, confronti, bmc, dmc, modTaglia, mod, riga, pfEspr };
  }
  // I mostri creati nelle schede valgono come voci del bestiario (dopo quelli ufficiali)
  function mostroPersonalizzato(nome) {
    if (!CM || !nome) return null;
    const p = (ctx.mostriCreati?.() || []).find((x) => norm(x.nome) === norm(nome));
    return p ? calcolaMostroCreato(p.creatoMostro, p.nome).riga : null;
  }

  function editorMostro(p) {
    if (!CM) return '<p class="muto">Regole di creazione non caricate.</p>';
    const x = p.creatoMostro;
    const v = calcolaMostroCreato(x, p.nome);
    const id = p.id;
    const M = (perc, val, extra = '') => `<input data-mc="${esc(perc)}" data-id="${id}" value="${esc(val ?? '')}" ${extra}>`;
    const N = (perc, val, extra = '') => M(perc, val, `type="number" data-tipo="numero" ${extra}`);
    const S = (perc, lista, val) => `<select data-mc="${esc(perc)}" data-id="${id}">${opz(lista, val)}</select>`;
    const s = (n2) => (n2 >= 0 ? `+${n2}` : String(n2));
    const T = v.T;
    const sceltaTs = typeof T.ts === 'number' ? `<div class="pf-riga"><span class="muto">TS buoni (${T.ts === 2 ? 'due' : 'uno'} a scelta):</span>${['T', 'R', 'V'].map((k) => `<label class="pf-chk"><input type="checkbox" data-azione="mc-ts" data-id="${id}" data-k="${k}" ${(x.tsScelti || []).includes(k) ? 'checked' : ''}> ${{ T: 'Tempra', R: 'Riflessi', V: 'Volontà' }[k]}</label>`).join('')}</div>` : '';
    const car = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'].map((k) => `<label class="mc-car"><span>${k}</span>${M(`car|${k}`, x.car?.[k], 'class="mini" placeholder="—" title="Vuoto o — = nessun punteggio"')}<small class="muto">${x.car?.[k] === '' || x.car?.[k] == null ? '' : s(v.mod(k))}</small></label>`).join('');
    const attacchi = (x.attacchi || []).map((a, i) => {
      const r = v.attacchi[i];
      return `<div class="pf-riga mc-riga">
        ${M(`attacchi|${i}|nome`, a.nome, 'placeholder="Nome (es. Morso)" class="pf-largo"')}
        ${S(`attacchi|${i}|tipo`, [['mischia', 'Mischia'], ['distanza', 'Distanza']], a.tipo)}
        <label>Danni ${M(`attacchi|${i}|dadi`, a.dadi, 'class="pf-corto" placeholder="1d6"')}</label>
        <label title="Vuoto = FOR (mischia) o nulla (distanza)">Bonus danni ${N(`attacchi|${i}|bonusDanni`, a.bonusDanni, 'class="mini" placeholder="auto"')}</label>
        <label title="Talenti, armi magiche…">Bonus colpire ${N(`attacchi|${i}|bonusColpire`, a.bonusColpire, 'class="mini" placeholder="0"')}</label>
        <label class="pf-chk" title="Attacco naturale secondario: −5 a colpire, metà FOR ai danni"><input type="checkbox" data-mc="attacchi|${i}|secondario" data-id="${id}" ${a.secondario ? 'checked' : ''}> secondario</label>
        <b>${s(r.colpo)} (${esc(r.espr)})</b> <small class="muto">media ${r.media}</small>
        <button class="btn-x" data-azione="mc-togli" data-id="${id}" data-lista="attacchi" data-i="${i}" title="Togli">×</button></div>`;
    }).join('');
    const capacita = (x.capacita || []).map((k, i) => `<div class="pf-riga mc-riga">
        ${M(`capacita|${i}|nome`, k.nome, 'placeholder="Capacità speciale (es. Arma a soffio 6d6 fuoco)" class="pf-largo"')}
        <label>TS ${S(`capacita|${i}|ts`, [['', 'nessuno'], ['Tempra', 'Tempra'], ['Riflessi', 'Riflessi'], ['Volontà', 'Volontà']], k.ts || '')}</label>
        <label title="Caratteristica della CD (di solito COS o CAR)">CD su ${S(`capacita|${i}|car`, ['COS', 'CAR', 'INT', 'SAG', 'DES', 'FOR'].map((c2) => [c2, c2]), k.car || 'COS')}</label>
        ${v.capacita[i].cd != null ? `<b>CD ${v.capacita[i].cd}</b>` : ''}
        <button class="btn-x" data-azione="mc-togli" data-id="${id}" data-lista="capacita" data-i="${i}" title="Togli">×</button></div>`).join('');
    const confronti = v.confronti.map(([voce, valore, atteso, c2]) => `<tr class="mc-${c2.stato}">
        <td>${esc(voce)}</td><td><b>${valore == null ? '—' : esc(String(valore))}</b></td><td>${esc(atteso)}</td>
        <td>${c2.stato === 'ok' ? '✓ in linea' : c2.stato === 'vicino' ? `≈ ${c2.diff > 0 ? '+' : ''}${c2.diff}` : c2.stato === 'lontano' ? `⚠ ${c2.diff > 0 ? '+' : ''}${c2.diff}` : ''}</td></tr>`).join('');
    const tg = CM.TAGLIE[x.taglia] || CM.TAGLIE.Media;
    return `<div class="mc-editor">
      <div class="pf-riga">
        <label>GS ${S('gs', CM.GS.map((g) => [g, g]), x.gs)}</label>
        <label>Tipo ${S('tipo', Object.keys(CM.TIPI).map((t) => [t, t]), x.tipo)}</label>
        <label>Taglia ${S('taglia', Object.keys(CM.TAGLIE).map((t) => [t, t]), x.taglia)}</label>
        <label title="Combattente: si confronta con l'attacco maggiore e la CD secondaria; incantatore: attacco minore e CD primaria">Ruolo ${S('ruolo', [['combattente', 'Combatte con le armi'], ['incantatore', 'Usa incantesimi/capacità']], x.ruolo)}</label>
        <label>Dadi Vita ${N('dv', x.dv, `class="mini" min="1" placeholder="${v.dvSugg}"`)}</label>
        <span class="muto">d${T.dado} · BAB ${T.bab} (${s(v.bab)}) · suggeriti ${v.dvSugg} DV per un ${esc(x.tipo)} di GS ${esc(x.gs)}</span>
        <label>Allineamento ${M('allineamento', x.allineamento, 'class="pf-corto" placeholder="es. CM"')}</label>
      </div>
      <h4>Caratteristiche <button class="btn-mini" data-azione="mc-taglia" data-id="${id}" title="FOR ${tg[2]}, DES ${tg[3]}, COS ${tg[4]}">valori base per ${esc(x.taglia)}</button></h4>
      <div class="mc-car-griglia">${car}</div>
      ${sceltaTs}
      <h4>Difese</h4>
      <div class="pf-riga">
        <label>Armatura naturale ${N('naturale', x.naturale, 'class="mini" min="0"')}</label>
        <label>Armatura ${N('armatura', x.armatura, 'class="mini" min="0"')}</label>
        <label>Scudo ${N('scudo', x.scudo, 'class="mini" min="0"')}</label>
        <label>Deviazione ${N('deviazione', x.deviazione, 'class="mini" min="0"')}</label>
        <span>CA <b>${v.ca}</b>, contatto ${v.contatto}, impreparato ${v.impreparato} · PF <b>${v.pf}</b> (${esc(v.pfEspr)}) · TS Tem ${s(v.ts.T)}, Rif ${s(v.ts.R)}, Vol ${s(v.ts.V)}</span>
      </div>
      <div class="pf-riga"><label class="pf-largo">Difese speciali ${M('difese', x.difese, 'placeholder="RD 5/magia, resistenza al fuoco 10, immunità…" class="pf-largo"')}</label>
        <label>Velocità ${M('velocita', x.velocita, `class="pf-corto" placeholder="${v.velSugg}"`)}</label></div>
      <h4>Attacchi <small class="muto">danno medio totale ${v.danni}</small></h4>
      ${attacchi || '<p class="muto">Nessun attacco.</p>'}
      <div class="pf-piede"><button class="btn-piccolo" data-azione="mc-aggiungi" data-id="${id}" data-lista="attacchi">+ Attacco</button></div>
      <h4>Capacità speciali <small class="muto">CD = 10 + ½ DV + caratteristica</small></h4>
      ${capacita}
      <div class="pf-piede"><button class="btn-piccolo" data-azione="mc-aggiungi" data-id="${id}" data-lista="capacita">+ Capacità</button></div>
      <h4>Confronto con le linee guida per GS ${esc(x.gs)}</h4>
      <table class="mc-confronto"><thead><tr><th>Statistica</th><th>Il tuo mostro</th><th>Media GS ${esc(x.gs)}</th><th></th></tr></thead><tbody>${confronti}</tbody></table>
      ${v.avvisi.map((a) => `<p class="oltre pf-aiuto">⚠ ${esc(a)}</p>`).join('')}
      <div class="mc-riepilogo">
        <span>Iniziativa <b>${s(v.mod('DES'))}</b></span><span>BAB <b>${s(v.bab)}</b></span><span>BMC <b>${s(v.bmc)}</b> · DMC <b>${v.dmc}</b></span>
        <span>Talenti <b>${v.talenti}</b></span><span>Gradi di abilità <b>${v.gradi}</b></span>
        <span>PE <b>${v.peMo[0].toLocaleString('it-IT')}</b></span>
        <span>Tesoro ${S('tesoro', [['lento', 'lento'], ['medio', 'medio'], ['veloce', 'veloce']], x.tesoro || 'medio')} <b>${v.peMo[{ lento: 1, medio: 2, veloce: 3 }[x.tesoro || 'medio']].toLocaleString('it-IT')} mo</b></span>
      </div>
      <p class="muto pf-aiuto">Abilità di classe del tipo ${esc(x.tipo)}: ${esc(T.abil)}. Le medie per GS sono indicative: un mostro forte in un campo (es. il danno) di solito è più debole in un altro. Il mostro è usabile nello scontro con queste statistiche.</p>
    </div>`;
  }

  // Mostro della campagna (scheda di tipo «Mostro») mandato nello scontro: dal bestiario, con il suo nome
  // pf: numero o espressione di dadi (es. 2d8+4, tirata per ciascuno); vuoto = quelli fissati sulla scheda, se no i medi del bestiario
  function aggiungiMostro(c, p, qta = 1, pf = '') {
    const inc = incontroDi(c);
    const nuovi = tracker.creaMostri(c, { nome: p.mostro || p.nome, qta, pf, scheda: p.id, comeNome: p.nome, gia: inc.combattenti });
    inc.combattenti.push(...nuovi);
    ordina(inc);
    ctx.salva();
    return nuovi.length;
  }

  // ---- Tracker di combattimento (src/tracker.js): riceve da qui ciò che gli serve della scheda di Pathfinder 1 ----
  const tracker = window.creaTracker(ctx, {
    calcola, dati, TS, PRESET_BONUS, E, modificaPf, listaDi, calcolaCompagno, TIPI_COMPAGNO, CONDIZIONI, EFFETTI_CONDIZIONI,
    incantesimoDi, INCANTESIMI, mostroPersonalizzato, NUOVO_MOSTRO, CM, apriInfo, fatto, blocchiTesto, estraiIncantesimo, paginaWiki, paginaCondizione,
    n, segno, fmtMod, opz, trova, valoreDa, azioni, moduli,
  });
  const { effettoInRound, effettoLancio, incontroDi, sistemaDi, mostroDi, ordina } = tracker;

  return {
    CAMPI_CALCOLATI,
    ...tracker.interfaccia,
    aggiungiMostro,
    paginaWiki,
    editorMostro,
    creaMostroVuoto: NUOVO_MOSTRO,
    iniziativa: (p) => calcola(p, ctx.regDi(p)).init,
    // Calcoli completi della scheda (usati dalle prove in prove/)
    calcola: (p) => calcola(p, ctx.regDi(p)),
    // Voce del catalogo degli incantesimi e dati dell'investigatore (usati dalle prove)
    incantesimoDi,
    investigatoreDi: (p) => investigatoreDi(dati(p), calcola(p, ctx.regDi(p))),
    ladroDi: (p) => ladroDi(dati(p), calcola(p, ctx.regDi(p))),
    attaccabrigheDi: (p) => attaccabrigheDi(dati(p), calcola(p, ctx.regDi(p)).m),
    barbaroDi: (p) => barbaroDi(dati(p), calcola(p, ctx.regDi(p)).cosSenzaIra),
    bardoDi: (p) => bardoDi(dati(p), calcola(p, ctx.regDi(p)).m.CAR),
    monacoDi: (p) => monacoDi(dati(p), calcola(p, ctx.regDi(p)).m),
    sezioneBarbaro: (p) => sezioneBarbaro(p, dati(p), calcola(p, ctx.regDi(p))),
    sezioneBardo: (p) => sezioneBardo(p, dati(p), calcola(p, ctx.regDi(p))),
    sezioneMonaco: (p) => sezioneMonaco(p, dati(p), calcola(p, ctx.regDi(p))),
    cambiaIra,
    ...Object.fromEntries(Object.entries({ cavaliereDi, ninjaDi, predatoreDi, antipaladinoDi, magusDi, morficoDi, druidoDi, scaldoDi, sciamanoDi }).map(([k, f]) => [k, (p) => f(dati(p), calcola(p, ctx.regDi(p)).m)])),
    ...Object.fromEntries(Object.entries({ sezioneCavaliere, sezioneNinja, sezionePredatore, sezioneAntipaladino, sezioneMagus, sezioneMorfico, sezioneEnergia, sezioneDruido, sezioneScaldo, sezioneSciamano }).map(([k, f]) => [k, (p) => f(p, dati(p), calcola(p, ctx.regDi(p)))])),
    attacchiDruido: (p) => attacchiDruido(dati(p), calcola(p, ctx.regDi(p))), formeDruido, attacchiMostro,
    attacchiForma: (p) => attacchiForma(dati(p), calcola(p, ctx.regDi(p))), scelteCombattimento: () => SCELTE,
    velocitaClasse: (p) => velocitaClasse(dati(p)),
    rangerDi: (p) => rangerDi(dati(p)),
    convocatoreDi: (p) => convocatoreDi(dati(p), calcola(p, ctx.regDi(p)).m),
    sezioneConvocatore: (p) => sezioneConvocatore(p, dati(p), calcola(p, ctx.regDi(p))),
    calcolaCompagno: (p, x) => calcolaCompagno(dati(p), calcola(p, ctx.regDi(p)), x),
    intrepidoDi: (p) => intrepidoDi(dati(p), calcola(p, ctx.regDi(p)).m),
    sezioneIntrepido: (p) => sezioneIntrepido(p, dati(p), calcola(p, ctx.regDi(p))),
    motivoNoPrep: (p, incId, L, nome, dominio) => motivoNoPrep(p, dati(p).incantatori.find((x) => x.id === incId), L, nome, dominio),
    vigilanteDi: (p) => vigilanteDi(dati(p)),
    sezioneVigilante: (p) => sezioneVigilante(p, dati(p), calcola(p, ctx.regDi(p))),
    sezioneTratti: (p) => sezioneTratti(p, dati(p)),
    raccogliTestiStampa: (p) => raccogliTestiStampa(dati(p)),
    stampaConDescrizioni: (p, f, scelte) => stampaConDescrizioni(p, f, 'Stampa', scelte),
    haPrivilegio: (p, nome) => haPrivilegio(nome, dati(p)),
    sezioneRanger: (p) => sezioneRanger(p, dati(p)),
    sezioneLadro: (p) => sezioneLadro(p, dati(p), calcola(p, ctx.regDi(p))),
    haTalento: (p, nome) => haTalento(dati(p), nome),
    compagno: (p, x) => calcolaCompagno(dati(p), calcola(p, ctx.regDi(p)), x),
    abilDiClasse: (p) => abilDiClasse(dati(p)),
    sacerdoteDi: (p) => sacerdoteDi(dati(p)),
    // Valori di un oggetto creato nell'officina (usato dalle prove)
    creazione: (p, x) => calcolaCreazione(x, dati(p)),
    competenzaDaClasse: (p, lettera) => competenzaDaClasse(dati(p), lettera),
    slotFede: (p) => slotFede(dati(p)),
    poteriFede: (p) => slotFede(dati(p)).map((sc) => poteriSlot(sc)),
    attaccoFurtivoDadi: (p) => attaccoFurtivoDadi(dati(p)),
    // Prerequisiti di un talento per un personaggio: { stato: 'ok' | 'forse' | 'no', req } (usato dalle prove)
    statoTalento: (nome, p) => { const t = TALENTI.talento(nome); return t ? statoTalento(t, p, dati(p), calcola(p, ctx.regDi(p))) : null; },
    requisitiPrestigio: (nome, p) => requisitiPrestigio(nome, p, dati(p), calcola(p, ctx.regDi(p))),
    vistaScheda,
    vistaTavolo,
    vistaGrimorio,
    vistaBreviario,
    migraRegolamento,
    azioni,
    moduli,
    // restituisce true se l'evento riguardava il modulo
    input(el) {
      // Ricerca nel breviario: ridisegna e rimette il cursore nel campo
      if (el.dataset.brevFiltro !== undefined) {
        breviario.filtro = el.value;
        const pos = el.selectionStart;
        ctx.render();
        const nuovo = document.querySelector('[data-brev-filtro]');
        if (nuovo) { nuovo.focus(); nuovo.setSelectionRange(pos, pos); }
        return true;
      }
      // Campi dell'editor dei mostri personalizzati
      if (el.dataset.mc) {
        const x = ctx.personaggio(el.dataset.id)?.creatoMostro;
        const t = x ? trova(x, el.dataset.mc) : null;
        if (t) { t[0][t[1]] = el.type === 'checkbox' ? el.checked : valoreDa(el); ctx.salva(); }
        return true;
      }
      if (el.dataset.avTalento) return true; // si applica al «change»
      // Scelte del pannello "Sali di livello" (in memoria fino alla conferma)
      if (el.dataset.salita) {
        if (salita) salita[el.dataset.salita] = el.value;
        if (el.dataset.salita === 'classe' && salita) salita.car = salita.car || '';
        ctx.render();
        return true;
      }
      // Filtri dell'elenco talenti: ridisegna solo l'elenco, così il campo non perde il fuoco
      if (el.dataset.filtroTalenti) {
        filtriTalenti[el.dataset.filtroTalenti] = el.value;
        const box = document.getElementById('elenco-talenti');
        if (box) box.innerHTML = listaTalentiHtml(ctx.personaggio(box.dataset.pg));
        return true;
      }
      if (el.dataset.pf1) { applicaScheda(el); return true; }
      if (tracker.input(el)) return true;
      // caratteristiche (binding generico) dentro una scheda PF1: ricalcola
      const sch = el.closest('[data-pf1-scheda]');
      if (sch) { const p = ctx.personaggio(sch.dataset.pf1Scheda); if (p) aggiorna(p); }
      return false;
    },
    change(el) {
      if (el.dataset.mc) {
        // Le scelte (GS, tipo, taglia…) cambiano i valori suggeriti: si ridisegna
        if (el.tagName === 'SELECT' || el.type === 'checkbox') {
          const x = ctx.personaggio(el.dataset.id)?.creatoMostro;
          const t = x ? trova(x, el.dataset.mc) : null;
          if (t) { t[0][t[1]] = el.type === 'checkbox' ? el.checked : valoreDa(el); ctx.salva(); }
        }
        ctx.render();
        return true;
      }
      if (el.dataset.filtroTalenti || el.dataset.salita) return true;
      // Riepilogo dell'avanzamento: talento spostato nel livello in cui è stato preso
      if (el.dataset.avTalento) {
        const p = ctx.personaggio(el.dataset.id);
        if (p) { const d = dati(p); d.talentiLivello = d.talentiLivello || {}; d.talentiLivello[el.dataset.avTalento] = Number(el.value); ctx.salva(); ctx.render(); }
        return true;
      }
      if (el.dataset.pf1) {
        if (el.dataset.ridisegnaPf1 !== undefined) { ctx.render(); return true; }
        cambioScheda(el);
        return true;
      }
      if (tracker.change(el)) return true;
      return false;
    },
  };
};
