// Grafica dell'app (stili in src/grafica.css):
// - particelle dello sfondo, diverse per tema (braci, scintille arcane, stelle, nebbia di sangue), spegnibili;
// - numeri di danno e cura che salgono dai combattenti, scossa quando sono colpiti;
// - lampo d'oro per il 20 naturale e crepa rossa per l'1;
// - icone SVG disegnate per il menu, le schede della campagna e le condizioni.
// Preferenza (solo su questo dispositivo): localStorage «grafica-effetti» = '' (tutto, se il sistema non chiede meno animazioni) | 'sempre' (tutto comunque)
// | 'statici' (niente particelle) | 'spenti' (niente animazioni)
(function () {
  const CHIAVE = 'grafica-effetti';
  const doc = globalThis.document;
  const leggi = () => { try { const v = localStorage.getItem(CHIAVE) || ''; return ['sempre', 'statici', 'spenti'].includes(v) ? v : ''; } catch { return ''; } };
  const menoMoto = () => livello !== 'sempre' && !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let livello = leggi();

  // ---------- Icone (tratto, 24×24) ----------
  const P = {
    campagne: 'M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3zM7 19a3 3 0 0 1 0-6h11M8 8h6',
    fonti: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5',
    dadi: 'M12 2l8.5 5v10L12 22l-8.5-5V7zM12 2v20M3.5 7L12 12l8.5-5M7 15l5-3 5 3',
    cerca: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM16 16l5 5',
    archivio: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
    impostazioni: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
    diario: 'M6 3h10l3 3v15H6zM9 8h7M9 12h7M9 16h4',
    prima: 'M4 6h16M4 12h10M4 18h7M17 15l2 2 3-4',
    personaggi: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-3.5 3.2-6 6.5-6s6 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .7 3.3 3 3.5 6',
    lore: 'M3 5c3-1.5 6-1.5 9 0v15c-3-1.5-6-1.5-9 0zM21 5c-3-1.5-6-1.5-9 0v15c3-1.5 6-1.5 9 0z',
    combattimento: 'M4 20L15 9M15 9l2-5 3-1-1 3-5 2M9 15l-3-3M20 20L9 9M9 9L7 4 4 3l1 3 5 2M15 15l3-3',
    dettagli: 'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M11 16v4',
    astronavi: 'M12 2c3 3 4 7 4 11l-4 3-4-3c0-4 1-8 4-11zM8 13l-3 3 1 3 3-2M16 13l3 3-1 3-3-2M12 9v2',
    // condizioni
    prono: 'M3 18h18M5 15c2-2 5-2 7 0h6M7 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    accecato: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 3l18 18',
    assordato: 'M6 9a6 6 0 1 1 9 5c-1 .6-2 1.5-2 3a3 3 0 0 1-5 2M9 10a3 3 0 0 1 5-1M3 3l18 18',
    afferrato: 'M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.5-1.5L7 13',
    avvelenato: 'M9 3h6M10 3v5L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3M8 14h8',
    paralizzato: 'M13 2L4 14h7l-1 8 9-12h-7z',
    pietrificato: 'M4 20l3-9 5-6 5 6 3 9zM7 11h10M10 15h4',
    spaventato: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 9.5h.01M16 9.5h.01M8.5 16c1-1.5 2-2 3.5-2s2.5.5 3.5 2',
    stordito: 'M12 7l1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4zM4 18c3 2 13 2 16 0M5 5l2 2M19 5l-2 2',
    svenuto: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 10l3 0M14 10l3 0M9 16h6M15 4l2-2M18 6l2-1',
    affascinato: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
    invisibile: 'M7 21c0-6 0-12 5-17 5 5 5 11 5 17l-2.5-2-2.5 2-2.5-2z',
    intralciato: 'M4 6c4 0 4 12 8 12s4-12 8-12M4 18c4 0 4-12 8-12s4 12 8 12',
    esausto: 'M4 18h12a3 3 0 0 0 0-6h-1M4 12h9M4 6h6M20 9v.01',
    confuso: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 12a3 3 0 1 1 3-3M12 12a1 1 0 1 0 1-1',
    nauseato: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 10h2M14 10h2M8 16c2-1 6-1 8 0M9 14c1 .7 2 1 3 1',
    indifeso: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 9l6 6M15 9l-6 6',
    concentrazione: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12.5a.5.5 0 1 0 0-1',
    morente: 'M12 3c-4 0-7 3-7 7 0 3 2 4 2 6v3h10v-3c0-2 2-3 2-6 0-4-3-7-7-7zM9 11h.01M15 11h.01M10 19v2M14 19v2',
    generica: 'M12 3l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z',
  };
  const svg = (k, cls = 'gr-ic') => (P[k] ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${P[k]}"/></svg>` : '');
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  // Condizione → icona (nomi italiani di D&D, Pathfinder e Starfinder)
  const CONDIZIONI = [
    [/^(prono|a terra|atterrat|sbilanciato)/, 'prono'], [/^(accecat|cieco|abbagliat)/, 'accecato'], [/^assordat/, 'assordato'],
    [/^(afferrat|in lotta|lottare|immobilizzat|trattenut)/, 'afferrato'], [/^(avvelenat|infermo)/, 'avvelenato'], [/^paralizzat/, 'paralizzato'],
    [/^pietrificat/, 'pietrificato'], [/^(sanguinant)/, 'sanguinante'], [/^in fiamme/, 'fiamme'], [/^livelli? negativ/, 'negativo'], [/^(spaventat|atterrit|accovacciat|scosso|terrorizzat|in preda al panico|in fuga)/, 'spaventato'], [/^(stordit|frastornat|barcollant|inabile|incapacitat|deconcentrat)/, 'stordito'],
    [/^(privo di sensi|svenut|addormentat|incosciente)/, 'svenuto'], [/^affascinat/, 'affascinato'], [/^(invisibil|incorpore)/, 'invisibile'],
    [/^(intralciat|impigliat|rallentat|ingombrat|sovraccaric|instabil)/, 'intralciato'], [/^(esaust|affaticat|indebolit)/, 'esausto'], [/^confus/, 'confuso'], [/^nausea/, 'nauseato'],
    [/^(indifes|impreparat|colto alla sprovvista|vulnerabile)/, 'indifeso'], [/^concentra/, 'concentrazione'], [/^(morente|morto|stabil)/, 'morente'],
  ];
  const iconaCondizione = (nome) => CONDIZIONI.find(([re]) => re.test(norm(nome)))?.[1] || 'generica';
  const SCHEDE = ['diario', 'prima', 'personaggi', 'lore', 'combattimento', 'scena', 'missioni', 'calendario', 'relazioni', 'dettagli', 'astronavi'];
  const oro = (k) => globalThis.IconeOro?.icona(k) || svg(k); // icone d'oro (src/icone-oro.js)
  const oroCondizione = (nome) => globalThis.IconeOro?.icona('c-' + iconaCondizione(nome), 'io-cond') || svg(iconaCondizione(nome), 'gr-ic gr-ic-cond');
  function icone(radice) {
    for (const a of doc.querySelectorAll('#nav a[data-nav]')) if (!a.querySelector('.gr-ic, .gr-io')) a.insertAdjacentHTML('afterbegin', oro(a.dataset.nav));
    for (const a of radice.querySelectorAll('nav.schede > a')) {
      const k = SCHEDE.find((x) => a.getAttribute('href')?.endsWith('/' + x));
      if (k && !a.querySelector('.gr-ic, .gr-io')) a.insertAdjacentHTML('afterbegin', oro(k));
    }
    globalThis.IconeOro?.tracker(radice);
    globalThis.IconeOro?.titolo(radice, globalThis.location?.hash);
    globalThis.IconeTasti?.pagina(radice);
    for (const c of radice.querySelectorAll('.chip-cond, .sch-cond')) {
      if (c.querySelector('.gr-ic, .gr-io')) continue;
      const testo = c.firstChild?.nodeType === 3 ? c.firstChild.nodeValue : c.textContent;
      c.insertAdjacentHTML('afterbegin', oroCondizione(testo));
    }
    // Le caselle delle condizioni nella scheda del personaggio
    for (const x of radice.querySelectorAll('label > input[data-azione$="-condizione"][data-nome]')) if (!x.parentElement.querySelector('.gr-io')) x.insertAdjacentHTML('afterend', oroCondizione(x.dataset.nome));
  }

  // ---------- Numeri di danno e cura, scossa ----------
  // Gli elementi con data-gr-id e data-gr-pf: se il valore cambia tra un ridisegno e l'altro, parte l'effetto
  let pagina = '';
  const pfVisti = new Map();
  function numeri(radice) {
    const qui = String(globalThis.location?.hash || '').split('?')[0];
    if (qui !== pagina) { pagina = qui; pfVisti.clear(); }
    const gruppi = new Map();
    for (const el of radice.querySelectorAll('[data-gr-id][data-gr-pf]')) {
      const k = el.dataset.grId;
      if (!gruppi.has(k)) gruppi.set(k, []);
      gruppi.get(k).push(el);
    }
    for (const [k, els] of gruppi) {
      const v = Number(els[0].dataset.grPf);
      if (!Number.isFinite(v)) continue;
      const prima = pfVisti.get(k);
      pfVisti.set(k, v);
      if (prima === undefined || prima === v || livello === 'spenti') continue;
      const d = v - prima;
      // Il ritratto di chi è colpito trema (anche con le animazioni di sistema ridotte; si spegne solo con «Effetti spenti»)
      els.forEach((el) => { el.classList.remove('gr-colpito', 'gr-curato', 'gr-trema'); void el.offsetWidth; el.classList.add(d < 0 ? 'gr-colpito' : 'gr-curato'); if (d < 0) el.classList.add('gr-trema'); setTimeout(() => el.classList.remove('gr-colpito', 'gr-curato', 'gr-trema'), 900); });
      if (menoMoto()) continue;
      const bersaglio = els.find((el) => el.offsetParent) || els[0];
      if (bersaglio.dataset.grNum === '0' || !bersaglio.getBoundingClientRect) continue;
      const r = bersaglio.getBoundingClientRect();
      if (!r.width) continue;
      const n = doc.createElement('div');
      const tipo = d < 0 ? String(bersaglio.dataset.grTipo || '').replace(/[^a-z]/g, '') : '';
      n.className = `gr-numero ${d < 0 ? 'danno' : 'cura'}${tipo ? ` gr-tipo-${tipo}` : ''}`;
      n.textContent = `${d < 0 ? '−' : '+'}${Math.abs(d)}`;
      if (tipo && SIMBOLI[tipo]) n.dataset.simbolo = SIMBOLI[tipo];
      n.style.left = `${Math.round(r.left + Math.min(r.width - 40, Math.max(20, r.width * 0.55)))}px`;
      n.style.top = `${Math.round(r.top + Math.min(r.height / 2, 40))}px`;
      doc.body.appendChild(n);
      setTimeout(() => n.remove(), 1500);
    }
  }

  const SIMBOLI = { fuoco: '🔥', freddo: '❄', elettricita: '⚡', acido: '🧪', veleno: '☠', necrotico: '💀', radioso: '☀', psichico: '🌀', tuono: '💥', forza: '✦' };

  // ---------- Riepilogo di fine scontro: numeri che si contano ----------
  function vittoria(v) {
    if (!doc?.body || !v) return;
    doc.getElementById('gr-vittoria')?.remove();
    const el = doc.createElement('div');
    el.id = 'gr-vittoria';
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const num = (k, valore, etichetta) => `<div class="gr-vit-voce"><b data-conta="${Math.max(0, Math.floor(Number(valore) || 0))}">0</b><span>${etichetta}</span></div>`;
    el.innerHTML = `<div class="gr-vit-carta" role="dialog" aria-label="Fine dello scontro">
      <div class="gr-vit-fregio">⚔</div><h2>Vittoria!</h2>
      <div class="gr-vit-numeri">${num('r', v.round, 'round')}${num('s', (v.sconfitti || []).length, 'nemici sconfitti')}${v.pe ? num('pe', v.pe, `PE · ${Number(v.testa || 0).toLocaleString('it-IT')} a testa`) : ''}</div>
      ${v.mvp ? `<div class="gr-vit-mvp">🏆 <b>${esc(v.mvp.nome)}</b> ha fatto più danni: <b data-conta="${Math.floor(Number(v.mvp.fatti) || 0)}">0</b></div>` : ''}
      ${(v.sconfitti || []).length ? `<div class="gr-vit-elenco">${v.sconfitti.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      <button type="button" class="primario gr-vit-chiudi">Continua</button></div>`;
    const chiudi = () => { el.classList.add('via'); setTimeout(() => el.remove(), 400); };
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.gr-vit-chiudi')) chiudi(); });
    doc.body.appendChild(el);
    const conta = [...el.querySelectorAll('[data-conta]')];
    const fermo = livello === 'spenti' || menoMoto();
    const inizio = performance.now();
    const passo = (ora) => {
      const t = fermo ? 1 : Math.min(1, (ora - inizio) / 1600);
      const e = 1 - Math.pow(1 - t, 3);
      conta.forEach((b) => { b.textContent = Math.round(Number(b.dataset.conta) * e).toLocaleString('it-IT'); });
      if (t < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
    setTimeout(chiudi, 12000);
  }

  // ---------- Lampo del 20 naturale, crepa dell'1 ----------
  function lampo(tipo) {
    if (!doc?.body || livello === 'spenti' || menoMoto()) return;
    doc.getElementById('gr-lampo')?.remove();
    const el = doc.createElement('div');
    el.id = 'gr-lampo';
    el.className = tipo === 'uno' ? 'gr-crepa' : 'gr-oro';
    el.innerHTML = tipo === 'uno'
      ? '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M52 0L47 18 55 27 44 41 50 52 38 67 45 78 36 100M47 18L35 24M44 41L58 46M38 67L26 70M45 78L57 86"/></svg><span>1 naturale</span>'
      : '<span>20 naturale!</span>';
    doc.body.appendChild(el);
    setTimeout(() => el.remove(), 1600);
  }
  // Dado da 20 tirato da solo (anche con vantaggio): il valore tenuto; altrimenti 0
  function naturale(tiro) {
    const p = tiro?.parti?.[0];
    if (!p || p.facce !== 20) return 0;
    const tenuti = (p.valori || []).filter((x) => !x.scartato);
    return tenuti.length === 1 ? Number(tenuti[0].v) || 0 : 0;
  }

  // ---------- Particelle dello sfondo ----------
  const TEMI = {
    base: { n: 34, colori: ['#e9c46a', '#f4a261', '#d8b46a'], tipo: 'braci' },
    pf1: { n: 30, colori: ['#8fd6a8', '#c6f0d4', '#d8b46a'], tipo: 'rune' },
    dnd: { n: 36, colori: ['#c9a2ff', '#8fb8ff', '#f0d8ff'], tipo: 'scintille' },
    sf: { n: 70, colori: ['#ffffff', '#9fe6ff', '#45d6ff'], tipo: 'stelle' },
    vsb: { n: 14, colori: ['#8a0f1c', '#5c0a14', '#b3202f'], tipo: 'nebbia' },
  };
  let tela = null, ctx2 = null, punti = [], temaAttivo = '', ultimo = 0, giro = 0;
  const temaPagina = () => { const b = doc.body.classList; return b.contains('tema-sf') ? 'sf' : b.contains('tema-pf1') ? 'pf1' : b.contains('tema-dnd') ? 'dnd' : b.contains('tema-vsb') ? 'vsb' : 'base'; };
  const caso = (a, b) => a + Math.random() * (b - a);
  function nuovo(t, w, h, ovunque) {
    const c = t.colori[Math.floor(Math.random() * t.colori.length)];
    if (t.tipo === 'stelle') return { x: caso(0, w), y: caso(0, h), r: caso(0.4, 1.6), vx: caso(-0.03, 0.03), vy: caso(0.02, 0.12), c, f: caso(0, 6.28), vf: caso(0.01, 0.04) };
    if (t.tipo === 'nebbia') return { x: caso(-200, w), y: caso(0, h), r: caso(120, 280), vx: caso(0.08, 0.25), vy: caso(-0.04, 0.04), c, f: caso(0, 6.28), vf: caso(0.002, 0.006) };
    return { x: caso(0, w), y: ovunque ? caso(0, h) : h + 10, r: caso(t.tipo === 'rune' ? 1.2 : 0.8, t.tipo === 'rune' ? 2.6 : 2.2), vx: caso(-0.15, 0.15), vy: -caso(0.15, t.tipo === 'scintille' ? 0.55 : 0.4), c, f: caso(0, 6.28), vf: caso(0.02, 0.06) };
  }
  function disegna(ora) {
    giro = 0;
    if (!tela) return;
    if (doc.hidden) { giro = requestAnimationFrame(disegna); return; }
    if (ora - ultimo < 33) { giro = requestAnimationFrame(disegna); return; } // ~30 fotogrammi al secondo
    ultimo = ora;
    const w = globalThis.innerWidth, h = globalThis.innerHeight;
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    const k = temaPagina();
    const t = TEMI[k];
    if (k !== temaAttivo || !punti.length) { temaAttivo = k; punti = Array.from({ length: t.n }, () => nuovo(t, w, h, true)); }
    ctx2.clearRect(0, 0, w, h);
    for (const p of punti) {
      p.x += p.vx; p.y += p.vy; p.f += p.vf;
      if (t.tipo === 'stelle') {
        if (p.y > h + 4) Object.assign(p, nuovo(t, w, h, true), { y: -4 });
        ctx2.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(p.f));
        ctx2.fillStyle = p.c;
        ctx2.beginPath(); ctx2.arc(p.x, p.y, p.r, 0, 6.28); ctx2.fill();
      } else if (t.tipo === 'nebbia') {
        if (p.x - p.r > w) Object.assign(p, nuovo(t, w, h, true), { x: -p.r });
        const g = ctx2.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, p.c); g.addColorStop(1, 'transparent');
        ctx2.globalAlpha = 0.10 + 0.06 * Math.sin(p.f);
        ctx2.fillStyle = g;
        ctx2.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else {
        p.x += Math.sin(p.f) * 0.25;
        if (p.y < -10) Object.assign(p, nuovo(t, w, h, false));
        const vita = Math.min(1, p.y / h + 0.15);
        ctx2.globalAlpha = Math.max(0, vita) * (t.tipo === 'scintille' ? 0.45 + 0.45 * Math.abs(Math.sin(p.f * 2)) : 0.55);
        ctx2.fillStyle = p.c;
        ctx2.shadowColor = p.c; ctx2.shadowBlur = t.tipo === 'rune' ? 8 : 6;
        ctx2.beginPath();
        if (t.tipo === 'scintille' && p.r > 1.6) { const r = p.r * 1.6; ctx2.moveTo(p.x, p.y - r); ctx2.lineTo(p.x + r / 4, p.y); ctx2.lineTo(p.x, p.y + r); ctx2.lineTo(p.x - r / 4, p.y); ctx2.closePath(); }
        else ctx2.arc(p.x, p.y, p.r, 0, 6.28);
        ctx2.fill();
        ctx2.shadowBlur = 0;
      }
    }
    ctx2.globalAlpha = 1;
    giro = requestAnimationFrame(disegna);
  }
  function particelle() {
    if (!doc?.body || !globalThis.requestAnimationFrame) return;
    const accese = (livello === '' || livello === 'sempre') && !menoMoto() && !doc.documentElement.classList.contains('gr-stampa');
    if (accese && !tela) {
      tela = doc.createElement('canvas');
      tela.id = 'gr-sfondo';
      tela.setAttribute('aria-hidden', 'true');
      doc.body.prepend(tela);
      ctx2 = tela.getContext('2d');
      if (!ctx2) { tela.remove(); tela = null; return; }
      punti = []; temaAttivo = '';
      giro = requestAnimationFrame(disegna);
    } else if (!accese && tela) {
      cancelAnimationFrame(giro);
      tela.remove(); tela = null; ctx2 = null; punti = [];
    }
  }

  // Tema chiaro per tutta l'app (localStorage «grafica-chiaro» = '1')
  const chiaro = () => { try { return localStorage.getItem('grafica-chiaro') === '1'; } catch { return false; } };
  function impostaChiaro(si) {
    try { if (si) localStorage.setItem('grafica-chiaro', '1'); else localStorage.removeItem('grafica-chiaro'); } catch { /* vale solo per ora */ }
    applica();
  }
  function applica() {
    if (!doc?.documentElement) return;
    doc.documentElement.classList.toggle('gr-chiaro', chiaro());
    doc.documentElement.classList.toggle('gr-statici', livello === 'statici');
    doc.documentElement.classList.toggle('gr-spenti', livello === 'spenti');
    doc.documentElement.classList.toggle('gr-sempre', livello === 'sempre');
    particelle();
  }
  function imposta(v) {
    livello = ['sempre', 'statici', 'spenti'].includes(v) ? v : '';
    try { if (livello) localStorage.setItem(CHIAVE, livello); else localStorage.removeItem(CHIAVE); } catch { /* vale solo per ora */ }
    applica();
  }
  // ---------- Frontespizio miniato della scheda stampata ----------
  // Cornice decorata, ritratto in un medaglione, nome con il capolettera; poi la scheda da una pagina nuova
  function frontespizio({ nome = '', sotto = '', campagna = '', ritratto = '', tema = 'base' } = {}) {
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const n = String(nome || '?').trim();
    const iniz = n.charAt(0).toUpperCase() || '?';
    return `<section class="gr-frontespizio solo-stampa gr-cop-${esc(tema)}">
      <div class="gr-fr-cornice"><i class="gr-fr-angolo a1"></i><i class="gr-fr-angolo a2"></i><i class="gr-fr-angolo a3"></i><i class="gr-fr-angolo a4"></i>
        <div class="gr-fr-occhiello">Cronache del Master</div>
        <div class="gr-fr-medaglione">${ritratto || `<span class="gr-fr-iniziale">${esc(iniz)}</span>`}</div>
        <h1 class="gr-fr-nome"><span class="gr-fr-capolettera">${esc(iniz)}</span>${esc(n.slice(1))}</h1>
        <div class="gr-fr-fregio">✦ ❦ ✦</div>
        ${sotto ? `<div class="gr-fr-sotto">${sotto}</div>` : ''}
        ${campagna ? `<div class="gr-fr-campagna">${esc(campagna)}</div>` : ''}
        <div class="gr-fr-data">${esc(new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }))}</div>
      </div></section>`;
  }

  // ---------- Iniziativa che si mescola (schermo dei giocatori) ----------
  // Le carte con data-gr-ordine: se l'ordine cambia, ognuna scivola dal posto di prima al nuovo, con una piccola rotazione
  let ordineVisto = { pagina: '', chiavi: '', pos: new Map() };
  function mescola(radice) {
    const carte = [...radice.querySelectorAll('[data-gr-ordine]')];
    const qui = String(globalThis.location?.hash || '').split('?')[0];
    const chiavi = carte.map((el) => el.dataset.grOrdine).join('|');
    const prima = ordineVisto;
    const pos = new Map(carte.map((el) => [el.dataset.grOrdine, el.getBoundingClientRect?.()]));
    ordineVisto = { pagina: qui, chiavi, pos };
    if (prima.pagina !== qui || !prima.chiavi || prima.chiavi === chiavi || carte.length < 2 || livello === 'spenti' || menoMoto()) return;
    // Solo un riordino (stesse carte, ordine diverso): un combattente aggiunto o tolto non mescola
    const a = prima.chiavi.split('|'), b = chiavi.split('|');
    if (a.length !== b.length || a.slice().sort().join('|') !== b.slice().sort().join('|')) return;
    carte.forEach((el, k) => {
      const r0 = prima.pos.get(el.dataset.grOrdine), r1 = pos.get(el.dataset.grOrdine);
      if (!r0 || !r1 || !el.animate) return;
      const dx = r0.left - r1.left, dy = r0.top - r1.top;
      if (!dx && !dy) return;
      const giro = (k % 2 ? 1 : -1) * (4 + (k % 3) * 2);
      el.animate([
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: `translate(${dx * 0.4 + (k % 2 ? 30 : -30)}px, ${dy * 0.5}px) rotate(${giro}deg) scale(1.04)`, offset: 0.45 },
        { transform: 'none' },
      ], { duration: 750 + k * 60, easing: 'cubic-bezier(.3, .7, .2, 1)' });
    });
  }

  // ---------- Passaggio di livello ----------
  // L'intestazione del personaggio porta data-gr-livello="id:livello": se il livello sale, raggi dorati e il nuovo numero
  const livelliVisti = new Map();
  function livelli(radice) {
    for (const el of radice.querySelectorAll('[data-gr-livello]')) {
      const [id, v] = String(el.dataset.grLivello).split(':');
      const lv = Number(v);
      if (!id || !Number.isFinite(lv)) continue;
      const prima = livelliVisti.get(id);
      livelliVisti.set(id, lv);
      if (prima === undefined || lv <= prima || livello === 'spenti') continue;
      el.querySelector('.gr-livello-su')?.remove();
      const fx = doc.createElement('div');
      fx.className = 'gr-livello-su';
      fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = `<i class="gr-raggi"></i><b>${lv}</b><span>Livello ${lv}!</span>`;
      el.appendChild(fx);
      setTimeout(() => fx.remove(), 3200);
    }
  }

  // Dopo ogni ridisegno della pagina
  function dopoRender(radice = doc) {
    if (!radice?.querySelectorAll) return;
    try { icone(radice); numeri(radice); mescola(radice); livelli(radice); } catch { /* la grafica non deve mai fermare l'app */ }
    if (tela && temaPagina() !== temaAttivo) punti = [];
  }
  if (doc?.addEventListener) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', applica); else applica();
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', applica);
  }
  globalThis.Grafica = { dopoRender, frontespizio, imposta, livello: () => livello, chiaro, impostaChiaro, lampo, naturale, vittoria, svg, iconaCondizione, ICONE: Object.keys(P) };
})();
