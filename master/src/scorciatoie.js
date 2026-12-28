'use strict';
// Scorciatoie da tastiera dell'app, in un posto solo: le legge il riquadro «?» del tracker (src/tracker.js) e la pagina Help (src/app.js).
// Ogni gruppo: id, dove valgono e l'elenco [tasto, cosa fa]. Cambiando un tasto nel codice, va cambiato anche qui.
window.SCORCIATOIE = [
  { id: 'pagine', dove: 'Tutte le pagine', nota: 'Alt e le frecce sono come il tasto «← Indietro» nella barra laterale; valgono anche i tasti laterali del mouse.', tasti: [
    ['Ctrl+K', 'Ricerca veloce: scrivi un nome e salta a un personaggio, un mostro, un incantesimo o una sessione'],
    ['Alt+←', 'Torna alla pagina di prima, nel punto in cui eri'],
    ['Alt+→', 'Va alla pagina da cui sei tornato indietro'],
    ['Ctrl+clic', 'Su un link: apre la pagina in una linguetta nuova, senza lasciare questa (anche con il tasto centrale del mouse)'],
    ['Ctrl+Tab', 'Passa alla linguetta accanto (con Maiusc a quella prima)'],
  ] },
  { id: 'tracker', dove: 'Tracker di combattimento', nota: 'Solo nella scheda Combattimento di una campagna, e mai mentre scrivi in un campo.', tasti: [
    ['Spazio · N', 'Turno successivo'],
    ['Ctrl+Z', 'Annulla l’ultima azione'],
    ['I', 'Tira le iniziative mancanti'],
    ['1 … 9', 'Vista a pannello: mostra a destra il combattente con quel numero nell’elenco'],
    ['D', 'Danno a chi è di turno (nella vista a pannello: a chi è mostrato a destra): scrivi i PF e premi Invio'],
    ['C', 'Cura a chi è di turno (nella vista a pannello: a chi è mostrato a destra): scrivi i PF e premi Invio'],
    ['A', 'Apre o chiude il danno ad area'],
    ['G', 'Apre o chiude la cura ad area (guarigione)'],
    ['Esc', 'Chiude il pannello aperto'],
    ['?', 'Elenco delle scorciatoie'],
  ] },
  { id: 'riga', dove: 'Campo danno e cura di ogni combattente', nota: 'Nel campo accanto a − e + di ogni riga del tracker.', tasti: [
    ['−12 Invio', 'Danno di 12 PF'],
    ['+8 Invio', 'Cura di 8 PF'],
    ['12 Invio', 'Un numero senza segno è un danno (o una cura, se il campo è stato aperto con C)'],
    ['Esc', 'Lascia perdere il campo aperto con D o C'],
  ] },
  { id: 'diario', dove: 'Testo della sessione', nota: 'Scrivendo @ seguito da un nome compaiono i personaggi della campagna da citare.', tasti: [
    ['@', 'Cita un personaggio della campagna'],
    ['↑ ↓', 'Scorre i suggerimenti'],
    ['Invio · Tab', 'Sceglie il suggerimento'],
    ['Esc', 'Chiude i suggerimenti'],
  ] },
  { id: 'elenchi', dove: 'Campi con un elenco di voci', nota: 'Bestiario, condizioni, incantesimi, oggetti del catalogo…', tasti: [
    ['↑ ↓', 'Scorre le voci'],
    ['Invio', 'Sceglie la voce'],
    ['Esc', 'Chiude l’elenco'],
  ] },
  { id: 'finestre', dove: 'Finestre e immagini', nota: '', tasti: [
    ['← →', 'Immagine precedente o successiva negli allegati'],
    ['Invio', 'Conferma il ritaglio del ritratto'],
    ['Esc', 'Chiude la finestra aperta (informazioni, allegati, ritaglio, backup, carattere)'],
  ] },
];
