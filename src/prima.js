'use strict';
// «Prima della sessione»: la pagina della campagna da guardare cinque minuti prima di giocare. Raccoglie ciò che c'è già
// (ultimo resoconto, stato del gruppo, scontri preparati, PNG nominati di recente) e dice cosa è rimasto in sospeso.
// Di suo salva solo, nella campagna, c.serata = { cose: [{ id, testo, fatta }], appunti, png: [id] }.
// Creato da src/app.js, che passa le sue funzioni in «ctx»; non cambia mai schede, diario e scontri.
window.creaPrima = function creaPrima(ctx) {
  const { esc, uid } = ctx;
  const serata = (c) => {
    const s = c.serata && typeof c.serata === 'object' ? c.serata : (c.serata = {});
    if (!Array.isArray(s.cose)) s.cose = [];
    if (!Array.isArray(s.png)) s.png = [];
    return s;
  };
  const scritta = (s) => !!String(s.testo || '').trim();
  const DA_COMPLETARE = /^\s*\*Da completare\b/m; // lasciato dalla bozza di fine scontro (src/riassunto-scontro.js)

  // Stato di un personaggio: { pf, pfMax, altri: [[etichetta, valore]], segni: [testi da ricordare], basso }; calcoli delle schede
  function stato(p) {
    const out = { pf: '', pfMax: 0, altri: [], segni: [], basso: false, sale: 0 };
    const i = ctx.info(p);
    if (!i?.scheda) return out;
    Object.assign(out, { pf: i.pf, pfMax: i.pfMax, basso: i.pfMax > 0 && i.pf <= i.pfMax / 2 });
    const s = i.s || {};
    out.altri.push(i.scheda === 'sf' ? ['CAE/CAC', `${i.ca}/${i.cac}`] : ['CA', i.ca]);
    if (i.scheda === 'sf') { out.altri.push(['PS', `${i.ps}/${i.psMax}`]); out.altri.push(['PR', `${s.prAtt}/${s.prMax}`]); }
    const perc = ctx.percezione(p, i);
    if (perc != null && Number.isFinite(perc)) out.altri.push(i.scheda === 'dnd' ? ['Percezione passiva', perc] : ['Percezione', (perc >= 0 ? '+' : '') + perc]);
    if (i.pfMax > 0 && i.pf < i.pfMax) out.segni.push(`ferito: −${i.pfMax - i.pf} PF`);
    if (s.ferito?.nome) out.segni.push(s.ferito.nome);
    if (s.morente > 0) out.segni.push(`Morente ${s.morente}`);
    if (typeof s.ferito === 'number' && s.ferito > 0) out.segni.push(`Ferito ${s.ferito}`);
    out.segni.push(...(s.condizioni || []));
    const bonus = i.scheda === 'pf1' ? i.c?.bonusAttivi : s.bonusAttivi;
    if (bonus?.length) out.segni.push(`bonus accesi: ${bonus.join(', ')}`);
    const e = window.Esperienza.stato(p, i.scheda);
    if (e?.sale) out.sale = e.livello + 1;
    return out;
  }

  // PNG da avere sottomano: scelti dal master, negli scontri da giocare, nominati nelle ultime due sessioni
  function pngDaRicordare(c, recenti) {
    const pers = ctx.personaggiDi(c.id);
    const perche = new Map();
    const agg = (id, motivo) => { const p = pers.find((x) => x.id === id); if (p && p.tipo === 'PNG') { if (!perche.has(id)) perche.set(id, []); perche.get(id).push(motivo); } };
    for (const id of serata(c).png) agg(id, '📌 scelto da te');
    for (const s of c.scontri || []) if (!s.giocato) for (const id of s.png || []) agg(id, `nello scontro «${s.nome || 'senza nome'}»`);
    for (const s of recenti) for (const id of ctx.contaCitazioni(s.testo, pers).keys()) agg(id, `sessione #${s.numero}`);
    return [...perche].map(([id, motivi]) => ({ p: pers.find((x) => x.id === id), motivi }));
  }

  // Cose rimaste in sospeso: [{ testo (HTML), vai, dove }]
  function sospesi(c, ss, gruppo) {
    const out = [];
    const inc = c.incontro;
    const combat = `#/campagna/${c.id}/combattimento`;
    if (inc?.fase) out.push({ testo: `⚔ C'è uno scontro ancora in corso${inc.round ? ` (round ${esc(inc.round)})` : ''}`, vai: combat, dove: 'Apri' });
    else if (inc?.combattenti?.some((x) => !x.pgId && !x.compagnoId)) out.push({ testo: '⚔ Nel tracker ci sono già dei mostri: uno scontro pronto o rimasto lì', vai: combat, dove: 'Guarda' });
    const ultima = ss[ss.length - 1];
    if (ultima && !scritta(ultima)) out.push({ testo: `📝 La sessione #${esc(ultima.numero)} non ha ancora il resoconto`, vai: `#/sessione/${ultima.id}/modifica`, dove: 'Scrivi' });
    for (const s of ss.slice(-3)) if (DA_COMPLETARE.test(s.testo || '')) out.push({ testo: `📝 Nella sessione #${esc(s.numero)} c'è una bozza da completare`, vai: `#/sessione/${s.id}/modifica`, dove: 'Completa' });
    for (const { p, st } of gruppo) if (st.sale) out.push({ testo: `⬆ <b>${esc(p.nome)}</b> può salire al ${st.sale}° livello`, vai: `#/personaggio/${p.id}`, dove: 'Scheda' });
    const ultimaScritta = [...ss].reverse().find(scritta);
    const ignoti = ultimaScritta ? ctx.citazioniIgnote(ultimaScritta.testo, ctx.personaggiDi(c.id)) : [];
    if (ignoti.length) out.push({ testo: `🎭 Nominati nell'ultimo resoconto ma senza scheda: ${esc(ignoti.join(', '))}`, vai: `#/sessione/${ultimaScritta.id}`, dove: 'Crea' });
    return out;
  }

  function vista(c) {
    const s = serata(c);
    const pers = ctx.personaggiDi(c.id);
    const ss = ctx.sessioniDi(c.id);
    const ultima = [...ss].reverse().find(scritta);
    const recenti = ss.filter(scritta).slice(-2);
    const gruppo = pers.filter((p) => p.tipo === 'PG').sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((p) => ({ p, st: stato(p) }));
    const attr = `data-campagna="${c.id}"`;

    const cose = s.cose.map((x) => `<div class="prima-cosa${x.fatta ? ' fatta' : ''}"><label><input type="checkbox" data-azione="prima-fatta" ${attr} data-id="${x.id}" ${x.fatta ? 'checked' : ''}> <span>${esc(x.testo)}</span></label><button class="btn-x" data-azione="prima-cosa-x" ${attr} data-id="${x.id}" title="Togli">×</button></div>`).join('');
    const aperte = sospesi(c, ss, gruppo);
    const inAttesa = aperte.map((x) => `<div class="prima-sospeso"><span>${x.testo}</span><a class="btn-piccolo" href="${esc(x.vai)}">${x.dove}</a></div>`).join('');

    const precedenti = ss.filter((x) => scritta(x) && x !== ultima).slice(-3).reverse();
    const racconto = ultima ? `<div class="prima-titolo"><a href="#/sessione/${ultima.id}"><b>#${esc(ultima.numero)} ${esc(ctx.titoloSessione(ultima))}</b></a> <span class="muto">${esc(ctx.fmtData(ultima.data))}</span></div>
        <div class="prima-racconto" tabindex="0" aria-label="Ultimo resoconto">${ctx.renderTesto(ultima.testo, pers, '', c.id)}</div>
        ${precedenti.length ? `<div class="muto prima-prima">Prima ancora: ${precedenti.map((x) => `<a href="#/sessione/${x.id}">#${esc(x.numero)} ${esc(ctx.titoloSessione(x))}</a>`).join(' · ')}</div>` : ''}`
      : '<p class="muto">Nessun resoconto ancora: dopo la prima partita qui trovi dove eravate rimasti.</p>';

    const schede = gruppo.map(({ p, st }) => `<a class="prima-pg" href="#/personaggio/${p.id}"><span class="ritratto ritratto-piccolo">${ctx.ritratto(p)}</span>
        <span class="prima-pg-testo"><span><b>${esc(p.nome)}</b>${p.giocatore ? ` <span class="muto">(${esc(p.giocatore)})</span>` : ''}</span><small class="muto">${esc(ctx.identita(p))}</small>
        ${st.pfMax > 0 ? `<span class="prima-valori"><span>PF <b class="${st.basso ? 'cm-meno' : ''}">${esc(st.pf)}/${esc(st.pfMax)}</b></span>${st.altri.map(([k, v]) => `<span>${k} <b>${esc(v)}</b></span>`).join('')}</span>` : ''}
        ${st.segni.length ? `<span class="prima-segni">${esc(st.segni.join(' · '))}</span>` : ''}</span></a>`).join('');

    const scontri = ctx.scontri(c);
    const daGiocare = scontri.filter((x) => !x.s.giocato);
    const giocati = scontri.filter((x) => x.s.giocato);
    const righe = daGiocare.map(({ s: x, chi, peso }) => {
      const a = `data-camp="${c.id}" data-sc-id="${x.id}" data-vai="1"`;
      return `<div class="sc-riga"><div class="sc-testo"><b>${esc(x.nome || 'Scontro senza nome')}</b><div class="muto">${esc(chi || 'ancora vuoto')}</div>${x.note ? `<div class="sc-appunti">${esc(x.note)}</div>` : ''}${peso}</div>
        <div class="sc-tasti"><button class="btn-piccolo" data-azione="sc-gioca" ${a} ${chi ? '' : 'disabled'} title="Apre il combattimento e ti fa scegliere chi schierare">▶ Metti in campo</button><button class="btn-piccolo" data-azione="sc-modifica" ${a}>✏ Modifica</button></div></div>`;
    }).join('');

    const png = pngDaRicordare(c, recenti);
    const altri = pers.filter((p) => p.tipo === 'PNG' && !s.png.includes(p.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    const righePng = png.map(({ p, motivi }) => {
      const note = String(p.note || '').replace(/\s+/g, ' ').trim();
      return `<div class="prima-png"><div><a href="#/personaggio/${p.id}"><b>${esc(p.nome)}</b></a>${p.ruolo ? ` <span>${esc(p.ruolo)}</span>` : ''} <small class="muto">${esc(motivi.join(' · '))}</small>${note ? `<div class="muto">${esc(note.length > 220 ? note.slice(0, 220) + '…' : note)}</div>` : ''}</div>
        ${s.png.includes(p.id) ? `<button class="btn-x" data-azione="prima-png-x" ${attr} data-id="${p.id}" title="Togli dai PNG scelti per stasera">×</button>` : ''}</div>`;
    }).join('');

    const oggi = ctx.calendario?.(c) || '', missioni = ctx.missioni?.(c) || '';
    return `<div class="prima">
      ${inAttesa ? `<section class="pannello prima-largo"><h3>Da sistemare prima di giocare</h3>${inAttesa}</section>` : ''}
      <section class="pannello prima-largo"><h3>Dove eravamo rimasti</h3>${racconto}</section>
      <section class="pannello"><h3>Per stasera</h3>
        ${cose || '<p class="muto">Scrivi qui cosa non dimenticare: la lettera da consegnare, il nome dell\'oste, la trappola nella sala.</p>'}
        <form class="riga-form" data-form="prima-cosa" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input id="prima-nuova" name="testo" placeholder="Da non dimenticare…" required><button>+ Aggiungi</button></form>
        ${s.cose.some((x) => x.fatta) ? `<button class="btn-piccolo" data-azione="prima-pulisci" ${attr}>Togli quelle fatte (${s.cose.filter((x) => x.fatta).length})</button>` : ''}
        <label class="prima-appunti">Appunti liberi <textarea rows="6" data-prima="${c.id}" placeholder="Come comincia la serata, dove possono andare, cosa succede se…">${esc(s.appunti || '')}</textarea></label></section>
      ${missioni ? `<section class="pannello"><h3><a href="#/campagna/${c.id}/missioni">Missioni aperte</a></h3>${missioni}</section>` : ''}
      ${oggi ? `<section class="pannello"><h3><a href="#/campagna/${c.id}/calendario">Nel mondo di gioco</a></h3>${oggi}</section>` : ''}
      <section class="pannello"><h3>Il gruppo <small class="muto">${gruppo.length || ''}</small></h3>${schede || `<p class="muto">Nessun PG: aggiungili nella scheda <a href="#/campagna/${c.id}/personaggi">Personaggi</a>.</p>`}</section>
      <section class="pannello"><h3>Scontri pronti <small class="muto">${daGiocare.length || ''}</small></h3>${righe || '<p class="muto">Nessuno scontro ancora da giocare.</p>'}
        <div class="pf-piede"><button class="btn-piccolo" data-azione="sc-nuovo" data-camp="${c.id}" data-vai="1">+ Prepara uno scontro</button></div>
        ${giocati.length ? `<details class="muto"><summary>Già giocati: ${giocati.length}</summary>${giocati.map(({ s: x }) => `<div>${esc(x.nome || 'senza nome')} · ${esc(x.giocato)}</div>`).join('')}</details>` : ''}</section>
      <section class="pannello"><h3>PNG da avere in mente <small class="muto">${png.length || ''}</small></h3>${righePng || '<p class="muto">Qui compaiono i PNG nominati nelle ultime due sessioni e quelli degli scontri pronti.</p>'}
        ${altri.length ? `<label class="prima-scelta"><span class="muto">📌 Aggiungi</span> <select data-prima-png="${c.id}"><option value="">scegli un PNG…</option>${altri.map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</select></label>` : ''}</section>
    </div>`;
  }

  const fine = () => { ctx.salva(); ctx.render(); };
  const di = (el) => { const c = ctx.campagna(el.dataset.campagna); return c ? serata(c) : null; };
  const azioni = {
    'prima-fatta'(el) { const x = di(el)?.cose.find((y) => y.id === el.dataset.id); if (x) { x.fatta = !x.fatta; fine(); } },
    'prima-cosa-x'(el) { const s = di(el); if (s) { s.cose = s.cose.filter((x) => x.id !== el.dataset.id); fine(); } },
    'prima-pulisci'(el) { const s = di(el); if (s) { s.cose = s.cose.filter((x) => !x.fatta); fine(); } },
    'prima-png-x'(el) { const s = di(el); if (s) { s.png = s.png.filter((x) => x !== el.dataset.id); fine(); } },
  };
  const moduli = {
    'prima-cosa'(f) {
      const c = ctx.campagna(f.get('campagna'));
      const testo = String(f.get('testo') || '').trim();
      if (!c || !testo) return;
      serata(c).cose.push({ id: uid(), testo, fatta: false });
      fine();
      document.getElementById('prima-nuova')?.focus(); // pronti per la prossima
    },
  };
  return {
    vista, azioni, moduli, stato, sospesi,
    input(el) {
      if (!el.dataset.prima) return false;
      const c = ctx.campagna(el.dataset.prima);
      if (c) { serata(c).appunti = el.value; ctx.salva(); }
      return true;
    },
    change(el) {
      if (el.dataset.prima) return true;
      if (!el.dataset.primaPng) return false;
      const c = ctx.campagna(el.dataset.primaPng);
      if (c && el.value && !serata(c).png.includes(el.value)) { serata(c).png.push(el.value); fine(); }
      return true;
    },
  };
};
