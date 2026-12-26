// Service worker de Mis Finanzas (V21.52)
// - La página (index.html) se pide primero a la red para recibir siempre la
//   versión nueva; si no hay conexión, se sirve la copia guardada.
// - Los archivos propios y las librerías externas (CDN) se guardan en caché
//   la primera vez que se descargan con conexión, para funcionar sin internet.
const CACHE_NAME = 'finanzas-v115';
const ARCHIVOS_LOCALES = ['./', './index.html', './manifest.json', './icon-v2.png'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ARCHIVOS_LOCALES))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(nombres => Promise.all(nombres.map(nombre => nombre !== CACHE_NAME ? caches.delete(nombre) : null)))
      .then(() => self.clients.claim())
  );
});

function guardarEnCache(request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    const copia = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(request, copia)).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const esNavegacion = request.mode === 'navigate' ||
    (url.origin === self.location.origin && (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')));

  if (esNavegacion) {
    // Red primero: así las actualizaciones llegan sin depender de cambiar un número.
    event.respondWith(
      fetch(request)
        .then(response => guardarEnCache(request, response))
        .catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }

  // Estáticos propios y librerías CDN: caché primero y, si no está, red (y se guarda).
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request)
        .then(response => guardarEnCache(request, response))
        .catch(() => new Response('', { status: 503, statusText: 'Sin conexión' }));
    })
  );
});
