const CACHE_NAME = 'info-tecnica-sw-v1.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './SW_LOGO_2COL.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const urlStr = req.url || '';
  if (
    urlStr.includes('script.google.com') ||
    urlStr.includes('script.googleusercontent.com') ||
    urlStr.includes('drive.google.com')
  ) {
    return;
  }

  const url = new URL(urlStr);
  const isSameOrigin = url.origin === self.location.origin;
  const isHtml =
    isSameOrigin &&
    (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html'));

  if (isHtml) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(new Request(req, { cache: 'no-store' }));
          if (fresh && fresh.ok) {
            await cache.put(req, fresh.clone());
            return fresh;
          }
        } catch (_) {}
        return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200 && isSameOrigin) {
          await cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await cache.match(req)) || Response.error();
      }
    })()
  );
});