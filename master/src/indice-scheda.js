'use strict';
// Indice laterale della scheda: le parti raccolte in pochi gruppi, invece di un elenco unico di venti e più voci.
window.IndiceScheda = (() => {
  const GRUPPI = [['personaggio', 'Personaggio'], ['combattimento', 'Combattimento'], ['abilita', 'Abilità e talenti'], ['magia', 'Magia'], ['classe', 'Classe'], ['equip', 'Equipaggiamento'], ['altro', 'Note e immagini']];
  // Vampiri ha le sue linguette
  const GRUPPI_VSB = [['personaggio', 'Personaggio'], ['tratti', 'Tratti'], ['discipline', 'Discipline'], ['gioco', 'In gioco'], ['altro', 'Note e immagini']];
  // Parti senza categoria scritta nella scheda (D&D, Starfinder, regolamenti semplici)
  const PARTI = { dati: 'personaggio', razza: 'personaggio', classi: 'personaggio', progressione: 'personaggio', caratteristiche: 'combattimento', salute: 'combattimento', difese: 'combattimento', attacchi: 'combattimento', bonus: 'combattimento', forma: 'combattimento',
    abilita: 'abilita', capacita: 'abilita', incantesimi: 'magia', risorse: 'classe', equip: 'equip', immagini: 'altro', note: 'altro', documenti: 'altro' };
  const chiaveGruppo = (k, cat) => cat || PARTI[String(k).replace(/^sez:/, '')] || 'classe';
  // voci [{ k, t, cat }] nell'ordine della scheda -> [{ g, nome, voci }]; dentro ogni gruppo l'ordine non cambia
  function raggruppa(voci) {
    const nomi = voci.some((v) => v.cat === 'discipline') ? GRUPPI_VSB : GRUPPI;
    const note = nomi.map(([g]) => g);
    const dove = (v) => { const g = chiaveGruppo(v.k, v.cat); return note.includes(g) ? g : note[0]; };
    return nomi.map(([g, nome]) => ({ g, nome, voci: voci.filter((v) => dove(v) === g) })).filter((x) => x.voci.length);
  }
  return { raggruppa, chiaveGruppo };
})();
