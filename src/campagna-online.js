'use strict';
// Campagna online: un ID fisso per campagna (CMP-XXXX-XXXX-XXXX). Usa la stessa stanza della sessione dal vivo (src/dal-vivo.js),
// ma non si chiude a fine serata: chi apre l'app dopo trova le modifiche dell'altro. Qui le parti senza rete e senza pagina:
//  - ID e indirizzi;
//  - differenze tra due versioni di una scheda (gli elenchi con id si confrontano voce per voce, così due aggiunte non si cancellano);
//  - versione «snella» di una scheda, da tenere come punto di partenza per le differenze (i testi lunghi, come le immagini, diventano un'impronta).
// Stanze: sessioni/<ID> (come la sessione dal vivo) e sessioni/<ID>-SCHEDE = { master, aperta, elenco/<pg>, schede/<pg> }, da cui
// un giocatore prende la sua scheda.
(function () {
  const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // senza I, L, O, U (si confondono)
  function idNuovo() {
    const b = globalThis.crypto.getRandomValues(new Uint8Array(12));
    return `CMP-${[...b].map((x) => ALFABETO[x % 32]).join('').match(/.{4}/g).join('-')}`;
  }
  // Scritto a mano o incollato (anche il link intero); '' se non è un ID
  function normId(s) {
    const m = /CMP[^0-9A-Z]*((?:[0-9A-Z][^0-9A-Z]*){12})$/.exec(String(s || '').toUpperCase().trim());
    if (!m) return '';
    const c = m[1].replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    return [...c].every((x) => ALFABETO.includes(x)) ? `CMP-${c.match(/.{4}/g).join('-')}` : '';
  }
  const eId = (s) => !!s && normId(s) === s;
  const stanzaSchede = (id) => `${id}-SCHEDE`;
  const link = (sito, id) => `${String(sito || '').replace(/\/+$/, '')}/#/entra/${id}`;

  const oggetto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const uguali = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const conId = (l) => l.every((x) => oggetto(x) && x.id !== undefined && x.id !== '') && new Set(l.map((x) => String(x.id))).size === l.length;
  // Impronta breve di un testo (non è una protezione: serve solo a capire se è cambiato)
  function impronta(s) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const LUNGO = 2000;
  function snella(x) {
    if (typeof x === 'string') return x.length > LUNGO ? `~${x.length}:${impronta(x)}` : x;
    if (Array.isArray(x)) return x.map(snella);
    return oggetto(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => [k, snella(v)])) : x;
  }

  // Da «base» (snella) a «ora» (intera): elenco di [percorso, valore] o [percorso, 0, true] per togliere.
  // Nel percorso «@id:x» è la voce x di un elenco, «@ordine» l'ordine delle sue voci.
  const differenze = (base, ora) => confronta(base, snella(ora), ora, [], []);
  function confronta(a, b, vero, p, out) {
    if (uguali(a, b)) return out;
    if (oggetto(a) && oggetto(b)) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (b[k] === undefined) out.push([[...p, k], 0, true]);
        else if (a[k] === undefined) out.push([[...p, k], vero[k]]);
        else confronta(a[k], b[k], vero[k], [...p, k], out);
      }
      return out;
    }
    if (Array.isArray(a) && Array.isArray(b) && (a.length || b.length) && conId(a) && conId(b)) {
      const prima = new Map(a.map((x) => [String(x.id), x])), dopo = new Set(b.map((x) => String(x.id)));
      for (const k of prima.keys()) if (!dopo.has(k)) out.push([[...p, `@id:${k}`], 0, true]);
      b.forEach((x, i) => {
        const k = String(x.id);
        if (prima.has(k)) confronta(prima.get(k), x, vero[i], [...p, `@id:${k}`], out); else out.push([[...p, `@id:${k}`], vero[i]]);
      });
      const comuni = [...prima.keys()].filter((k) => dopo.has(k)), nuove = b.map((x) => String(x.id));
      if (!uguali([...comuni, ...nuove.filter((k) => !prima.has(k))], nuove)) out.push([[...p, '@ordine'], nuove]);
      return out;
    }
    out.push([p, vero]);
    return out;
  }
  const VIETATE = new Set(['__proto__', 'constructor', 'prototype']);
  function applica(o, ops) {
    for (const [percorso, v, togli] of ops || []) {
      if (!Array.isArray(percorso) || !percorso.length || percorso.some((k) => VIETATE.has(k))) continue;
      let x = o;
      for (const k of percorso.slice(0, -1)) {
        if (String(k).startsWith('@id:')) x = Array.isArray(x) ? x.find((y) => String(y?.id) === k.slice(4)) : undefined;
        else { if (!x[k] || typeof x[k] !== 'object') x[k] = {}; x = x[k]; }
        if (!x || typeof x !== 'object') { x = null; break; } // voce tolta nel frattempo dall'altro
      }
      if (!x) continue;
      const k = percorso[percorso.length - 1];
      const val = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
      if (k === '@ordine') {
        if (Array.isArray(x) && Array.isArray(v)) { const posto = new Map(v.map((id, i) => [String(id), i])); x.sort((a, b) => (posto.get(String(a?.id)) ?? 1e9) - (posto.get(String(b?.id)) ?? 1e9)); }
      } else if (String(k).startsWith('@id:')) {
        if (!Array.isArray(x)) continue;
        const i = x.findIndex((y) => String(y?.id) === k.slice(4));
        if (togli) { if (i >= 0) x.splice(i, 1); } else if (i >= 0) x[i] = val; else x.push(val);
      } else if (togli) delete x[k];
      else x[k] = val;
    }
    return o;
  }

  // Correzioni del master che la scheda arrivata non contiene ancora: quelle nel database dopo l'ultima ricevuta dal giocatore (ack),
  // poi quelle in coda (non partite, o partite e non ancora tornate dal database)
  function daRimettere(comandi, ack, coda) {
    const db = Object.entries(comandi || {}).filter(([k]) => k > ack).sort(([a], [b]) => (a < b ? -1 : 1));
    const resto = (coda || []).filter((x) => !x.key || (x.key > ack && !comandi?.[x.key]));
    return { resto, ops: [...db.map(([, x]) => { try { return JSON.parse(x.ops || '[]'); } catch { return []; } }), ...resto.map((x) => x.ops)].flat() };
  }
  // Più dispositivi con lo stesso personaggio: vale solo la scheda mandata per ultima. Restituisce gli uid da considerare
  function ultimi(pg) {
    const per = new Map();
    for (const [u, g] of Object.entries(pg || {})) {
      const k = g?.idPg || u;
      if (!per.has(k) || Number(g?.aggiornato || 0) > Number(pg[per.get(k)]?.aggiornato || 0)) per.set(k, u);
    }
    return new Set(per.values());
  }

  // Una correzione vale solo per la sua scheda (quelle mandate dalle versioni di prima non lo dicono: valgono per quella collegata)
  const perScheda = (comando, idPg) => !comando?.pg || comando.pg === idPg;
  // Cancella una stanza del master. Una già cancellata va bene; true se resta lì perché è di un'altra identità
  async function togliStanza(DV, stanza) {
    try { await DV.cancella(`sessioni/${stanza}`); return false; } catch (e) {
      if (e.stato !== 401 && e.stato !== 403) throw e;
      let master;
      try { master = await DV.leggi(`sessioni/${stanza}/master`); } catch (e2) { if (e2.stato === 401 || e2.stato === 403) return false; throw e2; }
      if (master === await DV.mioUid()) throw e;
      return true;
    }
  }

  // ---------- Lato giocatore: letture dal database ----------
  // La scheda dello stesso personaggio mandata da un altro dispositivo dopo «da» (o null)
  async function altroDispositivo(DV, id, io, idPg, da, noti = {}) {
    const uids = Object.keys((await DV.leggi(`sessioni/${id}/pg`, 'shallow=true')) || {}).filter((u) => u !== io);
    let trovato = null;
    for (const u of uids) {
      if (noti[u] === undefined) noti[u] = (await DV.leggi(`sessioni/${id}/pg/${u}/idPg`)) || '';
      if (noti[u] !== idPg) continue;
      const t = Number(await DV.leggi(`sessioni/${id}/pg/${u}/aggiornato`)) || 0;
      if (t > (trovato?.aggiornato || da || 0)) trovato = { uid: u, aggiornato: t };
    }
    return trovato;
  }
  // La versione più nuova di un personaggio: quella pubblicata dal master o quella mandata dopo da un dispositivo del giocatore
  async function scarica(DV, id, idPg, io) {
    const m = await DV.leggi(`sessioni/${stanzaSchede(id)}/schede/${idPg}`);
    const altro = await altroDispositivo(DV, id, '', idPg, Number(m?.t) || 0);
    if (altro) {
      const g = await DV.leggi(`sessioni/${id}/pg/${altro.uid}`);
      const personaggio = JSON.parse(g.pers);
      const sue = Object.fromEntries(Object.entries((await DV.leggi(`sessioni/${id}/perGiocatore/${altro.uid}/comandi`)) || {}).filter(([, x]) => perScheda(x, idPg)));
      const { ops } = daRimettere(sue, String(g.ultimoComando || ''), []);
      return { personaggio: applica(personaggio, ops), regolamento: g.regolamento || {}, aggiornato: altro.aggiornato, mia: altro.uid === io };
    }
    if (!m?.testo) throw new Error('la scheda non c\'è più nella campagna');
    return { ...JSON.parse(m.testo), aggiornato: Number(m.t) || 0 };
  }

  window.CampagnaOnline = { idNuovo, normId, eId, stanzaSchede, link, impronta, snella, differenze, applica, daRimettere, perScheda, togliStanza, ultimi, altroDispositivo, scarica };
})();
