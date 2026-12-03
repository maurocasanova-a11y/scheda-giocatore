'use strict';
// Bozza per il diario a partire dal registro dello scontro: chi c'era, i momenti importanti round per round, com'è finita.
// Non inventa niente: usa solo le righe scritte dal tracker (src/tracker.js, «annota») e lo stato finale dei combattenti.
(function () {
  const base = (nome) => String(nome).replace(/\s+\d+$/, '');
  // "Goblin 1, Goblin 2, Goblin 3" → "Goblin ×3"; chi è da solo tiene il nome intero
  function raggruppa(nomi) {
    const g = new Map();
    for (const x of nomi) { const k = base(x); if (!g.has(k)) g.set(k, []); g.get(k).push(x); }
    return [...g].map(([k, l]) => (l.length > 1 ? `${k} ×${l.length}` : l[0]));
  }
  const elenco = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : l[0] || '');
  const senzaIcona = (t) => t.replace(/^[^\p{L}\p{N}«"]+/u, '');

  // Una riga del registro → momento da raccontare ('' se non è importante); stato raccoglie caduti e colpo più forte
  function momento(t, stato) {
    let m;
    if ((m = t.match(/^(.+) subisce (\d+) danni( non letali)? \(PF [^)]*\)( — a terra!)?$/))) {
      const [, chi, quanti, , terra] = m;
      if (Number(quanti) > stato.colpo.danni) stato.colpo = { danni: Number(quanti), chi };
      if (!terra) return '';
      stato.caduti.add(chi);
      return `${chi} va a terra (${quanti} danni)`;
    }
    // Dal vivo: PF segnati dal giocatore sulla sua scheda
    if ((m = t.match(/^❤ (.+): PF (-?\d+) → (-?\d+)$/))) return Number(m[2]) > 0 && Number(m[3]) <= 0 ? `${m[1]} va a terra` : '';
    if ((m = t.match(/^☠ (.+?) muore\b/))) { stato.caduti.add(m[1]); return senzaIcona(t); }
    if ((m = t.match(/^💤 (.+?) va a 0 PF/))) { stato.caduti.add(m[1]); return senzaIcona(t); }
    if (/^🩸 .*(va a 0 PF|torna morente)/.test(t) || /^(💚|💪|✋|🩹|😲)/.test(t)) return senzaIcona(t);
    if (/^✨ .+ lancia /.test(t)) return senzaIcona(t);
    if ((m = t.match(/^Round di sorpresa: agiscono (.+); sorpresi (.+)$/))) return `Di sorpresa agiscono ${m[1]}; colti alla sprovvista ${m[2]}`;
    if ((m = t.match(/^(?:Sorpresi|Ignari)\b[^:]*: ([^(]+)/))) return `Colti di sorpresa: ${m[1].trim()}`;
    if (/^(.+) entra nello scontro$/.test(t)) return t;
    if ((m = t.match(/^Rinforzi: (.+)$/))) return `arrivano rinforzi (${m[1]})`;
    if ((m = t.match(/^(.+) lascia lo scontro$/))) return stato.caduti.has(m[1]) ? '' : t;
    return '';
  }
  // Nomi scritti nella riga iniziale: servono per chi è stato tolto dal tracker durante lo scontro
  function iniziali(registro) {
    const r = [...registro].reverse().find((x) => /^Inizio dello scontro/.test(x.testo));
    const m = r?.testo.match(/Iniziativa: (.+)$/);
    return m ? m[1].split(/,\s*/).map((x) => x.replace(/\s+-?\d+(\.\d+)?$/, '').trim()).filter(Boolean) : [];
  }

  // s: { nome (dello scontro preparato, se c'è), registro: [{ round, testo }], round, combattenti: [{ nome, tipo: 'PG' | 'altro' | 'nemico', giu: '' | 'Morto'…, parte }] }
  // parte = PF rimasti da 0 a 1; ricompense = righe di testo. Restituisce { titolo, testo }
  function crea(s) {
    const registro = s.registro || [];
    const stato = { caduti: new Set(), colpo: { danni: 0, chi: '' } };
    const perRound = [];
    for (const x of registro) {
      const t = momento(String(x.testo || ''), stato);
      if (!t) continue;
      let g = perRound.find((y) => y.round === x.round);
      if (!g) perRound.push(g = { round: x.round, righe: [] });
      if (g.righe.at(-1) !== t) g.righe.push(t);
    }
    const pg = s.combattenti.filter((x) => x.tipo === 'PG');
    const altri = s.combattenti.filter((x) => x.tipo === 'altro');
    const usciti = iniziali(registro).filter((n) => !s.combattenti.some((x) => x.nome === n) && !(s.personaggi || []).includes(n));
    const nemici = [...s.combattenti.filter((x) => x.tipo === 'nemico').map((x) => ({ nome: x.nome, giu: !!x.giu })), ...usciti.map((n) => ({ nome: n, giu: stato.caduti.has(n), uscito: true }))];
    const cita = (x) => `@[${x.nome}]`;
    const contro = raggruppa(nemici.map((x) => x.nome));
    const titolo = s.nome ? s.nome : contro.length ? `Scontro con ${elenco(contro.length > 4 ? [...contro.slice(0, 3), 'altri'] : contro)}` : 'Scontro';

    const righe = [`**⚔ ${titolo}**${s.round ? ` (${s.round} round)` : ''}`, ''];
    if (pg.length) righe.push(`Hanno combattuto: ${elenco(pg.map(cita))}.`);
    if (altri.length) righe.push(`C'erano anche: ${elenco(altri.map(cita))}.`);
    if (s.nome && contro.length) righe.push(`Contro: ${elenco(contro)}.`);
    if (perRound.length) {
      righe.push('', '**Cosa è successo**');
      const MASSIMO = 40;
      let quante = 0;
      for (const g of perRound) {
        const l = g.righe.slice(0, Math.max(0, MASSIMO - quante));
        quante += g.righe.length;
        if (l.length) righe.push(`- ${g.round ? `Round ${g.round}` : 'Sorpresa'}: ${l.join('; ')}.`);
      }
      if (quante > MASSIMO) righe.push(`- … e altri ${quante - MASSIMO} momenti (nel registro completo).`);
    }
    righe.push('', '**Com\'è finita**');
    const giu = nemici.filter((x) => x.giu), su = nemici.filter((x) => !x.giu && !x.uscito), via = nemici.filter((x) => !x.giu && x.uscito);
    if (nemici.length && giu.length === nemici.length) righe.push('- Tutti i nemici sono stati sconfitti.');
    else {
      if (giu.length) righe.push(`- Sconfitti: ${elenco(raggruppa(giu.map((x) => x.nome)))}.`);
      if (su.length) righe.push(`- Ancora in piedi: ${elenco(raggruppa(su.map((x) => x.nome)))}.`);
      if (via.length) righe.push(`- Usciti dallo scontro: ${elenco(raggruppa(via.map((x) => x.nome)))}.`);
    }
    const aTerra = [...pg, ...altri].filter((x) => x.giu);
    const feriti = [...pg, ...altri].filter((x) => !x.giu && x.parte !== null && x.parte <= 0.5);
    if (aTerra.length) righe.push(`- A terra alla fine: ${elenco(aTerra.map((x) => `${cita(x)} (${String(x.giu).toLowerCase()})`))}.`);
    if (feriti.length) righe.push(`- Con metà dei PF o meno: ${elenco(feriti.map(cita))}.`);
    if (pg.length && !aTerra.length && !feriti.length) righe.push('- Il gruppo ne esce in buone condizioni.');
    if (stato.colpo.danni) righe.push(`- Colpo più forte: ${stato.colpo.danni} danni a ${stato.colpo.chi}.`);
    const r = s.ricompense || []; // righe già pronte (src/fine-scontro.js)
    if (r.length) righe.push('', '**Ricompense**', ...r.map((x) => `- ${x}`));
    const trovato = r.some((x) => /^(Monete|Oggetti)/.test(x));
    righe.push('', trovato ? '*Da completare: dove è successo e perché si è combattuto.*' : '*Da completare: dove è successo, perché si è combattuto, cosa hanno trovato.*');
    return { titolo, testo: righe.join('\n') };
  }
  window.RiassuntoScontro = { crea };
})();
