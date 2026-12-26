'use strict';
// Un tiro di dadi mostrato a richiesta sul secondo schermo (la finestra dei giocatori): i dadi rotolano al centro,
// poi compare il risultato e dopo qualche secondo sparisce da solo. La finestra principale scrive il tiro nei dati
// (S.dadoSchermo) e lo schermo lo trova quando riceve i dati aggiornati.
(function () {
  const RECENTE = 20000; // un tiro più vecchio non si mostra (es. schermo aperto il giorno dopo)
  const RESTA = 9000; // quanto resta il risultato
  const ATTESA = 5000; // se i dadi non si fermano, il risultato compare lo stesso
  // Il tiro da mandare: ogni volta con un numero nuovo, così si può mostrare di nuovo lo stesso
  const prepara = (tiro, chiave, muto = false) => ({ ...tiro, mostra: chiave, mandato: Date.now(), ...(muto ? { muto: true } : {}) });
  const daMostrare = (dado, ultimo, ora = Date.now()) => !!dado?.mostra && dado.mostra !== ultimo && Math.abs(ora - (Number(dado.mandato) || 0)) < RECENTE;

  let ultimo = '', timer = 0;
  function chiudi() {
    clearTimeout(timer);
    document.getElementById('dado-schermo')?.remove();
  }
  // dado = S.dadoSchermo; html(tiro) = il risultato disegnato
  function aggiorna(dado, html) {
    if (!dado) { chiudi(); return false; }
    if (!daMostrare(dado, ultimo)) return false;
    ultimo = dado.mostra;
    chiudi();
    const el = document.createElement('div');
    el.id = 'dado-schermo';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="ds-riquadro"><div class="ds-titolo"></div><div class="dadi3d-posto"></div><div class="ds-esito"></div></div>';
    el.querySelector('.ds-titolo').textContent = dado.etichetta || dado.espr || '';
    el.addEventListener('click', chiudi);
    document.body.appendChild(el);
    const inizio = Date.now();
    const rivela = () => {
      if (!el.isConnected) return;
      el.classList.add('svelato');
      el.querySelector('.ds-esito').innerHTML = html(dado);
      window.DadiGrafica?.anima(el);
      timer = setTimeout(chiudi, RESTA);
    };
    if (!window.Dadi3D?.lancia(dado, { muto: !!dado.muto, grandi: true })) { el.querySelector('.dadi3d-posto').remove(); rivela(); return true; }
    const aspetta = () => {
      const fermi = window.Dadi3D.stato().every((d) => d.fermo);
      if (fermi || Date.now() - inizio > ATTESA) rivela();
      else timer = setTimeout(aspetta, 120);
    };
    timer = setTimeout(aspetta, 120);
    return true;
  }
  globalThis.DadoSchermo = { prepara, daMostrare, aggiorna, chiudi };
})();
