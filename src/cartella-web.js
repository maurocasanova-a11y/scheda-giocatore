'use strict';
// Cartella dei dati scelta dal browser: solo Chrome ed Edge al computer (File System Access API). Su iPad, iPhone e
// sui tablet Android la funzione non c'è e questo modulo resta spento («disponibile» falso).
// Due usi:
// - «dati»: l'app del master aperta dal browser legge e scrive dati.json nella cartella scelta, la stessa dell'app
//   del PC (es. la cartella di Google Drive): stesso lucchetto (in-uso.json), copia .bak prima di scrivere, e se il
//   file è stato cambiato da un altro PC le modifiche del browser vanno in una copia a parte (dati.conflitto-…).
// - «schede»: la versione dei giocatori salva da sola il file di ogni scheda («Nome - scheda.json») nella cartella
//   scelta, ad esempio una cartella di Drive condivisa con il master.
// Il browser ricorda la cartella (IndexedDB) ma può chiedere di nuovo il permesso a ogni apertura: in quel caso
// l'app lavora sui dati del browser e mostra il tasto «Ricollega», che deve essere premuto dall'utente.
(() => {
  const disponibile = typeof window.showDirectoryPicker === 'function' && window.isSecureContext !== false;
  const DB = 'cronache-cartella';
  const META = 'gestore-gdr-cartella'; // { versione: data del dati.json letto o scritto da noi, sporco: modifiche non ancora nella cartella }
  const SCADENZA_LUCCHETTO = 5 * 60 * 1000;
  // Identità di questo browser nel lucchetto (la stessa per tutte le aperture: riaprire la pagina non la blocca)
  const ID = (() => { try { let x = localStorage.getItem('cronache-browser-id'); if (!x) { x = 'browser-' + Math.random().toString(36).slice(2, 8); localStorage.setItem('cronache-browser-id', x); } return x; } catch { return 'browser'; } })();
  const NOME_PC = `Browser (${/Edg\//.test(navigator.userAgent || '') ? 'Edge' : 'Chrome'})`;

  // ---- Memoria delle cartelle scelte (IndexedDB: un handle non si può mettere in localStorage) ----
  const db = () => new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cartelle');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  async function idb(modo, fn) {
    const d = await db();
    return new Promise((ok, ko) => {
      const t = d.transaction('cartelle', modo);
      const r = fn(t.objectStore('cartelle'));
      t.oncomplete = () => ok(r?.result);
      t.onerror = () => ko(t.error);
    });
  }
  const prova = { handle: {} }; // nelle prove: handle finti al posto di IndexedDB
  const leggiHandle = (k) => (prova.attiva ? prova.handle[k] || null : idb('readonly', (s) => s.get(k)).then((x) => x || null).catch(() => null));
  const salvaHandle = (k, h) => (prova.attiva ? (prova.handle[k] = h) : idb('readwrite', (s) => (h ? s.put(h, k) : s.delete(k))));

  const stato = { dati: { handle: null, permesso: 'nessuna' }, schede: { handle: null, permesso: 'nessuna' } }; // permesso: ok | ricollega | nessuna
  let solaLettura = false;
  let suConflitto = () => {};
  let suLucchetto = () => {};
  const meta = () => { try { return JSON.parse(localStorage.getItem(META) || '{}'); } catch { return {}; } };
  const scriviMeta = (x) => localStorage.setItem(META, JSON.stringify({ ...meta(), ...x }));

  async function prepara(k) {
    const s = stato[k];
    if (!disponibile && !prova.attiva) return s;
    s.handle = await leggiHandle(k);
    if (!s.handle) { s.permesso = 'nessuna'; return s; }
    const p = await s.handle.queryPermission({ mode: 'readwrite' }).catch(() => 'prompt');
    s.permesso = p === 'granted' ? 'ok' : 'ricollega';
    return s;
  }

  async function leggiFile(h, nome) {
    try {
      const f = await (await h.getFileHandle(nome)).getFile();
      return { testo: await f.text(), modificato: f.lastModified };
    } catch (e) { if (e.name === 'NotFoundError') return null; throw e; }
  }
  async function scriviFile(h, nome, testo) {
    const fh = await h.getFileHandle(nome, { create: true });
    const w = await fh.createWritable(); // il browser scrive in un file temporaneo e lo sostituisce alla chiusura
    await w.write(testo);
    await w.close();
    return (await fh.getFile()).lastModified;
  }
  const istante = () => new Date().toISOString().replace(/[:.]/g, '-');

  // ---- Lucchetto (lo stesso file dell'app del PC) ----
  let timerLucchetto = null;
  async function controllaLucchetto(h) {
    const f = await leggiFile(h, 'in-uso.json').catch(() => null);
    let l = null;
    try { l = f ? JSON.parse(f.testo) : null; } catch { l = null; }
    if (l && l.id !== ID && Date.now() - Number(l.aggiornato || 0) < SCADENZA_LUCCHETTO) return l;
    return null;
  }
  function prendiLucchetto(h) {
    const scrivi = () => scriviFile(h, 'in-uso.json', JSON.stringify({ pc: NOME_PC, id: ID, aggiornato: Date.now() })).catch(() => {});
    scrivi();
    clearInterval(timerLucchetto);
    timerLucchetto = setInterval(scrivi, 60 * 1000);
    timerLucchetto.unref?.(); // nelle prove (node) il timer non tiene acceso il processo
    window.addEventListener?.('pagehide', () => { h.removeEntry?.('in-uso.json').catch(() => {}); });
  }

  // ---- Dati del master: dati.json ----
  let coda = Promise.resolve();
  async function scriviDati(d) {
    const s = stato.dati;
    if (s.permesso !== 'ok' || solaLettura) return false;
    const m = meta();
    const ora = await leggiFile(s.handle, 'dati.json');
    // Cambiato da quando l'abbiamo letto: lo ha modificato un altro PC. Non lo sovrascriviamo.
    if (ora && m.versione && ora.modificato !== m.versione) {
      const nome = `dati.conflitto-browser-${istante()}.json`;
      await scriviFile(s.handle, nome, JSON.stringify(d, null, 1));
      solaLettura = true;
      scriviMeta({ sporco: false });
      suConflitto({ copia: nome });
      return false;
    }
    if (ora) await scriviFile(s.handle, 'dati.json.bak', ora.testo);
    const v = await scriviFile(s.handle, 'dati.json', JSON.stringify(d, null, 1));
    scriviMeta({ versione: v, sporco: false });
    return true;
  }
  const accoda = (d) => (coda = coda.then(() => scriviDati(d)).catch((e) => { console.error('[cartella]', e); return false; }));

  // All'apertura: chi ha i dati più nuovi, il browser o la cartella?
  async function sincronizza(locale, base) {
    const s = await prepara('dati');
    if (s.permesso !== 'ok') return { dati: locale };
    const l = await controllaLucchetto(s.handle);
    if (l) { solaLettura = true; suLucchetto(l); }
    const f = await leggiFile(s.handle, 'dati.json');
    const m = meta();
    if (!f) {
      if (locale && !solaLettura) await accoda(locale);
      if (!solaLettura) prendiLucchetto(s.handle);
      return { dati: locale };
    }
    let dalFile;
    try { dalFile = JSON.parse(f.testo); } catch { return { dati: locale, avviso: 'Il file dati.json della cartella è danneggiato: uso i dati del browser.' }; }
    let avviso = '';
    if (solaLettura && m.sporco && locale) {
      // Dati aperti altrove: le modifiche del browser non ancora scritte restano in una copia a parte
      const nome = `dati.conflitto-browser-${istante()}.json`;
      await scriviFile(s.handle, nome, JSON.stringify(locale, null, 1));
      avviso = `I dati della cartella sono aperti su un altro PC: le modifiche fatte qui nel browser sono nella copia ${nome}.`;
    } else if (m.versione && f.modificato === m.versione) {
      // Nessuno ha toccato il file: se nel browser ci sono modifiche non ancora scritte, partono adesso
      if (m.sporco && locale && !solaLettura) { await accoda(locale); if (!solaLettura) prendiLucchetto(s.handle); return { dati: locale }; }
    } else if (m.sporco && locale && m.versione) {
      // Modifiche in tutti e due i posti: vince la cartella, quelle del browser restano in una copia
      const nome = `dati.conflitto-browser-${istante()}.json`;
      if (!solaLettura) await scriviFile(s.handle, nome, JSON.stringify(locale, null, 1));
      avviso = `I dati della cartella erano stati cambiati da un altro PC: uso quelli. Le modifiche fatte qui nel browser sono nella copia ${nome}.`;
    }
    scriviMeta({ versione: f.modificato, sporco: false });
    await base.salva(dalFile);
    if (!solaLettura) prendiLucchetto(s.handle);
    return { dati: dalFile, avviso };
  }

  // Avvolge l'archivio dell'app (localStorage del browser) con la cartella dei dati
  function avvolgi(base) {
    return {
      ...base,
      async carica() {
        const locale = await base.carica();
        try {
          const r = await sincronizza(locale, base);
          if (r.avviso) setTimeout(() => window.CartellaWeb.avviso?.(r.avviso), 0);
          return r.dati;
        } catch (e) { console.error('[cartella]', e); return locale; }
      },
      async salva(d) {
        const ok = await base.salva(d);
        // Cartella ricordata ma da ricollegare: le modifiche restano segnate, e al ricollegamento vanno nella cartella
        if (stato.dati.permesso === 'ricollega') scriviMeta({ sporco: true });
        if (stato.dati.permesso !== 'ok') return ok;
        if (solaLettura) return false;
        scriviMeta({ sporco: true });
        return (await accoda(d)) && ok;
      },
      salvaSync(d) {
        const ok = base.salvaSync(d);
        if (stato.dati.permesso === 'ricollega') scriviMeta({ sporco: true });
        if (stato.dati.permesso === 'ok' && !solaLettura) { scriviMeta({ sporco: true }); accoda(d); }
        return ok;
      },
    };
  }

  // Scelta della cartella dei dati. Se contiene già dati.json si usano quelli (i dati del browser restano in una copia).
  async function scegliDati(locale) {
    const h = await window.showDirectoryPicker({ id: 'cronache-dati', mode: 'readwrite' });
    const f = await leggiFile(h, 'dati.json');
    let copia = '';
    if (f && locale && (locale.campagne?.length || locale.personaggi?.length)) {
      copia = `dati.browser-${istante()}.json`;
      await scriviFile(h, copia, JSON.stringify(locale, null, 1));
    }
    if (!f && locale) await scriviFile(h, 'dati.json', JSON.stringify(locale, null, 1));
    await salvaHandle('dati', h);
    localStorage.removeItem(META); // la prossima apertura legge la cartella da capo
    return { nome: h.name, esisteva: !!f, copia };
  }

  // ---- Schede dei giocatori: un file per personaggio ----
  const scritti = new Map(); // nome del file -> testo scritto, per non riscrivere schede uguali
  async function scriviSchede(lista) {
    const s = stato.schede;
    if (s.permesso !== 'ok') return 0;
    let n = 0;
    for (const { nomeFile, contenuto } of lista) {
      // Il campo «esportato» cambia sempre: per decidere se la scheda è cambiata si confronta il resto
      const chiave = contenuto.replace(/"esportato":\s*"[^"]*"/, '');
      if (scritti.get(nomeFile) === chiave) continue;
      await scriviFile(s.handle, nomeFile, contenuto);
      scritti.set(nomeFile, chiave);
      n++;
    }
    return n;
  }
  async function scegliSchede() {
    const h = await window.showDirectoryPicker({ id: 'cronache-schede', mode: 'readwrite' });
    await salvaHandle('schede', h);
    stato.schede.handle = h;
    stato.schede.permesso = 'ok';
    scritti.clear();
    return { nome: h.name };
  }

  // Il permesso si può chiedere solo dopo un clic dell'utente
  async function ricollega(k) {
    const s = stato[k];
    if (!s.handle) s.handle = await leggiHandle(k);
    if (!s.handle) return false;
    const p = await s.handle.requestPermission({ mode: 'readwrite' });
    s.permesso = p === 'granted' ? 'ok' : 'ricollega';
    return s.permesso === 'ok';
  }
  async function dimentica(k) {
    await salvaHandle(k, null);
    stato[k].handle = null;
    stato[k].permesso = 'nessuna';
    if (k === 'dati') { clearInterval(timerLucchetto); localStorage.removeItem(META); }
  }

  window.CartellaWeb = {
    disponibile, avvolgi, scegliDati, scegliSchede, scriviSchede, ricollega, dimentica, prepara,
    stato: (k) => ({ nome: stato[k].handle?.name || '', permesso: stato[k].permesso, solaLettura: k === 'dati' && solaLettura }),
    suConflitto: (fn) => { suConflitto = fn; },
    suLucchetto: (fn) => { suLucchetto = fn; },
    avviso: null,
    _prova: prova, // solo per le prove automatiche
  };
})();
