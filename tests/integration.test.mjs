import * as domain from '../src/domain.mjs';
import * as history from '../src/history.mjs';
import * as live from '../src/live.mjs';
import * as backup from '../src/backup.mjs';
import * as pdfApi from '../src/pdf-rffm.mjs';
function integrationTests({domain,history,live,backup,pdfApi}){
 let passed=0,failures=[];function t(n,f){try{if(!f())throw Error("assertion failed");passed++}catch(e){failures.push(n+": "+e.message)}}function bad(f){try{f();return false}catch{return true}}
 const profiles=Array.from({length:13},(_,i)=>({id:"synthetic-"+(i+1),name:"DEMO, JUGADOR "+(i+1)}));
 const state={team:"Demo CF",season:"2026/2027",profiles,matches:[],revision:0,live:null};
 const input={round:1,date:"2026-12-05",opponent:"Demo rival",venue:"home",partMinutes:45,roster:profiles.map((p,i)=>({playerId:p.id,dorsal:i+1,starter:i<11}))};
 let m=live.createLive(input,profiles,[]);m=live.changeClock(m,"start",1000);
 m=live.addLiveEvent(m,{id:"g",type:"goal",scorer:profiles[0].id,assist:profiles[1].id},601000);
 m=live.changeClock(m,"halftime",2701000);m=live.addLiveEvent(m,{id:"s",type:"substitutionGroup",pairs:[{out:profiles[0].id,in:profiles[11].id},{out:profiles[1].id,in:profiles[12].id}]},2800000);
 m=live.changeClock(m,"second",3000000);
 const early=live.changeClock(m,"finish",3100000);t("early finish blocked",()=>bad(()=>live.finishLive(early,domain.minutesForMatch)));
 m=live.changeClock(m,"finish",5700000);
 const final=live.finishLive(m,domain.minutesForMatch);
 t("live result exact",()=>final.gf===1&&final.ga===0);
 t("live minutes conserved",()=>final.participation.reduce((n,p)=>n+p.minutes,0)===990);
 t("halftime pair minutes",()=>final.participation[0].minutes===45&&final.participation[11].minutes===45&&final.participation[12].minutes===45);
 t("live assists",()=>final.participation[1].assists===1);
 const local={...state,matches:[final],revision:1};const envelope=backup.backupEnvelope(local,"2026-12-02T00:00:00Z");
 t("backup actual history validation",()=>backup.prepareRestore(state,envelope,history.validateBatch,live.projectLive,history.mergeCollective,[]).matches[0].liveRecord.audit.length===4);
 t("backup official score conflict",()=>bad(()=>backup.prepareRestore(state,envelope,history.validateBatch,live.projectLive,history.mergeCollective,[{round:1,gf:0,ga:1}])));
 t("backup current match",()=>backup.prepareRestore(state,backup.backupEnvelope({...state,live:m},"2026-12-02T00:00:00Z"),history.validateBatch,live.projectLive,history.mergeCollective,[]).live.events.length===2);
 const span=(text,x,y,X=x+30)=>({text,x,y,X});
 const head=[span("TEMPORADA 2026-2027 - PREFERENTE JUVENIL",80,385,515),span("GRUPO 5 - JORNADA 1",195,410,399),span("05-12-2026 / 18:00",246,435,349),span("1 - 0",279,520,316),span("RESULTADO",264,545,331),span("Demo CF",80,730,205),span("Demo rival",340,730,510),span("TITULARES",32,655,132)];
 function rosterPage(from,count){
  const items=[],rules=[];
  for(let i=0;i<count;i++){const y=80+i*60;rules.push(y-20);items.push(span(String(from+i),43,y,49),span("DEMO, JUGADOR "+(from+i),85,y-4,240));}
  rules.push(80+count*60-20);
  return {items,rules,cards:[]}
 }
 const starters=rosterPage(1,11),bench=rosterPage(12,2);
 starters.items.push(span("(10')",86,90,110),span("(30')",86,150,110));
 starters.cards.push({type:"yellow",x:85,X:155,y:130,Y:148});
 const pages=[{items:head},starters,{items:[span("SUPLENTES",32,700,140)]},bench,{items:[span("SUSTITUCIONES",32,70,180),span("12",40,220,53),span("46'",235,235,253),span("1",40,255,53)]},{items:[span("GOLES",32,260,93),span("1 - 0",125,355,150),span("(10')",216,355,240),span("DEMO, JUGADOR 1",244,355,400)]}];
 const cfg={team:"Demo CF",season:"2026/2027",profiles,duration:90};const parse=(ps,cfg0=cfg)=>pdfApi.parseRffmPages(ps,cfg0,domain.minutesForMatch,()=>{throw Error("unexpected new identity")});
 let batch; t("complete acta candidate",()=>{batch=parse(pages);return batch.matches.length===1&&batch.matches[0].participation.length===13});
 if(batch){
  const match=batch.matches[0];t("PDF home side",()=>match.venue==="home"&&match.opponent==="Demo rival");t("PDF literal sub",()=>match.substitutions[0].literal==="46'"&&match.participation[0].minutes===46&&match.participation[11].minutes===44);t("PDF goal reconciled",()=>match.gf===1&&match.participation[0].goals===1);t("PDF card matched",()=>match.participation[1].yellow===1&&match.warnings.length===0);t("PDF unknown assists",()=>match.participation.every(p=>p.assists===null));t("batch import actual validation",()=>history.applyImport(state,batch).matches.length===1);t("reimport no duplication",()=>history.applyImport(history.applyImport(state,batch),batch).matches.length===1);
 }
 t("unrecognized team rejected",()=>bad(()=>parse(pages,{...cfg,team:"Other CF"})));
 const badScore=pages.map((p,i)=>i===0?{...p,items:p.items.map(x=>x.text==="1 - 0"?{...x,text:"2 - 0"}:x)}:p);t("score mismatch rejected",()=>bad(()=>parse(badScore)));
 const unknownCard=pages.map((p,i)=>i===1?{...p,cards:[]}:p);t("unclassified incident withheld",()=>{const r=parse(unknownCard).matches[0];return r.participation[1].minutes===null&&r.participation[1].yellow===null&&r.warnings.some(w=>w.kind==="unclassified-incidents")});
 const margin=23, factor=(595.2756-64)/(595.2756-64-2*margin), inv=x=>297.6378+(x-297.6378)/factor;
 const narrower=pages.map(p=>({...p,items:p.items.map(x=>({...x,x:inv(x.x),X:inv(x.X)})),cards:(p.cards??[]).map(x=>({...x,x:inv(x.x),X:inv(x.X)}))}));
 t("narrow page margins",()=>{const r=parse(narrower).matches[0];return r.participation.length===13&&r.substitutions[0].out===1&&r.participation[0].goals===1});
 const double=(minute)=>pages.map((p,i)=>i===1?{...p,items:[...p.items,span("(30')",164,100,188),span("("+minute+"')",231,110,255)],cards:[...p.cards,{type:"yellow",x:164,X:228,y:80,Y:96},{type:"yellow",x:231,X:296,y:80,Y:106}]}:p);
 t("adjacent yellow at center edge",()=>{const r=parse(double(80)).matches[0];return r.participation[0].yellow===2&&r.participation[0].cards.length===2});
 t("second yellow after known exit",()=>{const r=parse(double(80)).matches[0];return r.participation[0].minutes===46&&r.participation[0].redRecorded===null&&r.warnings.some(w=>w.kind==="double-yellow-review"&&!w.affectsMinutes)});
 t("second yellow before exit remains unknown",()=>{const r=parse(double(40)).matches[0];return r.participation[0].minutes===null&&r.participation[0].redRecorded===null});
 return {passed,failures,total:passed+failures.length}
}
const result=integrationTests({domain,history,live,backup,pdfApi});console.log(JSON.stringify(result));if(result.failures.length)process.exitCode=1;
