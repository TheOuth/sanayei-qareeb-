/* ينهي أي Service Worker قديم من نسخة Flutter كان مسجلًا على /sanayei/ ويمسح كاشه،
   ليظهر الموقع الجديد فورًا. (النسخة القديمة الاحتياطية لها worker خاص داخل /sanayei/classic/) */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try { var ks = await caches.keys(); await Promise.all(ks.map(function (k) { return caches.delete(k); })); } catch (x) { /* ignore */ }
    try { await self.registration.unregister(); } catch (x) { /* ignore */ }
    try { var cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(function (c) { try { c.navigate(c.url); } catch (x) { /* ignore */ } }); } catch (x) { /* ignore */ }
  })());
});
self.addEventListener('fetch', function () { /* لا اعتراض: الطلبات تذهب للشبكة */ });
