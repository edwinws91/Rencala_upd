/* Rencala Service Worker — offline-ready app shell & asset caching */
const CACHE_NAME = 'rencala-static-v223-riwayat-tahap';
const CDN_CACHE_NAME = 'rencala-cdn-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './inter.woff2',
  './welcome-tim.webp',
  './renca-bantu-senyum.webp',
  './renca-bantu-bicara.webp',
  './renca-bantu-tawa.webp',
  './renca-bantu-tanya.webp',
  './renca-bantu-duduk.webp',
  './cala-bantu-senyum.webp',
  './cala-bantu-bicara.webp',
  './cala-bantu-tawa.webp',
  './cala-bantu-tanya.webp',
  './manifest.json',
  './logo.png',
  './logo-icon.png',
  './welcome-hero.webp',
  './maskot-sukses.webp',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './00-sanitize.js',
  './pptxgen.bundle.js',
  './01-core-sync.js',
  './02-home-gantt.js',
  './03-export-ppt.js',
  './04-task-modal.js',
  './05-views-features.js',
  './06-auth-print.js',
  './07-collab-logs.js',
  './08-patches-roles.js',
  './09-admin-welcome.js',
  './10-share-realtime.js',
  './11-bulk-risk.js',
  './12-archive-search.js',
  './13-digest-modals.js',
  './14-pwa.js',
  './15-maskot.js',
  './cala-bingung-blink.webp',
  './cala-bingung-shut.webp',
  './cala-bingung.webp',
  './cala-blink.webp',
  './cala-cari-blink.webp',
  './cala-cari-shut.webp',
  './cala-cari.webp',
  './cala-catat-blink.webp',
  './cala-catat-shut.webp',
  './cala-catat.webp',
  './cala-diskusi-blink.webp',
  './cala-diskusi-shut.webp',
  './cala-diskusi.webp',
  './cala-intip-blink.webp',
  './cala-intip-shut.webp',
  './cala-intip.webp',
  './cala-kopi-blink.webp',
  './cala-kopi-shut.webp',
  './cala-panduan-blink.webp',
  './cala-panduan-shut.webp',
  './cala-rayakan-shut.webp',
  './cala-rayakan.webp',
  './cala-sapa-blink.webp',
  './cala-sapa-shut.webp',
  './cala-semangat-blink.webp',
  './cala-semangat-shut.webp',
  './cala-serius-blink.webp',
  './cala-serius.webp',
  './cala-shut.webp',
  './cala-tablet-blink.webp',
  './cala-tablet.webp',
  './cala-tunjuk-blink.webp',
  './cala-tunjuk-shut.webp',
  './cala-unduh-blink.webp',
  './cala-unduh-shut.webp',
  './cala-unduh.webp',
  './renca-bingung-blink.webp',
  './renca-bingung-shut.webp',
  './renca-bingung.webp',
  './renca-blink.webp',
  './renca-cari-blink.webp',
  './renca-cari-shut.webp',
  './renca-cari.webp',
  './renca-catat-blink.webp',
  './renca-catat-shut.webp',
  './renca-catat.webp',
  './renca-diskusi-blink.webp',
  './renca-diskusi-shut.webp',
  './renca-diskusi.webp',
  './renca-hapus-blink.webp',
  './renca-hapus.webp',
  './renca-intip-blink.webp',
  './renca-intip-shut.webp',
  './renca-intip.webp',
  './renca-kopi-blink.webp',
  './renca-kopi-shut.webp',
  './renca-kunci-blink.webp',
  './renca-kunci-shut.webp',
  './renca-rayakan-blink.webp',
  './renca-rayakan-shut.webp',
  './renca-rayakan.webp',
  './renca-sapa-blink.webp',
  './renca-sapa-shut.webp',
  './renca-semangat-blink.webp',
  './renca-semangat-shut.webp',
  './renca-serius-blink.webp',
  './renca-serius.webp',
  './renca-shut.webp',
  './renca-tunggu-blink.webp',
  './renca-tunggu-shut.webp',
  './renca-tunggu.webp',
  './renca-tunjuk-blink.webp',
  './renca-tunjuk-shut.webp',
  './16-panduan.js',
  './17-email-approve.js',
  './18-kanban.js',
  './19-template.js',
  './20-peta-proyek.js',
  './peta-hq.webp',
  './peta-2x.webp',
  './pm-f-f2-tab-fl.webp',
  './pm-f-f-write-fr.webp',
  './pm-f-m-type-br.webp',
  './pm-f-f-write-br.webp',
  './pm-f-f2-tab-br.webp',
  './pm-f-f-stand.webp',
  './pm-f-f2-stand.webp',
  './pm-f-m2-stand.webp',
  './pm-f-m-stand.webp',
  './pm-f-m-mix-fl.webp',
  './pm-f-m2-keys-br.webp',
  './pm-f-m2-write-fr.webp',
  './pm-lock-tutup-4.webp',
  './pm-lock-buka-4.webp',
  './pm-lock-tutup-5.webp',
  './pm-lock-buka-5.webp',
  './pm-d-m-fl.webp',
  './pm-d-f2-fl.webp',
  './pm-d-m-br.webp',
  './pm-d-f2-br.webp',
  './pm-d-f-br.webp',
  './pm-d-m2-br.webp',
  './pm-d-f-fr.webp',
  './pm-d-m2-fr.webp',
  './pm-risk-sign.webp',
  './pm-char-cheer.webp',
  './pm-char-cheer-f.webp',
  './pm-char-delay.webp',
  './pm-char-delay-m.webp',
  './pm-char-wait-f.webp',
  './pm-char-wait-m.webp',
  './pm-char-work-f.webp',
  './pm-char-work-m.webp',
  './pm-s-m-type.webp',
  './pm-s-m-back.webp',
  './pm-s-m-read.webp',
  './pm-s-m-cheer.webp',
  './pm-s-f-type.webp',
  './pm-s-f-back.webp',
  './pm-s-f-read.webp',
  './pm-s-f-cheer.webp',
  './pm-s-m2-type.webp',
  './pm-s-m2-back.webp',
  './pm-s-m2-read.webp',
  './pm-s-m2-cheer.webp',
  './pm-s-f2-type.webp',
  './pm-s-f2-back.webp',
  './pm-s-f2-read.webp',
  './pm-s-f2-cheer.webp',
  './pm-w-m-fl.webp',
  './pm-w-m-fr.webp',
  './pm-w-m-bl.webp',
  './pm-w-m-br.webp',
  './pm-w-f-fl.webp',
  './pm-w-f-fr.webp',
  './pm-w-f-bl.webp',
  './pm-w-f-br.webp',
  './renca.webp',
  './renca-sapa.webp',
  './renca-tunjuk.webp',
  './renca-semangat.webp',
  './renca-kopi.webp',
  './renca-kunci.webp',
  './cala.webp',
  './cala-sapa.webp',
  './cala-tunjuk.webp',
  './cala-semangat.webp',
  './cala-kopi.webp',
  './cala-panduan.webp',
];

const CDN_HOSTS = new Set(['cdn.jsdelivr.net', 'unpkg.com']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((u) =>
          fetch(u, { cache: 'reload' }).then((res) => {
            if (res && res.ok && !res.redirected) return cache.put(u, res);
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
          if (res && res.status === 200 && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./', copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(req)) || (await cache.match('./')) || (await cache.match('./index.html'));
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
          if (res && res.status === 200 && !res.redirected) {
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
          if (res && res.status === 200 && !res.redirected) {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => cached);
      return cached || refresh;
    })
  );
});
