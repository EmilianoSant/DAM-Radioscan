/**
 * sw.js — RadioScan Service Worker
 * Habilita funcionalidad offline y cacheo de assets.
 * Estrategia: Cache First para assets estáticos, Network First para datos.
 */

const CACHE_NAME = 'radioscan-v1.0.0';

// Assets que se cachean al instalar el SW
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/data.js',
  './js/app.js',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap'
];

/* ─── INSTALL: Pre-cachear assets estáticos ─── */
self.addEventListener('install', (event) => {
  console.log('[SW] Installing RadioScan Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        // Cachear individualmente para no fallar si un asset no existe
        return Promise.allSettled(
          STATIC_ASSETS.map(url => cache.add(url).catch(err => console.warn('[SW] Could not cache:', url, err)))
        );
      })
      .then(() => self.skipWaiting()) // Activar inmediatamente
  );
});

/* ─── ACTIVATE: Limpiar caches antiguas ─── */
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter(name => name !== CACHE_NAME) // Eliminar versiones anteriores
            .map(name => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        )
      )
      .then(() => self.clients.claim()) // Tomar control de todas las pestañas
  );
});

/* ─── FETCH: Estrategia Cache First con fallback a red ─── */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // No interceptar peticiones a APIs externas (Anthropic, etc.)
  if (url.origin !== self.location.origin &&
      !url.origin.includes('fonts.googleapis.com') &&
      !url.origin.includes('fonts.gstatic.com')) {
    return; // Dejar pasar las peticiones de red externa
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          // Retornar desde cache, pero actualizar en background (stale-while-revalidate)
          const fetchPromise = fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
              }
              return networkResponse;
            })
            .catch(() => cachedResponse); // Ignorar errores de red
          return cachedResponse; // Retornar cache inmediatamente
        }

        // No está en cache: ir a la red y cachear
        return fetch(event.request)
          .then((networkResponse) => {
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
            return networkResponse;
          })
          .catch(() => {
            // Offline fallback: retornar página principal si es navegación
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html');
            }
            return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
          });
      })
  );
});

/* ─── BACKGROUND SYNC: Para cuando vuelve la conexión ─── */
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-estudios') {
    console.log('[SW] Background sync: estudios');
    // En producción: sincronizar estudios pendientes con el servidor
  }
});

/* ─── PUSH NOTIFICATIONS ─── */
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const data = event.data.json();
  const options = {
    body: data.body || 'Análisis completado',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || './' }
  };
  event.waitUntil(
    self.registration.showNotification(data.title || 'RadioScan', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data?.url || './')
  );
});
