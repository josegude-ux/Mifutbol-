import {openDB,readState,writeState,persistence} from './storage.mjs';
import {planImport,applyImport,summarizePlayers,mergeCollective,validateBatch,normalizedMatch,reconcilePersonal} from './history.mjs';
import {createLive,liveClock,changeClock,projectLive,addLiveEvent,reviseLive,finishLive} from './live.mjs';
import {minutesForMatch} from './domain.mjs';
import {backupEnvelope,prepareRestore} from './backup.mjs';
import {pdfPages,parseRffmPages} from './pdf-rffm.mjs';
import {addProfile,reviseClosed,sealBackup,unsealBackup} from './maintenance.mjs';
import {normalizeName} from './pdf-rffm.mjs';
import {participationStats,heatBand,participationBand,metricValue,sortPlayers,seasonDorsals,dorsalIssues,displayName,setSeasonDorsals,validateDorsalReview,dorsalCandidates} from './ui-metrics.mjs';
const main=document.querySelector('#main'), status=document.querySelector('#status');
const collective=await fetch('./data/temporada-2026-2027.json').then(r=>{if(!r.ok)throw Error('No se pudo leer temporada');return r.json()});
let state={team:collective.team,season:collective.season,profiles:[],matches:[],revision:0}, db, view='inicio', editor=false, pending=null;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
const btn=(label,fn)=>{const e=el('button',label);e.onclick=fn;return e};
const section=(heading)=>{const s=el('section');s.append(el('h2',heading));main.append(s);return s};
const say=t=>status.textContent=t;
try{db=await openDB();state=await readState(db)??state;say('LAB · Datos individuales solo en este dispositivo')}catch(e){say('Almacenamiento no disponible: '+e.message)}
const known=(n,missing)=>missing?(n?'~'+n+' (parcial)':'—'):n;
function table(s,headers,rows){const wrap=el('div',undefined,'scroll'),t=el('table'),h=el('tr');headers.forEach(x=>h.append(el('th',x)));t.append(h);rows.forEach(row=>{const r=el('tr');row.forEach(x=>{const c=el('td');if(x instanceof Node)c.append(x);else c.textContent=String(x);r.append(c)});t.append(r)});wrap.append(t);s.append(wrap)}
const ui={metric:'minutes',period:'season',from:1,to:null,query:'',rosterQuery:'',statsMode:'players',evolutionId:null,reviewShirts:false};
const seasonMatches=()=>mergeCollective(collective.matches,state.matches);
const phaseLabel={first:'1ª parte',break:'Descanso',second:'2ª parte',finished:'Finalizado'};
const eventLabel={goal:'Gol propio',rivalGoal:'Gol rival',yellow:'Amarilla',dismissal:'Expulsión',substitutionGroup:'Cambios'};
function range(){const a=seasonMatches();return ui.period==='five'?[a.slice(-5)[0]?.round??1,a.at(-1)?.round??1]:ui.period==='custom'?[ui.from,ui.to??a.at(-1)?.round??1]:[1,Infinity]}
function playerStats(){return participationStats(state,seasonMatches(),...(view==='estadisticas'?range():[1,Infinity]))}
function setView(v){view=v;pending=null;ui.reviewShirts=false;render();window.scrollTo(0,0)}
function navState(){main.dataset.view=view;document.querySelectorAll('#nav button').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
function cardMetric(k,v){const d=el('div',undefined,'metric');d.append(el('strong',v),el('span',k));return d}
function metricGrid(s,items){const d=el('div',undefined,'stats');for(const [k,v] of items)d.append(cardMetric(k,v));s.append(d)}
function dorsal(p){const d=el('span',undefined,'dorsal kit-dorsal'+(p.dorsal===12?' featured':''));d.append(el('span',p.dorsal??'—','kit-number'));return d}
function bar(value,max=100,band='orange'){const p=el('progress',undefined,'participation-bar '+band);p.max=Math.max(1,max);p.value=Math.max(0,Math.min(p.max,value??0));p.setAttribute('aria-label',value==null?'Sin dato':String(value));return p}
function resultChip(m){return el('span',m.gf+'–'+m.ga,'result '+(m.gf>m.ga?'win':m.gf===m.ga?'draw':'loss'))}
function matchRow(m){const r=el('div',undefined,'match-row');const a=el('div',undefined,'match-info');a.append(el('strong',m.opponent),el('small','J'+m.round+' · '+(m.date??'—')+' · '+(m.venue==='home'?'Local':m.venue==='away'?'Visitante':'—')));r.append(a,resultChip(m));return r}
function hero(s,kicker,title,sub){s.classList.add('hero');const banner=el('div',undefined,'stadium-banner');banner.append(el('div',kicker,'eyebrow'),el('h2',title),el('p',sub,'muted'));const mark=el('span','ADTCF','club-type');mark.setAttribute('aria-hidden','true');banner.append(mark);s.replaceChildren(banner)}
function periodControls(s){const row=el('div',undefined,'filter-row');for(const [v,label] of [['season','Temporada'],['five','Últimas 5'],['custom','Intervalo']]){const b=btn(label,()=>{ui.period=v;render()});b.setAttribute('aria-pressed',String(ui.period===v));row.append(b)}s.append(row);if(ui.period==='custom'){const a=fieldInput('number',String(ui.from),'Desde jornada'),b=fieldInput('number',String(ui.to??seasonMatches().at(-1)?.round??1),'Hasta jornada');a.min=b.min='1';const r=el('div',undefined,'filter-row');const label1=el('label','Desde');label1.append(a);const label2=el('label','Hasta');label2.append(b);r.append(label1,label2,btn('Aplicar',()=>{const f=Number(a.value),t=Number(b.value);if(!Number.isInteger(f)||!Number.isInteger(t)||f<1||t<f){say('Intervalo incorrecto');return}ui.from=f;ui.to=t;render()}));s.append(r)}}
const metricOptions=[['minutes','Minutos'],['starts','Titular'],['played','Partidos'],['goals','Goles'],['assists','Asist.'],['yellow','TA'],['red','TR'],['dorsal','Dorsal']];
function valueLabel(p,metric){if(metric==='dorsal')return p.dorsal??'—';if(metric==='minutes')return p.knownRows?(p.complete?'':'≥ ')+p.knownMinutes+'′':'—';if(metric==='played'||metric==='starts'){const n=metricValue(p,metric);return n===null?'—':(p.rows.some(r=>r.played===null)?'≥ ':'')+n}const n=metricValue(p,metric);return n===null?'—':(p[metric+'Missing']||p.rows.some(r=>r.played===null)?'≥ ':'')+n}
function playerRow(p,metric,max,rank=null){const r=btn('',()=>showProfile(p));r.className='player-row'+(p.dorsal===12?' featured-row':'');const head=el('div',undefined,'player-head');const label=el('span',displayName(p.name),'player-name');label.title=p.name;if(rank!==null)head.append(el('span',String(rank),'rank-number'));head.append(dorsal(p),label,el('strong',valueLabel(p,metric),'player-value'));r.append(head);
 if(metric==='minutes'){const foot=el('div',undefined,'bar-line');foot.append(bar(p.lowerBound,100,participationBand(p)),el('span',p.percent===null?(p.lowerBound===null?'—':'≥ '+Math.round(p.lowerBound)+'%'):(Math.round(p.percent)+'%'),'bar-percent heat-value '+participationBand(p)));r.append(foot);if(!p.complete)r.append(el('small',p.knownRows+' de '+p.rows.length+' jornadas con minutos · mínimo confirmado','muted'))}
 else if(metric!=='dorsal')r.append(bar(metricValue(p,metric),max,'orange'));
 if(p.dorsalStatus==='conflict')r.append(el('small','Dorsal pendiente · actas: '+p.observedDorsals.join(', '),'notice'));
 return r}
function showProfile(p){main.replaceChildren();window.scrollTo(0,0);const st=playerStats().find(x=>x.id===p.id);if(!st){render();return}const s=section('Ficha individual');s.classList.add('profile-hero');s.append(btn('Volver a '+(view==='estadisticas'?'estadísticas':view==='inicio'?'inicio':'plantilla'),()=>render()));const identity=el('div',undefined,'identity');identity.append(dorsal(st),el('h2',displayName(st.name)));s.append(identity);if(st.dorsalStatus==='conflict')s.append(el('p','Dorsal de temporada pendiente de revisión · actas: '+st.observedDorsals.join(', '),'notice'));if(st.dorsalConfirmed)s.append(el('p','Dorsal de temporada confirmado localmente'+(st.dorsalDiscrepancy?' · Actas originales: '+st.observedDorsals.join(', '):''),'muted'));metricGrid(s,[['Minutos est.',valueLabel(st,'minutes')],['Participación',st.percent===null?(st.lowerBound===null?'—':'≥ '+Math.round(st.lowerBound)+'%'):Math.round(st.percent)+'%'],['Partidos',valueLabel(st,'played')],['Titular',valueLabel(st,'starts')],['Goles',valueLabel(st,'goals')],['Asist.',valueLabel(st,'assists')],['TA',valueLabel(st,'yellow')],['TR',valueLabel(st,'red')]]);
 const peer=playerStats().filter(x=>x.complete);const avg=peer.length?peer.reduce((n,x)=>n+x.percent,0)/peer.length:null;
 const c=section('Participación comparada');c.append(el('p',avg===null?'Sin media comparable: faltan jornadas completas.':'Media de perfiles con cobertura completa: '+Math.round(avg)+'% ('+peer.length+' jugadores)','muted'),bar(st.lowerBound,100,participationBand(st)));if(!st.complete&&st.lowerBound!==null)c.append(el('p','≥ '+Math.round(st.lowerBound)+'% · mínimo confirmado; cobertura incompleta.','muted'));if(avg!==null)c.append(bar(avg,100,'orange'));
 const h=section('Evolución por jornadas');for(const m of st.rows){const r=el('div',undefined,'round-row');r.append(el('span','J'+m.round),bar(m.minutes,m.duration,heatBand(m.minutes===null?null:100*m.minutes/m.duration)),el('strong',m.minutes===null?'—':m.minutes+'′'));h.append(r)}
 const t=section('Histórico del intervalo');for(const m of st.rows.slice().reverse()){const r=el('div',undefined,'match-row');const a=el('div',undefined,'match-info');a.append(el('strong','J'+m.round+' · '+m.opponent),el('small',m.starter===null?'Sin registro individual':(m.starter?'Titular':m.played?'Suplente utilizado':'No participó')+' · Dorsal '+(m.dorsal??'—')+' · Goles '+(m.goals??'—')));r.append(a,el('strong',m.minutes===null?'—':m.minutes+'′'));t.append(r)}}
function lineupContent(s,rows){const starters=rows.filter(p=>p.starter).sort((a,b)=>a.dorsal-b.dorsal),bench=rows.filter(p=>!p.starter).sort((a,b)=>a.dorsal-b.dorsal);s.append(el('p','Titulares registrados · disposición ilustrativa, sin posiciones tácticas confirmadas.','muted'));const field=el('div',undefined,'pitch-view');for(const p of starters){const item=el('div',undefined,'pitch-player');item.append(dorsal(p),el('span',nameOf(p.playerId),'pitch-name'));field.append(item)}if(!starters.length)field.append(el('p','Sin titulares registrados','muted'));s.append(field,el('h3','Suplentes registrados'));const list=el('div',undefined,'bench-list');for(const p of bench){const row=el('div',undefined,'bench-player');row.append(dorsal(p),el('span',nameOf(p.playerId)));list.append(row)}if(!bench.length)list.append(el('p','Sin suplentes registrados','muted'));s.append(list)}
function showLineup(m){main.replaceChildren();window.scrollTo(0,0);const s=section('Alineación · J'+m.round);s.append(btn('Volver a partidos',()=>render()),el('p',m.opponent,'eyebrow'));lineupContent(s,m.participation);}
function renderTeamStats(s){
 const [from,to]=range(),a=seasonMatches().filter(m=>m.round>=from&&m.round<=to),w=a.filter(m=>m.gf>m.ga).length,e=a.filter(m=>m.gf===m.ga).length,gf=a.reduce((n,m)=>n+m.gf,0),ga=a.reduce((n,m)=>n+m.ga,0);
 metricGrid(s,[['PJ',a.length],['Puntos',3*w+e],['Victorias',w],['Empates',e],['Derrotas',a.length-w-e],['GF / GC',gf+' / '+ga]]);
 const box=el('div',undefined,'team-overview');box.append(cardMetric('Goles a favor / partido',a.length?(gf/a.length).toFixed(2):'—'),cardMetric('Goles en contra / partido',a.length?(ga/a.length).toFixed(2):'—'));s.append(box);
 const form=el('div',undefined,'form-strip');for(const m of a.slice(-5)){const chip=resultChip(m);chip.textContent=m.gf>m.ga?'V':m.gf===m.ga?'E':'D';chip.setAttribute('aria-label','J'+m.round+' '+chip.textContent);form.append(chip)}s.append(el('h3','Forma reciente'),form);
 renderTeamEvolution(s,a);
 const players=playerStats();for(const [metric,label] of [['minutes','Más minutos conocidos'],['goals','Más goles conocidos'],['assists','Más asistencias conocidas']]){const ranked=sortPlayers(players,metric).filter(p=>(metricValue(p,metric)??0)>0).slice(0,3);s.append(el('h3',label));if(!ranked.length)s.append(el('p','Sin registros positivos confirmados','muted'));else for(const p of ranked)s.append(playerRow(p,metric,Math.max(1,...ranked.map(x=>metricValue(x,metric)??0))))}s.append(el('p','Los rankings se basan en registros conocidos y pueden estar incompletos. No son valoraciones de rendimiento.','notice'))
}

function rosterMatches(p,q){return !q||normalizeName(p.name).includes(normalizeName(q))||String(p.dorsal??'').includes(q)||p.observedDorsals?.some(n=>String(n).includes(q))}
function directoryRow(p){
 const r=btn('',()=>showProfile(p));r.className='directory-row'+(p.dorsal===12?' featured-row':'');
 const info=el('span',undefined,'directory-info'),name=el('strong',displayName(p.name),'player-name');name.title=p.name;
 const detail=p.dorsalStatus==='conflict'?'Revisar dorsales: '+p.observedDorsals.join(' / '):p.dorsalStatus==='unknown'?'Dorsal sin confirmar':p.dorsalConfirmed?'Dorsal confirmado':'Dorsal según actas';
 info.append(name,el('small',detail,p.dorsalStatus==='fixed'?'muted':'notice'));
 r.append(dorsal(p),info,el('span','›','directory-arrow'));return r
}
function renderDorsalReview(s,players){
 const panel=el('section');panel.className='dorsal-review';panel.append(el('h3','Revisión privada de dorsales'),el('p','Confirma únicamente números que conozcas. Los campos vacíos mantienen la inferencia de las actas; borrar un número confirmado vuelve a esa inferencia. Las actas originales no se cambian.','muted'));
 const known=validateDorsalReview(state),ordered=[...players].sort((a,b)=>Number(a.dorsalStatus==='fixed')-Number(b.dorsalStatus==='fixed')||a.name.localeCompare(b.name,'es')),fields=[];
 for(const p of ordered){
  const line=el('div',undefined,'dorsal-review-row'),info=el('div'),label=el('strong',displayName(p.name));
  info.append(label,el('small','Actas: '+(p.observedDorsals.join(' / ')||'—')+(p.dorsalConfirmed?' · Confirmado':p.dorsalStatus==='fixed'?' · Inferido':' · Pendiente'),'muted'));
  const field=fieldInput('number',known.get(p.id)??'','Confirmar dorsal de '+p.name);field.min='1';field.step='1';field.placeholder=p.dorsal??'—';fields.push({id:p.id,field});line.append(info,field);panel.append(line)
 }
 const message=el('p','','notice');message.id='dorsal-review-status';message.setAttribute('role','status');
 const save=btn('Guardar dorsales confirmados',async()=>{
  if(writing||!editor||!db||state.live){message.textContent='Revisión bloqueada durante un partido o sin edición local.';return}
  try{
   const next=setSeasonDorsals(state,fields.filter(x=>x.field.value.trim()!=='').map(x=>({playerId:x.id,dorsal:Number(x.field.value)})));
   if(next===state){message.textContent='No hay cambios que guardar.';return}
   if(!confirm('¿Confirmar asignaciones de temporada? Las actas originales no se modifican.'))return;
   save.disabled=true;await persistNext(next);ui.reviewShirts=false;say('Dorsales confirmados localmente');render()
  }catch(e){message.textContent=e.message;save.disabled=false}
 });save.disabled=!db||!!state.live;
 panel.append(message,save,btn('Cancelar revisión',()=>{ui.reviewShirts=false;render()}));s.append(panel)
}
function renderDirectory(){
 const s=section('Plantilla');s.classList.add('directory-panel');
 const players=sortPlayers(participationStats(state,seasonMatches()),'dorsal'),pendingCount=players.filter(p=>p.dorsalStatus!=='fixed').length;
 s.append(el('p',collective.team+' · '+collective.season,'muted'));
 metricGrid(s,[['Jugadores',players.length],['Dorsales asignados',players.length-pendingCount],['Pendientes',pendingCount]]);
 if(!players.length){s.append(el('p','Sin perfiles locales. Importa una base revisada en Más.','notice'));return}
 const review=btn(ui.reviewShirts?'Cerrar revisión':'Revisar dorsales',()=>{if(!editor){say('Habilita edición local desde Más para confirmar dorsales');setView('configuracion');return}if(state.live){say('Finaliza el partido antes de revisar dorsales');return}ui.reviewShirts=!ui.reviewShirts;render()});
 s.append(review);
 if(ui.reviewShirts&&editor&&!state.live)renderDorsalReview(s,players);
 const search=fieldInput('search',ui.rosterQuery,'Buscar en plantilla');search.placeholder='Buscar nombre o dorsal';
 const list=el('div',undefined,'directory-list');
 const fill=()=>{list.replaceChildren();for(const p of players.filter(p=>rosterMatches(p,ui.rosterQuery.trim())))list.append(directoryRow(p));if(!list.childElementCount)list.append(el('p','Sin coincidencias','muted'))};
 search.oninput=()=>{ui.rosterQuery=search.value;fill()};s.append(search,list);fill();
 s.append(el('p','Orden por dorsal de temporada; los pendientes aparecen al final. Las posiciones no están confirmadas.','muted'))
}
function renderEvolutionRows(s,st){
 for(const m of st.rows){const r=el('div',undefined,'round-row');r.append(el('span','J'+m.round),bar(m.minutes,m.duration,heatBand(m.minutes===null?null:100*m.minutes/m.duration)),el('strong',m.minutes===null?'—':m.minutes+'′'));s.append(r)}
}
function renderPlayerEvolution(s,stats){
 s.append(el('h3','Evolución por jornadas'));
 if(!stats.length){s.append(el('p','Sin datos individuales locales.','muted'));return}
 const ordered=sortPlayers(stats,'dorsal'),select=selectOf(ordered.map(p=>[p.id,(p.dorsal??'—')+' · '+displayName(p.name)]));
 select.setAttribute('aria-label','Jugador para evolución');select.className='evolution-select';select.value=ordered.some(p=>p.id===ui.evolutionId)?ui.evolutionId:(ordered.find(p=>p.dorsal===12)??ordered[0]).id;
 const plot=el('div',undefined,'evolution-plot');
 const fill=()=>{ui.evolutionId=select.value;const p=ordered.find(x=>x.id===select.value);plot.replaceChildren();metricGrid(plot,[['Minutos est.',valueLabel(p,'minutes')],['Partidos',valueLabel(p,'played')],['Titular',valueLabel(p,'starts')]]);renderEvolutionRows(plot,p);plot.append(btn('Ver ficha individual',()=>showProfile(p)))};
 select.onchange=fill;s.append(select,plot);fill();s.append(el('p','— = minutos sin confirmar. Los colores expresan participación por encuentro.','muted'))
}
function renderTeamEvolution(s,matches){
 s.append(el('h3','Evolución colectiva por jornadas'));const chart=el('div',undefined,'team-evolution'),max=Math.max(1,...matches.flatMap(m=>[m.gf,m.ga]));
 if(!matches.length)chart.append(el('p','Sin jornadas en el intervalo','muted'));
 for(const m of matches){const row=el('div',undefined,'team-evolution-row'),bars=el('div',undefined,'team-evolution-bars');bars.append(bar(m.gf,max,'high'),bar(m.ga,max,'low'));row.append(el('span','J'+m.round),bars,el('strong',m.gf+'–'+m.ga));chart.append(row)}
 s.append(el('p','Verde: goles a favor · Rojo: goles en contra','muted'),chart)
}
function renderStatistics(){
 const s=section('Estadísticas de plantilla');s.classList.add('statistics-panel');s.append(el('p',collective.team+' · '+collective.season,'muted'));
 const tabs=el('div',undefined,'filter-row');for(const [v,label] of [['players','Comparativas'],['evolution','Evolución'],['team','Equipo']]){const b=btn(label,()=>{ui.statsMode=v;render()});b.setAttribute('aria-pressed',String(ui.statsMode===v));tabs.append(b)}s.append(tabs);periodControls(s);
 if(ui.statsMode==='team'){renderTeamStats(s);return}
 const stats=playerStats();if(ui.statsMode==='evolution'){renderPlayerEvolution(s,stats);return}
 if(!stats.length){s.append(el('p','Sin datos individuales locales. Importa una base revisada en Más.','notice'));return}
 const [from,to]=range();metricGrid(s,[['Perfiles con registro',stats.filter(p=>p.rows.some(r=>r.played!==null)).length],['Jornadas',seasonMatches().filter(m=>m.round>=from&&m.round<=to).length],['Min. posibles / jugador',stats[0].possible]]);
 const controls=el('div',undefined,'filter-row');for(const [key,label] of metricOptions){const b=btn(label,()=>{ui.metric=key;render()});b.setAttribute('aria-pressed',String(ui.metric===key));controls.append(b)}s.append(controls);
 const search=fieldInput('search',ui.query,'Buscar jugador o dorsal');search.placeholder='Buscar nombre o dorsal';s.append(search,el('h3',ui.metric==='dorsal'?'Comparativa por dorsal':'Ranking · '+metricOptions.find(x=>x[0]===ui.metric)[1]));
 const list=el('div',undefined,'player-list'),sorted=sortPlayers(stats,ui.metric),max=Math.max(1,...stats.map(p=>metricValue(p,ui.metric)??0));
 const fill=()=>{list.replaceChildren();sorted.forEach((p,i)=>{if(rosterMatches(p,ui.query.trim()))list.append(playerRow(p,ui.metric,max,ui.metric==='dorsal'?null:i+1))});if(!list.childElementCount)list.append(el('p','Sin coincidencias','muted'))};
 search.oninput=()=>{ui.query=search.value;fill()};fill();s.append(list);
 if(ui.metric==='minutes'){const legend=el('div',undefined,'heat-legend');for(const [name,band] of [['0–20%','low'],['21–40%','low-mid'],['41–60%','mid'],['61–80%','mid-high'],['81–100%','high']])legend.append(el('span',name,band));s.append(legend,el('p','Porcentaje sobre minutos reglamentarios posibles del intervalo. 90 min nominales si el acta local no aporta duración. Gris = sin minutos conocidos; ≥ indica mínimo confirmado. Si faltan datos, el color corresponde al mínimo conocido y puede aumentar. El color mide participación, no rendimiento.','notice'))}
}

function render(){main.replaceChildren();navState();
 if(view==='inicio'){const a=seasonMatches(),s=section(collective.team);hero(s,'MI FÚTBOL · '+collective.season,collective.team,collective.competition+' · Grupo '+collective.group);const w=a.filter(m=>m.gf>m.ga).length,e=a.filter(m=>m.gf===m.ga).length,d=a.length-w-e;metricGrid(s,[['Puntos',3*w+e],['Partidos',a.length],['Victorias',w],['Empates',e],['Derrotas',d],['GF / GC',a.reduce((n,m)=>n+m.gf,0)+' / '+a.reduce((n,m)=>n+m.ga,0)]]);
 const next=section(state.live?'Partido en curso':'Día de partido');next.classList.add('match-day');next.append(el('p',state.live?'J'+state.live.round+' · '+state.live.opponent:'Próximo encuentro sin confirmar.','muted'));const go=btn(state.live?'Volver al directo':'Abrir directo',()=>setView('directo'));go.className='primary';next.append(go);
 const r=section('Últimos resultados');const form=el('div',undefined,'form-strip');for(const m of a.slice(-5)){const chip=resultChip(m);chip.textContent=m.gf>m.ga?'V':m.gf===m.ga?'E':'D';chip.setAttribute('aria-label','J'+m.round+' '+chip.textContent);form.append(chip)}r.append(form);for(const m of a.slice(-3).reverse())r.append(matchRow(m));r.append(btn('Todos los partidos',()=>setView('partidos')));
 const f=section('Dorsal destacado · 12');f.classList.add('spotlight');const candidates=participationStats(state,a).filter(x=>x.dorsal===12);if(candidates.length===1)f.append(playerRow(candidates[0],'minutes',100));else f.append(el('p',candidates.length?'Varios perfiles con dorsal 12: revisa la plantilla.':'Sin perfil local identificado con dorsal 12.','muted'));f.append(btn('Ver plantilla',()=>setView('plantilla')));main.insertBefore(f,r);}
 else if(view==='partidos'){const s=section('Partidos');s.append(el('p','Resultados disponibles · '+collective.season,'muted'));for(const m of seasonMatches().slice().reverse()){const r=matchRow(m);const local=state.matches.find(x=>x.round===m.round);if(local?.participation?.length){const b=btn('Alineación',()=>showLineup(local));b.className='lineup-link';b.setAttribute('aria-label','Alineación J'+m.round);r.append(b)}if(editor&&state.matches.some(x=>x.round===m.round&&x.liveRecord&&x.source==='Registro personal')){const b=btn('Revisar',()=>renderClosed(m.round));r.append(b)}s.append(r)}}
 else if(view==='directo'){renderLive();}
 else if(view==='plantilla'){renderDirectory()}
 else if(view==='estadisticas'){renderStatistics()}
 else {const s=section('Configuración LAB');s.append(el('p','Modo consulta por defecto. El modo edición es un control de interfaz local, no una autenticación.'),btn(editor?'Volver a consulta':'Habilitar edición local',()=>{editor=!editor;pending=null;render()}),btn('Cambiar contraste',()=>document.body.classList.toggle('sun')),btn('Comprobar persistencia',async()=>{const p=await persistence();say(p.persisted?'Persistencia concedida':'Persistencia no concedida o no disponible. Conserva copias externas.')}));if(editor){renderProfileAdd();renderBackup();renderPdfImport();renderHistoryImport();}}
}
document.querySelector('#nav').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b){setView(b.dataset.view)}});

