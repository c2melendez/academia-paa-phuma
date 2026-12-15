// Native Sim authoring preflight. No questions are copied from Play.
import {candidateIsolationErrors} from '../../src/certification/candidateIsolation.js';
import {stimulusKey} from '../../src/certification/identity.js';
import {digest} from './incremental-index.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const text=x=>typeof x==='string'&&x.trim().length>0;
const norm=x=>x.normalize('NFKC').replace(/\s+/g,' ').trim();
export function preflightFamilies(active,prior,candidates,families,catalog){
 need(Array.isArray(candidates)&&candidates.length>0&&Array.isArray(families)&&families.length>0,'missing authoring cohort');
 const all=[...prior,...candidates];
 need(candidateIsolationErrors(active,all).length===0,'candidate isolation failure');
 const ids=new Set(active.map(q=>q.id)),stimuli=new Set(active.map(stimulusKey));
 for(const q of all){
  need(text(q.id)&&text(q.prompt)&&!ids.has(q.id)&&!stimuli.has(stimulusKey(q)),'duplicate candidate ID or exact stimulus');
  ids.add(q.id);stimuli.add(stimulusKey(q));
 }
 const byId=new Map(candidates.map(q=>[q.id,q])),seen=new Set(),familyIds=new Set(),records=[];
 for(const f of families){
  need(text(f.id)&&!familyIds.has(f.id)&&text(f.operation)&&text(f.excluded_shortcut)&&text(f.source_anchor)&&text(f.oracle_limit),'incomplete family contract');
  familyIds.add(f.id);
  const area=catalog.find(a=>a.id===f.area);
  need(area?.topics[f.topic]?.includes(f.subtopic),'unmapped family scope');
  need(Array.isArray(f.witnesses)&&f.witnesses.length>0,'family without witnesses');
  for(const w of f.witnesses){
   const q=byId.get(w.id);
   need(q&&!seen.has(w.id)&&text(w.decision),'missing or duplicated witness');
   seen.add(w.id);
   need(q.area===f.area&&q.topic===f.topic&&q.subtopic===f.subtopic&&q.level===w.level&&['basico','intermedio','avanzado'].includes(w.level),'witness outside family scope');
   need(text(q.source)&&q.source.includes(f.source_anchor),'missing source anchor');
   need(Array.isArray(w.visible_anchors)&&w.visible_anchors.length>0&&w.visible_anchors.every(a=>text(a)&&q.prompt.includes(a)),'visible decision anchors changed');
   // Depth labels are diagnostic, not a curricular difficulty gate (F).
   need(Array.isArray(q.options)&&q.options.length===4&&q.options.every(text)&&new Set(q.options.map(norm)).size===4,'invalid distinct options');
   need(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4&&text(q.explanation),'invalid key or explanation');
   need(q.optionExplanations&&Object.keys(q.optionExplanations).length===4&&q.options.every((_,i)=>text(q.optionExplanations[i])),'missing option-specific feedback');
   const wrong=q.options.flatMap((_,i)=>i===q.correct?[]:[norm(q.optionExplanations[i])]);
   // Repeated causal wording may be valid; relevance remains an individual E decision.
   const review_signals=[];
   if(wrong.some(s=>s===norm(q.explanation))||new Set(wrong).size!==wrong.length)review_signals.push('E_CAUSAL_RELEVANCE_REVIEW');
   if(q.level!=='basico'&&q.reasoningDepth!==(q.level==='avanzado'?'multi-step':'application'))review_signals.push('F_RELATIVE_DIFFICULTY_REVIEW');
   records.push({id:q.id,family:f.id,content_hash:digest(q),level:q.level,semantic_status:'REVIEW',oracle_status:'SEPARATE_NATIVE_REVIEW_REQUIRED',review_signals});
  }
 }
 need(seen.size===byId.size,'unmapped candidate');
 return {authority:'AUTHORING_PREFLIGHT_ONLY_NO_PASS_NO_REUSE',families:familyIds.size,witnesses:seen.size,records,semantic_pass:0,activation_authorized:false,limitations:'Structural/identity screening only; native independent oracle, semantic A–H, originality and publication remain separate.'};
}
