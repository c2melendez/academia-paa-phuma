// Preventive signals only: independent authoring, no semantic certification.
import {createHash} from 'node:crypto';
import {canonicalPrompt,stimulusKey,structuralSignal} from '../../src/certification/identity.js';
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
 const source=compareIdentity(play,sim);
 return {authority:'PREVENTIVE_SCREEN_ONLY_NO_PASS',play_checkout:source.play_checkout,play_items:source.play_items,play_decisions:source.play_decisions,
  records:sim.filter(q=>q.candidateOnly).map(q=>({id:q.id,exact_task_matches:source.exact.filter(x=>x.sim_id===q.id),
    structural_task_matches:source.structural.filter(x=>x.sim_id===q.id),expression_signals:source.signalDetails.filter(x=>x.sim_id===q.id),
    material_duplicate_pairs:source.material_duplicate_pairs.filter(x=>x.sim_id===q.id),
    shared_prompt_pairs:source.shared_prompt_pairs.filter(x=>x.sim_id===q.id),
    shared_visual_pairs:source.shared_visual_pairs.filter(x=>x.sim_id===q.id),
    g_candidates:source.g_candidates.filter(x=>x.sim_id===q.id),semantic_status:'REVIEW'})),
  identity_index_complete:source.identity_index_complete,semantic_pass:0,activation_authorized:false};
}
// Reuse the historical R71 receipt only with its exact format/identity. These
// lexical signals are historical, not a current Play-wide comparison.
const legacyNorm=s=>s.normalize('NFKC').toLocaleLowerCase('es').replace(/[“”«»]/g,'"').replace(/\s+/g,' ').trim();
function legacyGrams(s){const tokens=legacyNorm(s).match(/[\p{L}\p{N}]+/gu)||[],out=new Set();for(let i=0;i<tokens.length-1;i++){let h=2166136261;for(const c of tokens.slice(i,i+2).join(' '))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;out.add(h.toString(16).padStart(8,'0'));}return out;}
const scopeOf=q=>JSON.stringify([q.area,q.topic,q.subtopic]);
const optionsSignature=q=>{
 const values=(q.options??[]).map(v=>norm(String(v)));
 const sorted=values.slice().sort();
 const correct=Number.isInteger(q.correct)&&q.correct>=0&&q.correct<values.length?norm(String(q.options[q.correct])):null;
 return {set:hash(JSON.stringify(sorted)),correct};
};
// Per-version/checkout export of only IDs and fingerprints. Raw prompts, options,
// keys and personal data never leave this function.
export function stimulusIdentityIndex({repository='c2melendez/academia-paa-phuma',checkout,version,items}={}){
 need(/^[a-f0-9]{40}$/.test(checkout),'invalid stimulus index checkout');
 need((typeof version==='string'&&version.trim())||Number.isSafeInteger(version),'invalid stimulus index version');
 need(Array.isArray(items)&&items.length>0,'missing stimulus index items');
 const ids=new Set(),records=items.map(q=>{
  need(text(q.id)&&!ids.has(q.id)&&text(q.prompt)&&text(q.area)&&text(q.topic)&&text(q.subtopic)&&text(q.level),'invalid stimulus index identity');ids.add(q.id);
  return {...identityFields(q),version,checkout};
 });
 const groups=new Map();
 for(const r of records){if(!groups.has(r.stimulus_sha256))groups.set(r.stimulus_sha256,[]);groups.get(r.stimulus_sha256).push(r);}
 const itemById=new Map(items.map(q=>[q.id,q]));
 const duplicate_groups=[...groups].filter(([,rows])=>rows.length>1).map(([stimulus_sha256,rows])=>({stimulus_sha256,ids:rows.map(r=>r.id).sort(),
  relation:rows.every(r=>r.option_set_sha256===rows[0].option_set_sha256&&r.correct_text_sha256===rows[0].correct_text_sha256)
   ?'BLOCK_DUPLICATE_OR_OPTION_PERMUTATION':'BLOCK_MATERIAL_DUPLICATE'}));
 const duplicate_pair_decisions=[];
 for(const [stimulus_sha256,rows] of groups)if(rows.length>1){
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=itemById.get(rows[i].id),b=itemById.get(rows[j].id),decision=classifyIdentityPair(a,b);
   duplicate_pair_decisions.push({id_a:a.id,id_b:b.id,stimulus_sha256,...decision});
  }
 }
 const familyGroups=new Map();
 for(const row of records)if(row.family&&row.structural_sha256){
  const key=JSON.stringify([row.scope,row.level,row.family,row.structural_sha256]);
  if(!familyGroups.has(key))familyGroups.set(key,[]);
  familyGroups.get(key).push(row);
 }
 const g_candidates=[];
 for(const rows of familyGroups.values())if(rows.length>1){
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   if(rows[i].stimulus_sha256===rows[j].stimulus_sha256)continue;
   const a=itemById.get(rows[i].id),b=itemById.get(rows[j].id),decision=classifyIdentityPair(a,b);
   if(decision.decision==='ALLOW_PARAMETRIC_CONSOLIDATION_G')
    g_candidates.push({id_a:a.id,id_b:b.id,scope:rows[i].scope,level:rows[i].level,family:rows[i].family,
     structural_sha256:rows[i].structural_sha256,...decision});
  }
 }
 return {authority:'IDENTITY_INDEX_ONLY_NO_PASS',repository,checkout,version,identity_revision:'d85040f0457a6411b3e1e9e44b42ed78d11ad4b6',
  records,duplicate_groups,duplicate_pair_decisions,g_candidates,
  distinct_stimuli:groups.size,new_pass:0,limitations:'Fingerprints and metadata only; no prompts, options, keys exported. Exact material duplicates and G consolidation candidates are ID-paired review signals, never PASS.'};
}
// Reusable PAA index producer for the existing M0 baseline and the bilateral R54 consumer.
export function buildPaaStimulusIndexes({checkout,questionBank,gameBank}={}){
 const question_bank=stimulusIdentityIndex({checkout,version:'active-bank-v3',items:questionBank});
 const game_bank=stimulusIdentityIndex({checkout,version:'active-game-bank-v1',
  items:gameBank.map(q=>({...q,mode:q.game}))});
 return {schema:1,authority:'IDENTITY_INDEX_ONLY_NO_PASS',repository:'c2melendez/academia-paa-phuma',
  checkout,identity_revision:question_bank.identity_revision,question_bank,game_bank,new_pass:0,
  limitations:'Per-version and per-checkout IDs and fingerprints only. Visual and structural hashes are separate. No prompts, options, keys, personal data, semantic decisions or PASS.'};
}
export function classifyIdentityPair(a,b){
 need(a&&b&&text(a.id)&&text(b.id)&&a.id!==b.id,'invalid identity pair');
 if(stimulusKey(a)===stimulusKey(b)){
  const ao=optionsSignature(a),bo=optionsSignature(b);
  const sameVisible=JSON.stringify([a.prompt,a.passage??null,a.visual??null])===JSON.stringify([b.prompt,b.passage??null,b.visual??null]);
  const exact=JSON.stringify([a.prompt,a.passage??null,a.visual??null,a.options??null,a.correct??null])===JSON.stringify([b.prompt,b.passage??null,b.visual??null,b.options??null,b.correct??null]);
  if(exact)return {decision:'BLOCK_EXACT_DUPLICATE',reason:'same normalized stimulus, options and key',semantic_status:'REVIEW'};
  if(ao.set===bo.set&&ao.correct===bo.correct)return {decision:'BLOCK_OPTION_PERMUTATION',reason:'same stimulus and answer with permuted options',semantic_status:'REVIEW'};
  return {decision:sameVisible?'BLOCK_MATERIAL_OPTION_VARIANT':'BLOCK_MATERIAL_DUPLICATE',reason:'same normalized stimulus',semantic_status:'REVIEW'};
 }
 if(scopeOf(a)===scopeOf(b)&&a.level===b.level&&text(a.familyId)&&a.familyId===b.familyId&&structuralSignal(a)===structuralSignal(b))
  return {decision:'ALLOW_PARAMETRIC_CONSOLIDATION_G',reason:'different stimulus with same scope, level and declared family; requires individual G review',semantic_status:'REVIEW'};
 return {decision:'DISTINCT_OR_REVIEW',reason:'no exact material duplicate',semantic_status:'REVIEW'};
}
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

