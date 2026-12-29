'use strict';
// PNG e avversari pronti di Vampiri: Secoli Bui. Mortali e animali hanno i valori del manuale (cap. degli antagonisti);
// i vampiri sono esempi composti da noi con le regole di creazione (clan, Discipline, generazione) e si dichiarano tali.
// Ogni PNG diventa un personaggio della campagna con la sua scheda (src/vsb.js), che il tracker usa da solo.
(function () {
  const ATTR = ['FOR', 'DES', 'COS', 'CAR', 'PER', 'ASP', 'PCZ', 'INT', 'PRO'];
  const abil = (t) => Object.fromEntries((t || '').split(', ').filter(Boolean).map((x) => { const m = x.match(/^(.*) (\d+)$/); return [m[1], Number(m[2])]; }));
  // nome|FOR DES COS CAR PER ASP PCZ INT PRO|Abilità|Volontà|Virtù (Coscienza Autocontrollo Coraggio)|Umanità|nota|pagina
  const MORTALI = `
Guaritore o filosofo|2 2 3 1 2 2 3 3 4|Medicina 3, Investigare 2|5|3 3 4|5|Cura i corpi e fa troppe domande.|383
Artigiano ossessionato|3 3 3 2 2 2 3 2 3|Manualità 4, Commercio 3, Armi da Mischia 2|5|3 4 3|6|Vive solo per la sua opera.|383
Cacciatore opportunista|3 4 3 2 3 3 3 2 3|Tiro con l’Arco 4, Atletica 3, Sopravvivenza 3, Cavalcare 3, Rissa 2, Armi da Mischia 1|6|3 3 3|6|Conosce i boschi e si vende a chi paga.|384
Mercante o uomo di legge|2 2 2 2 4 3 2 3 3|Legge 3, Politica 2|4|3 3 3|6|Trova sempre la clausola giusta.|384
Guardia o soldato|4 3 4 2 1 2 2 2 3|Atletica 3, Consapevolezza 3, Armi da Mischia 3, Rissa 2, Tiro con l’Arco 2, Intimidire 2|7|3 3 3|6|La sentinella di mura, castelli e carovane.|385
Capo dei banditi|3 4 3 3 3 2 3 2 3|Tiro con l’Arco 4, Furtività 3, Sopravvivenza 3, Autorità 3, Armi da Mischia 2, Rissa 1|8|3 3 3|6|Guida gli agguati lungo le strade.|386
Condottiero o capitano|3 2 3 3 3 3 2 2 4|Autorità 4, Cavalcare 4, Atletica 3, Rissa 2, Armi da Mischia 1|5|3 3 3|6|Comanda la guardia o una compagnia di ventura.|386
Cortigiano|2 2 2 3 4 3 2 2 3|Sotterfugio 4, Galateo 4|4|3 3 3|6|Sorrisi, voci e favori.|387
Consigliere o nobile|2 2 2 3 3 2 3 4 3|Politica 4, Galateo 4, Autorità 3|5|3 4 3|6|La mente dietro al trono.|387
Principe o erede|2 2 2 3 2 4 2 2 2|Galateo 3|3|3 3 3|6|Potere ereditato, poca esperienza.|387
Cavaliere crudele|4 3 4 4 3 4 2 3 4|Armi da Mischia 4, Intimidire 4, Cavalcare 3, Rissa 2|8|1 4 4|3|Bello, temuto e senza pietà.|387
Mercante brillante|2 2 2 2 3 3 4 3 5|Commercio 4, Enigmi 4|6|3 3 3|6|Sente l’affare prima degli altri.|388
Prelato|3 2 2 2 4 2 2 2 3|Teologia 3, Sotterfugio 3|6|3 3 3|6|La Chiesa come carriera.|388
Sacerdote indulgente|2 2 2 4 1 3 3 2 2|Sesto Senso 4, Empatia 3|8|3 3 3|6|Ascolta tutti e avverte ciò che non va.|389
Studioso o monaco|2 3 2 2 3 2 3 4 3|Accademiche 4, Investigare 3|3|3 3 3|6|Ha letto il libro che non doveva.|389
Spia o ladro|2 4 2 3 3 3 3 2 3|Sotterfugio 4, Furtività 3, Rapidità di Mano 3, Atletica 3, Armi da Mischia 2|7|3 3 3|6|Entra, ascolta e sparisce.|389`;
  const CACCIATORI = `
Santo (Vera Fede 3)|2 2 3 4 2 4 2 2 4||10|5 4 5|10|La sua Fede ferisce i vampiri: vedi le regole della Vera Fede.|390
Inquisitore|3 2 3 4 3 3 2 2 2|Investigare 4, Occulto 3, Autorità 3, Armi da Mischia 2, Rissa 1|7|3 3 3|6|Dà la caccia ai Cainiti e sa che esistono.|390
Mercante occultista|3 2 3 2 3 2 3 3 3|Occulto 4|6|3 3 3|6|Vende e compra reliquie e segreti.|390
Guerriero cacciatore|4 3 3 3 4 3 2 2 3|Armi da Mischia 4, Atletica 3, Cavalcare 3, Rissa 2|9|3 3 3|6|Fuoco, paletti e spada.|391
Indagatore|2 3 2 2 3 3 5 3 4|Investigare 5, Sesto Senso 5, Furtività 3, Occulto 3|6|3 3 3|6|Segue le tracce fino al rifugio.|391`;
  // nome|FOR DES COS PCZ INT PRO|Abilità|Volontà|penalità dei livelli di salute (poi Inabilitato)|attacchi: nome dadi tipo|Punti Sangue|nota
  const ANIMALI = `
Coccodrillo|4 2 4 3 2 3|Atletica 2, Consapevolezza 2, Furtività 3, Rissa 2|3|0 0 0 -1 -1 -1 -2 -5|morso 7 letali, coda 6 contundenti|5|Il morso inizia una presa; 1 dado di armatura.
Cammello|6 3 3 3 3 2|Atletica 3, Consapevolezza 3, Rissa 4|3|0 0 -1 -1 -2 -2|calcio 6 contundenti, morso 4 contundenti|6|
Cane piccolo o da caccia|2 3 2 3 1 3|Atletica 3, Consapevolezza 3, Rissa 1|2|0 -1 -5|morso 2 contundenti|1|
Cane medio (levriero)|3 3 3 3 2 3|Atletica 3, Consapevolezza 3, Rissa 2, Sopravvivenza 3|3|0 -1 -1 -2 -5|morso 3 contundenti, artigli 2 contundenti|2|Bravo a seguire le tracce.
Pony o puledro|4 2 3 3 2 2|Atletica 3, Consapevolezza 3, Rissa 1|2|0 0 -1 -1 -2 -2 -5|zoccoli 6 contundenti, morso 3 contundenti|3|
Cavallo da guerra o da tiro|6 2 5 3 2 2|Atletica 3, Consapevolezza 3, Rissa 1|4|0 0 -1 -1 -2 -2 -5|zoccoli 7 contundenti, morso 3 contundenti|4|Teme i non morti, se non è addestrato.
Gatto|1 3 3 3 2 3|Atletica 3, Consapevolezza 3, Furtività 4, Intimidire 2, Rissa 2|3|0 -1 -2 -5|morso 1 contundente, artigli 1 contundente|1|
Lince|3 3 3 3 2 3|Atletica 3, Consapevolezza 3, Rissa 3|3|0 -1 -1 -2 -5|morso 4 letali, artigli 3 letali|4|
Leopardo o pantera|4 3 3 3 2 3|Atletica 3, Consapevolezza 3, Rissa 3|4|0 -1 -1 -2 -2 -5|morso 5 letali, artigli 4 letali|5|
Leone o tigre|5 4 4 4 3 3|Atletica 3, Consapevolezza 3, Rissa 3|5|0 -1 -1 -2 -2 -5|morso 6 letali, artigli 5 letali|5|
Grande primate|4 4 3 3 3 4|Atletica 3, Consapevolezza 3, Rissa 2|5|0 -1 -1 -2 -2 -5|morso 5 contundenti, artigli 4 contundenti|6|
Lupo|3 3 3 3 2 3|Atletica 1, Consapevolezza 2, Furtività 2, Rissa 3|3|0 -1 -1 -3 -5|morso 4 letali, artigli 4 letali|2|
Maiale|2 2 4 3 2 2|Atletica 2, Consapevolezza 2, Rissa 2|3|0 0 -1 -1 -2 -5|morso 2 contundenti|3|
Cinghiale|4 2 5 3 2 2|Atletica 2, Consapevolezza 2, Rissa 2|3|0 0 -1 -1 -2 -5|incornata 5 letali, morso 4 contundenti|4|
Orso|5 2 5 3 3 2|Consapevolezza 3, Furtività 1, Intimidire 2, Rissa 3|4|0 0 0 -1 -1 -1 -3 -3 -5|artigli 7 letali, morso 6 letali|5|
Pipistrello|1 3 2 3 1 2|Atletica 3, Consapevolezza 3, Furtività 2|2|0 -1 -3|morso 1 letale|0.25|Vola a 40 km/h.
Serpente stritolatore|2 3 3 3 1 2|Atletica 3, Consapevolezza 3, Rissa 3|4|0 -1 -1 -2 -2 -5|stretta 4 contundenti|2|La stretta continua a ogni turno.
Serpente velenoso|1 3 3 3 1 2|Atletica 3, Consapevolezza 3, Rissa 3|4|0 -1 -2 -5|morso 2 letali|1|Più il veleno: manuale p. 361.
Topo|1 2 3 2 1 1|Atletica 3, Consapevolezza 2, Furtività 3, Rissa 1|4|0 -1 -5|morso 1 contundente|0.25|Attacca in sciami.
Uccello piccolo|1 3 2 3 2 3|Consapevolezza 3|1|-2 -5||0.25|Dà fastidio: −1 dado al bersaglio.
Falco o corvo|2 3 3 3 2 3|Atletica 2, Consapevolezza 3, Intimidire 2, Rissa 1|3|0 -1 -1 -2 -5|artigli 2 letali, morso 1 letale|0.5|Vola da 40 a 80 km/h.`;
  // Esempi composti da noi: nome|clan|generazione|Attributi|Abilità|Discipline|Virtù|Volontà|Punti Sangue|nota
  const VAMPIRI = `
Neonato smarrito|Brujah|12|3 3 2 3 2 2 2 2 3|Rissa 3, Atletica 2, Sotterfugio 1, Furtività 2, Armi da Mischia 1|Potenza 1, Velocità 1, Ascendente 1|3 2 3|4|7|Abbracciato da poco, affamato e pericoloso soprattutto per sé.
Guerriero del principe|Brujah|10|4 4 4 3 2 2 3 2 4|Armi da Mischia 4, Rissa 3, Atletica 3, Consapevolezza 3, Cavalcare 2, Intimidire 2|Potenza 3, Velocità 3, Ascendente 1|2 3 5|7|12|La spada della corte: apre la strada agli altri.
Sceriffo della città|Ventrue|9|3 3 4 4 4 3 3 3 3|Autorità 4, Armi da Mischia 3, Intimidire 3, Investigare 3, Politica 2, Cavalcare 2|Dominazione 3, Robustezza 3, Ascendente 2|3 4 4|8|13|Fa rispettare le Tradizioni e interroga i forestieri.
Segugio dei bassifondi|Nosferatu|11|3 3 3 2 3 0 4 3 3|Furtività 4, Consapevolezza 3, Investigare 3, Rissa 2, Affinità Animale 3, Sopravvivenza 2|Oscurazione 3, Animalità 2, Potenza 2|3 4 3|6|10|Sa tutto ciò che passa nelle fogne e nei vicoli.
Cortigiana dei segreti|Toreador|10|2 3 2 4 4 5 3 3 3|Espressione Artistica 4, Galateo 4, Sotterfugio 3, Empatia 3, Politica 2|Ascendente 4, Auspex 2, Velocità 1|3 3 3|6|11|Un favore oggi, una rovina domani.
Predatore delle foreste|Gangrel|11|4 3 4 2 1 2 4 2 4|Rissa 4, Sopravvivenza 4, Furtività 3, Atletica 3, Affinità Animale 3|Proteide 4, Animalità 2, Robustezza 2|2 3 4|6|11|Caccia da solo e non ama le città.
Signore dei Carpazi|Tzimisce|8|4 3 4 3 4 2 4 5 4|Scultura Corporea 5, Medicina 3, Occulto 4, Intimidire 4, Autorità 3, Armi da Mischia 2|Vicissitudine 5, Animalità 4, Auspex 3|1 4 5|8|15|Anziano padrone della sua terra: i servi portano i segni della sua arte.
Mago della cappella|Tremere|10|2 2 3 3 3 2 4 5 3|Occulto 5, Accademiche 3, Investigare 2, Sotterfugio 2, Consapevolezza 2|Taumaturgia 4, Auspex 2, Dominazione 2|2 4 3|8|11|Creatio Ignis e qualche rituale pronto.
Ombra dell’abate|Lasombra|10|3 3 3 3 5 3 3 4 3|Teologia 3, Politica 3, Sotterfugio 4, Autorità 3, Occulto 2, Furtività 2|Ottenebramento 4, Dominazione 3, Potenza 2|2 4 4|7|12|Predica di giorno per bocca d’altri.
Profeta folle|Malkavi|11|2 2 3 3 4 2 4 3 4|Enigmi 4, Empatia 3, Occulto 3, Sotterfugio 2|Demenza 3, Auspex 3, Oscurazione 2|3 2 4|6|10|Dice la verità nel modo peggiore.
Sicario di Alamut|Assamiti|10|3 5 3 2 2 2 4 3 4|Armi da Mischia 4, Furtività 4, Atletica 3, Consapevolezza 3, Rissa 2|Quietus 3, Auspex 2, Ascendente 1|3 4 4|7|12|Arriva, uccide e lascia il segno.
Sacerdote del serpente|Seguaci di Set|10|2 3 3 4 4 3 3 4 3|Sotterfugio 4, Occulto 3, Empatia 3, Teologia 3, Commercio 2|Serpentis 3, Ascendente 3, Oscurazione 1|2 4 3|7|11|Offre a ciascuno il vizio che desidera.
Becchino erudito|Cappadoci|10|2 2 4 2 3 1 4 5 3|Occulto 4, Medicina 4, Accademiche 3, Investigare 2|Necromanzia 3, Robustezza 2, Auspex 2|3 4 3|7|11|Interroga i morti per conto dei vivi.
Ghoul devoto|ghoul||3 3 3 2 2 2 3 2 3|Armi da Mischia 2, Rissa 2, Consapevolezza 2, Furtività 2, Cavalcare 1|Potenza 1|2 3 3|4|6|Il servo mortale: legalo al suo domitor dalla scheda.`;

  // Armi e protezioni scelte da noi (il manuale non le elenca): nome: armi | classe dell'armatura | scudo
  const ARMATI = Object.fromEntries(`
Artigiano ossessionato|Coltello||
Cacciatore opportunista|Arco Corto, Coltello|1|
Guardia o soldato|Spada, Lancia|3|medio
Capo dei banditi|Arco Corto, Accetta|2|
Condottiero o capitano|Spada, Pugnale|4|medio
Principe o erede|Pugnale||
Cavaliere crudele|Spada, Mazza|5|medio
Spia o ladro|Pugnale||
Inquisitore|Mazza|2|
Guerriero cacciatore|Spada, Balestra|4|piccolo
Indagatore|Pugnale||
Coccodrillo||1|
Neonato smarrito|Coltello||
Guerriero del principe|Spada, Pugnale|4|medio
Sceriffo della città|Spada|3|piccolo
Signore dei Carpazi|Sciabola||
Sicario di Alamut|Pugnale, Sciabola|1|
Ghoul devoto|Spada, Pugnale|2|`.trim().split('\n').map((r) => { const [k, armi, cl, sc] = r.split('|'); return [k, { armi: armi ? armi.split(', ') : [], armatura: Number(cl) || 0, scudo: sc || '' }]; }));
  const righe = (t) => t.trim().split('\n').map((r) => r.split('|'));
  const num = (t) => t.split(' ').map(Number);
  const LISTA = [
    ...[[MORTALI, 'Mortali'], [CACCIATORI, 'Cacciatori']].flatMap(([t, cat]) => righe(t).map(([nome, a, ab, vol, virtu, sent, nota, pag]) => ({ nome, cat, razza: 'mortale', attr: num(a), abil: abil(ab), vol: Number(vol), virtu: num(virtu), sent: Number(sent), sangue: 10, nota, pag: Number(pag), attacchi: [] }))),
    ...righe(ANIMALI).map(([nome, a, ab, vol, liv, att, sangue, nota]) => { const [f, d, c, p, i, r] = num(a); return { nome, cat: 'Animali', razza: 'bestia', attr: [f, d, c, 0, 0, 0, p, i, r], abil: abil(ab), vol: Number(vol), virtu: [1, 1, 1], sent: 0, livelli: num(liv), sangue: Number(sangue), nota, pag: 396,
      attacchi: att ? att.split(', ').map((x) => { const m = x.match(/^(.*) (\d+) (\w+)$/); return { nome: m[1], dadi: Number(m[2]), tipo: { letale: 'letali', contundente: 'contundenti' }[m[3]] || m[3] }; }) : [] }; }),
    ...righe(VAMPIRI).map(([nome, clan, gen, a, ab, disc, virtu, vol, sangue, nota]) => ({ nome, cat: 'Vampiri', razza: clan === 'ghoul' ? 'ghoul' : 'vampiro', clan: clan === 'ghoul' ? '' : clan, gen: Number(gen) || 0, attr: num(a), abil: abil(ab), disc: abil(disc), vol: Number(vol), virtu: num(virtu), sangue: Number(sangue), nota, pag: 0, attacchi: [] })),
  ];
  for (const x of LISTA) if (ARMATI[x.nome]) Object.assign(x, ARMATI[x.nome]);
  window.VSB_PNG = { ATTR, LISTA };
})();

