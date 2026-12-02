const CACHE='mi-futbol-shell-lab-photo-cp046';
const ASSETS=['./index.html','./assets/stadium.svg','./assets/stadium.webp','./assets/jersey.webp','./assets/jersey.svg','./assets/pitch.svg','./assets/ball.svg','./manifest.webmanifest','./icons/icon.svg','./src/style.css','./src/app.mjs','./src/domain.mjs','./src/history.mjs','./src/storage.mjs','./src/live.mjs','./src/backup.mjs','./src/maintenance.mjs','./src/ui-metrics.mjs','./src/pdf-rffm.mjs','./data/temporada-2026-2027.json','./vendor/pdfjs/pdf.min.mjs','./vendor/pdfjs/pdf.worker.min.mjs'];
const url=p=>new URL(p,self.registration.scope).href;
const allowed=new Set(ASSETS.map(url));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(url)))));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate'&&(r.url===self.registration.scope||r.url===url('./index.html'))){event.respondWith(caches.open(CACHE).then(c=>c.match(url('./index.html'))).then(x=>x??Response.error()));return}
 if(!allowed.has(r.url))return;
 event.respondWith(caches.open(CACHE).then(c=>c.match(r.url)).then(x=>x??Response.error()));
});
