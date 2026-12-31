'use strict';
// Pulsanti di Audio Forge nel tracker: musica, ambiente ed effetti dalle categorie del programma, che deve essere aperto sullo stesso PC.
// Le richieste passano dal processo principale (audio-forge.js); da tablet e browser si comanda quello del PC con un codice (src/forge-remoto.js).
// Per campagna si salva solo c.forge = { aperto, uso: { uuid: 'effetto' | 'no' | 'normale' } } (senza scelta: i suoni brevi sono effetti); negli scontri preparati forgeMusica e forgeAmbiente = 'uuid|nome'.
window.Forge = (() => {
  const SITO = 'https://slashpaf.com/audioforge/';
  const SEZ = { music: 'Music', ambiance: 'Ambiance' };
  let ctx = null, giro = null, sceglie = false, occupato = false;
  let vivo = { ok: null, stato: null, catalogo: null, errore: '' }; // ok: null = non ancora chiesto
  const mem = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* vale per ora */ } } };
  const SUONI = { Music: ['musicPlaying', 'musicVolume'], Ambiance: ['ambiancePlaying', 'ambianceVolume'] };

  // ---- Audio Forge di questo PC ----
  // Mentre suona il cambio turno musica e ambiente sono abbassati: i volumi veri stanno in basso.vol
  let basso = null;
  const diQui = () => window.gdr?.forge || null;
  const qui = {
    async leggi(p, conCatalogo) {
      const r = await diQui().leggi(p, conCatalogo);
      if (r.ok && r.stato && basso) for (const [z, v] of Object.entries(basso.vol)) r.stato[SUONI[z][1]] = v;
      return r;
    },
    async comando(p, c) {
      if (c?.command === 'setVolume' && basso && c.section in basso.vol) { basso.vol[c.section] = c.value; return { ok: true }; } // ci torna fra un attimo
      return diQui().comando(p, c);
    },
  };
  async function abbassa(durata = 900) {
    if (!diQui() || vivo.ok !== true) return;
    if (basso) { if (basso.pronto) { clearTimeout(basso.timer); basso.timer = setTimeout(rialza, durata); } return; }
    const b = { vol: {}, pronto: false, timer: 0 };
    basso = b;
    const r = await diQui().leggi(porta(), false).catch(() => ({ ok: false }));
    const accesi = r.ok ? Object.entries(SUONI).filter(([, [va, v]]) => r.stato?.[va] && Number(r.stato[v]) > 0) : [];
    if (!accesi.length) { basso = null; return; }
    for (const [z, [, v]] of accesi) b.vol[z] = Number(r.stato[v]);
    await Promise.all(Object.entries(b.vol).map(([z, v]) => diQui().comando(porta(), { command: 'setVolume', section: z, value: v * 0.25 }).catch(() => {})));
    b.pronto = true;
    b.timer = setTimeout(rialza, durata);
  }
  async function rialza() {
    const vol = basso?.vol || {};
    basso = null;
    for (const [section, value] of Object.entries(vol)) {
      const c = { command: 'setVolume', section, value }, prova = () => diQui().comando(porta(), c).catch(() => ({ ok: false }));
      if (!(await prova()).ok) setTimeout(prova, 1500); // il volume non deve restare basso
    }
  }

  // ---- Da un altro dispositivo ----
  const FR = () => window.ForgeRemoto, DV = () => window.DalVivo;
  let remoto = null, servizio = null, mostraCodice = false;
  const online = () => !!(FR() && DV()?.configurato());
  function collegato() {
    const codice = FR()?.normCodice(mem.get('forge-codice'));
    if (!codice || !online()) return null;
    if (!remoto) remoto = FR().collega({ DV: DV(), codice, alCambio: () => aggiorna(false) });
    return remoto;
  }
  const ponte = () => (diQui() ? qui : collegato());
  // Sul PC: se il collegamento è acceso resta acceso a ogni avvio
  function avviaServizio() {
    const codice = FR()?.normCodice(mem.get('forge-remoto'));
    if (servizio || !codice || !diQui() || !online()) return;
    ctx.identita?.();
    const mio = servizio = FR().servi({ DV: DV(), codice, leggi: (k) => qui.leggi(porta(), k), esegui: async (c) => { const r = await qui.comando(porta(), c); aggiorna(false); return r; },
      alNegato: () => {
        if (servizio !== mio) return;
        servizio = null;
        // La stanza è di un'altra identità (dati cambiati): serve un codice nuovo
        mem.set('forge-remoto', FR().nuovoCodice());
        ctx.toast('📱 Audio Forge dal tablet: il codice è cambiato, riscrivilo sull\'altro dispositivo', 'errore');
        ridisegna(true);
        setTimeout(avviaServizio, 10000);
      } });
  }
  const porta = () => { try { return Number(localStorage.getItem('forge-porta')) || 8329; } catch { return 8329; } };
  const inizia = (c) => { ctx = c; };
  const forgeDi = (c) => (c.forge = c.forge || {});
  // Categorie di suoni brevi che Audio Forge mette tra gli ambienti (nomi di base, in italiano e in inglese): di base sono effetti
  const BREVI = /^(bestia|campana|lama|porta|esplosione|coltello|respiro del mostro|schizzo|fantasma|incantesimo\b.*|beast|bell|blade|door|explosion|knife|monster breath|splash|ghost|.*\bspell)$/i;
  // Uso di una categoria in questa campagna: '' = musica o ambiente, 'effetto', 'no' = non mostrare
  const usoDi = (c, x) => { const u = c.forge?.uso?.[x.uuid]; return u === 'normale' ? '' : u || (x.sez === 'ambiance' && BREVI.test(x.nome.trim()) ? 'effetto' : ''); };

  const attive = () => {
    const ll = vivo.catalogo?.libraries || [], ids = vivo.stato?.activeLibraryUuids || [vivo.catalogo?.activeLibraryUuid || vivo.stato?.libraryUuid];
    const l = ll.filter((x) => ids.includes(x.uuid));
    return l.length ? l : ll.slice(0, 1);
  };
  // Categorie delle librerie attive: [{ uuid, nome, sez: 'music' | 'ambiance', vuota }]
  const categorie = () => attive().flatMap((l) => Object.keys(SEZ).flatMap((sez) => (l[sez] || []).map((x) => ({ uuid: String(x.uuid), nome: String(x.name || '?'), sez, vuota: x.trackCount === 0 }))));
  const suona = (x) => {
    const s = vivo.stato || {};
    return x.sez === 'music' ? !!s.musicPlaying && (s.musicCategories || []).some((y) => y.uuid === x.uuid) : !!s.ambiancePlaying && (s.ambianceCategories || []).some((y) => y.uuid === x.uuid);
  };

  async function aggiorna(conCatalogo = true) {
    const p = ponte();
    if (!p || occupato) return vivo.ok;
    occupato = true;
    try {
      const r = await p.leggi(porta(), conCatalogo || !vivo.catalogo);
      vivo = r.ok ? { ok: true, stato: r.stato || {}, catalogo: r.catalogo || vivo.catalogo, errore: '' } : { ...vivo, ok: false, errore: r.assente ? '' : r.errore || '' };
    } catch (e) { vivo = { ...vivo, ok: false, errore: e.message }; } finally { occupato = false; }
    ridisegna();
    return vivo.ok;
  }
  // Solo il riquadro, e non mentre ci si sta lavorando dentro (cursore del volume, menu)
  function ridisegna(forza = false) {
    const box = document.getElementById('box-forge');
    const c = box && ctx.campagna(box.dataset.camp);
    if (!c || (!forza && box.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName))) return;
    const nuovo = sezione(c);
    if (box._html === nuovo) return;
    const fuoco = box.contains(document.activeElement) ? document.activeElement.dataset : null, chi = fuoco && { a: fuoco.azione, k: fuoco.cat };
    box.outerHTML = nuovo;
    const n = document.getElementById('box-forge');
    n._html = nuovo;
    if (chi?.a) [...n.querySelectorAll(`[data-azione="${chi.a}"]`)].find((x) => x.dataset.cat === chi.k)?.focus({ preventScroll: true });
  }
  let giri = 0;
  function segui() {
    if (giro) return;
    aggiorna();
    giro = setInterval(() => {
      const box = document.getElementById('box-forge');
      if (!box || box.dataset.aperto !== '1') { clearInterval(giro); giro = null; return; }
      if (document.hidden) return;
      // Se il programma è chiuso si riprova con calma; l'elenco delle categorie cambia di rado
      giri++;
      if (vivo.ok || giri % 3 === 0) aggiorna(giri % 10 === 0);
    }, 3000);
  }

  function sezione(c) {
    const lontano = !diQui();
    if (lontano && !online()) return '';
    const { esc } = ctx, f = c.forge || {}, a = `data-camp="${c.id}"`;
    if (f.aperto) setTimeout(segui, 0);
    const testa = `<button class="btn-mini" data-azione="forge-apri" ${a} aria-expanded="${!!f.aperto}" title="${f.aperto ? 'Chiudi la casella (i suoni continuano)' : 'Apri i pulsanti di Audio Forge'}">${f.aperto ? '▴' : '▾'}</button><b>🔥 Audio Forge</b>`;
    const box = (dentro) => `<div class="inc-musica forge" id="box-forge" data-camp="${c.id}" data-aperto="${f.aperto ? 1 : 0}">${dentro}</div>`;
    if (!f.aperto) return box(`<div class="pf-riga">${testa} <span class="muto">musiche, ambienti ed effetti dal programma Audio Forge${lontano ? ' aperto sul PC' : ''}</span></div>`);
    if (!ponte()) return box(`<div class="pf-riga">${testa} <span class="muto">comanda da qui quello aperto sul PC</span></div>
      <div class="pf-riga"><label class="pf-mini">Codice <input type="text" class="forge-codice" id="forge-codice" placeholder="FRG-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false"></label> <button class="btn-piccolo" data-azione="forge-collega" ${a}>🔗 Collega</button></div>
      <p class="muto pf-mini">Il codice è sul PC, nell'app Cronache del Master: Combattimento → 🔥 Audio Forge → 📱 Tablet. Basta scriverlo una volta. I suoni escono dal PC.</p>`);
    const stacca = `<button class="btn-piccolo" data-azione="forge-scollega" ${a} title="Dimentica il codice su questo dispositivo">✂ Scollega</button>`;
    const codice = mem.get('forge-remoto');
    const tablet = lontano ? stacca : online() ? `<button class="btn-piccolo${mostraCodice ? ' acceso' : ''}" data-azione="forge-tablet" ${a} aria-expanded="${mostraCodice}" title="Comanda Audio Forge da un tablet, un telefono o un altro computer">📱 Tablet${codice ? ' ✓' : ''}</button>` : '';
    const rigaTablet = lontano || !mostraCodice ? '' : codice ? `<div class="pf-riga forge-tablet"><span>Codice: <b class="forge-codice-vero">${esc(codice)}</b></span> <button class="btn-mini" data-azione="forge-copia" ${a}>📋 Copia</button> <button class="btn-piccolo" data-azione="forge-tablet-spegni" ${a}>Spegni</button>
      <span class="muto pf-mini">Sul tablet: Combattimento → 🔥 Audio Forge, e scrivi questo codice una volta. Questo PC deve restare con l'app aperta.</span></div>`
      : `<div class="pf-riga forge-tablet"><button class="btn-piccolo" data-azione="forge-tablet-accendi" ${a}>Accendi il collegamento</button> <span class="muto pf-mini">Passa da Internet: online vanno solo i nomi delle categorie e cosa sta suonando, mai i file audio.</span></div>`;
    if (vivo.ok === null) return box(`<div class="pf-riga">${testa} <span class="muto">collegamento…</span></div>`);
    if (!vivo.ok && lontano) return box(`<div class="pf-riga">${testa} <span class="muto">${vivo.errore ? esc(vivo.errore) : 'Audio Forge non è aperto sul PC'}</span> <button class="btn-piccolo" data-azione="forge-riprova" ${a}>↻ Riprova</button> ${stacca}</div>`);
    if (!vivo.ok) return box(`<div class="pf-riga">${testa} <span class="muto">non collegato</span> <button class="btn-piccolo" data-azione="forge-riprova" ${a}>↻ Riprova</button> ${tablet}</div>${rigaTablet}
      <p class="muto pf-mini">${vivo.errore ? `Audio Forge: ${esc(vivo.errore)}. ` : ''}Apri Audio Forge su questo PC e controlla che in Settings → External Control → Local API sia attivo. <a href="${SITO}" target="_blank" rel="noopener">Sito del programma</a></p>
      <div class="pf-riga"><label class="pf-mini">Porta <input type="number" class="mini forge-porta" min="1" max="65535" value="${porta()}" data-forge-porta="1"></label></div>`);
    const s = vivo.stato, tutte = categorie(), ll = vivo.catalogo?.libraries || [];
    const volume = (sez, v) => `<label title="Volume">🔉 <input type="range" min="0" max="1" step="0.05" value="${esc(Number(v ?? 0.5).toFixed(2))}" data-forge-volume="${sez}" aria-label="Volume"></label>`;
    const tasto = (x, effetto) => `<button class="btn-piccolo forge-tasto${!effetto && suona(x) ? ' acceso' : ''}" data-azione="forge-${effetto ? 'effetto' : 'suona'}" ${a} data-cat="${esc(x.uuid)}" ${x.vuota ? 'disabled' : ''} title="${x.vuota ? 'Categoria senza file' : effetto ? 'Fai partire questo suono una volta' : suona(x) ? 'Ferma' : 'Fai partire'}">${effetto ? '💥 ' : suona(x) ? '🔊 ' : ''}${esc(x.nome)}</button>`;
    const riga = (icona, titolo, sez, voci, effetto, comandi, v) => `<div class="forge-riga"><div class="forge-nome">${icona} ${titolo}</div><div class="forge-voci">${voci.map((x) => tasto(x, effetto)).join('') || `<span class="muto pf-mini">${effetto ? 'Con ⚙ scegli quali categorie usare come effetti.' : 'Nessuna categoria.'}</span>`}</div><div class="forge-comandi">${comandi}${volume(sez, v)}</div></div>`;
    const norm = (sez) => tutte.filter((x) => x.sez === sez && !usoDi(c, x));
    const cmd = (azione, sez, segno, titolo) => `<button class="btn-mini" data-azione="${azione}" ${a} data-sezione="${sez}" title="${titolo}">${segno}</button>`;
    const pausa = (sez, va) => cmd('forge-pausa', sez, va ? '⏸' : '▶', va ? 'Pausa' : 'Riprendi') + cmd('forge-stop', sez, '⏹', 'Ferma');
    return box(`<div class="pf-riga">${testa}
        ${ll.length > 1 ? `<label class="pf-mini">Libreria <select data-forge-libreria="1">${ll.map((l) => `<option value="${esc(l.uuid)}" ${attive()[0]?.uuid === l.uuid ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>` : ''}
        <button class="btn-piccolo" data-azione="forge-tutto-stop" ${a} title="Ferma musica, ambiente ed effetti">⏹ Ferma tutto</button>
        <button class="btn-piccolo${sceglie ? ' acceso' : ''}" data-azione="forge-scegli" ${a} title="Quali categorie mostrare e quali usare come effetti">⚙ ${sceglie ? 'Fatto' : 'Pulsanti'}</button> ${tablet}</div>${rigaTablet}
      ${sceglie ? `<div class="forge-scelta">${tutte.map((x) => `<label><span>${x.sez === 'music' ? '🎵' : '🌧'} ${esc(x.nome)}</span><select data-forge-uso="${esc(x.uuid)}">${[['normale', x.sez === 'music' ? 'Musica' : 'Ambiente'], ['effetto', 'Effetto (una volta)'], ['no', 'Non mostrare']].map(([k, t]) => `<option value="${k}" ${(usoDi(c, x) || 'normale') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('') || '<p class="muto">Audio Forge non ha ancora categorie.</p>'}</div>`
      : `${riga('🎵', 'Musica', 'Music', norm('music'), false, cmd('forge-succ', 'Music', '⏭', 'Brano successivo') + pausa('Music', s.musicPlaying), s.musicVolume)}
      ${riga('🌧', 'Ambiente', 'Ambiance', norm('ambiance'), false, pausa('Ambiance', s.ambiancePlaying), s.ambianceVolume)}
      ${riga('💥', 'Effetti', 'Echoes', tutte.filter((x) => usoDi(c, x) === 'effetto'), true, cmd('forge-stop', 'Echoes', '⏹', 'Ferma gli effetti'), s.echoesVolume ?? 1)}`}`);
  }

  async function manda(comando) {
    const p = ponte();
    if (!p) return false;
    const r = await p.comando(porta(), comando).catch((e) => ({ ok: false, errore: e.message }));
    if (!r.ok) ctx.toast(r.assente ? `🔥 Audio Forge non è aperto su${diQui() ? ' questo' : 'l'} PC` : `🔥 Audio Forge: ${ctx.esc(r.errore || 'comando non riuscito')}`, 'errore');
    return r.ok;
  }
  const poi = async (comando) => { await manda(comando); await new Promise((r) => setTimeout(r, 250)); return aggiorna(false); };
  const cat = (el) => categorie().find((x) => x.uuid === el.dataset.cat);
  const azioni = {
    'forge-apri'(el) { const c = ctx.campagna(el.dataset.camp); if (!c) return; const f = forgeDi(c); f.aperto = !f.aperto; if (!f.aperto) sceglie = false; ctx.salva(); ridisegna(true); if (f.aperto) segui(); },
    'forge-riprova'() { if (remoto) { remoto.stacca(); remoto = null; } vivo.ok = null; ridisegna(true); aggiorna(); },
    'forge-collega'() {
      const codice = FR().normCodice(document.getElementById('forge-codice')?.value);
      if (!codice) { ctx.toast('📱 Codice non valido: sono 12 lettere e numeri dopo FRG', 'errore'); return null; }
      mem.set('forge-codice', codice);
      vivo = { ok: null, stato: null, catalogo: null, errore: '' };
      ridisegna(true);
      return aggiorna();
    },
    'forge-scollega'() { remoto?.stacca(); remoto = null; mem.set('forge-codice', ''); vivo = { ok: null, stato: null, catalogo: null, errore: '' }; ridisegna(true); },
    'forge-tablet'() { mostraCodice = !mostraCodice; ridisegna(true); },
    'forge-tablet-accendi'() { mem.set('forge-remoto', FR().nuovoCodice()); avviaServizio(); ridisegna(true); },
    'forge-tablet-spegni'() { servizio?.ferma(); servizio = null; mem.set('forge-remoto', ''); ridisegna(true); },
    async 'forge-copia'() { try { await navigator.clipboard.writeText(mem.get('forge-remoto')); ctx.toast('📋 Codice copiato'); } catch { ctx.toast('Copia non riuscita: selezionalo e copialo a mano', 'errore'); } },
    'forge-scegli'() { sceglie = !sceglie; ridisegna(true); },
    // La musica già accesa si ferma; per l'ambiente «play» su una categoria accesa la spegne già da sé
    'forge-suona'(el) { const x = cat(el); if (!x) return null; return poi(x.sez === 'music' && suona(x) ? { command: 'stop', section: 'Music' } : { command: 'play', section: SEZ[x.sez], categoryUuid: x.uuid }); },
    'forge-effetto'(el) { const x = cat(el); return x && manda({ command: 'playEcho', section: SEZ[x.sez], categoryUuid: x.uuid }); },
    'forge-pausa'(el) { const z = el.dataset.sezione; return poi({ command: vivo.stato?.[z === 'Music' ? 'musicPlaying' : 'ambiancePlaying'] ? 'pause' : 'play', section: z }); },
    'forge-stop'(el) { return poi({ command: 'stop', section: el.dataset.sezione }); },
    'forge-succ'() { const x = categorie().find((y) => y.sez === 'music' && suona(y)); return x ? poi({ command: 'nextTrack', section: 'Music', categoryUuid: x.uuid }) : ctx.toast('🔥 Prima fai partire una musica'); },
    async 'forge-tutto-stop'() { for (const z of ['Music', 'Ambiance', 'Echoes']) if (!await manda({ command: 'stop', section: z })) break; await new Promise((r) => setTimeout(r, 250)); return aggiorna(false); },
  };
  let attesaVol = 0;
  // Campi del riquadro; true se l'evento era suo
  function input(el, cambiato = false) {
    const d = el.dataset;
    if (d.forgeVolume) { clearTimeout(attesaVol); attesaVol = setTimeout(() => manda({ command: 'setVolume', section: d.forgeVolume, value: Number(el.value) }), cambiato ? 0 : 150); if (cambiato) el.blur(); return true; }
    if (d.forgePorta) { if (cambiato) { try { localStorage.setItem('forge-porta', String(Number(el.value) || 8329)); } catch { /* vale per ora */ } el.blur(); azioni['forge-riprova'](); } return true; }
    if (d.forgeLibreria) { if (cambiato) { el.blur(); poi({ command: 'setActiveLibrary', libraryUuid: el.value }).then(() => aggiorna()); } return true; }
    if (d.forgeUso) {
      const c = cambiato && ctx.campagna(el.closest('#box-forge')?.dataset.camp);
      if (c) { const f = forgeDi(c); f.uso = { ...f.uso, [d.forgeUso]: el.value }; ctx.salva(); }
      return true;
    }
    return false;
  }

  // ---- Scontri preparati ----
  const spezza = (v) => { const i = String(v || '').indexOf('|'); return i < 0 ? null : { uuid: v.slice(0, i), nome: v.slice(i + 1) }; };
  // Voci del menu; quella già scelta resta anche se Audio Forge è chiuso
  function scelte(c, sez, attuale) {
    const v = categorie().filter((x) => x.sez === sez && !usoDi(c, x)).map((x) => [`${x.uuid}|${x.nome}`, x.nome]), s = spezza(attuale);
    if (s && !v.some(([k]) => k === attuale)) v.push([attuale, s.nome]);
    return v;
  }
  function campiScontro(c, s, campo) {
    if (!ponte()) return '';
    if (vivo.ok === null) aggiorna().then((ok) => ok && ctx.render());
    const m = (sez, nome, chiave) => { const v = scelte(c, sez, s[chiave]); return v.length ? `<label>🔥 ${nome} <select ${campo(chiave)}>${[['', '— nessuna —'], ...v].map(([k, t]) => `<option value="${ctx.esc(k)}" ${k === (s[chiave] || '') ? 'selected' : ''}>${ctx.esc(t)}</option>`).join('')}</select></label>` : ''; };
    return m('music', 'Musica di Audio Forge', 'forgeMusica') + m('ambiance', 'Ambiente', 'forgeAmbiente');
  }
  async function avvia(s) {
    if (!ponte() || (!s.forgeMusica && !s.forgeAmbiente)) return;
    await aggiorna();
    if (!vivo.ok) { ctx.toast('🔥 Audio Forge non è aperto: la musica dello scontro non è partita', 'errore'); return; }
    for (const [sez, v] of [['music', s.forgeMusica], ['ambiance', s.forgeAmbiente]]) {
      const w = spezza(v);
      if (!w) continue;
      // Su un altro PC la stessa categoria può avere un codice diverso: vale il nome
      const x = categorie().find((y) => y.sez === sez && y.uuid === w.uuid) || categorie().find((y) => y.sez === sez && y.nome === w.nome);
      if (!x) ctx.toast(`🔥 In Audio Forge non c'è la categoria «${ctx.esc(w.nome)}»`, 'errore');
      else if (!suona(x)) await manda({ command: 'play', section: SEZ[sez], categoryUuid: x.uuid });
    }
    setTimeout(() => aggiorna(false), 300);
  }
  return { inizia, sezione, azioni, input, campiScontro, avvia, aggiorna, abbassa, avviaServizio };
})();
