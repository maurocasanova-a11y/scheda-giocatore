'use strict';
// Attacchi naturali di compagni animali, famigli, eidolon e apparizioni (Pathfinder 1): dal testo della specie
// («morso (1d4), 2 zoccoli* (1d6)») a una riga per attacco con colpire e danni pronti da tirare.
// Regole (Golarion Insider, «Compagni Animali», «Attacchi Naturali», «Multiattacco»): BAB pieno; con l'asterisco l'attacco è
// secondario (−5, o −2 con Multiattacco, e metà FOR ai danni); un solo attacco aggiunge una volta e mezza la FOR.
(function () {
  const pulisci = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  // Divide il testo fuori dalle parentesi: la virgola e «e» uniscono, «o» apre un'alternativa
  function pezzi(testo) {
    const t = pulisci(testo).replace(/\)\s*(?:Caratteristiche|Speciali)\b.*$/i, ')').replace(/^(?:Caratteristiche|Speciali)\b.*$/i, '').replace(/\s\+\s+(?=\d*\s*[a-z]+ \()/gi, ', ');
    const out = [];
    let dentro = 0, da = 0, gruppo = 0;
    const metti = (fino) => { const x = t.slice(da, fino).trim(); if (x) out.push({ x, gruppo }); };
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(') dentro++;
      else if (t[i] === ')') dentro = Math.max(0, dentro - 1);
      else if (!dentro) {
        const m = t.slice(i).match(/^(?:\s*[,;/]\s*|\s+(e|o|oppure)\s+)/);
        if (m) { metti(i); if (/^op?/.test(m[1] || '')) gruppo++; da = i + m[0].length; i = da - 1; }
      }
    }
    metti(t.length);
    return out;
  }
  // [{ quanti, nome, dado, critico, unaEMezza, nota, secondario, primario, distanza, gruppo }]
  function leggi(testo) {
    return pezzi(testo).map(({ x, gruppo }) => {
      const stella = /\*/.test(x), sec = stella || /\(secondario\)/i.test(x), pri = /\(primario\)/i.test(x);
      const t = x.replace(/\*/g, '').replace(/\((?:primario|secondario)\)/gi, '').trim();
      const dentro = (t.match(/\(([^]*)\)/) || [])[1] || '';
      const fuori = t.replace(/\([^]*\)/, ' ');
      const md = (dentro.match(/^\s*(\d+d\d+)/) || fuori.match(/(\d+d\d+)/) || dentro.match(/(\d+d\d+)/) || [])[1] || '';
      const distanza = /distanza/i.test(dentro);
      const m = fuori.replace(/\d+d\d+/, ' ').replace(/[+\-–]\d+/g, ' ').trim().match(/^(\d+)?\s*(.*)$/);
      const nome = pulisci(m[2]);
      if (!nome) return null;
      const critico = (dentro.match(/((?:1[5-9]|20)[-–]20)?\/?([x×]\d)?/g) || []).filter((c) => c && c !== '/').join('/').replace(/^\//, '');
      const nota = distanza ? dentro : pulisci(dentro.replace(/^\s*\d+d\d+/, '').replace(/(?:(?:1[5-9]|20)[-–]20)?\/[x×]\d/, '').replace(/\+\s*1-1\/2\s*For/i, '').replace(/^\s*[+\-–]\s*\d+\b(?!d)/, '').replace(/^\s*(?:più|\+|,)\s*/i, ''));
      const puliti = nota.replace(/^\)\s*\(/, '');
      return { quanti: Number(m[1]) || 1, nome, dado: distanza ? '' : md, critico, unaEMezza: /1-1\/2/.test(dentro), nota: puliti, secondario: sec, primario: pri, distanza, gruppo };
    }).filter(Boolean);
  }
  // Dado di danno una categoria più grande (Attacco Naturale Migliorato)
  const PASSO = { '1d2': '1d3', '1d3': '1d4', '1d4': '1d6', '1d6': '1d8', '1d8': '2d6', '1d10': '2d8', '1d12': '3d6', '2d4': '2d6', '2d6': '3d6', '2d8': '3d8', '3d6': '4d6', '3d8': '4d8', '4d6': '6d6' };
  const radice = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(colpo|colpi) di /, '').replace(/[aeiou]+$/, '').replace(/gl$|h$/, '');
  const stesso = (a, b) => !!a && !!b && radice(a) === radice(b);
  // Tabella degli attacchi naturali: secondari se non è scritto altro (solo dove la specie non lo dice già)
  const SECONDARI = /^(ali|ala|colp[oi] d'ala|tentacol|zoccol|chel|colp[oi] di coda|cod[ae]\b)/i;

  // o: { testo, colpire, distanza (bonus a distanza), FOR (mod.), danni, bab, multi (ha il talento), speciale (la capacità
  // Multiattacco del compagno), tabella, poderoso,
  //      focalizzata / migliorato: nome dell'attacco scelto o '' se il talento non c'è }
  function calcola(o) {
    const voci = leggi(o.testo);
    const nomi = [...new Set(voci.map((v) => v.nome.toLowerCase()))];
    const perGruppo = (g) => voci.filter((v) => v.gruppo === g).reduce((a, v) => a + v.quanti, 0);
    const pp = o.poderoso ? 1 + Math.floor(Math.max(0, o.bab) / 4) : 0;
    const vale = (scelta, v) => scelta !== undefined && scelta !== null && (nomi.length === 1 || stesso(scelta, v.nome));
    const righe = voci.map((v) => {
      const solo = perGruppo(v.gruppo) === 1; // l'unico attacco naturale vale sempre come primario
      const sec = !solo && !v.primario && (v.secondario || (!!o.tabella && SECONDARI.test(v.nome)));
      const colpo = (v.distanza ? o.distanza : o.colpire) - (sec ? (o.multi || (o.speciale && perGruppo(v.gruppo) >= 3) ? 2 : 5) : 0) + (vale(o.focalizzata, v) ? 1 : 0) - (v.distanza ? 0 : pp);
      const molt = v.unaEMezza || solo ? 1.5 : sec ? 0.5 : 1;
      const forza = o.FOR > 0 ? Math.floor(o.FOR * molt) : o.FOR;
      const bonus = forza + (o.danni || 0) + Math.floor(2 * pp * molt);
      const dado = vale(o.migliorato, v) ? PASSO[v.dado] || v.dado : v.dado;
      return { ...v, dado, secondario: sec, solo, colpo, danni: dado ? `${dado}${bonus ? (bonus > 0 ? `+${bonus}` : bonus) : ''}` : '' };
    });
    // Sotto i tre attacchi, chi avrebbe Multiattacco colpisce una seconda volta con l'attacco primario a −5
    if (o.speciale) {
      const extra = [];
      for (const g of new Set(righe.map((r) => r.gruppo))) {
        const prima = righe.find((r) => r.gruppo === g && !r.secondario && !r.distanza);
        if (prima && perGruppo(g) < 3) extra.push({ dopo: prima, r: { ...prima, quanti: 1, colpo: prima.colpo - 5, secondo: true } });
      }
      for (const e of extra) righe.splice(righe.indexOf(e.dopo) + 1, 0, e.r);
    }
    return righe;
  }
  window.AttacchiCompagno = { leggi, calcola, stesso };
})();
