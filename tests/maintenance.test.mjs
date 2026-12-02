import * as domain from '../src/domain.mjs';
import * as live from '../src/live.mjs';
import * as history from '../src/history.mjs';
import * as pdf from '../src/pdf-rffm.mjs';
import * as backup from '../src/backup.mjs';
import * as maintenance from '../src/maintenance.mjs';
async function maintenanceTests({domain,live,history,pdf,backup,maintenance,digest}){
 const {addProfile,reviseClosed,sealBackup,unsealBackup}=maintenance;
 const profiles=Array.from({length:12},(_,i)=>({id:"s"+i,name:"DEMO, JUGADOR "+i}));
 const base={team:"Demo",season:"2026/2027",profiles,matches:[],revision:3,live:null};
 const inp={round:13,date:"2026-12-05",opponent:"Rival ficticio",venue:"home",partMinutes:45,roster:profiles.map((p,i)=>({playerId:p.id,dorsal:i+1,starter:i<11}))};
 let m=live.createLive(inp,profiles,[]);m=live.changeClock(m,"start",1000);m=live.addLiveEvent(m,{id:"g",type:"goal",scorer:"s0",assist:null},61000);m=live.changeClock(m,"halftime",2701000);m=live.changeClock(m,"second",3000000);m=live.changeClock(m,"finish",5700000);
 const old=live.finishLive(m,domain.minutesForMatch),state={...base,matches:[old]};
 const change=(s,patch,reason="Corrección ficticia",official=[])=>reviseClosed(s,13,"g",patch,6000000,reason,live.reviseLive,live.finishLive,domain.minutesForMatch,history.mergeCollective,official);
 let passed=0,failures=[];async function t(n,f){try{if(!await f())throw Error("assertion failed");passed++}catch(e){failures.push(n+": "+e.message)}}async function bad(f){try{await f();return false}catch{return true}}
 await t("alta",()=>addProfile(base,{id:"new",name:"NUEVO, DEMO"},pdf.normalizeName).profiles.length===13);
 await t("identidad duplicada",()=>bad(()=>addProfile(base,{id:"new",name:"DÉMO, JUGADOR 0"},pdf.normalizeName)));
 await t("id duplicado",()=>bad(()=>addProfile(base,{id:"s0",name:"NUEVO, DEMO"},pdf.normalizeName)));
 await t("formato nombre",()=>bad(()=>addProfile(base,{id:"new",name:"Demo"},pdf.normalizeName)));
 await t("alta en directo bloqueada",()=>bad(()=>addProfile({...base,live:m},{id:"new",name:"NUEVO, DEMO"},pdf.normalizeName)));
 await t("asistencia tras cierre",()=>{const n=change(state,{assist:"s1"});return n.matches[0].participation[1].assists===1&&n.revision===4&&n.matches[0].previousRevisions.length===1&&old.participation[1].assists===null});
 await t("anular gol recalcula",()=>change(state,{void:true}).matches[0].gf===0);
 await t("motivo obligatorio",()=>bad(()=>change(state,{assist:"s1"},"")));
 await t("marcador oficial protegido",()=>bad(()=>change(state,{void:true},"motivo",[{round:13,gf:1,ga:0}])));
 await t("acta original protegida",()=>bad(()=>change({...state,matches:[{...old,source:"RFFM"}]},{void:true})));
 await t("corrección en curso bloqueada",()=>bad(()=>change({...state,live:m},{void:true})));
 const legacy=backup.backupEnvelope(state,"2026-12-02T00:00:00Z");
 const sealed=await sealBackup(legacy,digest);
 await t("copia v2 redonda",async()=>JSON.stringify(await unsealBackup(sealed,{digest}))===JSON.stringify(legacy));
 await t("copia alterada rechazada",()=>bad(()=>unsealBackup({...sealed,payload:sealed.payload.replace("Demo","Alterado")},{digest})));
 await t("hash alterado rechazado",()=>bad(()=>unsealBackup({...sealed,sha256:"0".repeat(64)},{digest})));
 await t("v1 requiere aceptación",()=>bad(()=>unsealBackup(legacy,{digest})));
 await t("v1 compatible con aceptación",async()=>await unsealBackup(legacy,{allowLegacy:true,digest})===legacy);
 return {passed,failures,total:passed+failures.length}
}
const result=await maintenanceTests({domain,live,history,pdf,backup,maintenance,digest:maintenance.sha256Text}); console.log(JSON.stringify(result));if(result.failures.length)process.exitCode=1;
if(await maintenance.sha256Text('abc')!=='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')process.exitCode=1;
