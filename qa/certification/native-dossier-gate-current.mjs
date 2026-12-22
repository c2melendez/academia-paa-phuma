// ADM 7.11 current dispatch adapter. The original gate is pinned by already
// published native cohorts. Do not edit historical bytes or receipts.
// Delegate all common authority and submission checks to the original gate.
import {decideNativeDossier as historicalDecision} from './native-dossier-gate.mjs';
const criteria=[...'ABCDEFGH'];
export function decideNativeDossier(d,{identityHold=false,staleCriteria=[]}={}){
 // Validate through the common gate before adapting the current evidence view.
 historicalDecision(d,{identityHold,staleCriteria});
 const view={...d,criteria:{...d.criteria}};
 for(const k of criteria){
  const c=d.criteria[k];
  if(staleCriteria.includes(k)||(c?.status==='ASSESSED_SUFFICIENT'&&typeof c.reason!=='string'))
   view.criteria[k]={...c,status:'MISSING'};
 }
 return historicalDecision(view,{identityHold,staleCriteria});
}

// Owner decision 2026-12-20. For Proporciones only, assess current private
// candidates on their own evidence. Never import a historical PASS or key.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
// An explicit slice is diagnostic only. It cannot assert cross-slice identity,
// reverse coverage or readiness. The default path still requires all 24.
function checkRoster(items,quota,slice){
 assert.equal(quota.total,24);
 assert.equal(quota.per_level,8);
 if(!slice)assert.equal(items.length,quota.total,'incomplete roster');
 else assert.ok(items.length>0&&items.length<quota.total,'expected a proper slice');
 const levels=['basico','intermedio','avanzado'];
 assert.ok(items.every(q=>levels.includes(q.level)),'unknown level');
 for(const level of levels)assert.ok(items.filter(q=>q.level===level).length<=quota.per_level,'level overflow');
}
export function assessCurrentProportions(payload,repaso,quota,playSha,planHash,signals=[],{slice=false}={}){
 const {simulacro,decisions}=payload;
 assert.equal(payload.scope,'MATEMATICAS-01-PROPORCIONES');
 assert.equal(payload.repository,'c2melendez/academia-paa-phuma');
 assert.equal(payload.authority,'PRIVATE_CANDIDATE_PREVIEW_ONLY');
 assert.equal(payload.full_exam_enabled,false);
 assert.equal(payload.new_pass,0);
 assert.equal(payload.activation,false);
 assert.equal(payload.adm_version,'2.2');
 assert.equal(payload.criteria_revision,'7.11');
 assert.match(playSha,/^[a-f0-9]{40}$/);
 assert.match(planHash,/^[a-f0-9]{64}$/);
 assert.equal(payload.play_checkout,playSha,'foreign Play checkout');
 assert.equal(payload.plan_sha256,planHash,'stale plan');
 assert.equal(quota.total,3*quota.per_level);
 checkRoster(simulacro,quota,slice);
 assert.equal(decisions.length,simulacro.length);
 const byId=new Map(decisions.map(d=>[d.id,d]));
 const objectives=new Set(repaso.filter(t=>t.kind==='GUIDED').flatMap(t=>t.objective_ids));
 assert.equal(objectives.size,7,'Repaso scope');
 const held=new Set(signals.map(s=>s.left));
 for(const s of signals)held.add(s.right);
 const ids=new Set();
 const rows=simulacro.map(q=>{
  assert.ok(typeof q.id==='string'&&q.id.trim()&&!ids.has(q.id),'duplicate or missing ID');
  ids.add(q.id);
  assert.ok(q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Proporciones'&&
   q.bankRole==='simulacro'&&q.candidateOnly===true&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW','wrong scope');
  const d=byId.get(q.id);
  assert.ok(d&&d.level===q.level&&d.objective===q.objective&&d.family===q.familyId&&d.family?.trim(),'identity mismatch');
  assert.ok(d.semantic_status==='REVIEW'&&d.bank_role==='simulacro','not a current review');
  assert.equal(d.reviewed_content_hash,digest(q),'current content drift');
  assert.equal(d.dossier_sha256,digest(d.criteria),'criteria drift');
  assert.ok(q.options.length===4&&q.options.every(s=>typeof s==='string'&&s.trim())&&
   new Set(q.options.map(s=>s.normalize('NFKC').trim())).size===4,'four distinct choices');
  assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4,'invalid choice');
  assert.ok(q.prompt.trim()&&q.explanation.trim()&&q.options.every((_,i)=>i===q.correct||q.optionExplanations?.[i]?.trim()),'feedback');
  for(const [kind,id] of [['GUIDED',d.lesson],['TRANSFER',d.transfer]]){
   assert.equal(repaso.filter(t=>t.kind===kind&&t.id===id&&t.objective_ids.includes(q.objective)).length,1,'Repaso link');
  }
  const staleCriteria=slice?['G']:[];
  if(d.pc!=='VERIFIED'||!d.criteria.A?.reason?.includes(d.lesson))staleCriteria.push('A');
  if(d.oracle?.stimulus_sha256!==digest(q.prompt)||d.oracle?.result!==q.options[q.correct]||
   d.oracle?.source!=='VISIBLE_STIMULUS'||!d.oracle?.method?.trim())staleCriteria.push('B');
  if(d.pf!=='VERIFIED'||d.browser_status!=='VERIFIED')staleCriteria.push('H');
  const decision=decideNativeDossier(d,{identityHold:held.has(q.id),staleCriteria});
  // A separate reviewer decision is meaningful only for the exact, complete
  // comparison. Never inherit a predecessor's decision or project its key.
  let adjudication;
  if(d.adjudication!==undefined&&!slice&&decision.decision==='SUBMIT_NATIVE_ADJUDICATION'){
   const a=d.adjudication;
   assert.ok(a?.decision==='ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'&&
    a.id===q.id&&a.bank_role==='simulacro'&&a.reviewed_content_hash===digest(q)&&
    a.dossier_sha256===d.dossier_sha256&&a.play_checkout===playSha&&a.plan_sha256===planHash&&
    a.paa_checkout===payload.paa_checkout&&/^[a-f0-9]{40}$/.test(a.paa_checkout)&&
    a.teacher_status==='PENDING'&&a.empirical_status==='NOT_RUN'&&
    typeof a.reviewer==='string'&&a.reviewer.trim(),'unbound private adjudication');
   const {candidateOnly,reviewStatus,semantic_status,...live}=q;
   assert.equal(a.proposed_live_content_hash,digest(live),'changed publication projection');
   adjudication={decision:a.decision,proposed_live_content_hash:a.proposed_live_content_hash,
    reviewed_content_hash:d.reviewed_content_hash,dossier_sha256:d.dossier_sha256,
    oracle_status:d.criteria.B.oracle_status,teacher_status:a.teacher_status,empirical_status:a.empirical_status};
  }
  return {id:q.id,level:q.level,objective:q.objective,lesson:d.lesson,transfer:d.transfer,
   ...(adjudication?{adjudication}:{}),
   reviewed_content_hash:d.reviewed_content_hash,dossier_sha256:d.dossier_sha256,...decision};
 });
 if(slice)return {authority:'PARTIAL_ADM_REVIEW_NO_PASS',rows,missing:quota.total-rows.length,
  reverse_coverage:'PENDING',exclusive:'PENDING',new_pass:0,activation:false,full_exam_enabled:false};
 for(const level of ['basico','intermedio','avanzado']){
  const group=rows.filter(r=>r.level===level);
  assert.equal(group.length,quota.per_level,'level quota');
  assert.deepEqual(new Set(group.map(r=>r.objective)),objectives,'reverse Repaso coverage');
 }
 return {authority:'CURRENT_ADM_REVIEW_NO_PASS',rows,new_pass:0,activation:false,full_exam_enabled:false};
}

