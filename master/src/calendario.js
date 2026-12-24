'use strict';
// Calendario di gioco: la data nel mondo della campagna, con gli eventi. I conti (window.Calendario) sono separati dalla pagina.
// c.calendario = { tipo, sigla, mesi: [{ nome, giorni }], settimana: [nomi], bis: { ogni, mese } | 'gregoriano' | null, sfasa, anno, mese, giorno, eventi: [{ id, anno, mese, giorno, titolo, note, ogniAnno, sessione }] }.
// I mesi e i giorni partono da: mese 0, giorno 1.
(function () {
  const mesi = (t) => t.split(',').map((x) => { const [nome, giorni] = x.split(':'); return { nome, giorni: Number(giorni) }; });
  // Mesi e giorni di Golarion, con l'anno bisestile ogni 8: Golarion Insider, «Calendario di Absalom»
  const GOLARION = 'Abadius:31,Calistril:28,Pharast:31,Gozran:30,Desnus:31,Sarenith:30,Erastus:31,Arodus:31,Rova:30,Lamashan:31,Neth:30,Kuthona:31';
  const GIORNI_GOL = ['Lunadì', 'Lavordì', 'Prosperodì', 'Votodì', 'Fuocodì', 'Astrodì', 'Soledì'];
  const TERRA = 'gennaio:31,febbraio:28,marzo:31,aprile:30,maggio:31,giugno:30,luglio:31,agosto:31,settembre:30,ottobre:31,novembre:30,dicembre:31';
  const GIORNI_TERRA = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
  const TIPI = {
    golarion: { nome: 'Golarion (Calendario di Absalom)', sigla: 'CA', anno: 4715, mesi: GOLARION, settimana: GIORNI_GOL, bis: { ogni: 8, mese: 1 } },
    patti: { nome: 'Mondi del Patto (Starfinder)', sigla: 'DG', anno: 320, mesi: GOLARION, settimana: GIORNI_GOL, bis: null },
    // Dodici mesi di 30 giorni; i cinque giorni di festa stanno tra un mese e l'altro
    faerun: { nome: 'Faerûn (Forgotten Realms)', sigla: 'CV', anno: 1492, settimana: ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°'], decadi: true, bis: null,
      mesi: 'Hammer:30,Mezzinverno:1,Alturiak:30,Ches:30,Tarsakh:30,Prato Verde:1,Mirtul:30,Kythorn:30,Flamerule:30,Mezza Estate:1,Eleasis:30,Eleint:30,Alto Raccolto:1,Marpenoth:30,Uktar:30,Festa della Luna:1,Nightal:30' },
    medioevo: { nome: 'Terra, Medioevo (giuliano)', sigla: 'd.C.', anno: 1230, mesi: TERRA, settimana: GIORNI_TERRA, bis: { ogni: 4, mese: 1 }, sfasa: 5 },
    terra: { nome: 'Terra, oggi (gregoriano)', sigla: '', anno: 2026, mesi: TERRA, settimana: GIORNI_TERRA, bis: 'gregoriano', sfasa: 0 },
    mio: { nome: 'Un calendario mio', sigla: '', anno: 1, mesi: 'Primo:30,Secondo:30,Terzo:30,Quarto:30', settimana: ['Primo', 'Secondo', 'Terzo', 'Quarto', 'Quinto', 'Sesto', 'Settimo'], bis: null },
  };
  const PER_REGOLE = { pf1: 'golarion', sf: 'patti', dnd: 'faerun', vsb: 'medioevo' };
  const mod = (a, b) => ((a % b) + b) % b;
  const meseBis = (cal) => (cal.bis === 'gregoriano' ? 1 : cal.bis?.mese ?? -1);
  function bisestile(cal, a) {
    if (!cal.bis) return false;
    if (cal.bis === 'gregoriano') return (mod(a, 4) === 0 && mod(a, 100) !== 0) || mod(a, 400) === 0;
    return mod(a, cal.bis.ogni) === 0;
  }
  const giorniMese = (cal, a, m) => cal.mesi[m].giorni + (m === meseBis(cal) && bisestile(cal, a) ? 1 : 0);
  const base = (cal) => cal.mesi.reduce((t, m) => t + m.giorni, 0);
  // Giorni passati dal 1° giorno dell'anno 1 (0) al primo dell'anno a
  function inizioAnno(cal, a) {
    const n = a - 1;
    const bis = !cal.bis ? 0 : cal.bis === 'gregoriano' ? Math.floor(n / 4) - Math.floor(n / 100) + Math.floor(n / 400) : Math.floor(n / cal.bis.ogni);
    return n * base(cal) + bis;
  }
  function assoluto(cal, { anno, mese, giorno }) {
    let n = inizioAnno(cal, anno) + giorno - 1;
    for (let m = 0; m < mese; m++) n += giorniMese(cal, anno, m);
    return n;
  }
  function daAssoluto(cal, n) {
    let anno = Math.floor(n / (base(cal) + 0.3)) + 1;
    while (inizioAnno(cal, anno) > n) anno -= 1;
    while (inizioAnno(cal, anno + 1) <= n) anno += 1;
    let resto = n - inizioAnno(cal, anno), mese = 0;
    while (resto >= giorniMese(cal, anno, mese)) { resto -= giorniMese(cal, anno, mese); mese += 1; }
    return { anno, mese, giorno: resto + 1 };
  }
  const piu = (cal, d, giorni) => daAssoluto(cal, assoluto(cal, d) + giorni);
  // Posto nella settimana (0 = primo giorno). Con le decadi ogni mese riparte da capo
  const nellaSettimana = (cal, d) => (cal.decadi ? (d.giorno - 1) % cal.settimana.length : mod(assoluto(cal, d) + (cal.sfasa || 0), cal.settimana.length));
  function valida(cal, d) {
    const anno = Math.trunc(Number(d.anno)) || 1;
    const mese = Math.min(cal.mesi.length - 1, Math.max(0, Math.trunc(Number(d.mese)) || 0));
    return { anno, mese, giorno: Math.min(giorniMese(cal, anno, mese), Math.max(1, Math.trunc(Number(d.giorno)) || 1)) };
  }
  // In una festa di un giorno solo il numero non si scrive
  const scrivi = (cal, d, conGiorno = true) => [conGiorno && !cal.decadi ? cal.settimana[nellaSettimana(cal, d)] : '', cal.mesi[d.mese].giorni === 1 ? '' : d.giorno, cal.mesi[d.mese].nome, d.anno, cal.sigla].filter((x) => x !== '' && x != null).join(' ');
  function nuovo(tipo) {
    const t = TIPI[tipo] || TIPI.mio;
    return { tipo: TIPI[tipo] ? tipo : 'mio', sigla: t.sigla, mesi: mesi(t.mesi), settimana: [...t.settimana], bis: t.bis && typeof t.bis === 'object' ? { ...t.bis } : t.bis, sfasa: t.sfasa || 0, ...(t.decadi ? { decadi: true } : {}), anno: t.anno, mese: 0, giorno: 1, eventi: [] };
  }
  // Eventi tra due giorni assoluti compresi, in ordine: [{ e, n, data }]. Quelli annuali tornano ogni anno (dal loro in poi)
  function eventiTra(cal, da, a) {
    const out = [];
    for (const e of cal.eventi || []) {
      if (e.mese >= cal.mesi.length) continue;
      const anni = e.ogniAnno ? [] : [e.anno];
      if (e.ogniAnno) for (let y = Math.max(e.anno, daAssoluto(cal, da).anno); y <= daAssoluto(cal, a).anno; y++) anni.push(y);
      for (const anno of anni) {
        if (e.giorno > giorniMese(cal, anno, e.mese)) continue;
        const data = { anno, mese: e.mese, giorno: e.giorno }, n = assoluto(cal, data);
        if (n >= da && n <= a) out.push({ e, n, data });
      }
    }
    return out.sort((x, y) => x.n - y.n);
  }
  // «Nome 30» o «Nome: 30», uno per riga
  function leggiMesi(testo) {
    return String(testo || '').split('\n').map((r) => r.trim()).filter(Boolean).slice(0, 40).map((r) => { const x = /^(.*?)[\s:,=]+(\d+)$/.exec(r); return { nome: (x ? x[1] : r).trim(), giorni: Math.min(400, Math.max(1, x ? Number(x[2]) : 30)) }; });
  }
  globalThis.Calendario = { TIPI, PER_REGOLE, nuovo, bisestile, giorniMese, assoluto, daAssoluto, piu, nellaSettimana, valida, scrivi, eventiTra, leggiMesi };
})();

