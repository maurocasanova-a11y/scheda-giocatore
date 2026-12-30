'use strict';
// Schermi larghi: i blocchi della scheda si dispongono su due o tre colonne invece che in una sola lunga fila.
// L'ordine dei blocchi nella pagina non cambia (vale quello scelto dall'utente): ognuno va nella colonna più corta.
window.ColonneScheda = (() => {
  // COMODA: larghezza di una colonna quando c'è posto; STRETTA: basta per averne due sul monitor di un PC (non sul tablet)
  const COMODA = 610, STRETTA = 520, SPAZIO = 16, MASSIME = 3;
  const conDita = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches;
  const comode = (larg) => Math.max(1, Math.min(MASSIME, Math.floor((larg + SPAZIO) / (COMODA + SPAZIO))));
  const quante = (larg, dita = conDita()) => { const n = comode(larg); return n < 2 && !dita && larg >= STRETTA * 2 + SPAZIO ? 2 : n; };
  // Posizione di ogni blocco: altezze in ordine -> [{ col, y }] e altezza totale. «fisse»: colonne già assegnate (chi si apre o si chiude non salta di colonna)
  function disponi(altezze, n, fisse = null) {
    const y = Array(n).fill(0);
    const posti = altezze.map((h, i) => {
      const col = fisse?.[i] ?? y.reduce((m, v, k) => (v < y[m] - 1 ? k : m), 0);
      const posto = { col, y: y[col] };
      y[col] += h + SPAZIO;
      return posto;
    });
    return { posti, alto: Math.max(0, Math.max(...y) - SPAZIO) };
  }
  let oss = null, ultima = { chiave: '', fisse: null };
  function aggancia(cont, pagina) {
    oss?.disconnect();
    oss = null;
    if (!cont || typeof ResizeObserver !== 'function') return;
    const blocchi = [...cont.children].filter((x) => x.dataset.blocco);
    if (blocchi.length < 4) return;
    const lay = cont.closest('.layout-scheda');
    const applica = () => {
      if (!cont.isConnected) { oss?.disconnect(); return; }
      // Se le due colonne ci stanno solo senza le «Apparizioni nel diario» di fianco, quelle vanno in fondo alla scheda
      if (lay) lay.classList.toggle('sch-sotto', quante(lay.clientWidth) > 1 && comode(lay.clientWidth - 360) < 2);
      const larg = cont.clientWidth, n = quante(larg);
      if (n < 2) {
        if (!cont.classList.contains('sch-colonne')) return;
        cont.classList.remove('sch-colonne');
        cont.style.minHeight = '';
        for (const b of blocchi) b.style.left = b.style.top = b.style.width = '';
        return;
      }
      cont.classList.add('sch-colonne');
      const w = (larg - SPAZIO * (n - 1)) / n;
      for (const b of blocchi) b.style.width = `${w}px`;
      const vis = blocchi.filter((b) => b.offsetHeight); // le linguette e la ricerca nascondono dei blocchi
      const chiave = `${pagina}|${n}|${vis.map((b) => b.dataset.blocco).join()}`;
      const r = disponi(vis.map((b) => b.offsetHeight), n, chiave === ultima.chiave ? ultima.fisse : null);
      ultima = { chiave, fisse: r.posti.map((x) => x.col) };
      // I blocchi partono sotto quello che sta in cima (barra dei valori, linguette, pulsanti)
      let su = 0;
      const base = cont.getBoundingClientRect().top;
      for (const x of cont.children) if (!x.dataset.blocco && x.offsetHeight && !x.classList.contains('pf-cruscotto')) su = Math.max(su, x.getBoundingClientRect().bottom - base + SPAZIO);
      if (!su) { const c = cont.querySelector(':scope > .pf-cruscotto'); if (c) su = c.offsetHeight + SPAZIO; }
      vis.forEach((b, i) => { b.style.left = `${r.posti[i].col * (w + SPAZIO)}px`; b.style.top = `${su + r.posti[i].y}px`; });
      // Altezza e non margine interno: la barra dei valori resta fissa in alto solo dentro il contenuto vero
      cont.style.minHeight = `${su + r.alto + SPAZIO}px`;
    };
    applica();
    let attesa = 0;
    oss = new ResizeObserver(() => { cancelAnimationFrame(attesa); attesa = requestAnimationFrame(applica); });
    for (const x of [lay, cont, ...cont.children]) if (x) oss.observe(x, { box: 'border-box' }); // anche il cambio dei margini interni
  }
  return { aggancia, disponi, quante, comode };
})();
