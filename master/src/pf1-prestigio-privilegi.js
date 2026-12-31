// Pathfinder 1: privilegi delle classi di prestigio, con i valori calcolati per livello (testi riassunti da Golarion Insider, OGL).
// Le tabelle di avanzamento stanno in src/pf1-prestigio.js; Maestro del Sapere, Mastro Chimico e Mistificatore Arcano hanno una sezione propria in src/pf1.js.
// Ogni funzione riceve (L, x): L = livello nella classe; x = { lc: livello del personaggio, FOR…CAR: modificatori, leggera: armatura leggera o nessuna,
// scudo, armatura, in(classe): livello in quella classe, on(k): interruttore acceso, ha(k, nome): scelta presa, val(k): prima scelta, talento(nome) }.
//   cap     [nome, livello, testo, usi]   usi = numero al giorno, oppure [numero, 'round al giorno' | 'a settimana' …]
//   eff     bonus sempre attivi [bersaglio, valore, tipo]       cond  TS situazionali [testo, valore, quali TS, tipo]
//   scelte con abil: true = abilità che diventano di classe; con classi: true = una delle altre classi del personaggio
//   attivi  interruttori { k, nome, liv, eff, nota }             scelte { k, titolo, n: quante, voci: [nome, testo, livello minimo], piu }
//   somma   livelli che si aggiungono ad altre classi            comp  competenze (s semplici, g guerra, L M P armature, S scudi, T torre)
window.PF1_PRIVILEGI_PRESTIGIO = (() => {
  const giu = Math.floor;
  const pos = (v) => Math.max(0, v);
  const da = (L, primo, ogni, max = 99) => (L >= primo ? Math.min(max, 1 + giu((L - primo) / ogni)) : 0); // 1 al livello «primo», poi +1 ogni «ogni» livelli
  const cd = (L, mod) => 10 + L + mod;
  const KT = ['arcane', 'dungeon', 'geografia', 'ingegneria', 'locali', 'natura', 'nobiltà', 'piani', 'religioni', 'storia'].map((x) => `Conoscenze (${x})`);
  const CAR = { Forza: 'FOR', Destrezza: 'DES', Costituzione: 'COS', Intelligenza: 'INT', Saggezza: 'SAG', Carisma: 'CAR' };
  const abil = (lista, v, tipo) => lista.map((a) => ['abil:' + a, v, tipo]);
  const colpoDanni = (v, tipo) => [['colpire', v, tipo], ['danni', v, tipo]];
  const vol = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
  const coraggio = (L) => 1 + giu((L + 1) / 6); // Ispirare Coraggio per livello da bardo
  const schivareProd = (l) => ['Schivare Prodigioso', l, () => 'mai impreparato e tiene la DES alla CA anche contro chi non vede; se lo ha già da un’altra classe ottiene subito quello Migliorato'];
  const schivareMigl = (l) => ['Schivare Prodigioso Migliorato', l, (L) => `non può essere attaccato ai fianchi, salvo da un ladro di almeno ${L + 4}° livello (i livelli delle classi che danno Schivare Prodigioso si sommano)`];
  const attaccoMortale = (L, x) => `dopo 3 round di studio, un attacco furtivo in mischia che ferisce può uccidere o paralizzare (1d6+${L} round): Tempra CD <b>${cd(L, x.INT)}</b>`;
  const CONOSCIUTI_MANTIDE = [[2], [3], [4], [4, 2], [4, 3], [4, 4], [5, 4, 2], [5, 4, 3], [5, 4, 4], [5, 5, 4, 2]]; // incantesimi conosciuti dell'Assassino della Mantide Rossa
  const nemicoSchiavisti = (v, conAbilita) => [...colpoDanni(v), ...(conAbilita ? abil([...KT, 'Intuizione', 'Percezione', 'Raggirare', 'Sopravvivenza'], v) : [])];

  return {
    // ---------- Manuale di Gioco ----------
    'Arciere Arcano': {
      comp: 'sgLMS',
      scelte: [
        { k: 'elemento', titolo: 'Freccia elementale di oggi', n: (L) => (L >= 3 ? 1 : 0), voci: [['Infuocata', 'fuoco'], ['Gelida', 'freddo'], ['Folgorante', 'elettricità']] },
        { k: 'allineata', titolo: 'Freccia allineata di oggi', n: (L) => (L >= 9 ? 1 : 0), voci: [['Sacra', '+2d6 contro i malvagi'], ['Sacrilega', '+2d6 contro i buoni'], ['Assiomatica', '+2d6 contro i caotici'], ['Anarchica', '+2d6 contro i legali']] },
      ],
      potenzia: (a, L, x) => (x.arco(a) ? 1 : 0),
      cap: [
        ['Freccia Potenziata', 1, (L, x) => ['ogni freccia non magica è +1 (non si somma al potenziamento dell’arco; già negli Attacchi con l’arco)', L >= 3 ? `+1d6 da ${{ Gelida: 'freddo', Folgorante: 'elettricità', Infuocata: 'fuoco' }[x.val('elemento')] || 'energia, a scelta'}` : '', L >= 5 ? 'Distanza: gittata raddoppiata' : '', L >= 7 ? 'esplosione elementale: con un critico +1d10 (×2), 2d10 (×3), 3d10 (×4)' : '', L >= 9 ? 'allineata: +2d6 contro l’allineamento opposto' : ''].filter(Boolean).join(' · ')],
        ['Freccia Infusa', 2, () => 'lancia un incantesimo ad area dentro la freccia: l’area parte da dove si pianta; se manca, l’incantesimo è perso'],
        ['Freccia Infallibile', 4, () => 'azione standard: ignora copertura e occultamento, gira anche gli angoli', (L) => da(L, 4, 2, 4)],
        ['Freccia in Fase', 6, () => 'azione standard: passa muri e barriere non magiche e ignora anche armatura e scudo', (L) => da(L, 6, 2, 3)],
        ['Raffica di Frecce', 8, (L) => `una freccia a ciascuno di <b>${L}</b> bersagli in gittata, tutte a BAB pieno`, () => 1],
        ['Freccia della Morte', 10, (L, x) => `Tempra CD <b>${20 + x.CAR}</b> o muore; 1 giorno per incantarla, una sola per volta`],
      ],
    },
    Assassino: {
      comp: 'L',
      cond: (L) => [['contro veleni', giu(L / 2), 'tutti']],
      cap: [
        ['Attacco Mortale', 1, attaccoMortale], ['Uso dei Veleni', 1, () => 'non si avvelena mai applicando il veleno'], schivareProd(2),
        ['Armi Nascoste', 4, (L) => `<b>+${L}</b> a Rapidità di Mano per nascondersi addosso le armi`],
        ['Vera Morte', 4, (L) => `chi muore per l’attacco mortale torna in vita solo con una prova di LI a CD <b>${15 + L}</b> (Rimuovi Maledizione il round prima, CD ${10 + L}, la evita)`], schivareMigl(5),
        ['Morte Quieta', 6, () => 'se uccide nel round di sorpresa, Furtività contro Percezione per non farsi scoprire'],
        ['Nascondersi in Piena Vista', 8, () => 'Furtività anche se osservato, entro 3 m da un’ombra che non sia la sua'],
        ['Morte Rapida', 9, () => 'attacco mortale senza studiare prima il bersaglio', () => 1],
        ['Angelo della Morte', 10, () => 'incenerisce il corpo: niente Rianimare Morti né Resurrezione; si dichiara prima di attaccare', () => 1],
      ],
    },
    'Discepolo dei Draghi': {
      comp: '',
      somma: { stirpe: (L) => L },
      eff: (L) => [['ca', da(L, 1, 3, 3), 'armatura naturale+'], ['FOR', L >= 4 ? 4 : L >= 2 ? 2 : 0], ['COS', L >= 6 ? 2 : 0], ['INT', L >= 8 ? 2 : 0]],
      cap: [
        ['Sangue dei Draghi', 1, (L, x) => `poteri della stirpe come uno stregone di <b>${L + x.in('Stregone')}°</b> livello (sezione «Stirpe»)${x.in('Stregone') ? '' : ': senza livelli da stregone la stirpe è quella Draconica'}`],
        ['Armatura Naturale e Caratteristiche', 1, (L) => `armatura naturale +${da(L, 1, 3, 3)}${L >= 2 ? `, FOR +${L >= 4 ? 4 : 2}` : ''}${L >= 6 ? ', COS +2' : ''}${L >= 8 ? ', INT +2' : ''}: già nella scheda`],
        ['Morso del Drago', 2, (L, x) => `con gli artigli della stirpe: morso ${x.piccola ? '1d4' : '1d6'}${x.FOR ? (x.FOR > 0 ? '+' + giu(x.FOR * 1.5) : x.FOR) : ''}${L >= 6 ? ' più 1d6 dell’energia del drago' : ''}`],
        ['Talenti della Stirpe', 2, (L) => `<b>${da(L, 2, 3, 3)}</b> dalla lista della stirpe Draconica (2°, 5°, 8°): aggiungili tra i talenti`],
        ['Soffio del Drago', 3, (L, x) => { const e = Math.min(20, L + x.in('Stregone')); return `${e}d6 dell’energia del drago, Riflessi CD <b>${10 + giu(e / 2) + x.CAR}</b> dimezza${e >= 9 ? ' · in più rispetto agli usi della stirpe' : ''}`; }, () => 1],
        ['Percezione Cieca', 5, (L) => (L >= 10 ? '18 m' : '9 m')],
        ['Forma del Drago', 7, (L, x) => `come Forma di Drago ${L >= 10 ? 'II' : 'I'}, LI <b>${L + x.in('Stregone')}</b>, un drago del tipo della stirpe`, (L) => (L >= 10 ? 2 : 1)],
        ['Ali', 9, (L, x) => `le ali della stirpe Draconica${L + x.in('Stregone') >= 15 ? ', con volare 27 m' : ' (volare 18 m, manovrabilità media)'}`],
      ],
    },
    Duellante: {
      comp: 'sgL', talenti: [['Riflessi in Combattimento', 4], ['Deviare Frecce', 9]],
      eff: (L, x) => [...(x.leggera && !x.scudo ? [['ca', Math.min(L, pos(x.INT)), 'schivare'], ['riflessi', L >= 4 ? 2 : 0, 'competenza']] : []), ['iniz', L >= 8 ? 4 : L >= 2 ? 2 : 0]],
      danni: (a, L, x) => (x.perforante(a) && !x.scudo ? L : 0),
      attivi: [{ k: 'difesa', nome: 'Difesa Elaborata', liv: 7, eff: (L) => [['ca', L, 'schivare']], nota: (L) => `+${L} schivare mentre combatte sulla difensiva o in difesa totale (in più al bonus normale dell’azione)` }],
      cap: [
        ['Colpo Preciso', 1, (L) => `<b>+${L}</b> ai danni con armi perforanti leggere o a una mano, senza scudo né attacchi con l’altra mano; non sulle creature immuni ai critici. Già negli Attacchi`],
        ['Difesa Esperta', 1, (L, x) => (x.leggera && !x.scudo ? `<b>+${Math.min(L, pos(x.INT))}</b> schivare alla CA dall’INT (al massimo ${L}), già nella scheda` : '<span class="oltre">persa: serve armatura leggera o nessuna e niente scudo</span>')],
        ['Parare', 2, () => 'rinuncia a un attacco dell’azione completa e, con un’azione immediata, para un colpo contro di sé o un alleato adiacente: tiro per colpire contro tiro per colpire (−4 per ogni taglia in più dell’avversario, −4 se difende un alleato)'],
        ['Reazione Migliorata', 2, (L) => `<b>+${L >= 8 ? 4 : 2}</b> all’iniziativa, già nella scheda`],
        ['Mobilità Potenziata', 3, () => '<b>+4</b> alla CA contro gli attacchi di opportunità per il movimento, con armatura leggera e senza scudo'],
        ['Grazia', 4, () => '<b>+2</b> di competenza ai Riflessi con armatura leggera e senza scudo, già nella scheda'],
        ['Riflessi in Combattimento', 4, () => 'il talento, con armi perforanti leggere o a una mano'], ['Replica', 5, () => 'attacco di opportunità contro chi ha appena parato'],
        ['Carica Acrobatica', 6, () => 'carica anche su terreno difficile'], ['Deviare Frecce', 9, () => 'il talento, anche senza una mano libera'],
        ['Nessuna Ritirata', 9, () => 'chi gli si ritira da adiacente provoca un attacco di opportunità'],
        ['Critico Menomante', 10, () => 'con un critico, a scelta per 1 minuto: −3 m di velocità, −4 ai TS o −4 alla CA; oppure 1d4 danni a FOR o DES, o 2d6 da sanguinamento'],
      ],
    },
    'Guerriero Arcano': {
      comp: '',
      cap: [
        ['Addestramento Diversificato', 1, (L, x) => `per i prerequisiti dei talenti conta come guerriero di <b>${L + x.in('Guerriero')}°</b> livello e aggiunge <b>${L}</b> al livello dell’incantatore arcano (già nel controllo dei talenti per il guerriero)`],
        ['Talenti Bonus di Combattimento', 1, (L) => `<b>${L >= 9 ? 3 : L >= 5 ? 2 : 1}</b> (1°, 5°, 9°): aggiungili tra i talenti`],
        ['Critico Magico', 10, () => 'con un critico confermato lancia un incantesimo come azione veloce sul bersaglio, senza attacchi di opportunità'],
      ],
    },
    'Ombra Danzante': {
      comp: 'L',
      attivi: [{ k: 'luce', nome: 'Maestro dell’Ombra', liv: 10, eff: () => [['ts', 2, 'fortuna']], nota: () => 'in luce fioca: RD 10/— e +2 di fortuna ai TS; i suoi critici accecano per 1d6 round chi è in luce fioca' }],
      cap: [
        ['Nascondersi in Piena Vista', 1, () => 'Furtività anche se osservata, entro 3 m da una zona di luce fioca che non sia la sua ombra'],
        ['Eludere', 2, (L) => `nessun danno se riesce il TS sui Riflessi per dimezzare${L >= 10 ? '; metà anche se fallisce (Migliorato)' : ''}, con armatura leggera o senza`], schivareProd(2),
        ['Scurovisione', 2, () => '18 m, o 27 m se l’aveva già'],
        ['Dote da Ladro', 3, (L) => `<b>${da(L, 3, 3, 3)}</b> (3°, 6°, 9°), mai la stessa due volte; può essere avanzata se le ha: annotala tra le capacità`],
        ['Evocare Ombre', 3, (L, x) => `un’ombra non morta con metà dei suoi PF (<b>${giu(x.pf() / 2)}</b>), il suo BAB e i suoi TS, +4 a Volontà contro energia positiva; se è distrutta o congedata Tempra CD 15 o 1 livello negativo, 30 giorni per la prossima`],
        ['Illusione d’Ombra', 3, (L, x) => `Immagine Silenziosa, LI ${L}, CD <b>${11 + x.CAR}</b>`, (L) => giu(L / 2)],
        ['Richiamo dell’Ombra', 4, (L, x) => `Ombra di una Evocazione${L >= 10 ? ' Superiore' : ''}, LI ${L}, CD <b>${(L >= 10 ? 17 : 14) + x.CAR}</b>`, (L) => da(L, 4, 2, 4)],
        ['Salto d’Ombra', 4, () => 'si teletrasporta da luce fioca a luce fioca; ogni salto conta almeno 3 m', (L) => [12 * 2 ** (da(L, 4, 2, 4) - 1), 'metri al giorno', 3]],
        ['Attutire il Colpo', 5, () => 'un colpo che la porterebbe a 0 PF o meno: Riflessi (CD = danni) per dimezzarlo', () => 1], schivareMigl(5),
        ['Mente Sfuggente', 7, () => 'se fallisce un TS contro ammaliamento ci riprova il round dopo'],
        ['Potere dell’Ombra', 8, (L, x) => `Ombra di una Invocazione, LI ${L}, CD <b>${15 + x.CAR}</b>`, (L) => (L >= 10 ? 2 : 1)],
      ],
    },
    'Esploratore dei Cercatori': {
      comp: null, somma: { conoscenze: (L) => L },
      eff: (L) => [...abil(['Disattivare Congegni', 'Percezione'], Math.max(1, giu(L / 2))), ['iniz', L >= 4 ? giu(L / 2) : 0]],
      cond: (L) => [['contro trappole', da(L, 2, 3, 3), 'riflessi']],
      attivi: [{ k: 'guardiani', nome: 'Spezzaguardiani', liv: 3, eff: (L) => nemicoSchiavisti(da(L, 2, 3, 3), true), nota: (L) => `+${da(L, 2, 3, 3)} come nemico prescelto contro Costrutti, Melme e Non Morti (si somma a quello del ranger)` }],
      cap: [
        ['Conoscenze Bardiche', 1, (L, x) => `<b>+${Math.max(1, giu((L + x.in('Bardo')) / 2))}</b> a tutte le Conoscenze, già nelle Abilità, anche senza gradi`],
        ['Esploratore Esperto', 1, (L) => `<b>+${Math.max(1, giu(L / 2))}</b> a Disattivare Congegni e Percezione, già nelle Abilità; disarma in metà tempo, scassina con un’azione standard e disarma le trappole magiche`],
        ['Passo Sicuro', 2, () => 'velocità normale sul terreno difficile non magico'],
        ['Percepire Trappole', 2, (L) => `<b>+${da(L, 2, 3, 3)}</b> ai Riflessi (nei Tiri salvezza, situazionale) e schivare alla CA contro le trappole; si somma a quello di altre classi`],
        ['Fuga Rocambolesca', 3, () => 'azione immediata, Disattivare Congegni alla CD della trappola: scatta solo alla fine del suo prossimo turno', (L) => (L >= 9 ? 3 : L >= 7 ? 2 : 1)],
        ['Combattente Vigile', 4, (L) => `<b>+${giu(L / 2)}</b> all’iniziativa, già nella scheda`], ['Disattivatore Intraprendente', 4, () => 'usa Disattivare Congegni senza arnesi e senza penalità'],
        ['Scansare la Morte', 5, () => 'un colpo o un effetto con TS che lo ucciderebbe lo lascia a −1 PF, stabile; sembra morto (Guarire CD 25) e si riprende dopo 1 minuto', () => 1],
        ['Anima Fortunata', 6, () => 'ritira un TS prima di conoscerne l’esito, tiene il secondo', (L) => (L >= 10 ? 2 : 1)],
        ['Visione del Vero', 9, (L) => `LI ${L}`, () => 1], ['All’Ultimo Secondo', 10, () => 'spende la sua azione immediata, anche fuori dal suo turno, per fare subito qualcosa che chiede un’azione standard', () => 1],
      ],
    },
    'Teurgo Mistico': {
      comp: '',
      cap: [
        ['Incantesimi Combinati', 1, (L) => { const m = Math.min(5, giu((L + 1) / 2)); return `prepara o lancia gli incantesimi fino al <b>${m}°</b> livello di una classe con gli slot dell’altra, usando uno slot di un livello più alto`; }],
        ['Sintesi Magica', 10, () => 'due incantesimi, uno per classe, con una sola azione (stesso tempo di lancio): −2 ai TS di chi li subisce tutti e due, +2 contro la RI', () => 1],
      ],
    },

    // ---------- Inner Sea Gods ----------
    // Classe Allineata: i livelli dopo il 1° si sommano alla classe scelta in livAllineati (src/pf1.js)
    Evangelista: {
      comp: 'sL',
      scelte: [
        { k: 'classe', titolo: 'Classe allineata', n: () => 1, classi: true },
        { k: 'abilita', titolo: 'Abilità Versatili: due abilità di classe in più', n: () => 2, abil: true },
        { k: 'car', titolo: 'Forma Spirituale: +4 a', n: (L) => (L >= 10 ? 1 : 0), voci: ['Forza', 'Destrezza', 'Costituzione', 'Intelligenza', 'Saggezza', 'Carisma'].map((c) => [c, '']) },
        { k: 'corpo', titolo: 'Forma Spirituale: trasformazione', n: (L) => (L >= 10 ? 1 : 0), voci: [['Ali', 'volare 12 m, manovrabilità buona'], ['Branchie', 'respira sott’acqua, nuotare 9 m'],
          ['Attacco naturale', 'uno tra artiglio, morso, incornata, schianto e pungiglione, con i danni della sua taglia: aggiungilo tra gli attacchi']] },
      ],
      eff: (L, x) => [['ca', L >= 7 ? 2 : L >= 2 ? 1 : 0, 'schivare'], ...(L >= 5 ? abil(x.senzaGradi(), 4, x.energia()) : [])],
      attivi: [{ k: 'forma', nome: 'Forma Spirituale', liv: 10, eff: (L, x) => (x.val('car') ? [[CAR[x.val('car')], 4]] : []),
        nota: (L, x) => `telepatia 30 m${x.val('car') ? `, +4 a ${x.val('car')}` : ''}${x.val('corpo') ? `, ${x.val('corpo').toLowerCase()}` : ''}; azione standard, tornare normale è gratuito` }],
      cap: [
        ['Obbedienza', 1, (L, x) => `ogni giorno, al massimo 1 ora: se la salta perde tutte le capacità di questa classe, comprese quelle della classe allineata${x.dio() ? `. Divinità: ${x.dio().nome}; competente nella sua arma preferita (${x.dio().arma || '—'})` : ''}`],
        ['Classe Allineata', 2, (L, x) => (x.val('classe') ? `<b>${x.val('classe')}</b>: +${L - 1} ${L === 2 ? 'livello' : 'livelli'} per tutti i privilegi (incantesimi compresi), in tutto <b>${x.in(x.val('classe'))}°</b>, già nella scheda. DV, BAB, TS e gradi restano dell’evangelista` : '<span class="oltre">scegli qui sopra la classe allineata</span>')],
        ['Grazia Protettiva', 2, (L) => `<b>+${L >= 7 ? 2 : 1}</b> schivare alla CA, già nella scheda; persa quando perde la DES alla CA`],
        ['Dono Divino', 3, (L, x) => `<b>${L >= 9 ? 'primo, secondo e terzo' : L >= 6 ? 'primo e secondo' : 'primo'}</b> dono da evangelista della divinità: dipendono da lei, annotali tra le capacità; LI <b>${x.lc}</b> per le capacità magiche`],
        ['Dono delle Lingue', 4, (L) => `<b>${L >= 8 ? 'due lingue' : 'una lingua'}</b> in più: già nel numero di lingue da scegliere`],
        ['Moltitudine di Talenti', 5, (L, x) => `<b>+4</b> ${x.energia()} alle abilità senza gradi che si usano senza addestramento, già nelle Abilità`],
        ['Forma Spirituale', 10, () => 'si accende qui sopra', (L, x) => [x.lc, 'minuti al giorno']],
      ],
    },

    // ---------- Guida del Giocatore ----------
    'Araldo Condottiero': {
      comp: '', somma: { coraggio: (L) => L },
      scelte: [{ k: 'comandi', titolo: 'Comandi ispiratori', n: (L) => da(L, 1, 2, 5), voci: [
        ['Adunare', (L, x) => `nuovo TS contro ogni paura in corso, con +${x.b}`], ['Ispirare Resistenza', (L, x) => `RD ${x.b}/—`], ['Lavoro di Squadra', (L, x) => `+${x.b} alle prove di Aiutare un Altro e al bonus dato`],
        ['Magia da Battaglia', (L, x) => `un alleato: +${x.b} alle prove di LI e di concentrazione`], ['Manovra a Tenaglia', (L, x) => `+${x.b} a colpire e danni ai fianchi, e schivare contro gli AdO per il movimento`],
        ['Mantenere la Calma', (L, x) => `+${x.b} a Volontà e concentrazione`], ['Nessuno Cadrà', (L, x) => `${vol(x.b, 'alleato guarisce', 'alleati guariscono')} 1d6 e ritenta il TS contro i veleni con +${x.b}`],
        ['Scuotere', (L, x) => `un alleato ritenta il TS contro una condizione che continua, con +${x.b}`], ['Sparpagliarsi', (L, x) => `${vol(x.b, 'alleato ha', 'alleati hanno')} Posizione Velata`],
        ['Suonare la Carica', (L, x) => `+${x.b} a colpire e danni; in carica +${String(1.5 * x.b).replace('.', ',')} m di velocità`], ['Suonare la Ritirata', 'gli alleati hanno Andatura Fulminea; richiede Sparpagliarsi'],
        ['Sveglia', (L, x) => `nuovo TS contro sonno, affaticamento o esaurimento, con +${x.b}`], ['Tattica Ispirata', (L, x) => `+${x.b} a confermare i critici, alle manovre e schivare contro gli AdO delle manovre`],
        ['Tenere Duro', (L, x) => `+${x.b} a DMC e Tempra`], ['Trincerarsi', (L, x) => `+${x.b} a Riflessi e Acrobazia`]] }],
      calc: (L) => ({ b: da(L, 1, 3, 4) }),
      eff: () => [],
      cond: (L, x) => (x.on('ispira') ? [['contro paura e charme', coraggio(L + x.in('Bardo')), 'tutti', 'morale']] : []),
      attivi: [
        { k: 'ispira', nome: 'Ispirare Coraggio', liv: 1, eff: (L, x) => colpoDanni(coraggio(L + x.in('Bardo')), 'competenza'), nota: (L, x) => `+${coraggio(L + x.in('Bardo'))} a colpire e danni, e contro paura e charme (livelli da bardo e araldo sommati)` },
        { k: 'carica', nome: 'Suonare la Carica', se: (x) => x.ha('comandi', 'Suonare la Carica'), eff: (L, x) => colpoDanni(x.b, 'competenza'), nota: (L, x) => `+${x.b} a colpire e danni` },
        { k: 'calma', nome: 'Mantenere la Calma', se: (x) => x.ha('comandi', 'Mantenere la Calma'), eff: (L, x) => [['volonta', x.b, 'competenza']], nota: (L, x) => `+${x.b} a Volontà` },
        { k: 'duro', nome: 'Tenere Duro', se: (x) => x.ha('comandi', 'Tenere Duro'), eff: (L, x) => [['tempra', x.b, 'competenza'], ['dmc', x.b, 'competenza']], nota: (L, x) => `+${x.b} a Tempra e DMC` },
        { k: 'trincea', nome: 'Trincerarsi', se: (x) => x.ha('comandi', 'Trincerarsi'), eff: (L, x) => [['riflessi', x.b, 'competenza'], ['abil:Acrobazia', x.b, 'competenza']], nota: (L, x) => `+${x.b} a Riflessi e Acrobazia` },
      ],
      cap: [
        ['Comando Ispiratore', 1, (L, x) => `bonus <b>+${x.b}</b> di competenza a sé e agli alleati entro 18 m; si dà con un’azione ${L >= 10 ? 'immediata' : L >= 5 ? 'veloce' : 'di movimento'}, si mantiene gratis${L >= 10 ? '; più comandi insieme (Comandi Articolati)' : '; uno alla volta'}`, (L, x) => [4 + x.CAR + 2 * (L - 1), 'round al giorno']],
        ['Autorità Migliorata', 1, (L, x) => `<b>+${x.b}</b> al punteggio di autorità, con il talento Autorità`],
        ['Voce dell’Autorità', 1, (L) => `+2 a Diplomazia e Intimidire con chi condivide una lingua; alleati +${L} a Percezione e Intuizione per capirne ordini e messaggi segreti`],
        ['Marcia Agevolata', 2, (L, x) => `gli alleati accelerano o forzano la marcia ${vol(x.b, 'ora', 'ore')} al giorno senza danni`],
        ['Ispirare Grandezza', 4, (L) => `su ${vol(L >= 10 ? 3 : L >= 7 ? 2 : 1, 'creatura', 'creature')}: +2 DV (2d10 PF temporanei), +2 a colpire, +1 a Tempra`],
        ['Stendardo', 5, (L, x) => { const c = L + x.in('Cavaliere'); return `come quello del cavaliere di ${c}° livello: alleati +${2 + giu(pos(c - 5) / 5)} contro la paura e +${1 + giu(pos(c - 5) / 5)} a colpire in carica`; }],
        ['Talento di Squadra', 6, () => 'uno in più; con il tattico del cavaliere (livelli sommati) lo concede agli alleati con un’azione di movimento'], ['Sfida Impegnativa', 7, () => 'come la capacità del cavaliere di 12° livello'],
        ['Comandi Persistenti', 8, (L, x) => `se viene messo fuori gioco i comandi durano ancora <b>${pos(x.CAR)}</b> round`], ['Ispirare Salvezza', 9, () => 'lui e gli alleati entro 9 m hanno Duro a Morire'],
      ],
    },
    'Custode della Natura': {
      comp: '', somma: { compagno: (L) => L, ambienti: (L) => (L >= 10 ? 2 : L >= 5 ? 1 : 0) },
      eff: (L, x) => [['ca', L >= 2 ? giu(x.ambiente() / 2) : 0, 'cognitivo']],
      cap: [
        ['Empatia Naturale', 1, (L, x) => `Empatia Selvatica a <b>${x.segno(L + x.in('Druido') + x.in('Ranger') + x.in('Cacciatore') + x.CAR)}</b> (più il bonus di ambiente prescelto, quando ci si trova); anche per intimorire${L >= 4 ? ' · nessuna penalità con le bestie magiche' : ''}${L >= 7 ? ' · anche i parassiti' : ''}${L >= 10 ? ' · anche i vegetali' : ''}`],
        ['Legame del Compagno', 1, (L) => `i suoi livelli contano per il compagno animale (già nei Compagni); legame empatico come con un famiglio${L >= 5 ? '; il compagno ha i suoi stessi bonus di ambiente' : ''}`],
        ['Andatura Selvatica', 2, () => 'lui e il compagno ignorano gli ostacoli naturali dell’ambiente prescelto'],
        ['Armonia Mistica', 2, (L, x) => `cognitivo alla CA pari a metà del bonus di ambiente prescelto${x.ambiente() ? `: <b>+${giu(x.ambiente() / 2)}</b>, già nella scheda` : ' (scegli dove si trova nella sezione degli ambienti)'}`],
        ['Linguaggio Animale', 3, (L) => `Parlare con gli Animali, LI ${L}: a volontà nell’ambiente prescelto, altrove`, () => 1],
        ['Artiglio d’Argento', 4, (L) => `il compagno e gli alleati evocati: RD <b>${L}</b>/argento e armi naturali d’argento`],
        ['Ambiente Prescelto', 5, (L) => `${L >= 10 ? 'due' : 'uno'} in più, sommato a quelli del ranger: si sceglie nella sezione degli ambienti prescelti`],
        ['Esperto di Sopravvivenza', 5, (L) => `nessuna penalità con armi e strumenti improvvisati${L >= 10 ? '; con 1 minuto di lavoro diventano perfetti per lui' : ''}`],
        ['Intagliare', 6, (L) => `Scolpire Legno, LI ${L}; nelle sue mani gli oggetti sono perfetti e duri come con Legno di Ferro`, () => 1],
        ['Andatura del Compagno', 7, () => 'il compagno condivide i suoi incantesimi di viaggio e metamorfosi da druido o ranger'],
        ['Linguaggio Vegetale', 7, (L) => `Parlare con i Vegetali, LI ${L}: a volontà nell’ambiente prescelto, altrove`, () => 1],
        ['Zampa di Ferro', 8, (L) => `in alternativa ad Artiglio d’Argento: RD <b>${L}</b>/ferro freddo e armi naturali di ferro freddo`],
        ['Terre Custodite', 9, (L, x) => `fino a <b>${Math.max(1, x.CAR)}</b> zone di 1,6 km²: +2 al bonus di ambiente e a un nemico prescelto lì; alleati con iniziativa pari a metà del bonus`],
        ['Anima del Compagno', 10, () => 'Devozione del compagno vale +8; lo scruta senza focus e può riportarlo in vita con un rituale di 8 ore'],
      ],
    },
    'Difensore Indomito': {
      comp: 'sgLMPST',
      eff: (L) => [['ca', da(L, 1, 3, 4), 'schivare']],
      attivi: [{ k: 'posizione', nome: 'Posizione Difensiva', liv: 1, pf: true, eff: () => [['ca', 2, 'schivare'], ['FOR', 4, 'morale'], ['COS', 4, 'morale'], ['volonta', 2, 'morale']],
        nota: (L) => `+2 schivare, +4 FOR e COS, +2 Volontà: non può spostarsi${L >= 9 ? ', salvo un passo di 1,5 m a round (Difesa Mobile)' : ''}; dopo è affaticato per il doppio dei round` }],
      scelte: [{ k: 'poteri', titolo: 'Poteri difensivi', n: (L) => giu(L / 2), piu: ['Riduzione del Danno Migliorata'], voci: [
        ['Baluardo', 'la penalità d’armatura si aggiunge alla CD di Raggirare contro di lui e di Acrobazia per passargli accanto'], ['Colpo Inaspettato', 'una volta per posizione, attacco di opportunità contro chi si muove in un quadretto minacciato', 4],
        ['Colpo Incapacitante', 'se colpisce con l’attacco di opportunità per il movimento, il nemico si ferma; richiede Baluardo'], ['Difesa Indomita', 'immune a scosso e spaventato', 4],
        ['Difesa Ispirata', 'entra in posizione anche se affaticato; dopo è esausto 10 minuti per round'], ['Difesa Rinvigorente', (L, x) => `una volta al giorno, azione standard: guarisce <b>${Math.min(5, giu(L / 2))}d8${x.COS ? x.segno(x.COS) : ''}</b> PF`],
        ['Frantumare', (L, x) => `un attacco in più a round, scudo o schianto ${x.piccola ? '1d3' : '1d4'} più metà FOR, a −5 in un attacco completo`], ['Inamovibile', (L) => `+${L} alla DMC contro spingere, oltrepassare, trascinare, riposizionare e lotta per spostarlo`, 4],
        ['Intercettare', 'una volta a round, azione immediata: prende lui il colpo diretto a un alleato adiacente'], ['Mente Libera', 'una volta per posizione ritira un TS su Volontà, tiene il secondo'],
        ['Resilienza Possente', 'una volta per posizione annulla i danni extra di un critico o di un furtivo', 6], ['Riduzione del Danno Migliorata', 'RD +1/— in posizione, fino a due volte', 6], ['Tempra Interiore', 'immune a infermo e nauseato']] }],
      cap: [
        ['Bonus alla CA', 1, (L) => `<b>+${da(L, 1, 3, 4)}</b> schivare, già nella scheda`],
        ['Round di Posizione Difensiva', 1, () => 'si entra e si esce con un’azione gratuita; non in ira né affaticato', (L, x) => [4 + x.COS - (x.on('posizione') ? 2 : 0) + 2 * (L - 1), 'round al giorno']], schivareProd(3),
        ['Riduzione del Danno', 5, (L, x) => { const v = L >= 10 ? 5 : L >= 7 ? 3 : 1, p = x.on('posizione') ? x.quante('poteri', 'Riduzione del Danno Migliorata') : 0; return `<b>RD ${v + p}/—</b>, che si somma solo a quella dell’armatura`; }], schivareMigl(7),
        ['Ultima Parola', 10, () => 'in posizione, risponde con un attacco in mischia al colpo che lo abbatterebbe: tira due volte i danni', () => 1],
      ],
    },
    'Maestro Spia': {
      comp: '',
      eff: (L) => abil(['Camuffare', 'Intuizione', 'Raggirare'], L),
      cap: [
        ['Arte dell’Inganno', 1, (L) => `<b>+${L}</b> a Camuffare, Intuizione e Raggirare, già nelle Abilità`], ['Maestro del Travestimento', 1, () => 'si traveste in metà tempo; penalità per genere, razza, età e taglia ridotte di 1'],
        ['Mascherare Allineamento', 2, () => 'azione standard: sceglie quale allineamento mostrare, o nessuno'], ['Menzogna Sfuggente', 2, (L) => `la magia che scopre le bugie funziona solo con una prova di LI a CD <b>${15 + L}</b>`],
        ['Aura Occultante', 3, () => 'Aura Magica, solo per far sembrare non magico un oggetto', () => 2], ['Conoscenze Superficiali', 3, (L) => `<b>+${giu(L / 2)}</b> a Conoscenze e Professione adatte all’identità assunta, come se fossero di classe`],
        ['Cambiamento Rapido', 4, (L) => `si traveste in 2d4 round con ${L >= 8 ? '−5' : '−10'} a Camuffare`], ['Pensieri Occultati', 4, () => 'decide quali pensieri superficiali vengono letti'],
        ['Eludere Individuazione', 5, (L, x) => `Anti-individuazione costante, LI ${x.lc}`], ['Mente Sfuggente', 5, () => 'se fallisce un TS contro il controllo mentale ci riprova il round dopo'],
        ['Falsare Allineamento', 6, () => 'gli incantesimi e gli oggetti lo trattano come se avesse l’allineamento che mostra'],
        ['Attacco Mortale', 8, (L, x) => attaccoMortale(L + x.in('Assassino'), x)], ['Ingannare Incantesimo', 8, () => 'se riesce il TS contro un controllo che dura, l’incantatore crede di averlo in pugno'],
        ['Mente Nascosta', 9, (L, x) => `Vuoto Mentale costante, LI ${x.lc}`], ['Assumere Identità', 10, () => 'tocca una creatura indifesa e ne prende l’aura: ogni divinazione lo scambia per lei'],
      ],
    },
    'Profeta Furioso': {
      comp: '',
      cap: [
        ['Spirito Guida', 1, () => 'ogni volta che entra in ira ha un incantesimo Guida (+1 di competenza a un tiro) da usare durante l’ira'],
        ['Luci Danzanti, Mano Magica, Suono Fantasma', 1, (L, x) => `una volta ciascuno, LI ${L}, CD <b>${10 + x.CAR}</b>`, () => 3],
        ['Veggente Selvaggio', 1, (L, x) => `per gli effetti di poteri d’ira, rivelazioni e maledizione conta come barbaro di <b>${L + x.in('Barbaro')}°</b>${x.in('Oracolo') ? ` e oracolo di <b>${L + x.in('Oracolo')}°</b>` : ''} livello, senza capacità in più`],
        ['Guaritore Furioso', 2, () => 'in ira può lanciare su di sé gli incantesimi di cura'], ['Incantatore Indomabile', 3, (L, x) => `<b>+${pos(x.COS)}</b> alle prove di concentrazione`],
        ['Incantatore Furioso', 4, (L, x) => `con Momento di Chiarezza +${x.in('Barbaro')} al LI${L >= 7 ? `; in ira <b>+${pos(x.COS)}</b> alla CD degli incantesimi` : ''}`],
        ['Spirito Guardiano', 5, (L) => `la Guida vale <b>+${1 + (L >= 9 ? L : giu(L / 2))}</b> contro esterni, folletti, non morti e incorporei; 1 round di ira e un’azione ${L >= 9 ? 'immediata' : 'veloce'}: armi e armatura con Tocco Fantasma per 1 round`],
        ['Ira Duratura', 6, () => 'sacrifica uno slot: l’ira dura tanti round in più quanto il suo livello'], ['Potenza Magica Furiosa', 8, () => 'in ira lancia su di sé gli incantesimi con raggio «personale»'],
        ['Ira Superiore', 10, () => 'in ira +6 a FOR e COS e +3 a Volontà (già nell’ira del barbaro)'],
      ],
      scelte: [{ k: 'misteri', titolo: 'Mistero del Profeta Furioso: incantesimi conosciuti in più', n: (L) => giu(L / 2), voci: [['Servitore Inosservato', '1°'], ['Arma Spirituale', '2°'], ['Mano Spettrale', '2°'], ['Presagio', '2°'], ['Vedere Invisibilità', '2°'], ['Vento Sussurrante', '2°'], ['Mano in Aiuto', '3°'], ['Parlare con i Morti', '3°'], ['Divinazione', '4°'], ['Occhio Arcano', '4°'], ['Sogno', '5°'], ['Camminare nelle Ombre', '6°'], ['Scopri il Percorso', '6°'], ['Visione', '7°']] }],
    },
    'Vendicatore Divino': {
      comp: 'sgLMPS', somma: { incanala: (L) => L },
      scelte: [{ k: 'stimmate', titolo: 'Le stimmate danno il bonus a', n: (L) => (L >= 2 ? 1 : 0), voci: [['Tiri per Colpire', ''], ['Danni con le armi', ''], ['Classe Armatura', ''], ['Prove di livello dell’incantatore', ''], ['Tiri Salvezza', '']] }],
      attivi: [
        { k: 'scudo', nome: 'Scudo del Vendicatore', liv: 1, eff: (L, x) => (x.scudo ? [['ca', x.dadiIncanala(), x.energia()]] : []), nota: (L, x) => (x.scudo ? `+${x.dadiIncanala()} ${x.energia()} alla CA per 24 ore o finché non è colpito; costa un uso di incanalare energia` : 'serve uno scudo indossato') },
        { k: 'sanguina', nome: 'Stimmate', liv: 2, eff: (L, x) => { const b = { 'Tiri per Colpire': 'colpire', 'Danni con le armi': 'danni', 'Classe Armatura': 'ca', 'Tiri Salvezza': 'ts' }[x.val('stimmate')]; return b ? [[b, giu(L / 2), x.energia()]] : []; },
          nota: (L, x) => `${giu(L / 2)} danni da sanguinamento a round e +${giu(L / 2)} ${x.energia()} alla voce scelta; azione ${L >= 10 ? 'veloce' : L >= 6 ? 'di movimento' : 'standard'}` }],
      talenti: [['Incanalare Punizione', 5]],
      cap: [
        ['Incanalare Energia', 1, (L, x) => `i suoi livelli si sommano a quelli della classe che dà l’energia (già nella sezione Energia: <b>${x.dadiIncanala()}d6</b>)`],
        ['Guarigione della Fede', 3, (L) => `le cure che lancia su di sé sono ${L >= 8 ? 'massimizzate' : 'potenziate (+50%)'} senza costo`],
        ['Ira Divina', 4, () => 'critico inflitto o subito: con uno slot di 1° lancia Devastazione, azione immediata (CD +2 con arma ×3, +4 con ×4)'],
        ['Sangue Infuocato', 5, () => 'con le stimmate attive Incanalare Punizione fa +1d6; chi fallisce il TS è infermo e perde 1d6 PF a round'],
        ['Incanalare Versatile', 6, () => 'incanala in un cono di 9 m o in una linea di 36 m'], ['Giudizio Divino', 7, () => 'se porta un nemico a −1 PF o meno, con uno slot di 2° lancia Rintocco di Morte, azione immediata'],
        ['Pioggia di Sangue', 9, () => 'con le stimmate attive l’energia che danneggia fa +1d6; chi fallisce il TS è infermo e perde 1d6 PF a round'],
        ['Castigo Divino', 10, () => 'critico inflitto o subito: con uno slot di 3° lancia Scagliare Maledizione, azione immediata'],
      ],
    },
    'Viandante dell\'Orizzonte': {
      comp: '', somma: { ambienti: (L) => [1, 2, 4, 5, 7, 8, 10].filter((l) => L >= l).length, ambientiPiu: (L) => (L >= 10 ? 2 : 0) },
      scelte: [
        { k: 'padronanza', titolo: 'Padronanza dell’ambiente', n: (L, x) => da(L, 2, 2, 4) + x.quante('dominio', 'Una padronanza in più'), voci: [
          ['Acquatico', '+4 di competenza a Nuotare (già nelle Abilità), +1 a colpire e danni contro creature acquatiche'], ['Deserto', 'immune all’esaurimento: resta solo affaticato'], ['Foresta', '+4 di competenza a Furtività (già nelle Abilità)'], ['Freddo', 'resistenza al freddo 10 (già nelle Resistenze)'],
          ['Giungla', '+4 di competenza ad Artista della Fuga (già nelle Abilità), +4 alla DMC contro la lotta'], ['Montagna', '+4 di competenza a Scalare (già nelle Abilità), tiene la DES alla CA scalando'], ['Palude', '+4 di competenza a Percezione (già nelle Abilità)'],
          ['Pianure', 'armatura media e carico medio non riducono la velocità'], ['Sottosuolo', 'Combattere alla Cieca come talento bonus'], ['Urbano', '+4 di competenza a Diplomazia (già nelle Abilità)'], ['Piano Allineato', 'azione immediata: individua quell’allineamento'],
          ['Piano Astrale', '+9 m a volare senza gravità o con gravità soggettiva'], ['Piano dell’Acqua', '+4 di competenza a Nuotare, +1 a colpire e danni contro creature acquatiche, respira sott’acqua'], ['Piano dell’Aria', '+4 di competenza a Volare, +1 a colpire e danni contro creature volanti'],
          ['Piano del Fuoco', 'resistenza al fuoco 10 (già nelle Resistenze)'], ['Piano della Terra', 'RD 1/adamantio'], ['Piano Etereo', 'ignora l’occultamento di nebbia e foschia; quello totale diventa normale']] },
        { k: 'dominio', titolo: 'Dominio dell’ambiente', n: (L) => da(L, 3, 3, 3), piu: ['Una padronanza in più', 'Piano Allineato'], voci: [
          ['Una padronanza in più', 'al posto di un dominio'], ['Acquatico', 'nuotare 6 m, o +6 m se nuota già'], ['Deserto', 'resistenza al fuoco 10 (già nelle Resistenze), immune all’affaticamento'], ['Foresta', (L, x) => `Terreno Illusorio (foreste) ${pos(3 + x.SAG)}/giorno, LI ${x.lc}`],
          ['Freddo', 'resistenza al freddo 20 (già nelle Resistenze), +1 a colpire e danni contro il sottotipo freddo'], ['Giungla', (L, x) => `Charme sui Mostri ${pos(3 + x.SAG)}/giorno, LI ${x.lc}, su animali, bestie magiche e creature della giungla`], ['Montagna', 'RD 2/adamantio'],
          ['Palude', 'percezione tellurica 9 m', 5], ['Pianure', '+3 m di velocità (già nella Velocità)'], ['Sottosuolo', 'scurovisione 18 m, o +18 m se l’ha già'], ['Urbano', (L, x) => `Charme su Persone ${pos(3 + x.SAG)}/giorno, LI ${x.lc}`], ['Piano Allineato', 'le sue armi superano la RD dell’allineamento opposto a quel piano'],
          ['Piano Astrale', (L, x) => `+1 a colpire e danni contro esterni; Porta Dimensionale ${pos(3 + x.SAG)}/giorno, LI ${x.lc}`], ['Piano dell’Acqua', 'agisce sott’acqua senza impedimenti'], ['Piano dell’Aria', (L, x) => `Volare ${pos(3 + x.SAG)}/giorno, LI ${x.lc}`],
          ['Piano del Fuoco', 'resistenza al fuoco 20 (già nelle Resistenze), +1 a colpire e danni contro il sottotipo fuoco'], ['Piano Etereo', (L, x) => `Transizione Eterea 1/giorno, LI ${x.lc}`, 7], ['Piano della Terra', 'percezione tellurica 9 m', 5]] },
      ],
      eff: (L, x) => [['Acquatico', 'Nuotare'], ['Piano dell’Acqua', 'Nuotare'], ['Foresta', 'Furtività'], ['Giungla', 'Artista della Fuga'], ['Montagna', 'Scalare'], ['Palude', 'Percezione'], ['Urbano', 'Diplomazia'], ['Piano dell’Aria', 'Volare']].filter(([k]) => x.ha('padronanza', k)).map(([, a]) => ['abil:' + a, 4, 'competenza']),
      res: (L, x) => [['freddo', x.ha('dominio', 'Freddo') ? 20 : x.ha('padronanza', 'Freddo') ? 10 : 0], ['fuoco', x.ha('dominio', 'Piano del Fuoco') ? 20 : x.ha('dominio', 'Deserto') || x.ha('padronanza', 'Piano del Fuoco') ? 10 : 0]],
      velocita: (L, x) => (x.ha('dominio', 'Pianure') ? 3 : 0),
      cap: [
        ['Ambienti Prescelti', 1, (L) => `<b>${[1, 2, 4, 5, 7, 8, 10].filter((l) => L >= l).length}</b> in più rispetto al ranger, con i relativi aumenti: si scelgono nella sezione degli ambienti prescelti`],
        ['Aiuto agli Alleati', 2, (L, x) => `nell’ambiente che padroneggia, azione di movimento: alleati entro 9 m +2 a Furtività, Percezione, Scalare e Sopravvivenza per <b>${Math.max(1, x.SAG)}</b> round`],
        ['Dominio dell’Ambiente', 3, () => 'contro le creature native di quell’ambiente il bonus di ambiente vale come nemico prescelto (non si somma a quello)'],
        ['Esperto di Ogni Terra', 10, () => '+2 a tutti i bonus di ambiente (già nella sezione) e ogni altro ambiente vale +2; supera da solo prove e TS contro il clima, alleati entro 18 m +2 (+4 dove ha padronanza)'],
      ],
    },

    // ---------- Altri manuali e Golarion ----------
    'Agente dell\'Aspide': {
      comp: '',
      cond: (L) => [['contro trappole', da(L, 1, 3), L >= 7 ? 'tutti' : 'riflessi']],
      scelte: [{ k: 'segreti', titolo: 'Segreti dell’Agenzia', n: (L) => giu(L / 2), voci: [['Celare Pensieri', 'sceglie quali pensieri vengono letti'], ['Contrabbando in Miniatura', (L) => `Restringere Oggetto 1/giorno, LI ${L}, protetto da Anti-individuazione`], ['Dote da Ladro', 'una dote da ladro; i livelli si sommano a quelli da ladro per le doti'],
        ['Esibizione Esotica', '+1 al livello effettivo da bardo per le esibizioni'], ['Maestro Incantatore', '+1 livello di incantesimi da bardo o inquisitore (aggiungilo a mano negli Incantesimi)'], ['Nascondiglio', (L) => `+${L} a Rapidità di Mano per nascondere piccoli oggetti; Aura Magica 1/giorno su un oggetto`],
        ['Smargiasso', 'nessuna penalità a Intimidire creature più grandi, che non hanno bonus contro di lui'], ['Talento Bonus', 'uno tra Abilità Focalizzata (Intimidire), Istigare, Maestria con la Frusta e Migliorata, Maestria in Combattimento, Prodezza Intimidatrice, Sgherro, Sporco Trucco Migliorato e Superiore, trappole da ranger']] }],
      cap: [
        ['Scoprire Trappole', 1, (L, x) => `+${Math.max(1, giu((L + x.in('Ladro')) / 2))} a Percezione per le trappole e a Disattivare Congegni; disarma anche quelle magiche (livelli sommati al ladro)`],
        ['Percepire Trappole', 1, (L) => `<b>+${da(L, 1, 3)}</b> ${L >= 7 ? 'a tutti i TS' : 'ai Riflessi'} (nei Tiri salvezza, situazionale) e alla CA contro le trappole; si somma a quello di altre classi`],
        ['Mascherare Allineamento', 2, (L) => `azione standard: mostra l’allineamento che vuole${L >= 6 ? '; con Sapienza Magica riconosce l’individuazione e lo cambia con un’azione immediata' : ''}${L >= 10 ? '; vale per ogni effetto magico' : ''}`],
        ['Trappola a Tranello', 3, (L) => `fa scattare con un’azione di movimento una trappola meccanica ${L >= 8 ? 'entro 9 m' : 'adiacente'}: +${da(L, 1, 3)} a colpire e alla CD per notarla, più i dadi del furtivo`],
        ['Dileggio Decisivo', 5, (L) => `<b>+${giu(L / 2)}</b> a Raggirare per fintare, Intimidire per demoralizzare e sporco trucco; può tenere in serbo l’effetto fino a ${L} giorni, entro 18 m`],
      ],
    },
    'Angelo Sanguinario': {
      comp: null, talenti: [['Allerta', 5], ['Duro a Morire', 9]],
      eff: (L, x) => (L >= 5 && !x.talento('Allerta') ? ['Intuizione', 'Percezione'].map((a) => ['abil:' + a, x.gradi(a) >= 10 ? 4 : 2]) : []),
      cond: (L) => [...(L >= 5 ? [['contro illusioni', 4, 'volonta', 'profano']] : []), ...(L >= 9 ? [['contro emozioni e dolore', 4, 'tutti', 'profano']] : [])],
      attivi: [{ k: 'regicida', nome: 'Regicida', se: (x) => x.ha('discipline', 'Regicida'), eff: () => nemicoSchiavisti(2, true), nota: () => 'contro umanoidi (umani): +2 come nemico prescelto' }],
      scelte: [{ k: 'discipline', titolo: 'Discipline del Tiranno', n: (L) => giu(L / 2), piu: ['Spada della Regina'], voci: [['Assalto Guidato', '−2 a colpire: il primo colpo del round può spingere di 1,5 m (+2, senza AdO) e avanza al suo posto'], ['Cacciatrice Furiosa', 'con l’arco usa FOR invece di DES per colpire'],
        ['Furia delle Erinni', (L) => `Calma Letale del devastatore per ${2 * L} round al giorno`], ['Inflessibile', (L) => `con l’Armatura della Fanciulla Grigia RD ${L >= 10 ? 3 : L >= 8 ? 2 : 1}/—`, 6], ['Massacro Spietato', (L) => `azione veloce: +1d8+${L} danni a chi colpisce rannicchiato, in panico o porta sotto 0 PF`],
        ['Regicida', 'nemico prescelto: umani +2'], ['Roccaforte', 'col passo di 1,5 m si scambia di posto con un alleato adiacente'], ['Spada della Regina', '+1 all’Addestramento nelle Armi con le lame pesanti (di nuovo dall’8°)', 4]] }],
      cap: [
        ['Cuore Temprato', 1, (L) => `<b>+${2 * L}</b> alla CD per intimidirla`], ['Scudo della Fanciulla', 1, () => 'con spada lunga e scudo conta come se avesse Combattere con Due Armi, anche per i prerequisiti'],
        ['Angelo Corazzato', 3, (L, x) => `con l’Armatura della Fanciulla Grigia ha l’Addestramento nelle Armature di un guerriero di ${L + x.in('Guerriero')}° livello`],
        ['Occhio di Mahathallah', 5, (L) => `Allerta e +4 contro le illusioni; azione veloce e 1d4 danni al CAR: Visione del Vero per ${L} round`, () => 1],
        ['Mistico di Ardad Lili', 7, (L, x) => `+4 a Diplomazia e Intimidire con chi è del suo tipo di creatura; Dominare Persone, LI ${x.lc}`, () => 1],
        ['Vuotezza di Doloras', 9, () => 'Duro a Morire, immune alla paura, +4 contro emozioni e dolore'], ['Angelo di Eiseth', 10, () => 'è un esterno: resistenza al fuoco 30 (già nelle Resistenze), telepatia 15 m, vedere al buio, volare 15 m (buona)'],
      ],
      res: (L) => [['fuoco', L >= 10 ? 30 : 0]],
    },
    'Arcanista Magaambyano': {
      comp: '',
      cap: [
        ['Aura di Bene', 1, (L, x) => `forte come quella di un chierico di ${x.lc}° livello`], ['Magia Serena', 1, (L) => `<b>${L}</b> ${L > 1 ? 'incantesimi' : 'incantesimo'} da druido in più nella lista arcana, almeno due livelli sotto il più alto che sa lanciare: aggiungili negli Incantesimi`],
        ['Padronanza degli Incantesimi Maggiore', 2, (L, x) => `24 ore di studio in 3 giorni: cambia fino a ${pos(x.INT)} incantesimi padroneggiati, somma dei livelli al massimo ${L}`],
        ['Incantesimi Virtuosi', 2, () => 'LI +1 con gli incantesimi del bene; quelli del male costano due slot'],
        ['Ricordo Salmodiato', 3, (L) => `prepara un incantesimo in uno slot lasciato libero con ${L >= 9 ? 'un’azione di round completo' : '1 minuto'}`, (L, x) => pos(x.INT)],
        ['Bene Duraturo', 3, (L) => `gli incantesimi del bene durano ${L} round in più`], ['Padronanza degli Incantesimi Spontanea', 4, () => 'cambia un incantesimo preparato con uno padroneggiato di livello pari o inferiore', (L) => (L >= 8 ? 2 : 1)],
        ['Interdizione Benedetta', 5, (L) => `Protezione dal Male costante, LI ${L}; se dissolta torna con un’azione veloce`], ['Padronanza degli Incantesimi Immediata', 6, () => 'lancia un incantesimo padroneggiato anche se non preparato, senza metamagia', () => 1],
        ['Giusta Contravvenzione', 7, () => '+2 contro la RI dei malvagi e per dissolvere magie malvagie'], ['Arcano Sacro', 9, () => 'aggiunge alla sua lista arcana gli incantesimi del dominio del Bene'],
        ['Guardiano Altruista', 10, (L, x) => `azione immediata: prende su di sé un effetto diretto a un massimo di ${pos(x.INT)} alleati entro 9 m`, () => 1], ['Corpo Senza Tempo', 10, () => 'nessuna penalità per l’età'],
      ],
    },
    'Artiglio del Crepuscolo': {
      comp: null, talenti: [['Critico Focalizzato', 5], ['Critico Incapacitante', 9]],
      scelte: [[2, 'Allineamento Imperscrutabile', 'Camuffare Se Stesso'], [4, 'Alterare Se Stesso', 'Invisibilità'], [6, 'Loquacità', 'Pagina Segreta'], [8, 'Modificare Memoria', 'Zona di Silenzio'], [10, 'Fuorviare', 'Sembrare']]
        .map(([l, a, b]) => ({ k: `tat${l}`, titolo: `Tatuaggio del ${l}°`, n: (L) => (L >= l ? 1 : 0), voci: [[a, ''], [b, '']] })),
      cap: [
        ['Molti Cappelli', 1, () => 'entro 18 m da chi esercita certe professioni usa Intuizione al posto di Professione'],
        ['Tatuaggio Potenziato', 2, (L, x) => `una volta ciascuna, LI ${x.lc}, CD <b>${10 + giu(L / 2) + x.CAR}</b>: ${[2, 4, 6, 8, 10].filter((l) => L >= l).map((l) => x.val(`tat${l}`) || 'da scegliere').join(', ')}`, (L) => giu(L / 2)],
        ['Agente Intraprendente', 2, (L) => `armi improvvisate con il dado di danno più alto di una categoria${L >= 5 ? '; critico 19-20 e Critico Focalizzato' : ''}${L >= 9 ? '; Critico Incapacitante' : ''}`],
        ['Occhio per i Dettagli', 3, () => '<b>+8</b> a Linguistica per falsificare documenti dei governi'],
        ['Deposito Segreto', 5, (L) => `fondo fino a <b>${L >= 8 ? '2.500' : 100 * L} mo</b>: trova un deposito in ${L >= 8 ? '30 minuti' : '1d8 ore'} e ne compra l’equipaggiamento`, () => 1],
        ['Presenza Discreta', 6, (L) => `azione veloce, Raggirare contro ogni nemico entro 9 m: poi Furtività come con occultamento, +${L}`, () => 3],
      ],
    },
    Asavir: {
      comp: 'sgLMPS', somma: { compagno: (L) => L + 2 },
      cap: [
        ['Cameratismo', 1, (L) => `il bonus che dà con Aiutare un Altro in combattimento sale di <b>${da(L, 1, 4, 3)}</b> per gli alleati entro 9 m`],
        ['Legame Equino', 1, (L, x) => `cavallo o pony come compagno di un druido di <b>${Math.min(x.lc, L + 2)}°</b> livello (già nei Compagni, sommato ad altre classi), addestrato al combattimento`],
        ['Benedizione dello Shaitan', 2, (L) => `la cavalcatura ha +${L >= 9 ? 4 : 2} contro influenza mentale e paura`],
        ['Carica Tonante', 2, (L) => `carica: chi è entro ${L >= 10 ? 6 : L >= 6 ? 3 : '1,5'} m cade prono, Riflessi CD ${10 + L} + FOR della cavalcatura; può escludere ${L - 2} creature`, (L) => L],
        ['Aura di Coraggio', 3, () => 'immune alla paura; alleati entro 3 m +4 di morale contro la paura'], ['Spezza Fiancheggiamento', 3, () => 'azione veloce: con una manovra impedisce a chi ha ferito di fiancheggiare per 1 round'],
        ['Carica Controllata', 4, () => 'in sella: +4 in carica invece di +2 e nessuna penalità alla CA'], ['Benedizione dello Djinni', 4, (L) => `cavalcatura +${L >= 8 ? 6 : 3} m, niente penalità per la bardatura, porta un secondo cavaliere`],
        ['Benedizione del Marid', 6, () => 'nessuna prova di concentrazione in sella; cavalcatura +2 ai Riflessi'], ['Galoppo Travolgente', 6, () => 'la cavalcatura può travolgere: danni degli zoccoli più 1½ FOR'],
        ['Tutti gli Occhi a Me', 7, (L, x) => `azione veloce, nemici entro 9 m: Volontà CD <b>${10 + x.lc + pos(x.CAR)}</b> o impreparati e −2 alla CA contro gli alleati`, () => 3],
        ['Benedizione dell’Efreeti', 8, () => 'cavalcatura: resistenza al fuoco 5, zoccoli +1d6 da fuoco'], ['Leader Ispirante', 9, (L, x) => `azione di movimento: alleati entro 18 m +${pos(x.CAR)} di morale a colpire e danni per 1 round`, () => 3],
        ['Benedizione dello Janni', 10, () => 'tira due volte un d20 e tiene il migliore, una volta lui e una la cavalcatura; +1 di fortuna ai TS di entrambi (già nella scheda)', () => 2],
      ],
      eff: (L) => [['ts', L >= 10 ? 1 : 0, 'fortuna']],
    },
    'Assassino della Mantide Rossa': {
      comp: 'sL', talenti: [['Arma Specializzata (Sciabola Dentata)', 1], ['Arma Focalizzata Superiore (Sciabola Dentata)', 5], ['Arma Specializzata Superiore (Sciabola Dentata)', 7]],
      colpo: (a, L, x) => (/sciabola dentata/i.test(a.nome) && L >= 5 && !x.talento('Arma Focalizzata Superiore') ? 1 : 0),
      danni: (a, L, x) => (/sciabola dentata/i.test(a.nome) ? (x.talento('Arma Specializzata') ? 0 : 2) + (L >= 7 && !x.talento('Arma Specializzata Superiore') ? 2 : 0) : 0),
      attivi: [{ k: 'sudario', nome: 'Sudario Rosso', liv: 3, eff: () => [['ca', 1, 'schivare']], nota: (L, x) => `azione di movimento, ${L} round: +1 schivare e guarigione rapida ${Math.max(1, x.COS)}` }],
      cap: [
        ['Incantesimi', 1, (L, x) => `arcani, con armatura leggera senza fallimento; al giorno dalla tabella: ${x.slot()} (più i bonus di caratteristica); ne conosce ${CONOSCIUTI_MANTIDE[L - 1].map((n, i) => `${n} di ${i + 1}°`).join(', ')}, da illusione e trasmutazione${L >= 2 ? ` più ${['Foschia Occultante e Colpo Accurato', 'Oscurità ed Evoca Sciame', 'Nube di Nebbia e Vedere Invisibilità', 'Chiaroudienza/Chiaroveggenza e Blocca Persone', 'Porta Dimensionale e Modificare Memoria'].slice(0, giu(L / 2)).join(', ')}` : ''}`],
        ['Combattere con la Sciabola', 1, (L) => `con la sciabola dentata: Arma Specializzata${L >= 5 ? ', Arma Focalizzata Superiore' : ''}${L >= 7 ? ', Arma Specializzata Superiore' : ''} (già negli Attacchi con «sciabola dentata»)`],
        ['Attacco Preghiera', 2, (L, x) => `azione standard, vittima entro 9 m: Volontà CD <b>${cd(L, x.CAR)}</b> (+2 con due sciabole) o affascinata; dopo 3 round può darle il colpo di grazia`],
        ['Sudario Rosso', 3, () => 'usi del velo di nebbia rossa', (L, x) => Math.max(1, x.COS)], ['Evoca Mantide', 4, () => 'una mantide gigante avanzata immonda, 1d3 immonde o 1d4+1 normali, come Evoca Mostri V', () => 1],
        ['Percepire Resurrezione', 5, () => 'avverte se chi ha ucciso nell’ultimo anno torna in vita'],
        ['Forma di Mantide', 6, (L) => `Forma Parassitica II, LI ${L}, con afferrare, allungo e mandibole${L >= 8 ? `; artigli +1d6 sanguinamento e RD ${L >= 10 ? 10 : 5}/bene` : ''}${L >= 10 ? '; le mandibole danno 1 livello negativo e 5 PF temporanei' : ''}`, () => 1],
        ['Dissolvenza', 8, () => 'etereo per un istante: 50% di evitare un colpo o un effetto con TS sui Riflessi', (L, x) => Math.max(1, x.COS)], ['Piaga della Mantide', 9, () => 'Piaga Strisciante con sciami di mantidi', () => 3],
      ],
    },
    'Cavalca Mammut': {
      comp: null, somma: { compagno: (L) => L },
      cond: (L, x) => (L < 4 ? [] : [...(x.arcane() ? [] : [['contro incantesimi arcani', 2, 'tutti', 'morale']]), ...(x.divine() ? [] : [['contro incantesimi divini', 2, 'tutti', 'morale']])]),
      attivi: [
        { k: 'grandi', nome: 'Cacciatore di Colossi: Grandi ed Enormi', liv: 2, gruppo: 'taglia', eff: (L) => colpoDanni(L >= 8 ? 2 : 1), nota: (L) => `+${L >= 8 ? 2 : 1} a colpire e danni` },
        { k: 'colossi', nome: 'Cacciatore di Colossi: Mastodontiche e Colossali', liv: 2, gruppo: 'taglia', eff: () => colpoDanni(2), nota: () => '+2 a colpire e danni' }],
      cap: [
        ['Cavalcatura', 1, (L) => `i suoi livelli contano per il compagno animale (già nei Compagni). È Enorme: −1 a colpire e CA, −2 DES, <b>+${2 + 2 * giu((L - 1) / 2)} FOR</b>, <b>+${L >= 9 ? 6 : L >= 5 ? 4 : 2} COS</b>, danni di una categoria più alta, portata ${L >= 7 ? '4,5' : '3'} m${L >= 3 ? `, armatura naturale <b>+${da(L, 3, 2, 4)}</b>` : ''}: scrivili tra gli aumenti della cavalcatura`],
        ['Coercizione Selvatica', 1, (L, x) => `Empatia Selvatica a <b>${x.segno(L + x.in('Druido') + x.in('Ranger') + x.in('Cacciatore') + x.CAR)}</b>; per demoralizzare o costringere un animale <b>${x.segno(L + x.in('Druido') + x.in('Ranger') + x.in('Cacciatore') + x.CAR + x.FOR)}</b>`],
        ['Nato per la Sopravvivenza', 2, (L) => `<b>${L >= 6 ? 2 : 1}</b> talenti tra Riflessi Fulminei, Tempra Possente, Volontà di Ferro e versioni Migliorate`], ['Inforcare Rapido', 3, () => 'monta e smonta veloce anche se la cavalcatura è molto più grande'],
        ['Diffidare della Magia', 4, () => '+2 di morale contro gli incantesimi arcani o divini che non sa lanciare (nei Tiri salvezza, situazionale)'], ['Imperterrito', 4, (L, x) => `<b>+${pos(x.FOR)}</b> alla CD per intimidirlo; la taglia non dà bonus`],
        ['Devozione Valorosa', 5, () => 'cavalcatura +4 di morale contro charme, compulsione e paura'], ['Istinto del Cacciatore', 6, () => 'Preda del ranger su qualsiasi creatura (Migliorata se l’aveva già)'],
        ['Potenza Combinata', 8, () => 'in carica, una volta a round, aggiunge ai danni metà FOR della cavalcatura'], ['Assalto Polverizzante', 9, () => 'primo colpo della cavalcatura in carica: Tempra CD 10 + metà DV + FOR della cavalcatura o barcollante 1d4 round'],
        ['Signore dei Mammut', 10, () => 'ignora affaticato, barcollante, frastornato, infermo, scosso, stordito; TS riuscito su Tempra o Volontà annulla gli effetti ridotti; colpendo insieme alla cavalcatura può stordire'],
      ],
    },
    'Cavaliere Infernale': {
      comp: '', talenti: [],
      attivi: [{ k: 'punire', nome: 'Punire il Caos', liv: 1, eff: (L, x) => [['colpire', pos(x.CAR)], ['danni', L], ['ca', pos(x.CAR), 'deviazione']], nota: (L, x) => `contro il bersaglio caotico: +${pos(x.CAR)} a colpire, +${L} ai danni (+${2 * L} al primo colpo su esterni caotici, aberrazioni caotiche e folletti), +${pos(x.CAR)} deviazione alla CA; ignora la RD` }],
      scelte: [
        { k: 'ordine', titolo: 'Ordine', n: () => 1, voci: ['Artiglio Divino', 'Catena', 'Chiodo', 'Flagello', 'Glifo', 'Pira', 'Portale', 'Ruota', 'Torrente'].map((o) => [o, '']) },
        { k: 'discipline', titolo: 'Discipline', n: (L) => da(L, 3, 3, 3), voci: [['Assalto Furibondo', 'Chiodo: azione gratuita, +3 m e +4 FOR per 1 round, anche alla cavalcatura'], ['Censore', 'Ruota: con Punire il Caos, Volontà o muto 1d4 round'], ['Cercare il Rapito', (L, x) => `Torrente: Localizza Creatura ingrandito, LI ${x.lc}`], ['Evocare Diavoli', (L) => `Portale: ${L >= 9 ? '1d4+1 diavoli barbuti, 1d3 erinni o 1 diavolo d’ossa' : L >= 6 ? '1d3 diavoli barbuti o 1 erinni' : '1 diavolo barbuto'}`],
          ['Fede Pentamica', (L) => `Artiglio Divino: poteri di un dominio come un chierico di ${L}° livello`], ['Incatenare', 'Catena: con Punire il Caos, Volontà o Lentezza 1d4 round'], ['Invocare Glifo', 'Glifo: Glifo di Interdizione, uno alla volta; +4 contro glifi e simboli'], ['Marchio', 'Pira: Sigillo di Giustizia'],
          ['Segugio', (L) => `qualsiasi ordine: per 1 ora ${L >= 9 ? 'un lupo crudele o un segugio infernale' : 'un’aquila, un cane da galoppo, un lupo o un leopardo'}`], ['Sofferenza', (L, x) => `qualsiasi ordine: contatto, 1d6${x.CAR ? x.segno(x.CAR) : ''} danni e Volontà o barcollante 1d4 round`], ['Spaventoso', 'qualsiasi ordine: Intimidire entro 3 m rende spaventati invece che scossi'],
          ['Vigilanza', (L) => `Flagello: visione crepuscolare; vede attraverso 1,5 m di pietra o legno fino a ${L} round`]] },
        { k: 'volonta', titolo: 'Forza di Volontà, nell’ordine in cui le ha scelte', n: (L) => da(L, 3, 3, 3), voci: ['Allucinazione', 'Charme', 'Compulsione', 'Finzione', 'Mascheramento', 'Paura', 'Trama'].map((v) => [v, '']) },
      ],
      cond: (L, x) => x.lista('volonta').map((v, i) => [`contro ${v.toLowerCase()}`, 2 * (da(L, 3, 3, 3) - i), 'volonta']),
      cap: [
        ['Aura di Legge, Individuazione del Caos', 1, (L, x) => `aura di ${x.lc}° livello; Individuazione del Caos a volontà, con un’azione di movimento su un solo bersaglio entro 18 m`],
        ['Punire il Caos', 1, () => 'azione veloce; dura fino alla morte del bersaglio o al riposo', (L) => da(L, 1, 3, 4)], ['Rivela Bugie', 2, (L, x) => `LI ${x.lc}`, (L, x) => pos(3 + x.CAR)],
        ['Armatura del Cavaliere Infernale', 2, (L) => { const v = L >= 8 ? 3 : L >= 5 ? 2 : 1; return `con quell’armatura: penalità −${v}, DES massima +${v}, velocità piena`; }],
        ['Uso delle Discipline', 3, (L, x) => `ognuna ${da(L, 3, 3, 3)} volt${L >= 6 ? 'e' : 'a'} al giorno; CD <b>${cd(L, x.CAR)}</b>`, (L) => [da(L, 3, 3, 3) ** 2, 'in tutto']],
        ['Dispensatore di Legge', 7, () => 'i suoi attacchi sono legali contro la RD'], ['Armatura Infernale', 9, () => 'con l’armatura: +2 alle prove di CAR con LM e LN, vede in ogni oscurità, resistenza al fuoco 30, acido e freddo 10'],
        ['Cavaliere dell’Inferno', 10, () => 'un’arma è Assiomatica, Sacrilega o Esplosione di Fiamme entro 30 m da lui; immune al fuoco con l’armatura'],
      ],
    },
    'Coltivatore di Campanule': {
      comp: '',
      attivi: [{ k: 'spaventa', nome: 'Spaventapasseri', liv: 2, eff: (L) => colpoDanni(giu(L / 2), 'morale'), nota: (L) => `+${giu(L / 2)} di morale a colpire e danni contro chi minaccia un membro del Campo` },
        { k: 'granaio', nome: 'Granaio Prescelto', liv: 5, eff: (L) => { const v = 2 + 2 * da(L, 7, 2, 2); return [['iniz', v], ...abil(['Conoscenze (locali)', 'Furtività', 'Percezione', 'Sopravvivenza'], v)]; }, nota: (L) => `nella comunità migliore: +${2 + 2 * da(L, 7, 2, 2)} a iniziativa, Conoscenze (locali), Furtività, Percezione e Sopravvivenza (gli aumenti del 7° e 9° contati tutti qui)` }],
      cap: [
        ['Campo di Campanule', 1, (L, x) => `azione standard: fino a <b>${pos(3 + x.CAR)}</b> alleati, entro ${L >= 7 ? 18 : 9} m da lui`], ['Seminatore Lesto', 1, (L) => `+${L >= 6 ? 6 : 3} m alla velocità di viaggio, anche per il Campo`],
        ['Guardiano del Campo', 2, () => 'Aiutare un Altro dà +3 ai membri del Campo'], ['Talenti di Squadra', 2, (L) => `<b>${L >= 10 ? 3 : L >= 6 ? 2 : 1}</b> talenti bonus (2°, 6°, 10°)`],
        ['Granaio Prescelto', 5, (L) => `<b>${da(L, 5, 2, 3)}</b> comunità: lì non lascia tracce, trova sempre rifugio e gli alleati del Campo hanno +${giu(L / 2)} alle stesse abilità`],
      ],
    },
    'Corsaro Grigio': {
      comp: null,
      scelte: [{ k: 'focus', titolo: 'Focalizzazione grigia', n: () => 1, voci: ['Bardo', 'Chierico', 'Guerriero', 'Inquisitore', 'Intrepido', 'Investigatore', 'Ladro', 'Mago', 'Magus', 'Mesmerista', 'Parapsichico', 'Pistolero', 'Stregone'].map((c) => [c, '']) }],
      furtivo: (L, x) => (x.val('focus') === 'Ladro' && x.in('Ladro') ? giu(L / 2) : 0),
      attivi: [
        { k: 'schiavisti', nome: 'Cacciatore di Schiavisti', liv: 3, eff: (L) => colpoDanni(2 * da(L, 3, 3, 3)), nota: (L) => `+${2 * da(L, 3, 3, 3)} a colpire e danni contro schiavisti; i critici sono confermati da soli` },
        { k: 'porto', nome: 'Porto Preferito', liv: 1, eff: () => [['iniz', 2], ['volonta', 2], ...abil(['Conoscenze (locali)', 'Diplomazia', 'Intimidire', 'Raggirare'], 2)], nota: () => 'nel porto o su una sua nave: +2 a iniziativa, Volontà, Conoscenze (locali), Diplomazia, Intimidire e Raggirare' }],
      cap: [
        ['Porti Preferiti', 1, (L) => `<b>${da(L, 1, 2, 5)}</b>, con vitto e alloggio gratis`],
        ['Focalizzazione Grigia', 1, (L, x) => { const f = x.val('focus'); if (!f) return 'scegli la classe qui sotto'; if (!x.in(f)) return `<span class="oltre">serve almeno 1 livello da ${f}</span>`; return ['Guerriero', 'Intrepido', 'Investigatore', 'Ladro', 'Pistolero'].includes(f) ? 'su una nave o a nuoto il movimento non provoca attacchi di opportunità' : 'su una nave o a nuoto riesce sempre la concentrazione per il movimento'; }],
        ['Dono Grigio', 2, (L, x) => { const f = x.val('focus'), v = giu(L / 2); return !f || !x.in(f) ? 'dipende dalla focalizzazione' : f === 'Ladro' ? `attacco furtivo <b>+${v}d6</b>, già contato` : f === 'Investigatore' ? `Colpo Studiato <b>+${v}d6</b>` : ['Guerriero', 'Intrepido', 'Pistolero'].includes(f) ? `<b>${v}</b> talenti di combattimento bonus` : `<b>${v}</b> livelli in più da ${f} per gli incantesimi al giorno: scrivili negli Incantesimi`; }],
        ['Conoscere le Funi', 2, () => 'su corde e sartiame: +4 a Scalare con una mano sola, tiene la DES alla CA, niente penalità se va veloce'],
        ['Respirare Facile', 4, (L) => `Respirare Sott’Acqua, LI ${L}: azione di movimento a 36 m, o immediata a 18 m per ${L} minuti`, (L) => da(L, 4, 3, 3)], ['Determinazione Ferrea', 5, (L, x) => `immune alla paura; ${x.segno(x.SAG)} per stabilizzarsi`],
        ['Concedere Libertà', 9, (L) => `Libertà di Movimento costante, LI ${L}; può cederla con un tocco per ${L} minuti e la riprende dopo 24 ore`], ['Montare la Libertà', 10, () => 'Camminare nel Vento e Parola del Ritiro (su una nave dei Corsari Grigi), LI 10, una volta ciascuna', () => 2],
      ],
    },
    'Diavolo di Westcrown': {
      comp: null,
      calc: (L, x) => { const m = Math.max(x.INT, x.SAG, x.CAR); return { mm: m, punti: L + m }; },
      attivi: [{ k: 'crucisal', nome: 'Guida di Crucisal', liv: 3, eff: () => abil(['Acrobazia', 'Furtività'], 4, 'cognitivo'), nota: () => '1 punto, azione veloce, in città, 1 minuto: +3 m, +4 cognitivo ad Acrobazia e Furtività' },
        { k: 'dottari', nome: 'Sudario di Dotara', liv: 9, eff: () => [['ca', 2, 'schivare'], ['ts', 2, 'cognitivo'], ['abilita', 5, 'cognitivo']], nota: () => 'contro le guardie cittadine, con almeno 1 punto favore: +5 alle abilità, +2 alla CA, +2 ai TS' }],
      cap: [
        ['Favore dei Fondatori', 1, (L, x) => `1 punto: <b>+${Math.max(1, giu(L / 2))}</b> a una prova di abilità, prima di sapere l’esito${L >= 10 ? ' (anche a un tiro per colpire con la spada lunga)' : ''}. CD dei poteri <b>${cd(L, x.mm)}</b>`, (L, x) => [pos(x.punti), 'punti favore']],
        ['Formazione Classica', 1, () => 'Arma Accurata anche con la spada lunga a una mano: spunta «accurata» sull’arma'],
        ['Occhio di Vadrus', 1, (L) => `1 punto: vede dentro una serratura o trappola, +4 a disattivarla${L >= 4 ? `; attraverso muri fino a 15 cm per ${L} round` : ''}`],
        ['Segreto del Consiglio', 2, (L, x) => `<b>${giu(L / 2)}</b> doti da ladro, come un ladro di ${x.lc}° livello${L >= 6 ? ', anche avanzate' : ''}; oppure +1 livello di incantesimi parapsichici (anche al 6° e 10°)`],
        ['Abilità Artigianale di Adel', 5, (L) => `1 punto: Deformare Legno o Fondersi nel Legno${L >= 8 ? '; attraversa il legno o diventa una statua di legno' : ''}`], ['Ricompensa di Rixana', 7, () => '1 punto, azione immediata: Respirare Sott’Acqua per 24 ore (+1 punto per ogni altra creatura toccata)'],
        ['Recupero di Palmor', 8, (L) => `1 punto: Cura Ferite Gravi (3d8+${L}) o Ristorare Inferiore; 3 punti, 1 minuto: Spezzare Incantamento o Ristorare`], ['Avatar di Arodennama', 10, () => '2 punti Suggestione, 5 punti Suggestione di Massa, solo sugli umani'],
      ],
    },
    'Drammaturgo d\'Argento': {
      comp: null,
      scelte: [{ k: 'fioriture', titolo: 'Fioriture drammaturgiche', n: (L) => giu(L / 2), piu: ['Capolavoro'], voci: [['Canto Incoraggiante', 'il Controcanto vale anche contro emozioni negative, effetti sonori e di linguaggio'], ['Capolavoro', 'un capolavoro bardico senza rinunciare a nulla'], ['Esibizione Reattiva', 'Controcanto o Distrazione con un’azione immediata, 2 round'],
        ['Competenza Improvvisa', 'Ispirare Competenza con un’azione immediata, 2 round, anche dopo aver fallito'], ['Coraggio Supremo', 'Ispirare Coraggio dà il doppio contro paura e charme']] }],
      cap: [
        ['Esibizione d’Argento', 1, (L, x) => `CD <b>${cd(L, x.CAR)}</b>; si inizia con un’azione ${L >= 7 ? 'veloce' : 'di movimento'}, si mantiene gratis; i round valgono anche per l’esibizione bardica e viceversa`, (L) => [2 * L, 'round al giorno']],
        ['Canto d’Argento', 1, (L, x) => `entro ${L >= 5 ? 18 : 9} m tutte le armi contano come d’argento; ${vol(Math.max(1, x.CAR), 'bersaglio è immune', 'bersagli sono immuni')} alla paura e +4 sacro contro charme e compulsione`],
        ['Respiro di Vita', 5, (L, x) => `azione immediata, a un alleato sotto il Canto: LI ${x.lc}; il Canto finisce e torna dopo 3 round`, () => 1],
        ['Aria Ancorante', 3, (L, x) => `entro 9 m gli esterni malvagi si teletrasportano solo con una prova di LI a CD <b>${11 + x.lc}</b>; chi arriva: Volontà o barcollante 1 round`],
        ['Accordo Virtuoso', 9, (L, x) => `2 round di esibizione: Esilio su un esterno malvagio entro 18 m, LI ${x.lc}`],
      ],
    },
    'Emissario di Rivethun': {
      comp: null,
      scelte: [{ k: 'volonta', titolo: 'Volontà Manifestata: SAG al posto di', n: (L) => da(L, 3, 3, 3), voci: [['Forza', ''], ['Destrezza', ''], ['Costituzione', '']] }],
      cap: [
        ['Animale Spirituale', 1, (L) => `<b>${L >= 5 ? 3 : 2}</b> punti evoluzione per l’animale spirituale (o uno spirito al famiglio, se non lo aveva): Addestrato, Armatura Naturale Migliorata, Attacchi Magici, Aura Innaturale, Branchie, Coda, Magia Base e Minore, Nuotare, Scalare, Volare${L >= 5 ? ', Magia Maggiore, Riduzione del Danno, Scavare' : ''}`],
        ['Legame Spirituale', 1, (L, x) => (x.in('Sciamano') ? `per gli effetti di spirito e magia dello spirito conta come sciamano di <b>${L + x.in('Sciamano')}°</b> livello` : `uno spirito dello sciamano con la sua capacità${L >= 8 ? ' e quella superiore' : ''}`)],
        ['Sesto Senso', 1, (L) => `Individuazione dei Non Morti${L >= 2 ? ', anche folletti' : ''}${L >= 3 ? ' ed esterni' : ''}`, (L) => L],
        ['Animo', 2, (L, x) => `una sola creatura con Evoca Mostri <b>${['IV', 'V', 'VI', 'VII', 'VIII'][da(L, 2, 2, 5) - 1]}</b> al posto dell’animale spirituale entro 9 m, 1 round per LI${L >= 5 ? '; +4 a FOR e COS' : ''}${L >= 10 ? '; svanendo risponde sì o no a una domanda' : ''}`, (L) => (L >= 8 ? 3 : L >= 4 ? 2 : 1)],
        ['Volontà Manifestata', 3, (L, x) => `azione immediata: usa la SAG (${x.segno(x.SAG)}) al posto della caratteristica scelta in un tiro`, (L, x) => pos(x.CAR + giu(L / 2))],
        ['Parlamentare', 5, (L, x) => `Calmare Spirito, LI ${x.lc}${L >= 6 ? ', anche su non morti corporei ed esterni' : ''}${L >= 7 ? ' e folletti' : ''}`, () => 3],
      ],
    },
    'Falcone d\'Acciaio': {
      comp: null, somma: { coraggio: (L) => (L >= 3 ? L : 0) },
      eff: (L) => [...abil(['Professione (marinaio)'], L), ...(L >= 5 ? abil(['Percezione'], 4) : [])],
      cond: (L, x) => [['contro charme e possessione', 4, 'tutti', 'morale'], ...(x.on('discorso') ? [['contro paura e charme', coraggio(L + x.in('Bardo')), 'tutti', 'morale']] : [])],
      attivi: [
        { k: 'schiavisti', nome: 'Nemico degli Schiavisti', liv: 1, eff: (L) => nemicoSchiavisti(L >= 9 ? 6 : L >= 5 ? 4 : 2, true), nota: (L) => `contro schiavisti: +${L >= 9 ? 6 : L >= 5 ? 4 : 2} a colpire, danni, Conoscenze, Intuizione, Percezione, Raggirare e Sopravvivenza (non si somma a un altro nemico prescelto)` },
        { k: 'discorso', nome: 'Discorso Eroico', liv: 3, eff: (L, x) => colpoDanni(coraggio(L + x.in('Bardo')), 'competenza'), nota: (L, x) => `Ispirare Coraggio +${coraggio(L + x.in('Bardo'))} (livelli da bardo sommati)` }],
      cap: [
        ['Marinaio e Survivalista', 1, (L) => `<b>+${L}</b> a Professione (marinaio), già nelle Abilità, e a Sopravvivenza per attraversare e vivere nelle terre selvagge`], ['Fortuna dell’Aquila', 2, () => 'ritira un d20, tiene il secondo', (L) => da(L, 2, 4, 3)],
        ['Discorso Eroico', 3, () => 'round di Ispirare Coraggio', (L, x) => [pos(L + x.CAR), 'round al giorno']], ['Trappole Naturali', 3, () => 'costruisce senza addestramento trappole semplici con l’ambiente, circa 1 giorno per GS'],
        ['Aiuto Superiore', 4, () => 'Aiutare un Altro dà +4 a colpire o alla CA'], ['Legame Cameratesco', 4, (L, x) => `alleati entro 9 m: +${L >= 9 ? 3 : L >= 5 ? 2 : 1} contro gli schiavisti per ${Math.max(1, x.CAR)} round, azione ${L >= 10 ? 'gratuita' : L >= 7 ? 'veloce' : 'di movimento'}`, (L) => da(L, 4, 3, 3)],
        ['Manipolatore Sottile', 5, (L, x) => `studia un bersaglio 1 round, Intuizione contro Volontà: +5 a Diplomazia con lui per ${pos(x.SAG)} giorni`], ['Benedizione di Talmandor', 5, () => '+10 di competenza ad Acrobazia per saltare, +4 a Percezione (già nelle Abilità), Caduta Morbida costante'],
        ['Spezzacatene', 6, () => 'ignora 10 punti di durezza di catene e lacci; +10 ad Artista della Fuga da manette e corde'], ['Furia di Talmandor', 8, (L, x) => `nemici entro 9 m: Paura, Volontà CD <b>${15 + pos(x.CAR)}</b>; gli altri ritentano i TS contro charme, compulsione e possessione`, () => 1],
      ],
    },
    Fomentatempesta: {
      comp: null,
      eff: (L) => abil(['Nuotare', 'Volare'], L),
      res: (L) => { const v = L >= 9 ? 20 : L >= 5 ? 10 : 5; return [['elettricita', v], ['sonoro', v]]; },
      cond: (L) => [...(L >= 3 ? [['contro effetti di aria o acqua', L >= 7 ? 4 : 2, 'tutti', 'competenza']] : []), ...(L >= 7 ? [['contro effetti di acqua', 4, 'tutti', 'cognitivo']] : [])],
      cap: [
        ['Spirito Oceanico', 1, (L) => `<b>+${L}</b> a Nuotare e Volare e resistenza a elettricità e sonoro <b>${L >= 9 ? 20 : L >= 5 ? 10 : 5}</b> (già nella scheda); il maltempo non disturba la concentrazione`], ['Marevisione', 2, () => 'vede attraverso nebbia, fumo e acqua torbida'],
        ['Forma di Tempesta', 2, (L, x) => `turbine alto 3–${3 + 3 * da(L, 2, 2, 5)} m (vortice in acqua): creature fino a taglia ${['Piccola', 'Media', 'Grande', 'Enorme', 'Enorme'][da(L, 2, 2, 5) - 1]}, Riflessi CD <b>${cd(L, x.FOR)}</b> o danni del colpo senz’armi${L >= 6 ? ` più ${L >= 10 ? 5 : L >= 8 ? 4 : 3}d6 da elettricità (o freddo)` : ''}, altro TS o sollevate${L >= 10 ? ' · a volontà' : ''}`, (L) => (L >= 10 ? 0 : [L, 'minuti al giorno'])],
        ['Aura di Calma', 3, (L) => `alleati entro ${String(1.5 * da(L, 3, 2, 4)).replace('.', ',')} m: contro il vento contano ${L >= 7 ? 'due taglie' : 'una taglia'} in più, +${L >= 7 ? 4 : 2} contro effetti di aria e acqua`], ['Spezza Onde', 4, () => 'nuota al doppio della velocità base e respira sott’acqua', (L) => [L, 'ore al giorno']],
        ['Colpo del Tuono', 5, () => 'immune ad assordato'], ['Occhio della Tempesta', 7, () => 'immune a vento e onde non magici; +4 cognitivo a TS e CA contro effetti di acqua'], ['Venti Mutevoli', 8, () => 'azione veloce', (L) => [L, 'round al giorno']],
        ['Tuono Echeggiante', 9, (L, x) => `azione immediata: rimanda a una creatura entro 9 m i danni assorbiti da elettricità o sonoro, Riflessi CD <b>${cd(L, x.SAG)}</b>`], ['Padronanza della Tempesta', 10, () => 'vola al doppio della velocità base, è anfibio, nessuna penalità sott’acqua'],
      ],
    },
    Glifomante: {
      comp: null,
      cond: (L) => (L >= 10 ? [['contro glifi, simboli e sigilli', 5, 'tutti', 'cognitivo']] : []),
      scelte: [{ k: 'glifi', titolo: 'Conoscenze glifiche', n: (L) => Math.min(9, L), voci: [['Aggirare Simbolo', 'Sapienza Magica alla CD della trappola: ritarda glifi e simboli di 1d6 round', 8], ['Analizzare Pergamena', (L) => `legge le pergamene come azione gratuita; +${L} cognitivo a Utilizzare Congegni Magici per lanciarle`],
        ['Cerca Glifi', 'trova e disattiva le trappole scritte come un ladro, anche con Conoscenze (arcane) e Sapienza Magica'], ['Evocazione Thassiloniana', 'Evoca Mostri III, IV e IX chiamano anche progenie del peccato, lamia e figlio splendente', 6], ['Lancio Difensivo da Pergamena', '+4 a concentrazione per lanciare sulla difensiva da pergamena'],
        ['Padrone dei Giganti', '+2 alla CD dell’influenza mentale sui giganti', 8], ...['Estesa: durata raddoppiata', 'Focalizzata: +il doppio dell’INT alle prove di LI', 'Intuitiva: CD con la sua caratteristica e i suoi talenti', 'Potenziata: LI suo invece di quello della pergamena'].map((t) => { const [a, b] = t.split(': '); return [`Pergamena ${a}`, (L) => `${b}; ${Math.max(1, giu(L / 3))}/giorno, azione veloce`]; }),
        ['Pergamena Rapida', 'estrae le pergamene senza AdO, anche muovendosi'], ['Scrivano Veloce', 'due pergamene al giorno fino a 1.000 mo in tutto; simboli in 1 minuto'], ['Trappola Runica', '+4 alle CD per trovare, disattivare e dissolvere le sue trappole scritte', 6]] }],
      cap: [['Signore Glifico', 10, () => '+5 cognitivo contro glifi e simboli; una conoscenza che richiede un’azione veloce diventa gratuita']],
    },
    'Legionario Dorato': {
      comp: 'sgLMPST', talenti: [['Immobile', 2], ['Guardia del Corpo', 4], ['Frapporsi', 6], ['Aiutare Rapido', 8]],
      attivi: [
        { k: 'comando', nome: 'Comando Autoritario', liv: 1, eff: (L) => { const v = L >= 6 ? 2 : 1; return [...colpoDanni(v, 'competenza'), ['ts', v, 'competenza'], ['ca', v, 'competenza']]; }, nota: (L) => `azione ${L >= 8 ? 'veloce' : 'di movimento'}: ${Math.max(1, giu(L / 2)) > 1 ? `fino a ${giu(L / 2)} alleati` : 'un alleato'} entro 9 m, +${L >= 6 ? 2 : 1} a colpire, danni, TS e CA per 1 round a chi obbedisce e a lui` },
        { k: 'castigo', nome: 'Castigo per l’Alleato', liv: 3, eff: (L) => colpoDanni(L >= 7 ? 2 : 1, 'morale'), nota: (L) => `contro chi ha attaccato un alleato entro 18 m: +${L >= 7 ? 2 : 1} a colpire e danni per ${L} round, fino a ${giu(L / 3)} avversari` },
        { k: 'difesa', nome: 'Difesa Unita', liv: 2, eff: (L) => [['ca', -da(L, 2, 4, 3)]], nota: (L) => `azione veloce: un alleato adiacente ha +${2 * da(L, 2, 4, 3)} schivare, lui −${da(L, 2, 4, 3)} alla CA per 1 round` }],
      scelte: [{ k: 'pericoli', titolo: 'Sfidare il Pericolo (+2 ciascuna, anche ripetuta)', n: (L) => da(L, 1, 4, 3), piu: true, voci: ['charme e compulsione', 'maledizioni', 'malattie', 'paura', 'veleni', 'trappole', 'poteri innati di un tipo di creatura'].map((v) => [v, '']) }],
      cond: (L, x) => [...new Set(x.lista('pericoli'))].map((v) => [`contro ${v}`, 2 * x.quante('pericoli', v), 'tutti']),
      cap: [
        ['Talenti del Legionario', 2, (L) => ['Immobile', 'Guardia del Corpo', 'Frapporsi', 'Aiutare Rapido'].slice(0, da(L, 2, 2, 4)).join(', ') + ', senza prerequisiti (se ne ha già uno, un altro talento di combattimento)'], ['Intercettare', 2, (L) => `<b>+${giu(L / 2)}</b> alla manovra di Immobile e alla DMC contro chi gli passa accanto con Acrobazia`],
        ['Aiuto Migliorato', 4, (L) => `Aiutare un Altro in combattimento dà +${L >= 9 ? 4 : 3}`], ['Tenere il Fronte', 5, () => 'anche il passo di 1,5 m e la ritirata da adiacente provocano un attacco di opportunità'],
        ['Attacco Preventivo', 7, () => 'attacco di opportunità contro chi si muove in un quadretto minacciato, una volta al giorno per nemico'], ['Ricambiare', 9, () => 'una volta a round, attacco di opportunità contro chi colpisce un alleato adiacente'],
        ['Guardiano della Libertà', 10, () => 'azione immediata: ritira un suo tiro per colpire o TS, o fa ritirare un attacco contro di lui o un alleato adiacente', () => 1],
      ],
    },
    Portalanterna: {
      comp: null, somma: { nemici: (L) => (L >= 8 ? 2 : L >= 2 ? 1 : 0) },
      colpo: (a, L) => (L >= 5 && /^arco (corto|lungo)|spada corta|stocco|elfic/i.test(a.nome) ? 1 : 0),
      danni: (a, L) => (L >= 5 && /^arco (corto|lungo)|spada corta|stocco|elfic/i.test(a.nome) ? 1 : 0),
      cap: [
        ['Lanterna Arcana', 1, (L, x) => `a volontà Luci Danzanti, Luce e Scintilla · LI ${L}, CD <b>10 + livello ${x.segno(x.INT)}</b>, serve INT 10 + livello dell’incantesimo`],
        ['Luminescenza, Passare Senza Tracce, Protezione dal Male', 1, () => 'usi per ciascuno dei tre, contati insieme', (L) => [3 * da(L, 1, 2, 4), 'in tutto']],
        ['Ritarda Veleno, Scurovisione, Vedere Invisibilità', 3, () => 'i primi due solo su di sé', (L) => [3 * da(L, 3, 2, 3), 'in tutto']],
        ['Cerchio Magico Contro il Male, Dissolvi Magie, Fiamma Perenne', 5, () => 'il primo solo su di sé', (L) => [3 * da(L, 5, 2, 2), 'in tutto']], ['Ancora Dimensionale, Libertà di Movimento, Luce Diurna Intensificata', 7, () => 'la Libertà solo su di sé', () => [3, 'in tutto']],
        ['Potenza Luminosa', 1, (L) => `usa <b>${L}</b> nelle prove di LI per superare le difese, anche con gli incantesimi di altre classi`], ['Armamento Amaro', 2, () => 'le armi di metallo che impugna contano come ferro freddo'],
        ['Nemico Prescelto', 2, (L) => `${L >= 8 ? 'due' : 'uno'} tra aberrazione, animale, esterno (malvagio), folletto, umanoide (elfo) e vegetale: si sceglie nella sezione dei nemici prescelti`], ['Discernimento Superiore', 3, () => 'un talento tra Occhio di Falco, Accuratezza Elfica e Sensi Accurati, senza prerequisiti'],
        ['Andatura Senza Limiti', 4, () => 'azione veloce: niente lo rallenta né lo intralcia, nemmeno la magia', (L) => [L, 'round al giorno']], ['Familiarità nelle Armi Comprovata', 5, () => '<b>+1</b> a colpire e danni con archi, spade corte, stocchi e armi elfiche, già negli Attacchi'],
        ['Armamento Celestiale', 6, () => 'i suoi attacchi sono buoni contro la RD'], ['Svanire dalla Vista', 7, () => 'azione veloce: Furtività anche se osservato e senza riparo', (L) => L],
        ['Allineamento Aiudara', 9, () => 'si teletrasporta a un Portale Elfico che ha studiato, con 25 kg', () => 1], ['Passo tra gli Spazi', 9, () => 'azione veloce: Porta Dimensionale entro 15 m, solo per sé', () => 2], ['Portatore di Luminosità', 10, (L, x) => `Aura Sacra su di sé, LI ${L}, CD <b>${18 + x.INT}</b>`, () => 1],
      ],
    },
    'Predatore di Morte': {
      comp: null, talenti: [['Incanalare Punizione', 1]], incanalaMorte: true,
      cond: (L) => (L >= 6 ? [['contro incantesimi ed effetti dei non morti', 4, 'tutti', 'morale']] : []),
      attivi: [{ k: 'nonmorti', nome: 'Nemico Prescelto: Non Morti', liv: 2, eff: (L) => nemicoSchiavisti(L >= 6 ? 4 : 2, true), nota: (L) => `+${L >= 6 ? 4 : 2} a colpire, danni e abilità del nemico prescelto; si somma a quello del ranger` }],
      cap: [
        ['Incanalare Energia', 1, (L, x) => `<b>${giu((L + x.in('Chierico') + 1) / 2)}d6</b> solo contro i non morti, Volontà CD <b>${cd(L, x.CAR)}</b> dimezza (usi nella sezione Energia)`], ['Incanalare Punizione', 1, () => 'talento bonus'], ['Sguardo Tombale', 1, () => 'Visione della Morte costante'],
        ['Talenti Bonus', 2, (L) => `<b>${da(L, 2, 3, 3)}</b> (2°, 5°, 8°) legati all’incanalare e ai non morti`], ['Punizione Veloce', 3, () => 'usi in più di Incanalare Punizione, anche come azione immediata dopo il tiro per colpire', (L) => L],
        ['Infondere Sciabola', 4, () => 'azione veloce, 3 round con la sciabola dentata: energia incanalata +50%, non morti −2 ai TS', (L) => da(L, 4, 3, 3)], ['Convinzione Mortale', 6, () => 'ignora 1 livello negativo; +4 di morale contro gli effetti dei non morti', () => 1],
        ['Anatema su Non Morti', 8, () => 'la sciabola dentata è Anatema: contro i non morti +2 e +2d6'], ['Aura di Vita', 10, () => 'azione veloce, 3 m: 4d6 ai non morti a ogni loro turno, guarigione rapida 10 per lui', () => [10, 'round al giorno']],
      ],
    },
    'Saggio dei Cercatori': {
      comp: null,
      eff: (L) => abil(['Conoscenze (arcane)', 'Sapienza Magica', 'Utilizzare Congegni Magici'], Math.max(1, giu(L / 2))),
      cond: (L) => (L >= 5 ? [['contro trappole magiche scritte', L, 'tutti']] : []),
      cap: [
        ['Attivazione Provetta', 1, () => 'prende 10 a Utilizzare Congegni Magici, salvo alla cieca'], ['Studioso Esperto', 1, (L) => `<b>+${Math.max(1, giu(L / 2))}</b> a Conoscenze (arcane), Sapienza Magica e Utilizzare Congegni Magici, già nelle Abilità; prende sempre 10 alle prime due`],
        ['Magia Esoterica', 2, (L) => `<b>${L - 1}</b> incantesimi di qualsiasi lista aggiunti alla sua (di 1 livello più alti se la sua classe non li avrebbe)`], ['Scoprire Glifi', 2, () => 'Sapienza Magica per trovare le trappole magiche scritte'], ['Maestro delle Pergamene', 3, () => 'pergamene e simili con il suo LI'],
        ['Identificazione Rapida', 4, () => 'Identificare come azione veloce', (L) => giu(L / 2)], ['Maestro del Sigillo', 5, (L) => `<b>+${L}</b> contro le trappole magiche scritte; se riesce il TS non scattano`], ['Analizzare Dweomer', 6, () => 'anche a 1 round per volta', (L) => [L, 'round al giorno']],
        ['Maestro del Silenzio', 6, () => 'attiva gli oggetti in silenzio; un incantesimo fino al 6° come con Incantesimi Silenziosi', () => 3], ['Maestro Dissolutore', 7, () => 'converte gli incantesimi in Dissolvi Magie (o li conosce); dissolvendo guarisce PF pari al LI dell’effetto'],
        ['Maestro dei Simboli', 8, () => 'CD dei suoi simboli +2; raddoppia il bonus del Maestro del Sigillo contro un simbolo; l’1 naturale non è un fallimento', () => 1],
        ['Maestro degli Incantesimi', 9, (L, x) => `azione veloce: per il round non provoca AdO lanciando e la concentrazione continua ${pos(Math.max(x.INT, x.SAG, x.CAR))} round`, () => 3], ['Maestro degli Oggetti', 10, () => 'un oggetto magico senza cariche, sintonizzato in 1 ora, usa il suo LI'],
      ],
    },
    'Signifer dei Cavalieri Infernali': {
      comp: 'P',
      eff: () => abil(['Intuizione'], 2, 'competenza'),
      cond: () => [['contro effetti visivi (con la maschera)', 2, 'tutti', 'competenza']],
      armatura: (L) => ({ penalita: L >= 8 ? 2 : L >= 3 ? 1 : 0, fallimento: L >= 8 ? 10 : L >= 3 ? 5 : 0 }),
      scelte: [{ k: 'ordine', titolo: 'Ordine', n: () => 1, voci: [['Artiglio Divino', 'morning star'], ['Catena', 'mazzafrusto leggero'], ['Chiodo', 'lancia da cavaliere o alabarda'], ['Flagello', 'mazza pesante o frusta'], ['Pira', 'falcione'], ['Portale', 'pugnale'], ['Ruota', 'spada lunga o frusta']] },
        { k: 'sguardi', titolo: 'Sguardo Diligente', n: (L) => da(L, 4, 3, 2), voci: [['Delucidazione', 'incantesimi attivi sul bersaglio, effetti e LI'], ['Scrutinio', 'se ha capacità magiche o incantesimi, arcani o divini, e quanto forti'], ['Moralità', 'allineamento e forza dell’aura'], ['Veridicità', 'come Visione del Vero', 7], ['Vigilanza', 'attraverso 1,5 m di pietra o legno']] }],
      cap: [
        ['Aura di Legge', 1, (L, x) => `di ${x.lc}° livello`], ['Catechesi', 1, (L) => `con Prete Combattente i suoi <b>${L}</b> livelli contano per poteri di dominio, inquisizioni e misteri, e ha Incanalare Allineamento (Caos)`], ['Maschera del Signifer', 1, () => '+2 di competenza a Intuizione (già nelle Abilità) e contro gli effetti visivi; può diventare l’oggetto legato'],
        ['Perizia Arcana nelle Armature', 2, (L) => `Maestria Arcana nelle Armature, se ha Addestramento Arcano nelle Armature${L >= 5 ? '; con un’azione immediata' : ''}`], ['Addestramento nelle Armature', 3, (L) => `penalità −${L >= 8 ? 2 : 1} e fallimento arcano −${L >= 8 ? 10 : 5}%, già nella scheda${L >= 8 ? '; 1,5 m di velocità recuperati' : ''}`],
        ['Sguardo Diligente', 4, (L, x) => `azione veloce entro 9 m, con la maschera, LI ${x.lc}; round per ciascuno sguardo, contati insieme`, (L) => [giu(L / 2) * da(L, 4, 3, 2), 'round in tutto']], ['Rivela Bugie', 6, (L, x) => `LI ${x.lc}`, (L, x) => pos(3 + x.CAR)],
        ['Resistenza Infernale', 9, () => 'RD 5/caotico, immune ai veleni'], ['Messaggero Diabolico', 10, () => 'con la maschera: telepatia 30 m, vede in ogni oscurità, immune ad accecato e abbagliato, +2 alle prove di CAR con i legali (+4 se esterni)'],
      ],
    },
    'Signore della Spada Aldori': {
      comp: null, talenti: [['Estrazione Rapida', 1]],
      danni: (a, L, x) => (/aldori/i.test(a.nome) && !x.scudo ? pos(x.DES - x.bonusFor(a)) : 0),
      attivi: [{ k: 'parata', nome: 'Parata Difensiva', liv: 3, eff: (L) => [['ca', L >= 7 ? 2 : 1]], nota: (L) => `attacco completo con la spada da duello: +${L >= 7 ? 2 : 1} alla CA` },
        { k: 'tatCa', nome: 'Tattiche Adattive: CA', liv: 4, eff: () => [['ca', 2, 'circostanza']], nota: () => 'azione veloce, Intuizione CD 10 + BAB dell’avversario: +2 alla CA contro di lui' },
        { k: 'tatColpo', nome: 'Tattiche Adattive: colpire', liv: 4, eff: () => [['colpire', 2, 'circostanza']], nota: () => 'oppure +2 a colpirlo' }],
      cap: [
        ['Colpo Lesto', 1, () => 'con la spada da duello Aldori DES ai danni al posto della FOR, senza scudo né altra arma (già negli Attacchi con «Aldori» nel nome)'], ['Estrazione Rapida', 1, () => 'talento bonus; se lo ha già, Maestria nel Duello Aldori'],
        ['Sfoggiare Prodezza nelle Armi', 2, (L, x) => `<b>+${giu(L / 2) + x.aldori()}</b> a Intimidire con Maestria Intimorente (compreso +1 per ogni talento dell’arma); +${giu(L / 2)} a parata e fermezza nei duelli`], ['Tattiche Adattive', 4, (L) => `penalità a colpire per la difensiva e Maestria in Combattimento ridotta di ${L >= 8 ? 2 : 1}`],
        ['Infrangere Sicurezza', 5, (L) => `Intimidire come azione veloce dopo un critico o una manovra riuscita: sopprime i bonus morali${L >= 10 ? ', di competenza e cognitivi' : ''} per ${L} round`],
        ['Fendente Salvifico', 6, (L) => `azione immediata: ${L >= 9 ? 50 : 25}% di ridurre un critico a colpo normale${L >= 9 ? ' (25% a distanza)' : ''}`], ['Duellante Abile', 7, () => 'con una mano libera tiene la DES in Acrobazia e Scalare; da prono non provoca AdO da chi ha colpito nel turno'],
      ],
    },
    'Studente della Guerra': {
      comp: '',
      scelte: [{ k: 'abilita', titolo: 'Abilità di classe in più', n: (L) => da(L, 1, 2, 5), abil: true, voci: [] }],
      calc: (L) => ({ b: L >= 7 ? 3 : L >= 4 ? 2 : 1 }),
      caInt: (L) => L >= 2,
      attivi: [
        { k: 'marziale', nome: 'Posizione Marziale', liv: 1, gruppo: 'pos', eff: (L, x) => colpoDanni(x.b, 'cognitivo'), nota: (L, x) => `+${x.b} a colpire e danni contro il nemico studiato${L >= 4 ? ', con Critico Focalizzato' : ''}` },
        { k: 'difensiva', nome: 'Posizione Difensiva', liv: 1, gruppo: 'pos', eff: (L, x) => [['ca', x.b, 'cognitivo'], ['ts', x.b, 'cognitivo']], nota: (L, x) => `+${x.b} a CA e TS contro di lui${L >= 6 ? ', con Mobilità' : ''}` },
        { k: 'tattica', nome: 'Posizione Tattica', liv: 1, gruppo: 'pos', eff: (L, x) => [['bmc', x.b, 'cognitivo'], ['dmc', x.b, 'cognitivo']], nota: (L, x) => `+${x.b} a BMC e DMC per disarmare, lottare, oltrepassare, sbilanciare, spingere${L >= 8 ? ', senza AdO da lui' : ''}` }],
      cap: [
        ['Conosci il Tuo Nemico', 1, (L) => `azione ${L >= 7 ? 'veloce' : 'di movimento'}, Conoscenze CD 10 + DV: una posizione per ${L} minuti, contro quel nemico`], ['Mente su Metallo', 2, () => 'con armatura o scudo usa l’INT al posto della DES per la CA, quando conviene, entro la DES massima (già nella CA)'],
        ['Talenti di Combattimento', 2, (L) => `<b>${da(L, 2, 3, 3)}</b> talenti bonus (2°, 5°, 8°)`], ['Anticipare', 3, () => 'azione immediata: se riesce il TS ignora ogni danno ed effetto', (L) => da(L, 3, 3, 3)],
        ['Colpo Efficace', 6, () => 'contro il nemico studiato ignora 3 punti di RD (non quella «/—»)'], ['Nemesi', 9, () => 'azione veloce: l’arma è Anatema contro il nemico studiato per 1 minuto', () => 1],
        ['Colpo Mortifero', 10, () => 'se supera di 10 la prova di Conoscenze ignora RD naturale e immunità a critici e furtivi'],
      ],
    },
    'Studente della Perfezione': {
      comp: '',
      eff: (L, x) => [...(x.leggera ? [['ca', da(L, 1, 4, 3), 'schivare']] : []), [{ Forza: 'FOR', Destrezza: 'DES', Costituzione: 'COS', Intelligenza: 'INT', Saggezza: 'SAG', Carisma: 'CAR' }[x.val('perfezione')] || 'FOR', L >= 10 && x.val('perfezione') ? 2 : 0]],
      senzarmi: (L) => L,
      scelte: [{ k: 'casa', titolo: 'Monastero', n: () => 1, voci: [['Fiamma Costante', ''], ['Vento Liberato', ''], ['Ferro Inalterabile', '']] },
        { k: 'ki', titolo: 'Poteri ki', n: (L) => giu(L / 2), voci: [['Furia Elementale', 'qualsiasi'], ['Esplosione Elementale', 'qualsiasi', 10], ['Lama del Genio', 'qualsiasi: 1 ki, falchion, kukri e scimitarra con colpo ki e danni senz’armi per 1 round'],
          ['Difesa Furiosa', 'Fiamma Costante'], ['Uragano Ki', 'Fiamma Costante', 4], ['Velocità Improvvisa', 'Fiamma Costante'], ['Fuoco Interiore', (L) => `Fiamma Costante: in Furia Elementale chi lo afferra subisce 1d6 da fuoco, +1d6 a round fino a ${L}d6`], ['Maestro degli Enigmi', (L, x) => `Fiamma Costante: Raggirare di classe; 1 ki, Suggestione, CD ${cd(L, x.SAG)}`], ['Punire l’Errore', 'Fiamma Costante: 1 ki, un attacco in più dopo un attacco di opportunità'],
          ['Salto in Alto', 'Vento Liberato'], ['Incremento Ki', 'Vento Liberato'], ['Salto del Vento', 'Vento Liberato'], ['Aria Immobile', (L, x) => `Vento Liberato: 1 ki, Calmare Emozioni, CD ${cd(L, x.SAG)}; 3 ki su di sé, azione immediata`], ['Missile Ki', 'Vento Liberato: 1 ki, arma da lancio con colpo ki e danni senz’armi per 1 round'], ['Uno nella Mente e nel Corpo', (L, x) => `Vento Liberato: 1 ki, ${x.segno(x.SAG)} a una prova basata su FOR o DES`],
          ['Corpo Adamantino', 'Ferro Inalterabile'], ['Mente Adamantina', 'Ferro Inalterabile', 6], ['Anima Adamantina', 'Ferro Inalterabile', 6], ['Colpo della Catena di Ferro', 'Ferro Inalterabile: 1 ki, dopo una manovra mantiene la lotta con il doppio della FOR ai danni'], ['Strangolamento della Catena di Ferro', (L, x) => `Ferro Inalterabile: Riflessi CD ${cd(L, x.FOR)} o non parla per 1 round; richiede il Colpo della Catena`], ['Trasmutare il Metallo', (L) => `Ferro Inalterabile: 1 ki, un’arma di metallo ha il colpo ki per ${L} minuti`]] },
        { k: 'perfezione', titolo: 'Perfezione: +2 a', n: (L) => (L >= 10 ? 1 : 0), voci: ['Forza', 'Destrezza', 'Costituzione', 'Intelligenza', 'Saggezza', 'Carisma'].map((c) => [c, '']) }],
      abil: (L, x) => (x.ha('ki', 'Maestro degli Enigmi') ? ['Raggirare'] : []),
      cap: [
        ['Bonus alla CA', 1, (L, x) => (x.leggera ? `<b>+${da(L, 1, 4, 3)}</b> schivare a CA e DMC, già nella scheda` : '<span class="oltre">perso con armatura media o pesante</span>')],
        ['Riserva Ki', 1, (L, x) => `i suoi livelli si sommano a quelli della classe che dà il ki${x.in('Monaco') + x.in('Ninja') ? `: riserva di <b>${pos(giu((L + x.in('Monaco') + x.in('Ninja')) / 2) + (x.in('Monaco') ? x.SAG : x.CAR))}</b>` : `; con Stile Perfetto aggiunge la SAG (${x.segno(x.SAG)})`}. Colpo ki come un monaco di ${L + x.in('Monaco')}°`],
        ['Artista Marziale', 1, (L, x) => `raffica, movimento veloce, pugno stordente e colpo senz’armi come un monaco di <b>${L + x.in('Monaco')}°</b> livello: colpo senz’armi <b>${x.senzarmi()}</b> (già negli Attacchi)`],
        ['Talenti Bonus', 3, (L) => `${L >= 7 ? 'due talenti' : 'un talento'} del monastero, senza prerequisiti: ${L >= 7 ? 'Finta e Pugno della Fiamma, Colpo e Impeto del Vento, o Forza e Pelle di Ferro' : 'Finta della Fiamma Costante, Colpo del Vento Liberato o Forza del Ferro Inalterabile'}`],
      ],
    },
    Trovatore: {
      comp: null, somma: { conoscenze: (L) => L, esibizione: (L) => (L >= 3 ? L : 0), coraggio: (L) => (L >= 3 ? L : 0) },
      eff: (L) => abil(['Linguistica', 'Professione (scrivano)'], L),
      attivi: [{ k: 'ispira', nome: 'Ispirare Coraggio', liv: 3, se: (x) => !x.in('Bardo'), eff: (L) => colpoDanni(coraggio(L - 2), 'competenza'), nota: (L) => `+${coraggio(L - 2)} a colpire e danni` }],
      cap: [
        ['Collezionare', 1, () => 'azione di round completo: tira fuori dallo zaino un oggetto non precisato (non magico, salvo pozioni e pergamene, fino a 5 kg); +4 alla FOR per il carico leggero con 1 ora di sistemazione, +4 a Rapidità di Mano per nascondersi oggetti', (L) => [100 * L, 'mo di scorta', 10, 'w']],
        ['Conoscenze Bardiche', 1, (L, x) => `<b>+${Math.max(1, giu((L + x.in('Bardo')) / 2))}</b> a tutte le Conoscenze, già nelle Abilità, anche senza gradi`], ['Scrivano Esperto', 1, (L) => `<b>+${L}</b> a Linguistica e Professione (scrivano), già nelle Abilità, e a Utilizzare Congegni Magici con oggetti scritti; prende sempre 10 alle prime due`],
        ['Scoprivia', 2, (L) => `+5 a Sopravvivenza per non perdersi e contro Labirinto; viaggia sempre come su strada, con ${L} compagni se supera CD 15`], ['Vivere per Raccontare', 2, () => 'nuovo TS contro una condizione che continua, il round dopo averlo fallito', (L) => giu(L / 2)], ['Aiuto Migliorato', 3, () => 'Aiutare un Altro dà +4'],
        ['Esibizione Bardica', 3, (L, x) => (x.in('Bardo') ? `come un bardo di <b>${L + x.in('Bardo')}°</b> livello: round e bonus nella sezione Bardo` : `come un bardo di <b>${L - 2}°</b> livello, Ispirare Coraggio +${coraggio(L - 2)}`), (L, x) => (x.in('Bardo') ? 0 : [pos(4 + x.CAR + 2 * (L - 3)), 'round al giorno'])],
        ['Racconto Epico', 4, (L) => `scrive un’esibizione (1 ora, il doppio dei round): vale ${L} giorni${L >= 8 ? '; letta ad alta voce vale per tutti (Superiore)' : ', solo per chi la legge'}`], ['Saga Sussurrata', 5, (L) => `esibizione: Devastazione come uno stregone di ${L}° livello, o Estasiare che sposta di un grado l’opinione su qualcuno per ${L} giorni`],
        ['Ispirare Azione', 6, (L) => `esibizione: un alleato fa subito un’azione di movimento${L >= 9 ? ' o standard' : ''}`], ['Invocazione Leggendaria', 7, () => '2d4 barbari umani di 4° livello, come un Corno del Valhalla di bronzo', () => [1, 'a settimana', 1, 'w']],
        ['Ode agli Eterni Eroi', 10, (L, x) => `1d4+1 barbari spettrali di 5° livello; nemici Volontà CD <b>${15 + x.CAR}</b> o scossi`, () => [1, 'a settimana', 1, 'w']],
      ],
    },
  };
})();
