// TuxBox offline cache (version 2.0.0)
const CACHE = 'tuxbox-2.0.0';
const FILES = ["index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","vendor/libv86.js?v=2.0.0","vendor/v86.wasm?v=2.0.0","vendor/seabios.bin?v=2.0.0","vendor/vgabios.bin?v=2.0.0","vendor/tinycore.iso?v=2.0.0","vendor/linux4.iso?v=2.0.0"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('tuxbox-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const page = new URL('index.html', self.registration.scope).href;
  if (req.mode === 'navigate' && req.url.split(/[?#]/)[0] === page) {
    // The app page comes from the cache, so it opens offline and skips the host's
    // "one more step" notice (which only page visits get). A plain fetch refreshes the
    // cached copy in the background; an update shows up the next time TuxBox opens.
    e.respondWith(caches.match('index.html').then((hit) => {
      const update = fetch('index.html', { cache: 'no-store' }).then(async (r) => {
        const text = r.ok ? await r.clone().text() : '';
        if (text.includes('window.TUX=')) (await caches.open(CACHE)).put('index.html', r);
      }).catch(() => {});
      if (hit) { e.waitUntil(update); return hit; }
      return fetch(req);
    }));
    return;
  }
  if (req.mode === 'navigate') return;
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
