import {validateDorsalReview} from './ui-metrics.mjs';
export function backupEnvelope(state,createdAt){
 if(typeof createdAt!=="string"||!Number.isFinite(Date.parse(createdAt)))throw Error("Fecha de copia inválida");
 return {format:"mi-futbol-private-backup",version:1,createdAt,state:JSON.parse(JSON.stringify(state))}
}

export function prepareRestore(current,envelope,validateBatch,projectLive,mergeCollective,official){
 if(envelope?.format!=="mi-futbol-private-backup"||envelope.version!==1||!envelope.state)throw Error("Formato de copia no compatible");
 const s=envelope.state;
 if(s.team!==current.team||s.season!==current.season||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error("Equipo, temporada o revisión incorrectos");
 validateBatch({schemaVersion:1,profiles:s.profiles,matches:s.matches});
 validateDorsalReview(s);
 mergeCollective(official,s.matches);
 if(s.live!=null){
  if(!Array.isArray(s.live.roster)||!Array.isArray(s.live.events)||!Array.isArray(s.live.audit)||s.matches.some(m=>m.round===s.live.round)||official.some(m=>m.round===s.live.round)||!["first","second","break","finished"].includes(s.live.clock?.phase)||typeof s.live.clock.running!=="boolean"||!Number.isFinite(s.live.clock.accumulated)||s.live.clock.accumulated<0||s.live.clock.running&&!Number.isFinite(s.live.clock.startedAt)||s.live.roster.filter(p=>p.starter).length!==11||s.live.roster.some(p=>!s.profiles.some(q=>q.id===p.playerId)&&!(p.unidentified===true&&p.playerId==='pending-dorsal:'+s.live.round+':'+p.dorsal)))throw Error("Partido en directo inválido");
  projectLive(s.live);
 }
 return {...JSON.parse(JSON.stringify(s)),revision:current.revision+1}
}