let writing=false;
async function persistNext(next){
 if(!editor||!db||writing)throw Error('Edición o almacenamiento no disponible');
 if(next.revision!==state.revision+1)throw Error('Revisión local incorrecta');
 writing=true;try{state=await writeState(db,next,state.revision)}finally{writing=false}
}

const HISTORY_IMPORT_LIMIT=2*1024*1024;
async function decodeHistoryText(raw){
 if(typeof raw!=='string'||raw.length>HISTORY_IMPORT_LIMIT)throw Error('Archivo o texto demasiado grande (máximo 2 MB).');
 const clean=raw.trim().replace(/^\uFEFF/,'');
 if(!clean.startsWith('MIFUTBOL1:'))return JSON.parse(clean);
 if(typeof DecompressionStream!=='function')throw Error('Este navegador no admite el código comprimido. Usa JSON o TXT.');
 const encoded=clean.slice(10).replace(/\s/g,'');
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>HISTORY_IMPORT_LIMIT)throw Error('Contenido descomprimido demasiado grande.');chunks.push(value)}}
 catch(e){await reader.cancel().catch(()=>{});throw e}finally{reader.releaseLock()}
 return JSON.parse(await new Blob(chunks).text());
}
function renderHistoryImport(){
 const x=section('Importar histórico revisado (JSON local)');
 x.append(el('p','Selecciona el archivo histórico JSON o TXT. Si iPhone no permite elegirlo, copia y pega el contenido o código privado. Nada sale del dispositivo.'));
 const file=fieldInput('file','','Selecciona histórico (JSON o TXT)'); // Deliberately no accept filter: iOS may mislabel downloaded files.
 const paste=el('textarea');paste.id='history-paste';paste.rows=3;paste.placeholder='Pega aquí el histórico privado';paste.setAttribute('aria-label','Pegar histórico privado');paste.spellcheck=false;paste.autocapitalize='off';paste.autocomplete='off';
 const summary=el('p','Selecciona un archivo o pega el contenido.');summary.id='history-import-summary';summary.setAttribute('role','status');
 let ticket=0,staged=null,revision=null;
 const clear=()=>{ticket++;staged=null;revision=null;pending=null;save.disabled=true;return ticket};
 const preview=async(getText)=>{
  const current=clear();summary.textContent='Comprobando histórico…';
  try{
   const candidate=await decodeHistoryText(await getText());
   if(current!==ticket||!x.isConnected||!editor)return;
   const plan=planImport(state,candidate);mergeCollective(collective.matches,[...state.matches,...plan.newMatches]);
   const conflicts=plan.conflicts.length+plan.profileConflicts.length;
   summary.textContent='Nuevas: '+plan.newMatches.length+' · Duplicadas: '+plan.duplicates.length+' · Conflictos: '+conflicts+' · Conciliaciones: '+plan.reconciliations.length;for(const m of plan.reconciliations)summary.textContent+=' · J'+m.round+': '+m.reconciliation.differences.map(d=>'dorsal '+d.dorsal+' '+d.field+': '+(d.before??'—')+' → '+(d.official??'—')).join('; ');const shirts=dorsalIssues(state,{profiles:candidate.profiles,matches:plan.newMatches});if(shirts.length)summary.textContent+=' · Dorsales a revisar: '+shirts.map(p=>displayName(p.name)+' ('+p.observed.join('/')+')').join('; ')+'. Se conservan las actas originales.';
   if(!conflicts&&db&&!state.live){staged=candidate;pending=candidate;revision=state.revision;save.disabled=false}
   else if(state.live)summary.textContent+=' · Finaliza el partido antes de importar.';
  }catch(e){if(current===ticket&&x.isConnected){summary.textContent='Archivo o texto no válido: '+e.message;save.disabled=true;pending=null}}
 };
 const save=btn('Confirmar importación',async()=>{
  save.disabled=true;
  try{
   if(!editor||writing||!staged||state.live)throw Error('Importación bloqueada. Revisa el histórico y finaliza el partido si está abierto.');
   if(revision!==state.revision)throw Error('El histórico ha cambiado. Vuelve a revisar la importación.');
   const next=applyImport(state,staged);mergeCollective(collective.matches,next.matches);
   if(next!==state)await persistNext(next);clear();paste.value='';say('Importación confirmada');render()
  }catch(e){clear();summary.textContent=e.message;say(e.message)}
 });save.disabled=true;
 file.onchange=()=>{paste.value='';const chosen=file.files?.[0];if(!chosen){clear();summary.textContent='Selecciona un archivo.';return}preview(()=>{if(chosen.size>HISTORY_IMPORT_LIMIT)throw Error('Archivo demasiado grande (máximo 2 MB).');return chosen.text()})};
 paste.oninput=()=>{file.value='';clear();summary.textContent='Pulsa Revisar texto pegado antes de guardar.'};
 const review=btn('Revisar texto pegado',()=>{file.value='';preview(()=>paste.value)});
 x.append(file,el('p','O pega los datos:','muted'),paste,review,summary,save)
}

