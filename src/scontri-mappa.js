'use strict';
// Mappa con i segnalini: negli scontri preparati (src/scontri.js) e, messi in campo, nel tracker. La vede solo il master.
// Scontro preparato: s.mappa = immagine, s.segni = [{ id, chi (id della riga di mostri o del PNG), tag, nome, x, y }] (x e y da 0 a 1).
// In campo: inc.mappe = [{ id, nome, img, segni: [{ id, chi (id del combattente), x, y }] }]; il tag sta nel combattente (cb.tag).
// Oltre a mostri e PNG ci sono i segnalini di TIPI (trappole, oggetti…): al posto di «chi» hanno { tipo, nome, testo } e restano uguali in campo.
window.creaMappaScontro = function creaMappaScontro(ctx, t) {
  const { esc, uid } = ctx;
  const { n } = t;
  const immagineOk = (x) => (x && t.RE_IMMAGINE.test(x) ? x : '');
  const vista = new Map(); // per ogni mappa, solo in memoria: { zoom, scelto, segno, su, sx, rapporto, chiusa }
  const statoDi = (k) => { if (!vista.has(k)) vista.set(k, { zoom: 100, scelto: '', segno: '' }); return vista.get(k); };
  const TIPI = { trappola: ['☠︎', 'Trappola', 'es. CD 15 per trovarla, 2d10 perforanti'], magica: ['⚡', 'Trappola magica', 'es. glifo: CD 16, 5d8 da tuono'], oggetto: ['💎', 'Oggetto', 'cosa contiene, quanto vale'],
    porta: ['🚪', 'Porta segreta', 'es. CD 18 per trovarla, dove porta'], appunto: ['📝', 'Appunto', 'cosa succede qui'] };
  const voceTipo = (k) => (Object.hasOwn(TIPI, k || '') ? { chi: `tipo:${k}`, tipo: k, icona: TIPI[k][0], nome: TIPI[k][1], aiuto: TIPI[k][2], max: Infinity } : null);
  const dentro = (v) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;

  // ---- Le due mappe, viste nello stesso modo ----
  function preparata(c, s) {
    const voci = [...s.mostri.map((m) => ({ chi: m.id, nome: m.nome, max: Math.max(1, n(m.qta)), tipo: 'mostro' })),
      ...s.png.map((id) => ctx.personaggio(id)).filter(Boolean).map((p) => ({ chi: p.id, nome: p.nome, max: 1, tipo: 'png' }))];
    if (!Array.isArray(s.segni)) s.segni = [];
    return { c, s, k: `p:${s.id}`, img: immagineOk(s.mappa), lista: s.segni, voci, tagDi: (g) => g.tag, nomeDi: (g, v) => String(g.nome || '').trim() || v.nome, tagUsati: () => s.segni };
  }
  function inCampo(c, mp) {
    const inc = t.incontroDi(c);
    const voci = inc.combattenti.map((cb) => {
      const i = t.info(cb);
      return { chi: cb.id, cb, nome: i.nome, max: 1, tipo: i.pg ? (i.tipo === 'PG' ? 'pg' : 'png') : 'mostro', classi: `${cb.id === inc.attivo ? ' sm-turno' : ''}${i.pfMax > 0 && i.pf <= 0 ? ' sm-terra' : ''}${cb.nascosto ? ' sm-nascosto' : ''}` };
    });
    const cbDi = (g) => inc.combattenti.find((x) => x.id === g.chi);
    return { c, mp, inc, k: `c:${mp.id}`, img: immagineOk(mp.img), lista: mp.segni, voci, tagDi: (g) => cbDi(g)?.tag || '', nomeDi: (g, v) => (v.icona && String(g.nome || '').trim()) || v.nome, tagUsati: () => inc.combattenti.filter((x) => x.tag).map((x) => ({ chi: x.mostro || x.id, tag: x.tag })) };
  }
  function trova(el) {
    const c = ctx.campagna(el.dataset.camp);
    const [tipo, id] = String(el.dataset.sm || '').split(':');
    if (!c) return null;
    if (tipo === 'p') { const s = (c.scontri || []).find((x) => x.id === id); return s ? preparata(c, s) : null; }
    const mp = (t.incontroDi(c).mappe || []).find((x) => x.id === id);
    return mp ? inCampo(c, mp) : null;
  }
  // Segnalini ancora validi (la riga o il combattente esiste), al massimo quanti sono i mostri della riga
  function segniDi(q) {
    const conta = {};
    return q.lista.map((g) => ({ g, v: g.tipo ? voceTipo(g.tipo) : q.voci.find((v) => v.chi === g.chi) })).filter(({ g, v }) => v?.icona || (v && (conta[g.chi] = (conta[g.chi] || 0) + 1) <= v.max));
  }
  const mancano = (q) => { const l = segniDi(q); return q.voci.map((v) => ({ v, messi: l.filter((x) => x.g.chi === v.chi).length })); };
  // Chi si mette col prossimo clic: quello scelto, o il primo che manca
  function prossimo(q) {
    const tipo = voceTipo(String(statoDi(q.k).scelto).replace(/^tipo:/, ''));
    if (tipo) return tipo;
    const l = mancano(q).filter((x) => x.messi < x.v.max);
    return (l.find((x) => x.v.chi === statoDi(q.k).scelto) || (q.mp ? null : l[0]))?.v || null;
  }
  // Tag proposto: le prime lettere del nome, quante ne servono per non confondersi con un altro mostro, e un numero (G1, G2, GO1…)
  function tagLibero(usati, chi, nome) {
    const lettere = String(nome || '').normalize('NFD').replace(/[^a-z]/gi, '').toUpperCase() || 'X';
    const prefisso = (x) => String(x.tag || '').toUpperCase().replace(/\d+$/, '');
    let p = lettere[0];
    for (let i = 1; i <= Math.min(3, lettere.length); i++) { p = lettere.slice(0, i); if (!usati.some((x) => x.chi !== chi && prefisso(x) === p)) break; }
    const presi = new Set(usati.map((x) => String(x.tag || '').toUpperCase()));
    let i = 1;
    while (presi.has(p + i)) i++;
    return p + i;
  }

  // ---- Disegno ----
  const attr = (q) => `data-camp="${q.c.id}" data-sm="${q.k}"`;
  function disegnaSegni(q) {
    const st = statoDi(q.k);
    return segniDi(q).map(({ g, v }) => `<button type="button" class="sm-segno sm-${v.tipo}${v.classi || ''}${st.segno === g.id ? ' sm-scelto' : ''}" style="left:${g.x * 100}%;top:${g.y * 100}%" data-azione="sm-segno" ${attr(q)} data-segno="${g.id}" title="${esc([`${v.icona ? v.nome : q.tagDi(g) || ''} ${v.icona ? g.nome || '' : q.nomeDi(g, v)}`.trim(), g.testo].filter(Boolean).join(': '))} (trascinalo per spostarlo)"><b>${v.icona || esc(q.tagDi(g) || '•')}</b><span>${esc(q.nomeDi(g, v))}</span></button>`).join('');
  }
  function disegnaBarra(q) {
    const l = mancano(q), p = prossimo(q);
    const tasti = l.filter((x) => !q.mp || x.messi < x.v.max).map(({ v, messi }) => `<button type="button" class="btn-piccolo sm-voce${p?.chi === v.chi ? ' acceso' : ''}" data-azione="sm-scegli" ${attr(q)} data-chi="${v.chi}" ${messi >= v.max ? 'disabled' : ''}>${esc(v.nome)}${v.max > 1 || messi ? ` <small>${messi}/${v.max}</small>` : ''}</button>`).join('');
    const altri = Object.keys(TIPI).map(voceTipo).map((v) => `<button type="button" class="btn-piccolo sm-voce sm-tipo${p?.chi === v.chi ? ' acceso' : ''}" data-azione="sm-scegli" ${attr(q)} data-chi="${v.chi}"><i class="sm-bollo sm-${v.tipo}"><b>${v.icona}</b></i>${v.nome}</button>`).join('');
    const aiuto = p?.icona ? `Clicca sulla mappa dove mettere: <b>${p.nome}</b>. Ripremi il suo tasto per smettere.` : !q.voci.length ? 'Aggiungi i mostri qui sopra e mettili sulla mappa, oppure scegli un altro segnalino.' : p ? `Clicca sulla mappa dove sta <b>${esc(p.nome)}</b>.` : tasti && q.mp ? 'Per mettere qualcun altro sulla mappa, sceglilo qui e clicca il punto.' : 'Tutti al loro posto. Trascina un segnalino per spostarlo.';
    return `${tasti ? `<div class="sm-voci">${tasti}</div>` : ''}<div class="sm-voci">${altri}</div><div class="muto">${aiuto} <small>Per precisione: ingrandisci con +, trascina il segnalino o, dopo averlo scelto, spostalo con le frecce (Maiusc: di più).</small></div>`;
  }
  // Sotto la mappa: nello scontro preparato l'elenco con tag e nome da scrivere, in campo solo il segnalino scelto
  const campiTipo = (q, g, v) => `<i class="sm-bollo sm-${v.tipo}" title="${v.nome}"><b>${v.icona}</b></i>
      <input class="sm-nome" maxlength="60" value="${esc(g.nome)}" placeholder="${v.nome}" aria-label="Nome" data-sm-campo="nome" ${attr(q)} data-segno="${g.id}">
      <button type="button" class="btn-x" data-azione="sm-via" ${attr(q)} data-segno="${g.id}" title="Togli dalla mappa">×</button>
      <textarea class="sm-testo" rows="2" placeholder="${v.aiuto}" aria-label="Appunto" data-sm-campo="testo" ${attr(q)} data-segno="${g.id}">${esc(g.testo)}</textarea>`;
  function disegnaElenco(q) {
    const l = segniDi(q), st = statoDi(q.k);
    if (q.mp) {
      const x = l.find(({ g }) => g.id === st.segno);
      if (x?.v.icona) return `<div class="sm-riga">${campiTipo(q, x.g, x.v)}</div>`;
      return x ? `<div class="pf-riga"><label>Tag <input class="sm-tag" maxlength="4" value="${esc(q.tagDi(x.g))}" data-sm-campo="tag" ${attr(q)} data-segno="${x.g.id}"></label><b>${esc(x.v.nome)}</b>
        <button type="button" class="btn-piccolo" data-azione="sm-vai" ${attr(q)} data-cb="${x.v.chi}">Vai alla sua riga ↓</button>
        <button type="button" class="btn-piccolo" data-azione="sm-via" ${attr(q)} data-segno="${x.g.id}">× Togli dalla mappa</button></div>` : '';
    }
    return l.map(({ g, v }) => `<div class="sm-riga${st.segno === g.id ? ' sm-scelta' : ''}" data-sm-riga="${g.id}">${v.icona ? campiTipo(q, g, v) : `
      <input class="sm-tag" maxlength="4" value="${esc(g.tag)}" placeholder="tag" aria-label="Tag" data-sm-campo="tag" ${attr(q)} data-segno="${g.id}">
      <input class="sm-nome" maxlength="60" value="${esc(g.nome)}" placeholder="${esc(v.nome)}" aria-label="Nome" data-sm-campo="nome" ${attr(q)} data-segno="${g.id}">
      <small class="muto">${esc(v.nome)}</small><button type="button" class="btn-x" data-azione="sm-via" ${attr(q)} data-segno="${g.id}" title="Togli dalla mappa">×</button>`}</div>`).join('');
  }
  function disegna(q) {
    const st = statoDi(q.k), a = attr(q);
    if (st.su || st.sx) setTimeout(() => scorri(q.k), 0); // la pagina è stata ridisegnata: si torna al punto che si guardava
    return `<div class="sm" data-sm-box="${q.k}">
      <div class="sm-barra">${disegnaBarra(q)}</div>
      <div class="sm-zoom"><button type="button" class="btn-mini" data-azione="sm-zoom" data-passo="-25" ${a} title="Rimpicciolisci">−</button> <span data-sm-zoom>${st.zoom}%</span> <button type="button" class="btn-mini" data-azione="sm-zoom" data-passo="25" ${a} title="Ingrandisci">+</button></div>
      <div class="sm-vista" data-sm-vista="${q.k}"><div class="sm-foglio" style="width:${st.zoom}%${st.rapporto ? `;aspect-ratio:${st.rapporto}` : ''}" data-azione="sm-metti" ${a}><img src="${q.img}" alt="Mappa dello scontro" draggable="false"><div class="sm-segni">${disegnaSegni(q)}</div></div></div>
      <div class="sm-elenco">${disegnaElenco(q)}</div></div>`;
  }
  const box = (k) => (typeof document === 'undefined' || !document.querySelectorAll ? null : [...document.querySelectorAll('[data-sm-box]')].find((x) => x.dataset.smBox === k));
  function scorri(k) { const v = box(k)?.querySelector('.sm-vista'), st = statoDi(k); if (v) { v.scrollTop = st.su || 0; v.scrollLeft = st.sx || 0; } }
  // Ridisegna solo ciò che è cambiato, senza ricaricare l'immagine né perdere il punto della mappa
  function aggiorna(q, soloSegni = false) {
    const b = box(q.k);
    if (!b) { ctx.render(); return; }
    b.querySelector('.sm-segni').innerHTML = disegnaSegni(q);
    if (soloSegni) return;
    b.querySelector('.sm-barra').innerHTML = disegnaBarra(q);
    b.querySelector('.sm-elenco').innerHTML = disegnaElenco(q);
  }

  // ---- Trascinamento (mouse e dito) e punto della mappa che si sta guardando ----
  let spostato = false; // il clic che segue un trascinamento non conta
  let ultima = ''; // mappa dell'ultimo segnalino scelto o messo: le frecce lo spostano
  // Frecce: spostano di poco il segnalino scelto (con Maiusc di più), per metterlo esattamente nella casella giusta
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', (e) => {
      const passo = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!passo || !ultima || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      const b = box(ultima), st = statoDi(ultima);
      const el = b && st.segno ? b.querySelector(`.sm-segno[data-segno="${st.segno}"]`) : null;
      const q = el && trova(el);
      const g = q?.lista.find((x) => x.id === st.segno);
      if (!g) return;
      e.preventDefault();
      const f = b.querySelector('.sm-foglio');
      // un pixel della mappa così com'è disegnata (con Maiusc dieci)
      const dx = (e.shiftKey ? 10 : 1) / Math.max(1, f.offsetWidth), dy = (e.shiftKey ? 10 : 1) / Math.max(1, f.offsetHeight);
      g.x = dentro(g.x + passo[0] * dx); g.y = dentro(g.y + passo[1] * dy);
      el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`;
      ctx.salva();
    });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerdown', (e) => {
      spostato = false;
      const el = e.target.closest?.('.sm-segno');
      const q = el && e.button === 0 && trova(el);
      const g = q && q.lista.find((x) => x.id === el.dataset.segno);
      if (!g) return;
      const r = el.closest('.sm-foglio').getBoundingClientRect();
      const da = { x: e.clientX, y: e.clientY, gx: g.x, gy: g.y };
      const muovi = (ev) => {
        if (ev.pointerId !== e.pointerId || (!spostato && Math.hypot(ev.clientX - da.x, ev.clientY - da.y) < 5)) return;
        spostato = true;
        g.x = dentro(da.gx + (ev.clientX - da.x) / r.width); g.y = dentro(da.gy + (ev.clientY - da.y) / r.height);
        el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`;
      };
      const fine = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        el.removeEventListener('pointermove', muovi); el.removeEventListener('pointerup', fine); el.removeEventListener('pointercancel', fine);
        if (spostato) { ctx.salva(); setTimeout(() => { spostato = false; }, 80); }
      };
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* puntatore già finito */ }
      el.addEventListener('pointermove', muovi); el.addEventListener('pointerup', fine); el.addEventListener('pointercancel', fine);
    });
    document.addEventListener('scroll', (e) => { const k = e.target.dataset?.smVista; if (k) { const st = statoDi(k); st.su = e.target.scrollTop; st.sx = e.target.scrollLeft; } }, true);
    document.addEventListener('load', (e) => { const b = e.target.closest?.('[data-sm-box]'); if (b && e.target.naturalHeight) statoDi(b.dataset.smBox).rapporto = e.target.naturalWidth / e.target.naturalHeight; }, true);
  }

  const azioni = {
    async 'sm-immagine'(el) {
      const s = ctx.campagna(el.dataset.camp)?.scontri?.find((x) => x.id === el.dataset.scId);
      if (!s) return;
      try {
        const url = await ctx.scegliImmagine(2000);
        if (!url) return;
        s.mappa = url;
        delete statoDi(`p:${s.id}`).rapporto;
        ctx.salva(); ctx.render();
      } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'sm-immagine-x'(el) {
      const s = ctx.campagna(el.dataset.camp)?.scontri?.find((x) => x.id === el.dataset.scId);
      if (!s || ((s.segni || []).length && !confirm('Togliere la mappa con tutti i suoi segnalini?'))) return;
      s.mappa = ''; s.segni = [];
      vista.delete(`p:${s.id}`);
      ctx.salva(); ctx.render();
    },
    'sm-scegli'(el) { const q = trova(el); if (!q) return; const st = statoDi(q.k); st.scelto = (q.mp || el.dataset.chi.startsWith('tipo:')) && st.scelto === el.dataset.chi ? '' : el.dataset.chi; aggiorna(q); },
    'sm-metti'(el, e) {
      const q = trova(el);
      if (!q || spostato) return;
      const st = statoDi(q.k), v = prossimo(q);
      if (!v) { if (st.segno) { st.segno = ''; aggiorna(q); } return; }
      const r = el.getBoundingClientRect();
      const g = { id: uid(), ...(v.icona ? { tipo: v.tipo, nome: '', testo: '' } : { chi: v.chi }), x: dentro((e.clientX - r.left) / r.width), y: dentro((e.clientY - r.top) / r.height) };
      if (v.icona) { /* senza tag */ } else if (q.mp) { if (!v.cb.tag) v.cb.tag = tagLibero(q.tagUsati(), v.cb.mostro || v.chi, v.nome); } else Object.assign(g, { tag: tagLibero(q.tagUsati(), v.chi, v.nome), nome: '' });
      q.lista.push(g);
      st.segno = g.id;
      st.scelto = v.chi;
      ultima = q.k;
      ctx.salva();
      aggiorna(q);
    },
    'sm-segno'(el) {
      const q = trova(el);
      if (!q || spostato) return;
      const st = statoDi(q.k);
      st.segno = el.dataset.segno;
      ultima = q.k;
      aggiorna(q);
      box(q.k)?.querySelector(`[data-sm-riga="${st.segno}"]`)?.scrollIntoView({ block: 'nearest' });
    },
    'sm-via'(el) {
      const q = trova(el);
      const i = q ? q.lista.findIndex((g) => g.id === el.dataset.segno) : -1;
      if (i < 0) return;
      q.lista.splice(i, 1);
      statoDi(q.k).segno = '';
      ctx.salva();
      aggiorna(q);
    },
    'sm-zoom'(el) {
      const q = trova(el);
      if (!q) return;
      const st = statoDi(q.k), prima = st.zoom, b = box(q.k);
      st.zoom = Math.min(400, Math.max(25, prima + Number(el.dataset.passo)));
      if (!b) { ctx.render(); return; }
      // Il centro di quello che si guarda resta al centro
      const v = b.querySelector('.sm-vista'), f = st.zoom / prima;
      const su = (v.scrollTop + v.clientHeight / 2) * f - v.clientHeight / 2, sx = (v.scrollLeft + v.clientWidth / 2) * f - v.clientWidth / 2;
      b.querySelector('.sm-foglio').style.width = `${st.zoom}%`;
      b.querySelector('[data-sm-zoom]').textContent = `${st.zoom}%`;
      v.scrollTop = su; v.scrollLeft = sx;
    },
    'sm-apri'(el) { const q = trova(el); if (q) { const st = statoDi(q.k); st.chiusa = !st.chiusa; ctx.render(); } },
    'sm-vai'(el) { t.vaiA(el.dataset.cb); },
    // Pedine sullo schermo dei giocatori: sì o no (solo i combattenti visibili; i segni del master restano nascosti)
    'sm-pedine'(el) {
      const q = trova(el);
      if (!q?.mp) return;
      q.mp.pedine = !q.mp.pedine;
      ctx.salva(); ctx.render();
    },
    'sm-mostra'(el) {
      const q = trova(el);
      if (!q?.mp) return;
      t.mostraScena(q.inc, q.mp.img, 'Mappa', q.mp.id); // tra le scene dello scontro, mostrata da sola
      ctx.salva(); ctx.render();
      ctx.toast(`🖼 La mappa è sullo schermo dei giocatori, ${q.mp.pedine ? 'con le pedine dei combattenti visibili' : 'senza pedine'}${q.mp.img.length >= 900000 ? '. È troppo grande per i telefoni collegati: lì non compare' : ''}`);
    },
  };
  function scrivi(el) {
    const q = trova(el);
    const g = q?.lista.find((x) => x.id === el.dataset.segno);
    if (!g) return;
    if (g.tipo) { if (['nome', 'testo'].includes(el.dataset.smCampo)) g[el.dataset.smCampo] = el.value; } else if (q.mp) { const cb = q.inc.combattenti.find((x) => x.id === g.chi); if (cb) cb.tag = el.value.trim(); } else if (el.dataset.smCampo === 'tag') g.tag = el.value.trim(); else if (el.dataset.smCampo === 'nome') g.nome = el.value;
    ctx.salva();
    if (box(q.k)) aggiorna(q, true);
  }

  return {
    azioni,
    segniDi: (c, s) => (immagineOk(s.mappa) ? segniDi(preparata(c, s)).map((x) => x.g) : []),
    // Dentro lo scontro preparato
    editor(c, s, a) {
      const q = preparata(c, s);
      return `<div class="sm-sezione"><div class="pf-riga"><b>🗺 Mappa</b><button type="button" class="btn-piccolo" data-azione="sm-immagine" ${a}>${q.img ? 'Cambia immagine' : '+ Inserisci una mappa o un\'immagine'}</button>${q.img ? `<button type="button" class="btn-piccolo" data-azione="sm-immagine-x" ${a}>× mappa</button>` : ''}
        <span class="muto">${q.img ? 'La vedi solo tu.' : 'Ci metti sopra i mostri con tag e nome, le trappole, gli oggetti, le porte segrete e i tuoi appunti.'}</span></div>${q.img ? disegna(q) : ''}</div>`;
    },
    // Nel tracker, quando lo scontro è in campo
    campo(c, inc) {
      return (inc.mappe || []).filter((mp) => immagineOk(mp.img)).map((mp) => {
        const q = inCampo(c, mp), st = statoDi(q.k), a = attr(q);
        return `<div class="inc-musica"><div class="pf-riga"><button class="btn-mini" data-azione="sm-apri" ${a} aria-expanded="${!st.chiusa}" title="${st.chiusa ? 'Apri' : 'Chiudi'}">${st.chiusa ? '▾' : '▴'}</button><b>🗺 Mappa${mp.nome ? `: ${esc(mp.nome)}` : ''}</b> <span class="muto">la vedi solo tu</span>
          <button class="btn-piccolo" data-azione="sm-mostra" ${a} title="Mette la mappa sullo schermo dei giocatori come scena">🖼 Mostra ai giocatori</button>
          <button class="btn-piccolo${mp.pedine ? ' acceso' : ''}" data-azione="sm-pedine" ${a} aria-pressed="${!!mp.pedine}" title="${mp.pedine ? 'I giocatori vedono le pedine dei combattenti visibili sulla mappa: clic per nasconderle' : 'I giocatori vedono la mappa senza pedine: clic per mostrarle (chi è nascosto e i tuoi segni restano nascosti)'}">♟ Pedine ${mp.pedine ? 'visibili' : 'nascoste'}</button></div>${st.chiusa ? '' : disegna(q)}</div>`;
      }).join('');
    },
    // Mettendo in campo: «arrivi» = { id della riga o del PNG: [combattenti creati] }. Dà tag e nomi e porta la mappa nel tracker
    metti(c, s, inc, arrivi) {
      if (!immagineOk(s.mappa)) return;
      const q = preparata(c, s), conta = {}, segni = [];
      if (!Array.isArray(inc.mappe)) inc.mappe = [];
      const gia = inc.mappe.find((m) => m.img === s.mappa);
      const usati = [...inc.combattenti, ...Object.values(arrivi).flat().filter(Boolean)];
      for (const { g, v } of segniDi(q)) {
        if (v.icona) { // trappole, oggetti… (con i rinforzi sulla stessa mappa ci sono già)
          if (!gia) segni.push({ ...g, id: uid() });
          continue;
        }
        const i = (conta[g.chi] = (conta[g.chi] || 0) + 1) - 1;
        const cb = arrivi[g.chi]?.[i];
        if (!cb || gia?.segni.some((x) => x.chi === cb.id)) continue; // non schierato, o già al suo posto
        const tag = String(g.tag || '').trim();
        // Rinforzi: se quel tag è già in campo, il primo libero
        const preso = tag && usati.some((x) => x !== cb && String(x.tag || '').toUpperCase() === tag.toUpperCase());
        cb.tag = preso ? tagLibero(usati.filter((x) => x.tag).map((x) => ({ chi: x.mostro || x.id, tag: x.tag })), cb.mostro || cb.id, v.nome) : tag;
        if (!cb.pgId && String(g.nome || '').trim()) cb.nome = g.nome.trim();
        segni.push({ id: uid(), chi: cb.id, x: g.x, y: g.y });
      }
      if (gia) gia.segni.push(...segni); else inc.mappe.push({ id: uid(), nome: s.nome || '', img: s.mappa, segni });
    },
    // Dal tracker allo scontro preparato: «righe» = { id del combattente: id della riga o del PNG }
    salva(s, inc, righe) {
      const mp = (inc.mappe || []).find((m) => immagineOk(m.img));
      if (!mp) return;
      s.mappa = mp.img;
      s.segni = mp.segni.filter((g) => g.tipo || righe[g.chi]).map((g) => {
        if (g.tipo) return { ...g, id: uid() };
        const cb = inc.combattenti.find((x) => x.id === g.chi);
        const riga = s.mostri.find((m) => m.id === righe[g.chi]);
        const base = String(cb.nome || '').replace(/\s+\d+$/, '');
        return { id: uid(), chi: righe[g.chi], tag: cb.tag || '', nome: riga && ctx.norm(base) !== ctx.norm(riga.nome) ? cb.nome : '', x: g.x, y: g.y };
      });
    },
    // Via i segnalini di chi non c'è più o che superano il numero di mostri
    pulisci(c, s) { if (s.segni?.length) { const ok = new Set(segniDi(preparata(c, s)).map((x) => x.g)); s.segni = s.segni.filter((g) => ok.has(g)); } },
    input(el) { if (!el.dataset.smCampo) return false; scrivi(el); return true; },
    change(el) { return !!el.dataset.smCampo; },
  };
};
