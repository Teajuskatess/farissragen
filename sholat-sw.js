const C='sholat-v2';
const FILES=['sholat.html','asset/app.js','asset/sholat.webmanifest','asset/icon-192.png','asset/icon-512.png','asset/icon-maskable.png','asset/icon-apple.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('sholat-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// jaringan dulu, cache bila offline
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const own=u.origin===location.origin&&FILES.some(f=>u.pathname.endsWith('/'+f));
  if(e.request.method!=='GET'||!(own||u.hostname.startsWith('fonts.')))return;
  e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('sholat.html'))});
