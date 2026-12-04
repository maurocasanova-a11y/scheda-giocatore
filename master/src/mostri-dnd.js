'use strict';
// D&D 5ª edizione: capacità dei mostri nel combattimento (multiattacco, soffi e ricariche, usi al giorno, azioni e resistenze
// leggendarie, rigenerazione, raggi oculari, incantesimi). I dati sono nel campo 24 del bestiario (vedi src/dnd-mostri-manuale.js);
// qui solo regole e disegno, senza stato proprio: quello che il mostro ha già usato sta sul combattente, in cb.md:
//   u = usi spesi per chiave, r = capacità scariche, l = azioni leggendarie spese nel round.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const segno = (x) => (x < 0 ? `−${-x}` : `+${x}`);
  const CAR = ['For', 'Des', 'Cos', 'Int', 'Sag', 'Car'];
  const extra = (m) => (m && m[24] && typeof m[24] === 'object' ? m[24] : null);
  const stato = (cb) => { cb.md = cb.md || {}; cb.md.u = cb.md.u || {}; cb.md.r = cb.md.r || {}; return cb.md; };

  // «1d8+2 perforanti più 2d6 da veleno, 1d10+2 perforanti a due mani» → varianti dei danni, ognuna con tutti i suoi dadi
  function varianti(dettaglio) {
    return String(dettaglio || '').split(/,\s+(?=(?:oppure\s+)?\d)/).map((t) => {
      const testo = t.replace(/^oppure\s+/, '').trim();
      const parti = [...testo.matchAll(/(?:^|più\s+)(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)(?=\s|$)/g)].map((x) => x[1].replace(/\s/g, ''));
      return { testo, prima: parti[0] || '', resto: parti.slice(1).join('+'), espr: parti.join('+') };
    }).filter((x) => x.espr);
  }
  const dadiDi = (d) => (String(d).match(/^\d+d\d+(?:[+-]\d+)?/) || [])[0] || '';
  const usiMax = (v) => Number((String(v.uso || '').match(/^(\d+)/) || [])[1]) || 0;
  const chiaveRic = (v) => (v.gr ? `gr:${v.gr}` : v.n);
  const ricTesto = (v) => (v.ric >= 6 ? '6' : `${v.ric}–6`);

  // «TS Des CD 21, metà se riesce · cono di 18 m · prono · 1 minuto»
  function regola(v) {
    const p = [];
    if (v.p) p.push(v.p);
    if (v.area) p.push(v.area);
    if (v.ts && v.cd) p.push(`TS ${v.ts} CD ${v.cd}${v.meta ? ' (metà se riesce)' : ''}`);
    if (v.c?.length) p.push(v.c.join(', '));
    if (v.t) p.push(v.t);
    if (v.rip) p.push('ripete il TS a fine turno');
    if (v.fuga) p.push(`CD ${v.fuga} per liberarsi`);
    if (v.pf) p.push(`${v.pf} PF a inizio turno${v.no ? `, non se ha subito danni da ${v.no}` : ''}`);
    return p.join(' · ');
  }

  // ---- Solo testo: finestra «i» e scheda del mostro nella campagna ----
  function testo(m) {
    const x = extra(m);
    if (!x) return '';
    const voce = (v) => `<li><b>${esc(v.n)}</b>${v.ric ? ` <span class="muto">(ricarica ${ricTesto(v)})</span>` : ''}${v.uso ? ` <span class="muto">(${esc(v.uso)})</span>` : ''}${v.costo ? ` <span class="muto">(costa ${v.costo} azioni)</span>` : ''}${[v.s, regola(v), (v.d || []).join(' più '), v.cura ? `cura ${v.cura}` : ''].filter(Boolean).length ? ': ' : ''}${esc([v.s, regola(v), (v.d || []).join(' più '), v.cura ? `cura ${v.cura}` : ''].filter(Boolean).join(' · '))}</li>`;
    const blocco = (titolo, l) => (l?.length ? `<h4>${titolo}</h4><ul class="md-lista">${l.map(voce).join('')}</ul>` : '');
    const dettagli = Object.entries(x.g || {}).map(([n, v]) => ({ n, ...v, s: v.n }));
    return `<div class="md-testo">
      ${x.m ? `<p><b>Multiattacco</b>: ${esc(x.m)}</p>` : ''}
      ${[['Sensi', x.sensi], ['Linguaggi', x.lin], ['Abilità', x.ab]].filter((y) => y[1]).map(([a, b]) => `<p class="muto">${a}: ${esc(b)}</p>`).join('')}
      ${blocco('Tratti', x.t)}${blocco('Effetti degli attacchi', dettagli)}${blocco('Azioni', x.a)}
      ${x.raggi ? `<h4>Raggi oculari (1d10)</h4><ol class="md-lista">${x.raggi.map(voce).join('')}</ol>` : ''}
      ${blocco('Reazioni', x.r)}${x.l ? blocco(`Azioni leggendarie (${x.l[0]} per round)`, x.l.slice(1)) : ''}
      ${(x.i || []).map((i) => `<h4>Incantesimi${i.innati ? ' innati' : ''}</h4><p class="muto">${esc(testaInc(i))}</p><ul class="md-lista">${i.l.map(([liv, slot, nomi]) => `<li><b>${esc(titoloLiv(liv, slot))}</b>: ${esc(nomi.join(', '))}</li>`).join('')}</ul>`).join('')}
    </div>`;
  }
  const testaInc = (i) => [i.solo && `solo in forma ${i.solo}`, i.liv && `incantatore di ${i.liv}° livello`, i.car && `su ${i.car}`, i.cd && `CD ${i.cd}`, i.att && `${segno(i.att)} a colpire`].filter(Boolean).join(' · ');
  const titoloLiv = (liv, slot) => (liv === 0 ? 'Trucchetti' : typeof liv === 'number' ? `${liv}° (${slot} slot)` : liv);

  // ---- Con i pulsanti: dentro la scheda del combattente aperto ----
  // u: { tiro(espr, etichetta, testo, perche), attr }
  function scheda(cb, m, u) {
    const x = extra(m);
    if (!x) return '';
    const s = cb.md || {}, usati = s.u || {}, scariche = s.r || {};
    const com = `data-azione="inc-md" ${u.attr} data-cb="${esc(cb.id)}"`;
    const pallini = (k, max, titolo) => {
      const q = Math.min(max, usati[k] || 0);
      return `<span class="md-pallini" title="${esc(titolo)}">${Array.from({ length: max }, (_, i) => `<button class="md-pallino${i < q ? ' speso' : ''}" ${com} data-k="uso" data-chiave="${esc(k)}" data-i="${i}" data-max="${max}" aria-label="${esc(titolo)}: uso ${i + 1} di ${max}${i < q ? ', speso' : ''}"></button>`).join('')}</span>`;
    };
    const tiri = (v) => (v.d || []).map((d) => { const e = dadiDi(d); return e ? u.tiro(e, `${v.n}`, esc(d), '') : `<small>${esc(d)}</small>`; }).join('')
      + (v.cura ? u.tiro(v.cura, `${v.n}, cura`, `cura ${esc(v.cura)}`, '') : '');
    const voce = (v, tipo) => {
      const max = usiMax(v), k = `${tipo}:${v.n}`;
      const scarica = v.ric && scariche[chiaveRic(v)];
      const ric = v.ric ? `<button class="btn-mini md-ric${scarica ? ' scarica' : ''}" ${com} data-k="ric" data-chiave="${esc(chiaveRic(v))}" data-min="${v.ric}" data-nome="${esc(v.n)}" title="${scarica ? `Usata: a inizio turno si tira da sola, torna con ${ricTesto(v)} sul d6. Clicca per tirare adesso` : `Pronta. Clicca quando la usa: torna con ${ricTesto(v)} sul d6 a inizio turno`}">${scarica ? `scarica · 🎲 ${ricTesto(v)}` : `pronta · ${ricTesto(v)}`}</button>` : '';
      const usi = max ? pallini(k, max, `${v.n}: ${v.uso}`) : v.uso ? `<small class="muto">${esc(v.uso)}</small>` : '';
      const leg = tipo === 'l' ? `<button class="btn-mini" ${com} data-k="leg" data-costo="${v.costo || 1}" data-nome="${esc(v.n)}" data-max="${x.l[0]}"${x.l[0] - (s.l || 0) < (v.costo || 1) ? ' disabled' : ''} title="Usala alla fine del turno di un altro">usa${v.costo > 1 ? ` (${v.costo})` : ''}</button>` : '';
      const rig = v.pf ? `<button class="btn-mini" ${com} data-k="cura" data-q="${v.pf}" data-nome="${esc(v.n)}" title="Aggiunge i PF della rigenerazione">+${v.pf} PF</button>` : '';
      const r = regola(v);
      return `<div class="md-voce"><b>${esc(v.n)}</b>${ric}${usi}${leg}${rig}${tiri(v)}${r ? `<span>${esc(r)}</span>` : ''}${v.s ? `<span class="muto">${esc(v.s)}</span>` : ''}</div>`;
    };
    const gruppo = (titolo, l, tipo, dopo = '') => (l?.length ? `<div class="md-gruppo"><div class="md-titolo">${titolo}${dopo}</div>${l.map((v) => voce(v, tipo)).join('')}</div>` : '');
    // Effetti che accompagnano i colpi: veleni, prese, cadute
    const effetti = Object.entries(x.g || {}).filter(([, v]) => Object.keys(v).some((k) => k !== 'p')).map(([n, v]) => ({ ...v, s: v.n, n }));
    const raggi = x.raggi ? `<div class="md-gruppo"><div class="md-titolo">Raggi oculari ${u.tiro('1d10', 'raggio oculare a caso', '🎲 1d10', 'Quale raggio: il numero è quello dell\'elenco')}</div><ol class="md-raggi">${x.raggi.map((v) => `<li>${voce(v, 'o')}</li>`).join('')}</ol></div>` : '';
    const leg = x.l ? gruppo('Azioni leggendarie', x.l.slice(1), 'l', ` <small class="muto">restano <b>${Math.max(0, x.l[0] - (s.l || 0))}</b> di ${x.l[0]}, tornano a inizio turno</small>`) : '';
    return `<div class="md-scheda">
      ${x.m ? `<div class="md-voce"><b>Multiattacco</b><span>${esc(x.m)}</span></div>` : ''}
      ${gruppo('Con i colpi', effetti, 'g')}${gruppo('Azioni', x.a, 'a')}${raggi}${leg}${gruppo('Reazioni', x.r, 'r')}
      ${(x.i || []).map((i, k) => incantesimi(i, k, m, u, pallini)).join('')}${gruppo('Tratti', x.t, 't')}
      ${[x.sensi, x.lin && `linguaggi: ${x.lin}`, x.ab].filter(Boolean).length ? `<small class="muto">${esc([x.sensi, x.lin && `linguaggi: ${x.lin}`, x.ab].filter(Boolean).join(' · '))}</small>` : ''}
    </div>`;
  }
  const livelli = new Map();
  function livelloDi(nome) {
    if (!livelli.size) for (const i of window.DND_CONTENUTI?.incantesimi || []) livelli.set(i[0], i[1]);
    return livelli.get(nome);
  }
  function incantesimi(i, k, m, u, pallini) {
    const mod = Number(m[18]?.[CAR.indexOf(i.car)]) || 0;
    const righe = i.l.map(([liv, slot, nomi]) => {
      const ogni = typeof liv === 'string' ? Number((liv.match(/^(\d+) al giorno/) || [])[1]) || 0 : 0;
      const voci = nomi.map((nome) => {
        const pulito = nome.replace(/\s*\(.*$/, ''), base = livelloDi(pulito);
        const dadi = base === undefined || !window.DndDanni ? [] : window.DndDanni.tiri(pulito, { base, slot: typeof liv === 'number' && liv ? liv : base, liv: i.liv || Math.max(1, Math.floor(Number(m[1]) || 1)), mod });
        const tasti = dadi.filter((d) => /d\d/.test(d.espr)).map((d) => u.tiro(d.espr, `${nome}${d.nome ? ` (${d.nome})` : ''}`, `${d.colpi ? `${d.colpi}× ` : ''}${esc(d.espr)}`, [d.come === 'att' ? `attacco con incantesimo${i.att ? ` ${segno(i.att)}` : ''}` : d.come === 'ts' ? `TS ${d.car}${i.cd ? ` CD ${i.cd}` : ''}${d.meta ? ', metà se riesce' : ''}` : '', d.t].filter(Boolean).join(' · '))).join('');
        return `<span class="md-inc">${esc(nome)}${ogni ? pallini(`i${k}:${nome}`, ogni, `${nome}: ${liv}`) : ''}${tasti}</span>`;
      }).join('');
      return `<div class="md-voce"><b>${esc(liv === 0 ? 'Trucchetti' : typeof liv === 'number' ? `${liv}° livello` : liv)}</b>${slot ? pallini(`s${k}:${liv}`, slot, `Slot di ${liv}° livello`) : ''}${voci}</div>`;
    }).join('');
    const att = i.att ? u.tiro(`1d20${i.att < 0 ? '' : '+'}${i.att}`, 'attacco con incantesimo', `a colpire ${segno(i.att)}`, '') : '';
    return `<div class="md-gruppo"><div class="md-titolo">Incantesimi${i.innati ? ' innati' : ''} <small class="muto">${esc(testaInc({ ...i, att: 0 }))}</small> ${att}</div>${righe}</div>`;
  }

  // ---- Pulsanti ---- (restituisce la riga per il diario dello scontro, o '')
  function usa(cb, dati, d6) {
    const s = stato(cb);
    if (dati.k === 'uso') {
      const i = Number(dati.i), q = s.u[dati.chiave] || 0;
      s.u[dati.chiave] = i < q ? i : Math.min(Number(dati.max), i + 1);
      if (!s.u[dati.chiave]) delete s.u[dati.chiave];
      const nome = String(dati.chiave).replace(/^s\d+:(\d+)$/, 'slot di $1° livello').replace(/^[a-z]\d*:/, '');
      return (s.u[dati.chiave] || 0) > q ? `usa ${nome} (${s.u[dati.chiave]} di ${dati.max})` : '';
    }
    if (dati.k === 'ric') {
      if (!s.r[dati.chiave]) { s.r[dati.chiave] = { n: dati.nome, min: Number(dati.min) }; return `usa ${dati.nome}`; }
      const x = d6();
      const si = x >= Number(dati.min);
      if (si) delete s.r[dati.chiave];
      return `${dati.nome}: ricarica 1d6 = ${x}, ${si ? 'di nuovo pronta' : 'ancora scarica'}`;
    }
    if (dati.k === 'leg') {
      const costo = Number(dati.costo) || 1;
      if ((s.l || 0) + costo > Number(dati.max)) return '';
      s.l = (s.l || 0) + costo;
      return `azione leggendaria: ${dati.nome} (ne restano ${Number(dati.max) - s.l})`;
    }
    if (dati.k === 'cura') {
      const prima = Number(cb.pf) || 0, max = Number(cb.pfMax) || 0;
      cb.pf = max ? Math.max(prima, Math.min(max, prima + Number(dati.q))) : prima + Number(dati.q);
      return cb.pf > prima ? `${dati.nome}: +${cb.pf - prima} PF` : '';
    }
    return '';
  }
  // Inizio del turno: tornano le azioni leggendarie, si tirano le ricariche, si ricorda la rigenerazione
  function inizioTurno(cb, m, d6) {
    const x = extra(m), note = [];
    if (!x) return note;
    if (cb.md?.l) cb.md.l = 0;
    for (const [k, v] of Object.entries(cb.md?.r || {})) {
      const t = d6(), si = t >= v.min;
      if (si) delete cb.md.r[k];
      note.push(`${v.n}: ricarica 1d6 = ${t}, ${si ? 'di nuovo pronta' : 'ancora scarica'}`);
    }
    const rig = (x.t || []).find((v) => v.pf);
    if (rig && Number(cb.pf) < Number(cb.pfMax)) note.push(`${rig.n}: +${rig.pf} PF con il pulsante nella sua scheda${rig.no ? ` (non se ha subito danni da ${rig.no})` : ''}`);
    return note;
  }

  // ---- Sottocategorie del bestiario: i mostri di un'avventura si scelgono da un menù accanto al campo del nome ----
  const SOTTO = ['Vecna'];
  const sotto = (m) => SOTTO.find((s) => String(m?.[23] || '').startsWith(`${s}, p.`)) || '';
  function scelta(sistema) {
    if (sistema !== 'dnd') return '';
    return SOTTO.map((s) => {
      const l = (window.DND_MOSTRI || []).filter((m) => sotto(m) === s);
      return l.length ? `<select class="md-sotto" aria-label="Mostri di ${esc(s)}" title="Sottocategoria «${esc(s)}»: scegli un mostro e il suo nome va nel campo accanto"><option value="">📕 ${esc(s)} (${l.length})</option><optgroup label="${esc(s)}">${l.map((m) => `<option value="${esc(m[0])}">${esc(m[0])} · GS ${esc(m[1])}</option>`).join('')}</optgroup></select>` : '';
    }).join('');
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', (e) => {
    const sel = e.target?.closest?.('select.md-sotto');
    const campo = sel?.value && sel.closest('form, .pf-riga')?.querySelector('input[data-elenco], input[list]'); // elenchi.js toglie «list»
    if (!campo) return;
    campo.value = sel.value;
    sel.value = '';
    for (const t of ['input', 'change']) campo.dispatchEvent(new Event(t, { bubbles: true }));
  });

  window.MostriDnd = { sotto, scelta, extra, varianti, regola, testo, scheda, usa, inizioTurno };
})();
