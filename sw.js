const BUILD_VERSION = "0.20.1-mxg3a2us";
const PRECACHE = ["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","vendor/pdf.worker.min.mjs","assets/index-4Jhy8mwu.js","assets/es-BS9j2OPJ.js","assets/fontkit.es-BTWQERZo.js","assets/imagetrim-Bh1yn4wE.js","assets/lib-C_Kzptw8.js","assets/node.browser-D0O83NTS.js","assets/node.browser-ebJ3Pc21.js","assets/pako-CAvu2g8j.js","assets/pdf-B6WRkujM.js","assets/selftest-CHZKUiBy.js","assets/src-DIuEO6ZC.js","assets/heebo-hebrew-400-normal-CVTJgQVK.woff2","assets/heebo-hebrew-400-normal-DoqplqF9.woff","assets/heebo-hebrew-500-normal-B1vvQVzc.woff","assets/heebo-hebrew-500-normal-TEhwuRN-.woff2","assets/heebo-hebrew-700-normal-BmueYKsA.woff2","assets/heebo-hebrew-700-normal-C-m02vPD.woff","assets/heebo-latin-400-normal-BGyEuwIV.woff2","assets/heebo-latin-400-normal-BVgBBEsj.woff","assets/heebo-latin-700-normal-DxB9_ClD.woff","assets/heebo-latin-700-normal-PoyjiH5f.woff2","assets/index-P9m1BGrO.css"];
/* Service worker: caches app code only. It never sees application data,
   which lives in IndexedDB and is never sent over the network.
   Pages (HTML) are network-first so a new version is picked up as soon as the
   device is online; hashed assets are cache-first for offline use. */
// BUILD_VERSION and PRECACHE are injected at build time (vite.config.ts), so every
// release changes this file's bytes — that is what makes browsers install the update.
const PREFIX = 'mp-shell-';
const CURRENT = PREFIX + BUILD_VERSION;
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await (await caches.open(CURRENT)).addAll(PRECACHE);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CURRENT) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res.ok) (await caches.open('mp-page')).put('index.html', res.clone());
        return res;
      } catch {
        return (await caches.match(req, { ignoreSearch: true })) || (await caches.match('index.html')) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && url.pathname.includes('/vendor/')) (await caches.open('mp-vendor-1')).put(req, res.clone());
    return res;
  })());
});
