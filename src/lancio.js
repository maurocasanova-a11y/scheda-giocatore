'use strict';
// Lancio di un incantesimo da una scheda collegata dal vivo, comune a tutti i regolamenti: durata scritta nel catalogo → round,
// finestra «su chi lo lanci?», dati da mandare al master (che lo mette nel tracker con pf1.lancioDalVivo).
(function () {
  const pulisci = (s) => String(s ?? '').split('|')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’]/g, '\'').toLowerCase().trim();
  const num = (v) => Number(v) || 0;
  const UNITA = [[/^round/, 'round', 1], [/^minut/, 'minuti', 10], [/^or[ae]/, 'ore', 600], [/^giorn/, 'giorni', 14400], [/^settiman/, 'settimane', 100800]];
  const U = '(round|minut\\w*|or[ae]|giorn\\w*|settiman\\w*)\\b';
  const MASSIMO = 100000; // circa una settimana: oltre non serve nel tracker

  // Durata di un incantesimo: { round, valore, unita, inRound } se a tempo, { libera: true } se la chiude il master
  // (concentrazione, mantenuto, «vedi testo»…), {} se istantaneo o lungo giorni.
  // In D&D e Pathfinder 2 un minuto sono 10 round contati uno a uno, con gli avvisi di scadenza.
  function durata(testo, livello = 1, sistema = '') {
    const t = pulisci(testo);
    const liv = Math.max(1, num(livello));
    if (!t || /^istantan\w*\s*(;.*)?$/.test(t) || /^fino alla fine del (tuo )?turno( attuale)?$/.test(t) || /preparativi|rifocalizz|permanente|\bann[oi]\b|\bmes[ei]\b|mezzanotte/.test(t)) return {};
    const fatta = (valore, parola) => {
      const [, unita, r] = UNITA.find(([re]) => re.test(parola));
      const round = Math.round(valore * r);
      if (!(round >= 1) || round > MASSIMO) return {};
      const breve = sistema === 'dnd' && round <= 10;
      return breve || unita === 'round' ? { round, valore: round, unita: 'round', inRound: true } : { round, valore, unita, inRound: false };
    };
    // Finisce quando ci si smette di concentrare: non si sa prima
    if (/concentrazione\s*\+/.test(t)) return { libera: true };
    if (/^fino all'inizio del tuo (prossimo turno|turno successivo)/.test(t)) return fatta(1, 'round');
    if (/^fino alla fine del (tuo )?(prossimo turno|turno successivo)/.test(t)) return fatta(/bersaglio/.test(t) ? 1 : 2, 'round');
    let m;
    if ((m = t.match(/(\d+)\s*(?:round\s*)?(?:\+|piu)\s*(\d+)\s*round\s*(?:\/|ogni)\s*(\d+)?\s*livell/))) return fatta(num(m[1]) + num(m[2]) * Math.floor(liv / (num(m[3]) || 1)), 'round');
    if ((m = t.match(new RegExp(`(\\d+)\\s*${U}\\s*/\\s*(\\d+)?\\s*livell`)))) return fatta(num(m[1]) * Math.max(1, Math.floor(liv / (num(m[3]) || 1))), m[2]);
    if ((m = t.match(new RegExp(`(\\d+d\\d+(?:\\s*[+-]\\s*\\d+)?)\\s*${U}`)))) {
      try { return { ...fatta(Math.max(1, window.Dadi.tira(m[1].replace(/\s/g, '')).totale), m[2]), tirata: true }; } catch { return { libera: true }; }
    }
    if ((m = t.match(new RegExp(`(\\d+)\\s*${U}`)))) return fatta(num(m[1]), m[2]);
    return { libera: true };
  }
  const testoDurata = (d) => (!d.round ? '' : d.valore === 1 ? `1 ${{ round: 'round', minuti: 'minuto', ore: 'ora', giorni: 'giorno', settimane: 'settimana' }[d.unita]}` : `${d.valore} ${d.unita}`);

  // Combattenti divisi per parte: prima chi sta con i giocatori, poi nemici e sconosciuti (un master con una versione vecchia non dice la parte)
  function gruppi(possibili, voce) {
    const g = [['🛡 Alleati', possibili.filter((x) => x.parte === 'alleato')], [possibili.some((x) => x.parte) ? '👹 Nemici e sconosciuti' : 'Combattenti', possibili.filter((x) => x.parte !== 'alleato')]];
    return g.filter(([, l]) => l.length).map(([titolo, l]) => `<h4 class="lb-gruppo">${titolo}</h4><div class="riv-griglia lb-griglia">${l.map(voce).join('')}</div>`).join('');
  }
  // Bersaglio di un attacco (uno solo: basta toccarlo) o di danni e cure (anche più d'uno). fatto(ids): [] = senza bersaglio
  function scegli(ctx, { titolo, nota = '', possibili, mio = '', scelti = [], molti = false }, fatto) {
    const { esc, norm } = ctx;
    document.getElementById('st-overlay')?.remove();
    const sono = (x) => norm(x.nome) === norm(mio);
    const etichetta = (x) => `${esc(x.nome)}${sono(x) ? ' (me)' : ''}${x.giu ? ' <small class="muto">a terra</small>' : ''}`;
    const voce = (x) => (molti ? `<label class="riv lb-voce"><input type="checkbox" name="lb-bersaglio" value="${esc(x.id)}" ${scelti.includes(x.id) ? 'checked' : ''}> ${etichetta(x)}</label>`
      : `<button type="button" class="lb-uno${scelti.includes(x.id) ? ' acceso' : ''}" data-lb="${esc(x.id)}">${etichetta(x)}</button>`);
    const ov = document.createElement('div');
    ov.id = 'st-overlay';
    ov.innerHTML = `<div class="info-box ia-box" role="dialog" aria-label="${esc(titolo)}">
      <div class="info-testa"><h2>🎯 ${esc(titolo)}</h2><button class="btn-x" data-lb-fai="annulla" title="Annulla">×</button></div>
      <div class="info-corpo">${nota ? `<p class="muto">${esc(nota)}</p>` : ''}${gruppi(possibili, voce)}
        <div class="pf-piede">${molti ? '<button class="primario" data-lb-fai="ok">Conferma</button>' : ''}<button data-lb-fai="nessuno">Senza bersaglio</button></div></div></div>`;
    ov.addEventListener('click', (e) => {
      const uno = e.target.closest('[data-lb]')?.dataset.lb, fai = e.target === ov ? 'annulla' : e.target.closest('[data-lb-fai]')?.dataset.lbFai;
      if (!uno && !fai) return;
      e.stopPropagation();
      const ids = uno ? [uno] : fai === 'ok' ? [...ov.querySelectorAll('input:checked')].map((x) => x.value) : [];
      ov.remove();
      if (fai !== 'annulla') fatto(ids);
    });
    document.body.appendChild(ov);
  }

  // Finestra con i combattenti visibili: alla conferma si ripete l'azione della scheda con i bersagli scelti
  function apri(ctx, p, { nome, azione, dataset, possibili, raggio = '', durataTesto = '', io = false }) {
    const { esc, norm } = ctx;
    document.getElementById('st-overlay')?.remove();
    const mio = norm(p.nome || '');
    const voce = (id, n, sel) => `<label class="riv lb-voce"><input type="checkbox" name="lb-bersaglio" value="${esc(id)}" ${sel ? 'checked' : ''}> ${esc(n)}</label>`;
    const ov = document.createElement('div');
    ov.id = 'st-overlay';
    ov.innerHTML = `<div class="info-box ia-box" role="dialog" aria-label="Bersagli di ${esc(nome)}">
      <div class="info-testa"><h2>✨ ${esc(nome)}</h2><button class="btn-x" data-azione="lancio-chiudi" title="Annulla">×</button></div>
      <div class="info-corpo">
        <p class="muto">Su chi lo lanci? Il master lo vede nel tracker e l'azione compare sullo schermo del tavolo.${raggio ? ` Gittata: ${esc(raggio)}.` : ''}${durataTesto ? ` Dura ${esc(durataTesto)}.` : ''}</p>
        <div class="riv-griglia lb-griglia">${voce('io', `${p.nome || 'Me stesso'} (me)`, io)}</div>
        ${gruppi(possibili.filter((x) => norm(x.nome) !== mio), (x) => voce(x.id, x.nome, false))}
        <div class="pf-piede"><button class="primario" data-azione="lancio-ok">✨ Lancia</button>
          <button class="btn-piccolo" data-azione="lancio-tutti" title="Spunta tutti i combattenti">Tutti</button>
          <button class="btn-piccolo" data-azione="lancio-ok" data-nessuno="1" title="Per esempio su un punto o su un oggetto">Senza bersaglio</button>
          <button data-azione="lancio-chiudi">Annulla</button></div>
      </div></div>`;
    ov.lancio = { azione, dataset: { ...dataset } };
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    // «Me stesso» proposto dall'app lascia il posto al primo bersaglio scelto; se lo spunta il giocatore, resta
    let proposto = io;
    ov.addEventListener('change', (e) => {
      const me = ov.querySelector('input[value="io"]');
      if (proposto && e.target !== me && e.target.checked && me) me.checked = false;
      proposto = false;
    });
  }
  // Azioni della finestra; «tutte» è l'elenco delle azioni dell'app, «toast» il suo avviso
  const azioni = (tutte, toast) => ({
    'lancio-chiudi'() { document.getElementById('st-overlay')?.remove(); },
    'lancio-tutti'() { for (const x of document.querySelectorAll('#st-overlay input[name=lb-bersaglio]')) x.checked = true; },
    'lancio-ok'(el) {
      const ov = document.getElementById('st-overlay');
      if (!ov?.lancio) return;
      const scelti = el.dataset.nessuno ? [] : [...ov.querySelectorAll('input[name=lb-bersaglio]:checked')].map((x) => x.value);
      if (!scelti.length && !el.dataset.nessuno) { toast('Scegli almeno un bersaglio, o «Senza bersaglio»', 'errore'); return; }
      const { azione, dataset } = ov.lancio;
      ov.remove();
      tutte[azione]({ dataset: { ...dataset, conferma: '1', bersagli: scelti.join(',') }, closest: () => null });
    },
  });

  // Da chiamare nell'azione «lancia» di una scheda, dopo aver controllato gli slot e prima di usarli.
  //   s: { nome, voce: { durata, gittata } del catalogo o null, livello (dell'incantatore), sistema, conc }
  // Restituisce null se si è aperta la scelta dei bersagli (l'azione si ferma e riparte alla conferma), altrimenti
  // { su, dur, extra }: testo dei bersagli e della durata per l'avviso, e i dati per il master (terzo parametro di toast)
  function prepara(ctx, p, el, azione, s) {
    const d = s.voce ? durata(s.voce.durata, s.livello, s.sistema) : {};
    const dt = testoDurata(d);
    const dur = dt ? ` · ⏱ ${dt}` : '';
    const possibili = ctx.bersagliDalVivo ? ctx.bersagliDalVivo() : null;
    if (!possibili) return { su: '', dur, extra: {} };
    const raggio = String(s.voce?.gittata || '').replace(/[;\s]+$/, '');
    const personale = /^(personale|incantatore)$/i.test(raggio);
    if (!el.dataset.conferma && !personale) { apri(ctx, p, { nome: s.nome, azione, dataset: el.dataset, possibili, raggio, durataTesto: dt }); return null; }
    const bersagli = personale ? ['io'] : String(el.dataset.bersagli || '').split(',').filter(Boolean).slice(0, 20);
    const lancio = { nome: String(s.nome || 'Incantesimo').slice(0, 80), bersagli, raggio, durata: String(s.voce?.durata || '').split('|')[0],
      ...(d.round ? { round: d.round, inRound: d.inRound } : {}), ...(d.libera ? { libera: true } : {}), ...(s.voce ? {} : { sconosciuto: true }), ...(s.conc ? { conc: true } : {}) };
    return { su: bersagli.length ? ` su ${ctx.esc(bersagli.map((b) => (b === 'io' ? 'sé' : possibili.find((x) => x.id === b)?.nome || '?')).join(', '))}` : '', dur, extra: { lancio } };
  }
  window.Lancio = { scegli, durata, testoDurata, apri, azioni, prepara };
})();