window.creaCalendario = function creaCalendario(ctx) {
  const { esc, uid } = ctx;
  const K = globalThis.Calendario;
  const viste = {}; // per campagna: { anno, mese, scelto, modifica: id dell'evento aperto } mostrati, solo a schermo
  const oggi = (cal) => ({ anno: cal.anno, mese: cal.mese, giorno: cal.giorno });
  const stessa = (a, b) => a.anno === b.anno && a.mese === b.mese && a.giorno === b.giorno;
  const vistaDi = (c) => {
    const cal = c.calendario, v = viste[c.id];
    if (v && v.mese < cal.mesi.length) return v;
    return (viste[c.id] = { anno: cal.anno, mese: cal.mese, scelto: oggi(cal) });
  };
  const fra = (n) => (n === 0 ? 'oggi' : n === 1 ? 'domani' : n < 0 ? `${-n} giorni fa` : `tra ${n} giorni`);
  const opzMesi = (cal, m) => cal.mesi.map((x, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${esc(x.nome)}</option>`).join('');

  const scegliSessione = (ss, id = '') => (ss.length ? `<select name="sessione" aria-label="Sessione collegata"><option value="">nessuna sessione collegata</option>${[...ss].reverse().map((s) => `<option value="${s.id}" ${s.id === id ? 'selected' : ''}>#${esc(s.numero)} ${esc(ctx.titoloSessione(s))}</option>`).join('')}</select>` : '');
  // Un evento aperto per cambiarlo: titolo, testo, data, sessione
  function modulo(c, e, ss) {
    const cal = c.calendario;
    return `<form class="cal-nuovo cal-modifica" data-form="cal-evento-salva" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><input type="hidden" name="id" value="${e.id}">
      <input name="titolo" id="cal-mod-titolo" value="${esc(e.titolo)}" aria-label="Titolo" required><textarea name="note" rows="10" placeholder="Cosa succede, chi c'è, cosa sanno i personaggi…" aria-label="Testo dell'evento">${esc(e.note || '')}</textarea>
      <div class="cal-quando"><input name="giorno" type="number" min="1" value="${e.giorno}" aria-label="Giorno" required><select name="mese" aria-label="Mese">${opzMesi(cal, e.mese)}</select><input name="anno" type="number" value="${e.anno}" aria-label="Anno" required${e.ogniAnno ? ' title="Il primo anno in cui succede"' : ''}></div>
      ${scegliSessione(ss, e.sessione)}<label class="riv"><input type="checkbox" name="ogniAnno" value="1" ${e.ogniAnno ? 'checked' : ''}> Si ripete ogni anno</label>
      <div class="cal-quando"><button class="primario">Salva</button><button type="button" data-azione="cal-evento-lascia" data-campagna="${c.id}">Annulla</button></div></form>`;
  }

  function vista(c) {
    const cal = c.calendario;
    if (!cal?.mesi?.length) {
      const pre = K.PER_REGOLE[ctx.scheda(c)] || 'mio';
      return `<section class="pannello cal-scelta"><h3>Che calendario usa la campagna?</h3>
        <form data-form="cal-crea"><input type="hidden" name="campagna" value="${c.id}"><div class="cal-tipi">${Object.entries(K.TIPI).map(([k, t]) => `<label class="riv"><input type="radio" name="tipo" value="${k}" ${k === pre ? 'checked' : ''}> <span>${esc(t.nome)}</span></label>`).join('')}</div>
        <label class="cal-anno">Anno di partenza <input name="anno" type="number" placeholder="${esc(K.TIPI[pre].anno)}"></label>
        <button class="primario">Crea il calendario</button></form>
        <p class="muto">Mesi, giorni della settimana e data si possono cambiare anche dopo.</p></section>`;
    }
    const v = vistaDi(c), ora = oggi(cal), attr = `data-campagna="${c.id}"`;
    const nOra = K.assoluto(cal, ora);
    const primo = { anno: v.anno, mese: v.mese, giorno: 1 }, quanti = K.giorniMese(cal, v.anno, v.mese), n1 = K.assoluto(cal, primo);
    const delMese = K.eventiTra(cal, n1, n1 + quanti - 1);
    const caselle = Array.from({ length: K.nellaSettimana(cal, primo) }, () => '<span class="cal-vuota"></span>');
    for (let g = 1; g <= quanti; g++) {
      const d = { anno: v.anno, mese: v.mese, giorno: g }, ev = delMese.filter((x) => x.data.giorno === g);
      caselle.push(`<button class="cal-giorno${stessa(d, ora) ? ' oggi' : ''}${stessa(d, v.scelto) ? ' scelto' : ''}${ev.length ? ' con-eventi' : ''}" data-azione="cal-giorno" ${attr} data-g="${g}" aria-label="${esc(K.scrivi(cal, d))}${ev.length ? `, ${ev.length} eventi` : ''}" ${stessa(d, ora) ? 'aria-current="date"' : ''}><b>${g}</b>${ev.slice(0, 2).map((x) => `<small>${esc(x.e.titolo)}</small>`).join('')}${ev.length > 2 ? `<small>+${ev.length - 2}</small>` : ''}</button>`);
    }
    const nSc = K.assoluto(cal, v.scelto), delGiorno = K.eventiTra(cal, nSc, nSc);
    const ss = ctx.sessioniDi(c.id);
    const breve = (x) => (x.length > 220 ? `${x.slice(0, 220).trimEnd()}…` : x);
    const voce = ({ e, n }, quando) => { if (!quando && v.modifica === e.id) return modulo(c, e, ss); const s = e.sessione && ss.find((x) => x.id === e.sessione); return `<div class="prima-png"><div><b>${esc(e.titolo)}</b>${e.ogniAnno ? ' <small class="muto">ogni anno</small>' : ''}${quando ? ` <small class="muto">${esc(K.scrivi(cal, K.daAssoluto(cal, n)))} · ${fra(n - nOra)}</small>` : ''}${e.note ? `<div class="muto cal-testo">${esc(quando ? breve(e.note) : e.note)}</div>` : ''}${s ? `<div><a href="#/sessione/${s.id}">#${esc(s.numero)} ${esc(ctx.titoloSessione(s))}</a></div>` : ''}</div>
        <span class="cal-tasti"><button class="btn-mini" data-azione="cal-evento-apri" ${attr} data-id="${e.id}" data-n="${n}" title="Modifica l'evento e il suo testo" aria-label="Modifica «${esc(e.titolo)}»">✏️</button>${quando ? '' : `<button class="btn-x" data-azione="cal-evento-x" ${attr} data-id="${e.id}" title="Togli l'evento">×</button>`}</span></div>`; };
    const prossimi = K.eventiTra(cal, nOra + 1, nOra + 60);
    return `<section class="pannello cal-oggi"><div><small class="muto">Oggi nel mondo di gioco</small><div class="cal-data">${esc(K.scrivi(cal, ora))}</div></div>
        <div class="cal-passi"><button data-azione="cal-passa" ${attr} data-n="-1" title="Torna al giorno prima">−1</button><button class="primario" data-azione="cal-passa" ${attr} data-n="1">+1 giorno</button><button data-azione="cal-passa" ${attr} data-n="${cal.settimana.length}">+${cal.settimana.length} giorni</button>
          <form class="cal-altri" data-form="cal-passa"><input type="hidden" name="campagna" value="${c.id}"><input name="n" type="number" placeholder="giorni" aria-label="Quanti giorni far passare" required><button>Passa</button></form></div></section>
      <div class="cal-corpo"><section class="pannello cal-mese"><div class="cal-testa"><button data-azione="cal-mese" ${attr} data-n="-1" title="Mese prima">‹</button><h3>${esc(cal.mesi[v.mese].nome)} ${esc(v.anno)} ${esc(cal.sigla)}</h3><button data-azione="cal-mese" ${attr} data-n="1" title="Mese dopo">›</button>
          ${v.anno === ora.anno && v.mese === ora.mese ? '' : `<button class="btn-piccolo" data-azione="cal-torna" ${attr}>Torna a oggi</button>`}</div>
        <div class="cal-griglia" style="--giorni:${cal.settimana.length}">${cal.settimana.map((g) => `<span class="cal-nome" title="${esc(g)}">${esc(cal.decadi ? g : g.slice(0, 3))}</span>`).join('')}${caselle.join('')}</div></section>
      <div class="cal-lato"><section class="pannello"><h3>${esc(K.scrivi(cal, v.scelto))}</h3>
          ${delGiorno.map((x) => voce(x)).join('') || '<p class="muto">Nessun evento in questo giorno.</p>'}
          <form class="cal-nuovo" data-form="cal-evento" autocomplete="off"><input type="hidden" name="campagna" value="${c.id}"><div class="cal-riga"><input name="titolo" id="cal-titolo" placeholder="Nuovo evento in questo giorno" aria-label="Nuovo evento" required><button title="Aggiungi l'evento">+ Aggiungi</button></div>
            <details class="cal-piu"><summary>Testo, sessione, ogni anno</summary><textarea name="note" rows="3" placeholder="Testo (facoltativo)" aria-label="Testo dell'evento"></textarea>
            ${scegliSessione(ss)}
            <label class="riv"><input type="checkbox" name="ogniAnno" value="1"> Si ripete ogni anno</label></details></form>
          ${stessa(v.scelto, ora) ? '' : `<button class="btn-piccolo" data-azione="cal-oggi" ${attr}>Fai diventare oggi questo giorno</button>`}</section>
        <section class="pannello"><h3>Prossimi 60 giorni</h3>${prossimi.map((x) => voce(x, true)).join('') || '<p class="muto">Niente in programma.</p>'}</section></div></div>
      <details class="pannello cal-imposta"><summary>Data e calendario</summary>
        <form data-form="cal-data" class="riga-form"><input type="hidden" name="campagna" value="${c.id}"><label>Giorno <input name="giorno" type="number" min="1" value="${ora.giorno}"></label><label>Mese <select name="mese">${opzMesi(cal, ora.mese)}</select></label><label>Anno <input name="anno" type="number" value="${ora.anno}"></label>
          ${cal.decadi ? '' : `<label>È un <select name="settimana">${cal.settimana.map((g, i) => `<option value="${i}" ${i === K.nellaSettimana(cal, ora) ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>`}<button>Imposta la data</button></form>
        <form data-form="cal-forma" class="cal-forma"><input type="hidden" name="campagna" value="${c.id}"><label>Mesi, uno per riga con i giorni <textarea name="mesi" rows="8">${esc(cal.mesi.map((m) => `${m.nome} ${m.giorni}`).join('\n'))}</textarea></label>
          <label>Giorni della settimana, separati da virgole <textarea name="settimana" rows="3">${esc(cal.settimana.join(', '))}</textarea></label><label>Sigla dell'anno <input name="sigla" value="${esc(cal.sigla)}"></label><div><button>Salva mesi e settimana</button></div></form>
        <button class="btn-piccolo pericolo" data-azione="cal-elimina" ${attr}>Elimina il calendario</button></details>`;
  }
  // Riquadro per «Prima della sessione»: la data di oggi e gli eventi vicini
  function riassunto(c) {
    const cal = c.calendario;
    if (!cal?.mesi?.length) return '';
    const n = K.assoluto(cal, oggi(cal));
    return `<div class="cal-data cal-data-piccola">${esc(K.scrivi(cal, oggi(cal)))}</div>${K.eventiTra(cal, n, n + 30).slice(0, 6).map((x) => `<div class="prima-png"><div><b>${esc(x.e.titolo)}</b> <small class="muto">${fra(x.n - n)}</small>${x.e.note ? `<div class="muto cal-testo">${esc(x.e.note.length > 220 ? `${x.e.note.slice(0, 220).trimEnd()}…` : x.e.note)}</div>` : ''}</div></div>`).join('')}`;
  }

  const fine = () => { ctx.salva(); ctx.render(); };
  const di = (id) => { const c = ctx.campagna(id); return c?.calendario ? c : null; };
  function vaiA(c, d) { Object.assign(c.calendario, d); viste[c.id] = { anno: d.anno, mese: d.mese, scelto: d }; }
  // Fa passare i giorni e dice quali eventi si sono incontrati
  function passa(c, n) {
    if (!c || !Number.isFinite(n) || !n || Math.abs(n) > 1e6) return;
    const cal = c.calendario, da = K.assoluto(cal, oggi(cal));
    vaiA(c, K.daAssoluto(cal, da + n));
    fine();
    const ev = n > 0 ? K.eventiTra(cal, da + 1, da + n) : [];
    if (ev.length) ctx.toast(`📅 ${ev.slice(0, 5).map((x) => `<b>${esc(x.e.titolo)}</b> (${esc(K.scrivi(cal, x.data, false))})`).join('<br>')}${ev.length > 5 ? `<br>e altri ${ev.length - 5}` : ''}`);
  }
  const azioni = {
    'cal-passa'(el) { passa(di(el.dataset.campagna), Number(el.dataset.n)); },
    'cal-mese'(el) { const c = di(el.dataset.campagna); if (!c) return; const v = vistaDi(c), tot = c.calendario.mesi.length, m = v.mese + Number(el.dataset.n); v.anno += Math.floor(m / tot); v.mese = ((m % tot) + tot) % tot; ctx.render(); },
    'cal-torna'(el) { delete viste[el.dataset.campagna]; ctx.render(); },
    'cal-giorno'(el) { const c = di(el.dataset.campagna); if (!c) return; const v = vistaDi(c); v.scelto = { anno: v.anno, mese: v.mese, giorno: Number(el.dataset.g) }; delete v.modifica; ctx.render(); },
    'cal-oggi'(el) { const c = di(el.dataset.campagna); if (c) { vaiA(c, vistaDi(c).scelto); fine(); } },
    // Dai «prossimi giorni» porta al giorno dell'evento, dove si apre il modulo
    'cal-evento-apri'(el) {
      const c = di(el.dataset.campagna);
      if (!c?.calendario.eventi.some((x) => x.id === el.dataset.id)) return;
      const d = K.daAssoluto(c.calendario, Number(el.dataset.n));
      viste[c.id] = { anno: d.anno, mese: d.mese, scelto: d, modifica: el.dataset.id };
      ctx.render();
      const campo = document.getElementById('cal-mod-titolo');
      campo?.focus({ preventScroll: true });
      campo?.scrollIntoView?.({ block: 'nearest' });
    },
    'cal-evento-lascia'(el) { const v = viste[el.dataset.campagna]; if (v) delete v.modifica; ctx.render(); },
    'cal-evento-x'(el) { const c = di(el.dataset.campagna), e = c?.calendario.eventi.find((x) => x.id === el.dataset.id); if (e && confirm(`Togliere l'evento «${e.titolo}»${e.ogniAnno ? ' da tutti gli anni' : ''}?`)) { c.calendario.eventi = c.calendario.eventi.filter((x) => x !== e); fine(); } },
    'cal-elimina'(el) { const c = di(el.dataset.campagna); if (c && confirm(`Eliminare il calendario con ${c.calendario.eventi.length} eventi? Non passa dal cestino.`)) { delete c.calendario; delete viste[c.id]; fine(); } },
  };
  const moduli = {
    'cal-crea'(f) {
      const c = ctx.campagna(f.get('campagna'));
      if (!c || c.calendario?.mesi?.length) return;
      c.calendario = K.nuovo(f.get('tipo'));
      if (Number(f.get('anno'))) c.calendario.anno = Math.trunc(Number(f.get('anno')));
      delete viste[c.id];
      fine();
    },
    'cal-passa'(f) { passa(di(f.get('campagna')), Math.trunc(Number(f.get('n')))); },
    'cal-data'(f) {
      const c = di(f.get('campagna'));
      if (!c) return;
      const cal = c.calendario, d = K.valida(cal, { anno: f.get('anno'), mese: f.get('mese'), giorno: f.get('giorno') });
      const vecchia = K.nellaSettimana(cal, oggi(cal)), chiesta = f.get('settimana');
      // Il giorno della settimana si sposta solo se è stato cambiato a mano: altrimenti segue la data
      if (chiesta != null && Number(chiesta) !== vecchia) { const l = cal.settimana.length; cal.sfasa = (((cal.sfasa || 0) + Number(chiesta) - K.nellaSettimana(cal, d)) % l + l) % l; }
      vaiA(c, d);
      fine();
    },
    'cal-forma'(f) {
      const c = di(f.get('campagna'));
      if (!c) return;
      const cal = c.calendario, mesi = K.leggiMesi(f.get('mesi')), sett = String(f.get('settimana') || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 14);
      if (!mesi.length || !sett.length) { ctx.toast('Servono almeno un mese e un giorno della settimana', 'errore'); return; }
      const fuori = cal.eventi.filter((e) => e.mese >= mesi.length).length;
      if (fuori && !confirm(`${fuori} eventi stanno in mesi che non ci sarebbero più e non si vedrebbero. Continuare?`)) return;
      cal.mesi = mesi; cal.settimana = sett; cal.sigla = String(f.get('sigla') || '').trim();
      vaiA(c, K.valida(cal, oggi(cal)));
      fine();
      ctx.toast('Calendario aggiornato');
    },
    'cal-evento'(f) {
      const c = di(f.get('campagna')), titolo = String(f.get('titolo') || '').trim();
      if (!c || !titolo) return;
      (c.calendario.eventi = c.calendario.eventi || []).push({ id: uid(), ...vistaDi(c).scelto, titolo, note: String(f.get('note') || '').trim(), ogniAnno: !!f.get('ogniAnno'), sessione: f.get('sessione') || '' });
      fine();
    },
    'cal-evento-salva'(f) {
      const c = di(f.get('campagna')), e = c?.calendario.eventi.find((x) => x.id === f.get('id')), titolo = String(f.get('titolo') || '').trim();
      if (!e || !titolo) return;
      const cal = c.calendario, chiesto = Math.trunc(Number(f.get('giorno'))), d = K.valida(cal, { anno: f.get('anno'), mese: f.get('mese'), giorno: chiesto });
      const stessaData = e.anno === d.anno && e.mese === d.mese && e.giorno === chiesto; // il 29 di un mese bisestile resta il 29
      Object.assign(e, stessaData ? {} : d, { titolo, note: String(f.get('note') || '').trim(), ogniAnno: !!f.get('ogniAnno') });
      if (f.get('sessione') != null) e.sessione = f.get('sessione');
      // Data cambiata: si va al giorno nuovo, così si vede dov'è finito
      if (stessaData) delete vistaDi(c).modifica; else { const s = K.valida(cal, { ...d, anno: e.ogniAnno ? Math.max(d.anno, vistaDi(c).scelto.anno) : d.anno }); viste[c.id] = { anno: s.anno, mese: s.mese, scelto: s }; }
      fine();
      ctx.toast(!stessaData && d.giorno !== chiesto ? `Il mese non ha il giorno ${esc(chiesto)}: evento messo al ${esc(K.scrivi(cal, d, false))}` : `📅 <b>${esc(titolo)}</b> aggiornato`);
    },
  };
  return { vista, riassunto, azioni, moduli };
};
