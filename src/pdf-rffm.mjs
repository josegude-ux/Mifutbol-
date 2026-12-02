export function normalizeName(s){return String(s??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g," ").trim()}

export function uniqueSpans(items){const out=[];for(const x of items){if(x.text.trim()&&!out.some(y=>y.text.trim()===x.text.trim()&&Math.abs(y.x-x.x)<2&&Math.abs(y.y-x.y)<2))out.push({...x,text:x.text.trim()})}return out.sort((a,b)=>a.y-b.y||a.x-b.x)}

export function minuteLiteral(text){const m=String(text).match(/^\(?(\d+)(?:\+(\d+))?['’]\)?$/);return m?{literal:text,minute:Number(m[1])+Number(m[2]??0)}:null}

export function parseRffmPages(pages,config,minutesForMatch,makeId){
 const fail=s=>{throw Error("Acta requiere revisión: "+s)};
 if(pages.length<2)fail("documento incompleto");
 const first=uniqueSpans(pages[0].items),heading=first.find(x=>normalizeName(x.text)==="TITULARES");
 const offset=heading&&heading.x>=48&&heading.x<=62?heading.x-32:0;
 const factor=offset?(595.2756-64)/(595.2756-64-2*offset):1;
 const xform=x=>297.6378+(x-297.6378)*factor;
 const all=pages.map(p=>({...p,items:uniqueSpans(p.items).map(x=>({...x,x:xform(x.x),X:xform(x.X)})),cards:(p.cards??[]).map(c=>({...c,x:xform(c.x),X:xform(c.X)}))})),header=all[0].items;
 const joined=header.map(x=>x.text).join(" "),season=joined.match(/TEMPORADA\s+(\d{4})\s*[-/]\s*(\d{4})/i),round=joined.match(/JORNADA\s+(\d+)/i),date=joined.match(/(\d{2})-(\d{2})-(\d{4})/);
 if(!season||!round||!date||season[1]+"/"+season[2]!==config.season)fail("temporada/jornada/fecha no reconocidas");
 const canonTeam=s=>normalizeName(s).replace(/[^A-Z0-9]/g,"");
 const team=canonTeam(config.team), hits=header.filter(x=>canonTeam(x.text)===team);
 if(!hits.length)fail("equipo no identificado");
 const right=hits[0].x>297;if(hits.some(x=>(x.x>297)!==right))fail("lado de equipo ambiguo");
 const titleHit=hits.at(-1),opponentHeader=header.filter(x=>Math.abs(x.y-titleHit.y)<15&&(right?x.X<295:x.x>300)&&!/^PRIVACIDAD$/i.test(x.text)).map(x=>x.text).join(" ").trim();
 const phase=(text)=>all.findIndex(p=>p.items.some(x=>normalizeName(x.text)===text));
 const starterAt=phase("TITULARES"),benchAt=phase("SUPLENTES"),subAt=phase("SUSTITUCIONES"),goalAt=phase("GOLES");
 if(starterAt<0||benchAt<=starterAt||subAt<=benchAt||goalAt<subAt)fail("secciones no reconocidas");
 const center=x=>(x.x+x.X)/2;
 const own=x=>right?x.x>300:x.X<295;
 const ownCard=c=>right?c.x>=297:c.X<=298;
 const shirt=x=>/^\d{1,2}$/.test(x.text)&&(right?x.x>530:x.X<65);
 function roster(start,end,starter){
  const players=[];
  for(let pi=start;pi<end;pi++){
   const p=all[pi],nums=p.items.filter(shirt);
   if(!nums.length)continue;
   if(!p.rules?.length)fail("separadores de alineación no detectados en página "+(pi+1));
   const bounds=[0,...p.rules.filter(x=>x>0&&x<842),842].sort((a,b)=>a-b);
   for(const n of nums){
    const j=bounds.findIndex(y=>y>n.y);if(j<1)fail("fila sin límite");
    const lo=bounds[j-1],hi=bounds[j],row=p.items.filter(x=>lo<x.y&&x.y<hi&&own(x));
    if(row.filter(shirt).length!==1)fail("dorsal ambiguo");
    const parts=row.filter(x=>!shirt(x)&&!minuteLiteral(x.text)&&!/^PRIVACIDAD$/i.test(x.text)&&(right?x.X<530:x.x>65));
    const name=normalizeName(parts.map(x=>x.text).join(" "));
    if(!name.includes(",")||name.length<5)fail("nombre incompleto");
    const cards=[];
    for(const c of (p.cards??[]).filter(c=>c.y>lo&&c.y<hi&&ownCard(c))){
     const ms=row.filter(x=>minuteLiteral(x.text)&&x.y>=c.Y-4&&center(x)>=c.x-12&&center(x)<=c.X+12).sort((a,b)=>Math.abs(center(a)-center(c))-Math.abs(center(b)-center(c)));
     if(!ms.length)fail("tarjeta sin minuto");
     cards.push({type:c.type,...minuteLiteral(ms[0].text)})
    }
    players.push({dorsal:Number(n.text),name,starter,cards,incidentMinutes:row.map(x=>minuteLiteral(x.text)).filter(Boolean).map(x=>x.minute)});
   }
  }
  return players
 }
 const players=[...roster(starterAt,benchAt,true),...roster(benchAt,subAt,false)];
 if(players.filter(p=>p.starter).length!==11||new Set(players.map(p=>p.dorsal)).size!==players.length||new Set(players.map(p=>p.name)).size!==players.length)fail("alineación no válida");
 const profiles=players.map(p=>{const found=config.profiles.filter(q=>normalizeName(q.name)===p.name);if(found.length>1)fail("identidad ambigua");return found[0]??{id:makeId(),name:p.name}});
 players.forEach((p,i)=>p.playerId=profiles[i].id);const byDorsal=new Map(players.map(p=>[p.dorsal,p]));
 const subs=[];
 for(let pi=subAt;pi<=goalAt;pi++){
  const p=all[pi],nums=p.items.filter(shirt),times=p.items.filter(x=>minuteLiteral(x.text)&& (right?x.x>310&&x.x<390:x.x>200&&x.x<280)&&!x.text.startsWith("("));
  for(const t of times){const near=nums.slice().sort((a,b)=>Math.abs(a.y-t.y)-Math.abs(b.y-t.y)).slice(0,2).sort((a,b)=>a.y-b.y);
   if(near.length!==2||near[0].y>=t.y||near[1].y<=t.y||!near.every(x=>byDorsal.has(Number(x.text))))fail("sustitución ambigua");
   const e={...minuteLiteral(t.text),out:Number(near[1].text),in:Number(near[0].text)};
   if(!subs.some(x=>x.minute===e.minute&&x.out===e.out&&x.in===e.in))subs.push(e);
  }
 }
 const scoreRows=[];
 for(let pi=goalAt;pi<all.length;pi++){
  const p=all[pi];
  for(const x of p.items.filter(x=>/^\d+\s*-\s*\d+$/.test(x.text))){
   const other=p.items.filter(y=>Math.abs(y.y-x.y)<4&&y.x>x.X+4), raw=other.find(y=>minuteLiteral(y.text));
   if(!raw)continue;
   const name=normalizeName([...new Set(other.filter(y=>y.x>=raw.X-3&&!minuteLiteral(y.text)).map(y=>y.text))].join(" "));
   scoreRows.push({score:x.text.split("-").map(Number),name,...minuteLiteral(raw.text)})
  }
 }
 let previous=[0,0],goals=new Map(),goalMinutes=new Map(),unmatched=false;
 for(const g of scoreRows){
  const dx=g.score[0]-previous[0],dy=g.score[1]-previous[1];
  if(dx<0||dy<0||dx+dy!==1)fail("secuencia de goles no válida");
  if((right?dy:dx)===1){
   const scorer=players.find(p=>p.name===g.name);
   if(!scorer)unmatched=true;else {goals.set(scorer.playerId,(goals.get(scorer.playerId)??0)+1);goalMinutes.set(scorer.playerId,[...(goalMinutes.get(scorer.playerId)??[]),g.minute])}
  }
  previous=g.score
 }
 const resultLabel=header.find(x=>normalizeName(x.text)==="RESULTADO");if(!resultLabel)fail("resultado no localizado");
 const scores=header.filter(x=>x.y<resultLabel.y&&x.y>resultLabel.y-50&&x.x>240&&x.X<355);
 const explicit=scores.find(x=>/^\d+\s*-\s*\d+$/.test(x.text));let headline;
 if(explicit)headline=explicit.text.split("-").map(Number);
 else {const ns=scores.flatMap(x=>[...x.text.matchAll(/\d+/g)].map(m=>({n:Number(m[0]),x:x.x}))).sort((a,b)=>a.x-b.x);if(ns.length===2)headline=ns.map(x=>x.n)}
 if(!headline||headline[0]!==previous[0]||headline[1]!==previous[1])fail("marcador de cabecera no reconciliado");
 const warnings=[],events=subs.map((s,i)=>({id:"sub-"+i,type:"substitution",minute:s.minute,order:i,out:byDorsal.get(s.out).playerId,in:byDorsal.get(s.in).playerId}));
 for(const p of players){for(const c of p.cards.filter(c=>c.type==="red"))events.push({id:"red-"+p.playerId+"-"+c.minute,type:"dismissal",minute:c.minute,order:events.length,player:p.playerId});
  if(p.cards.filter(c=>c.type==="yellow").length>1)warnings.push({kind:"double-yellow-review",dorsal:p.dorsal,minutes:p.cards.filter(c=>c.type==="yellow").map(c=>c.minute),affectsMinutes:true});
 }
 for(const p of players){
  const remaining=p.incidentMinutes.slice();
  for(const m of [...p.cards.map(c=>c.minute),...(goalMinutes.get(p.playerId)??[])]){
   const i=remaining.indexOf(m);if(i>=0)remaining.splice(i,1)
  }
  if(remaining.length)warnings.push({kind:"unclassified-incidents",dorsal:p.dorsal,minutes:remaining,affectsMinutes:true})
 }
 for(const w of warnings){
  if(!w.affectsMinutes)continue;
  const p=byDorsal.get(w.dorsal);const entered=p.starter||subs.some(s=>s.in===p.dorsal);
  const exit=subs.find(s=>s.out===p.dorsal)?.minute;
  const possible=w.kind==="double-yellow-review"?Math.max(...w.minutes):Math.min(...w.minutes);
  if(!entered||Number.isFinite(exit)&&exit<possible)w.affectsMinutes=false;
 }
 if(unmatched)warnings.push({kind:"unmatched-goal"});
 const duration=config.duration??90;
 const calculated=minutesForMatch({duration,players:players.map(p=>p.playerId),starters:players.filter(p=>p.starter).map(p=>p.playerId),lineupComplete:true,participationComplete:true,events});
 if(calculated.status!=="estimated")fail("cambios o expulsiones incompatibles");
 const gf=previous[right?1:0],ga=previous[right?0:1];
 const participation=players.map(p=>({playerId:p.playerId,dorsal:p.dorsal,starter:p.starter,played:p.starter||subs.some(s=>s.in===p.dorsal),minutes:warnings.some(w=>w.dorsal===p.dorsal&&w.affectsMinutes)?null:calculated.minutes[p.playerId],goals:unmatched?null:goals.get(p.playerId)??0,assists:null,yellow:warnings.some(w=>w.dorsal===p.dorsal&&w.kind==="unclassified-incidents")?null:p.cards.filter(c=>c.type==="yellow").length,redRecorded:warnings.some(w=>w.dorsal===p.dorsal)?null:p.cards.filter(c=>c.type==="red").length,cards:p.cards}));
 return {schemaVersion:1,team:config.team,season:config.season,profiles,matches:[{round:Number(round[1]),date:date[3]+"-"+date[2]+"-"+date[1],venue:right?"away":"home",opponent:config.opponent??(opponentHeader||null),gf,ga,duration,source:"RFFM PDF pendiente de revisión",participation,substitutions:subs,warnings,minutesStatus:warnings.length?"review":"estimated",candidateTotalMinutes:calculated.total,expectedMinutesWithExplicitReds:calculated.expected}]}
}

export function scanPagePixels(data,width,height){
 const scaleX=width/595.2756,scaleY=height/841.8898,rules=[],cards=[];
 function pix(x,y){const i=(y*width+x)*4;return [data[i],data[i+1],data[i+2]]}
 function tone(x,y){const [r,g,b]=pix(x,y);if(r>210&&g>70&&g<210&&b<70)return "yellow";if(r>180&&g<75&&b<75)return "red";return null}
 let ruleStart=null;
 const minX=Math.round(32*scaleX),maxX=Math.round(563*scaleX);
 for(let y=0;y<height;y++){
  let gray=0;for(let x=minX;x<maxX;x+=4){const [r,g,b]=pix(x,y);if(Math.max(r,g,b)-Math.min(r,g,b)<7&&r>=130&&r<=240)gray++}
  const hit=gray>0.85*Math.ceil((maxX-minX)/4);
  if(hit&&ruleStart===null)ruleStart=y;
  if(!hit&&ruleStart!==null){if(y-ruleStart<5*scaleY)rules.push((ruleStart+y-1)/2/scaleY);ruleStart=null}
 }
 const active=[];
 for(let y=0;y<height;y+=2){
  const runs=[];let start=-1,last=null;
  for(let x=minX;x<=maxX;x++){const c=x===maxX?null:tone(x,y);if(c!==last){if(last&&x-start>12*scaleX)runs.push({x:start,X:x,type:last});start=x;last=c}}
  for(const r of runs){const prior=active.find(c=>c.type===r.type&&Math.abs(c.X-r.X)<12*scaleX&&Math.abs(c.x-r.x)<12*scaleX&&y-c.Y<=4);if(prior){prior.Y=y;prior.x=Math.min(prior.x,r.x);prior.X=Math.max(prior.X,r.X)}else active.push({...r,y,Y:y})}
 }
 for(const c of active)if(c.Y-c.y>8*scaleY&&c.Y-c.y<60*scaleY&&c.X-c.x<220*scaleX)cards.push({type:c.type,x:c.x/scaleX,X:c.X/scaleX,y:c.y/scaleY,Y:c.Y/scaleY});
 return {rules,cards}
}

export async function readPdfText(page){
 const reader=page.streamTextContent().getReader(),items=[];
 let complete=false;
 try{
  while(true){const {done,value}=await reader.read();if(done){complete=true;break}if(!Array.isArray(value?.items))throw Error("Fragmento de texto PDF inválido");for(const item of value.items)items.push(item)}
  return {items}
 }finally{
  try{if(!complete)await reader.cancel()}finally{reader.releaseLock()}
 }
}

export async function pdfPages(file){
 if(!file||file.size>30*1024*1024)throw Error("PDF demasiado grande o ausente");
 const lib=await import("../vendor/pdfjs/pdf.min.mjs");
 lib.GlobalWorkerOptions.workerSrc=new URL("../vendor/pdfjs/pdf.worker.min.mjs",import.meta.url).href;
 const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,disableFontFace:false});
 let doc,stage="carga";try{doc=await task.promise;
  if(doc.numPages>80)throw Error("PDF supera 80 páginas");
  const pages=[];
  for(let i=1;i<=doc.numPages;i++){
   stage='página '+i+' / texto';const page=await doc.getPage(i),v=page.getViewport({scale:1}),tc=await readPdfText(page);
   const sx=595.2756/v.width,sy=841.8898/v.height;
   const items=tc.items.filter(t=>typeof t.str==="string"&&t.str.trim()).map(t=>{const m=lib.Util.transform(v.transform,t.transform);return {text:t.str,x:m[4]*sx,X:(m[4]+t.width)*sx,y:(m[5]-t.height/2)*sy}});
   let rules=[],cards=[];
   if(items.some(x=>/^\d{1,2}$/.test(x.text.trim())&&(x.x<85||x.x>510))){
    stage="página "+i+" / render";const scale=1.5, vp=page.getViewport({scale}),canvas=document.createElement("canvas");canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    const ctx=canvas.getContext("2d",{willReadFrequently:true});await page.render({canvasContext:ctx,viewport:vp}).promise;
    ({rules,cards}=scanPagePixels(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height));canvas.width=0;canvas.height=0;
   }
   stage="página "+i+" / limpieza";pages.push({items,rules,cards});page.cleanup();
  }
  return pages;
 }catch(error){throw new Error("PDF.js: "+stage+" — "+(error?.message??"error de lectura"),{cause:error})}finally{await task.destroy()}
}
