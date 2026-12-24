'use strict';
// PNG pronti (Pathfinder 1): il «Database PNG» di Golarion Insider (dati in src/pf1-png.js) nella pagina Personaggi della campagna.
// Si cerca, si guarda la scheda e si aggiunge ai PNG della campagna (p.pronto, una copia) o direttamente allo scontro, anche in più copie.
// Tattiche e descrizione si leggono dalla pagina (nell'app del PC dalla copia locale) e, aggiungendo il PNG, restano con lui.
window.PngPronti = (() => {
  const PREFISSO = 'png:';
  const tutti = () => window.PF1_PNG || [];
  let indice = null;
  // Riga con lo schema del bestiario (src/pf1-mostri.js); la chiave evita di confonderla con un mostro dallo stesso nome
  const riga = (r) => (Array.isArray(r) ? Object.assign([...r], { chiave: PREFISSO + r[22] }) : null);
  const eChiave = (nome) => String(nome || '').startsWith(PREFISSO);
  function daChiave(nome) {
    if (!eChiave(nome)) return null;
    if (!indice) indice = new Map(tutti().map((x) => [x.r[22], x]));
    return indice.get(String(nome).slice(PREFISSO.length)) || null;
  }
  // La riga di un personaggio aggiunto da qui; con una classe nella scheda automatica vale la scheda
  const rigaDi = (p) => (p && p.pronto?.r && !p.pf1?.classi?.length ? riga(p.pronto.r) : null);
  const gsNumero = (gs) => { const [a, b] = String(gs).split('/').map(Number); return b ? a / b : a || 0; };
  const soloClassi = (x) => String(x.classe || '').split('/').map((y) => y.replace(/\s*\d+\s*$/, '').trim()).filter(Boolean);
  return { tutti, riga, rigaDi, eChiave, daChiave, rigaChiave: (nome) => riga(daChiave(nome)?.r), gsNumero, soloClassi };
})();