function actionButton(label,fn){return btn(label,async()=>{if(writing)return;try{await fn();render()}catch(e){say(e.message)}})}
async function saveLive(live){await persistNext({...state,live,revision:state.revision+1});say('Guardado local')}
function selectOf(items){const s=el('select');for(const [v,label] of items){const o=el('option',label);o.value=v;s.append(o)}return s}
function fieldInput(type,value,label){const x=el('input');x.type=type;x.value=value;x.setAttribute('aria-label',label);return x}
const nameOf=id=>displayName(state.profiles.find(p=>p.id===id)?.name??(id?.startsWith('pending-dorsal:')?'Dorsal '+id.split(':').at(-1):'Pendiente'));
async function downloadBackup(){const data=await sealBackup(backupEnvelope(state,new Date().toISOString()));const b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(b),a=el('a');a.href=url;a.download='mi-futbol-copia-privada.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function renderBackup(){
 const s=section('Copia privada completa');s.append(el('p','Contiene información nominal y partido en curso. Guarda únicamente en una ubicación privada.'),btn('Exportar copia',async()=>{try{await downloadBackup();say('Copia con SHA-256 preparada')}catch(e){say(e.message)}}));
 const file=fieldInput('file','','Selecciona copia privada');file.accept='.json,application/json';const info=el('p','Selecciona una copia para revisar');let prepared=null;
 const restore=actionButton('Sustituir por copia revisada',async()=>{if(state.live)throw Error('No restaures durante un partido');if(!prepared||!confirm('¿Sustituir el histórico local? Exporta antes una copia actual.'))return;await persistNext(prepareRestore(state,prepared,validateBatch,projectLive,mergeCollective,collective.matches));say('Copia restaurada')});restore.disabled=true;
 file.onchange=async()=>{prepared=null;restore.disabled=true;try{const raw=JSON.parse(await file.files[0].text());const candidate=await unsealBackup(raw,{allowLegacy:raw.version===1&&confirm('Copia antigua sin SHA-256. ¿Revisarla igualmente?')});const s=prepareRestore(state,candidate,validateBatch,projectLive,mergeCollective,collective.matches);prepared=candidate;info.textContent=s.matches.length+' jornadas · '+s.profiles.length+' perfiles · '+(s.live?'partido en curso':'sin partido en curso');restore.disabled=!db||!!state.live}catch(e){info.textContent=e.message}};
 s.append(file,info,restore)
}
function renderLive(){
 const s=section('Registro en directo · LAB');s.classList.add('live-panel');
 if(!editor){s.append(el('p','Activa edición local desde Más. No es autenticación.'),btn('Ir a Más',()=>setView('configuracion')));return}
 if(!db){s.append(el('p','Almacenamiento no disponible. Registro bloqueado.'));return}
 if(!state.live){
  const round=fieldInput('number',String(Math.max(0,...mergeCollective(collective.matches,state.matches).map(m=>m.round))+1),'Jornada'), date=fieldInput('date',new Date().toISOString().slice(0,10),'Fecha'), opponent=fieldInput('text','','Rival'), venue=selectOf([['home','Local'],['away','Visitante']]), duration=fieldInput('number','45','Minutos por parte');
  s.append(el('p','Jornada, fecha, rival, local/visitante y minutos por parte'),round,date,opponent,venue,duration,el('h3','Convocatoria y titulares'));
  const suggestions=dorsalCandidates(state),fixed=validateDorsalReview(state),projected=seasonDorsals(state);
  const numbers=new Set([...suggestions.keys(),...Array.from({length:25},(_,i)=>i+1),...Array.from(projected.values()).flatMap(p=>p.observed)]);
  const roles=new Map(),chosen=new Map(),grid=el('div',undefined,'quick-shirts'),summary=el('p'),mode=selectOf([['starter','Titulares'],['bench','Suplentes']]);mode.setAttribute('aria-label','Seleccionar como');
  const extra=fieldInput('number','','Nuevo dorsal');extra.min='1';
  const refresh=()=>{
   grid.replaceChildren();
   summary.textContent='Titulares '+[...roles.values()].filter(x=>x==='starter').length+'/11 · Suplentes '+[...roles.values()].filter(x=>x==='bench').length+' · No convocados '+(numbers.size-roles.size);
   for(const n of [...numbers].sort((a,b)=>a-b)){
    const info=suggestions.get(n),fixedId=[...fixed].find(([,v])=>v===n)?.[0],habitual=info?.suggested??[...projected].find(([,p])=>p.dorsal===n)?.[0]??'';
    const current=chosen.has(n)?chosen.get(n):habitual;
    const item=el('div',undefined,'quick-shirt '+(roles.get(n)??'no')+(n===12?' featured-row':''));
    const button=btn(String(n),()=>{if(roles.get(n)===mode.value){roles.delete(n)}else{if(mode.value==='starter'&&[...roles.values()].filter(x=>x==='starter').length>=11){say('Máximo once titulares');return}roles.set(n,mode.value)}refresh()});
    button.setAttribute('aria-label','Seleccionar dorsal '+n);button.setAttribute('aria-pressed',String(roles.has(n)));
    const ranked=info?.options??[],ids=new Set(ranked.map(p=>p.playerId));
    const options=[['','Sin identificar'],...ranked.map(p=>[p.playerId,displayName(p.name)+' · '+p.count+' actas'+(p.confirmed?' · confirmado':'')]),...state.profiles.filter(p=>!ids.has(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'es')).map(p=>[p.id,displayName(p.name)])];
    const select=selectOf(options);select.setAttribute('aria-label','Jugador dorsal '+n);select.value=current;
    select.onchange=()=>{chosen.set(n,select.value)};
    if(fixedId){select.value=fixedId;select.disabled=true}
    item.append(button,select);grid.append(item)
   }
  };
  s.append(summary,mode,grid,extra,btn('Añadir dorsal',()=>{const n=Number(extra.value);if(!Number.isSafeInteger(n)||n<1||n>999){say('Dorsal inválido');return}numbers.add(n);extra.value='';refresh()}));refresh();
  s.append(actionButton('Preparar encuentro',async()=>{
   const r=Number(round.value),used=new Set();
   const roster=[...roles].map(([n,role])=>{
    const fixedId=[...fixed].find(([,v])=>v===n)?.[0],candidate=fixedId??(chosen.has(n)?chosen.get(n):suggestions.get(n)?.suggested??[...projected].find(([,p])=>p.dorsal===n)?.[0]??'');
    if(candidate&&fixed.has(candidate)&&fixed.get(candidate)!==n)throw Error('Jugador con otro dorsal confirmado');
    const playerId=candidate||'pending-dorsal:'+r+':'+n;
    if(used.has(playerId))throw Error('Jugador seleccionado con dos dorsales; revisa los nombres');
    used.add(playerId);return {playerId,dorsal:n,starter:role==='starter',...(candidate?{}:{unidentified:true})}
   });
   await saveLive(createLive({round:r,date:date.value,opponent:opponent.value,venue:venue.value,partMinutes:Number(duration.value),roster},state.profiles,mergeCollective(collective.matches,state.matches).map(m=>m.round)))
  }));return
 }
 const l=state.live,p=projectLive(l),clock=el('h2','', 'clock');clock.id='live-clock';const update=()=>{try{const t=liveClock(state.live.clock,Date.now());clock.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}catch(e){clock.textContent='Reloj pendiente de corregir'}};update();
 const board=el('div',undefined,'scoreboard');board.append(el('div','J'+l.round+' · '+(l.venue==='home'?'Local':'Visitante'),'eyebrow'));const score=el('div',undefined,'score-line');score.append(el('span','TORREJÓN'),el('strong',p.gf+' – '+p.ga),el('span',l.opponent));board.append(score,el('div',(phaseLabel[l.clock.phase]??l.clock.phase)+' · '+(l.clock.running?'En juego':'Detenido'),'clock-phase'),clock);s.append(board);
 const clockAction=(label,action)=>actionButton(label,()=>saveLive(changeClock(l,action,Date.now())));
 const toolbar=el('div',undefined,'row clock-toolbar');
 if(l.clock.phase==='break')toolbar.append(clockAction('Segunda parte','second'));
 else if(l.clock.phase!=='finished'){toolbar.append(clockAction(l.clock.running?'Pausa':'Iniciar',l.clock.running?'pause':'start'));if(l.clock.phase==='first')toolbar.append(clockAction('Descanso','halftime'));toolbar.append(actionButton('Finalizar reloj',async()=>{if(confirm('¿Finalizar el reloj del encuentro?'))await saveLive(changeClock(l,'finish',Date.now()))}))}
 if(l.clock.phase!=='finished')toolbar.append(actionButton('Corregir reloj',async()=>{const raw=prompt('Tiempo transcurrido en segundos');if(raw!==null&&raw.trim())await saveLive(changeClock(l,'correct',Date.now(),Number(raw)))}));
 s.append(toolbar);
 const id=()=>crypto.randomUUID?.()??String(Date.now())+'-'+Math.random().toString(36).slice(2);
 const add=(e,at=Date.now())=>saveLive(addLiveEvent(l,{id:id(),...e},at));
 const options=ids=>ids.map(id=>[id,l.roster.find(r=>r.playerId===id).dorsal+' · '+nameOf(id)]);
 if(l.clock.running){
  const actions=el('div',undefined,'row match-actions');const own=actionButton('GOL',()=>add({type:'goal',scorer:null,assist:null})),rival=actionButton('GOL RIVAL',()=>add({type:'rivalGoal'}));own.className='goal-own';rival.className='goal-rival';actions.append(own,rival);s.append(actions);
  const cardPlayer=selectOf(options(l.roster.map(x=>x.playerId))),cardType=selectOf([['yellow','Amarilla'],['direct','Roja directa'],['doubleYellow','Segunda amarilla y expulsión']]);const cards=el('div',undefined,'event-controls');cards.id='live-cards';cardPlayer.setAttribute('aria-label','Jugador para tarjeta');cardType.setAttribute('aria-label','Tipo de tarjeta');cards.append(el('h3','Tarjetas'),cardPlayer,cardType,actionButton('Registrar tarjeta',()=>add(cardType.value==='yellow'?{type:'yellow',player:cardPlayer.value}:{type:'dismissal',player:cardPlayer.value,reason:cardType.value})));s.append(cards);
 }
 if(l.clock.running||l.clock.phase==='break'){
  const group=section('Cambios simultáneos');group.classList.add('event-controls');group.id='live-substitutions';let pairs=[],firstAt=null;
  const out=selectOf(options(p.active)),incoming=selectOf(options(p.available)),display=el('p','Ningún cambio pendiente');
  out.setAttribute('aria-label','Jugador que sale');incoming.setAttribute('aria-label','Jugador que entra');group.append(out,incoming,btn('Añadir pareja',()=>{if(!out.value||!incoming.value||pairs.some(x=>x.out===out.value||x.in===incoming.value)){say('Pareja inválida o duplicada');return}if(firstAt===null)firstAt=Date.now();pairs.push({out:out.value,in:incoming.value});display.textContent=pairs.map(x=>nameOf(x.out)+' → '+nameOf(x.in)).join(' / ')}),display,btn('Vaciar grupo',()=>{pairs=[];firstAt=null;display.textContent='Ningún cambio pendiente'}),actionButton('Confirmar cambios',()=>add({type:'substitutionGroup',pairs},firstAt??Date.now())));
 }
 const last=l.events.filter(e=>!e.void).at(-1);if(last){const undo=actionButton('Deshacer última acción',async()=>{if(confirm('¿Anular la última acción registrada?'))await saveLive(reviseLive(l,last.id,{void:true},Date.now()))});undo.className='undo';s.append(undo,el('p','Último evento: '+last.minute+'′ · '+(eventLabel[last.type]??last.type),'muted'))}
 const review=section('Revisión y acciones');review.id='live-review';const quick=el('div',undefined,'live-shortcuts');for(const [label,target] of [['Tarjeta','live-cards'],['Cambios','live-substitutions'],['Revisión','live-review']]){if(document.getElementById(target))quick.append(btn(label,()=>document.getElementById(target)?.scrollIntoView({block:'start'})))}board.after(quick);
 for(const e of l.events.filter(e=>!e.void).slice().reverse()){
  const line=el('div',undefined,'timeline-event');line.append(el('p',e.minute+' min · '+(eventLabel[e.type]??e.type)+(e.scorer?' · '+nameOf(e.scorer):'')));
  if(e.type==='goal'){const scorer=selectOf([['','Pendiente'],...options(l.roster.map(r=>r.playerId))]),assist=selectOf([['','Pendiente'],['none','Sin asistencia confirmada'],...options(l.roster.map(r=>r.playerId))]);scorer.value=e.scorer??'';assist.value=e.assist??'';line.append(scorer,assist,actionButton('Guardar goleador y asistencia',()=>saveLive(reviseLive(l,e.id,{scorer:scorer.value||null,assist:assist.value||null},Date.now()))))}
  const minute=fieldInput('number',String(e.minute),'Minuto corregido');line.append(minute,actionButton('Corregir minuto',()=>saveLive(reviseLive(l,e.id,{minute:Number(minute.value)},Date.now()))),actionButton('Anular acción',()=>saveLive(reviseLive(l,e.id,{void:true},Date.now()))));review.append(line)
 }
 const lineup=el('details',undefined,'lineup-details');lineup.append(el('summary','Ver alineación inicial'));lineupContent(lineup,l.roster);main.append(lineup);
 if(l.clock.phase==='finished')review.append(actionButton('Confirmar partido en historial',async()=>{if(!confirm('¿Confirmar el partido revisado?'))return;const m=finishLive(l,minutesForMatch);mergeCollective(collective.matches,[...state.matches,m]);await persistNext({...state,live:null,matches:[...state.matches,m],revision:state.revision+1});say('Partido guardado en historial')}));
}
setInterval(()=>{const c=document.querySelector('#live-clock');if(c&&state.live){try{const t=liveClock(state.live.clock,Date.now());c.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}catch{c.textContent='Reloj pendiente de corregir'}}},500);

