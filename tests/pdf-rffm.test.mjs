import * as api from '../src/pdf-rffm.mjs';
function pdfTests(api){
 const {normalizeName,uniqueSpans,minuteLiteral,scanPagePixels}=api;const checks=[];
 checks.push(normalizeName("  GÓMEZ   Pérez ")==="GOMEZ PEREZ");
 checks.push(uniqueSpans([{text:"A",x:1,y:2},{text:"A",x:1.5,y:2.5},{text:"A",x:10,y:2}]).length===2);
 checks.push(minuteLiteral("(90+2')").minute===92);
 checks.push(minuteLiteral("46'").literal==="46'");
 checks.push(minuteLiteral("foo")===null);
 const w=596,h=842,d=new Uint8ClampedArray(w*h*4).fill(255);
 for(let y=100;y<101;y++)for(let x=32;x<563;x++){const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=190}
 for(let y=120;y<156;y++)for(let x=89;x<185;x++){const i=(y*w+x)*4;d[i]=255;d[i+1]=156;d[i+2]=2}
 for(let y=180;y<215;y++)for(let x=410;x<490;x++){const i=(y*w+x)*4;d[i]=235;d[i+1]=20;d[i+2]=20}
 const s=scanPagePixels(d,w,h);checks.push(s.rules.length===1);checks.push(s.cards.filter(x=>x.type==="yellow").length===1);checks.push(s.cards.filter(x=>x.type==="red").length===1);
 const wide=new Uint8ClampedArray(w*h*4).fill(255);
 for(let y=120;y<158;y++)for(let x=91;x<284;x++){const i=(y*w+x)*4;wide[i]=255;wide[i+1]=156;wide[i+2]=2}
 const broad=scanPagePixels(wide,w,h);
 checks.push(broad.cards.length===1&&broad.cards[0].X-broad.cards[0].x>190);
 return {passed:checks.filter(Boolean).length,total:checks.length,failed:checks.map((v,i)=>v?null:i+1).filter(Boolean)}
}
const result=pdfTests(api); console.log(JSON.stringify(result));if(result.failed.length)process.exitCode=1;

async function streamChecks(read){
 let passed=0,failures=[];
 async function t(n,f){try{if(!await f())throw Error("assertion failed");passed++}catch(e){failures.push(n+": "+e.message)}}
 const fake=(chunks)=>{let released=false,cancelled=false,i=0;const reader={read:async()=>i<chunks.length?{done:false,value:chunks[i++]}:{done:true},cancel:async()=>{cancelled=true},releaseLock:()=>{released=true}};return {page:{streamTextContent:()=>({getReader:()=>reader})},flags:()=>({released,cancelled})}};
 const ok=fake([{items:[{str:"uno"}]},{items:[{str:"dos"},{str:"tres"}]}]);
 await t("stream reader independent of async iterator",async()=>{const r=await read(ok.page);return r.items.map(i=>i.str).join(",")==="uno,dos,tres"&&ok.flags().released&&!ok.flags().cancelled});
 const bad=fake([{items:null}]);await t("invalid chunk cancels reader",async()=>{try{await read(bad.page);return false}catch{return bad.flags().cancelled&&bad.flags().released}});
 const empty=fake([]);await t("empty text stream",async()=>(await read(empty.page)).items.length===0&&empty.flags().released);
 return {passed,failures,total:passed+failures.length}
}
const streamResult=await streamChecks(api.readPdfText);console.log(JSON.stringify(streamResult));if(streamResult.failures.length)process.exitCode=1;
