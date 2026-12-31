'use strict';
// Funzionamento senza connessione: i file restano nel dispositivo. Versione 20261231105109
const CACHE = 'cronache-master-20261231105109';
const FILE = ["./","./aggiorna.js","./icone/apple-touch-icon.png","./icone/icona-192.png","./icone/icona-512.png","./icone/icona-mascherabile-512.png","./index.html","./manifest.webmanifest","./ponte-web.js","./src/abilita-vista.js","./src/accesso-utente.js","./src/allegati.js","./src/annulla.js","./src/app.js","./src/archivio-web.js","./src/attacchi-compagno.js","./src/avvisi-collegamento.js","./src/backup.js","./src/calendario.js","./src/campagna-online.js","./src/caratteri.css","./src/cartella-web.js","./src/cestino.js","./src/colonne-scheda.js","./src/condizioni-mostri.js","./src/copia-online.js","./src/cronologia.js","./src/dadi-3d.js","./src/dadi-grafica.js","./src/dadi.js","./src/dado-schermo.js","./src/dal-vivo-config.js","./src/dal-vivo.js","./src/dnd-bestie.js","./src/dnd-contenuti.js","./src/dnd-danni.js","./src/dnd-dati.js","./src/dnd-equip.js","./src/dnd-manuale.js","./src/dnd-mostri.js","./src/dnd-oggetti.js","./src/dnd-privilegi.js","./src/dnd.js","./src/effetti-scontro.js","./src/elenchi.js","./src/esperienza.js","./src/fasce.js","./src/fine-scontro.js","./src/fogli.js","./src/fonts/alegreya-400-latin-ext.woff2","./src/fonts/alegreya-400-latin.woff2","./src/fonts/alegreya-400i-latin-ext.woff2","./src/fonts/alegreya-400i-latin.woff2","./src/fonts/cinzel-500-latin-ext.woff2","./src/fonts/cinzel-500-latin.woff2","./src/fonts/exo2-400-latin-ext.woff2","./src/fonts/exo2-400-latin.woff2","./src/fonts/exo2-400i-latin-ext.woff2","./src/fonts/exo2-400i-latin.woff2","./src/fonts/orbitron-500-latin.woff2","./src/forge-remoto.js","./src/forge.js","./src/galleria.js","./src/grafica.css","./src/grafica.js","./src/icone-oro.js","./src/icone-tasti.js","./src/img/gotico-stemma.svg","./src/img/gotico-testata.svg","./src/img/reale-scudo.jpg","./src/img/reale-testata.jpg","./src/img/sagoma-slot.webp","./src/img/sfondo-tavolo.webp","./src/indice-scheda.js","./src/lancio.js","./src/librerie/LICENZE.txt","./src/librerie/mammoth.js","./src/librerie/pdf-worker.js","./src/librerie/pdf.js","./src/licenza-ogl.txt","./src/linguette-pagine.js","./src/luoghi.js","./src/missioni.js","./src/mostri-dnd.js","./src/olografico.css","./src/pagine-documento.js","./src/pf1-archetipi-golarion.js","./src/pf1-archetipi.js","./src/pf1-attacchi-naturali.js","./src/pf1-capacita-magiche.js","./src/pf1-classi-combattimento.js","./src/pf1-compagni.js","./src/pf1-creazione-mostri.js","./src/pf1-divinita-morte.js","./src/pf1-doti-ladro.js","./src/pf1-equip.js","./src/pf1-evoluzioni.js","./src/pf1-exploit.js","./src/pf1-famigli.js","./src/pf1-fatture.js","./src/pf1-fede.js","./src/pf1-formule.js","./src/pf1-incantesimi-durata.js","./src/pf1-incantesimi-extra.js","./src/pf1-incantesimi-scheda.js","./src/pf1-incantesimi.js","./src/pf1-lingue.js","./src/pf1-merci.js","./src/pf1-mitici.js","./src/pf1-mostri-extra.js","./src/pf1-mostri.js","./src/pf1-natura.js","./src/pf1-occulte.js","./src/pf1-oggetti.js","./src/pf1-patroni.js","./src/pf1-png.js","./src/pf1-poteri-ira.js","./src/pf1-preferite.js","./src/pf1-prestigio-privilegi.js","./src/pf1-prestigio.js","./src/pf1-progressione.js","./src/pf1-razze-ts.js","./src/pf1-razze.js","./src/pf1-scoperte-arcane.js","./src/pf1-scoperte.js","./src/pf1-stirpi-iracondo.js","./src/pf1-stirpi.js","./src/pf1-tabelle.js","./src/pf1-talenti-bonus.js","./src/pf1-talenti-dati.js","./src/pf1-talenti-effetti.js","./src/pf1-talenti.js","./src/pf1-tratti.js","./src/pf1-vigilante.js","./src/pf1.js","./src/png-pronti.js","./src/prima.js","./src/regolamenti.js","./src/relazioni.js","./src/riassunto-scontro.js","./src/ricerca-veloce.js","./src/scambio-oggetti.js","./src/scena.js","./src/scheda-md.js","./src/scheda-parti.js","./src/schede-mie.js","./src/scontri-mappa.js","./src/scontri.js","./src/scorciatoie.js","./src/scrittura.js","./src/segreti.js","./src/sf-alieni.js","./src/sf-astronavi-dati.js","./src/sf-astronavi.js","./src/sf-condizioni.js","./src/sf-connessioni-poteri.js","./src/sf-connessioni.js","./src/sf-contenuti.js","./src/sf-dati.js","./src/sf-epifanie.js","./src/sf-equip.js","./src/sf-mappa.js","./src/sf-stili.js","./src/sf.js","./src/stile.css","./src/stream-deck.js","./src/tema-gotico.css","./src/tema-reale.css","./src/tema.css","./src/tiri-vivo.js","./src/tracker.js","./src/vsb-dati.js","./src/vsb-discipline.js","./src/vsb-gioco.js","./src/vsb-lotta.js","./src/vsb-png.js","./src/vsb.js"];
// Un file alla volta, con due nuovi tentativi: prima bastava un errore passeggero del server (es. 503 di GitHub Pages)
// su uno dei tanti file per far fallire tutta l'installazione. Quelli che mancano si mettono in cache al primo uso.
const prendi = async (c, f, prove = 3) => {
  for (let i = 0; i < prove; i++) {
    try { const r = await fetch(new Request(f, { cache: 'reload' })); if (r.ok) { await c.put(f, r); return true; } } catch (err) { /* si riprova */ }
    await new Promise((ok) => setTimeout(ok, 500 * (i + 1)));
  }
  return false;
};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const l = [...FILE];
    await Promise.all(Array.from({ length: 6 }, async () => { while (l.length) await prendi(c, l.shift()); }));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('cronache-master-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((x) => {
    // File che all'installazione non si era riusciti a scaricare: si conserva ora
    if (x.ok && FILE.some((f) => f !== './' && u.pathname.endsWith(f.slice(1)))) { const k = x.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)).catch(() => {}); }
    return x;
  }).catch(() => caches.match('./index.html'))));
});
