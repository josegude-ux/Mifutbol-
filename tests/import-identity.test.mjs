import * as api from '../src/history.mjs';
function checks(api){
 const p={playerId:"s",dorsal:1,starter:true,played:true,minutes:90,goals:0,assists:null,yellow:0,redRecorded:0};
 const m={round:1,date:"2026-12-01",venue:"home",opponent:"Demo",gf:0,ga:0,duration:90,participation:[p]};
 const reorder=Object.fromEntries(Object.entries(p).reverse());
 const checks=[api.normalizedMatch(m)===api.normalizedMatch({...m,participation:[reorder]}),api.normalizedMatch(m)!==api.normalizedMatch({...m,date:"2026-12-02"}),api.normalizedMatch(m)!==api.normalizedMatch({...m,venue:"away"}),api.normalizedMatch(m)!==api.normalizedMatch({...m,opponent:"Otro"})];
 return {passed:checks.filter(Boolean).length,total:checks.length}
}
const result=checks(api);console.log(JSON.stringify(result));if(result.passed!==result.total)process.exitCode=1;
