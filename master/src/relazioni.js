'use strict';
// Mappa delle relazioni: PG, PNG e fazioni collegati da linee.
// c.relazioni = { nodi: { id: { x, y } } (in % del riquadro), gruppi: [{ id, nome }] (fazioni e luoghi), legami: [{ id, a, b, tipo, nota }] }.
// I nodi sono personaggi della campagna o gruppi. Chi è nel cestino non si vede, ma se torna ritrova posto e legami.
window.creaRelazioni = function creaRelazioni(ctx) {
  const { esc, uid } = ctx;
  const TIPI = { alleato: ['Alleati', '#5fbf7a'], amico: ['Amici', '#7fc4d8'], famiglia: ['Famiglia', '#e0b45a'], amore: ['Amore', '#e88bb0'], membro: ['Fa parte di', '#9aa8ff'], servo: ['Al servizio di', '#c39be0'], rivale: ['Rivali', '#e8904a'], nemico: ['Nemici', '#e25a4e'], altro: ['Altro', '#a9a295'] };
  const vuote = { nodi: {}, gruppi: [], legami: [] };
  const leggi = (c) => (c.relazioni?.nodi ? c.relazioni : vuote);
  const dati = (c) => { if (!c.relazioni?.nodi) c.relazioni = { nodi: {}, gruppi: [], legami: [] }; return c.relazioni; };
  const scelti = {}; // nodo scelto per campagna, solo a schermo
  const limita = (v) => Math.min(95, Math.max(5, v));

  function nodi(c) {
    const r = leggi(c), pers = ctx.personaggiDi(c.id);
    return Object.entries(r.nodi).map(([id, pos]) => {
      const p = pers.find((x) => x.id === id), g = p ? null : r.gruppi.find((x) => x.id === id);
      return p || g ? { id, x: limita(Number(pos.x) || 50), y: limita(Number(pos.y) || 50), nome: (p || g).nome, p, tipo: p ? (p.tipo === 'PG' ? 'pg' : p.tipo === 'PNG' ? 'png' : 'mostro') : 'gruppo' } : null;
    }).filter(Boolean);
  }
  // Un posto libero: il punto più lontano da quelli già occupati
  function posto(c) {
    const occupati = nodi(c);
    let meglio = { x: 50, y: 50 }, d = -1;
    for (let y = 14; y <= 86; y += 12) for (let x = 10; x <= 90; x += 10) {
      const m = Math.min(1e6, ...occupati.map((n) => (n.x - x) ** 2 * 2.4 + (n.y - y) ** 2)) - ((x - 50) ** 2 + (y - 50) ** 2) / 1000;
      if (m > d) { d = m; meglio = { x, y }; }
    }
    return meglio;
  }
  // Tutti in cerchio; più giri se sono tanti
  function cerchio(ids) {
    const out = {}, giri = Math.ceil(ids.length / 14);
    ids.forEach((id, i) => { const g = i % giri, k = Math.floor(i / giri), tot = Math.ceil((ids.length - g) / giri), a = (k / tot) * 2 * Math.PI - Math.PI / 2 + g * 0.22; const s = 1 - g / (giri + 0.6); out[id] = { x: Math.round((50 + 41 * s * Math.cos(a)) * 10) / 10, y: Math.round((50 + 37 * s * Math.sin(a)) * 10) / 10 }; });
    return out;
  }

  function vista(c) {
    const r = leggi(c), nn = nodi(c), per = new Map(nn.map((n) => [n.id, n])), attr = `data-campagna="${c.id}"`;
    const pers = ctx.personaggiDi(c.id).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const fuori = pers.filter((p) => !per.has(p.id));
    const sc = per.get(scelti[c.id]);
    const legami = r.legami.filter((l) => per.has(l.a) && per.has(l.b));
    // Più legami tra gli stessi due: le etichette si spostano lungo la linea
    const conta = {};
    const linee = [], etichette = [];
    for (const l of legami) {
      const a = per.get(l.a), b = per.get(l.b), [t, col] = TIPI[l.tipo] || TIPI.altro, k = [l.a, l.b].sort().join(), n = (conta[k] = (conta[k] || 0) + 1);
      const spento = sc && l.a !== sc.id && l.b !== sc.id ? ' spento' : '';
      linee.push(`<line data-a="${l.a}" data-b="${l.b}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" class="${l.tipo === 'nemico' || l.tipo === 'rivale' ? 'tratteggio' : ''}${spento}" vector-effect="non-scaling-stroke"/>`);
      const f = n === 1 ? 0.5 : n % 2 ? 0.68 : 0.32;
      etichette.push(`<span class="rel-eti${spento}" data-a="${l.a}" data-b="${l.b}" data-f="${f}" style="left:${a.x + (b.x - a.x) * f}%;top:${a.y + (b.y - a.y) * f}%;--col:${col}">${esc(l.nota || t)}</span>`);
    }
    const vicini = new Set(sc ? legami.flatMap((l) => (l.a === sc.id || l.b === sc.id ? [l.a, l.b] : [])) : []);
    const cerchi = nn.map((n) => `<button class="rel-nodo rel-${n.tipo}${sc?.id === n.id ? ' scelto' : ''}${sc && sc.id !== n.id && !vicini.has(n.id) ? ' spento' : ''}" style="left:${n.x}%;top:${n.y}%" data-azione="rel-scegli" ${attr} data-id="${n.id}" aria-pressed="${sc?.id === n.id}"><span class="rel-tondo">${n.p ? ctx.ritratto(n.p) : '<span class="ritratto-iniziali">⚑</span>'}</span><span class="rel-nome">${esc(n.nome)}</span></button>`).join('');
    let lato;
    if (sc) {
      const suoi = legami.filter((l) => l.a === sc.id || l.b === sc.id);
      const altri = nn.filter((n) => n.id !== sc.id).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
      lato = `<h3>${sc.p ? `<a href="#/personaggio/${sc.id}">${esc(sc.nome)}</a>` : esc(sc.nome)}</h3>
        ${suoi.map((l) => { const [t, col] = TIPI[l.tipo] || TIPI.altro, verso = l.a === sc.id; const altro = per.get(verso ? l.b : l.a); return `<div class="rel-legame"><i style="background:${col}"></i><span>${l.tipo === 'membro' && !verso ? 'Ne fa parte' : l.tipo === 'servo' && !verso ? 'Lo serve' : esc(t)}: <b>${esc(altro.nome)}</b>${l.nota ? ` <small class="muto">${esc(l.nota)}</small>` : ''}</span><button class="btn-x" data-azione="rel-legame-x" ${attr} data-id="${l.id}" title="Togli il legame">×</button></div>`; }).join('') || '<p class="muto">Ancora nessun legame.</p>'}
        ${altri.length ? `<form class="rel-nuovo" data-form="rel-lega" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input type="hidden" name="a" value="${sc.id}">
          <label>Legame <select name="tipo">${Object.entries(TIPI).map(([k, [t]]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label><label>Con <select name="b">${altri.map((n) => `<option value="${n.id}">${esc(n.nome)}</option>`).join('')}</select></label>
          <input name="nota" maxlength="40" placeholder="Etichetta (facoltativa): sorella, gli deve la vita…"><button class="primario">Collega</button></form>` : '<p class="muto">Metti sulla mappa qualcun altro per collegarli.</p>'}
        <div class="barra-azioni"><button class="btn-piccolo" data-azione="rel-togli" ${attr} data-id="${sc.id}">${sc.p ? 'Togli dalla mappa' : '🗑 Elimina la fazione'}</button><button class="btn-piccolo" data-azione="rel-scegli" ${attr} data-id="">Chiudi</button></div>`;
    } else lato = nn.length ? '<h3>Legami</h3><p class="muto">Tocca qualcuno per vedere i suoi legami e aggiungerne. Trascinalo per spostarlo.</p>' : '<h3>Come funziona</h3><p class="muto">Metti sulla mappa PG, PNG e fazioni, poi collegali: alleati, nemici, parenti, chi è al servizio di chi.</p>';
    const usati = Object.entries(TIPI).filter(([k]) => legami.some((l) => l.tipo === k));
    return `<div class="rel-barra">${fuori.length ? `<select data-rel-aggiungi="${c.id}" aria-label="Aggiungi alla mappa"><option value="">+ metti sulla mappa…</option>${fuori.map((p) => `<option value="${p.id}">${esc(p.nome)} (${esc(p.tipo)})</option>`).join('')}</select>` : ''}
        ${fuori.some((p) => p.tipo === 'PG' || p.tipo === 'PNG') ? `<button data-azione="rel-tutti" ${attr}>Metti tutti i PG e PNG</button>` : ''}
        <form class="rel-nuovo-gruppo" data-form="rel-gruppo" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input name="nome" placeholder="Fazione o luogo" required><button>+ Aggiungi</button></form>
        ${nn.length > 2 ? `<button data-azione="rel-ordina" ${attr} title="Rimette tutti in cerchio">Disponi in cerchio</button>` : ''}</div>
      <div class="rel-corpo"><section class="pannello rel-pannello"><div class="rel-scorri"><div class="rel-mappa" data-rel-mappa="${c.id}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${linee.join('')}</svg>${etichette.join('')}${cerchi}${nn.length ? '' : '<p class="vuoto">La mappa è vuota.</p>'}</div></div>
        ${usati.length ? `<div class="rel-legenda">${usati.map(([, [t, col]]) => `<span><i style="background:${col}"></i>${esc(t)}</span>`).join('')}</div>` : ''}</section>
      <section class="pannello rel-lato">${lato}</section></div>`;
  }

  const fine = () => { ctx.salva(); ctx.render(); };
  // ---- Trascinamento: durante il gesto si spostano solo i pezzi della mappa, alla fine si salva ----
  let presa = null, mosso = false;
  document.addEventListener('pointerdown', (e) => {
    mosso = false;
    const n = e.button === 0 && e.target.closest?.('.rel-nodo');
    if (!n) return;
    const m = n.closest('.rel-mappa'), q = m.getBoundingClientRect(), b = n.querySelector('.rel-tondo').getBoundingClientRect();
    presa = { n, m, q, id: n.dataset.id, x0: e.clientX, y0: e.clientY, dx: e.clientX - (b.left + b.width / 2), dy: e.clientY - (b.top + b.height / 2), p: e.pointerId };
  });
  document.addEventListener('pointermove', (e) => {
    if (!presa || e.pointerId !== presa.p) return;
    if (!mosso && Math.hypot(e.clientX - presa.x0, e.clientY - presa.y0) < 5) return;
    if (!mosso) { mosso = true; presa.n.classList.add('preso'); }
    const x = limita(((e.clientX - presa.dx - presa.q.left) / presa.q.width) * 100), y = limita(((e.clientY - presa.dy - presa.q.top) / presa.q.height) * 100);
    Object.assign(presa, { x, y });
    presa.n.style.left = x + '%'; presa.n.style.top = y + '%';
    const punto = (id) => { const k = presa.m.querySelector(`.rel-nodo[data-id="${id}"]`); return [parseFloat(k.style.left), parseFloat(k.style.top)]; };
    for (const l of presa.m.querySelectorAll('[data-a]')) {
      if (l.dataset.a !== presa.id && l.dataset.b !== presa.id) continue;
      const [x1, y1] = punto(l.dataset.a), [x2, y2] = punto(l.dataset.b);
      if (l.tagName === 'line') { l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); } else { const f = Number(l.dataset.f); l.style.left = x1 + (x2 - x1) * f + '%'; l.style.top = y1 + (y2 - y1) * f + '%'; }
    }
  });
  const lascia = (e) => {
    if (!presa || e.pointerId !== presa.p) return;
    const { m, n, id, x, y } = presa;
    presa = null;
    n.classList.remove('preso');
    const c = mosso && ctx.campagna(m.dataset.relMappa);
    if (c) { dati(c).nodi[id] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }; ctx.salva(); }
  };
  document.addEventListener('pointerup', lascia);
  document.addEventListener('pointercancel', lascia);

  const azioni = {
    'rel-scegli'(el) { if (mosso) { mosso = false; return; } const id = el.dataset.id; scelti[el.dataset.campagna] = scelti[el.dataset.campagna] === id ? '' : id; ctx.render(); },
    'rel-tutti'(el) { const c = ctx.campagna(el.dataset.campagna); if (!c) return; const r = dati(c), vuota = !nodi(c).length; const nuovi = ctx.personaggiDi(c.id).filter((p) => (p.tipo === 'PG' || p.tipo === 'PNG') && !r.nodi[p.id]).map((p) => p.id); if (vuota) Object.assign(r.nodi, cerchio(nuovi)); else for (const id of nuovi) r.nodi[id] = posto(c); fine(); },
    'rel-ordina'(el) { const c = ctx.campagna(el.dataset.campagna); if (c && confirm('Rimettere tutti in cerchio? Le posizioni di adesso si perdono.')) { Object.assign(dati(c).nodi, cerchio(nodi(c).map((n) => n.id))); fine(); } },
    'rel-legame-x'(el) { const c = ctx.campagna(el.dataset.campagna); if (c) { const r = dati(c); r.legami = r.legami.filter((l) => l.id !== el.dataset.id); fine(); } },
    'rel-togli'(el) {
      const c = ctx.campagna(el.dataset.campagna), id = el.dataset.id;
      if (!c) return;
      const r = dati(c), quanti = r.legami.filter((l) => l.a === id || l.b === id).length;
      if (quanti && !confirm(`Si tolgono anche ${quanti === 1 ? 'il suo legame' : `i suoi ${quanti} legami`}. Continuare?`)) return;
      delete r.nodi[id];
      r.gruppi = r.gruppi.filter((g) => g.id !== id);
      r.legami = r.legami.filter((l) => l.a !== id && l.b !== id);
      scelti[c.id] = '';
      fine();
    },
  };
  const moduli = {
    'rel-gruppo'(f) { const c = ctx.campagna(f.get('campagna')), nome = String(f.get('nome') || '').trim(); if (!c || !nome) return; const r = dati(c), g = { id: uid(), nome }; const dove = posto(c); r.gruppi.push(g); r.nodi[g.id] = dove; scelti[c.id] = g.id; fine(); },
    'rel-lega'(f) {
      const c = ctx.campagna(f.get('campagna')), a = f.get('a'), b = f.get('b'), tipo = f.get('tipo');
      if (!c || !b || a === b || !TIPI[tipo]) return;
      const r = dati(c), nota = String(f.get('nota') || '').trim();
      const gia = r.legami.find((l) => l.tipo === tipo && ((l.a === a && l.b === b) || (l.a === b && l.b === a)));
      if (gia) gia.nota = nota || gia.nota; else r.legami.push({ id: uid(), a, b, tipo, nota });
      fine();
    },
  };
  return {
    vista, azioni, moduli, nodi, cerchio, TIPI,
    change(el) {
      if (!el.dataset.relAggiungi) return false;
      const c = ctx.campagna(el.dataset.relAggiungi);
      if (c && el.value) { const r = dati(c); r.nodi[el.value] = posto(c); scelti[c.id] = el.value; fine(); }
      return true;
    },
  };
};