function identityFields(q){
  const options=optionsSignature(q);
  return {id:q.id,state:q.candidateOnly||q.reviewStatus==='CANDIDATE'?'CANDIDATE':'ACTIVE',scope:scopeOf(q),level:q.level,
   family:text(q.familyId)?q.familyId:text(q.family)?q.family:null,mode:text(q.mode)?q.mode:null,
   stimulus_sha256:hash(stimulusKey(q)),prompt_sha256:hash(canonicalPrompt(full(q))),
   visual_present:q.visual!==undefined&&q.visual!==null,visual_sha256:hash(JSON.stringify(q.visual??null)),
   structural_sha256:hash(String(structuralSignal({...q,familyId:text(q.familyId)?q.familyId:text(q.family)?q.family:null})??'')),option_set_sha256:options.set,correct_text_sha256:options.correct==null?null:hash(options.correct)};
}
const pairMapAdd=(map,p,s,decision)=>{
 const key=JSON.stringify([p.id,s.id]);
 if(!map.has(key))map.set(key,{play_id:p.id,sim_id:s.id,decisions:[],decision,semantic_status:'REVIEW'});
 const row=map.get(key);if(Number.isInteger(p.decision)&&!row.decisions.includes(p.decision))row.decisions.push(p.decision);
};
const pairRows=map=>[...map.values()].map(x=>({...x,decisions:x.decisions.sort((a,b)=>a-b)}));

