const CACHE = 'zuka-offline-v1';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/index.html', '/manifest.webmanifest', '/zuka-192.png', '/zuka-512.png']).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === 'navigate' ? caches.match('/index.html') : Response.error())))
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
