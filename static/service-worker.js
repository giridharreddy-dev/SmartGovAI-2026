const CACHE_NAME = 'smartgov-health-v11';
const SCHEME_CACHE = 'smartgov-schemes-v4';
const OFFLINE_URL = '/offline.html';

const STATIC_CACHE_FILES = [
  '/',
  '/offline.html',
  '/offline-cache',
  '/static/style.css',
  '/static/manifest.webmanifest',
  '/static/icon.svg',
  '/static/logo.svg',
  '/static/i18n.js',
  '/static/enhanced-features.js',
  '/static/js/audio-controller.js',
  '/static/js/scheme-nlp-search.js',
  '/static/js/scheme-chatbot.js',
  '/static/js/portal-overlay.js',
  '/static/js/offline-sync.js',
  '/static/js/recharts-dashboard.bundle.js',
  '/static/assets/leaflet/leaflet.js',
  '/static/assets/leaflet/leaflet.css',
  '/api/facilities',
  '/healthz'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_CACHE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== SCHEME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CACHE_ALL_AUDIO') {
    event.waitUntil(
      fetch('/offline-cache')
        .then((res) => (res.ok ? res.json() : null))
        .then(async (data) => {
          if (!data || !data.schemes_list) return;
          const urls = Object.values(data.schemes_list)
            .map((s) => s && s.voice_url)
            .filter(Boolean)
            .slice(0, 60);
          const cache = await caches.open(CACHE_NAME);
          await Promise.allSettled(urls.map((u) => cache.add(u)));
        })
        .catch(() => {})
    );
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (event.request.method === 'POST' && url.pathname === '/simplify') {
    event.respondWith(
      fetch(event.request.clone())
        .then(async (response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            const data = await clone.json();
            if (data && data.scheme_name) {
              const cache = await caches.open(SCHEME_CACHE);
              const cacheKey = new Request(`/scheme-summary/${encodeURIComponent(data.scheme_name)}`);
              await cache.put(cacheKey, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }));
            }
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/offline-cache');
          return cached || new Response(JSON.stringify({ status: 'error', error: 'Offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        })
    );
    return;
  }

  if (event.request.method !== 'GET') return;

  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(async () => (await caches.match(event.request)) || (await caches.match(OFFLINE_URL)))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && (url.pathname.startsWith('/static/') || url.pathname === '/offline-cache')) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => (await caches.match(event.request)) || (await caches.match(OFFLINE_URL)))
  );
});
