'use strict';
// Missioni della campagna: c.missioni = [{ id, nome, stato: 'aperta'|'conclusa'|'fallita', secondaria, da, ricompensa, note, tappe: [{ id, testo, fatta }], sessioni: [id], creata }].
// Quelle aperte compaiono anche in «Prima della sessione». Creato da src/app.js, che passa le sue funzioni in «ctx».
window.creaMissioni = function creaMissioni(ctx) {
  const { esc, uid } = ctx;
  const STATI = [['aperta', 'Aperte', 'In corso'], ['conclusa', 'Concluse', 'Conclusa'], ['fallita', 'Fallite', 'Fallita']];
  const elenco = (c) => (Array.isArray(c.missioni) ? c.missioni : (c.missioni = []));
  const lista = (c) => (Array.isArray(c.missioni) ? c.missioni : []);
  const aperte = (c) => lista(c).filter((m) => m.stato === 'aperta').sort((a, b) => !!a.secondaria - !!b.secondaria);
  const fatte = (m) => (m.tappe || []).filter((t) => t.fatta).length;
  const espanse = new Set(); // aperte in modifica: solo a schermo

  // Chi l'ha data: se il nome è di un personaggio della campagna diventa un link
  function chi(c, m) {
    const nome = String(m.da || '').trim();
    if (!nome) return '';
    const p = ctx.personaggiDi(c.id).find((x) => ctx.norm(x.nome) === ctx.norm(nome));
    return p ? `<a href="#/personaggio/${p.id}">${esc(nome)}</a>` : esc(nome);
  }
  function scheda(c, m, ss) {
    const attr = `data-campagna="${c.id}" data-id="${m.id}"`;
    const su = espanse.has(m.id);
    const campo = (k) => `data-mis="${c.id}:${m.id}:${k}"`;
    const legate = (m.sessioni || []).map((id) => ss.find((s) => s.id === id)).filter(Boolean).sort((a, b) => a.numero - b.numero);
    const tappe = (m.tappe || []).map((t) => `<div class="prima-cosa${t.fatta ? ' fatta' : ''}"><label><input type="checkbox" data-azione="mis-tappa" ${attr} data-tappa="${t.id}" ${t.fatta ? 'checked' : ''}> <span>${esc(t.testo)}</span></label>${su ? `<button class="btn-x" data-azione="mis-tappa-x" ${attr} data-tappa="${t.id}" title="Togli la tappa">×</button>` : ''}</div>`).join('');
    const altre = ss.filter((s) => !(m.sessioni || []).includes(s.id));
    return `<section class="pannello mis-scheda mis-${esc(m.stato)}">
      <div class="mis-testa"><h3>${esc(m.nome)}</h3>${m.secondaria ? '<span class="badge">secondaria</span>' : ''}<button class="btn-piccolo" data-azione="mis-apri" ${attr} aria-expanded="${su}">${su ? 'Chiudi' : '✏ Modifica'}</button></div>
      ${su ? `<div class="mis-campi">
        <label>Nome <input ${campo('nome')} value="${esc(m.nome)}"></label>
        <label>Chi l'ha data <input ${campo('da')} value="${esc(m.da || '')}" list="mis-persone" placeholder="Un PNG o un nome"></label>
        <label>Ricompensa <input ${campo('ricompensa')} value="${esc(m.ricompensa || '')}" placeholder="500 mo, un favore…"></label>
        <label>Stato <select ${campo('stato')}>${STATI.map(([k, , t]) => `<option value="${k}" ${m.stato === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="mis-largo">Note <textarea rows="4" ${campo('note')} placeholder="Cosa sanno, cosa c'è davvero sotto, dove porta…">${esc(m.note || '')}</textarea></label>
        <label class="riv"><input type="checkbox" data-azione="mis-secondaria" ${attr} ${m.secondaria ? 'checked' : ''}> Missione secondaria</label></div>`
      : `${m.da || m.ricompensa ? `<div class="mis-dati">${m.da ? `<span><small class="muto">Data da</small> ${chi(c, m)}</span>` : ''}${m.ricompensa ? `<span><small class="muto">Ricompensa</small> ${esc(m.ricompensa)}</span>` : ''}</div>` : ''}
        ${m.note ? `<div class="mis-note">${ctx.renderTesto(m.note, ctx.personaggiDi(c.id), '', c.id)}</div>` : ''}`}
      ${tappe ? `<div class="mis-tappe"><small class="muto">Tappe ${fatte(m)} di ${m.tappe.length}</small>${tappe}</div>` : ''}
      ${su ? `<form class="riga-form" data-form="mis-tappa" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input type="hidden" name="id" value="${m.id}"><input name="testo" id="mis-tappa-${m.id}" placeholder="Nuova tappa: trovare la mappa, parlare con…" required><button>+ Tappa</button></form>` : ''}
      ${legate.length || (su && altre.length) ? `<div class="mis-sessioni">${legate.map((s) => `<span class="chip"><a href="#/sessione/${s.id}">#${esc(s.numero)} ${esc(ctx.titoloSessione(s))}</a>${su ? ` <button class="btn-mini" data-azione="mis-sess-x" ${attr} data-sess="${s.id}" title="Scollega la sessione">×</button>` : ''}</span>`).join('')}
        ${su && altre.length ? `<select data-mis-sess="${c.id}:${m.id}" aria-label="Collega una sessione"><option value="">+ collega una sessione…</option>${altre.map((s) => `<option value="${s.id}">#${esc(s.numero)} ${esc(ctx.titoloSessione(s))}</option>`).join('')}</select>` : ''}</div>` : ''}
      <div class="mis-tasti">${m.stato === 'aperta' ? `<button class="btn-piccolo" data-azione="mis-stato" ${attr} data-stato="conclusa">✔ Conclusa</button><button class="btn-piccolo" data-azione="mis-stato" ${attr} data-stato="fallita">✘ Fallita</button>` : `<button class="btn-piccolo" data-azione="mis-stato" ${attr} data-stato="aperta">↩ Riapri</button>`}
        ${su ? `<button class="btn-piccolo pericolo" data-azione="mis-x" ${attr}>🗑 Elimina</button>` : ''}</div></section>`;
  }
  function vista(c) {
    const ss = ctx.sessioniDi(c.id);
    const pers = ctx.personaggiDi(c.id).filter((p) => p.tipo !== 'PG');
    const gruppi = STATI.map(([k, titolo]) => {
      const mm = k === 'aperta' ? aperte(c) : lista(c).filter((m) => m.stato === k);
      return mm.length ? `<h2 class="mis-gruppo">${titolo} <small class="muto">${mm.length}</small></h2><div class="mis-griglia">${mm.map((m) => scheda(c, m, ss)).join('')}</div>` : '';
    }).join('');
    return `<form class="riga-form" data-form="mis-nuova" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input name="nome" id="mis-nuova" placeholder="Nome della missione" required><button class="primario">Aggiungi missione</button></form>
      <datalist id="mis-persone">${pers.map((p) => `<option value="${esc(p.nome)}">`).join('')}</datalist>
      ${gruppi || '<p class="vuoto">Nessuna missione. Aggiungi quelle che il gruppo ha accettato: chi le ha date, la ricompensa e le tappe.</p>'}`;
  }
  // Riquadro per «Prima della sessione»
  function riassunto(c) {
    return aperte(c).map((m) => {
      const prossima = (m.tappe || []).find((t) => !t.fatta);
      return `<div class="prima-png"><div><b>${esc(m.nome)}</b>${m.secondaria ? ' <small class="muto">secondaria</small>' : ''}${m.da ? ` <small class="muto">da ${chi(c, m)}</small>` : ''}
        ${prossima ? `<div class="muto">Prossima tappa: ${esc(prossima.testo)}${m.tappe.length > 1 ? ` (${fatte(m)} di ${m.tappe.length} fatte)` : ''}</div>` : ''}</div></div>`;
    }).join('');
  }

  const fine = () => { ctx.salva(); ctx.render(); };
  const trova = (cid, id) => { const c = ctx.campagna(cid); return c ? lista(c).find((m) => m.id === id) : null; };
  const di = (el) => trova(el.dataset.campagna, el.dataset.id);
  const azioni = {
    'mis-apri'(el) { const id = el.dataset.id; if (!espanse.delete(id)) espanse.add(id); ctx.render(); },
    'mis-stato'(el) { const m = di(el); if (m) { m.stato = el.dataset.stato; espanse.delete(m.id); fine(); } },
    'mis-secondaria'(el) { const m = di(el); if (m) { m.secondaria = !m.secondaria; fine(); } },
    'mis-tappa'(el) { const t = di(el)?.tappe?.find((x) => x.id === el.dataset.tappa); if (t) { t.fatta = !t.fatta; fine(); } },
    'mis-tappa-x'(el) { const m = di(el); if (m) { m.tappe = m.tappe.filter((x) => x.id !== el.dataset.tappa); fine(); } },
    'mis-sess-x'(el) { const m = di(el); if (m) { m.sessioni = m.sessioni.filter((x) => x !== el.dataset.sess); fine(); } },
    'mis-x'(el) {
      const c = ctx.campagna(el.dataset.campagna), m = di(el);
      if (!m || !confirm(`Eliminare la missione «${m.nome}»? Non passa dal cestino.`)) return;
      c.missioni = c.missioni.filter((x) => x !== m);
      fine();
    },
  };
  const moduli = {
    'mis-nuova'(f) {
      const c = ctx.campagna(f.get('campagna')), nome = String(f.get('nome') || '').trim();
      if (!c || !nome) return;
      const m = { id: uid(), nome, stato: 'aperta', secondaria: false, da: '', ricompensa: '', note: '', tappe: [], sessioni: [], creata: Date.now() };
      elenco(c).push(m);
      espanse.add(m.id);
      fine();
    },
    'mis-tappa'(f) {
      const m = trova(f.get('campagna'), f.get('id')), testo = String(f.get('testo') || '').trim();
      if (!m || !testo) return;
      (m.tappe = m.tappe || []).push({ id: uid(), testo, fatta: false });
      fine();
      document.getElementById('mis-tappa-' + m.id)?.focus();
    },
  };
  const CAMPI = ['nome', 'da', 'ricompensa', 'note', 'stato'];
  return {
    vista, riassunto, aperte, azioni, moduli,
    input(el) {
      if (!el.dataset.mis) return false;
      const [cid, id, k] = el.dataset.mis.split(':');
      const m = trova(cid, id);
      if (m && CAMPI.includes(k) && k !== 'stato' && (k !== 'nome' || el.value.trim())) { m[k] = el.value; ctx.salva(); }
      return true;
    },
    change(el) {
      if (el.dataset.misSess) {
        const m = trova(...el.dataset.misSess.split(':'));
        if (m && el.value) { m.sessioni = [...new Set([...(m.sessioni || []), el.value])]; fine(); }
        return true;
      }
      if (!el.dataset.mis) return false;
      const [cid, id, k] = el.dataset.mis.split(':');
      const m = trova(cid, id);
      if (m && k === 'stato') { m.stato = el.value; fine(); }
      return true;
    },
  };
};
