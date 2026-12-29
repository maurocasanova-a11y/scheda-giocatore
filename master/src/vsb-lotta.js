'use strict';
// Vampiri: Secoli Bui, combattimento: armi, armature e scudi del manuale (pp. 350-351), attacco con le manovre (pp. 347-349),
// difesa (schivare, bloccare, parare), danno e assorbimento per tipo. Lo usano la scheda (src/vsb.js) e il tracker.
(function () {
  // nome|gruppo|dadi oltre la Forza|tipo|Forza minima|occultabilità|altro (due = a due mani, pen = penetrazione, d1 = difficoltà +1,
  // 2m = anche a due mani: Forza minima/dadi, spazza = +2 dadi per la Spazzata, para = difficoltà per parare)|da lancio: dadi/gittata/minima/altro
  const MISCHIA = `
Accetta|Asce|1|L|2|A||1/20/2/d1
Ascia|Asce|2|L|3|M||
Ascia da Guerra|Asce|4|L|4|N|due|
Piccone|Asce|2|L|4|N|pen3|
Bastone|Armi contundenti|3|C|2|N|spazza|
Martello da Guerra|Armi contundenti|4|C|4|N|due|
Mazza|Armi contundenti|3|C|3|M||
Mazza Ferrata|Armi contundenti|3|L|3|M||
Randello|Armi contundenti|2|C|2|A||
Coltello|Spade|0|L|2|T||0/15/2/d1
Pugnale|Spade|1|L|1|A|pen2 para5|1/20/0/
Sciabola|Spade|2|L|3|M||
Spada|Spade|2|L|3|N|2m2/3|
Spadone|Spade|4|L|4|N|due|
Alabarda|Armi ad asta|4|L|3|N|due d1|
Lancia|Armi ad asta|2|L|2|N|pen2 2m3/3|2/40/3/pen2
Forcone|Armi ad asta|1|L|2|N|pen1 due|
Giavellotto|Armi ad asta|0|L|2|N||2/50/2/pen2
Lancia (a cavallo)|Armi ad asta|3|L|3|N|pen3|`;
  // nome|danno|tipo|gittata|occultabilità|Forza minima|penetrazione
  const TIRO = `
Arco Corto|2|L|60|M|3|2
Arco Lungo|4|L|120|N|4|4
Balestra|3|L|90|M|3|2
Balestra Pesante|4|L|90|N|4|3
Fionda|3|C|40|T|2|0`;
  const N = Number;
  const altro = (t) => { const o = {}; for (const x of String(t || '').split(' ').filter(Boolean)) { if (x === 'due') o.due = true; else if (x === 'spazza') o.spazza = 2; else if (x === 'd1') o.diff = 1; else if (/^pen/.test(x)) o.pen = N(x.slice(3)); else if (/^para/.test(x)) o.para = N(x.slice(4)); else { const [min, dadi] = x.slice(2).split('/').map(N); o.dueMani = { min, dadi }; } } return o; };
  const righe = (t) => t.trim().split('\n').map((r) => r.split('|'));
  const ARMI = {};
  for (const [nome, gruppo, dadi, tipo, min, occ, x, l] of righe(MISCHIA)) {
    ARMI[nome] = { nome, gruppo, modo: 'mischia', forza: true, dadi: N(dadi), tipo, min: N(min), occ, ...altro(x) };
    if (l) { const [d, g, m, y] = l.split('/'); ARMI[nome].lancio = { dadi: N(d), gittata: N(g), min: N(m), ...altro(y) }; }
  }
  for (const [nome, dadi, tipo, gittata, occ, min, pen] of righe(TIRO)) ARMI[nome] = { nome, gruppo: 'Armi con munizioni', modo: 'tiro', forza: false, dadi: N(dadi), tipo, gittata: N(gittata), occ, min: N(min), pen: N(pen) };
  ARMI.Pietra = { nome: 'Pietra', gruppo: 'Armi da lancio', modo: 'lancio', forza: true, dadi: 0, tipo: 'C', gittata: 40, occ: 'T', min: 2, diff: 1 };
  window.VSB_ARMI = {
    ARMI,
    // Classe: nome, punteggio, penalità
    ARMATURE: [['Nessuna', 0, 0], ['Classe 1 · abiti pesanti', 1, 0], ['Classe 2 · stoffa o tessuto', 2, 1], ['Classe 3 · struttura mista', 3, 1], ['Classe 4 · armatura pesante', 4, 2], ['Classe 5 · armatura da cavaliere', 5, 3]],
    // Scudo: nome, difficoltà per parare, difficoltà in più agli attacchi
    SCUDI: { piccolo: ['Scudo piccolo', 4, 0], medio: ['Scudo medio', 6, 1] },
    OCCULTA: { T: 'in tasca', A: 'sotto un abito largo', M: 'sotto un mantello', N: 'non si nasconde' },
    // Attacchi senz'armi: nome, Attributo, dadi in più, difficoltà, danno oltre la Forza (null = nessuno), tipo, nota
    RISSA: {
      pugno: ['Pugno', 'DES', 0, 0, 0, 'C', ''],
      calcio: ['Calcio', 'DES', 0, 1, 1, 'C', ''],
      artigli: ['Artigli', 'DES', 0, 0, 1, 'A', ''],
      morso: ['Morso', 'DES', 1, 0, 1, 'A', 'solo dopo una presa, una stretta o una lotta riuscita'],
      presa: ['Presa', 'FOR', 0, 0, 0, 'C', 'il bersaglio resta afferrato: per liberarsi Forza + Rissa contrapposti'],
      stretta: ['Stretta', 'FOR', 0, 1, null, 'C', 'il bersaglio resta immobilizzato se non vince Forza + Rissa contrapposti'],
      placcaggio: ['Placcaggio', 'FOR', 0, 1, 1, 'C', 'tutti e due tirano Destrezza + Atletica (diff. 7) o finiscono a terra; il bersaglio ha difficoltà +1 nel turno dopo'],
    },
    // Manovre che si sommano all'attacco: nome, difficoltà, danno, dove valgono (m mischia e rissa, a armi da mischia, d distanza), nota
    MANOVRE: {
      '': ['Attacco normale', 0, 0, 'mad', ''],
      duro: ['Duro colpo', 1, 2, 'm', 'in questo turno niente difesa'],
      contro: ['Contrattacco', 1, 1, 'm', 'dopo una schivata o un blocco riusciti; chi si difende ha difficoltà +2'],
      spazzata: ['Spazzata', 1, 0, 'm', 'il bersaglio finisce a terra'],
      disarmare: ['Disarmare', 1, 0, 'a', 'se il danno supera la Forza del bersaglio, l’arma vola via'],
      trafiggere: ['Trafiggere il cuore', 3, 0, 'ad', '3 successi nel danno: colpito il cuore'],
      medio: ['Mirato: arto, scudo, spada', 1, 0, 'mad', ''],
      piccolo: ['Mirato: testa, mano, coltello', 2, 1, 'mad', ''],
      preciso: ['Mirato: occhio, cuore, anello', 3, 2, 'mad', ''],
    },
  };
})();

