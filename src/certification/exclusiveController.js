// UI-facing controller: only an admitted, complete plan may start/resume a real exam.
import {prepareContractualPlan,emptyExclusiveProgress,beginExclusiveAttempt,persistExclusiveAttempt,completeExclusiveAttempt,resetExclusiveCycle} from './contractualExam.js';
const need=(v,m)=>{if(!v)throw Error(m)};
export async function createExclusiveController({bank,contract,admissions,excluded}){
 const plan=await prepareContractualPlan(bank,contract,admissions,{excluded});
 const progress=p=>p??emptyExclusiveProgress();
 return {
  planHash:plan.plan_hash,
  start(p,level,now=Date.now()){const r=beginExclusiveAttempt(plan,progress(p),level,now);return {...r,attempt:structuredClone(r.attempt)};},
  resume(p){need(p?.draft,'No hay intento contractual activo');const r=beginExclusiveAttempt(plan,p,p.draft.level);need(r.resumed,'No se puede reservar otra forma al reanudar');return {...r,attempt:structuredClone(r.attempt)};},
  save(p,attempt){return persistExclusiveAttempt(plan,progress(p),attempt);},
  finish(p,attempt){const current=persistExclusiveAttempt(plan,p,attempt);return completeExclusiveAttempt(plan,current);},
  reset(p,level,confirmed){return resetExclusiveCycle(plan,progress(p),level,confirmed);},
  remaining(p,level){const x=progress(p);need(Object.hasOwn(plan.levels,level),'Nivel inválido');need(x.plan_hash===null||x.plan_hash===plan.plan_hash,'Historial no compatible');const h=x.exposed?.[level];need(Array.isArray(h)&&h.length%120===0&&h.length<=600,'Historial no compatible');return 5-h.length/120;}
 };
}
