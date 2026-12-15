const CACHE = 'zuka-offline-v2';
const IMG_CACHE = 'zuka-media-v1';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/zuka-192.png', '/zuka-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname.includes('supabase.co') && url.pathname.includes('/storage/v1/object/')) {
    e.respondWith(
      caches.open(IMG_CACHE).then((cache) =>
        cache.match(e.request).then((hit) => {
          const net = fetch(e.request).then((res) => { if (res && res.status === 200) cache.put(e.request, res.clone()); return res; }).catch(() => hit);
          return hit || net;
        })
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => { if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/index.html', copy)).catch(() => {}); } return res; })
        .catch(() => caches.match('/index.html').then((hit) => hit || caches.match('/')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => { if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); } return res; }).catch(() => hit);
      return hit || net;
    })
  );
});

self.addEventListener('push', (event) => {
  let data = { title: 'ZUKA', body: 'New notification', url: '/' };
  if (event.data) { try { data = { ...data, ...event.data.json() }; } catch { data.body = event.data.text(); } }
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: '/zuka-192.png', badge: '/zuka-192.png', actions: data.actions || [], data: { url: data.url || '/' } }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if (c.url.includes(self.location.origin) && 'focus' in c) { c.navigate(targetUrl); return c.focus(); } }
    if (clients.openWindow) return clients.openWindow(targetUrl);
  }));
});
