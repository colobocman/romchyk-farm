// Bump the version with every release: it is what makes phones fetch the new files.
const CACHE = 'rf-v26';
const FILES = [
  './', './index.html', './manifest.json', './icon.svg',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png',
  './stats.js', './vehicles.js', './plan.js', './beasts.js', './errands.js', './road.js', './letters-voice.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(FILES.map(function (f) {
        return new Request(f, { cache: 'no-cache' }); // ask the server about every file: nothing stale gets in, nothing unchanged is downloaded twice
      })); })
      .then(function () { return self.skipWaiting(); })
  );
});

// The sister games live on the same origin and share cache storage: remove only our own old caches.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('rf-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/v1\//.test(url.pathname)) return; // the previous version has its own worker and cache
  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      // A link like ?from=chat is still the same page.
      return cache.match(e.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        return fetch(e.request).then(function (res) {
          if (res && res.status === 200) cache.put(e.request, res.clone());
          return res;
        });
      });
    })
  );
});
