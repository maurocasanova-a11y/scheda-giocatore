'use strict';
// Dati dell'app aperta dal browser (app del master dal sito, versione dei giocatori): IndexedDB invece di localStorage.
// localStorage tiene al massimo circa 5 MB per sito, e con ritratti, immagini e allegati si riempie («memoria piena»);
// IndexedDB arriva a centinaia di MB. L'app del master (indirizzo …/master/) e quella dei giocatori hanno archivi
// separati, perché stanno sullo stesso sito. Al primo avvio i dati già salvati in localStorage vengono copiati qui.
// Nell'app del PC (Electron) non si usa: lì i dati stanno nel file dati.json.
(() => {
  if (!window.indexedDB) return;
  const NOME = 'cronache-dati' + (/\/master\//.test(location.pathname) ? '-master' : '');
  const VECCHIA = 'gestore-gdr'; // la chiave di localStorage usata finora
  let db = null;
  // Se l'archivio non si apre entro 10 secondi (es. bloccato da un'altra finestra) l'app lo dice invece di restare vuota
  const apri = () => db || (db = new Promise((ok, ko) => {
    const t = setTimeout(() => { db = null; ko(new Error('archivio del browser bloccato: chiudi le altre finestre dell\'app e ricarica la pagina')); }, 10000);
    const r = indexedDB.open(NOME, 2);
    r.onblocked = () => {};
    r.addEventListener('success', () => clearTimeout(t));
    r.addEventListener('error', () => clearTimeout(t));
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('stato')) r.result.createObjectStore('stato'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  }));
  async function leggi() {
    const d = await apri();
    return new Promise((ok, ko) => {
      const r = d.transaction('stato').objectStore('stato').get('dati');
      r.onsuccess = () => ok(r.result ?? null);
      r.onerror = () => ko(r.error);
    });
  }
  async function scrivi(testo) {
    const d = await apri();
    return new Promise((ok, ko) => {
      const t = d.transaction('stato', 'readwrite');
      t.objectStore('stato').put(testo, 'dati');
      t.oncomplete = () => ok(true);
      t.onerror = () => ko(t.error);
      t.onabort = () => ko(t.error || new Error('salvataggio interrotto'));
    });
  }
  // Altre finestre della stessa app (es. lo schermo per i giocatori) ricevono i dati aggiornati
  const canale = typeof BroadcastChannel === 'function' ? new BroadcastChannel(NOME) : null;
  let coda = Promise.resolve();
  window.ArchivioWeb = {
    nome: NOME,
    async carica() {
      let t = await leggi();
      if (t == null) {
        let v = null;
        try { v = localStorage.getItem(VECCHIA); } catch { v = null; }
        if (v) { t = v; await scrivi(v); }
      }
      return t ? JSON.parse(t) : null;
    },
    salva(d) {
      const t = JSON.stringify(d);
      const fatto = coda.then(() => scrivi(t)).then(() => { canale?.postMessage(t); return true; });
      coda = fatto.catch(() => {}); // un errore non blocca i salvataggi successivi
      return fatto;
    },
    // Alla chiusura della pagina: la scrittura parte subito (il salvataggio normale arriva comunque entro mezzo secondo)
    salvaSync(d) { this.salva(d).catch(() => {}); return true; },
    suAggiornamento(fn) { if (canale) canale.onmessage = (e) => fn(JSON.parse(e.data)); },
  };
})();
