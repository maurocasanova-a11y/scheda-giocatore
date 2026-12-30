// Icone interne in stile oro inciso, come l'icona dell'app: menu, schede della campagna, tracker e medaglioni dei titoli.
// I disegni (200×200) stanno una volta sola in fondo alla pagina e si richiamano con <use>. I colori sono variabili CSS
// (--io-…, in src/grafica.css): oro di base, e il colore del tema per gli altri giochi.
(function () {
  const doc = globalThis.document;
  const F = 'fill="url(#io-oro)" stroke="var(--io-bordo)" stroke-width="2.500" stroke-linejoin="round"',B='fill="url(#io-luce)"',C=(w=8)=>`fill="var(--io-fondo)" stroke="url(#io-oro)" stroke-width="${w}" stroke-linejoin="round"`,L=(w=9)=>`fill="none" stroke="url(#io-oro)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`,I='fill="none" stroke="var(--io-inciso)" stroke-width="4" stroke-linecap="round"';
  const sp=(s)=>s+`<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  const rot=(n,s)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n} 100 100)">${s}</g>`).join('');
  const spada=`<g transform="rotate(45 100 100)"><polygon points="92,42 100,18 108,42 107,128 93,128" ${F}/><path d="M100 34 V124" stroke="var(--io-1)" stroke-width="3"/><rect x="72" y="127" width="56" height="11" rx="5" ${F}/><rect x="94" y="138" width="12" height="28" ${F}/><circle cx="100" cy="173" r="9" ${F}/></g>`;
  const N = {
  campagne: `<polygon points="30,54 76,38 124,54 170,38 170,146 124,162 76,146 30,162" ${C()}/><path d="M76 38 V146 M124 54 V162" stroke="url(#io-oro2)" stroke-width="5"/><path d="M46 134 C58 108 72 128 88 110 S108 90 118 92" fill="none" stroke="var(--io-2)" stroke-width="6" stroke-dasharray="11 9"/><path d="M134 70 L156 92 M156 70 L134 92" stroke="url(#io-luce)" stroke-width="10" stroke-linecap="round"/>`,
  fonti: `<rect x="32" y="40" width="34" height="122" rx="4" ${F}/><rect x="72" y="54" width="30" height="108" rx="4" ${C()}/><g transform="rotate(-16 140 162)"><rect x="112" y="44" width="36" height="118" rx="4" ${F}/><path d="M112 66 H148 M112 140 H148" ${I}/><polygon points="130,86 139,102 130,118 121,102" ${B}/></g><path d="M32 60 H66 M32 142 H66" ${I}/><path d="M82 74 H92 M82 142 H92" ${L(5)}/><rect x="24" y="162" width="152" height="9" rx="4" ${F}/>`,
  help: `${rot(12,`<polygon points="95,38 100,16 105,38" ${F}/>`)}<circle cx="100" cy="100" r="58" ${C()}/><text x="100" y="132" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="92" fill="url(#io-luce)">?</text>`,
  dadi: `<polygon points="100,22 168,60 168,140 100,178 32,140 32,60" ${F}/><polygon points="100,58 142,130 58,130" ${B} stroke="var(--io-inciso)" stroke-width="4" stroke-linejoin="round"/><path d="M100 22 V58 M32 60 L100 58 L168 60 M32 60 L58 130 M168 60 L142 130 M32 140 L58 130 L100 178 L142 130 L168 140" ${I}/><text x="100" y="121" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="34" fill="var(--io-inciso)">20</text>`,
  cerca: `<path d="M120 122 L164 166" stroke="var(--io-bordo)" stroke-width="25" stroke-linecap="round"/><path d="M122 124 L164 166" stroke="url(#io-oro)" stroke-width="19" stroke-linecap="round"/><circle cx="84" cy="84" r="50" ${C(12)}/><path d="M84 50 L92 76 L118 84 L92 92 L84 118 L76 92 L50 84 L76 76Z" ${B}/>`,
  archivio: `<path d="M32 92 V72 C32 48 46 38 64 38 H136 C154 38 168 48 168 72 V92Z" ${F}/><rect x="32" y="96" width="136" height="66" rx="4" ${C()}/><path d="M60 38 V160 M140 38 V160" stroke="url(#io-oro2)" stroke-width="9"/><rect x="82" y="80" width="36" height="42" rx="6" ${F}/><circle cx="100" cy="96" r="7" fill="var(--io-fondo)"/><path d="M100 98 V112" stroke="var(--io-fondo)" stroke-width="6"/>`,
  impostazioni: `${rot(8,`<path d="M88 44 L91 20 H109 L112 44Z" ${F}/>`)}<circle cx="100" cy="100" r="58" ${F}/><circle cx="100" cy="100" r="36" fill="var(--io-fondo)" stroke="var(--io-inciso)" stroke-width="4"/><polygon points="100,72 122,100 100,128 78,100" ${B}/>`,
  diario: sp(`<path d="M100 88 C80 74 56 72 28 80 V158 C56 150 80 153 100 169Z" ${C()}/><path d="M44 102 C58 98 74 101 86 109 M44 122 C58 118 74 121 86 129" fill="none" stroke="var(--io-2)" stroke-width="5" stroke-linecap="round"/>`)+`<path d="M168 18 C126 20 102 48 98 92 L92 122 L108 98 C146 90 166 62 168 18Z" ${F}/><path d="M160 28 C134 46 114 72 96 112" fill="none" stroke="var(--io-1)" stroke-width="4"/>`,
  prima: `<path d="M54 40 H146 C146 74 122 88 110 100 C122 112 146 126 146 160 H54 C54 126 78 112 90 100 C78 88 54 74 54 40Z" ${C()}/><path d="M68 62 H132 C126 80 110 88 100 98 C90 88 74 80 68 62Z" ${B}/><path d="M100 96 V130" stroke="var(--io-1)" stroke-width="5"/><path d="M66 154 C70 136 88 132 100 120 C112 132 130 136 134 154Z" ${B}/><rect x="42" y="28" width="116" height="15" rx="5" ${F}/><rect x="42" y="157" width="116" height="15" rx="5" ${F}/>`,
  personaggi: `<path d="M100 14 C112 30 114 44 110 56 H90 C86 44 88 30 100 14Z" ${B}/><path d="M100 46 C60 46 42 74 42 112 V146 L84 176 V120 L52 104 M100 46 C140 46 158 74 158 112 V146 L116 176 V120 L148 104" ${F}/><path d="M42 98 L90 112 V176 H110 V112 L158 98 V88 L100 104 L42 88Z" ${F}/><path d="M50 108 L86 120 V132 L54 122Z M150 108 L114 120 V132 L146 122Z" fill="var(--io-fondo)"/><path d="M100 54 V100" ${I}/>`,
  lore: `<path d="M52 40 H146 V150 H52Z" ${C()}/><rect x="36" y="26" width="128" height="22" rx="11" ${F}/><rect x="36" y="148" width="128" height="22" rx="11" ${F}/><path d="M100 64 L116 98 L100 134 L84 98Z" ${B}/><path d="M66 98 H78 M122 98 H134 M72 70 L82 78 M128 70 L118 78 M72 128 L82 118 M128 128 L118 118" ${L(6)}/>`,
  combattimento: sp(spada)+`<circle cx="100" cy="100" r="10" ${B}/>`,
  astronavi: sp(`<path d="M76 92 L26 138 V156 L76 142Z" ${F}/>`)+`<path d="M100 16 C126 44 132 92 122 148 H78 C68 92 74 44 100 16Z" ${F}/><ellipse cx="100" cy="76" rx="13" ry="21" fill="var(--io-fondo)" stroke="var(--io-inciso)" stroke-width="3"/><ellipse cx="100" cy="70" rx="7" ry="11" ${B}/><path d="M84 152 H116 L108 172 L100 188 L92 172Z" ${B}/>`,
  dettagli: `<circle cx="70" cy="70" r="36" ${C(14)}/><polygon points="70,54 82,70 70,86 58,70" ${B}/><path d="M96 96 L162 162 M140 140 L156 124 M122 122 L136 108" stroke="var(--io-bordo)" stroke-width="19" stroke-linecap="round"/><path d="M96 96 L162 162 M140 140 L156 124 M122 122 L136 108" stroke="url(#io-oro)" stroke-width="13" stroke-linecap="round"/>`,
  turno: `<polygon points="34,38 98,100 34,162 34,124 58,100 34,76" ${F}/><polygon points="92,38 156,100 92,162 92,124 116,100 92,76" ${F}/><circle cx="166" cy="100" r="7" ${B}/>`,
  annulla: `<path d="M66 74 H116 C146 74 164 94 164 118 C164 142 146 160 116 160 H78" fill="none" stroke="var(--io-bordo)" stroke-width="26"/><path d="M66 74 H116 C146 74 164 94 164 118 C164 142 146 160 116 160 H78" fill="none" stroke="url(#io-oro)" stroke-width="20" stroke-linecap="round"/><polygon points="26,74 80,30 80,118" ${F}/>`,
  area: `${rot(10,`<polygon points="88,62 100,14 112,62" ${F}/>`)}<circle cx="100" cy="100" r="42" fill="#a3281a" stroke="url(#io-oro)" stroke-width="6"/><circle cx="100" cy="100" r="22" ${B}/>`,
  cura: `<path d="M100 172 C40 132 24 102 28 72 C34 36 82 32 100 64 C118 32 166 36 172 72 C176 102 160 132 100 172Z" fill="#1f6b3c" stroke="url(#io-oro)" stroke-width="10" stroke-linejoin="round"/><path d="M100 72 V126 M73 99 H127" stroke="url(#io-luce)" stroke-width="16" stroke-linecap="round"/>`,
  schermo: `<polygon points="22,56 66,42 66,150 22,164" ${C()}/><polygon points="66,42 134,42 134,150 66,150" ${C()}/><polygon points="134,42 178,56 178,164 134,150" ${C()}/><path d="M76 96 C86 76 114 76 124 96 C114 116 86 116 76 96Z" ${F}/><circle cx="100" cy="96" r="9" ${B}/>`,
  termina: `<rect x="42" y="22" width="12" height="156" rx="5" ${F}/><path d="M54 32 C86 16 112 52 166 32 V108 C112 128 86 92 54 108Z" ${F}/><path d="M64 48 C90 38 114 66 156 52" fill="none" stroke="var(--io-1)" stroke-width="4"/><circle cx="48" cy="20" r="9" ${B}/>`,
  // Missioni, calendario, relazioni
  scena: `<path d="M22 48 L74 30 L126 48 L178 30 V150 L126 168 L74 150 L22 168Z" ${C()}/><path d="M74 30 V150 M126 48 V168" fill="none" stroke="var(--io-2)" stroke-width="6"/><circle cx="100" cy="72" r="20" ${F}/><path d="M100 88 C120 92 126 116 130 134 H70 C74 116 80 92 100 88Z" ${F}/><circle cx="100" cy="72" r="7" ${B}/>`,
  missioni: `<path d="M44 26 H142 V146 H44Z" ${C()}/><path d="M36 20 H150 V40 H36Z" ${F}/><path d="M62 66 H124 M62 90 H124 M62 114 H98" fill="none" stroke="var(--io-2)" stroke-width="8" stroke-linecap="round"/><path d="M118 140 L112 182 L132 168 L152 182 L146 140Z" ${F}/><circle cx="132" cy="132" r="27" ${F}/><polygon points="132,114 137,127 150,132 137,137 132,150 127,137 114,132 127,127" ${B}/>`,
  calendario: `<rect x="30" y="38" width="140" height="132" rx="10" ${C()}/><path d="M30 72 V48 Q30 38 40 38 H160 Q170 38 170 48 V72Z" ${F}/><rect x="60" y="20" width="13" height="34" rx="6" ${F}/><rect x="127" y="20" width="13" height="34" rx="6" ${F}/><path d="M118 88 A36 36 0 1 0 134 146 A30 30 0 0 1 118 88Z" ${B}/><path d="M134 98 L139 109 L150 114 L139 119 L134 130 L129 119 L118 114 L129 109Z" ${F}/>`,
  relazioni: `<path d="M100 52 L48 140 H152Z M100 52 V110 M48 140 L100 110 L152 140" fill="none" stroke="url(#io-oro2)" stroke-width="8"/><circle cx="100" cy="46" r="26" ${F}/><circle cx="44" cy="144" r="26" ${F}/><circle cx="156" cy="144" r="26" ${F}/><circle cx="100" cy="110" r="15" ${C(7)}/><circle cx="100" cy="46" r="11" ${B}/><circle cx="44" cy="144" r="11" ${B}/><circle cx="156" cy="144" r="11" ${B}/>`,
  // Condizioni del combattimento: disegni pieni e semplici, perché si vedono piccoli
  'c-prono': `<circle cx="42" cy="104" r="24" ${F}/><path d="M72 128 C92 92 130 104 180 118 V140 H72Z" ${F}/><path d="M18 164 H182" ${L(13)}/>`,
  'c-accecato': `<path d="M14 100 C52 46 148 46 186 100 C148 154 52 154 14 100Z" ${C(13)}/><circle cx="100" cy="100" r="25" ${F}/><path d="M34 30 L166 170" stroke="var(--io-bordo)" stroke-width="30" stroke-linecap="round"/><path d="M34 30 L166 170" ${L(18)}/>`,
  'c-assordato': `<path d="M62 92 C56 38 146 30 146 92 C146 128 112 124 110 156 C106 186 70 182 70 156" ${L(17)}/><path d="M88 96 C88 72 120 72 118 96" ${L(12)}/><path d="M30 30 L172 172" stroke="var(--io-bordo)" stroke-width="28" stroke-linecap="round"/><path d="M30 30 L172 172" ${L(16)}/>`,
  'c-afferrato': `<path d="M56 98 V52 Q56 40 67 40 T78 52 V40 Q78 26 90 26 T102 40 V38 Q102 26 113 26 T124 40 V56 Q124 44 135 44 T146 56 V122 C146 160 126 182 98 182 C70 182 56 164 42 136 L30 110 C26 96 42 90 50 104Z" ${F}/><path d="M78 56 V100 M102 46 V100 M124 58 V102" ${I}/>`,
  'c-avvelenato': `<path d="M80 24 H120 V72 L160 146 C168 164 158 178 140 178 H60 C42 178 32 164 40 146 L80 72Z" ${C(11)}/><path d="M60 128 H140 L152 152 C156 162 150 168 140 168 H60 C50 168 44 162 48 152Z" ${B}/><rect x="70" y="16" width="60" height="18" rx="7" ${F}/><circle cx="92" cy="106" r="8" ${B}/>`,
  'c-paralizzato': `<polygon points="116,14 38,112 88,112 74,186 164,80 110,80" ${F}/>`,
  'c-pietrificato': `<polygon points="28,170 48,86 92,34 142,52 176,170" ${F}/><path d="M92 34 L100 92 L48 86 M100 92 L142 52 M100 92 L82 170 M100 92 L150 120" ${I}/>`,
  'c-spaventato': `<path d="M100 18 C48 18 34 60 40 104 C46 152 74 184 100 184 C126 184 154 152 160 104 C166 60 152 18 100 18Z" ${F}/><g fill="var(--io-fondo)"><ellipse cx="74" cy="82" rx="14" ry="19"/><ellipse cx="126" cy="82" rx="14" ry="19"/><ellipse cx="100" cy="142" rx="17" ry="25"/></g>`,
  'c-stordito': `<ellipse cx="100" cy="134" rx="78" ry="34" ${L(12)}/><polygon points="100,16 113,56 155,56 121,81 134,121 100,96 66,121 79,81 45,56 87,56" ${F}/><circle cx="26" cy="122" r="13" ${B}/><circle cx="174" cy="122" r="13" ${B}/>`,
  'c-svenuto': `<path d="M126 28 A78 78 0 1 0 176 124 A62 62 0 0 1 126 28Z" ${F}/><path d="M132 40 H168 L134 78 H172" ${L(11)}/>`,
  'c-affascinato': `<path d="M100 176 C36 132 18 100 26 68 C36 32 82 30 100 64 C118 30 164 32 174 68 C182 100 164 132 100 176Z" ${F}/><polygon points="100,74 107,95 128,102 107,109 100,130 93,109 72,102 93,95" fill="var(--io-fondo)"/>`,
  'c-invisibile': `<path d="M100 20 C56 20 46 60 46 96 V178 L68 160 L84 178 L100 160 L116 178 L132 160 L154 178 V96 C154 60 144 20 100 20Z" fill="var(--io-fondo)" stroke="url(#io-oro)" stroke-width="11" stroke-linejoin="round" stroke-dasharray="19 11"/><circle cx="80" cy="84" r="11" ${B}/><circle cx="120" cy="84" r="11" ${B}/>`,
  'c-intralciato': `<path d="M20 42 C76 42 72 158 180 158 M20 158 C76 158 72 42 180 42" ${L(16)}/><path d="M100 20 V180 M20 100 H180" fill="none" stroke="url(#io-oro2)" stroke-width="9"/><circle cx="100" cy="100" r="20" ${F}/>`,
  'c-esausto': `<path d="M42 22 H158 V40 C158 74 122 86 114 100 C122 114 158 126 158 160 V178 H42 V160 C42 126 78 114 86 100 C78 86 42 74 42 40Z" ${C(11)}/><path d="M58 168 C62 140 90 142 100 126 C110 142 138 140 142 168Z" ${B}/><path d="M34 22 H166 M34 178 H166" ${L(15)}/>`,
  'c-confuso': `<path d="M100 100 C100 84 124 84 124 104 C124 132 78 132 74 100 C70 58 132 46 150 90 C170 146 96 184 50 146 C6 104 40 28 104 26" ${L(16)}/>`,
  'c-nauseato': `<circle cx="100" cy="92" r="72" ${F}/><g fill="none" stroke="var(--io-fondo)" stroke-width="12" stroke-linecap="round"><path d="M58 68 L82 80 M142 68 L118 80 M62 122 C76 104 88 138 100 120 C112 104 124 138 138 120"/></g><path d="M104 130 C118 130 124 150 118 178 C112 190 98 190 94 178 C90 158 92 130 104 130Z" ${B}/>`,
  'c-indifeso': `<path d="M100 18 L168 44 V96 C168 142 136 170 100 184 C64 170 32 142 32 96 V44Z" ${F}/><path d="M112 14 L84 74 L118 98 L88 186" fill="none" stroke="var(--io-fondo)" stroke-width="15" stroke-linejoin="round"/>`,
  'c-concentrazione': `<circle cx="100" cy="100" r="78" ${C(12)}/><circle cx="100" cy="100" r="44" ${L(11)}/><circle cx="100" cy="100" r="17" ${B}/>`,
  'c-morente': `<path d="M100 18 C52 18 26 50 26 90 C26 116 40 132 58 140 V176 H142 V140 C160 132 174 116 174 90 C174 50 148 18 100 18Z" ${F}/><g fill="var(--io-fondo)"><circle cx="70" cy="92" r="19"/><circle cx="130" cy="92" r="19"/><path d="M100 108 L112 132 H88Z"/></g><path d="M84 150 V176 M100 150 V176 M116 150 V176" ${I}/>`,
  'c-sanguinante': `<path d="M100 14 C126 62 156 92 156 126 A56 56 0 0 1 44 126 C44 92 74 62 100 14Z" fill="#a3201c" stroke="url(#io-oro)" stroke-width="12" stroke-linejoin="round"/><path d="M70 122 C70 142 82 154 98 156" ${L(10)}/>`,
  'c-fiamme': `<path d="M104 14 C110 54 160 78 158 126 C156 166 130 186 100 186 C70 186 42 164 42 126 C42 96 62 86 66 58 C80 66 86 76 88 88 C102 70 106 44 104 14Z" ${F}/><path d="M102 100 C108 122 128 128 126 150 C124 168 112 176 100 176 C86 176 74 166 74 150 C74 132 94 124 102 100Z" fill="var(--io-fondo)"/>`,
  'c-negativo': `<circle cx="100" cy="100" r="78" ${C(12)}/><path d="M100 42 V146 M60 108 L100 150 L140 108" ${L(18)}/>`,
  'c-generica': `<polygon points="100,16 122,74 184,78 136,116 152,176 100,142 48,176 64,116 16,78 78,74" ${F}/>`};
  const tinta = (id, tipo, attr, punti) => `<${tipo} id="${id}" ${attr}>${punti.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</${tipo}>`;
  const [c1, c2, c3, c4] = [1, 2, 3, 4].map((k) => `var(--io-${k})`);
  const TINTE = tinta('io-oro', 'linearGradient', 'x1="0" y1="0" x2=".35" y2="1"', [[0, c1], [0.22, c2], [0.5, c3], [0.68, c2], [1, c4]])
    + tinta('io-oro2', 'linearGradient', 'x1="1" y1="0" x2="0" y2="1"', [[0, c1], [0.45, c3], [1, c4]])
    + tinta('io-metallo', 'linearGradient', 'x1="0" y1="0" x2="1" y2="1"', [[0, c1], [0.18, c4], [0.36, c2], [0.55, c4], [0.75, c3], [1, c1]])
    + tinta('io-luce', 'radialGradient', '', [[0, '#fffdf0'], [0.5, c1], [1, c2]])
    + tinta('io-notte', 'radialGradient', 'cx=".5" cy=".46" r=".6"', [[0, 'var(--io-notte)'], [1, 'var(--io-fondo)']])
    + tinta('io-alone', 'radialGradient', '', [[0, c2, 0.5], [0.5, c3, 0.2], [1, c3, 0]]);
  const TELAIO = '<polygon points="54,14 146,14 190,90 190,110 146,186 54,186 10,110 10,90" fill="url(#io-notte)" stroke="url(#io-metallo)" stroke-width="8" stroke-linejoin="round"/><polygon points="58,22 142,22 182,92 182,108 142,178 58,178 18,108 18,92" fill="none" stroke="url(#io-oro)" stroke-width="2"/><circle cx="100" cy="100" r="78" fill="url(#io-alone)"/>';
  function prepara() {
    if (!doc?.body || doc.getElementById?.('io-disegni')) return;
    doc.body.insertAdjacentHTML?.('beforeend', `<svg id="io-disegni" width="0" height="0" aria-hidden="true" focusable="false"><defs>${TINTE}</defs>${Object.entries(N).map(([k, d]) => `<symbol id="io-${k}" viewBox="10 8 180 180">${d}</symbol>`).join('')}</svg>`);
  }
  N.schede = N.personaggi; // «Schede Giocatore» nel menu
  const icona = (k, cls = '') => (N[k] ? `<svg class="gr-io${cls ? ` ${cls}` : ''}" viewBox="0 0 180 180" aria-hidden="true" focusable="false"><use href="#io-${k}" width="180" height="180"/></svg>` : '');
  const medaglione = (k) => (N[k] ? `<svg class="io-medaglione" data-io="${k}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${TELAIO}<use href="#io-${k}" x="42" y="42" width="116" height="116"/></svg>` : '');

  // Tasti del tracker: l'icona prende il posto dell'emoji
  const TASTI = { 'inc-turno': 'turno', 'inc-prepara': 'combattimento', 'inc-iniziativa': 'dadi', 'inc-annulla': 'annulla', 'inc-area': 'area', 'inc-area-cura': 'cura',
    'inc-menu-vista': 'impostazioni', 'inc-menu-schermo': 'schermo', 'inc-termina': 'termina' };
  function vesti(el, k) {
    if (!k || el.querySelector('.gr-io')) return;
    const t = [...el.childNodes].filter((x) => x.nodeType === 3);
    if (t[0]) t[0].nodeValue = t[0].nodeValue.replace(/^[^\p{L}\p{N}]+/u, '');
    if (t.length) t[t.length - 1].nodeValue = t[t.length - 1].nodeValue.replace(/\s*→\s*$/, '');
    el.insertAdjacentHTML('afterbegin', icona(k));
  }
  function tracker(radice) {
    for (const b of radice.querySelectorAll('.inc-barra-turno > button[data-azione], .btn-fine-turno')) vesti(b, TASTI[b.dataset.azione]);
    for (const b of radice.querySelectorAll('.inc-testata .inc-area')) {
      const k = b.classList.contains('inc-area-cura') ? 'cura' : 'area';
      for (const x of b.querySelectorAll(':scope > b, [data-azione="inc-area-applica"]')) vesti(x, k);
    }
  }
  // Medaglione accanto al titolo della pagina: dipende dall'indirizzo
  const PAGINE = { campagne: 'campagne', '': 'campagne', fonti: 'fonti', regolamenti: 'fonti', regolamento: 'fonti', help: 'help', dadi: 'dadi', cerca: 'cerca', archivio: 'archivio',
    impostazioni: 'impostazioni', giocatore: 'personaggi', schede: 'schede' };
  const SCHEDE = ['diario', 'prima', 'personaggi', 'lore', 'combattimento', 'scena', 'missioni', 'calendario', 'relazioni', 'astronavi', 'dettagli'];
  function perPagina(indirizzo) {
    const p = String(indirizzo || '').replace(/^#?\/?/, '').split('/');
    if (p[0] === 'campagna') return p[2] ? (SCHEDE.includes(p[2]) ? p[2] : '') : 'diario';
    if (globalThis.MODALITA_GIOCATORE && (!p[0] || p[0] === 'campagne')) return 'personaggi'; // nel kit la pagina iniziale è «La mia scheda»
    return PAGINE[p[0]] || '';
  }
  function titolo(radice, indirizzo) {
    if (globalThis.MODALITA_GIOCATORE) for (const a of radice.querySelectorAll('#barra-campagne > a')) vesti(a, perPagina(a.getAttribute('href')));
    const h = radice.querySelector('#contenuto > header.intest:not(.intest-ritratto)');
    const k = perPagina(indirizzo);
    if (h && k && !h.querySelector('.io-medaglione')) { h.classList.add('con-medaglione'); h.insertAdjacentHTML('afterbegin', medaglione(k)); }
  }
  prepara();
  // Altri disegni con lo stesso stile (src/icone-tasti.js)
  function aggiungi(altri) {
    Object.assign(N, altri);
    doc?.getElementById?.('io-disegni')?.remove?.();
    prepara();
  }
  globalThis.IconeOro = { NOMI: Object.keys(N), icona, medaglione, perPagina, tracker, titolo, prepara, aggiungi };
})();
