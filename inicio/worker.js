const CACHE = 'nexodistrito-launcher-__VERSION__';
const PATHS = new Set(__PUBLIC_PATHS__);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...PATHS])));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('nexodistrito-launcher-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !PATHS.has(url.pathname) ||
      url.search || request.headers.has('authorization')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode !== 'navigate') {
      const cached = await cache.match(url.pathname);
      if (cached) return cached;
    }
    try {
      return await fetch(request);
    } catch {
      return await cache.match(url.pathname) ?? Response.error();
    }
  })());
});
