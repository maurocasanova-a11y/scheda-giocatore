'use strict';
// Notifica al master: una scheda si è collegata alla campagna online con l'ID.
// Accanto all'ID, in c.dalVivo: avvisati { dispositivo -> personaggio già annunciato } e novita [{ pg, nome, t, nuova }] ancora da leggere:
// restano nei dati, così chi si collega ad app chiusa si vede alla prossima apertura della campagna.
(function () {
  // Vero se questo collegamento è nuovo (non un semplice aggiornamento della scheda)
  function segna(v, u, { pg, nome, t, nuova = false }) {
    // Campagna online di prima di queste notifiche: chi era già collegato non si annuncia
    if (!v.avvisati) v.avvisati = Object.fromEntries(Object.entries(v.uid || {}).map(([id, x]) => [x, id]));
    if (v.avvisati[u] === pg) return false;
    v.avvisati[u] = pg;
    v.novita = [...(v.novita || []).filter((x) => x.pg !== pg), { pg, nome: String(nome || '?').slice(0, 120), t: Number(t) || Date.now(), ...(nuova ? { nuova: true } : {}) }].slice(-20);
    return true;
  }
  // Chi si è scollegato: se torna, si annuncia di nuovo
  function pulisci(v, pg) {
    let via = false;
    for (const u of Object.keys(v.avvisati || {})) if (!pg?.[u]) { delete v.avvisati[u]; via = true; }
    return via;
  }
  function riquadro(campagne, { esc, esiste }) {
    const l = campagne.filter((c) => c.dalVivo?.novita?.length);
    if (!l.length) return '';
    return l.map((c) => `<div class="collegati-camp"><h3>🔔 ${c.dalVivo.novita.length > 1 ? 'Schede collegate' : 'Scheda collegata'} · ${esc(c.nome)}</h3>
      <ul>${c.dalVivo.novita.map((x) => `<li>${esiste(x.pg) ? `<a href="#/personaggio/${esc(x.pg)}">${esc(x.nome)}</a>` : `<b>${esc(x.nome)}</b>`} <small class="muto">${x.nuova ? 'nuovo personaggio · ' : ''}${esc(new Date(x.t).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }))}</small></li>`).join('')}</ul>
      <button class="btn-piccolo primario" data-azione="cm-letto" data-camp="${esc(c.id)}">Ho visto</button></div>`).join('');
  }
  // Due note brevi; e se l'app è dietro ad altre finestre, anche la notifica di Windows
  function richiama(nome, campagna) {
    try {
      const ac = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      [[784, 0], [1175, 0.14]].forEach(([f, t]) => {
        const o = ac.createOscillator(), g = ac.createGain(), da = ac.currentTime + t;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, da);
        g.gain.exponentialRampToValueAtTime(0.2, da + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, da + 0.4);
        o.connect(g).connect(ac.destination);
        o.start(da);
        o.stop(da + 0.45);
      });
      setTimeout(() => ac.close(), 1200);
    } catch { /* audio non disponibile */ }
    try {
      if (!document.hasFocus() && globalThis.Notification?.permission === 'granted') new Notification('Scheda collegata', { body: `${nome} · ${campagna}`, silent: true });
    } catch { /* notifiche non disponibili */ }
  }
  globalThis.AvvisiCollegamento = { segna, pulisci, riquadro, richiama };
})();
