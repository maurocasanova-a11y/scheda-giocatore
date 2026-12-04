'use strict';
// Allegati del diario: immagini e documenti di una sessione, in s.allegati = [{ id, nome, tipo: 'immagine' | 'documento', est, dim, file | dati, mini }].
// Nell'app per PC il file sta nella cartella dei dati (file = nome, vedi allegati.js nella cartella del programma) e nei dati resta solo
// la miniatura; su tablet e nel browser, dove la cartella non c'è, il contenuto sta nei dati stessi (dati = data URL).
window.creaAllegati = function creaAllegati(ctx) {
  const { esc, uid } = ctx;
  const IMMAGINI = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
  const TIPI = { pdf: ['📕', 'PDF', 'application/pdf'], doc: ['📘', 'Word', 'application/msword'], docx: ['📘', 'Word', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], odt: ['📘', 'Testo', ''], rtf: ['📘', 'Testo', ''],
    txt: ['📄', 'Testo', 'text/plain'], md: ['📄', 'Testo', 'text/plain'], xls: ['📗', 'Excel', ''], xlsx: ['📗', 'Excel', ''], ods: ['📗', 'Foglio', ''], csv: ['📗', 'Foglio', 'text/csv'], ppt: ['📙', 'PowerPoint', ''], pptx: ['📙', 'PowerPoint', ''], odp: ['📙', 'Presentazione', ''], epub: ['📚', 'Libro', ''] };
  const ponte = () => (window.gdr?.allegatoSalva ? window.gdr : null);
  const est = (nome) => (String(nome).match(/\.([^.]+)$/)?.[1] || '').toLowerCase();
  const peso = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const immagineOk = (x) => (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x || '') ? x : '');
  const motivo = (e) => esc(String(e?.message || e).replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, ''));
  // Senza la cartella sul disco tutto pesa sui dati: nel browser lo spazio è poco
  const limite = () => (window.gdr?.tablet && !window.gdr.web ? 5 : 1) * 1048576;
  const leggi = (file) => new Promise((ok, ko) => { const l = new FileReader(); l.onload = () => ok(l.result); l.onerror = () => ko(new Error('Impossibile leggere il file')); l.readAsDataURL(file); });

  // ---- Disegno ----
  function sezione(s, modifica) {
    const a = (x) => `data-id="${esc(s.id)}" data-al="${esc(x.id)}"`;
    const l = s.allegati || [];
    const nome = (x) => (modifica ? `<input value="${esc(x.nome)}" maxlength="120" aria-label="Nome dell'allegato" data-al-nome ${a(x)}>` : `<span class="al-nome">${esc(x.nome)}</span>`);
    const via = (x) => (modifica ? `<button class="btn-x" data-azione="al-via" ${a(x)} title="Togli l'allegato">×</button>` : '');
    const immagini = l.filter((x) => x.tipo === 'immagine').map((x) => `<figure class="al-immagine"><button type="button" class="al-apri" data-azione="al-vedi" ${a(x)} title="Ingrandisci"><img src="${immagineOk(x.mini) || immagineOk(x.dati)}" alt="${esc(x.nome)}"></button><figcaption>${nome(x)}${via(x)}</figcaption></figure>`).join('');
    const documenti = l.filter((x) => x.tipo !== 'immagine').map((x) => `<div class="al-documento"><span class="al-icona">${TIPI[x.est]?.[0] || '📄'}</span><div class="al-dati">${nome(x)}<small class="muto">${TIPI[x.est]?.[1] || esc(x.est)} · ${peso(x.dim)}</small></div><button class="btn-piccolo" data-azione="al-vedi" ${a(x)}>Apri</button>${via(x)}</div>`).join('');
    return `<section class="pannello allegati" data-allegati="${esc(s.id)}" ${modifica ? 'data-al-modifica' : ''}>
      <div class="pf-riga"><h3>📎 Immagini e documenti${l.length ? ` <small class="muto">${l.length}</small>` : ''}</h3><button type="button" class="btn-piccolo" data-azione="al-aggiungi" data-id="${esc(s.id)}">+ Aggiungi</button></div>
      ${immagini ? `<div class="al-immagini">${immagini}</div>` : ''}${documenti ? `<div class="al-documenti">${documenti}</div>` : ''}
      <div class="muto al-aiuto">${l.length ? '' : 'Mappe, ritratti, lettere, PDF, Word, Excel… '}Puoi anche trascinare qui i file${modifica ? ' o incollare un\'immagine mentre scrivi (Ctrl+V)' : ''}.</div></section>`;
  }
  // Solo questa parte della pagina: il testo che si sta scrivendo non si tocca
  function aggiorna(s) {
    const b = [...document.querySelectorAll('[data-allegati]')].find((x) => x.dataset.allegati === s.id);
    if (b) b.outerHTML = sezione(s, b.dataset.alModifica !== undefined);
  }

  // ---- Aggiungere ----
  async function nuovo(file) {
    const nomeFile = file.name || 'immagine.png', e = est(nomeFile), immagine = IMMAGINI.includes(e);
    if (!immagine && !TIPI[e]) throw new Error('tipo di file non ammesso (immagini, PDF, Word, Excel, PowerPoint, testo)');
    const x = { id: uid(), nome: nomeFile.replace(/\.[^.]+$/, ''), tipo: immagine ? 'immagine' : 'documento', est: e, dim: file.size };
    if (file.size > 100 * 1048576) throw new Error('troppo grande (massimo 100 MB)');
    const p = ponte();
    if (immagine) x.mini = await ctx.riduciImmagine(file, 420); // dice anche se non è davvero un'immagine
    if (p) x.file = await p.allegatoSalva(nomeFile, new Uint8Array(await file.arrayBuffer()));
    else if (immagine) { x.dati = await ctx.riduciImmagine(file, limite() > 1048576 ? 1600 : 1200); delete x.mini; } else {
      if (file.size > limite()) throw new Error(`troppo grande per questo dispositivo (massimo ${peso(limite())}): aggiungilo dal PC`);
      x.dati = await leggi(file);
    }
    return x;
  }
  async function aggiungi(id, files) {
    let quanti = 0;
    const errori = [];
    for (const f of files) {
      try {
        const x = await nuovo(f);
        const s = ctx.sessione(id); // la sessione può essere cambiata mentre si leggeva il file
        if (!s) return;
        (s.allegati = s.allegati || []).push(x);
        quanti++;
      } catch (e) { errori.push(`${esc(f.name || 'file')}: ${motivo(e)}`); }
    }
    const s = ctx.sessione(id);
    if (quanti && s) { ctx.salva(); aggiorna(s); }
    if (errori.length) ctx.toast(`⚠ ${errori.join('<br>')}`, 'errore');
    else if (quanti) ctx.toast(`📎 ${quanti === 1 ? 'Aggiunto 1 allegato' : `Aggiunti ${quanti} allegati`}`);
  }

  // ---- Vedere ----
  const chiudi = () => { const o = document.getElementById('al-visore'); if (o) o.remove(); return !!o; };
  async function vedi(s, x) {
    const l = s.allegati.filter((y) => y.tipo === 'immagine'), i = l.indexOf(x), gira = (d) => l[(i + d + l.length) % l.length].id;
    chiudi();
    const o = document.createElement('div');
    o.id = 'al-visore';
    o.innerHTML = `<img src="${immagineOk(x.dati) || immagineOk(x.mini)}" alt="${esc(x.nome)}"><div class="al-visore-barra">${l.length > 1 ? `<button data-azione="al-vedi" data-id="${esc(s.id)}" data-al="${gira(-1)}" data-verso="-1" title="Precedente">←</button>` : ''}<b>${esc(x.nome)}</b>${l.length > 1 ? `<button data-azione="al-vedi" data-id="${esc(s.id)}" data-al="${gira(1)}" data-verso="1" title="Successiva">→</button>` : ''}<button data-azione="al-chiudi">Chiudi</button></div>`;
    o.addEventListener('click', (e) => { if (e.target === o) chiudi(); });
    document.body.appendChild(o);
    if (!x.file || (!ponte() && x.dati)) return;
    try {
      if (!ponte()) throw new Error('l\'originale è sul PC: qui c\'è solo la miniatura');
      const intera = immagineOk(await ponte().allegatoImmagine(x.file));
      if (intera) o.querySelector('img').src = intera;
    } catch (e) { ctx.toast(`⚠ ${esc(x.nome)}: ${motivo(e)}`, 'errore'); }
  }
  async function apri(x) {
    if (x.file && ponte()) {
      try { await ponte().allegatoApri(x.file); return; } catch (e) { if (!x.dati) throw e; }
    } else if (!x.dati) throw new Error('il documento è sul PC: aprilo da lì');
    // Tablet e browser: il documento si salva tra i file scaricati, o si condivide
    const b = atob(String(x.dati).split(',')[1] || '');
    const f = new File([Uint8Array.from(b, (c) => c.charCodeAt(0))], `${x.nome}.${x.est}`, { type: TIPI[x.est]?.[2] || 'application/octet-stream' });
    if (window.gdr?.tablet && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: x.nome }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // Backup del PC aperto su tablet o nel browser: gli allegati entrano nei dati, finché ci stanno. Restituisce quanti restano fuori
  async function incorpora(d, zip, occupati = 0) {
    let spazio = (window.gdr?.tablet && !window.gdr.web ? 60e6 : 4.2e6) - occupati - JSON.stringify(d).length, fuori = 0;
    for (const s of d.sessioni || []) {
      for (const x of s.allegati || []) {
        if (!x.file || x.dati) continue;
        try {
          const b = await zip.estrai(`allegati/${x.file}`);
          if (x.tipo !== 'immagine' && b.length > limite()) throw new Error('troppo grande');
          const f = new File([b], x.file), dati = x.tipo === 'immagine' ? await ctx.riduciImmagine(f, limite() > 1048576 ? 1600 : 1200) : await leggi(f);
          if (dati.length > spazio) throw new Error('non c\'è posto');
          x.dati = dati;
          spazio -= dati.length;
        } catch { fuori++; }
      }
    }
    return fuori;
  }

  const daEl = (el) => { const s = ctx.sessione(el.dataset.id); return { s, x: (s?.allegati || []).find((y) => y.id === el.dataset.al) }; };
  const azioni = {
    'al-aggiungi'(el) {
      const i = document.createElement('input'), id = el.dataset.id;
      i.type = 'file';
      i.multiple = true;
      i.accept = [...IMMAGINI, ...Object.keys(TIPI)].map((e) => `.${e}`).join(',');
      i.addEventListener('change', () => aggiungi(id, [...(i.files || [])]));
      i.click();
    },
    async 'al-vedi'(el) {
      const { s, x } = daEl(el);
      if (!x) return;
      if (x.tipo === 'immagine') { await vedi(s, x); return; }
      try { await apri(x); } catch (e) { ctx.toast(`⚠ ${esc(x.nome)}: ${motivo(e)}`, 'errore'); }
    },
    'al-chiudi'() { chiudi(); },
    async 'al-via'(el) {
      const { s, x } = daEl(el);
      if (!x || !confirm(`Togliere «${x.nome}» dalla sessione?${x.file && ponte() ? '\nIl file va nel Cestino di Windows.' : ''}`)) return;
      try { if (x.file && ponte()) await ponte().allegatoVia(x.file); } catch (e) { ctx.toast(`⚠ Il file è rimasto nella cartella degli allegati: ${motivo(e)}`, 'errore'); }
      s.allegati = s.allegati.filter((y) => y !== x);
      ctx.salva();
      aggiorna(s);
    },
  };
  // File trascinati sulla pagina della sessione, immagini incollate mentre si scrive, tasti del visore
  const conFile = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  const qui = () => document.querySelector('[data-allegati]');
  document.addEventListener('dragover', (e) => { if (!conFile(e) || !qui()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; qui().classList.add('al-sopra'); });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) qui()?.classList.remove('al-sopra'); });
  document.addEventListener('drop', (e) => { const q = qui(); if (!conFile(e) || !q) return; e.preventDefault(); q.classList.remove('al-sopra'); aggiungi(q.dataset.allegati, [...e.dataTransfer.files]); });
  document.addEventListener('paste', (e) => {
    const q = qui(), f = [...(e.clipboardData?.files || [])];
    // Da Word si incolla testo con un'immagine del testo: in quel caso conta il testo
    if (!q || !f.length || e.clipboardData.getData('text/plain')) return;
    e.preventDefault();
    aggiungi(q.dataset.allegati, f);
  });
  document.addEventListener('keydown', (e) => {
    const o = document.getElementById('al-visore');
    if (!o) return;
    if (e.key === 'Escape') chiudi();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') o.querySelector(`[data-verso="${e.key === 'ArrowLeft' ? -1 : 1}"]`)?.click();
  });
  return {
    sezione, azioni, aggiungi, incorpora,
    input(el) {
      if (el.dataset.alNome === undefined) return false;
      const { x } = daEl(el);
      if (x) { x.nome = el.value; ctx.salva(); }
      return true;
    },
  };
};
