import {summarizePlayers} from './history.mjs';

// Read-only projection. An absent participation row is not evidence of zero minutes.
export function participationStats(state,collective,from=1,to=Infinity){
 const matches=collective.filter(m=>m.round>=from&&m.round<=to);
 const local=state.matches.filter(m=>m.round>=from&&m.round<=to);
 const byRound=new Map(local.map(m=>[m.round,m]));
 const possible=matches.reduce((n,m)=>n+(byRound.get(m.round)?.duration??90),0);
 const summaries=summarizePlayers({...state,matches:local});
 return summaries.map(s=>{
  const rows=matches.map(m=>{
   const lm=byRound.get(m.round),p=lm?.participation.find(x=>x.playerId===s.id);
   return {round:m.round,opponent:m.opponent,duration:lm?.duration??90,dorsal:p?.dorsal??null,minutes:p?.minutes??null,starter:p?.starter??null,played:p?.played??null,goals:p?.goals??null};
  });
  const knownRows=rows.filter(r=>r.minutes!==null);
  const knownMinutes=knownRows.reduce((n,r)=>n+r.minutes,0);
  const complete=rows.length>0&&knownRows.length===rows.length;
  const lastDorsal=[...state.matches].sort((a,b)=>b.round-a.round).map(m=>m.participation.find(p=>p.playerId===s.id)?.dorsal).find(d=>d!=null)??null;
  return {...s,rows,possible,knownRows:knownRows.length,knownMinutes,complete,percent:possible&&complete?100*knownMinutes/possible:null,lowerBound:possible&&knownRows.length?100*knownMinutes/possible:null,dorsal:lastDorsal};
 });
}
export function heatBand(percent){
 if(percent===null||!Number.isFinite(percent))return 'unknown';
 return percent<=20?'low':percent<=40?'low-mid':percent<=60?'mid':percent<=80?'mid-high':'high';
}
// Color reflects the known lower bound when coverage is incomplete, never an invented exact percentage.
export function participationBand(p){return heatBand(p.percent??p.lowerBound)}
export function metricValue(p,metric){
 if(metric==='minutes')return p.knownRows?p.knownMinutes:null;
 if(metric==='played'||metric==='starts')return p.rows.some(r=>r.played!==null)?p[metric]:null;
 const n=p[metric+'Known'],missing=p[metric+'Missing'];
 return p.rows.some(r=>r.played!==null)&&(!missing||n>0)?n:null;
}
export function sortPlayers(players,metric){
 return [...players].sort((a,b)=>(metricValue(b,metric)??-1)-(metricValue(a,metric)??-1)||a.name.localeCompare(b.name,'es'));
}
