'use strict';
// Testata comune delle schede (Pathfinder 1, D&D, Starfinder, Vampiri): linguette per categoria, «Costruzione / Al tavolo»,
// ricerca nella scheda e menu «⋯». Ogni sezione porta data-cat e, se serve solo a costruire il personaggio, data-costr.
// Le scelte valgono per regolamento e solo su questo dispositivo (localStorage: pf1-categoria, dnd-categoria, sf-modo…).
window.SchedaParti = (() => {
  const CATEGORIE = [['tutto', 'Tutto', '📜'], ['personaggio', 'Personaggio', '🧝'], ['combattimento', 'Combattimento', '⚔'], ['abilita', 'Abilità e talenti', '🎯'],
    ['magia', 'Magia', '✨'], ['classe', 'Classe', '🛡'], ['equip', 'Equipaggiamento', '🎒']];
  const COSTRUZIONE = new Set(['razza', 'classi', 'progressione']); // D&D e Starfinder; Pathfinder 1 ha il suo elenco
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const scelte = {};
  const leggi = (k, def) => { if (k in scelte) return scelte[k]; let v = null; try { v = localStorage.getItem(k); } catch { /* vale per ora */ } return (scelte[k] = v || def); };
  const scrivi = (k, v) => { scelte[k] = v; try { localStorage.setItem(k, v); } catch { /* vale per ora */ } };
  let testo = '', scheda = '';

  const categoria = (sis) => { const v = leggi(`${sis}-categoria`, 'tutto'); return CATEGORIE.some(([k]) => k === v) ? v : 'tutto'; };
  const mettiCategoria = (sis, k) => scrivi(`${sis}-categoria`, CATEGORIE.some(([x]) => x === k) ? k : 'tutto');
  const modo = (sis) => (leggi(`${sis}-modo`, 'costruzione') === 'tavolo' ? 'tavolo' : 'costruzione');
  const mettiModo = (sis, k) => scrivi(`${sis}-modo`, k === 'tavolo' ? 'tavolo' : 'costruzione');

  // Filtra le sezioni con il testo cercato (senza ridisegnare: il campo resta com'è)
  function filtra() {
    const box = document.querySelector('.con-parti');
    if (!box) return;
    const q = norm(testo.trim());
    box.classList.toggle('pf-cercando', !!q);
    let trovate = 0;
    for (const sz of box.querySelectorAll('.pf-sez, :scope > .pannello:not([data-blocco="tiro"])')) {
      const si = !q || norm(sz.textContent).includes(q) || [...sz.querySelectorAll('input, select, textarea')].some((x) => norm(x.value || x.selectedOptions?.[0]?.text || '').includes(q));
      sz.classList.toggle('pf-trovata', !!q && si);
      sz.classList.toggle('pf-esclusa', !!q && !si);
      if (q && si) { trovate++; if (sz.open === false) sz.open = true; }
    }
    const conto = box.querySelector('.pf-cerca-conto');
    if (conto) conto.textContent = q ? (trovate ? `${trovate} sezion${trovate > 1 ? 'i' : 'e'}` : 'nessuna sezione') : '';
  }
  document.addEventListener('input', (e) => { if (e.target?.id === 'scheda-cerca') { testo = e.target.value; filtra(); } });

  // Attributi della sezione
  const sezione = (chiave) => `data-cat="${window.IndiceScheda.chiaveGruppo(chiave)}"${COSTRUZIONE.has(chiave) ? ' data-costr="1"' : ''}`;
  // Attributi del riquadro che contiene la testata e le sezioni
  const radice = (sis, classe = '') => `class="${classe} con-parti${modo(sis) === 'tavolo' ? ' pf-modo-tavolo' : ''}" data-cat-vista="${categoria(sis)}"`;
  /* sis: regolamento; id: personaggio; presenti: categorie da mostrare (Set, facoltativo); linguette: HTML già pronto (Vampiri);
     modi: false = senza «Costruzione / Al tavolo»; comandi: tasti in vista; menu: altri tasti nel «⋯»; sotto: HTML sotto i comandi */
  function testata({ sis, id, presenti = null, linguette = null, modi = true, comandi = '', menu = '' }) {
    if (scheda !== id) { scheda = id; testo = ''; } // la ricerca vale per la scheda aperta
    if (testo) setTimeout(filtra, 0);
    const cat = categoria(sis), m = modo(sis);
    const nav = linguette ?? `<nav class="pf-linguette" aria-label="Parti della scheda">${CATEGORIE.filter(([k]) => !presenti || k === 'tutto' || k === cat || presenti.has(k))
      .map(([k, t, ic]) => `<button class="${cat === k ? 'attiva' : ''}" data-azione="parti-categoria" data-sis="${sis}" data-k="${k}" aria-pressed="${cat === k}"><span aria-hidden="true">${ic}</span> ${t}</button>`).join('')}</nav>`;
    return `<div class="parti-testa">${nav}
      <div class="pf-barra pf-comandi">
        ${modi ? `<span class="pf-modo" role="group" aria-label="Modalità della scheda">
          <button class="${m !== 'tavolo' ? 'attiva' : ''}" data-azione="parti-modo" data-sis="${sis}" data-k="costruzione" title="Tutte le sezioni, anche quelle per costruire il personaggio" aria-label="Costruzione" aria-pressed="${m !== 'tavolo'}">🔨 <span class="testo-medio">Costruzione</span></button>
          <button class="${m === 'tavolo' ? 'attiva' : ''}" data-azione="parti-modo" data-sis="${sis}" data-k="tavolo" title="Solo quello che si usa in partita: razza, classi e progressione si nascondono" aria-label="Al tavolo" aria-pressed="${m === 'tavolo'}">🎲 <span class="testo-medio">Al tavolo</span></button>
        </span>` : ''}
        <label class="pf-cerca"><span aria-hidden="true">🔍</span><input id="scheda-cerca" type="search" value="${esc(testo)}" placeholder="Cerca nella scheda…" aria-label="Cerca nella scheda"><small class="pf-cerca-conto muto"></small></label>
        ${comandi}
        <details class="menu-altro"><summary title="Altri comandi della scheda" aria-label="Altri comandi della scheda">⋯</summary><div>
          ${menu}
          <a class="bottone" href="#/personaggio/${esc(id)}/tavolo" title="Riepilogo compatto, da stampare o esportare in PDF o Markdown (.md)">📋 Vista da tavolo e stampa</a>
          <button data-azione="scrittura-apri" title="Sfondo, carattere e grandezza dei testi">🎨 Sfondo e caratteri</button>
        </div></details>
      </div></div>`;
  }
  const azioni = (render) => ({
    'parti-categoria'(el) { mettiCategoria(el.dataset.sis, el.dataset.k); render(); },
    'parti-modo'(el) { mettiModo(el.dataset.sis, el.dataset.k); render(); },
  });
  return { CATEGORIE, categoria, mettiCategoria, modo, mettiModo, sezione, radice, testata, filtra, azioni };
})();
