'use strict';
// Galleria di immagini del personaggio: p.immagini = [{ id, img (data URL), titolo }]. Da ogni immagine si può fare il ritratto o lo sfondo della scheda.
// Creato da src/app.js, che passa le sue funzioni in «ctx». Con la sessione dal vivo la galleria non viaggia (è pesante): resta su questo
// dispositivo e nel file della scheda.
window.creaGalleria = function creaGalleria(ctx) {
  const { esc, uid } = ctx;
  const MASSIMO = 24, LATO = 1200;
  const buona = (x) => /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(x?.img || '');
  const lista = (p) => (Array.isArray(p?.immagini) ? p.immagini.filter(buona) : []);

  function vista(p) {
    const ll = lista(p), a = `data-id="${p.id}"`;
    return `<section class="pannello gal-blocco" data-blocco="immagini"><h3>🖼 Immagini di ${esc(p.nome)}${ll.length ? ` <small class="muto">${ll.length}</small>` : ''}</h3>
      ${ll.length ? `<div class="gal-griglia">${ll.map((x) => `<figure class="gal-voce"><button class="gal-foto" data-azione="gal-apri" ${a} data-img="${x.id}" title="Ingrandisci"><img src="${x.img}" alt="${esc(x.titolo || 'Immagine del personaggio')}" loading="lazy"></button>
        <input data-gal-titolo="${p.id}:${x.id}" value="${esc(x.titolo || '')}" maxlength="80" placeholder="Didascalia" aria-label="Didascalia">
        <div class="gal-tasti"><button class="btn-mini" data-azione="gal-ritratto" ${a} data-img="${x.id}" title="Usa come ritratto: scegli l'inquadratura">👤 Ritratto</button><button class="btn-mini" data-azione="gal-sfondo" ${a} data-img="${x.id}" title="Usa come sfondo di questa scheda">🌄 Sfondo</button><button class="btn-mini" data-azione="gal-togli" ${a} data-img="${x.id}" title="Togli l'immagine" aria-label="Togli l'immagine">×</button></div></figure>`).join('')}</div>`
      : '<p class="muto">Altri ritratti, l\'armatura nuova, il compagno, la forma animale… Puoi sceglierne più di una insieme.</p>'}
      <div class="barra-azioni"><button data-azione="gal-aggiungi" ${a} ${ll.length >= MASSIMO ? 'disabled' : ''}>+ Aggiungi immagini</button>${ll.length >= MASSIMO ? `<span class="muto">Al massimo ${MASSIMO}: togline una per aggiungerne altre.</span>` : ''}</div></section>`;
  }

  // Immagine a tutto schermo, con avanti e indietro
  function apri(p, id) {
    const ll = lista(p);
    let i = ll.findIndex((x) => x.id === id);
    if (i < 0) return;
    const o = document.createElement('div');
    o.className = 'gal-visore';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', `Immagini di ${p.nome}`);
    const disegna = () => { o.innerHTML = `<button class="gal-chiudi" data-gal="x" title="Chiudi (Esc)">×</button>${ll.length > 1 ? '<button class="gal-prima" data-gal="-1" title="Precedente">‹</button><button class="gal-dopo" data-gal="1" title="Successiva">›</button>' : ''}<img src="${ll[i].img}" alt="">${ll[i].titolo || ll.length > 1 ? `<div class="gal-didascalia">${esc(ll[i].titolo || '')}${ll.length > 1 ? ` <small>${i + 1} di ${ll.length}</small>` : ''}</div>` : ''}`; };
    const passa = (d) => { i = (i + d + ll.length) % ll.length; disegna(); };
    const chiudi = () => { document.removeEventListener('keydown', tasti, true); o.remove(); };
    const tasti = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key !== 'Escape' && (!d || e.altKey)) return; e.preventDefault(); e.stopPropagation(); if (d) passa(d); else chiudi(); };
    o.addEventListener('click', (e) => { const b = e.target.closest('[data-gal]'); if (b && b.dataset.gal !== 'x') passa(Number(b.dataset.gal)); else if (b || e.target === o) chiudi(); });
    document.addEventListener('keydown', tasti, true);
    disegna();
    document.body.appendChild(o);
    o.querySelector('button').focus();
  }

  const di = (el) => { const p = ctx.personaggio(el.dataset.id); return { p, x: lista(p).find((y) => y.id === el.dataset.img) }; };
  const fine = (p) => { p.modificato = Date.now(); ctx.salva(); ctx.render(); };
  // Aggiunge i file scelti; quelli illeggibili si saltano e si dicono
  async function aggiungi(p, file) {
    const posto = Math.max(0, MASSIMO - lista(p).length), presi = [...file].slice(0, posto), saltati = [];
    const nuove = [];
    for (const f of presi) {
      try {
        if (f.size > 30 * 1024 * 1024) throw new Error('troppo grande');
        const img = await ctx.riduci(f, LATO);
        if (!buona({ img })) throw new Error('formato non valido');
        nuove.push({ id: uid(), img, titolo: '' });
      } catch { saltati.push(f.name); }
    }
    if (nuove.length) { p.immagini = [...(Array.isArray(p.immagini) ? p.immagini : []), ...nuove]; fine(p); }
    const resto = file.length - presi.length;
    ctx.toast(`${nuove.length === 1 ? '🖼 Immagine aggiunta' : `🖼 ${nuove.length} immagini aggiunte`}${saltati.length ? `<br>⚠ Non lette: ${esc(saltati.join(', '))}` : ''}${resto > 0 ? `<br>⚠ ${resto} in più del massimo di ${MASSIMO}` : ''}`, saltati.length || resto > 0 ? 'errore' : '');
  }
  const azioni = {
    'gal-aggiungi'(el) {
      const { p } = di(el);
      if (!p) return;
      const scelta = document.createElement('input');
      scelta.type = 'file';
      scelta.multiple = true;
      scelta.accept = 'image/png,image/jpeg,image/webp,image/gif';
      scelta.addEventListener('change', () => { if (scelta.files?.length) aggiungi(p, scelta.files); });
      scelta.click();
    },
    'gal-apri'(el) { const { p, x } = di(el); if (x) apri(p, x.id); },
    async 'gal-ritratto'(el) {
      const { p, x } = di(el);
      if (!x) return;
      try { const fatto = await ctx.ritaglia(x.img); if (fatto) { p.immagine = fatto; fine(p); ctx.toast('👤 Ritratto cambiato'); } } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'gal-sfondo'(el) { const { p, x } = di(el); if (x) { p.sfondo = x.img; fine(p); ctx.toast('🌄 Sfondo della scheda cambiato: con 🌄 accanto al nome regoli il velo'); } },
    'gal-togli'(el) { const { p, x } = di(el); if (x && confirm('Togliere questa immagine? Il ritratto e lo sfondo restano.')) { p.immagini = p.immagini.filter((y) => y !== x); if (!p.immagini.length) delete p.immagini; fine(p); } },
  };
  return {
    vista, azioni, aggiungi, lista,
    input(el) {
      if (!el.dataset.galTitolo) return false;
      const [pid, id] = el.dataset.galTitolo.split(':'), p = ctx.personaggio(pid), x = lista(p).find((y) => y.id === id);
      if (x) { x.titolo = el.value; ctx.salva(); }
      return true;
    },
  };
};