render();

function renderPdfImport(){
 const s=section('Importar actas RFFM · experimental');
 s.append(el('p','Lectura local por lotes. La detección de tarjetas y alineaciones aún no está homologada. Revisa todos los datos antes de guardar. Ningún PDF sale del dispositivo.','notice'));
 const file=fieldInput('file','','Selecciona actas PDF');file.accept='.pdf,application/pdf';file.multiple=true;
 const log=el('div'),preview=el('div');let batch=null,processing=false,batchRevision=null;
 const approval=el('input');approval.type='checkbox';approval.setAttribute('aria-label','He revisado los datos de las actas y las incidencias');
 const confirmText=el('label',' He revisado los datos y las incidencias.');confirmText.prepend(approval);
 const save=actionButton('Confirmar nuevas jornadas revisadas',async()=>{
  if(!batch||batchRevision!==state.revision||!approval.checked||processing||state.live||batch.matches.some(m=>!m.opponent?.trim()))throw Error('Revisión pendiente, rival sin identificar o partido en curso');
  const next=applyImport(state,batch);mergeCollective(collective.matches,next.matches);
  if(next!==state)await persistNext(next);say('Actas confirmadas')
 });save.disabled=true;
 approval.onchange=()=>{save.disabled=!batch||!approval.checked||processing||!db||!!state.live};
 const read=btn('Leer PDFs seleccionados',async()=>{
  if(processing||writing)return;processing=true;read.disabled=true;file.disabled=true;save.disabled=true;batch=null;approval.checked=false;log.replaceChildren();preview.replaceChildren();
  const snapshotRevision=state.revision,selected=[...file.files];
  const profiles=new Map(state.profiles.map(p=>[p.id,p])),matches=new Map(),blocked=new Set();
  try{
   if(!selected.length||selected.length>20)throw Error('Selecciona de 1 a 20 PDFs');
   for(const f of selected){
    try{
     const candidate=parseRffmPages(await pdfPages(f),{team:state.team,season:state.season,profiles:[...profiles.values()],duration:90},minutesForMatch,()=>crypto.randomUUID());
     const m=candidate.matches[0],existing=matches.get(m.round);
     if(blocked.has(m.round)){log.append(el('p','J'+m.round+' omitida: conflicto previo'));continue}
     const old=state.matches.find(x=>x.round===m.round);
     const official=collective.matches.find(x=>x.round===m.round);
     if(!m.opponent&&official)m.opponent=official.opponent;
     if(old&&normalizedMatch(old.reconciliation?.official??old)===normalizedMatch(m)){log.append(el('p','J'+m.round+' copia ya incorporada; omitida'));continue}
     if((old&&!reconcilePersonal(old,m))||official&&(official.gf!==m.gf||official.ga!==m.ga)){
      blocked.add(m.round);matches.delete(m.round);log.append(el('p','J'+m.round+' ya existe o presenta conflicto. No se sustituye.'));continue
     }
     if(existing){if(normalizedMatch(existing)===normalizedMatch(m)){log.append(el('p','J'+m.round+' copia duplicada omitida'));continue}
      matches.delete(m.round);blocked.add(m.round);log.append(el('p','J'+m.round+' dos versiones diferentes: ambas omitidas'));continue}
     candidate.profiles.forEach(p=>profiles.set(p.id,p));matches.set(m.round,m);
     if(!m.opponent&&official)m.opponent=official.opponent;
     log.append(el('p','J'+m.round+' · '+m.gf+'–'+m.ga+' · '+m.participation.length+' convocados · '+m.warnings.length+' incidencias'));
    }catch(e){log.append(el('p','Documento omitido: '+e.message,'notice'))}
   }
   for(const m of matches.values()){
    const item=el('section');item.append(el('h3','J'+m.round+' · '+m.date+' · '+m.gf+'–'+m.ga));const opp=fieldInput('text',m.opponent??'','Rival');opp.onchange=()=>{m.opponent=opp.value.trim();approval.checked=false;save.disabled=true};item.append(opp);
    table(item,['Dorsal','Jugador','Tit.','Min.','G','TA','TR'],m.participation.map(p=>[p.dorsal,displayName(profiles.get(p.playerId).name),p.starter?'Sí':'No',p.minutes??'—',p.goals??'—',p.yellow??'—',p.redRecorded??'—']));
    const resolved=reconcilePersonal(state.matches.find(x=>x.round===m.round)??{},m);if(resolved){item.append(el('h4','Conciliación con registro personal'));for(const d of resolved.reconciliation.differences)item.append(el('p','Dorsal '+d.dorsal+' · '+d.field+': '+(d.before??'—')+' → '+(d.official??'—'),'notice'));item.append(el('p','Se conserva el registro personal completo y sus asistencias.'))}for(const w of m.warnings)item.append(el('p','Revisar: '+JSON.stringify(w),'notice'));preview.append(item);
   }
   if(state.revision!==snapshotRevision||!editor)throw Error('El estado ha cambiado durante la lectura; vuelve a seleccionar los PDFs');
   if(matches.size){
    const used=new Set([...matches.values()].flatMap(m=>m.participation.map(p=>p.playerId)));
    batch={schemaVersion:1,team:state.team,season:state.season,profiles:[...profiles.values()].filter(p=>used.has(p.id)),matches:[...matches.values()].sort((a,b)=>a.round-b.round)};
    validateBatch(batch);const plan=planImport(state,batch);if(plan.conflicts.length||plan.profileConflicts.length)throw Error('Conflictos pendientes');batchRevision=state.revision;for(const issue of dorsalIssues(state,batch))log.append(el('p','Dorsal pendiente de revisión: '+displayName(issue.name)+' · '+issue.observed.join('/')+'; se conserva el acta.','notice'));
    log.append(el('p','Listas para revisión: '+matches.size+'. Las conciliaciones conservan ambos registros.'));
   }else log.append(el('p','No hay jornadas nuevas válidas.'));
  }catch(e){batch=null;log.append(el('p',e.message,'notice'))}finally{processing=false;read.disabled=false;file.disabled=false;save.disabled=true}
 });
 file.onchange=()=>{batch=null;approval.checked=false;save.disabled=true;log.replaceChildren();preview.replaceChildren()};
 s.append(file,read,log,preview,confirmText,save)
}

