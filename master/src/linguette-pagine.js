'use strict';
// Linguette in alto, come le schede di un browser: più pagine aperte insieme nella stessa finestra (i dati restano uno solo,
// quindi niente conflitti tra finestre). Il combattimento in corso resta fermo nella sua linguetta: aprendo altro da lì si apre
// una linguetta nuova. Qui c'è solo la logica; la pagina la disegna app.js.
(function () {
  const CHIAVE = 'linguette-pagine';
  const MASSIMO = 12;
  // ferma(hash): la pagina non lascia la sua linguetta (lo scontro in corso); esiste(hash): la pagina c'è ancora
  function crea({ apri = (hash) => { globalThis.location.hash = hash; }, magazzino = null, ferma = () => false, esiste = () => true } = {}) {
    let voci = [], attiva = 0, prossima = 1;
    let verso = 0; // linguetta scelta, in attesa che la pagina cambi
    try {
      const d = JSON.parse(magazzino?.getItem(CHIAVE) || 'null');
      if (Array.isArray(d?.voci) && d.voci.every((x) => x && typeof x.hash === 'string' && Number.isInteger(x.id))) { voci = d.voci; attiva = d.attiva; prossima = Math.max(0, ...voci.map((x) => x.id)) + 1; }
    } catch { /* si riparte da una */ }
    const ricorda = () => { try { magazzino?.setItem(CHIAVE, JSON.stringify({ voci, attiva })); } catch { /* memoria piena */ } };
    const una = (id) => voci.find((x) => x.id === id);
    const nuova = (hash) => {
      const v = { id: prossima++, hash, y: 0 }, i = voci.findIndex((x) => x.id === attiva);
      voci.splice(i < 0 ? voci.length : i + 1, 0, v);
      // Troppe: si chiude la più a sinistra che non è in uso né ferma
      if (voci.length > MASSIMO) { const k = voci.findIndex((x) => x.id !== attiva && x !== v && !ferma(x.hash)); if (k >= 0) voci.splice(k, 1); }
      return v;
    };
    // La pagina mostrata è cambiata: scorsa è il punto in cui era quella lasciata, tornando = con «Indietro».
    // Restituisce il punto da ritrovare se si è passati a una linguetta già aperta, altrimenti null
    function arriva(hash, scorsa = 0, tornando = false) {
      const qui = una(attiva), scelta = una(verso);
      verso = 0;
      if (qui) qui.y = scorsa;
      let v = scelta?.hash === hash ? scelta : null;
      if (!v && qui?.hash !== hash) v = voci.find((x) => x !== qui && x.hash === hash && (tornando || ferma(hash))) || null;
      const punto = v ? v.y : null;
      if (!v) {
        if (!qui || (qui.hash !== hash && ferma(qui.hash))) v = nuova(hash);
        else { v = qui; v.hash = hash; }
      }
      attiva = v.id;
      ricorda();
      return punto;
    }
    // Via quelle di pagine eliminate (mai quella aperta)
    function pulisci() { const n = voci.length; voci = voci.filter((x) => x.id === attiva || esiste(x.hash)); if (voci.length !== n) ricorda(); }
    function vai(id, scorsa = 0) {
      const v = una(id);
      if (!v || id === attiva) return null;
      if (v.hash === una(attiva)?.hash) { una(attiva).y = scorsa; attiva = id; ricorda(); return v.y; } // stessa pagina: l'indirizzo non cambia
      verso = id;
      apri('#' + v.hash);
      return null;
    }
    // Apre una pagina in una linguetta nuova; dietro = si resta dove si è
    function apriNuova(hash, dietro = false) {
      const v = nuova(hash);
      ricorda();
      if (!dietro) vai(v.id);
      return v.id;
    }
    function chiudi(id) {
      const i = voci.findIndex((x) => x.id === id);
      if (i < 0 || voci.length < 2) return;
      if (id === attiva) {
        const v = voci[i + 1] || voci[i - 1], uguale = v.hash === voci[i].hash;
        voci.splice(i, 1);
        if (uguale) attiva = v.id; else { attiva = 0; verso = v.id; apri('#' + v.hash); }
      } else voci.splice(i, 1);
      ricorda();
    }
    const accanto = (passo) => { const i = voci.findIndex((x) => x.id === attiva); return voci[(i + passo + voci.length) % voci.length]?.id; };
    return { arriva, vai, apri: apriNuova, chiudi, pulisci, accanto, elenco: () => voci.map((x) => ({ ...x, attiva: x.id === attiva })), sostituisci: (hash) => { if (una(attiva)) { una(attiva).hash = hash; ricorda(); } } };
  }
  globalThis.LinguettePagine = { crea };
})();
