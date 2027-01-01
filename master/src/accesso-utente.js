'use strict';
// Accesso con nome utente e password per l'app del master aperta dal browser: i dati di ogni master stanno nel database
// Firebase del progetto (utenti/<uid>/dati), compressi, e da qualsiasi computer o tablet si ritrovano entrando con lo stesso account.
// - accesso: Firebase Authentication con email e password (le password le custodisce Google, qui non vengono mai salvate);
//   il «nome utente» diventa un indirizzo finto <nome>@utenti.cronache-del-master.firebaseapp.com, o si usa un'email vera;
// - chi legge e scrive lo decidono le regole del database (firebase-regole.json: ognuno solo il suo «utenti/<uid>»);
// - questo dispositivo tiene una copia (IndexedDB) per lavorare anche senza rete: le modifiche partono dopo qualche secondo,
//   e quelle rimaste in sospeso (rete assente, pagina chiusa) partono alla prossima apertura;
// - se un altro dispositivo ha scritto nel frattempo, la sua versione non si perde: va in utenti/<uid>/copie/<quando>.
(function () {
  const CFG = window.DAL_VIVO_CONFIG || {};
  const CHIAVE = 'accesso-utente'; // { uid, email, idToken, refreshToken, scade }
  const PROPRIETARIO = 'accesso-utente-locale'; // di chi sono i dati di questo dispositivo ('' = di nessun account)
  const SOSPESO = 'accesso-utente-sospeso'; // '1' = modifiche non ancora online
  const VISTO = 'accesso-utente-visto'; // «aggiornato» dell'ultima versione online letta o scritta da qui
  const DOMINIO = 'utenti.cronache-del-master.firebaseapp.com';
  const PEZZO = 1000000;
  const ATTESA = 4000, ATTESA_LUNGA = 10000, AL_MASSIMO = 45000; // con tanti dati (immagini) si aspetta di più: a ogni invio partono tutti
  const URL_ID = CFG.authURL || 'https://identitytoolkit.googleapis.com/v1/accounts';
  const URL_RINNOVO = CFG.authURL ? `${CFG.authURL}/token` : 'https://securetoken.googleapis.com/v1/token';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* niente */ } },
  };
  const configurato = () => !!(CFG.apiKey && CFG.databaseURL);
  let acc = null;
  try { acc = JSON.parse(ls.get(CHIAVE) || 'null'); } catch { acc = null; }
  const ricorda = () => ls.set(CHIAVE, acc ? JSON.stringify(acc) : null);

  // ---------- Nome utente ----------
  function emailDa(nome) {
    const s = String(nome || '').trim().toLowerCase();
    if (s.includes('@')) return s;
    const pulito = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '.').replace(/[^a-z0-9._-]/g, '');
    return pulito.length >= 3 ? `${pulito}@${DOMINIO}` : '';
  }
  const nomeDa = (email) => (String(email || '').endsWith('@' + DOMINIO) ? String(email).slice(0, -DOMINIO.length - 1) : String(email || ''));
  const MESSAGGI = {
    EMAIL_NOT_FOUND: 'nome utente o password sbagliati', INVALID_PASSWORD: 'nome utente o password sbagliati', INVALID_LOGIN_CREDENTIALS: 'nome utente o password sbagliati',
    EMAIL_EXISTS: 'questo nome utente è già usato: scegline un altro, o entra con la sua password', WEAK_PASSWORD: 'la password deve avere almeno 6 caratteri',
    INVALID_EMAIL: 'nome utente non valido (lettere, numeri, punto, trattino)', USER_DISABLED: 'questo account è stato disattivato',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'troppi tentativi: riprova tra qualche minuto',
    OPERATION_NOT_ALLOWED: 'nel progetto Firebase non è attivo l\'accesso con email e password (Authentication → Sign-in method)',
    ADMIN_ONLY_OPERATION: 'la registrazione di nuovi account è chiusa: chiedi l\'account a chi gestisce il progetto',
  };
  async function richiesta(url, opzioni) {
    const r = await fetch(url, opzioni);
    let d = null;
    try { d = await r.json(); } catch { d = null; }
    if (!r.ok) {
      const codice = String(d?.error?.message || d?.error || `errore ${r.status}`);
      const e = new Error(MESSAGGI[codice.split(/[ :]/)[0]] || codice);
      e.stato = r.status;
      e.codice = codice;
      throw e;
    }
    return d;
  }

  // ---------- Accesso ----------
  async function entra(nome, password, nuovo) {
    if (!configurato()) throw new Error('manca la configurazione del database Firebase');
    const email = emailDa(nome);
    if (!email) throw new Error('nome utente troppo corto (almeno 3 caratteri)');
    if (String(password || '').length < 6) throw new Error('la password deve avere almeno 6 caratteri');
    const d = await richiesta(`${URL_ID}:${nuovo ? 'signUp' : 'signInWithPassword'}?key=${encodeURIComponent(CFG.apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    acc = { uid: d.localId, email: d.email || email, idToken: d.idToken, refreshToken: d.refreshToken, scade: Date.now() + Number(d.expiresIn || 3600) * 1000 };
    uscito = false;
    ricorda();
    return utente();
  }
  const utente = () => (acc ? { uid: acc.uid, email: acc.email, nome: nomeDa(acc.email) } : null);
  let uscito = false; // uscita voluta (non un accesso scaduto)
  let inCorso = null;
  async function gettone() {
    if (!acc) throw new Error('non sei entrato con un account');
    if (acc.idToken && acc.scade > Date.now() + 60000) return acc.idToken;
    if (inCorso) return inCorso;
    inCorso = (async () => {
      try {
        const d = await richiesta(`${URL_RINNOVO}?key=${encodeURIComponent(CFG.apiKey)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(acc.refreshToken)}`,
        });
        acc = { ...acc, uid: d.user_id, idToken: d.id_token, refreshToken: d.refresh_token, scade: Date.now() + Number(d.expires_in || 3600) * 1000 };
        ricorda();
        return acc.idToken;
      } catch (e) {
        if (e.stato && e.stato < 500 && e.stato !== 429) { acc = null; ricorda(); e.message = 'l\'accesso è scaduto: entra di nuovo'; }
        throw e;
      } finally { inCorso = null; }
    })();
    return inCorso;
  }
  const base = () => String(CFG.databaseURL || '').replace(/\/+$/, '');
  async function db(metodo, p, valore) {
    const t = await gettone();
    return richiesta(`${base()}/utenti/${encodeURIComponent(acc.uid)}/${p}.json?auth=${encodeURIComponent(t)}`, {
      method: metodo, headers: valore === undefined ? {} : { 'Content-Type': 'application/json' }, body: valore === undefined ? undefined : JSON.stringify(valore),
    });
  }

  // ---------- Dati: compressi (gzip) in pezzi di testo base64 ----------
  const enc = new TextEncoder();
  const base64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
  const daBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const trasforma = async (u8, Flusso) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Flusso('gzip'))).arrayBuffer());
  async function impacchetta(dati) {
    const testo = enc.encode(JSON.stringify(dati));
    const tutto = base64(await trasforma(testo, CompressionStream));
    const pezzi = [];
    for (let i = 0; i < tutto.length; i += PEZZO) pezzi.push(tutto.slice(i, i + PEZZO));
    return { v: 1, pezzi, dimensione: testo.length, aggiornato: { '.sv': 'timestamp' } };
  }
  async function spacchetta(p) {
    if (!p?.pezzi) return null;
    const pezzi = Array.isArray(p.pezzi) ? p.pezzi : Object.keys(p.pezzi).sort((a, b) => a - b).map((k) => p.pezzi[k]);
    return JSON.parse(new TextDecoder().decode(await trasforma(daBase64(pezzi.join('')), DecompressionStream)));
  }
  const leggiOnline = async () => { const p = await db('GET', 'dati'); return p ? { dati: await spacchetta(p), aggiornato: Number(p.aggiornato) || 0 } : null; };
  const quandoOnline = async () => Number(await db('GET', 'dati/aggiornato')) || 0;
  // Scrive i dati; se qualcun altro ha scritto dopo l'ultima lettura da qui, la sua versione va tra le copie
  async function scriviOnline(dati) {
    const visto = Number(ls.get(VISTO)) || 0;
    const ora = await quandoOnline();
    let salvata = false;
    if (ora && ora !== visto) {
      const vecchia = await db('GET', 'dati');
      if (vecchia) { await db('PUT', `copie/${ora}`, vecchia); salvata = true; }
    }
    const pacco = await impacchetta(dati);
    await db('PUT', 'dati', pacco);
    ls.set(VISTO, String(await quandoOnline()));
    ls.set(SOSPESO, null);
    return { salvata, peso: pacco.dimensione };
  }

  // ---------- Archivio con l'account: copia su questo dispositivo + online ----------
  const stato = { ultimo: 0, errore: '', inviando: false, avviso: null, cambio: null };
  const notifica = () => { try { stato.cambio?.(); } catch { /* niente */ } };
  // chiediSubito: la schermata di accesso all'apertura (app dal browser); nell'app del PC si entra dalle Impostazioni
  function avvolgi(archivio, { chiediSubito = true } = {}) {
    let timer = null, primaModifica = 0, grande = false, ultimi = null, coda = Promise.resolve();
    let daZero = false; // senza account su un dispositivo che ha i dati di un account: si comincia da zero
    const invia = () => {
      if (!acc || !ultimi) return coda;
      const d = ultimi;
      ultimi = null;
      primaModifica = 0;
      coda = coda.then(async () => {
        stato.inviando = true; notifica();
        try {
          const r = await scriviOnline(d);
          grande = r.peso > PEZZO;
          stato.ultimo = Date.now(); stato.errore = '';
          if (r.salvata) stato.avviso?.('Un altro dispositivo aveva salvato i dati del tuo account mentre lavoravi qui: la sua versione è conservata tra le copie online, non è andata persa.');
        } catch (e) { stato.errore = String(e.message || e); ultimi = ultimi || d; }
        stato.inviando = false; notifica();
      });
      return coda;
    };
    const programma = (d) => {
      if (!acc) {
        // Dal primo salvataggio i dati di questo dispositivo non sono più dell'account: alla riapertura si ritrovano, entrando si chiede quali tenere
        if (daZero) { daZero = false; for (const k of [PROPRIETARIO, SOSPESO, VISTO]) ls.set(k, null); }
        // Accesso scaduto mentre si lavora: le modifiche restano segnate e partono quando si rientra (senza, vincerebbero i dati online)
        else if (!uscito && ls.get(PROPRIETARIO)) ls.set(SOSPESO, '1');
        return;
      }
      ultimi = d;
      ls.set(SOSPESO, '1');
      clearTimeout(timer);
      primaModifica = primaModifica || Date.now();
      timer = setTimeout(invia, grande ? Math.max(0, Math.min(ATTESA_LUNGA, primaModifica + AL_MASSIMO - Date.now())) : ATTESA);
    };
    addEventListener('online', () => { if (ultimi) invia(); });
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ultimi) { clearTimeout(timer); invia(); } });
    return {
      ...archivio,
      async carica() {
        const locale = await archivio.carica();
        if (!acc && chiediSubito && configurato() && !ls.get('accesso-utente-mai')) await mostraAccesso();
        // Modifiche mai andate online che qui stanno per essere sostituite: prima se ne salva un backup
        const salvaSospesi = async () => { if (locale && ls.get(SOSPESO)) { try { await archivio.esporta?.(locale); } catch { /* niente */ } ls.set(SOSPESO, null); } };
        if (!acc) { // senza account (dal browser): i dati di un account restano nel suo account
          if (!ls.get(PROPRIETARIO) || !chiediSubito) return locale;
          await salvaSospesi();
          daZero = true;
          return null;
        }
        const mio = ls.get(PROPRIETARIO) === acc.uid;
        if (!mio && ls.get(PROPRIETARIO)) await salvaSospesi(); // erano di un altro account
        try {
          if (mio && ls.get(SOSPESO) && locale) { ultimi = locale; await invia(); return locale; } // modifiche rimaste in sospeso qui
          const online = await leggiOnline();
          const liberi = locale && (mio || !ls.get(PROPRIETARIO));
          // Primo accesso da qui con dati sia nell'account sia su questo dispositivo: scegli tu quali tenere, gli altri non si perdono
          if (online?.dati && liberi && !mio && !confirm(`Il tuo account «${nomeDa(acc.email)}» ha già dei dati, e ce ne sono anche su questo dispositivo.\n\nOK = usa i dati dell'account (prima salvo un backup di quelli di questo dispositivo).\nAnnulla = manda nell'account i dati di questo dispositivo (la versione dell'account resta tra le copie online).`)) {
            await db('PUT', `copie/${online.aggiornato || Date.now()}`, await db('GET', 'dati'));
            ls.set(PROPRIETARIO, acc.uid); ls.set(VISTO, String(online.aggiornato)); ultimi = locale; await invia(); return locale;
          }
          if (online?.dati && liberi && !mio) { try { await archivio.esporta?.(locale); } catch { /* niente */ } }
          if (online?.dati) {
            await archivio.salva(online.dati);
            ls.set(PROPRIETARIO, acc.uid); ls.set(VISTO, String(online.aggiornato)); ls.set(SOSPESO, null);
            stato.ultimo = Date.now(); notifica();
            return online.dati;
          }
          // Account nuovo, ancora vuoto: i dati di questo dispositivo vi entrano solo se non sono di un altro account e lo vuoi tu
          if (liberi && (mio || confirm(`Il tuo account «${nomeDa(acc.email)}» è ancora vuoto.\n\nCopiarci i dati che ci sono su questo dispositivo?\n\nOK = sì, Annulla = comincia da zero (prima scarico un backup di quelli di questo dispositivo).`))) {
            ls.set(PROPRIETARIO, acc.uid); ultimi = locale; await invia(); return locale;
          }
          if (liberi) { try { await archivio.esporta?.(locale); } catch { /* niente */ } }
          ls.set(PROPRIETARIO, acc.uid);
          return null;
        } catch (e) {
          stato.errore = String(e.message || e); notifica();
          setTimeout(() => stato.avviso?.(`I dati online del tuo account non si leggono (${stato.errore}): ${mio ? 'lavori sulla copia di questo dispositivo, che va online appena possibile' : 'ricarica la pagina quando c\'è la rete'}.`), 0);
          if (mio) return locale;
          throw e;
        }
      },
      // false = non scritti (app del PC in sola lettura, conflitto): allora non vanno nemmeno online
      async salva(d) { const r = await archivio.salva(d); if (r !== false) programma(d); return r; },
      invia: () => { clearTimeout(timer); return invia(); },
      inSospeso: () => !!ultimi || !!ls.get(SOSPESO),
      salvaSync(d) { const r = archivio.salvaSync(d); if (r !== false) programma(d); return r; },
    };
  }

  // ---------- Schermata di accesso ----------
  function mostraAccesso() {
    return new Promise((fatto) => {
      const velo = document.createElement('div');
      velo.className = 'accesso-velo';
      velo.innerHTML = `<form class="accesso-box" autocomplete="on">
        <h2>Cronache del Master</h2>
        <p class="muto">Entra con il tuo account per ritrovare i tuoi dati da qualsiasi computer o tablet.</p>
        <label>Nome utente <input name="nome" autocomplete="username" required></label>
        <label>Password <input name="password" type="password" autocomplete="current-password" required minlength="6"></label>
        <p class="accesso-errore" role="alert"></p>
        <div class="accesso-pulsanti">
          <button type="submit" class="btn-primario">Entra</button>
          <button type="button" data-k="nuovo">Crea un account</button>
        </div>
        <button type="button" class="accesso-senza" data-k="senza">Continua senza account (dati solo su questo dispositivo)</button>
        <small class="muto">Con un nome utente la password dimenticata non si recupera: annotala. Puoi anche usare la tua email al posto del nome.</small>
      </form>`;
      const f = velo.querySelector('form');
      const errore = velo.querySelector('.accesso-errore');
      const prova = async (nuovo) => {
        errore.textContent = '';
        if (nuovo && !confirm(`Creare l'account «${f.nome.value.trim()}»?`)) return;
        for (const b of f.querySelectorAll('button')) b.disabled = true;
        try { await entra(f.nome.value, f.password.value, nuovo); velo.remove(); ls.set('accesso-utente-mai', null); fatto(true); } catch (e) { errore.textContent = String(e.message || e); }
        for (const b of f.querySelectorAll('button')) b.disabled = false;
      };
      f.addEventListener('submit', (e) => { e.preventDefault(); prova(false); });
      velo.querySelector('[data-k="nuovo"]').addEventListener('click', () => { if (f.reportValidity()) prova(true); });
      velo.querySelector('[data-k="senza"]').addEventListener('click', () => { ls.set('accesso-utente-mai', '1'); velo.remove(); fatto(false); });
      document.body.appendChild(velo);
      setTimeout(() => f.nome.focus(), 0);
    });
  }

  // Uscita: prima manda online quello che manca, poi dimentica l'account e ricarica (si torna alla schermata di accesso)
  async function esci(archivioAvvolto) {
    if (archivioAvvolto?.inSospeso?.()) {
      await archivioAvvolto.invia();
      if (archivioAvvolto.inSospeso()) throw new Error(`le ultime modifiche non sono ancora online (${stato.errore || 'rete assente'}): riprova quando c'è la rete`);
    }
    uscito = true;
    acc = null; ricorda(); ls.set('accesso-utente-mai', null);
  }
  const entraDiNuovo = () => { ls.set('accesso-utente-mai', null); };

  window.AccessoUtente = { configurato, emailDa, nomeDa, entra, utente, esci, entraDiNuovo, avvolgi, mostraAccesso, stato, impacchetta, spacchetta, sospeso: () => !!ls.get(SOSPESO) };
})();
