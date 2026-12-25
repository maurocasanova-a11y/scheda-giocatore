'use strict';
// Abilità in lettura (Pathfinder 1, D&D 5e, Starfinder): si vedono nome, dettaglio e totale; le caselle per gradi,
// bonus e spunte compaiono solo con «Modifica». Il tasto e i filtri valgono per tutte le schede, su questo dispositivo.
(function () {
  const CHIAVE = 'cdm-abilita-solo';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => Number(v) || 0;
  let inModifica = false;
  let solo = false;
  try { solo = localStorage.getItem(CHIAVE) === '1'; } catch { /* memoria non disponibile */ }

  const classi = () => `pf-griglia-abil abil-vista${inModifica ? ' modifica' : ''}${solo ? ' solo' : ''}`;
  const testoGradi = (gradi, varie) => [n(gradi) ? `${n(gradi)} ${n(gradi) === 1 ? 'grado' : 'gradi'}` : '', n(varie) ? `${n(varie) > 0 ? '+' : '−'}${Math.abs(n(varie))} vari` : ''].filter(Boolean).join(' · ');
  // Testo piccolo sotto il nome (gradi e bonus vari), aggiornato mentre si scrive nelle caselle
  const dettaglio = (gradi, varie) => `<small class="abil-det muto">${esc(testoGradi(gradi, varie))}</small>`;
  // Barra sopra l'elenco: legenda, filtro e tasto Modifica. restano = gradi ancora da assegnare
  function barra({ filtro = 'Con gradi', legenda = '', restano = 0 } = {}) {
    return `<div class="abil-barra${inModifica ? ' modifica' : ''}">
      <span class="abil-filtri" role="group" aria-label="Quali abilità mostrare"><button type="button" data-abil-solo="0" aria-pressed="${!solo}">Tutte</button><button type="button" data-abil-solo="1" aria-pressed="${solo}">${esc(filtro)}</button></span>
      <small class="abil-legenda muto">${legenda}</small>
      ${restano > 0 ? `<small class="abil-restano">${restano} grad${restano === 1 ? 'o' : 'i'} da assegnare</small>` : ''}
      <button type="button" class="btn-piccolo abil-modifica" data-abil-modifica>${inModifica ? '✓ Fatto' : '✏️ Modifica'}</button></div>`;
  }
  function aggiorna() {
    for (const g of document.querySelectorAll('.abil-vista')) { g.classList.toggle('modifica', inModifica); g.classList.toggle('solo', solo); }
    for (const b of document.querySelectorAll('.abil-barra')) {
      b.classList.toggle('modifica', inModifica);
      b.querySelector('[data-abil-modifica]').textContent = inModifica ? '✓ Fatto' : '✏️ Modifica';
      for (const f of b.querySelectorAll('[data-abil-solo]')) f.setAttribute('aria-pressed', String((f.dataset.abilSolo === '1') === solo));
    }
  }
  const modifica = (si) => { inModifica = !!si; if (typeof document !== 'undefined') aggiorna(); };
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', (e) => {
      if (e.target.closest?.('[data-abil-modifica]')) { modifica(!inModifica); return; }
      const f = e.target.closest?.('[data-abil-solo]');
      if (!f) return;
      solo = f.dataset.abilSolo === '1';
      try { localStorage.setItem(CHIAVE, solo ? '1' : '0'); } catch { /* memoria non disponibile */ }
      aggiorna();
    });
    document.addEventListener('input', (e) => {
      const riga = e.target.closest?.('.abil-vista .pf-abil');
      const det = riga?.querySelector('.abil-det');
      if (!det) return;
      const casella = (campo) => riga.querySelector(`input[data-pf1$="|${campo}"], input[data-dnd$="|${campo}"], input[data-sf$="|${campo}"]`);
      const gradi = casella('gradi');
      det.textContent = testoGradi(gradi?.value, casella('varie')?.value);
      if (gradi) riga.classList.toggle('senza', !n(gradi.value));
    });
  }
  window.VistaAbilita = { classi, barra, dettaglio, testoGradi, modifica };
})();
