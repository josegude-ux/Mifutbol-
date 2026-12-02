import {openDB,readState,writeState,persistence} from './storage.mjs';
import {planImport,applyImport,summarizePlayers,mergeCollective,validateBatch,normalizedMatch} from './history.mjs';
import {createLive,liveClock,changeClock,projectLive,addLiveEvent,reviseLive,finishLive} from './live.mjs';
import {minutesForMatch} from './domain.mjs';
import {backupEnvelope,prepareRestore} from './backup.mjs';
import {pdfPages,parseRffmPages} from './pdf-rffm.mjs';
import {addProfile,reviseClosed,sealBackup,unsealBackup} from './maintenance.mjs';
import {normalizeName} from './pdf-rffm.mjs';
const main=document.querySelector('#main'), status=document.querySelector('#status');
const collective=await fetch('./data/temporada-2026-2027.json').then(r=>{if(!r.ok)throw Error('No se pudo leer temporada');return r.json()});
let state={team:collective.team,season:collective.season,profiles:[],matches:[],revision:0}, db, view='inicio', editor=false, pending=null;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
const btn=(label,fn)=>{const e=el('button',label);e.onclick=fn;return e};
const section=(heading)=>{const s=el('section');s.append(el('h2',heading));main.append(s);return s};
const say=t=>status.textContent=t;
try{db=await openDB();state=await readState(db)??state;say('LAB · Datos individuales solo en este dispositivo')}catch(e){say('Almacenamiento no disponible: '+e.message)}
const known=(n,missing)=>missing?(n?'~'+n+' (parcial)':'—'):n;
function table(s,headers,rows){const wrap=el('div',undefined,'scroll'),t=el('table'),h=el('tr');headers.forEach(x=>h.append(el('th',x)));t.append(h);rows.forEach(row=>{const r=el('tr');row.forEach(x=>{const c=el('td');if(x instanceof Node)c.append(x);else c.textContent=String(x);r.append(c)});t.append(r)});wrap.append(t);s.append(wrap)}
function showProfile(p){main.replaceChildren();const s=section(p.name);s.append(btn('Volver a plantilla',()=>{view='plantilla';render()}));const st=summarizePlayers(state).find(x=>x.id===p.id);table(s,['PJ','Tit.','Min. est.','Goles','Asist.','TA','TR'],[[st.played,st.starts,known(st.minutesKnown,st.minutesMissing),known(st.goalsKnown,st.goalsMissing),known(st.assistsKnown,st.assistsMissing),known(st.yellowKnown,st.yellowMissing),known(st.redKnown,st.redMissing)]]);table(s,['Jornada','Dorsal','Titular','Minutos','Goles'],state.matches.flatMap(m=>m.participation.filter(x=>x.playerId===p.id).map(x=>[m.round,x.dorsal,x.starter?'Sí':'No',x.minutes===null?'—':x.minutes,x.goals??'—'])))}
function render(){main.replaceChildren();
 if(view==='inicio'){const s=section(collective.team);s.append(el('p',collective.season+' · '+collective.competition+' · Grupo '+collective.group));const a=mergeCollective(collective.matches,state.matches),stats=el('div',undefined,'stats');for(const [k,v] of [['Partidos',a.length],['Puntos',a.reduce((n,m)=>n+(m.gf>m.ga?3:m.gf===m.ga?1:0),0)],['Victorias',a.filter(m=>m.gf>m.ga).length],['Goles a favor',a.reduce((n,m)=>n+m.gf,0)]]){const d=el('div');d.append(el('strong',v),el('span',k));stats.append(d)}s.append(stats,el('p','Base oficial inicial y resultados locales posteriores; datos individuales cargados localmente: '+state.matches.length));}
 else if(view==='partidos'){const s=section('Historial');table(s,['J','Fecha','Rival','Resultado','Revisión'],mergeCollective(collective.matches,state.matches).map(m=>[m.round,m.date,m.opponent,m.gf+'–'+m.ga,editor&&state.matches.some(x=>x.round===m.round&&x.liveRecord&&x.source==='Registro personal')?btn('Revisar',()=>renderClosed(m.round)):'—']));}
 else if(view==='directo'){renderLive();}
 else if(view==='plantilla'||view==='estadisticas'){const s=section(view==='plantilla'?'Plantilla':'Estadísticas individuales');const stats=summarizePlayers(state).sort((a,b)=>b.minutesKnown-a.minutesKnown);if(!stats.length)s.append(el('p','Sin datos individuales locales. Importa una base revisada en Más.'));else table(s,['Jugador','PJ','Tit.','Min. est.','G','A','TA','TR'],stats.map(p=>[btn(p.name,()=>showProfile(p)),p.played,p.starts,known(p.minutesKnown,p.minutesMissing),known(p.goalsKnown,p.goalsMissing),known(p.assistsKnown,p.assistsMissing),known(p.yellowKnown,p.yellowMissing),known(p.redKnown,p.redMissing)]));s.append(el('p','— desconocido; ~ parcial. Minutos reglamentarios estimados.','notice'));}
 else {const s=section('Configuración LAB');s.append(el('p','Modo consulta por defecto. El modo edición es un control de interfaz local, no una autenticación.'),btn(editor?'Volver a consulta':'Habilitar edición local',()=>{editor=!editor;pending=null;render()}),btn('Cambiar contraste',()=>document.body.classList.toggle('sun')),btn('Comprobar persistencia',async()=>{const p=await persistence();say(p.persisted?'Persistencia concedida':'Persistencia no concedida o no disponible. Conserva copias externas.')}));if(editor){renderProfileAdd();renderBackup();renderPdfImport();const x=section('Importar histórico revisado (JSON local)');x.append(el('p','Alternativa al importador experimental PDF. Ningún archivo sale del dispositivo.'));const file=el('input');file.type='file';file.accept='.json,application/json';file.onchange=async()=>{try{pending=JSON.parse(await file.files[0].text());const plan=planImport(state,pending);mergeCollective(collective.matches,[...state.matches,...plan.newMatches]);summary.textContent='Nuevas: '+plan.newMatches.length+' · Duplicadas: '+plan.duplicates.length+' · Conflictos: '+(plan.conflicts.length+plan.profileConflicts.length);save.disabled=!db||!!(plan.conflicts.length+plan.profileConflicts.length)}catch(e){pending=null;save.disabled=true;summary.textContent=e.message}};const summary=el('p','Selecciona un archivo.');const save=btn('Confirmar importación',async()=>{save.disabled=true;try{if(state.live)throw Error('Finaliza el partido en directo antes de importar');const next=applyImport(state,pending);if(next!==state)await persistNext(next);pending=null;say('Importación confirmada');render()}catch(e){say(e.message)}});save.disabled=true;x.append(file,summary,save);}}
}
document.querySelector('#nav').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b){view=b.dataset.view;pending=null;render()}});

