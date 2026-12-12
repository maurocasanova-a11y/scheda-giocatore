// Regolamenti precaricati al primo avvio. Sono solo un punto di partenza:
// ogni voce si può modificare dalla pagina "Regolamenti" dell'app.
(function () {
  const parti = (s) => s.split('|').map((t) => t.trim());
  const num = (v) => (v === undefined || v === '' ? '' : Number(v));
  const lista = (s) => s.split(';').map((t) => t.trim()).filter(Boolean);
  const car = (s) => lista(s).map((x) => { const [sigla, nome, pred] = parti(x); return { sigla, nome: nome || sigla, predefinito: num(pred) }; });
  const abil = (s) => lista(s).map((x) => { const [nome, c, pred] = parti(x); return { nome, car: c || '', predefinito: num(pred) }; });
  const ris = (s) => lista(s).map((x) => { const [nome, max] = parti(x); return { nome, max: num(max) }; });

  const SEI = 'FOR|Forza|10;DES|Destrezza|10;COS|Costituzione|10;INT|Intelligenza|10;SAG|Saggezza|10;CAR|Carisma|10';

  window.REGOLAMENTI_PREDEFINITI = [
    {
      id: 'dnd5e',
      nome: 'D&D 5ª edizione',
      scheda: 'dnd',
      modalita: 'd20',
      dado: '1d20',
      descrizione: 'Dungeons & Dragons, quinta edizione.',
      campi: lista('Specie / Razza;Classe;Livello;Background;Allineamento;Classe Armatura;Velocità;Bonus di competenza'),
      caratteristiche: car(SEI),
      abilita: abil('Acrobazia|DES;Addestrare Animali|SAG;Arcano|INT;Atletica|FOR;Furtività|DES;Indagare|INT;Inganno|CAR;Intimidire|CAR;Intrattenere|CAR;Intuizione|SAG;Medicina|SAG;Natura|INT;Percezione|SAG;Persuasione|CAR;Rapidità di Mano|DES;Religione|INT;Sopravvivenza|SAG;Storia|INT'),
      risorse: ris('Punti Ferita;Punti Ferita temporanei;Dadi Vita;Ispirazione'),
      note: 'Prova: 1d20 + modificatore di caratteristica (+ bonus di competenza se competente) contro una CD.\nVantaggio: 2d20kh1 · Svantaggio: 2d20kl1.\nNella scheda, per le abilità annota il bonus totale.',
    },
    {
      id: 'pf1',
      nome: 'Pathfinder 1ª edizione',
      scheda: 'pf1',
      modalita: 'd20',
      dado: '1d20',
      descrizione: 'Pathfinder Gioco di Ruolo, prima edizione.',
      campi: lista('Razza;Classe;Livello;Allineamento;Divinità;Classe Armatura;BAB;Tempra;Riflessi;Volontà;Velocità'),
      caratteristiche: car(SEI),
      abilita: abil('Acrobazia|DES;Addestrare Animali|CAR;Artista della Fuga|DES;Artigianato|INT;Camuffare|CAR;Cavalcare|DES;Conoscenze (arcane)|INT;Conoscenze (dungeon)|INT;Conoscenze (geografia)|INT;Conoscenze (ingegneria)|INT;Conoscenze (locali)|INT;Conoscenze (natura)|INT;Conoscenze (nobiltà)|INT;Conoscenze (piani)|INT;Conoscenze (religioni)|INT;Conoscenze (storia)|INT;Diplomazia|CAR;Disattivare Congegni|DES;Furtività|DES;Guarire|SAG;Intimidire|CAR;Intrattenere|CAR;Intuizione|SAG;Linguistica|INT;Nuotare|FOR;Percezione|SAG;Professione|SAG;Raggirare|CAR;Rapidità di Mano|DES;Sapienza Magica|INT;Scalare|FOR;Sopravvivenza|SAG;Utilizzare Congegni Magici|CAR;Valutare|INT;Volare|DES'),
      risorse: ris('Punti Ferita;Danni non letali'),
      note: 'Prova: 1d20 + gradi + modificatore di caratteristica + bonus vari contro CD.\nNella scheda, per le abilità annota il bonus totale.',
    },
    {
      id: 'starfinder',
      nome: 'Starfinder',
      scheda: 'sf',
      modalita: 'd20',
      dado: '1d20',
      descrizione: 'Starfinder, prima edizione.',
      campi: lista('Razza;Tema;Classe;Livello;Allineamento;CA Energia (CAE);CA Cinetica (CAC);Tempra;Riflessi;Volontà;Velocità'),
      caratteristiche: car(SEI),
      abilita: abil('Acrobazia|DES;Atletica|FOR;Camuffare|CAR;Computer|INT;Cultura|INT;Diplomazia|CAR;Furtività|DES;Ingegneria|INT;Intimidire|CAR;Intuizione|SAG;Medicina|INT;Misticismo|SAG;Percezione|SAG;Pilotare|DES;Professione|INT;Raggirare|CAR;Rapidità di Mano|DES;Scienze Biologiche|INT;Scienze Fisiche|INT;Sopravvivenza|SAG'),
      risorse: ris('Stamina;Punti Ferita;Punti Determinazione'),
      note: 'Prova: 1d20 + gradi + modificatore + bonus contro CD.\nI danni intaccano prima la Stamina, poi i Punti Ferita.',
    },
    {
      id: 'vsb',
      nome: 'Vampiri: Secoli Bui',
      scheda: 'vsb',
      modalita: 'storyteller',
      dado: '1d10',
      descrizione: 'Vampiri: Secoli Bui, edizione 20° anniversario (Storyteller System).',
      campi: lista('Clan;Generazione;Sentiero;Natura;Carattere;Concetto;Sire'),
      caratteristiche: car('FOR|Forza|1;DES|Destrezza|1;COS|Costituzione|1;CAR|Carisma|1;PER|Persuasione|1;ASP|Aspetto|1;PCZ|Percezione|1;INT|Intelligenza|1;PRO|Prontezza|1'),
      abilita: abil('Atletica;Autorità;Consapevolezza;Empatia;Espressività;Intimidire;Rapidità di Mano;Rissa;Sesto Senso;Sotterfugio;Affinità Animale;Armi da Mischia;Cavalcare;Commercio;Espressione Artistica;Furtività;Galateo;Manualità;Sopravvivenza;Tiro con l’Arco;Accademiche;Enigmi;Governo Domestico;Investigare;Legge;Medicina;Occulto;Politica;Saggezza Popolare;Teologia'),
      risorse: [],
      note: 'Tiro: riserva di d10 pari ad Attributo + Abilità contro una difficoltà (di solito 6).\nOgni dado pari o sopra la difficoltà è un successo; ogni 1 ne annulla uno. Senza successi e con almeno un 1: fallimento critico.\nSpecializzazione (da 4 pallini): ogni 10 vale 2 successi. 1 punto Volontà = 1 successo automatico.\nIniziativa: 1d10 + Destrezza + Prontezza (+ Velocità), meno le penalità delle ferite.',
    },
  ];
})();
