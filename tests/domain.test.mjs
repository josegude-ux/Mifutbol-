import * as api from '../src/domain.mjs';
function runChecks(api){
  const {minutesForMatch,elapsed,clockTransition,appendAction,undoAction,scoreForMatch}=api;
  const roster=Array.from({length:18},(_,i)=>"S"+(i+1)), starters=roster.slice(0,11);
  const base={duration:90,players:roster,starters,lineupComplete:true,participationComplete:true};
  const sub={id:"a",type:"substitution",minute:60,out:"S1",in:"S12"};
  let passed=0; const failures=[];
  function check(name,fn){try{if(!fn())throw Error("assertion failed");passed++}catch(e){failures.push(name+": "+e.message)}}
  check("full match",()=>minutesForMatch(base).total===990&&minutesForMatch(base).minutes.S12===0);
  check("substitution",()=>{const r=minutesForMatch({...base,events:[sub]});return r.minutes.S1===60&&r.minutes.S12===30&&r.total===990});
  check("incomplete lineup",()=>minutesForMatch({...base,lineupComplete:false}).minutes.S1===null);
  check("incomplete participation",()=>minutesForMatch({...base,participationComplete:false}).status==="unknown");
  check("simultaneous substitutions",()=>minutesForMatch({...base,events:[sub,{id:"b",type:"substitution",minute:60,out:"S2",in:"S13"}]}).minutes.S13===30);
  check("halftime",()=>minutesForMatch({...base,events:[{...sub,minute:45}]}).minutes.S12===45);
  check("red on field",()=>minutesForMatch({...base,events:[{id:"r",type:"dismissal",minute:70,player:"S2"}]}).total===970);
  check("red on bench",()=>minutesForMatch({...base,events:[{id:"r",type:"dismissal",minute:70,player:"S12"}]}).total===990);
  check("reentry conflict",()=>minutesForMatch({...base,events:[sub,{id:"b",type:"substitution",minute:70,out:"S12",in:"S1"}]}).status==="conflict");
  check("substitute substituted",()=>minutesForMatch({...base,events:[sub,{id:"b",type:"substitution",minute:75,out:"S12",in:"S13"}]}).minutes.S12===15);
  check("added time capped",()=>minutesForMatch({...base,events:[{...sub,minute:92}]}).minutes.S12===0);
  check("unknown minute",()=>minutesForMatch({...base,events:[{...sub,minute:null}]}).status==="unknown");
  check("undo substitution",()=>minutesForMatch({...base,events:[{...sub,void:true}]}).minutes.S1===90);
  check("configurable duration",()=>minutesForMatch({...base,duration:80}).total===880);
  const clock={phase:"first",running:true,startedAt:1000,accumulated:0};
  check("elapsed suspended",()=>elapsed(clock,301000).seconds===300);
  check("clock backwards",()=>elapsed(clock,0).warning!==null);
  check("pause",()=>clockTransition(clock,"pause",301000).accumulated===300);
  check("halftime second",()=>clockTransition(clockTransition(clock,"halftime",2701000),"second",3600000).accumulated===2700);
  const event={id:"g",type:"goal",minute:25,scorer:null,assist:null};
  check("goal pending",()=>scoreForMatch(appendAction({events:[]},event).events).own===1);
  check("idempotent action",()=>{const s=appendAction({events:[]},event);return appendAction(s,event)===s});
  check("undo goal",()=>{const s=undoAction(appendAction({events:[]},event));return scoreForMatch(s.events).own===0&&s.events.length===1});
  return {passed,failures,total:passed+failures.length};
}
const result=runChecks(api); console.log(JSON.stringify(result)); if(result.failures.length)process.exitCode=1;
