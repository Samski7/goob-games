// Eerst het net, anders de bewaarde kopie: zo werkt de app ook zonder internet.
const C='goobgame-1',own=['./','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(own)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\./.test(u.hostname)))return;
  e.respondWith(fetch(e.request).then(r=>{const k=r.clone();if(r.ok||r.type==='opaque')e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)));return r}).catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||Response.error()))});
