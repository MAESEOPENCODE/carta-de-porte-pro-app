/* Carta de Porte Pro - service worker: solo la app, nunca Supabase ni PDF */
var CACHE = 'carta-porte-pro-v1.10.1';
var SHELL = ['./', './index.html', './manifest.webmanifest',
  './icons/apple-touch-icon.png', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  /* Nunca cachear: subidas/descargas de Supabase, PDF, ni peticiones no GET */
  if (e.request.method !== 'GET' || url.hostname.indexOf('supabase.co') >= 0 ||
      /\.pdf($|\?)/i.test(url.pathname + url.search)) return;
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (resp) {
      var copy = resp.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return resp;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true })
        .then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
