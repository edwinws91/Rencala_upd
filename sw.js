/* Rencala Service Worker — offline-ready app shell & asset caching */
const CACHE_NAME = 'rencala-static-v2';
const CDN_CACHE_NAME = 'rencala-cdn-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './assets/logo.png',
  './assets/logo-icon.png',
  './assets/welcome-hero.webp',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
  './js/01-core-sync.js',
  './js/02-home-gantt.js',
  './js/03-export-ppt.js',
  './js/04-task-modal.js',
  './js/05-views-features.js',
  './js/06-auth-print.js',
  './js/07-collab-logs.js',
  './js/08-patches-roles.js',
  './js/09-admin-welcome.js',
  './js/10-share-realtime.js',
  './js/11-bulk-risk.js',
  './js/12-archive-search.js',
  './js/13-digest-modals.js',
  './js/14-pwa.js',
];

const CDN_HOSTS = new Set(['cdn.jsdelivr.net', 'unpkg.com']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((u) =>
          fetch(u, { cache: 'reload' }).then((res) => {
            if (res && res.ok) return cache.put(u, res);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const allow = new Set([CACHE_NAME, CDN_CACHE_NAME]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !allow.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Always bypass Supabase API, Auth, Storage, and Realtime endpoints
  if (
    url.hostname.endsWith('.supabase.co') ||
    url.protocol === 'ws:' ||
    url.protocol === 'wss:' ||
    url.pathname.includes('/rest/v1/') ||
    url.pathname.includes('/auth/v1/') ||
    url.pathname.includes('/storage/v1/')
  ) {
    return;
  }

  // CDN libraries (e.g. Supabase JS, PptxGenJS): stale-while-revalidate
  if (CDN_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.open(CDN_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && (res.status === 200 || res.type === 'opaque')) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Only handle same-origin requests below
  if (url.origin !== self.location.origin) return;

  // HTML navigations: network-first with cached shell fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(req)) || (await cache.match('./index.html'));
        })
    );
    return;
  }

  // Same-origin JS, CSS, manifest, sw.js: network-first so deployments never mix old/new bundles
  if (
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
        })
    );
    return;
  }

  // Other same-origin static assets (images, icons): cache-first + background refresh
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      const refresh = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => cached);
      return cached || refresh;
    })
  );
});