// Private JSON Lines on stdin. Keep the full roster mandatory by default, but permit
// independent delivery of evidence. A missing receipt has no assessed scores.
export function assembleProportionsReview(bytes,repaso,quota,play,plan,paa,{slice=false}={}){
 const simulacro=[],receipts=new Map();
 assert.match(paa,/^[a-f0-9]{40}$/);
 for(const line of bytes.toString('utf8').split(/\r?\n/)){
  if(!line.trim())continue;
  let r;
  try{r=JSON.parse(line);}catch{throw Error('Invalid private record');}
  assert.ok(r&&typeof r==='object'&&!Array.isArray(r),'private record');
  if(Object.hasOwn(r,'item')){
   assert.ok(Object.keys(r).length===1&&r.item?.candidateOnly===true,'item envelope');
   simulacro.push(r.item);
   continue;
  }
  assert.ok(Object.keys(r).length===4&&r.play_checkout===play&&r.plan_sha256===plan&&
   r.paa_checkout===paa&&r.decision?.id,'unbound decision');
  const d=r.decision;
  assert.ok(!receipts.has(d.id)&&d.criteria&&d.semantic_status==='REVIEW','duplicate or invalid decision');
  receipts.set(d.id,d);
 }
 checkRoster(simulacro,quota,slice);
 assert.equal(new Set(simulacro.map(q=>q.id)).size,simulacro.length,'duplicate ID');
 const decisions=simulacro.map(q=>{
  if(receipts.has(q.id)){
   const d=receipts.get(q.id);
   receipts.delete(q.id);
   assert.equal(d.reviewed_content_hash,digest(q),'current content drift');
   assert.equal(d.dossier_sha256,digest(d.criteria),'criteria drift');
   return d;
  }
  const link=kind=>{
   const matches=repaso.filter(t=>t.kind===kind&&t.objective_ids.includes(q.objective));
   assert.equal(matches.length,1,'unresolved Repaso link');
   return matches[0].id;
  };
  return {id:q.id,level:q.level,objective:q.objective,family:q.familyId,bank_role:'simulacro',
   semantic_status:'REVIEW',lesson:link('GUIDED'),transfer:link('TRANSFER'),
   reviewed_content_hash:digest(q),criteria:{},dossier_sha256:digest({})};
 });
 assert.equal(receipts.size,0,'foreign decision');
 return {repository:'c2melendez/academia-paa-phuma',scope:'MATEMATICAS-01-PROPORCIONES',
  authority:'PRIVATE_CANDIDATE_PREVIEW_ONLY',adm_version:'2.2',criteria_revision:'7.11',
  activation:false,new_pass:0,full_exam_enabled:false,play_checkout:play,plan_sha256:plan,paa_checkout:paa,simulacro,decisions};
}
