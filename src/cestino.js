// Cestino: quello che si elimina resta recuperabile per 30 giorni, poi sparisce da solo.
// Sta nei dati come S.cestino = [{ id, quando, tipo, titolo, campagnaId, cosa, libero? }]; «cosa» contiene gli elementi tolti:
// { campagne, sessioni, personaggi, astronavi, regolamenti, combattenti: [{ campagnaId, cb }], scontri: [{ campagnaId, s }], scene: [{ campagnaId, s }], fogli: [{ campagnaId, s }], pagine: [{ di: 'campagna:id' | 'personaggio:id', posto, pagina }] }.
// Gli allegati delle sessioni restano nella cartella dei dati, quindi tornano anche loro.
(function () {
  const GIORNI = 30;
  const GIORNO = 86400000;
  const ELENCHI = ['campagne', 'sessioni', 'personaggi', 'astronavi', 'regolamenti'];
  const TIPI = { campagna: ['🗺', 'Campagna'], sessione: ['📜', 'Sessione'], personaggio: ['🧝', 'Personaggio'], astronave: ['🚀', 'Astronave'], regolamento: ['📚', 'Regolamento'], scontro: ['⚔', 'Scontro preparato'], scena: ['🎭', 'Scena'], foglio: ['📜', 'Immagine o documento'], pagina: ['📄', 'Pagina'] };
  const elenco = (S) => (Array.isArray(S.cestino) ? S.cestino : (S.cestino = []));

  function metti(S, { tipo, titolo, campagnaId = '', cosa }, id, ora = Date.now()) {
    const voce = { id, quando: ora, tipo, titolo: String(titolo || 'senza nome'), campagnaId, cosa };
    if (campagnaId && !cosa.campagne && !S.campagne.some((c) => c.id === campagnaId)) voce.libero = true; // scheda di un giocatore: la campagna non c'era già
    elenco(S).unshift(voce);
    return voce;
  }
  // Toglie quelle scadute; restituisce quante
  function pulisci(S, ora = Date.now()) {
    if (!Array.isArray(S.cestino)) return 0;
    const prima = S.cestino.length;
    S.cestino = S.cestino.filter((v) => v && v.cosa && ora - v.quando < GIORNI * GIORNO);
    return prima - S.cestino.length;
  }
  const giorniRimasti = (v, ora = Date.now()) => Math.max(1, Math.ceil((v.quando + GIORNI * GIORNO - ora) / GIORNO));

  // Dove deve tornare un elemento, se quel posto non c'è più: 'campagna' o 'personaggio' (vuoto = si può)
  function manca(S, v) {
    const c = v.cosa;
    const camp = (id) => !id || v.libero || S.campagne.some((x) => x.id === id) || (c.campagne || []).some((x) => x.id === id);
    if ([...(c.sessioni || []), ...(c.personaggi || [])].some((x) => !camp(x.campagnaId)) || [...(c.scontri || []), ...(c.scene || []), ...(c.fogli || [])].some((x) => !camp(x.campagnaId))) return 'campagna';
    for (const { di } of c.pagine || []) {
      const [tipo, id] = String(di).split(':');
      if (tipo === 'campagna' ? !camp(id) : !S.personaggi.some((x) => x.id === id)) return tipo;
    }
    return '';
  }
  function ripristina(S, id) {
    const v = elenco(S).find((x) => x.id === id);
    if (!v || manca(S, v)) return null;
    const aggiungi = (dove, x) => { if (!dove.some((y) => y.id === x.id)) dove.push(x); };
    for (const k of ELENCHI) for (const x of v.cosa[k] || []) aggiungi(S[k] = S[k] || [], x);
    for (const r of v.cosa.regolamenti || []) if (Array.isArray(S.tolti)) S.tolti = S.tolti.filter((x) => x !== r.id);
    for (const { campagnaId, cb } of v.cosa.combattenti || []) { const inc = S.campagne.find((c) => c.id === campagnaId)?.incontro; if (inc?.combattenti) aggiungi(inc.combattenti, cb); }
    for (const { campagnaId, s } of v.cosa.scontri || []) { const c = S.campagne.find((x) => x.id === campagnaId); if (c) aggiungi(c.scontri = c.scontri || [], s); }
    for (const { campagnaId, s } of v.cosa.scene || []) { const c = S.campagne.find((x) => x.id === campagnaId); if (c) { c.tavolo = c.tavolo || {}; aggiungi(c.tavolo.elenco = c.tavolo.elenco || [], s); } }
    for (const { campagnaId, s } of v.cosa.fogli || []) { const c = S.campagne.find((x) => x.id === campagnaId); if (c) { c.tavolo = c.tavolo || {}; aggiungi(c.tavolo.fogli = c.tavolo.fogli || [], s); } }
    for (const { di, posto, pagina } of v.cosa.pagine || []) {
      const [tipo, x] = String(di).split(':');
      const o = tipo === 'campagna' ? S.campagne.find((c) => c.id === x) : S.personaggi.find((p) => p.id === x);
      const lista = tipo === 'campagna' ? (o.lore = o.lore || []) : (o.documenti = o.documenti || []);
      if (!lista.some((y) => y.id === pagina.id)) lista.splice(Math.min(posto ?? lista.length, lista.length), 0, pagina);
    }
    S.cestino = S.cestino.filter((x) => x !== v);
    return v;
  }
  const quanti = (l, uno, tanti) => `${(l || []).length} ${(l || []).length === 1 ? uno : tanti}`;
  const peso = (v) => { const n = JSON.stringify(v.cosa).length; return n < 1e5 ? '' : `${(n / 1e6).toFixed(1).replace('.', ',')} MB`; };

  function vista(S, esc, ora = Date.now()) {
    const voci = Array.isArray(S.cestino) ? S.cestino : [];
    const righe = voci.map((v) => {
      const [ic, nome] = TIPI[v.tipo] || ['🗑', 'Elemento'];
      const m = manca(S, v);
      const camp = v.tipo === 'campagna' ? '' : S.campagne.find((c) => c.id === v.campagnaId)?.nome || voci.flatMap((x) => x.cosa.campagne || []).find((c) => c.id === v.campagnaId)?.nome || '';
      const dentro = v.tipo === 'campagna' ? `${quanti(v.cosa.sessioni, 'sessione', 'sessioni')}, ${quanti(v.cosa.personaggi, 'personaggio', 'personaggi')}` : camp;
      const g = giorniRimasti(v, ora);
      return `<div class="cest-riga"><span class="cest-ic" aria-hidden="true">${ic}</span><div class="cest-testo"><b>${esc(v.titolo)}</b> <small class="muto">${[nome, dentro, peso(v)].filter(Boolean).map(esc).join(' · ')}</small>
        <div class="muto">Eliminato il ${new Date(v.quando).toLocaleDateString('it-IT')} · ${g === 1 ? 'ultimo giorno' : `ancora ${g} giorni`}${m ? ` · <span class="oltre">prima ripristina ${m === 'campagna' ? 'la sua campagna' : 'il suo personaggio'}</span>` : ''}</div></div>
        <div class="cest-tasti"><button class="btn-piccolo" data-azione="cest-ripristina" data-id="${esc(v.id)}" ${m ? 'disabled' : ''}>↩ Ripristina</button><button class="btn-piccolo pericolo" data-azione="cest-via" data-id="${esc(v.id)}">Elimina per sempre</button></div></div>`;
    }).join('');
    return `<section class="pannello cestino" id="cestino"><h3>🗑 Cestino${voci.length ? ` <small class="muto">${voci.length}</small>` : ''}</h3>
      <p class="muto">Quello che elimini resta qui per ${GIORNI} giorni, poi sparisce da solo.</p>
      ${righe || '<p class="muto">Il cestino è vuoto.</p>'}
      ${voci.length > 1 ? '<div class="barra-azioni"><button class="pericolo" data-azione="cest-svuota">Svuota il cestino</button></div>' : ''}</section>`;
  }
  globalThis.Cestino = { GIORNI, metti, pulisci, giorniRimasti, manca, ripristina, vista };
})();