let writing=false;
async function persistNext(next){
 if(!editor||!db||writing)throw Error('Edición o almacenamiento no disponible');
 if(next.revision!==state.revision+1)throw Error('Revisión local incorrecta');
 writing=true;try{state=await writeState(db,next,state.revision)}finally{writing=false}
}
function actionButton(label,fn){return btn(label,async()=>{if(writing)return;try{await fn();render()}catch(e){say(e.message)}})}
async function saveLive(live){await persistNext({...state,live,revision:state.revision+1});say('Guardado local')}
function selectOf(items){const s=el('select');for(const [v,label] of items){const o=el('option',label);o.value=v;s.append(o)}return s}
function fieldInput(type,value,label){const x=el('input');x.type=type;x.value=value;x.setAttribute('aria-label',label);return x}
const nameOf=id=>state.profiles.find(p=>p.id===id)?.name??'Pendiente';
async function downloadBackup(){const data=await sealBackup(backupEnvelope(state,new Date().toISOString()));const b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(b),a=el('a');a.href=url;a.download='mi-futbol-copia-privada.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function renderBackup(){
 const s=section('Copia privada completa');s.append(el('p','Contiene información nominal y partido en curso. Guarda únicamente en una ubicación privada.'),btn('Exportar copia',async()=>{try{await downloadBackup();say('Copia con SHA-256 preparada')}catch(e){say(e.message)}}));
 const file=fieldInput('file','','Selecciona copia privada');file.accept='.json,application/json';const info=el('p','Selecciona una copia para revisar');let prepared=null;
 const restore=actionButton('Sustituir por copia revisada',async()=>{if(state.live)throw Error('No restaures durante un partido');if(!prepared||!confirm('¿Sustituir el histórico local? Exporta antes una copia actual.'))return;await persistNext(prepareRestore(state,prepared,validateBatch,projectLive,mergeCollective,collective.matches));say('Copia restaurada')});restore.disabled=true;
 file.onchange=async()=>{prepared=null;restore.disabled=true;try{const raw=JSON.parse(await file.files[0].text());const candidate=await unsealBackup(raw,{allowLegacy:raw.version===1&&confirm('Copia antigua sin SHA-256. ¿Revisarla igualmente?')});const s=prepareRestore(state,candidate,validateBatch,projectLive,mergeCollective,collective.matches);prepared=candidate;info.textContent=s.matches.length+' jornadas · '+s.profiles.length+' perfiles · '+(s.live?'partido en curso':'sin partido en curso');restore.disabled=!db||!!state.live}catch(e){info.textContent=e.message}};
 s.append(file,info,restore)
}
function renderLive(){
 const s=section('Registro en directo · LAB');
 if(!editor){s.append(el('p','Activa edición local desde Más. No es autenticación.'));return}
 if(!db){s.append(el('p','Almacenamiento no disponible. Registro bloqueado.'));return}
 if(!state.live){
  const round=fieldInput('number',String(Math.max(0,...mergeCollective(collective.matches,state.matches).map(m=>m.round))+1),'Jornada'), date=fieldInput('date',new Date().toISOString().slice(0,10),'Fecha'), opponent=fieldInput('text','','Rival'), venue=selectOf([['home','Local'],['away','Visitante']]), duration=fieldInput('number','45','Minutos por parte');
  s.append(el('p','Jornada, fecha, rival, local/visitante y minutos por parte'),round,date,opponent,venue,duration,el('h3','Convocatoria y titulares'));
  const controls=state.profiles.map(p=>{const line=el('div',undefined,'row'),shirt=fieldInput('number','','Dorsal de '+p.name),role=selectOf([['no','No convocado'],['starter','Titular'],['bench','Suplente']]);line.append(el('span',p.name),shirt,role);s.append(line);return {p,shirt,role}});
  s.append(actionButton('Preparar encuentro',async()=>{const roster=controls.filter(c=>c.role.value!=='no').map(c=>({playerId:c.p.id,dorsal:Number(c.shirt.value),starter:c.role.value==='starter'}));await saveLive(createLive({round:Number(round.value),date:date.value,opponent:opponent.value,venue:venue.value,partMinutes:Number(duration.value),roster},state.profiles,mergeCollective(collective.matches,state.matches).map(m=>m.round)))}));return
 }
 const l=state.live,p=projectLive(l),clock=el('h2','', 'clock');clock.id='live-clock';const update=()=>{try{const t=liveClock(state.live.clock,Date.now());clock.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}catch(e){clock.textContent='Reloj pendiente de corregir'}};update();
 s.append(el('p','J'+l.round+' · '+l.opponent),el('h2',p.gf+' – '+p.ga),clock,el('p',l.clock.phase));
 const clockAction=(label,action)=>actionButton(label,()=>saveLive(changeClock(l,action,Date.now())));
 const toolbar=el('div',undefined,'row');
 if(l.clock.phase==='break')toolbar.append(clockAction('Segunda parte','second'));
 else if(l.clock.phase!=='finished'){toolbar.append(clockAction(l.clock.running?'Pausa':'Iniciar',l.clock.running?'pause':'start'));if(l.clock.phase==='first')toolbar.append(clockAction('Descanso','halftime'));toolbar.append(clockAction('Finalizar reloj','finish'))}
 if(l.clock.phase!=='finished')toolbar.append(actionButton('Corregir reloj',async()=>{const raw=prompt('Tiempo transcurrido en segundos');if(raw!==null&&raw.trim())await saveLive(changeClock(l,'correct',Date.now(),Number(raw)))}));
 s.append(toolbar);
 const id=()=>crypto.randomUUID?.()??String(Date.now())+'-'+Math.random().toString(36).slice(2);
 const add=(e,at=Date.now())=>saveLive(addLiveEvent(l,{id:id(),...e},at));
 const options=ids=>ids.map(id=>[id,l.roster.find(r=>r.playerId===id).dorsal+' · '+nameOf(id)]);
 if(l.clock.running){
  const actions=el('div',undefined,'row');actions.append(actionButton('GOL',()=>add({type:'goal',scorer:null,assist:null})),actionButton('GOL RIVAL',()=>add({type:'rivalGoal'})));s.append(actions);
  const cardPlayer=selectOf(options(l.roster.map(x=>x.playerId))),cardType=selectOf([['yellow','Amarilla'],['direct','Roja directa'],['doubleYellow','Segunda amarilla y expulsión']]);s.append(cardPlayer,cardType,actionButton('Registrar tarjeta',()=>add(cardType.value==='yellow'?{type:'yellow',player:cardPlayer.value}:{type:'dismissal',player:cardPlayer.value,reason:cardType.value})));
 }
 if(l.clock.running||l.clock.phase==='break'){
  const group=section('Cambios simultáneos');let pairs=[],firstAt=null;
  const out=selectOf(options(p.active)),incoming=selectOf(options(p.available)),display=el('p','Ningún cambio pendiente');
  group.append(out,incoming,btn('Añadir pareja',()=>{if(!out.value||!incoming.value||pairs.some(x=>x.out===out.value||x.in===incoming.value)){say('Pareja inválida o duplicada');return}if(firstAt===null)firstAt=Date.now();pairs.push({out:out.value,in:incoming.value});display.textContent=pairs.map(x=>nameOf(x.out)+' → '+nameOf(x.in)).join(' / ')}),display,btn('Vaciar grupo',()=>{pairs=[];firstAt=null;display.textContent='Ningún cambio pendiente'}),actionButton('Confirmar cambios',()=>add({type:'substitutionGroup',pairs},firstAt??Date.now())));
 }
 const review=section('Revisión y acciones');
 for(const e of l.events.filter(e=>!e.void).slice().reverse()){
  const line=el('div');line.append(el('p',e.minute+' min · '+e.type+(e.scorer?' · '+nameOf(e.scorer):'')));
  if(e.type==='goal'){const scorer=selectOf([['','Pendiente'],...options(l.roster.map(r=>r.playerId))]),assist=selectOf([['','Pendiente'],['none','Sin asistencia confirmada'],...options(l.roster.map(r=>r.playerId))]);scorer.value=e.scorer??'';assist.value=e.assist??'';line.append(scorer,assist,actionButton('Guardar goleador y asistencia',()=>saveLive(reviseLive(l,e.id,{scorer:scorer.value||null,assist:assist.value||null},Date.now()))))}
  const minute=fieldInput('number',String(e.minute),'Minuto corregido');line.append(minute,actionButton('Corregir minuto',()=>saveLive(reviseLive(l,e.id,{minute:Number(minute.value)},Date.now()))),actionButton('Anular acción',()=>saveLive(reviseLive(l,e.id,{void:true},Date.now()))));review.append(line)
 }
 if(l.clock.phase==='finished')review.append(actionButton('Confirmar partido en historial',async()=>{if(!confirm('¿Confirmar el partido revisado?'))return;const m=finishLive(l,minutesForMatch);mergeCollective(collective.matches,[...state.matches,m]);await persistNext({...state,live:null,matches:[...state.matches,m],revision:state.revision+1});say('Partido guardado en historial')}));
}
setInterval(()=>{const c=document.querySelector('#live-clock');if(c&&state.live){try{const t=liveClock(state.live.clock,Date.now());c.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}catch{c.textContent='Reloj pendiente de corregir'}}},500);

