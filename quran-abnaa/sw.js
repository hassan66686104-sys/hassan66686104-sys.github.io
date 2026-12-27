// يحدّث من الشبكة أولًا، ويعمل دون إنترنت من آخر نسخة محفوظة
const C='quran-abnaa-32',F=['./','index.html','style.css?v=32','app.js?v=32','extra.js?v=32','calendar.js?v=32','listen.js?v=32','goals.js?v=32','cloud.js?v=32','pics.js?v=32','data.js?v=32','cairo-ar.woff2','cairo-la.woff2','manifest.webmanifest','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('quran-abnaa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||Response.error())))});
