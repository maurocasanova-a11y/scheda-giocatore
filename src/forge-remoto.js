'use strict';
// Audio Forge comandato da un altro dispositivo (tablet, telefono, browser): il PC dove il programma è aperto pubblica cosa sta suonando
// ed esegue i comandi che arrivano; l'altro dispositivo mostra gli stessi pulsanti. Passa dal database della campagna online (src/dal-vivo.js):
// sessioni/<codice> = { master, aperta, visto, stato, catalogo, ok, assente, errore, eventi/<n> = { uid, testo: comando in JSON } }.
// Online vanno solo i nomi delle categorie e cosa è acceso, mai i file audio; chi non ha il codice non trova la stanza.
(function () {
  const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // senza I, L, O, U (si confondono)
  const SEGNO = 30000; // ogni quanto il PC fa sapere che c'è
  const MUTO = 100000; // senza notizie da così tanto il PC si considera spento
  const nuovoCodice = () => `FRG-${[...globalThis.crypto.getRandomValues(new Uint8Array(12))].map((x) => ALFABETO[x % 32]).join('').match(/.{4}/g).join('-')}`;
  // Scritto a mano: minuscole, spazi e trattini a piacere; '' se non è un codice
  function normCodice(s) {
    const c = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^FRG/, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    return c.length === 12 && [...c].every((x) => ALFABETO.includes(x)) ? `FRG-${c.match(/.{4}/g).join('-')}` : '';
  }
  const stanza = (codice) => `sessioni/${codice}`;
  const negato = (e) => e?.negato || e?.stato === 401 || e?.stato === 403;
  const copia = (x) => JSON.parse(JSON.stringify(x));

  const soloId = (l) => (l || []).map((x) => ({ uuid: x.uuid }));
  const riduciStato = (s = {}) => ({ musicPlaying: s.musicPlaying, ambiancePlaying: s.ambiancePlaying, musicVolume: s.musicVolume, ambianceVolume: s.ambianceVolume, echoesVolume: s.echoesVolume,
    libraryUuid: s.libraryUuid, activeLibraryUuids: s.activeLibraryUuids, musicCategories: soloId(s.musicCategories), ambianceCategories: soloId(s.ambianceCategories) });
  const riduciCatalogo = (c = {}) => { const voci = (l) => (l || []).map((x) => ({ uuid: x.uuid, name: x.name, trackCount: x.trackCount })); return { activeLibraryUuid: c.activeLibraryUuid, libraries: (c.libraries || []).map((l) => ({ uuid: l.uuid, name: l.name, music: voci(l.music), ambiance: voci(l.ambiance) })) }; };

  // ---- Sul PC: leggi(conCatalogo) ed esegui(comando) parlano con Audio Forge. Restituisce { ferma }
  function servi({ DV, codice, leggi, esegui, alNegato = () => {}, passo = 3000 }) {
    let fermo = false, smetti = null, giro = null, giri = 0, inviato = {}, segnato = 0, coda = Promise.resolve();
    const fatti = new Set();
    const inCoda = (f) => { coda = coda.then(() => (fermo ? null : f())).catch((e) => { if (!fermo && negato(e)) { ferma(false); alNegato(); } }); return coda; };
    async function pubblica(conCatalogo) {
      const r = await leggi(conCatalogo || !inviato.catalogo);
      const ora = copia(r.ok ? { ok: true, assente: null, errore: null, stato: riduciStato(r.stato), ...(r.catalogo ? { catalogo: riduciCatalogo(r.catalogo) } : {}) } : { ok: false, assente: !!r.assente, errore: r.assente ? null : String(r.errore || '').slice(0, 200) });
      const diverse = Object.keys(ora).filter((k) => JSON.stringify(ora[k]) !== inviato[k]);
      if (!diverse.length && Date.now() - segnato < SEGNO) return;
      await DV.aggiorna(stanza(codice), { ...Object.fromEntries(diverse.map((k) => [k, ora[k]])), visto: DV.ORA });
      for (const k of diverse) inviato[k] = JSON.stringify(ora[k]);
      segnato = Date.now();
    }
    async function comandi(eventi) {
      let cambiato = false, libreria = false;
      for (const k of Object.keys(eventi || {}).sort()) {
        if (fatti.has(k)) continue;
        fatti.add(k);
        let c = null;
        try { c = JSON.parse(eventi[k].testo); } catch { /* non è un comando */ }
        if (c && typeof c === 'object') { await esegui(c); cambiato = true; libreria = libreria || c.command === 'setActiveLibrary'; }
        await DV.cancella(`${stanza(codice)}/eventi/${k}`).catch(() => {});
      }
      if (cambiato) { await new Promise((r) => setTimeout(r, 200)); await pubblica(libreria); }
    }
    // La stanza si riscrive da capo: i comandi rimasti da prima (PC spento) non devono partire adesso
    async function apri() {
      try {
        const uid = await DV.mioUid();
        if (fermo) return;
        await DV.scrivi(stanza(codice), { master: uid, aperta: true, visto: DV.ORA });
      } catch (e) {
        if (fermo) return;
        if (negato(e)) { ferma(false); alNegato(); } else giro = setTimeout(apri, 15000); // senza rete si riprova
        return;
      }
      if (fermo) return;
      inviato = {};
      smetti = DV.ascolta(`${stanza(codice)}/eventi`, (e) => { if (e) { const adesso = { ...e }; inCoda(() => comandi(adesso)); } });
      inCoda(() => pubblica(true));
      giro = setInterval(() => { giri++; inCoda(() => pubblica(giri % 10 === 0)); }, passo);
    }
    function ferma(cancella = true) {
      if (fermo) return null;
      fermo = true;
      clearInterval(giro); clearTimeout(giro);
      smetti?.();
      return cancella ? DV.cancella(stanza(codice)).catch(() => {}) : null;
    }
    apri();
    return { ferma };
  }

  // ---- Sull'altro dispositivo: stesse funzioni del ponte del PC (leggi, comando), ma attraverso la stanza
  function collega({ DV, codice, alCambio = () => {}, attesa = 6000 }) {
    let ultimo = null, errore = '', visto = null, quando = 0, svegli = [];
    const sveglia = () => { const l = svegli; svegli = []; l.forEach((f) => f()); };
    const smetti = DV.ascolta(stanza(codice), (x) => {
      ultimo = x || null;
      errore = '';
      if (x && x.visto !== visto) { quando = visto === null ? Math.min(Date.now(), Number(x.visto) || 0) : Date.now(); visto = x.visto; }
      sveglia();
      alCambio();
    }, (e) => { if (e.negato) { ultimo = null; errore = 'codice sbagliato, o collegamento spento sul PC'; } else errore = 'manca la connessione a Internet'; sveglia(); alCambio(); });
    const presente = () => !!ultimo?.aperta && Date.now() - quando < MUTO;
    const muto = () => errore || 'il PC non risponde: controlla che l\'app sia aperta';
    async function leggi() {
      if (!ultimo && !errore) await new Promise((ok) => { svegli.push(ok); setTimeout(ok, attesa); });
      if (!presente()) return { ok: false, errore: muto() };
      if (ultimo.ok === undefined) return { ok: false, errore: 'il PC si sta collegando' };
      if (!ultimo.ok) return { ok: false, assente: !!ultimo.assente, errore: ultimo.errore || '' };
      return { ok: true, stato: copia(ultimo.stato || {}), catalogo: copia(ultimo.catalogo || {}) };
    }
    async function comando(_porta, c) {
      if (!presente()) return { ok: false, errore: muto() };
      if (ultimo.ok === false) return { ok: false, assente: !!ultimo.assente, errore: ultimo.errore || '' };
      try { await DV.aggiungi(`${stanza(codice)}/eventi`, { uid: await DV.mioUid(), testo: JSON.stringify(c), quando: DV.ORA }); return { ok: true }; }
      catch (e) { return { ok: false, errore: negato(e) ? 'collegamento spento sul PC' : 'manca la connessione a Internet' }; }
    }
    return { leggi, comando, stacca: () => { smetti(); sveglia(); } };
  }

  window.ForgeRemoto = { nuovoCodice, normCodice, servi, collega };
})();
