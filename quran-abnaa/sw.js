// يحدّث من الشبكة أولًا، ويعمل دون إنترنت من آخر نسخة محفوظة
const C='quran-abnaa-36',F=['./','index.html','style.css?v=34','app.js?v=36','extra.js?v=34','calendar.js?v=34','listen.js?v=34','goals.js?v=34','cloud.js?v=34','pics.js?v=34','data.js?v=34','cairo-ar.woff2','cairo-la.woff2','manifest.webmanifest','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('quran-abnaa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||Response.error())))});
