// Motore dei dadi. Notazione supportata (termini sommati o sottratti):
//   2d6+3      dadi e costanti
//   d20, d%    un dado (d% = d100)
//   4d6kh3     tieni i 3 più alti (kl = più bassi)
//   2d6r2      ripeti una volta i dadi con risultato fino a 2 (vale il nuovo)
//   2d6m2      i dadi con risultato sotto 2 contano 2
//   6d10>=6    riserva: conta i dadi con risultato >= 6
//   6d10s6     riserva Storyteller (Vampiri: Secoli Bui): successi >= 6, ogni 1 ne annulla uno;
//              nessun successo e almeno un 1 = fallimento critico. «6d10s6x» = specializzazione (i 10 valgono 2)
(function () {
  function casuale(facce) {
    // Estrazione senza sbilanciamento tramite il generatore crittografico.
    const buf = new Uint32Array(1);
    const limite = Math.floor(0x100000000 / facce) * facce;
    let x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limite);
    return (x % facce) + 1;
  }

  function tira(input) {
    let s = String(input || '').toLowerCase().replace(/\s+/g, '').replace(/d%/g, 'd100');
    if (!s) throw new Error("Scrivi un'espressione, es. 1d20+5");
    if (!/^[+-]/.test(s)) s = '+' + s;
    const termini = s.match(/[+-][^+-]+/g);
    if (!termini || termini.join('') !== s) throw new Error('Espressione non valida');
    if (termini.length > 20) throw new Error('Troppi termini (massimo 20)');

    const parti = [];
    let totale = 0;
    let riserva = false;
    let storyteller = null;
    for (const t of termini) {
      const segno = t[0] === '-' ? -1 : 1;
      const corpo = t.slice(1);
      const m = corpo.match(/^(\d*)d(\d+)(?:(kh|kl)(\d+)|>=(\d+)|r(\d+)|m(\d+)|s(\d+)(x?))?$/);
      if (m) {
        const n = m[1] === '' ? 1 : parseInt(m[1], 10);
        const facce = parseInt(m[2], 10);
        if (n < 1 || n > 200) throw new Error('Da 1 a 200 dadi per termine');
        if (facce < 2 || facce > 1000) throw new Error('Il dado deve avere da 2 a 1000 facce');
        const valori = Array.from({ length: n }, () => ({ v: casuale(facce) }));
        let sub = 0;
        let mod = '';
        if (m[3]) {
          const k = parseInt(m[4], 10);
          if (k < 1 || k > n) throw new Error(`Puoi tenere da 1 a ${n} dadi`);
          const ordinati = valori.map((x, i) => i).sort((a, b) => m[3] === 'kh' ? valori[b].v - valori[a].v : valori[a].v - valori[b].v);
          ordinati.slice(k).forEach((i) => { valori[i].scartato = true; });
          sub = valori.filter((x) => !x.scartato).reduce((a, x) => a + x.v, 0);
          mod = m[3] + k;
        } else if (m[5]) {
          const soglia = parseInt(m[5], 10);
          valori.forEach((x) => { x.successo = x.v >= soglia; });
          sub = valori.filter((x) => x.successo).length;
          mod = '>=' + soglia;
          riserva = true;
        } else if (m[8]) {
          const diff = parseInt(m[8], 10);
          if (diff < 2 || diff > facce) throw new Error(`Difficoltà da 2 a ${facce}`);
          const spec = m[9] === 'x';
          valori.forEach((x) => { x.successo = x.v >= diff; x.uno = x.v === 1; if (spec && x.v === 10 && x.successo) x.doppio = true; });
          const successi = valori.reduce((a, x) => a + (x.successo ? (x.doppio ? 2 : 1) : 0), 0);
          const uni = valori.filter((x) => x.uno).length;
          sub = Math.max(0, successi - uni);
          mod = 's' + diff + (spec ? 'x' : '');
          riserva = true;
          const st = storyteller || { successi: 0, uni: 0, diff, spec };
          st.successi += successi; st.uni += uni;
          storyteller = st;
        } else {
          if (m[6]) { mod = 'r' + m[6]; for (const x of valori) if (x.v <= parseInt(m[6], 10)) { x.prima = x.v; x.v = casuale(facce); } }
          if (m[7]) { mod = 'm' + m[7]; for (const x of valori) x.v = Math.max(x.v, Math.min(facce, parseInt(m[7], 10))); }
          sub = valori.reduce((a, x) => a + x.v, 0);
        }
        valori.forEach((x) => { x.max = x.v === facce; x.min = x.v === 1; });
        parti.push({ tipo: 'dadi', segno, n, facce, mod, valori, sub });
        totale += segno * sub;
      } else if (/^\d+$/.test(corpo)) {
        const v = parseInt(corpo, 10);
        parti.push({ tipo: 'num', segno, v });
        totale += segno * v;
      } else {
        throw new Error(`Termine non valido: «${corpo}»`);
      }
    }
    const out = { espr: String(input).trim(), totale, parti, riserva };
    if (storyteller) {
      // Fallimento critico: nessun successo tirato e almeno un 1 (un successo automatico della Volontà lo evita)
      storyteller.critico = storyteller.successi === 0 && storyteller.uni > 0 && totale <= 0;
      out.totale = Math.max(0, totale);
      out.storyteller = storyteller;
    }
    return out;
  }

  window.Dadi = { tira };
})();
