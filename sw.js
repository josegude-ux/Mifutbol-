const CACHE='mi-futbol-shell-lab-directory-cp068';
const ASSETS=['./index.html','./assets/stadium.svg','./assets/stadium.webp','./assets/jersey.webp','./assets/jersey.svg','./assets/pitch.svg','./assets/ball.svg','./manifest.webmanifest','./icons/icon.svg','./src/style.css','./src/app.mjs','./src/domain.mjs','./src/history.mjs','./src/storage.mjs','./src/live.mjs','./src/backup.mjs','./src/maintenance.mjs','./src/ui-metrics.mjs','./src/pdf-rffm.mjs','./data/temporada-2026-2027.json','./vendor/pdfjs/pdf.min.mjs','./vendor/pdfjs/pdf.worker.min.mjs'];
const url=p=>new URL(p,self.registration.scope).href;
const allowed=new Set(ASSETS.map(url));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(p=>new Request(url(p),{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 if(r.mode==='navigate'&&(r.url===self.registration.scope||r.url===url('./index.html'))){event.respondWith(caches.open(CACHE).then(c=>c.match(url('./index.html'))).then(x=>x??Response.error()));return}
 if(!allowed.has(r.url))return;
 event.respondWith(caches.open(CACHE).then(c=>c.match(r.url)).then(x=>x??Response.error()));
});

// CP050: only the dedicated, uncached recovery page may request activation.
const VERSION='CP068';
const readUpdateState=()=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('mi-futbol-lab-v1',1);
 r.onupgradeneeded=()=>r.transaction.abort();r.onblocked=()=>reject(Error('Histórico bloqueado'));r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result;try{const tx=db.transaction('state','readonly'),q=tx.objectStore('state').get('current');tx.oncomplete=()=>{db.close();resolve(q.result??null)};tx.onabort=tx.onerror=()=>{db.close();reject(Error('Histórico no disponible'))}}catch(e){db.close();reject(e)}}
});
async function scopedWindows(){return (await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(self.registration.scope))}
self.addEventListener('message',event=>{
 const port=event.ports?.[0];if(!port)return;
 if(event.data?.type==='MI_FUTBOL_VERSION'){port.postMessage({ok:true,version:VERSION});return}
 if(event.data?.type!=='MI_FUTBOL_ACTIVATE')return;
 event.waitUntil((async()=>{
  try{
   const source=event.source, expected=url('./actualizar.html');
   if(!source?.url||source.url.split(/[?#]/)[0]!==expected){port.postMessage({ok:false,reason:'Usa la página de actualización.'});return}
   const sole=async()=>{const a=await scopedWindows();return a.length===1&&a[0].id===source.id};
   if(!await sole()){port.postMessage({ok:false,reason:'Cierra las demás ventanas de MI FÚTBOL.'});return}
   const state=await readUpdateState();
   if(state?.live){port.postMessage({ok:false,reason:'Partido pendiente: termina y guarda el encuentro.'});return}
   if(!await sole()){port.postMessage({ok:false,reason:'Se ha abierto otra ventana. Ciérrala.'});return}
   await self.skipWaiting();port.postMessage({ok:true,version:VERSION})
  }catch{port.postMessage({ok:false,reason:'No se pudo verificar el histórico. No se activa la actualización.'})}
 })())
});
