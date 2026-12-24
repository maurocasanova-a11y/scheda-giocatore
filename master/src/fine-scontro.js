'use strict';
// Fine dello scontro: PE divisi tra i presenti, monete e oggetti sulle schede, bozza nel diario. Creato da src/tracker.js, che passa le
// sue funzioni in «t». Il pannello aperto sta solo in memoria: finché non si preme «Chiudi lo scontro» non cambia niente.
window.creaFineScontro = function creaFineScontro(ctx, t) {
  const { esc, uid, norm } = ctx;
  const { n, opz } = t;
  const E = window.Esperienza;
  let st = null; // { camp, pe: '' = calcolati, tutti, presenti, usaPe, borsa, aChi, righe, diario }
  const pgDi = (c) => ctx.personaggiDi(c.id).filter((p) => p.tipo === 'PG');
  const num = (v) => Number(v).toLocaleString('it-IT');
  const elenco = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : l[0] || '');

  function apri(c) {
    const inc = t.incontroDi(c);
    const dentro = new Set(inc.combattenti.map((cb) => cb.pgId).filter(Boolean));
    const b = E.leggiBottino(inc.bottino);
    st = { camp: c.id, pe: '', tutti: false, usaPe: c.senzaPe !== true, presenti: new Set(pgDi(c).filter((p) => dentro.has(p.id)).map((p) => p.id)),
      borsa: b.borsa, aChi: '', righe: b.oggetti.map((o) => ({ id: uid(), valore: '', pg: '', ...o })), diario: true };
  }
  // Mostri sconfitti (anche quelli già tolti dal tracker da sconfitti) oppure tutti
  const mostri = (inc, tutti) => [...inc.combattenti.filter((cb) => (!cb.pgId || t.pngNemico?.(cb)) && !cb.compagnoId && (tutti || t.sconfitto(cb, inc)))
    .map((cb) => (cb.pgId ? { id: cb.id, nome: t.info(cb).nome, mostro: t.pngNemico(cb).chiave } : cb)), ...(inc.sconfittiTolti || [])];
  function conti(c, inc) {
    const sis = t.sistemaDi(c);
    const presenti = pgDi(c).filter((p) => st.presenti.has(p.id));
    const lista = mostri(inc, st.tutti);
    const calcolati = t.peDi(sis, lista.map((x) => x.mostro).filter(Boolean), presenti);
    const totale = !sis || !st.usaPe ? 0 : st.pe === '' ? calcolati : Math.max(0, Math.floor(n(st.pe)));
    return { sis, presenti, lista, calcolati, totale, testa: E.aTesta(sis, totale, presenti.length), parti: E.dividi(sis, st.borsa, presenti.length) };
  }

  // Riepilogo: round, danni fatti e subiti dai PG, sconfitti, PE (testo per il diario e riquadro del pannello)
  function riepilogo(c, inc, k) {
    const r = t.riepilogo(c);
    const sconfitti = mostri(inc, false).map((x) => x.nome || x.mostro).filter(Boolean);
    return { ...r, sconfitti, pe: k.sis && st.usaPe ? { totale: k.totale, testa: k.testa } : null };
  }
  function testoRiepilogo(c, inc, k) {
    const r = riepilogo(c, inc, k);
    const righe = [`📊 Riepilogo dello scontro${inc.nome ? ` «${inc.nome}»` : ''}`, `Round giocati: ${r.round}${r.sorpresa ? ' (più il round di sorpresa)' : ''}`];
    if (r.pg.length) righe.push('Danni dei PG:', ...r.pg.map((p) => `- ${p.nome}: ${num(p.fatti)} fatti, ${num(p.subiti)} subiti`));
    righe.push(`Nemici sconfitti: ${r.sconfitti.length ? elenco(r.sconfitti) : 'nessuno'}`);
    if (r.pe) righe.push(`Punti esperienza: ${num(r.pe.totale)} in tutto, ${num(r.pe.testa)} a testa`);
    return righe.join('\n');
  }

  // L'elenco del catalogo può avere migliaia di voci: si crea una volta sola, fuori dalla pagina che si ridisegna
  function listaCatalogo(sis) {
    const id = `fs-catalogo-${sis}`;
    if (!sis || document.getElementById(id)) return id;
    let box = document.getElementById('liste-fisse');
    if (!box) { box = document.createElement('div'); box.id = 'liste-fisse'; box.hidden = true; document.body.appendChild(box); }
    const dl = document.createElement('datalist');
    dl.id = id;
    dl.innerHTML = E.catalogo(sis).map((x) => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('');
    box.appendChild(dl);
    return id;
  }

  function sezione(c, inc, attr) {
    if (st && st.camp === c.id && !inc.fase) st = null; // annullato o terminato altrove
    if (!st || st.camp !== c.id) return '';
    const k = conti(c, inc);
    const pg = pgDi(c);
    const campo = (nome, extra = '') => `data-fs="${nome}" ${attr} ${extra}`;
    const opzPg = [['', 'nessuno: solo nel diario'], ...pg.map((p) => [p.id, p.nome])];
    const senza = k.lista.filter((x) => !x.mostro).length;
    const chiPe = k.presenti.map((p) => {
      const s = E.stato(p, k.sis);
      if (!s) return '';
      const sale = k.testa && s.prossimo && s.pe + k.testa >= s.prossimo;
      return `<span class="chip${sale ? ' fs-sale' : ''}">${esc(p.nome)} ${num(s.pe)} → <b>${num(s.pe + k.testa)}</b>${sale ? ` ⬆ ${s.livello + 1}° livello` : ''}</span>`;
    }).join('');
    const unaParte = !st.aChi && k.parti.length ? E.testoMonete(k.parti[0]) : '';
    const diverse = k.parti.length > 1 && JSON.stringify(k.parti[0]) !== JSON.stringify(k.parti[k.parti.length - 1]);
    const righe = st.righe.map((o) => `<div class="pf-riga fs-oggetto"><b>${esc(o.nome)}</b>
        <label>Quanti <input type="number" class="mini" min="1" max="999" value="${esc(o.qta)}" ${campo(`riga#${o.id}|qta`)}></label>
        ${k.sis ? `<label title="Valore di un pezzo">Valore <input type="number" class="pf-corto" min="0" step="0.01" value="${esc(o.valore)}" placeholder="${esc(E.voceDi(k.sis, o.nome)?.[2].valore || (k.sis === 'sf' ? 'cr' : 'mo'))}" ${campo(`riga#${o.id}|valore`)}></label>
        <label>A <select ${campo(`riga#${o.id}|pg`)}>${opz(opzPg, o.pg)}</select></label>` : ''}
        <button class="btn-x" data-azione="fs-oggetto-x" ${attr} data-riga="${o.id}" title="Togli">×</button></div>`).join('');
    const bloccoPe = !k.sis ? '' : `<div class="fs-blocco"><label class="pf-chk"><input type="checkbox" ${campo('usaPe')} ${st.usaPe ? 'checked' : ''}> <b>Punti esperienza</b></label>
        ${st.usaPe ? `<div class="pf-riga"><label>In tutto <input type="number" min="0" class="fs-pe" value="${esc(st.pe)}" placeholder="${k.calcolati}" ${campo('pe')}></label>
          <span>a testa <b>${num(k.testa)}</b></span>
          <label class="pf-chk"><input type="checkbox" ${campo('tutti')} ${st.tutti ? 'checked' : ''}> conta anche i nemici non sconfitti</label></div>
        <div class="muto pf-aiuto">${k.lista.length ? `${st.tutti ? 'Nemici contati' : 'Sconfitti'}: ${esc(k.lista.map((x) => x.nome || x.mostro).join(', '))}.` : 'Nessun nemico sconfitto.'}${senza ? ` ${senza === 1 ? 'Uno non è' : `${senza} non sono`} nel bestiario: aggiungi tu i PE al totale.` : ''}</div>
        <div class="fs-chi">${chiPe}</div>` : ''}</div>`;
    const bloccoMonete = !k.sis ? '' : `<div class="fs-blocco"><b>Monete</b><div class="pf-riga">${E.monete(k.sis).map((m) => `<label>${m === 'crediti' ? 'Crediti' : m} <input type="number" min="0" class="pf-corto" value="${esc(st.borsa[m] ?? '')}" ${campo(`borsa|${m}`)}></label>`).join('')}
        <label>A <select ${campo('aChi')}>${opz([['', 'divise tra i presenti'], ...pg.map((p) => [p.id, p.nome])], st.aChi)}</select></label>
        ${unaParte ? `<span>a testa <b>${unaParte}</b>${diverse ? ' <small class="muto">(il resto ai primi)</small>' : ''}</span>` : ''}</div></div>`;
    const rie = riepilogo(c, inc, k);
    const bloccoRiepilogo = `<div class="fs-blocco fs-riepilogo"><b>📊 Riepilogo</b>
      <div class="pf-riga"><span>Round giocati <b>${rie.round}</b>${rie.sorpresa ? ' <small class="muto">+ sorpresa</small>' : ''}</span>
        <span>Nemici sconfitti <b>${rie.sconfitti.length}</b>${rie.sconfitti.length ? ` <small class="muto">(${esc(elenco(rie.sconfitti))})</small>` : ''}</span>
        ${rie.pe ? `<span>PE <b>${num(rie.pe.totale)}</b> <small class="muto">(${num(rie.pe.testa)} a testa)</small></span>` : ''}</div>
      ${rie.pg.length ? `<table class="fs-danni"><thead><tr><th>PG</th><th>Danni fatti</th><th>Danni subiti</th></tr></thead><tbody>${rie.pg.map((p) => `<tr><td>${esc(p.nome)}</td><td>${num(p.fatti)}</td><td>${num(p.subiti)}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="pf-piede"><button class="btn-piccolo" data-azione="fs-riepilogo-diario" ${attr} title="Aggiunge questo riepilogo al diario della sessione">📝 Aggiungi il riepilogo al diario</button></div></div>`;
    return `<div class="pannello inc-prepara fs-pannello"><h3>🏁 Fine dello scontro</h3>
      ${bloccoRiepilogo}
      <div class="fs-blocco"><b>Chi c'era</b><div class="riv-griglia">${pg.map((p) => `<label class="riv"><input type="checkbox" data-azione="fs-presente" ${attr} data-pg="${p.id}" ${st.presenti.has(p.id) ? 'checked' : ''}> ${esc(p.nome)}</label>`).join('') || '<span class="muto">Nessun PG nella campagna.</span>'}</div></div>
      ${bloccoPe}${bloccoMonete}
      <div class="fs-blocco"><b>Oggetti trovati</b>${righe}
        <form class="riga-form inc-mostro" data-form="fs-oggetto" autocomplete="off"><input type="hidden" name="camp" value="${c.id}">
          <input name="nome" list="${listaCatalogo(k.sis)}" placeholder="Oggetto: scrivi per cercare nel catalogo, o un nome qualsiasi" required>
          <label>Quanti <input name="qta" type="number" min="1" max="999" value="1"></label>
          ${k.sis ? `<label>A <select name="pg">${opz(opzPg, '')}</select></label>` : ''}<button>+ Oggetto</button></form></div>
      <label class="pf-chk"><input type="checkbox" ${campo('diario')} ${st.diario ? 'checked' : ''}> scrivi nel diario la bozza del riassunto, con le ricompense</label>
      <p class="muto pf-aiuto">I nemici vengono tolti dal tracker; i PF dei PG restano sulle schede, condizioni ed effetti dello scontro finiscono.</p>
      <div class="pf-piede"><button class="primario" data-azione="fs-chiudi" ${attr}>🏁 Chiudi lo scontro</button><button data-azione="fs-torna" ${attr}>Torna allo scontro</button></div></div>`;
  }

  // Scrive PE, monete e oggetti sulle schede; restituisce le righe per il diario e chi può salire di livello
  function consegna(k) {
    const righe = [], salgono = [];
    const toccati = new Set();
    const cita = (p) => `@[${p.nome}]`;
    const scheda = (p) => { t.info({ pgId: p.id }); toccati.add(p); return p[k.sis] || (p[k.sis] = {}); }; // info() crea la scheda se non è mai stata aperta
    if (k.testa) {
      for (const p of k.presenti) { scheda(p); E.assegna(p, k.sis, k.testa); if (E.stato(p, k.sis)?.sale) salgono.push(p); }
      righe.push(`Punti esperienza: ${num(k.testa)} a testa a ${elenco(k.presenti.map(cita))}.`);
      if (salgono.length) righe.push(`${elenco(salgono.map(cita))} ${salgono.length > 1 ? 'possono' : 'può'} salire di livello.`);
    }
    const soldi = k.sis && E.testoMonete(st.borsa);
    if (soldi) {
      const uno = st.aChi && ctx.personaggio(st.aChi);
      const chi = uno ? [uno] : k.presenti;
      const parti = uno ? E.dividi(k.sis, st.borsa, 1) : k.parti;
      chi.forEach((p, i) => E.versa(scheda(p), parti[i]));
      righe.push(`Monete: ${soldi}${chi.length > 1 ? ', divise tra ' : ' a '}${elenco(chi.map(cita))}.`);
    }
    const cose = st.righe.map((o) => {
      const p = k.sis && o.pg && ctx.personaggio(o.pg);
      if (p) E.nelloZaino(scheda(p), k.sis, o, uid);
      return `${o.nome}${n(o.qta) > 1 ? ` ×${n(o.qta)}` : ''}${p ? ` (${cita(p)})` : ''}`;
    });
    if (cose.length) righe.push(`Oggetti: ${elenco(cose)}.`);
    for (const p of toccati) p.modificato = Date.now();
    return { righe, salgono, toccati: toccati.size };
  }

  const azioni = {
    'fs-presente'(el) { if (!st) return; const id = el.dataset.pg; if (st.presenti.has(id)) st.presenti.delete(id); else st.presenti.add(id); ctx.render(); },
    'fs-oggetto-x'(el) { if (!st) return; st.righe = st.righe.filter((o) => o.id !== el.dataset.riga); ctx.render(); },
    'fs-torna'() { st = null; ctx.render(); },
    'fs-riepilogo-diario'(el) {
      const c = ctx.campagna(el.dataset.camp);
      if (!st || !c || st.camp !== c.id) return;
      const inc = t.incontroDi(c);
      const s = ctx.aggiungiAlDiario(c.id, testoRiepilogo(c, inc, conti(c, inc)));
      ctx.toast(`📊 Riepilogo aggiunto al diario della sessione <b>${esc(s.nome)}</b>`);
    },
    'fs-chiudi'(el) {
      const c = ctx.campagna(el.dataset.camp);
      if (!st || !c || st.camp !== c.id) return;
      const k = conti(c, t.incontroDi(c));
      if (!k.presenti.length && k.sis && (k.totale || (E.testoMonete(st.borsa) && !st.aChi))) { ctx.toast('Segna almeno un PG in «Chi c\'era»: non c\'è nessuno a cui dare PE e monete', 'errore'); return; }
      if (k.sis) c.senzaPe = !st.usaPe; // la campagna ricorda se si usano i PE
      // Riepilogo animato (src/grafica.js), qui e sullo schermo dei giocatori
      const rie = riepilogo(c, t.incontroDi(c), k);
      const mvp = rie.pg.slice().sort((a, b) => b.fatti - a.fatti)[0];
      c.vittoria = { quando: Date.now(), round: rie.round, sconfitti: rie.sconfitti.slice(0, 12), pe: rie.pe?.totale || 0, testa: rie.pe?.testa || 0,
        mvp: mvp && mvp.fatti > 0 ? { nome: mvp.nome, fatti: mvp.fatti } : null };
      globalThis.Grafica?.vittoria(c.vittoria);
      const r = consegna(k);
      const diario = st.diario;
      st = null;
      t.chiudi(c, diario, r.righe);
      if (r.toccati) ctx.toast(`🏁 Ricompense sulle schede${k.testa ? `: <b>${num(k.testa)} PE</b> a testa` : ''}${r.salgono.length ? `<br>⬆ ${esc(elenco(r.salgono.map((p) => p.nome)))} ${r.salgono.length > 1 ? 'possono' : 'può'} salire di livello` : ''}`);
    },
  };
  const moduli = {
    'fs-oggetto'(f) {
      if (!st || st.camp !== f.get('camp')) return;
      const scritto = String(f.get('nome') || '').trim();
      if (!scritto) return;
      const sis = t.sistemaDi(ctx.campagna(st.camp));
      const nome = (sis && E.voceDi(sis, scritto)?.[0]) || scritto;
      const qta = Math.min(999, Math.max(1, Math.floor(n(f.get('qta'))) || 1));
      const pg = String(f.get('pg') || '');
      const gia = st.righe.find((o) => norm(o.nome) === norm(nome) && o.pg === pg);
      if (gia) gia.qta = n(gia.qta) + qta; else st.righe.push({ id: uid(), nome, qta, valore: '', pg });
      ctx.render();
    },
  };
  function scrivi(el) {
    if (!st || st.camp !== el.dataset.camp) return;
    const k = el.dataset.fs;
    const riga = k.match(/^riga#([^|]+)\|(qta|valore|pg)$/);
    const moneta = k.match(/^borsa\|(crediti|mp|mo|ma|mr)$/);
    if (riga) {
      const o = st.righe.find((x) => x.id === riga[1]);
      if (o) o[riga[2]] = riga[2] === 'qta' ? Math.min(999, Math.max(1, Math.floor(n(el.value)) || 1)) : riga[2] === 'pg' ? el.value : el.value === '' ? '' : Math.max(0, n(el.value));
    } else if (moneta) st.borsa[moneta[1]] = el.value === '' ? '' : Math.max(0, Math.floor(n(el.value)));
    else if (['usaPe', 'tutti', 'diario'].includes(k)) st[k] = el.checked;
    else if (['pe', 'aChi'].includes(k)) st[k] = el.value;
  }
  return {
    apri, sezione, azioni, moduli, testoRiepilogo,
    input(el) { if (!el.dataset.fs) return false; scrivi(el); return true; },
    change(el) { if (!el.dataset.fs) return false; scrivi(el); ctx.render(); return true; },
  };
};
