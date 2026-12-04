const CACHE = 'arcade-nexus-__VERSION__';
const PATHS = new Set(__PUBLIC_PATHS__);
const variants = new Set([...PATHS].map(path => path.replace(/\/$/,'') || '/'));
function allowed(path) { return PATHS.has(path) || variants.has(path) || path==='/overdrive'; }

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...PATHS])));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('arcade-nexus-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || req.headers.has('authorization') || url.origin !== self.location.origin ||
      url.search || !allowed(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.pathname==='/overdrive' ? '/overdrive.html' : req.mode === 'navigate'
      ? [...PATHS].find(path => path === url.pathname || path === url.pathname + '/') ?? url.pathname
      : url.pathname;
    const cached = await cache.match(key);
    if (req.mode !== 'navigate' && cached) return cached;
    try {
      return await fetch(req);
    } catch {
      const result = cached ?? (req.mode === 'navigate' ? await cache.match('/offline.html') : undefined);
      // A fetched redirect cannot satisfy a navigation Request with redirect=manual.
      return result?.redirected ? new Response(await result.arrayBuffer(), {status: result.status, headers: result.headers}) :
        result ?? Response.error();
    }
  })());
});
