// Tasto «Indietro»: le pagine visitate, con il punto in cui si era arrivati scorrendo.
// Ogni pagina ha un numero scritto nella cronologia del browser (history.state.cron): così il tasto dell'app, quello del
// browser, i tasti laterali del mouse e Alt+← vanno sempre d'accordo. L'elenco resta in sessionStorage se si ricarica.
(function () {
  const CHIAVE = 'cronologia';
  const MASSIMO = 200; // oltre, delle pagine più vecchie si dimentica solo il titolo e il punto
  function crea({ history = globalThis.history, navigation = globalThis.navigation, apri = (hash) => { globalThis.location.hash = hash; }, magazzino = null, esiste = () => true } = {}) {
    let pagine = [], qui = -1;
    let destinazione = null; // numero della pagina a cui si sta tornando senza passare dalla cronologia del browser
    try {
      const d = JSON.parse(magazzino?.getItem(CHIAVE) || 'null');
      if (Array.isArray(d?.pagine) && Number.isInteger(d.qui)) { pagine = d.pagine; qui = d.qui; }
    } catch { /* si riparte da vuoto */ }
    const ricorda = () => { try { magazzino?.setItem(CHIAVE, JSON.stringify({ pagine, qui })); } catch { /* memoria piena: resta in questa pagina */ } };
    // Si è cambiata pagina: scorsa è il punto in cui era quella lasciata. Restituisce il punto da ritrovare, o null se la pagina è nuova
    function arriva(hash, titolo, scorsa = 0) {
      if (pagine[qui]) pagine[qui].y = scorsa;
      const n = destinazione ?? history.state?.cron;
      destinazione = null;
      const torna = Number.isInteger(n) && pagine[n]?.hash === hash;
      if (torna) { qui = n; if (history.state?.cron !== n) history.replaceState({ ...(history.state || {}), cron: n }, '', '#' + hash); }
      else {
        qui += 1;
        pagine.length = qui;
        pagine[qui] = { hash, y: 0 };
        if (pagine[qui - MASSIMO]) pagine[qui - MASSIMO] = null;
        history.replaceState({ ...(history.state || {}), cron: qui }, '', '#' + hash);
      }
      pagine[qui].titolo = titolo;
      ricorda();
      return torna ? pagine[qui].y || 0 : null;
    }
    // L'indirizzo cambia senza cambiare pagina (la ricerca mentre si scrive)
    function sostituisci(hash) {
      if (pagine[qui]) pagine[qui].hash = hash;
      history.replaceState({ ...(history.state || {}), cron: qui }, '', '#' + hash);
      ricorda();
    }
    // La pagina di prima: si saltano quelle che non ci sono più (sessione o personaggio eliminati) e quella dove si è già
    function vicina(verso) {
      for (let i = qui + verso; i >= 0 && i < pagine.length; i += verso) if (pagine[i] && pagine[i].hash !== pagine[qui]?.hash && esiste(pagine[i].hash)) return { passi: i - qui, ...pagine[i] };
      return null;
    }
    // Un link premuto mentre la pagina carica ancora non lascia un passo nel browser: contando i passi si finirebbe fuori
    // dall'app. Dove si può si guarda prima dove porta il passo; se non è la pagina giusta, la si apre dal suo indirizzo
    function combacia(x) {
      const voci = navigation?.entries?.();
      if (!voci) return true;
      const v = voci[(navigation.currentEntry?.index ?? 0) + x.passi];
      // sameDocument: non quella di un caricamento precedente dell'app, che la farebbe ricaricare
      return !!v && v.sameDocument !== false && String(v.url || '').split('#').slice(1).join('#') === x.hash;
    }
    function vai(verso) {
      const x = vicina(verso);
      if (!x) return false;
      if (combacia(x)) history.go(x.passi);
      else { destinazione = qui + x.passi; apri('#' + x.hash); }
      return true;
    }
    return { arriva, sostituisci, prima: () => vicina(-1), indietro: () => vai(-1), avanti: () => vai(1) };
  }
  globalThis.Cronologia = { crea };
})();
