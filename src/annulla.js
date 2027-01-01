'use strict';
// «Annulla» del tracker di combattimento. Prima di ogni azione si copia lo scontro (e le schede di chi vi partecipa); dopo, si
// tengono solo le differenze all'indietro. Annullando si rimettono a posto quelle e nient'altro: ciò che è cambiato nel
// frattempo (un giocatore collegato dal vivo, un nome scritto a mano) resta.
(function () {
  const oggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const uguali = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  // Copia profonda (i testi lunghi, come le immagini, non vengono duplicati in memoria)
  const clona = (x) => (Array.isArray(x) ? x.map(clona) : oggetto(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clona(v)])) : x);
  const conId = (l) => l.every((x) => oggetto(x) && x.id !== undefined) && new Set(l.map((x) => x.id)).size === l.length;

  // Operazioni che riportano «dopo» a «prima». Percorso: chiavi, oppure { id } per un elemento di un elenco.
  // salta(percorso, chiave, valore di dopo) = true per le parti che non si annullano
  function inversa(prima, dopo, salta = () => false, p = [], out = []) {
    if (prima === dopo) return out;
    if (oggetto(prima) && oggetto(dopo)) {
      for (const k of new Set([...Object.keys(prima), ...Object.keys(dopo)])) {
        if (salta(p, k, dopo[k])) continue;
        if (dopo[k] === undefined && prima[k] !== undefined) out.push({ fa: 'metti', p, k, v: prima[k] });
        else if (prima[k] === undefined && dopo[k] !== undefined) out.push({ fa: 'togli', p, k, era: clona(dopo[k]) });
        else inversa(prima[k], dopo[k], salta, [...p, k], out);
      }
      return out;
    }
    if (Array.isArray(prima) && Array.isArray(dopo)) {
      if (conId(prima) && conId(dopo)) {
        const a = new Map(prima.map((x) => [x.id, x])), b = new Map(dopo.map((x) => [x.id, x]));
        for (const x of dopo) if (!a.has(x.id)) out.push({ fa: 'estrai', p, id: x.id });
        prima.forEach((x, i) => {
          if (b.has(x.id)) inversa(x, b.get(x.id), salta, [...p, { id: x.id }], out);
          else out.push({ fa: 'inserisci', p, v: x, dopoId: i ? prima[i - 1].id : null });
        });
        if (!uguali(prima.filter((x) => b.has(x.id)).map((x) => x.id), dopo.filter((x) => a.has(x.id)).map((x) => x.id))) out.push({ fa: 'ordine', p, ids: prima.map((x) => x.id) });
        return out;
      }
      // Elenchi senza id a cui si è solo aggiunto in fondo (il registro dello scontro)
      if (dopo.length > prima.length && prima.every((x, i) => uguali(x, dopo[i]))) { out.push({ fa: 'accorcia', p, voci: clona(dopo.slice(prima.length)) }); return out; }
    }
    if (!uguali(prima, dopo)) out.push({ fa: 'valore', p, a: clona(prima), da: clona(dopo) });
    return out;
  }

  const ORDINE = ['estrai', 'inserisci', 'metti', 'togli', 'valore', 'accorcia', 'ordine'];
  function trova(radice, p) {
    let x = radice;
    for (const k of p) { if (x == null) return undefined; x = oggetto(k) ? (Array.isArray(x) ? x.find((y) => y?.id === k.id) : undefined) : x[k]; }
    return x;
  }
  // Applica le operazioni ai dati di adesso; restituisce quante non si sono potute fare perché quel punto è cambiato dopo
  function applica(radice, ops) {
    let saltate = 0;
    for (const o of [...ops].sort((a, b) => ORDINE.indexOf(a.fa) - ORDINE.indexOf(b.fa))) {
      if (o.fa === 'valore') {
        const padre = trova(radice, o.p.slice(0, -1)), k = o.p[o.p.length - 1];
        if (!padre || oggetto(k)) { saltate++; continue; }
        if (uguali(padre[k], o.da)) padre[k] = clona(o.a);
        else if ([padre[k], o.da, o.a].every((x) => typeof x === 'number')) padre[k] += o.a - o.da; // es. PF cambiati ancora nel frattempo
        else saltate++;
        continue;
      }
      const x = trova(radice, o.p);
      if (!x) { saltate++; continue; }
      if (o.fa === 'metti') { if (x[o.k] === undefined) x[o.k] = clona(o.v); else if (!uguali(x[o.k], o.v)) saltate++; }
      else if (o.fa === 'togli') { if (uguali(x[o.k], o.era)) delete x[o.k]; else if (x[o.k] !== undefined) saltate++; }
      else if (!Array.isArray(x)) saltate++;
      else if (o.fa === 'estrai') { const i = x.findIndex((y) => y?.id === o.id); if (i >= 0) x.splice(i, 1); }
      else if (o.fa === 'inserisci') { if (!x.some((y) => y?.id === o.v.id)) x.splice(o.dopoId === null ? 0 : x.findIndex((y) => y?.id === o.dopoId) + 1 || x.length, 0, clona(o.v)); }
      else if (o.fa === 'ordine') { const pos = (y) => { const i = o.ids.indexOf(y?.id); return i < 0 ? o.ids.length : i; }; x.sort((a, b) => pos(a) - pos(b)); }
      else if (o.fa === 'accorcia') {
        for (const v of [...o.voci].reverse()) { const t = JSON.stringify(v); for (let i = x.length - 1; i >= 0; i--) if (JSON.stringify(x[i]) === t) { x.splice(i, 1); break; } }
      }
    }
    return saltate;
  }

  // ---- Storia delle azioni di ogni scontro (solo in memoria: si perde chiudendo il programma) ----
  const MASSIMO = 30;
  const NOMI = { 'inc-turno': 'turno successivo', 'inc-termina': 'fine dello scontro', 'fs-chiudi': 'fine dello scontro', 'inc-avvia': 'inizio dello scontro', 'inc-rimuovi': 'combattente tolto', 'inc-iniziativa': 'iniziative tirate',
    'inc-azione': 'azione segnata', 'inc-ado': 'attacco di opportunità', 'inc-cond-x': 'condizione tolta', 'inc-effetto-x': 'effetto terminato', 'inc-effetto-numeri': 'numeri o bersagli di un effetto', 'inc-pg': 'personaggio aggiunto', 'inc-mostro': 'mostro aggiunto',
    'inc-compagni': 'compagni aggiunti', 'inc-vivo-danno': 'danni o cure di un giocatore', 'inc-vivo-tutti': 'danni o cure di un giocatore a più bersagli', 'inc-liv-neg': 'livelli negativi', 'pf1-liv-neg': 'livelli negativi', 'rv-mostro': 'mostro aggiunto', 'sc-schiera': 'scontro messo in campo', 'sm-metti': 'segnalino sulla mappa', 'sm-via': 'segnalino tolto', 'sm-mostra': 'mappa mostrata ai giocatori', 'sn-combatti': 'pedine portate nello scontro', 'sn-vedi': 'nascosto o rivelato', 'sn-rivela': 'nascosti rivelati', 'sn-ignoto': 'identificazione', 'inc-rivela': 'nascosti rivelati', 'inc-png': 'PNG aggiunto', 'inc-nascondi': 'nascosto o rivelato', 'inc-ignoto': 'identificazione', 'inc-vita-schermo': 'salute sullo schermo', 'inc-altezza': 'altezza di volo' };
  // Finestre, musica, immagini e avvisi chiusi non si annullano
  const FUORI = /^inc-(annulla|avviso|musica|sfondo|scena|schermo|info|dettagli|durata|cond-info|prepara|registro|tiri)/;
  // Chi è collegato dal vivo e i tiri sullo schermo non si annullano, ma tornano se è stato terminato tutto lo scontro
  const salta = (p, k, dopo) => (p.length === 2 && p[1] === 'incontro' && ['collegati', 'tiriSchermo'].includes(k) && dopo !== undefined) || (p.length === 2 && p[0] === 'pg' && ['modificato', 'immagine', 'documenti'].includes(k));

  // ctx: { campagna(id), personaggio(id), personaggiDi(id campagna), stato() } — stato() cambia quando i dati vengono ricaricati: la storia vecchia non vale più
  function crea(ctx) {
    let storia = new Map();
    let stato = null;
    const di = (id) => { if (stato !== ctx.stato()) { stato = ctx.stato(); storia = new Map(); } if (!storia.has(id)) storia.set(id, []); return storia.get(id); };
    const schede = (ids) => Object.fromEntries(ids.map((id) => [id, ctx.personaggio(id)]).filter(([, p]) => p));

    // Esegue un'azione del tracker ricordando come tornare indietro; true se ha cambiato qualcosa
    function esegui(campId, nome, fai) {
      const c = !FUORI.test(nome) && campId ? ctx.campagna(campId) : null;
      if (!c) { fai(); return false; }
      const ids = (c.incontro?.combattenti || []).map((x) => x.pgId).filter(Boolean);
      // Le ricompense di fine scontro possono andare anche a chi non combatteva
      if (nome === 'fs-chiudi') for (const p of ctx.personaggiDi?.(campId) || []) if (p.tipo === 'PG' && !ids.includes(p.id)) ids.push(p.id);
      const prima = { c: { incontro: clona(c.incontro) }, pg: clona(schede(ids)) };
      fai();
      const ora = ctx.campagna(campId);
      const ops = ora ? inversa(prima, { c: { incontro: ora.incontro }, pg: schede(ids) }, salta) : [];
      if (!ops.length) return false;
      const l = di(campId);
      const scritto = ops.find((o) => o.fa === 'accorcia' && o.p[o.p.length - 1] === 'registro')?.voci.find((v) => !/^—/.test(v.testo))?.testo;
      l.push({ nome: NOMI[nome] || scritto || 'ultima modifica', ops });
      if (l.length > MASSIMO) l.shift();
      return true;
    }
    // Cosa si annullerebbe adesso ('' = niente)
    const prossima = (campId) => di(campId).at(-1)?.nome || '';
    function annulla(campId) {
      const c = ctx.campagna(campId);
      const voce = c && di(campId).pop();
      if (!voce) return null;
      const ids = voce.ops.filter((o) => o.p[0] === 'pg').map((o) => o.p[1] || o.k);
      return { nome: voce.nome, saltate: applica({ c, pg: schede([...new Set(ids)]) }, voce.ops) };
    }
    return { esegui, prossima, annulla };
  }
  window.Annulla = { clona, inversa, applica, crea };
})();
