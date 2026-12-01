/* Service worker: caches app code only. It never sees application data,
   which lives in IndexedDB and is never sent over the network. */
const PREFIX = 'mp-shell-';
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const res = await fetch('precache-manifest.json', { cache: 'no-store' });
    const { version, files } = await res.json();
    const cache = await caches.open(PREFIX + version);
    await cache.addAll(files);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const res = await fetch('precache-manifest.json', { cache: 'no-store' }).catch(() => null);
    const current = res ? PREFIX + (await res.json()).version : null;
    if (current) for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== current) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      // Runtime-cache large vendor assets (OCR engine and model) for offline use.
      if (res.ok && new URL(req.url).pathname.includes('/vendor/')) {
        (await caches.open('mp-vendor-1')).put(req, res.clone());
      }
      return res;
    } catch (e) {
      if (req.mode === 'navigate') {
        const shell = await caches.match('index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      throw e;
    }
  })());
});
