// الفصل الذكي: offline cache. Pages (HTML) are network-first so a new version and
// private import links (#roster=...) always load the latest code; other files are cache-first.
const CACHE = 'smart-classroom-v104'
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png?v=5']).catch(() => {})).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => clients.claim())
))
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(req.url)) {
    e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(req); const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r }).catch(() => hit || Response.error()); return hit || net }))
    return
  }
  if (!req.url.startsWith(self.location.origin)) return
  const isPage = req.mode === 'navigate' || req.destination === 'document'
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      if (isPage) {
        try { const r = await fetch(req, { cache: 'no-store' }); if (r.ok) cache.put(req, r.clone()); return r }
        catch { return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error() }
      }
      const hit = await cache.match(req)
      const net = fetch(req).then((r) => { if (r.ok) cache.put(req, r.clone()); return r }).catch(() => hit)
      return hit || net
    })
  )
})
