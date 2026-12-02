export function addProfile(state,profile,normalizeName){
 if(state.live)throw Error("Finaliza el partido antes de modificar la plantilla");
 if(typeof profile.id!=="string"||!profile.id||state.profiles.some(p=>p.id===profile.id))throw Error("Identificador duplicado");
 const name=String(profile.name??"").trim().replace(/\s+/g," ");
 if(name.length<5||name.length>150||!name.includes(",")||name.split(",").length!==2||name.split(",").some(s=>!s.trim()))throw Error("Introduce APELLIDOS, NOMBRE");
 if(state.profiles.some(p=>normalizeName(p.name)===normalizeName(name)))throw Error("Ya existe un perfil equivalente; revisa su identidad");
 return {...state,profiles:[...state.profiles,{id:profile.id,name}],revision:state.revision+1}
}

export function reviseClosed(state,round,id,patch,now,reason,reviseLive,finishLive,minutesForMatch,mergeCollective,official){
 if(state.live)throw Error("Finaliza el encuentro en curso antes de editar el historial");
 const old=state.matches.find(m=>m.round===round);
 if(!old?.liveRecord||old.source!=="Registro personal")throw Error("Solo se pueden editar acciones del registro personal; las actas se conservan");
 if(typeof reason!=="string"||!reason.trim()||reason.length>500)throw Error("Indica el motivo de la corrección");
 const revised=reviseLive(old.liveRecord,id,patch,now), record={...revised,audit:[...revised.audit,{type:"post-close",at:now,reason:reason.trim(),eventId:id}]};
 const recalculated=finishLive(record,minutesForMatch);
 const next={...old,...recalculated,previousRevisions:[...(old.previousRevisions??[]),{at:now,reason:reason.trim(),before:{gf:old.gf,ga:old.ga,participation:old.participation,substitutions:old.substitutions,liveRecord:old.liveRecord}}]};
 const matches=state.matches.map(m=>m.round===round?next:m);
 mergeCollective(official,matches);
 return {...state,matches,revision:state.revision+1}
}

export async function sha256Text(text){
 if(!globalThis.crypto?.subtle)throw Error("SHA-256 no disponible en este origen seguro");
 const bytes=await globalThis.crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("")
}

export async function sealBackup(envelope,digest=sha256Text){
 if(envelope?.format!=="mi-futbol-private-backup"||envelope.version!==1)throw Error("Copia inicial inválida");
 const payload=JSON.stringify(envelope),hash=await digest(payload);
 if(!/^[a-f0-9]{64}$/.test(hash))throw Error("Hash inválido");
 return {format:"mi-futbol-private-backup",version:2,algorithm:"SHA-256",payload,sha256:hash}
}

export async function unsealBackup(envelope,{allowLegacy=false,digest=sha256Text}={}){
 if(envelope?.format!=="mi-futbol-private-backup")throw Error("Formato de copia no compatible");
 if(envelope.version===1){if(!allowLegacy)throw Error("Copia antigua sin huella; requiere aceptación expresa");return envelope}
 if(envelope.version!==2||envelope.algorithm!=="SHA-256"||typeof envelope.payload!=="string"||! /^[a-f0-9]{64}$/.test(envelope.sha256??""))throw Error("Copia de integridad inválida");
 if(await digest(envelope.payload)!==envelope.sha256)throw Error("La huella de la copia no coincide");
 const inner=JSON.parse(envelope.payload);
 if(inner?.format!=="mi-futbol-private-backup"||inner.version!==1)throw Error("Contenido incompatible");
 return inner
}