window.creaVsbPng = function creaVsbPng(ctx) {
  const { esc, norm } = ctx;
  const { ATTR, LISTA } = window.VSB_PNG;
  const CAT = ['Mortali', 'Cacciatori', 'Animali', 'Vampiri'];
  const filtri = { q: '', cat: '' };
  let aperto = '';
  const trovati = () => { const q = norm(filtri.q.trim()); return LISTA.filter((x) => (!filtri.cat || x.cat === filtri.cat) && (!q || norm([x.nome, x.clan, x.nota, x.cat, ...Object.keys(x.abil)].join(' ')).includes(q))); };

  // Personaggio con la scheda compilata, in modifica libera (nessun conteggio di pallini e PE)
  function crea(c, x, nome = x.nome) {
    const vsb = ctx.vsb();
    const p = ctx.nuovo(c.id, nome, 'PNG');
    const d = vsb.dati(p);
    Object.assign(d, { razza: x.razza, passo: 6, libero: true, concetto: x.nome, clan: x.clan || '', sangueAtt: x.sangue,
      attacchi: x.attacchi.map((a) => ({ ...a })), livSalute: [...(x.livelli || [])], ...(x.razza === 'bestia' ? { sangueAnimale: x.sangue } : { sentiero: 'Sentiero dell’Umanità', via: 'Via Humanitas' }) });
    d.armatura = x.armatura || 0;
    d.scudo = x.scudo || '';
    for (const k of x.armi || []) vsb.lotta?.aggiungi(p, k);
    if (x.razza === 'ghoul') d.genDomitor = 10;
    ATTR.forEach((k, i) => { const v = x.attr[i] - (x.attr[i] ? 1 : 0); if (v > 0) d.crea.attr[k] = v; });
    d.crea.abil = { ...x.abil };
    d.crea.disc = { ...x.disc };
    if (x.razza === 'ghoul') delete d.crea.disc.Potenza; // viene già dal sangue del domitor
    if (x.gen) d.crea.bg.Generazione = 12 - x.gen;
    ['v1', 'v2', 'cor'].forEach((k, i) => { if (x.virtu[i] > 1) d.crea.virtu[k] = x.virtu[i] - 1; });
    d.liberi.volonta = x.vol - x.virtu[2];
    if (x.sent !== undefined) d.liberi.sentiero = x.sent - x.virtu[0] - x.virtu[1];
    if (d.crea.disc.Taumaturgia) {
      d.viaPrima = { Taumaturgia: 'Creatio Ignis' };
      d.vie = { 'Taumaturgia|Creatio Ignis': { liv: d.crea.disc.Taumaturgia, pe: 0 } };
      d.rituali = ['Deviazione della Maledizione Lignea', 'Tutela', 'Passaggio Incorporeo'].map((n) => ({ str: 'Taumaturgia', nome: n, pe: 0 }));
    }
    if (d.crea.disc.Necromanzia) { d.viaPrima = { Necromanzia: 'Via dei Sepolcri' }; d.vie = { 'Necromanzia|Via dei Sepolcri': { liv: d.crea.disc.Necromanzia, pe: 0 } }; }
    p.ruolo = x.cat === 'Vampiri' ? (x.clan || 'Ghoul') : x.cat === 'Animali' ? 'Animale' : 'Mortale';
    p.note = x.nota;
    vsb.dati(p); // livelli di salute della misura giusta
    vsb.aggiornaCampi(p);
    if (x.clan) p.campi.Clan = x.clan;
    return p;
  }

  const pallini = (x) => `<div class="vp-tratti">${ATTR.map((k, i) => (x.razza === 'bestia' && i > 2 && i < 6 ? '' : `<span class="chip">${k} ${x.attr[i]}</span>`)).join('')}</div>
    ${Object.keys(x.abil).length ? `<p><b>Abilità</b>: ${esc(Object.entries(x.abil).map(([k, v]) => `${k} ${v}`).join(', '))}</p>` : ''}
    ${x.disc ? `<p><b>Discipline</b>: ${esc(Object.entries(x.disc).map(([k, v]) => `${k} ${v}`).join(', '))}</p>` : ''}
    ${x.attacchi.length ? `<p><b>Attacchi</b>: ${esc(x.attacchi.map((a) => `${a.nome} ${a.dadi} dadi ${a.tipo}`).join(', '))}</p>` : ''}
    ${x.armi?.length ? `<p><b>Equipaggiamento</b>: ${esc([...x.armi, x.armatura ? window.VSB_ARMI?.ARMATURE[x.armatura][0].toLowerCase() : '', x.scudo ? `scudo ${x.scudo}` : ''].filter(Boolean).join(', '))}</p>` : ''}
    <p class="muto">Volontà ${x.vol}${x.sent ? ` · Umanità ${x.sent}` : ''} · Punti Sangue ${String(x.sangue).replace('.', ',')} · ${x.pag ? `manuale p. ${x.pag}` : 'esempio dell’app, non del manuale'}</p>`;
  function riga(c, x) {
    const su = aperto === x.nome;
    return `<article class="pp-riga${su ? ' aperta' : ''}">
      <button class="pp-apri" data-azione="vp-apri" data-k="${esc(x.nome)}" data-campagna="${c.id}" aria-expanded="${su}"><span class="pp-nome">${esc(x.nome)}</span><span class="pp-chi">${esc(x.clan ? `${x.clan} · ${x.gen}ª gen.` : x.cat)}${x.nota ? ` · ${esc(x.nota)}` : ''}</span></button>
      <button class="btn-piccolo primario" data-azione="vp-aggiungi" data-k="${esc(x.nome)}" data-campagna="${c.id}" title="Lo mette tra i PNG della campagna, con la sua scheda">+ PNG</button>
      ${su ? `<div class="pp-dettaglio"><div class="pf-riga"><label>Quanti <input type="number" class="mini pp-qta" min="1" max="12" value="1"></label>
        <button class="btn-piccolo" data-azione="vp-scontro" data-k="${esc(x.nome)}" data-campagna="${c.id}" title="Li crea tra i PNG e li mette subito nello scontro">⚔ Allo scontro</button></div>${pallini(x)}</div>` : ''}
    </article>`;
  }
  const elenco = (c) => { const l = trovati(); return `<p class="muto pp-conta">${l.length} su ${LISTA.length}</p>${l.map((x) => riga(c, x)).join('') || '<p class="muto">Nessun PNG con questi filtri.</p>'}`; };
  const vista = (c) => `<section class="pannello pp-cerca"><p class="muto pf-aiuto">Mortali, cacciatori e animali con i valori del manuale (Virtù e Umanità non indicate valgono 3 e 6; armi e armature le abbiamo scelte noi); i vampiri sono esempi composti per l’app. «+ PNG» crea la scheda, il nome mostra i valori.</p>
      <div class="pp-filtri"><input type="search" data-vp="q" value="${esc(filtri.q)}" placeholder="Cerca per nome, clan o Abilità…" aria-label="Cerca tra i PNG pronti">
        <label>Tipo <select data-vp="cat"><option value="">tutti</option>${CAT.map((k) => `<option${k === filtri.cat ? ' selected' : ''}>${k}</option>`).join('')}</select></label></div></section>
      <div class="pp-elenco vp-elenco" data-campagna="${c.id}">${elenco(c)}</div>`;
  function ridisegna() {
    const box = document.querySelector('.vp-elenco');
    const c = box && ctx.campagna(box.dataset.campagna);
    if (c) box.innerHTML = elenco(c);
  }
  document.addEventListener('input', (e) => { const k = e.target?.dataset?.vp; if (k) { filtri[k] = e.target.value; ridisegna(); } });

  const trova = (el) => [ctx.campagna(el.dataset.campagna), LISTA.find((x) => x.nome === el.dataset.k)];
  const azioni = {
    'vp-apri'(el) { aperto = aperto === el.dataset.k ? '' : el.dataset.k; ridisegna(); },
    'vp-aggiungi'(el) {
      const [c, x] = trova(el);
      if (!c || !x) return;
      const p = crea(c, x);
      ctx.salva();
      ctx.render();
      ctx.toast(`🎭 <b>${esc(p.nome)}</b> aggiunto ai PNG · <a href="#/personaggio/${p.id}">apri la scheda</a>`);
    },
    'vp-scontro'(el) {
      const [c, x] = trova(el);
      if (!c || !x) return;
      const q = Math.min(12, Math.max(1, Number(el.closest?.('.pp-dettaglio')?.querySelector('.pp-qta')?.value) || 1));
      // Ognuno ha la sua scheda, con la sua salute e il suo sangue; i numeri continuano da quelli già creati
      const gia = ctx.personaggiDi(c.id).filter((p) => p.nome === x.nome || p.nome.startsWith(`${x.nome} `)).length;
      const nuovi = Array.from({ length: q }, (_, i) => crea(c, x, q > 1 || gia ? `${x.nome} ${gia + i + 1}` : x.nome));
      ctx.alloScontro(c, nuovi);
      ctx.salva();
      ctx.render();
      ctx.toast(`⚔ ${q > 1 ? `${q} × ` : ''}<b>${esc(x.nome)}</b> nello scontro · <a href="#/campagna/${c.id}/combattimento">apri il combattimento</a>`);
    },
  };
  return { vista, azioni, crea, trovati, filtri, quanti: () => LISTA.length };
};
