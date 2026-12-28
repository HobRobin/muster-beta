// Lets Muster open without signal. The browser runs this file in the background,
// separately from the page. It keeps a copy of the app on the phone.
//
// Opening the app always uses the stored copy, so it is quick and works offline.
// If there is signal, a newer version is fetched for the next time it is opened.
// Saved games are not stored here, so replacing the copy never touches them.
const CACHE = 'muster-app';
const FILES = ['./', 'app.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const fresh = url => new Request(url, { cache: 'no-cache' });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(fresh))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const { request } = e, home = self.registration.scope;
  const url = request.url.split(/[?#]/)[0];
  const key = url === home + 'index.html' ? home : url;
  if (request.method !== 'GET' || !FILES.some(f => new URL(f, home).href === key)) return;
  const update = caches.open(CACHE).then(async c => {
    const res = await fetch(fresh(key));
    if (res.ok) await c.put(key, res.clone());
    return res;
  });
  e.waitUntil(update.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || update));
});
