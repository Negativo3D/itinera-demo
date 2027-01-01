/* Service worker dell'app del cliente (modello Itinera): tiene una copia dell'app per usarla
   anche senza rete. Prima prova la rete, se non c'è usa la copia salvata.
   Più app possono stare sullo stesso dominio: ognuna tocca solo le sue cache (prefisso APP_ID). */
const APP_ID = 'sesto-continente--giappone-2027';
const CACHE = APP_ID + '-4.25.202701011923';
const FILE = ['./', './index.html', './manifest.webmanifest', './icona-180.png', './icona-192.png', './icona-512.png', './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css'];
// immagini dell'apertura col logo dell'agenzia, se ci sono: in memoria subito, così l'animazione non aspetta la rete
const FACOLTATIVI = ['./decollo-logo.png', './decollo-aereo.png', './decollo-scia.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE).then(() => Promise.all(FACOLTATIVI.map(f => c.add(f).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(APP_ID + '-') && n !== CACHE && n !== ICONE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// icone delle app in Servizi (servizio favicon di Google): si scaricano una volta e restano sul telefono,
// anche dopo gli aggiornamenti dell'app, così compaiono subito e anche senza rete
const ICONE = APP_ID + '-icone';
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method === 'GET' && u.hostname === 'www.google.com' && u.pathname === '/s2/favicons'){
    e.respondWith(caches.open(ICONE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if(n.ok || n.type === 'opaque') c.put(e.request, n.clone()); return n; }))));
    return;
  }
  if(e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('v')) return;
  e.respondWith(
    // cache:'no-cache' chiede sempre al server se la pagina è cambiata (GitHub Pages altrimenti la tiene 10 minuti)
    fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache:'no-cache' }).then(r => {
      if(r.ok){ const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
