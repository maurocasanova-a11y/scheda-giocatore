'use strict';
// Epifanie del mistico (Starfinder): si scelgono al posto di un potere della connessione, di livello pari o inferiore.
// Riassunti scritti a mano leggendo il wiki Absalom Outsider («Mistico/Epifanie»); il testo completo si legge lì.
// liv: livello minimo; dopo: epifanie da avere già; legame: serve Legame Telepatico (11° livello da mistico).
// testo: funzione dei valori del personaggio (L livello da mistico, sol livelli da solarian, cd CD dei tiri salvezza, pr PR massimi).
window.SF_EPIFANIE = [
  { nome: 'Connessione Solare', liv: 1, testo: (v) => `Hai un'arma solare, come la Manifestazione Solare di un solarian di livello ${v.L + v.sol}${v.sol ? ` (mistico ${v.L} + solarian ${v.sol})` : ''}. Non dà le altre capacità del solarian sulle armi solari.` },
  { nome: 'Pugni Demolitori', liv: 1, testo: () => 'Colpo Senz\'Armi Migliorato come talento bonus, e i tuoi colpi senz\'armi non sono arcaici. Quando attacchi così (azione standard o attacco completo) puoi spendere uno slot prima di tirare: se il primo attacco colpisce fa +2d6 danni per livello dello slot.' },
  { nome: 'Sguardo Autoritario', liv: 1, testo: (v) => `Ogni giorno, dopo 8 ore di riposo, scegli tra CA, tiri per colpire, Tempra, Riflessi o Volontà. Azione rapida: una creatura entro 9 m ha −1 a quel valore (Volontà CD ${v.cd} nega). Una alla volta, finché resta entro 9 m; una volta ogni 24 ore per bersaglio.` },
  { nome: 'Tocco di Cura Potenziato', liv: 1, testo: (v) => `Tocco di Cura (fino a ${5 * v.L} PF) diventa un'azione standard. Dopo il primo uso della giornata, 1 PR per ogni altro uso.` },
  { nome: 'Connessione Secondaria', liv: 3, testo: () => 'Ottieni il potere di 1° livello di una seconda connessione (associata alla tua divinità, se ne adori una). Non dà gli altri poteri né Incanalare Abilità con le sue abilità.' },
  { nome: 'Incanalare Abilità Espanso', liv: 3, testo: () => 'Incanalare Abilità vale anche per altre due abilità a tua scelta. Queste e le abilità associate alla connessione diventano di classe (già nella scheda).' },
  { nome: 'Connessione Secondaria Migliorata', liv: 6, dopo: ['Connessione Secondaria'], testo: () => 'Ottieni anche il potere di 3° livello della connessione secondaria.' },
  { nome: 'Incantesimi Demolitori', liv: 6, testo: (v) => `I tuoi incantesimi istantanei che fanno danni ne fanno +${Math.floor(v.L / 2)}: a tutti se ad area, a un solo raggio o dardo se ne hanno più d'uno. Non vale per i danni continuati né per quelli alle caratteristiche.` },
  { nome: 'Portata Mistica', liv: 6, testo: () => 'Lanci un incantesimo da mistico come azione completa e ne aumenti la gittata di un passo: contatto → vicina → media → lunga. Non vale per quelli che richiedono già un\'azione completa o più. 1 volta al giorno, poi 1 PR per ogni altro uso.' },
  { nome: 'Legame Incantato', liv: 9, legame: true, testo: () => 'I tuoi incantesimi innocui a contatto raggiungono un alleato del Legame Telepatico entro 36 m.' },
  { nome: 'Sguardo Lontano', liv: 9, testo: (v) => `Ogni giorno hai ${Math.floor(v.L / 2)} punti divinazione. 1 punto: Chiaroudienza/Chiaroveggenza. 2 punti: Occhio Arcano. 4 punti: un sensore magico invisibile in un luogo familiare, ovunque sul pianeta.` },
  { nome: 'Sonda Mentale', liv: 9, testo: (v) => `Sonda Mentale ${v.L} volte al giorno (CD ${v.cd}). Chi supera il tiro salvezza è immune per 24 ore.` },
  { nome: 'Connessione Secondaria Maggiore', liv: 12, dopo: ['Connessione Secondaria', 'Connessione Secondaria Migliorata'], testo: () => 'Ottieni anche il potere di 6° livello della connessione secondaria.' },
  { nome: 'Incantesimo Persistente', liv: 12, testo: () => '1 PR: raddoppi la durata di un incantesimo che dura più di 1 round. Se è un incantesimo della connessione da 1 minuto per livello o più, dura 24 ore. Un solo incantesimo alla volta: il precedente finisce.' },
  { nome: 'Vincolo Mentale', liv: 12, legame: true, testo: () => 'Azione rapida, una volta per round: chiunque sia nel tuo Legame Telepatico trasmette all\'istante informazioni complesse a chi vuole del legame, come Collegamento Mentale.' },
  { nome: 'Modificare Memoria', liv: 15, testo: (v) => `Modificare Memoria ${v.L} volte al giorno (CD ${v.cd}); chi supera il tiro salvezza è immune per 24 ore. Se fallisce puoi spendere PR: con 1 l'effetto è istantaneo, con 2 cambi fino a ${v.L} ore di ricordi, con 3 fino a ${v.L} giorni.` },
  { nome: 'Reincarnazione Guidata', liv: 15, testo: (v) => `1 volta al giorno, tutti i PR rimasti (almeno ${Math.max(1, Math.ceil(v.pr / 4))}): Reincarnazione senza monumento, e la nuova forma rispecchia i desideri del bersaglio. Tu e il bersaglio prendete 2 livelli negativi permanenti; lui torna bambino e cresce in 1 ora.` },
];
