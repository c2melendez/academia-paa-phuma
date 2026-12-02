import { stimulusKey, eligibility } from './identity.js';
export class ExamCapacityError extends Error {
 constructor(area, level, reason) {
  super('Banco inédito insuficiente para '+area+'/'+level+': '+reason);
  this.name='ExamCapacityError';this.area=area;this.level=level;this.reason=reason;
 }
}
const visuals={espanol:2,matematicas:4,naturales:1,sociales:1,blandas:0};
const reasoning={
 intermedio:{espanol:3,matematicas:5,naturales:5,sociales:5,blandas:3},
 avanzado:{espanol:8,matematicas:12,naturales:10,sociales:8,blandas:5}
};
function shuffle(a,rng){
 const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out;
}
/** Candidate selector, not enabled in the published legacy UI yet.
 * No silent recycling. One declared math template per form. Distinct stimulus
 * identity across all areas; preserve visual and reasoning quotas. Bounded
 * search is not proof that no feasible form exists.
 */
export function assembleFreshExam(bank,areas,level,history=[],rng=Math.random,{approvedVariantFamilies=new Set()}={}){
 if(!(approvedVariantFamilies instanceof Set))throw new Error('invalid approved variant families');
 const {eligible,unknownHistory}=eligibility(bank,history);
 if(unknownHistory.length)throw new ExamCapacityError('historial',level,'IDs históricos sin reconciliar');
 const usedIds=new Set(),usedStimuli=new Set(),result=[];
 for(const area of areas){
  const candidates=eligible.filter(q=>q.level===level&&q.area===area.id&&!q.reusedBasic);
  if(candidates.length<area.count)throw new ExamCapacityError(area.id,level,'cantidad bruta');
  let chosen=null;
  for(let attempt=0;attempt<(approvedVariantFamilies.size?128:64)&&!chosen;attempt++){
   // Prefer different families; relax only explicitly adjudicated families if strict search fails.
   const allowVariants=attempt>=64;
   const order=shuffle(candidates,rng),selected=[],ids=new Set(usedIds),keys=new Set(usedStimuli),families=new Set();
   const add=q=>{
    const key=stimulusKey(q),family=area.id==='matematicas'?q.familyId:null;
    if(ids.has(q.id)||keys.has(key)||(family&&families.has(family)&&!(allowVariants&&approvedVariantFamilies.has(family))))return false;
    selected.push(q);ids.add(q.id);keys.add(key);if(family)families.add(family);return true;
   };
   let primary=null;
   if(area.id==='espanol'){
    const groups=new Map();
    for(const q of order.filter(q=>q.passage)){
     const key=q.passage; if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);
    }
    const group=[...groups.values()].find(g=>new Set(g.map(stimulusKey)).size>=3);
    if(!group)break;
    primary=group[0].passage;
    for(const q of group){if(selected.length===3)break;add(q);}
    if(selected.length!==3)continue;
   }
   const required=visuals[area.id]||0,minReason=reasoning[level]?.[area.id]||0;
   for(const q of order.filter(q=>q.visual)){
    if(selected.filter(q=>q.visual).length>=required)break;add(q);
   }
   for(const q of order.filter(q=>q.reasoningDepth)){
    if(selected.filter(q=>q.reasoningDepth).length>=minReason||selected.length>=area.count)break;add(q);
   }
   for(const q of order){if(selected.length>=area.count)break;add(q);}
   if(selected.length!==area.count||selected.filter(q=>q.visual).length<required||selected.filter(q=>q.reasoningDepth).length<minReason)continue;
   // Keep every shared reading stimulus contiguous, not just the first group.
   const blocks=new Map();
   for(const q of selected){const key=q.passage?'passage:'+q.passage:'item:'+q.id;if(!blocks.has(key))blocks.set(key,[]);blocks.get(key).push(q);}
   const first=primary?blocks.get('passage:'+primary):[];
   if(primary)blocks.delete('passage:'+primary);
   chosen=[...first,...shuffle([...blocks.values()],rng).flat()];
  }
  if(!chosen)throw new ExamCapacityError(area.id,level,'cuotas y diversidad; búsqueda acotada');
  for(const q of chosen){usedIds.add(q.id);usedStimuli.add(stimulusKey(q));result.push(q);}
 }
 return {questions:result,repeats:0};
}

// Strict 10-question Study selector: no recycling by ID or visible identity.
// Selection on a projected candidate bank proves only capacity, not certification.
export function assembleFreshStudy(bank,scope,history=[],rng=Math.random){
 const {eligible,unknownHistory}=eligibility(bank,history);
 if(unknownHistory.length)throw new ExamCapacityError('historial',scope.level,'IDs históricos sin reconciliar');
 const pool=shuffle(eligible.filter(q=>q.area===scope.area&&q.topic===scope.topic&&q.subtopic===scope.subtopic&&q.level===scope.level&&!q.reusedBasic),rng);
 const byFamily=new Map();for(const q of pool){const k=q.familyId??q.id;if(!byFamily.has(k))byFamily.set(k,[]);byFamily.get(k).push(q);}
 const result=[],seen=new Set();while(result.length<10&&[...byFamily.values()].some(a=>a.length)){for(const arr of byFamily.values()){while(arr.length){const q=arr.shift(),key=stimulusKey(q);if(seen.has(key))continue;seen.add(key);result.push(q);break;}if(result.length===10)break;}}
 if(result.length!==10)throw new ExamCapacityError(scope.area,scope.level,'Estudio: menos de diez preguntas inéditas');
 return {questions:result,repeats:0};
}
export function measureFiveSessions(bank,selector){
 let history=[],forms=[],error=null;const keys=new Set();
 for(let i=0;i<5;i++){try{const r=selector(bank,history);const local=new Set(),localIds=new Set();for(const q of r.questions){const k=stimulusKey(q);if(history.includes(q.id)||keys.has(k)||local.has(k)||localIds.has(q.id))throw Error('repeat in strict sequence');local.add(k);localIds.add(q.id);}
 for(const k of local)keys.add(k);history.push(...r.questions.map(q=>q.id));forms.push(r.questions.map(q=>q.id));
 }catch(e){if(!(e instanceof ExamCapacityError))throw e;error={area:e.area,level:e.level,reason:e.reason};break;}}
 return {complete:forms.length===5,forms,distinct:keys.size,error,semanticPass:0};
}
