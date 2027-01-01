'use strict';
// Mappa tattica della Scena: griglia e righello in metri, sagome (raggio, cono, linea) che dicono chi è colpito, nebbia da scoprire.
// Sta nella scena: s.griglia = { on, w (larghezza di una casella, in parti della mappa), x, y (dove comincia), metri, vista, aggancia },
// s.sagome = [{ id, tipo, x, y, ang (gradi), m (metri), tri (cono di D&D), vista }], s.nebbia = { on, col, righe, dati (esadecimale: 1 = scoperto) }.
// Creato da src/scena.js. Ai giocatori non arriva mai cosa c'è sotto la nebbia: le pedine si tolgono qui, l'immagine per i telefoni si dipinge di nero.
window.creaTattica = function creaTattica(ctx, t) {
  const { esc, uid } = ctx;
  const { fra, st, attr, tasto, fatto, aggiorna, daEl, chi, segui, cb: combattenteDi, sistemaDi } = t;
  const COL = 96;
  const NOMI = { cerchio: ['◯', 'Raggio'], cono: ['◣', 'Cono'], linea: ['▬', 'Linea'] };
  const it = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const resto = (a, b) => ((a % b) + b) % b;
  const rapporto = (s) => fra(s.rapporto, 0.1, 10, 1.5);

  // ---- Misure: tutto si conta in caselle. Senza griglia una casella è grande come una pedina ----
  function cella(s) {
    const g = s.griglia, w = fra(g?.w, 0.004, 0.5, fra(s.grandezza, 1, 30, 5) / 100), h = w * rapporto(s);
    return { w, h, x: resto(fra(g?.x, -1, 1, 0), w), y: resto(fra(g?.y, -1, 1, 0), h), metri: fra(g?.metri, 0.1, 1000, 1.5) };
  }
  const inCaselle = (s, p) => { const k = cella(s); return { x: p.x / k.w, y: p.y / k.h }; };
  // Diagonali: in Pathfinder e Starfinder una vale 1, la successiva 2; in D&D sempre 1. Senza griglia è la linea retta
  function distanza(s, a, b, sistema = '') {
    const k = cella(s), dx = Math.abs(a.x - b.x) / k.w, dy = Math.abs(a.y - b.y) / k.h;
    if (!s.griglia?.on) return { caselle: 0, metri: Math.hypot(dx, dy) * k.metri };
    const X = Math.round(dx), Y = Math.round(dy), caselle = Math.max(X, Y) + (sistema === 'dnd' ? 0 : Math.floor(Math.min(X, Y) / 2));
    return { caselle, metri: caselle * k.metri };
  }
  const testoMisura = (d) => `${it(d.metri)} m${d.caselle ? ` · ${d.caselle} ${d.caselle === 1 ? 'casella' : 'caselle'}` : ''}`;
  // Al centro della casella; chi ne occupa un numero pari sta sull'incrocio
  function aggancia(s, g) {
    if (!s.griglia?.on || s.griglia.aggancia === false) return g;
    const k = cella(s), mezzo = Math.round(fra(g.taglia, 0.5, 6, 1)) % 2 || g.taglia < 1 ? 0.5 : 0;
    const al = (v, o, l) => fra((Math.round((v - o) / l - mezzo) + mezzo) * l + o, 0, 1, v);
    g.x = al(g.x, k.x, k.w); g.y = al(g.y, k.y, k.h);
    return g;
  }

  // ---- Sagome ----
  const colpisce = (z, R, p) => {
    const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy), poco = 0.05;
    if (z.tipo === 'cerchio') return d <= R + poco;
    const a = (z.ang * Math.PI) / 180, lungo = dx * Math.cos(a) + dy * Math.sin(a), largo = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
    if (z.tipo === 'linea') return lungo > 0 && lungo <= R + poco && largo <= 0.5 + poco;
    return z.tri ? lungo > 0 && lungo <= R + poco && largo <= lungo / 2 + poco : lungo > 0 && d <= R + poco && largo <= lungo + poco;
  };
  // Personaggi e mostri con almeno una casella (il suo centro) dentro la sagoma; chi sta nel punto da cui parte un cono o una linea è chi la lancia
  function dentro(s, z) {
    const o = { ...z, ...inCaselle(s, z) }, R = z.m / cella(s).metri;
    return (s.segni || []).filter((g) => {
      if (!['pg', 'png', 'mostro'].includes(g.tipo)) return false;
      const p = inCaselle(s, g), n = Math.max(1, Math.round(fra(g.taglia, 0.5, 6, 1)));
      if (z.tipo !== 'cerchio' && Math.hypot(p.x - o.x, p.y - o.y) < 0.6) return false;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (colpisce(o, R, { x: p.x + i - (n - 1) / 2, y: p.y + j - (n - 1) / 2 })) return true;
      return false;
    });
  }
  // Disegni in unità uguali nei due sensi: la mappa è larga 100 e alta 100 / rapporto
  const num = (v) => Math.round(v * 1000) / 1000;
  const foglioSvg = (r, corpo, classe) => `<svg class="${classe}" viewBox="0 0 100 ${num(100 / r)}" preserveAspectRatio="none" aria-hidden="true">${corpo}</svg>`;
  function lineeGriglia(k, r) {
    const u = k.w * 100, alto = 100 / r;
    if (!(u > 0.35)) return ''; // troppo fitta per vedersi
    let d = '';
    for (let x = resto(k.x * 100, u); x <= 100; x += u) d += `M${num(x)} 0V${num(alto)}`;
    for (let y = resto((k.y * 100) / r, u); y <= alto; y += u) d += `M0 ${num(y)}H100`;
    return `<path class="sn-linee-ombra" d="${d}"/><path class="sn-linee" d="${d}"/>`;
  }
  // z: x, y in parti della mappa; R in caselle; w = larghezza di una casella
  function formaSagoma(z, R, w, r, scelta = false) {
    const u = w * 100, x = z.x * 100, y = (z.y * 100) / r, l = R * u, a = (z.ang * Math.PI) / 180, cl = `class="sn-sagoma${scelta ? ' sn-scelta' : ''}"`;
    const p = (lungo, largo) => `${num(x + lungo * Math.cos(a) - largo * Math.sin(a))} ${num(y + lungo * Math.sin(a) + largo * Math.cos(a))}`;
    if (z.tipo === 'cerchio') return `<circle ${cl} cx="${num(x)}" cy="${num(y)}" r="${num(l)}"/>`;
    if (z.tipo === 'linea') return `<path ${cl} d="M${p(0, -u / 2)}L${p(l, -u / 2)}L${p(l, u / 2)}L${p(0, u / 2)}Z"/>`;
    if (z.tri) return `<path ${cl} d="M${p(0, 0)}L${p(l, -l / 2)}L${p(l, l / 2)}Z"/>`;
    const q = l * Math.SQRT1_2;
    return `<path ${cl} d="M${p(0, 0)}L${p(q, -q)}A${num(l)} ${num(l)} 0 0 1 ${p(q, q)}Z"/>`;
  }

  // ---- Nebbia ----
  const righeDi = (s) => Math.min(400, Math.max(8, Math.round(COL / rapporto(s))));
  const nuovaNebbia = (s) => ({ on: true, col: COL, righe: righeDi(s), dati: '' });
  const lettura = new Map(); // ultima maschera letta: { dati, bit }
  function bitDi(s) {
    const n = s.nebbia, tot = n.col * n.righe, l = lettura.get(s.id);
    if (l && l.dati === n.dati && l.bit.length === tot) return l.bit;
    const bit = new Uint8Array(tot);
    for (let i = 0; i < tot; i++) bit[i] = (parseInt(n.dati[i >> 2] || '0', 16) >> (i & 3)) & 1;
    lettura.clear();
    lettura.set(s.id, { dati: n.dati, bit });
    return bit;
  }
  function scriviBit(s, bit) {
    let dati = '';
    for (let i = 0; i < bit.length; i += 4) dati += ((bit[i] || 0) | ((bit[i + 1] || 0) << 1) | ((bit[i + 2] || 0) << 2) | ((bit[i + 3] || 0) << 3)).toString(16);
    s.nebbia.dati = dati.replace(/0+$/, '');
    lettura.clear();
    lettura.set(s.id, { dati: s.nebbia.dati, bit });
  }
  const attiva = (s) => !!s.nebbia?.on && s.nebbia.col > 0 && s.nebbia.righe > 0;
  function coperto(s, x, y) {
    if (!attiva(s)) return false;
    const { col, righe } = s.nebbia;
    return !bitDi(s)[Math.min(righe - 1, Math.max(0, Math.floor(y * righe))) * col + Math.min(col - 1, Math.max(0, Math.floor(x * col)))];
  }
  // provvisorio = si sta ancora trascinando: la maschera cambia sul posto e si scrive nei dati alla fine
  const segna = (s, cella_, valore, provvisorio = false) => {
    const bit = provvisorio ? bitDi(s) : bitDi(s).slice(), { col, righe } = s.nebbia;
    for (let j = 0; j < righe; j++) for (let i = 0; i < col; i++) if (cella_((i + 0.5) / col, (j + 0.5) / righe, i, j)) bit[j * col + i] = valore ? 1 : 0;
    if (!provvisorio) scriviBit(s, bit);
  };
  // Pennellata da un punto all'altro, larga «metri» di raggio
  function pennella(s, a, b, metri, scopri, provvisorio = false) {
    const k = cella(s), raggio = metri / k.metri, { col, righe } = s.nebbia;
    const A = { x: a.x / k.w, y: a.y / k.h }, B = { x: b.x / k.w, y: b.y / k.h }, vx = B.x - A.x, vy = B.y - A.y, l2 = vx * vx + vy * vy;
    const [pi, pj] = [Math.min(col - 1, Math.floor(b.x * col)), Math.min(righe - 1, Math.floor(b.y * righe))];
    segna(s, (x, y, i, j) => {
      if (i === pi && j === pj) return true;
      const X = x / k.w - A.x, Y = y / k.h - A.y, q = l2 ? Math.min(1, Math.max(0, (X * vx + Y * vy) / l2)) : 0;
      return Math.hypot(X - q * vx, Y - q * vy) <= raggio;
    }, scopri, provvisorio);
  }
  const riquadro = (s, a, b, scopri) => segna(s, (x, y) => x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x) && y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y), scopri);
  // Tratti coperti di ogni riga: [riga, da, a (escluso)]
  function tratti(s) {
    const bit = bitDi(s), { col, righe } = s.nebbia, l = [];
    for (let j = 0; j < righe; j++) for (let i = 0; i < col; i++) {
      if (bit[j * col + i]) continue;
      const da = i;
      while (i < col && !bit[j * col + i]) i++;
      l.push([j, da, i]);
    }
    return l;
  }
  // Ai bordi della mappa esce di un po', perché la sfumatura non lasci passare niente
  function percorso(s) {
    const { col, righe } = s.nebbia;
    return tratti(s).map(([j, da, a]) => { const x = da ? da : -4, X = a < col ? a : col + 4, y = j ? j : -4, Y = j < righe - 1 ? j + 1 : righe + 4; return `M${x} ${y}H${X}V${Y}H${x}Z`; }).join('');
  }
  function disegnaNebbia(s, stile = '') {
    if (!attiva(s)) return '';
    const { col, righe } = s.nebbia;
    return `<svg class="sn-nebbia" viewBox="0 0 ${col} ${righe}" preserveAspectRatio="none" aria-hidden="true"${stile ? ` style="${stile}"` : ''}><path d="${percorso(s)}"/></svg>`;
  }
  // Sull'immagine ritagliata per i telefoni: nero dove non si è ancora scoperto
  function dipingi(p, s, z, w, h) {
    if (!attiva(s)) return;
    const { col, righe } = s.nebbia, X = (v) => ((v / col - z.x) / z.w) * w, Y = (v) => ((v / righe - z.y) / z.h) * h;
    p.fillStyle = '#000';
    for (const [j, da, a] of tratti(s)) { const x = Math.floor(X(da)), y = Math.floor(Y(j)); p.fillRect(x, y, Math.ceil(X(a)) - x, Math.ceil(Y(j + 1)) - y); }
  }

  // ---- Per i giocatori: griglia e sagome nella porzione mostrata; la nebbia solo alla finestra di questo computer ----
  function perSchermo(s, z, immagini) {
    const k = cella(s), w = k.w / z.w, arr = (v) => Math.round(v * 100000) / 100000;
    const sagome = (s.sagome || []).filter((x) => x.vista !== false).map((x) => ({ tipo: x.tipo, x: arr((x.x - z.x) / z.w), y: arr((x.y - z.y) / z.h), ang: x.ang, R: arr(x.m / k.metri), tri: !!x.tri }));
    return { ...(s.griglia?.on && s.griglia.vista !== false ? { griglia: { w: arr(w), x: arr((k.x - z.x) / z.w), y: arr((k.y - z.y) / z.h) } } : {}),
      ...(sagome.length ? { sagome, casella: arr(w) } : {}), ...(immagini && attiva(s) ? { nebbia: { col: s.nebbia.col, righe: s.nebbia.righe, dati: s.nebbia.dati } } : {}) };
  }
  // I dati possono arrivare dal vivo: solo numeri, dentro i limiti
  function disegnaSchermo(d, r, z, fidato) {
    const g = d.griglia && typeof d.griglia === 'object' ? { w: fra(d.griglia.w, 0.004, 5, 0.05), x: fra(d.griglia.x, -500, 500, 0), y: fra(d.griglia.y, -500, 500, 0) } : null;
    const w = fra(d.casella, 0.004, 20, 0.05);
    const l = (Array.isArray(d.sagome) ? d.sagome : []).slice(0, 40).map((x) => formaSagoma({ tipo: Object.hasOwn(NOMI, x?.tipo) ? x.tipo : 'cerchio', x: fra(x?.x, -50, 50, 0), y: fra(x?.y, -50, 50, 0), ang: fra(x?.ang, -720, 720, 0), tri: !!x?.tri }, fra(x?.R, 0, 1000, 1), w, r)).join('');
    const corpo = (g ? lineeGriglia(g, r) : '') + l;
    const n = fidato && d.nebbia ? disegnaNebbia({ id: 'schermo', nebbia: { on: true, col: Math.round(fra(d.nebbia.col, 1, 200, COL)), righe: Math.round(fra(d.nebbia.righe, 1, 400, 64)), dati: String(d.nebbia.dati || '') } }, `width:${100 / z.w}%;height:${100 / z.h}%;left:${(-z.x / z.w) * 100}%;top:${(-z.y / z.h) * 100}%`) : '';
    return `${corpo ? foglioSvg(r, corpo, 'sn-tavola') : ''}${n}`;
  }

  // ---- Banco del master ----
  function strato(c, s) {
    const q = st(s.id), r = rapporto(s), k = cella(s);
    const l = [...(s.sagome || []), ...(q.bozza ? [q.bozza] : [])];
    const corpo = (s.griglia?.on || q.str === 'calibra' ? lineeGriglia(k, r) : '') + l.map((z) => formaSagoma(z, z.m / k.metri, k.w, r, z === q.bozza || z.id === q.sagoma)).join('')
      + (q.riga ? `<path class="sn-righello" d="M${num(q.riga.a.x * 100)} ${num((q.riga.a.y * 100) / r)}L${num(q.riga.b.x * 100)} ${num((q.riga.b.y * 100) / r)}"/>` : '');
    const mani = (s.sagome || []).map((z) => `<button type="button" class="sn-mano${z.id === q.sagoma ? ' sn-scelta' : ''}" data-azione="sn-t-sagoma" ${attr(c, s)} data-sagoma="${z.id}" style="left:${z.x * 100}%;top:${z.y * 100}%" title="${NOMI[z.tipo][1]} di ${it(z.m)} m: trascina per spostarlo" aria-label="${NOMI[z.tipo][1]} di ${it(z.m)} m">${NOMI[z.tipo][0]}</button>`).join('');
    const m = q.riga ? [q.riga.b, testoMisura(distanza(s, q.riga.a, q.riga.b, sistemaDi(c)))] : q.bozza ? [q.punta, `${it(q.bozza.m)} m`] : null;
    const riq = q.riq ? `<span class="sn-riquadro" style="left:${Math.min(q.riq.a.x, q.riq.b.x) * 100}%;top:${Math.min(q.riq.a.y, q.riq.b.y) * 100}%;width:${Math.abs(q.riq.a.x - q.riq.b.x) * 100}%;height:${Math.abs(q.riq.a.y - q.riq.b.y) * 100}%"></span>` : '';
    return `<div class="sn-tat">${disegnaNebbia(s)}${corpo ? foglioSvg(r, corpo, 'sn-tavola') : ''}${mani}${riq}${m ? misura(m[0], m[1]) : ''}</div>`;
  }
  const misura = (p, testo) => `<span class="sn-misura${p.x > 0.8 ? ' a-sinistra' : ''}" style="left:${p.x * 100}%;top:${p.y * 100}%">${esc(testo)}</span>`;
  const ridisegna = (f, c, s) => { const el = f.querySelector('.sn-tat'); if (el) el.outerHTML = strato(c, s); };
  const soloNebbia = (f, s) => f.querySelector('.sn-nebbia path')?.setAttribute('d', percorso(s));
  // Finito di scoprire: le pedine in ombra cambiano, il resto del banco no
  function nebbiaFatta(f, s) {
    for (const el of f.querySelectorAll('.sn-pedina')) { const g = s.segni.find((x) => x.id === el.dataset.segno); if (g) el.classList.toggle('sn-velata', g.tipo !== 'pg' && coperto(s, g.x, g.y)); }
    ctx.salva();
  }
  // Mentre si trascina una pedina: di quanto si è spostata
  function muove(f, c, s, da, a) {
    if (!s.griglia?.on) return;
    const el = f.querySelector('.sn-tat');
    if (!el) return;
    el.querySelector('.sn-misura')?.remove();
    el.insertAdjacentHTML('beforeend', misura(a, testoMisura(distanza(s, da, a, sistemaDi(c)))));
  }

  const campo = (k, a, testo, valore, extra = '') => `<label>${testo} <input type="number" class="mini" value="${esc(valore)}" data-sn-tat="${k}" ${a} ${extra}></label>`;
  const spunta = (k, a, testo, si, titolo) => `<label class="pf-chk" title="${esc(titolo)}"><input type="checkbox" data-sn-tat="${k}" ${a}${si ? ' checked' : ''}> ${testo}</label>`;
  function comandi(c, s) {
    const a = attr(c, s), q = st(s.id), g = s.griglia || {}, k = cella(s);
    const strum = (str, testo, titolo, acceso = q.str === str) => tasto('sn-t-str', testo, `${a} data-str="${str}"`, titolo, acceso);
    const barra = `<div class="sn-riga sn-strumenti">${tasto('sn-t-griglia', '▦ Griglia', a, 'Quadretti sulla mappa: misura, allineamento, chi la vede', q.griglia || !!g.on)}
      ${strum('righello', '📏 Righello', 'Trascina da un punto all’altro: dice quanti metri sono')}
      ${Object.entries(NOMI).map(([t_, [ic, nome]]) => strum(t_, `${ic} ${nome}`, t_ === 'cerchio' ? 'Trascina dal centro verso l’esterno' : 'Trascina da chi lo lancia verso i bersagli')).join('')}
      ${strum('nebbia', '🌫 Nebbia', 'Copre la mappa: i giocatori vedono solo quello che scopri', q.str === 'nebbia' || attiva(s))}</div>`;
    const griglia = !q.griglia ? '' : `<div class="sn-pannello"><div class="sn-riga">${spunta('g-on', a, 'griglia accesa', g.on, 'Righello e sagome contano le caselle')}
        ${g.on ? `${spunta('g-vista', a, 'la vedono i giocatori', g.vista !== false, 'Le linee compaiono anche sul loro schermo')}${spunta('g-aggancia', a, 'aggancia le pedine', g.aggancia !== false, 'Quando le lasci vanno al centro della casella')}
        ${campo('g-metri', a, 'Metri per casella', k.metri, 'min="0.1" step="0.5"')}${campo('g-col', a, 'Caselle in larghezza', Math.round((1 / k.w) * 100) / 100, 'min="2" max="250" step="0.1"')}` : ''}</div>
      ${g.on ? `<div class="sn-riga"><span>La mappa ha già i quadretti?</span> ${strum('calibra', '📐 Allinea', 'Trascina un riquadro sopra dei quadretti della mappa: la griglia prende quella misura')} ${campo('g-conta', a, 'su', q.conta || 5, 'min="1" max="50"')} <span>quadretti</span>
        <span class="muto">Sposta</span> ${[['←', -1, 0], ['→', 1, 0], ['↑', 0, -1], ['↓', 0, 1]].map(([f, x, y]) => `<button type="button" class="btn-mini" data-azione="sn-t-sposta" ${a} data-x="${x}" data-y="${y}" title="Sposta la griglia di poco">${f}</button>`).join('')}</div>` : ''}</div>`;
    const nebbia = q.str !== 'nebbia' ? '' : `<div class="sn-pannello"><div class="sn-riga">${tasto('sn-t-copri', '👁 Scopri', `${a} data-v=""`, 'Passando sulla mappa si scopre', !q.copri)}${tasto('sn-t-copri', '🌫 Copri', `${a} data-v="1"`, 'Passando sulla mappa si ricopre', !!q.copri)}
        ${tasto('sn-t-forma', '🖌 Pennello', `${a} data-v=""`, 'Si trascina sopra le zone', !q.quadro)}${tasto('sn-t-forma', '▭ Riquadro', `${a} data-v="1"`, 'Una stanza intera in un colpo', !!q.quadro)}
        ${q.quadro ? '' : `<label class="sn-cursore">Largo <input type="range" min="1" max="12" step="0.5" value="${q.penna || 3}" data-sn-tat="penna" ${a} aria-label="Larghezza del pennello"></label>`}
        ${tasto('sn-t-tutta', 'Copri tutto', `${a} data-v=""`, 'Ricomincia: la mappa torna tutta coperta')}${tasto('sn-t-tutta', 'Scopri tutto', `${a} data-v="1"`, 'I giocatori vedono tutta la mappa')}${tasto('sn-t-spegni', 'Togli la nebbia', a, 'La spegne; riaccendendola ritrovi quello che avevi scoperto')}</div>
      <div class="muto">Sotto la nebbia i giocatori non vedono né la mappa né le pedine, tranne i personaggi. Tu vedi tutto, in ombra.</div></div>`;
    const aiuto = { righello: 'Trascina da un punto all’altro della mappa.', cerchio: 'Trascina dal centro verso l’esterno: il raggio va a passi di una casella.', cono: 'Trascina da chi lo lancia verso i bersagli.', linea: 'Trascina da chi la lancia verso i bersagli.', calibra: `Trascina un riquadro che copra esattamente ${q.conta || 5} quadretti della mappa in larghezza, partendo da un incrocio.` }[q.str];
    return `${barra}${griglia}${nebbia}${aiuto ? `<div class="muto">${aiuto} Ripremi il tasto (o Esc) quando hai finito.</div>` : ''}${pannelloSagoma(c, s)}`;
  }
  function pannelloSagoma(c, s) {
    const z = (s.sagome || []).find((x) => x.id === st(s.id).sagoma);
    if (!z) return '';
    const a = `${attr(c, s)} data-sagoma="${z.id}"`, l = dentro(s, z), nel = l.filter((g) => combattenteDi(c, g));
    return `<div class="sn-pannello sn-area"><div class="sn-riga"><b>${NOMI[z.tipo][0]} ${NOMI[z.tipo][1]}</b> ${campo('z-m', a, 'Metri', z.m, 'min="0.5" step="0.5"')}
        ${z.tipo === 'cerchio' ? '' : `${tasto('sn-t-gira', '↺', `${a} data-v="-15"`, 'Gira verso sinistra')}${tasto('sn-t-gira', '↻', `${a} data-v="15"`, 'Gira verso destra')}`}
        ${tasto('sn-t-vista', z.vista === false ? '🙈 La vedi solo tu' : '👁 La vedono i giocatori', a, 'Mostrala o nascondila sullo schermo dei giocatori', z.vista !== false)}
        <button type="button" class="btn-x" data-azione="sn-t-via" ${a} title="Togli la sagoma" aria-label="Togli la sagoma">×</button></div>
      <div class="sn-riga"><span>${l.length ? `Dentro: <b>${l.map((g) => esc(chi(c, g).nomeVisto)).join(', ')}</b>` : 'Dentro non c’è nessuno.'}</span>
        ${nel.length ? `${tasto('sn-t-area', `💥 Danno ad area (${nel.length})`, `${a} data-cura=""`, 'Apre il danno ad area con questi bersagli già scelti')}${tasto('sn-t-area', '💚 Cura', `${a} data-cura="1"`, 'Apre la cura ad area con questi bersagli già scelti')}`
          : l.length ? '<small class="muto">Per il danno ad area portali prima nel tracker con «⚔».</small>' : ''}</div></div>`;
  }

  const sagomaDi = (el) => { const { c, s } = daEl(el); return { c, s, z: s?.sagome?.find((x) => x.id === el.dataset.sagoma) }; };
  const pulisci = (q) => { q.riga = q.bozza = q.riq = q.punta = null; };
  const azioni = {
    'sn-t-str'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const q = st(s.id), v = el.dataset.str;
      const era = q.str;
      q.str = era === v ? '' : v;
      q.zona = false; q.mano = null; pulisci(q);
      if (q.str === 'nebbia' && !attiva(s)) { if (s.nebbia) s.nebbia.on = true; else s.nebbia = nuovaNebbia(s); fatto(c, s); return; }
      aggiorna(c, s);
    },
    'sn-t-griglia'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const q = st(s.id);
      q.griglia = !q.griglia;
      if (q.str === 'calibra') q.str = '';
      if (q.griglia && !s.griglia) { s.griglia = { on: true, w: cella(s).w, x: 0, y: 0, metri: 1.5, vista: true, aggancia: true }; fatto(c, s); return; }
      aggiorna(c, s);
    },
    'sn-t-sposta'(el) {
      const { c, s } = daEl(el);
      if (!s?.griglia) return;
      const k = cella(s);
      s.griglia.x = resto(k.x + Number(el.dataset.x) * k.w * 0.05, k.w); s.griglia.y = resto(k.y + Number(el.dataset.y) * k.h * 0.05, k.h);
      fatto(c, s);
    },
    'sn-t-copri'(el) { const { c, s } = daEl(el); if (s) { st(s.id).copri = !!el.dataset.v; aggiorna(c, s); } },
    'sn-t-forma'(el) { const { c, s } = daEl(el); if (s) { st(s.id).quadro = !!el.dataset.v; aggiorna(c, s); } },
    'sn-t-tutta'(el) { const { c, s } = daEl(el); if (s?.nebbia) { segna(s, () => true, !!el.dataset.v); fatto(c, s); } },
    'sn-t-spegni'(el) { const { c, s } = daEl(el); if (s?.nebbia) { s.nebbia.on = false; st(s.id).str = ''; fatto(c, s); } },
    'sn-t-sagoma'(el) { const { c, s, z } = sagomaDi(el); if (z && !t.spostato()) { const q = st(s.id); q.sagoma = q.sagoma === z.id ? '' : z.id; aggiorna(c, s); } },
    'sn-t-gira'(el) { const { c, s, z } = sagomaDi(el); if (z) { z.ang = resto(z.ang + Number(el.dataset.v), 360); fatto(c, s); } },
    'sn-t-vista'(el) { const { c, s, z } = sagomaDi(el); if (z) { z.vista = z.vista === false; fatto(c, s); } },
    'sn-t-via'(el) { const { c, s, z } = sagomaDi(el); if (z) { s.sagome = s.sagome.filter((x) => x !== z); st(s.id).sagoma = ''; fatto(c, s); } },
    'sn-t-area'(el) { const { c, s, z } = sagomaDi(el); if (z) t.area(c, dentro(s, z).map((g) => combattenteDi(c, g)?.id).filter(Boolean), !!el.dataset.cura); },
  };

  // Campi: true se l'evento era suo
  function input(el, finito = false) {
    const k = el.dataset.snTat;
    if (!k) return false;
    const { c, s, z } = sagomaDi(el);
    if (!s) return true;
    const q = st(s.id), v = Number(el.value);
    if (k === 'penna') { q.penna = fra(v, 1, 12, 3); return true; }
    if (!finito) return true;
    if (k === 'g-conta') { q.conta = Math.round(fra(v || 5, 1, 50, 5)); aggiorna(c, s); return true; }
    if (k === 'z-m') { if (z && v > 0) z.m = fra(v, 0.5, 1000, z.m); fatto(c, s); return true; }
    const g = s.griglia;
    if (!g) return true;
    if (k === 'g-on') { g.on = !!el.checked; if (!g.on && q.str === 'calibra') q.str = ''; } else if (k === 'g-vista') g.vista = !!el.checked; else if (k === 'g-aggancia') g.aggancia = !!el.checked;
    else if (k === 'g-metri') { if (v > 0) g.metri = fra(v, 0.1, 1000, 1.5); } else if (k === 'g-col' && v > 0) misuraCasella(s, 1 / fra(v, 2, 250, 20));
    fatto(c, s);
    return true;
  }
  // Le pedine «normali» occupano una casella
  function misuraCasella(s, w) {
    s.griglia.w = w;
    s.grandezza = Math.round(fra(w * 100, 1, 30, 5) * 100) / 100;
  }
  function allinea(s, a, b, quanti) {
    const largo = Math.abs(a.x - b.x);
    if (largo < 0.01 || !s.griglia) return false;
    misuraCasella(s, fra(largo / quanti, 0.004, 0.5, 0.05));
    const h = s.griglia.w * rapporto(s);
    s.griglia.x = resto(Math.min(a.x, b.x), s.griglia.w);
    s.griglia.y = resto(Math.min(a.y, b.y), h);
    return true;
  }
  // Sagoma dal trascinamento. Coni e linee partono dalla pedina toccata; con la griglia il raggio parte da un incrocio o dal centro di una casella
  function sagomaDa(c, s, tipo, a, b) {
    const k = cella(s), A = inCaselle(s, a), B = inCaselle(s, b);
    const passi = Math.max(1, Math.round(Math.hypot(B.x - A.x, B.y - A.y)));
    return { id: uid(), tipo, x: a.x, y: a.y, ang: tipo === 'cerchio' ? 0 : Math.round((Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI), m: Math.round(passi * k.metri * 100) / 100, ...(tipo === 'cono' && sistemaDi(c) === 'dnd' ? { tri: true } : {}), vista: true };
  }
  function origine(s, tipo, p) {
    if (tipo !== 'cerchio') {
      const P = inCaselle(s, p);
      const g = (s.segni || []).find((x) => { const Q = inCaselle(s, x); return ['pg', 'png', 'mostro'].includes(x.tipo) && Math.hypot(P.x - Q.x, P.y - Q.y) <= fra(x.taglia, 0.5, 6, 1) / 2; });
      return g ? { x: g.x, y: g.y } : p;
    }
    if (!s.griglia?.on) return p;
    const k = cella(s), al = (v, o, l) => fra(Math.round(((v - o) / l) * 2) / 2 * l + o, 0, 1, v);
    return { x: al(p.x, k.x, k.w), y: al(p.y, k.y, k.h) };
  }

  // Dito o mouse giù sulla mappa: true se se ne occupa lo strumento scelto
  function giu(f, e, c, s, punto, lontano) {
    const q = st(s.id), mano = e.target.closest?.('.sn-mano');
    if (!q.str) {
      const z = mano && s.sagome?.find((x) => x.id === mano.dataset.sagoma);
      if (!z) return false;
      const da = punto(e), era = { x: z.x, y: z.y };
      segui(f, e, (ev) => {
        if (!lontano(ev)) return;
        const p = punto(ev);
        t.mosso();
        z.x = fra(era.x + p.x - da.x, 0, 1, era.x); z.y = fra(era.y + p.y - da.y, 0, 1, era.y);
        q.sagoma = z.id;
        ridisegna(f, c, s);
      }, () => { if (t.spostato()) { if (z.tipo === 'cerchio') Object.assign(z, origine(s, 'cerchio', z)); fatto(c, s); } });
      return true;
    }
    e.preventDefault();
    const str = q.str;
    let da = NOMI[str] ? origine(s, str, punto(e)) : punto(e), prima = da;
    const pennello = str === 'nebbia' && !q.quadro;
    if (pennello) { pennella(s, da, da, q.penna || 3, !q.copri, true); soloNebbia(f, s); }
    segui(f, e, (ev) => {
      if (!lontano(ev)) return;
      t.mosso();
      const p = punto(ev);
      if (str === 'righello') q.riga = { a: da, b: p };
      else if (NOMI[str]) { q.bozza = sagomaDa(c, s, str, da, p); q.punta = p; }
      else if (pennello) { pennella(s, prima, p, q.penna || 3, !q.copri, true); prima = p; soloNebbia(f, s); return; }
      else q.riq = { a: da, b: p };
      ridisegna(f, c, s);
    }, () => {
      const { bozza, riq } = q;
      q.bozza = q.riq = q.punta = null;
      if (str === 'nebbia') {
        if (riq) riquadro(s, riq.a, riq.b, !q.copri); else if (pennello) scriviBit(s, bitDi(s));
        ridisegna(f, c, s);
        nebbiaFatta(f, s);
        return;
      }
      if (!t.spostato()) return;
      if (bozza) { (s.sagome = s.sagome || []).push(bozza); q.sagoma = bozza.id; q.str = ''; fatto(c, s); }
      else if (str === 'calibra' && riq) { if (allinea(s, riq.a, riq.b, q.conta || 5)) q.str = ''; fatto(c, s); }
    });
    return true;
  }
  const lascia = (s) => { const q = st(s.id); if (!q.str) return false; q.str = ''; pulisci(q); return true; };

  return { strato, comandi, azioni, input, giu, lascia, muove, aggancia, cella, distanza, dentro, sagomaDa, origine, allinea, pennella, riquadro, nuovaNebbia, coperto, dipingi, perSchermo, disegnaSchermo };
};