render();

function renderPdfImport(){
 const s=section('Importar actas RFFM · experimental');
 s.append(el('p','Lectura local por lotes. La detección de tarjetas y alineaciones aún no está homologada. Revisa todos los datos antes de guardar. Ningún PDF sale del dispositivo.','notice'));
 const file=fieldInput('file','','Selecciona actas PDF');file.accept='.pdf,application/pdf';file.multiple=true;
 const log=el('div'),preview=el('div');let batch=null,processing=false;
 const approval=el('input');approval.type='checkbox';approval.setAttribute('aria-label','He revisado los datos de las actas y las incidencias');
 const confirmText=el('label',' He revisado los datos y las incidencias.');confirmText.prepend(approval);
 const save=actionButton('Confirmar nuevas jornadas revisadas',async()=>{
  if(!batch||!approval.checked||processing||state.live||batch.matches.some(m=>!m.opponent?.trim()))throw Error('Revisión pendiente, rival sin identificar o partido en curso');
  const next=applyImport(state,batch);mergeCollective(collective.matches,next.matches);
  if(next!==state)await persistNext(next);say('Actas confirmadas')
 });save.disabled=true;
 approval.onchange=()=>{save.disabled=!batch||!approval.checked||processing||!db||!!state.live};
 const read=btn('Leer PDFs seleccionados',async()=>{
  if(processing||writing)return;processing=true;read.disabled=true;file.disabled=true;save.disabled=true;batch=null;approval.checked=false;log.replaceChildren();preview.replaceChildren();
  const snapshotRevision=state.revision,selected=[...file.files];
  const profiles=new Map(state.profiles.map(p=>[p.id,p])),matches=new Map(),blocked=new Set();
  try{
   if(!selected.length||selected.length>20)throw Error('Selecciona de 1 a 20 PDFs');
   for(const f of selected){
    try{
     const candidate=parseRffmPages(await pdfPages(f),{team:state.team,season:state.season,profiles:[...profiles.values()],duration:90},minutesForMatch,()=>crypto.randomUUID());
     const m=candidate.matches[0],existing=matches.get(m.round);
     if(blocked.has(m.round)){log.append(el('p','J'+m.round+' omitida: conflicto previo'));continue}
     const old=state.matches.find(x=>x.round===m.round);
     const official=collective.matches.find(x=>x.round===m.round);
     if(!m.opponent&&official)m.opponent=official.opponent;
     if(old&&normalizedMatch(old)===normalizedMatch(m)){log.append(el('p','J'+m.round+' copia ya incorporada; omitida'));continue}
     if(old||official&&(official.gf!==m.gf||official.ga!==m.ga)){
      blocked.add(m.round);matches.delete(m.round);log.append(el('p','J'+m.round+' ya existe o presenta conflicto. No se sustituye.'));continue
     }
     if(existing){if(normalizedMatch(existing)===normalizedMatch(m)){log.append(el('p','J'+m.round+' copia duplicada omitida'));continue}
      matches.delete(m.round);blocked.add(m.round);log.append(el('p','J'+m.round+' dos versiones diferentes: ambas omitidas'));continue}
     candidate.profiles.forEach(p=>profiles.set(p.id,p));matches.set(m.round,m);
     if(!m.opponent&&official)m.opponent=official.opponent;
     log.append(el('p','J'+m.round+' · '+m.gf+'–'+m.ga+' · '+m.participation.length+' convocados · '+m.warnings.length+' incidencias'));
    }catch(e){log.append(el('p','Documento omitido: '+e.message,'notice'))}
   }
   for(const m of matches.values()){
    const item=el('section');item.append(el('h3','J'+m.round+' · '+m.date+' · '+m.gf+'–'+m.ga));const opp=fieldInput('text',m.opponent??'','Rival');opp.onchange=()=>{m.opponent=opp.value.trim();approval.checked=false;save.disabled=true};item.append(opp);
    table(item,['Dorsal','Jugador','Tit.','Min.','G','TA','TR'],m.participation.map(p=>[p.dorsal,profiles.get(p.playerId).name,p.starter?'Sí':'No',p.minutes??'—',p.goals??'—',p.yellow??'—',p.redRecorded??'—']));
    for(const w of m.warnings)item.append(el('p','Revisar: '+JSON.stringify(w),'notice'));preview.append(item);
   }
   if(state.revision!==snapshotRevision||!editor)throw Error('El estado ha cambiado durante la lectura; vuelve a seleccionar los PDFs');
   if(matches.size){
    const used=new Set([...matches.values()].flatMap(m=>m.participation.map(p=>p.playerId)));
    batch={schemaVersion:1,team:state.team,season:state.season,profiles:[...profiles.values()].filter(p=>used.has(p.id)),matches:[...matches.values()].sort((a,b)=>a.round-b.round)};
    validateBatch(batch);planImport(state,batch);
    log.append(el('p','Listas para revisión: '+matches.size+'. No se sobrescriben jornadas anteriores.'));
   }else log.append(el('p','No hay jornadas nuevas válidas.'));
  }catch(e){batch=null;log.append(el('p',e.message,'notice'))}finally{processing=false;read.disabled=false;file.disabled=false;save.disabled=true}
 });
 file.onchange=()=>{batch=null;approval.checked=false;save.disabled=true;log.replaceChildren();preview.replaceChildren()};
 s.append(file,read,log,preview,confirmText,save)
}

