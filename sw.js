/* بوتيك برو — Service Worker
   بيخلي البرنامج يفتح ويعمل أوف لاين بعد أول زيارة،
   وملف الترخيص shops.json بيتجلب من النت الأول، ولو النت واطي بيتقرأ من آخر نسخة متخزنة. */
const CACHE = 'sm-pro-v7';
const PRECACHE = ['./', './index.html', './owner-console.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ملف الترخيص: النت الأول — ولو فشل آخر نسخة متخزنة
  if (url.pathname.endsWith('/shops.json') || url.hostname === 'raw.githubusercontent.com') {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then(m => m || new Response(JSON.stringify({ version: 2, shops: [] }), { headers: { 'Content-Type': 'application/json' } })))
    );
    return;
  }

  // صفحات البرنامج والملفات الثابتة: النت الأول مع الرجوع للكاش عند الفشل
  if (req.mode === 'navigate' || (url.origin === location.origin && (url.pathname.endsWith('.html') || url.pathname === '/' || url.pathname.endsWith('/')))) {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || caches.match('./index.html')))
    );
    return;
  }

  // باقي الطلبات (خطوط، أصول نفس الموقع): الكاش أولًا ثم النت
  e.respondWith(
    caches.match(req).then(m => m || fetch(req).then(res => {
      if (res && res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => m))
  );
});
