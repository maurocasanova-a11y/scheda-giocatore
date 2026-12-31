'use strict';
// Quanto è duro uno scontro per il gruppo, dai PE dei mostri e dai livelli dei PG. Senza disegni né dati salvati.
// Pathfinder 1 e Starfinder (tabella «Determinare gli Incontri»): i PE totali danno il GS dello scontro, da confrontare con il livello medio del gruppo (−1 con meno di 4 PG, +1 con 6 o più; i gradi mitici alzano il livello di chi li ha).
// D&D 5e: PE aumentati secondo quanti sono i mostri, da confrontare con le soglie di ogni PG.
(function () {
  // PE per GS: ⅛, ¼… poi da 1 a 30
  const GS = [[50, '1/8'], [65, '1/6'], [100, '1/4'], [135, '1/3'], [200, '1/2'], ...[400, 600, 800, 1200, 1600, 2400, 3200, 4800, 6400, 9600, 12800, 19200, 25600, 38400, 51200, 76800, 102400, 153600, 204800, 307200, 409600, 614400, 819200, 1228800, 1638400, 2457600, 3276800, 4915200, 6553600, 9830400].map((pe, i) => [pe, i + 1])];
  const GRADI = ['Molto facile', 'Facile', 'Media', 'Alta', 'Straordinaria', 'Epica', 'Oltre l’epica'];
  // Soglie di D&D per livello: facile, medio, difficile, mortale
  const SOGLIE = [[25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
    [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
  const GRADI_DND = ['Trascurabile', 'Facile', 'Medio', 'Difficile', 'Mortale'];
  const MOLT = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
  const fila = (q) => (q >= 15 ? 6 : q >= 11 ? 5 : q >= 7 ? 4 : q >= 3 ? 3 : q);
  const migliaia = (v) => v.toLocaleString('it-IT');

  // pe = PE di ogni mostro (0 = non si sa); livelli dei PG. null se non si può dire
  // { grado, forza: 0 (niente) … 4 (mortale), perche }
  function calcola(sistema, pe, livelli, gradi = []) {
    const noti = pe.filter((x) => x > 0), tot = noti.reduce((a, x) => a + x, 0);
    if (!tot || !livelli.length) return null;
    if (sistema === 'dnd') {
      const somma = [0, 1, 2, 3].map((i) => livelli.reduce((a, l) => a + SOGLIE[Math.min(20, Math.max(1, l)) - 1][i], 0));
      const m = MOLT[fila(noti.length) + (livelli.length < 3 ? 1 : livelli.length > 5 ? -1 : 0)], peso = Math.floor(tot * m);
      const k = somma.filter((x) => peso >= x).length;
      return { grado: GRADI_DND[k], forza: k, perche: `${migliaia(peso)} PE${m === 1 ? '' : ` contando quanti sono (×${String(m).replace('.', ',')})`}; per questo gruppo: ${['facile', 'medio', 'difficile', 'mortale'].map((x, i) => `${x} ${migliaia(somma[i])}`).join(', ')}` };
    }
    if (sistema !== 'pf1' && sistema !== 'sf') return null;
    const voce = [...GS].reverse().find(([x]) => x <= tot) || GS[0];
    const gs = typeof voce[1] === 'number' ? voce[1] : 0;
    // Ogni PG mitico conta come più alto di metà del suo grado, almeno 1
    const piu = (i) => (sistema === 'pf1' && gradi[i] > 0 ? Math.max(1, Math.floor(gradi[i] / 2)) : 0), mitici = livelli.some((_, i) => piu(i));
    const medio = Math.max(1, Math.round(livelli.reduce((a, x, i) => a + x + piu(i), 0) / livelli.length) + (livelli.length < 4 ? -1 : livelli.length > 5 ? 1 : 0));
    const k = Math.min(6, Math.max(0, gs - medio + 2));
    return { grado: GRADI[k], forza: [0, 1, 1, 2, 3, 4, 4][k], perche: `scontro di GS ${voce[1]}, gruppo di livello ${medio}${livelli.length < 4 ? ' (−1: meno di 4 PG)' : livelli.length > 5 ? ' (+1: 6 o più PG)' : ''}${mitici ? ', gradi mitici compresi' : ''}` };
  }
  function html(sistema, pe, pers) {
    const pg = pers.filter((p) => p?.tipo === 'PG' && window.Esperienza?.stato(p, sistema));
    const d = calcola(sistema, pe, pg.map((p) => window.Esperienza.stato(p, sistema).livello), pg.map((p) => Number(p.pf1?.mitico?.grado) || 0)), fuori = pe.filter((x) => !(x > 0)).length;
    return d ? `<span class="diff"><b class="diff-grado diff-${d.forza}">${sistema === 'dnd' ? '' : 'Difficoltà: '}${d.grado}</b> ${d.perche}${fuori ? ` · ${fuori === 1 ? '1 mostro non contato' : `${fuori} mostri non contati`}, perché fuori dal bestiario` : ''}</span>` : '';
  }
  window.Difficolta = { calcola, html };
})();