window.creaPngPronti = function creaPngPronti(ctx) {
  const { esc, norm } = ctx;
  const P = window.PngPronti;
  const PASSO = 40;
  const filtri = { q: '', da: '', a: '', classe: '', razza: '', img: false };
  let quanti = PASSO, aperto = '';
  const segno = (v) => (Number(v) >= 0 ? '+' : '') + Number(v || 0);
  const CAR = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const unici = (l) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'it'));
  const testi = new Map(); // pagina → { sezioni } | { errore } già lette in questa sessione

  function cercaDi(x) { return x._cerca || Object.defineProperty(x, '_cerca', { value: norm([x.r[0], x.classe, x.razza, x.r[3], x.fonte].join(' ')) })._cerca; }
  function trovati() {
    const parole = norm(filtri.q.trim()).split(/\s+/).filter(Boolean);
    return P.tutti().filter((x) => {
      const gs = P.gsNumero(x.r[1]);
      return (!filtri.da || gs >= P.gsNumero(filtri.da)) && (!filtri.a || gs <= P.gsNumero(filtri.a))
        && (!filtri.classe || P.soloClassi(x).includes(filtri.classe)) && (!filtri.razza || x.razza === filtri.razza)
        && (!filtri.img || x.x.img) && parole.every((w) => cercaDi(x).includes(w));
    });
  }

  // ---- Blocco statistiche: con id i numeri diventano tasti da tirare ----
  function attacchi(testo, tira) {
    return esc(testo).replace(/([+-]\d+(?:\/[+-]\d+)*)(\s*\()(\d+d\d+(?:\s*[+-]\s*\d+)?)?/g, (t, bonus, par, danni) =>
      `${bonus.split('/').map((b) => tira(`1d20${b}`, 'colpire', b)).join('/')}${par}${danni ? tira(danni.replace(/\s/g, ''), 'danni', danni) : ''}`);
  }
  function blocco(x, nome) {
    const [, gs, pe, tipo, taglia, all, iniz, perc, ca, contatto, impr, pf, dv, ts, difese, vel, mischia, distanza, car, bab, bmc, dmc] = x.r;
    const e = x.x || {};
    const tira = (espr, cosa, testo) => `<button class="pp-tiro" data-azione="pp-tira" data-espr="${esc(espr)}" data-et="${esc(`${nome} · ${cosa}`)}" title="Tira ${esc(cosa)}: ${esc(espr)}">${testo}</button>`;
    const voce = (et, v) => (v ? `<div><b>${et}</b> ${v}</div>` : '');
    const abilita = esc(e.abilita || '').replace(/([^,;]+?)\s([+-]\d+)(?=[,;\s(]|$)/g, (t, n, b) => `${n} ${tira(`1d20${b}`, n.replace(/&[^;]+;/g, "'").trim(), b)}`);
    return `<div class="pp-blocco">
      <div class="pp-testa"><b>${esc(x.razza)} ${esc(x.classe)}</b> · GS ${esc(gs)} · ${Number(pe).toLocaleString('it-IT')} PE · ${esc(all)} · ${esc(taglia)} ${esc(tipo)}</div>
      ${voce('Iniziativa', tira(`1d20${segno(iniz)}`, 'iniziativa', segno(iniz)))}
      ${voce('Sensi', `${e.sensi ? `${esc(e.sensi.replace(/,\s*$/, ''))}; ` : ''}Percezione ${tira(`1d20${segno(perc)}`, 'Percezione', segno(perc))}`)}${voce('Aura', esc(e.aura || ''))}
      <h4>Difesa</h4>
      ${voce('CA', `${ca}, contatto ${contatto}, impreparato ${impr}${e.ca ? ` <small class="muto">(${esc(e.ca)})</small>` : ''}`)}
      ${voce('PF', `${pf} (${esc(dv)})`)}
      ${voce('Tiri salvezza', ['Tempra', 'Riflessi', 'Volontà'].map((k, i) => `${k} ${tira(`1d20${segno(ts[i])}`, k, segno(ts[i]))}`).join(', '))}
      ${voce('Difese', esc(difese))}
      <h4>Attacco</h4>
      ${voce('Velocità', esc(vel))}${voce('Mischia', attacchi(mischia, tira))}${voce('Distanza', attacchi(distanza, tira))}${voce('Attacchi speciali', esc(e.speciali || ''))}
      ${e.magie?.length ? `<div class="pp-magie">${e.magie.map((r) => (/—|:|LI \d/.test(r) ? `<div>${esc(r)}</div>` : `<div><b>${esc(r)}</b></div>`)).join('')}</div>` : ''}
      <h4>Statistiche</h4>
      <div class="pp-car">${CAR.map((k, i) => `<span><small>${k}</small> <b>${car[i] ?? '—'}</b></span>`).join('')}<span><small>BAB</small> <b>${segno(bab)}</b></span><span><small>BMC</small> <b>${segno(bmc)}</b></span><span><small>DMC</small> <b>${esc(dmc)}</b></span></div>
      ${voce('Talenti', esc(e.talenti || ''))}${voce('Abilità', abilita)}${voce('Linguaggi', esc(e.lingue || ''))}${voce('Qualità speciali', esc(e.qualita || ''))}
      ${voce('Dotazioni da combattimento', esc(e.dotazioni || ''))}${voce('Proprietà', esc(e.proprieta || ''))}${voce('Statistiche base', esc(e.base || ''))}
      <div class="muto">${esc(x.fonte || '')} · dati di <a href="https://golarion.altervista.org/wiki/${esc(ctx.paginaWiki(x.r[22]))}" target="_blank" rel="noopener">Golarion Insider ↗</a></div>
    </div>`;
  }
  const sezioniHtml = (l) => l.map((s) => `<h4>${esc(s.t)}</h4>${s.r.map((y) => `<p>${esc(y)}</p>`).join('')}`).join('');

  // ---- Tattiche, descrizione e illustrazione dalla pagina ----
  // Solo testo semplice: le sezioni dopo il blocco statistiche, senza i menu e il riquadro sul tipo di creatura
  function sezioniDi(doc) {
    const out = [];
    for (const h of doc.querySelectorAll('#mw-content-text h2')) {
      const t = h.textContent.replace(/\s+/g, ' ').trim();
      if (h.closest('.toccolours, .mw-collapsible, table') || /^(Difesa|Attacco|Statistiche|Indice)$/i.test(t)) continue;
      const r = [];
      for (let n = h.nextElementSibling; n && !/^(H1|H2|HR)$/.test(n.tagName); n = n.nextElementSibling) {
        if (n.matches('table, script, style')) continue;
        for (const el of n.matches('ul, ol') ? n.querySelectorAll('li') : [n]) {
          const copia = el.cloneNode(true);
          copia.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
          for (const y of copia.textContent.split('\n')) { const z = y.replace(/\s+/g, ' ').trim(); if (z && !/^Fonte:/.test(z)) r.push(z); }
        }
      }
      if (r.length) out.push({ t, r });
    }
    return out;
  }
  P.bloccoDi = (chiave) => { const x = P.daChiave(chiave); return x ? blocco(x, x.r[0]) : ''; };
  P.testoDi = (doc) => sezioniDi(doc).map((s) => [s.t.toUpperCase(), ...s.r].join('\n\n')).join('\n\n');
  async function leggi(x) {
    const pagina = x.r[22];
    if (testi.has(pagina)) return testi.get(pagina);
    let esito;
    try { esito = { sezioni: sezioniDi(new DOMParser().parseFromString(await ctx.wiki(ctx.paginaWiki(pagina), 'pf1'), 'text/html')) }; } catch (e) { esito = { errore: String(e?.message || e) }; }
    if (esito.sezioni) testi.set(pagina, esito); // gli errori si riprovano
    return esito;
  }
  const immagini = new Map();
  async function immagine(x) {
    const src = x.x?.img;
    if (!src) return '';
    if (!immagini.has(src)) {
      try { immagini.set(src, await ctx.riduci(await ctx.wikiImmagine(src, 'pf1'))); } catch { return ''; }
    }
    return immagini.get(src);
  }

  // ---- Elenco ----
  function scheda(c, x) {
    const k = x.r[22], su = aperto === k;
    return `<article class="pp-riga${su ? ' aperta' : ''}">
      <button class="pp-apri" data-azione="pp-apri" data-k="${esc(k)}" aria-expanded="${su}">
        <span class="pp-nome">${esc(x.r[0])}${x.x.img ? ' <span title="Ha l’illustrazione">🖼</span>' : ''}</span>
        <span class="pp-chi">${esc(x.razza)} · ${esc(x.classe)}</span>
        <span class="pp-num"><b>GS ${esc(x.r[1])}</b></span><span class="pp-num">CA ${esc(x.r[8])}</span><span class="pp-num">PF ${esc(x.r[11])}</span></button>
      <button class="btn-piccolo primario" data-azione="pp-aggiungi" data-k="${esc(k)}" data-campagna="${c.id}" title="Lo mette tra i PNG della campagna, con la sua scheda">+ PNG</button>
      ${su ? `<div class="pp-dettaglio">
        <div class="pf-riga"><label>Quanti <input type="number" class="mini pp-qta" min="1" max="30" value="1"></label>
          <button class="btn-piccolo" data-azione="pp-scontro" data-k="${esc(k)}" data-campagna="${c.id}" title="Entrano nello scontro come nemici, senza crearli tra i PNG">⚔ Allo scontro</button></div>
        ${x.x.img ? `<div class="pp-img" data-pp-img="${esc(k)}"></div>` : ''}
        ${blocco(x, x.r[0])}<div class="pp-testo" data-pp-testo="${esc(k)}"><p class="muto">Leggo tattiche e descrizione…</p></div></div>` : ''}
    </article>`;
  }
  function elenco(c) {
    const l = trovati(), visti = l.slice(0, quanti);
    return `<p class="muto pp-conta">${l.length === P.tutti().length ? `${l.length} PNG` : `${l.length} PNG su ${P.tutti().length}`}</p>
      ${visti.map((x) => scheda(c, x)).join('') || '<p class="muto">Nessun PNG con questi filtri.</p>'}
      ${l.length > visti.length ? `<button data-azione="pp-altri" data-campagna="${c.id}">Mostra altri ${Math.min(PASSO, l.length - visti.length)}</button>` : ''}`;
  }
  function vista(c) {
    const gs = unici(P.tutti().map((x) => x.r[1])).sort((a, b) => P.gsNumero(a) - P.gsNumero(b));
    const opz = (l, v, vuota) => `<option value="">${vuota}</option>${l.map((y) => `<option value="${esc(y)}"${y === v ? ' selected' : ''}>${esc(y)}</option>`).join('')}`;
    // I testi e l'illustrazione della riga aperta arrivano dopo il disegno
    setTimeout(completa, 0);
    return `<section class="pannello pp-cerca"><p class="muto pf-aiuto">I PNG del <b>Database PNG</b> di Golarion Insider, con la scheda già fatta: «+ PNG» lo aggiunge alla campagna, il nome apre la scheda. Tattiche e descrizioni si leggono nell'app del PC.</p>
      <div class="pp-filtri">
        <input type="search" id="pp-q" data-pp="q" value="${esc(filtri.q)}" placeholder="Cerca per nome, classe, razza o manuale…" aria-label="Cerca tra i PNG pronti">
        <label>GS da <select data-pp="da">${opz(gs, filtri.da, '—')}</select></label><label>a <select data-pp="a">${opz(gs, filtri.a, '—')}</select></label>
        <label>Classe <select data-pp="classe">${opz(unici(P.tutti().flatMap(P.soloClassi)), filtri.classe, 'tutte')}</select></label>
        <label>Razza <select data-pp="razza">${opz(unici(P.tutti().map((x) => x.razza)), filtri.razza, 'tutte')}</select></label>
        <label class="pf-chk"><input type="checkbox" data-pp="img"${filtri.img ? ' checked' : ''}> con illustrazione</label>
      </div></section>
      <div class="pp-elenco" data-campagna="${c.id}">${elenco(c)}</div>`;
  }
  function ridisegna() {
    const box = document.querySelector('.pp-elenco');
    const c = box && ctx.campagna(box.dataset.campagna);
    if (!c) return;
    box.innerHTML = elenco(c);
    completa();
  }
  async function completa() {
    const x = aperto && P.daChiave(`png:${aperto}`);
    if (!x) return;
    const trova = (attr) => [...document.querySelectorAll(`[${attr}]`)].find((el) => el.getAttribute(attr) === x.r[22]);
    immagine(x).then((url) => { const el = trova('data-pp-img'); if (el && url) el.innerHTML = `<img src="${url}" alt="${esc(x.r[0])}">`; });
    const t = await leggi(x), el = trova('data-pp-testo');
    if (!el) return;
    el.innerHTML = t.sezioni ? sezioniHtml(t.sezioni) : '<p class="muto">Tattiche e descrizione: qui non si possono leggere, apri la pagina di Golarion Insider con il link qui sopra.</p>';
  }
  document.addEventListener('input', (e) => {
    const k = e.target?.dataset?.pp;
    if (!k) return;
    filtri[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    quanti = PASSO;
    ridisegna();
  });

  // ---- Nella campagna ----
  // Una copia dei dati sul personaggio: resta sua anche su un altro dispositivo, dove l'elenco o la pagina non ci sono
  async function aggiungi(c, x) {
    const [img, t] = await Promise.all([immagine(x), leggi(x)]);
    const p = ctx.nuovo(c.id, x.r[0], 'PNG');
    p.ruolo = `${x.razza} ${x.classe} · GS ${x.r[1]}`;
    p.pronto = JSON.parse(JSON.stringify({ r: x.r, razza: x.razza, classe: x.classe, fonte: x.fonte, x: x.x }));
    if (t.sezioni?.length) p.pronto.testo = t.sezioni;
    if (img) p.immagine = img;
    ctx.salva();
    return p;
  }
  // Riquadro nella pagina del PNG, al posto della scheda automatica finché non la si vuole compilare
  function pannello(p) {
    const x = p.pronto;
    return `<section class="pannello" data-blocco="pronto"><h3>📚 Scheda pronta</h3>
      <div class="pf-riga"><button class="btn-piccolo" data-azione="pp-scheda" data-id="${p.id}" title="Per farlo crescere o cambiarlo: da quando ha una classe contano i numeri della scheda automatica">🛠 ${p.pronto.scheda ? 'Nascondi' : 'Compila'} la scheda automatica</button></div>
      ${blocco(x, p.nome)}${x.testo ? `<div class="pp-testo">${sezioniHtml(x.testo)}</div>` : ''}</section>`;
  }

  const azioni = {
    'pp-apri'(el) { aperto = aperto === el.dataset.k ? '' : el.dataset.k; ridisegna(); },
    'pp-altri'() { quanti += PASSO; ridisegna(); },
    async 'pp-aggiungi'(el) {
      const c = ctx.campagna(el.dataset.campagna), x = P.daChiave(`png:${el.dataset.k}`);
      if (!c || !x || el.disabled) return;
      el.disabled = true; // la lettura della pagina può durare un attimo: niente doppioni
      const p = await aggiungi(c, x);
      ctx.render();
      ctx.toast(`🎭 <b>${esc(p.nome)}</b> aggiunto ai PNG · <a href="#/personaggio/${p.id}">apri la scheda</a>`);
    },
    'pp-scontro'(el) {
      const c = ctx.campagna(el.dataset.campagna), x = P.daChiave(`png:${el.dataset.k}`);
      if (!c || !x) return;
      const n = ctx.alloScontro(c, { id: '', nome: x.r[0], mostro: `png:${x.r[22]}` }, el.closest('.pp-dettaglio')?.querySelector('.pp-qta')?.value || 1);
      ctx.toast(`⚔ ${n > 1 ? `${n} × ` : ''}<b>${esc(x.r[0])}</b> nello scontro · <a href="#/campagna/${c.id}/combattimento">apri il combattimento</a>`);
    },
    'pp-tira'(el) { ctx.tira(el.dataset.espr, el.dataset.et); },
    'pp-scheda'(el) {
      const p = ctx.personaggio(el.dataset.id);
      if (!p?.pronto) return;
      p.pronto.scheda = !p.pronto.scheda;
      ctx.salva();
      ctx.render();
    },
  };
  return { vista, pannello, azioni, aggiungi, trovati, filtri, quanti: () => P.tutti().length };
};
