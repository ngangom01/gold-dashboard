/* Aurum service worker: opens instantly and works offline with the last saved data. */
const VERSION = 'aurum-v2';
const SHELL = ['./', 'index.html', 'app.js', 'vendor/chart.umd.js', 'fonts/fonts.css', 'manifest.webmanifest',
  'icon.svg', 'favicon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // live APIs go straight to the network
  const key = url.origin + url.pathname;                                        // ignore ?t= cache-busters
  if (/\/(fonts|vendor|icons)\//.test(url.pathname)) {                          // static files: cache first
    e.respondWith(caches.match(key).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(key, copy)); return res; })));
    return;
  }
  e.respondWith(fetch(req).then(res => {                                        // app + data: network first
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(key, copy)); }
    return res;
  }).catch(() => caches.match(key).then(hit => hit || caches.match(url.origin + url.pathname.replace(/[^/]*$/, '') ))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow('./')));
});
