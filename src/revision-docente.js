import {present} from './format.mjs';
// Temporary public teacher review authorized by the owner. Observations stay local; no admission or certification.
const levels=['basico','intermedio','avanzado'];
// Explicit scope/role quotas. No automatic publication of unreviewed banks.
const baseQuotas=Object.freeze({Operaciones:{estudio:50,simulacro:8},'Célula':{estudio:50,simulacro:6}});
const expandedQuotas=Object.freeze({...baseQuotas,Proporciones:{estudio:50}});
export const EXPANDED_TEACHER_PROFILE='ADM_REVIEW_PROPORTIONS_STUDY_1';
export const ARITHMETIC_TEACHER_PROFILE='ADM_REVIEW_ARITHMETIC_BATCH_1';
const arithmeticQuotas=Object.freeze({...expandedQuotas,Fracciones:{estudio:50},Porcentajes:{estudio:50}});
export const PROPORTIONS_PROFILE='ADM_REVIEW_PROPORTIONS_EXAM_1';
const proportionsQuotas=Object.freeze({...arithmeticQuotas,Proporciones:{estudio:50,simulacro:8}});
export const FRACTIONS_PROFILE='ADM_REVIEW_FRACTIONS_EXAM_1';
const fractionsQuotas=Object.freeze({...proportionsQuotas,Fracciones:{estudio:50,simulacro:8}});
export const PUBLIC_PROFILE='ADM_REVIEW_CONTRACT_1';
export function teacherQuotas(b){
 if(b?.profile===PUBLIC_PROFILE){
  const quotas=structuredClone(fractionsQuotas);
  if(!Array.isArray(b.releases)||!b.releases.length)throw Error('Sin publicaciones');
  for(const {subtopic,per_level} of b.releases){
   if(!subtopic||typeof subtopic!=='string'||subtopic in Object.prototype||quotas[subtopic]?.simulacro||
    !Number.isSafeInteger(per_level)||per_level<1||per_level>600)throw Error('Publicación inválida');
   if(subtopic==='Hiperonimia'||subtopic==='Sinónimos y antónimos'){
    if(per_level!==4)throw Error('Cupo inválido para '+subtopic);
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Biomoléculas'){
    if(per_level!==6)throw Error('Cupo de Biomoléculas inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Morfosintaxis'||subtopic==='Cohesión y coherencia'||subtopic==='Corrección'||subtopic==='Organización textual'||subtopic==='Generalización e integración'||subtopic==='Lectura comparada'||subtopic==='Análisis de textos'){
    if(per_level!==9)throw Error('Cupo inválido para '+subtopic);
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Adecuación y referente'||subtopic==='Homonimia y polisemia'||subtopic==='Conectores'||subtopic==='Elisión y adición'||subtopic==='Lenguaje figurado'||subtopic==='Categorías gramaticales'){
    if(per_level!==6)throw Error('Cupo inválido para '+subtopic);
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='MCD y MCM'){
    if(per_level!==5)throw Error('Cupo de MCD y MCM inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Potencias'){
    if(per_level!==5)throw Error('Cupo de Potencias inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Tablas y gráficas'){
    if(per_level!==7)throw Error('Cupo de Tablas y gráficas inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Dispersión de datos'){
    if(per_level!==8)throw Error('Cupo de Dispersión de datos inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Probabilidad'){
    if(per_level!==5)throw Error('Cupo de Probabilidad inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Promedios'){
    if(per_level!==4)throw Error('Cupo de Promedios inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Independencia'){
    if(per_level!==4)throw Error('Cupo de Independencia inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Vocabulario en contexto'||subtopic==='Genética'){
    if(per_level!==6)throw Error('Cupo de Vocabulario inválido');
    quotas[subtopic]={estudio:50};
   }
   if(subtopic==='Idea principal'||subtopic==='Inferencias'||subtopic==='Lectura crítica'){
    if(per_level!==9)throw Error('Cupo de lectura inválido');
    quotas[subtopic]={estudio:50};
   }
   quotas[subtopic]={...quotas[subtopic],simulacro:per_level};
  }
  return quotas;
 }
 return b?.profile===FRACTIONS_PROFILE?fractionsQuotas:b?.profile===PROPORTIONS_PROFILE?proportionsQuotas: b?.profile===ARITHMETIC_TEACHER_PROFILE?arithmeticQuotas:b?.profile===EXPANDED_TEACHER_PROFILE?expandedQuotas:baseQuotas;}
const countFor=quotas=>Object.values(quotas).reduce((total,roles)=>total+Object.values(roles).reduce((sum,n)=>sum+n*levels.length,0),0);

export function validateTeacherBundle(b){
 if(b?.schema!=='ADM_TEACHER_REVIEW_1'||b.authority!=='LOCAL_REVIEW_ONLY_NO_ADMISSION'||(b.profile!==undefined&&![EXPANDED_TEACHER_PROFILE,ARITHMETIC_TEACHER_PROFILE,PROPORTIONS_PROFILE,FRACTIONS_PROFILE,PUBLIC_PROFILE].includes(b.profile))||!Array.isArray(b.rows))throw Error('Archivo de revisión inválido.');
 const quotas=teacherQuotas(b);
 if(b.rows.length!==countFor(quotas))throw Error('Cobertura incompleta: se requieren '+countFor(quotas)+' reactivos.');
 const ids=new Set(),buckets=new Map();
 for(const q of b.rows){
  if(typeof q.id!=='string'||!q.id||ids.has(q.id)||!(/^[a-f0-9]{64}$/).test(q.hash??'')||!Object.hasOwn(quotas,q.subtopic)||!Object.hasOwn(quotas[q.subtopic],q.role)||!levels.includes(q.level)||q.review_status!=='REVIEW_DOCENTE'||typeof q.prompt!=='string'||!q.prompt.trim()||!Array.isArray(q.options)||q.options.length!==4||new Set(q.options).size!==4||!q.options.every(o=>typeof o==='string'&&o.trim())||!Number.isInteger(q.correct)||q.correct<0||q.correct>3||typeof q.explanation!=='string'||!q.explanation.trim())throw Error('Identidad o reactivo inválido.');
  ids.add(q.id);const k=[q.subtopic,q.role,q.level].join('/');buckets.set(k,(buckets.get(k)??0)+1);
 }
 for(const [scope,roles] of Object.entries(quotas))for(const [role,expected] of Object.entries(roles))for(const level of levels){
  if(buckets.get([scope,role,level].join('/'))!==expected)throw Error('Cobertura incompleta.');
 }
 return b;
}
export function filterTeacherRows(b,scope,role,level){return b.rows.filter(q=>q.subtopic===scope&&q.role===role&&q.level===level)}
if(typeof document!=='undefined'){
 const by=id=>document.getElementById(id),scope=by('scope'),role=by('role'),level=by('level'),start=by('start'),status=by('status'),card=by('question'),prompt=by('prompt'),answers=by('answers'),feedback=by('feedback'),next=by('next'),note=by('note'),save=by('save'),download=by('download'),idText=by('identity');
 let bundle=null,rows=[],index=0,choice=null,attempts=[],observations=[],finished=false;
 let loadVersion=0; const reload=by('reload-review');
 const reviewMode=by('review-mode'),individualNav=by('individual-nav'),itemId=by('item-id'),previous=by('previous'),retry=by('retry');
 const individual=()=>reviewMode.value==='individual';
 const clear=el=>el.replaceChildren();
 function syncRoles(){if(!bundle)return;const allowed=teacherQuotas(bundle)[scope.value];for(const opt of role.options)opt.disabled=!Object.hasOwn(allowed,opt.value);if(role.selectedOptions[0]?.disabled)role.value='estudio';}
 function reset(){rows=[];index=0;choice=null;attempts=[];finished=false;card.hidden=true;individualNav.hidden=true;clear(itemId);note.value='';}
 async function loadPublicReview(){
  const version=++loadVersion;bundle=null;reset();start.disabled=true;reload.disabled=true;download.disabled=true;status.textContent='Cargando inventario para revisión docente…';
  try{
   const [r,m]=await Promise.all([fetch('../revision-docente-publica.json',{cache:'no-store',credentials:'same-origin'}),fetch('../revision-docente.txt',{cache:'no-store',credentials:'same-origin'})]);
   if(!r.ok||!m.ok)throw Error('La revisión todavía no está disponible.');
   const [raw,marker]=await Promise.all([r.json(),m.text()]);
   const checkout=marker.trim();
   if(!/^[a-f0-9]{40}$/.test(checkout)||raw.checkout!==checkout||raw.access!=='PUBLIC_TEMPORARY_TEACHER_REVIEW')throw Error('La revisión publicada no coincide. Recarga el portal.');
   const opened=validateTeacherBundle(raw);
   if(version!==loadVersion)return;
   bundle=opened;observations=[];clear(scope);
   for(const name of Object.keys(teacherQuotas(opened))){const opt=document.createElement('option');opt.value=name;opt.textContent=name;scope.append(opt);}
   syncRoles();status.textContent=opened.rows.length+' reactivos disponibles · '+checkout.slice(0,12)+'. Selecciona subtema, modalidad y nivel.';start.disabled=false;
  }catch(e){if(version===loadVersion)status.textContent='No se pudo cargar la revisión: '+e.message;}
  finally{if(version===loadVersion)reload.disabled=false;}
 }
 reload.addEventListener('click',()=>{if(observations.length&&!confirm('Recargar borra las observaciones no exportadas. ¿Continuar?'))return;loadPublicReview();});
 loadPublicReview();
 function render(){
  card.hidden=false;const q=rows[index];idText.textContent=(index+1)+' de '+rows.length+' · '+q.id+' · '+q.objective;
  prompt.textContent=q.prompt;present(prompt); if(q.adm92_review_variant)idText.textContent+=' · Variante docente en revisión, distinta de la versión admitida'; if(q.candidate_only)idText.textContent+=' · Candidato de práctica en revisión (no admitido)';clear(answers);clear(feedback);note.value='';save.disabled=role.value==='simulacro'&&!individual();save.textContent='Guardar observación del reactivo';next.disabled=true;
  individualNav.hidden=!individual();if(individual()){itemId.value=q.id;previous.disabled=index===0;}
  for(const [i,o] of q.options.entries()){
   const button=document.createElement('button');button.type='button';button.className='outline';button.textContent=String.fromCharCode(65+i)+'. '+o;
   button.addEventListener('click',()=>{if(choice!==null||finished)return;choice=i;if(!individual())attempts[index]=i;for(const child of answers.children)child.disabled=true;button.setAttribute('aria-pressed','true');next.disabled=individual()&&index===rows.length-1;
    if(role.value==='estudio'||individual()){feedback.textContent=(i===q.correct?'Correcto. ':'Incorrecto. ')+(q.optionExplanations?.[i]??q.explanation);present(feedback);}
    else feedback.textContent='Respuesta registrada. La solución se muestra al finalizar.';
   });present(button);answers.append(button);
  }
  next.textContent=individual()?'Siguiente reactivo':index===rows.length-1?'Finalizar sesión':'Siguiente';
 }
 function selectIndividual(i){if(!individual()||!Number.isInteger(i)||i<0||i>=rows.length)return;index=i;choice=null;finished=false;render();}
 start.addEventListener('click',()=>{if(!bundle)return;reset();rows=filterTeacherRows(bundle,scope.value,role.value,level.value);if(!rows.length){status.textContent='Modalidad no disponible para este subtema.';return;}if(individual()){for(const [i,q] of rows.entries()){const option=document.createElement('option');option.value=q.id;option.textContent=(i+1)+'. '+q.id;itemId.append(option);}}render();});
 scope.addEventListener('change',()=>{syncRoles();reset();});
 for(const el of [role,level,reviewMode])el.addEventListener('change',reset);
 itemId.addEventListener('change',()=>selectIndividual(rows.findIndex(q=>q.id===itemId.value)));
 previous.addEventListener('click',()=>selectIndividual(index-1));
 retry.addEventListener('click',()=>selectIndividual(index));
 next.addEventListener('click',()=>{
  if(choice===null)return;
  if(individual()){selectIndividual(index+1);return;}
  if(index+1<rows.length){index++;choice=null;render();return;}
  finished=true;clear(answers);prompt.textContent='Sesión finalizada';idText.textContent=rows.length+' reactivos · '+attempts.filter((v,i)=>v===rows[i].correct).length+' aciertos';feedback.textContent='';next.disabled=true;save.disabled=true;
  for(const [i,q] of rows.entries()){
   const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p'),ex=document.createElement('p'),n=document.createElement('textarea'),button=document.createElement('button');
   h.textContent=q.id;p.textContent=q.prompt;ex.textContent='Respuesta: '+q.options[q.correct]+'. '+q.explanation;n.setAttribute('aria-label','Observación '+q.id);button.textContent='Guardar observación';button.type='button';button.addEventListener('click',()=>record(q,n.value,button));present(p);present(ex);section.append(h,p,ex,n,button);answers.append(section);
  }
 });
 function record(q,value,button){const comment=value.trim();if(!comment)return;observations.push({id:q.id,hash:q.hash,comment});download.disabled=false;button.textContent='Observación guardada localmente';}
 save.addEventListener('click',()=>{if(!finished&&rows[index]&&(role.value==='estudio'||individual()))record(rows[index],note.value,save);});
 download.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify({schema:'ADM_TEACHER_OBSERVATIONS_1',checkout:bundle?.checkout??null,observations},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='observaciones-docentes.json';a.click();URL.revokeObjectURL(url);
 });
}
