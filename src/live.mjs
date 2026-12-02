export function createLive(input,profiles,existingRounds){
 const {round,date,opponent,venue,partMinutes,roster}=input;
 if(!Number.isInteger(round)||round<1||existingRounds.includes(round)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof opponent!=="string"||!opponent.trim()||!["home","away"].includes(venue)||!Number.isInteger(partMinutes)||partMinutes<1||partMinutes>90||!Array.isArray(roster))throw Error("Datos de partido incorrectos o jornada existente");
 const ids=new Set(),shirts=new Set(),known=new Set(profiles.map(p=>p.id));
 for(const p of roster){if((!known.has(p.playerId)&&!(p.unidentified===true&&p.playerId==='pending-dorsal:'+round+':'+p.dorsal))||ids.has(p.playerId)||!Number.isInteger(p.dorsal)||p.dorsal<1||shirts.has(p.dorsal)||typeof p.starter!=="boolean")throw Error("Convocatoria inválida");ids.add(p.playerId);shirts.add(p.dorsal)}
 if(roster.filter(p=>p.starter).length!==11)throw Error("Selecciona once titulares");
 return {round,date,opponent:opponent.trim(),venue,partMinutes,roster:roster.map(p=>({...p})),clock:{phase:"first",running:false,startedAt:null,accumulated:0},events:[],audit:[]};
}

export function liveClock(clock,now){
 if(!Number.isFinite(now)||!Number.isFinite(clock.accumulated)||clock.accumulated<0||clock.running&&(!Number.isFinite(clock.startedAt)||now<clock.startedAt))throw Error("Reloj incoherente; corrige la hora");
 return clock.accumulated+(clock.running?Math.floor((now-clock.startedAt)/1000):0)
}

export function changeClock(live,action,now,value){
 const c=live.clock;let next;
 if(action==="correct"){
  if(!Number.isInteger(value)||value<0||c.phase==="finished")throw Error("Corrección inválida");
  next={...c,accumulated:value,startedAt:c.running?now:null}
 }else{
  const time=liveClock(c,now);
  if(action==="start"&&!c.running&&["first","second"].includes(c.phase))next={...c,running:true,startedAt:now};
  else if(action==="pause"&&c.running)next={...c,running:false,startedAt:null,accumulated:time};
  else if(action==="halftime"&&c.phase==="first")next={phase:"break",running:false,startedAt:null,accumulated:time};
  else if(action==="second"&&c.phase==="break")next={phase:"second",running:true,startedAt:now,accumulated:live.partMinutes*60};
  else if(action==="finish"&&["first","second"].includes(c.phase))next={...c,phase:"finished",running:false,startedAt:null,accumulated:time};
  else throw Error("Transición no permitida");
 }
 return {...live,clock:next,audit:[...live.audit,{type:"clock",action,at:now,before:c,after:next}]}
}

