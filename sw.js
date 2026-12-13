// يخلي التطبيق يفتح حتى لو النت ضعيف: يجيب الصفحة من النت الأول، ولو مفيش نت يفتح آخر نسخة محفوظة.
// ويستقبل الإشعارات والتطبيق مقفول (Web Push).
var CACHE = 'mishwar-v3', PUSH = 'mishwar-push';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'config.js']); }).catch(function () {}));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== PUSH; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // the Google Sheet always goes to the network
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok && res.type === 'basic') { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || (r.mode === 'navigate' ? caches.match('./') : Response.error()); });
  }));
});

// الشيت بيبعت «تنبيه» فاضي، فنسأله عن الرسائل الجديدة اللي تخص الجهاز ده ونعرضها
self.addEventListener('push', function (e) { e.waitUntil(onPush(e)); });
function onPush(e) {
  var cfg = null, data = null;
  try { data = e.data ? e.data.json() : null; } catch (x) { data = null; }
  return caches.open(PUSH).then(function (c) { return c.match('push-cfg'); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; })
    .then(function (c) {
      cfg = c;
      if (data && data.title) return [data];
      if (!cfg || !cfg.url || !cfg.id) return [];
      return fetch(cfg.url + (cfg.url.indexOf('?') < 0 ? '?' : '&') + 'action=inbox&id=' + encodeURIComponent(cfg.id) + '&t=' + Date.now())
        .then(function (r) { return r.json(); })
        .then(function (j) { return j && j.ok && Array.isArray(j.notes) ? j.notes : []; })
        .catch(function () { return []; });
    })
    .then(function (notes) {
      var url = new URL((cfg && cfg.home) || './', self.registration.scope).href;
      if (notes.length) return Promise.all(notes.slice(-4).map(function (n) { return show(n, url); }));
      // لازم يظهر إشعار مع كل تنبيه، فلو الرسالة اتعرضت قبل كده نسيبها، ولو لأ نكتب رسالة عامة
      return self.registration.getNotifications().then(function (ns) {
        if (!ns.length) return show({ id: 'mishwar-new', title: 'مشوار', body: 'وصلتك رسالة جديدة من المدرسة. افتح التطبيق عشان تشوفها.' }, url);
      });
    });
}
function show(n, url) {
  return self.registration.showNotification(n.title || 'مشوار', { body: n.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: n.id || 'mishwar', lang: 'ar', dir: 'rtl', data: { url: url } });
}

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) return cs[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
