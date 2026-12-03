'use strict';
// Condizioni di Starfinder per il tracker: riassunti scritti a mano leggendo il wiki Absalom Outsider («Condizioni»);
// il testo completo si legge lì. Morente, Stabile e Morto non ci sono: li gestiscono i Punti Ferita (src/sf.js).
//   testo: cosa comporta; turno: promemoria a inizio turno; noReazione: non può usare la reazione;
//   danno: danni a ogni turno se il nome non li dice (es. «Sanguinante 1d6»); '' = vanno scritti;
//   eff: penalità messe nella scheda del personaggio [bersaglio, valore, gruppo]. Dello stesso gruppo vale solo la peggiore:
//   chi è accecato e stordito è impreparato una volta sola. Le penalità valide solo in certe situazioni stanno nel testo.
(() => {
  const IMPREPARATO = ['ca', -2, 'impreparato'];
  const paura = [['colpire', -2, 'paura'], ['ts', -2, 'paura'], ['abilita', -2, 'paura']];
  const fatica = (v) => [['ca', v, 'fatica'], ['colpire', v, 'fatica'], ['danniMischia', v, 'fatica'], ['riflessi', v, 'fatica'], ['iniz', v, 'fatica'], ['abilFORDES', v, 'fatica'], ['volume', v, 'fatica']];
  const presa = (v, g) => [['ca', v, g], ['colpire', v, g], ['riflessi', v, g], ['iniz', v, g], ['abilDES', v, g]];
  window.SF_CONDIZIONI = [
    { nome: 'Abbagliato', testo: '−1 ai tiri per colpire e alle prove di Percezione basate sulla vista', eff: [['colpire', -1]] },
    { nome: 'Accecato', testo: 'impreparato; −4 alle abilità di Forza e Destrezza; i nemici hanno occultamento totale (50%); Acrobazia CD 10 per muoversi a più di metà velocità, o cade prono', noReazione: true, eff: [IMPREPARATO, ['abilFORDES', -4]] },
    { nome: 'Addormentato', testo: 'indifeso (Destrezza −5, +4 a chi lo attacca in mischia); −10 a Percezione; si sveglia se ferito, o con l\'azione standard di un alleato', turno: 'dorme: non può agire', noReazione: true, eff: [['DES0', -5], ['abil:Percezione', -10]] },
    { nome: 'Affascinato', testo: 'resta fermo a guardare ciò che lo affascina; −4 alle prove fatte in reazione; una minaccia ovvia lo libera', turno: 'non può agire: guarda ciò che lo affascina' },
    { nome: 'Affaticato', testo: 'non corre e non carica; −1 a CA, colpire, danni in mischia, Riflessi, iniziativa, abilità di Forza e Destrezza e al volume senza ingombro; se si affatica ancora diventa esausto', eff: fatica(-1) },
    { nome: 'Assordato', testo: '−4 all\'iniziativa e a Percezione contrapposta; non sente nulla', eff: [['iniz', -4]] },
    { nome: 'Atterrito', testo: 'bloccato dal terrore: impreparato, non può agire', turno: 'non può agire', noReazione: true, eff: [IMPREPARATO] },
    { nome: 'Barcollante', testo: 'una sola azione standard o di movimento per round, più le rapide; niente azioni complete né reazioni', turno: 'una sola azione standard o di movimento', noReazione: true },
    { nome: 'Confuso', testo: 'considera tutti nemici; a inizio turno tira d%: 1–25 agisce normalmente, 26–50 balbetta, 51–75 si fa 1d8 + Forza danni, 76–100 attacca il più vicino', turno: 'tira d%: 1–25 normale, 26–50 balbetta, 51–75 si colpisce, 76–100 attacca il più vicino' },
    { nome: 'Deconcentrato', testo: '−2 ai tiri per colpire', eff: [['colpire', -2]] },
    { nome: 'Esausto', testo: 'metà velocità, non corre e non carica; −3 a CA, colpire, danni in mischia, Riflessi, iniziativa, abilità di Forza e Destrezza e al volume senza ingombro; dopo 1 ora di riposo è affaticato', eff: fatica(-3) },
    { nome: 'Frastornato', testo: 'non può agire, ma la CA resta normale; di solito dura 1 round', turno: 'non può agire', noReazione: true },
    { nome: 'Immobilizzato', testo: 'non si muove, impreparato; −4 a CA, colpire, Riflessi, iniziativa e abilità di Destrezza; può tentare di liberarsi e fare azioni verbali o mentali', turno: 'non può muoversi: solo liberarsi o azioni mentali', noReazione: true, eff: [IMPREPARATO, ...presa(-4, 'lotta')] },
    { nome: 'Impreparato', testo: '−2 alla CA e niente reazioni', noReazione: true, eff: [IMPREPARATO] },
    { nome: 'In Fiamme', testo: 'danni da fuoco all\'inizio di ogni turno (1d6 se non è detto altro); a fine round Riflessi CD 10 + danni subiti per spegnerle, +2 per ogni tentativo di fila, +4 con un\'azione completa', turno: 'subisce i danni da fuoco', danno: '1d6' },
    { nome: 'In Lotta', testo: 'non si muove e non usa due mani; −2 a CA, colpire, Riflessi, iniziativa e abilità di Destrezza (non per liberarsi); niente attacchi di opportunità', turno: 'non può muoversi né usare due mani', eff: presa(-2, 'lotta') },
    { nome: 'In Preda al Panico', testo: 'lascia cadere tutto e fugge, senza altre azioni; −2 a tiri salvezza e abilità; se è in trappola diventa atterrito', turno: 'fugge: nessun\'altra azione', eff: [['ts', -2, 'paura'], ['abilita', -2, 'paura']] },
    { nome: 'Indifeso', testo: 'Destrezza −5; +4 a chi lo attacca in mischia', noReazione: true, eff: [['DES0', -5]] },
    { nome: 'Infermo', testo: '−2 a colpire, danni delle armi, tiri salvezza e abilità', eff: [['colpire', -2], ['danni', -2], ['ts', -2], ['abilita', -2]] },
    { nome: 'Ingombrato', testo: 'velocità −3 m, Destrezza massima alla CA +2, −5 alle prove di Forza e Destrezza (la scheda lo calcola già dal volume portato)' },
    { nome: 'Instabile', testo: 'a gravità zero: impreparato, −2 a colpire, niente movimento se non per raddrizzarsi', turno: 'può muoversi solo per raddrizzarsi', noReazione: true, eff: [IMPREPARATO, ['colpire', -2]] },
    { nome: 'Intralciato', testo: 'metà velocità, non corre e non carica; −2 a CA, colpire, Riflessi, iniziativa e abilità di Destrezza', eff: presa(-2, '') },
    { nome: 'Nauseato', testo: 'non attacca, non lancia incantesimi e non si concentra; una sola azione di movimento per turno', turno: 'solo un\'azione di movimento' },
    { nome: 'Paralizzato', testo: 'Destrezza −5; non si muove, solo azioni mentali; se vola con le ali cade', turno: 'solo azioni mentali', noReazione: true, eff: [['DES0', -5]] },
    { nome: 'Privo di Sensi', testo: 'indifeso: Destrezza −5, +4 a chi lo attacca in mischia; non può agire', turno: 'non può agire', noReazione: true, eff: [['DES0', -5]] },
    { nome: 'Prono', testo: '−4 a colpire in mischia; CA +4 contro gli attacchi a distanza e −4 contro quelli in mischia; alzarsi è un\'azione di movimento', eff: [['colpireMischia', -4]] },
    { nome: 'Sanguinante', testo: 'danni all\'inizio di ogni turno (solo l\'effetto peggiore); si ferma con Medicina CD 15 (azione standard) o con una cura dei PF', turno: 'subisce i danni da sanguinamento', danno: '' },
    { nome: 'Scosso', testo: '−2 a colpire, tiri salvezza e abilità', eff: paura },
    { nome: 'Sovraccarico', testo: 'velocità 1,5 m, Destrezza massima alla CA +0, −5 alle prove di Forza e Destrezza (la scheda lo calcola già dal volume portato)' },
    { nome: 'Spaventato', testo: 'fugge, o combatte se non può; −2 a colpire, tiri salvezza e abilità', turno: 'deve fuggire, combatte solo se non può', eff: paura },
    { nome: 'Stordito', testo: 'lascia cadere ciò che ha in mano, impreparato, non può agire', turno: 'non può agire', noReazione: true, eff: [IMPREPARATO] },
  ];
})();
