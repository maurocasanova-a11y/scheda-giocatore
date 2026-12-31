'use strict';
// Vampiri: Secoli Bui in gioco: poteri delle Discipline da usare con un clic (costo e tiro), Vie, rituali e Discipline
// Combinate, Punti Sangue (spendere, nutrirsi, guarire, nuova notte), frenesia, Rötschreck e Degenerazione.
// I dati dei poteri stanno in src/vsb-discipline.js; la scheda (src/vsb.js) passa qui i suoi calcoli.
window.creaVSBGioco = function creaVSBGioco(ctx, api) {
  const { esc } = ctx;
  const { D, n, val, piuDisc, dati, calcola, eGhoul, eMortale, clanDi, nomiVirtu, catAbil, nomeAttr, ha, fatto, opz } = api;
  const X = window.VSB_POTERI;

  // Quanto si è scritto accanto ai poteri e nei riquadri (difficoltà, Punti Sangue, scelte): vale finché l'app è aperta
  const memoria = {};
  const mem = (id) => (memoria[id] = memoria[id] || {});
  const errore = (t) => { ctx.toast(t, 'errore'); return null; };

  // ---- Attributi in gioco: i Fisici alzati con il sangue valgono per la scena ----
  const FISICI = ['FOR', 'DES', 'COS'];
  const attrOra = (d, k) => val(d, 'attr', k) + n(d.fisici?.[k]);

  // ---- Costi ----
  function leggiCosto(testo) {
    const o = { s: 0, v: 0, V: 0, varia: false };
    for (const x of String(testo || '').split(' ').filter(Boolean)) {
      if (x === 'V') { o.V = 1; continue; }
      const m = x.match(/^([sv])(\d+)(\+?)$/);
      if (m) { o[m[1]] = n(m[2]); if (m[3]) o.varia = true; }
    }
    return o;
  }
  const testoCosto = (testo) => {
    const c = leggiCosto(testo);
    return [c.s ? `${c.s}${c.varia ? '+' : ''} 🩸` : '', c.v ? `${c.v} Volontà` : '', c.V ? '1 pallino di Volontà' : ''].filter(Boolean).join(' · ');
  };
  // Spende sangue e Volontà; ritorna un errore o ''. Oltre il limite per turno una spesa grande si fa in più turni
  function spendi(p, { s = 0, v = 0, V = 0, lento = false }) {
    const d = dati(p);
    const c = calcola(p);
    if (s) {
      if (c.sangueAtt === '') return 'Scrivi prima i Punti Sangue attuali';
      if (c.sangueAtt < s) return `Servono ${s} Punti Sangue, ne restano ${c.sangueAtt}`;
      if (!lento && n(d.spesoTurno) && n(d.spesoTurno) + s > c.sanguePerTurno) return `In questo turno ha già speso ${d.spesoTurno} Punti Sangue su ${c.sanguePerTurno}: premi «Nuovo turno»`;
    }
    if (c.volontaAtt < v) return `Servono ${v} punti Volontà, ne restano ${c.volontaAtt}`;
    if (V && c.volonta < 2) return 'Non ha pallini di Volontà da sacrificare';
    if (s) {
      d.sangueAtt = c.sangueAtt - s;
      if (!lento) {
        if (s > c.sanguePerTurno) ctx.toast(`🩸 ${s} Punti Sangue a ${c.sanguePerTurno} per turno: servono <b>${Math.ceil(s / c.sanguePerTurno)} turni</b>`);
        d.spesoTurno = Math.min(c.sanguePerTurno, n(d.spesoTurno) + s);
      }
    }
    if (v) d.volontaAtt = c.volontaAtt - v;
    if (V) { d.persi.volonta = n(d.persi.volonta) + 1; d.volontaAtt = Math.min(n(d.volontaAtt === '' ? c.volonta : d.volontaAtt), c.volonta - 1); }
    return '';
  }

  // ---- Riserva di un tiro scritto nei dati (es. «CAR+Empatia», «VOL») ----
  // puro = la Stregoneria Koldunica usa l'Attributo senza l'aumento del sangue
  function riserva(p, tiro, puro = false) {
    const d = dati(p);
    const c = calcola(p);
    if (tiro === 'VOL') return { dadi: c.volonta, nome: 'Volontà', piu: 0 };
    if (tiro === 'SEN') return { dadi: c.sentiero, nome: 'Sentiero', piu: 0 };
    const vn = nomiVirtu(d);
    // Autocontrollo e Istinto non tirano più dadi dei Punti Sangue in corpo
    const virtu = (k) => { const v = val(d, 'virtu', k); return k === 'v2' && !eGhoul(d) && c.sangueAtt !== '' ? Math.min(v, c.sangueAtt) : v; };
    if (tiro === 'V1' || tiro === 'V2') return { dadi: virtu(tiro.toLowerCase()), nome: vn[tiro.toLowerCase()], piu: 0 };
    const [a, b] = tiro.split('+');
    const va = puro ? val(d, 'attr', a) : attrOra(d, a) + piuDisc(d, a);
    if (!b) return { dadi: va + c.penalita, nome: nomeAttr(a), piu: 0 };
    if (b === 'V2') return { dadi: va + virtu('v2') + c.penalita, nome: `${nomeAttr(a)} + ${vn.v2}`, piu: 0 };
    const vb = val(d, 'abil', b);
    if (!vb && catAbil(b) === 'Conoscenze') return { errore: `Senza pallini in <b>${esc(b)}</b> (Conoscenza) non si può tirare` };
    return { dadi: va + vb + c.penalita, nome: `${nomeAttr(a)} + ${b}`, piu: !vb && catAbil(b) === 'Capacità' ? 1 : 0 };
  }
  const testoTiro = (d, x) => {
    if (!x.tiro) return '';
    const vn = nomiVirtu(d);
    const nome = { VOL: 'Volontà', SEN: 'Sentiero', V1: vn.v1, V2: vn.v2 }[x.tiro] || x.tiro.split('+').map((k, i) => (i ? (k === 'V2' ? vn.v2 : k) : nomeAttr(k))).join(' + ');
    return `${nome} · diff. ${x.diff}`;
  };

  // ---- Poteri del personaggio ----
  // Valeren segue la casta dei Salubri, Quietus la via dei Cruscitus finché non si sceglie
  const ramoDi = (d, disc) => { const l = X.rami[disc]; if (!l) return ''; const casta = { Guaritori: 'Guaritore', Guerrieri: 'Guerriero', Osservatori: 'Osservatore' }[(String(d.clan).match(/Casta de(?:i|gli) (\w+)/) || [])[1]]; return l.includes(d.ramo?.[disc]) ? d.ramo[disc] : l.includes(casta) ? casta : l[0]; };
  const chiaveDisc = (d, disc) => (X.rami[disc] ? `${disc} · ${ramoDi(d, disc)}` : disc);
  const viaDi = (d, str, via) => { const x = d.vie?.[`${str}|${via}`]; return x ? n(x.liv) : 0; };
  const vieDi = (d, str) => Object.keys(X.stregonerie[str]?.vie || {}).filter((v) => viaDi(d, str, v) > 0);
  // La via principale cresce con la Disciplina (la prima imparata); le altre si alzano a parte
  const principale = (d, str) => (str !== 'Stregoneria Koldunica' && d.viaPrima?.[str]) || '';
  const livelloVia = (d, str, via) => (principale(d, str) === via ? Math.min(5, val(d, 'disc', str)) : viaDi(d, str, via));

  // Potere da una chiave: «disc|Auspex|3» (indice), «via|Taumaturgia|Creatio Ignis|0», «rit|Taumaturgia|nome», «comb|nome»
  function potere(d, chiave) {
    const [tipo, a, b, i] = String(chiave).split('|');
    if (tipo === 'disc') { const x = X.poteri[chiaveDisc(d, a)]?.[n(b)]; return x && x.liv <= val(d, 'disc', a) ? { ...x, disc: a } : null; }
    if (tipo === 'via') {
      const x = X.stregonerie[a]?.vie[b]?.poteri[n(i)];
      if (!x || x.liv > livelloVia(d, a, b)) return null;
      const casa = a === 'Stregoneria Koldunica' && d.viaPrima?.[a] === b;
      return { ...x, disc: a, puro: a === 'Stregoneria Koldunica', diff: casa ? Math.max(2, x.diff - 2) : x.diff };
    }
    if (tipo === 'rit') return X.stregonerie[a]?.rituali.find((x) => x.nome === b) || null;
    if (tipo === 'comb') return X.combinate.find((x) => x.nome === a) || null;
    return null;
  }
  function usa(p, chiave, { diff = '', quanti = '' } = {}) {
    const d = dati(p);
    const c = calcola(p);
    const x = potere(d, chiave);
    if (!x) return errore('Questo potere non è tra quelli del personaggio');
    if (d.oltre) return errore(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`);
    const costo = leggiCosto(x.costo);
    if (costo.varia) costo.s = Math.max(costo.s, n(quanti) || costo.s);
    let r = null; let fissa = 0;
    if (x.tiro) {
      if (c.inabilitato) return errore(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`);
      r = riserva(p, x.tiro, x.puro);
      if (r.errore) return errore(r.errore);
      if (r.dadi <= 0) return errore('Riserva di dadi vuota: niente da tirare');
      fissa = Math.max(2, Math.min(10, (n(diff) || (typeof x.diff === 'number' ? x.diff : 6)) + r.piu));
    }
    // I rituali si preparano con calma: il loro sangue non conta nel limite del turno
    const e = spendi(p, { ...costo, lento: !!x.rituale });
    if (e) return errore(esc(e));
    const speso = [costo.s ? `${costo.s} Sangue` : '', costo.v ? `${costo.v} Volontà` : '', costo.V ? '1 pallino di Volontà' : ''].filter(Boolean).join(', ');
    let esito = true;
    if (r) esito = ctx.eseguiTiro(`${Math.min(200, r.dadi)}d10s${fissa}`, `${p.nome} · ${x.nome} (${r.nome}) · diff. ${fissa}${speso ? ` · ${speso}` : ''}`);
    else ctx.toast(`✨ <b>${esc(p.nome)}</b>: ${esc(x.nome)}${speso ? ` <small>(${esc(speso)})</small>` : ''}`);
    fatto(p);
    return esito;
  }

  // ---- Punti Sangue in gioco ----
  const FONTI = [['Mortale adulto', 10, 'm'], ['Bambino o ragazzo', 5, 'm'], ['Vampiro', 10, 'v'], ['Mucca o cavallo', 5, 'a'], ['Cane', 2, 'a'], ['Gatto', 1, 'a'], ['Uccello', 0.5, 'a'], ['Pipistrello o topo', 0.25, 'a']];
  function nutri(p, fonte, punti) {
    const d = dati(p);
    const c = calcola(p);
    const f = FONTI.find((x) => x[0] === fonte) || FONTI[0];
    const presi = Math.min(f[1], Math.max(0, Number(punti) || f[1]));
    let utili = presi; const note = [];
    if (d.clan === 'Danava' && f[2] === 'a') { utili = 0; note.push('il sangue animale non nutre i Danava'); }
    if (d.clan === 'Niktuku' && f[2] === 'm') { utili = Math.floor(presi / 3); note.push('ai Niktuku 1 punto ogni 3 dai mortali'); }
    if (d.clan === 'Ventrue' && f[2] !== 'v') note.push('i Ventrue si saziano solo del loro tipo di preda');
    const prima = n(c.sangueAtt);
    d.sangueAtt = Math.min(c.sangueMax, Math.floor(prima + utili));
    if (presi > 1) note.push(`${Math.ceil(presi / 3)} turn${presi > 3 ? 'i' : 'o'} (al massimo 3 punti per turno)`);
    if (f[2] === 'm' && presi >= f[1]) note.push('la vittima muore dissanguata: controlla la Degenerazione');
    else if (f[2] === 'm' && presi > 2) note.push('la vittima tira Costituzione o sviene');
    fatto(p);
    ctx.toast(`🩸 <b>${esc(p.nome)}</b> si nutre: ${prima} → ${d.sangueAtt}${note.length ? ` <small>· ${esc(note.join(' · '))}</small>` : ''}`);
  }
  // All'inizio del turno: Punti Sangue spesi, Discipline fisiche pagate con il sangue e difese fatte
  const iniziaTurno = (d) => { d.spesoTurno = 0; d.attive = {}; d.difese = 0; };
  const fineScena = (d) => { iniziaTurno(d); d.fisici = {}; d.imitaVita = false; d.bestia = ''; d.resiste = {}; };
  function guarisci(p, aggravato) {
    const d = dati(p);
    if (eMortale(d)) return errore('I mortali non guariscono con il sangue');
    if (d.oltre) return errore(`<b>${esc(p.nome)}</b> è ${esc(calcola(p).statoSalute)}: non può spendere sangue`);
    const j = aggravato ? d.salute.lastIndexOf('A') : [...d.salute.keys()].filter((i) => d.salute[i] && d.salute[i] !== 'A').pop();
    if (j === undefined || j < 0) return errore(aggravato ? 'Nessun danno aggravato da guarire' : d.salute.includes('A') ? 'Restano solo danni aggravati: servono 5 Punti Sangue e un giorno di riposo' : 'Nessun danno da guarire');
    const e = spendi(p, aggravato ? { s: 5, lento: true } : { s: 1 });
    if (e) return errore(esc(e));
    d.salute[j] = '';
    api.ordinaSalute(d);
    fatto(p);
    ctx.toast(`❤ <b>${esc(p.nome)}</b> guarisce un danno ${aggravato ? 'aggravato (un giorno di riposo)' : 'con 1 Punto Sangue'}`);
    return true;
  }
  function alza(p, k) {
    const d = dati(p);
    if (eMortale(d) || !FISICI.includes(k)) return null;
    if (d.oltre) return errore(`<b>${esc(p.nome)}</b> è ${esc(calcola(p).statoSalute)}: non può spendere sangue`);
    const e = spendi(p, { s: 1 });
    if (e) return errore(esc(e));
    d.fisici = d.fisici || {};
    d.fisici[k] = n(d.fisici[k]) + 1;
    const v = attrOra(d, k), max = calcola(p).maxTratto;
    fatto(p);
    ctx.toast(`💪 <b>${esc(p.nome)}</b>: ${esc(nomeAttr(k))} ${v} fino a fine scena${v > max + 1 ? ` <small>· più di 1 sopra il massimo (${max}): dopo svanisce in 3 turni</small>` : ''}`);
    return true;
  }

  // ---- La Bestia ----
  const CAUSE = [['Odore del sangue, da affamato', 3], ['Vista del sangue, da affamato', 4], ['Essere infastidito', 4], ['Situazione pericolosa', 4], ['Essere deriso', 4], ['Provocazione fisica', 6], ['Sapore del sangue, da affamato', 6], ['Persona amata in pericolo', 7], ['Grave umiliazione in pubblico', 8]];
  const PAURE = [['Accendere un lume', 3], ['Vedere una torcia', 5], ['Falò', 6], ['Raggi del sole coperti', 7], ['Essere bruciato', 7], ['Raggi diretti del sole', 8], ['Edificio in fiamme', 9]];
  // Difficoltà con clan, natura di ghoul e Difetti; ritorna anche le voci da mostrare
  function difficoltaBestia(p, tipo, causa, extra = 0) {
    const d = dati(p);
    const lista = tipo === 'rotschreck' ? PAURE : CAUSE;
    const male = tipo === 'frenesia' && causa === 'male';
    const x = lista[n(causa)] || lista[0];
    const voci = [male ? [`Atto palesemente malvagio (9 − ${nomiVirtu(d).v1})`, 9 - val(d, 'virtu', 'v1')] : x];
    if (tipo === 'frenesia' && clanDi(d) && d.clan === 'Brujah') voci.push(['Brujah', 2]);
    if (tipo === 'frenesia' && eGhoul(d)) voci.push(['Ghoul', -2]);
    if (ha(d, 'Iniziato del Sentiero')) voci.push(['Iniziato del Sentiero', 1]);
    if (n(extra)) voci.push(['Narratore', n(extra)]);
    return { diff: Math.max(2, Math.min(10, voci.reduce((a, v) => a + v[1], 0))), voci };
  }
  function prova(p, tipo, causa, extra) {
    const d = dati(p);
    const nome = tipo === 'rotschreck' ? 'Rötschreck' : 'Frenesia';
    if (d.oltre) return errore(`<b>${esc(p.nome)}</b> è ${esc(calcola(p).statoSalute)}`);
    if (tipo === 'frenesia' && nomiVirtu(d).v2 === 'Istinto') {
      d.bestia = 'frenesia'; d.resiste = {};
      fatto(p);
      ctx.toast(`🐺 <b>${esc(p.nome)}</b> segue l’Istinto: entra in frenesia senza resistere`, 'errore');
      return true;
    }
    const { diff } = difficoltaBestia(p, tipo, causa, extra);
    const r = tipo === 'rotschreck' ? { dadi: val(d, 'virtu', 'cor'), nome: 'Coraggio' } : riserva(p, 'V2');
    let esito = null;
    if (r.dadi > 0) { esito = ctx.eseguiTiro(`${r.dadi}d10s${diff}`, `${p.nome} · ${nome}: ${r.nome} · diff. ${diff}`); if (!esito) return null; }
    const gia = d.resiste?.tipo === tipo ? n(d.resiste.succ) : 0;
    const tot = gia + n(esito?.totale);
    if (!esito || !n(esito.totale)) {
      const critico = !!esito?.storyteller?.critico;
      d.bestia = critico ? 'frenesia' : tipo;
      d.resiste = {};
      ctx.toast(`🐺 <b>${esc(p.nome)}</b> ${tipo === 'rotschreck' && !critico ? 'fugge in preda al Rötschreck' : 'è in frenesia'}${critico ? ' <small>· fallimento critico: finché lo decide il Narratore, e può restare un’alienazione</small>' : ''}${d.clan === 'Gangrel' && d.bestia === 'frenesia' ? ' <small>· Gangrel: può restargli un tratto animale</small>' : ''}`, 'errore');
    } else if (tot >= 5) {
      d.resiste = {};
      ctx.toast(`✔ <b>${esc(p.nome)}</b> domina la Bestia: 5 successi raggiunti`);
    } else {
      d.resiste = { tipo, succ: tot };
      ctx.toast(`✋ <b>${esc(p.nome)}</b> resiste per ${n(esito.totale)} turn${n(esito.totale) > 1 ? 'i' : 'o'}, poi tira ancora <small>(${tot} successi su 5)</small>`);
    }
    fatto(p);
    return esito || true;
  }
  // Pallini persi: Sentiero e Virtù. I PE già spesi non cambiano (la differenza sta in persi.pe)
  const NOMI_PERSI = (d) => ({ sentiero: d.via || 'Sentiero', v1: nomiVirtu(d).v1, v2: nomiVirtu(d).v2 });
  function perdi(p, cosa, q = 1) {
    const d = dati(p);
    const ora = () => (cosa === 'sentiero' ? calcola(p).sentiero : val(d, 'virtu', cosa));
    if (q > 0 && ora() <= (cosa === 'sentiero' ? 0 : 1)) return false;
    if (q < 0 && !n(d.persi[cosa])) return false;
    const prima = calcola(p).pxSpesi;
    d.persi[cosa] = n(d.persi[cosa]) + q;
    d.persi.pe = n(d.persi.pe) + prima - calcola(p).pxSpesi;
    return true;
  }
  function difficoltaPeccato(p, peccato) {
    const d = dati(p);
    const base = Math.min(10, 6 + calcola(p).sentiero - n(peccato));
    return d.clan === 'Veri Brujah' ? Math.max(base, Math.min(9, base + 2)) : base;
  }
  function degenera(p, peccato, perde = 'sentiero') {
    const d = dati(p);
    const c = calcola(p);
    const nomi = NOMI_PERSI(d);
    if (!n(peccato) || n(peccato) > c.sentiero) return errore(`Con ${esc(nomi.sentiero)} a ${c.sentiero} questo non è un peccato`);
    const diff = difficoltaPeccato(p, peccato);
    const r = ctx.eseguiTiro(`${val(d, 'virtu', 'v1')}d10s${diff}`, `${p.nome} · Degenerazione: ${nomi.v1} · diff. ${diff}`);
    if (!r) return null;
    if (n(r.totale) > 0) ctx.toast(`✔ <b>${esc(p.nome)}</b> prova rimorso: nessuna perdita`);
    else {
      const persi = [];
      if (perdi(p, nomi[perde] ? perde : 'sentiero')) persi.push(nomi[perde] || nomi.sentiero);
      if (r.storyteller?.critico && perdi(p, 'v1')) persi.push(nomi.v1);
      ctx.toast(`💔 <b>${esc(p.nome)}</b> perde un pallino di ${esc(persi.join(' e di ') || '—')}${r.storyteller?.critico ? ' <small>· fallimento critico: può restargli un’alienazione</small>' : ''}${calcola(p).sentiero === 0 ? '. <b>Sentiero 0: la Bestia ha vinto</b>' : ''}`, 'errore');
    }
    fatto(p);
    return r;
  }

  // ---- Imparare Vie, rituali e Discipline Combinate (con i PE, se si gioca già) ----
  const conPe = (p) => { const m = mem(p.id); const d = dati(p); return m.paga ?? (d.passo >= 6 && !d.libero); };
  function paga(p, costo, nome, da, a) {
    if (!conPe(p)) return 0;
    const c = calcola(p);
    if (costo > c.pxResto) { errore(`Non bastano i PE (servono ${costo}, ne restano ${c.pxResto})`); return null; }
    const d = dati(p);
    d.registroPx = Array.isArray(d.registroPx) ? d.registroPx : [];
    d.registroPx.push({ data: new Date().toLocaleDateString('it-IT'), sez: 'gioco', k: nome, nome, da, a, costo });
    return costo;
  }
  function mettiVia(p, str, via, liv) {
    const d = dati(p);
    if (!X.stregonerie[str]?.vie[via]) return null;
    const max = Math.min(5, val(d, 'disc', str));
    const k = `${str}|${via}`;
    const ora = viaDi(d, str, via);
    liv = Math.max(0, Math.min(max, n(liv)));
    if (!liv) { const pe = n(d.vie[k]?.pe); delete d.vie[k]; if (d.viaPrima?.[str] === via) delete d.viaPrima[str]; if (pe) ctx.toast(`Restituiti ${pe} PE`); fatto(p); return true; }
    const koldun = str === 'Stregoneria Koldunica';
    // La prima Via è quella principale: segue i pallini della Disciplina e non costa altro
    if (!vieDi(d, str).length) { d.viaPrima = { ...d.viaPrima, [str]: via }; d.vie[k] = { liv: koldun ? liv : max, pe: 0 }; fatto(p); return true; }
    if (koldun) {
      const altri = vieDi(d, str).filter((x) => x !== via).reduce((a, x) => a + viaDi(d, str, x), 0);
      if (altri + liv > val(d, 'disc', str)) return errore(`Ogni pallino di Stregoneria Koldunica dà un solo potere: ne restano ${val(d, 'disc', str) - altri} per questa kraina`);
      d.vie[k] = { liv, pe: 0 };
      fatto(p);
      return true;
    }
    if (principale(d, str) === via) return errore('La Via principale cresce con la Disciplina');
    let costo = 0;
    for (let v = ora; v < liv; v++) costo += v ? v * 4 : 7;
    const pe = liv > ora ? paga(p, costo, via, ora, liv) : 0;
    if (pe === null) return null;
    d.vie[k] = { liv, pe: liv > ora ? n(d.vie[k]?.pe) + pe : 0 };
    fatto(p);
    return true;
  }
  function mettiRituale(p, str, nome) {
    const d = dati(p);
    const x = X.stregonerie[str]?.rituali.find((y) => y.nome === nome);
    if (!x || d.rituali.some((y) => y.str === str && y.nome === nome)) return null;
    if (x.liv > val(d, 'disc', str)) return errore(`${esc(nome)} è di ${x.liv}° livello: serve ${esc(str)} ${x.liv}`);
    const pe = paga(p, x.liv * 2, `Rituale: ${nome}`, 0, x.liv);
    if (pe === null) return null;
    d.rituali.push({ str, nome, pe });
    fatto(p);
    return true;
  }
  const mancanti = (d, x) => x.req.filter(([k, v]) => val(d, 'disc', k) < v);
  function mettiCombinata(p, nome) {
    const d = dati(p);
    const x = X.combinate.find((y) => y.nome === nome);
    if (!x || d.combinate.some((y) => y.nome === nome)) return null;
    const m = mancanti(d, x);
    if (m.length) return errore(`${esc(nome)}: servono ${esc(m.map(([k, v]) => `${k} ${v}`).join(' e '))}`);
    const pe = paga(p, x.pe, nome, 0, 1);
    if (pe === null) return null;
    d.combinate.push({ nome, pe });
    fatto(p);
    return true;
  }
  // PE spesi qui (Vie, rituali, Combinate) e aggiustamento dei pallini persi: li somma calcola() in src/vsb.js
  const peSpesi = (d) => Object.values(d.vie || {}).reduce((a, x) => a + n(x?.pe), 0) + (d.rituali || []).reduce((a, x) => a + n(x?.pe), 0) + (d.combinate || []).reduce((a, x) => a + n(x?.pe), 0) + n(d.persi?.pe);

  // ---- Vista ----
  const aperte = {}; // riquadri delle Discipline chiusi a mano
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el.classList?.contains('vsb-disc')) aperte[el.dataset.chiave] = el.open;
  }, true);
  const punti = (v) => `<span class="vsb-disc-punti" aria-label="${v}">${'●'.repeat(v)}</span>`;
  function rigaPotere(p, x, chiave, togli = '') {
    const d = dati(p);
    const id = p.id;
    const m = mem(id);
    const costo = leggiCosto(x.costo);
    const attivo = !!(x.costo || x.tiro);
    const variabile = x.tiro && typeof x.diff !== 'number';
    const campo = (nome, v, extra, titolo) => `<input type="number" class="mini" data-vsb-g="${nome}:${esc(chiave)}" data-id="${id}" value="${esc(v)}" ${extra} title="${esc(titolo)}" aria-label="${esc(titolo)}">`;
    return `<div class="vsb-potere${x.liv > 5 ? ' alto' : ''}">
      <span class="vsb-pot-liv">${x.liv ?? '✦'}</span>
      <div class="vsb-pot-testo"><b>${esc(x.nome)}</b> <small class="muto">p. ${x.pag}</small>
        ${x.costo || x.tiro ? `<div class="vsb-pot-dati">${x.costo ? `<span class="chip">${testoCosto(x.costo)}</span>` : ''}${x.tiro ? `<span class="chip">🎲 ${esc(testoTiro(d, x))}</span>` : ''}</div>` : ''}
        <p>${esc(x.effetto)}</p></div>
      <div class="vsb-pot-tasti">${variabile ? `<label class="in-linea">diff. ${campo('diff', m[`diff:${chiave}`] ?? 6, 'min="2" max="10"', 'Difficoltà: ' + x.diff)}</label>` : ''}${costo.varia ? `<label class="in-linea">🩸 ${campo('quanti', m[`quanti:${chiave}`] ?? costo.s, `min="${costo.s}" max="50"`, 'Punti Sangue da spendere')}</label>` : ''}
        ${attivo ? `<button class="btn-piccolo primario" data-azione="vsb-g-usa" data-id="${id}" data-k="${esc(chiave)}">${x.tiro ? '🎲 Usa' : 'Usa'}</button>` : '<small class="muto">senza costo né tiro</small>'}${togli}</div>
    </div>`;
  }
  const blocco = (id, chiave, titolo, corpo, aperto = true) => { const k = `${id}|${chiave}`; return `<details class="vsb-disc" data-chiave="${esc(k)}" ${(aperte[k] ?? aperto) ? 'open' : ''}><summary>${titolo}</summary>${corpo}</details>`; };
  const togliBtn = (id, cosa, k) => `<button class="btn-x" data-azione="vsb-g-togli" data-id="${id}" data-cosa="${cosa}" data-k="${esc(k)}" title="Togli" aria-label="Togli">×</button>`;

  function vistaPoteri(p) {
    const d = dati(p);
    const id = p.id;
    const c = calcola(p);
    const note = D.DISCIPLINE.filter((k) => val(d, 'disc', k) > 0);
    const blocchi = note.map((k) => {
      const v = val(d, 'disc', k);
      const S = X.stregonerie[k];
      if (!S) {
        const lista = X.poteri[chiaveDisc(d, k)] || [];
        const prossimo = lista.find((x) => x.liv > v);
        const ramo = X.rami[k] ? `<label class="in-linea">Ramo <select data-vsb-g="ramo:${k}" data-id="${id}">${opz(X.rami[k].map((r) => [r, r]), ramoDi(d, k))}</select></label>` : '';
        return blocco(id, k, `${esc(k)} ${punti(v)}`, `${ramo}${lista.map((x, i) => (x.liv <= v ? rigaPotere(p, x, `disc|${k}|${i}`) : '')).join('')}
          ${v > 5 && lista.filter((x) => x.liv > 5 && x.liv <= v).length > v - 5 ? '<p class="muto">Dal 6° livello si sceglie un solo potere per pallino: usa quelli imparati.</p>' : ''}
          ${prossimo ? `<p class="muto vsb-prossimo">Al ${prossimo.liv}° livello: ${esc(lista.filter((x) => x.liv === prossimo.liv).map((x) => x.nome).join(', '))}</p>` : ''}`);
      }
      const koldun = k === 'Stregoneria Koldunica';
      const mie = vieDi(d, k);
      const altre = Object.keys(S.vie).filter((x) => !mie.includes(x));
      const parole = koldun ? ['kraina', 'Kraina'] : ['Via', 'Vie'];
      const vie = mie.map((via) => {
        const liv = livelloVia(d, k, via), prima = d.viaPrima?.[k] === via;
        const scelta = principale(d, k) === via ? '<small class="muto">principale: segue la Disciplina</small>'
          : `<label class="in-linea">livello <select data-vsb-g="via:${esc(`${k}|${via}`)}" data-id="${id}">${opz(Array.from({ length: Math.min(5, v) }, (_, i) => [i + 1, i + 1]), liv)}</select></label>${prima ? ' <small class="muto">principale: difficoltà −2</small>' : ''}`;
        return blocco(id, `${k}|${via}`, `${esc(via)} ${punti(liv)}`, `<div class="vsb-riga">${scelta}${togliBtn(id, 'via', `${k}|${via}`)}</div>${S.vie[via].nota ? `<p class="muto">${esc(S.vie[via].nota)}</p>` : ''}${S.vie[via].poteri.map((x, i) => { const y = potere(d, `via|${k}|${via}|${i}`); return y ? rigaPotere(p, y, `via|${k}|${via}|${i}`) : ''; }).join('')}`);
      }).join('');
      const riti = d.rituali.filter((x) => x.str === k).map((x) => S.rituali.find((y) => y.nome === x.nome)).filter(Boolean).sort((a, b) => a.liv - b.liv);
      const scegliRiti = S.rituali.filter((x) => x.liv <= v && !riti.includes(x));
      return blocco(id, k, `${esc(k)} ${punti(v)}`, `<p class="muto">${esc(S.nota)}</p>${vie}
        ${altre.length ? `<select data-vsb-g="nuovaVia:${esc(k)}" data-id="${id}" aria-label="Aggiungi"><option value="">+ ${mie.length ? `altra ${parole[0]}` : `${parole[0]} principale`}…</option>${opz(altre.map((x) => [x, x]), '')}</select>` : ''}
        ${S.rituali.length ? `<h5>Rituali</h5>${riti.map((x) => rigaPotere(p, x, `rit|${k}|${x.nome}`, togliBtn(id, 'rituale', `${k}|${x.nome}`))).join('') || '<p class="muto">Nessun rituale imparato.</p>'}
          ${scegliRiti.length ? `<select data-vsb-g="nuovoRito:${esc(k)}" data-id="${id}" aria-label="Aggiungi un rituale"><option value="">+ rituale…</option>${[...new Set(scegliRiti.map((x) => x.liv))].map((l) => `<optgroup label="${l}° livello">${opz(scegliRiti.filter((x) => x.liv === l).map((x) => [x.nome, x.nome]), '')}</optgroup>`).join('')}</select>` : ''}` : ''}`);
    }).join('');
    const mieComb = d.combinate.map((x) => X.combinate.find((y) => y.nome === x.nome)).filter(Boolean);
    const possibili = X.combinate.filter((x) => !mieComb.includes(x) && !mancanti(d, x).length);
    const comb = note.length > 1 ? blocco(id, 'combinate', `Discipline Combinate${mieComb.length ? ` <small class="muto">${mieComb.length}</small>` : ''}`, `
      ${mieComb.map((x) => rigaPotere(p, x, `comb|${x.nome}`, togliBtn(id, 'combinata', x.nome))).join('')}
      ${possibili.length ? `<select data-vsb-g="nuovaComb:" data-id="${id}" aria-label="Aggiungi una Disciplina Combinata"><option value="">+ Disciplina Combinata…</option>${opz(possibili.map((x) => [x.nome, `${x.nome} (${x.req.map(([k, v]) => `${k} ${v}`).join(', ')} · ${x.pe} PE)`]), '')}</select>` : `<p class="muto">${mieComb.length ? 'Nessun’altra' : 'Nessuna'} Disciplina Combinata con questi pallini.</p>`}`, mieComb.length > 0) : '';
    const magie = note.some((k) => X.stregonerie[k]) || possibili.length;
    return `${note.length ? `<p class="vsb-limite">🩸 <b>${c.sangueAtt === '' ? '—' : c.sangueAtt}</b>/${c.sangueMax} · Volontà <b>${c.volontaAtt}</b>/${c.volonta} · <span class="muto">«Usa» toglie il costo e fa il tiro; se la difficoltà dipende dal bersaglio si scrive accanto</span></p>
      ${magie ? `<label class="in-linea muto"><input type="checkbox" data-vsb-g="paga:" data-id="${id}" ${conPe(p) ? 'checked' : ''}> paga con i PE le Vie secondarie (7, poi livello × 4), i rituali (livello × 2) e le Combinate</label>` : ''}` : '<p class="muto">Nessun pallino di Disciplina: si mettono nei Vantaggi.</p>'}${blocchi}${comb}`;
  }

  // Tasti del sangue, sotto i Punti Sangue
  function vistaSangue(p) {
    const d = dati(p);
    if (eMortale(d)) return '';
    const c = calcola(p);
    const id = p.id;
    const m = mem(id);
    const ghoul = eGhoul(d);
    const t = (az, testo, titolo, extra = '', spento = false) => `<button class="btn-piccolo" data-azione="${az}" data-id="${id}" ${extra} title="${esc(titolo)}" ${spento ? 'disabled' : ''}>${testo}</button>`;
    const imita = Math.max(0, 8 - c.sentiero);
    const fonte = m['fonte:'] || FONTI[0][0];
    const max = (FONTI.find((x) => x[0] === fonte) || FONTI[0])[1];
    return `<div class="vsb-sangue-gioco">
      <p class="vsb-limite">Speso in questo turno <b>${n(d.spesoTurno)}</b>/${c.sanguePerTurno}</p>
      <div class="pf-riga">${t('vsb-g-turno', '⏭ Nuovo turno', 'Azzera i Punti Sangue spesi nel turno, le difese e le Discipline fisiche pagate (nel tracker lo fa da solo)')}${t('vsb-g-guarisci', '❤ Guarisci', '1 Punto Sangue: un danno contundente o letale', '', !d.salute.some((x) => x && x !== 'A'))}${d.salute.includes('A') ? t('vsb-g-guarisci', '✱ Aggravato (5)', '5 Punti Sangue e un giorno intero di riposo', 'data-aggravato="1"') : ''}</div>
      <div class="pf-riga">${FISICI.map((k) => t('vsb-g-alza', `+1 ${nomeAttr(k)}${n(d.fisici?.[k]) ? ` <b>(+${d.fisici[k]})</b>` : ''}`, `1 Punto Sangue: +1 a ${nomeAttr(k)} per la scena`, `data-k="${k}"`)).join('')}</div>
      ${ghoul ? '' : `<div class="pf-riga"><select data-vsb-g="fonte:" data-id="${id}" aria-label="Da chi si nutre">${opz(FONTI.map(([k, v]) => [k, `${k} (${String(v).replace('.', ',')})`]), fonte)}</select>
        <input type="number" class="mini" data-vsb-g="presi:" data-id="${id}" min="0" max="${max}" step="any" value="${esc(m['presi:'] ?? Math.min(3, max))}" aria-label="Punti Sangue presi">${t('vsb-g-nutri', '🩸 Nutriti', 'Aggiunge i Punti Sangue presi, con le regole del clan')}</div>
      <div class="pf-riga">${t('vsb-g-imita', d.imitaVita ? '🫀 Sembra vivo' : `🫀 Imita la vita (${imita})`, `${imita} Punti Sangue (8 meno il Sentiero): per la scena calore, respiro, battito`, '', d.imitaVita)}${t('vsb-g-giorno', '☀ Sveglia di giorno', 'Tiro di Sentiero, difficoltà 8: ogni successo un turno sveglio, 5 tutta la scena')}</div>`}
      <div class="pf-riga">${t('vsb-g-scena', '🎬 Fine scena', 'Toglie gli aumenti del sangue, la vita imitata e la frenesia')}${t('vsb-g-notte', '🌙 Nuova notte', ghoul ? '+1 punto Volontà' : '−1 Punto Sangue al risveglio, +1 punto Volontà')}</div>
    </div>`;
  }

  // Frenesia, Rötschreck e Degenerazione
  function vistaBestia(p) {
    const d = dati(p);
    const c = calcola(p);
    const id = p.id;
    const m = mem(id);
    const vn = nomiVirtu(d);
    const peccati = api.peccati(d);
    const vivo = eMortale(d);
    const riga = (tipo, lista, titolo, tasto) => {
      const causa = m[`causa-${tipo}:`] ?? 0, extra = m[`extra-${tipo}:`] ?? 0;
      const { diff, voci } = difficoltaBestia(p, tipo, causa, extra);
      return `<div><h4>${titolo}</h4><div class="pf-riga"><select data-vsb-g="causa-${tipo}:" data-id="${id}" aria-label="Causa">${opz([...lista.map(([t, v], i) => [i, `${t} (${v})`]), ...(tipo === 'frenesia' ? [['male', `Atto palesemente malvagio (9 − ${vn.v1})`]] : [])], causa)}</select>
        <label class="in-linea">± <input type="number" class="mini" data-vsb-g="extra-${tipo}:" data-id="${id}" value="${esc(extra)}" min="-5" max="5" aria-label="Modificatore del Narratore"></label></div>
        <p class="muto">Difficoltà <b>${diff}</b>${voci.length > 1 ? ` = ${esc(voci.map(([t, v], i) => `${i ? (v < 0 ? '− ' : '+ ') : ''}${Math.abs(v)} ${i ? t : ''}`.trim()).join(' '))}` : ''}${d.resiste?.tipo === tipo ? ` · già ${n(d.resiste.succ)} successi su 5` : ''}</p>
        ${tasto}</div>`;
    };
    const istinto = vn.v2 === 'Istinto';
    const peccato = m['peccato:'] ?? c.sentiero;
    const persi = Object.entries(NOMI_PERSI(d)).filter(([k]) => n(d.persi[k]));
    return `${d.bestia ? `<div class="vsb-in-bestia"><b>🐺 ${d.bestia === 'frenesia' ? 'In frenesia' : 'In fuga: Rötschreck'}</b> <span class="muto">ignora le penalità delle ferite; +2 alla difficoltà per chi vuole dominarne la mente</span>
        <button class="btn-piccolo" data-azione="vsb-g-controlla" data-id="${id}" title="1 punto Volontà: decidi un’azione, per un turno">Controlla un’azione (1 Volontà)</button><button class="btn-piccolo" data-azione="vsb-g-calma" data-id="${id}">È finita</button></div>` : ''}
      <div class="vsb-colonne">
      ${vivo ? '' : `${riga('frenesia', CAUSE, 'Frenesia', `<button class="btn-piccolo primario" data-azione="vsb-g-prova" data-id="${id}" data-k="frenesia">${istinto ? '🐺 Entra in frenesia' : `🎲 Resisti: ${esc(vn.v2)}`}</button>${istinto ? '<p class="muto">Chi segue l’Istinto non resiste: entra sempre in frenesia.</p>' : ''}${d.clan === 'Brujah' ? '<p class="muto">I Brujah non possono spendere Volontà per evitarla, solo per interromperla.</p>' : ''}`)}
      ${eGhoul(d) ? '' : riga('rotschreck', PAURE, 'Rötschreck', `<button class="btn-piccolo primario" data-azione="vsb-g-prova" data-id="${id}" data-k="rotschreck">🎲 Resisti: Coraggio</button>`)}`}
      ${d.razza === 'animale' || d.razza === 'bestia' ? '' : `<div><h4>Degenerazione</h4><select data-vsb-g="peccato:" data-id="${id}" aria-label="Peccato commesso">${opz(Array.from({ length: 10 }, (_, i) => [10 - i, `${10 - i} · ${peccati[i] || 'peccato di questo livello'}`]).filter(([v]) => v <= c.sentiero), peccato)}</select>
        <p class="muto">${c.sentiero ? `Difficoltà <b>${difficoltaPeccato(p, Math.min(n(peccato), c.sentiero))}</b> · se fallisce perde <select data-vsb-g="perde:" data-id="${id}" aria-label="Che cosa perde">${opz(Object.entries(NOMI_PERSI(d)), m['perde:'] || 'sentiero')}</select>` : 'Sentiero 0: il personaggio appartiene alla Bestia.'}</p>
        <button class="btn-piccolo primario" data-azione="vsb-g-degenera" data-id="${id}" ${c.sentiero ? '' : 'disabled'}>🎲 Rimorso: ${esc(vn.v1)}</button>
        ${persi.length ? `<p>Pallini persi: ${persi.map(([k, nome]) => `<span class="chip">${esc(nome)} −${n(d.persi[k])} <button class="btn-mini" data-azione="vsb-g-ridai" data-id="${id}" data-k="${k}" title="Restituisce un pallino (senza PE)">↺</button></span>`).join(' ')}</p>` : ''}</div>`}
      </div>`;
  }

  // ---- Azioni ----
  const con = (fn) => (el) => { const p = ctx.personaggio(el.dataset.id); return p ? fn(p, dati(p), el) : undefined; };
  const azioni = {
    'vsb-g-usa': con((p, d, el) => { const k = el.dataset.k, m = mem(p.id); return usa(p, k, { diff: m[`diff:${k}`], quanti: m[`quanti:${k}`] }); }),
    'vsb-g-turno': con((p, d) => { iniziaTurno(d); fatto(p); }),
    'vsb-g-guarisci': con((p, d, el) => guarisci(p, !!el.dataset.aggravato)),
    'vsb-g-alza': con((p, d, el) => alza(p, el.dataset.k)),
    'vsb-g-nutri': con((p) => { const m = mem(p.id); const f = FONTI.find((x) => x[0] === m['fonte:']) || FONTI[0]; nutri(p, f[0], m['presi:'] ?? Math.min(3, f[1])); }),
    'vsb-g-imita': con((p, d) => {
      const s = Math.max(0, 8 - calcola(p).sentiero);
      const e = spendi(p, { s });
      if (e) return errore(esc(e));
      d.imitaVita = true;
      fatto(p);
      return true;
    }),
    'vsb-g-giorno': con((p) => {
      const c = calcola(p);
      if (!c.sentiero) return errore('Sentiero 0: non si sveglia');
      const r = ctx.eseguiTiro(`${c.sentiero}d10s8`, `${p.nome} · Sveglia di giorno: Sentiero · diff. 8`);
      if (!r) return null;
      const q = n(r.totale);
      ctx.toast(q >= 5 ? `☀ <b>${esc(p.nome)}</b> resta sveglio per tutta la scena <small>· riserve di dadi al massimo ${c.sentiero}</small>` : q ? `☀ <b>${esc(p.nome)}</b> è sveglio per ${q} turn${q > 1 ? 'i' : 'o'} <small>· riserve di dadi al massimo ${c.sentiero}</small>` : `💤 <b>${esc(p.nome)}</b> continua a dormire${r.storyteller?.critico ? ' fino al tramonto' : ''}`, q ? '' : 'errore');
      ctx.render();
      return r;
    }),
    'vsb-g-scena': con((p, d) => { fineScena(d); fatto(p); ctx.toast(`🎬 <b>${esc(p.nome)}</b>: fine scena`); }),
    'vsb-g-notte': con((p, d) => {
      const c = calcola(p);
      fineScena(d);
      const note = [];
      if (!eGhoul(d)) {
        if (c.sangueAtt === '') note.push('scrivi i Punti Sangue attuali');
        else if (c.sangueAtt < 1) note.push('senza sangue non si sveglia: Torpore');
        else { d.sangueAtt = c.sangueAtt - 1; note.push(`Sangue ${d.sangueAtt}`); }
      }
      d.volontaAtt = Math.min(c.volonta, c.volontaAtt + 1);
      note.push(`Volontà ${d.volontaAtt}`);
      fatto(p);
      ctx.toast(`🌙 <b>${esc(p.nome)}</b>, nuova notte: ${esc(note.join(' · '))}`);
    }),
    'vsb-g-prova': con((p, d, el) => { const k = el.dataset.k === 'rotschreck' ? 'rotschreck' : 'frenesia', m = mem(p.id); return prova(p, k, m[`causa-${k}:`] ?? 0, m[`extra-${k}:`] ?? 0); }),
    'vsb-g-controlla': con((p) => { const e = spendi(p, { v: 1 }); if (e) return errore(esc(e)); fatto(p); ctx.toast(`✋ <b>${esc(p.nome)}</b> controlla un’azione in questo turno`); return true; }),
    'vsb-g-calma': con((p, d) => { d.bestia = ''; d.resiste = {}; fatto(p); }),
    'vsb-g-degenera': con((p) => { const m = mem(p.id); const s = calcola(p).sentiero; return degenera(p, Math.min(n(m['peccato:'] ?? s), s), m['perde:'] || 'sentiero'); }),
    'vsb-g-ridai': con((p, d, el) => { if (perdi(p, el.dataset.k, -1)) fatto(p); }),
    'vsb-g-togli': con((p, d, el) => {
      const [a, b] = el.dataset.k.split('|');
      if (el.dataset.cosa === 'via') return mettiVia(p, a, b, 0);
      if (el.dataset.cosa === 'rituale') d.rituali = d.rituali.filter((x) => x.str !== a || x.nome !== b);
      if (el.dataset.cosa === 'combinata') d.combinate = d.combinate.filter((x) => x.nome !== a);
      fatto(p);
      return true;
    }),
  };
  // Campi data-vsb-g="nome:chiave": si ricordano; quelli che aggiungono qualcosa agiscono alla scelta
  function input(el) {
    if (el.dataset.vsbG === undefined) return false;
    mem(el.dataset.id)[el.dataset.vsbG] = el.type === 'checkbox' ? el.checked : el.value;
    return true;
  }
  function change(el) {
    if (el.dataset.vsbG === undefined) return false;
    const p = ctx.personaggio(el.dataset.id);
    const i = el.dataset.vsbG.indexOf(':');
    const cosa = el.dataset.vsbG.slice(0, i), k = el.dataset.vsbG.slice(i + 1);
    const m = mem(el.dataset.id);
    if (!p) return true;
    if (cosa === 'paga') { m.paga = el.checked; ctx.render(); return true; }
    input(el);
    const agisci = { ramo: () => { const d = dati(p); d.ramo = { ...d.ramo, [k]: el.value }; fatto(p); return true; }, via: () => mettiVia(p, ...k.split('|'), el.value), nuovaVia: () => mettiVia(p, k, el.value, 1), nuovoRito: () => mettiRituale(p, k, el.value), nuovaComb: () => mettiCombinata(p, el.value) }[cosa];
    if (agisci) { delete m[el.dataset.vsbG]; if (!el.value || !agisci()) ctx.render(); return true; }
    if (cosa === 'fonte') delete m['presi:'];
    if (['fonte', 'peccato', 'perde'].includes(cosa) || /^(causa|extra)-/.test(cosa)) ctx.render();
    return true;
  }
  return { azioni, input, change, vistaPoteri, vistaSangue, vistaBestia, attrOra, peSpesi, usa, spendi, potere, riserva, prova, degenera, perdi, nutri, guarisci, alza, difficoltaBestia, difficoltaPeccato, mettiVia, mettiRituale, mettiCombinata,
    nuovoTurno: (p) => iniziaTurno(dati(p)) };
};
