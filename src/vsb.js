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
  // Scultura Corporea serve solo a chi ha Vicissitudine: è una Capacità in più, che gli altri non vedono
  const SCULTURA = 'Scultura Corporea';
  const ABIL = [...CAT_ABIL.flatMap((cat) => D.ABILITA[cat].map((nome) => ({ nome, cat }))), { nome: SCULTURA, cat: 'Capacità' }];
  const abilDi = (d) => ABIL.filter((a) => a.nome !== SCULTURA || val(d, 'disc', 'Vicissitudine') > 0 || val(d, 'abil', SCULTURA) > 0);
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
    // Sottoposti: tipo (vampiro, ghoul, animale, ritornante), domitor (id del vampiro), Vincolo di Sangue (sorsi)
    razza: 'vampiro', domitor: '', genDomitor: '', vincolo: 0, famiglia: '', sangueAnimale: 10,
    // In gioco (src/vsb-gioco.js): Attributi Fisici alzati con il sangue, sangue speso nel turno, vita imitata, Bestia e
    // successi per resisterle; Vie, rituali e Combinate imparate; pallini persi con la Degenerazione; attacchi dei PNG pronti
    fisici: {}, spesoTurno: 0, imitaVita: false, bestia: '', resiste: {},
    vie: {}, viaPrima: {}, ramo: {}, rituali: [], combinate: [], persi: {}, attacchi: [], livSalute: [],
    // Combattimento (src/vsb-lotta.js): armi del manuale o scritte a mano, classe dell'armatura, scudo, Discipline fisiche pagate per il turno, difese già fatte
    armi: [], armatura: 0, scudo: '', attive: {}, difese: 0,
  });
  function dati(p) {
    if (!p.vsb) p.vsb = predefiniti();
    const d = p.vsb;
    const base = predefiniti();
    for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
    for (const s of ['crea', 'liberi', 'px']) for (const k of Object.keys(base[s])) if (d[s][k] === undefined) d[s][k] = base[s][k];
    if (d.via === 'Via Caeli') d.via = 'Via di Cristo'; // nome delle versioni precedenti
    for (const r of d.rituali) if (r.nome === 'Conoscenza dell’Abisso') r.nome = 'Sussurri al Buio'; // idem
    const L = livelli(d).length;
    if (!Array.isArray(d.salute) || d.salute.length !== L) d.salute = [...(d.salute || []).filter(Boolean), ...Array(L).fill('')].slice(0, L);
    return d;
  }

  const S = D.SOTTOPOSTI;
  // Pregi e Difetti del manuale; ha(d, nome) dice se il personaggio ne ha uno
  const PD = Object.fromEntries(D.PREGI_DIFETTI.map((x) => [x.nome, x]));
  const ha = (d, nome) => (d.pregi || []).some((x) => x.nome === nome) || (d.difetti || []).some((x) => x.nome === nome);
  // Livelli di salute: Robusto aggiunge un Contuso
  // Gli animali hanno livelli propri: livSalute è l'elenco delle penalità, l'ultimo è sempre Inabilitato
  const NOMI_LIVELLI = { 0: 'Contuso', 1: 'Graffiato', 2: 'Ferito', 3: 'Straziato', 5: 'Menomato' };
  const livelli = (d) => (d.livSalute?.length ? [...d.livSalute.map((x) => [NOMI_LIVELLI[Math.abs(n(x))] || 'Ferito', n(x)]), ['Inabilitato', null]]
    : ha(d, 'Robusto') ? [['Contuso', 0], ...D.SALUTE] : D.SALUTE);
  const SOCIALI = new Set(D.ATTRIBUTI.Sociali.map(([s]) => s));
  // Mortali e animali comuni (PNG): come i ghoul non sono vampiri, ma senza vitae né Discipline
  const VIVI = [['mortale', 'Mortale'], ['bestia', 'Animale']];
  const eMortale = (d) => d.razza === 'mortale' || d.razza === 'bestia';
  const eAnimale = (d) => d.razza === 'animale' || d.razza === 'bestia';
  const eGhoul = (d) => d.razza === 'ghoul' || d.razza === 'animale' || d.razza === 'ritornante' || eMortale(d);
  const nomeTipo = (d) => ([...S.TIPI, ...VIVI].find(([k]) => k === d.razza) || S.TIPI[3])[1];
  const domitorDi = (d) => { const q = d.domitor && ctx.personaggio(d.domitor); return q && q.vsb && q.vsb !== d ? q : null; };
  const genDomitor = (d) => { const q = domitorDi(d); return q ? generazione(dati(q)) : n(d.genDomitor) || 12; };
  const famigliaDi = (d) => (d.razza === 'ritornante' ? S.RITORNANTI[d.famiglia] || null : null);
  const crz = (d) => (eGhoul(d) ? S.CREAZIONE : D.CREAZIONE);
  const clanDomitor = (d) => { const q = domitorDi(d); return q ? D.CLAN[dati(q).clan] || null : null; };
  // Discipline che un ghoul può imparare: Potenza, Robustezza e Velocità; più quelle che il domitor conosce (non gli animali) e quelle della famiglia; null = nessun limite
  function discPermesse(d) {
    if (!eGhoul(d)) return null;
    if (eMortale(d)) return [];
    const q = domitorDi(d);
    if (d.razza !== 'animale' && !q) return null;
    const dq = q ? dati(q) : null;
    const delDomitor = d.razza === 'animale' || !dq ? [] : D.DISCIPLINE.filter((k) => val(dq, 'disc', k) > 0);
    return [...new Set([...S.discSempre, ...(famigliaDi(d)?.disc || []), ...delDomitor])];
  }
  const sangueGhoul = (d) => (eAnimale(d) ? n(d.sangueAnimale) || S.sangue : famigliaDi(d)?.sangue || S.sangue);
  const clanDi = (d) => (eGhoul(d) ? null : D.CLAN[d.clan] || null);
  const sentieroDi = (d) => D.SENTIERI[d.sentiero] || null;
  const viaDi = (d) => sentieroDi(d)?.vie[d.via] || null;
  // Le due Virtù del Sentiero (la terza è sempre il Coraggio)
  const nomiVirtu = (d) => { const v = viaDi(d)?.virtu || ['Coscienza', 'Autocontrollo']; return { v1: v[0], v2: v[1], cor: 'Coraggio' }; };
  const aspettoZero = (d) => !!clanDi(d)?.aspettoZero || ha(d, 'Mostruoso');
  // Base: 1 negli Attributi (Aspetto 0 per i Nosferatu, niente Sociali per gli animali) e nelle Virtù; i ghoul hanno Potenza 1 dal primo sorso
  const baseDi = (d, sez, k) => (sez === 'attr' ? ((k === 'ASP' && aspettoZero(d)) || (eAnimale(d) && SOCIALI.has(k)) ? 0 : 1)
    : sez === 'virtu' ? 1 : sez === 'disc' && k === 'Potenza' && (d.razza === 'ghoul' || d.razza === 'animale') ? 1 : 0);
  const strati = (d, sez, k) => n(d.crea[sez][k]) + n(d.liberi[sez][k]) + n(d.px[sez][k]);
  // Aspetto resta 0 per Nosferatu e Mostruoso, anche se prima c'erano pallini
  // I pallini di Virtù persi con la Degenerazione si tolgono (mai sotto 1)
  const val = (d, sez, k) => (sez === 'attr' && k === 'ASP' && aspettoZero(d) ? 0 : sez === 'virtu' && n(d.persi?.[k]) ? Math.max(1, 1 + strati(d, sez, k) - n(d.persi[k])) : baseDi(d, sez, k) + strati(d, sez, k));
  // Attributo in gioco: con i pallini Fisici comprati con il sangue per la scena
  const valOra = (d, k) => val(d, 'attr', k) + n(d.fisici?.[k]);
  // Dadi in più di Potenza (Forza), Velocità (Destrezza) e Robustezza (Costituzione), meno la penalità dell'armatura alla Destrezza
  const piuDisc = (d, k) => (k === 'FOR' ? val(d, 'disc', 'Potenza') : k === 'COS' ? val(d, 'disc', 'Robustezza') : k === 'DES' ? val(d, 'disc', 'Velocità') - n(window.VSB_ARMI?.ARMATURE[n(d.armatura)]?.[2]) : 0);
  // Valore prima dell'esperienza (le Caratteristiche derivate dalle Virtù non crescono con i PE)
  const valSenzaPx = (d, sez, k) => baseDi(d, sez, k) + n(d.crea[sez][k]) + n(d.liberi[sez][k]);
  // Generazione: 12ª meno i pallini del Background Generazione (fino alla 7ª), 13ª con il Difetto; più bassa (6ª-4ª)
  // solo se la stabilisce il Narratore (es. diablerie): d.genNarratore
  const generazione = (d) => (n(d.genNarratore) >= 3 && n(d.genNarratore) <= 13 ? n(d.genNarratore) : ha(d, 'Tredicesima Generazione') ? 13 : 12 - Math.min(5, val(d, 'bg', 'Generazione')));
  // Scelta della generazione dalla scheda: da 12ª a 7ª si mettono i pallini del Background; ritorna un errore o ''
  function scegliGenerazione(p, g) {
    const d = dati(p);
    g = n(g);
    if (g >= 4 && g <= 6) { d.genNarratore = g; return ''; }
    if (g === 13) {
      d.genNarratore = '';
      return ha(d, 'Tredicesima Generazione') ? '' : 'Per la 13ª generazione prendi il Difetto «Tredicesima Generazione» (sezione Esperienza, Pregi e Difetti)';
    }
    if (g < 7 || g > 12) return 'Generazione non valida';
    if (ha(d, 'Tredicesima Generazione')) return 'Togli prima il Difetto «Tredicesima Generazione»';
    const prima = d.genNarratore;
    d.genNarratore = '';
    const errore = imposta(p, 'bg', 'Generazione', 12 - g);
    if (errore) d.genNarratore = prima;
    return errore;
  }
  const datiGen = (d) => D.GENERAZIONI[generazione(d)] || D.GENERAZIONI[12];
  const discClan = (d) => (eGhoul(d) ? famigliaDi(d)?.disc || [] : clanDi(d)?.disc || []);
  const somma = (o) => Object.values(o || {}).reduce((a, x) => a + n(x), 0);

  // Costo in PE di un pallino che porta il valore da v a v+1
  function costoPx(d, sez, k, v) {
    const C = D.COSTI_PX;
    if (sez === 'attr') return v * C.attr;
    if (sez === 'abil') return v === 0 ? C.nuovaAbil : v * C.abil;
    if (sez === 'disc' && eGhoul(d)) return v === 0 ? S.px.nuovaDisc : v * ((clanDomitor(d)?.disc || []).includes(k) ? S.px.discDomitor : S.px.disc);
    if (sez === 'disc') return v === 0 ? C.nuovaDisc : v * (discClan(d).includes(k) ? C.discClan : C.disc);
    if (sez === 'virtu') return v * C.virtu;
    if (sez === 'volonta') return v * C.volonta;
    if (sez === 'sentiero') return v * C.sentiero;
    return 0; // i Background crescono con la storia, non con i PE
  }

  function calcola(p) {
    const d = dati(p);
    const ghoul = eGhoul(d);
    const gen = ghoul ? null : generazione(d);
    const [maxTratto, sangueMax, sanguePerTurno] = ghoul ? [5, sangueGhoul(d), eMortale(d) ? 0 : 1] : datiGen(d);
    const maxDisc = ghoul && d.razza !== 'ritornante' ? S.maxDisc(genDomitor(d)) : maxTratto;
    const virtuNomi = nomiVirtu(d);
    const sentieroBase = valSenzaPx(d, 'virtu', 'v1') + valSenzaPx(d, 'virtu', 'v2');
    const sentiero = Math.max(0, Math.min(10, sentieroBase + n(d.liberi.sentiero) + n(d.px.sentiero) - n(d.persi.sentiero)));
    const volontaBase = valSenzaPx(d, 'virtu', 'cor');
    const volonta = Math.max(0, Math.min(10, volontaBase + n(d.liberi.volonta) + n(d.px.volonta) - n(d.persi.volonta)));
    // Creazione: pallini spesi per categoria e budget secondo la priorità
    const crea = {
      attr: CAT_ATTR.map((cat) => ({ cat, spesi: ATTR.filter((a) => a.cat === cat).reduce((s, a) => s + n(d.crea.attr[a.sigla]), 0), budget: crz(d).attributi[d.prioAttr.indexOf(cat)] ?? 0, prio: PRIORITA[d.prioAttr.indexOf(cat)] })),
      abil: CAT_ABIL.map((cat) => ({ cat, spesi: ABIL.filter((a) => a.cat === cat).reduce((s, a) => s + n(d.crea.abil[a.nome]), 0), budget: crz(d).abilita[d.prioAbil.indexOf(cat)] ?? 0, prio: PRIORITA[d.prioAbil.indexOf(cat)] })),
      disc: { spesi: somma(d.crea.disc), budget: crz(d).discipline },
      bg: { spesi: somma(d.crea.bg), budget: crz(d).background },
      virtu: { spesi: somma(d.crea.virtu), budget: crz(d).virtu },
    };
    // Punti liberi: 15, più i Difetti (fino a 7), meno i Pregi
    const L = D.COSTI_LIBERI;
    const liberiSpesi = somma(d.liberi.attr) * L.attr + somma(d.liberi.abil) * L.abil + somma(d.liberi.disc) * L.disc + somma(d.liberi.bg) * L.bg
      + somma(d.liberi.virtu) * L.virtu + n(d.liberi.sentiero) * L.sentiero + n(d.liberi.volonta) * L.volonta;
    const difetti = Math.min(crz(d).maxDifetti, d.difetti.reduce((a, x) => a + n(x.punti), 0));
    const pregi = d.pregi.reduce((a, x) => a + n(x.punti), 0);
    const liberiBudget = crz(d).liberi + difetti - pregi;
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
    if (gioco) pxSpesi += gioco.peSpesi(d); // Vie secondarie, rituali e Discipline Combinate
    // Salute: livelli segnati (C contundente, L letale, A aggravato) e penalità del peggiore
    const LIV = livelli(d);
    const danni = d.salute.filter(Boolean).length;
    const livello = danni ? LIV[danni - 1] : null;
    const inabilitato = danni >= LIV.length;
    // Aura Debole o Potente: modificatore secondo il Sentiero
    const conAura = [...d.pregi, ...d.difetti].map((x) => PD[x.nome]).find((x) => x?.aura);
    // In frenesia e in Rötschreck le penalità delle ferite non contano
    const penalita = inabilitato || d.bestia ? 0 : livello ? livello[1] : 0;
    const statoSalute = d.oltre === 'morte' ? 'Morte Ultima' : d.oltre === 'torpore' ? 'Torpore' : livello ? livello[0] : 'Illeso';
    const inizBase = valOra(d, 'DES') + val(d, 'attr', 'PRO') + val(d, 'disc', 'Velocità');
    return {
      livelli: LIV, aura: conAura ? { nome: conAura.nome, mod: conAura.aura(sentiero) } : null,
      gen, maxTratto, maxDisc, ghoul, sangueMax, sanguePerTurno, virtuNomi, sentiero, volonta, crea, liberiSpesi, liberiBudget, pregi, difetti,
      pxSpesi, pxTot: n(d.pxTotali), pxResto: n(d.pxTotali) - pxSpesi, danni, penalita, inabilitato, statoSalute,
      inizBase, iniz: inizBase + penalita, assorbimento: valOra(d, 'COS') + val(d, 'disc', 'Robustezza'),
      volontaAtt: d.volontaAtt === '' ? volonta : Math.min(volonta, n(d.volontaAtt)),
      sangueAtt: d.sangueAtt === '' ? '' : Math.min(sangueMax, n(d.sangueAtt)),
    };
  }

  // Avvisi della creazione guidata: cosa manca o cosa sfora
  function avvisiCreazione(p) {
    const d = dati(p);
    const c = calcola(p);
    const out = [];
    if (!eGhoul(d) && !d.clan) out.push('Scegli il clan');
    if (eGhoul(d) && !eMortale(d) && !domitorDi(d) && !n(d.genDomitor)) out.push('Scegli il domitor (o scrivi la sua generazione)');
    if (d.razza === 'ritornante' && !famigliaDi(d)) out.push('Scegli la famiglia del ritornante');
    if (!d.via) out.push('Scegli il Sentiero e la Via');
    if (!d.natura || !d.carattere) out.push('Scegli Natura e Carattere');
    for (const x of c.crea.attr) if (x.spesi !== x.budget) out.push(`Attributi ${x.cat}: ${x.spesi} pallini su ${x.budget}`);
    for (const x of c.crea.abil) if (x.spesi !== x.budget) out.push(`Abilità (${x.cat}): ${x.spesi} pallini su ${x.budget}`);
    for (const k of ['disc', 'bg', 'virtu']) if (c.crea[k].spesi !== c.crea[k].budget) out.push(`${{ disc: 'Discipline', bg: 'Background', virtu: 'Virtù' }[k]}: ${c.crea[k].spesi} pallini su ${c.crea[k].budget}`);
    if (c.liberiSpesi !== c.liberiBudget) out.push(`Punti liberi: ${c.liberiSpesi} spesi su ${c.liberiBudget}`);
    return [...out, ...avvisiPD(p)];
  }
  // Controlli dei Pregi e Difetti presi dal manuale: lista giusta, punti, clan, esclusioni
  function avvisiPD(p) {
    const d = dati(p);
    const c = calcola(p);
    const out = [];
    for (const lista of ['pregi', 'difetti']) for (const x of d[lista]) {
      const m = PD[x.nome];
      if (!m) continue;
      const pregio = m.tipo === 'A' ? m.pregioSe(c.sentiero) : m.tipo === 'P';
      if (pregio !== (lista === 'pregi')) out.push(`${m.nome} ${m.tipo === 'A' ? `con Sentiero ${c.sentiero} ` : ''}è un ${pregio ? 'Pregio' : 'Difetto'}`);
      if (!m.punti.includes(n(x.punti))) out.push(`${m.nome} vale ${m.punti.join(' o ')} punt${m.punti.length === 1 && m.punti[0] === 1 ? 'o' : 'i'}`);
      if (x.nome === 'Sporco' && (n(x.punti) === 1) !== (d.clan || '').startsWith('Nosferatu')) out.push((d.clan || '').startsWith('Nosferatu') ? 'Sporco dà solo 1 punto ai Nosferatu' : 'Sporco vale 2 o 3 punti (1 solo per i Nosferatu)');
      if (m.soloClan && !m.soloClan.some((k) => (d.clan || '').startsWith(k))) out.push(`${m.nome} è solo per ${m.soloClan.join(' e ')}`);
      if (m.vietato && m.vietato.some((k) => (d.clan || '').startsWith(k))) out.push(`${m.nome} non è permesso ai ${m.vietato.join(', ')}`);
      for (const k of m.esclude || []) if (ha(d, k)) out.push(`${m.nome} comprende già ${k}: togli ${k}`);
    }
    if (ha(d, 'Invincolabile') && n(d.vincolo)) out.push('Invincolabile: non può avere un Vincolo di Sangue');
    if (ha(d, 'Aura Debole') && ha(d, 'Aura Potente')) out.push('Aura Debole e Aura Potente si escludono');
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
  // Nome leggibile di un tratto (per il registro dell'esperienza)
  const nomeTratto = (d, sez, k) => (sez === 'attr' ? ATTR.find((a) => a.sigla === k)?.nome || k : sez === 'virtu' ? nomiVirtu(d)[k] || k
    : sez === 'volonta' ? 'Forza di Volontà' : sez === 'sentiero' ? (d.sentiero || 'Sentiero') : k);
  const NOMI_SEZ = { attr: 'Attributo', abil: 'Abilità', disc: 'Disciplina', bg: 'Background', virtu: 'Virtù', volonta: '', sentiero: '' };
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
    const maxDiscQui = sez === 'disc' && c.ghoul && !discClan(d).includes(k) ? c.maxDisc : c.maxTratto;
    let max = sez === 'volonta' || sez === 'sentiero' ? 10 : sez === 'bg' || sez === 'virtu' ? 5 : sez === 'disc' ? maxDiscQui : c.maxTratto;
    if (sez === 'disc' && !c.ghoul && ha(d, 'Sangue Debole') && nuovo > 4 && max > 4) return 'Con Sangue Debole le Discipline arrivano al massimo a 4';
    if (sez === 'attr' && (k === 'FOR' || k === 'COS') && ha(d, 'Bambino') && nuovo > 2) return 'Bambino: Forza e Costituzione al massimo 2';
    if (nuovo > max) return `Massimo ${max}${sez === 'disc' && c.ghoul && maxDiscQui !== c.maxTratto ? ` per un ghoul con il domitor di ${genDomitor(d)}ª generazione` : !c.ghoul && (sez === 'attr' || sez === 'abil' || sez === 'disc') ? ` alla ${c.gen}ª generazione` : ''}`;
    const permesse = sez === 'disc' && delta > 0 ? discPermesse(d) : null;
    if (permesse && !permesse.includes(k)) return eMortale(d) ? 'I mortali e gli animali comuni non hanno Discipline' : d.razza === 'animale' ? 'Un animale ghoul impara solo Potenza, Robustezza e Velocità' : `Questo ghoul può imparare solo ${permesse.join(', ')} (le Discipline del domitor e quelle fisiche)`;
    if (sez === 'attr' && eAnimale(d) && SOCIALI.has(k) && nuovo > 0) return 'Gli animali non hanno Attributi Sociali';
    if (sez === 'attr' && k === 'ASP' && aspettoZero(d) && nuovo > 0) return 'I Nosferatu hanno Aspetto 0';
    if (st === 'crea' && !d.libero) {
      if (sez === 'abil' && n(d.crea.abil[k]) + delta > crz(d).maxAbilita) return `Alla creazione al massimo ${crz(d).maxAbilita} pallini in un’Abilità`;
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
      // Registro dell'esperienza: ogni acquisto (o restituzione) di pallini con i PE, con data e costo
      if (st === 'px') {
        if (!Array.isArray(d.registroPx)) d.registroPx = [];
        d.registroPx.push({ data: new Date().toLocaleDateString('it-IT'), sez, k, nome: nomeTratto(d, sez, k), da: prima, a: nuovo, costo: c2.pxSpesi - c.pxSpesi });
      }
    }
    return '';
  }

  // ---- Salute ----
  const GRAV = { C: 1, L: 2, A: 3 };
  const ordinaSalute = (d) => { const L = d.salute.length; d.salute = d.salute.filter(Boolean).sort((a, b) => GRAV[b] - GRAV[a]).concat(Array(L).fill('')).slice(0, L); };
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
  const vistaClan = {}; // per personaggio: clan mostrato nella descrizione
  const sceltaTiro = {}; // per personaggio: attributo, abilità, difficoltà, specializzazione, Volontà, dadi in più
  const tiroDi = (id) => (sceltaTiro[id] = sceltaTiro[id] || { attr: 'DES', abil: '', diff: 6, spec: false, vol: false, ferite: false, mod: 0 });
  function tira(p, chiave) {
    const d = dati(p);
    const c = calcola(p);
    const t = tiroDi(p.id);
    const [tipo, arg] = String(chiave).split(':');
    if (tipo === 'iniz') return ctx.eseguiTiro(`1d10${c.iniz >= 0 ? '+' : ''}${c.iniz}`, `${p.nome} · Iniziativa`);
    // Attacco di un PNG pronto: i dadi sono quelli del danno, a difficoltà 6
    if (tipo === 'attacco') {
      const a = d.attacchi[n(arg)];
      if (!a || c.inabilitato || d.oltre) { if (a) ctx.toast(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`, 'errore'); return null; }
      return ctx.eseguiTiro(`${Math.max(1, n(a.dadi))}d10s6`, `${p.nome} · Danni: ${a.nome}${a.tipo ? ` (${a.tipo})` : ''} · diff. 6`);
    }
    if (tipo === 'abil') t.abil = arg;
    if (tipo === 'attr') t.attr = arg;
    let dadi; let etichetta; let diff = Math.max(2, Math.min(10, n(t.diff) || 6));
    if (tipo === 'virtu' || tipo === 'volonta' || tipo === 'sentiero') {
      dadi = tipo === 'virtu' ? val(d, 'virtu', arg) : tipo === 'volonta' ? c.volonta : c.sentiero;
      etichetta = tipo === 'virtu' ? c.virtuNomi[arg] : tipo === 'volonta' ? 'Volontà' : 'Sentiero';
      // Autocontrollo e Istinto non tirano più dadi dei Punti Sangue che il vampiro ha in corpo (p. 340)
      if (tipo === 'virtu' && !c.ghoul && ['Autocontrollo', 'Istinto'].includes(etichetta) && c.sangueAtt !== '' && c.sangueAtt < dadi) {
        dadi = c.sangueAtt;
        etichetta += ` (limitata dai ${c.sangueAtt} Punti Sangue)`;
      }
    } else {
      if (c.inabilitato || d.oltre) { ctx.toast(`<b>${esc(p.nome)}</b> è ${esc(c.statoSalute)}: non può agire`, 'errore'); return null; }
      const piu = piuDisc(d, t.attr);
      const va = valOra(d, t.attr) + piu;
      const vb = t.abil ? val(d, 'abil', t.abil) : 0;
      // Senza pallini: le Capacità si tirano a difficoltà +1, le Conoscenze non si tirano
      if (t.abil && !vb && catAbil(t.abil) === 'Conoscenze') { ctx.toast(`Senza pallini in <b>${esc(t.abil)}</b> (Conoscenza) non si può tirare`, 'errore'); return null; }
      if (t.abil && !vb && catAbil(t.abil) === 'Capacità') diff = Math.min(10, diff + 1);
      // 1 Punto Volontà fa ignorare le penalità delle ferite per un turno (p. 339); si spende 1 sola Volontà per turno
      const ignora = t.ferite && c.penalita < 0;
      if (ignora && t.vol) { ctx.toast('Si può spendere 1 solo punto Volontà per turno: scegli il successo o le ferite', 'errore'); return null; }
      if (ignora) {
        if (c.volontaAtt <= 0) { ctx.toast('Non ci sono punti Volontà da spendere', 'errore'); return null; }
        d.volontaAtt = c.volontaAtt - 1;
        t.ferite = false;
        ctx.salva();
      }
      const pen = ignora ? 0 : c.penalita;
      dadi = va + vb + n(t.mod) + pen;
      etichetta = `${nomeAttr(t.attr)}${t.abil ? ` + ${t.abil}` : ''}${piu ? ` (${piu > 0 ? '+' : '−'}${Math.abs(piu)} ${piu > 0 ? { FOR: 'Potenza', DES: 'Velocità', COS: 'Robustezza' }[t.attr] : 'armatura'})` : ''}${n(t.mod) ? ` ${n(t.mod) > 0 ? '+' : '−'}${Math.abs(n(t.mod))}` : ''}${pen ? ` (ferite ${pen})` : ''}${ignora ? ' (ferite ignorate con la Volontà)' : ''}`;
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
  const chiuse = new Set(['storia']); // la Storia dei Cainiti parte chiusa
  document.addEventListener('toggle', (e) => {
    const el = e.target;
    if (el.classList?.contains('vsb-sez')) { if (el.open) chiuse.delete(el.dataset.sez); else chiuse.add(el.dataset.sez); }
  }, true);

  // Parti della scheda, come in Pathfinder 1: il Tiro resta sempre in alto, il resto si divide
  const PARTI = [['tutto', 'Tutto', '📜'], ['personaggio', 'Personaggio', '🧛'], ['tratti', 'Caratteristiche', '🎯'], ['discipline', 'Discipline', '✨'], ['gioco', 'In gioco', '🩸']];
  const CAT_SEZ = { concetto: 'personaggio', 'clan-info': 'personaggio', storia: 'personaggio', sottoposti: 'personaggio', altro: 'personaggio',
    attributi: 'tratti', abilita: 'tratti', vantaggi: 'tratti', poteri: 'discipline', sentiero: 'gioco', risorse: 'gioco', bestia: 'gioco', lotta: 'gioco' };
  let parte = (() => { try { return localStorage.getItem('vsb-parte') || 'tutto'; } catch { return 'tutto'; } })();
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
    const sezione = (chiave, titolo, corpo, extra = '') => `<details class="pannello pf-sez vsb-sez" data-cat="${CAT_SEZ[chiave] || 'personaggio'}" data-sez="${chiave}" ${chiuse.has(chiave) ? '' : 'open'}><summary><h3>${titolo}</h3>${extra}</summary>${corpo}</details>`;
    const dado = (tiro, titolo) => `<button class="btn-dado" data-azione="vsb-tira" data-id="${id}" data-tiro="${esc(tiro)}" title="Tira: ${esc(titolo)}">🎲</button>`;
    const modificabile = (sez) => !!stratoAttivo(d, sez);
    // Pallini: pieni fino al valore; quelli dei PE e dei punti liberi hanno un colore diverso
    // Attributi, Abilità e Discipline arrivano al massimo della generazione (oltre 5 dall'8ª in giù); Background e Virtù a 5
    const maxDi = (sez, k) => (sez === 'disc' ? (c.ghoul && !discClan(d).includes(k) ? c.maxDisc : c.maxTratto) : sez === 'attr' || sez === 'abil' ? c.maxTratto : 5);
    // PE per portare un tratto da v ad a, e la frase che compare passando sopra il pallino
    const peFino = (sez, k, v, a) => { let tot = 0; for (let x = v; x < a; x++) tot += costoPx(d, sez, k, x); return tot; };
    const costoFino = (sez, k, v, a) => { const q = peFino(sez, k, v, a); return `Da ${v} a ${a}: ${q} PE${q > c.pxResto ? ` (te ne restano ${c.pxResto}, ne mancano ${q - Math.max(0, c.pxResto)})` : ` (ne restano ${c.pxResto})`}`; };
    // Riga in cima ad Attributi, Abilità e Vantaggi: fin dove si arriva e i PE da spendere
    const rigaLimite = (cosa) => `<p class="vsb-limite">${cosa}: massimo <b>${c.maxTratto}</b>${ghoul ? '' : ` alla ${c.gen}ª generazione`}${d.passo >= 6 && !d.libero ? ` · PE rimasti <b class="${c.pxResto < 0 ? 'vsb-troppo' : ''}">${c.pxResto}</b> <span class="muto">· passa sopra un pallino per il costo; quelli sbiaditi costano più dei PE rimasti</span>` : ''}</p>`;
    const pallini = (sez, k, max = maxDi(sez, k)) => {
      const v = val(d, sez, k);
      const b = baseDi(d, sez, k);
      const cr = b + n(d.crea[sez][k]);
      const li = cr + n(d.liberi[sez][k]);
      const on = modificabile(sez);
      const tot = Math.max(max, v);
      const inGioco = stratoAttivo(d, sez) === 'px';
      return `<span class="vsb-pallini${on ? ' attivi' : ''}" role="group" aria-label="${esc(k)}: ${v}">${Array.from({ length: tot }, (_, i) => {
        const cls = i < v ? (i < cr ? 'pieno' : i < li ? 'pieno liberi' : 'pieno px') : inGioco && peFino(sez, k, v, i + 1) > c.pxResto ? 'caro' : '';
        return on ? `<button class="vsb-p ${cls}" data-azione="vsb-pallino" data-id="${id}" data-sez="${sez}" data-k="${esc(k)}" data-v="${i + 1}" title="${inGioco && i >= v ? costoFino(sez, k, v, i + 1) : i + 1}"></button>` : `<span class="vsb-p ${cls}"></span>`;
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
        eGhoul(d) ? `Scegli concetto, domitor${d.razza === 'ritornante' ? ', famiglia' : ''}, Sentiero (con la sua Via), Natura e Carattere.` : 'Scegli concetto, clan, Sentiero (con la sua Via), Natura e Carattere.',
        `Metti in ordine le tre categorie e distribuisci ${crz(d).attributi.join(', ')} pallini (ogni Attributo parte da 1).`,
        `Metti in ordine le tre categorie e distribuisci ${crz(d).abilita.join(', ')} pallini, al massimo ${crz(d).maxAbilita} in un’Abilità.`,
        `${eGhoul(d) ? `Nessun pallino di Disciplina alla creazione${d.razza === 'ritornante' ? '' : ' (Potenza 1 viene dal sangue del domitor)'}: si comprano con i punti liberi o con i PE` : `${crz(d).discipline} pallini nelle Discipline del clan`}, ${crz(d).background} nei Background, ${crz(d).virtu} nelle Virtù (ognuna parte da 1).`,
        `Spendi ${crz(d).liberi} punti liberi: Attributo ${D.COSTI_LIBERI.attr}, Abilità ${D.COSTI_LIBERI.abil}, Disciplina ${D.COSTI_LIBERI.disc}, Background ${D.COSTI_LIBERI.bg}, Virtù ${D.COSTI_LIBERI.virtu}, Sentiero ${D.COSTI_LIBERI.sentiero}, Volontà ${D.COSTI_LIBERI.volonta} per pallino. I Difetti danno fino a ${crz(d).maxDifetti} punti in più.`,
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
    const ghoul = eGhoul(d);
    const dom = domitorDi(d);
    const vivo = eMortale(d);
    const vampiri = ctx.personaggiDi ? ctx.personaggiDi(p.campagnaId).filter((q) => q.id !== id && q.vsb && !eGhoul(q.vsb)) : [];
    const clanDom = clanDomitor(d);
    const fam = famigliaDi(d);
    const legame = `<label>Tipo${sel('razza', [...S.TIPI, ...VIVI].map(([k, t]) => [k, k === 'vampiro' ? 'Vampiro' : t]), d.razza, 'data-ridisegna-vsb')}</label>
        ${vivo ? '' : `<label>${ghoul ? 'Domitor' : 'Regnante (Vincolo)'}<select data-vsb="domitor" data-id="${id}" data-ridisegna-vsb><option value="">— nessuno o fuori dalla campagna —</option>${opz(vampiri.map((q) => [q.id, q.nome]), d.domitor)}</select></label>`}
        ${ghoul && !vivo && !dom ? `<label>Generazione del domitor${num('genDomitor', d.genDomitor, 'min="3" max="13" placeholder="12" data-ridisegna-vsb')}</label>` : ''}
        ${(ghoul && !vivo) || d.domitor ? `<label>Vincolo di Sangue${sel('vincolo', S.VINCOLO.map((x, i) => [i, i ? `${i}° sorso` : 'nessuno']), n(d.vincolo), 'data-ridisegna-vsb')}</label>` : ''}
        ${d.razza === 'ritornante' ? `<label>Famiglia${sel('famiglia', [['', '—'], ...Object.keys(S.RITORNANTI).map((k) => [k, k])], d.famiglia, 'data-ridisegna-vsb')}</label>` : ''}
        ${eAnimale(d) ? `<label>Punti Sangue massimi${num('sangueAnimale', d.sangueAnimale, `min="0" max="30" step="any" list="vsb-sangue-animali-${id}" data-ridisegna-vsb`)}<datalist id="vsb-sangue-animali-${id}">${S.sangueAnimali.map(([t, v]) => `<option value="${v}">${esc(t)}</option>`).join('')}</datalist></label>` : ''}`;
    const notaGhoul = ghoul && !vivo ? `<p class="vsb-clan"><b>${esc(nomeTipo(d))}${fam ? ` ${esc(d.famiglia)}` : ''}</b>: fino a ${c.sangueMax} Punti Sangue, 1 per turno; non invecchia finché ha vitae in corpo; si cura con il sangue come un Cainita; non assorbe il danno letale.
        ${d.razza === 'ritornante' ? '' : `Discipline: ${d.razza === 'animale' ? 'solo Potenza, Robustezza e Velocità' : `Potenza, Robustezza, Velocità${dom ? ' e quelle di ' + esc(dom.nome) : ' e quelle del domitor'}`}, al massimo ${c.maxDisc} pallin${c.maxDisc === 1 ? 'o' : 'i'} (domitor di ${genDomitor(d)}ª generazione); nuova 20 PE, poi 25 × il punteggio (15 × per quelle del clan del domitor).`}
        ${fam ? `<br><b>Discipline di famiglia</b>: ${esc(fam.disc.join(', '))}<br><b>Debolezza</b>: ${esc(fam.debolezza)} <small class="muto">(manuale p. 453)</small>` : ''}
        ${clanDom ? `<br><b>Debolezza del clan del domitor</b> (${esc(dati(dom).clan)}), se ha in corpo almeno 5 Punti Sangue suoi: ${esc(clanDom.debolezza)}` : ''}
        <br>Può andare in frenesia (difficoltà −2 per resistere). <small class="muto">(manuale p. 399)</small></p>` : '';
    const notaVincolo = n(d.vincolo) && (ghoul || d.domitor) ? `<p class="vsb-clan"><b>Vincolo di Sangue${dom ? ` con ${esc(dom.nome)}` : ''}</b>: ${esc(S.VINCOLO[n(d.vincolo)])} <small class="muto">(manuale p. 342)</small></p>` : '';
    const concetto = sezione('concetto', vivo ? 'Concetto' : ghoul ? 'Concetto e domitor' : 'Concetto e clan', `<div class="modulo">
        <label>Concetto${campo('concetto', d.concetto, 'placeholder="es. monaco copista"')}</label>
        ${legame}
        ${ghoul ? '' : `<label>Clan<select data-vsb="clan" data-id="${id}" data-ridisegna-vsb><option value="">—</option>
          <optgroup label="Clan">${opz(Object.keys(D.CLAN).filter((k) => !D.CLAN[k].linea).map((k) => [k, k]), d.clan)}</optgroup>
          <optgroup label="Linee di sangue">${opz(Object.keys(D.CLAN).filter((k) => D.CLAN[k].linea).map((k) => [k, k]), d.clan)}</optgroup></select></label>
        <label>Sire${campo('sire', d.sire)}</label>`}
        <label>Sentiero${sel('sentiero', [['', '—'], ...sentieri.map((k) => [k, k])], d.sentiero, 'data-ridisegna-vsb')}</label>
        <label>Via${sel('via', [['', '—'], ...(sent ? Object.keys(sent.vie).map((k) => [k, k]) : [])], d.via, 'data-ridisegna-vsb')}</label>
        <label>Natura${sel('natura', [['', '—'], ...D.ARCHETIPI.map((k) => [k, k])], d.natura)}</label>
        <label>Carattere${sel('carattere', [['', '—'], ...D.ARCHETIPI.map((k) => [k, k])], d.carattere)}</label>
      </div>
      ${clan ? `<p class="vsb-clan"><b>Discipline di clan</b>: ${esc(clan.disc.join(', '))}${clan.liberi ? ` più ${clan.liberi} del clan d’origine` : ''}<br><b>Debolezza</b>: ${esc(clan.debolezza)} <small class="muto">(manuale p. ${clan.pag})</small></p>` : ''}
      ${notaGhoul}${notaVincolo}
      ${sent ? `<p class="vsb-clan"><b>${esc(d.via || d.sentiero)}</b>: Virtù ${esc(c.virtuNomi.v1)} e ${esc(c.virtuNomi.v2)}${sent.aura ? ` · aura «${esc(sent.aura)}»` : ''} <small class="muto">(manuale p. ${sent.pag})</small></p>` : ''}`);

    // Attributi
    const attributi = sezione('attributi', 'Attributi', `${rigaLimite('Attributi')}<div class="vsb-colonne">${CAT_ATTR.filter((cat) => !eAnimale(d) || cat !== 'Sociali').map((cat) => `<div><h4>${esc(cat)}${d.passo <= 5 ? ` <small class="muto">${esc(PRIORITA[d.prioAttr.indexOf(cat)] || '')}</small>` : ''}</h4>
        ${ATTR.filter((a) => a.cat === cat).map((a) => { const v = val(d, 'attr', a.sigla); return `<div class="vsb-riga${t.attr === a.sigla ? ' scelto' : ''}">
          <button class="vsb-nome" data-azione="vsb-tira" data-id="${id}" data-tiro="attr:${a.sigla}" title="Usa ${esc(a.nome)} nel prossimo tiro">${esc(a.nome)}</button>${pallini('attr', a.sigla)}${n(d.fisici[a.sigla]) ? `<small class="vsb-sangue-piu" title="Alzato con il sangue fino a fine scena">🩸 +${n(d.fisici[a.sigla])}</small>` : ''}${spec(a.nome, v)}</div>`; }).join('')}</div>`).join('')}</div>`);

    // Abilità
    const abilita = sezione('abilita', 'Abilità', `${rigaLimite('Abilità')}<div class="vsb-colonne">${CAT_ABIL.map((cat) => `<div><h4>${esc(cat)}${d.passo <= 5 ? ` <small class="muto">${esc(PRIORITA[d.prioAbil.indexOf(cat)] || '')}</small>` : ''}</h4>
        ${abilDi(d).filter((a) => a.cat === cat).map((a) => { const v = val(d, 'abil', a.nome); return `<div class="vsb-riga${t.abil === a.nome ? ' scelto' : ''}">
          <span class="vsb-nome">${esc(a.nome)}</span>${pallini('abil', a.nome)}${dado(`abil:${a.nome}`, `${nomeAttr(t.attr)} + ${a.nome}`)}${spec(a.nome, v)}</div>`; }).join('')}</div>`).join('')}</div>`);

    // Vantaggi: Discipline, Background, Virtù
    const discElenco = [...new Set([...discClan(d), ...Object.keys(d.crea.disc), ...Object.keys(d.liberi.disc), ...Object.keys(d.px.disc), ...d.discExtra])];
    const permesse = discPermesse(d);
    const altreDisc = D.DISCIPLINE.filter((x) => !discElenco.includes(x) && (!permesse || permesse.includes(x)));
    const bgElenco = ghoul ? D.BACKGROUND.filter((k) => k !== 'Generazione') : D.BACKGROUND;
    const vantaggi = sezione('vantaggi', 'Vantaggi', `${rigaLimite(ghoul && c.maxDisc !== c.maxTratto ? `Background e Virtù massimo <b>5</b> · Discipline fuori famiglia massimo <b>${c.maxDisc}</b> · altre Discipline` : 'Background e Virtù massimo <b>5</b> · Discipline')}<div class="vsb-colonne">
        <div><h4>Discipline</h4>${discElenco.map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(k)}${discClan(d).includes(k) ? ` <small class="muto">${ghoul ? 'famiglia' : 'clan'}</small>` : ''}</span>${pallini('disc', k)}${!discClan(d).includes(k) && !val(d, 'disc', k) ? `<button class="btn-x" data-azione="vsb-togli-disc" data-id="${id}" data-k="${esc(k)}" title="Togli">×</button>` : ''}</div>`).join('') || `<p class="muto">${ghoul ? 'Nessuna Disciplina.' : 'Scegli il clan.'}</p>`}
          <select data-azione-sel="vsb-aggiungi-disc" data-vsb-disc data-id="${id}"><option value="">+ altra Disciplina…</option>${opz(altreDisc.map((k) => [k, k]), '')}</select></div>
        <div><h4>Background</h4>${bgElenco.map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(k)}</span>${pallini('bg', k)}</div>`).join('')}</div>
        <div><h4>Virtù</h4>${['v1', 'v2', 'cor'].map((k) => `<div class="vsb-riga"><span class="vsb-nome">${esc(c.virtuNomi[k])}</span>${pallini('virtu', k)}${dado(`virtu:${k}`, c.virtuNomi[k])}</div>`).join('')}</div>
      </div>`);

    // Sentiero, Volontà, Sangue, Salute
    const piuMeno = (cosa) => (d.passo >= 5 && !d.libero ? `<button class="btn-mini" data-azione="vsb-piu" data-id="${id}" data-cosa="${cosa}" data-d="-1" title="Togli un pallino">−</button><button class="btn-mini" data-azione="vsb-piu" data-id="${id}" data-cosa="${cosa}" data-d="1" title="Aggiungi un pallino (${d.passo === 5 ? 'punti liberi' : costoFino(cosa, '', c[cosa], c[cosa] + 1)})">+</button>` : '');
    const barra = (v, max = 10) => `<span class="vsb-pallini">${Array.from({ length: max }, (_, i) => `<span class="vsb-p ${i < v ? 'pieno' : ''}"></span>`).join('')}</span>`;
    const peccati = via?.peccati || [];
    const sentiero = sezione('sentiero', `${esc(d.via || d.sentiero || 'Sentiero')} <span class="vsb-val" data-vsbcalc="sentiero">${c.sentiero}</span>`, `
      <div class="vsb-riga">${barra(c.sentiero)}${piuMeno('sentiero')}${dado('sentiero', 'Sentiero')}</div>
      ${c.aura ? `<p class="vsb-clan"><b>${esc(c.aura.nome)}</b>: ${c.aura.mod ? `difficoltà ${c.aura.mod > 0 ? '+' : '−'}${Math.abs(c.aura.mod)}` : 'nessun modificatore'} nei tiri in cui conta l’aura (Sentiero ${c.sentiero})</p>` : ''}
      ${peccati.length ? `<table class="vsb-peccati"><thead><tr><th>Punteggio</th><th>Peccato minimo</th></tr></thead><tbody>${peccati.map((x, i) => `<tr class="${10 - i === c.sentiero ? 'attuale' : 10 - i > c.sentiero ? 'oltre' : ''}"><td>${10 - i}</td><td>${x ? esc(x) : '<span class="muto">— (non indicato dal manuale)</span>'}${via.cambia?.includes(10 - i) ? ' <small class="muto">(propria della Via)</small>' : ''}</td></tr>`).join('')}</tbody></table>`
        : `<label>Gerarchia dei peccati <small class="muto">(dal manuale${sent ? `, p. ${sent.pag}` : ''})</small><textarea rows="4" data-vsb="peccati" data-id="${id}">${esc(d.peccati || '')}</textarea></label>`}`);
    const risorse = sezione('risorse', 'Volontà, sangue e salute', `<div class="vsb-colonne">
        <div><h4>Volontà <span class="vsb-val">${c.volonta}</span></h4><div class="vsb-riga">${barra(c.volonta)}${piuMeno('volonta')}${dado('volonta', 'Volontà')}</div>
          <label class="in-linea">Punti attuali ${num('volontaAtt', d.volontaAtt === '' ? c.volonta : d.volontaAtt, `min="0" max="${c.volonta}"`)} / ${c.volonta}</label></div>
        <div><h4>Punti Sangue</h4><p class="muto">${ghoul ? esc(nomeTipo(d)) : `${c.gen}ª generazione`} · massimo ${c.sangueMax}${c.sanguePerTurno ? ` · ${c.sanguePerTurno} per turno` : ''}</p>
          ${ghoul ? '' : (() => {
            // Generazione: scelta e tabella dei benefici (Caratteristiche massime, Punti Sangue, sangue per turno)
            const voce = (g) => (g === 13 ? '13ª · con il Difetto' : g >= 7 ? `${g}ª · Background ${'●'.repeat(12 - g) || '0'}` : `${g}ª · dal Narratore`);
            return `<label class="vsb-gen-scelta" title="13ª: Difetto «Tredicesima Generazione» · dalla 12ª alla 7ª: pallini del Background Generazione · 6ª-4ª: solo per decisione del Narratore (es. diablerie)">Generazione <select data-vsb-gen data-id="${id}">${[13, 12, 11, 10, 9, 8, 7, 6, 5, 4].map((g) => `<option value="${g}" ${g === c.gen ? 'selected' : ''}>${voce(g)}</option>`).join('')}</select></label>
              <details class="vsb-gen"><summary>Benefici della generazione</summary><table class="pf-tab"><thead><tr><th>Gen.</th><th>Tratti fino a</th><th>Punti Sangue</th><th>Per turno</th></tr></thead><tbody>
              ${Object.entries(D.GENERAZIONI).sort((a, b) => b[0] - a[0]).map(([g, [mx, pt, tu]]) => `<tr class="${Number(g) === c.gen ? 'attuale' : ''}"><td>${g}ª</td><td>${mx}</td><td>${pt}</td><td>${tu}</td></tr>`).join('')}
              </tbody></table><p class="muto">Tratti fino a: il massimo per Attributi, Abilità e Discipline (la scheda lo applica). Dalla 12ª alla 7ª si scende con i pallini del Background Generazione; più in basso solo per decisione del Narratore.</p></details>`;
          })()}
          <label class="in-linea">Attuali ${num('sangueAtt', d.sangueAtt, `min="0" max="${c.sangueMax}"`)} / ${c.sangueMax}</label>
          ${ghoul ? '' : `<button class="btn-piccolo" data-azione="vsb-sangue" data-id="${id}" title="1d10 + Dominio + Gregge, fino al massimo">🎲 Sangue iniziale</button>`}
          ${gioco ? gioco.vistaSangue(p) : ''}</div>
        <div><h4>Salute <span class="vsb-val" data-vsbcalc="salute">${esc(c.statoSalute)}</span></h4>
          ${c.livelli.map(([nome, pen], i) => `<div class="vsb-riga vsb-salute"><span class="vsb-nome">${esc(nome)}${pen ? ` <small>${pen}</small>` : ''}</span><button class="vsb-box tipo-${d.salute[i] || 'vuoto'}" data-azione="vsb-salute" data-id="${id}" data-i="${i}" title="Clic: contundente → letale → aggravato → vuoto">${{ C: '/', L: 'X', A: '✱' }[d.salute[i]] || ''}</button></div>`).join('')}
          ${d.oltre ? `<p class="vsb-oltre">${esc(c.statoSalute)} <button class="btn-mini" data-azione="vsb-oltre" data-id="${id}">annulla</button></p>` : ''}
          <p class="muto">Penalità ai dadi: ${c.penalita} · Assorbimento ${lotta ? (() => { const a = lotta.assorbimenti(p); return `${a.C} contundente, ${a.L} letale, ${a.A} aggravato`; })() : c.assorbimento}</p></div>
      </div>`);

    // Tiro
    const tiro = `<section class="pannello vsb-tiro" data-blocco="tiro"><div class="pannello-testa"><h3>Tiro</h3></div>
      <div class="vsb-tiro-riga">
        <label>Attributo<select data-vsb-tiro="attr" data-id="${id}">${opz(ATTR.filter((a) => !eAnimale(d) || a.cat !== 'Sociali').map((a) => [a.sigla, `${a.nome} (${valOra(d, a.sigla)})`]), t.attr)}</select></label>
        <label>Abilità<select data-vsb-tiro="abil" data-id="${id}"><option value="">— nessuna —</option>${opz(abilDi(d).map((a) => [a.nome, `${a.nome} (${val(d, 'abil', a.nome)})`]), t.abil)}</select></label>
        <label>Difficoltà<select data-vsb-tiro="diff" data-id="${id}">${opz(D.DIFFICOLTA.map(([v, nome]) => [v, `${v} · ${nome}`]), t.diff)}</select></label>
        <label>Dadi ±<input type="number" data-vsb-tiro="mod" data-id="${id}" value="${esc(t.mod || 0)}" style="width:4em"></label>
        <label class="in-linea"><input type="checkbox" data-vsb-tiro="spec" data-id="${id}" ${t.spec ? 'checked' : ''}> specializzazione (10 = 2 successi)</label>
        <label class="in-linea"><input type="checkbox" data-vsb-tiro="vol" data-id="${id}" ${t.vol ? 'checked' : ''}> spendi 1 Volontà (+1 successo)</label>
        ${c.penalita < 0 ? `<label class="in-linea" title="Non vale da Inabilitato o in torpore"><input type="checkbox" data-vsb-tiro="ferite" data-id="${id}" ${t.ferite ? 'checked' : ''}> spendi 1 Volontà per ignorare le ferite (${c.penalita}) in questo turno</label>` : ''}
        <button class="primario" data-azione="vsb-tira" data-id="${id}" data-tiro="riserva">🎲 Tira</button>
      </div>
      <p class="muto">Riserva: ${Math.max(0, valOra(d, t.attr) + piuDisc(d, t.attr) + (t.abil ? val(d, 'abil', t.abil) : 0) + n(t.mod) + (t.ferite ? 0 : c.penalita))} dadi${piuDisc(d, t.attr) ? ` (${piuDisc(d, t.attr) > 0 ? '+' : '−'}${Math.abs(piuDisc(d, t.attr))} da Disciplina${t.attr === 'DES' && n(d.armatura) ? ' e armatura' : ''})` : ''}${c.penalita && !t.ferite ? ` (ferite ${c.penalita})` : ''}. Ogni dado pari o sopra la difficoltà è un successo, ogni 1 ne toglie uno; senza successi e con almeno un 1 è un fallimento critico.</p>
      ${d.attacchi.length ? `<div class="pf-riga"><span class="muto">Danni degli attacchi:</span>${d.attacchi.map((a, i) => `<button class="btn-piccolo" data-azione="vsb-tira" data-id="${id}" data-tiro="attacco:${i}">🎲 ${esc(a.nome)} ${n(a.dadi)} <small>${esc(a.tipo || '')}</small></button>`).join('')}</div>` : ''}
    </section>`;

    // Esperienza, Pregi e Difetti, note
    const riga = (lista, x) => {
      const m = PD[x.nome];
      const punti = m && m.punti.length > 1
        ? `<select data-tipo="numero" data-vsb="${lista}#${x.id}|punti" data-id="${id}" data-ridisegna-vsb aria-label="Punti">${opz(m.punti.map((v) => [v, `${v} pt`]), n(x.punti))}</select>`
        : `<input type="number" min="0" data-tipo="numero" data-vsb="${lista}#${x.id}|punti" data-id="${id}" data-ridisegna-vsb value="${esc(x.punti)}" style="width:4em" aria-label="Punti">`;
      return `<div class="vsb-pd"><div class="vsb-riga"><input data-vsb="${lista}#${x.id}|nome" data-id="${id}" data-ridisegna-vsb list="vsb-pd-${lista}" value="${esc(x.nome)}" placeholder="nome">${punti}<button class="btn-x" data-azione="vsb-rimuovi" data-id="${id}" data-lista="${lista}" data-elem="${x.id}" title="Rimuovi">×</button></div>
        <input class="vsb-pd-nota" data-vsb="${lista}#${x.id}|nota" data-id="${id}" value="${esc(x.nota || '')}" placeholder="${esc(D.NOTE_PD[x.nome] || 'dettagli (facoltativo)')}" aria-label="Dettagli di ${esc(x.nome || (lista === 'pregi' ? 'questo Pregio' : 'questo Difetto'))}">
        ${m ? `<p class="muto vsb-pd-effetto">${esc(m.effetto)} <small>(${esc(m.cat.toLowerCase())}, p. ${m.pag})</small></p>` : ''}</div>`;
    };
    // Menu del manuale, per categoria: i Pregi (e gli ambivalenti) o i Difetti (e gli ambivalenti)
    const catalogo = (lista) => `<select data-vsb-pd="${lista}" data-id="${id}" aria-label="Aggiungi dal manuale"><option value="">+ ${lista === 'pregi' ? 'Pregio' : 'Difetto'} dal manuale…</option>${['Fisici', 'Mentali', 'Sociali', 'Soprannaturali'].map((cat) => `<optgroup label="${cat}">${opz(D.PREGI_DIFETTI.filter((x) => x.cat === cat && (x.tipo === 'A' || x.tipo === (lista === 'pregi' ? 'P' : 'D')) && !ha(d, x.nome)).map((x) => [x.nome, `${x.nome} (${x.punti.join('/')})`]), '')}</optgroup>`).join('')}</select>
      <datalist id="vsb-pd-${lista}">${D.PREGI_DIFETTI.filter((x) => x.tipo === 'A' || x.tipo === (lista === 'pregi' ? 'P' : 'D')).map((x) => `<option value="${esc(x.nome)}">`).join('')}</datalist>`;
    const pdAvvisi = avvisiPD(p);
    const altro = sezione('altro', 'Esperienza, Pregi e Difetti', `<div class="vsb-colonne">
        <div><h4>Esperienza</h4><label class="in-linea">PE guadagnati ${num('pxTotali', d.pxTotali, 'min="0" data-ridisegna-vsb')}</label>
          <p>Spesi <b data-vsbcalc="pxSpesi">${c.pxSpesi}</b> · restano <b class="${c.pxResto < 0 ? 'vsb-troppo' : ''}">${c.pxResto}</b></p>
          ${(() => {
            // Pallini comprati con l'esperienza (riassunto per tratto) e registro degli acquisti
            const comprati = [...SEZ.flatMap((sz) => Object.entries(d.px[sz] || {}).filter(([, q]) => n(q)).map(([k, q]) => [NOMI_SEZ[sz], nomeTratto(d, sz, k), n(q)])),
              ...['volonta', 'sentiero'].filter((sz) => n(d.px[sz])).map((sz) => ['', nomeTratto(d, sz, ''), n(d.px[sz])])];
            const reg = (d.registroPx || []).slice().reverse();
            return `${comprati.length ? `<p><b>Pallini comprati con l'esperienza</b><br>${comprati.map(([t, nome, q]) => `<span class="chip">${esc(nome)}${t ? ` <small class="muto">${t}</small>` : ''} +${q}</span>`).join(' ')}</p>` : ''}
              ${reg.length ? `<details class="vsb-registro-px"><summary>Registro degli acquisti (${reg.length})</summary><table class="pf-tab"><thead><tr><th>Data</th><th>Cosa</th><th>Pallini</th><th>PE</th></tr></thead><tbody>
                ${reg.map((x) => `<tr><td>${esc(x.data)}</td><td>${esc(x.nome)}${NOMI_SEZ[x.sez] ? ` <small class="muto">${NOMI_SEZ[x.sez]}</small>` : ''}</td><td>${x.da} → ${x.a}</td><td>${x.costo > 0 ? x.costo : `<span class="muto">restituiti ${-x.costo}</span>`}</td></tr>`).join('')}
              </tbody></table><button class="btn-piccolo" data-azione="vsb-registro-svuota" data-id="${id}" title="Cancella solo l'elenco: pallini e PE spesi restano">Svuota il registro</button></details>` : ''}`;
          })()}
          <p class="muto">${d.passo >= 6 ? 'Clicca i pallini per comprarli con i PE: ' : 'Dopo la creazione i pallini si comprano con i PE: '}Attributo ×${D.COSTI_PX.attr}, Abilità ×${D.COSTI_PX.abil} (nuova ${D.COSTI_PX.nuovaAbil}), Disciplina di clan ×${D.COSTI_PX.discClan}, altra ×${D.COSTI_PX.disc} (nuova ${D.COSTI_PX.nuovaDisc}), Virtù ×${D.COSTI_PX.virtu}, Volontà ×${D.COSTI_PX.volonta}, Sentiero ×${D.COSTI_PX.sentiero} il punteggio attuale.</p>
          ${d.passo >= 6 ? `<button class="btn-piccolo" data-azione="vsb-passo" data-id="${id}" data-passo="5" title="Riapre la creazione guidata (i PE spesi restano)">↺ Riapri la creazione</button>` : ''}</div>
        <div><h4>Pregi <small class="muto">costano punti liberi · ${c.pregi}</small></h4>${d.pregi.map((x) => riga('pregi', x)).join('')}${catalogo('pregi')}<button class="btn-piccolo" data-azione="vsb-aggiungi" data-id="${id}" data-lista="pregi" title="Un Pregio scritto da te">+ altro</button></div>
        <div><h4>Difetti <small class="muto">danno punti liberi, al massimo ${crz(d).maxDifetti} · ${d.difetti.reduce((a, x) => a + n(x.punti), 0)}</small></h4>${d.difetti.map((x) => riga('difetti', x)).join('')}${catalogo('difetti')}<button class="btn-piccolo" data-azione="vsb-aggiungi" data-id="${id}" data-lista="difetti" title="Un Difetto scritto da te">+ altro</button></div>
      </div>
      ${pdAvvisi.length ? `<div class="pf-da-completare"><b>Pregi e Difetti da sistemare</b><ul>${pdAvvisi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <p class="muto">Pregi e Difetti sono facoltativi: il Narratore decide quali usare. In gioco si prendono o si perdono solo per la storia; se il Narratore vuole farli pagare, costano PE come un Background (p. 419).</p>
      <label>Alienazioni<textarea rows="2" data-vsb="alienazioni" data-id="${id}">${esc(d.alienazioni)}</textarea></label>`);

    // Ghoul e sottomessi: i PNG della campagna che hanno questo vampiro come domitor (o regnante), e il modulo per crearne uno
    const suoi = ghoul || !ctx.personaggiDi ? [] : ctx.personaggiDi(p.campagnaId).filter((q) => q.id !== id && q.vsb && q.vsb.domitor === id);
    const sottoposti = ghoul ? '' : sezione('sottoposti', `Ghoul e sottomessi${suoi.length ? ` <small class="muto">${suoi.length}</small>` : ''}`, `
      ${suoi.map((q) => { const cq = calcola(q); const dq = dati(q); return `<div class="vsb-riga vsb-sottoposto">
        <a class="vsb-nome" href="#/personaggio/${q.id}">${esc(q.nome)}</a><span class="muto">${esc(identita(q))}</span>
        <span title="Punti Sangue">🩸 ${cq.sangueAtt === '' ? '—' : cq.sangueAtt}/${cq.sangueMax}</span><span title="Salute">${esc(cq.statoSalute)}</span>
        <label class="in-linea" title="Vincolo di Sangue con ${esc(p.nome)}">Vincolo<select data-vsb="vincolo" data-id="${q.id}" data-ridisegna-vsb>${opz(S.VINCOLO.map((x, i) => [i, i ? `${i}° sorso` : 'nessuno']), n(dq.vincolo))}</select></label></div>`; }).join('') || '<p class="muto">Nessun ghoul o sottomesso.</p>'}
      ${ctx.nuovoPersonaggio ? `<div class="vsb-nuovo riga-form">
        <input data-vsb-nuovo="nome" placeholder="Nome" aria-label="Nome del nuovo sottoposto">
        <select data-vsb-nuovo="razza" aria-label="Tipo">${opz(S.TIPI, 'ghoul')}</select>
        <select data-vsb-nuovo="famiglia" aria-label="Famiglia dei ritornanti"><option value="">famiglia (ritornanti)</option>${opz(Object.keys(S.RITORNANTI).map((k) => [k, k]), '')}</select>
        <button class="primario" data-azione="vsb-nuovo-sottoposto" data-id="${id}">+ Crea</button></div>
      <p class="muto">Diventa un PNG della campagna legato a ${esc(p.nome)} (Vincolo al 3° sorso) e si apre la sua scheda con la creazione guidata: per i ghoul ${S.CREAZIONE.attributi.join('/')} negli Attributi, ${S.CREAZIONE.abilita.join('/')} nelle Abilità, ${S.CREAZIONE.background} Background, ${S.CREAZIONE.virtu} Virtù e ${S.CREAZIONE.liberi} punti liberi (valori dei mortali della V20: il manuale non li dà). Gli animali partono in modifica libera; il vampiro sottomesso si crea come un vampiro.</p>` : ''}`);

    // Descrizione dei clan e delle linee di sangue (si sfogliano tutti; di base quello del personaggio). Le immagini le sceglie l’utente
    const nomeVisto = [vistaClan[id], d.clan, ctx.personaggio(d.domitor) ? dati(ctx.personaggio(d.domitor)).clan : ''].find((k) => k && D.CLAN[k]) || Object.keys(D.CLAN)[0];
    const cv = D.CLAN[nomeVisto];
    const info = D.DESCRIZIONI_CLAN[nomeVisto] || ['', ''];
    const immagini = ctx.immaginiClan ? ctx.immaginiClan() : null;
    const img = immagini?.[nomeVisto];
    const gruppo = (linea) => Object.keys(D.CLAN).filter((k) => !!D.CLAN[k].linea === linea).map((k) => `<option value="${esc(k)}" ${k === nomeVisto ? 'selected' : ''}>${esc(k)}</option>`).join('');
    const descrClan = sezione('clan-info', 'Clan e linee di sangue', `
      <label>Mostra<select data-vsb-vedi-clan data-id="${id}"><optgroup label="Clan">${gruppo(false)}</optgroup><optgroup label="Linee di sangue">${gruppo(true)}</optgroup></select></label>
      <div class="vsb-clan-info">
        ${immagini ? `<figure class="vsb-clan-img">${img && /^data:image\//.test(img) ? `<img src="${img}" alt="${esc(nomeVisto)}">` : '<span class="muto">Nessuna immagine</span>'}
          <figcaption><button class="btn-piccolo" data-azione="vsb-clan-img" data-clan="${esc(nomeVisto)}">🖼 ${img ? 'Cambia' : 'Scegli'} immagine</button>${img ? ` <button class="btn-mini" data-azione="vsb-clan-img-togli" data-clan="${esc(nomeVisto)}" title="Togli l’immagine">×</button>` : ''}</figcaption></figure>` : ''}
        <div class="vsb-clan-testo">
          <h4>${esc(nomeVisto)}${cv.linea ? ' <small class="muto">(linea di sangue)</small>' : ''}</h4>
          ${info[0] ? `<p><b>Soprannomi:</b> ${esc(info[0])}</p>` : ''}
          <p>${esc(info[1])}</p>
          <p><b>Discipline:</b> ${esc(cv.disc.join(', '))}${cv.liberi ? ', più due del clan d’origine' : ''}</p>
          <p><b>Debolezza:</b> ${esc(cv.debolezza)}</p>
          <p class="muto">Descrizione completa nel manuale, p. ${cv.pag}.</p>
        </div>
      </div>`);
    const storia = sezione('storia', 'Storia dei Cainiti', `<p class="muto">Da Caino alla Guerra dei Principi, in breve: il racconto completo è nel capitolo uno del manuale.</p>
      <ol class="vsb-storia">${D.STORIA.map(([titolo, testo, pag]) => `<li><h4>${esc(titolo)} <small class="muto">p. ${pag}</small></h4><p>${esc(testo)}</p></li>`).join('')}</ol>`);
    const poteri = gioco && !vivo ? sezione('poteri', 'Poteri delle Discipline', gioco.vistaPoteri(p)) : '';
    const bestia = gioco && d.razza !== 'bestia' ? sezione('bestia', vivo ? 'Degenerazione' : 'La Bestia', gioco.vistaBestia(p)) : '';
    const combatte = lotta ? sezione('lotta', 'Combattimento', lotta.vista(p)) : '';
    // Parti della scheda (durante la creazione guidata si vede tutto: ogni passo riguarda una sezione diversa)
    const creando = d.passo <= 5 && !d.libero;
    const parti = PARTI.filter(([k]) => k !== 'discipline' || poteri);
    const vista = creando || !parti.some(([k]) => k === parte) ? 'tutto' : parte;
    const linguette = creando ? '' : `<nav class="pf-linguette vsb-linguette" aria-label="Parti della scheda">${parti.map(([k, t, ic]) => `<button class="${vista === k ? 'attiva' : ''}" data-azione="vsb-parte" data-k="${k}" aria-pressed="${vista === k}"><span aria-hidden="true">${ic}</span> ${t}</button>`).join('')}</nav>`;
    return `<div class="vsb-scheda con-parti" data-vsb-scheda="${id}" data-cat-vista="${vista}">${guida}${window.SchedaParti.testata({ sis: 'vsb', id, linguette, modi: false })}${tiro}${concetto}${descrClan}${storia}${attributi}${abilita}${vantaggi}${poteri}${combatte}${risorse}${bestia}${sentiero}${sottoposti}${altro}</div>`;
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
    'vsb-parte'(el) {
      parte = PARTI.some(([k]) => k === el.dataset.k) ? el.dataset.k : 'tutto';
      try { localStorage.setItem('vsb-parte', parte); } catch { /* vale per ora */ }
      ctx.render();
    },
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
    'vsb-registro-svuota'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p || !confirm('Svuotare il registro degli acquisti? Pallini e PE spesi restano come sono.')) return;
      dati(p).registroPx = [];
      ctx.salva();
      ctx.render();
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
    // Immagine di un clan: la sceglie l’utente e resta nei suoi dati (nel regolamento), non nel programma
    'vsb-clan-img'(el) {
      if (!ctx.immaginiClan || !ctx.scegliImmagine) return;
      const nome = el.dataset.clan;
      return ctx.scegliImmagine(480).then((img) => {
        if (!img) return;
        ctx.immaginiClan()[nome] = img;
        ctx.salva();
        ctx.render();
      }, (e) => ctx.toast(ctx.esc(e.message), 'errore'));
    },
    'vsb-clan-img-togli'(el) {
      if (!ctx.immaginiClan) return;
      delete ctx.immaginiClan()[el.dataset.clan];
      ctx.salva();
      ctx.render();
    },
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
    'vsb-nuovo-sottoposto'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p || !ctx.nuovoPersonaggio) return;
      const box = el.closest?.('.vsb-nuovo');
      const leggi = (k) => box?.querySelector(`[data-vsb-nuovo="${k}"]`)?.value ?? el.dataset[k] ?? '';
      const nome = String(leggi('nome')).trim();
      if (!nome) { ctx.toast('Scrivi il nome del ghoul o del sottomesso', 'errore'); return; }
      const razza = S.TIPI.some(([k]) => k === leggi('razza')) ? leggi('razza') : 'ghoul';
      const q = ctx.nuovoPersonaggio(p.campagnaId, nome, 'PNG');
      const dq = dati(q);
      Object.assign(dq, { razza, domitor: p.id, vincolo: 3, libero: razza === 'animale' });
      if (razza === 'ritornante') dq.famiglia = S.RITORNANTI[leggi('famiglia')] ? leggi('famiglia') : Object.keys(S.RITORNANTI)[0];
      if (razza === 'vampiro') dq.sire = p.nome;
      if (eGhoul(dq)) dq.sentiero = 'Sentiero dell’Umanità', dq.via = Object.keys(D.SENTIERI['Sentiero dell’Umanità']?.vie || {})[0] || '';
      q.ruolo = `${nomeTipo(dq)} di ${p.nome}`;
      aggiornaCampi(q);
      q.modificato = Date.now();
      ctx.salva();
      ctx.toast(`🩸 <b>${esc(nome)}</b>: ${esc(q.ruolo)}`);
      if (ctx.apri) ctx.apri(q.id); else ctx.render();
    },
    'vsb-togli-disc'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p) return;
      const d = dati(p);
      d.discExtra = d.discExtra.filter((x) => x !== el.dataset.k);
      fatto(p);
    },
  };

  // Campi del regolamento che la scheda tiene aggiornati
  function aggiornaCampi(p) {
    const d = dati(p);
    p.campi = p.campi || {};
    if (eGhoul(d)) { const q = domitorDi(d); p.campi.Clan = `${nomeTipo(d)}${famigliaDi(d) ? ' ' + d.famiglia : ''}${q ? ' di ' + q.nome : ''}`; p.campi.Generazione = ''; }
    else p.campi.Generazione = `${generazione(d)}ª`;
    p.campi.Sentiero = d.via || p.campi.Sentiero || '';
  }
  function identita(p) {
    const d = dati(p);
    const q = domitorDi(d);
    if (eMortale(d)) return [nomeTipo(d), d.concetto].filter(Boolean).join(' · ');
    if (eGhoul(d)) return [`${nomeTipo(d)}${famigliaDi(d) ? ' ' + d.famiglia : ''}`, q ? `di ${q.nome}` : '', n(d.vincolo) ? `vincolo ${n(d.vincolo)}° sorso` : ''].filter(Boolean).join(' · ');
    return [d.clan, d.clan || somma(d.crea.bg) ? `${generazione(d)}ª generazione` : '', d.via, q && n(d.vincolo) ? `vincolato a ${q.nome}` : ''].filter(Boolean).join(' · ');
  }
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
      if (t[1] === 'nome' && PD[t[0].nome] && !PD[t[0].nome].punti.includes(n(t[0].punti))) t[0].punti = PD[t[0].nome].punti[0];
    }
    if (/^(pregi|difetti)#/.test(perc)) { const L = livelli(d).length; if (d.salute.length !== L) d.salute = [...d.salute.filter(Boolean), ...Array(L).fill('')].slice(0, L); }
    p.campi = p.campi || {};
    if (perc === 'clan') { p.campi.Clan = d.clan; if (aspettoZero(d)) { delete d.crea.attr.ASP; delete d.liberi.attr.ASP; delete d.px.attr.ASP; } }
    if (perc === 'sentiero') { d.via = Object.keys(sentieroDi(d)?.vie || {})[0] || ''; p.campi.Sentiero = d.via; }
    if (perc === 'via') p.campi.Sentiero = d.via;
    if (perc === 'natura') p.campi.Natura = d.natura;
    if (perc === 'carattere') p.campi.Carattere = d.carattere;
    if (perc === 'concetto') p.campi.Concetto = d.concetto;
    if (perc === 'sire') p.campi.Sire = d.sire;
    aggiornaCampi(p);
    p.modificato = Date.now();
    ctx.salva();
  }

  // Poteri, sangue e Bestia (src/vsb-gioco.js)
  const gioco = window.creaVSBGioco ? window.creaVSBGioco(ctx, { D, n, val, piuDisc, dati, calcola, eGhoul, eMortale, clanDi, nomiVirtu, catAbil, nomeAttr, ha, fatto, opz, ordinaSalute, peccati: (d) => viaDi(d)?.peccati || [] }) : null;
  if (gioco) Object.assign(azioni, gioco.azioni);
  // Armi, attacco, difesa, danno e assorbimento (src/vsb-lotta.js)
  const lotta = gioco && window.creaVSBLotta ? window.creaVSBLotta(ctx, { n, val, valOra, piuDisc, dati, calcola, eGhoul, eMortale, catAbil, fatto, opz, spendi: gioco.spendi, applicaDanno }) : null;
  if (lotta) Object.assign(azioni, lotta.azioni);

  return {
    gioco,
    lotta,
    aggiornaCampi,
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
    identita,
    scegliGenerazione: (p, g) => scegliGenerazione(p, g),
    // Valori della scheda per la stampa (vista da tavolo comune agli altri regolamenti, in src/app.js)
    riassuntoStampa(p) {
      const d = dati(p);
      const c = calcola(p);
      const chiavi = (sez) => [...new Set([...Object.keys(d.crea[sez] || {}), ...Object.keys(d.liberi[sez] || {}), ...Object.keys(d.px[sez] || {}), ...(sez === 'disc' ? ['Potenza'] : [])])];
      const vn = nomiVirtu(d);
      return {
        attr: ATTR.map((a) => [a.nome, val(d, 'attr', a.sigla), a.cat]),
        abil: abilDi(d).map((a) => [a.nome, val(d, 'abil', a.nome), a.cat]),
        disc: chiavi('disc').map((k) => [k, val(d, 'disc', k)]).filter(([, v]) => v > 0),
        bg: chiavi('bg').map((k) => [k, val(d, 'bg', k)]).filter(([, v]) => v > 0),
        virtu: ['v1', 'v2', 'cor'].map((k) => [vn[k], val(d, 'virtu', k)]),
        sentiero: [d.sentiero || 'Sentiero', c.sentiero], volonta: [c.volontaAtt, c.volonta], sangue: [d.sangueAtt === '' ? c.sangueMax : d.sangueAtt, c.sangueMax, c.sanguePerTurno],
        salute: c.statoSalute, generazione: c.gen, maxTratto: c.maxTratto, clan: d.clan, natura: d.natura, carattere: d.carattere, concetto: d.concetto, sire: d.sire,
        pregi: d.pregi.filter((x) => x.nome).map((x) => x.nome), difetti: d.difetti.filter((x) => x.nome).map((x) => x.nome),
        armi: lotta ? lotta.riassunto(p) : null,
      };
    },
    discPermesse: (p) => discPermesse(dati(p)),
    avvisiPD,
    infoCombattimento(p) {
      const c = calcola(p);
      return { modIniz: c.iniz, inizBase: c.inizBase, pfMax: c.livelli.length, pfAtt: c.livelli.length - c.danni, salute: c.statoSalute, penalita: c.penalita, oltre: dati(p).oltre,
        stato: dati(p).oltre ? c.statoSalute : c.inabilitato ? 'Inabilitato' : '', volonta: c.volonta, volontaAtt: c.volontaAtt, sangueMax: c.sangueMax, sangueAtt: c.sangueAtt,
        sanguePerTurno: c.sanguePerTurno, assorbimento: c.assorbimento, assorbi: lotta ? lotta.assorbimenti(p) : null, bestia: dati(p).bestia, attacchi: dati(p).attacchi, vivo: eMortale(dati(p)),
        fisici: gioco && !eMortale(dati(p)) ? ['FOR', 'DES', 'COS'].map((k) => [k, valOra(dati(p), k), n(dati(p).fisici[k])]) : [], spesoTurno: n(dati(p).spesoTurno), feribile: dati(p).salute.some((x) => x && x !== 'A') };
    },
    migraRegolamento(r) { r.risorse = []; r.modalita = 'pool'; },
    input(el) {
      if (gioco?.input(el) || lotta?.input(el)) return true;
      if (el.dataset.vsbTiro) {
        const t = tiroDi(el.dataset.id);
        t[el.dataset.vsbTiro] = el.type === 'checkbox' ? el.checked : el.dataset.vsbTiro === 'abil' || el.dataset.vsbTiro === 'attr' ? el.value : n(el.value);
        return true;
      }
      if (el.dataset.vsbDisc !== undefined || el.dataset.vsbVediClan !== undefined || el.dataset.vsbNuovo !== undefined || el.dataset.vsbPd !== undefined) return true;
      if (el.dataset.vsb) { applica(el); return true; }
      return false;
    },
    change(el) {
      if (gioco?.change(el) || lotta?.change(el)) return true;
      if (el.dataset.vsbVediClan !== undefined) { vistaClan[el.dataset.id] = el.value; ctx.render(); return true; }
      if (el.dataset.vsbTiro) { if (el.tagName === 'SELECT' || el.type === 'checkbox') ctx.render(); return true; }
      if (el.dataset.vsbDisc !== undefined) {
        const p = ctx.personaggio(el.dataset.id);
        if (p && el.value) { const d = dati(p); if (!d.discExtra.includes(el.value)) d.discExtra.push(el.value); fatto(p); }
        return true;
      }
      if (el.dataset.vsbGen !== undefined) {
        const p = ctx.personaggio(el.dataset.id);
        if (!p) return true;
        const errore = scegliGenerazione(p, el.value);
        if (errore) ctx.toast(esc(errore), 'errore');
        fatto(p);
        return true;
      }
      if (el.dataset.vsbNuovo !== undefined) return true;
      if (el.dataset.vsbPd !== undefined) {
        const p = ctx.personaggio(el.dataset.id);
        const m = PD[el.value];
        if (p && m) { dati(p)[el.dataset.vsbPd].push({ id: uid(), nome: m.nome, punti: m.punti[0] }); dati(p); fatto(p); }
        return true;
      }
      if (el.dataset.vsb) { if (el.dataset.ridisegnaVsb !== undefined || el.tagName === 'SELECT') ctx.render(); return true; }
      return false;
    },
  };
};
