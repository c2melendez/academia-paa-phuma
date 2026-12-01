// Preventive signals only: independent authoring, no semantic certification.
import {createHash} from 'node:crypto';
import {canonicalPrompt} from '../../src/certification/identity.js';
import {compare} from '../../scripts/phuma-pair-r53-compare.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const text=x=>typeof x==='string'&&x.trim().length>0;
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const hash=s=>createHash('sha256').update(s).digest('hex');
const norm=s=>s.normalize('NFKC').replace(/[−–—]/g,'-').replace(/[“”«»]/g,'"').replace(/\s+/g,' ').trim();
// Preserve case in exact identity: CC and cc are not interchangeable.
const bigrams=s=>{const t=canonicalPrompt(s).match(/[\p{L}\p{N}]+/gu)??[];return new Set(t.slice(1).map((x,i)=>hash(t[i]+' '+x)))};
const jaccard=(a,b)=>{const n=[...a].filter(x=>b.has(x)).length;return n/Math.max(1,a.size+b.size-n)};
const fields=q=>[q.prompt,q.passage,[q.passage,q.prompt].filter(text).join(' ')].filter(text);
const full=q=>norm([q.passage,q.prompt].filter(text).join(' '));
const scope=q=>JSON.stringify([q.area,q.topic,q.subtopic]);
function prepare(q){
 need(text(q.id)&&text(q.prompt)&&text(q.area)&&text(q.topic)&&text(q.subtopic)&&text(q.level),'invalid native identity');
 const raw=full(q),canonical=canonicalPrompt(raw);
 return {id:q.id,scope:scope(q),level:q.level,state:q.candidateOnly?'CANDIDATE':'ACTIVE',exact:hash(raw),normalized:hash(canonical),
  skeleton:q.area==='matematicas'?hash(canonical.replace(/\d+(?:[.,]\d+)?/g,'#')):null,
  grams:bigrams(raw),family:text(q.familyId)?q.familyId:null,operation:text(q.operation)?q.operation:null};
}
export function localPreventive(active,candidates){
 need(Array.isArray(active)&&Array.isArray(candidates)&&candidates.length>0,'missing candidate scope');
 need(active.every(q=>!q.candidateOnly)&&candidates.every(q=>q.candidateOnly===true&&q.reviewStatus==='REVIEW'),'invalid isolation');
 const rows=[...active,...candidates].map(prepare),ids=new Set(rows.map(r=>r.id));need(ids.size===rows.length,'duplicate ID');
 const result=rows.filter(r=>r.state==='CANDIDATE').map(c=>{
  const signals=[];
  for(const r of rows){
   if(r.id===c.id)continue;
   const sameScope=c.scope===r.scope,score=jaccard(c.grams,r.grams);
   const kinds=[];
   if(c.exact===r.exact)kinds.push('EXACT_VISIBLE_TASK');
   else if(c.normalized===r.normalized)kinds.push('NORMALIZED_TASK_REVIEW');
   if(sameScope&&c.skeleton&&c.skeleton===r.skeleton)kinds.push('NUMERIC_SKELETON_REVIEW');
   if(sameScope&&score>=0.45&&c.grams.size>=6&&r.grams.size>=6)kinds.push('LEXICAL_REVIEW');
   if(sameScope&&c.family&&c.family===r.family)kinds.push('DECLARED_FAMILY_REVIEW');
   if(sameScope&&c.operation&&c.operation===r.operation)kinds.push('DECLARED_OPERATION_REVIEW');
   if(kinds.length)signals.push({id:r.id,state:r.state,kinds,jaccard:Math.round(score*10000)/10000});
  }
  return {id:c.id,scope:c.scope,level:c.level,visible_sha256:c.exact,signals,disposition:signals.some(s=>s.kinds.includes('EXACT_VISIBLE_TASK'))?'HOLD_EXACT_DUPLICATE':signals.length?'REVIEW_SIGNALS':'NO_SIGNAL_IN_SCOPE',semantic_status:'REVIEW'};
 });
 const families=new Map();
 for(const r of rows)if(r.family){const k=JSON.stringify([r.scope,r.level,r.family]);if(!families.has(k))families.set(k,{scope:r.scope,level:r.level,family:r.family,active:0,candidates:0});families.get(k)[r.state==='ACTIVE'?'active':'candidates']++;}
 return {authority:'PREVENTIVE_SCREEN_ONLY_NO_PASS',records:result,active:active.length,candidates:candidates.length,
   family_concentrations:[...families.values()].filter(f=>f.candidates>0),unmapped_candidate_families:rows.filter(r=>r.state==='CANDIDATE'&&!r.family).length,
   semantic_pass:0,activation_authorized:false,limitations:'Exact text is a hold, normalized/cognitive/lexical signals require individual review. No family quota or semantic inference; undeclared families remain unknown.'};
}
export function bilateralOperations(play,sim,expectedPlayCheckout){
 need(/^[a-f0-9]{40}$/.test(expectedPlayCheckout)&&play.checkout===expectedPlayCheckout&&play.bank_revision==='ACTIVE_MANIFEST_R64','stale or unsupported Play index');
 need(sim.every(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones')&&new Set(sim.map(q=>q.id)).size===sim.length,'wrong Sim scope');
 const source=compare(play,sim);
 return {authority:'PREVENTIVE_SCREEN_ONLY_NO_PASS',play_checkout:source.play_checkout,play_items:source.play_items,play_decisions:source.play_decisions,
  records:sim.filter(q=>q.candidateOnly).map(q=>({id:q.id,exact_task_matches:source.exact.filter(x=>x.sim_id===q.id),
    structural_task_matches:source.structural.filter(x=>x.sim_id===q.id),expression_signals:source.signalDetails.filter(x=>x.sim_id===q.id),
    semantic_status:'REVIEW'})),semantic_pass:0,activation_authorized:false};
}
// Reuse the historical R71 receipt only with its exact format/identity. These
// lexical signals are historical, not a current Play-wide comparison.
const legacyNorm=s=>s.normalize('NFKC').toLocaleLowerCase('es').replace(/[“”«»]/g,'"').replace(/\s+/g,' ').trim();
function legacyGrams(s){const tokens=legacyNorm(s).match(/[\p{L}\p{N}]+/gu)||[],out=new Set();for(let i=0;i<tokens.length-1;i++){let h=2166136261;for(const c of tokens.slice(i,i+2).join(' '))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;out.add(h.toString(16).padStart(8,'0'));}return out;}
export function historicalTransfers(receipt,candidates){
 need(receipt.authority==='SCREEN_ONLY_NO_PASS'&&receipt.play_checkout==='d7abac18c6649311009185cc183012fb08a252c9'&&receipt.records.length===7,'invalid historical transfer receipt');
 need(new Set(receipt.records.map(r=>r.id)).size===7&&receipt.records.every(r=>hex(r.sha256)&&Array.isArray(r.bigrams)&&r.bigrams.every(x=>/^[0-9a-f]{8}$/.test(x))),'invalid transfer fingerprints');
 const records=candidates.map(q=>({id:q.id,signals:receipt.records.flatMap(r=>{
  const exact=fields(q).some(s=>hash(legacyNorm(s))===r.sha256);
  const score=Math.max(0,...fields(q).map(s=>jaccard(new Set(r.bigrams),legacyGrams(s))));
  return exact||score>=0.45?[{play_id:r.id,exact,jaccard:Math.round(score*10000)/10000}]:[];
 }),semantic_status:'REVIEW'}));
 return {authority:'HISTORICAL_TRANSFER_SCREEN_ONLY',play_checkout:receipt.play_checkout,records,semantic_pass:0,activation_authorized:false};
}