window.creaVSBLotta = function creaVSBLotta(ctx, api) {
  const { esc, uid } = ctx;
  const { n, val, valOra, piuDisc, dati, calcola, eGhoul, eMortale, catAbil, fatto, opz, spendi, applicaDanno } = api;
  const { ARMI, ARMATURE, SCUDI, OCCULTA, RISSA, MANOVRE } = window.VSB_ARMI;
  const TIPI = { C: 'contundenti', L: 'letali', A: 'aggravati' };
  const SEGNI = { C: '/', L: 'X', A: '✱' };
  const errore = (t) => { ctx.toast(t, 'errore'); return null; };
  const segno = (v) => (v ? ` ${v > 0 ? '+' : '−'}${Math.abs(v)}` : '');

  // Scelte del prossimo attacco e colpi in attesa di difesa e danno: valgono finché l'app è aperta
  const scelte = {};
  const scelta = (id) => (scelte[id] = scelte[id] || { att: '', man: '', bers: '', multi: 0, diff: 0, dadi: 0, danni: 1, tipo: 'L' });
  const colpi = {};

  const armatura = (d) => ARMATURE[n(d.armatura)] || ARMATURE[0];
  const armaDi = (x) => (x.k && ARMI[x.k] ? { ...ARMI[x.k], id: x.id, inDue: !!x.due } : { nome: x.nome || 'Arma', modo: x.modo || 'mischia', forza: x.modo !== 'tiro', dadi: n(x.dadi), tipo: TIPI[x.tipo] ? x.tipo : 'L', min: 0, pen: n(x.pen), id: x.id, mia: true });

  // ---- Attacchi possibili ----
  function attacchi(p) {
    const d = dati(p);
    const out = [];
    for (const x of d.armi) {
      const a = armaDi(x);
      let { dadi, min } = a;
      if (a.dueMani && a.inDue) ({ dadi, min } = a.dueMani);
      // Un'arma a due mani impugnata con una sola (l'altra regge lo scudo) chiede 2 di Forza in più
      if (a.due && d.scudo) min += 2;
      out.push({ k: `arma:${a.id}`, nome: a.nome + (a.dueMani && a.inDue ? ' a due mani' : ''), modo: a.modo, abil: { mischia: 'Armi da Mischia', tiro: 'Tiro con l’Arco', lancio: 'Atletica' }[a.modo], attr: 'DES', piu: 0, diff: n(a.diff), dadi, forza: a.forza, tipo: a.tipo, min, pen: n(a.pen), gittata: a.gittata, spazza: n(a.spazza) });
      if (a.lancio) out.push({ k: `lancio:${a.id}`, nome: `${a.nome} (lanciata)`, modo: 'lancio', abil: 'Atletica', attr: 'DES', piu: 0, diff: n(a.lancio.diff), dadi: a.lancio.dadi, forza: true, tipo: a.tipo, min: a.lancio.min, pen: n(a.lancio.pen), gittata: a.lancio.gittata });
    }
    // Attacchi propri degli animali: il danno è già completo di Forza
    d.attacchi.forEach((a, i) => out.push({ k: `nat:${i}`, nome: a.nome.charAt(0).toUpperCase() + a.nome.slice(1), modo: 'rissa', abil: 'Rissa', attr: 'DES', piu: 0, diff: 0, dadi: n(a.dadi), forza: false, tipo: /^aggrav/.test(a.tipo) ? 'A' : /^letal/.test(a.tipo) ? 'L' : 'C', min: 0, pen: 0 }));
    if (!d.attacchi.length) for (const [k, [nome, attr, piu, diff, dadi, tipo, nota]] of Object.entries(RISSA)) {
      if (k === 'morso' && eGhoul(d)) continue;
      if (k === 'artigli' && val(d, 'disc', 'Proteide') < 2) continue;
      out.push({ k, nome, modo: 'rissa', abil: 'Rissa', attr, piu, diff, dadi: dadi ?? 0, forza: dadi !== null, niente: dadi === null, tipo, min: 0, pen: 0, nota: nota || (k === 'artigli' ? 'con le Armi Ferine di Proteide attive' : '') });
    }
    return out;
  }
  const attaccoScelto = (p) => { const l = attacchi(p); return l.find((a) => a.k === scelta(p.id).att) || l[0] || null; };
  const permesse = (a) => Object.entries(MANOVRE).filter(([k, m]) => !k || (a.niente ? false : m[3].includes('m') && ['mischia', 'rissa'].includes(a.modo)) || (m[3].includes('a') && a.modo === 'mischia') || (m[3].includes('d') && ['tiro', 'lancio'].includes(a.modo)));
  const manovra = (p, a) => { const k = scelta(p.id).man; return permesse(a).some(([x]) => x === k) ? k : ''; };

  // Dadi e difficoltà di un tiro con Destrezza o Forza (Velocità, Potenza, armatura e ferite comprese)
  function base(p, attr, abil) {
    const d = dati(p);
    const vb = val(d, 'abil', abil);
    return { dadi: valOra(d, attr) + piuDisc(d, attr) + vb + calcola(p).penalita, diff: !vb && catAbil(abil) === 'Capacità' ? 1 : 0 };
  }
  function tiroAttacco(p, a = attaccoScelto(p)) {
    const d = dati(p), s = scelta(p.id), m = MANOVRE[manovra(p, a)], b = base(p, a.attr, a.abil);
    const manca = Math.max(0, n(a.min) - valOra(d, 'FOR'));
    const multi = n(s.multi); // 1, 2, 3…: quale azione di un'azione multipla
    const diffMulti = d.attive?.vel ? Math.max(0, multi - val(d, 'disc', 'Velocità')) : multi;
    const scudo = SCUDI[d.scudo]?.[2] || 0;
    const voci = [['arma o attacco', a.diff], [m[0], m[1]], ['Forza minima', manca], ['scudo', scudo], ['azione multipla', diffMulti], ['senza pallini', b.diff], ['altro', n(s.diff)]].filter(([, v]) => v);
    return { dadi: b.dadi + a.piu + (a.spazza && manovra(p, a) === 'spazzata' ? a.spazza : 0) - multi + n(s.dadi), diff: 6 + voci.reduce((x, v) => x + v[1], 0), voci, multi };
  }
  // Danno: dadi (senza i successi dell'attacco) e successi automatici della Potenza pagata con il sangue
  function dannoDi(p, a, man) {
    const d = dati(p);
    if (a.niente) return { dadi: 0, auto: 0, niente: true };
    const pot = a.forza ? val(d, 'disc', 'Potenza') : 0;
    const auto = d.attive?.pot ? pot : 0;
    return { dadi: (a.forza ? valOra(d, 'FOR') + pot - auto : 0) + a.dadi + MANOVRE[man][2], auto };
  }
  // Assorbimento per tipo. Contundente: Costituzione + Robustezza + armatura; letale: i vivi non usano la Costituzione;
  // aggravato: solo la Robustezza. La penetrazione toglie punti all'armatura
  function assorbe(p, tipo, pen = 0) {
    const d = dati(p);
    const rob = val(d, 'disc', 'Robustezza');
    const auto = d.attive?.rob ? rob : 0;
    if (tipo === 'A') return { dadi: rob - auto, auto };
    return { dadi: (tipo === 'L' && eGhoul(d) ? 0 : valOra(d, 'COS')) + rob - auto + Math.max(0, armatura(d)[1] - n(pen)), auto };
  }
  const assorbimenti = (p) => Object.fromEntries(['C', 'L', 'A'].map((t) => { const x = assorbe(p, t); return [t, x.dadi + x.auto]; }));

  const fermo = (p) => { const d = dati(p), c = calcola(p); return d.oltre || c.inabilitato ? errore(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`) || true : false; };
  const tiraDadi = (dadi, diff, auto, etichetta) => ctx.eseguiTiro(`${Math.min(200, dadi)}d10s${diff}${auto ? `+${auto}` : ''}`, etichetta);
  const successi = (r) => Math.max(0, n(r?.totale));

  // Bersagli: chi è nello scontro della campagna (o i suoi personaggi, se non c'è uno scontro)
  const bersagli = (p) => (ctx.bersagliVsb ? ctx.bersagliVsb(p) : []).filter((q) => q.id !== p.id);
  const bersaglioDi = (p) => { const id = scelta(p.id).bers; return id && bersagli(p).some((q) => q.id === id) ? ctx.personaggio(id) : null; };

  // ---- 1. Attacco ----
  function attacca(p) {
    const a = attaccoScelto(p);
    if (!a || fermo(p)) return null;
    const man = manovra(p, a), t = tiroAttacco(p, a);
    if (t.multi && t.diff >= 10) return errore('In un’azione multipla non si può agire a difficoltà 10 o più');
    if (t.dadi <= 0) return errore('Riserva di dadi vuota: niente da tirare');
    const diff = Math.max(2, Math.min(10, t.diff));
    const q = bersaglioDi(p);
    const nome = `${a.nome}${man ? `, ${MANOVRE[man][0].toLowerCase()}` : ''}`;
    const r = tiraDadi(t.dadi, diff, 0, `${p.nome} · Attacco: ${nome}${q ? ` contro ${q.nome}` : ''} · diff. ${diff}`);
    if (!r) return null;
    const succ = successi(r);
    delete colpi[p.id];
    if (succ) colpi[p.id] = { bers: q?.id || '', nome, succ, ...dannoDi(p, a, man), tipo: a.tipo, pen: a.pen, modo: a.modo, man, att: a.k, difeso: false };
    else if (r.storyteller?.critico) ctx.toast(`💥 <b>${esc(p.nome)}</b>: fallimento critico, ${a.modo === 'rissa' ? 'si scopre o colpisce chi non voleva' : 'l’arma può rompersi o colpire un alleato'}`, 'errore');
    ctx.render();
    return r;
  }

  // ---- 2. Difesa del bersaglio ----
  // Per parare serve uno scudo o un'arma da mischia: si usa quello con la difficoltà più bassa
  function perParare(d) {
    const l = d.armi.map(armaDi).filter((a) => a.modo === 'mischia').map((a) => ({ nome: a.nome, diff: a.para || 6, arma: a }));
    if (SCUDI[d.scudo]) l.push({ nome: SCUDI[d.scudo][0], diff: SCUDI[d.scudo][1] });
    return l.sort((a, b) => a.diff - b.diff)[0] || null;
  }
  const DIFESE = { schiva: ['Schiva', 'Atletica'], blocca: ['Blocca', 'Rissa'], para: ['Para', 'Armi da Mischia'] };
  // Dadi e difficoltà della difesa, o { no: motivo }. La prima difesa usa la riserva intera, ogni altra del turno perde un dado
  function tiroDifesa(q, come, x) {
    const d = dati(q);
    const b = base(q, 'DES', DIFESE[come][1]);
    let diff = 6 + b.diff + (x.man === 'contro' ? 2 : 0);
    if (come === 'schiva' && x.modo === 'tiro') diff += 2;
    if (come === 'blocca' && x.tipo !== 'C' && !val(d, 'disc', 'Robustezza') && !n(d.armatura)) return { no: 'i colpi letali e aggravati si bloccano solo con Robustezza o un’armatura' };
    if (come === 'para') {
      if (!['mischia', 'rissa'].includes(x.modo)) return { no: 'si parano solo i colpi in mischia' };
      const con = perParare(d);
      if (!con) return { no: 'serve uno scudo o un’arma da mischia' };
      return { dadi: b.dadi - n(d.difese), diff: diff - 6 + con.diff, con };
    }
    return { dadi: b.dadi - n(d.difese), diff };
  }
  function difendi(p, come) {
    const x = colpi[p.id], q = x && ctx.personaggio(x.bers);
    if (!q || x.difeso || !DIFESE[come] || fermo(q)) return null;
    const t = tiroDifesa(q, come, x);
    if (t.no) return errore(`${DIFESE[come][0]}: ${esc(t.no)}`);
    if (t.dadi <= 0) return errore(`<b>${esc(q.nome)}</b> non ha più dadi per difendersi in questo turno`);
    const diff = Math.max(2, Math.min(10, t.diff));
    const r = tiraDadi(t.dadi, diff, 0, `${q.nome} · ${DIFESE[come][0]}${t.con ? ` (${t.con.nome})` : ''} · diff. ${diff}`);
    if (!r) return null;
    const dq = dati(q);
    dq.difese = n(dq.difese) + 1;
    const suoi = successi(r), resto = x.succ - suoi;
    if (resto > 0) { x.succ = resto; x.difeso = true; } else {
      delete colpi[p.id];
      // Parata con più successi contro un attacco senz'armi: quelli in più colpiscono l'attaccante, che può solo assorbire
      if (come === 'para' && resto < 0 && x.modo === 'rissa') {
        const a = t.con.arma ? attacchi(q).find((y) => y.k === `arma:${t.con.arma.id}`) : attacchi(q).find((y) => y.k === 'pugno');
        if (a) colpi[q.id] = { bers: p.id, nome: `${a.nome}, dalla parata`, succ: -resto, ...dannoDi(q, a, ''), tipo: a.tipo, pen: a.pen, modo: a.modo, man: '', att: a.k, difeso: true };
      }
      ctx.toast(`🛡 <b>${esc(q.nome)}</b> ${{ schiva: 'schiva', blocca: 'blocca', para: 'para' }[come]} il colpo di ${esc(p.nome)}${colpi[q.id]?.bers === p.id ? ` e risponde con ${-resto} success${resto < -1 ? 'i' : 'o'}` : ''}`);
    }
    fatto(q);
    return r;
  }

  // ---- 3. Danno e assorbimento ----
  // Danno già tirato: il bersaglio assorbe, i vampiri dimezzano il contundente, i livelli si segnano da soli
  function subisce(q, danni, tipo, pen = 0) {
    const d = dati(q);
    const s = assorbe(q, tipo, pen);
    let tolti = s.auto;
    if (s.dadi > 0 && danni > 0) {
      const r = tiraDadi(s.dadi, 6, s.auto, `${q.nome} · Assorbimento (${TIPI[tipo]}) · diff. 6`);
      if (!r) return null;
      tolti = successi(r);
    }
    let resta = Math.max(0, danni - tolti);
    const passati = resta;
    const vampiro = !eGhoul(d);
    if (tipo === 'C' && vampiro) resta = Math.floor(resta / 2);
    const stordito = passati > valOra(d, 'COS') + (vampiro ? 2 : 0);
    if (resta && !(ctx.dannoVsb && ctx.dannoVsb(q, resta, tipo))) applicaDanno(q, resta, -1, tipo);
    fatto(q);
    ctx.toast(resta ? `${SEGNI[tipo]} <b>${esc(q.nome)}</b> subisce ${resta} dann${resta > 1 ? 'i' : 'o'} ${resta > 1 ? TIPI[tipo] : TIPI[tipo].slice(0, -1) + (tipo === 'A' ? 'o' : 'e')}${passati !== resta ? ' <small>(dimezzati)</small>' : ''}: ${esc(calcola(q).statoSalute)}${stordito ? ' · <b>stordito</b> nel prossimo turno' : ''}` : `🛡 <b>${esc(q.nome)}</b> assorbe tutto${passati ? ' <small>(1 danno contundente, dimezzato)</small>' : ''}`, resta ? 'errore' : undefined);
    return { resta, stordito };
  }
  function danni(p) {
    const x = colpi[p.id];
    if (!x) return null;
    const q = x.bers ? ctx.personaggio(x.bers) : null;
    const chi = q ? `<b>${esc(q.nome)}</b>` : 'il bersaglio';
    delete colpi[p.id];
    if (x.niente) { ctx.toast(`✊ ${chi}: ${esc(RISSA[x.att]?.[6] || 'colpito')}`); ctx.render(); return true; }
    const r = tiraDadi(Math.max(1, x.dadi + x.succ), 6, x.auto, `${p.nome} · Danni: ${x.nome} (${TIPI[x.tipo]}) · diff. 6`);
    if (!r) { colpi[p.id] = x; return null; }
    const tot = successi(r);
    if (x.man === 'disarmare') {
      const forza = q ? valOra(dati(q), 'FOR') : null;
      ctx.toast(forza === null ? `🗡 Disarmato se la sua Forza è meno di ${tot}` : tot > forza ? `🗡 ${chi} è disarmato: l’arma vola a ${tot - forza} metr${tot - forza > 1 ? 'i' : 'o'}` : `🗡 ${chi} tiene l’arma in pugno`);
      ctx.render();
      return r;
    }
    if (q) subisce(q, tot, x.tipo, x.pen);
    else ctx.toast(`${SEGNI[x.tipo]} ${tot} dann${tot === 1 ? 'o' : 'i'} ${TIPI[x.tipo]} da assorbire${x.pen ? ` <small>· penetrazione ${x.pen}</small>` : ''}`);
    if (x.man === 'trafiggere' && tot >= 3) ctx.toast(`🗡 Colpito il cuore: ${q && eGhoul(dati(q)) ? `${chi} muore` : 'con un’arma di legno il vampiro resta immobilizzato, un mortale muore'}`, 'errore');
    if (x.man === 'spazzata') ctx.toast(`⤵ ${chi} finisce a terra: Destrezza + Atletica (diff. 6) per rialzarsi`);
    if (x.att === 'presa' || x.att === 'placcaggio') ctx.toast(`✊ ${chi}: ${esc(RISSA[x.att][6])}`);
    ctx.render();
    return r;
  }

  // ---- Vista ----
  const nomeDanno = (p, a, man = '') => { const x = dannoDi(p, a, man); return x.niente ? 'nessun danno' : `${x.dadi}${x.auto ? ` +${x.auto} succ.` : ''} ${SEGNI[a.tipo]}`; };
  function vistaColpo(p) {
    const x = colpi[p.id];
    if (!x) return '';
    const q = x.bers ? ctx.personaggio(x.bers) : null;
    const id = p.id;
    const tasti = q && !x.difeso ? Object.entries(DIFESE).map(([k, [nome]]) => { const t = tiroDifesa(q, k, x); return `<button class="btn-piccolo" data-azione="vsb-l-difendi" data-id="${id}" data-k="${k}" ${t.no || t.dadi <= 0 ? 'disabled' : ''} title="${esc(t.no || `${t.dadi} dadi, difficoltà ${Math.min(10, t.diff)}${t.con ? `, con ${t.con.nome}` : ''}${n(dati(q).difese) ? ` (difesa n. ${n(dati(q).difese) + 1} del turno)` : ''}`)}">🛡 ${nome}${t.no ? '' : ` ${Math.max(0, t.dadi)}`}</button>`; }).join('') : '';
    return `<div class="vsb-colpo" role="status"><p><b>${esc(x.nome)}</b>: ${x.succ} success${x.succ > 1 ? 'i' : 'o'}${q ? ` su <b>${esc(q.nome)}</b>` : ''}${x.difeso ? ' <small class="muto">dopo la difesa</small>' : ''}</p>
      <div class="pf-riga">${tasti}<button class="btn-piccolo primario" data-azione="vsb-l-danni" data-id="${id}">${x.niente ? '✊ Riuscita' : `🎲 ${tasti ? 'Nessuna difesa: danni' : 'Danni'} ${x.dadi + x.succ}${x.auto ? ` +${x.auto}` : ''} ${SEGNI[x.tipo]}`}</button><button class="btn-x" data-azione="vsb-l-lascia" data-id="${id}" title="Lascia perdere questo colpo" aria-label="Lascia perdere">×</button></div></div>`;
  }
  const campo = (id, k, v, extra, titolo) => `<input type="number" class="mini" data-vsb-l="${k}" data-id="${id}" value="${esc(v)}" ${extra} title="${esc(titolo)}" aria-label="${esc(titolo)}">`;
  function vistaAttacco(p) {
    const id = p.id, s = scelta(id), l = attacchi(p), a = attaccoScelto(p);
    if (!a) return '<p class="muto">Nessun attacco.</p>';
    const d = dati(p), man = manovra(p, a), m = MANOVRE[man], t = tiroAttacco(p, a), b = bersagli(p);
    const sel = (k, voci, v, nome) => `<label>${nome}<select data-vsb-l="${k}" data-id="${id}">${opz(voci, v)}</select></label>`;
    const nota = [a.nota, m[4], a.gittata ? `gittata ${a.gittata} m; fino al doppio difficoltà +1, fino al triplo +2` : '', a.pen ? `penetrazione ${a.pen}` : ''].filter(Boolean).join(' · ');
    const disc = [['pot', 'Potenza', 'i dadi di Potenza nei danni diventano successi'], ['rob', 'Robustezza', 'i dadi di Robustezza nell’assorbimento diventano successi'], ['vel', 'Velocità', 'niente difficoltà in più per tante azioni quanti sono i pallini']].filter(([, k]) => !eMortale(d) && val(d, 'disc', k) > 0);
    return `${vistaColpo(p)}<div class="vsb-attacco">
      ${sel('att', l.map((x) => [x.k, `${x.nome} · danni ${nomeDanno(p, x)}`]), a.k, 'Attacco')}
      ${sel('man', permesse(a).map(([k, x]) => [k, `${x[0]}${x[1] ? ` (diff. +${x[1]}${x[2] ? `, danni +${x[2]}` : ''})` : ''}`]), man, 'Manovra')}
      ${b.length ? sel('bers', [['', '— nessuno —'], ...b.map((q) => [q.id, q.nome])], bersaglioDi(p)?.id || '', 'Bersaglio') : ''}
      ${sel('multi', [[0, 'una sola'], [1, '1ª di più azioni'], [2, '2ª'], [3, '3ª'], [4, '4ª']], n(s.multi), 'Azione')}
      <label>Diff. ±${campo(id, 'diff', s.diff, 'min="-5" max="5"', 'Difficoltà in più o in meno: copertura +1/+2/+3, gittata, più avversari')}</label>
      <label>Dadi ±${campo(id, 'dadi', s.dadi, 'min="-10" max="20"', 'Dadi in più o in meno: mira, bersaglio accecato o immobilizzato +2')}</label>
      <button class="primario" data-azione="vsb-l-attacca" data-id="${id}">⚔ Attacca</button></div>
    <p class="muto">${Math.max(0, t.dadi)} dadi, difficoltà <b>${Math.max(2, Math.min(10, t.diff))}</b>${t.voci.length ? ` <small>(6${esc(t.voci.map(([k, v]) => `${segno(v)} ${k}`).join(''))})</small>` : ''} · danni ${nomeDanno(p, a, man)} più i successi${nota ? ` · ${esc(nota)}` : ''}</p>
    ${disc.length ? `<div class="pf-riga"><small class="muto">1 🩸 per questo turno:</small>${disc.map(([k, nome, cosa]) => `<button class="btn-piccolo${d.attive?.[k] ? ' attivo' : ''}" data-azione="vsb-l-attiva" data-id="${id}" data-k="${k}" ${d.attive?.[k] ? 'disabled' : ''} title="${esc(`1 Punto Sangue: ${cosa}`)}">${nome}</button>`).join('')}</div>` : ''}`;
  }
  function vistaAssorbi(p) {
    const id = p.id, s = scelta(id), a = assorbimenti(p);
    return `<div class="pf-riga vsb-assorbi"><span>Assorbe <b>${a.C}</b> / · <b>${a.L}</b> X · <b>${a.A}</b> ✱</span>
      <label class="in-linea">Danni subiti ${campo(id, 'danni', s.danni, 'min="1" max="50"', 'Danni da assorbire')}</label>
      <select data-vsb-l="tipo" data-id="${id}" aria-label="Tipo di danno">${opz(Object.entries(TIPI), s.tipo)}</select>
      <button class="btn-piccolo" data-azione="vsb-l-assorbi" data-id="${id}" title="Tira l’assorbimento e segna sui livelli di salute quello che resta">🛡 Assorbi</button></div>`;
  }
  function vistaEquip(p) {
    const d = dati(p), id = p.id;
    const riga = (x) => {
      const a = armaDi(x);
      const c = (k, v, extra) => `<input data-vsb="armi#${x.id}|${k}" data-id="${id}" value="${esc(v ?? '')}" ${extra}>`;
      if (a.mia) return `<div class="vsb-arma">${c('nome', x.nome, 'placeholder="nome dell’arma" aria-label="Nome dell’arma"')}
        <select data-vsb="armi#${x.id}|modo" data-id="${id}" aria-label="Uso">${opz([['mischia', 'mischia (Forza +)'], ['lancio', 'da lancio (Forza +)'], ['tiro', 'da tiro']], x.modo || 'mischia')}</select>
        ${c('dadi', x.dadi, 'type="number" class="mini" data-tipo="numero" data-ridisegna-vsb min="0" max="20" title="Dadi di danno" aria-label="Dadi di danno"')}
        <select data-vsb="armi#${x.id}|tipo" data-id="${id}" aria-label="Tipo di danno">${opz(Object.entries(TIPI), x.tipo || 'L')}</select>
        <button class="btn-x" data-azione="vsb-l-togli" data-id="${id}" data-k="${x.id}" title="Togli" aria-label="Togli">×</button></div>`;
      const danno = (y) => `${a.forza ? `Forza + ${y}` : y} ${SEGNI[a.tipo]}`;
      const note = [a.due ? 'a due mani' : '', a.pen ? `penetrazione ${a.pen}` : '', a.gittata ? `${a.gittata} m` : '', a.lancio ? `si lancia: Forza + ${a.lancio.dadi}, ${a.lancio.gittata} m` : '', a.spazza ? '+2 dadi alla Spazzata' : '', a.para ? `para a difficoltà ${a.para}` : '', `${OCCULTA[a.occ]}`].filter(Boolean).join(' · ');
      return `<div class="vsb-arma"><b>${esc(a.nome)}</b><span>${danno(a.dueMani && x.due ? a.dueMani.dadi : a.dadi)}</span><small class="muto">Forza min. ${a.dueMani && x.due ? a.dueMani.min : a.min}${note ? ` · ${esc(note)}` : ''}</small>
        ${a.dueMani ? `<label class="in-linea"><input type="checkbox" data-vsb="armi#${x.id}|due" data-id="${id}" data-ridisegna-vsb ${x.due ? 'checked' : ''}> due mani</label>` : ''}
        <button class="btn-x" data-azione="vsb-l-togli" data-id="${id}" data-k="${x.id}" title="Togli" aria-label="Togli">×</button></div>`;
    };
    const gruppi = [...new Set(Object.values(ARMI).map((a) => a.gruppo))];
    const arm = armatura(d);
    return `<h4>Armi, armatura e scudo</h4>${d.armi.map(riga).join('') || '<p class="muto">Nessuna arma: combatte a mani nude.</p>'}
      <div class="pf-riga"><select data-vsb-l="nuova" data-id="${id}" aria-label="Aggiungi un’arma"><option value="">+ arma…</option>${gruppi.map((g) => `<optgroup label="${esc(g)}">${opz(Object.values(ARMI).filter((a) => a.gruppo === g).map((a) => [a.nome, `${a.nome} (${a.forza ? 'Forza + ' : ''}${a.dadi} ${SEGNI[a.tipo]})`]), '')}</optgroup>`).join('')}<option value="*">altra, scritta da te</option></select>
        <label class="in-linea">Armatura <select data-vsb="armatura" data-tipo="numero" data-id="${id}" data-ridisegna-vsb>${opz(ARMATURE.map(([nome], i) => [i, nome]), n(d.armatura))}</select></label>
        <label class="in-linea">Scudo <select data-vsb="scudo" data-id="${id}" data-ridisegna-vsb>${opz([['', 'Nessuno'], ...Object.entries(SCUDI).map(([k, [nome]]) => [k, nome])], d.scudo || '')}</select></label></div>
      ${arm[1] ? `<p class="muto">${esc(arm[0])}: +${arm[1]} dadi per assorbire${arm[2] ? `, −${arm[2]} dadi ai tiri di Destrezza` : ''}.</p>` : ''}${d.scudo ? `<p class="muto">${SCUDI[d.scudo][0]}: para a difficoltà ${SCUDI[d.scudo][1]}${SCUDI[d.scudo][2] ? `, attacchi a difficoltà +${SCUDI[d.scudo][2]}` : ''}.</p>` : ''}`;
  }
  const vista = (p) => `${vistaAttacco(p)}${vistaAssorbi(p)}${vistaEquip(p)}`;
  const vistaTracker = (p) => `<div class="vsb-lotta">${vistaAttacco(p)}${vistaAssorbi(p)}</div>`;

  // ---- Azioni ----
  const con = (fn) => (el) => { const p = ctx.personaggio(el.dataset.id); return p ? fn(p, dati(p), el) : undefined; };
  const azioni = {
    'vsb-l-attacca': con((p) => attacca(p)),
    'vsb-l-difendi': con((p, d, el) => difendi(p, el.dataset.k)),
    'vsb-l-danni': con((p) => danni(p)),
    'vsb-l-lascia': con((p) => { delete colpi[p.id]; ctx.render(); }),
    'vsb-l-assorbi': con((p) => { const s = scelta(p.id); return n(s.danni) > 0 ? subisce(p, Math.min(50, n(s.danni)), TIPI[s.tipo] ? s.tipo : 'L') : errore('Scrivi quanti danni arrivano'); }),
    'vsb-l-attiva': con((p, d, el) => {
      const k = { pot: 'Potenza', rob: 'Robustezza', vel: 'Velocità' }[el.dataset.k];
      if (!k || !val(d, 'disc', k) || eMortale(d) || d.attive?.[el.dataset.k]) return null;
      const e = spendi(p, { s: 1 });
      if (e) return errore(esc(e));
      d.attive = { ...d.attive, [el.dataset.k]: true };
      fatto(p);
      return true;
    }),
    'vsb-l-togli': con((p, d, el) => { d.armi = d.armi.filter((x) => x.id !== el.dataset.k); fatto(p); }),
  };
  function input(el) {
    if (el.dataset.vsbL === undefined) return false;
    if (el.dataset.vsbL !== 'nuova') scelta(el.dataset.id)[el.dataset.vsbL] = el.value;
    return true;
  }
  function change(el) {
    if (el.dataset.vsbL === undefined) return false;
    const p = ctx.personaggio(el.dataset.id);
    if (!p) return true;
    if (el.dataset.vsbL === 'nuova') {
      if (el.value) { aggiungi(p, el.value); fatto(p); }
      return true;
    }
    input(el);
    if (!['danni', 'tipo'].includes(el.dataset.vsbL)) ctx.render();
    return true;
  }
  function aggiungi(p, k) {
    const x = ARMI[k] ? { id: uid(), k, due: false } : { id: uid(), k: '', nome: '', modo: 'mischia', dadi: 1, tipo: 'L' };
    dati(p).armi.push(x);
    return x;
  }
  // Per la stampa: attacchi con l'arma e protezioni
  function riassunto(p) {
    const d = dati(p), a = assorbimenti(p);
    const armi = attacchi(p).filter((x) => /^(arma|lancio|nat):/.test(x.k)).map((x) => { const t = base(p, x.attr, x.abil); return [x.nome, `${Math.max(0, t.dadi)} dadi`, `${dannoDi(p, x, '').dadi} ${TIPI[x.tipo]}`]; });
    return { armi, protezioni: [n(d.armatura) ? armatura(d)[0] : '', SCUDI[d.scudo]?.[0] || ''].filter(Boolean), assorbe: `${a.C} contundenti, ${a.L} letali, ${a.A} aggravati` };
  }
  return { riassunto, azioni, input, change, vista, vistaTracker, attacchi, scelta, attacca, difendi, danni, subisce, assorbe, assorbimenti, tiroAttacco, tiroDifesa, aggiungi, colpo: (p) => colpi[p.id] || null, armatura: (p) => armatura(dati(p)), armi: (p) => dati(p).armi.map(armaDi) };
};
