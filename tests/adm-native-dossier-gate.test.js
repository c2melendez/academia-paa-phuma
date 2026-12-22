import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decideNativeDossier,resolveScopedIdentitySignals} from '../qa/certification/native-dossier-gate.mjs';
import {decideNativeDossier as decideCurrent} from '../qa/certification/native-dossier-gate-current.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment.mjs';
import {readNativeAdmissionSegment as readCurrentSegment,observeNativeSegments,observeNativeSegmentsIsolated} from '../qa/certification/native-admission-segment-current.mjs';
// Synthetic negative/positive protocol tests only; no content or admissions for other areas.
const rubric=()=>Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'QA fixture',evidence:[{fixture:true}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
test('complete evidence qualifies any area for submission; no R128 prefix or fixed family quota',()=>{
 for(const area of ['matematicas','espanol','naturales','sociales','blandas']){
  const d={id:'QA-'+area,criteria:rubric()};
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');assert.equal(decideNativeDossier(d).new_pass,0);
  assert.deepEqual(decideNativeDossier(d,{staleCriteria:['H']}).pending,['H']);
  assert.equal(decideNativeDossier(d,{identityHold:true}).decision,'ADJUDICATE_IDENTITY_SIGNAL');
  d.criteria.B.oracle_status='PARTIAL';assert.deepEqual(decideNativeDossier(d).pending,['B']);
  d.criteria.C.status='ASSESSED_INSUFFICIENT';assert.equal(decideNativeDossier(d).decision,'REPAIR');
 }
});
test('similarity is not material duplication; exact material collision remains blocking',()=>{
 const near=[{id:'peer'}],decisions=new Map([['peer',{decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id:'peer',item_hash:'a'.repeat(64),peer_hash:'b'.repeat(64),reason:'QA different task',evidence_ref:'QA only'}]]);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near}).hold,true);
 const identity={itemHash:'a'.repeat(64),peerHashes:new Map([['peer','b'.repeat(64)]])};
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions,identity).hold,false);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions,{...identity,itemHash:'c'.repeat(64)}).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:['peer'],compound:[],near},decisions,identity).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:['peer'],near},decisions,identity).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions).new_pass,0);
});
test('native segment is distinct from fixed historical base; no alias or mutable base',()=>{
 const s=readNativeAdmissionSegment('MAT-ARIT-01','simulacro');assert.equal(s.records.length,24);
 assert.throws(()=>readNativeAdmissionSegment('../x','simulacro'),/Invalid segment/);
 assert.throws(()=>readNativeAdmissionSegment('MAT-ARIT-01','simulacro',p=>p.endsWith('verified-checks.json')?Buffer.from('{}'):readFileSync(p)),/Invalid native segment/);
 const path='qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json';
 const base=JSON.parse(readFileSync('qa/certification/verified-checks.json'));const duplicate=structuredClone(s);duplicate.records[0].id=base.semantic_admissions.records[0].id;
 assert.throws(()=>readNativeAdmissionSegment('MAT-ARIT-01','simulacro',p=>p===path?Buffer.from(JSON.stringify(duplicate)):readFileSync(p)),/Duplicate native admission/);
});

test('DEP-04: stale negative criterion requests revalidation rather than obsolete repair',()=>{
 for(const k of 'ABCDEFGH'){
  const d={id:'QA-stale-'+k,criteria:rubric()};
  d.criteria[k].status='ASSESSED_INSUFFICIENT';
  d.criteria[k].score=2;
  assert.equal(decideCurrent(d).decision,'REPAIR');
  const stale=decideCurrent(d,{staleCriteria:[k]});
  assert.deepEqual(stale.pending,[k]);
  assert.deepEqual(stale.insufficient,[]);
  assert.equal(stale.decision,'COMPLETE_CRITERIA');
  assert.equal(stale.semantic_status,'REVIEW');
  assert.equal(stale.new_pass,0);
  assert.equal(decideCurrent(d,{identityHold:true,staleCriteria:[k]}).decision,'ADJUDICATE_IDENTITY_SIGNAL');
 }
 const d={id:'QA-mixed',criteria:rubric()};
 d.criteria.C.status=d.criteria.H.status='ASSESSED_INSUFFICIENT';
 const mixed=decideCurrent(d,{staleCriteria:['H']});
 assert.deepEqual(mixed.pending,['C','H']);
 assert.deepEqual(mixed.insufficient,['C']);
 assert.equal(mixed.decision,'REPAIR');
});
test('DEP-04: a non-text reason cannot satisfy any native criterion',()=>{
 for(const k of 'ABCDEFGH'){
  for(const reason of [123,true,{},['not an authored reason'],'  ']){
   const d={id:'QA-reason-'+k,criteria:rubric()};
   d.criteria[k].reason=reason;
   const r=decideCurrent(d);
   assert.deepEqual(r.pending,[k]);
   assert.equal(r.decision,'COMPLETE_CRITERIA');
   assert.equal(r.new_pass,0);
  }
 }
});


