'use strict';
// Scambio di oggetti, armi e armature tra due personaggi della stessa campagna e dello stesso regolamento (PF1, D&D, Starfinder).
// Il bonus collegato a un oggetto di Pathfinder lo segue spento: si accende quando chi lo riceve lo indossa.
// Solo nella versione del master: nel kit del giocatore c'è una scheda sola.
window.ScambioOggetti = (() => {
  const LISTE = ['oggetti', 'armi', 'armature'];
  const quanti = (o) => (o.qta === '' || o.qta == null ? 1 : Math.max(0, Number(o.qta) || 0));
  const copia = (x) => JSON.parse(JSON.stringify(x));

  // da, a: dati delle due schede (p.pf1, p.dnd o p.sf). Restituisce la voce arrivata, o null
  function passa(da, a, lista, id, pezzi, uid) {
    const elenco = LISTE.includes(lista) ? da[lista] : null;
    const o = Array.isArray(elenco) ? elenco.find((x) => x.id === id) : null;
    if (!o || da === a) return null;
    const aPezzi = lista === 'oggetti', ne = aPezzi ? Math.max(1, Math.min(quanti(o) || 1, Math.floor(Number(pezzi) || 1))) : 1;
    const tutto = !aPezzi || ne >= quanti(o);
    const nuovo = { ...copia(o), id: uid() };
    if (aPezzi) { nuovo.qta = ne; nuovo.dove = 'zaino'; }
    if (lista === 'armature') nuovo.indossata = false;
    for (const k of ['sintonizzato', 'acceso', 'attivo']) if (k in nuovo) nuovo[k] = false; // la sintonia non passa con l'oggetto
    // Bonus collegato: quello permanente (un manuale già letto) resta a chi l'ha avuto
    delete nuovo.bonusId;
    const b = o.bonusId ? (da.bonus || []).find((x) => x.id === o.bonusId) : null;
    if (b && !b.permanente) {
      const suo = { ...copia(b), id: uid(), attivo: false };
      (a.bonus = a.bonus || []).push(suo);
      nuovo.bonusId = suo.id;
      if (tutto) da.bonus = da.bonus.filter((x) => x !== b);
    }
    // Oggetto dell'officina: la sua voce (cariche, crescita, immagine) va con lui, o si copia se qualche pezzo resta
    const cr = o.creazioneId ? (da.creazioni || []).find((x) => x.id === o.creazioneId) : null;
    if (cr) {
      const sua = { ...copia(cr), id: tutto ? cr.id : uid(), collegato: nuovo.id };
      (a.creazioni = a.creazioni || []).push(sua);
      nuovo.creazioneId = sua.id;
      if (tutto) da.creazioni = da.creazioni.filter((x) => x !== cr);
    } else delete nuovo.creazioneId;
    (a[lista] = a[lista] || []).push(nuovo);
    if (tutto) da[lista] = elenco.filter((x) => x !== o); else o.qta = quanti(o) - ne;
    return nuovo;
  }

  let ctx = null;
  const tasto = (pg, lista, id) => (ctx ? `<button class="btn-piccolo" data-azione="ogg-a-pg" data-id="${pg}" data-lista="${lista}" data-ogg="${id}" title="Passalo a un altro personaggio della campagna">🤝 Dai a un altro PG</button>` : '');

  // c: { esc, uid, personaggio, personaggiDi, regDi, dati(sistema, p), fotoScheda(id, fn), salva, render, toast }
  function crea(c) {
    ctx = c;
    const { esc } = c;
    const sistema = (p) => c.regDi(p).scheda;
    return {
      'ogg-a-pg'(el) {
        const p = c.personaggio(el.dataset.id), sis = p && sistema(p), lista = el.dataset.lista;
        const o = p && LISTE.includes(lista) && c.dati(sis, p)[lista].find((x) => x.id === el.dataset.ogg);
        if (!o) return;
        const altri = c.personaggiDi(p.campagnaId).filter((x) => x.id !== p.id && ['PG', 'PNG'].includes(x.tipo) && sistema(x) === sis)
          .sort((x, y) => (y.tipo === 'PG') - (x.tipo === 'PG') || x.nome.localeCompare(y.nome, 'it'));
        if (!altri.length) { c.toast('Non ci sono altri personaggi in questa campagna', 'errore'); return; }
        const max = lista === 'oggetti' ? quanti(o) || 1 : 1;
        document.getElementById('scambio-overlay')?.remove();
        const ov = document.createElement('div');
        ov.id = 'scambio-overlay';
        ov.innerHTML = `<div class="info-box salva-box" role="dialog" aria-label="Dai a un altro personaggio">
          <div class="info-testa"><h2>🤝 ${esc(o.nome || 'Oggetto senza nome')}</h2></div>
          <div class="info-corpo"><div class="pf-riga">
            <label>A chi <select data-chi>${altri.map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}${x.tipo === 'PNG' ? ' (PNG)' : ''}</option>`).join('')}</select></label>
            ${max > 1 ? `<label>Quanti <input type="number" data-quanti min="1" max="${max}" value="1" class="pf-corto"> <span class="muto">di ${max}</span></label>` : ''}</div>
            <div class="pf-piede salva-scelte"><button class="primario" data-scelta="dai">Dai</button><button data-scelta="no">Annulla</button></div></div></div>`;
        const chiudi = () => { ov.remove(); document.removeEventListener('keydown', tasti, true); };
        const dai = () => {
          const q = c.personaggio(ov.querySelector('[data-chi]').value), pezzi = ov.querySelector('[data-quanti]')?.value || 1;
          chiudi();
          if (!q) return;
          const dA = c.dati(sis, q);
          const nuovo = passa(c.dati(sis, p), dA, lista, o.id, pezzi, c.uid);
          if (!nuovo) return;
          // Scheda aperta: anche la copia di com'era cambia, se no «Lascia com'era» rifarebbe l'oggetto
          c.fotoScheda(p.id, (foto) => { if (foto[sis]) passa(foto[sis], {}, lista, o.id, pezzi, c.uid); });
          c.salva();
          c.render();
          c.toast(`🤝 <b>${esc(nuovo.nome || 'Oggetto')}</b>${nuovo.qta > 1 ? ` ×${nuovo.qta}` : ''} a ${esc(q.nome)}${lista === 'oggetti' ? ', nello zaino' : ''}${nuovo.bonusId ? ' · il bonus si accende quando lo indossa' : ''}`);
        };
        const tasti = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); } else if (e.key === 'Enter' && e.target.matches?.('#scambio-overlay :is(select, input)')) { e.preventDefault(); dai(); } };
        ov.addEventListener('click', (e) => { const s = e.target.closest('[data-scelta]')?.dataset.scelta; if (s === 'dai') dai(); else if (s || e.target === ov) chiudi(); });
        document.addEventListener('keydown', tasti, true);
        document.body.appendChild(ov);
        ov.querySelector('[data-chi]').focus();
      },
    };
  }
  return { crea, passa, tasto };
})();
