const V = 'apps-v4';
const API = 'https://api.alquran.cloud/v1/page/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(['/', '/quranR.html', '/about.html', '/manifest-about.json', '/manifest.json', '/manifest-words.json', '/icon-192.png', '/icon-512.png', '/icon-words-192.png', '/icon-words-512.png'].map(x => c.add(x).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range') || u.hostname.includes('everyayah.com')) return;
  if (r.mode === 'navigate') {
    // الصفحة: الإنترنت أولاً، وإن لم يتوفر فالنسخة المحفوظة
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match(u.pathname.includes('quran') ? '/quranR.html' : '/'))));
    return;
  }
  // الباقي (السور، الخطوط، الأيقونات): المحفوظ أولاً
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
    return res;
  })));
});

// تحميل كل صفحات المصحف (604) في الخلفية لتعمل أوفلاين
self.addEventListener('message', e => {
  if (e.data !== 'prefetch') return;
  e.waitUntil((async () => {
    const c = await caches.open(V);
    let n = 1;
    const worker = async () => {
      while (n <= 604) {
        const p = n++, url = API + p + '/quran-tajweed';
        if (await c.match(url)) continue;
        try { const res = await fetch(url); if (res.ok) await c.put(url, res); } catch (err) {}
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  })());
});