test('STEM-05: native segment reader preserves both reviewed identity contracts and rejects malformed records',()=>{
 for(const [scope,role] of [['MAT-ARIT-01','estudio'],['MAT-ARIT-01','simulacro'],['NATURALES-01','simulacro']]){
  const path='qa/certification/evidence/ADM-'+scope+'-'+role+'-native-admissions.json';
  const valid=readCurrentSegment(scope,role);
  assert.ok(valid.records.length>0);
  assert.throws(()=>readCurrentSegment([scope],role),/Invalid segment scope/);
  for(const mutate of [
   r=>r.id=null,r=>r.id=' ',r=>r.oracle_status='INCONCLUSIVE',r=>r.decision='PASS_SEMANTIC',
   r=>{const k=Object.hasOwn(r,'reviewed_visible_hash')?'reviewed_visible_hash':'reviewed_content_hash';r[k]=[r[k]];},
   r=>{delete r.reviewed_visible_hash;delete r.reviewed_content_hash;}
  ]){
   const altered=structuredClone(valid);mutate(altered.records[0]);
   assert.throws(()=>readCurrentSegment(scope,role,p=>p===path?Buffer.from(JSON.stringify(altered)):readFileSync(p)),/Invalid native segment/);
  }
 }
});

test('STEM-05/07: registered segment observation reconciles existing IDs without granting new admissions',()=>{
 const registry=[{scope:'MAT-ARIT-01',role:'estudio'},{scope:'MAT-ARIT-01',role:'simulacro'},{scope:'NATURALES-01',role:'simulacro'}];
 const report=observeNativeSegments(registry);
 assert.equal(report.distinct_ids,report.segments.reduce((n,s)=>n+s.records,0));
 assert.equal(report.new_pass,0);
 assert.throws(()=>observeNativeSegments([...registry,registry[0]]),/Duplicate native segment scope/);
 const first=readCurrentSegment('MAT-ARIT-01','estudio');
 const second=readCurrentSegment('MAT-ARIT-01','simulacro');
 second.records[0].id=first.records[0].id;
 const path='qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json';
 assert.throws(()=>observeNativeSegments(registry,p=>p===path?Buffer.from(JSON.stringify(second)):readFileSync(p)),/Duplicate native admission across registered segments/);
});

test('STEM-05/06: advisory segment failure preserves siblings without claiming complete union',()=>{
 const registry=[{scope:'MAT-ARIT-01',role:'estudio'},{scope:'MAT-ARIT-01',role:'simulacro'},{scope:'NATURALES-01',role:'simulacro'}];
 const path='qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json';
 const ok=observeNativeSegmentsIsolated(registry);
 assert.equal(ok.scope_complete,true);assert.equal(ok.distinct_ids,78);assert.equal(ok.new_pass,0);
 const bad=observeNativeSegmentsIsolated(registry,p=>p===path?Buffer.from('{}'):readFileSync(p));
 assert.equal(bad.status,'PARTIAL_UNKNOWN');assert.equal(bad.distinct_ids,null);
 assert.equal(bad.observed_nonconflicting_records,54);assert.equal(bad.segments[1].records,null);
 assert.equal(bad.new_pass,0);
 const second=readCurrentSegment('MAT-ARIT-01','simulacro');
 second.records[0].id=readCurrentSegment('MAT-ARIT-01','estudio').records[0].id;
 const collision=observeNativeSegmentsIsolated(registry,p=>p===path?Buffer.from(JSON.stringify(second)):readFileSync(p));
 assert.equal(collision.distinct_ids,null);assert.equal(collision.observed_nonconflicting_records,9);
 assert.deepEqual(collision.segments.map(x=>x.status),['UNKNOWN','UNKNOWN','OBSERVED']);
 assert.throws(()=>observeNativeSegmentsIsolated([...registry,registry[0]]),/Duplicate native segment scope/);
});

