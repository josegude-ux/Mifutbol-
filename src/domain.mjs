export function minutesForMatch({duration=90,players=[],starters=[],lineupComplete=false,participationComplete=false,events=[],allowReentry=false}={}) {
  if(!Number.isInteger(duration)||duration<1) throw Error("Invalid duration");
  if(!Array.isArray(players)||new Set(players).size!==players.length) throw Error("Invalid players");
  const unknown=()=>({status:"unknown",minutes:Object.fromEntries(players.map(p=>[p,null])),issues:["Incomplete lineup or participation"]});
  if(!lineupComplete||!participationComplete) return unknown();
  const ids=new Set(players), active=new Map(), exited=new Set(), excluded=new Set(), minutes=Object.fromEntries(players.map(p=>[p,0])), issues=[];
  if(starters.length!==11||new Set(starters).size!==11||starters.some(p=>!ids.has(p))) return unknown();
  for(const p of starters) active.set(p,0);
  let expected=11*duration;
  function close(p,t){minutes[p]+=t-active.get(p);active.delete(p);exited.add(p);}
  const relevant=events.filter(e=>["substitution","dismissal"].includes(e.type)&&!e.void);
  if(relevant.some(e=>!Number.isFinite(e.minute)||e.minute<0)) return unknown();
  for(const e of relevant.slice().sort((a,b)=>a.minute-b.minute||(a.order??0)-(b.order??0))){
    const t=Math.min(duration,e.minute);
    if(e.type==="substitution"){
      if(!active.has(e.out)||!ids.has(e.in)||active.has(e.in)||excluded.has(e.in)||(!allowReentry&&exited.has(e.in))){issues.push("Invalid substitution: "+e.id);continue;}
      close(e.out,t);active.set(e.in,t);
    }else{
      if(!ids.has(e.player)||excluded.has(e.player)){issues.push("Invalid dismissal: "+e.id);continue;}
      excluded.add(e.player);
      if(active.has(e.player)){close(e.player,t);expected-=duration-t;}
    }
  }
  if(issues.length)return {status:"conflict",minutes:Object.fromEntries(players.map(p=>[p,null])),issues};
  for(const [p,start] of active)minutes[p]+=duration-start;
  const total=Object.values(minutes).reduce((a,b)=>a+b,0);
  return {status:"estimated",minutes,total,expected,issues:total===expected?[]:["Minutes imbalance"]};
}

export function elapsed(clock,now){
  if(!Number.isFinite(now))throw Error("Invalid timestamp");
  const delta=clock.running?now-clock.startedAt:0;
  if(!Number.isFinite(delta)||delta<0)return {seconds:clock.accumulated,warning:"Clock changed"};
  return {seconds:clock.accumulated+Math.floor(delta/1000),warning:null};
}

export function clockTransition(clock,action,now,partMinutes=45){
  const read=elapsed(clock,now);
  if(read.warning&&action!=="reset")throw Error(read.warning);
  if(action==="start"&&!clock.running&&["first","second"].includes(clock.phase))return {...clock,running:true,startedAt:now};
  if(action==="pause"&&clock.running)return {...clock,running:false,startedAt:null,accumulated:read.seconds};
  if(action==="halftime"&&clock.phase==="first")return {phase:"break",running:false,startedAt:null,accumulated:read.seconds};
  if(action==="second"&&clock.phase==="break")return {phase:"second",running:true,startedAt:now,accumulated:partMinutes*60};
  if(action==="finish"&&["first","second"].includes(clock.phase))return {...clock,phase:"finished",running:false,startedAt:null,accumulated:read.seconds};
  throw Error("Invalid transition");
}

export function appendAction(state,action){
  if(!action.id||!Number.isFinite(action.minute)||action.minute<0)throw Error("Invalid action");
  if(state.events.some(e=>e.id===action.id))return state;
  return {...state,revision:(state.revision??0)+1,events:[...state.events,{...action}]};
}

export function undoAction(state){
  const last=state.events.findLastIndex(e=>!e.void);
  if(last<0)return state;
  return {...state,revision:(state.revision??0)+1,events:state.events.map((e,i)=>i===last?{...e,void:true}:e)};
}

export function scoreForMatch(events){
  let own=0,rival=0;
  for(const e of events)if(!e.void){if(e.type==="goal")own++;else if(e.type==="rivalGoal")rival++;}
  return {own,rival};
}
