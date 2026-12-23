'use strict';
// Scrittura: carattere e grandezza.
// 1) Preferenza generale (per questo dispositivo, salvata nel browser/app): carattere e grandezza di tutti i riquadri
//    in cui si scrive e dei testi che ne escono (diario, lore, appunti).
// 2) Pezzi di testo: nel diario si scrive [car=Cinzel]…[/car] e [dim=grande]…[/dim] (la barra sopra il riquadro lo fa da sola);
//    nelle pagine di lore il testo selezionato diventa uno <span> con carattere e grandezza.
(function () {
  const CHIAVE = 'cronache-scrittura';
  // Caratteri: quelli dei temi (inclusi nell'app, vanno anche senza connessione) e quelli di sistema più comuni
  const CARATTERI = [
    ['Alegreya', "'Alegreya', Georgia, serif", 'tema'],
    ['Cinzel', "'Cinzel', Georgia, serif", 'tema'],
    ['Exo 2', "'Exo 2', 'Segoe UI', sans-serif", 'tema'],
    ['Orbitron', "'Orbitron', 'Segoe UI', sans-serif", 'tema'],
    ['Georgia', "Georgia, 'Times New Roman', serif", 'sistema'],
    ['Times New Roman', "'Times New Roman', Times, serif", 'sistema'],
    ['Palatino', "'Palatino Linotype', Palatino, 'Book Antiqua', serif", 'sistema'],
    ['Arial', 'Arial, Helvetica, sans-serif', 'sistema'],
    ['Verdana', 'Verdana, Geneva, sans-serif', 'sistema'],
    ['Segoe UI', "'Segoe UI', Roboto, Arial, sans-serif", 'sistema'],
    ['Courier New', "'Courier New', Courier, monospace", 'sistema'],
  ];
  // Grandezza generale (in pixel) e grandezze dei pezzi di testo (relative al testo intorno)
  const DIM_GENERALI = [['', 'Normale'], ['14', 'Piccola'], ['18', 'Grande'], ['21', 'Molto grande'], ['24', 'Enorme']];
  // Sfondi a scelta per le campagne di Pathfinder 1 (colori in src/tema.css, classe pf1-sfondo-… sulla pagina)
  const SFONDI_PF1 = [['', 'Rovine di Thassilon (giada e oro antico)'], ['varisia', 'Mappa di Varisia (cuoio e pergamena)'], ['rune', 'Pietre delle Rune (viola arcano)'],
    ['cheliax', 'Cheliax infernale (rosso brace e nero)'], ['kyonin', 'Foresta di Kyonin (verde bosco e argento)'], ['shackles', 'Mare delle Shackles (blu profondo e bronzo)'],
    ['osirion', 'Sabbie di Osirion (sabbia, lapislazzuli e oro)'], ['irrisen', 'Inverno di Irrisen (ghiaccio e argento)'], ['absalom', 'Absalom e la Pietra Stellare (grafite e oro)'],
    ['ferita', 'Ferita del Mondo (viola demoniaco e magenta)'], ['tavolo', 'Tavolo del master (lanterna, mappa e drago)'], ['reale', 'Cavalieri e draghi (blu notte, cornici d\'oro e pergamena)'], ['gotico', 'Gotico oscuro (nero, ferro con le spine e rosso sangue)']];
  // Temi a scelta per le campagne di D&D 5e
  const TEMI_VSB = [['', 'Sangue e pergamena'], ['gotico', 'Gotico oscuro (nero, ferro con le spine e rosso sangue)']]; // Vampiri: Secoli Bui
  const TEMI_DND = [['', 'Grimorio arcano (cuoio scuro, oro e viola)'], ['reale', 'Cavalieri e draghi (blu notte, cornici d\'oro e pergamena)'], ['gotico', 'Gotico oscuro (nero, ferro con le spine e rosso sangue)']];
  // Sfondo generale dell'app (Campagne, Biblioteca, Archivio… e campagne di D&D): l'immagine del tavolo del master o il fondo semplice
  const sfondoApp = () => { try { return localStorage.getItem('sfondo-app') === 'semplice' ? 'semplice' : ''; } catch { return ''; } };
  // Ingrandimento di tutta la pagina (per schermi grandi o lontani), in percentuale
  const ZOOM = [['', '100% (normale)'], ['80', '80%'], ['90', '90%'], ['110', '110%'], ['125', '125%'], ['150', '150%'], ['175', '175%'], ['200', '200%']];
  const DIM_PEZZI = [['piccolo', 'Piccolo', '0.85em'], ['grande', 'Grande', '1.25em'], ['moltogrande', 'Molto grande', '1.6em'], ['enorme', 'Enorme', '2.1em']];

  const stackDi = (nome) => CARATTERI.find((c) => c[0].toLowerCase() === String(nome || '').trim().toLowerCase())?.[1] || '';
  const nomeDi = (nome) => CARATTERI.find((c) => c[0].toLowerCase() === String(nome || '').trim().toLowerCase())?.[0] || '';
  const emDi = (k) => DIM_PEZZI.find((d) => d[0] === String(k || '').trim().toLowerCase().replace(/\s+/g, ''))?.[2] || '';
  const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  // ---- Preferenza generale ----
  function leggi() {
    try {
      const v = JSON.parse(localStorage.getItem(CHIAVE) || '{}');
      return { font: nomeDi(v.font), dim: DIM_GENERALI.some((d) => d[0] && d[0] === String(v.dim)) ? String(v.dim) : '', pf1: SFONDI_PF1.some((x) => x[0] && x[0] === v.pf1) ? v.pf1 : '', dnd: TEMI_DND.some((x) => x[0] && x[0] === v.dnd) ? v.dnd : '', vsb: TEMI_VSB.some((x) => x[0] && x[0] === v.vsb) ? v.vsb : '',
        zoom: ZOOM.some((z) => z[0] && z[0] === String(v.zoom)) ? String(v.zoom) : '' };
    } catch { return { font: '', dim: '', pf1: '', dnd: '', vsb: '', zoom: '' }; }
  }
  function applica(p = leggi()) {
    const r = globalThis.document?.documentElement;
    if (!r?.classList || !r.style) return; // fuori da una pagina vera (prove)
    r.classList.toggle('scrittura-font', !!p.font);
    r.classList.toggle('scrittura-dim', !!p.dim);
    if (p.font) r.style.setProperty('--scrittura-font', stackDi(p.font)); else r.style.removeProperty('--scrittura-font');
    if (p.dim) r.style.setProperty('--scrittura-dim', `${p.dim}px`); else r.style.removeProperty('--scrittura-dim');
    for (const [k] of SFONDI_PF1) if (k) r.classList.toggle(`pf1-sfondo-${k}`, p.pf1 === k);
    // Zoom della pagina: nell'app del PC è lo zoom vero della finestra (come Ctrl +). Lo «zoom» CSS non si usa più:
    // sposta le coordinate dei clic e i segnalini sulle mappe finivano nel punto sbagliato. Nel browser c'è Ctrl + / Ctrl −
    temaReale(p);
    r.classList.toggle('sfondo-semplice', sfondoApp() === 'semplice');
    r.style.zoom = '';
    r.classList.remove('con-zoom');
    if (zoomVero()) globalThis.gdr.zoom(p.zoom ? Number(p.zoom) / 100 : 1);
  }
  // Temi «Cavalieri e draghi» (src/tema-reale.css) e «Gotico oscuro» (src/tema-gotico.css): dipendono dalla pagina, quindi app.js lo richiama a ogni cambio; con i colori chiari non si usano
  function temaReale(p = leggi()) {
    const b = globalThis.document?.body?.classList;
    if (!b?.contains) return;
    const chiaro = document.documentElement.classList.contains('gr-chiaro');
    for (const k of ['reale', 'gotico']) b.toggle(`tema-${k}`, !chiaro && ((p.pf1 === k && b.contains('tema-pf1')) || (p.dnd === k && b.contains('tema-dnd')) || (p.vsb === k && b.contains('tema-vsb'))));
  }
  const zoomVero = () => typeof globalThis.gdr?.zoom === 'function';
  function salva(p) {
    try { localStorage.setItem(CHIAVE, JSON.stringify(p)); } catch { /* niente: vale solo per questa volta */ }
    applica(p);
  }
  const opzioniFont = (scelto, vuoto) => `${vuoto ? `<option value="">${vuoto}</option>` : ''}
    <optgroup label="Caratteri dell'app">${CARATTERI.filter((c) => c[2] === 'tema').map((c) => `<option value="${escA(c[0])}" style="font-family:${escA(c[1])}" ${c[0] === scelto ? 'selected' : ''}>${c[0]}</option>`).join('')}</optgroup>
    <optgroup label="Caratteri del computer">${CARATTERI.filter((c) => c[2] === 'sistema').map((c) => `<option value="${escA(c[0])}" style="font-family:${escA(c[1])}" ${c[0] === scelto ? 'selected' : ''}>${c[0]}</option>`).join('')}</optgroup>`;

  // Finestra della preferenza generale, con l'anteprima
  function apri() {
    const p = leggi();
    const o = document.createElement('div');
    o.className = 'rit-fondo';
    o.innerHTML = `<div class="rit-finestra scr-finestra" role="dialog" aria-label="Carattere e grandezza della scrittura">
      <h3>Aa · Zoom, carattere, grandezza e sfondo</h3>
      ${zoomVero() ? `<label>Zoom della pagina <select data-scr="zoom">${ZOOM.map(([v, t]) => `<option value="${v}" ${v === p.zoom ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="muto">Ingrandisce tutta l'app (menu, schede, tracker), utile sugli schermi grandi; solo su questo dispositivo.</p>`
        : '<p class="muto">Zoom della pagina: nel browser usa <b>Ctrl +</b> e <b>Ctrl −</b> (sul Mac ⌘), o allarga con due dita sul tablet.</p><input type="hidden" data-scr="zoom" value="">'}
      <p class="muto">Carattere e grandezza valgono per tutti i riquadri in cui scrivi e per i testi del diario e della lore, solo su questo dispositivo.</p>
      <label>Carattere <select data-scr="font">${opzioniFont(p.font, 'Quello del tema (normale)')}</select></label>
      <label>Grandezza <select data-scr="dim">${DIM_GENERALI.map(([v, t]) => `<option value="${v}" ${v === p.dim ? 'selected' : ''}>${t}${v ? ` (${v} px)` : ''}</option>`).join('')}</select></label>
      <div class="scr-anteprima">Il drago si posò sulla torre: «Chi osa svegliarmi?» — 1234567890</div>
      <label>Tema di Pathfinder 1 <select data-scr="pf1">${SFONDI_PF1.map(([v, t]) => `<option value="${v}" ${v === p.pf1 ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Tema di D&amp;D 5e <select data-scr="dnd">${TEMI_DND.map(([v, t]) => `<option value="${v}" ${v === p.dnd ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Tema di Vampiri: Secoli Bui <select data-scr="vsb">${TEMI_VSB.map(([v, t]) => `<option value="${v}" ${v === p.vsb ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="muto">Il tema cambia le pagine delle campagne di quel gioco, solo su questo dispositivo.</p>
      <label>Sfondo dell'app <select data-scr-sfondo><option value="">Tavolo del master (lanterna, mappa e drago)</option><option value="semplice" ${sfondoApp() === 'semplice' ? 'selected' : ''}>Semplice (solo colore)</option></select></label>
      <p class="muto">Per le pagine generali e le campagne di D&D; Starfinder e Vampiri hanno il loro.</p>
      ${globalThis.Grafica ? `<label>Effetti grafici <select data-scr-grafica>${[['', 'Tutti, se Windows non ha le animazioni spente'], ['sempre', 'Tutti, sempre (anche con le animazioni di Windows spente)'], ['statici', 'Senza particelle dello sfondo'], ['spenti', 'Nessuna animazione (computer lenti)']].map(([v, t]) => `<option value="${v}" ${v === globalThis.Grafica.livello() ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="muto">Particelle a tema (braci, scintille arcane, stelle, nebbia), numeri di danno e cura, lampi dei dadi: solo su questo dispositivo.</p>
      <label>Colori <select data-scr-chiaro><option value="">Scuri (normale)</option><option value="1" ${globalThis.Grafica.chiaro() ? 'selected' : ''}>Chiari, per giocare di giorno o con il proiettore</option></select></label>` : ''}
      <div class="pf-piede"><button type="button" class="primario" data-scr-k="ok">Fatto</button><button type="button" data-scr-k="reset">Torna come prima</button></div>
    </div>`;
    const anteprima = () => {
      const f = o.querySelector('[data-scr="font"]').value, d = o.querySelector('[data-scr="dim"]').value, sf = o.querySelector('[data-scr="pf1"]').value, z = o.querySelector('[data-scr="zoom"]').value;
      const a = o.querySelector('.scr-anteprima');
      a.style.fontFamily = stackDi(f) || '';
      a.style.fontSize = d ? `${d}px` : '';
      salva({ font: f, dim: d, pf1: sf, dnd: o.querySelector('[data-scr="dnd"]').value, vsb: o.querySelector('[data-scr="vsb"]').value, zoom: z });
    };
    const chiudi = () => { document.removeEventListener('keydown', esce); o.remove(); };
    const esce = (e) => { if (e.key === 'Escape') chiudi(); };
    o.addEventListener('change', (e) => { if (e.target.matches?.('[data-scr-sfondo]')) { try { if (e.target.value) localStorage.setItem('sfondo-app', e.target.value); else localStorage.removeItem('sfondo-app'); } catch { /* solo per ora */ } applica(); return; } if (e.target.matches?.('[data-scr-grafica]')) { globalThis.Grafica?.imposta(e.target.value); return; } if (e.target.matches?.('[data-scr-chiaro]')) { globalThis.Grafica?.impostaChiaro(!!e.target.value); temaReale(); return; } anteprima(); });
    o.addEventListener('click', (e) => {
      const b = e.target.closest('[data-scr-k]');
      if (b?.dataset.scrK === 'reset') { for (const k of ['font', 'dim', 'pf1', 'dnd', 'vsb', 'zoom']) o.querySelector(`[data-scr="${k}"]`).value = ''; anteprima(); return; }
      if (b || e.target === o) chiudi();
    });
    document.addEventListener('keydown', esce);
    document.body.appendChild(o);
    anteprima();
    o.querySelector('select').focus();
  }

  // ---- Pezzi di testo nel diario: segni [car=…] e [dim=…] ----
  // Da testo già "escapato" a HTML: solo caratteri e grandezze dell'elenco, il resto resta com'è
  function formato(html) {
    let s = String(html), prima;
    do {
      prima = s;
      s = s.replace(/\[car=([^\]\n]{1,40})\]([\s\S]*?)\[\/car\]/g, (t, nome, dentro) => (stackDi(nome) ? `<span style="font-family:${escA(stackDi(nome))}">${dentro}</span>` : t))
        .replace(/\[dim=([^\]\n]{1,20})\]([\s\S]*?)\[\/dim\]/g, (t, k, dentro) => (emDi(k) ? `<span style="font-size:${emDi(k)}">${dentro}</span>` : t));
    } while (s !== prima);
    return s;
  }
  // Testo senza i segni (per ricerche, anteprime, estratti)
  const senzaSegni = (s) => String(s ?? '').replace(/\[(car|dim)=[^\]\n]{1,40}\]|\[\/(car|dim)\]/g, '');

  // Barra sopra un riquadro di testo (textarea): carattere, grandezza, grassetto, corsivo
  function barra(idTextarea) {
    const id = escA(idTextarea);
    return `<div class="scr-barra" data-scr-per="${id}" role="toolbar" aria-label="Formattazione del testo selezionato">
      <select data-scr-pezzo="car" title="Carattere del testo selezionato">${opzioniFont('', 'Carattere…')}</select>
      <select data-scr-pezzo="dim" title="Grandezza del testo selezionato"><option value="">Grandezza…</option>${DIM_PEZZI.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
      <button type="button" class="btn-mini" data-scr-avvolgi="**" title="Grassetto"><b>G</b></button>
      <button type="button" class="btn-mini" data-scr-avvolgi="*" title="Corsivo"><i>C</i></button>
      <span class="muto scr-aiuto">Seleziona il testo, poi scegli</span>
    </div>`;
  }
  // Avvolge la selezione del riquadro tra due segni; senza selezione mette i segni e il cursore in mezzo
  function avvolgi(ta, apre, chiude) {
    const a = ta.selectionStart, b = ta.selectionEnd;
    const sel = ta.value.slice(a, b);
    ta.focus();
    ta.setRangeText(apre + sel + chiude, a, b, 'select');
    if (!sel) ta.setSelectionRange(a + apre.length, a + apre.length);
    else ta.setSelectionRange(a, a + apre.length + sel.length + chiude.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const doc = globalThis.document?.addEventListener ? globalThis.document : null;
  doc?.addEventListener('change', (e) => {
    const s = e.target.closest?.('.scr-barra [data-scr-pezzo]');
    if (!s || !s.value) return;
    const ta = document.getElementById(s.closest('.scr-barra').dataset.scrPer);
    if (ta) avvolgi(ta, `[${s.dataset.scrPezzo}=${s.value}]`, `[/${s.dataset.scrPezzo}]`);
    s.value = '';
  });
  doc?.addEventListener('mousedown', (e) => {
    const b = e.target.closest?.('.scr-barra [data-scr-avvolgi]');
    if (!b) return;
    e.preventDefault();
    const ta = document.getElementById(b.closest('.scr-barra').dataset.scrPer);
    if (ta) avvolgi(ta, b.dataset.scrAvvolgi, b.dataset.scrAvvolgi);
  });

  // ---- Pezzi di testo nella lore (testo modificabile con HTML) ----
  // Mette carattere o grandezza al testo selezionato dentro l'elemento modificabile
  function stileSelezione(radice, tipo, valore) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return false;
    const r = sel.getRangeAt(0);
    if (!radice.contains(r.commonAncestorContainer)) return false;
    const css = tipo === 'car' ? stackDi(valore) : emDi(valore);
    if (!css) return false;
    const span = document.createElement('span');
    span.style[tipo === 'car' ? 'fontFamily' : 'fontSize'] = css;
    span.appendChild(r.extractContents());
    r.insertNode(span);
    sel.removeAllRanges();
    const nuovo = document.createRange();
    nuovo.selectNodeContents(span);
    sel.addRange(nuovo);
    return true;
  }
  // Stile ammesso in uno <span> della lore: solo caratteri e grandezze dell'elenco
  function stileAmmesso(stile) {
    const t = document.createElement('span');
    t.setAttribute('style', String(stile || ''));
    const out = [];
    const f = t.style.fontFamily, d = t.style.fontSize;
    const pulito = (x) => x.replace(/[\s'"]/g, '').toLowerCase(); // il browser può togliere o cambiare le virgolette
    const font = f && CARATTERI.find((c) => pulito(c[1]) === pulito(f));
    if (font) out.push(`font-family:${font[1]}`);
    if (d && DIM_PEZZI.some((x) => x[2] === d)) out.push(`font-size:${d}`);
    return out.join(';');
  }

  applica();
  globalThis.Scrittura = { CARATTERI, DIM_GENERALI, DIM_PEZZI, SFONDI_PF1, TEMI_DND, TEMI_VSB, leggi, applica, temaReale, apri, formato, senzaSegni, barra, avvolgi, stileSelezione, stileAmmesso };
})();
