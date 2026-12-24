'use strict';
// Fogli da mostrare: immagini e documenti preparati prima della partita (lettere, ritratti, indizi, pagine di PDF…), che il master
// mette sullo schermo dei giocatori con un clic, al posto della mappa; tolti, torna la mappa. Stanno nella campagna:
// c.tavolo.fogli = [{ id, nome (solo master), titolo (giocatori), pagine: [{ img, r }], pagina, zona }], c.tavolo.foglio = id di quello mostrato.
// Creato da src/scena.js, che passa le sue funzioni in «h». Le pagine le prepara src/pagine-documento.js.
window.creaFogli = function creaFogli(ctx, h) {
  const { esc, uid } = ctx;
  const { immagineOk, zonaDi, tasto, tavolo, leggi, finestra } = h;
  const MOLTE = 30; // pagine di un documento messe tutte insieme
  const elenco = (c) => leggi(c).fogli || [];
  const di = (c, id) => elenco(c).find((x) => x.id === id);
  const posto = (f) => Math.min(Math.max(0, Number(f.pagina) || 0), Math.max(0, f.pagine.length - 1));
  // Il foglio mostrato, nella forma di una scena senza pedine: così schermo e telefoni lo trattano come una mappa
  function mostrato(c) {
    const f = di(c, leggi(c).foglio), p = f && (f.pagine || [])[posto(f)];
    return p && immagineOk(p.img) ? { id: f.id, foglio: true, titolo: f.titolo, img: p.img, rapporto: p.r, zona: f.zona, segni: [] } : null;
  }
  const attr = (c, f) => `data-camp="${c.id}" data-fg="${f ? f.id : ''}"`;
  const daEl = (el) => { const c = ctx.campagna(el.dataset.camp); return { c, f: c && di(c, el.dataset.fg) }; };
  const errore = (e) => ctx.toast(`⚠ ${esc(e.message)}`, 'errore');

  // ---- Stato della pagina (non si salva) ----
  const aperti = new Map(); // campagna → foglio aperto per guardarlo
  let disegna = false; // si sta scegliendo la porzione
  let attesa = null; // documento lungo: { c, doc, scritto } finché non si scelgono le pagine
  let lavoro = '';

  // ---- Aggiungere ----
  async function metti(c, doc, numeri) {
    const pagine = [];
    for (const n of numeri) {
      lavoro = numeri.length > 1 ? `Preparo la pagina ${pagine.length + 1} di ${numeri.length}…` : 'Preparo il file…';
      const b = document.querySelector('[data-fg-lavoro]');
      if (b) b.textContent = lavoro;
      pagine.push(await doc.pagina(n));
    }
    const f = { id: uid(), nome: doc.nome.slice(0, 80), titolo: '', pagine, pagina: 0, zona: null };
    const t = tavolo(ctx.campagna(c.id) || c);
    (t.fogli = t.fogli || []).push(f);
    ctx.salva();
    return f;
  }
  async function aggiungi(id, files) {
    if (lavoro) { ctx.toast('Aspetta: sto ancora preparando il file di prima'); return; }
    const errori = [];
    let quanti = 0;
    lavoro = 'Leggo il file…';
    ctx.render();
    try {
      for (const file of files) {
        let doc = null;
        try {
          doc = await window.PagineDocumento.apri(file, ctx.riduciImmagine);
          const c = ctx.campagna(id);
          if (!c) return;
          // Un documento lungo di solito serve solo in parte: il master sceglie le pagine
          if (doc.totale > 1 && files.length === 1) { attesa?.doc.chiudi(); attesa = { c: id, doc }; doc = null; continue; }
          await metti(c, doc, Array.from({ length: Math.min(doc.totale, MOLTE) }, (_, i) => i + 1));
          if (doc.totale > MOLTE) errori.push(`${esc(file.name)}: prese le prime ${MOLTE} pagine su ${doc.totale}. Per sceglierle, aggiungilo da solo`);
          quanti++;
        } catch (e) { errori.push(`${esc(file.name || 'file')}: ${esc(e.message)}`); } finally { doc?.chiudi(); }
      }
    } finally { lavoro = ''; ctx.render(); }
    if (errori.length) ctx.toast(`⚠ ${errori.join('<br>')}`, 'errore');
    else if (quanti) ctx.toast(`📜 ${quanti === 1 ? 'Aggiunto' : `Aggiunti ${quanti} file`}: i giocatori non lo vedono finché non premi «📺 Mostra»`);
  }

  // ---- Disegno ----
  const vivo = (c, f) => leggi(c).foglio === f.id;
  const tastoMostra = (c, f) => tasto('fg-mostra', vivo(c, f) ? '📺 Lo vedono · togli' : '📺 Mostra', attr(c, f), vivo(c, f) ? 'I giocatori lo stanno vedendo: clic per toglierlo (torna la mappa, se c’era)' : 'Lo mette sullo schermo dei giocatori e sui telefoni collegati', vivo(c, f));
  const pagine = (c, f) => (f.pagine.length < 2 ? '' : `<span class="fg-pagine"><button type="button" class="btn-mini" data-azione="fg-pagina" data-d="-1" ${attr(c, f)} title="Pagina precedente"${posto(f) ? '' : ' disabled'}>◀</button> ${posto(f) + 1}/${f.pagine.length} <button type="button" class="btn-mini" data-azione="fg-pagina" data-d="1" ${attr(c, f)} title="Pagina successiva"${posto(f) < f.pagine.length - 1 ? '' : ' disabled'}>▶</button></span>`);
  function carta(c, f, k, l) {
    const p = f.pagine[posto(f)], scelto = aperti.get(c.id) === f.id;
    return `<div class="fg-carta${vivo(c, f) ? ' viva' : ''}${scelto ? ' scelta' : ''}"><button type="button" class="fg-mini" data-azione="fg-apri" ${attr(c, f)} aria-expanded="${scelto}" title="Guardalo, dagli un titolo, scegli la porzione">${immagineOk(p?.img) ? `<img src="${p.img}" alt="">` : '📄'}</button>
      <input value="${esc(f.nome || '')}" maxlength="80" placeholder="Solo per te" aria-label="Nome" data-fg-campo="nome" ${attr(c, f)}>
      <div class="sn-riga">${tastoMostra(c, f)}${pagine(c, f)}</div>
      <div class="sn-riga"><button type="button" class="btn-mini" data-azione="fg-sposta" data-d="-1" ${attr(c, f)} title="Prima"${k ? '' : ' disabled'}>←</button><button type="button" class="btn-mini" data-azione="fg-sposta" data-d="1" ${attr(c, f)} title="Dopo"${k < l.length - 1 ? '' : ' disabled'}>→</button>
        <button type="button" class="btn-x" data-azione="fg-elimina" ${attr(c, f)} title="Elimina">×</button></div></div>`;
  }
  function grande(c, f) {
    const p = f.pagine[posto(f)], z = zonaDi(f), a = attr(c, f);
    if (!immagineOk(p?.img)) return '';
    return `<div class="fg-grande"><div class="sn-riga"><label>Titolo per i giocatori <input maxlength="80" value="${esc(f.titolo || '')}" placeholder="Facoltativo" data-fg-campo="titolo" ${a}></label>
        ${tastoMostra(c, f)}${pagine(c, f)}
        ${tasto('fg-zona', '▭ Porzione', a, 'Trascina un rettangolo sulla pagina: i giocatori vedono solo quello, ingrandito. Dentro il rettangolo, trascini per spostarlo', disegna)}
        ${tasto('fg-intera', '⛶ Pagina intera', a, 'I giocatori vedono tutta la pagina', !f.zona)}
        <button type="button" class="btn-piccolo" data-azione="fg-apri" ${a}>Chiudi</button></div>
      ${disegna ? '<div class="muto">Trascina sulla pagina per scegliere il pezzo da mostrare: utile per leggere bene un testo o per non svelare il resto.</div>' : ''}
      <div class="sn-vista"><div class="fg-foglio${disegna ? ' sn-disegna' : ''}" ${a} style="--fg-r:${p.r || 1}"><img src="${p.img}" alt="${esc(f.nome || 'Foglio')}" draggable="false">${f.zona || disegna ? `<div class="sn-zona${disegna ? ' sn-attiva' : ''}" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%"></div>` : ''}</div></div></div>`;
  }
  function vista(c) {
    const l = elenco(c), f = di(c, aperti.get(c.id)), q = attesa?.c === c.id ? attesa.doc : null;
    return `<section class="pannello fg" data-fg-qui="${c.id}"><div class="sn-riga"><h3>📜 Immagini e documenti da mostrare</h3><button type="button" class="btn-piccolo" data-azione="fg-aggiungi" data-camp="${c.id}"${lavoro ? ' disabled' : ''}>+ Aggiungi file</button>${lavoro ? `<span class="muto" data-fg-lavoro role="status">${esc(lavoro)}</span>` : ''}</div>
      ${q ? `<form class="sn-aiuto sn-riga" data-form="fg-pagine" autocomplete="off"><input type="hidden" name="camp" value="${c.id}"><span><b>${esc(q.nome)}</b> ha ${q.totale} pagine. Quali preparo?</span>
        <input name="pagine" value="1-${Math.min(q.totale, MOLTE)}" class="fg-quali" aria-label="Pagine da preparare" title="Per esempio 3 oppure 1-4, 9"${lavoro ? ' disabled' : ''}><button class="btn-piccolo primario"${lavoro ? ' disabled' : ''}>Prepara</button><button type="button" class="btn-piccolo" data-azione="fg-lascia"${lavoro ? ' disabled' : ''}>Lascia stare</button><small class="muto">Per esempio «3» o «1-4, 9». Al massimo ${MOLTE} alla volta.</small></form>` : ''}
      ${l.length ? `<div class="fg-elenco">${l.map((x, k) => carta(c, x, k, l)).join('')}</div>${f ? grande(c, f) : ''}` : ''}
      <p class="muto">${l.length ? '' : 'Prepara qui lettere, ritratti, indizi, mappe antiche. Al tavolo li mostri con un clic, al posto della mappa; quando li togli, la mappa torna. '}Immagini, PDF, Word e testi: puoi anche trascinarli qui.</p></section>`;
  }
  // Nel tracker: una riga per mostrarli durante lo scontro
  function nelTracker(c) {
    const l = elenco(c);
    if (!l.length) return '';
    const f = di(c, leggi(c).foglio);
    return `<div class="inc-musica fg-nel-tracker"><div class="sn-riga"><b>📜 Da mostrare</b><select data-fg-scegli data-camp="${c.id}" aria-label="Immagine o documento da mostrare ai giocatori"><option value="">${f ? 'Niente (togli)' : 'Scegli…'}</option>${l.map((x) => `<option value="${x.id}"${f === x ? ' selected' : ''}>${esc(x.nome || 'Senza nome')}</option>`).join('')}</select>
      ${f ? `${tastoMostra(c, f)}${pagine(c, f)}` : ''}</div></div>`;
  }

  // ---- Azioni ----
  function mostra(c, id) {
    const t = tavolo(c);
    t.foglio = id;
    ctx.salva(); ctx.render();
    if (id) finestra(c);
  }
  const azioni = {
    'fg-aggiungi'(el) {
      const i = document.createElement('input'), id = el.dataset.camp;
      i.type = 'file'; i.multiple = true; i.accept = window.PagineDocumento.accetta;
      i.addEventListener('change', () => { if (i.files?.length) aggiungi(id, [...i.files]); });
      i.click();
    },
    'fg-lascia'() { attesa?.doc.chiudi(); attesa = null; ctx.render(); },
    'fg-apri'(el) { const { c, f } = daEl(el); if (!f) return; disegna = false; if (aperti.get(c.id) === f.id) aperti.delete(c.id); else aperti.set(c.id, f.id); ctx.render(); },
    'fg-mostra'(el) { const { c, f } = daEl(el); if (f) mostra(c, vivo(c, f) ? '' : f.id); },
    'fg-pagina'(el) { const { f } = daEl(el); if (!f) return; f.pagina = Math.min(f.pagine.length - 1, Math.max(0, posto(f) + Number(el.dataset.d))); f.zona = null; ctx.salva(); ctx.render(); },
    'fg-zona'(el) { if (!daEl(el).f) return; disegna = !disegna; ctx.render(); },
    'fg-intera'(el) { const { f } = daEl(el); if (!f) return; f.zona = null; disegna = false; ctx.salva(); ctx.render(); },
    'fg-sposta'(el) {
      const { c, f } = daEl(el), l = f && c.tavolo.fogli, i = f ? l.indexOf(f) : -1, j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= l.length) return;
      l.splice(j, 0, l.splice(i, 1)[0]);
      ctx.salva(); ctx.render();
    },
    'fg-elimina'(el) {
      const { c, f } = daEl(el);
      if (!f || !confirm(`Eliminare «${f.nome || 'senza nome'}»? Resta nel cestino per 30 giorni.`)) return;
      c.tavolo.fogli = c.tavolo.fogli.filter((x) => x !== f);
      if (c.tavolo.foglio === f.id) c.tavolo.foglio = '';
      ctx.salva(); ctx.render();
    },
  };
  const moduli = {
    async 'fg-pagine'(m) {
      const c = ctx.campagna(m.get('camp')), q = attesa;
      if (!c || !q || lavoro) return;
      const n = window.PagineDocumento.scelte(m.get('pagine'), q.doc.totale);
      if (!n.length) { ctx.toast(`Scrivi le pagine da 1 a ${q.doc.totale}, per esempio 1-3`, 'errore'); return; }
      if (n.length > MOLTE) { ctx.toast(`Troppe pagine insieme: al massimo ${MOLTE}`, 'errore'); return; }
      try {
        lavoro = 'Preparo il file…'; ctx.render();
        const f = await metti(c, q.doc, n);
        aperti.set(c.id, f.id);
        q.doc.chiudi();
        if (attesa === q) attesa = null;
        ctx.toast(`📜 ${n.length === 1 ? 'Pagina pronta' : `${n.length} pagine pronte`}: i giocatori non vedono niente finché non premi «📺 Mostra»`);
      } catch (e) { errore(e); } finally { lavoro = ''; ctx.render(); }
    },
  };
  function input(el) {
    const k = el.dataset.fgCampo;
    if (!k) return el.dataset.fgScegli !== undefined;
    const { f } = daEl(el);
    if (f && ['nome', 'titolo'].includes(k)) { f[k] = el.value; ctx.salva(); }
    return true;
  }
  function change(el) {
    if (el.dataset.fgScegli === undefined) return !!el.dataset.fgCampo;
    const c = ctx.campagna(el.dataset.camp);
    if (c) mostra(c, di(c, el.value) ? el.value : '');
    return true;
  }

  // ---- Porzione col trascinamento, file lasciati sulla pagina ----
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerdown', (e) => {
      const el = e.target.closest?.('.fg-foglio.sn-disegna');
      if (!el || e.button !== 0) return;
      const { f } = daEl(el);
      if (!f) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(), era = f.zona ? zonaDi(f) : null, box = el.querySelector('.sn-zona');
      const punto = (ev) => ({ x: Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)) });
      const da = punto(e);
      let nuova = era, mosso = false;
      const mv = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        mosso = true;
        nuova = h.zonaTrascinata(era, da, punto(ev));
        const z = nuova || { x: 0, y: 0, w: 1, h: 1 };
        Object.assign(box.style, { left: `${z.x * 100}%`, top: `${z.y * 100}%`, width: `${z.w * 100}%`, height: `${z.h * 100}%` });
      };
      const up = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (mosso) { f.zona = nuova; ctx.salva(); ctx.render(); }
      };
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* puntatore già finito */ }
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    const qui = (e) => ([...(e.dataTransfer?.types || [])].includes('Files') ? document.querySelector('[data-fg-qui]') : null);
    document.addEventListener('dragover', (e) => { const q = qui(e); if (!q) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; q.classList.add('al-sopra'); });
    document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.querySelector('[data-fg-qui]')?.classList.remove('al-sopra'); });
    document.addEventListener('drop', (e) => { const q = qui(e); if (!q) return; e.preventDefault(); q.classList.remove('al-sopra'); aggiungi(q.dataset.fgQui, [...e.dataTransfer.files]); });
  }
  return { azioni, moduli, vista, nelTracker, mostrato, aggiungi, input, change };
};