// Existing native reader: register the redacted Proporciones decisions, never keys or PASS.
test('Proporciones: exact Pages observation remains scoped to three Study selector positions',()=>{
 const scope='MATEMATICAS-01-PROPORCIONES';
 const study=readCurrentSegment(scope,'estudio'),exam=readCurrentSegment(scope,'simulacro');
 for(const s of [study,exam]){
  assert.equal(s.new_pass,0);assert.equal(s.activation,false);assert.equal(s.full_exam_enabled,false);
  for(const r of s.records){assert.equal(r.semantic_status,'REVIEW');assert.equal(r.criteria_scores,'33333333');assert.match(r.proposed_live_content_hash,/^[a-f0-9]{64}$/);assert.ok(!['prompt','passage','options','correct','explanation','optionExplanations'].some(k=>Object.hasOwn(r,k)));}
 }
 for(const level of ['basico','intermedio','avanzado']){
  const rows=study.records.filter(r=>r.level===level);assert.equal(rows.length,1);assert.equal(rows[0].retirement_authorized,false);assert.equal(exam.records.filter(r=>r.level===level).length,8);
 }
 assert.equal(study.records.length,3);assert.equal(exam.records.length,24);
 assert.equal(exam.publication,null);assert.equal(exam.publication_pending,true);
 assert.equal(study.publication_pending,false);
 assert.equal(study.publication.surface,'PROPORCIONES_STUDY');
 assert.equal(study.publication.status,'OBSERVED');
 assert.match(study.publication.checkout,/^[a-f0-9]{40}$/);
 assert.equal(study.publication.records.length,study.records.length);
 const observed=new Map(study.publication.records.map(row=>[row.id,row]));
 for(const row of study.records){
  const evidence=observed.get(row.id);
  assert.ok(evidence);
  assert.equal(evidence.level,row.level);
  assert.equal(evidence.content_hash,row.proposed_live_content_hash);
  assert.equal(evidence.previous_selector_id,row.proposed_replacement_id);
  assert.equal(evidence.positions,50);
  assert.equal(evidence.retained,49);
 }
 const old=[{scope:'MAT-ARIT-01',role:'estudio'},{scope:'MAT-ARIT-01',role:'simulacro'},{scope:'NATURALES-01',role:'simulacro'}];
 const registry=[...old,{scope,role:'estudio'},{scope,role:'simulacro'}];
 const observedSegments=observeNativeSegmentsIsolated(registry);
 assert.equal(observedSegments.scope_complete,true);
 assert.deepEqual(observedSegments.segments.map(s=>s.records),[45,24,9,3,24]);
 assert.equal(observedSegments.distinct_ids,105);
 const damaged=observeNativeSegmentsIsolated(registry,p=>p.endsWith(scope+'-simulacro-native-admissions.json')?Buffer.from('{}'):readFileSync(p));
 assert.equal(damaged.status,'PARTIAL_UNKNOWN');
 assert.equal(damaged.distinct_ids,null);
 assert.equal(damaged.observed_nonconflicting_records,81);
 assert.equal(damaged.new_pass,0);
 const report=observeNativeSegments(registry);assert.equal(report.distinct_ids,105);assert.equal(report.new_pass,0);
});

