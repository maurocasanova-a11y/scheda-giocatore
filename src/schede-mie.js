'use strict';
// «Schede Giocatore» nella versione del master: personaggi suoi, slegati dalle campagne. Nei dati stanno, come nella versione dei
// giocatori, in una raccolta per regolamento (una voce di S.campagne con perGiocatore: true) che non compare tra le campagne.
(function () {
  const vere = (S) => (S.campagne || []).filter((c) => !c.perGiocatore);
  const slegata = (S, p) => !!p && !!(S.campagne || []).find((c) => c.id === p.campagnaId)?.perGiocatore;
  const mie = (S) => (S.personaggi || []).filter((p) => slegata(S, p));
  // Con un vampiro si spostano anche i suoi ghoul e servitori (schede con lui come domitor)
  function seguito(S, p) {
    const l = [p];
    for (const x of l) for (const q of S.personaggi) if (q.vsb?.domitor === x.id && q.campagnaId === p.campagnaId && !l.includes(q)) l.push(q);
    return l;
  }
  // Perché una scheda non può lasciare la campagna in cui sta ('' = può)
  function ferma(S, p) {
    const c = S.campagne.find((x) => x.id === p.campagnaId), l = seguito(S, p).map((x) => x.id);
    if (!c || c.perGiocatore) return '';
    if ((c.incontro?.combattenti || []).some((x) => l.includes(x.pgId))) return 'è nello scontro della campagna: toglilo prima dal combattimento';
    if (Object.values(c.dalVivo?.legati || {}).some((x) => l.includes(x?.pg))) return 'lo sta usando un giocatore collegato alla campagna online';
    return '';
  }
  // Sposta la scheda (e il suo seguito) nella raccolta o campagna «a»; restituisce un errore o ''
  function sposta(S, p, a, stessoGioco) {
    if (!p || !a) return 'non trovata';
    if (!stessoGioco) return 'usa un altro regolamento';
    const no = ferma(S, p);
    if (no) return no;
    for (const x of seguito(S, p)) x.campagnaId = a.id;
    return '';
  }
  globalThis.SchedeMie = { vere, slegata, mie, seguito, ferma, sposta };
})();
