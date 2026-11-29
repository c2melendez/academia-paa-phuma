import {createHash} from 'node:crypto';
import {stimulusKey,structuralSignal} from '../../src/certification/identity.js';
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const sha40=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
function ordered(x){
 if(Array.isArray(x))return x.map(ordered);
 if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])]));
 return x;
}
export const digest=x=>createHash('sha256').update(JSON.stringify(ordered(x))).digest('hex');
export const CHECK='B.numeric_unique_key.v1';
export function fingerprint(q){
 const {id,area,topic,subtopic,level,bankVersion,prompt,passage,visual,options,correct}=q;
 return digest({id,area,topic,subtopic,level,bankVersion,prompt,passage,visual,options,correct});
}
export function isEligible(q){
 return q.bankVersion===3&&q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones';
}
export function buildIndex(bank,baseline,receipts,dependencies){
 require(bank.length===baseline.records&&baseline.duplicateIds.length===0,'Baseline scope mismatch or duplicate ID');
 require(Array.isArray(receipts)&&hex(dependencies),'Invalid receipts/dependencies');
 const items=new Map();
 for(const q of bank){
  require(typeof q.id==='string'&&q.id&&!items.has(q.id),'Duplicate or invalid live ID');
  items.set(q.id,q);
 }
 // Rebuild only identity grouping consistency; no extra semantic or selection run.
 const groups=new Map(),structures=new Map();
 for(const q of bank){
  const k=stimulusKey(q);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q.id);
  const s=structuralSignal(q);if(s!==null){if(!structures.has(s))structures.set(s,[]);structures.get(s).push(q.id);}
 }
 const repeated=m=>[...m].filter(([,ids])=>ids.length>1).map(([key,ids])=>({key,ids}));
 require(digest(repeated(groups))===digest(baseline.stimulusCollisions)&&digest(repeated(structures))===digest(baseline.structuralReview),'Baseline identity mismatch');
 const collisions=new Set(baseline.stimulusCollisions.flatMap(g=>g.ids)),structural=new Set(baseline.structuralReview.flatMap(g=>g.ids));
 const saved=new Map();
 for(const e of receipts){
  require(e.check===CHECK&&e.status==='VERIFIED_CHECK'&&typeof e.id==='string'&&items.has(e.id),'Unknown receipt or check');
  require(!saved.has(e.id)&&hex(e.check_hash)&&hex(e.content_hash)&&hex(e.dependencies),'Invalid or duplicate receipt');
  require(e.repository==='c2melendez/academia-paa-phuma'&&sha40(e.checkout)&&Number.isSafeInteger(e.run_id)&&e.run_id>0&&Number.isSafeInteger(e.job_id)&&e.job_id>0&&e.result==='success','Receipt provenance missing');
  require(e.evidence_kind==='E1_CI_EXECUTED_NUMERIC_CHECK','Invalid evidence type');
  saved.set(e.id,e);
 }
 const entries=bank.map(q=>{
  const content_hash=digest(q),check_hash=fingerprint(q),receipt=saved.get(q.id);
  const applicable=isEligible(q);
  const reusable=applicable&&!!receipt&&receipt.check_hash===check_hash&&receipt.dependencies===dependencies;
  const check=!applicable?'NOT_APPLICABLE_TO_PILOT':reusable?'REUSE_VERIFIED_CHECK':receipt?'REVALIDATE_CHECK':'EXECUTE_CHECK';
  const reasons=['A_H_NOT_ADJUDICATED'];
  if(collisions.has(q.id))reasons.push('STIMULUS_COLLISION');
  if(structural.has(q.id))reasons.push('STRUCTURAL_REVIEW');
  if(q.reusedBasic)reasons.push('COSMETIC_REFRAME');
  if(receipt&&!reusable)reasons.push('CHECK_STALE');
  const priority=collisions.has(q.id)||q.reusedBasic?0:receipt&&!reusable?1:applicable?2:structural.has(q.id)?3:4;
  return {id:q.id,area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level,content_hash,check_hash,technical_check:check,semantic_status:'REVIEW',teacher_status:'NOT_REVIEWED',empirical_status:'NOT_VALIDATED',priority,reasons};
 }).sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));
 const counts={selected:entries.length,semantic_pass:0,review:entries.length,fail:0,
  reuse_checks:entries.filter(e=>e.technical_check==='REUSE_VERIFIED_CHECK').length,
  execute_checks:entries.filter(e=>e.technical_check==='EXECUTE_CHECK').length,
  revalidate_checks:entries.filter(e=>e.technical_check==='REVALIDATE_CHECK').length,
  collision_ids:collisions.size,structural_ids:structural.size};
 return {schema:1,counts,entries,next:{action:'ADJUDICATE_COLLISIONS_AND_REPAIR',ids:entries.filter(e=>e.priority===entries[0]?.priority).slice(0,80).map(e=>e.id)},semanticPromotionAuthorized:false};
}


/** Projection of the current bank, not a certification ledger or approved target.
 * Keep overlapping diagnostic signals separate and use unique IDs per stratum.
 */
export function macroCoverage(entries,capacity){
 require(Array.isArray(entries)&&Array.isArray(capacity),'Invalid macro inputs');
 const ids=new Set(),groups=new Map();
 for(const e of entries){
  require(typeof e.id==='string'&&e.id&&!ids.has(e.id),'Duplicate or invalid macro ID');ids.add(e.id);
  require(e.semantic_status==='REVIEW'&&Array.isArray(e.reasons),'Unsupported semantic authority; review new ledger schema');
  const scope={area:e.area??null,topic:e.topic??null,subtopic:e.subtopic??null,level:e.level??null};
  const key=JSON.stringify(scope);
  if(!groups.has(key))groups.set(key,{...scope,inventory:0,review:0,semantic_pass:0,collision_ids:0,structural_ids:0,cosmetic_ids:0,numeric_reuse:0});
  const row=groups.get(key);row.inventory++;row.review++;
  if(e.reasons.includes('STIMULUS_COLLISION'))row.collision_ids++;
  if(e.reasons.includes('STRUCTURAL_REVIEW'))row.structural_ids++;
  if(e.reasons.includes('COSMETIC_REFRAME'))row.cosmetic_ids++;
  if(e.technical_check==='REUSE_VERIFIED_CHECK')row.numeric_reuse++;
 }
 const levels=new Set();
 for(const c of capacity){
  require(typeof c.level==='string'&&!levels.has(c.level)&&Number.isSafeInteger(c.forms)&&c.forms>=0&&c.distinctQuestions===120*c.forms,'Invalid capacity observation');levels.add(c.level);
 }
 return {authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',approved_bank_target:null,inventory:ids.size,semantic_pass:0,review:ids.size,global_completion:null,remaining_to_target:null,official_form:{questions:120,minutes:170},candidate_capacity:capacity.map(c=>({...c})),strata:[...groups.values()].sort((a,b)=>JSON.stringify([a.area,a.topic,a.subtopic,a.level]).localeCompare(JSON.stringify([b.area,b.topic,b.subtopic,b.level]))),unmapped_ids:entries.filter(e=>[e.area,e.topic,e.subtopic,e.level].some(v=>typeof v!=='string'||!v.trim())).length};
}
