import * as api from '../src/history.mjs';
function tests(api){
 const {validateBatch,planImport,applyImport,summarizePlayers}=api;
 const state={team:"Demo",season:"2026/27",revision:0,profiles:[],matches:[]};
 const p={playerId:"demo-a",dorsal:5,starter:true,played:true,minutes:90,goals:1,assists:null,yellow:0,redRecorded:0};
 const batch={schemaVersion:1,team:"Demo",season:"2026/27",profiles:[{id:"demo-a",name:"Jugador ficticio A"}],matches:[{round:1,gf:1,ga:0,duration:90,participation:[p]}]};
 const added=applyImport(state,batch);let pass=0;const fail=[];
 function t(n,f){try{if(!f())throw Error("assert");pass++}catch(e){fail.push(n+": "+e.message)}}
 function throws(f){try{f();return false}catch{return true}}
 t("valid",()=>validateBatch(batch));
 t("new round",()=>added.matches.length===1&&added.revision===1);
 t("reimport no revision",()=>applyImport(added,batch)===added);
 t("duplicate detected",()=>planImport(added,batch).duplicates[0]===1);
 t("conflict no write",()=>throws(()=>applyImport(added,{...batch,matches:[{...batch.matches[0],gf:2}]})));
 t("profile conflict",()=>throws(()=>applyImport(added,{...batch,profiles:[{id:"demo-a",name:"Other"}]})));
 t("different shirt same person",()=>summarizePlayers(applyImport(added,{...batch,matches:[{...batch.matches[0],round:2,participation:[{...p,dorsal:7}]}]})).length===1);
 t("unknown assists",()=>summarizePlayers(added)[0].assistsMissing===1);
 t("zero yellow",()=>summarizePlayers(added)[0].yellowKnown===0&&summarizePlayers(added)[0].yellowMissing===0);
 t("unknown minutes",()=>summarizePlayers(applyImport(state,{...batch,matches:[{...batch.matches[0],participation:[{...p,minutes:null}]}]}))[0].minutesMissing===1);
 t("wrong season",()=>throws(()=>applyImport(state,{...batch,season:"other"})));
 t("duplicate round",()=>throws(()=>validateBatch({...batch,matches:[batch.matches[0],batch.matches[0]]})));
 t("invalid player",()=>throws(()=>validateBatch({...batch,matches:[{...batch.matches[0],participation:[{...p,playerId:"missing"}]}]})));
 t("negative minutes",()=>throws(()=>validateBatch({...batch,matches:[{...batch.matches[0],participation:[{...p,minutes:-1}]}]})));
 t("partial minutes count",()=>{const s=summarizePlayers(applyImport(added,{...batch,matches:[{...batch.matches[0],round:2,participation:[{...p,minutes:null}]}]}))[0];return s.minutesKnown===90&&s.minutesMissing===1});
 return {pass,fail,total:pass+fail.length};
}
const result=tests(api); console.log(JSON.stringify(result)); if(result.fail.length)process.exitCode=1;

const official=[{round:1,gf:4,ga:1,opponent:'Demo'}], next={round:2,gf:2,ga:0}; const c=[api.mergeCollective(official,[]).length===1,api.mergeCollective(official,[{round:1,gf:4,ga:1}]).length===1,api.mergeCollective(official,[next]).length===2,api.mergeCollective(official,[next])[1].opponent==='Pendiente de identificar',(()=>{try{api.mergeCollective(official,[{round:1,gf:3,ga:1}]);return false}catch{return true}})()]; console.log('collective',c);if(!c.every(Boolean))process.exitCode=1;
