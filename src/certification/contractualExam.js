// ADM-SIM-EXAM-001: fail-closed reservation of all five forms per level.
// This module does not enable the contractual UI or create semantic admissions.
import {stimulusKey} from './identity.js';
import {allocateExclusiveSubtopic} from './exclusiveSubtopic.js';
const need=(v,m)=>{if(!v)throw Error(m)},sum=a=>a.reduce((s,n)=>s+n,0);
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
export async function contentDigest(q){
 const bytes=new TextEncoder().encode(JSON.stringify(canonical(q)));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
function checkContract(c){
 need(c.contract_id==='ADM-SIM-EXAM-001'&&c.version==='1.0'&&JSON.stringify(c.levels)===JSON.stringify(['basico','intermedio','avanzado'])&&c.forms_per_level===5&&c.questions_per_form===120&&c.duration_minutes===170&&c.total===1800&&c.per_level===600,'Contrato inválido');
 need(JSON.stringify(c.areas.map(a=>[a.id,a.per_form,a.subtopics.length]))===JSON.stringify([['matematicas',30,22],['espanol',30,21],['naturales',20,19],['sociales',20,20],['blandas',20,8]]),'Plano inválido');
 const keys=new Set();
 for(const a of c.areas){
  need(a.per_level===a.per_form*5&&a.total===a.per_level*3&&sum(a.subtopics.map(x=>x.per_level))===a.per_level,'Cuota de área inválida');
  for(const s of a.subtopics){
   const key=JSON.stringify([a.id,s.topic,s.subtopic]);need(!keys.has(key)&&Number.isSafeInteger(s.per_level)&&s.per_level>0&&s.total===s.per_level*3&&s.reference_forms.length===5&&s.reference_forms.every(n=>Number.isSafeInteger(n)&&n>=0)&&sum(s.reference_forms)===s.per_level,'Estrato inválido');keys.add(key);
  }
  for(let i=0;i<5;i++)need(sum(a.subtopics.map(s=>s.reference_forms[i]))===a.per_form,'Cuota de forma inválida');
 }
 need(keys.size===90,'Catálogo incompleto');return keys;
}
function screen(bank,excluded,keys,levels){
 const ids=new Set(),stimuli=new Set(),excludeIds=new Set(excluded.map(q=>q.id)),excludeStimuli=new Set(excluded.map(stimulusKey));
 for(const q of bank){
  const k=stimulusKey(q);
  need(typeof q.id==='string'&&q.id&&typeof q.prompt==='string'&&q.prompt.trim()&&q.bankRole==='simulacro'&&levels.includes(q.level)&&keys.has(JSON.stringify([q.area,q.topic,q.subtopic])),'Rol/estrato inválido');
  need(Array.isArray(q.options)&&q.options.length===4&&new Set(q.options.map(String)).size===4&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4,'Opciones inválidas');
  need(!ids.has(q.id)&&!stimuli.has(k)&&!excludeIds.has(q.id)&&!excludeStimuli.has(k),'Identidad duplicada o contaminación de bancos');
  ids.add(q.id);stimuli.add(k);
 }
}
function assemble(bank,c,admitted,candidatePreview){
 const levels={};for(const level of c.levels){
  const forms=Array.from({length:5},()=>[]);
  for(const a of c.areas)for(const s of a.subtopics){
   const scoped=bank.filter(q=>q.level===level&&q.area===a.id&&q.topic===s.topic&&q.subtopic===s.subtopic).sort((x,y)=>x.id.localeCompare(y.id,'es'));
   const allocation=allocateExclusiveSubtopic(scoped,{...s,area:a.id,level},{admitted,candidatePreview});
   for(let i=0;i<5;i++)forms[i].push(...allocation.forms[i]);
  }
  for(const form of forms){need(form.length===120&&c.areas.every(a=>form.filter(q=>q.area===a.id).length===a.per_form),'Forma inválida');}
  need(new Set(forms.flat().map(q=>q.id)).size===600,'Repetición de forma');
  levels[level]=forms;
 }
 need(new Set(Object.values(levels).flat(2).map(q=>q.id)).size===1800,'Repetición entre niveles');
 return levels;
}
// Preview cannot produce a contractual plan or admit items. It is used in QA only.
export function previewExclusivePlan(bank,contract,{excluded=[]}={}){
 const keys=checkContract(contract);screen(bank,excluded,keys,contract.levels);
 return {contract_id:contract.contract_id,contractual:false,levels:assemble(bank,contract,new Map(),true),new_pass:0};
}
export async function prepareContractualPlan(bank,contract,admissions,{excluded=[]}={}){
 const keys=checkContract(contract);screen(bank,excluded,keys,contract.levels);
 need(Array.isArray(admissions)&&new Set(admissions.map(r=>r.id)).size===admissions.length,'Admisión repetida');
 const byId=new Map(admissions.map(r=>[r.id,r])),admitted=new Map();
 for(const q of bank){
  const r=byId.get(q.id);
  if(!r)continue;
  need(!q.candidateOnly&&!q.reviewStatus&&r.bank_role==='simulacro'&&r.semantic_status==='PASS_SEMANTIC'&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(k=>Number.isInteger(r.criteria?.[k]?.score)&&r.criteria[k].score>=3&&r.criteria[k].score<=4)&&r.content_hash===await contentDigest(q),'Admisión o identidad material inválida');
  admitted.set(q.id,JSON.stringify(q));
 }
 // Only exact admitted records enter the contractual plan, never candidate fallbacks.
 const levels=assemble(bank,contract,admitted,false);
 const planHash=await contentDigest({version:contract.version,levels:Object.fromEntries(await Promise.all(Object.entries(levels).map(async ([l,forms])=>[l,await Promise.all(forms.map(async form=>Promise.all(form.map(async q=>[q.id,await contentDigest(q)]))))])))});
 return {contract_id:contract.contract_id,contract_version:contract.version,plan_hash:planHash,contractual:true,levels};
}
export function emptyExclusiveProgress(){return {plan_hash:null,exposed:{basico:[],intermedio:[],avanzado:[]},draft:null};}
function verifyProgress(plan,p){
 need(plan.contractual===true&&typeof plan.plan_hash==='string'&&p&&typeof p.exposed==='object','Plan no contractual');
 need(p.plan_hash===null||p.plan_hash===plan.plan_hash,'Plan cambiado: reconciliar historial antes de continuar');
 if(p.plan_hash===null)need(Object.values(p.exposed).every(x=>Array.isArray(x)&&x.length===0)&&p.draft===null,'Historial sin identidad de plan');
 for(const level of Object.keys(plan.levels)){
  const h=p.exposed[level],forms=plan.levels[level];need(Array.isArray(h)&&h.length%120===0&&h.length<=600&&JSON.stringify(h)===JSON.stringify(forms.slice(0,h.length/120).flat().map(q=>q.id)),'Historial incompatible');
 }
 if(p.draft){const d=p.draft,forms=plan.levels[d.level];need(forms&&Number.isInteger(d.form)&&d.form>=0&&d.form<5&&p.exposed[d.level].length===(d.form+1)*120&&JSON.stringify(d.questions)===JSON.stringify(forms[d.form])&&Number.isFinite(d.endsAt)&&Number.isFinite(d.startedAt)&&d.endsAt-d.startedAt===170*60000&&Number.isInteger(d.index)&&d.index>=0&&d.index<120&&Object.entries(d.answers??{}).every(([id,i])=>d.questions.some(q=>q.id===id)&&Number.isInteger(i)&&i>=0&&i<4),'Intento persistido inválido');}
}
// Persist only a continuation of the same reserved attempt. Never accept a replacement form.
export function persistExclusiveAttempt(plan,progress,attempt){
 verifyProgress(plan,progress);const d=progress.draft;
 need(d&&attempt.contractual===true&&attempt.bankRole==='simulacro'&&attempt.level===d.level&&attempt.form===d.form&&attempt.startedAt===d.startedAt&&attempt.endsAt===d.endsAt,'Intento distinto de la reserva');
 need(JSON.stringify(attempt.questions)===JSON.stringify(d.questions)&&Array.isArray(attempt.flagged)&&new Set(attempt.flagged).size===attempt.flagged.length&&attempt.flagged.every(id=>d.questions.some(q=>q.id===id))&&attempt.answersCount===Object.keys(attempt.answers??{}).length,'Estado de respuestas o marcas inválido');
 const next={...progress,draft:structuredClone(attempt)};verifyProgress(plan,next);return next;
}
export function beginExclusiveAttempt(plan,progress,level,now=Date.now()){
 verifyProgress(plan,progress);
 need(Object.hasOwn(plan.levels,level)&&Number.isFinite(now),'Nivel/fecha inválido');
 if(progress.draft){need(progress.draft.level===level,'Reanudar intento activo antes de iniciar otro');return {progress,attempt:progress.draft,resumed:true};}
 const index=progress.exposed[level].length/120;need(index<5,'Ciclo agotado; reinicio consciente requerido');
 const questions=plan.levels[level][index],attempt={contractual:true,bankRole:'simulacro',level,form:index,questions,index:0,answers:{},flagged:[],answersCount:0,startedAt:now,endsAt:now+170*60000,elapsedByQuestion:{},activeSince:now};
 return {progress:{...progress,plan_hash:plan.plan_hash,exposed:{...progress.exposed,[level]:[...progress.exposed[level],...questions.map(q=>q.id)]},draft:attempt},attempt,resumed:false};
}
export function completeExclusiveAttempt(plan,progress){
 verifyProgress(plan,progress);need(progress.draft,'No hay intento activo');return {...progress,draft:null};
}
export function resetExclusiveCycle(plan,progress,level,confirmed=false){
 verifyProgress(plan,progress);need(confirmed===true&&!progress.draft&&Object.hasOwn(plan.levels,level)&&progress.exposed[level].length===600,'Reinicio no autorizado o ciclo incompleto');
 return {...progress,exposed:{...progress.exposed,[level]:[]}};
}
