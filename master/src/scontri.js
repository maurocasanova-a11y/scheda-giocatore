'use strict';
// Scontri preparati: il master li compone prima della partita (mostri, PNG, sfondo, musica, appunti) e li mette in campo con un clic.
// Stanno nella campagna, in c.scontri = [{ id, nome, note, mostri: [{ id, nome, qta, modIniz, ca, pf, scheda }], png: [id],
// conPg, nascosti, tira, sfondo, brano, bottino, giocato, mappa, segni }] (mappa e segni: src/scontri-mappa.js). Creato da src/tracker.js, che passa le sue funzioni in «t».
window.creaScontri = function creaScontri(ctx, t) {
  const { esc, uid, norm } = ctx;
  const { n, opz } = t;
  const mappa = window.creaMappaScontro(ctx, t);
  const aperti = new Set(); // campagne con il pannello aperto
  let modifica = ''; // scontro aperto in modifica
  let scelta = null; // scelta di chi schierare: { id dello scontro, chi: Set di chiavi (vedi unita) e di id dei PG }
  const elenco = (c) => (Array.isArray(c.scontri) ? c.scontri : (c.scontri = []));
  const trova = (c, id) => (c.scontri || []).find((x) => x.id === id);
  const nuovo = (nome = '') => ({ id: uid(), nome, note: '', mostri: [], png: [], conPg: true, nascosti: false, tira: false, sfondo: '', brano: '', bottino: '', giocato: '', mappa: '', segni: [] });
  const immagineOk = (x) => (x && t.RE_IMMAGINE.test(x) ? x : '');
  const mostriCampagna = (c) => ctx.personaggiDi(c.id).filter((p) => p.tipo === 'Mostro');
  const pngCampagna = (c) => ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PNG').sort((a, b) => a.nome.localeCompare(b.nome, 'it'));

  // Nome del bestiario di una riga (il mostro della campagna può averne uno diverso dal suo nome)
  const nomeBestiario = (m) => { const p = m.scheda ? ctx.personaggio(m.scheda) : null; return p ? p.mostro || p.nome : m.nome; };
  const riassunto = (c, s) => {
    const l = s.mostri.map((m) => (n(m.qta) > 1 ? `${m.nome} ×${n(m.qta)}` : m.nome));
    const png = s.png.map((id) => ctx.personaggio(id)?.nome).filter(Boolean);
    return [...l, ...png].join(', ');
  };
  // PE e difficoltà per i PG della campagna
  function peso(c, s) {
    const nomi = s.mostri.flatMap((m) => Array(Math.max(1, n(m.qta))).fill(nomeBestiario(m)));
    return t.testoPe(t.sistemaDi(c), nomi, ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG'), 'PE totali');
  }

  // Ogni nemico dello scontro, uno per uno: { k: chiave, riga, i, nome, tag, messo (già nel tracker) }
  function unita(c, s) {
    const l = c.incontro?.combattenti || [], segni = mappa.segniDi(c, s);
    return [...s.mostri.flatMap((m) => Array.from({ length: Math.max(1, n(m.qta)) }, (_, i) => {
      const g = segni.filter((x) => x.chi === m.id)[i], k = `${m.id}:${i}`;
      return { k, riga: m.id, i, nome: String(g?.nome || '').trim() || String(m.nomi?.[i] || '').trim() || (n(m.qta) > 1 ? `${m.nome} ${i + 1}` : m.nome), tag: g?.tag || '', messo: l.some((cb) => cb.prep === k) };
    })), ...s.png.map((id) => ctx.personaggio(id)).filter(Boolean).map((p) => ({ k: p.id, riga: 'png', i: 0, nome: p.nome, tag: segni.find((x) => x.chi === p.id)?.tag || '', messo: l.some((cb) => cb.pgId === p.id) }))];
  }
  // Pannello «chi metti in campo?»
  function schiera(c, s, inc, a) {
    const l = unita(c, s), casella = (k, nome, tag = '', messo = false, fermo = false) => `<label class="riv${messo ? ' sc-messo' : ''}"><input type="checkbox" data-azione="sc-scegli" ${a} data-chi="${k}" ${scelta.chi.has(k) ? 'checked' : ''} ${fermo ? 'disabled' : ''}> ${tag ? `<span class="badge badge-tag">${esc(tag)}</span> ` : ''}${esc(nome)}${messo ? ' <small class="muto">già in campo</small>' : ''}</label>`;
    const gruppi = s.mostri.map((m) => { const g = l.filter((u) => u.riga === m.id); return `<div class="sc-gruppo">${g.length > 1 ? `<button class="btn-piccolo" data-azione="sc-tutti" ${a} data-riga="${m.id}" title="Tutti o nessuno di questi">${esc(m.nome)} ×${g.length}</button>` : ''}${g.map((u) => casella(u.k, u.nome, u.tag, u.messo)).join('')}</div>`; }).join('');
    const png = l.filter((u) => u.riga === 'png'), pg = ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG' && !inc.combattenti.some((cb) => cb.pgId === p.id));
    const quanti = l.filter((u) => scelta.chi.has(u.k) && !(u.riga === 'png' && u.messo)).length + pg.filter((p) => scelta.chi.has(p.id)).length;
    return `<div class="sc-schiera"><div class="pf-riga"><b>Chi metti in campo?</b><button class="btn-piccolo" data-azione="sc-tutti" ${a} title="Ripremilo per toglierli tutti">Tutti i nemici</button></div>
      ${gruppi}${png.length ? `<div class="sc-gruppo"><span class="muto">PNG</span>${png.map((u) => casella(u.k, u.nome, u.tag, u.messo, u.messo)).join('')}</div>` : ''}
      ${pg.length ? `<div class="sc-gruppo"><span class="muto">PG</span>${pg.map((p) => casella(p.id, p.nome)).join('')}</div>` : ''}
      <div class="muto">${inc.fase ? 'Lo scontro è già iniziato: entrano come rinforzi. ' : ''}Gli altri restano qui, pronti per quando ti servono.</div>
      <div class="pf-piede"><button class="primario" data-azione="sc-schiera" ${a} ${quanti ? '' : 'disabled'}>▶ Schiera${quanti ? ` (${quanti})` : ''}</button><button data-azione="sc-lascia" ${a}>Annulla</button></div></div>`;
  }

  function editor(c, s, attr) {
    const a = `${attr} data-sc-id="${s.id}"`;
    const campo = (k, extra = '') => `data-sc="${k}" ${a} ${extra}`;
    const sis = t.sistemaDi(c);
    const righe = s.mostri.map((m) => {
      const noto = sis && t.mostroDi(nomeBestiario(m), sis);
      return `<div class="pf-riga sc-mostro"><b>${esc(m.nome)}</b>${noto ? `<small class="muto">GS ${esc(noto[1])}</small>` : '<small class="muto">non è nel bestiario: scrivi i valori</small>'}
        <label>Quanti <input type="number" min="1" max="30" class="mini" value="${esc(m.qta)}" ${campo(`mostri#${m.id}|qta`, 'data-sc-ridisegna')}></label>
        <label title="Vuoto = dal bestiario">Iniz <input type="number" class="mini" value="${esc(m.modIniz)}" placeholder="${noto ? 'auto' : '0'}" ${campo(`mostri#${m.id}|modIniz`)}></label>
        <label title="Vuoto = dal bestiario">CA <input type="number" class="mini" value="${esc(m.ca)}" placeholder="${noto ? 'auto' : '—'}" ${campo(`mostri#${m.id}|ca`)}></label>
        <label title="Vuoto = PF medi del bestiario; un'espressione (2d8+4) si tira per ognuno">PF <input class="sc-pf" value="${esc(m.pf)}" placeholder="${noto ? 'medi' : 'es. 20'}" ${campo(`mostri#${m.id}|pf`)}></label>
        <button class="btn-x" data-azione="sc-mostro-x" ${a} data-riga="${m.id}" title="Togli">×</button>
        ${n(m.qta) > 1 ? `<div class="sc-nomi"><small class="muto">Nomi:</small> ${Array.from({ length: Math.min(30, n(m.qta)) }, (_, i) => `<input class="sc-nome-uno" value="${esc(m.nomi?.[i] || '')}" placeholder="${esc(`${m.nome} ${i + 1}`)}" title="Nome del ${i + 1}° (vuoto = ${esc(`${m.nome} ${i + 1}`)})" ${campo(`mostri#${m.id}|nomi|${i}`)}>`).join('')}</div>` : ''}</div>`;
    }).join('');
    const png = pngCampagna(c);
    const brani = (c.musica?.brani || []).filter((b) => b.tipo !== 'esterno' && !b.temporaneo);
    const sfondo = immagineOk(s.sfondo);
    return `<div class="sc-editor">
      <div class="pf-riga"><label class="sc-nome-campo">Nome <input value="${esc(s.nome)}" placeholder="es. Agguato al ponte" ${campo('nome')}></label></div>
      ${righe || '<p class="muto">Nessun mostro ancora: aggiungili qui sotto.</p>'}
      <form class="riga-form inc-mostro" data-form="sc-mostro" autocomplete="off">
        <input type="hidden" name="camp" value="${c.id}"><input type="hidden" name="sc" value="${s.id}">
        <input name="nome" list="sc-bestiario" placeholder="Mostro: scrivi per cercare nel bestiario" required>
        ${window.MostriDnd?.scelta(sis) || ''}
        <label>Quanti <input name="qta" type="number" min="1" max="30" value="1"></label><button>+ Mostro</button></form>
      <datalist id="sc-bestiario">${mostriCampagna(c).map((p) => `<option value="${esc(p.nome)}">mostro della campagna</option>`).join('')}${sis ? t.bestiario(sis).map((m) => `<option value="${esc(m[0])}">${window.MostriDnd?.sotto(m) ? `${window.MostriDnd.sotto(m)} · ` : ''}GS ${esc(m[1])} · ${esc(m[3])}</option>`).join('') : ''}</datalist>
      ${peso(c, s)}
      ${png.length ? `<div class="sc-png"><span class="muto">PNG che partecipano:</span> ${png.map((p) => `<label class="riv"><input type="checkbox" data-azione="sc-png" ${a} data-pg="${p.id}" ${s.png.includes(p.id) ? 'checked' : ''}> ${esc(p.nome)}</label>`).join('')}</div>` : ''}
      ${mappa.editor(c, s, a)}
      <div class="pf-riga">
        <label class="pf-chk"><input type="checkbox" ${campo('conPg')} ${s.conPg !== false ? 'checked' : ''}> aggiungi anche tutti i PG</label>
        <label class="pf-chk" title="I mostri non compaiono sullo schermo dei giocatori finché non li riveli con 👁"><input type="checkbox" ${campo('nascosti')} ${s.nascosti ? 'checked' : ''}> mostri nascosti ai giocatori (imboscata)</label>
        <label class="pf-chk" title="Invece dei PF medi del bestiario"><input type="checkbox" ${campo('tira')} ${s.tira ? 'checked' : ''}> tira i PF</label></div>
      <div class="pf-riga">
        ${sfondo ? `<span class="sc-miniatura" style="background-image:url('${sfondo}')"></span>` : ''}
        <button class="btn-piccolo" data-azione="sc-sfondo" ${a}>🌄 ${sfondo ? 'Cambia sfondo' : 'Immagine di sfondo'}</button>${sfondo ? `<button class="btn-piccolo" data-azione="sc-sfondo-x" ${a}>× sfondo</button>` : ''}
        <button class="btn-piccolo" data-azione="sc-scena" ${a} title="Immagine principale per lo schermo dei giocatori, sopra l'iniziativa (il mostro, il luogo, la mappa…). Se ne mettono anche più d'una">🖼 Immagine di scena</button>
        ${(s.scene || []).filter((x) => immagineOk(x.img)).map((x) => `<span class="sc-scena-voce"><span class="sc-miniatura" style="background-image:url('${x.img}')"></span><input class="mini sc-scena-nome" value="${esc(x.nome || '')}" placeholder="didascalia" data-sc="scene#${x.id}|nome" ${a}><button class="btn-x" data-azione="sc-scena-x" ${a} data-scena="${x.id}" title="Togli questa immagine">×</button></span>`).join('')}
        ${brani.length ? `<label>🎵 Musica <select ${campo('brano')}>${opz([['', '— nessuna —'], ...brani.map((b) => [b.id, b.nome])], s.brano)}</select></label>` : '<span class="muto">🎵 Per far partire una musica, aggiungi prima un file audio nella casella Musica.</span>'}${window.Forge?.campiScontro(c, s, campo) || ''}</div>
      <label class="sc-note">Appunti per te <textarea rows="3" placeholder="Tattica, terreno, cosa succede se scappano…" ${campo('note')}>${esc(s.note)}</textarea></label>
      <label class="sc-note"><span>Bottino <small class="muto">(una cosa per riga: lo ritrovi già scritto a fine scontro)</small></span> <textarea rows="3" placeholder="${sis === 'sf' ? '450 crediti' : '150 mo, 30 ma'}&#10;Pozione di cura x2" ${campo('bottino')}>${esc(s.bottino || '')}</textarea></label>
      <div class="pf-piede"><button class="primario" data-azione="sc-chiudi" ${a}>Fatto</button><button class="pericolo" data-azione="sc-elimina" ${a} title="Butta via questo scontro preparato">🗑 Elimina scontro</button></div></div>`;
  }

  function sezione(c, inc, attr) {
    const l = c.scontri || [];
    const aperto = aperti.has(c.id);
    const mostriInCampo = inc.combattenti.some((cb) => !cb.pgId && !cb.compagnoId);
    const righe = !aperto ? '' : l.map((s) => {
      const a = `${attr} data-sc-id="${s.id}"`;
      if (modifica === s.id) return editor(c, s, attr);
      const chi = riassunto(c, s);
      return `<div class="sc-riga"><div class="sc-testo"><b>${esc(s.nome || 'Scontro senza nome')}</b>${immagineOk(s.sfondo) ? ' <span title="Con immagine di sfondo">🌄</span>' : ''}${immagineOk(s.mappa) ? ` <span title="Con la mappa${s.segni?.length ? ` e ${s.segni.length} segnalini` : ''}">🗺</span>` : ''}${s.brano ? ' <span title="Con musica">🎵</span>' : ''}${String(s.bottino || '').trim() ? ` <span title="Bottino: ${esc(s.bottino.trim())}">💰</span>` : ''}${s.nascosti ? ' <span title="Mostri nascosti ai giocatori">🙈</span>' : ''}${s.giocato ? ` <small class="muto">giocato il ${esc(s.giocato)}</small>` : ''}
          <div class="muto">${esc(chi || 'ancora vuoto')}</div>${s.note ? `<div class="sc-appunti">${esc(s.note)}</div>` : ''}${peso(c, s)}</div>
        <div class="sc-tasti"><button class="primario" data-azione="sc-gioca" ${a} ${chi ? '' : 'disabled'} title="Scegli chi mettere nel tracker, con sfondo e musica">▶ Metti in campo</button>
          <button class="btn-piccolo" data-azione="sc-modifica" ${a}>✏ Modifica</button>
          <button class="btn-piccolo" data-azione="sc-duplica" ${a} title="Una copia da cambiare">⧉</button>
          <button class="btn-piccolo pericolo-lieve" data-azione="sc-elimina" ${a} title="Elimina lo scontro preparato">🗑 Elimina</button></div>${scelta?.id === s.id ? schiera(c, s, inc, a) : ''}</div>`;
    }).join('');
    // Scontri in campo solo in parte: il resto si schiera da qui, senza aprire l'elenco
    const inParte = l.filter((s) => inc.messi?.[s.id] && scelta?.id !== s.id).map((s) => ({ s, resto: unita(c, s).filter((u) => !u.messo).length })).filter((x) => x.resto);
    return `<div class="inc-musica inc-scontri">
      <div class="pf-riga"><button class="btn-mini" data-azione="sc-apri" ${attr} aria-expanded="${aperto}" title="${aperto ? 'Chiudi' : 'Apri'}">${aperto ? '▴' : '▾'}</button><b>📋 Scontri preparati</b> <span class="muto">${l.length ? l.length : 'nessuno'}</span>
        <button class="btn-piccolo" data-azione="sc-nuovo" ${attr}>+ Prepara uno scontro</button>
        ${mostriInCampo ? `<button class="btn-piccolo" data-azione="sc-salva" ${attr} title="Salva i mostri e i PNG che sono ora nel tracker come scontro preparato">💾 Salva quello in campo</button>` : ''}
        ${inParte.map(({ s, resto }) => `<button class="btn-piccolo acceso" data-azione="sc-gioca" ${attr} data-sc-id="${s.id}" title="Scegli chi far entrare adesso">▶ ${esc(s.nome || 'Scontro')}: ${resto === 1 ? 'ne resta 1' : `ne restano ${resto}`} da schierare</button>`).join('')}</div>
      ${righe}${aperto && !l.length ? '<p class="muto">Componi qui gli scontri prima della partita: mostri, PNG, sfondo, musica e appunti. Al tavolo li metti in campo con un clic.</p>' : ''}</div>`;
  }

  const daEl = (el) => { const c = ctx.campagna(el.dataset.camp); return { c, s: trova(c, el.dataset.scId) }; };
  const fine = () => { ctx.salva(); ctx.render(); };
  // Dalla pagina «Prima della sessione» (data-vai) si passa al combattimento, dove c'è il pannello
  const concludi = (el) => { if (!el.dataset.vai) { fine(); return; } ctx.salva(); location.hash = `#/campagna/${el.dataset.camp}/combattimento`; };
  const azioni = {
    'sc-apri'(el) { const id = el.dataset.camp; if (aperti.has(id)) aperti.delete(id); else aperti.add(id); ctx.render(); },
    'sc-nuovo'(el) { const c = ctx.campagna(el.dataset.camp); const s = nuovo(); elenco(c).push(s); aperti.add(c.id); modifica = s.id; concludi(el); },
    'sc-modifica'(el) { scelta = null; modifica = el.dataset.scId; aperti.add(el.dataset.camp); concludi(el); },
    'sc-chiudi'(el) { const { s } = daEl(el); if (s && !s.nome.trim()) s.nome = riassunto(ctx.campagna(el.dataset.camp), s) ? `Scontro con ${riassunto(ctx.campagna(el.dataset.camp), s)}`.slice(0, 80) : ''; modifica = ''; fine(); },
    'sc-duplica'(el) { const { c, s } = daEl(el); if (!s) return; const k = JSON.parse(JSON.stringify(s)); k.id = uid(); k.nome = `${s.nome} (copia)`; k.giocato = ''; for (const m of k.mostri) { const era = m.id; m.id = uid(); for (const g of k.segni || []) if (g.chi === era) g.chi = m.id; } for (const g of k.segni || []) g.id = uid(); elenco(c).splice(elenco(c).indexOf(s) + 1, 0, k); fine(); },
    'sc-elimina'(el) { const { c, s } = daEl(el); if (!s) return;
      // Uno scontro ancora vuoto si butta via senza chiedere
      const pieno = s.mostri.length || s.png.length || s.sfondo || (s.scene || []).length || s.mappa || [s.nome, s.note, s.bottino].some((x) => String(x || '').trim());
      if (pieno && !confirm(`Eliminare lo scontro preparato «${s.nome || 'senza nome'}»?`)) return;
      c.scontri = elenco(c).filter((x) => x !== s);
      if (modifica === s.id) modifica = '';
      fine();
    },
    'sc-mostro-x'(el) { const { s } = daEl(el); if (!s) return; s.mostri = s.mostri.filter((m) => m.id !== el.dataset.riga); mappa.pulisci(ctx.campagna(el.dataset.camp), s); fine(); },
    'sc-png'(el) { const { s } = daEl(el); if (!s) return; s.png = s.png.includes(el.dataset.pg) ? s.png.filter((x) => x !== el.dataset.pg) : [...s.png, el.dataset.pg]; mappa.pulisci(ctx.campagna(el.dataset.camp), s); fine(); },
    async 'sc-sfondo'(el) {
      const { s } = daEl(el);
      try { const url = s && await ctx.scegliImmagine(1600); if (url) { s.sfondo = url; fine(); } } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    // Immagini di scena preparate: entrano nell'elenco delle scene del tracker quando lo scontro va in campo
    async 'sc-scena'(el) {
      const { s } = daEl(el);
      try { const url = s && await ctx.scegliImmagine(1600); if (url) { s.scene = [...(s.scene || []), { id: uid(), img: url, nome: '' }]; fine(); } } catch (e) { ctx.toast(esc(e.message), 'errore'); }
    },
    'sc-scena-x'(el) { const { s } = daEl(el); if (s) { s.scene = (s.scene || []).filter((x) => x.id !== el.dataset.scena); fine(); } },
    'sc-sfondo-x'(el) { const { s } = daEl(el); if (s) { s.sfondo = ''; fine(); } },
    // Dal tracker: i mostri uguali diventano una riga sola
    'sc-salva'(el) {
      const c = ctx.campagna(el.dataset.camp);
      const inc = t.incontroDi(c);
      const s = nuovo(inc.nome || ''), righe = {};
      for (const cb of inc.combattenti) {
        if (cb.compagnoId) continue;
        if (cb.pgId) { const p = ctx.personaggio(cb.pgId); if (p?.tipo === 'PNG') { s.png.push(p.id); righe[cb.id] = p.id; } continue; }
        const nome = String(cb.nome || '?').replace(/\s+\d+$/, '');
        // Del bestiario si tengono vuoti i valori automatici, degli altri quelli scritti
        const m = cb.mostro ? t.mostroDi(cb.mostro, cb.sistema) : null;
        const v = (x, auto) => (x === '' || x == null || (m && String(x) === String(auto)) ? '' : x);
        const riga = { id: uid(), nome: m && norm(nome) !== norm(m[0]) && !cb.schedaMostro ? m[0] : nome, qta: 1, modIniz: v(cb.modIniz, n(m?.[6])), ca: v(cb.ca, m?.[8]), pf: m ? '' : v(cb.pfMax), scheda: cb.schedaMostro || '' };
        const gia = s.mostri.find((x) => x.nome === riga.nome && x.scheda === riga.scheda && String(x.ca) === String(riga.ca) && String(x.pf) === String(riga.pf));
        if (gia) gia.qta++; else s.mostri.push(riga);
        righe[cb.id] = (gia || riga).id;
      }
      s.sfondo = immagineOk(inc.sfondo);
      mappa.salva(s, inc, righe);
      elenco(c).push(s); aperti.add(c.id); modifica = s.id;
      fine();
    },
    // «Metti in campo» apre la scelta; «Schiera» mette nel tracker solo chi è stato scelto. Gli altri si schierano quando serve
    'sc-gioca'(el) {
      const { c, s } = daEl(el);
      if (!s) return;
      const inc = t.incontroDi(c), inCampo = new Set(inc.combattenti.map((x) => x.pgId));
      scelta = { id: s.id, chi: new Set(s.conPg === false || inc.messi?.[s.id] ? [] : ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG' && !inCampo.has(p.id)).map((p) => p.id)) };
      aperti.add(c.id);
      modifica = '';
      concludi(el);
      if (typeof document !== 'undefined') setTimeout(() => document.querySelector?.('.sc-schiera')?.scrollIntoView({ block: 'nearest' }), 150);
    },
    'sc-scegli'(el) { const k = el.dataset.chi; if (!scelta) return; if (scelta.chi.has(k)) scelta.chi.delete(k); else scelta.chi.add(k); ctx.render(); },
    // Tutti i nemici (o quelli di una riga): chi non è ancora in campo, o proprio tutti se ci sono già tutti. Ripremuto, nessuno
    'sc-tutti'(el) {
      const { c, s } = daEl(el);
      if (!s || scelta?.id !== s.id) return;
      const l = unita(c, s).filter((u) => !el.dataset.riga || u.riga === el.dataset.riga), fuori = l.filter((u) => !u.messo);
      const k = (fuori.length ? fuori : l).map((u) => u.k), pieni = k.every((x) => scelta.chi.has(x));
      for (const x of k) if (pieni) scelta.chi.delete(x); else scelta.chi.add(x);
      ctx.render();
    },
    'sc-lascia'() { scelta = null; ctx.render(); },
    'sc-schiera'(el) {
      const { c, s } = daEl(el);
      if (!s || scelta?.id !== s.id) return;
      const inc = t.incontroDi(c);
      const scelti = unita(c, s).filter((u) => scelta.chi.has(u.k));
      // Prima si creano tutti (un'espressione dei PF sbagliata ferma tutto senza lasciare lo scontro a metà)
      const arrivi = [], perRiga = {};
      try {
        for (const m of s.mostri) {
          const suoi = scelti.filter((u) => u.riga === m.id);
          if (!suoi.length) continue;
          // I compagni di riga già in campo non spostano i numeri: il Goblin 3 resta il 3 anche se arriva dopo
          const gia = suoi.some((u) => u.messo) ? inc.combattenti : inc.combattenti.filter((cb) => !String(cb.prep || '').startsWith(`${m.id}:`));
          const l = t.creaMostri(c, { ...m, nome: nomeBestiario(m), comeNome: m.scheda ? ctx.personaggio(m.scheda)?.nome || m.nome : '', tira: s.tira, gia: [...gia, ...arrivi] });
          if (m.scheda) t.spartisciSchede(c, ctx.personaggio(m.scheda)?.nome || m.nome, l);
          // Nome scelto nello scontro per quel mostro (o sul segnalino della mappa), altrimenti quello numerato
          perRiga[m.id] = l.map((cb, i) => { const u = suoi.find((x) => x.i === i); return u ? Object.assign(cb, { prep: `${m.id}:${i}` }, String(m.nomi?.[i] || '').trim() ? { nome: u.nome } : {}) : null; });
          arrivi.push(...perRiga[m.id].filter(Boolean));
        }
      } catch (e) { ctx.toast(`PF non validi in «${esc(s.nome)}»: ${esc(e.message)}`, 'errore'); return; }
      if (s.nascosti) for (const cb of arrivi) cb.nascosto = true;
      const presenti = new Set(inc.combattenti.map((x) => x.pgId).filter(Boolean));
      for (const p of ctx.personaggiDi(c.id).filter((x) => !presenti.has(x.id) && scelta.chi.has(x.id) && (x.tipo === 'PG' || s.png.includes(x.id)))) {
        arrivi.push(t.combattentePersonaggio(p));
        perRiga[p.id] = [arrivi.at(-1)];
      }
      if (!arrivi.length) { ctx.toast('Scegli prima chi mettere in campo', 'errore'); return; }
      for (const cb of inc.combattenti) if (s.png.includes(cb.pgId) && !perRiga[cb.pgId]) perRiga[cb.pgId] = [cb]; // PNG già nel tracker
      mappa.metti(c, s, inc, perRiga);
      inc.combattenti.push(...arrivi);
      if (inc.fase) t.annota(inc, `Rinforzi: ${arrivi.map((cb) => (cb.pgId ? ctx.personaggio(cb.pgId)?.nome : cb.nome)).join(', ')}`);
      // Nome, sfondo, musica e bottino una volta sola, anche se si schiera a più riprese
      const prima = !inc.messi?.[s.id];
      if (prima) {
        inc.messi = { ...inc.messi, [s.id]: true };
        if (!inc.fase) inc.nome = s.nome;
        if (immagineOk(s.sfondo)) inc.sfondo = s.sfondo;
        // Le immagini di scena preparate vanno in cima all'elenco delle scene; la prima è quella mostrata
        const scene = (s.scene || []).filter((x) => immagineOk(x.img));
        if (scene.length) {
          const l = t.sceneDi(inc);
          const nuove = scene.map((x) => ({ id: uid(), img: x.img, nome: x.nome || '', cb: '' }));
          l.unshift(...nuove);
          inc.scenaAttiva = nuove[0].id;
          if (!inc.scenaModo || inc.scenaModo === 'nessuna') inc.scenaModo = 'una';
        }
        if (String(s.bottino || '').trim()) inc.bottino = [inc.bottino, s.bottino.trim()].filter(Boolean).join('\n');
      }
      t.ordina(inc);
      const d = new Date();
      s.giocato = d.toLocaleDateString('it-IT');
      aperti.delete(c.id);
      modifica = '';
      scelta = null;
      concludi(el);
      const brano = prima && s.brano && (c.musica?.brani || []).find((b) => b.id === s.brano);
      if (brano) t.suona(c, brano);
      if (prima) window.Forge?.avvia(s);
      const restano = unita(c, s).filter((u) => !u.messo).length;
      ctx.toast(`📋 <b>${esc(s.nome)}</b>: in campo ${arrivi.length}${restano ? `, ne restano ${restano} da schierare` : ''}${inc.fase ? '. Tira l\'iniziativa di chi è arrivato' : '. Premi «⚔ Inizia lo scontro»'}`);
    },
  };
  const moduli = {
    'sc-mostro'(f) {
      const c = ctx.campagna(f.get('camp'));
      const s = trova(c, f.get('sc'));
      const scritto = String(f.get('nome') || '').trim();
      if (!s || !scritto) return;
      const p = mostriCampagna(c).find((x) => norm(x.nome) === norm(scritto));
      const sis = t.sistemaDi(c);
      const nome = p ? p.nome : (sis && t.mostroDi(scritto, sis)?.[0]) || scritto;
      const qta = Math.min(30, Math.max(1, n(f.get('qta')) || 1));
      const gia = s.mostri.find((m) => norm(m.nome) === norm(nome) && (m.scheda || '') === (p?.id || ''));
      if (gia) gia.qta = Math.min(30, n(gia.qta) + qta);
      else s.mostri.push({ id: uid(), nome, qta, modIniz: '', ca: '', pf: '', scheda: p?.id || '' });
      fine();
    },
  };
  // Campi dell'editor (data-sc="nome", "mostri#id|qta"…)
  function scrivi(el) {
    const { s } = daEl(el);
    if (!s) return;
    let m = el.dataset.sc.match(/^mostri#([^|]+)\|(qta|modIniz|ca|pf)$/);
    if (m) {
      const r = s.mostri.find((x) => x.id === m[1]);
      if (r) r[m[2]] = m[2] === 'qta' ? Math.min(30, Math.max(1, n(el.value) || 1)) : m[2] === 'pf' ? el.value.trim() : el.value === '' ? '' : n(el.value);
    } else if ((m = el.dataset.sc.match(/^scene#([^|]+)\|nome$/))) {
      const x = (s.scene || []).find((y) => y.id === m[1]);
      if (x) x.nome = el.value;
    } else if ((m = el.dataset.sc.match(/^mostri#([^|]+)\|nomi\|(\d+)$/))) {
      // Nome di un singolo mostro della riga (Goblin 1, 2… o un nome scelto)
      const r = s.mostri.find((x) => x.id === m[1]);
      if (r) { r.nomi = Array.isArray(r.nomi) ? r.nomi : []; r.nomi[Number(m[2])] = el.value.trim(); }
    } else if (['nome', 'note', 'brano', 'bottino', 'forgeMusica', 'forgeAmbiente'].includes(el.dataset.sc)) s[el.dataset.sc] = el.value;
    else if (['conPg', 'nascosti', 'tira'].includes(el.dataset.sc)) s[el.dataset.sc] = el.checked;
    ctx.salva();
  }
  return {
    sezione, moduli,
    azioni: { ...azioni, ...mappa.azioni },
    mappaInCampo: mappa.campo,
    preparati: (c) => (c.scontri || []).map((s) => ({ s, chi: riassunto(c, s), peso: peso(c, s) })),
    input(el) { if (mappa.input(el)) return true; if (!el.dataset.sc) return false; scrivi(el); return true; },
    change(el) { if (mappa.change(el)) return true; if (!el.dataset.sc) return false; scrivi(el); if (/\|qta$/.test(el.dataset.sc)) { const { c, s } = daEl(el); if (s) mappa.pulisci(c, s); } if (el.dataset.scRidisegna !== undefined) ctx.render(); return true; },
  };
};
