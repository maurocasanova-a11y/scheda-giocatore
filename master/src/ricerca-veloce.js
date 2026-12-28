'use strict';
// Ricerca veloce (Ctrl+K): si scrive un nome e si salta a personaggi, sessioni, lore, pagine delle campagne;
// mostri, incantesimi, talenti e oggetti magici si aprono nella finestra informazioni, senza lasciare la pagina.
// Solo nella versione del master: non c'è nella scheda dei giocatori né sul secondo schermo.
window.RicercaVeloce = (() => {
  const MAX = 40;
  // Punteggio di un nome: comincia così 0, una parola comincia così 1, è dentro 2, solo negli alias 3; -1 non c'è
  function punti(voce, parole) {
    const { k, altro = '' } = voce;
    if (!parole.length) return 0;
    if (!parole.every((x) => k.includes(x) || altro.includes(x))) return -1;
    if (k.startsWith(parole.join(' '))) return 0;
    if (!parole.every((x) => k.includes(x))) return 3;
    return parole.every((x) => k.split(/[^a-z0-9]+/).some((y) => y.startsWith(x))) ? 1 : 2;
  }
  // Le voci migliori: prima il nome più vicino, poi le proprie cose, poi il regolamento della campagna aperta
  function cerca(voci, q, norm, sistema = '') {
    const parole = norm(q).split(/\s+/).filter(Boolean);
    if (!parole.length) return voci.filter((v) => v.subito).slice(0, MAX);
    const out = [];
    for (const v of voci) {
      const p = punti(v, parole);
      if (p >= 0) out.push([(v.mio && p === 3 ? 0.5 : p) * 10 + (v.mio ? (v.qui ? 0 : 1) : !sistema || v.sistema === sistema ? 3 : 14), v]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1].k.length - b[1].k.length || a[1].k.localeCompare(b[1].k)).slice(0, MAX).map((x) => x[1]);
  }

  // ctx: { S(), esc, norm, campagna(id), fmtData, titoloSessione, schedeCampagna, sistemaDi, qui(), azioni, apriInfo, fatto, blocchiTesto, incantesimiPf1 }
  function crea(ctx) {
    const { esc, norm } = ctx;
    let catalogo = null, voci = [], trovate = [], scelta = 0, box = null, primaFuoco = null;
    const voce = (tipo, nome, x) => ({ tipo, nome: String(nome), k: norm(String(nome)), ...x });
    const SIGLA = { pf1: 'Pathfinder', dnd: 'D&D', sf: 'Starfinder' };

    // Cataloghi delle regole: non cambiano, si preparano la prima volta
    function preparaCatalogo() {
      const out = [];
      const mostri = (lista, sistema) => { for (const m of lista || []) out.push(voce('Mostro', m[0], { sotto: `GS ${m[1]} · ${SIGLA[sistema]}`, sistema, az: 'inc-info-mostro', dati: { nome: m[0], sistema } })); };
      mostri([...(window.PF1_MOSTRI || []), ...(window.PF1_MOSTRI_EXTRA || [])], 'pf1');
      mostri(window.DND_MOSTRI, 'dnd');
      mostri(window.SF_ALIENI, 'sf');
      for (const x of window.PF1_PNG || []) if (Array.isArray(x.r)) out.push(voce('PNG pronto', x.r[0], { sotto: `GS ${x.r[1]} · Pathfinder`, sistema: 'pf1', az: 'inc-info-mostro', dati: { nome: 'png:' + x.r[22], sistema: 'pf1' } }));
      for (const v of ctx.incantesimiPf1?.values() || []) out.push(voce('Incantesimo', v.nome, { sotto: `${v.scuola || ''} · Pathfinder`, sistema: 'pf1', az: 'pf1-info-inc', dati: { nome: v.nome } }));
      for (const r of window.DND_CONTENUTI?.incantesimi || []) out.push(voce('Incantesimo', r[0], { sotto: `${r[1] ? `${r[1]}° livello` : 'trucchetto'} · ${r[2]} · D&D`, sistema: 'dnd', fai: () => incDnd(r) }));
      for (const r of window.SF_CONTENUTI?.incantesimi || []) out.push(voce('Incantesimo', r[0], { sotto: `${r[4]} · Starfinder`, sistema: 'sf', fai: () => incSf(r) }));
      for (const t of window.PF1_TALENTI?.voci || []) out.push(voce('Talento', t.nome || t[0], { sotto: 'Pathfinder', sistema: 'pf1', az: 'pf1-info-talento', dati: { nome: t.nome || t[0] } }));
      for (const o of window.PF1_OGGETTI || []) out.push(voce('Oggetto magico', o[0], { sotto: `${o[3]} · Pathfinder`, sistema: 'pf1', az: 'pf1-info-oggetto', dati: { nome: o[0] } }));
      return out;
    }
    const testoPagina = (doc) => ctx.blocchiTesto(doc).filter((r) => r.length > 60).slice(0, 10).join('\n\n');
    const fatti = (l) => `<div class="info-fatti">${l.map(([e, x]) => ctx.fatto(e, x)).join('')}</div>`;
    const incDnd = (r) => ctx.apriInfo(r[0], fatti([['Livello', r[1] ? `${r[1]}°${r[8] ? ' (rituale)' : ''}` : 'Trucchetto'], ['Scuola', r[2]], ['Tempo di lancio', r[3]], ['Gittata', r[4]], ['Componenti', r[5]], ['Durata', r[6]], ['Classi', String(r[9]).replace(/,/g, ', ')]]),
      String(r[10] || '').replace(/ /g, '_'), testoPagina, r[10] ? 'dnd' : '');
    const incSf = (r) => ctx.apriInfo(r[0], fatti([['Livello', [['Mistico', r[1]], ['Tecnomante', r[2]], ['Stregone del velo', r[3]]].filter((x) => x[1] !== '').map((x) => x.join(' ')).join(', ')], ['Scuola', r[4]], ['Tempo di lancio', r[5]], ['Gittata', r[6]], ['Durata', r[7]], ['Tiro salvezza', r[8]], ['Resistenza agli incantesimi', r[9]]]),
      String(r[10] || r[0]).replace(/ /g, '_'), testoPagina, 'sf');

    // Le cose del master, rilette a ogni apertura
    function mie() {
      const S = ctx.S(), qui = ctx.qui(), out = [];
      const nomeCamp = (id) => (ctx.campagna(id)?.perGiocatore ? 'Schede Giocatore' : ctx.campagna(id)?.nome || '');
      for (const c of S.campagne) {
        if (c.perGiocatore) continue; // raccolta delle Schede Giocatore
        const x = { mio: true, qui: c.id === qui, sotto: c.nome };
        out.push(voce('Campagna', c.nome, { ...x, sotto: '', href: `#/campagna/${c.id}` }));
        for (const [k, nome, intero] of ctx.schedeCampagna(c)) out.push(voce('Pagina', String(intero || nome).replace(/ \(\d+\)$/, ''), { ...x, altro: norm(c.nome), href: `#/campagna/${c.id}/${k}`, subito: x.qui }));
        for (const pg of c.lore || []) out.push(voce('Lore', pg.titolo || 'Senza titolo', { ...x, href: `#/campagna/${c.id}/lore/${pg.id}` }));
      }
      for (const p of S.personaggi) {
        const x = { mio: true, qui: p.campagnaId === qui };
        out.push(voce(p.tipo || 'PNG', p.nome || 'Senza nome', { ...x, sotto: [nomeCamp(p.campagnaId), p.ruolo].filter(Boolean).join(' · '), altro: norm([p.alias, p.giocatore, p.ruolo].filter(Boolean).join(' ')), href: `#/personaggio/${p.id}`, pg: p.id, subito: x.qui && p.tipo === 'PG' }));
      }
      for (const s of S.sessioni) out.push(voce('Sessione', `#${s.numero} ${ctx.titoloSessione(s)}`, { mio: true, qui: s.campagnaId === qui, sotto: [nomeCamp(s.campagnaId), ctx.fmtData(s.data)].filter(Boolean).join(' · '), href: `#/sessione/${s.id}` }));
      for (const [nome, href] of [['Campagne', '#/campagne'], ['Schede Giocatore', '#/schede'], ['Tiradadi', '#/dadi'], ['Biblioteca', '#/fonti'], ['Archivio', '#/archivio'], ['Impostazioni', '#/impostazioni'], ['Help', '#/help']]) out.push(voce('Pagina', nome, { mio: true, sotto: '', href, subito: !qui }));
      return out.sort((a, b) => (b.tipo === 'PG') - (a.tipo === 'PG'));
    }

    // Mostro del regolamento della campagna aperta: si può mandare subito nello scontro
    const daScontro = (v) => { const c = ctx.aggiungi && ctx.campagna(ctx.qui()); return !!c && (v.pg ? v.qui && v.tipo === 'Mostro' : v.az === 'inc-info-mostro' && v.sistema === ctx.sistemaDi(c)); };
    function allaBattaglia(i) {
      const v = trovate[i];
      if (!v || !daScontro(v)) return;
      try { ctx.aggiungi(ctx.campagna(ctx.qui()), v); } catch (e) { ctx.toast?.(esc(e.message), 'errore'); return; }
      v.messi = (v.messi || 0) + 1;
      const b = box?.querySelector(`[data-rv-piu="${i}"]`);
      if (b) b.textContent = `⚔ aggiunto${v.messi > 1 ? ` ×${v.messi}` : ''}`;
    }
    const righe = () => trovate.map((v, i) => `<div class="rv-riga"><button type="button" role="option" id="rv-${i}" class="rv-voce${i === scelta ? ' scelta' : ''}" aria-selected="${i === scelta}" data-rv="${i}">
        <span class="rv-tipo">${esc(v.tipo)}</span><b>${esc(v.nome)}</b><small class="muto">${esc(v.sotto || '')}</small></button>${daScontro(v) ? `<button type="button" class="btn-piccolo rv-piu" data-rv-piu="${i}" title="Aggiungilo al combattimento della campagna (Ctrl+Invio)">⚔ Allo scontro</button>` : ''}</div>`).join('');
    function disegna() {
      const q = box.querySelector('input').value;
      const c = ctx.campagna(ctx.qui());
      trovate = cerca(voci, q, norm, c ? ctx.sistemaDi(c) : '');
      scelta = 0;
      box.querySelector('.rv-elenco').innerHTML = righe() || `<p class="muto rv-vuoto">Nessun nome con «${esc(q.trim())}». <a href="#/cerca?q=${encodeURIComponent(q.trim())}">Cercalo nei testi</a></p>`;
      attiva();
    }
    function attiva() {
      box.querySelectorAll('.rv-voce').forEach((b, i) => { b.classList.toggle('scelta', i === scelta); b.setAttribute('aria-selected', i === scelta); });
      box.querySelector('input').setAttribute('aria-activedescendant', trovate.length ? `rv-${scelta}` : '');
      box.querySelector('.rv-voce.scelta')?.scrollIntoView({ block: 'nearest' });
    }
    function chiudi(rimetti = true) {
      if (!box) return;
      box.remove();
      box = null;
      if (rimetti && primaFuoco?.isConnected) primaFuoco.focus({ preventScroll: true });
    }
    function vai(v) {
      if (!v) return;
      chiudi(false);
      if (v.href) location.hash = v.href;
      else if (v.fai) v.fai();
      else ctx.azioni[v.az]?.({ dataset: v.dati });
    }
    function apri() {
      if (box) { chiudi(); return; }
      if (!ctx.S()) return;
      // sopra un'altra finestra (ritaglio, backup, conferme…) no; sopra le informazioni sì
      if (document.querySelector('.rit-fondo, dialog[open], [role="dialog"]:not(.info-box):not(.tasti-box)')) return;
      primaFuoco = document.activeElement;
      catalogo = catalogo || preparaCatalogo();
      voci = [...mie(), ...catalogo];
      box = document.createElement('div');
      box.id = 'ricerca-veloce';
      box.innerHTML = `<div class="rv-box" role="dialog" aria-label="Ricerca veloce">
        <input type="search" role="combobox" aria-expanded="true" aria-controls="rv-elenco" placeholder="Nome di un PG, mostro, incantesimo, sessione…" autocomplete="off" spellcheck="false">
        <div class="rv-elenco" id="rv-elenco" role="listbox"></div>
        <div class="rv-piede muto"><kbd>↑ ↓</kbd> scorre <kbd>Invio</kbd> apre ${ctx.aggiungi && ctx.campagna(ctx.qui()) ? '<kbd>Ctrl+Invio</kbd> mette il mostro nello scontro ' : ''}<kbd>Esc</kbd> chiude</div></div>`;
      document.body.appendChild(box);
      const campo = box.querySelector('input');
      campo.addEventListener('input', (e) => { e.stopPropagation(); disegna(); });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { scelta = trovate.length ? (scelta + (e.key === 'ArrowDown' ? 1 : -1) + trovate.length) % trovate.length : 0; attiva(); }
        else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.target.dataset?.rvPiu)) allaBattaglia(Number(e.target.dataset?.rvPiu ?? e.target.dataset?.rv ?? scelta));
        else if (e.key === 'Enter' && !e.target.closest('a')) vai(trovate[e.target.dataset?.rv ?? scelta]);
        else if (e.key === 'Escape') chiudi();
        else return;
        e.preventDefault();
        e.stopPropagation();
      });
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rv]'), piu = e.target.closest('[data-rv-piu]');
        if (piu) { e.stopPropagation(); allaBattaglia(Number(piu.dataset.rvPiu)); } else if (b) { e.stopPropagation(); vai(trovate[Number(b.dataset.rv)]); } else if (e.target === box) chiudi(); else if (e.target.closest('a')) setTimeout(() => chiudi(false));
      });
      disegna();
      campo.focus();
    }
    function tasto(e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== 'k') return;
      e.preventDefault();
      apri();
    }
    return { apri, chiudi, tasto, voci: () => [...mie(), ...(catalogo = catalogo || preparaCatalogo())] };
  }
  return { crea, cerca, punti };
})();
