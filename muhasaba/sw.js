const CACHE = 'muhasaba-v16';
const ASSETS = ['./','./index.html','./style.css','./app.js','./adhkar-data.js','./manifest.webmanifest','./icon-192.png','./icon-180.png','./icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(()=>self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (err) { return; }
  if (u.hostname.indexOf('aladhan.com') >= 0) {
    e.respondWith(fetch(req).then(r => { const cl = r.clone(); caches.open(CACHE).then(c => c.put(req, cl)); return r; }).catch(() => caches.match(req)));
    return;
  }
  if (u.pathname.indexOf('manifest.json') >= 0) {
    e.respondWith(fetch(req).then(r => { const cl = r.clone(); caches.open(CACHE).then(c => c.put(req, cl)); return r; }).catch(() => caches.match(req)));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && r.ok && u.origin === location.origin) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(req, cl)); }
    return r;
  }).catch(() => hit)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./index.html');
  }));
});