// CP050: updates never reload the match UI automatically. The recovery route is not cached.
const updateStatus=document.querySelector('#update-status'),updateCheck=document.querySelector('#update-check'),updateApply=document.querySelector('#update-apply');
let updateRegistration=null,checkingUpdate=false;
function refreshUpdate(){if(updateRegistration?.waiting){updateStatus.textContent='Nueva versión disponible';updateApply.hidden=false}else if(updateRegistration?.installing){updateStatus.textContent='Descargando versión…';updateApply.hidden=true}else{updateStatus.textContent='Sin actualización pendiente';updateApply.hidden=true}}
function observeUpdate(reg){if(reg===updateRegistration)return;updateRegistration=reg;const observe=()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>refreshUpdate());refreshUpdate()};reg.addEventListener('updatefound',observe);observe()}
async function checkUpdate(manual=false){
 if(checkingUpdate)return;checkingUpdate=true;updateCheck.disabled=true;
 try{const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});observeUpdate(reg);if(manual||navigator.onLine)await reg.update();refreshUpdate()}
 catch{updateStatus.textContent='No se pudo comprobar. Se conserva la versión actual.'}
 finally{checkingUpdate=false;updateCheck.disabled=false}
}
updateApply.onclick=async()=>{
 if(!db||writing||editor||pending||state.live){updateStatus.textContent='Actualización bloqueada: termina y guarda el partido o sal de edición.';return}
 try{const latest=await readState(db);if(latest?.live||writing||editor||pending||state.live){updateStatus.textContent='Actualización bloqueada: termina y guarda el partido o sal de edición.';return}
 if(!confirm('¿Abrir actualización? Guarda cualquier edición y cierra las demás ventanas de MI FÚTBOL.'))return;
 location.assign('./actualizar.html')
 }catch{updateStatus.textContent='No se pudo comprobar el histórico; actualización bloqueada.'}
};
if('serviceWorker'in navigator&&window.isSecureContext){
 updateCheck.onclick=()=>checkUpdate(true);navigator.serviceWorker.addEventListener('controllerchange',()=>{updateStatus.textContent='Versión disponible. Reabre cuando no haya partido ni edición.';updateApply.hidden=false});
 checkUpdate();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine)checkUpdate()});window.addEventListener('online',()=>checkUpdate())
}else{updateCheck.disabled=true;updateApply.hidden=true;updateStatus.textContent='Actualización no disponible en este navegador.'}

