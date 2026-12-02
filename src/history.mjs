export function validateBatch(batch){
  if(batch?.schemaVersion!==1||!Array.isArray(batch.profiles)||!Array.isArray(batch.matches))throw Error("Formato de revisión no compatible");
  const profiles=new Map();
  for(const p of batch.profiles){if(typeof p.id!=="string"||!p.id||typeof p.name!=="string"||!p.name.trim()||profiles.has(p.id))throw Error("Perfil inválido o duplicado");profiles.set(p.id,{id:p.id,name:p.name.trim()});}
  const keys=new Set();
  for(const m of batch.matches){
    if(!Number.isInteger(m.round)||m.round<1||keys.has(m.round)||!Array.isArray(m.participation))throw Error("Jornada inválida o duplicada");keys.add(m.round);
    if(!Number.isInteger(m.gf)||m.gf<0||!Number.isInteger(m.ga)||m.ga<0)throw Error("Marcador inválido");
    const seen=new Set();
    for(const p of m.participation){
      if((!profiles.has(p.playerId)&&!(m.source==='Registro personal'&&p.unidentified===true&&p.playerId==='pending-dorsal:'+m.round+':'+p.dorsal))||seen.has(p.playerId)||!Number.isInteger(p.dorsal)||p.dorsal<1||typeof p.starter!=="boolean"||typeof p.played!=="boolean"||p.starter&&!p.played)throw Error("Participación inválida");seen.add(p.playerId);
      for(const k of ["minutes","goals","assists","yellow","redRecorded"])if(p[k]!==null&&(!Number.isInteger(p[k])||p[k]<0))throw Error("Estadística inválida: "+k);
      if(p.minutes!==null&&p.minutes>(m.duration??90))throw Error("Minutos fuera de duración");
    }
  }
  return true;
}

export function normalizedMatch(m){
  const sortKeys=v=>Array.isArray(v)?v.map(sortKeys):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortKeys(v[k])])):v;
  return JSON.stringify(sortKeys({round:m.round,date:m.date??null,venue:m.venue??null,opponent:m.opponent??null,gf:m.gf,ga:m.ga,duration:m.duration,participation:m.participation.slice().sort((a,b)=>a.playerId.localeCompare(b.playerId)),substitutions:m.substitutions??[],warnings:m.warnings??[]}));
}

// CP070: only a reviewed official acta of the same encounter can resolve a personal record.
// Preserve the original acta and personal record independently; never merge by name guesses.
export function reconcilePersonal(old,official){
 if(old.source!=='Registro personal'||!old.liveRecord||!/^RFFM\b/i.test(official.source??''))return null;
 if(old.round!==official.round||!old.date||old.date!==official.date||old.venue!==official.venue||old.gf!==official.gf||old.ga!==official.ga||old.duration!==official.duration)return null;
 const norm=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(!norm(old.opponent)||norm(old.opponent)!==norm(official.opponent))return null;
 const prior=new Map(old.participation.map(p=>[p.dorsal,p])),actual=new Map(official.participation.map(p=>[p.dorsal,p]));
 if(prior.size!==old.participation.length||actual.size!==official.participation.length||prior.size!==actual.size||[...prior.keys()].some(n=>!actual.has(n)))return null;
 const differences=[];
 for(const p of official.participation){
  const before=prior.get(p.dorsal);
  for(const field of ['playerId','starter','played','minutes','goals','yellow','redRecorded'])if(before[field]!==p[field])differences.push({dorsal:p.dorsal,field,before:before[field],official:p[field]});
 }
 return {...official,participation:official.participation.map(p=>({...p,assists:prior.get(p.dorsal).assists??p.assists})),reconciliation:{official:structuredClone(official),personal:structuredClone(old),differences}};
}

export function planImport(state,batch){
  validateBatch(batch);
  if(state.season!==batch.season||state.team!==batch.team)throw Error("Equipo o temporada incorrectos");
  const existing=new Map(state.matches.map(m=>[m.round,m])), oldProfiles=new Map(state.profiles.map(p=>[p.id,p]));
  const plan={newMatches:[],duplicates:[],conflicts:[],newProfiles:[],profileConflicts:[],reconciliations:[]};
  for(const p of batch.profiles){const old=oldProfiles.get(p.id);if(!old)plan.newProfiles.push(p);else if(old.name!==p.name)plan.profileConflicts.push(p.id);}
  for(const m of batch.matches){const old=existing.get(m.round);if(!old)plan.newMatches.push(m);else if(normalizedMatch(old.reconciliation?.official??old)===normalizedMatch(m))plan.duplicates.push(m.round);else {const resolved=reconcilePersonal(old,m);if(resolved)plan.reconciliations.push(resolved);else plan.conflicts.push(m.round);}}
  return plan;
}

export function applyImport(state,batch){
  const plan=planImport(state,batch);
  if(plan.conflicts.length||plan.profileConflicts.length)throw Error("Conflictos pendientes de revisión; no se ha guardado nada");
  if(!plan.newMatches.length&&!plan.newProfiles.length&&!plan.reconciliations.length)return state;
  return {...state,revision:state.revision+1,profiles:[...state.profiles,...plan.newProfiles],matches:[...state.matches.map(m=>plan.reconciliations.find(x=>x.round===m.round)??m),...plan.newMatches].sort((a,b)=>a.round-b.round)};
}

export function summarizePlayers(state){
  const result=new Map(state.profiles.map(p=>[p.id,{...p,convocations:0,played:0,starts:0,minutesKnown:0,minutesMissing:0,goalsKnown:0,goalsMissing:0,assistsKnown:0,assistsMissing:0,yellowKnown:0,yellowMissing:0,redKnown:0,redMissing:0}]));
  for(const m of state.matches)for(const p of m.participation){
    const s=result.get(p.playerId);if(!s)continue;
    s.convocations++;s.played+=Number(p.played);s.starts+=Number(p.starter);
    for(const [key,out] of [["minutes","minutes"],["goals","goals"],["assists","assists"],["yellow","yellow"],["redRecorded","red"]]){
      if(p[key]===null||p[key]===undefined)s[out+"Missing"]++;
      else s[out+"Known"]+=p[key];
    }
  }
  return [...result.values()];
}

export function mergeCollective(official,local){
 const map=new Map(official.map(m=>[m.round,m]));
 for(const m of local){
  const old=map.get(m.round);
  if(old){if(old.gf!==m.gf||old.ga!==m.ga)throw Error("Marcador en conflicto con jornada "+m.round);continue}
  map.set(m.round,{round:m.round,date:m.date??"—",opponent:m.opponent??"Pendiente de identificar",gf:m.gf,ga:m.ga,venue:m.venue??null,source:"Importación local",status:"final"})
 }
 return [...map.values()].sort((a,b)=>a.round-b.round)
}
