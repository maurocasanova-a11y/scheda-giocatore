// Comandi dello Stream Deck nella finestra principale (arrivano dal server locale di stream-deck.js, nel processo main).
// Ogni comando diventa un'azione già esistente dell'app (le stesse dei pulsanti), sulla campagna «del momento»:
// quella aperta a schermo, altrimenti quella con uno scontro in corso.
(function () {
  const SEZIONI_CAMPAGNA = ['diario', 'prima', 'personaggi', 'lore', 'combattimento', 'scena', 'astronavi', 'dettagli'];
  const SEZIONI_GENERALI = ['campagne', 'dadi', 'regolamenti', 'impostazioni'];

  // ctx: { campagne(), campagna(id), sessione(id), personaggio(id), nave(id), hash(), vai(hash), azioni, eseguiTiro(espr, etichetta), toast(html) }
  function crea(ctx) {
    function campagnaDelMomento() {
      const p = String(ctx.hash() || '').replace(/^#/, '').split('?')[0].split('/').filter(Boolean);
      const id = p[0] === 'campagna' || p[0] === 'schermo' ? p[1]
        : p[0] === 'sessione' ? ctx.sessione(p[1])?.campagnaId
          : p[0] === 'personaggio' ? ctx.personaggio(p[1])?.campagnaId
            : p[0] === 'astronave' ? ctx.nave(p[1])?.campagnaId : null;
      const aperta = id && ctx.campagna(id);
      if (aperta) return aperta;
      const tutte = ctx.campagne() || [];
      return tutte.find((c) => c.incontro?.fase) || tutte.find((c) => c.incontro?.combattenti?.length) || null;
    }

    // Elemento finto per le azioni dei pulsanti: leggono solo dataset (e closest, che qui non trova nulla)
    const el = (dataset) => ({ dataset, closest: () => null });

    function esegui(cmd) {
      const a = cmd?.azione;
      if (a === 'dado') {
        const t = ctx.eseguiTiro(cmd.espr, 'Stream Deck');
        return t ? { ok: true, testo: `${cmd.espr} = ${t.totale}` } : { ok: false, testo: `Tiro non valido: ${cmd.espr}` };
      }
      if (a === 'vai') {
        if (SEZIONI_GENERALI.includes(cmd.sezione)) { ctx.vai(`#/${cmd.sezione}`); return { ok: true, testo: cmd.sezione }; }
        if (!SEZIONI_CAMPAGNA.includes(cmd.sezione)) return { ok: false, testo: 'Sezione sconosciuta' };
        const c = campagnaDelMomento() || (ctx.campagne() || [])[0];
        if (!c) { ctx.vai('#/campagne'); return { ok: false, testo: 'Nessuna campagna' }; }
        ctx.vai(`#/campagna/${c.id}/${cmd.sezione}`);
        return { ok: true, testo: `${c.nome}: ${cmd.sezione}` };
      }

      // Da qui in poi: tracker di combattimento e schermo dei giocatori
      const c = campagnaDelMomento();
      if (!c) { ctx.toast('🎛 Stream Deck: apri prima la campagna (o il suo combattimento)'); return { ok: false, testo: 'Nessuna campagna aperta' }; }
      const camp = c.id;
      const inc = c.incontro || { combattenti: [] };
      const az = (nome, extra = {}) => { ctx.azioni[nome](el({ camp, ...extra })); };
      switch (a) {
        case 'turno': {
          az('inc-turno');
          const att = (c.incontro?.combattenti || []).find((x) => x.id === c.incontro?.attivo);
          return { ok: true, testo: c.incontro?.fase ? `Round ${c.incontro.round || '—'}${att ? ` · ${ctx.nomeCombattente ? ctx.nomeCombattente(att) : ''}` : ''}` : '' };
        }
        case 'ritarda':
          if (!inc.fase || !inc.attivo) return { ok: false, testo: 'Nessuno scontro in corso' };
          az('inc-ritarda', { cb: inc.attivo });
          return { ok: true };
        case 'annulla':
          az('inc-annulla');
          return { ok: true, testo: 'Annullata l\'ultima azione' };
        case 'iniziativa':
          if (!inc.combattenti.length) return { ok: false, testo: 'Tracker vuoto' };
          az('inc-iniziativa');
          return { ok: true };
        case 'danno':
        case 'cura': {
          if (!inc.fase || !inc.attivo) { ctx.toast('🎛 Stream Deck: danno e cura vanno a chi è di turno, ma lo scontro non è iniziato', 'errore'); return { ok: false, testo: 'Nessuno di turno' }; }
          az('inc-pf', { cb: inc.attivo, segno: a === 'danno' ? '-1' : '1', quanti: String(cmd.quanti) });
          return { ok: true, testo: `${a === 'danno' ? '−' : '+'}${cmd.quanti} PF` };
        }
        case 'schermo': az('inc-schermo'); return { ok: true, testo: 'Schermo dei giocatori aperto' };
        case 'salute': az('inc-vita-schermo'); return { ok: true, testo: c.incontro?.vitaNascosta ? 'Salute nascosta' : 'Salute visibile' };
        case 'tiri-schermo': az('inc-tiri-pubblici'); return { ok: true, testo: c.incontro?.tiriPubblici ? 'Tiri sullo schermo' : 'Tiri nascosti' };
        case 'via-messaggio': az('inc-messaggio-x'); return { ok: true };
        case 'via-scena': az('inc-scena-x'); return { ok: true };
        case 'via-sfondo': az('inc-sfondo-x'); return { ok: true };
        default: return { ok: false, testo: `Comando sconosciuto: ${a}` };
      }
    }
    return { esegui, campagnaDelMomento };
  }

  const StreamDeck = { crea, SEZIONI_CAMPAGNA, SEZIONI_GENERALI };
  if (typeof window !== 'undefined') window.StreamDeck = StreamDeck;
  if (typeof module !== 'undefined') module.exports = StreamDeck;
})();
