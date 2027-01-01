'use strict';
// Scena: la mappa (o una sua porzione) che i giocatori vedono sul loro schermo, con le pedine di personaggi, mostri, oggetti e trappole.
// Griglia, righello, sagome e nebbia: src/scena-tattica.js.
// Serve a raccontare fuori dal combattimento e resta la stessa mappa durante lo scontro: le pedine sono legate ai combattenti del tracker.
// Sta nella campagna: c.tavolo = { elenco: [{ id, nome (solo master), titolo (giocatori), img, rapporto, zona: null | { x, y, w, h }, grandezza, nomi, segni }],
// aperta, mostrata, durante, fogli, foglio (immagini e documenti da mostrare: src/fogli.js) }. Segno: { id, tipo, x, y, visto, taglia, nome, testo (solo master), pg | mostro, scheda, cb | icona, img, terra }.
// Creato da src/tracker.js, che passa le sue funzioni in «t». Ai giocatori arriva solo ciò che perSchermo() lascia passare.
window.creaScena = function creaScena(ctx, t) {
  const { esc, uid, norm } = ctx;
  const TIPI = {
    pg: ['', 'Personaggio'], png: ['', 'PNG'], mostro: ['👹', 'Mostro'], oggetto: ['📦', 'Oggetto'],
    trappola: ['☠︎', 'Trappola'], magica: ['⚡', 'Trappola magica'], porta: ['🚪', 'Porta segreta'], appunto: ['📝', 'Appunto'],
  };
  const OGGETTI = [['📦', 'Cassa'], ['💎', 'Tesoro'], ['💰', 'Monete'], ['🚪', 'Porta'], ['🔑', 'Chiave'], ['📖', 'Libro'], ['📜', 'Pergamena'], ['🔥', 'Fuoco'], ['🕯', 'Candele'], ['🗿', 'Statua'], ['⚱️', 'Urna'], ['⚰️', 'Bara'],
    ['🪑', 'Sedia'], ['🛏', 'Letto'], ['🪨', 'Masso'], ['🌳', 'Albero'], ['⛺', 'Tenda'], ['⛲', 'Fontana'], ['🛒', 'Carro'], ['🐎', 'Cavallo'], ['⛵', 'Barca'], ['🪜', 'Scala'], ['⚙️', 'Meccanismo'], ['🔮', 'Oggetto magico'], ['💀', 'Resti'], ['❓', 'Mistero']];
  const TAGLIE = [[1, 'Normale'], [2, 'Grande (×2)'], [3, 'Enorme (×3)'], [4, 'Mastodontica (×4)'], [0.6, 'Piccola']];
  const nella = (z, g) => g.x >= z.x && g.x <= z.x + z.w && g.y >= z.y && g.y <= z.y + z.h;
  const immagineOk = (x) => (x && t.RE_IMMAGINE.test(String(x)) ? x : '');
  const fra = (v, min, max, base) => { const k = Number(v); return Number.isFinite(k) ? Math.min(max, Math.max(min, k)) : base; };
  const dentro = (v) => fra(v, 0, 1, 0.5);
  const TUTTA = { x: 0, y: 0, w: 1, h: 1 };
  const zonaDi = (s) => {
    const z = s.zona;
    if (!z) return TUTTA;
    const w = fra(z.w, 0.03, 1, 1), h = fra(z.h, 0.03, 1, 1);
    return { w, h, x: fra(z.x, 0, 1 - w, 0), y: fra(z.y, 0, 1 - h, 0) };
  };

  const leggi = (c) => c?.tavolo || { elenco: [] };
  const elencoDi = (c) => leggi(c).elenco || [];
  function tavolo(c) {
    if (!c.tavolo) c.tavolo = { elenco: [], aperta: '', mostrata: '', durante: true };
    if (!Array.isArray(c.tavolo.elenco)) c.tavolo.elenco = [];
    return c.tavolo;
  }
  const scenaDi = (c, id) => elencoDi(c).find((x) => x.id === id);
  const apertaDi = (c) => scenaDi(c, leggi(c).aperta) || scenaDi(c, leggi(c).mostrata) || elencoDi(c)[0];
  const mostrataDi = (c) => { const s = scenaDi(c, leggi(c).mostrata); return s && immagineOk(s.img) ? s : null; };
  // Quello che i giocatori vedono adesso: un foglio (src/fogli.js) sta davanti alla mappa, anche durante lo scontro
  const mappaInVista = (c) => { const s = mostrataDi(c); return s && !(incDi(c).fase && leggi(c).durante === false) ? s : null; };
  const inVista = (c) => fogli.mostrato(c) || mappaInVista(c);
  const vivaDi = (c, s) => leggi(c).mostrata === s.id && !fogli.mostrato(c);
  const incDi = (c) => c.incontro || { combattenti: [] };

  // ---- Chi è una pedina: nome, immagine, e se si vede. Con un combattente legato comanda il tracker ----
  const combattenteDi = (c, g) => (g.tipo === 'pg' || g.tipo === 'png' ? incDi(c).combattenti.find((x) => x.pgId === g.pg) : g.tipo === 'mostro' && g.cb ? incDi(c).combattenti.find((x) => x.id === g.cb) : null) || null;
  const infoDi = (g, cb) => { try { return cb ? t.info(cb) : g.pg ? t.info({ pgId: g.pg }) : null; } catch { return null; } };
  const aTerra = (i) => !!i && i.pfMax > 0 && i.pf <= 0;
  // Quello che il tracker sa di mostri e PNG resta sulla pedina anche quando escono dallo scontro
  function sincronizza(c) {
    for (const s of elencoDi(c)) for (const g of s.segni || []) {
      if (g.tipo !== 'mostro' && g.tipo !== 'png') continue;
      const cb = combattenteDi(c, g);
      if (!cb) continue;
      const i = infoDi(g, cb);
      g.visto = !cb.nascosto;
      g.terra = aTerra(i);
      g.ignoto = !!cb.ignoto; // chi non è stato identificato resta sconosciuto anche a scontro finito
      if (g.tipo === 'mostro' && i?.nome) g.nome = i.nome;
      const img = g.tipo === 'mostro' && !g.img && !g.scheda ? t.immagineMostroCb(cb) : '';
      if (immagineOk(img) && img.length < 200000) g.img = img;
    }
  }
  function chi(c, g) {
    const cb = combattenteDi(c, g), p = g.pg ? ctx.personaggio(g.pg) : null, sch = g.scheda ? ctx.personaggio(g.scheda) : null;
    const i = infoDi(g, cb);
    const nome = String(g.nome || p?.nome || (cb && i?.nome) || sch?.nome || g.mostro || '').trim();
    return {
      cb, nome, manca: !!g.pg && !p,
      nomeVisto: nome || (g.tipo === 'oggetto' ? (OGGETTI.find(([k]) => k === g.icona) || [])[1] : '') || TIPI[g.tipo]?.[1] || '',
      img: immagineOk(g.img) || immagineOk(p?.immagine) || immagineOk(sch?.immagine) || (cb && !cb.pgId ? immagineOk(t.immagineMostroCb(cb)) : ''),
      icona: g.tipo === 'oggetto' ? g.icona || '📦' : TIPI[g.tipo]?.[0] || '',
      visto: g.tipo === 'appunto' ? false : cb && g.tipo !== 'pg' ? !cb.nascosto : !!g.visto && !cb?.nascosto,
      ignoto: cb ? !!cb.ignoto : !!g.ignoto, turno: !!cb && !!incDi(c).fase && incDi(c).attivo === cb.id,
      terra: cb || g.tipo === 'pg' ? aTerra(i) : !!g.terra,
    };
  }
  // Due o tre lettere (con il numero, se c'è) per chi non ha un'immagine
  function sigla(nome) {
    const m = String(nome || '').trim().match(/^(.*?)\s*(\d*)$/);
    const parole = m[1].split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x));
    const l = parole.length > 1 && !m[2] ? parole.slice(0, 2).map((x) => x[0]).join('') : (parole[0] || '?').slice(0, m[2] ? 1 : 2);
    return `${l.charAt(0).toUpperCase()}${l.slice(1)}${m[2]}`.slice(0, 4);
  }

  // ---- Per i giocatori: solo le pedine visibili dentro la porzione, senza appunti né nomi del master ----
  function perSchermo(c, { immagini = true, figura = null } = {}) {
    const s = inVista(c);
    if (!s) return null;
    const z = zonaDi(s), r = fra(s.rapporto, 0.1, 10, 1.5);
    const arr = (v) => Math.round(v * 10000) / 10000;
    return {
      ...(s.foglio ? { foglio: true } : {}),
      titolo: String(s.titolo || ''), rapporto: arr((r * z.w) / z.h), grandezza: arr(fra(s.grandezza, 1, 30, 5) / z.w),
      ...(immagini ? { img: s.img, zona: z } : {}), ...tattica.perSchermo(s, z, immagini),
      pedine: (s.segni || []).map((g) => {
        const k = chi(c, g), x = (dentro(g.x) - z.x) / z.w, y = (dentro(g.y) - z.y) / z.h;
        if (!k.visto || k.manca || x < 0 || x > 1 || y < 0 || y > 1) return null;
        if (g.tipo !== 'pg' && tattica.coperto(s, dentro(g.x), dentro(g.y))) return null; // sotto la nebbia si vedono solo i personaggi
        const volto = k.ignoto ? '?' : ['pg', 'png', 'mostro'].includes(g.tipo) ? sigla(k.nome) : k.icona;
        return { id: g.id, tipo: g.tipo, x: arr(x), y: arr(y), taglia: fra(g.taglia, 0.5, 6, 1), volto, nome: s.nomi && !k.ignoto ? k.nomeVisto : '', turno: k.turno, terra: k.terra,
          ...(immagini && k.img && !k.ignoto ? { img: k.img } : {}), ...(figura && k.img && !k.ignoto ? { fig: figura(k.img) } : {}) };
      }).filter(Boolean),
    };
  }
  // Pedina: stessa forma per il master e per i giocatori
  const TIPO_OK = (x) => (Object.hasOwn(TIPI, x) ? x : 'mostro');
  const stilePedina = (g) => `left:${dentro(g.x) * 100}%;top:${dentro(g.y) * 100}%;--sn-t:${fra(g.taglia, 0.5, 6, 1)}`;
  const faccia = (volto, img) => `<span class="sn-faccia">${img ? `<img src="${img}" alt="" draggable="false">` : `<b${/^[\p{L}\p{N}?]/u.test(volto) ? ' class="sn-lettere"' : ''}>${esc(volto)}</b>`}</span>`;
  const posti = new Map(); // dove stavano le pedine sullo schermo: quelle spostate scivolano al posto nuovo
  let quadro = '';
  function scivola() {
    const f = document.querySelector?.('.sn-schermo');
    if (!f) return;
    const stesso = quadro === f.dataset.snQuadro;
    const fermo = document.documentElement?.classList?.contains('gr-spenti');
    for (const el of f.querySelectorAll('[data-sn-id]')) {
      const ora = { left: el.style.left, top: el.style.top }, era = posti.get(el.dataset.snId);
      if (stesso && !fermo && el.animate) {
        if (!era) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
        else if (era.left !== ora.left || era.top !== ora.top) el.animate([era, ora], { duration: 700, easing: 'ease-in-out' });
      }
    }
    posti.clear();
    for (const el of f.querySelectorAll('[data-sn-id]')) posti.set(el.dataset.snId, { left: el.style.left, top: el.style.top });
    quadro = f.dataset.snQuadro;
  }
  // d = perSchermo(); fidato = dati di questa finestra. Ai telefoni arriva a parte «img», già ritagliata
  function disegnaSchermo(d, { fidato = true, img = '', grande = false, figuraDi = () => '' } = {}) {
    const z = fidato && d.zona ? zonaDi({ zona: d.zona }) : TUTTA;
    const src = immagineOk(fidato ? d.img : img);
    const r = fra(d.rapporto, 0.05, 40, 1.5);
    const pedine = (Array.isArray(d.pedine) ? d.pedine : []).slice(0, 300);
    if (typeof document !== 'undefined') setTimeout(scivola, 0);
    const titolo = String(d.titolo || '');
    return `<div class="sch-scena sn-cornice${grande ? ' grande' : ''}"><figure><div class="sn-schermo" data-sn-quadro="${src.length}:${z.x},${z.y},${z.w},${z.h}:${r}" style="--sn-r:${r};--sn-g:${fra(d.grandezza, 0.5, 100, 5)}">
      ${src ? `<img class="sn-fondo" src="${src}" alt="${esc(titolo || 'Scena')}" style="width:${100 / z.w}%;height:${100 / z.h}%;left:${(-z.x / z.w) * 100}%;top:${(-z.y / z.h) * 100}%">` : `<span class="sn-attesa">${d.foglio ? '📜 Sta arrivando…' : '🗺 La mappa sta arrivando…'}</span>`}${tattica.disegnaSchermo(d, r, z, fidato)}
      ${pedine.map((p) => `<span class="sn-pedina sn-${TIPO_OK(p.tipo)}${p.turno ? ' turno' : ''}${p.terra ? ' terra' : ''}" data-sn-id="${esc(p.id)}" style="${stilePedina(p)}">${faccia(String(p.volto || '?').slice(0, 6), immagineOk(fidato ? p.img : figuraDi(p)))}${p.nome ? `<span class="sn-nome">${esc(p.nome)}</span>` : ''}</span>`).join('')}
    </div>${titolo ? `<figcaption>${esc(titolo)}</figcaption>` : ''}</figure></div>`;
  }

  // ---- Telefoni collegati dal vivo: parte solo il ritaglio, così il resto della mappa non esce dal computer del master ----
  const PESO = 850000;
  let ritaglio = { base: '', nebbia: null, url: '', attesa: 0 }; // solo l'ultimo
  const carica = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('immagine non leggibile')); i.src = src; });
  async function ritaglia(s) {
    const i = await carica(s.img), z = zonaDi(s);
    const w = i.naturalWidth * z.w, h = i.naturalHeight * z.h;
    for (const [lato, q] of [[1600, 0.82], [1280, 0.75], [1000, 0.65], [700, 0.6]]) {
      const f = Math.min(1, lato / Math.max(w, h)), k = document.createElement('canvas');
      k.width = Math.max(1, Math.round(w * f)); k.height = Math.max(1, Math.round(h * f));
      const p = k.getContext('2d');
      p.fillStyle = '#000'; p.fillRect(0, 0, k.width, k.height);
      p.drawImage(i, i.naturalWidth * z.x, i.naturalHeight * z.y, w, h, 0, 0, k.width, k.height);
      tattica.dipingi(p, s, z, k.width, k.height);
      const url = k.toDataURL('image/jpeg', q);
      if (url.length < PESO) return url;
    }
    return '';
  }
  function perTelefoni(c) {
    const s = inVista(c);
    if (!s) return null; // niente scena: vale l'immagine del tracker
    const chiave = `${s.id}:${s.img.length}:${s.img.slice(-24)}:${JSON.stringify(zonaDi(s))}`;
    // Scoprendo la nebbia resta l'immagine di prima finché non è pronta quella nuova, che parte quando ci si ferma un momento
    const nebbia = s.nebbia?.on ? `${s.nebbia.col}:${s.nebbia.righe}:${s.nebbia.dati}` : '', stessa = ritaglio.base === chiave;
    if (!stessa) { clearTimeout(ritaglio.attesa); ritaglio = { base: chiave, nebbia: null, url: '', attesa: 0 }; }
    if (ritaglio.nebbia === nebbia) return ritaglio.url;
    const mio = ritaglio;
    mio.nebbia = nebbia;
    clearTimeout(mio.attesa);
    if (typeof Image === 'undefined') return mio.url;
    const pronto = () => ritaglia(s).then((url) => { if (!url) throw new Error('immagine troppo grande'); if (ritaglio === mio && mio.nebbia === nebbia) { mio.url = url; ctx.salva(); } }) // il salvataggio fa ripartire l'invio
      .catch((e) => ctx.toast(`${s.foglio ? 'Il foglio' : 'La mappa'} non arriva ai telefoni collegati: ${esc(e.message)}`, 'errore'));
    if (stessa) mio.attesa = setTimeout(pronto, 1500); else pronto();
    return mio.url;
  }

  // ---- Banco del master: mappa intera con le pedine, la porzione mostrata e gli strumenti ----
  const stati = new Map();
  const st = (id) => { if (!stati.has(id)) stati.set(id, { zoom: 100, mano: null, segno: '', zona: false, str: '' }); return stati.get(id); };
  const chiusi = new Set(); // campagne con la scena chiusa nel tracker
  const attr = (c, s) => `data-camp="${c.id}" data-sn="${s ? s.id : ''}"`;
  const pgDi = (c) => ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG');
  const daEl = (el) => { const c = ctx.campagna(el.dataset.camp); return { c, s: c && scenaDi(c, el.dataset.sn) }; };
  const segnoDi = (el) => { const { c, s } = daEl(el); return { c, s, g: s?.segni.find((x) => x.id === el.dataset.segno) }; };

  function disegnaSegni(c, s) {
    const q = st(s.id), z = zonaDi(s);
    return `${tattica.strato(c, s)}${s.zona || q.zona ? `<div class="sn-zona${q.zona ? ' sn-attiva' : ''}" style="left:${z.x * 100}%;top:${z.y * 100}%;width:${z.w * 100}%;height:${z.h * 100}%"></div>` : ''}${(s.segni || []).map((g) => {
      const k = chi(c, g), nome = k.manca ? 'non c’è più' : k.nomeVisto;
      const volto = ['pg', 'png', 'mostro'].includes(g.tipo) ? sigla(k.nome) : k.icona;
      return `<button type="button" class="sn-pedina sn-${TIPO_OK(g.tipo)}${k.visto ? '' : ' sn-nascosta'}${k.turno ? ' turno' : ''}${k.terra ? ' terra' : ''}${q.segno === g.id ? ' sn-scelta' : ''}${g.tipo !== 'pg' && tattica.coperto(s, g.x, g.y) ? ' sn-velata' : ''}" data-azione="sn-segno" ${attr(c, s)} data-segno="${g.id}" style="${stilePedina(g)}" title="${esc([nome, g.testo].filter(Boolean).join(': '))} (${k.visto ? 'la vedono i giocatori' : 'la vedi solo tu'}; trascinala per spostarla)">${faccia(volto, k.img)}<span class="sn-nome">${k.visto ? '' : '🙈 '}${esc(nome)}</span></button>`;
    }).join('')}`;
  }
  const tasto = (az, testo, a, titolo, acceso = null, extra = '') => `<button type="button" class="btn-piccolo${acceso ? ' acceso' : ''}" data-azione="${az}" ${a}${acceso === null ? '' : ` aria-pressed="${!!acceso}"`} title="${esc(titolo)}"${extra}>${testo}</button>`;
  function disegnaComandi(c, s) {
    const a = attr(c, s), q = st(s.id), viva = vivaDi(c, s);
    const nascoste = s.segni.filter((g) => g.tipo !== 'appunto' && nella(zonaDi(s), g) && !chi(c, g).visto).length;
    return `<div class="sn-riga">
        <button type="button" class="${viva ? 'btn-piccolo acceso' : 'btn-piccolo primario'}" data-azione="sn-mostra" ${a} aria-pressed="${viva}" title="${viva ? 'I giocatori la stanno vedendo: clic per toglierla' : 'La mette sullo schermo dei giocatori e sui telefoni collegati'}">${viva ? '📺 La vedono i giocatori · togli' : '📺 Mostra ai giocatori'}</button>
        <button type="button" class="btn-piccolo" data-azione="inc-schermo" data-camp="${c.id}" title="Apre la finestra da mettere sulla TV o sul secondo monitor">🖥 Apri lo schermo</button>
        ${tasto('sn-zona', '▭ Porzione', a, 'Trascina un rettangolo sulla mappa: i giocatori vedono solo quello. Dentro il rettangolo, trascini per spostarlo', q.zona)}
        ${tasto('sn-intera', '⛶ Mappa intera', a, 'I giocatori vedono tutta la mappa', !s.zona)}
        ${nascoste ? tasto('sn-rivela', `👁 Rivela tutto (${nascoste})`, a, 'Mostra ai giocatori tutte le pedine nascoste dentro la porzione (gli appunti restano tuoi)') : ''}
        ${tasto('sn-combatti', incDi(c).fase ? '⚔ Porta nello scontro' : '⚔ Combattimento', a, 'Mette nel tracker i personaggi, i PNG e i mostri che sono dentro la porzione mostrata. La mappa resta questa')}</div>
      ${q.zona ? '<div class="muto">Trascina sulla mappa per disegnare la porzione che vedono i giocatori; dentro il rettangolo lo sposti. Ripremi «▭ Porzione» quando hai finito.</div>'
        : q.mano ? `<div class="sn-aiuto">Clicca sulla mappa dove mettere <b>${esc(q.mano.etichetta)}</b>${q.mano.restano > 1 ? ` (ancora ${q.mano.restano})` : ''}. <button type="button" class="btn-mini" data-azione="sn-lascia" ${a}>Lascia stare</button></div>` : ''}${tattica.comandi(c, s)}`;
  }
  function disegnaPalette(c, s, elenco) {
    const a = attr(c, s), q = st(s.id), sul = new Set(s.segni.map((g) => g.pg).filter(Boolean)), legati = new Set(s.segni.map((g) => g.cb).filter(Boolean));
    const pg = pgDi(c).filter((p) => !sul.has(p.id));
    const png = ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PNG' && !sul.has(p.id)).sort((x, y) => x.nome.localeCompare(y.nome, 'it'));
    const mostri = ctx.personaggiDi(c.id).filter((p) => p.tipo === 'Mostro').sort((x, y) => x.nome.localeCompare(y.nome, 'it'));
    const campo = incDi(c).combattenti.filter((cb) => !cb.pgId && !legati.has(cb.id));
    const gruppo = (et, l, f) => (l.length ? `<optgroup label="${et}">${l.map(f).join('')}</optgroup>` : '');
    const acceso = (tipo) => q.mano?.tipo === tipo;
    return `<div class="sn-riga">${pg.map((p) => tasto('sn-prendi', esc(p.nome), `${a} data-tipo="pg" data-pg="${p.id}"`, `Metti ${p.nome} sulla mappa`, q.mano?.pg === p.id)).join('')}
        ${pg.length > 1 ? tasto('sn-tutti-pg', '+ Tutti i PG', a, 'Li mette vicini al centro di quello che vedono i giocatori: poi li trascini') : ''}
        ${png.length || mostri.length || campo.length ? `<select data-sn-scegli ${a} aria-label="Altri da mettere sulla mappa"><option value="">+ ${[campo.length && 'dal tracker', png.length && 'PNG', mostri.length && 'mostri della campagna'].filter(Boolean).join(', ')}…</option>
          ${gruppo('Nel tracker', campo, (cb) => `<option value="cb:${cb.id}">${esc(cb.nome)}</option>`)}${gruppo('PNG', png, (p) => `<option value="png:${p.id}">${esc(p.nome)}</option>`)}${gruppo('Mostri della campagna', mostri, (p) => `<option value="scheda:${p.id}">${esc(p.nome)}</option>`)}</select>` : ''}
        <form class="sn-mostro-form" data-form="sn-mostro" autocomplete="off"><input type="hidden" name="camp" value="${c.id}"><input type="hidden" name="sn" value="${s.id}">
          <input name="nome" list="${elenco}" placeholder="Mostro (es. Goblin)" aria-label="Mostro da mettere" required><input name="qta" type="number" min="1" max="30" value="1" class="mini" aria-label="Quanti" title="Quanti"><button class="btn-piccolo">+ Mostro</button></form></div>
      <div class="sn-riga">${['trappola', 'magica', 'porta', 'appunto'].map((k) => `<button type="button" class="btn-piccolo sn-voce${acceso(k) ? ' acceso' : ''}" data-azione="sn-prendi" ${a} data-tipo="${k}" title="${k === 'appunto' ? 'Un promemoria sulla mappa: non lo vede mai nessun altro' : 'Nasce nascosta: la riveli quando la scoprono'}"><i class="sn-bollo sn-${k}">${TIPI[k][0]}</i>${TIPI[k][1]}</button>`).join('')}
        <select data-sn-oggetto ${a} aria-label="Oggetto da mettere"><option value="">+ Oggetto…</option>${OGGETTI.map(([ic, nome]) => `<option value="${ic}"${q.mano?.icona === ic ? ' selected' : ''}>${ic} ${nome}</option>`).join('')}</select>
        <small class="muto">Mostri e trappole nascono nascosti 🙈: li riveli quando vuoi.</small></div>`;
  }
  function disegnaScelta(c, s) {
    const g = s.segni.find((x) => x.id === st(s.id).segno);
    if (!g) return s.segni.length ? '<p class="muto">Tocca una pedina per rivelarla, darle un nome, ingrandirla o toglierla. La sposti trascinandola, o con le frecce (Maiusc: di più).</p>' : '';
    const k = chi(c, g), a = `${attr(c, s)} data-segno="${g.id}"`;
    const legato = k.cb && g.tipo !== 'pg';
    return `<div class="sn-scheda"><div class="sn-riga"><i class="sn-bollo sn-${TIPO_OK(g.tipo)}">${esc(['pg', 'png', 'mostro'].includes(g.tipo) ? sigla(k.nome) : k.icona)}</i>
        <input class="sn-campo-nome" maxlength="60" value="${esc(legato && g.tipo === 'mostro' ? k.nome : g.nome || '')}" placeholder="${esc(k.nomeVisto)}" aria-label="Nome" data-sn-campo="nome" ${a}${legato && g.tipo === 'mostro' ? ' disabled title="È nello scontro: il nome si cambia dal tracker"' : ''}>
        ${g.tipo === 'appunto' ? '<span class="muto">lo vedi solo tu</span>' : tasto('sn-vedi', k.visto ? '👁 La vedono' : '🙈 Nascosta', a, k.visto ? 'I giocatori la vedono: clic per nasconderla' : 'La vedi solo tu: clic per rivelarla', k.visto)}
        ${g.tipo === 'oggetto' ? `<select data-sn-campo="icona" ${a} aria-label="Che oggetto è">${OGGETTI.map(([ic, n]) => `<option value="${ic}"${g.icona === ic ? ' selected' : ''}>${ic} ${n}</option>`).join('')}</select>` : ''}
        <select data-sn-campo="taglia" ${a} aria-label="Grandezza">${TAGLIE.map(([v, n]) => `<option value="${v}"${fra(g.taglia, 0.5, 6, 1) === v ? ' selected' : ''}>${n}</option>`).join('')}</select>
        ${['mostro', 'png'].includes(g.tipo) && !k.cb ? tasto('sn-terra', '☠ A terra', a, 'Segnalo come sconfitto', !!g.terra) : ''}
        ${['mostro', 'png'].includes(g.tipo) ? tasto('sn-ignoto', k.ignoto ? '❓ Sconosciuto' : '❓ Identificato', a, k.ignoto ? 'I giocatori vedono «?», senza nome né immagine: clic quando lo identificano' : 'Clic per mostrarlo ai giocatori come «?», senza nome né immagine', k.ignoto) : ''}
        ${g.tipo === 'pg' || g.tipo === 'appunto' ? '' : tasto('sn-volto', '🖼', a, 'Immagine della pedina')}${g.img ? tasto('sn-volto-x', '× 🖼', a, 'Togli l’immagine della pedina') : ''}
        ${g.pg || k.cb ? '' : tasto('sn-doppia', '⧉', a, 'Un’altra uguale')}
        <button type="button" class="btn-x" data-azione="sn-via" ${a} title="Togli dalla mappa">×</button></div>
      <textarea class="sn-testo" rows="1" placeholder="Appunto solo per te (CD, danni, cosa contiene…)" aria-label="Appunto" data-sn-campo="testo" ${a}>${esc(g.testo || '')}</textarea></div>`;
  }
  // La stessa scena sta nella sua pagina e nel tracker
  function banco(c, s, elenco) {
    const q = st(s.id), a = attr(c, s);
    if (q.su || q.sx) setTimeout(() => { const v = box(s.id)?.querySelector('.sn-vista'); if (v) { v.scrollTop = q.su || 0; v.scrollLeft = q.sx || 0; } }, 0);
    return `<div class="sn" data-sn-box="${s.id}">
      <div class="sn-comandi">${disegnaComandi(c, s)}</div>
      <div class="sn-palette" data-sn-elenco="${elenco}">${disegnaPalette(c, s, elenco)}</div>
      <div class="sn-riga"><button type="button" class="btn-mini" data-azione="sn-zoom" data-passo="-25" ${a} title="Rimpicciolisci">−</button> <span data-sn-zoom>${q.zoom}%</span> <button type="button" class="btn-mini" data-azione="sn-zoom" data-passo="25" ${a} title="Ingrandisci">+</button>
        <label class="sn-cursore">Pedine <input type="range" min="1.5" max="15" step="0.5" value="${fra(s.grandezza, 1, 30, 5)}" data-sn-campo="grandezza" ${a} aria-label="Grandezza delle pedine"></label>
        <label class="pf-chk" title="Scrive il nome sotto ogni pedina anche sullo schermo dei giocatori"><input type="checkbox" data-sn-campo="nomi" ${a}${s.nomi ? ' checked' : ''}> nomi ai giocatori</label>
        <label class="pf-chk" title="Se la togli, quando inizia lo scontro i giocatori vedono le immagini di scena del tracker"><input type="checkbox" data-sn-campo="durante" ${a}${leggi(c).durante === false ? '' : ' checked'}> anche durante il combattimento</label></div>
      <div class="sn-vista" data-sn-vista="${s.id}"><div class="sn-foglio${q.zona || q.str ? ' sn-disegna' : ''}${q.mano ? ' sn-metti' : ''}" style="width:${q.zoom}%;aspect-ratio:${fra(s.rapporto, 0.1, 10, 1.5)};--sn-g:${fra(s.grandezza, 1, 30, 5)}" data-azione="sn-metti" ${a}><img class="sn-fondo" src="${s.img}" alt="Mappa della scena" draggable="false"><div class="sn-segni">${disegnaSegni(c, s)}</div></div></div>
      <div class="sn-scelta-box">${disegnaScelta(c, s)}</div></div>`;
  }
  const box = (id) => (typeof document === 'undefined' || !document.querySelectorAll ? null : [...document.querySelectorAll('[data-sn-box]')].find((x) => x.dataset.snBox === id));
  // Ridisegna solo ciò che cambia, senza ricaricare la mappa
  function aggiorna(c, s, solo = '') {
    const b = box(s.id);
    if (!b) { ctx.render(); return; }
    const q = st(s.id), f = b.querySelector('.sn-foglio');
    window.disegnaTenendo(b.querySelector('.sn-segni'), disegnaSegni(c, s));
    f.classList.toggle('sn-disegna', !!(q.zona || q.str));
    f.classList.toggle('sn-metti', !!q.mano);
    if (solo === 'segni') return;
    b.querySelector('.sn-comandi').innerHTML = disegnaComandi(c, s);
    const p = b.querySelector('.sn-palette');
    p.innerHTML = disegnaPalette(c, s, p.dataset.snElenco);
    b.querySelector('.sn-scelta-box').innerHTML = disegnaScelta(c, s);
  }
  const fatto = (c, s) => { ctx.salva(); aggiorna(c, s); };

  function preparate(c) {
    const usate = new Set(elencoDi(c).map((s) => s.img));
    return [...(incDi(c).mappe || []).filter((m) => immagineOk(m.img) && !usate.has(m.img)).map((m) => [`m:${m.id}`, `In campo: ${m.nome || 'mappa'}`]),
      ...(c.scontri || []).filter((s) => immagineOk(s.mappa) && !usate.has(s.mappa)).map((s) => [`s:${s.id}`, s.nome || 'Scontro senza nome'])];
  }
  function vista(c) {
    sincronizza(c);
    const l = elencoDi(c), s = apertaDi(c), a = attr(c, s), pronte = preparate(c);
    const nuova = `<button type="button" class="${l.length ? 'btn-piccolo' : 'primario'}" data-azione="sn-nuova" data-camp="${c.id}">+ Nuova scena da una mappa</button>
      ${pronte.length ? `<select data-sn-importa data-camp="${c.id}" aria-label="Scena da uno scontro preparato"><option value="">+ Dalla mappa di uno scontro…</option>${pronte.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join('')}</select>` : ''}`;
    if (!s) return `<section class="pannello sn-vuota"><h3>🎭 Scena</h3><p>Metti sullo schermo dei giocatori una mappa, o solo la stanza in cui si trovano, con le pedine di personaggi, mostri, oggetti e trappole.
        Decidi tu cosa vedono, prima, durante e dopo il combattimento.</p><div class="sn-riga">${nuova}</div></section>${fogli.vista(c)}`;
    return `<div class="sn-schede">${l.map((x) => `<button type="button" class="btn-piccolo${x.id === s.id ? ' acceso' : ''}" data-azione="sn-apri" ${attr(c, x)} aria-pressed="${x.id === s.id}">${vivaDi(c, x) ? '📺 ' : ''}${esc(x.nome || 'Senza nome')}</button>`).join('')}${nuova}</div>
      <section class="pannello sn-pagina"><div class="sn-riga"><label>Nome <input maxlength="80" value="${esc(s.nome || '')}" placeholder="Solo per te" data-sn-campo="scena-nome" ${a}></label>
          <label>Titolo per i giocatori <input maxlength="80" value="${esc(s.titolo || '')}" placeholder="Facoltativo" data-sn-campo="titolo" ${a}></label>
          ${tasto('sn-immagine', '🖼 Cambia mappa', a, 'Un’altra immagine, con le stesse pedine')}
          <button type="button" class="btn-cestino" data-azione="sn-elimina" ${a} title="Elimina la scena">🗑</button>
          ${tasto('sn-tracker', '⚔ Vai al tracker', a, 'Apre il combattimento e, se non c’è già, la finestra per i giocatori')}</div>
        ${immagineOk(s.img) ? banco(c, s, 'sn-bestiario') : '<p class="vuoto">Manca l’immagine della mappa.</p>'}</section>${fogli.vista(c)}
      <datalist id="sn-bestiario">${(t.sistemaDi(c) ? t.bestiario(t.sistemaDi(c)) : []).map((m) => `<option value="${esc(m[0])}">`).join('')}</datalist>`;
  }
  // Nel tracker: la scena mostrata (o l'ultima aperta), per muovere le pedine durante lo scontro
  function nelTracker(c) {
    sincronizza(c);
    const s = mostrataDi(c) || apertaDi(c);
    if (!s || !immagineOk(s.img)) return fogli.nelTracker(c);
    const viva = vivaDi(c, s), aperta = (leggi(c).mostrata === s.id) !== chiusi.has(c.id); // mostrata: aperta; no: chiusa. Il tasto inverte
    return `${fogli.nelTracker(c)}<div class="inc-musica sn-nel-tracker"><div class="pf-riga"><button class="btn-mini" data-azione="sn-piega" ${attr(c, s)} aria-expanded="${aperta}" title="${aperta ? 'Chiudi' : 'Apri'}">${aperta ? '▴' : '▾'}</button><b>🎭 Scena: ${esc(s.nome || 'senza nome')}</b>
        ${viva ? '<span class="muto">📺 la vedono i giocatori</span>' : tasto('sn-mostra', '📺 Mostra ai giocatori', attr(c, s), 'La mette sullo schermo dei giocatori')} <a class="btn-piccolo" href="#/campagna/${c.id}/scena">Tutte le scene</a></div>
      ${aperta ? banco(c, s, 'pf1-bestiario') : ''}</div>`;
  }

  // ---- Mettere le pedine ----
  function numerato(s, base) {
    const usati = s.segni.filter((g) => g.tipo === 'mostro').map((g) => String(g.nome || '').match(/^(.*?)(?:\s+(\d+))?$/)).filter((m) => m && norm(m[1]) === norm(base)).map((m) => Number(m[2]) || 1);
    return usati.length ? Math.max(...usati) + 1 : 0;
  }
  function metti(c, s, x, y) {
    const q = st(s.id), m = q.mano;
    if (!m) return null;
    const { etichetta, restano, base, ...dati } = m;
    const g = { id: uid(), nome: '', testo: '', taglia: 1, visto: ['pg', 'png', 'oggetto'].includes(m.tipo), ...dati, x: dentro(x), y: dentro(y) };
    if (base) { const k = numerato(s, base); g.nome = k ? `${base} ${k}` : restano > 1 ? `${base} 1` : base; }
    tattica.aggancia(s, g);
    s.segni.push(g);
    q.segno = g.id;
    if (restano > 1) m.restano--; else q.mano = null;
    return g;
  }
  function prendi(c, s, mano) { const q = st(s.id); tattica.lascia(s); q.mano = mano; q.zona = false; q.segno = ''; aggiorna(c, s); }
  // Mostro scritto a mano: se nella campagna c'è una scheda con quel nome, porta con sé la sua immagine e i suoi dati
  function manoMostro(c, scritto, qta) {
    const sch = t.schedeMostro(c, scritto)[0], m = sch ? null : t.mostroDi(scritto, t.sistemaDi(c));
    const base = sch?.nome || m?.[0] || scritto;
    return { tipo: 'mostro', mostro: sch ? sch.mostro || sch.nome : base, ...(sch ? { scheda: sch.id } : {}), base, etichetta: base, restano: fra(qta, 1, 30, 1) };
  }
  async function misura(img) { try { const i = await carica(img); return i.naturalWidth / i.naturalHeight || 1.5; } catch { return 1.5; } }
  const nuovaScena = (dati) => ({ id: uid(), nome: '', titolo: '', img: '', rapporto: 1.5, zona: null, grandezza: 4, nomi: false, segni: [], ...dati });
  function togli(c) { if (leggi(c).mostrata) c.tavolo.mostrata = ''; if (leggi(c).foglio) c.tavolo.foglio = ''; }

  // ---- Dalla scena al tracker: chi è dentro la porzione diventa un combattente, legato alla sua pedina ----
  function porta(c, s) {
    const inc = t.incontroDi(c), z = zonaDi(s), nuovi = [], gruppi = {};
    for (const g of s.segni) {
      if (!['pg', 'png', 'mostro'].includes(g.tipo) || combattenteDi(c, g) || g.terra) continue;
      if (!nella(z, g)) continue;
      if (g.pg) {
        const p = ctx.personaggio(g.pg);
        if (!p) continue;
        nuovi.push(Object.assign(t.combattentePersonaggio(p), g.tipo === 'png' && !g.visto ? { nascosto: true } : {}, g.tipo === 'png' && g.ignoto ? { ignoto: true } : {}));
        continue;
      }
      const sch = g.scheda ? ctx.personaggio(g.scheda) : null, base = sch?.nome || g.mostro || g.nome || 'Mostro';
      const [cb] = t.creaMostri(c, { nome: sch ? sch.mostro || sch.nome : base, scheda: sch?.id || '', comeNome: sch?.nome || '', qta: 1, gia: [...inc.combattenti, ...nuovi] });
      if (g.nome && ![...inc.combattenti, ...nuovi].some((x) => !x.pgId && norm(x.nome) === norm(g.nome))) cb.nome = g.nome;
      if (g.img) cb.immagine = g.img;
      if (!g.visto) cb.nascosto = true;
      if (g.ignoto) cb.ignoto = true;
      g.cb = cb.id;
      nuovi.push(cb);
      (gruppi[norm(base)] = gruppi[norm(base)] || []).push(cb);
    }
    // Mostri uguali: una sola iniziativa, come quando si aggiungono dal tracker
    for (const l of Object.values(gruppi)) if (l.length > 1) { const k = uid(); for (const cb of l) Object.assign(cb, { gruppo: k, inizGruppo: true }); }
    if (!nuovi.length) return 0;
    if (!inc.fase && !inc.nome && s.nome) inc.nome = s.nome;
    inc.combattenti.push(...nuovi);
    if (inc.fase) t.annota(inc, `Entrano nello scontro: ${nuovi.map((cb) => (cb.pgId ? ctx.personaggio(cb.pgId)?.nome : cb.nome)).join(', ')}`);
    t.ordina(inc);
    return nuovi.length;
  }

  const errore = (e) => ctx.toast(esc(e.message), 'errore');
  // La finestra dei giocatori, da portare sull'altro monitor: si apre da sola se non c'è già
  const finestra = (c) => { Promise.resolve(ctx.schermoSeManca?.(c.id)).catch((e) => ctx.toast(`Schermo non aperto: ${esc(e.message)}`, 'errore')); };
  const azioni = {
    async 'sn-nuova'(el) {
      const c = ctx.campagna(el.dataset.camp);
      try {
        const img = c && await ctx.scegliImmagine(2400);
        if (!img) return;
        const s = nuovaScena({ nome: `Scena ${elencoDi(c).length + 1}`, img, rapporto: await misura(img) });
        tavolo(c).elenco.push(s);
        c.tavolo.aperta = s.id;
        ctx.salva(); ctx.render();
      } catch (e) { errore(e); }
    },
    async 'sn-immagine'(el) {
      const { s } = daEl(el);
      try {
        const img = s && await ctx.scegliImmagine(2400);
        if (!img) return;
        s.img = img; s.rapporto = await misura(img);
        ctx.salva(); ctx.render();
      } catch (e) { errore(e); }
    },
    'sn-elimina'(el) {
      const { c, s } = daEl(el);
      if (!s || !confirm(`Eliminare la scena «${s.nome || 'senza nome'}» con le sue pedine (${s.segni.length})? Resta nel cestino per 30 giorni.`)) return;
      c.tavolo.elenco = c.tavolo.elenco.filter((x) => x !== s);
      if (c.tavolo.mostrata === s.id) c.tavolo.mostrata = '';
      c.tavolo.aperta = c.tavolo.elenco[0]?.id || '';
      stati.delete(s.id);
      ctx.salva(); ctx.render();
    },
    'sn-apri'(el) { const { c, s } = daEl(el); if (s) { c.tavolo.aperta = s.id; ctx.salva(); ctx.render(); } },
    'sn-piega'(el) { const id = el.dataset.camp; if (chiusi.has(id)) chiusi.delete(id); else chiusi.add(id); ctx.render(); },
    'sn-mostra'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const viva = vivaDi(c, s);
      c.tavolo.foglio = '';
      c.tavolo.mostrata = viva ? '' : s.id;
      c.tavolo.aperta = s.id;
      chiusi.delete(c.id);
      ctx.salva(); ctx.render();
      if (!viva) finestra(c);
      if (!viva) ctx.toast(`📺 I giocatori vedono ${s.zona ? 'la porzione scelta' : 'tutta la mappa'}${incDi(c).fase && c.tavolo.durante === false ? ', ma solo a scontro finito: «anche durante il combattimento» è spento' : ''}`);
    },
    'sn-zona'(el) { const { c, s } = daEl(el); if (!s) return; const q = st(s.id); tattica.lascia(s); q.zona = !q.zona; q.mano = null; aggiorna(c, s); },
    'sn-intera'(el) { const { c, s } = daEl(el); if (!s) return; s.zona = null; st(s.id).zona = false; fatto(c, s); },
    'sn-rivela'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const z = zonaDi(s);
      for (const g of s.segni) {
        if (g.tipo === 'appunto' || !nella(z, g)) continue;
        g.visto = true;
        const cb = combattenteDi(c, g);
        if (cb) cb.nascosto = false;
      }
      ctx.salva(); ctx.render();
    },
    'sn-combatti'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      let quanti = 0;
      try { quanti = porta(c, s); } catch (e) { errore(e); return; }
      ctx.salva();
      if (typeof location !== 'undefined' && !String(location.hash).endsWith('/combattimento')) location.hash = `#/campagna/${c.id}/combattimento`; else ctx.render();
      finestra(c);
      ctx.toast(quanti ? `⚔ ${quanti} ${quanti === 1 ? 'pedina è' : 'pedine sono'} nel tracker: tira l’iniziativa quando vuoi` : 'Nessuna pedina nuova da portare nel tracker');
    },
    'sn-tracker'(el) { const { c } = daEl(el); if (!c) return; finestra(c); location.hash = `#/campagna/${c.id}/combattimento`; },
    'sn-prendi'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const { tipo, pg } = el.dataset, m = st(s.id).mano;
      if (m && m.tipo === tipo && (m.pg || '') === (pg || '')) { prendi(c, s, null); return; } // ripremuto: si lascia
      prendi(c, s, { tipo, ...(pg ? { pg } : {}), etichetta: pg ? ctx.personaggio(pg)?.nome || '' : TIPI[tipo][1], restano: 1 });
    },
    'sn-lascia'(el) { const { c, s } = daEl(el); if (s) prendi(c, s, null); },
    'sn-tutti-pg'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const sul = new Set(s.segni.map((g) => g.pg)), l = pgDi(c).filter((p) => !sul.has(p.id));
      const z = zonaDi(s), passo = (fra(s.grandezza, 1, 30, 5) / 100) * 1.25, r = fra(s.rapporto, 0.1, 10, 1.5), col = Math.ceil(Math.sqrt(l.length)), righe = Math.ceil(l.length / col);
      l.forEach((p, i) => s.segni.push(tattica.aggancia(s, { id: uid(), tipo: 'pg', pg: p.id, nome: '', testo: '', taglia: 1, visto: true,
        x: dentro(z.x + z.w / 2 + ((i % col) - (col - 1) / 2) * passo), y: dentro(z.y + z.h / 2 + (Math.floor(i / col) - (righe - 1) / 2) * passo * r) })));
      st(s.id).mano = null;
      fatto(c, s);
    },
    'sn-metti'(el, e) {
      const { c, s } = daEl(el);
      if (!s || spostato) return;
      const q = st(s.id);
      if (q.zona || q.str) return;
      if (!q.mano) { if (q.segno) { q.segno = ''; aggiorna(c, s); } return; }
      const r = el.getBoundingClientRect();
      metti(c, s, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      ultima = s.id;
      fatto(c, s);
    },
    'sn-segno'(el) { const { c, s, g } = segnoDi(el); if (!g || spostato) return; st(s.id).segno = g.id; ultima = s.id; aggiorna(c, s); },
    'sn-vedi'(el) {
      const { c, s, g } = segnoDi(el);
      if (!g) return;
      const cb = combattenteDi(c, g), visto = !chi(c, g).visto;
      g.visto = visto;
      if (cb && (g.tipo !== 'pg' || visto)) cb.nascosto = !visto; // un PG tolto dalla mappa resta nel tabellone
      ctx.salva();
      if (cb) ctx.render(); else aggiorna(c, s);
    },
    'sn-ignoto'(el) {
      const { c, s, g } = segnoDi(el);
      if (!g) return;
      const cb = combattenteDi(c, g);
      g.ignoto = !chi(c, g).ignoto;
      if (cb) cb.ignoto = g.ignoto;
      ctx.salva();
      if (cb) ctx.render(); else aggiorna(c, s);
    },
    'sn-terra'(el) { const { c, s, g } = segnoDi(el); if (g) { g.terra = !g.terra; fatto(c, s); } },
    async 'sn-volto'(el) {
      const { c, s, g } = segnoDi(el);
      try { const img = g && await ctx.scegliImmagine(200); if (img) { g.img = img; const cb = combattenteDi(c, g); if (cb && !cb.pgId) cb.immagine = img; fatto(c, s); } } catch (e) { errore(e); }
    },
    'sn-volto-x'(el) { const { c, s, g } = segnoDi(el); if (!g) return; const cb = combattenteDi(c, g); if (cb && cb.immagine === g.img) delete cb.immagine; delete g.img; fatto(c, s); },
    'sn-doppia'(el) {
      const { c, s, g } = segnoDi(el);
      if (!g) return;
      const k = { ...g, id: uid(), x: dentro(g.x + fra(s.grandezza, 1, 30, 5) / 100), terra: false };
      delete k.cb; // il legame con uno scontro finito resta all'originale
      if (g.tipo === 'mostro' && g.nome) { const base = g.nome.replace(/\s+\d+$/, ''); k.nome = `${base} ${numerato(s, base) || 2}`; }
      s.segni.push(k);
      st(s.id).segno = k.id;
      fatto(c, s);
    },
    'sn-via'(el) { const { c, s, g } = segnoDi(el); if (!g) return; s.segni = s.segni.filter((x) => x !== g); st(s.id).segno = ''; fatto(c, s); },
    'sn-zoom'(el) {
      const { s } = daEl(el), b = s && box(s.id);
      if (!b) return;
      const q = st(s.id), prima = q.zoom, v = b.querySelector('.sn-vista');
      q.zoom = Math.min(500, Math.max(25, prima + Number(el.dataset.passo)));
      const f = q.zoom / prima; // il centro di quello che si guarda resta al centro
      const su = (v.scrollTop + v.clientHeight / 2) * f - v.clientHeight / 2, sx = (v.scrollLeft + v.clientWidth / 2) * f - v.clientWidth / 2;
      b.querySelector('.sn-foglio').style.width = `${q.zoom}%`;
      b.querySelector('[data-sn-zoom]').textContent = `${q.zoom}%`;
      v.scrollTop = su; v.scrollLeft = sx;
    },
  };
  const moduli = {
    'sn-mostro'(f) {
      const c = ctx.campagna(f.get('camp')), s = c && scenaDi(c, f.get('sn')), nome = String(f.get('nome') || '').trim();
      if (s && nome) prendi(c, s, manoMostro(c, nome, f.get('qta')));
    },
  };

  async function importa(c, valore) {
    const [k, id] = [valore.slice(0, 1), valore.slice(2)];
    const da = k === 'm' ? (incDi(c).mappe || []).find((x) => x.id === id) : (c.scontri || []).find((x) => x.id === id);
    const img = immagineOk(k === 'm' ? da?.img : da?.mappa);
    if (!img) return;
    const segni = (da.segni || []).map((g) => {
      const base = { id: uid(), x: dentro(g.x), y: dentro(g.y), taglia: 1, visto: false, nome: g.nome || '', testo: g.testo || '' };
      if (g.tipo) return Object.hasOwn(TIPI, g.tipo) ? { ...base, tipo: g.tipo, ...(g.tipo === 'oggetto' ? { icona: '💎' } : {}) } : null;
      const cb = k === 'm' ? incDi(c).combattenti.find((x) => x.id === g.chi) : null;
      const pg = ctx.personaggio(cb ? cb.pgId : g.chi);
      if (pg) return { ...base, nome: '', tipo: pg.tipo === 'PG' ? 'pg' : 'png', pg: pg.id, visto: cb ? !cb.nascosto : pg.tipo === 'PG' };
      if (cb) return { ...base, tipo: 'mostro', nome: cb.nome, mostro: cb.mostro || cb.nome, cb: cb.id, ...(cb.schedaMostro ? { scheda: cb.schedaMostro } : {}) };
      const riga = (da.mostri || []).find((m) => m.id === g.chi);
      return riga ? { ...base, tipo: 'mostro', base: riga.nome, mostro: riga.nome, ...(riga.scheda ? { scheda: riga.scheda } : {}) } : null;
    }).filter(Boolean);
    const s = nuovaScena({ nome: da.nome || '', img, rapporto: await misura(img) });
    for (const { base, ...g } of segni) { if (base && !g.nome) { const n = numerato(s, base); g.nome = n ? `${base} ${n}` : segni.filter((x) => x.base === base).length > 1 ? `${base} 1` : base; } s.segni.push(g); }
    tavolo(c).elenco.push(s);
    c.tavolo.aperta = s.id;
    ctx.salva(); ctx.render();
  }

  // Campi: restituiscono true se l'evento riguardava la scena
  function input(el) {
    if (fogli.input(el) || tattica.input(el)) return true;
    const k = el.dataset.snCampo;
    if (!k) return el.dataset.snScegli !== undefined || el.dataset.snOggetto !== undefined || el.dataset.snImporta !== undefined;
    const { c, s, g } = segnoDi(el);
    if (!s) return true;
    if (k === 'scena-nome') s.nome = el.value;
    else if (k === 'titolo') s.titolo = el.value;
    else if (k === 'grandezza') { s.grandezza = fra(el.value, 1, 30, 5); box(s.id)?.querySelector('.sn-foglio').style.setProperty('--sn-g', s.grandezza); }
    else if (k === 'nomi') s.nomi = !!el.checked;
    else if (k === 'durante') c.tavolo.durante = !!el.checked;
    else if (!g) return true;
    else if (k === 'taglia') g.taglia = fra(el.value, 0.5, 6, 1);
    else if (['nome', 'testo', 'icona'].includes(k)) g[k] = el.value;
    ctx.salva();
    if (g && box(s.id)) aggiorna(c, s, 'segni');
    return true;
  }
  function change(el) {
    if (fogli.change(el) || tattica.input(el, true)) return true;
    if (el.dataset.snImporta !== undefined) { const c = ctx.campagna(el.dataset.camp); if (c && el.value) importa(c, el.value).catch(errore); return true; }
    if (el.dataset.snOggetto !== undefined || el.dataset.snScegli !== undefined) {
      const { c, s } = daEl(el), v = String(el.value || '');
      if (!s || !v) return true;
      if (el.dataset.snOggetto !== undefined) { prendi(c, s, { tipo: 'oggetto', icona: v, etichetta: (OGGETTI.find(([ic]) => ic === v) || [])[1] || 'Oggetto', restano: 1 }); return true; }
      const tipo = v.slice(0, v.indexOf(':')), id = v.slice(v.indexOf(':') + 1);
      const cb = tipo === 'cb' ? incDi(c).combattenti.find((x) => x.id === id) : null, p = cb ? null : ctx.personaggio(id);
      if (cb) prendi(c, s, { tipo: 'mostro', nome: cb.nome, mostro: cb.mostro || cb.nome, cb: cb.id, ...(cb.schedaMostro ? { scheda: cb.schedaMostro } : {}), visto: !cb.nascosto, etichetta: cb.nome, restano: 1 });
      else if (p && tipo === 'png') prendi(c, s, { tipo: 'png', pg: p.id, etichetta: p.nome, restano: 1 });
      else if (p) prendi(c, s, { tipo: 'mostro', mostro: p.mostro || p.nome, scheda: p.id, base: p.nome, etichetta: p.nome, restano: 1 });
      return true;
    }
    return !!el.dataset.snCampo;
  }

  // ---- Trascinamento di pedine e porzione (mouse e dito), frecce, Esc ----
  let spostato = false; // il clic che segue un trascinamento non conta
  let ultima = ''; // scena dell'ultima pedina toccata: le frecce la spostano
  function segui(el, e, muovi, fine) {
    const mv = (ev) => { if (ev.pointerId === e.pointerId) muovi(ev); };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      fine();
      if (spostato) setTimeout(() => { spostato = false; }, 80);
    };
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* puntatore già finito */ }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  // Porzione dal trascinamento: dentro quella che c'è la sposta, altrove ne disegna una nuova
  function zonaTrascinata(era, da, a) {
    if (era && da.x > era.x && da.x < era.x + era.w && da.y > era.y && da.y < era.y + era.h) return { ...era, x: fra(era.x + a.x - da.x, 0, 1 - era.w, 0), y: fra(era.y + a.y - da.y, 0, 1 - era.h, 0) };
    const z = { x: Math.min(da.x, a.x), y: Math.min(da.y, a.y), w: Math.abs(a.x - da.x), h: Math.abs(a.y - da.y) };
    return z.w < 0.03 || z.h < 0.03 ? era : z;
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('pointerdown', (e) => {
      const f = e.target.closest?.('.sn-foglio');
      if (!f || e.button !== 0) return;
      spostato = false;
      const { c, s } = daEl(f);
      if (!s) return;
      const r = f.getBoundingClientRect(), q = st(s.id);
      const punto = (ev) => ({ x: dentro((ev.clientX - r.left) / r.width), y: dentro((ev.clientY - r.top) / r.height) });
      const lontano = (ev) => spostato || Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) >= 5;
      if (q.zona) {
        const era = s.zona ? zonaDi(s) : null, da = punto(e);
        let nuova = era;
        e.preventDefault();
        segui(f, e, (ev) => {
          if (!lontano(ev)) return;
          spostato = true;
          nuova = zonaTrascinata(era, da, punto(ev));
          const z = nuova || TUTTA, el = f.querySelector('.sn-zona');
          if (el) Object.assign(el.style, { left: `${z.x * 100}%`, top: `${z.y * 100}%`, width: `${z.w * 100}%`, height: `${z.h * 100}%` });
        }, () => { if (spostato) { s.zona = nuova; fatto(c, s); } });
        return;
      }
      if (tattica.giu(f, e, c, s, punto, lontano)) return;
      const el = e.target.closest('.sn-pedina'), g = el && s.segni.find((x) => x.id === el.dataset.segno);
      if (!g) return;
      const da = { x: g.x, y: g.y };
      segui(el, e, (ev) => {
        if (!lontano(ev)) return;
        spostato = true;
        g.x = dentro(da.x + (ev.clientX - e.clientX) / r.width); g.y = dentro(da.y + (ev.clientY - e.clientY) / r.height);
        el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`;
        tattica.muove(f, c, s, da, g);
      }, () => { if (!spostato) return; tattica.aggancia(s, g); ctx.salva(); if (q.sagoma) { aggiorna(c, s); return; } el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`; el.classList.toggle('sn-velata', g.tipo !== 'pg' && tattica.coperto(s, g.x, g.y)); f.querySelector('.sn-misura')?.remove(); });
    });
    document.addEventListener('keydown', (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.ctrlKey || e.altKey || e.metaKey) return;
      const b = document.querySelector('[data-sn-box]');
      if (!b) return;
      const f = b.querySelector('.sn-foglio'), { c, s } = daEl(f);
      if (!s) return;
      const q = st(s.id);
      if (e.key === 'Escape' && (q.mano || q.zona || q.str)) { q.zona = false; prendi(c, s, null); return; }
      const passo = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      const g = passo && ultima === s.id && s.segni.find((x) => x.id === q.segno);
      if (!g) return;
      e.preventDefault();
      const k = s.griglia?.on && s.griglia.aggancia !== false ? tattica.cella(s) : null; // con la griglia: una casella alla volta
      g.x = dentro(g.x + passo[0] * (k ? k.w : (e.shiftKey ? 10 : 1) / Math.max(1, f.offsetWidth))); g.y = dentro(g.y + passo[1] * (k ? k.h : (e.shiftKey ? 10 : 1) / Math.max(1, f.offsetHeight)));
      const el = f.querySelector(`.sn-pedina[data-segno="${g.id}"]`);
      if (el) { el.style.left = `${g.x * 100}%`; el.style.top = `${g.y * 100}%`; }
      ctx.salva();
    });
    document.addEventListener('scroll', (e) => { const k = e.target.dataset?.snVista; if (k) { const q = st(k); q.su = e.target.scrollTop; q.sx = e.target.scrollLeft; } }, true);
  }

  const tattica = window.creaTattica(ctx, { fra, st, attr, tasto, fatto, aggiorna, daEl, chi, segui, cb: combattenteDi, sistemaDi: t.sistemaDi, spostato: () => spostato, mosso: () => { spostato = true; },
    area(c, ids, cura) { t.areaDaMappa(c.id, ids, cura); if (typeof location !== 'undefined' && !String(location.hash).endsWith('/combattimento')) location.hash = `#/campagna/${c.id}/combattimento`; } });
  Object.assign(azioni, tattica.azioni);
  const fogli = window.creaFogli(ctx, { immagineOk, zonaDi, zonaTrascinata, tasto, tavolo, leggi, finestra });
  Object.assign(azioni, fogli.azioni);
  Object.assign(moduli, fogli.moduli);
  return { fogli, tattica, azioni, moduli, vista, nelTracker, perSchermo, perTelefoni, disegnaSchermo, togli, input, change, sincronizza, metti, porta, prendi, importa, zonaTrascinata, sigla };
};
