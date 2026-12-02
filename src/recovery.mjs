// Network-only bridge, deliberately absent from the service-worker asset list.
const status=document.querySelector('#recovery-status'),check=document.querySelector('#recovery-check'),apply=document.querySelector('#recovery-apply');
let reg=null,busy=false;
const say=t=>status.textContent=t;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function message(worker,data,timeout=4000){return new Promise((resolve,reject)=>{if(!worker){reject(Error('Service worker no disponible'));return}const ch=new MessageChannel(),timer=setTimeout(()=>{ch.port1.close();reject(Error('La versión anterior no admite activación directa.'))},timeout);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data)};try{worker.postMessage(data,[ch.port2])}catch(e){clearTimeout(timer);ch.port1.close();reject(e)}})}
async function settle(){for(let i=0;i<80&&reg?.installing;i++)await wait(250)}
async function findUpdate(){
 if(busy)return;busy=true;check.disabled=apply.disabled=true;say('Comprobando y descargando la versión…');
 try{
  if(!('serviceWorker'in navigator)||!window.isSecureContext)throw Error('Navegador sin actualización segura.');
  reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  await reg.update();await settle();
  if(reg.installing)throw Error('Descarga todavía pendiente. Comprueba de nuevo.');
  if(reg.waiting){say('Actualización lista. Pulsa Actualizar aplicación cuando hayas guardado todo.');apply.disabled=false}
  else {try{const v=await message(reg.active,{type:'MI_FUTBOL_VERSION'});say('Versión activa: '+v.version+'. Ya puedes volver a MI FÚTBOL.')}catch{say('Sin actualización compatible preparada. Conserva tus datos y vuelve a comprobar con conexión.')}}
 }catch(e){say('No se pudo preparar la actualización. '+e.message+' Se conserva la versión anterior.')}
 finally{busy=false;check.disabled=false}
}
check.onclick=findUpdate;
apply.onclick=async()=>{
 if(busy||!reg?.waiting)return;busy=true;check.disabled=apply.disabled=true;say('Comprobando partido e histórico…');
 try{
  const result=await message(reg.waiting,{type:'MI_FUTBOL_ACTIVATE'},15000);
  if(!result.ok){say(result.reason);return}
  // Do not navigate until the requested worker actually controls this page.
  for(let i=0;i<80;i++){
   try{const active=await message(navigator.serviceWorker.controller,{type:'MI_FUTBOL_VERSION'},500);if(active.ok&&active.version===result.version){location.replace('./index.html');return}}catch{}
   await wait(250)
  }
  say('Activación pendiente. Vuelve a abrir MI FÚTBOL cuando se complete.')
 }catch(e){say(e.message+' No se ha forzado la actualización.')}
 finally{busy=false;check.disabled=false;apply.disabled=!reg?.waiting}
};
findUpdate();
