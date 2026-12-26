// Dadi tridimensionali del Tiradadi: poliedri veri (d4, d6, d8, d10, d12, d20; il d100 è una coppia di d10, decine e unità),
// disegnati su un canvas con luce, riflesso e ombra, che rotolano sul vassoio, rimbalzano sulle sponde e tra loro
// e si fermano sulla faccia del risultato (il risultato lo decide src/dadi.js: qui è solo grafica).
// Senza librerie: geometria, quaternioni e una fisica semplice sono qui sotto. Il canvas resta lo stesso tra un ridisegno
// della pagina e l'altro (si riaggancia al segnaposto .dadi3d-posto), così il lancio non si interrompe.
(function () {
  const doc = globalThis.document;
  const PHI = (1 + Math.sqrt(5)) / 2;

  // ---------- Vettori e quaternioni ([w, x, y, z]) ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a) => mul(a, 1 / (len(a) || 1));
  const qmul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  const qnorm = (q) => { const l = Math.hypot(...q) || 1; return q.map((x) => x / l); };
  const qrot = (q, v) => { const r = qmul(qmul(q, [0, ...v]), [q[0], -q[1], -q[2], -q[3]]); return [r[1], r[2], r[3]]; };
  const qasse = (asse, ang) => { const s = Math.sin(ang / 2); const u = unit(asse); return [Math.cos(ang / 2), u[0] * s, u[1] * s, u[2] * s]; };
  // Rotazione minima che porta la direzione a sulla direzione b
  function qdaA(a, b) {
    a = unit(a); b = unit(b);
    const d = dot(a, b);
    if (d < -0.999999) { const asse = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]); return qasse(asse, Math.PI); }
    const c = cross(a, b);
    return qnorm([1 + d, c[0], c[1], c[2]]);
  }
  function qslerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = b.map((x) => -x); d = -d; }
    if (d > 0.9995) return qnorm(a.map((x, i) => x + (b[i] - x) * t));
    const th = Math.acos(d), s = Math.sin(th);
    return a.map((x, i) => (x * Math.sin((1 - t) * th) + b[i] * Math.sin(t * th)) / s);
  }
  const caso = (a, b) => a + Math.random() * (b - a);
  const qcaso = () => qnorm([caso(-1, 1), caso(-1, 1), caso(-1, 1), caso(-1, 1)]);

  // ---------- Geometria dei solidi ----------
  // Facce come elenchi di vertici in ordine attorno alla normale; centro, normale, raggio interno (per la grandezza del numero)
  function faccia(vertici, idx) {
    const pts = idx.map((i) => vertici[i]);
    const c = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
    let n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (dot(n, c) < 0) n = mul(n, -1);
    // in ordine attorno alla normale
    const u = unit(sub(pts[0], c)), w = cross(n, u);
    const ord = idx.slice().sort((i, j) => {
      const a = sub(vertici[i], c), b = sub(vertici[j], c);
      return Math.atan2(dot(a, w), dot(a, u)) - Math.atan2(dot(b, w), dot(b, u));
    });
    const op = ord.map((i) => vertici[i]);
    let r = Infinity;
    for (let k = 0; k < op.length; k++) {
      const p = op[k], q = op[(k + 1) % op.length];
      const e = unit(sub(q, p));
      const dpc = sub(c, p);
      r = Math.min(r, len(sub(dpc, mul(e, dot(dpc, e)))));
    }
    return { idx: ord, c, n, r };
  }
  // Facce trovate dalle normali: i vertici più lontani nella direzione della normale
  function daNormali(vertici, normali) {
    return normali.map((nn) => {
      const n = unit(nn);
      const m = Math.max(...vertici.map((v) => dot(v, n)));
      return faccia(vertici, vertici.map((v, i) => [i, dot(v, n)]).filter(([, d]) => d > m - 1e-6).map(([i]) => i));
    });
  }
  // Tutte le combinazioni di segno delle componenti non nulle
  const segni = (lista) => lista.flatMap((v) => {
    let out = [[]];
    for (const x of v) out = out.flatMap((o) => (x === 0 ? [[...o, 0]] : [[...o, x], [...o, -x]]));
    return out;
  });
  const ICOSA = segni([[0, PHI, 1], [PHI, 1, 0], [1, 0, PHI]]); // orientato come il duale del dodecaedro qui sotto
  const DODECA = segni([[1, 1, 1], [0, 1 / PHI, PHI], [1 / PHI, PHI, 0], [PHI, 0, 1 / PHI]]);
  function d10() {
    const h = 1.15, c = (h * (1 - Math.cos(Math.PI / 5))) / (1 + Math.cos(Math.PI / 5));
    const v = [[0, 0, h], [0, 0, -h]];
    for (let i = 0; i < 5; i++) v.push([Math.cos((i * 2 * Math.PI) / 5), Math.sin((i * 2 * Math.PI) / 5), c]);
    for (let i = 0; i < 5; i++) v.push([Math.cos(((i + 0.5) * 2 * Math.PI) / 5), Math.sin(((i + 0.5) * 2 * Math.PI) / 5), -c]);
    const U = (i) => 2 + (i % 5), L = (i) => 7 + (i % 5);
    const f = [];
    for (let i = 0; i < 5; i++) { f.push([0, U(i), L(i), U(i + 1)]); f.push([1, L(i), U(i + 1), L(i + 1)]); }
    return { vertici: v, facce: f.map((x) => faccia(v, x)) };
  }
  function solido(lati) {
    let s;
    if (lati === 4) { const v = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]; s = { vertici: v, facce: daNormali(v, v.map((x) => mul(x, -1))) }; }
    else if (lati === 6) { const v = segni([[1, 1, 1]]); s = { vertici: v, facce: daNormali(v, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) }; }
    else if (lati === 8) { const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; s = { vertici: v, facce: daNormali(v, segni([[1, 1, 1]])) }; }
    else if (lati === 10) s = d10();
    else if (lati === 12) s = { vertici: DODECA, facce: daNormali(DODECA, ICOSA) };
    else s = { vertici: ICOSA, facce: daNormali(ICOSA, DODECA) };
    // raggio circoscritto 1
    const R = Math.max(...s.vertici.map(len));
    s.vertici = s.vertici.map((v) => mul(v, 1 / R));
    s.facce = s.facce.map((f) => ({ ...f, c: mul(f.c, 1 / R), r: f.r / R }));
    // Numeri: le facce opposte fanno n + 1 (come sui dadi veri); il d4 numera i vertici (si legge quello in alto)
    const n = s.facce.length;
    if (lati === 4) s.vertiNum = [1, 2, 3, 4];
    else {
      let k = 1;
      for (const f of s.facce) {
        if (f.num) continue;
        f.num = k;
        const op = s.facce.find((g) => !g.num && dot(g.n, f.n) < -0.999);
        if (op) op.num = n + 1 - k;
        k++;
      }
    }
    s.lati = lati;
    return s;
  }
  const SOLIDI = Object.fromEntries([4, 6, 8, 10, 12, 20].map((l) => [l, solido(l)]));
  const GRANDEZZA = { 4: 1.3, 6: 0.95, 8: 1.1, 10: 1.05, 12: 1.02, 20: 1.08 };

  // Scritta di una faccia: d10 «0» per il 10; dado delle decine del d100 «00»–«90»
  const etichetta = (ruolo, num) => (ruolo === 'decine' ? String((num % 10) * 10).padStart(2, '0') : ruolo === 'unita' || ruolo === 'd10' ? String(num % 10) : String(num));
  // Orientamento finale: la faccia del risultato verso chi guarda (+z); per il d4 il vertice del risultato in alto
  function facciaDelRisultato(s, v, ruolo) {
    if (s.lati === 4) return s.facce.findIndex((f) => !f.idx.includes(s.vertiNum.indexOf(v)));
    if (s.lati === 10) { const cifra = ruolo === 'decine' ? Math.floor((v % 100) / 10) : v % 10; return s.facce.findIndex((f) => f.num % 10 === cifra); }
    return s.facce.findIndex((f) => f.num === v);
  }
  const versoRisultato = (s) => (s.lati === 4 ? [0, 0, -1] : [0, 0, 1]); // il d4 poggia sulla faccia opposta al vertice
  function orientamentoPer(s, v, ruolo, q = [1, 0, 0, 0]) {
    const f = s.facce[facciaDelRisultato(s, v, ruolo)];
    if (!f) return q;
    return qnorm(qmul(qdaA(qrot(q, f.n), versoRisultato(s)), q));
  }
  // Valore letto su un dado orientato con q (per le prove)
  function letto(s, q, ruolo) {
    if (s.lati === 4) {
      let mig = -Infinity, num = 0;
      s.vertici.forEach((v, i) => { const z = qrot(q, v)[2]; if (z > mig) { mig = z; num = s.vertiNum[i]; } });
      return num;
    }
    let mig = -Infinity, f = null;
    for (const x of s.facce) { const z = qrot(q, x.n)[2]; if (z > mig) { mig = z; f = x; } }
    return ruolo === 'decine' ? (f.num % 10) * 10 : ruolo === 'unita' || ruolo === 'd10' ? f.num % 10 : f.num;
  }

  // ---------- Materiali ----------
  const MATERIALI = {
    ossidiana: { nome: 'Ossidiana e oro', corpo: [34, 27, 24], inchiostro: '#e6c27a', bordo: [120, 96, 60] },
    avorio: { nome: 'Avorio', corpo: [228, 216, 192], inchiostro: '#3a2616', bordo: [255, 245, 225] },
    rubino: { nome: 'Rubino', corpo: [150, 18, 34], inchiostro: '#fbe7c6', bordo: [230, 90, 100] },
    zaffiro: { nome: 'Zaffiro', corpo: [22, 52, 132], inchiostro: '#f1e6c8', bordo: [110, 150, 230] },
    giada: { nome: 'Giada', corpo: [22, 108, 72], inchiostro: '#f3e8c0', bordo: [110, 200, 150] },
    ametista: { nome: 'Ametista', corpo: [88, 40, 140], inchiostro: '#f5e6ff', bordo: [180, 130, 230] },
  };
  const opz = (k, def) => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
  const salvaOpz = (k, v) => { try { localStorage.setItem(k, v); } catch { /* solo per ora */ } };
  const acceso = () => opz('dadi3d', '1') === '1' && globalThis.Grafica?.livello?.() !== 'spenti';
  const materiale = () => MATERIALI[opz('dadi3d-materiale', 'ossidiana')] || MATERIALI.ossidiana;
  const menoMoto = () => opz('grafica-effetti', '') !== 'sempre' && !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // ---------- Suono: un colpetto di legno ad ogni urto (filtrato, breve) ----------
  let audio = null, ultimoSuono = 0, zitto = false; // zitto: lo stesso lancio suona già nell'altra finestra
  function colpo(forza) {
    if (zitto || opz('dadi3d-suono', '1') !== '1' || forza < 0.12) return;
    const ora = performance.now();
    if (ora - ultimoSuono < 35) return;
    ultimoSuono = ora;
    try {
      audio = audio || new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      const dur = 0.05, buf = audio.createBuffer(1, Math.floor(audio.sampleRate * dur), audio.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      const src = audio.createBufferSource(); src.buffer = buf;
      const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = caso(1800, 3600); f.Q.value = 1.4;
      const g = audio.createGain(); g.gain.value = Math.min(0.5, 0.08 + forza * 0.4);
      src.connect(f).connect(g).connect(audio.destination);
      src.start();
    } catch { /* senza audio */ }
  }

  // ---------- Stato, canvas e lancio ----------
  let tela = null, c2 = null, dadi = [], anim = 0, ultimoT = 0, inizio = 0, sovrapposto = false, timerVia = 0;
  const sparisci = (ms) => { clearTimeout(timerVia); timerVia = setTimeout(() => tela?.classList.add('via'), ms); };
  function prepara() {
    if (tela || !doc) return;
    tela = doc.createElement('canvas');
    tela.className = 'dadi3d-tela';
    tela.setAttribute('aria-hidden', 'true');
    c2 = tela.getContext('2d');
  }
  function misura() {
    if (!tela) return { w: 0, h: 0 };
    const box = tela.parentElement;
    const w = sovrapposto ? globalThis.innerWidth : box?.clientWidth || 600;
    const h = sovrapposto ? globalThis.innerHeight : box?.clientHeight || 260;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    if (tela.width !== Math.round(w * dpr) || tela.height !== Math.round(h * dpr)) { tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr); }
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }
  // Dopo ogni ridisegno: il canvas torna nel suo posto del Tiradadi (se c'è)
  function aggancia(radice = doc) {
    if (!radice?.querySelector) return;
    const posto = radice.querySelector('.dadi3d-posto');
    if (!posto) return;
    prepara();
    if (sovrapposto) { sovrapposto = false; tela.classList.remove('sovrapposta'); }
    if (tela.parentElement !== posto) posto.appendChild(tela);
    disegna();
  }

  // Lancio dei dadi di un tiro (risultato di Dadi.tira): pochi dadi, i valori già decisi
  function lancia(tiro, { muto = false, grandi = false } = {}) {
    if (!doc || !acceso()) return false;
    zitto = muto;
    const elenco = (globalThis.DadiGrafica?.dadiDi(tiro) || []).slice(0, 12);
    if (!elenco.length) return false;
    prepara();
    // Un lancio nuovo ferma quello di prima (e la sua scomparsa, se era sopra la pagina)
    cancelAnimationFrame(anim); clearTimeout(riserva); clearTimeout(timerVia);
    const posto = doc.querySelector('.dadi3d-posto');
    if (posto) aggancia(doc);
    else if (opz('dadi3d-ovunque', '0') === '1') {
      sovrapposto = true;
      tela.classList.add('sovrapposta');
      tela.classList.remove('via');
      doc.body.appendChild(tela);
    } else return false;
    const { w, h } = misura();
    // d100 = due d10 (decine e unità); i d10 semplici mostrano 0 per il 10
    const pezzi = elenco.flatMap((x) => (x.facce === 100 ? [{ ...x, lati: 10, ruolo: 'decine' }, { ...x, lati: 10, ruolo: 'unita' }]
      : [{ ...x, lati: SOLIDI[x.facce] ? x.facce : 6, ruolo: x.facce === 10 ? 'd10' : '' }])).slice(0, 14);
    const base = Math.max(22, Math.min(grandi ? h / 4.5 : 40, Math.sqrt((w * h) / (pezzi.length * 22))));
    const daSinistra = Math.random() < 0.5;
    dadi = pezzi.map((x, i) => {
      const s = SOLIDI[x.lati];
      const R = base * GRANDEZZA[x.lati];
      return {
        s, R, ruolo: x.ruolo, v: x.v, scartato: !!x.scartato, successo: !!x.successo,
        pos: [daSinistra ? caso(-R, R * 2) : w - caso(-R, R * 2), caso(h * 0.25, h * 0.75), caso(90, 160)],
        vel: [(daSinistra ? 1 : -1) * caso(w * 0.9, w * 1.4), caso(-h * 0.8, h * 0.8), caso(80, 220)],
        q: qcaso(), w: [caso(-18, 18), caso(-18, 18), caso(-18, 18)], fermo: false, tempo: 0, ritardo: i * 0.05,
      };
    });
    // Animazioni ridotte: i dadi compaiono già fermi
    if (menoMoto()) {
      dadi.forEach((d, i) => { d.pos = [w * (i + 1) / (dadi.length + 1), h / 2, 0]; d.q = orientamentoPer(d.s, d.v, d.ruolo, qcaso()); d.fermo = true; });
      disegna();
      if (sovrapposto) sparisci(1800);
      return true;
    }
    inizio = performance.now();
    ultimoT = inizio;
    prossimo();
    return true;
  }

  // Prossimo fotogramma: requestAnimationFrame, con un timer di riserva (finestra nascosta o coperta: il lancio finisce lo stesso)
  let riserva = 0;
  function prossimo() {
    cancelAnimationFrame(anim); clearTimeout(riserva);
    const via = () => { cancelAnimationFrame(anim); clearTimeout(riserva); passo(performance.now()); };
    anim = requestAnimationFrame(via);
    riserva = setTimeout(via, 120);
  }
  function passo(t) {
    // Passi piccoli e regolari anche se i fotogrammi arrivano radi (PC lento, finestra coperta): stessa durata, niente scatti
    const dt = Math.min(0.15, Math.max(0, (t - ultimoT) / 1000));
    ultimoT = t;
    const { w, h } = misura();
    let tutti = true;
    const sub = Math.max(1, Math.ceil(dt / 0.008));
    for (let k = 0; k < sub; k++) for (const d of dadi) muovi(d, dt / sub, w, h);
    urti();
    for (const d of dadi) if (!d.fermo) tutti = false;
    disegna();
    if (!tutti && t - inizio < 6000) prossimo();
    else {
      for (const d of dadi) { d.q = orientamentoPer(d.s, d.v, d.ruolo, d.q); d.pos[2] = 0; d.ritardo = 0; d.fermo = true; }
      disegna();
      if (sovrapposto) sparisci(1400);
    }
  }
  const G = 2600;
  function muovi(d, dt, w, h) {
    if (d.fermo) return;
    if (d.ritardo > 0) { d.ritardo -= dt; return; }
    d.tempo += dt;
    const R = d.R;
    // in aria
    d.vel[2] -= G * dt;
    d.pos = add(d.pos, mul(d.vel, dt));
    if (d.pos[2] <= 0) {
      d.pos[2] = 0;
      if (d.vel[2] < -60) {
        colpo(Math.min(1, -d.vel[2] / 900));
        d.vel[2] = -d.vel[2] * 0.42;
        d.vel[0] *= 0.86; d.vel[1] *= 0.86;
        d.w = add(mul(d.w, 0.6), [caso(-6, 6), caso(-6, 6), caso(-4, 4)]);
      } else d.vel[2] = 0;
    }
    const aTerra = d.pos[2] <= 0.5 && Math.abs(d.vel[2]) < 1;
    if (aTerra) {
      // rotola: la rotazione segue lo spostamento, l'attrito rallenta
      const rot = [d.vel[1] / R, -d.vel[0] / R, d.w[2] * 0.9];
      d.w = add(mul(d.w, 0.8), mul(rot, 0.2));
      const att = Math.max(0, 1 - 2.2 * dt);
      d.vel[0] *= att; d.vel[1] *= att;
    }
    // sponde del vassoio
    const m = R * 0.9;
    if (d.pos[0] < m) { d.pos[0] = m; if (d.vel[0] < 0) { colpo(Math.abs(d.vel[0]) / 1200); d.vel[0] = -d.vel[0] * 0.6; d.w[1] = -d.w[1]; } }
    if (d.pos[0] > w - m) { d.pos[0] = w - m; if (d.vel[0] > 0) { colpo(Math.abs(d.vel[0]) / 1200); d.vel[0] = -d.vel[0] * 0.6; d.w[1] = -d.w[1]; } }
    if (d.pos[1] < m) { d.pos[1] = m; if (d.vel[1] < 0) { colpo(Math.abs(d.vel[1]) / 1200); d.vel[1] = -d.vel[1] * 0.6; d.w[0] = -d.w[0]; } }
    if (d.pos[1] > h - m) { d.pos[1] = h - m; if (d.vel[1] > 0) { colpo(Math.abs(d.vel[1]) / 1200); d.vel[1] = -d.vel[1] * 0.6; d.w[0] = -d.w[0]; } }
    // rotazione
    const om = len(d.w);
    if (om > 1e-4) d.q = qnorm(qmul(qasse(d.w, om * dt), d.q));
    // si posa sulla faccia del risultato quando rallenta (o dopo un po')
    const lento = Math.hypot(d.vel[0], d.vel[1]) < 90 && aTerra;
    if ((lento && d.tempo > 0.7) || d.tempo > 2.6) {
      const meta = orientamentoPer(d.s, d.v, d.ruolo, d.q);
      d.q = qslerp(d.q, meta, 1 - Math.exp(-dt * 9));
      d.w = mul(d.w, Math.exp(-dt * 8));
      d.vel[0] *= Math.exp(-dt * 4); d.vel[1] *= Math.exp(-dt * 4);
      const diff = 1 - Math.abs(d.q[0] * meta[0] + d.q[1] * meta[1] + d.q[2] * meta[2] + d.q[3] * meta[3]);
      if (diff < 1e-6 && Math.hypot(d.vel[0], d.vel[1]) < 8) { d.q = meta; d.fermo = true; }
    }
  }
  // Urti tra i dadi (come dischi sul piano)
  function urti() {
    for (let i = 0; i < dadi.length; i++) for (let j = i + 1; j < dadi.length; j++) {
      const a = dadi[i], b = dadi[j];
      if (a.ritardo > 0 || b.ritardo > 0) continue;
      const dx = b.pos[0] - a.pos[0], dy = b.pos[1] - a.pos[1];
      const dist = Math.hypot(dx, dy) || 0.01, min = (a.R + b.R) * 0.82;
      if (dist >= min) continue;
      const nx = dx / dist, ny = dy / dist, sp = (min - dist) / 2;
      a.pos[0] -= nx * sp; a.pos[1] -= ny * sp; b.pos[0] += nx * sp; b.pos[1] += ny * sp;
      const rel = (b.vel[0] - a.vel[0]) * nx + (b.vel[1] - a.vel[1]) * ny;
      if (rel < 0) {
        const imp = -rel * 0.85;
        a.vel[0] -= nx * imp; a.vel[1] -= ny * imp; b.vel[0] += nx * imp; b.vel[1] += ny * imp;
        if (!a.fermo || !b.fermo) colpo(Math.min(1, -rel / 900));
        if (a.fermo && Math.abs(imp) > 40) a.fermo = false;
        if (b.fermo && Math.abs(imp) > 40) b.fermo = false;
      }
    }
  }

  // ---------- Disegno ----------
  const LUCE = unit([-0.45, -0.65, 0.85]);
  const MEZZO = unit(add(LUCE, [0, 0, 1]));
  const colore = (rgb, k, spec, a = 1) => `rgba(${rgb.map((x) => Math.round(Math.min(255, x * k + spec * 255))).join(',')},${a})`;
  function disegna() {
    if (!tela || !c2) return;
    const { w, h } = misura();
    c2.clearRect(0, 0, w, h);
    const mat = materiale();
    const ordine = dadi.filter((d) => d.ritardo <= 0 || d.fermo).sort((a, b) => a.pos[2] - b.pos[2] || a.pos[1] - b.pos[1]);
    // ombre
    for (const d of ordine) {
      const z = d.pos[2];
      const ox = d.pos[0] + 6 + z * 0.35, oy = d.pos[1] + 8 + z * 0.45, r = d.R * (1 - Math.min(0.4, z / 500));
      const g = c2.createRadialGradient(ox, oy, r * 0.1, ox, oy, r * 1.1);
      g.addColorStop(0, `rgba(0,0,0,${0.45 * (1 - Math.min(0.7, z / 400))})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c2.fillStyle = g;
      c2.beginPath(); c2.ellipse(ox, oy, r * 1.1, r * 0.85, 0, 0, Math.PI * 2); c2.fill();
    }
    for (const d of ordine) dado(d, mat);
  }
  function dado(d, mat) {
    const { s, R, q } = d;
    const prosp = 1 + d.pos[2] * 0.0018; // più vicino = più grande
    const P = (v) => { const r = qrot(q, v); return [d.pos[0] + r[0] * R * prosp, d.pos[1] + r[1] * R * prosp, r[2]]; };
    const vv = s.vertici.map(P);
    const alfa = d.fermo && d.scartato ? 0.42 : 1;
    const corpo = d.fermo && d.successo ? mat.corpo.map((x, i) => x * 0.75 + [40, 120, 60][i] * 0.25) : mat.corpo;
    for (const f of s.facce) {
      const n = qrot(q, f.n);
      if (n[2] <= 0.02) continue;
      const k = 0.32 + 0.68 * Math.max(0, dot(n, LUCE));
      const sp = Math.pow(Math.max(0, dot(n, MEZZO)), 28) * 0.55;
      c2.beginPath();
      f.idx.forEach((i, j) => (j ? c2.lineTo(vv[i][0], vv[i][1]) : c2.moveTo(vv[i][0], vv[i][1])));
      c2.closePath();
      // leggero sfumato dal centro della faccia (vetro levigato)
      const cc = P(f.c);
      const g = c2.createRadialGradient(cc[0] - R * 0.15, cc[1] - R * 0.15, R * 0.05, cc[0], cc[1], R * 1.1);
      g.addColorStop(0, colore(corpo, k * 1.12, sp, alfa));
      g.addColorStop(1, colore(corpo, k * 0.85, sp * 0.4, alfa));
      c2.fillStyle = g;
      c2.fill();
      c2.lineJoin = 'round';
      c2.lineWidth = Math.max(1, R * 0.045);
      c2.strokeStyle = colore(mat.bordo, 0.55 + 0.45 * k, 0, 0.55 * alfa);
      c2.stroke();
      if (n[2] < 0.18) continue;
      // numeri sulla faccia, con la prospettiva della faccia (trasformazione affine)
      const scritte = s.lati === 4
        ? f.idx.map((i) => ({ testo: String(s.vertiNum[i]), centro: add(f.c, mul(sub(s.vertici[i], f.c), 0.55)), su: unit(sub(s.vertici[i], f.c)), r: f.r * 0.55 }))
        : [{ testo: etichetta(d.ruolo, f.num), centro: f.c, su: unit(sub(s.vertici[f.idx[0]], f.c)), r: f.r }];
      for (const x of scritte) {
        const destra = cross(f.n, x.su);
        const o = P(x.centro), a = P(add(x.centro, destra)), b = P(add(x.centro, mul(x.su, -1)));
        c2.save();
        c2.transform(a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]);
        const dim = x.r * (x.testo.length >= 2 ? 0.95 : 1.25);
        c2.font = `700 ${dim}px Georgia, 'Times New Roman', serif`;
        c2.textAlign = 'center'; c2.textBaseline = 'middle';
        c2.globalAlpha = alfa * Math.min(1, (n[2] - 0.18) * 4);
        c2.fillStyle = 'rgba(0,0,0,.35)';
        c2.fillText(x.testo, dim * 0.04, dim * 0.06);
        c2.fillStyle = mat.inchiostro;
        c2.fillText(x.testo, 0, 0);
        // 6 e 9 sottolineati
        if (x.testo === '6' || x.testo === '9') c2.fillRect(-dim * 0.28, dim * 0.42, dim * 0.56, dim * 0.08);
        c2.restore();
      }
    }
  }

  // ---------- Comandi del vassoio (Tiradadi) ----------
  function comandi() {
    const m = opz('dadi3d-materiale', 'ossidiana');
    return `<div class="dadi3d-comandi">
      <label class="in-linea"><input type="checkbox" data-d3="dadi3d" ${opz('dadi3d', '1') === '1' ? 'checked' : ''}> Dadi 3D</label>
      <label class="in-linea">Colore <select data-d3="dadi3d-materiale">${Object.entries(MATERIALI).map(([k, x]) => `<option value="${k}"${k === m ? ' selected' : ''}>${x.nome}</option>`).join('')}</select></label>
      <label class="in-linea"><input type="checkbox" data-d3="dadi3d-suono" ${opz('dadi3d-suono', '1') === '1' ? 'checked' : ''}> suono</label>
      <label class="in-linea" title="Anche i tiri fatti dalle schede e dal tracker rotolano, sopra la pagina"><input type="checkbox" data-d3="dadi3d-ovunque" ${opz('dadi3d-ovunque', '0') === '1' ? 'checked' : ''}> anche fuori dal Tiradadi</label>
    </div>`;
  }
  const vassoio = () => (opz('dadi3d', '1') === '1' ? '<div class="dadi3d-posto" aria-label="Vassoio dei dadi"></div>' : '');
  if (doc?.addEventListener) {
    doc.addEventListener('change', (e) => {
      const k = e.target?.dataset?.d3;
      if (!k) return;
      salvaOpz(k, e.target.type === 'checkbox' ? (e.target.checked ? '1' : '0') : e.target.value);
      if (k === 'dadi3d') globalThis.dispatchEvent?.(new Event('hashchange')); // ridisegna la pagina (vassoio sì/no)
      else disegna();
    });
    globalThis.addEventListener?.('resize', () => { if (tela?.isConnected) disegna(); });
  }

  globalThis.Dadi3D = { stato: () => dadi.map((d) => ({ lati: d.s.lati, v: d.v, ruolo: d.ruolo, fermo: d.fermo, z: Math.round(d.pos[2]), letto: letto(d.s, d.q, d.ruolo) })), SOLIDI, MATERIALI, orientamentoPer, letto, etichetta, lancia, aggancia, comandi, vassoio, acceso };
})();
