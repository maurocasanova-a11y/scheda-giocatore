'use strict';
// Talenti di PF1: elenco (da src/pf1-talenti-dati.js) e lettura dei prerequisiti scritti sul wiki
// in requisiti controllabili sulla scheda (caratteristiche, BAB, talenti, gradi, livelli, razza, incantesimi).
// Quello che non si riesce a leggere (privilegi di classe, allineamento…) resta "da verificare".
(function () {
  const norm = (s) => String(s).replace(/­/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  const voci = (window.PF1_TALENTI_DATI || []).map(([nome, en, tipi, prerequisiti, manuale, pagina, propri]) => ({
    nome, en, tipi: tipi ? tipi.split(', ') : [], prerequisiti, manuale, pagina: pagina || (propri ? '' : `Talenti/${nome}`), testo: propri?.testo || '', fonte: propri?.fonte || '',
  }));
  const perNome = new Map(voci.map((t) => [norm(t.nome), t]));
  const razze = new Map(Object.keys(window.PF1_RAZZE || {}).map((r) => [norm(r), r]));
  const CAR = { forza: 'FOR', for: 'FOR', destrezza: 'DES', des: 'DES', costituzione: 'COS', cos: 'COS', intelligenza: 'INT', int: 'INT', saggezza: 'SAG', sag: 'SAG', carisma: 'CAR', car: 'CAR' };

  // Divide alle virgole e ai punti e virgola che non sono tra parentesi
  function dividi(testo) {
    const out = [];
    let liv = 0, cur = '';
    for (const ch of testo) {
      if (ch === '(') liv++;
      if (ch === ')') liv = Math.max(0, liv - 1);
      if ((ch === ',' || ch === ';') && liv === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.replace(/^\s*(e|ed|oppure)\s+/i, '').replace(/[.\s]+$/, '').trim()).filter(Boolean);
  }

  // Alternative «A, B o C»: la «o» divide solo fuori dalle parentesi; «o superiore», «o inferiore», «o più» non dividono
  function alternative(pezzo) {
    const out = [];
    let liv = 0, da = 0;
    for (let i = 0; i < pezzo.length; i++) {
      if (pezzo[i] === '(') liv++;
      else if (pezzo[i] === ')') liv = Math.max(0, liv - 1);
      else if (liv === 0) {
        const m = pezzo.slice(i).match(/^\s+(?:od?|oppure)\s+(?!superiore|inferiore|più|piu|maggiore)/i);
        if (m) { out.push(pezzo.slice(da, i)); da = i + m[0].length; i = da - 1; }
      }
    }
    out.push(pezzo.slice(da));
    const l = out.map((x) => x.trim()).filter(Boolean);
    if (l.length < 2) return l;
    const ult = l[l.length - 1];
    let m;
    // Parti in comune scritte una volta sola: «Ladro o Ninja di 10° livello», «5 gradi in Diplomazia o Intimidire»
    if ((m = ult.match(/^.+?(\s+di \d+\s*[°º] livello)$/i))) return l.map((x) => (/\d/.test(x) ? x : x + m[1]));
    if ((m = l[0].match(/^(\d+ gradi in )/i))) return l.map((x) => (/\d/.test(x) ? x : m[1] + x));
    if ((m = ult.match(/^.+?(\s+\d+ grad[oi])$/i)) && /^(conoscenze|intrattenere|professione|artigianato)/i.test(l[0]) && !/\d/.test(l[0])) return l.map((x) => (/\d/.test(x) ? x : x + m[1]));
    // «capacità di lanciare A o B», «privilegio di classe A o B»: l'inizio vale anche per le voci dopo
    if ((m = l[0].match(/^((?:essere in grado|capacit[aà]) di lanciare(?: spontaneamente)?|privilegi[oi] di classe)\s/i))) return l.map((x, i) => (i && /^[A-Z]/.test(x) && !perNome.has(norm(x)) && !/^(bonus|\d|dote|capacit|privilegi|talento)/i.test(x) ? `${m[1]} ${x}` : x));
    return l;
  }
  const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5 };
  const classi = new Map(Object.keys(window.PF1_PROGRESSIONE || {}).map((c) => [norm(c), c]));

  // Un singolo requisito
  function atomo(s) {
    const t = s.trim().replace(/[.]+$/, '').replace(/^Prerequisit[io]\s*:\s*/i, '').replace(/^['’:\s]+(?=[A-Z])/, '').replace(/\s*\((?:vedi[^)]*|qualsiasi scuola)\)$/i, '').replace(/^talento\s+/i, '').replace(/^o\s+(?=[A-Z])/, '').trim();
    const n = norm(t);
    let m;
    if ((m = n.match(/^(?:tiro salvezza base su )?(tempra|riflessi|volonta)(?: base)? \+(\d+)$/))) return { k: 'ts', ts: m[1], v: +m[2] };
    if ((m = n.match(/^non avere livelli in una classe che conced[ae] il privilegio di classe (.+)$/))) return { k: 'nonpriv', nome: m[1] };
    if ((m = n.match(/^(?:almeno |possedere almeno )?(?:(un|uno|una|due|tre|quattro|cinque) )?(?:o piu )?(?:altr[oi] )?(?:(due|tre) )?(?:qualsiasi )?talent[oi] (?:di |d')?(.+?)(?: qualsiasi)?$/)) && tipoTalento(m[3])) return { k: 'ntal', tipo: tipoTalento(m[3]), v: NUMERI[m[1]] || NUMERI[m[2]] || 1 };
    if ((m = n.match(/^classe (.+)$/)) && classi.has(m[1])) return { k: 'classe', nome: classi.get(m[1]), v: 1 };
    if ((m = n.match(/^(.+?) liv\. ?(\d+)$/)) && classi.has(m[1])) return { k: 'classe', nome: classi.get(m[1]), v: +m[2] };
    if ((m = n.match(/^(?:qualsiasi allineamento|allineamento|qualsiasi|deve essere|bisogna essere) ((?:non )?(?:legale|caotico|neutrale|buono|malvagio)(?: (?:buono|malvagio|neutrale))?)$/)) || (m = n.match(/^((?:non )?(?:legale|caotico)|(?:legale|neutrale|caotico) (?:buono|malvagio|neutrale))$/))) return { k: 'allin', testo: m[1] };
    if ((m = n.match(/^conoscenze \((.+)\) (\d+) grad[oi]$/)) && /,| o /.test(m[1])) return { k: 'gradiuno', abil: m[1].split(/,\s*| o /).map((x) => `Conoscenze (${x.trim() === 'religione' ? 'religioni' : x.trim()})`), v: +m[2] };
    if ((m = n.match(/^intrattenere \((.+)\) (\d+) grad[oi]$/)) && / o /.test(m[1])) return { k: 'gradiuno', abil: m[1].split(/,\s*| o /).map((x) => `Intrattenere (${x.trim()})`), v: +m[2] };
    if ((m = n.match(/^(?:essere in grado|capacita) di lanciare incantesimi da (.+)$/))) { const l = m[1].split(/\/| o (?:da )?/).map((x) => classi.get(x)).filter(Boolean); if (l.length) return { k: 'incda', classi: l }; }
    if ((m = t.match(/^(?:essere in grado|capacit[aà]) di (?:preparare o )?lanciare (?:un incantesimo )?((?:[A-ZÀ-Ý]).+?)(?: come (?:incantesimo|capacità magica).*)?$/i)) && /^[A-ZÀ-Ý]/.test(m[1])) return { k: 'lancia', nome: m[1] };
    if ((m = n.match(/^(forza|destrezza|costituzione|intelligenza|saggezza|carisma|for|des|cos|int|sag|car)\.?\s+(\d+)(\s*\+|\s+o superiore)?$/))) return { k: 'car', c: CAR[m[1]], v: +m[2] };
    if ((m = n.match(/^(?:bonus di attacco base|bab)\s*\+?\s*(\d+)(\s+o superiore)?$/))) return { k: 'bab', v: +m[1] };
    if ((m = n.match(/^(?:(\d+)\s*[°º]?\s*(?:categoria|grado) mitic[oa]|(?:categoria|grado) mitic[oa]\s*(\d+))/))) return { k: 'mitico', v: +(m[1] || m[2]) };
    if ((m = n.match(/^(?:livello (?:di |dell'|del )?incantatore|li)\s*(\d+)\s*[°º]?(?:\s+o superiore)?$/))) return { k: 'li', v: +m[1] };
    if ((m = n.match(/^(?:livello del personaggio\s*(\d+)|(\d+)\s*[°º]\s*livello del personaggio|personaggio di (\d+)\s*[°º]\s*livello)/))) return { k: 'liv', v: +(m[1] || m[2] || m[3]) };
    if ((m = t.match(/^(.+?)\s+(\d+)\s+grad[oi]$/i)) || (m = t.match(/^(\d+)\s+grad[oi]\s+(?:in|di)\s+(.+)$/i))) {
      const [abil, v] = /^\d+$/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
      return { k: 'gradi', abil: abil.trim(), v: +v };
    }
    if ((m = t.match(/^(.+?)\s+di\s+(\d+)\s*[°º]\s*livello$/i)) || (m = t.match(/^(?:livello\s+)?(\d+)\s*[°º]?\s*(?:livello\s+)?(?:da|di|come)\s+(.+)$/i))) {
      const [nome, v] = /^\d+$/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
      if (/incantatore/i.test(nome)) return { k: 'li', v: +v };
      if (/personaggio/i.test(nome)) return { k: 'liv', v: +v };
      if (/scelto|selezionato|preso/i.test(nome)) return { k: 'testo', testo: t };
      if (/incantesim/i.test(nome)) return { k: 'inc', tipo: /arcani/i.test(nome) && !/divini/i.test(nome) ? 'arcani' : /divini/i.test(nome) && !/arcani/i.test(nome) ? 'divini' : '', L: +v };
      return { k: 'classe', nome: nome.trim(), v: +v };
    }
    if ((m = n.match(/^(\d+)\s*[°º]?\s*livello (?:di |dell')?incantatore$/))) return { k: 'li', v: +m[1] };
    if ((m = n.match(/^(\d+)\s+(?:o piu\s+)?dadi vita$/))) return { k: 'liv', v: +m[1] };
    if ((m = n.match(/^capacita di lanciare incantesimi( arcani| divini)?(?: di (\d+)\s*[°º] livello)?$/))) return { k: 'inc', tipo: (m[1] || '').trim(), L: +(m[2] || 0) };
    if ((m = t.match(/^privilegi[oi] di classe\s+(.+)$/i))) return { k: 'priv', nome: m[1].trim() };
    if ((m = t.match(/^tratt[oi] razzial[ei]\s+(.+)$/i))) return { k: 'tratto', nome: m[1].trim() };
    if ((m = n.match(/^allineamento\s+(.+)$/))) return { k: 'allin', testo: m[1] };
    if ((m = n.match(/^taglia\s+(minuscola|piccolissima|minuta|piccola|media|grande|enorme|mastodontica|colossale)(?:\s+o\s+(superiore|inferiore))?$/))) return { k: 'taglia', taglia: m[1], verso: m[2] || '' };
    if ((m = t.match(/^(.+?)\s+(\d+)\s*[°º]\s*livello$/i)) && !/incantatore|personaggio/i.test(m[1])) return { k: 'classe', nome: m[1].trim(), v: +m[2] };
    if (razze.has(n)) return { k: 'razza', nome: razze.get(n) };
    if (perNome.has(n)) return { k: 'tal', nome: perNome.get(n).nome, param: '' };
    if ((m = t.match(/^(.+?)\s*\(([^)]*)\)$/)) && perNome.has(norm(m[1]))) return { k: 'tal', nome: perNome.get(norm(m[1])).nome, param: m[2].trim() };
    return { k: 'testo', testo: t };
  }

  // Prerequisiti di un talento: elenco di requisiti, ognuno soddisfatto da una delle sue alternative
  const cache = new Map();
  function requisiti(talento) {
    if (cache.has(talento.nome)) return cache.get(talento.nome);
    const out = dividi((talento.prerequisiti || '').replace(/­/g, '').replace(/\s*Benef[ìi]ci?o\s*:[\s\S]*$/i, '')).map((pezzo) => {
      // "Intelligenza o Carisma 13": il punteggio vale per entrambe
      const dc = norm(pezzo).match(/^(forza|destrezza|costituzione|intelligenza|saggezza|carisma) o (forza|destrezza|costituzione|intelligenza|saggezza|carisma) (\d+)$/);
      if (dc) return { testo: pezzo, alt: [{ k: 'car', c: CAR[dc[1]], v: +dc[3] }, { k: 'car', c: CAR[dc[2]], v: +dc[3] }] };
      // Prima si prova intero (alcune frasi hanno una «o» che non divide); poi le alternative, ognuna per conto suo:
      // basta che una sia soddisfatta, e quelle che non si leggono restano da verificare
      const intero = atomo(pezzo);
      if (intero.k !== 'testo' && intero.k !== 'priv' && intero.k !== 'lancia' && intero.k !== 'tratto' && intero.k !== 'classe' && intero.k !== 'gradi') return { testo: pezzo, alt: [intero] };
      const alt = alternative(pezzo).map(atomo);
      // Un traguardo raccontato (Conseguimento) resta una frase sola
      return { testo: pezzo, alt: talento.tipi.includes('Conseguimento') && alt.some((a) => a.k === 'testo') ? [{ k: 'testo', testo: pezzo }] : alt };
    });
    // Talenti di Conseguimento: il traguardo è un racconto, le virgole non dividono requisiti diversi
    if (talento.tipi.includes('Conseguimento')) {
      const letto = (r) => r.alt.every((a) => a.k !== 'testo');
      for (let i = out.length - 2; i >= 0; i--) if (!letto(out[i]) && !letto(out[i + 1])) out.splice(i, 2, { testo: `${out[i].testo}, ${out[i + 1].testo}`, alt: [{ k: 'testo', testo: `${out[i].testo}, ${out[i + 1].testo}` }] });
    }
    // "Elfo, Gnomo o Nano": la virgola divide l'elenco, ma è una sola scelta tra razze. Le razze da sole seguite da un
    // gruppo di razze con «o» diventano un unico requisito con tutte le alternative
    const soloRazze = (r) => r.alt.length && r.alt.every((a) => a.k === 'razza');
    for (let i = out.length - 2; i >= 0; i--) {
      if (soloRazze(out[i]) && out[i].alt.length === 1 && soloRazze(out[i + 1]) && (out[i + 1].alt.length > 1 || out[i + 1].unite)) {
        out.splice(i, 2, { testo: `${out[i].testo}, ${out[i + 1].testo}`, alt: [...out[i].alt, ...out[i + 1].alt], unite: true });
      }
    }
    for (const r of out) delete r.unite;
    // I talenti mitici richiedono almeno la 1ª categoria mitica
    if (talento.tipi.includes('Mitico') && !out.some((r) => r.alt.some((a) => a.k === 'mitico'))) out.push({ testo: '1ª categoria mitica', alt: [{ k: 'mitico', v: 1 }] });
    cache.set(talento.nome, out);
    return out;
  }

  // Tipo di talento scritto in un prerequisito («Talenti di Metamagia», «Talento di Creazione Oggetto»)
  function tipoTalento(s) {
    const x = norm(s).replace(/^critic[oi]$/, 'critico');
    return tipi.find((t) => norm(t) === x) || '';
  }
  const tipi = [...new Set(voci.flatMap((t) => t.tipi))].sort((a, b) => a.localeCompare(b, 'it'));
  const manuali = [...new Set(voci.map((t) => t.manuale).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it'));
  window.PF1_TALENTI = { voci, perNome, norm, requisiti, tipi, manuali, talento: (nome) => perNome.get(norm(nome)) || null };
})();