function renderProfileAdd(){
 const s=section('Alta manual de jugador');const n=fieldInput('text','','APELLIDOS, NOMBRE');
 s.append(n,actionButton('Añadir jugador',async()=>{await persistNext(addProfile(state,{id:crypto.randomUUID(),name:n.value},normalizeName));say('Perfil creado localmente')}));
}
function renderClosed(round){
 main.replaceChildren();
 const m=state.matches.find(x=>x.round===round);
 const s=section('Revisión de partido cerrado · J'+round);
 s.append(btn('Volver a partidos',()=>{view='partidos';render()}));
 if(!editor||state.live||!m?.liveRecord||m.source!=='Registro personal'){s.append(el('p','Edición no disponible. Las actas originales no se modifican.'));return}
 s.append(el('p','Marcador actual '+m.gf+'–'+m.ga+' · Revisiones: '+(m.previousRevisions?.length??0)));
 const reason=fieldInput('text','','Motivo obligatorio de corrección');
 s.append(reason);
 const opts=[['','Pendiente'],...m.liveRecord.roster.map(p=>[p.playerId,p.dorsal+' · '+nameOf(p.playerId)])];
 function correction(e,patch){return async()=>{if(!confirm('Recalcular estadísticas y conservar la revisión anterior'))return;await persistNext(reviseClosed(state,round,e.id,patch(),Date.now(),reason.value,reviseLive,finishLive,minutesForMatch,mergeCollective,collective.matches));say('Corrección guardada');renderClosed(round)}}
 function control(label,fn){return btn(label,async()=>{if(writing)return;try{await fn()}catch(e){say(e.message)}})}
 for(const e of m.liveRecord.events.filter(e=>!e.void)){
  const row=el('section');row.append(el('p',e.minute+' min · '+e.type));
  const min=fieldInput('number',String(e.minute),'Minuto corregido');
  row.append(min,control('Corregir minuto',correction(e,()=>({minute:Number(min.value)}))));
  if(e.type==='goal'){const scorer=selectOf(opts),assist=selectOf([['none','Sin asistencia confirmada'],...opts]);scorer.value=e.scorer??'';assist.value=e.assist??'';row.append(scorer,assist,control('Corregir goleador y asistencia',correction(e,()=>({scorer:scorer.value||null,assist:assist.value||null}))))}
  row.append(control('Anular acción',correction(e,()=>({void:true}))));s.append(row)
 }
}
