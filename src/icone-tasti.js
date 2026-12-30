// Icone d'oro al posto delle emoji colorate su tasti, linguette e titoli (stesso stile di src/icone-oro.js).
// Nel testo dell'app le emoji restano: qui si cambiano solo a pagina disegnata, e quelle senza un disegno restano come sono.
(function () {
  const O = globalThis.IconeOro;
  if (!O) return;
  const F = 'fill="url(#io-oro)" stroke="var(--io-bordo)" stroke-width="2.500" stroke-linejoin="round"', B = 'fill="url(#io-luce)"';
  const C = (w = 10) => `fill="var(--io-fondo)" stroke="url(#io-oro)" stroke-width="${w}" stroke-linejoin="round"`;
  const L = (w = 12) => `fill="none" stroke="url(#io-oro)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const I = 'fill="none" stroke="var(--io-inciso)" stroke-width="7" stroke-linecap="round"';
  // Disegni pieni e semplici: sui tasti si vedono a 18 px
  const N = {
    't-cestino': `<path d="M46 62 H154 L144 176 H56Z" ${F}/><path d="M80 82 L84 156 M120 82 L116 156 M100 82 V156" ${I}/><rect x="34" y="42" width="132" height="18" rx="7" ${F}/><path d="M78 40 V26 H122 V40" ${L(10)}/>`,
    't-matita': `<g transform="rotate(45 100 100)"><rect x="82" y="34" width="36" height="104" ${F}/><rect x="82" y="12" width="36" height="20" rx="6" ${B}/><polygon points="82,142 118,142 100,184" ${F}/><path d="M100 44 V130" ${I}/></g>`,
    't-immagine': `<rect x="22" y="36" width="156" height="128" rx="8" ${C(13)}/><circle cx="66" cy="74" r="15" ${B}/><path d="M36 150 L82 96 L108 124 L134 86 L166 150Z" ${F}/>`,
    't-luna': `<path d="M126 22 A84 84 0 1 0 178 132 A68 68 0 0 1 126 22Z" ${F}/><polygon points="150,46 157,63 174,70 157,77 150,94 143,77 126,70 143,63" ${B}/>`,
    't-tavolozza': `<path d="M100 26 C48 26 18 60 18 102 C18 146 54 176 92 174 C112 172 104 150 112 138 C122 124 146 138 164 130 C178 124 182 112 182 98 C180 56 146 26 100 26Z" ${F}/><g fill="var(--io-fondo)"><circle cx="62" cy="82" r="13"/><circle cx="100" cy="62" r="13"/><circle cx="140" cy="80" r="13"/><circle cx="58" cy="122" r="13"/></g>`,
    't-foglio': `<path d="M42 22 H122 L158 58 V178 H42Z" ${C(12)}/><path d="M122 22 V58 H158Z" ${F}/><path d="M66 88 H134 M66 114 H134 M66 140 H112" ${L(9)}/>`,
    't-zaino': `<path d="M76 46 V34 Q76 20 100 20 T124 34 V46" ${L(11)}/><path d="M46 92 Q46 44 100 44 T154 92 V164 Q154 178 140 178 H60 Q46 178 46 164Z" ${F}/><rect x="66" y="112" width="68" height="50" rx="8" fill="var(--io-fondo)" stroke="var(--io-inciso)" stroke-width="4"/><path d="M50 94 H150" ${I}/><rect x="90" y="104" width="20" height="24" rx="4" ${B}/>`,
    't-bersaglio': `<circle cx="100" cy="100" r="80" ${F}/><circle cx="100" cy="100" r="56" fill="var(--io-fondo)"/><circle cx="100" cy="100" r="36" ${F}/><circle cx="100" cy="100" r="13" fill="var(--io-fondo)"/>`,
    't-magia': `<polygon points="88,22 106,82 166,100 106,118 88,178 70,118 10,100 70,82" ${F}/><polygon points="156,20 164,44 188,52 164,60 156,84 148,60 124,52 148,44" ${B}/><polygon points="154,128 160,146 178,152 160,158 154,176 148,158 130,152 148,146" ${B}/>`,
    't-martello': `<g transform="rotate(-42 100 100)"><rect x="90" y="70" width="20" height="116" rx="7" ${F}/><path d="M46 28 H138 L158 48 L138 72 H46Z" ${F}/><path d="M62 38 V62" ${I}/></g>`,
    't-puntina': `<g transform="rotate(32 100 100)"><path d="M66 20 H134 V36 L122 44 V84 L146 106 V120 H54 V106 L78 84 V44 L66 36Z" ${F}/><path d="M100 122 V186" ${L(10)}/><path d="M92 48 V84" ${I}/></g>`,
    't-scarica': `<path d="M84 20 H116 V82 H146 L100 132 L54 82 H84Z" ${F}/><path d="M28 118 V168 H172 V118" ${L(16)}/>`,
    't-carica': `<path d="M84 132 H116 V70 H146 L100 20 L54 70 H84Z" ${F}/><path d="M28 118 V168 H172 V118" ${L(16)}/>`,
    't-salva': `<path d="M28 28 H142 L172 58 V172 H28Z" ${F}/><rect x="60" y="28" width="72" height="50" fill="var(--io-fondo)"/><rect x="104" y="36" width="16" height="34" ${B}/><rect x="54" y="104" width="92" height="68" fill="var(--io-fondo)"/><path d="M70 126 H130 M70 148 H130" ${L(8)}/>`,
    't-catena': `<g transform="rotate(-45 100 100)"><rect x="8" y="72" width="100" height="56" rx="28" ${L(17)}/><rect x="92" y="72" width="100" height="56" rx="28" ${L(17)}/></g>`,
    't-zampa': `<path d="M100 98 C70 98 46 136 54 160 C62 182 84 168 100 168 C116 168 138 182 146 160 C154 136 130 98 100 98Z" ${F}/><ellipse cx="40" cy="98" rx="17" ry="24" ${F}/><ellipse cx="78" cy="54" rx="18" ry="28" ${F}/><ellipse cx="124" cy="54" rx="18" ry="28" ${F}/><ellipse cx="160" cy="98" rx="17" ry="24" ${F}/>`,
    't-stampa': `<rect x="56" y="22" width="88" height="54" ${C(10)}/><rect x="22" y="70" width="156" height="72" rx="9" ${F}/><rect x="56" y="116" width="88" height="62" ${C(10)}/><path d="M74 140 H126 M74 158 H112" ${L(7)}/><circle cx="154" cy="92" r="8" fill="var(--io-fondo)"/>`,
    't-mondo': `<circle cx="100" cy="100" r="78" ${C(13)}/><ellipse cx="100" cy="100" rx="34" ry="76" ${L(9)}/><path d="M24 100 H176 M36 60 H164 M36 140 H164" ${L(9)}/>`,
    't-occhio': `<path d="M12 100 C52 40 148 40 188 100 C148 160 52 160 12 100Z" ${C(14)}/><circle cx="100" cy="100" r="32" ${F}/><circle cx="100" cy="100" r="13" fill="var(--io-fondo)"/>`,
    't-musica': `<path d="M70 44 L162 24 V138 H146 V62 L86 76 V158 H70Z" ${F}/><ellipse cx="62" cy="158" rx="27" ry="20" ${F}/><ellipse cx="138" cy="138" rx="27" ry="20" ${F}/>`,
    't-scudo': `<path d="M100 16 L170 42 V96 C170 142 136 172 100 186 C64 172 30 142 30 96 V42Z" ${F}/><path d="M100 42 L146 60 V98 C146 128 124 148 100 160Z" fill="var(--io-fondo)"/>`,
    't-mostro': `<path d="M26 20 C30 52 44 60 56 60 Q100 34 144 60 C156 60 170 52 174 20 C190 62 176 88 164 98 C166 146 134 182 100 182 C66 182 34 146 36 98 C24 88 10 62 26 20Z" ${F}/><g fill="var(--io-fondo)"><path d="M54 88 L90 104 L62 116Z M146 88 L110 104 L138 116Z M64 138 H136 L126 154 L116 142 L108 158 L100 142 L92 158 L84 142 L74 154Z"/></g>`,
    't-ingranaggio': `<use href="#io-impostazioni"/>`,
    't-sole': `${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45} 100 100)"><polygon points="86,44 100,8 114,44" ${F}/></g>`).join('')}<circle cx="100" cy="100" r="46" ${F}/><circle cx="100" cy="100" r="24" ${B}/>`,
    't-megafono': `<path d="M24 80 H66 L150 34 V166 L66 120 H24Z" ${F}/><path d="M50 124 L64 172 H90 L76 124Z" ${F}/><path d="M168 78 Q182 100 168 122" ${L(11)}/><path d="M66 82 V118" ${I}/>`,
    't-doni': `<rect x="32" y="86" width="136" height="88" ${F}/><rect x="22" y="60" width="156" height="30" rx="5" ${F}/><path d="M100 60 V174" stroke="var(--io-fondo)" stroke-width="16"/><path d="M100 58 C60 50 60 14 84 20 C98 24 100 58 100 58 C100 58 102 24 116 20 C140 14 140 50 100 58Z" ${L(11)}/>`,
    't-sacco': `<path d="M76 22 H124 L114 52 C158 76 178 116 170 150 C166 172 146 180 100 180 C54 180 34 172 30 150 C22 116 42 76 86 52Z" ${F}/><path d="M78 54 H122" stroke="var(--io-fondo)" stroke-width="11" stroke-linecap="round"/><circle cx="100" cy="122" r="30" fill="var(--io-fondo)"/><circle cx="100" cy="122" r="18" ${B}/>`,
    't-piu': `<path d="M80 24 H120 V80 H176 V120 H120 V176 H80 V120 H24 V80 H80Z" ${F}/>`,
    't-casa': `<path d="M44 92 V176 H156 V92" ${F}/><polygon points="100,18 186,100 162,110 100,52 38,110 14,100" ${F}/><path d="M82 176 V122 H118 V176Z" fill="var(--io-fondo)"/>`,
    't-arco': `<path d="M52 18 C156 40 156 160 52 182" ${L(16)}/><path d="M52 18 V182" ${L(6)}/><path d="M20 100 H160" ${L(10)}/><polygon points="188,100 150,80 150,120" ${F}/>`,
    't-mantello': `<path d="M78 26 H122 L132 46 C160 80 172 130 174 178 L138 164 L100 180 L62 164 L26 178 C28 130 40 80 68 46Z" ${F}/><path d="M84 62 L66 156 M116 62 L134 156" ${I}/><circle cx="100" cy="46" r="13" ${B}/>`,
    't-ferro': `<path d="M52 172 C14 118 22 28 100 28 C178 28 186 118 148 172" fill="none" stroke="var(--io-bordo)" stroke-width="40"/><path d="M52 172 C14 118 22 28 100 28 C178 28 186 118 148 172" fill="none" stroke="url(#io-oro)" stroke-width="34"/><g fill="var(--io-fondo)"><circle cx="36" cy="106" r="8"/><circle cx="58" cy="46" r="8"/><circle cx="142" cy="46" r="8"/><circle cx="164" cy="106" r="8"/></g>`,
    't-neve': `${Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 100 100)"><path d="M100 100 V18 M78 34 L100 56 L122 34" ${L(12)}/></g>`).join('')}`,
  };
  // Emoji → disegno (nuovo o già presente in icone-oro.js)
  const MAPPA = {
    '🗑': 't-cestino', '✏': 't-matita', '📝': 't-matita', '✒': 't-matita', '🌄': 't-immagine', '🖼': 't-immagine', '🌙': 't-luna', '🎨': 't-tavolozza', '📋': 't-foglio', '📄': 't-foglio', '📃': 't-foglio',
    '🎒': 't-zaino', '🎯': 't-bersaglio', '✨': 't-magia', '🔮': 't-magia', '🔨': 't-martello', '⚒': 't-martello', '🛠': 't-martello', '📌': 't-puntina', '📥': 't-scarica', '📤': 't-carica', '💾': 't-salva',
    '🔗': 't-catena', '🐾': 't-zampa', '🖨': 't-stampa', '🌐': 't-mondo', '☁': 't-mondo', '👁': 't-occhio', '🎵': 't-musica', '🎶': 't-musica', '🛡': 't-scudo', '👹': 't-mostro', '😡': 't-mostro',
    '⚙': 'impostazioni', '☀': 't-sole', '📢': 't-megafono', '🎁': 't-doni', '🎲': 'dadi', '📖': 'lore', '📜': 'lore', '📚': 'fonti', '⚔': 'combattimento', '🧝': 'personaggi', '👤': 'personaggi', '👥': 'personaggi', '🎭': 'personaggi',
    '🔍': 'cerca', '🔎': 'cerca', '📁': 'archivio', '📂': 'archivio', '🧰': 'archivio', '🗄': 'archivio', '📅': 'calendario', '📆': 'calendario', '🗺': 'campagne', '🖥': 'schermo', '💥': 'area', '❤': 'cura', '💚': 'cura', '🔥': 'c-fiamme', '🧪': 'c-avvelenato', '⚡': 'c-paralizzato', '🔑': 'dettagli', '🚀': 'astronavi', '➕': 't-piu', '💰': 't-sacco', '👝': 't-sacco', '🏠': 't-casa', '🏰': 't-casa', '🏹': 't-arco', '🧥': 't-mantello', '🐎': 't-ferro', '❄': 't-neve', '🤝': 'relazioni', '📦': 'archivio', '📕': 'lore', '☕': 'prima', '🩸': 'c-sanguinante', '🐺': 't-zampa', '🧛': 'c-morente', '🫀': 'cura', '📺': 'schermo', '🎬': 'scena', '🔊': 't-musica', '🌀': 'c-confuso', '🕳': 'c-concentrazione', '🤫': 'c-invisibile',
    '⏳': 'prima',
  };
  const EMOJI = /^\s*(\p{Extended_Pictographic})\u{FE0F}?\s*/u;
  const chiave = (testo) => { const m = EMOJI.exec(testo || ''); return m && MAPPA[m[1]] ? { k: MAPPA[m[1]], resto: testo.slice(m[0].length) } : null; };
  // Prima cosa scritta nell'elemento: se è una di quelle emoji, al suo posto va il disegno
  function vesti(el) {
    let t = el.firstChild;
    while (t && t.nodeType === 3 && !t.nodeValue.trim()) t = t.nextSibling;
    // «<span aria-hidden>📜</span> Tutto»
    if (t?.nodeType === 1 && t.tagName === 'SPAN' && t.getAttribute('aria-hidden') === 'true' && !t.children.length) t = t.firstChild;
    if (t?.nodeType !== 3) return;
    const c = chiave(t.nodeValue);
    if (!c) return;
    const solo = !el.textContent.replace(t.nodeValue, '').trim() && !c.resto.trim();
    const sost = document.createElement('template');
    sost.innerHTML = O.icona(c.k, solo ? 'io-tasto io-sola' : 'io-tasto');
    if (!sost.content.firstChild) return;
    t.nodeValue = c.resto;
    t.parentNode.insertBefore(sost.content, t);
  }
  const DOVE = ':is(#contenuto, #barra, .info-box) :is(button, .bottone, h2, h3, h4, summary, a.btn-piccolo, .chip, .luogo-icona, .cest-ic, .lore-vuota-icona, .vsb-limite, .in-linea, .sotto-schede > a, .pf-cerca, b, span:not(:has(*)))';
  function pagina(radice) { for (const el of radice.querySelectorAll(DOVE)) vesti(el); }
  // Le finestre di dialogo si aprono fuori dal ridisegno della pagina
  if (globalThis.MutationObserver && globalThis.document?.body) new MutationObserver((cambi) => {
    for (const c of cambi) for (const x of c.addedNodes) if (x.nodeType === 1 && x.querySelector('.info-box')) pagina(x);
  }).observe(document.body, { childList: true });
  O.aggiungi(N);
  globalThis.IconeTasti = { NOMI: Object.keys(N), MAPPA, chiave, vesti, pagina };
})();
