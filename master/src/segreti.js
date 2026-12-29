'use strict';
// Messaggi e immagini segrete tra il master e un solo giocatore, nella sessione dal vivo.
// Stanno in sessioni/<codice>/perGiocatore/<uid>/segreti/<id> = { da: 'master' | 'pg', nome, testo, img, t, letto, ritirato }.
// Scrive sempre il master: le risposte e i «letto» del giocatore arrivano come eventi e le mette lui al loro posto.
// Sul dispositivo del giocatore i messaggi restano anche a sessione chiusa (CHIAVE), per rileggere una lettera o un indizio.
(function () {
  const CHIAVE = 'segreti-dal-master';
  const MAX_TESTO = 2000, MAX_RISPOSTA = 480, MAX_IMG = 1500000, MAX_MESSAGGI = 40, MAX_IMMAGINI = 1500000;
  const RE_IMG = /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;
  const testoDi = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);
  const immagineDi = (v) => (typeof v === 'string' && v.length <= MAX_IMG && RE_IMG.test(v) ? v : '');

  // Dal database: elenco in ordine di arrivo, solo testi e immagini validi
  function leggi(copia) {
    return Object.entries(copia && typeof copia === 'object' ? copia : {}).filter(([, x]) => x && typeof x === 'object').map(([id, x]) => ({
      id, da: x.da === 'pg' ? 'pg' : 'master', nome: testoDi(x.nome, 120), testo: testoDi(x.testo, MAX_TESTO), img: immagineDi(x.img),
      t: Number.isFinite(Number(x.t)) ? Number(x.t) : 0, letto: x.letto === true, ritirato: x.ritirato === true,
    })).filter((x) => x.ritirato || x.testo || x.img).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  }
  // Quelli già sul dispositivo più quelli arrivati: i ritirati spariscono, chi era già letto resta letto
  function unisci(miei, arrivati, codice) {
    const out = new Map((miei || []).map((x) => [`${x.codice}/${x.id}`, x]));
    for (const x of arrivati) {
      const k = `${codice}/${x.id}`;
      if (x.ritirato) { out.delete(k); continue; }
      const prima = out.get(k);
      out.set(k, { codice, id: x.id, da: x.da, testo: x.testo, img: x.img, t: x.t, letto: x.da === 'pg' || x.letto || !!prima?.letto });
    }
    return [...out.values()].sort((a, b) => a.t - b.t);
  }
  // Ciò che si conserva: gli ultimi messaggi, e le immagini più recenti finché ci stanno (la memoria del browser è poca)
  function riponi(lista) {
    let spazio = MAX_IMMAGINI;
    return lista.slice(-MAX_MESSAGGI).reverse().map((x) => {
      if (!x.img) return x;
      spazio -= x.img.length;
      return spazio >= 0 ? x : { ...x, img: '', imgPersa: true };
    }).reverse();
  }

  // ctx: { esc, toast, render, DV, giocatore: () => ({ codice }) | null, master: () => ({ codice, campagnaId, giocatori }), scegliImmagine, vai }
  function crea(ctx) {
    const { esc, toast, DV } = ctx;
    const ora = (t) => (t ? new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '');
    const giorno = (t) => (t && new Date(t).toDateString() !== new Date().toDateString() ? `${new Date(t).toLocaleDateString('it-IT')} ` : '');
    const corpo = (x) => `${x.img ? `<img class="sg-img" src="${x.img}" alt="Immagine segreta">` : ''}${x.imgPersa ? '<div class="muto">🖼 l\'immagine non è più su questo dispositivo</div>' : ''}${x.testo ? `<div class="sg-testo">${esc(x.testo)}</div>` : ''}`;
    const rimetti = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

    // ================= Giocatore =================
    let miei = [];
    try { const l = JSON.parse(localStorage.getItem(CHIAVE) || '[]'); if (Array.isArray(l)) miei = l; } catch { /* niente */ }
    let aperti = false; // elenco aperto sulla scheda
    let scoperto = false; // messaggio in primo piano: prima coperto, per chi ha il telefono sul tavolo
    let mostrati = []; // id nel riquadro in primo piano
    const confermati = new Set();
    const ricorda = () => {
      for (const l of [riponi(miei), riponi(miei).map((x) => (x.img ? { ...x, img: '', imgPersa: true } : x))]) {
        try { localStorage.setItem(CHIAVE, JSON.stringify(l)); return; } catch { /* memoria piena: senza immagini */ }
      }
    };
    const evento = async (dati) => { const g = ctx.giocatore(); const uid = await DV.mioUid(); return DV.aggiungi(`sessioni/${g.codice}/eventi`, { uid, t: DV.ORA, ...dati }); };
    const conferma = (x) => {
      if (confermati.has(x.id) || ctx.giocatore()?.codice !== x.codice) return;
      confermati.add(x.id);
      evento({ testo: '🤫 ha letto il messaggio segreto', letto: x.id }).catch(() => confermati.delete(x.id));
    };
    function arrivati(copia) {
      const codice = ctx.giocatore()?.codice;
      if (!codice || !copia) return; // ramo vuoto = sessione chiusa: ciò che è arrivato resta
      const lista = leggi(copia);
      const prima = JSON.stringify(miei);
      miei = unisci(miei, lista, codice);
      for (const x of lista) if (x.da === 'master' && !x.ritirato && !x.letto && miei.find((y) => y.id === x.id && y.codice === codice)?.letto) conferma({ ...x, codice }); // conferma persa per strada
      if (JSON.stringify(miei) === prima) return;
      ricorda();
      const nuovi = miei.filter((x) => !x.letto).map((x) => x.id);
      if (nuovi.some((id) => !mostrati.includes(id))) { scoperto = false; try { navigator.vibrate?.([80, 60, 80]); } catch { /* niente */ } }
      mostrati = nuovi;
      velo();
      aggiornaGiocatore();
    }
    function velo() {
      let el = document.getElementById('sg-velo');
      const l = miei.filter((x) => mostrati.includes(x.id));
      if (!l.length) { el?.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'sg-velo'; document.body.appendChild(el); }
      el.innerHTML = `<div class="sg-carta"><h3>🤫 Solo per te</h3>${scoperto
        ? `<div class="sg-scorri">${l.map((x) => `<div class="sg-mess">${corpo(x)}</div>`).join('')}</div><div class="pf-piede"><button class="primario" data-azione="sg-letto">Ho letto</button><button data-azione="sg-letto" data-rispondi="1">Rispondi</button></div>`
        : `<p>Il master ti ha mandato ${l.length > 1 ? `${l.length} messaggi segreti` : 'un messaggio segreto'}. Controlla che nessuno guardi.</p><div class="pf-piede"><button class="primario" data-azione="sg-scopri">👁 Leggi</button></div>`}</div>`;
    }
    const listaGiocatore = () => miei.slice().reverse().map((x) => `<div class="sg-mess ${x.da}"><small class="muto">${x.da === 'pg' ? 'tu' : 'il master'} · ${giorno(x.t)}${ora(x.t)}</small>${corpo(x)}</div>`).join('') || '<p class="muto">Ancora nessun messaggio.</p>';
    function boxGiocatore() {
      const collegato = !!ctx.giocatore()?.codice;
      if (!collegato && !miei.length) return '';
      return `<div class="sg-box"><button class="btn-piccolo" data-azione="sg-apri" aria-expanded="${aperti}">🤫 Messaggi segreti <b id="sg-quanti">${miei.length || ''}</b> ${aperti ? '▴' : '▾'}</button>
        ${aperti ? `${collegato ? `<form class="riga-form sg-scrivi" data-form="sg-rispondi" autocomplete="off"><input name="testo" maxlength="${MAX_RISPOSTA}" placeholder="Scrivi al master: gli altri non lo vedono" required><button>Manda</button></form>` : ''}
          <div id="sg-lista" class="sg-lista">${listaGiocatore()}</div>${miei.length ? '<button class="btn-piccolo pericolo" data-azione="sg-svuota">Cancella da questo dispositivo</button>' : ''}` : ''}</div>`;
    }
    function aggiornaGiocatore() { rimetti('sg-lista', listaGiocatore()); rimetti('sg-quanti', String(miei.length || '')); }

    // ================= Master =================
    const bozza = { aperta: false, a: new Set(), testo: '', img: '', visto: 0, invio: false };
    let tutti = []; // [{ uid, ...messaggio }]
    const nomeDi = (uid, x) => ctx.master().giocatori[uid]?.nome || x?.nome || '?';
    function dalDatabase(copia) {
      const nuova = Object.entries(copia?.perGiocatore || {}).flatMap(([uid, g]) => leggi(g?.segreti).filter((x) => !x.ritirato).map((x) => ({ uid, ...x }))).sort((a, b) => a.t - b.t);
      const cambiati = JSON.stringify(nuova) !== JSON.stringify(tutti);
      tutti = nuova;
      if (cambiati) aggiornaMaster();
    }
    // Evento di un giocatore che riguarda i segreti: lo si mette al suo posto e si toglie dagli eventi. false = non è cosa nostra
    function daEvento(k, ev, copia) {
      const codice = ctx.master().codice;
      const base = `sessioni/${codice}/perGiocatore/${ev.uid}/segreti`;
      const via = () => DV.cancella(`sessioni/${codice}/eventi/${k}`);
      if (typeof ev.letto === 'string') {
        const suoi = copia?.perGiocatore?.[ev.uid]?.segreti || {};
        const c = Object.prototype.hasOwnProperty.call(suoi, ev.letto) && !suoi[ev.letto].ritirato;
        (c ? DV.scrivi(`${base}/${ev.letto}/letto`, true) : Promise.resolve()).then(via).catch(() => {});
        return true;
      }
      if (ev.segreto !== true) return false;
      const testo = testoDi(ev.testo, MAX_RISPOSTA);
      const nome = nomeDi(ev.uid, copia?.pg?.[ev.uid]);
      DV.scrivi(`${base}/${k}`, { da: 'pg', nome: testoDi(nome, 120), testo, t: Number(ev.t) || DV.ORA }).then(via).catch(() => {});
      toast(`🤫 <b>${esc(nome)}</b> in segreto: ${esc(testo)}`);
      return true;
    }
    const listaMaster = () => tutti.slice().reverse().map((x) => `<div class="sg-mess ${x.da}"><small class="muto">${x.da === 'pg' ? `<b>${esc(nomeDi(x.uid, x))}</b> a te` : `a <b>${esc(nomeDi(x.uid, x))}</b>`} · ${ora(x.t)}${x.da === 'master' ? (x.letto ? ' · ✓ letto' : ' · non ancora letto') : ''}</small>
        ${x.da === 'pg' ? `<button class="btn-mini" data-azione="sg-scrivi" data-uid="${esc(x.uid)}" title="Rispondi">↩</button>` : ''}<button class="btn-x" data-azione="sg-ritira" data-uid="${esc(x.uid)}" data-sg-id="${esc(x.id)}" title="${x.da === 'master' ? 'Ritira: sparisce anche al giocatore' : 'Togli'}">×</button>${corpo(x)}</div>`).join('');
    const daVedere = () => tutti.filter((x) => x.da === 'pg' && x.t > bozza.visto).length;
    const titolo = () => `🤫 Messaggi segreti${!bozza.aperta && daVedere() ? ` <b class="sg-nuovi">${daVedere()}</b>` : ''} ${bozza.aperta ? '▴' : '▾'}`;
    function boxMaster() {
      const gg = Object.entries(ctx.master().giocatori);
      if (!gg.length && !tutti.length) return '';
      if (bozza.aperta) bozza.visto = Math.max(bozza.visto, ...tutti.map((x) => x.t));
      return `<div class="sg-box"><button class="btn-piccolo" id="sg-titolo" data-azione="sg-apri" aria-expanded="${bozza.aperta}">${titolo()}</button>
        ${!bozza.aperta ? '' : `<form class="sg-compone" data-form="sg-manda" autocomplete="off">
          <div class="pf-riga"><span class="muto">A</span>${gg.map(([uid, g]) => `<label class="pf-chk"><input type="checkbox" data-azione="sg-a" data-uid="${esc(uid)}" ${bozza.a.has(uid) ? 'checked' : ''}> ${esc(g.nome)}</label>`).join('') || '<span class="muto">nessuno collegato</span>'}</div>
          <textarea name="testo" rows="3" maxlength="${MAX_TESTO}" data-sg-testo placeholder="Cosa vede, cosa sente, cosa ricorda solo lui…">${esc(bozza.testo)}</textarea>
          <div class="pf-riga">${bozza.img ? `<img class="sg-miniatura" src="${bozza.img}" alt="">` : ''}<button type="button" class="btn-piccolo" data-azione="sg-immagine">🖼 ${bozza.img ? 'Cambia immagine' : 'Aggiungi un\'immagine'}</button>${bozza.img ? '<button type="button" class="btn-piccolo" data-azione="sg-immagine-x">× immagine</button>' : ''}
            <button class="primario" ${bozza.invio ? 'disabled' : ''}>🤫 Manda in segreto</button></div></form>
          <div id="sg-lista" class="sg-lista">${listaMaster()}</div>`}</div>`;
    }
    function aggiornaMaster() {
      if (bozza.aperta) bozza.visto = Math.max(bozza.visto, ...tutti.map((x) => x.t));
      rimetti('sg-lista', listaMaster());
      rimetti('sg-titolo', titolo());
      const box = document.getElementById('sg-master');
      if (box && !box.innerHTML) box.innerHTML = boxMaster();
    }
    function apriPer(uid) { bozza.aperta = true; bozza.a = new Set([uid]); }

    const azioni = {
      'sg-apri'() { if (ctx.giocatore()) aperti = !aperti; else { bozza.aperta = !bozza.aperta; const g = Object.keys(ctx.master().giocatori); if (bozza.aperta && g.length === 1) bozza.a = new Set(g); } ctx.render(); },
      // Giocatore
      'sg-scopri'() { scoperto = true; velo(); },
      'sg-letto'(el) {
        for (const x of miei) if (mostrati.includes(x.id) && !x.letto) { x.letto = true; conferma(x); }
        mostrati = []; scoperto = false;
        ricorda(); velo();
        if (!el.dataset.rispondi) return;
        aperti = true;
        ctx.vai();
        setTimeout(() => document.querySelector('form[data-form="sg-rispondi"] input')?.focus(), 250);
      },
      'sg-svuota'() { if (!confirm('Cancellare da questo dispositivo tutti i messaggi segreti?')) return; miei = []; aperti = false; ricorda(); ctx.render(); },
      // Master
      'sg-a'(el) { const u = el.dataset.uid; if (bozza.a.has(u)) bozza.a.delete(u); else bozza.a.add(u); ctx.render(); },
      'sg-scrivi'(el) { apriPer(el.dataset.uid); ctx.vai(); setTimeout(() => document.querySelector('[data-sg-testo]')?.focus(), 250); },
      async 'sg-immagine'() { try { const url = await ctx.scegliImmagine(1280); if (!url) return; if (!immagineDi(url)) throw new Error('Immagine troppo pesante'); bozza.img = url; ctx.render(); } catch (e) { toast(esc(e.message), 'errore'); } },
      'sg-immagine-x'() { bozza.img = ''; ctx.render(); },
      'sg-ritira'(el) {
        const x = tutti.find((y) => y.uid === el.dataset.uid && y.id === el.dataset.sgId);
        if (!x || (x.da === 'master' && !confirm('Ritirare il messaggio? Sparisce anche dal dispositivo del giocatore.'))) return;
        // Resta un segnaposto vuoto: il giocatore, anche se si ricollega dopo, sa che va tolto
        DV.scrivi(`sessioni/${ctx.master().codice}/perGiocatore/${x.uid}/segreti/${x.id}`, { da: x.da, ritirato: true, t: x.t }).catch((e) => toast(`Non ritirato: ${esc(e.message)}`, 'errore'));
      },
    };
    const moduli = {
      async 'sg-rispondi'(f, form) {
        const testo = testoDi(f.get('testo'), MAX_RISPOSTA);
        if (!testo) return;
        if (!ctx.giocatore()?.codice) { toast('La scheda non è collegata alla campagna: il messaggio non è partito', 'errore'); return; }
        try { await evento({ testo, segreto: true }); form?.reset(); toast('🤫 Mandato al master'); } catch (e) { toast(`Non mandato: ${esc(e.message)}`, 'errore'); }
      },
      async 'sg-manda'(f) {
        const m = ctx.master();
        const a = [...bozza.a].filter((u) => m.giocatori[u]);
        const testo = testoDi(f.get('testo'), MAX_TESTO), img = bozza.img;
        if (bozza.invio) return;
        if (!a.length) { toast('Scegli a chi mandarlo', 'errore'); return; }
        if (!testo && !img) { toast('Scrivi qualcosa o aggiungi un\'immagine', 'errore'); return; }
        bozza.invio = true;
        bozza.testo = testo;
        ctx.render();
        const andati = [], errori = [];
        for (const uid of a) {
          try { await DV.aggiungi(`sessioni/${m.codice}/perGiocatore/${uid}/segreti`, { da: 'master', nome: testoDi(m.giocatori[uid]?.nome, 120), testo, ...(img ? { img } : {}), t: DV.ORA }); andati.push(uid); } catch (e) { errori.push(e.message); }
        }
        bozza.invio = false;
        // Chi non l'ha ricevuto resta scelto, con il testo ancora scritto, per riprovare
        if (errori.length) { for (const u of andati) bozza.a.delete(u); toast(`Non mandato a ${errori.length}: ${esc(errori[0])}`, 'errore'); } else { bozza.testo = ''; bozza.img = ''; toast(`🤫 Mandato a <b>${esc(a.map((u) => nomeDi(u)).join(', '))}</b>`); }
        ctx.render();
      },
    };
    return {
      azioni, moduli, arrivati, boxGiocatore, dalDatabase, daEvento, boxMaster,
      input(el) { if (el.dataset.sgTesto === undefined) return false; bozza.testo = el.value; return true; },
      // Sessione chiusa o cambiata: la conversazione del master finisce lì
      chiusa() { tutti = []; Object.assign(bozza, { aperta: false, a: new Set(), testo: '', img: '', visto: 0, invio: false }); },
    };
  }
  window.Segreti = { crea, leggi, unisci, riponi };
})();
