// يخزّن الملفات للعمل بدون إنترنت. غيّر رقم النسخة عند أي تحديث.
var V = 'sqs-v16', ROOT = ['./', 'index.html', 'studio.css', 'js/fonts.js', 'js/mdi.js', 'js/icons2.js', 'js/doc.js', 'js/trades.js', 'js/tpl2.js', 'js/app.js', 'manifest.webmanifest', 'assets/logo.png', 'assets/play.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(ROOT); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (r) {
    return r || fetch(e.request).then(function (n) { var cp = n.clone(); if (n.ok) caches.open(V).then(function (c) { c.put(e.request, cp); }); return n; });
  }));
});
