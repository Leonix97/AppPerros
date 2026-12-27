// Permite abrir la app sin internet. Siempre intenta traer primero la versión nueva.
const CAJA = 'perritos-4';
const BASE = ['./', 'index.html', 'estilos.css', 'app.js', 'dibujos.js', 'config.js', 'datos.js', 'red.js', 'peerjs.js', 'manifest.json', 'icono-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('perritos-') && x !== CAJA).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CAJA).then(x => x.put(e.request, c))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
