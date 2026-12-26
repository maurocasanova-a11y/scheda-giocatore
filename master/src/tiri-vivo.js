'use strict';
// Tiri dei giocatori nella sessione dal vivo: cosa parte dalla scheda del giocatore e come lo legge il master.
// Il tiro lo fa sempre il dispositivo del giocatore; al master arriva il risultato già pronto, da mostrare.
(function () {
  const testo = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  // «1d20 [12] + 5», con i dadi scartati tra parentesi tonde
  function dettaglio(parti) {
    return (parti || []).map((p, i) => {
      const s = i === 0 && p.segno > 0 ? '' : p.segno > 0 ? ' + ' : ' − ';
      if (p.tipo === 'num') return `${s}${p.v}`;
      return `${s}${p.n}d${p.facce} [${p.valori.map((x) => (x.scartato ? `(${x.v})` : x.v)).join(' ')}]`;
    }).join('');
  }
  // A cosa serve il tiro, dalla chiave del tasto («colpo:id», «inc:id:att», «danni:id») e dall'etichetta: colpo, danni, cura o ''
  function perCosa(chiave, etichetta = '', espr = '') {
    if (/PF recuperati|\bcur[ae]\b/i.test(etichetta)) return 'cura';
    if (/PF temporanei/i.test(etichetta)) return '';
    if (/(^|[:|])(colpo|att|incatt|ondata)([:|]|$)/.test(chiave)) return 'colpo';
    if (!chiave || /^\d*d20(?!\d)/i.test(espr)) return '';
    return /(^|[:|])(danni|critico|due|duecritico|furtivo|nascosto4?|studiato|extra)([:|]|$)/.test(chiave) || /\bdanni\b/i.test(etichetta) ? 'danni' : '';
  }
  // Dal tiro fatto sulla scheda a ciò che si manda; null se è di un altro personaggio dello stesso dispositivo
  function confeziona(tiro, nomePg) {
    if (!tiro || !Number.isFinite(Number(tiro.totale))) return null;
    let etichetta = testo(tiro.etichetta, 160);
    const m = etichetta.match(/^(.*?)\s*·\s*(.*)$/);
    // «Rex (Nira) · morso»: il compagno del personaggio collegato
    const compagno = !!m && !!nomePg && m[1].endsWith(` (${testo(nomePg, 160)})`);
    if (m && m[1] && !compagno && m[1] !== testo(nomePg, 160)) return null;
    if (m) etichetta = compagno ? `${m[1].slice(0, -testo(nomePg, 160).length - 3)}: ${m[2]}` : m[2];
    const d20 = (tiro.parti || []).filter((p) => p.tipo === 'dadi' && p.facce === 20).flatMap((p) => p.valori).filter((x) => !x.scartato);
    const nat = d20.length === 1 && [1, 20].includes(d20[0].v) ? d20[0].v : 0;
    return { etichetta: etichetta.slice(0, 100), espr: testo(tiro.espr, 60), totale: Number(tiro.totale), dettaglio: dettaglio(tiro.parti).slice(0, 160), ...(nat ? { nat } : {}), ...(tiro.esito || tiro.nota ? { esito: testo(tiro.esito || tiro.nota, 40) } : {}) };
  }
  // Dal database al master: solo testi corti e numeri (chi scrive è il dispositivo di un giocatore); null se non è un tiro valido
  function leggi(t) {
    if (!t || typeof t !== 'object') return null;
    const totale = Number(t.totale);
    if (t.totale === null || t.totale === '' || !Number.isFinite(totale) || Math.abs(totale) > 100000) return null;
    const etichetta = testo(t.etichetta, 100);
    const espr = testo(t.espr, 60);
    return { etichetta, espr, totale, dettaglio: testo(t.dettaglio, 160), nat: [1, 20].includes(t.nat) ? t.nat : 0, esito: testo(t.esito, 40),
      ...(['colpo', 'danni', 'cura'].includes(t.per) && Array.isArray(t.bersagli) ? { per: t.per, bersagli: t.bersagli.slice(0, 20).map((x) => testo(x, 60)) } : {}), iniziativa: /^iniziativa\b/i.test(etichetta) && /^\d*d20/i.test(espr) };
  }
  // Una riga di testo, per il registro e per i master con una versione più vecchia
  const riga = (t) => `🎲 ${t.etichetta || t.espr}: ${t.totale}${t.dettaglio ? ` (${t.dettaglio})` : ''}${t.nat ? ` · ${t.nat} naturale` : ''}`;
  window.TiriVivo = { perCosa, confeziona, leggi, riga, dettaglio };
})();
