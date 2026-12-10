'use strict';
// Kit per tablet e telefoni: installazione come app e funzionamento senza connessione
window.KIT_WEB = true;
(function () {
  const sicuro = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!sicuro || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  // Al primo avvio non c'è ancora un service worker: il suo arrivo non è un aggiornamento
  let controllata = !!sw.controller;
  let ricaricata = false;
  const ricarica = () => { if (ricaricata) return; ricaricata = true; location.reload(); };
  const staScrivendo = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || !!a.isContentEditable); };
  function avviso() {
    if (document.getElementById('avviso-versione')) return;
    const el = document.createElement('div');
    el.id = 'avviso-versione';
    el.setAttribute('role', 'status');
    Object.assign(el.style, { position: 'fixed', left: '50%', bottom: '16px', transform: 'translateX(-50%)', zIndex: '99999', background: '#2a2238', color: '#f1e9d2', border: '1px solid #e9b64c', borderRadius: '10px', padding: '10px 14px', boxShadow: '0 4px 18px rgba(0,0,0,.5)', display: 'flex', gap: '12px', alignItems: 'center', fontSize: '15px' });
    const testo = document.createElement('span');
    testo.textContent = '🔄 È pronta una versione nuova della scheda';
    const tasto = document.createElement('button');
    tasto.type = 'button';
    tasto.textContent = 'Aggiorna ora';
    tasto.addEventListener('click', ricarica);
    el.append(testo, tasto);
    document.body.appendChild(el);
  }
  function versioneNuova() {
    if (document.visibilityState === 'hidden' || !staScrivendo()) { ricarica(); return; }
    avviso();
    setInterval(() => { if (!staScrivendo()) ricarica(); }, 2000);
  }
  sw.addEventListener('controllerchange', () => { if (controllata) versioneNuova(); controllata = true; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && document.getElementById('avviso-versione')) ricarica(); });
  window.addEventListener('load', () => {
    sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const controlla = () => { if (navigator.onLine !== false) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') controlla(); });
      setInterval(controlla, 30 * 60 * 1000);
    }).catch(() => {});
  });
})();
(function () {
  // Chiede al browser di non cancellare i dati della scheda quando manca spazio
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
