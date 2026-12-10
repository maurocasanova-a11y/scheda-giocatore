// Grafica dei dadi: ogni dado tirato disegnato con la sua forma (d4 triangolo, d6 quadrato, d8 rombo, d10 aquilone,
// d12 pentagono, d20 esagono con la faccia triangolare, d100 = coppia di d10 decine + unità), con il risultato sopra.
// Colori dalle variabili del tema (--pannello-2, --oro, --testo…), quindi segue il tema di ogni gioco.
// L'animazione di lancio è in CSS (classe «lancio»); qui solo lo scorrere dei numeri, saltato con prefers-reduced-motion.
(function () {
  const MASSIMO = 20; // oltre questo numero di dadi in un tiro restano i numeri semplici

  // Forme in un riquadro 64×64: contorno, linee delle facce, punto in cui scrivere il numero
  const FORME = {
    4: { corpo: '<polygon points="32,4 61,57 3,57"/>', facce: 'M32,4 L32,28 M3,57 L32,28 L61,57', y: 46, cifra: 18 },
    6: { corpo: '<rect x="5" y="5" width="54" height="54" rx="9"/>', facce: 'M12,12 h40 v40 h-40 z', y: 33, cifra: 26 },
    8: { corpo: '<polygon points="32,2 62,32 32,62 2,32"/>', facce: 'M2,32 L32,46 L62,32 M32,2 L12,41 M32,2 L52,41', y: 33, cifra: 20 },
    10: { corpo: '<polygon points="32,2 61,27 32,62 3,27"/>', facce: 'M3,27 L32,40 L61,27 M32,40 L32,62 M32,2 L18,34 M32,2 L46,34', y: 27, cifra: 18 },
    12: { corpo: '<polygon points="32,2 61,23 50,59 14,59 3,23"/>', facce: 'M32,13 L49,26 L43,48 L21,48 L15,26 Z M32,13 L32,2 M49,26 L61,23 M43,48 L50,59 M21,48 L14,59 M15,26 L3,23', y: 34, cifra: 19 },
    20: { corpo: '<polygon points="32,2 59,17 59,47 32,62 5,47 5,17"/>', facce: 'M32,13 L52,47 L12,47 Z M32,13 L32,2 M32,13 L59,17 M32,13 L5,17 M52,47 L59,17 M52,47 L59,47 M52,47 L32,62 M12,47 L32,62 M12,47 L5,47 M12,47 L5,17', y: 37, cifra: 19 },
    0: { corpo: '<circle cx="32" cy="32" r="29"/>', facce: 'M32,10 a22,22 0 1,1 -0.1,0', y: 33, cifra: 20 },
  };
  const forma = (facce) => (FORME[facce] ? facce : 0);

  // Il d100 si legge come due d10: decine (00–90) e unità (0–9); 100 è 00 + 0
  function cifre100(v) {
    const n = Math.max(1, Math.min(100, Math.round(Number(v) || 0)));
    return { decine: String(Math.floor((n % 100) / 10) * 10).padStart(2, '0'), unita: String(n % 10) };
  }

  // Dadi di un tiro (risultato di Dadi.tira) nell'ordine in cui compaiono
  const dadiDi = (tiro) => (tiro?.parti || []).filter((p) => p.tipo === 'dadi').flatMap((p) => p.valori.map((x) => ({ facce: p.facce, ...x })));
  const daDisegnare = (tiro) => { const n = dadiDi(tiro).length; return n > 0 && n <= MASSIMO; };

  const classi = (x) => ['dado', x.scartato && 'scartato', x.successo && 'successo', x.max && 'massimo', x.min && 'minimo'].filter(Boolean).join(' ');
  function sagoma(facce, testo, ruolo = '') {
    const f = FORME[forma(facce)];
    const piccolo = String(testo).length >= 3 ? 0.75 : 1;
    return `<svg class="dado-svg" viewBox="0 0 64 64" aria-hidden="true">
      <g class="dado-corpo">${f.corpo}</g><path class="dado-facce" d="${f.facce}"/>
      <text x="32" y="${f.y}" font-size="${Math.round(f.cifra * piccolo)}" data-v="${testo}" data-facce="${facce}"${ruolo ? ` data-ruolo="${ruolo}"` : ''}>${testo}</text></svg>`;
  }
  // Un dado: x = { v, scartato, successo, max, min, prima }; i = posizione, per sfalsare l'animazione
  function svgDado(facce, x, i = 0) {
    const titolo = `d${facce === 100 ? '%' : facce}: ${x.v}${x.prima ? ` (ritirato, prima ${x.prima})` : ''}${x.scartato ? ', scartato' : ''}${x.successo ? ', successo' : ''}`;
    if (facce === 100) {
      const c = cifre100(x.v);
      return `<span class="${classi(x)} dado-d100" role="img" title="${titolo}" aria-label="${titolo}" style="--i:${i}">${sagoma(10, c.decine, 'decine')}${sagoma(10, c.unita, 'unita')}</span>`;
    }
    return `<span class="${classi(x)} dado-d${forma(facce) || 'x'}" role="img" title="${titolo}" aria-label="${titolo}" style="--i:${i}">${sagoma(facce, x.v)}</span>`;
  }
  // Tutti i dadi di una parte del tiro; «da» = posizione del primo dado nel tiro
  const svgParte = (p, da = 0) => p.valori.map((x, j) => svgDado(p.facce, x, da + j)).join('');

  // Numeri che scorrono durante il lancio, poi il risultato vero
  function anima(radice, durata = 650) {
    const w = typeof window !== 'undefined' ? window : {};
    if (w.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const testi = [...(radice?.querySelectorAll?.('.lancio text[data-v]:not([data-animato])') || [])];
    if (!testi.length) return;
    testi.forEach((t) => t.setAttribute('data-animato', '1'));
    const caso = (t) => {
      const ruolo = t.getAttribute('data-ruolo');
      if (ruolo === 'decine') return String(Math.floor(Math.random() * 10) * 10).padStart(2, '0');
      if (ruolo === 'unita') return String(Math.floor(Math.random() * 10));
      return String(1 + Math.floor(Math.random() * (Number(t.getAttribute('data-facce')) || 6)));
    };
    const fine = Date.now() + durata;
    const passo = () => {
      const finito = Date.now() >= fine;
      for (const t of testi) t.textContent = finito ? t.getAttribute('data-v') : caso(t);
      if (!finito) setTimeout(passo, 60);
    };
    passo();
  }

  window.DadiGrafica = { forma, cifre100, dadiDi, daDisegnare, svgDado, svgParte, anima, MASSIMO };
})();
