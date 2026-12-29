'use strict';
// Barre del tracker sotto i combattenti (aggiungi, scontri preparati, sessione dal vivo, musica, Audio Forge) nell'ordine scelto dall'utente,
// con ▲ ▼ o trascinando ⠿. L'ordine vale per tutte le campagne, su questo dispositivo.
window.Fasce = (() => {
  const CHIAVE = 'ordine-tracker', BASE = ['aggiungi', 'scontri', 'vivo', 'musica', 'forge'];
  const NOMI = { aggiungi: 'Aggiungi al combattimento', scontri: 'Scontri preparati', vivo: 'Campagna online (ID)', musica: 'Musica', forge: 'Audio Forge' };
  let ridisegna = () => {}, memoria = null;
  const leggi = () => {
    let s = memoria;
    try { s = JSON.parse(localStorage.getItem(CHIAVE)) || s; } catch { /* vale quello in memoria */ }
    return Array.isArray(s) ? s : [];
  };
  // Ordine completo: quello salvato; una barra nuova sta dopo quella che la precede di base
  function ordine(salvato = leggi()) {
    const out = [...new Set(salvato.filter((k) => BASE.includes(k)))];
    BASE.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(BASE[i - 1]) + 1 : 0, 0, k); });
    return out;
  }
  function salva(o) {
    memoria = o.join() === BASE.join() ? null : o;
    try { if (memoria) localStorage.setItem(CHIAVE, JSON.stringify(memoria)); else localStorage.removeItem(CHIAVE); } catch { /* solo per ora */ }
  }
  // Mette k prima (o dopo) di un'altra barra
  function accanto(o, k, altra, dopo) {
    if (k === altra || !o.includes(k) || !o.includes(altra)) return o;
    const r = o.filter((x) => x !== k);
    r.splice(r.indexOf(altra) + (dopo ? 1 : 0), 0, k);
    return r;
  }
  // voci: { chiave: html }; quelle vuote non si mostrano (e non contano per ▲ ▼)
  function disponi(voci) {
    const o = ordine().filter((k) => voci[k]), cambiato = leggi().length > 0;
    return o.map((k, i) => `<div class="inc-fascia" data-fascia="${k}">${voci[k]}<span class="blocco-comandi fascia-comandi">
        ${i === 0 && cambiato ? '<button class="btn-mini" data-azione="fascia-base" title="Rimetti le barre nell\'ordine di partenza" aria-label="Ordine di partenza">↺</button>' : ''}
        <span class="blocco-maniglia" draggable="true" data-fascia-trascina="${k}" title="Trascina per spostare la barra">⠿</span>
        <button class="btn-mini" data-azione="fascia-sposta" data-k="${k}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Sposta su" aria-label="Sposta su: ${NOMI[k]}">▲</button>
        <button class="btn-mini" data-azione="fascia-sposta" data-k="${k}" data-d="1" ${i === o.length - 1 ? 'disabled' : ''} title="Sposta giù" aria-label="Sposta giù: ${NOMI[k]}">▼</button></span></div>`).join('');
  }
  const azioni = {
    'fascia-sposta'(el) {
      const k = el.dataset.k, d = Number(el.dataset.d);
      const vis = [...document.querySelectorAll('[data-fascia]')].map((x) => x.dataset.fascia), altra = vis[vis.indexOf(k) + d];
      if (!altra) return;
      salva(accanto(ordine(), k, altra, d > 0));
      ridisegna();
      const t = [...document.querySelectorAll(`[data-fascia="${k}"] [data-azione="fascia-sposta"]`)];
      (t.find((x) => x.dataset.d === String(d) && !x.disabled) || t.find((x) => !x.disabled))?.focus({ preventScroll: true });
    },
    'fascia-base'() { salva(BASE); ridisegna(); },
  };
  let presa = null;
  const pulisci = () => document.querySelectorAll('.inc-fascia').forEach((x) => x.classList.remove('blocco-sopra', 'blocco-sotto', 'blocco-in-volo'));
  function inizia(render) {
    ridisegna = render;
    document.addEventListener('dragstart', (e) => {
      const m = e.target.closest?.('[data-fascia-trascina]');
      if (!m) return;
      presa = m.dataset.fasciaTrascina;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', presa);
      m.closest('.inc-fascia').classList.add('blocco-in-volo');
    });
    document.addEventListener('dragover', (e) => {
      const t = presa && e.target.closest?.('[data-fascia]');
      if (!t || t.dataset.fascia === presa) return;
      e.preventDefault();
      const r = t.getBoundingClientRect(), sopra = e.clientY < r.top + r.height / 2;
      document.querySelectorAll('.inc-fascia').forEach((x) => { x.classList.toggle('blocco-sopra', x === t && sopra); x.classList.toggle('blocco-sotto', x === t && !sopra); });
    });
    document.addEventListener('drop', (e) => {
      const k = presa, t = k && e.target.closest?.('[data-fascia]');
      presa = null;
      if (!k) return;
      const dopo = !!t?.classList.contains('blocco-sotto');
      pulisci();
      if (!t || t.dataset.fascia === k) return;
      e.preventDefault();
      salva(accanto(ordine(), k, t.dataset.fascia, dopo));
      ridisegna();
    });
    document.addEventListener('dragend', () => { if (presa) { presa = null; pulisci(); } });
  }
  return { inizia, disponi, azioni, ordine, accanto };
})();
