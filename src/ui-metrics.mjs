import {summarizePlayers} from './history.mjs';

// Optional private metadata on the existing state; no database/schema migration.
export function validateDorsalReview(state){
 const review=state.dorsalReview;if(review===undefined)return new Map();
 if(!review||review.season!==state.season||!Array.isArray(review.assignments))throw Error('Revisión de dorsales incompatible con la temporada');
 const ids=new Set(state.profiles.map(p=>p.id)),numbers=new Set(),result=new Map();
 for(const a of review.assignments){
  if(!a||!ids.has(a.playerId)||result.has(a.playerId)||!Number.isSafeInteger(a.dorsal)||a.dorsal<1||numbers.has(a.dorsal))throw Error('Dorsal confirmado inválido o duplicado');
  result.set(a.playerId,a.dorsal);numbers.add(a.dorsal)
 }
 return result
}
export function setSeasonDorsals(state,assignments){
 if(state.live)throw Error('Finaliza el partido antes de revisar dorsales');
 const review={season:state.season,assignments:assignments.map(a=>({playerId:a.playerId,dorsal:a.dorsal})).sort((a,b)=>a.playerId.localeCompare(b.playerId))};
 const next={...state,dorsalReview:review};
 const confirmed=validateDorsalReview(next),before=seasonDorsals({...state,dorsalReview:undefined});
 // Do not silently displace an unequivocal inferred assignment. To change it,
 // explicitly confirm a different number for its owner in the same review.
 for(const [id,n] of confirmed)for(const [other,p] of before){
  if(id!==other&&p.dorsal===n&&!confirmed.has(other))throw Error('Dorsal '+n+' reservado; confirma también el dorsal de su propietario');
 }
 const old=validateDorsalReview(state);
 if(old.size===confirmed.size&&[...confirmed].every(([id,n])=>old.get(id)===n))return state;
 return {...next,revision:state.revision+1}
}
// A season assignment is inferred only from consistent, exclusive observations.
// It never rewrites the shirt recorded on an official or personal match.
export function seasonDorsals(state){
 const seen=new Map(state.profiles.map(p=>[p.id,new Set()])),owners=new Map(),confirmed=validateDorsalReview(state),reserved=new Map([...confirmed].map(([id,n])=>[n,id]));
 for(const m of state.matches)for(const r of m.participation){
  if(!seen.has(r.playerId)||!Number.isInteger(r.dorsal)||r.dorsal<1)continue;
  seen.get(r.playerId).add(r.dorsal);
  if(!owners.has(r.dorsal))owners.set(r.dorsal,new Set());
  owners.get(r.dorsal).add(r.playerId)
 }
 return new Map([...seen].map(([id,set])=>{
  const observed=[...set].sort((a,b)=>a-b),shared=observed.filter(n=>owners.get(n).size>1);
  const manual=confirmed.get(id),blocked=observed.some(n=>reserved.has(n)&&reserved.get(n)!==id);
  const status=manual!==undefined?'fixed':observed.length===0?'unknown':observed.length===1&&!shared.length&&!blocked?'fixed':'conflict';
  return [id,{dorsal:manual??(status==='fixed'?observed[0]:null),status,observed,shared,confirmed:manual!==undefined,discrepancy:manual!==undefined&&(observed.some(n=>n!==manual)||shared.length>0)}]
 }))
}
export function dorsalIssues(state,batch){
 const existing=new Map(state.profiles.map(p=>[p.id,p]));
 for(const p of batch.profiles)if(!existing.has(p.id))existing.set(p.id,p);
 const rounds=new Map(state.matches.map(m=>[m.round,m]));
 for(const m of batch.matches)if(!rounds.has(m.round))rounds.set(m.round,m);
 const projection=seasonDorsals({...state,profiles:[...existing.values()],matches:[...rounds.values()]});
 const used=new Set(batch.matches.flatMap(m=>m.participation.map(p=>p.playerId)));
 return [...projection].filter(([id,p])=>used.has(id)&&(p.status==='conflict'||p.discrepancy)).map(([id,p])=>({id,name:existing.get(id).name,...p}))
}
// Display only; preserve original spelling and stable IDs. No abbreviation loses a compound surname.
export function displayName(name){
 const value=String(name??'').trim();
 if(value!==value.toLocaleUpperCase('es'))return value;
 return value.toLocaleLowerCase('es').replace(/(^|[\s,\-'])(\p{L})/gu,(_,sep,c)=>sep+c.toLocaleUpperCase('es'));
}
// Read-only projection. An absent participation row is not evidence of zero minutes.
export function participationStats(state,collective,from=1,to=Infinity){
 const matches=collective.filter(m=>m.round>=from&&m.round<=to);
 const local=state.matches.filter(m=>m.round>=from&&m.round<=to);
 const byRound=new Map(local.map(m=>[m.round,m]));
 const possible=matches.reduce((n,m)=>n+(byRound.get(m.round)?.duration??90),0);
 const summaries=summarizePlayers({...state,matches:local}),shirts=seasonDorsals(state);
 return summaries.map(s=>{
  const rows=matches.map(m=>{
   const lm=byRound.get(m.round),p=lm?.participation.find(x=>x.playerId===s.id);
   return {round:m.round,opponent:m.opponent,duration:lm?.duration??90,dorsal:p?.dorsal??null,minutes:p?.minutes??null,starter:p?.starter??null,played:p?.played??null,goals:p?.goals??null};
  });
  const knownRows=rows.filter(r=>r.minutes!==null);
  const knownMinutes=knownRows.reduce((n,r)=>n+r.minutes,0);
  const complete=rows.length>0&&knownRows.length===rows.length;
  const shirt=shirts.get(s.id);
  return {...s,rows,possible,knownRows:knownRows.length,knownMinutes,complete,percent:possible&&complete?100*knownMinutes/possible:null,lowerBound:possible&&knownRows.length?100*knownMinutes/possible:null,dorsal:shirt.dorsal,dorsalStatus:shirt.status,observedDorsals:shirt.observed,dorsalConfirmed:shirt.confirmed,dorsalDiscrepancy:shirt.discrepancy};
 });
}
export function heatBand(percent){
 if(percent===null||!Number.isFinite(percent))return 'unknown';
 return percent<=20?'low':percent<=40?'low-mid':percent<=60?'mid':percent<=80?'mid-high':'high';
}
// Color reflects the known lower bound when coverage is incomplete, never an invented exact percentage.
export function participationBand(p){return heatBand(p.percent??p.lowerBound)}
export function metricValue(p,metric){
 if(metric==='dorsal')return p.dorsal??null;
 if(metric==='minutes')return p.knownRows?p.knownMinutes:null;
 if(metric==='played'||metric==='starts')return p.rows.some(r=>r.played!==null)?p[metric]:null;
 const n=p[metric+'Known'],missing=p[metric+'Missing'];
 return p.rows.some(r=>r.played!==null)&&(!missing||n>0)?n:null;
}
export function sortPlayers(players,metric){
 if(metric==='dorsal')return [...players].sort((a,b)=>(a.dorsal??Infinity)-(b.dorsal??Infinity)||a.name.localeCompare(b.name,'es'));
 return [...players].sort((a,b)=>(metricValue(b,metric)??-1)-(metricValue(a,metric)??-1)||a.name.localeCompare(b.name,'es'));
}


// CP070: suggestions are read-only; only official actas count, not personal guesses.
export function dorsalCandidates(state){
 const confirmed=validateDorsalReview(state),profiles=new Map(state.profiles.map(p=>[p.id,p])),byNumber=new Map();
 for(const m of state.matches){
  if(!/^RFFM\b/i.test(m.source??''))continue;
  const seen=new Set();
  for(const p of m.participation){
   if(!profiles.has(p.playerId)||!Number.isSafeInteger(p.dorsal)||p.dorsal<1)continue;
   const key=JSON.stringify([p.dorsal,p.playerId]);if(seen.has(key))continue;seen.add(key);
   if(!byNumber.has(p.dorsal))byNumber.set(p.dorsal,new Map());
   const bucket=byNumber.get(p.dorsal),old=bucket.get(p.playerId)??{playerId:p.playerId,count:0,lastRound:0};
   bucket.set(p.playerId,{...old,count:old.count+1,lastRound:Math.max(old.lastRound,m.round)});
  }
 }
 for(const [id,n] of confirmed){
  if(!byNumber.has(n))byNumber.set(n,new Map());
  if(!byNumber.get(n).has(id))byNumber.get(n).set(id,{playerId:id,count:0,lastRound:0});
 }
 const reserved=new Map([...confirmed].map(([id,n])=>[n,id]));
 return new Map([...byNumber].sort(([a],[b])=>a-b).map(([n,bucket])=>{
  const options=[...bucket.values()].map(p=>({...p,name:profiles.get(p.playerId).name,confirmed:confirmed.get(p.playerId)===n,eligible:(!confirmed.has(p.playerId)||confirmed.get(p.playerId)===n)&&(!reserved.has(n)||reserved.get(n)===p.playerId)})).sort((a,b)=>Number(b.confirmed)-Number(a.confirmed)||b.count-a.count||b.lastRound-a.lastRound||a.playerId.localeCompare(b.playerId));
  return [n,{options,suggested:options.find(p=>p.eligible)?.playerId??null}];
 }));
}
