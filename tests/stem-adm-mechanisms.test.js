import test from 'node:test';
import assert from 'node:assert/strict';
import {auditIdentities} from '../src/certification/identity.js';
import {buildIndex,digest} from '../qa/certification/incremental-index.mjs';
import {attachCriterionEvidence,criterionImpact} from '../qa/certification/criterion-impact.mjs';
import {simBatches,createContinuityAttempt,observeContinuity,recordMoment,claimWriter} from '../qa/certification/production-batches.mjs';
import {classifyIdentityPair,stimulusIdentityIndex} from '../qa/certification/preventive-originality.mjs';
import {productivityReview,macroCoverage} from '../qa/certification/macro-coverage.mjs';

const q={id:'op-1',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',bankVersion:3,prompt:'2 + 3',options:['4','5','6','7'],correct:1,explanation:'Suma dos y tres.'};
const deps=digest('oracle v1');
const policy={criterion_dependencies:{A:['source'],B:['oracle'],C:['source'],D:['source'],E:['source'],F:['source'],G:['source'],H:['ui']},dependency_hashes:{source:'a'.repeat(64),oracle:'b'.repeat(64),ui:'c'.repeat(64)}};
const indexFor=(bank,options=policy)=>{
 const index=buildIndex(bank,auditIdentities(bank),[],deps);
 index.entries=attachCriterionEvidence(index.entries,bank,{dependencies:deps,...options});
 return index;
};
const task=(id,stage,criteria)=>({id,hash:'a'.repeat(64),scope:JSON.stringify(['naturales','Biología','Célula','basico']),stage,criteria});

test('STEM-05 PAA: per-criterion evidence revalidates only affected criterion and rejects forged hashes',()=>{
 const base=indexFor([q]);
 assert.deepEqual(Object.keys(base.entries[0].criterion_evidence),[...'ABCDEFGH']);
 const changedUi=indexFor([q],{...policy,dependency_hashes:{...policy.dependency_hashes,ui:'d'.repeat(64)}});
 const impact=criterionImpact(changedUi.entries,base.entries);
 assert.deepEqual(impact.records[0].stale_criteria,['H']);
 assert.deepEqual(impact.records[0].preserved_criteria,[...'ABCDEFG']);
 assert.equal(impact.new_pass,0);assert.equal(impact.publication_authorized,false);
 const changedKey=indexFor([{...q,correct:0}]);
 assert.deepEqual(criterionImpact(changedKey.entries,base.entries).records[0].stale_criteria,[...'ABCDEFGH']);
 const changedStimulus=indexFor([{...q,prompt:'2 + 4'}]);
 assert.deepEqual(criterionImpact(changedStimulus.entries,base.entries).records[0].stale_criteria,[...'ABCDEFGH']);
 const unrelatedFeedback=indexFor([{...q,explanation:'Otro feedback.'}]);
 assert.equal(criterionImpact(unrelatedFeedback.entries,base.entries).records[0].stale_criteria.length,0);
 assert.throws(()=>indexFor([q],{criterion_dependencies:{...policy.criterion_dependencies,H:['missing']},dependency_hashes:policy.dependency_hashes}),/Missing criterion dependency/);
 const forged=structuredClone(base.entries);delete forged[0].criterion_evidence.B.hash;
 assert.throws(()=>criterionImpact(forged,base.entries),/per-criterion/);
});

test('STEM-05 PAA: planner consumes criterion impact and narrows REVALIDATE to affected criteria',()=>{
 const base=indexFor([q]);
 const changed=indexFor([q],{...policy,dependency_hashes:{...policy.dependency_hashes,ui:'d'.repeat(64)}});
 const impact=criterionImpact(changed.entries,base.entries);
 const criteria=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'fixture',evidence:[{kind:'INDIVIDUAL_CRITERION',criteria_revision:'7.11',source_sha256:'a'.repeat(64)}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
 const dossiers={authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0,criteria_revision:'7.11',records:[{id:q.id,content_hash:changed.entries[0].content_hash,semantic_status:'REVIEW',criteria_revision:'7.11',criteria,stale_criteria:[],decision:'SUBMIT_NATIVE_ADJUDICATION',pending:[],insufficient:[]}]};
 const plan=simBatches(changed,dossiers,[q],impact);
 const batch=plan.batches.find(b=>b.items.some(i=>i.id===q.id));
 assert.equal(batch.stage,'REVALIDATE');assert.deepEqual(batch.criteria,['H']);assert.equal(plan.new_pass,0);
 assert.throws(()=>simBatches(changed,dossiers,[q],{authority:'FORGED',new_pass:0,publication_authorized:false,records:[]}),/criterion impact authority/);
});

test('STEM-03 PAA: identity index blocks exact/permuted duplicate and allows parametric G consolidation',()=>{
 const scope={area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level:'basico',familyId:'porcentaje-parte'};
 const a={...q,...scope,id:'a',prompt:'Calcula 20% de 80.',options:['12','16','18','20'],correct:1};
 const same={...a,id:'b'};
 const permuted={...a,id:'c',options:['12','20','18','16'],correct:3};
 const variant={...a,id:'d',prompt:'Calcula 30% de 200.',options:['50','60','70','80'],correct:1};
 assert.equal(classifyIdentityPair(a,same).decision,'BLOCK_EXACT_DUPLICATE');
 assert.equal(classifyIdentityPair(a,permuted).decision,'BLOCK_OPTION_PERMUTATION');
 assert.equal(classifyIdentityPair(a,variant).decision,'ALLOW_PARAMETRIC_CONSOLIDATION_G');
 const idx=stimulusIdentityIndex({checkout:'1'.repeat(40),version:'v3',items:[a,same,permuted,variant]});
 assert.equal(idx.duplicate_groups.length,1);assert.deepEqual(idx.duplicate_groups[0].ids,['a','b','c']);
 assert.equal(idx.new_pass,0);
 const serialized=JSON.stringify(idx);
 assert.ok(!serialized.includes('Calcula 20%')&&!serialized.includes('"correct"')&&!serialized.includes('"options"'));
});

test('STEM-06 PAA: branch/SHA wait keeps attempt and M1/M2; concurrent writer claim fails closed',()=>{
 const state=createContinuityAttempt({scope:'naturales:Célula',checkout:'1'.repeat(40),branch:'b1'});
 const branchChange=observeContinuity(state,{checkout:'2'.repeat(40),branch:'b2'});
 assert.equal(branchChange.attempt,state.attempt);assert.equal(branchChange.history.at(-1).restarted,false);
 assert.deepEqual(branchChange.moments,[]);
 const m1=recordMoment(branchChange,{checkout:'2'.repeat(40),branch:'b2',kind:'M1'});
 const m2=recordMoment(m1,{checkout:'3'.repeat(40),branch:'b3',kind:'M2'});
 assert.equal(m2.attempt,state.attempt);assert.equal(m2.moments.length,2);
 assert.throws(()=>recordMoment(m2,{checkout:'3'.repeat(40),branch:'b3',kind:'M1'}),/two ordinary moments|moment must/);
 const claimed=claimWriter(m2,{scope:'naturales:Célula',writer:'writer-a',expectedVersion:m2.version});
 assert.equal(claimed.writers['naturales:Célula'],'writer-a');
 assert.throws(()=>claimWriter(claimed,{scope:'naturales:Célula',writer:'writer-b',expectedVersion:m2.version}),/stale version/);
 assert.throws(()=>claimWriter(claimed,{scope:'naturales:Célula',writer:'writer-b',expectedVersion:claimed.version}),/scope owned/);
});

test('STEM-08 PAA: productivity separates net/integrated/published and candidates or green CI never add',()=>{
 const baseline=productivityReview({windows:[],current:{net_semantic_pass:0,integrated:0,published:0,candidates:5,ci_green:9}});
 assert.equal(baseline.status,'MEASURE');assert.equal(baseline.net_semantic_pass,0);
 assert.equal(baseline.candidates_included_in_pass,false);assert.equal(baseline.ci_green_included_in_pass,false);
 const intervention=productivityReview({windows:[{net_semantic_pass:0,integrated:0,published:0,candidates:12,ci_green:4}],current:{net_semantic_pass:0,integrated:0,published:0,candidates:20,ci_green:8}});
 assert.equal(intervention.status,'INTERVENTION_REQUIRED');assert.equal(intervention.intervention_required,true);
 assert.equal(intervention.net_semantic_pass,0);assert.equal(intervention.candidates,20);
 const progress=productivityReview({windows:[{net_semantic_pass:1,integrated:0,published:0}],current:{net_semantic_pass:0,integrated:1,published:0}});
 assert.equal(progress.status,'CONTINUE');
 assert.throws(()=>productivityReview({current:{net_semantic_pass:-1,integrated:0,published:0}}),/Invalid productivity/);
 const m=macroCoverage([],[]);
 assert.equal(m.semantic_pass,0);
});
