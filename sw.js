const CACHE_NAME = 'awadhesh-poetry-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './youtube.html',
  './manifest.json',
  './assets/images/logo.svg',
  './assets/js/supabase-config.js',
  './assets/js/poems.js',
  './assets/js/youtube.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Always go network-first for Supabase & dynamic APIs
  if (url.hostname.includes('supabase.co') || url.hostname.includes('rss2json') || url.hostname.includes('googleapis')) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
