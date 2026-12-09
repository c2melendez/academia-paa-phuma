// Only the public encrypted envelope and its revision marker may be fetched. No private key, plaintext or observations leave this browser.
import {openTeacherEnvelope} from './revision-docente-envelope.js';
const levels=['basico','intermedio','avanzado'];
const scopes=['Operaciones','Célula'],roles=['estudio','simulacro'];
export function validateTeacherBundle(b){
 if(b?.schema!=='ADM_TEACHER_REVIEW_1'||b.authority!=='LOCAL_REVIEW_ONLY_NO_ADMISSION'||!Array.isArray(b.rows)||b.rows.length!==342)throw Error('Archivo de revisión inválido: se requieren 342 reactivos.');
 const ids=new Set(),buckets=new Map();
 for(const q of b.rows){
  if(typeof q.id!=='string'||!q.id||ids.has(q.id)||!(/^[a-f0-9]{64}$/).test(q.hash??'')||!scopes.includes(q.subtopic)||!roles.includes(q.role)||!levels.includes(q.level)||q.review_status!=='REVIEW_DOCENTE'||typeof q.prompt!=='string'||!q.prompt.trim()||!Array.isArray(q.options)||q.options.length!==4||new Set(q.options).size!==4||!q.options.every(o=>typeof o==='string'&&o.trim())||!Number.isInteger(q.correct)||q.correct<0||q.correct>3||typeof q.explanation!=='string'||!q.explanation.trim())throw Error('Identidad o reactivo inválido.');
  ids.add(q.id);const k=[q.subtopic,q.role,q.level].join('/');buckets.set(k,(buckets.get(k)??0)+1);
 }
 for(const scope of scopes)for(const role of roles)for(const level of levels){
  const expected=role==='estudio'?50:scope==='Operaciones'?8:6;
  if(buckets.get([scope,role,level].join('/'))!==expected)throw Error('Cobertura incompleta.');
 }
 return b;
}
export function filterTeacherRows(b,scope,role,level){return b.rows.filter(q=>q.subtopic===scope&&q.role===role&&q.level===level)}
if(typeof document!=='undefined'){
 const by=id=>document.getElementById(id),file=by('bundle'),scope=by('scope'),role=by('role'),level=by('level'),start=by('start'),status=by('status'),card=by('question'),prompt=by('prompt'),answers=by('answers'),feedback=by('feedback'),next=by('next'),note=by('note'),save=by('save'),download=by('download'),idText=by('identity');
 let bundle=null,rows=[],index=0,choice=null,attempts=[],observations=[],finished=false;
 let loadVersion=0; const keyFile=by('teacher-key');
 const reviewMode=by('review-mode'),individualNav=by('individual-nav'),itemId=by('item-id'),previous=by('previous'),retry=by('retry');
 const individual=()=>reviewMode.value==='individual';
 const clear=el=>el.replaceChildren();
 function reset(){rows=[];index=0;choice=null;attempts=[];finished=false;card.hidden=true;individualNav.hidden=true;clear(itemId);note.value='';}
 keyFile.addEventListener('change',async()=>{
  const version=++loadVersion;bundle=null;reset();start.disabled=true;download.disabled=true;status.textContent='';const f=keyFile.files?.[0];if(!f)return;
  try{
   if(f.size>12000)throw Error('Clave demasiado grande.');
   const [r,m]=await Promise.all([fetch('../revision-docente-cifrada.json',{cache:'no-store',credentials:'same-origin'}),fetch('../revision-docente.txt',{cache:'no-store',credentials:'same-origin'})]);
   if(!r.ok||!m.ok)throw Error('El paquete cifrado todavía no está disponible.');
   const [envelope,checkout,pem]=await Promise.all([r.json(),m.text(),f.text()]);
   const opened=validateTeacherBundle(await openTeacherEnvelope(envelope,pem,checkout.trim()));
   if(version!==loadVersion)return;
   bundle=opened;observations=[];download.disabled=true;status.textContent='342 reactivos abiertos localmente · '+opened.checkout.slice(0,12)+'. Selecciona subtema, modalidad y nivel.';start.disabled=false;
  }catch(e){if(version===loadVersion)status.textContent='No se pudo abrir el paquete cifrado. Comprueba la clave y la revisión publicada.';}
  finally{if(version===loadVersion)keyFile.value='';}
 });
 file.addEventListener('change',async()=>{
  const version=++loadVersion;bundle=null;reset();start.disabled=true;download.disabled=true;status.textContent='';const f=file.files?.[0];if(!f)return;
  try{if(f.size>10000000)throw Error('Archivo demasiado grande.');const opened=validateTeacherBundle(JSON.parse(await f.text()));if(version!==loadVersion)return;bundle=opened;observations=[];download.disabled=true;status.textContent='342 reactivos disponibles localmente. Selecciona subtema, modalidad y nivel.';start.disabled=false;}
  catch(e){if(version===loadVersion)status.textContent='No se pudo cargar: '+e.message;}
 });
 function render(){
  card.hidden=false;const q=rows[index];idText.textContent=(index+1)+' de '+rows.length+' · '+q.id+' · '+q.objective;
  prompt.textContent=q.prompt;clear(answers);clear(feedback);note.value='';save.disabled=role.value==='simulacro'&&!individual();save.textContent='Guardar observación del reactivo';next.disabled=true;
  individualNav.hidden=!individual();if(individual()){itemId.value=q.id;previous.disabled=index===0;}
  for(const [i,o] of q.options.entries()){
   const button=document.createElement('button');button.type='button';button.className='outline';button.textContent=String.fromCharCode(65+i)+'. '+o;
   button.addEventListener('click',()=>{if(choice!==null||finished)return;choice=i;if(!individual())attempts[index]=i;for(const child of answers.children)child.disabled=true;button.setAttribute('aria-pressed','true');next.disabled=individual()&&index===rows.length-1;
    if(role.value==='estudio'||individual()){feedback.textContent=(i===q.correct?'Correcto. ':'Incorrecto. ')+(q.optionExplanations?.[i]??q.explanation);}
    else feedback.textContent='Respuesta registrada. La solución se muestra al finalizar.';
   });answers.append(button);
  }
  next.textContent=individual()?'Siguiente reactivo':index===rows.length-1?'Finalizar sesión':'Siguiente';
 }
 function selectIndividual(i){if(!individual()||!Number.isInteger(i)||i<0||i>=rows.length)return;index=i;choice=null;finished=false;render();}
 start.addEventListener('click',()=>{if(!bundle)return;reset();rows=filterTeacherRows(bundle,scope.value,role.value,level.value);if(individual()){for(const [i,q] of rows.entries()){const option=document.createElement('option');option.value=q.id;option.textContent=(i+1)+'. '+q.id;itemId.append(option);}}render();});
 for(const el of [scope,role,level,reviewMode])el.addEventListener('change',reset);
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
   h.textContent=q.id;p.textContent=q.prompt;ex.textContent='Respuesta: '+q.options[q.correct]+'. '+q.explanation;n.setAttribute('aria-label','Observación '+q.id);button.textContent='Guardar observación';button.type='button';button.addEventListener('click',()=>record(q,n.value,button));section.append(h,p,ex,n,button);answers.append(section);
  }
 });
 function record(q,value,button){const comment=value.trim();if(!comment)return;observations.push({id:q.id,hash:q.hash,comment});download.disabled=false;button.textContent='Observación guardada localmente';}
 save.addEventListener('click',()=>{if(!finished&&rows[index]&&(role.value==='estudio'||individual()))record(rows[index],note.value,save);});
 download.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify({schema:'ADM_TEACHER_OBSERVATIONS_1',checkout:bundle?.checkout??null,observations},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='observaciones-docentes.json';a.click();URL.revokeObjectURL(url);
 });
}
