'use strict';
// Scheda di Vampiri: Secoli Bui (V20) con calcoli automatici e creazione guidata. Dati in src/vsb-dati.js.
// Ogni pallino viene da uno «strato»: base (1 negli Attributi e nelle Virtù), creazione (passi 2-4), punti liberi (passo 5)
// ed esperienza (in gioco). Così si contano i pallini di ogni passo, i punti liberi e i PE spesi.
// Campi legati con data-vsb="percorso"; data-ridisegna-vsb ridisegna; valori calcolati con data-vsbcalc.
window.creaVSB = function creaVSB(ctx) {
  const { esc, uid } = ctx;
  const D = window.VSB_DATI;
  const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? 0 : Number(v));
  const opz = (lista, sel) => lista.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const CAT_ATTR = Object.keys(D.ATTRIBUTI);
  const CAT_ABIL = Object.keys(D.ABILITA);
  const ATTR = CAT_ATTR.flatMap((cat) => D.ATTRIBUTI[cat].map(([sigla, nome]) => ({ sigla, nome, cat })));
  const ABIL = CAT_ABIL.flatMap((cat) => D.ABILITA[cat].map((nome) => ({ nome, cat })));
  const nomeAttr = (s) => ATTR.find((a) => a.sigla === s)?.nome || s;
  const catAbil = (nome) => ABIL.find((a) => a.nome === nome)?.cat || '';
  const CAMPI_CALCOLATI = new Set(['Clan', 'Generazione', 'Sentiero', 'Natura', 'Carattere', 'Concetto', 'Sire']);
  const PRIORITA = ['primari', 'secondari', 'terziari'];
  const PASSI = ['Concetto', 'Attributi', 'Abilità', 'Vantaggi', 'Ultimi ritocchi'];
  const SEZ = ['attr', 'abil', 'disc', 'bg', 'virtu'];
  const strato = () => ({ attr: {}, abil: {}, disc: {}, bg: {}, virtu: {}, sentiero: 0, volonta: 0 });

  // ---- Dati del personaggio ----
  const predefiniti = () => ({
    passo: 1, libero: false,
    concetto: '', clan: '', sentiero: '', via: '', natura: '', carattere: '', sire: '',
    prioAttr: [...CAT_ATTR], prioAbil: [...CAT_ABIL],
    crea: strato(), liberi: strato(), px: strato(),
    pxTotali: '', spec: {}, discExtra: [], pregi: [], difetti: [],
    volontaAtt: '', sangueAtt: '', salute: ['', '', '', '', '', '', ''], oltre: '',
    alienazioni: '', peccati: '',
  });
  function dati(p) {
    if (!p.vsb) p.vsb = predefiniti();
    const d = p.vsb;
    const base = predefiniti();
    for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
    for (const s of ['crea', 'liberi', 'px']) for (const k of Object.keys(base[s])) if (d[s][k] === undefined) d[s][k] = base[s][k];
    if (!Array.isArray(d.salute) || d.salute.length !== 7) d.salute = [...(d.salute || []), '', '', '', '', '', '', ''].slice(0, 7);
    return d;
  }

  const clanDi = (d) => D.CLAN[d.clan] || null;
  const sentieroDi = (d) => D.SENTIERI[d.sentiero] || null;
  const viaDi = (d) => sentieroDi(d)?.vie[d.via] || null;
  // Le due Virtù del Sentiero (la terza è sempre il Coraggio)
  const nomiVirtu = (d) => { const v = viaDi(d)?.virtu || ['Coscienza', 'Autocontrollo']; return { v1: v[0], v2: v[1], cor: 'Coraggio' }; };
  const aspettoZero = (d) => !!clanDi(d)?.aspettoZero;
  const baseDi = (d, sez, k) => (sez === 'attr' ? (k === 'ASP' && aspettoZero(d) ? 0 : 1) : sez === 'virtu' ? 1 : 0);
  const strati = (d, sez, k) => n(d.crea[sez][k]) + n(d.liberi[sez][k]) + n(d.px[sez][k]);
  const val = (d, sez, k) => baseDi(d, sez, k) + strati(d, sez, k);
  // Valore prima dell'esperienza (le Caratteristiche derivate dalle Virtù non crescono con i PE)
  const valSenzaPx = (d, sez, k) => baseDi(d, sez, k) + n(d.crea[sez][k]) + n(d.liberi[sez][k]);
  const generazione = (d) => 12 - Math.min(5, val(d, 'bg', 'Generazione'));
  const datiGen = (d) => D.GENERAZIONI[generazione(d)] || D.GENERAZIONI[12];
  const discClan = (d) => clanDi(d)?.disc || [];
  const somma = (o) => Object.values(o || {}).reduce((a, x) => a + n(x), 0);

  // Costo in PE di un pallino che porta il valore da v a v+1
  function costoPx(d, sez, k, v) {
    const C = D.COSTI_PX;
    if (sez === 'attr') return v * C.attr;
    if (sez === 'abil') return v === 0 ? C.nuovaAbil : v * C.abil;
    if (sez === 'disc') return v === 0 ? C.nuovaDisc : v * (discClan(d).includes(k) ? C.discClan : C.disc);
    if (sez === 'virtu') return v * C.virtu;
    if (sez === 'volonta') return v * C.volonta;
    if (sez === 'sentiero') return v * C.sentiero;
    return 0; // i Background crescono con la storia, non con i PE
  }

  function calcola(p) {
    const d = dati(p);
    const gen = generazione(d);
    const [maxTratto, sangueMax, sanguePerTurno] = datiGen(d);
    const virtuNomi = nomiVirtu(d);
    const sentieroBase = valSenzaPx(d, 'virtu', 'v1') + valSenzaPx(d, 'virtu', 'v2');
    const sentiero = Math.max(0, Math.min(10, sentieroBase + n(d.liberi.sentiero) + n(d.px.sentiero)));
    const volontaBase = valSenzaPx(d, 'virtu', 'cor');
    const volonta = Math.max(0, Math.min(10, volontaBase + n(d.liberi.volonta) + n(d.px.volonta)));
    // Creazione: pallini spesi per categoria e budget secondo la priorità
    const crea = {
      attr: CAT_ATTR.map((cat) => ({ cat, spesi: ATTR.filter((a) => a.cat === cat).reduce((s, a) => s + n(d.crea.attr[a.sigla]), 0), budget: D.CREAZIONE.attributi[d.prioAttr.indexOf(cat)] ?? 0, prio: PRIORITA[d.prioAttr.indexOf(cat)] })),
      abil: CAT_ABIL.map((cat) => ({ cat, spesi: ABIL.filter((a) => a.cat === cat).reduce((s, a) => s + n(d.crea.abil[a.nome]), 0), budget: D.CREAZIONE.abilita[d.prioAbil.indexOf(cat)] ?? 0, prio: PRIORITA[d.prioAbil.indexOf(cat)] })),
      disc: { spesi: somma(d.crea.disc), budget: D.CREAZIONE.discipline },
      bg: { spesi: somma(d.crea.bg), budget: D.CREAZIONE.background },
      virtu: { spesi: somma(d.crea.virtu), budget: D.CREAZIONE.virtu },
    };
    // Punti liberi: 15, più i Difetti (fino a 7), meno i Pregi
    const L = D.COSTI_LIBERI;
    const liberiSpesi = somma(d.liberi.attr) * L.attr + somma(d.liberi.abil) * L.abil + somma(d.liberi.disc) * L.disc + somma(d.liberi.bg) * L.bg
      + somma(d.liberi.virtu) * L.virtu + n(d.liberi.sentiero) * L.sentiero + n(d.liberi.volonta) * L.volonta;
    const difetti = Math.min(D.CREAZIONE.maxDifetti, d.difetti.reduce((a, x) => a + n(x.punti), 0));
    const pregi = d.pregi.reduce((a, x) => a + n(x.punti), 0);
    const liberiBudget = D.CREAZIONE.liberi + difetti - pregi;
    // Esperienza spesa: ogni pallino dello strato «px» costa secondo il valore che aveva prima
    let pxSpesi = 0;
    for (const sez of SEZ) for (const [k, q] of Object.entries(d.px[sez])) {
      let v = val(d, sez, k) - n(q);
      for (let i = 0; i < n(q); i++, v++) pxSpesi += costoPx(d, sez, k, v);
    }
    for (const [sez, prima] of [['volonta', volonta - n(d.px.volonta)], ['sentiero', sentiero - n(d.px.sentiero)]]) {
      let v = prima;
      for (let i = 0; i < n(d.px[sez]); i++, v++) pxSpesi += costoPx(d, sez, '', v);
    }
    // Salute: livelli segnati (C contundente, L letale, A aggravato) e penalità del peggiore
    const danni = d.salute.filter(Boolean).length;
    const livello = danni ? D.SALUTE[danni - 1] : null;
    const inabilitato = danni >= 7;
    const penalita = inabilitato ? 0 : livello ? livello[1] : 0;
    const statoSalute = d.oltre === 'morte' ? 'Morte Ultima' : d.oltre === 'torpore' ? 'Torpore' : livello ? livello[0] : 'Illeso';
    const inizBase = val(d, 'attr', 'DES') + val(d, 'attr', 'PRO') + val(d, 'disc', 'Velocità');
    return {
      gen, maxTratto, sangueMax, sanguePerTurno, virtuNomi, sentiero, volonta, crea, liberiSpesi, liberiBudget, pregi, difetti,
      pxSpesi, pxTot: n(d.pxTotali), pxResto: n(d.pxTotali) - pxSpesi, danni, penalita, inabilitato, statoSalute,
      inizBase, iniz: inizBase + penalita, assorbimento: val(d, 'attr', 'COS') + val(d, 'disc', 'Robustezza'),
      volontaAtt: d.volontaAtt === '' ? volonta : Math.min(volonta, n(d.volontaAtt)),
      sangueAtt: d.sangueAtt === '' ? '' : Math.min(sangueMax, n(d.sangueAtt)),
    };
  }

  // Avvisi della creazione guidata: cosa manca o cosa sfora
  function avvisiCreazione(p) {
    const d = dati(p);
    const c = calcola(p);
    const out = [];
    if (!d.clan) out.push('Scegli il clan');
    if (!d.via) out.push('Scegli il Sentiero e la Via');
    if (!d.natura || !d.carattere) out.push('Scegli Natura e Carattere');
    for (const x of c.crea.attr) if (x.spesi !== x.budget) out.push(`Attributi ${x.cat}: ${x.spesi} pallini su ${x.budget}`);
    for (const x of c.crea.abil) if (x.spesi !== x.budget) out.push(`Abilità (${x.cat}): ${x.spesi} pallini su ${x.budget}`);
    for (const k of ['disc', 'bg', 'virtu']) if (c.crea[k].spesi !== c.crea[k].budget) out.push(`${{ disc: 'Discipline', bg: 'Background', virtu: 'Virtù' }[k]}: ${c.crea[k].spesi} pallini su ${c.crea[k].budget}`);
    if (c.liberiSpesi !== c.liberiBudget) out.push(`Punti liberi: ${c.liberiSpesi} spesi su ${c.liberiBudget}`);
    return out;
  }

  // ---- Modifica di un pallino ----
  // Strato che si modifica adesso: creazione (passi 2-4 o modifica libera), punti liberi (passo 5), esperienza (in gioco)
  function stratoAttivo(d, sez) {
    if (d.libero) return 'crea';
    if (d.passo === 2) return sez === 'attr' ? 'crea' : null;
    if (d.passo === 3) return sez === 'abil' ? 'crea' : null;
    if (d.passo === 4) return ['disc', 'bg', 'virtu'].includes(sez) ? 'crea' : null;
    if (d.passo === 5) return 'liberi';
    if (d.passo >= 6) return sez === 'bg' ? 'crea' : 'px';
    return null;
  }
  // Imposta il valore di un tratto (sez: attr, abil, disc, bg, virtu; oppure volonta/sentiero con k vuoto); ritorna un errore o ''
  function imposta(p, sez, k, nuovo) {
    const d = dati(p);
    const st = stratoAttivo(d, sez === 'volonta' || sez === 'sentiero' ? 'virtu' : sez);
    if (!st) return `In questo passo si assegnano ${{ 2: 'gli Attributi', 3: 'le Abilità', 4: 'Discipline, Background e Virtù' }[d.passo] || 'i dati del concetto'}`;
    if ((sez === 'volonta' || sez === 'sentiero') && st === 'crea') return 'Volontà e Sentiero derivano dalle Virtù';
    const c = calcola(p);
    const prima = sez === 'volonta' ? c.volonta : sez === 'sentiero' ? c.sentiero : val(d, sez, k);
    const delta = nuovo - prima;
    if (!delta) return '';
    const corrente = sez === 'volonta' || sez === 'sentiero' ? n(d[st][sez]) : n(d[st][sez][k]);
    if (corrente + delta < 0) return st === 'px' ? 'Si possono togliere solo i pallini comprati con l’esperienza' : st === 'liberi' ? 'Si possono togliere solo i pallini comprati con i punti liberi' : 'Questi pallini vengono da un altro passo';
    const max = sez === 'volonta' || sez === 'sentiero' ? 10 : sez === 'bg' || sez === 'virtu' ? 5 : c.maxTratto;
    if (nuovo > max) return `Massimo ${max}${sez === 'attr' || sez === 'abil' || sez === 'disc' ? ` alla ${c.gen}ª generazione` : ''}`;
    if (sez === 'attr' && k === 'ASP' && aspettoZero(d) && nuovo > 0) return 'I Nosferatu hanno Aspetto 0';
    if (st === 'crea' && !d.libero) {
      if (sez === 'abil' && n(d.crea.abil[k]) + delta > D.CREAZIONE.maxAbilita) return `Alla creazione al massimo ${D.CREAZIONE.maxAbilita} pallini in un’Abilità`;
      if (sez === 'disc' && !clanDi(d)?.liberi && !discClan(d).includes(k) && delta > 0) return 'Alla creazione si scelgono solo le Discipline del clan (le altre con i punti liberi)';
    }
    const vecchio = corrente;
    if (sez === 'volonta' || sez === 'sentiero') d[st][sez] = corrente + delta; else { d[st][sez][k] = corrente + delta; if (!d[st][sez][k]) delete d[st][sez][k]; }
    if (st !== 'crea' || !d.libero) {
      const c2 = calcola(p);
      let errore = '';
      if (st === 'crea' && delta > 0) {
        const tot = sez === 'attr' ? c2.crea.attr.find((x) => x.cat === ATTR.find((a) => a.sigla === k)?.cat) : sez === 'abil' ? c2.crea.abil.find((x) => x.cat === catAbil(k)) : c2.crea[sez];
        if (tot && tot.spesi > tot.budget && d.passo <= 5) errore = `Hai già usato tutti i ${tot.budget} pallini`;
      }
      if (st === 'liberi' && delta > 0 && c2.liberiSpesi > c2.liberiBudget) errore = `Non bastano i punti liberi (servono ${c2.liberiSpesi - c.liberiSpesi}, ne restano ${c.liberiBudget - c.liberiSpesi})`;
      if (st === 'px' && delta > 0 && c2.pxSpesi > c2.pxTot) errore = `Non bastano i PE (servono ${c2.pxSpesi - c.pxSpesi}, ne restano ${c.pxResto})`;
      if (errore) {
        if (sez === 'volonta' || sez === 'sentiero') d[st][sez] = vecchio; else { d[st][sez][k] = vecchio; if (!d[st][sez][k]) delete d[st][sez][k]; }
        return errore;
      }
    }
    return '';
  }

  // ---- Salute ----
  const GRAV = { C: 1, L: 2, A: 3 };
  const ordinaSalute = (d) => { d.salute = d.salute.filter(Boolean).sort((a, b) => GRAV[b] - GRAV[a]).concat(Array(7).fill('')).slice(0, 7); };
  // Danno: riempie i livelli (aggravati in alto); a salute piena il danno peggiora i livelli: oltre Inabilitato c’è il Torpore, con gli aggravati la Morte Ultima
  function applicaDanno(p, q, modo, tipo = 'L') {
    const d = dati(p);
    tipo = GRAV[tipo] ? tipo : 'L';
    if (modo < 0) {
      for (let i = 0; i < q; i++) {
        const libero = d.salute.indexOf('');
        if (libero >= 0) { d.salute[libero] = tipo; ordinaSalute(d); continue; }
        const peggiorabile = [...d.salute.keys()].filter((j) => GRAV[d.salute[j]] < (tipo === 'A' ? 3 : 2)).pop();
        if (peggiorabile !== undefined) { d.salute[peggiorabile] = tipo === 'A' ? 'A' : 'L'; ordinaSalute(d); }
        else if (tipo === 'A' || d.salute.every((x) => x === 'A')) d.oltre = 'morte';
        else if (d.oltre !== 'morte') d.oltre = 'torpore';
      }
      const c = calcola(p);
      if (d.oltre) ctx.toast(`💀 <b>${esc(p.nome)}</b>: ${esc(c.statoSalute)}`, 'errore');
    } else {
      for (let i = 0; i < q; i++) {
        // Si guarisce prima il danno meno grave
        if (d.oltre === 'torpore') { d.oltre = ''; continue; }
        if (d.oltre === 'morte') break; // dalla Morte Ultima non si torna
        const j = [...d.salute.keys()].filter((x) => d.salute[x]).sort((a, b) => GRAV[d.salute[a]] - GRAV[d.salute[b]] || b - a)[0];
        if (j === undefined) break;
        d.salute[j] = '';
        ordinaSalute(d);
      }
    }
  }

  // ---- Tiri ----
  const sceltaTiro = {}; // per personaggio: attributo, abilità, difficoltà, specializzazione, Volontà, dadi in più
  const tiroDi = (id) => (sceltaTiro[id] = sceltaTiro[id] || { attr: 'DES', abil: '', diff: 6, spec: false, vol: false, mod: 0 });
  function tira(p, chiave) {
    const d = dati(p);
    const c = calcola(p);
    const t = tiroDi(p.id);
    const [tipo, arg] = String(chiave).split(':');
    if (tipo === 'iniz') return ctx.eseguiTiro(`1d10${c.iniz >= 0 ? '+' : ''}${c.iniz}`, `${p.nome} · Iniziativa`);
    if (tipo === 'abil') t.abil = arg;
    if (tipo === 'attr') t.attr = arg;
    let dadi; let etichetta; let diff = Math.max(2, Math.min(10, n(t.diff) || 6));
    if (tipo === 'virtu' || tipo === 'volonta' || tipo === 'sentiero') {
      dadi = tipo === 'virtu' ? val(d, 'virtu', arg) : tipo === 'volonta' ? c.volonta : c.sentiero;
      etichetta = tipo === 'virtu' ? c.virtuNomi[arg] : tipo === 'volonta' ? 'Volontà' : 'Sentiero';
    } else {
      if (c.inabilitato || d.oltre) { ctx.toast(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`, 'errore'); return null; }
      const va = val(d, 'attr', t.attr);
      const vb = t.abil ? val(d, 'abil', t.abil) : 0;
      // Senza pallini: le Capacità si tirano a difficoltà +1, le Conoscenze non si tirano
      if (t.abil && !vb && catAbil(t.abil) === 'Conoscenze') { ctx.toast(`Senza pallini in <b>${esc(t.abil)}</b> (Conoscenza) non si può tirare`, 'errore'); return null; }
      if (t.abil && !vb && catAbil(t.abil) === 'Capacità') diff = Math.min(10, diff + 1);
      dadi = va + vb + n(t.mod) + c.penalita;
      etichetta = `${nomeAttr(t.attr)}${t.abil ? ` + ${t.abil}` : ''}${n(t.mod) ? ` ${n(t.mod) > 0 ? '+' : '−'}${Math.abs(n(t.mod))}` : ''}${c.penalita ? ` (ferite ${c.penalita})` : ''}`;
    }
    if (dadi <= 0) { ctx.toast('Riserva di dadi vuota: niente da tirare', 'errore'); return null; }
    let vol = '';
    if (t.vol && tipo !== 'volonta') {
      if (c.volontaAtt <= 0) { ctx.toast('Non ci sono punti Volontà da spendere', 'errore'); return null; }
      d.volontaAtt = c.volontaAtt - 1;
      vol = '+1';
      t.vol = false;
    }
    const r = ctx.eseguiTiro(`${Math.min(200, dadi)}d10s${diff}${t.spec ? 'x' : ''}${vol}`, `${p.nome} · ${etichetta} · diff. ${diff}${t.spec ? ' · spec.' : ''}${vol ? ' · Volontà' : ''}`);
    if (vol) ctx.salva();
    return r;
  }
  const esitoTiro = (r) => (r?.storyteller ? (r.storyteller.critico ? 'Fallimento critico' : r.totale ? `${D.GRADI[Math.min(5, r.totale) - 1]}` : 'Fallimento') : '');

  // ---- Vista ----
  const chiuse = new Set();
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el.classList?.contains('vsb-sez')) { if (el.open) chiuse.delete(el.dataset.sez); else chiuse.add(el.dataset.sez); }
  }, true);

  function vistaScheda(p) {
    const d = dati(p);
    const c = calcola(p);
    const id = p.id;
    const t = tiroDi(id);
    const clan = clanDi(d);
    const sent = sentieroDi(d);
    const via = viaDi(d);
    const campo = (perc, v, extra = '') => `<input data-vsb="${esc(perc)}" data-id="${id}" value="${esc(v ?? '')}" ${extra}>`;
    const num = (perc, v, extra = '') => campo(perc, v, `type="number" data-tipo="numero" ${extra}`);
    const sel = (perc, lista, v, extra = '') => `<select data-vsb="${esc(perc)}" data-id="${id}" ${extra}>${opz(lista, v)}</select>`;
    const sezione = (chiave, titolo, corpo, extra = '') => `<details class="pannello pf-sez vsb-sez" data-sez="${chiave}" ${chiuse.has(chiave) ? '' : 'open'}><summary><h3>${titolo}</h3>${extra}</summary>${corpo}</details>`;
    const dado = (tiro, titolo) => `<button class="btn-dado" data-azione="vsb-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">🎲</button>`;
    const modificabile = (sez) => !!stratoAttivo(d, sez);
    // Pallini: pieni fino al valore; quelli dei PE e dei punti liberi hanno un colore diverso
    const pallini = (sez, k, max = 5) => {
      const v = val(d, sez, k);
      const b = baseDi(d, sez, k);
      const cr = b + n(d.crea[sez][k]);
      const li = cr + n(d.liberi[sez][k]);
      const on = modificabile(sez);
      const tot = Math.max(max, v);
      return `<span class="vsb-pallini${on ? ' attivi' : ''}" role="group" aria-label="${esc(k)}: ${v}">${Array.from({ length: tot }, (_, i) => {
        const cls = i < v ? (i < cr ? 'pieno' : i < li ? 'pieno liberi' : 'pieno px') : '';
        return on ? `<button class="vsb-p ${cls}" data-azione="vsb-pallino" data-id="${id}" data-sez="${sez}" data-k="${esc(k)}" data-v="${i + 1}" title="${i + 1}"></button>` : `<span class="vsb-p ${cls}"></span>`;
      }).join('')}</span>`;
    };
    const spec = (k, v) => (v >= 4 ? `<input class="vsb-spec" data-vsb="spec|${esc(k)}" data-id="${id}" value="${esc(d.spec[k] || '')}" placeholder="specializzazione">` : '');
    const conta = (x) => `<span class="vsb-conta ${x.spesi > x.budget ? 'troppo' : x.spesi === x.budget ? 'ok' : ''}">${x.spesi}/${x.budget}</span>`;

    // Creazione guidata
    const avvisi = avvisiCreazione(p);
    const guida = d.passo <= 5 ? `<section class="pannello vsb-guida" data-blocco="guida">
      <div class="pannello-testa"><h3>Creazione guidata</h3><label class="in-linea muto"><input type="checkbox" data-vsb="libero" data-id="${id}" data-ridisegna-vsb ${d.libero ? 'checked' : ''}> modifica libera (senza conteggi)</label></div>
      <div class="vsb-passi">${PASSI.map((x, i) => `<button class="${d.passo === i + 1 ? 'attivo' : ''}" data-azione="vsb-passo" data-id="${id}" data-passo="${i + 1}">${i + 1}. ${esc(x)}</button>`).join('')}</div>
      <p class="muto">${esc([
        'Scegli concetto, clan, Sentiero (con la sua Via), Natura e Carattere.',
        `Metti in ordine le tre categorie e distribuisci ${D.CREAZIONE.attributi.join(', ')} pallini (ogni Attributo parte da 1).`,
        `Metti in ordine le tre categorie e distribuisci ${D.CREAZIONE.abilita.join(', ')} pallini, al massimo ${D.CREAZIONE.maxAbilita} in un’Abilità.`,
        `${D.CREAZIONE.discipline} pallini nelle Discipline del clan, ${D.CREAZIONE.background} nei Background, ${D.CREAZIONE.virtu} nelle Virtù (ognuna parte da 1).`,
        `Spendi ${D.CREAZIONE.liberi} punti liberi: Attributo ${D.COSTI_LIBERI.attr}, Abilità ${D.COSTI_LIBERI.abil}, Disciplina ${D.COSTI_LIBERI.disc}, Background ${D.COSTI_LIBERI.bg}, Virtù ${D.COSTI_LIBERI.virtu}, Sentiero ${D.COSTI_LIBERI.sentiero}, Volontà ${D.COSTI_LIBERI.volonta} per pallino. I Difetti danno fino a ${D.CREAZIONE.maxDifetti} punti in più.`,
      ][d.passo - 1])}</p>
      ${d.passo === 2 ? `<div class="vsb-prio">${c.crea.attr.map((x, i) => `<label>${esc(PRIORITA[i])} ${sel(`prioAttr|${i}`, CAT_ATTR.map((k) => [k, k]), d.prioAttr[i], 'data-ridisegna-vsb')}</label>`).join('')}</div><div class="vsb-budget">${c.crea.attr.map((x) => `<span>${esc(x.cat)} ${conta(x)}</span>`).join('')}</div>` : ''}
      ${d.passo === 3 ? `<div class="vsb-prio">${c.crea.abil.map((x, i) => `<label>${esc(PRIORITA[i])} ${sel(`prioAbil|${i}`, CAT_ABIL.map((k) => [k, k]), d.prioAbil[i], 'data-ridisegna-vsb')}</label>`).join('')}</div><div class="vsb-budget">${c.crea.abil.map((x) => `<span>${esc(x.cat)} ${conta(x)}</span>`).join('')}</div>` : ''}
      ${d.passo === 4 ? `<div class="vsb-budget"><span>Discipline ${conta(c.crea.disc)}</span><span>Background ${conta(c.crea.bg)}</span><span>Virtù ${conta(c.crea.virtu)}</span></div>` : ''}
      ${d.passo === 5 ? `<div class="vsb-budget"><span>Punti liberi ${conta({ spesi: c.liberiSpesi, budget: c.liberiBudget })}</span></div>` : ''}
      <div class="vsb-guida-piede">
        ${d.passo > 1 ? `<button class="btn-piccolo" data-azione="vsb-passo" data-id="${id}" data-passo="${d.passo - 1}">← Indietro</button>` : ''}
        ${d.passo < 5 ? `<button class="primario" data-azione="vsb-passo" data-id="${id}" data-passo="${d.passo + 1}">Avanti →</button>` : `<button class="primario" data-azione="vsb-fine" data-id="${id}">Fine creazione: si gioca</button>`}
      </div>
      ${avvisi.length && d.passo === 5 ? `<div class="pf-da-completare"><b>Da sistemare</b><ul>${avvisi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    </section>` : '';

    // Concetto
    const sentieri = Object.keys(D.SENTIERI);
    const concetto = sezione('concetto', 'Concetto e clan', `<div class="modulo">
        <label>Concetto${campo('concetto', d.concetto, 'placeholder="es. monaco copista"')}</label>
        <label>Clan<select data-vsb="clan" data-id="${id}" data-ridisegna-vsb><option value="">—</option>
          <optgroup label="Clan">${opz(Object.keys(D.CLAN).filter((k) => !D.CLAN[k].linea).map((k) => [k, k]), d.clan)}</optgroup>
          <optgroup label="Linee di sangue">${opz(Object.keys(D.CLAN).filter((k) => D.CLAN[k].linea).map((k) => [k, k]), d.clan)}</optgroup></select></label>
        <label>Sire${campo('sire', d.sire)}</label>
        <label>Sentiero${sel('sentiero', [['', '—'], ...sentieri.map((k) => [k, k])], d.sentiero, 'data-ridisegna-vsb')}</label>
        <label>Via${sel('via', [['', '—'], ...(sent ? Object.keys(sent.vie).map((k) => [k, k]) : [])], d.via, 'data-ridisegna-vsb')}</label>
        <label>Natura${sel('natura', [['', '—'], ...D.ARCHETIPI.map((k) => [k, k])], d.natura)}</label>
        <label>Carattere${sel('carattere', [['', '—'], ...D.ARCHETIPI.map((k) => [k, k])], d.carattere)}</label>
      </div>
      ${clan ? `<p class="vsb-clan"><b>Discipline di clan</b>: ${esc(clan.disc.join(', '))}${clan.liberi ? ` più ${clan.liberi} del clan d’origine` : ''}<br><b>Debolezza</b>: ${esc(clan.debolezza)} <small class="muto">(manuale p. ${clan.pag})</small></p>` : ''}
      ${sent ? `<p class="vsb-clan"><b>${esc(d.via || d.sentiero)}</b>: Virtù ${esc(c.virtuNomi.v1)} e ${esc(c.virtuNomi.v2)}${sent.aura ? ` · aura «${esc(sent.aura)}»` : ''} <small class="muto">(manuale p. ${sent.pag})</small></p>` : ''}`);

    // Attributi
    const attributi = sezione('attributi', 'Attributi', `<div class="vsb-colonne">${CAT_ATTR.map((cat) => `<div><h4>${esc(cat)}${d.passo <= 5 ? ` <small class="muto">${esc(PRIORITA[d.prioAttr.indexOf(cat)] || '')}</small>` : ''}</h4>
        ${ATTR.filter((a) => a.cat === cat).map((a) => { const v = val(d, 'attr', a.sigla); return `<div class="vsb-riga${t.attr === a.sigla ? ' scelto' : ''}">
          <button class="vsb-nome" data-azione="vsb-tira" data-id="${id}" data-tiro="attr:${a.sigla}" title="Usa ${esc(a.nome)} nel prossimo tiro">${esc(a.nome)}</button>${pallini('attr', a.sigla)}${spec(a.nome, v)}</div>`; }).join('')}</div>`).join('')}</div>`);

    // Abilità
    const abilita = sezione('abilita', 'Abilità', `<div class="vsb-colonne">${CAT_ABIL.map((cat) => `<div><h4>${esc(cat)}${d.passo <= 5 ? ` <small class="muto">${esc(PRIORITA[d.prioAbil.indexOf(cat)] || '')}</small>` : ''}</h4>
        ${ABIL.filter((a) => a.cat === cat).map((a) => { const v = val(d, 'abil', a.nome); return `<div class="vsb-riga${t.abil === a.nome ? ' scelto' : ''}">
          <span class="vsb-nome">${esc(a.nome)}</span>${pallini('abil', a.nome)}${dado(`abil:${a.nome}`, `${nomeAttr(t.attr)} + ${a.nome}`)}${spec(a.nome, v)}</div>`; }).join('')}</div>`).join('')}</div>`);

    // Vantaggi: Discipline, Background, Virtù
    const discElenco = [...new Set([...discClan(d), ...Object.keys(d.crea.disc), ...Object.keys(d.liberi.disc), ...Object.keys(d.px.disc), ...d.discExtra])];
    const altreDisc = D.DISCIPLINE.filter((x) => !discElenco.includes(x));
    const bgElenco = D.BACKGROUND;
    const vantaggi = sezione('vantaggi', 'Vantaggi', `<div class="vsb-colonne">
        <div><h4>Discipline</h4>${discElenco.map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(k)}${discClan(d).includes(k) ? ' <small class="muto">clan</small>' : ''}</span>${pallini('disc', k)}${!discClan(d).includes(k) && !val(d, 'disc', k) ? `<button class="btn-x" data-azione="vsb-togli-disc" data-id="${id}" data-k="${esc(k)}" title="Togli">×</button>` : ''}</div>`).join('') || '<p class="muto">Scegli il clan.</p>'}
          <select data-azione-sel="vsb-aggiungi-disc" data-vsb-disc data-id="${id}"><option value="">+ altra Disciplina…</option>${opz(altreDisc.map((k) => [k, k]), '')}</select></div>
        <div><h4>Background</h4>${bgElenco.map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(k)}</span>${pallini('bg', k)}</div>`).join('')}</div>
        <div><h4>Virtù</h4>${['v1', 'v2', 'cor'].map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(c.virtuNomi[k])}</span>${pallini('virtu', k)}${dado(`virtu:${k}`, c.virtuNomi[k])}</div>`).join('')}</div>
      </div>`);

    // Sentiero, Volontà, Sangue, Salute
    const piuMeno = (cosa) => (d.passo >= 5 && !d.libero ? `<button class="btn-mini" data-azione="vsb-piu" data-id="${id}" data-cosa="${cosa}" data-d="-1" title="Togli un pallino">−</button><button class="btn-mini" data-azione="vsb-piu" data-id="${id}" data-cosa="${cosa}" data-d="1" title="Aggiungi un pallino (${d.passo === 5 ? 'punti liberi' : 'esperienza'})">+</button>` : '');
    const barra = (v, max = 10) => `<span class="vsb-pallini">${Array.from({ length: max }, (_, i) => `<span class="vsb-p ${i < v ? 'pieno' : ''}"></span>`).join('')}</span>`;
    const peccati = via?.peccati || [];
    const sentiero = sezione('sentiero', `${esc(d.via || d.sentiero || 'Sentiero')} <span class="vsb-val" data-vsbcalc="sentiero">${c.sentiero}</span>`, `
      <div class="vsb-riga">${barra(c.sentiero)}${piuMeno('sentiero')}${dado('sentiero', 'Sentiero')}</div>
      ${peccati.length ? `<table class="vsb-peccati"><thead><tr><th>Punteggio</th><th>Peccato minimo</th></tr></thead><tbody>${peccati.map((x, i) => `<tr class="${10 - i === c.sentiero ? 'attuale' : 10 - i > c.sentiero ? 'oltre' : ''}"><td>${10 - i}</td><td>${esc(x)}</td></tr>`).join('')}</tbody></table>`
        : `<label>Gerarchia dei peccati <small class="muto">(dal manuale${sent ? `, p. ${sent.pag}` : ''})</small><textarea rows="4" data-vsb="peccati" data-id="${id}">${esc(d.peccati || '')}</textarea></label>`}`);
    const risorse = sezione('risorse', 'Volontà, sangue e salute', `<div class="vsb-colonne">
        <div><h4>Volontà <span class="vsb-val">${c.volonta}</span></h4><div class="vsb-riga">${barra(c.volonta)}${piuMeno('volonta')}${dado('volonta', 'Volontà')}</div>
          <label class="in-linea">Punti attuali ${num('volontaAtt', d.volontaAtt === '' ? c.volonta : d.volontaAtt, `min="0" max="${c.volonta}"`)} / ${c.volonta}</label></div>
        <div><h4>Punti Sangue</h4><p class="muto">${c.gen}ª generazione · massimo ${c.sangueMax} · ${c.sanguePerTurno} per turno</p>
          <label class="in-linea">Attuali ${num('sangueAtt', d.sangueAtt, `min="0" max="${c.sangueMax}"`)} / ${c.sangueMax}</label>
          <button class="btn-piccolo" data-azione="vsb-sangue" data-id="${id}" title="1d10 + Dominio + Gregge, fino al massimo">🎲 Sangue iniziale</button></div>
        <div><h4>Salute <span class="vsb-val" data-vsbcalc="salute">${esc(c.statoSalute)}</span></h4>
          ${D.SALUTE.map(([nome, pen], i) => `<div class="vsb-riga vsb-salute"><span class="vsb-nome">${esc(nome)}${pen ? ` <small>${pen}</small>` : ''}</span><button class="vsb-box tipo-${d.salute[i] || 'vuoto'}" data-azione="vsb-salute" data-id="${id}" data-i="${i}" title="Clic: contundente → letale → aggravato → vuoto">${{ C: '/', L: 'X', A: '✱' }[d.salute[i]] || ''}</button></div>`).join('')}
          ${d.oltre ? `<p class="vsb-oltre">${esc(c.statoSalute)} <button class="btn-mini" data-azione="vsb-oltre" data-id="${id}">annulla</button></p>` : ''}
          <p class="muto">Penalità ai dadi: ${c.penalita} · Assorbimento ${c.assorbimento}</p></div>
      </div>`);

    // Tiro
    const tiro = `<section class="pannello vsb-tiro" data-blocco="tiro"><div class="pannello-testa"><h3>Tiro</h3></div>
      <div class="vsb-tiro-riga">
        <label>Attributo<select data-vsb-tiro="attr" data-id="${id}">${opz(ATTR.map((a) => [a.sigla, `${a.nome} (${val(d, 'attr', a.sigla)})`]), t.attr)}</select></label>
        <label>Abilità<select data-vsb-tiro="abil" data-id="${id}"><option value="">— nessuna —</option>${opz(ABIL.map((a) => [a.nome, `${a.nome} (${val(d, 'abil', a.nome)})`]), t.abil)}</select></label>
        <label>Difficoltà<select data-vsb-tiro="diff" data-id="${id}">${opz(D.DIFFICOLTA.map(([v, nome]) => [v, `${v} · ${nome}`]), t.diff)}</select></label>
        <label>Dadi ±<input type="number" data-vsb-tiro="mod" data-id="${id}" value="${esc(t.mod || 0)}" style="width:4em"></label>
        <label class="in-linea"><input type="checkbox" data-vsb-tiro="spec" data-id="${id}" ${t.spec ? 'checked' : ''}> specializzazione (10 = 2 successi)</label>
        <label class="in-linea"><input type="checkbox" data-vsb-tiro="vol" data-id="${id}" ${t.vol ? 'checked' : ''}> spendi 1 Volontà (+1 successo)</label>
        <button class="primario" data-azione="vsb-tira" data-id="${id}" data-tiro="riserva">🎲 Tira</button>
      </div>
      <p class="muto">Riserva: ${Math.max(0, val(d, 'attr', t.attr) + (t.abil ? val(d, 'abil', t.abil) : 0) + n(t.mod) + c.penalita)} dadi${c.penalita ? ` (ferite ${c.penalita})` : ''}. Ogni dado pari o sopra la difficoltà è un successo, ogni 1 ne toglie uno; senza successi e con almeno un 1 è un fallimento critico.</p>
    </section>`;

    // Esperienza, Pregi e Difetti, note
    const riga = (lista, x) => `<div class="vsb-riga"><input data-vsb="${lista}#${x.id}|nome" data-id="${id}" value="${esc(x.nome)}" placeholder="nome"><input type="number" data-tipo="numero" data-vsb="${lista}#${x.id}|punti" data-id="${id}" data-ridisegna-vsb value="${esc(x.punti)}" style="width:4em"><button class="btn-x" data-azione="vsb-rimuovi" data-id="${id}" data-lista="${lista}" data-elem="${x.id}" title="Rimuovi">×</button></div>`;
    const altro = sezione('altro', 'Esperienza, Pregi e Difetti', `<div class="vsb-colonne">
        <div><h4>Esperienza</h4><label class="in-linea">PE guadagnati ${num('pxTotali', d.pxTotali, 'min="0" data-ridisegna-vsb')}</label>
          <p>Spesi <b data-vsbcalc="pxSpesi">${c.pxSpesi}</b> · restano <b class="${c.pxResto < 0 ? 'vsb-troppo' : ''}">${c.pxResto}</b></p>
          <p class="muto">${d.passo >= 6 ? 'Clicca i pallini per comprarli con i PE: ' : 'Dopo la creazione i pallini si comprano con i PE: '}Attributo ×${D.COSTI_PX.attr}, Abilità ×${D.COSTI_PX.abil} (nuova ${D.COSTI_PX.nuovaAbil}), Disciplina di clan ×${D.COSTI_PX.discClan}, altra ×${D.COSTI_PX.disc} (nuova ${D.COSTI_PX.nuovaDisc}), Virtù ×${D.COSTI_PX.virtu}, Volontà ×${D.COSTI_PX.volonta}, Sentiero ×${D.COSTI_PX.sentiero} il punteggio attuale.</p>
          ${d.passo >= 6 ? `<button class="btn-piccolo" data-azione="vsb-passo" data-id="${id}" data-passo="5" title="Riapre la creazione guidata (i PE spesi restano)">↺ Riapri la creazione</button>` : ''}</div>
        <div><h4>Pregi <small class="muto">costano punti liberi</small></h4>${d.pregi.map((x) => riga('pregi', x)).join('')}<button class="btn-piccolo" data-azione="vsb-aggiungi" data-id="${id}" data-lista="pregi">+ Pregio</button></div>
        <div><h4>Difetti <small class="muto">fino a ${D.CREAZIONE.maxDifetti} punti liberi</small></h4>${d.difetti.map((x) => riga('difetti', x)).join('')}<button class="btn-piccolo" data-azione="vsb-aggiungi" data-id="${id}" data-lista="difetti">+ Difetto</button></div>
      </div>
      <label>Alienazioni<textarea rows="2" data-vsb="alienazioni" data-id="${id}">${esc(d.alienazioni)}</textarea></label>`);

    return `<div class="vsb-scheda" data-vsb-scheda="${id}">${guida}${tiro}${concetto}${attributi}${abilita}${vantaggi}${sentiero}${risorse}${altro}</div>`;
  }

  // ---- Azioni ----
  function trova(radice, percorso) {
    const parti = percorso.split('|');
    let o = radice;
    for (let i = 0; i < parti.length - 1; i++) {
      const [k, idx] = parti[i].split('#');
      o = idx ? (o[k] || []).find((x) => x.id === idx) : (o[k] = o[k] ?? {});
      if (!o) return null;
    }
    return [o, parti[parti.length - 1]];
  }
  const valoreDa = (el) => (el.type === 'checkbox' ? el.checked : el.dataset.tipo === 'numero' ? (el.value === '' ? '' : Number(el.value)) : el.value);
  const fatto = (p) => { p.modificato = Date.now(); ctx.salva(); ctx.render(); };
  const azioni = {
    'vsb-pallino'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const v = n(el.dataset.v);
      const prima = val(d, el.dataset.sez, el.dataset.k);
      const errore = imposta(p, el.dataset.sez, el.dataset.k, v === prima ? v - 1 : v);
      if (errore) { ctx.toast(esc(errore), 'errore'); return; }
      fatto(p);
    },
    'vsb-piu'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const c = calcola(p);
      const cosa = el.dataset.cosa;
      const errore = imposta(p, cosa, '', c[cosa] + n(el.dataset.d));
      if (errore) { ctx.toast(esc(errore), 'errore'); return; }
      fatto(p);
    },
    'vsb-passo'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      dati(p).passo = Math.max(1, Math.min(6, n(el.dataset.passo)));
      fatto(p);
    },
    'vsb-fine'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const avvisi = avvisiCreazione(p);
      d.passo = 6;
      d.libero = false;
      fatto(p);
      ctx.toast(avvisi.length ? `🩸 <b>${esc(p.nome)}</b> è pronto, ma restano da sistemare: ${esc(avvisi.join('; '))}` : `🩸 <b>${esc(p.nome)}</b> è pronto per giocare`);
    },
    'vsb-tira'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const k = el.dataset.tiro;
      if (k.startsWith('attr:')) { tiroDi(p.id).attr = k.slice(5); ctx.render(); return; }
      if (tira(p, k === 'riserva' ? 'riserva' : k)) ctx.render();
    },
    'vsb-salute'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const i = n(el.dataset.i);
      d.salute[i] = { '': 'C', C: 'L', L: 'A', A: '' }[d.salute[i] || ''];
      ordinaSalute(d);
      fatto(p);
    },
    'vsb-oltre'(el) { const p = ctx.personaggio(el.dataset.id); if (!p) return; dati(p).oltre = ''; fatto(p); },
    'vsb-sangue'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      const c = calcola(p);
      const extra = val(d, 'bg', 'Dominio') + val(d, 'bg', 'Gregge');
      const r = ctx.eseguiTiro(`1d10${extra ? '+' + extra : ''}`, `${p.nome} · Punti Sangue iniziali`);
      if (!r) return;
      d.sangueAtt = Math.min(c.sangueMax, r.totale);
      fatto(p);
    },
    'vsb-aggiungi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      dati(p)[el.dataset.lista].push({ id: uid(), nome: '', punti: 1 });
      fatto(p);
    },
    'vsb-rimuovi'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const arr = dati(p)[el.dataset.lista];
      const i = arr.findIndex((x) => x.id === el.dataset.elem);
      if (i >= 0) arr.splice(i, 1);
      fatto(p);
    },
    'vsb-togli-disc'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      d.discExtra = d.discExtra.filter((x) => x !== el.dataset.k);
      fatto(p);
    },
  };

  function applica(el) {
    const p = ctx.personaggio(el.dataset.id);
    if (!p) return;
    const d = dati(p);
    const perc = el.dataset.vsb;
    if (perc.startsWith('prioAttr|') || perc.startsWith('prioAbil|')) {
      // Scambia le priorità: la categoria scelta prende il posto, quella che c'era va dove era l'altra
      const [lista, i] = perc.split('|');
      const arr = d[lista];
      const j = arr.indexOf(el.value);
      if (j >= 0) [arr[j], arr[n(i)]] = [arr[n(i)], arr[j]];
    } else {
      const t = trova(d, perc);
      if (!t) return;
      t[0][t[1]] = valoreDa(el);
    }
    p.campi = p.campi || {};
    if (perc === 'clan') { p.campi.Clan = d.clan; if (aspettoZero(d)) { delete d.crea.attr.ASP; delete d.liberi.attr.ASP; delete d.px.attr.ASP; } }
    if (perc === 'sentiero') { d.via = Object.keys(sentieroDi(d)?.vie || {})[0] || ''; p.campi.Sentiero = d.via; }
    if (perc === 'via') p.campi.Sentiero = d.via;
    if (perc === 'natura') p.campi.Natura = d.natura;
    if (perc === 'carattere') p.campi.Carattere = d.carattere;
    if (perc === 'concetto') p.campi.Concetto = d.concetto;
    if (perc === 'sire') p.campi.Sire = d.sire;
    p.campi.Generazione = `${generazione(d)}ª`;
    p.modificato = Date.now();
    ctx.salva();
  }

  return {
    CAMPI_CALCOLATI,
    vistaScheda,
    azioni,
    dati,
    calcola: (p) => calcola(p),
    imposta: (p, sez, k, v) => imposta(p, sez, k, v),
    avvisiCreazione,
    tira: (p, k) => tira(p, k),
    sceltaTiro: (id) => tiroDi(id),
    esitoTiro,
    danno: (p, q, modo, tipo) => applicaDanno(p, q, modo, tipo),
    identita(p) {
      const d = dati(p);
      return [d.clan, d.clan || somma(d.crea.bg) ? `${generazione(d)}ª generazione` : '', d.via].filter(Boolean).join(' · ');
    },
    infoCombattimento(p) {
      const c = calcola(p);
      return { modIniz: c.iniz, inizBase: c.inizBase, pfMax: 7, pfAtt: 7 - c.danni, salute: c.statoSalute, penalita: c.penalita, oltre: dati(p).oltre,
        stato: dati(p).oltre ? c.statoSalute : c.inabilitato ? 'Inabilitato' : '', volonta: c.volonta, volontaAtt: c.volontaAtt, sangueMax: c.sangueMax, sangueAtt: c.sangueAtt,
        sanguePerTurno: c.sanguePerTurno, assorbimento: c.assorbimento };
    },
    migraRegolamento(r) { r.risorse = []; r.modalita = 'pool'; },
    input(el) {
      if (el.dataset.vsbTiro) {
        const t = tiroDi(el.dataset.id);
        t[el.dataset.vsbTiro] = el.type === 'checkbox' ? el.checked : el.dataset.vsbTiro === 'abil' || el.dataset.vsbTiro === 'attr' ? el.value : n(el.value);
        return true;
      }
      if (el.dataset.vsbDisc !== undefined) return true;
      if (el.dataset.vsb) { applica(el); return true; }
      return false;
    },
    change(el) {
      if (el.dataset.vsbTiro) { if (el.tagName === 'SELECT' || el.type === 'checkbox') ctx.render(); return true; }
      if (el.dataset.vsbDisc !== undefined) {
        const p = ctx.personaggio(el.dataset.id);
        if (p && el.value) { const d = dati(p); if (!d.discExtra.includes(el.value)) d.discExtra.push(el.value); fatto(p); }
        return true;
      }
      if (el.dataset.vsb) { if (el.dataset.ridisegnaVsb !== undefined || el.tagName === 'SELECT') ctx.render(); return true; }
      return false;
    },
  };
};