if('serviceWorker'in navigator&&window.isSecureContext){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'all'}).then(reg=>{
  if(reg.waiting)say('Actualización LAB pendiente; no se fuerza activación.');
 }).catch(()=>say('Modo offline no disponible; conserva una copia privada.'));
}

function renderProfileAdd(){
 const s=section('Alta manual de jugador');const n=fieldInput('text','','APELLIDOS, NOMBRE');
 s.append(n,actionButton('Añadir jugador',async()=>{await persistNext(addProfile(state,{id:crypto.randomUUID(),name:n.value},normalizeName));say('Perfil creado localmente')}));
}
function renderClosed(round){
 main.replaceChildren();
 const m=state.matches.find(x=>x.round===round);
 const s=section('Revisión de partido cerrado · J'+round);
 s.append(btn('Volver a partidos',()=>{view='partidos';render()}));
 if(!editor||state.live||!m?.liveRecord||m.source!=='Registro personal'){s.append(el('p','Edición no disponible. Las actas originales no se modifican.'));return}
 s.append(el('p','Marcador actual '+m.gf+'–'+m.ga+' · Revisiones: '+(m.previousRevisions?.length??0)));
 const reason=fieldInput('text','','Motivo obligatorio de corrección');
 s.append(reason);
 const opts=[['','Pendiente'],...m.liveRecord.roster.map(p=>[p.playerId,p.dorsal+' · '+nameOf(p.playerId)])];
 function correction(e,patch){return async()=>{if(!confirm('Recalcular estadísticas y conservar la revisión anterior'))return;await persistNext(reviseClosed(state,round,e.id,patch(),Date.now(),reason.value,reviseLive,finishLive,minutesForMatch,mergeCollective,collective.matches));say('Corrección guardada');renderClosed(round)}}
 function control(label,fn){return btn(label,async()=>{if(writing)return;try{await fn()}catch(e){say(e.message)}})}
 for(const e of m.liveRecord.events.filter(e=>!e.void)){
  const row=el('section');row.append(el('p',e.minute+' min · '+e.type));
  const min=fieldInput('number',String(e.minute),'Minuto corregido');
  row.append(min,control('Corregir minuto',correction(e,()=>({minute:Number(min.value)}))));
  if(e.type==='goal'){const scorer=selectOf(opts),assist=selectOf([['none','Sin asistencia confirmada'],...opts]);scorer.value=e.scorer??'';assist.value=e.assist??'';row.append(scorer,assist,control('Corregir goleador y asistencia',correction(e,()=>({scorer:scorer.value||null,assist:assist.value||null}))))}
  row.append(control('Anular acción',correction(e,()=>({void:true}))));s.append(row)
 }
}