import {checkReservedProjection,recoverProportionsExam} from '../qa/certification/native-admission-segment-current.mjs';
import {digest as reservedDigest} from '../qa/certification/incremental-index.mjs';
test('Proporciones ties the reviewed original and its projection to separate hashes',()=>{
 const live={id:'fixture',bankRole:'simulacro',level:'basico',prompt:'fixture',correct:0};
 const original={...live,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW'};
 const record={id:live.id,level:live.level,bank_role:live.bankRole,
  reviewed_content_hash:reservedDigest(original),proposed_live_content_hash:reservedDigest(live)};
 assert.deepEqual(checkReservedProjection(original,record),live);
 for(const delta of [{correct:1},{prompt:'other'},{level:'avanzado'},{bankRole:'estudio'},{id:'alias'},{candidateOnly:false},{semantic_status:'PASS_SEMANTIC'}])
  assert.throws(()=>checkReservedProjection({...original,...delta},record),/reserved/);
 assert.throws(()=>checkReservedProjection(original,{...record,proposed_live_content_hash:record.reviewed_content_hash}),/projection hash/);
 assert.throws(()=>recoverProportionsExam([],[],()=>Buffer.from('{}')),/private evidence drift/);
});

import {assessCurrentProportions,assembleProportionsReview} from '../qa/certification/native-dossier-gate-current.mjs';
test('ADM 2.2 Proporciones reviews current items independently of archived files and never activates them',()=>{
 const play='b'.repeat(40),plan='c'.repeat(64),repaso=[];
 for(let i=1;i<=7;i++)for(const kind of ['GUIDED','TRANSFER'])
  repaso.push({kind,id:kind+i,objective_ids:['PR-0'+i]});
 const data={repository:'c2melendez/academia-paa-phuma',scope:'MATEMATICAS-01-PROPORCIONES',
  authority:'PRIVATE_CANDIDATE_PREVIEW_ONLY',adm_version:'2.2',criteria_revision:'7.11',
  activation:false,new_pass:0,full_exam_enabled:false,play_checkout:play,plan_sha256:plan,simulacro:[],decisions:[]};
 for(const level of ['basico','intermedio','avanzado'])for(let j=0;j<8;j++){
  const n=j%7+1,id='fixture-'+level+j,objective='PR-0'+n;
  const q={id,level,objective,area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',familyId:'fixture',
   bankRole:'simulacro',candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW',
   prompt:'test '+id,options:['1','2','3','4'],correct:1,explanation:'test',optionExplanations:['a','b','c','d']};
  const criteria=rubric();criteria.A.reason='GUIDED'+n;criteria.B.oracle_status='VERIFIED';
  data.simulacro.push(q);
  data.decisions.push({id,level,objective,lesson:'GUIDED'+n,transfer:'TRANSFER'+n,family:q.familyId,
   bank_role:'simulacro',semantic_status:'REVIEW',reviewed_content_hash:reservedDigest(q),criteria,dossier_sha256:reservedDigest(criteria),
   pc:'VERIFIED',pf:'VERIFIED',browser_status:'VERIFIED',
   oracle:{source:'VISIBLE_STIMULUS',stimulus_sha256:reservedDigest(q.prompt),method:'fixture',result:'2'}});
 }
 const run=(d,signals=[])=>assessCurrentProportions(d,repaso,{total:24,per_level:8},play,plan,signals);
 const paa='a'.repeat(40),items=data.simulacro.map(item=>({item}));
 const proofs=data.decisions.map(decision=>({decision,play_checkout:play,paa_checkout:paa,plan_sha256:plan}));
 const assemble=parts=>assembleProportionsReview(Buffer.from(parts.map(r=>JSON.stringify(r)).join('\n')),repaso,{total:24,per_level:8},play,plan,paa);
 const subset=parts=>{
  const quota={total:24,per_level:8},opts={slice:true};
  const payload=assembleProportionsReview(Buffer.from(parts.map(r=>JSON.stringify(r)).join('\n')),repaso,quota,play,plan,paa,opts);
  return assessCurrentProportions(payload,repaso,quota,play,plan,[],opts);
 };
 const one=subset([proofs[0],items[0]]);
 assert.equal(one.missing,23);
 assert.equal(one.reverse_coverage,'PENDING');
 assert.equal(one.exclusive,'PENDING');
 assert.equal(one.activation,false);
 assert.equal(one.full_exam_enabled,false);
 assert.equal(one.new_pass,0);
 assert.equal(one.rows[0].decision,'COMPLETE_CRITERIA');
 assert.deepEqual(one.rows[0].pending,['G']);
 assert.equal(subset(items.slice(0,12)).rows.length,12);
 assert.equal(subset(items.slice(0,23)).missing,1);
 assert.ok(!JSON.stringify(one).includes('test fixture-'));
 for(const bad of [[],items,[items[0],items[0]],[items[0],proofs[1]],
  [{item:{...items[0].item,level:'other'}}],
  [...items.slice(0,8),{item:{...items[8].item,level:'basico'}}]])assert.throws(()=>subset(bad));
 assert.throws(()=>assemble([items[0]]));
 const bare=run(assemble(items));
 assert.ok(bare.rows.every(r=>r.decision==='COMPLETE_CRITERIA'&&r.pending.join('')==='ABCDEFGH'));
 const split=run(assemble([...proofs.slice(1).reverse(),...items]));
 assert.deepEqual(split.rows[0],bare.rows[0]);
 assert.deepEqual(split.rows.slice(1),run(data).rows.slice(1));
 assert.deepEqual(run(assemble([...items,...proofs.reverse()])),run(data));
 const signed=assemble([...items,...proofs]),d=signed.decisions[0];
 const {candidateOnly,reviewStatus,semantic_status,...live}=signed.simulacro[0];
 d.adjudication={id:d.id,bank_role:'simulacro',reviewer:'fixture',play_checkout:play,paa_checkout:paa,
  plan_sha256:plan,dossier_sha256:d.dossier_sha256,reviewed_content_hash:d.reviewed_content_hash,
  proposed_live_content_hash:reservedDigest(live),teacher_status:'PENDING',empirical_status:'NOT_RUN',
  decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'};
 const signedReview=run(signed);
 assert.deepEqual(signedReview.rows.filter(r=>r.adjudication).map(r=>r.id),[d.id]);
 assert.equal(signedReview.new_pass,0);
 assert.equal(signedReview.activation,false);
 assert.equal(run(signed,[{left:d.id,right:'peer'}]).rows[0].adjudication,undefined);
 assert.ok(!JSON.stringify(signedReview).includes('test fixture-'));
 for(const field of Object.keys(d.adjudication)){
  const stale=structuredClone(signed);
  delete stale.decisions[0].adjudication[field];
  assert.throws(()=>run(stale),field);
 }
 const first={...proofs.find(x=>x.decision.id===d.id),decision:d};
 assert.equal(subset([items[0],first]).rows[0].adjudication,undefined);
 d.pf='PENDING';
 assert.equal(run(signed).rows[0].adjudication,undefined);
 const receipt=proofs[0];
 for(const invalid of [items.slice(1),[...items,receipt,receipt],[...items,{...receipt,paa_checkout:play}],
  [...items,{...receipt,plan_sha256:'wrong'}],[...items,{...receipt,play_checkout:paa}],
  [...items,{...receipt,decision:{...receipt.decision,id:'alias'}}],[...items,{...receipt,decision:{...receipt.decision,criteria:{}}}],
  [...items,{...receipt,decision:{...receipt.decision,reviewed_content_hash:plan}}],[...items,{activation:true}],
  [...items.slice(1),items[1]],[...items.slice(1),{...items[0],decision:receipt.decision}]])
  assert.throws(()=>assemble(invalid));
 assert.throws(()=>assembleProportionsReview('PRIVATE_MARKER',repaso,{},play,plan,paa),/^Error: Invalid private record$/);
 const ok=run(data);
 assert.equal(ok.rows.length,24);
 assert.ok(ok.rows.every(r=>r.decision==='SUBMIT_NATIVE_ADJUDICATION'&&r.semantic_status==='REVIEW'&&r.new_pass===0));
 assert.equal(ok.activation,false);assert.equal(ok.full_exam_enabled,false);
 for(const change of [d=>d.simulacro.pop(),d=>d.simulacro[0].correct=0,d=>d.simulacro[0].prompt='changed',
  d=>d.simulacro[1]=d.simulacro[0],d=>d.decisions[0].transfer='TRANSFER2',d=>d.decisions[0].criteria.F.score=2,
  d=>d.activation=true,d=>d.plan_sha256='other',d=>d.play_checkout='other',d=>d.scope='other']){
  const bad=structuredClone(data);change(bad);assert.throws(()=>run(bad));
 }
 const partial=structuredClone(data);
 partial.decisions[0].oracle.result='4';
 partial.decisions[1].browser_status='PENDING';
 partial.decisions[2].pc='PENDING';
 partial.decisions[3].pf='PENDING';
 const out=run(partial,[{left:data.simulacro[4].id,right:'peer'}]);
 assert.deepEqual(out.rows.slice(0,4).map(r=>r.pending),[['B'],['H'],['A'],['H']]);
 assert.equal(out.rows[4].decision,'ADJUDICATE_IDENTITY_SIGNAL');
 assert.equal(out.rows[5].decision,'SUBMIT_NATIVE_ADJUDICATION');
});