// R143 pins the original comparator. Keep all of its checks and decisions.
export function compareIdentity(play,sim){
 const legacy=compare(play,sim);
 const stimulusExact=new Map(),visualMatches=new Map(),promptMatches=new Map(),gCandidates=new Map();
 const identity_index_complete=play.identity_revision==='d85040f0457a6411b3e1e9e44b42ed78d11ad4b6'&&play.records.every(r=>
  text(r.scope)&&text(r.level_key)&&(r.family===null||text(r.family))&&typeof r.visual_present==='boolean'&&
  hex(r.visual_sha256)&&hex(r.stimulus_sha256)&&hex(r.structural_sha256)&&hex(r.prompt_sha256));
 if(play.identity_revision&&!identity_index_complete)throw Error('incomplete Play stimulus/visual identity index');

 if(identity_index_complete){
  need(new Set(sim.map(q=>q.id)).size===sim.length,'duplicate Sim identity');
  for(const q of sim){
   const row=identityFields(q);
   const s={...row,level_key:row.level==='principiante'?'basico':row.level};
   for(const x of play.records){
    if(x.stimulus_sha256===s.stimulus_sha256)pairMapAdd(stimulusExact,x,s,'BLOCK_MATERIAL_DUPLICATE');
    if(x.prompt_sha256===s.prompt_sha256)pairMapAdd(promptMatches,x,s,'REVIEW_SHARED_PROMPT');
    if(x.visual_present&&s.visual_present&&x.visual_sha256===s.visual_sha256)pairMapAdd(visualMatches,x,s,'REVIEW_SHARED_VISUAL');
    if(x.scope===s.scope&&x.level_key===s.level_key&&x.family&&x.family===s.family&&
       x.structural_sha256===s.structural_sha256&&x.stimulus_sha256!==s.stimulus_sha256)
      pairMapAdd(gCandidates,x,s,'ALLOW_PARAMETRIC_CONSOLIDATION_G');
   }
  }
 }

 return {...legacy,identity_revision:play.identity_revision??null,identity_index_complete,
  material_duplicate_pairs:pairRows(stimulusExact),shared_prompt_pairs:pairRows(promptMatches),shared_visual_pairs:pairRows(visualMatches),
  g_candidates:pairRows(gCandidates),new_pass:0,reuse_authorized:false,publication_authorized:false};
}
