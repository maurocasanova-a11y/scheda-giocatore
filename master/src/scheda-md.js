// Scheda in Markdown (.md): si parte dalla stessa vista da tavolo che si stampa (src/pf1.js e src/app.js), così il file
// ha le stesse sezioni e gli stessi numeri del PDF. Qui si legge quell'HTML e si riscrive come testo.
(function () {
  const VUOTI = new Set(['br', 'hr', 'img', 'input']);
  const NOMI = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
  const testoHtml = (t) => t.replace(/&(#?\w+);/g, (tutto, k) => NOMI[k] ?? (/^#\d+$/.test(k) ? String.fromCodePoint(+k.slice(1)) : tutto));
  // Albero minimo dell'HTML scritto dall'app: { tag, classi, figli } oppure stringhe
  function albero(html) {
    const radice = { tag: '', classi: [], figli: [] };
    const pila = [radice];
    const re = /<!--[^]*?-->|<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|[^">])*)>/gi;
    let da = 0;
    const testo = (t) => { if (t) pila[pila.length - 1].figli.push(testoHtml(t)); };
    for (const m of html.matchAll(re)) {
      testo(html.slice(da, m.index));
      da = m.index + m[0].length;
      if (!m[2]) continue;
      const tag = m[2].toLowerCase();
      if (m[1]) {
        const i = pila.map((x) => x.tag).lastIndexOf(tag);
        if (i > 0) pila.length = i;
        continue;
      }
      const nodo = { tag, classi: (/\sclass="([^"]*)"/.exec(m[3])?.[1] || '').split(/\s+/).filter(Boolean), figli: [] };
      pila[pila.length - 1].figli.push(nodo);
      if (!VUOTI.has(tag) && !/\/$/.test(m[3])) pila.push(nodo);
    }
    testo(html.slice(da));
    return radice;
  }
  const ha = (n, c) => typeof n !== 'string' && n.classi.includes(c);
  const fugge = (t) => t.replace(/[\\`*_[\]<>|]/g, '\\$&');
  const pulito = (t) => t.replace(/\s+/g, ' ').trim();
  const TASTI = ['tav-sp', 'chip-bonus'];
  const SALTA = ['no-stampa', 'gr-frontespizio', 'ritratto', 'tav-piede'];
  const daSaltare = (n) => SALTA.some((c) => ha(n, c)) || (n.tag === 'button' && !TASTI.some((c) => ha(n, c)) && !ha(n, 'pallino')) || ['img', 'input', 'svg', 'script', 'style'].includes(n.tag);
  const segna = (s, t) => { const x = t.trim(); return x ? `${/^\s/.test(t) ? ' ' : ''}${s}${x}${s}${/\s$/.test(t) ? ' ' : ''}` : t; };
  // Testo di una riga, con grassetti e corsivi; i pallini degli usi diventano «usati 1/4»
  function inLinea(n, semplice = false) {
    if (typeof n === 'string') return fugge(n.replace(/\s+/g, ' '));
    if (daSaltare(n) || ha(n, 'tav-desc')) return '';
    if (n.tag === 'br') return ' ';
    const palle = n.figli.filter((x) => ha(x, 'pallino'));
    if (palle.length) return ` usati ${palle.filter((x) => ha(x, 'pieno')).length}/${palle.length}`;
    const t = n.figli.map((x) => inLinea(x, semplice)).join('');
    if (semplice) return t;
    return ['b', 'strong'].includes(n.tag) ? segna('**', t) : ['i', 'em'].includes(n.tag) ? segna('*', t) : t;
  }
  const riga = (n, semplice) => pulito(inLinea(n, semplice));
  const parti = (n) => n.figli.map((x) => riga(x)).filter(Boolean).join(' · '); // pezzi affiancati nella pagina
  const senza = (n, ...classi) => ({ ...n, figli: n.figli.filter((x) => !classi.some((c) => ha(x, c))) });
  const trova = (n, prova, out = []) => { for (const x of n.figli || []) if (typeof x !== 'string') { if (prova(x)) out.push(x); else trova(x, prova, out); } return out; };
  const perClasse = (n, c) => trova(n, (x) => ha(x, c));
  const tabella = (testa, righe) => [`| ${testa.join(' | ')} |`, `|${testa.map(() => ' --- ').join('|')}|`, ...righe.map((r) => `| ${r.join(' | ')} |`)].join('\n');
  const coppia = (n) => { // «nome … valore»: il valore è l'ultimo <b>
    const b = n.figli.filter((x) => x.tag === 'b').pop();
    return [riga({ ...n, figli: n.figli.filter((x) => x !== b) }, true), b ? riga(b, true) : ''];
  };
  const descrizioni = (n, rientro = '  ') => perClasse(n, 'tav-desc').flatMap((d) => trova(d, (x) => x.tag === 'p')).map((p) => `\n\n${rientro}${riga(p)}`).join('');

  // gradi: true dove le abilità hanno i gradi (Pathfinder, Starfinder): chi non ne ha si segna, nel PDF è in grigio
  function converti(html, { gradi = false } = {}) {
    const out = [];
    let elenco = false; // le voci di elenco vicine stanno attaccate, il resto è separato da una riga vuota
    const blocco = (t) => { if (t) { out.push((out.length ? '\n\n' : '') + t); elenco = false; } };
    const voce = (t, rientro = '') => { if (t) { out.push((out.length ? (elenco ? '\n' : '\n\n') : '') + `${rientro}- ${t}`); elenco = true; } };
    const riquadro = (n) => {
      const titolo = perClasse(n, 'pf-etich')[0];
      blocco(`## ${titolo ? riga(titolo, true) : 'Combattimento'}`);
      for (const x of n.figli) {
        if (typeof x === 'string' || daSaltare(x) || ha(x, 'pf-etich')) continue;
        if (ha(x, 'tav-grande')) blocco(`**${riga(x, true)}**`);
        else if (ha(x, 'tav-car')) {
          const l = x.figli.filter((y) => y.tag === 'div').map((y) => [riga(y.figli.find((z) => z.tag === 'span') || '', true), riga(y.figli.find((z) => z.tag === 'b') || '', true), riga(y.figli.find((z) => z.tag === 'small') || '', true).replace(/^\(|\)$/g, '')]);
          blocco(tabella(['Caratteristica', 'Punteggio', 'Modificatore'], l));
        } else if (ha(x, 'tav-riga')) { const [k, v] = coppia(x); if (v) voce(`${k}: **${v}**`, ha(x, 'tav-sotto') ? '  ' : ''); }
        else voce(riga(x));
      }
    };
    const livello = (n) => {
      const sp = perClasse(n, 'tav-sp').map((x) => riga(x, true));
      const testa = parti(senza(n, 'tav-sp-lista'));
      voce(`${testa}${sp.length ? `: ${sp.join(', ')}` : ''}`);
    };
    const visita = (n) => {
      if (typeof n === 'string') { if (n.trim()) blocco(pulito(fugge(n))); return; }
      if (daSaltare(n)) return;
      if (ha(n, 'tav-testa')) {
        const [h1] = trova(n, (x) => x.tag === 'h1');
        blocco(`# ${h1 ? riga(h1, true) : 'Scheda'}`);
        const sotto = perClasse(n, 'muto')[0];
        if (sotto) blocco(segna('*', riga(sotto, true)));
      } else if (ha(n, 'tav-box')) riquadro(n);
      else if (ha(n, 'tav-bonus')) { const l = perClasse(n, 'attivo').map((x) => riga(x, true)); if (l.length) blocco(`**Bonus attivi:** ${l.join(', ')}`); }
      else if (/^h[1-6]$/.test(n.tag)) {
        const nota = n.figli.find((x) => x.tag === 'small');
        const t = riga({ ...n, figli: n.figli.filter((x) => x !== nota) }, true);
        const s = nota ? riga(nota, true).replace(/\s*·\s*nome in grigio.*$/, '') : '';
        blocco(`${'#'.repeat(+n.tag[1])} ${t}`);
        if (s) blocco(segna('*', s));
      } else if (n.tag === 'table') {
        const righe = trova(n, (x) => x.tag === 'tr').map((r) => r.figli.filter((x) => x.tag === 'td' || x.tag === 'th').map((x) => riga(x, true)));
        if (righe.length > 1) blocco(tabella(righe[0], righe.slice(1)));
      } else if (ha(n, 'tav-abil')) {
        // Vampiri: la categoria in piccolo accanto al nome va tra parentesi
        const [k, v] = coppia({ ...n, figli: n.figli.map((x) => (x.tag === 'span' ? { ...x, figli: x.figli.map((y) => (y.tag === 'small' ? { ...y, figli: ['(', ...y.figli, ')'] } : y)) } : x)) });
        voce(`${k.replace(/^○\s*/, '')}: **${v}**${gradi && ha(n, 'non-addestrata') ? ' (senza gradi)' : ''}`); }
      else if (ha(n, 'tav-inc-testa')) blocco(`### ${riga(n, true)}`);
      else if (ha(n, 'tav-liv')) livello(n);
      else if (ha(n, 'tav-slot')) { const [k, v] = coppia(n); voce(`${k}: **${v}**`); }
      else if (ha(n, 'tav-equip')) { for (const x of n.figli) if (x.tag === 'span') voce(riga(x)); }
      else if (ha(n, 'tav-energia') || ha(n, 'pf-riga')) voce(parti(n));
      else if (ha(n, 'tav-cap')) { const d = descrizioni(n); voce(riga(n) + d); if (d) elenco = false; }
      else if (ha(n, 'tav-libro-voce')) {
        const [b] = trova(n, (x) => x.tag === 'b');
        blocco(`#### ${b ? riga(b, true) : ''}`);
        blocco(segna('*', perClasse(senza(n, 'tav-libro-dati'), 'muto').map((x) => riga(x, true)).join(' ')));
        for (const x of perClasse(n, 'tav-libro-dati')) blocco(riga(x));
        const d = descrizioni(n, '').trim();
        if (d) blocco(d);
      } else n.figli.forEach(visita);
    };
    visita(albero(html));
    const testo = out.join('');
    // Legenda delle abilità solo se qualcuna è segnata (in Vampiri non succede)
    return /^- ● .*: \*\*/m.test(testo) ? testo : testo.replace(/\n\n\*● di classe[^\n]*\*(?=\n)/, '');
  }
  const nomeFile = (nome) => `${String(nome || 'scheda').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'scheda'} - scheda.md`;
  function documento(html, opzioni = {}, data = new Date()) {
    return `${converti(html, opzioni)}\n\n---\n\n*Cronache del Master · ${data.toLocaleDateString('it-IT')}*\n`;
  }
  globalThis.SchedaMd = { converti, documento, nomeFile };
})();