export function projectLive(live){
 const roster=new Map(live.roster.map(p=>[p.playerId,p])), active=new Set(live.roster.filter(p=>p.starter).map(p=>p.playerId)), available=new Set(live.roster.filter(p=>!p.starter).map(p=>p.playerId)), played=new Set(active), dismissed=new Set(), yellow=new Map(), goals=new Map(), assists=new Map(), reds=new Map(), events=[];
 let gf=0,ga=0, lastMinute=-1;
 for(const e of live.events.filter(e=>!e.void).slice().sort((a,b)=>a.minute-b.minute||a.order-b.order)){
  if(!Number.isInteger(e.minute)||e.minute<0||e.minute<lastMinute)throw Error("Minuto inválido");lastMinute=e.minute;
  if(e.type==="substitutionGroup"){
   if(!Array.isArray(e.pairs)||!e.pairs.length)throw Error("Grupo vacío");
   const outs=new Set(),ins=new Set();
   for(const p of e.pairs){if(!active.has(p.out)||!available.has(p.in)||outs.has(p.out)||ins.has(p.in))throw Error("Cambio incompatible");outs.add(p.out);ins.add(p.in)}
   for(const p of e.pairs){active.delete(p.out);available.delete(p.in);active.add(p.in);played.add(p.in);events.push({id:e.id+":"+p.in,type:"substitution",minute:e.minute,order:events.length,out:p.out,in:p.in})}
  }else if(e.type==="goal"||e.type==="rivalGoal"){
   if(e.type==="goal"){gf++;if(e.scorer!==null){if(!active.has(e.scorer))throw Error("Goleador fuera del campo");goals.set(e.scorer,(goals.get(e.scorer)??0)+1)}
    if(e.assist!==null&&e.assist!=="none"){if(e.assist===e.scorer||!active.has(e.assist))throw Error("Asistencia incompatible");assists.set(e.assist,(assists.get(e.assist)??0)+1)}
   }else ga++;
  }else if(e.type==="yellow"||e.type==="dismissal"){
   if(!roster.has(e.player)||dismissed.has(e.player))throw Error("Tarjeta incompatible");
   if(e.type==="yellow"){const count=(yellow.get(e.player)??0)+1;if(count>1)throw Error("Segunda amarilla: registrar expulsión por doble amarilla");yellow.set(e.player,count)}
   else {if(e.reason==="doubleYellow"){if(yellow.get(e.player)!==1)throw Error("Falta primera amarilla");yellow.set(e.player,2)}dismissed.add(e.player);reds.set(e.player,1);active.delete(e.player);available.delete(e.player);events.push({id:e.id,type:"dismissal",minute:e.minute,order:events.length,player:e.player})}
  }else throw Error("Acción desconocida");
 }
 return {active:[...active],available:[...available],played:[...played],gf,ga,yellow,reds,goals,assists,events}
}

export function addLiveEvent(live,event,now){
 if(live.clock.phase==="finished"||!live.clock.running&&live.clock.phase!=="break")throw Error("Inicia el partido o registra cambios al descanso");
 if(live.clock.phase==="break"&&event.type!=="substitutionGroup")throw Error("Durante el descanso registra solo cambios");
 if(typeof event.id!=="string"||!event.id||live.events.some(e=>e.id===event.id))throw Error("Acción duplicada");
 const minute=live.clock.phase==="break"?live.partMinutes:Math.floor(liveClock(live.clock,now)/60);
 const next={...live,events:[...live.events,{...event,minute,order:live.events.length,at:now}]};projectLive(next);return next;
}

export function reviseLive(live,id,patch,now){
 const old=live.events.find(e=>e.id===id&&!e.void);if(!old)throw Error("Acción no localizada");
 const allowed=["minute","scorer","assist","void"];if(Object.keys(patch).some(k=>!allowed.includes(k)))throw Error("Corrección no permitida");
 if(("scorer"in patch||"assist"in patch)&&old.type!=="goal")throw Error("No es gol propio");
 const corrected={...old,...patch};const next={...live,events:live.events.map(e=>e.id===id?corrected:e),audit:[...live.audit,{type:"correction",at:now,before:old,after:corrected}]};projectLive(next);return next
}

export function finishLive(live,minutesForMatch){
 if(live.clock.phase!=="finished")throw Error("Finaliza el reloj primero");
 const p=projectLive(live),duration=live.partMinutes*2;
 if(live.clock.accumulated<duration*60)throw Error("Duración nominal no alcanzada. Revisa el reloj; no se puede asumir un partido completo.");
 const result=minutesForMatch({duration,players:live.roster.map(r=>r.playerId),starters:live.roster.filter(r=>r.starter).map(r=>r.playerId),lineupComplete:true,participationComplete:true,events:p.events});
 if(result.status!=="estimated")throw Error("Participación incoherente");
 const ownGoals=live.events.filter(e=>!e.void&&e.type==="goal");
 return {round:live.round,date:live.date,opponent:live.opponent,venue:live.venue,gf:p.gf,ga:p.ga,duration,source:"Registro personal",minutesStatus:"estimated",participation:live.roster.map(r=>({...r,played:p.played.includes(r.playerId),minutes:result.minutes[r.playerId],goals:ownGoals.some(e=>e.scorer===null)?null:p.goals.get(r.playerId)??0,assists:ownGoals.some(e=>e.assist===null)?null:p.assists.get(r.playerId)??0,yellow:p.yellow.get(r.playerId)??0,redRecorded:p.reds.get(r.playerId)??0})),substitutions:p.events.filter(e=>e.type==="substitution"),warnings:[],liveRecord:live}
}
