'use strict';
// Da un file (immagine, PDF, Word, testo) alle immagini delle sue pagine, da mostrare ai giocatori (src/fogli.js).
// Tutto avviene in questo computer. PDF.js e mammoth (in src/librerie) si caricano solo quando servono.
window.PagineDocumento = (function () {
  const IMMAGINI = ['png', 'jpg', 'jpeg', 'webp', 'gif'], TESTI = ['docx', 'doc', 'txt', 'md'];
  const LATO = 1600, QUALITA = 0.82, MASSIMO = 100 * 1048576;
  const est = (nome) => (String(nome).match(/\.([^.]+)$/)?.[1] || '').toLowerCase();
  const accetta = [...IMMAGINI, 'pdf', ...TESTI].map((e) => `.${e}`).join(',');
  const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // «1-3, 7» → [1, 2, 3, 7], solo pagine che ci sono, nell'ordine scritto
  function scelte(testo, totale) {
    const out = [];
    for (const m of String(testo || '').matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) {
      const a = Number(m[1]), b = Math.min(Number(m[2] || m[1]), totale);
      for (let i = Math.max(1, a); i <= b; i++) if (!out.includes(i)) out.push(i);
    }
    return out;
  }

  // ---- Testi: righe, titoli ed elenchi di Markdown; il resto è un paragrafo per riga ----
  function daTesto(testo, md) {
    const stile = (s) => (md ? escH(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[*_](.+?)[*_](?=$|[\s).,;:!?])/g, '$1<i>$2</i>') : escH(s));
    return String(testo).replace(/^\uFEFF/, '').split(/\r\n?|\n/).map((r) => {
      const t = r.trim();
      if (!t) return '';
      const h = md && t.match(/^(#{1,4})\s+(.*)$/);
      if (h) return `<h${h[1].length}>${stile(h[2])}</h${h[1].length}>`;
      const li = t.match(/^[-•*]\s+(.*)$/);
      return li ? `<li>${stile(li[1])}</li>` : md && t.startsWith('>') ? `<blockquote><p>${stile(t.replace(/^>\s*/, ''))}</p></blockquote>` : `<p>${stile(t)}</p>`;
    }).join('');
  }
  // I file di testo di Windows non sono sempre in UTF-8
  function decodifica(byte) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(byte); } catch { return new TextDecoder('windows-1252').decode(byte); }
  }

  // ---- HTML → blocchi { tipo, pezzi: [{ t, b, i }] } o { tipo: 'img', src } ----
  function blocchi(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html'), out = [];
    let ora = null, tipo = 'p';
    const chiudi = () => { if (ora?.pezzi.some((x) => x.t.trim())) out.push(ora); ora = null; };
    const giro = (n, b, i) => {
      if (n.nodeType === 3) { if (!ora) ora = { tipo, pezzi: [] }; ora.pezzi.push({ t: n.data.replace(/\s+/g, ' '), b, i }); return; }
      if (n.nodeType !== 1) return;
      const k = n.tagName.toLowerCase();
      if (['script', 'style'].includes(k)) return;
      if (k === 'img') { chiudi(); if (/^data:image\//.test(n.getAttribute('src') || '')) out.push({ tipo: 'img', src: n.getAttribute('src') }); return; }
      if (k === 'br') { const t = ora?.tipo || tipo; chiudi(); ora = { tipo: t, pezzi: [], attaccato: true }; return; }
      const blocco = /^(p|h[1-6]|li|tr|blockquote|div|table|ul|ol)$/.test(k), era = tipo;
      if (blocco) { chiudi(); if (/^h[1-6]$/.test(k)) tipo = `h${Math.min(3, Number(k[1]))}`; else if (k === 'li') tipo = 'li'; else if (k === 'blockquote') tipo = 'cit'; }
      if ((k === 'td' || k === 'th') && ora) ora.pezzi.push({ t: '  ·  ', b: false, i: false });
      for (const x of n.childNodes) giro(x, b || k === 'b' || k === 'strong' || k === 'th', i || k === 'i' || k === 'em');
      if (blocco) { chiudi(); tipo = era; }
    };
    for (const x of doc.body.childNodes) giro(x, false, false);
    chiudi();
    return out;
  }
  // ---- Blocchi → pagine disegnate come un foglio scritto ----
  const F = { L: 1130, A: 1600, M: 105 };
  const CORPI = { p: 32, li: 32, cit: 32, h1: 56, h2: 44, h3: 37 };
  const caricaImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  async function disegna(html) {
    const pagine = [];
    let k, g, y;
    const nuova = () => {
      k = document.createElement('canvas'); k.width = F.L; k.height = F.A;
      g = k.getContext('2d');
      g.fillStyle = '#f5ebd3'; g.fillRect(0, 0, F.L, F.A);
      g.strokeStyle = '#b99a5b'; g.lineWidth = 3; g.strokeRect(36, 36, F.L - 72, F.A - 72);
      g.textBaseline = 'alphabetic';
      y = F.M;
      pagine.push(k);
    };
    nuova();
    for (const b of blocchi(html)) {
      if (b.tipo === 'img') {
        const i = await caricaImg(b.src);
        if (!i?.naturalWidth) continue;
        const f = Math.min(1.5, (F.L - F.M * 2) / i.naturalWidth, (F.A - F.M * 2) / i.naturalHeight), w = i.naturalWidth * f, h = i.naturalHeight * f;
        if (y + h > F.A - F.M) nuova();
        g.drawImage(i, (F.L - w) / 2, y, w, h);
        y += h + 24;
        continue;
      }
      const corpo = CORPI[b.tipo] || 32, passo = corpo * 1.38, titolo = b.tipo[0] === 'h', rientro = b.tipo === 'li' ? 40 : b.tipo === 'cit' ? 50 : 0;
      const largo = F.L - F.M * 2 - rientro;
      const font = (x) => `${x.i || b.tipo === 'cit' ? 'italic ' : ''}${x.b || titolo ? 'bold ' : ''}${corpo}px Georgia, "Times New Roman", serif`;
      // Parole con il loro stile, divise in righe; una parola più lunga della riga si spezza
      const righe = [[]];
      let x = 0;
      for (const p of b.pezzi) for (const parola of p.t.split(/(?<= )/)) {
        g.font = font(p);
        let resto = parola;
        while (resto) {
          let w = g.measureText(resto.trimEnd()).width;
          if (x + w > largo && x > 0) { righe.push([]); x = 0; resto = resto.trimStart(); if (!resto) break; continue; }
          let n = resto.length;
          while (w > largo && n > 1) { n = Math.max(1, Math.floor(n * 0.9)); w = g.measureText(resto.slice(0, n)).width; }
          const pezzo = resto.slice(0, n);
          if (x || pezzo.trim()) { righe.at(-1).push({ t: pezzo, x, f: g.font }); x += g.measureText(pezzo).width; }
          resto = resto.slice(n);
        }
      }
      if (titolo && y > F.M) y += corpo * 0.5;
      if (y + passo * (titolo ? 2.5 : 1) > F.A - F.M) nuova(); // un titolo non resta solo in fondo
      righe.forEach((r, i) => {
        if (y + passo > F.A - F.M + 10) nuova();
        g.fillStyle = titolo ? '#6b2114' : '#2a2016';
        if (b.tipo === 'li' && !i) { g.font = `${corpo}px Georgia, serif`; g.fillText('•', F.M + 10, y + corpo); }
        const centro = b.tipo === 'h1' && r.length ? (largo - (r.at(-1).x + (g.font = r.at(-1).f, g.measureText(r.at(-1).t.trimEnd()).width))) / 2 : 0;
        for (const p of r) { g.font = p.f; g.fillText(p.t, F.M + rientro + centro + p.x, y + corpo); }
        y += passo;
      });
      y += corpo * (b.tipo === 'li' ? 0.15 : 0.45);
    }
    return pagine;
  }

  const script = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('parte del programma non caricata: serve la connessione la prima volta')); document.head.appendChild(s); });
  async function pdfjs() {
    const l = await import('./librerie/pdf.js');
    l.GlobalWorkerOptions.workerSrc = new URL('src/librerie/pdf-worker.js', document.baseURI).href;
    return l;
  }
  const foto = (k) => ({ img: k.toDataURL('image/jpeg', QUALITA), r: k.width / k.height });

  // Apre un file: { nome, totale, pagina(n) → { img, r }, chiudi() }
  async function apri(file, riduci) {
    const e = est(file.name), nome = String(file.name || 'Immagine').replace(/\.[^.]+$/, '');
    if (file.size > MASSIMO) throw new Error('file troppo grande (massimo 100 MB)');
    if (IMMAGINI.includes(e) || (!e && /^image\//.test(file.type))) {
      const img = await riduci(file, 2000), i = await caricaImg(img);
      return { nome, totale: 1, pagina: async () => ({ img, r: i ? i.naturalWidth / i.naturalHeight : 1.5 }), chiudi() {} };
    }
    if (e !== 'pdf' && !TESTI.includes(e)) throw new Error('tipo di file non ammesso (immagini, PDF, Word, testo)');
    const byte = new Uint8Array(await file.arrayBuffer());
    if (e === 'pdf') {
      const l = await pdfjs();
      let pdf;
      try { pdf = await l.getDocument({ data: byte, isEvalSupported: false, useSystemFonts: true, verbosity: 0 }).promise; } catch (err) {
        throw new Error(err?.name === 'PasswordException' ? 'il PDF è protetto da una password' : 'il PDF non si riesce a leggere');
      }
      return {
        nome, totale: pdf.numPages, chiudi: () => { pdf.destroy(); },
        async pagina(n) {
          const p = await pdf.getPage(n), v1 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: LATO / Math.max(v1.width, v1.height) });
          const k = document.createElement('canvas');
          k.width = Math.round(v.width); k.height = Math.round(v.height);
          const g = k.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height);
          await p.render({ canvasContext: g, viewport: v }).promise;
          p.cleanup();
          return foto(k);
        },
      };
    }
    let html;
    if (e === 'docx') {
      if (!window.mammoth) await script('src/librerie/mammoth.js');
      try { html = (await window.mammoth.convertToHtml({ arrayBuffer: byte.buffer })).value; } catch { throw new Error('il documento Word non si riesce a leggere'); }
    } else if (e === 'doc') {
      if (!window.gdr?.leggiDoc) throw new Error('i vecchi file .doc si leggono solo dal PC: salvalo come .docx o PDF');
      html = await window.gdr.leggiDoc(byte);
    } else html = daTesto(decodifica(byte), e === 'md');
    if (!html.trim()) throw new Error('il documento è vuoto');
    const fogli = await disegna(html);
    return { nome, totale: fogli.length, pagina: async (n) => foto(fogli[n - 1]), chiudi() {} };
  }
  return { apri, scelte, daTesto, decodifica, accetta };
})();
