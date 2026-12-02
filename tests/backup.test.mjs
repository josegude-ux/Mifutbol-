import * as api from '../src/backup.mjs';
function backupTests(api){
 let n=0,errors=[];const s={team:"Demo",season:"S",revision:2,profiles:[],matches:[],live:null}, f=api.backupEnvelope(s,"2026-12-02T00:00:00Z");
 const validate=x=>{if(!Array.isArray(x.matches)||!Array.isArray(x.profiles))throw Error("bad")}, project=()=>true, merge=()=>true;
 const restore=(c,b)=>api.prepareRestore(c,b,validate,project,merge,[]);
 function check(name,fn){try{if(!fn())throw Error("assert");n++}catch(e){errors.push(name+": "+e.message)}}const bad=f=>{try{f();return false}catch{return true}};
 check("snapshot independent",()=>f.state!==s&&f.state.matches!==s.matches);
 check("restores revision",()=>restore(s,f).revision===3);
 check("format",()=>bad(()=>restore(s,{...f,version:2})));
 check("foreign season",()=>bad(()=>restore(s,{...f,state:{...s,season:"other"}})));
 check("invalid history",()=>bad(()=>restore(s,{...f,state:{...s,matches:null}})));
 check("invalid live",()=>bad(()=>restore(s,{...f,state:{...s,live:{round:2}}})));
 check("original intact",()=>s.revision===2);
 return {passed:n,failures:errors,total:n+errors.length}
}
const result=backupTests(api);console.log(JSON.stringify(result));if(result.failures.length)process.exitCode=1;
