import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tracePlayProfiles} from '../qa/certification/cell-current-parity.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {buildIndex,digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {attachCriterionEvidence,criterionImpact} from '../qa/certification/criterion-impact.mjs';
import {criterionDependencySnapshot,criterionDependencyPolicy} from '../qa/certification/criterion-impact.mjs';
import {simBatches,createContinuityAttempt,observeContinuity,recordMoment,claimWriter} from '../qa/certification/production-batches.mjs';
import {classifyIdentityPair,stimulusIdentityIndex} from '../qa/certification/preventive-originality.mjs';
import {productivityReview,macroCoverage} from '../qa/certification/macro-coverage.mjs';

const q={id:'op-1',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',bankVersion:3,prompt:'2 + 3',options:['4','5','6','7'],correct:1,explanation:'Suma dos y tres.'};
const deps=digest('oracle v1');
const policy={criterion_dependencies:{A:['source'],B:['oracle'],C:['source'],D:['source'],E:['source'],F:['source'],G:['source'],H:['ui']},dependency_hashes:{source:'a'.repeat(64),oracle:'b'.repeat(64),ui:'c'.repeat(64)}};
const sourceFiles=Object.fromEntries([...'ABCDEFGH'].map(k=>[
 'qa/certification/fixtures/stem05-'+k+'.txt',Buffer.from('source bytes '+k)
]));
const sourceReceipts=[...'ABCDEFGH'].map(k=>{
 const source_ref='qa/certification/fixtures/stem05-'+k+'.txt';
 return {
  id:q.id,criterion:k,criteria_revision:'7.11',repository:'c2melendez/academia-paa-phuma',
  evidence_kind:'E1_CRITERION_SOURCE_FINGERPRINT',result:'success',
  checkout:'1'.repeat(40),run_id:1,job_id:2,check_hash:fingerprint(q),
  source_ref,source_sha256:createHash('sha256').update(sourceFiles[source_ref]).digest('hex')
 };
});
const readSource=path=>sourceFiles[path];
const evidenceOptions={...policy,source_receipts:sourceReceipts,readSource,
 dependency_policy_complete:true,dependency_policy_mode:'EXACT_TEST_FIXTURE'};
const opts={dependencies:deps,...evidenceOptions};
const criterionEvidenceHash=row=>digest({
 content_sha256:row.content_sha256,source_status:row.source_status,source_files:row.source_files,
 source_sha256:row.source_sha256,source_receipt_sha256:row.source_receipt_sha256,
 source_identity_sha256:row.source_identity_sha256,source_errors:row.source_errors,
 dependencies:row.dependencies
});
const indexFor=(bank,options={})=>{
 const index=buildIndex(bank,auditIdentities(bank),[],deps);
 index.entries=attachCriterionEvidence(index.entries,bank,{dependencies:deps,...evidenceOptions,...options});
 return index;
};
const task=(id,stage,criteria)=>({id,hash:'a'.repeat(64),scope:JSON.stringify(['naturales','Biología','Célula','basico']),stage,criteria});

test('STEM-05 PAA: per-criterion evidence revalidates only affected criterion and rejects forged hashes',()=>{
 const base=indexFor([q]);
 assert.deepEqual(Object.keys(base.entries[0].criterion_evidence),[...'ABCDEFGH']);
 const changedUi=indexFor([q],{...policy,dependency_hashes:{...policy.dependency_hashes,ui:'d'.repeat(64)}});
 const impact=criterionImpact(changedUi.entries,base.entries,opts);
 assert.deepEqual(impact.records[0].stale_criteria,['H']);
 assert.deepEqual(impact.records[0].preserved_criteria,[...'ABCDEFG']);
 assert.equal(impact.new_pass,0);assert.equal(impact.publication_authorized,false);
 const changedKey=indexFor([{...q,correct:0}]);
 assert.deepEqual(criterionImpact(changedKey.entries,base.entries,opts).records[0].stale_criteria,[...'ABCDEFGH']);
 const changedStimulus=indexFor([{...q,prompt:'2 + 4'}]);
 assert.deepEqual(criterionImpact(changedStimulus.entries,base.entries,opts).records[0].stale_criteria,[...'ABCDEFGH']);
 const unrelatedFeedback=indexFor([{...q,explanation:'Otro feedback.'}]);
 assert.deepEqual(criterionImpact(unrelatedFeedback.entries,base.entries,opts).records[0].stale_criteria,['E']);
 assert.throws(()=>indexFor([q],{criterion_dependencies:{...policy.criterion_dependencies,H:['missing']},dependency_hashes:policy.dependency_hashes}),/Missing criterion dependency/);
 const forged=structuredClone(base.entries);delete forged[0].criterion_evidence.B.hash;
 assert.throws(()=>criterionImpact(forged,base.entries,opts),/per-criterion/);
});

test('STEM-05 PAA: planner consumes criterion impact and narrows REVALIDATE to affected criteria',()=>{
 const base=indexFor([q]);
 const changed=indexFor([q],{...policy,dependency_hashes:{...policy.dependency_hashes,ui:'d'.repeat(64)}});
 const impact=criterionImpact(changed.entries,base.entries,opts);
 const criteria=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'fixture',evidence:[{kind:'INDIVIDUAL_CRITERION',criteria_revision:'7.11',source_sha256:base.entries[0].criterion_evidence[k].source_sha256}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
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

test('STEM-06: reject overlapping writers across scopes, files and repositories',()=>{
 const start=createContinuityAttempt({scope:'cell',branch:'main',checkout:'a'.repeat(40)});
 const state=claimWriter(start,{scope:'one',writer:'A',ids:['x'],files:['qa/a'],expectedVersion:1});
 const other={scope:'two',writer:'B',expectedVersion:state.version};
 for(const overlap of [{ids:['x']},{files:['qa/a']}])assert.throws(()=>claimWriter(state,{...other,...overlap}),/owned/);
 assert.throws(()=>claimWriter({...state,repository:'foreign'},other),/invalid/);
 assert.throws(()=>claimWriter(state,{...other,files:['qa/./a']}),/resource/);
 assert.equal(claimWriter(state,{...other,ids:['y'],files:['qa/b']}).writers['id:y'],'B');
});
test('STEM-08: unknown windows, revocation and conversion stay distinct from net gain',()=>{
 const w={net_semantic_pass:0,integrated:3,published:2,eligible:4,eligible_published:2};
 const result=productivityReview({windows:[w],current:w});
 assert.equal(result.status,'INTERVENTION_REQUIRED');
 assert.equal(result.eligible_to_published,0.5);
 assert.equal(productivityReview().net_semantic_pass,null);
 assert.equal(productivityReview({current:{...w,revoked:1}}).intervention_required,true);
 assert.throws(()=>productivityReview({current:{...w,eligible_published:3}}),/conversion/);
});

test('STEM-05: a 64-digit forgery or a swapped criterion cannot preserve evidence',()=>{
 const {entries}=indexFor([q]);
 const forged=structuredClone(entries);
 forged[0].criterion_evidence.B.hash='a'.repeat(64);
 assert.throws(()=>criterionImpact(entries,forged,opts),/per-criterion/);
 forged[0].criterion_evidence.B=forged[0].criterion_evidence.G;
 assert.throws(()=>criterionImpact(forged,entries,opts),/per-criterion/);
});

test('STEM-05: a well-formed but fabricated dependency digest cannot preserve a criterion',()=>{
 const base=indexFor([q]);
 const changedOpts={...policy,dependency_hashes:{...policy.dependency_hashes,oracle:'e'.repeat(64)}};
 const changedOracle=indexFor([q],changedOpts);
 assert.deepEqual(criterionImpact(changedOracle.entries,base.entries,{dependencies:deps,...evidenceOptions,...changedOpts}).records[0].stale_criteria,['B']);
 const forged=structuredClone(changedOracle.entries);
 const old=base.entries[0].criterion_evidence.B.dependencies;
 forged[0].criterion_evidence.B.dependencies=old;
 forged[0].criterion_evidence.B.hash=criterionEvidenceHash(forged[0].criterion_evidence.B);
 assert.deepEqual(criterionImpact(forged,base.entries,{dependencies:deps,...evidenceOptions,...changedOpts}).records[0].stale_criteria,['B']);
 assert.deepEqual(criterionImpact(forged,base.entries,{dependencies:deps,...evidenceOptions,...changedOpts}).records[0].preserved_criteria,[...'ACDEFGH']);
});

test('STEM-07: absent and altered Play capabilities never propagate item data',async()=>{
 const {observePlayCellProvider}=await import('../qa/certification/cell-current-parity.mjs');
 for(const response of [new Response(null,{status:404}),new Response('{"answer":"private"}')]){
  const result=await observePlayCellProvider(async()=>response);
  assert.equal(result.status,'REVIEW');
  assert.equal(result.publication_authorized,false);
  assert.equal(JSON.stringify(result).includes('private'),false);
 }
});

test('STEM-05: never treat an unmatched index as its own historical baseline',async()=>{
 const {planAgainstReviewedIndex}=await import('../qa/certification/criterion-impact.mjs');
 const {entries}=indexFor([q]);
 const result=planAgainstReviewedIndex(entries,{criterion_evidence_index:entries});
 assert.equal(result.status,'RECOVER_BASELINE');
 assert.equal(result.stale_ids,null);
});
test('STEM-05 PAA: source bytes are read and a changed source invalidates only its criterion',()=>{
 const base=indexFor([q]);
 const changedFiles={...sourceFiles,'qa/certification/fixtures/stem05-A.txt':Buffer.from('changed source bytes A')};
 const changedRead=path=>changedFiles[path];
 const current=indexFor([q],{readSource:changedRead});
 const impact=criterionImpact(current.entries,base.entries,{dependencies:deps,...evidenceOptions,readSource:changedRead});
 assert.deepEqual(impact.records[0].stale_criteria,['A']);
 assert.equal(impact.records[0].source_missing_criteria.includes('A'),true);
 assert.equal(impact.reuse_authorized,false);
});
test('STEM-05 PAA: missing 7.11 source receipts and incomplete dependency policy fail closed',()=>{
 const base=indexFor([q]);
 const missing=indexFor([q],{source_receipts:[]});
 const missingImpact=criterionImpact(missing.entries,base.entries,{dependencies:deps,...evidenceOptions,source_receipts:[]});
 assert.deepEqual(missingImpact.records[0].stale_criteria,[...'ABCDEFGH']);
 const incomplete=indexFor([q],{dependency_policy_complete:false});
 const incompleteImpact=criterionImpact(incomplete.entries,base.entries,{dependencies:deps,...evidenceOptions,dependency_policy_complete:false});
 assert.deepEqual(incompleteImpact.records[0].stale_criteria,[...'ABCDEFGH']);
 assert.equal(incompleteImpact.dependency_policy_complete,false);
});
test('STEM-05 PAA: dependency snapshot fingerprints the existing native graph without claiming selective completeness',()=>{
 const snapshot=criterionDependencySnapshot();
 assert.equal(snapshot.graph_complete,false);
 assert.equal(snapshot.policy_mode,'BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC');
 for(const path of ['qa/certification/criterion-impact.mjs','qa/certification/adjudication-current.mjs',
  'qa/certification/production-batches.mjs','qa/certification/current-continuity-cursor.mjs',
  'data/questionBank.js','tests/operationsR1-oracle.mjs','.github/workflows/stem-audit.yml','.github/workflows/pages-docente.yml','qa/certification/native-admission-segment-current.mjs'])
  assert.ok(snapshot.paths.includes(path),path);
 assert.ok(Object.values(snapshot.hashes).every(value=>/^[a-f0-9]{64}$/.test(value)));
 const policy=criterionDependencyPolicy(snapshot);
 assert.deepEqual(Object.keys(policy.criterion_dependencies),[...'ABCDEFGH']);
 assert.equal(policy.dependency_policy_complete,false);
});
test('STEM-05 PAA: criterion dependency fingerprint participates in continuity CAS',async()=>{
 const {assertContinuitySnapshot}=await import('../qa/certification/current-continuity-cursor.mjs');
 const expected={checkout:'a'.repeat(40),dependencies:'b'.repeat(64),ledger:'c'.repeat(64),criterion_dependencies:'d'.repeat(64)};
 assert.doesNotThrow(()=>assertContinuitySnapshot(expected,{...expected}));
 assert.throws(()=>assertContinuitySnapshot(expected,{...expected,criterion_dependencies:'e'.repeat(64)}),/criterion_dependencies/);
});

test('STEM-05 PAA: new and removed IDs are reported without dropping the cohort',()=>{
 const base=indexFor([q]);
 const q2={...q,id:'op-2',prompt:'3 + 4'};
 const current=indexFor([q,q2]);
 const impact=criterionImpact(current.entries,base.entries,opts);
 assert.deepEqual(impact.new_ids,['op-2']);
 assert.deepEqual(impact.removed_ids,[]);
 assert.deepEqual(impact.records.find(x=>x.id==='op-2').stale_criteria,[...'ABCDEFGH']);
 const onlyNew=indexFor([q2],{source_receipts:[]});
 const changed=criterionImpact(onlyNew.entries,base.entries,{dependencies:deps,...evidenceOptions,source_receipts:[]});
 assert.deepEqual(changed.new_ids,['op-2']);
 assert.deepEqual(changed.removed_ids,['op-1']);
});


test('STEM-08: reconcile losses with recorded revocations and exclude missing counts',()=>{
 const loss={net_semantic_pass:-1,revoked:2,integrated:0,published:0};
 const observation=productivityReview({current:loss});
 assert.equal(observation.net_semantic_pass,-1);
 assert.equal(observation.status,'INTERVENTION_REQUIRED');
 assert.equal(observation.candidates,null);
 assert.throws(()=>productivityReview({current:{...loss,net_semantic_pass:-3}}),/Invalid productivity/);
});
test('STEM-06: validate recovered moments before continuing a lease',()=>{
 const location={branch:'main',checkout:'a'.repeat(40)};
 const start=createContinuityAttempt({...location,scope:'cell'});
 const first=recordMoment(start,{...location,kind:'M1'});
 const recovered=JSON.parse(JSON.stringify(first));
 const moved=observeContinuity(recovered,{branch:'next',checkout:'b'.repeat(40)});
 assert.equal(moved.attempt,first.attempt);
 for(const change of [{kind:'M2'},{attempt:2},{checkout:'unknown'},{branch:''}]){
  const invalid={...recovered,moments:[{...first.moments[0],...change}]};
  assert.throws(()=>observeContinuity(invalid,location),/invalid continuity/);
  assert.throws(()=>claimWriter(invalid,{scope:'cell',writer:'B',expectedVersion:invalid.version}),/invalid writer/);
 }
});

test('STEM-06: recover ownership and version from the same attempt history',()=>{
 const loc={branch:'main',checkout:'a'.repeat(40)};
 const initial=createContinuityAttempt({...loc,scope:'cell'});
 const locked=claimWriter(initial,{scope:'cell',writer:'A',expectedVersion:1,ids:['x'],files:['qa/a']});
 const first=recordMoment(locked,{...loc,kind:'M1'});
 const moved={branch:'next',checkout:'b'.repeat(40)};
 const wait=observeContinuity(JSON.parse(JSON.stringify(first)),moved);
 assert.equal(wait.version,first.version);
 const rival={scope:'other',writer:'B',expectedVersion:wait.version,ids:['x']};
 assert.throws(()=>claimWriter(wait,rival),/owned/);
 for(const patch of [{writers:{}},{version:8},{history:wait.history.slice(1)},
  {moments:[{...first.moments[0],branch:'unrelated'}]},{checkout:loc.checkout}]){
  assert.throws(()=>claimWriter({...wait,...patch},rival),/invalid writer/);
 }
 const next=claimWriter(wait,{...rival,ids:['y']});
 const done=recordMoment(JSON.parse(JSON.stringify(next)),{...moved,kind:'M2'});
 assert.equal(observeContinuity(done,moved).attempt,initial.attempt);
});

test('STEM-06 CAS: independent processes cannot both claim the same writer scope on a shared branch',async()=>{
 const {execFileSync,spawn}=await import('node:child_process');
 const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join,resolve}=await import('node:path');
 const {createContinuityAttempt}=await import('../qa/certification/production-batches.mjs');
 const {readSharedAttempt,casClaimWriter,publishCas}=await import('../qa/certification/continuity-cas.mjs');
 const env={...process.env,GIT_AUTHOR_NAME:'t',GIT_AUTHOR_EMAIL:'t@invalid',GIT_COMMITTER_NAME:'t',GIT_COMMITTER_EMAIL:'t@invalid'};
 const g=(cwd,...a)=>execFileSync('git',a,{cwd,env,encoding:'utf8'}).trim();
 const root=mkdtempSync(join(tmpdir(),'stem06-cas-'));
 try{
  const remote=join(root,'remote.git'),seed=join(root,'seed'),path='qa/certification/continuity-fixture.json';
  g(root,'init','--quiet','--bare',remote);g(root,'init','--quiet',seed);
  g(seed,'checkout','--quiet','-b','main');
  execFileSync('mkdir',['-p',join(seed,'qa/certification')]);
  const attempt=createContinuityAttempt({scope:'ADM-PAA',branch:'main',checkout:'a'.repeat(40)});
  writeFileSync(join(seed,path),JSON.stringify({fronts:[{block_id:'X'}],continuity_attempt:attempt},null,2)+'\n');
  g(seed,'add','.');g(seed,'commit','--quiet','-m','seed');g(seed,'remote','add','origin',remote);g(seed,'push','--quiet','origin','main');
  const clone=name=>{const d=join(root,name);g(root,'clone','--quiet',remote,d);return d};
  const [a,b,c]=['a','b','c'].map(clone);
  const base=readSharedAttempt({cwd:a,branch:'main',path});
  // Two independent OS processes race from the same observed tip for the same ID.
  const cli=resolve('qa/certification/continuity-cas.mjs');
  const run=(cwd,writer)=>new Promise(done=>{
   const p=spawn(process.execPath,[cli,'claim','--branch','main','--path',path,'--scope','cell','--writer',writer,'--id','x','--expect-head',base.head],{cwd,env});
   let out='';p.stdout.on('data',d=>out+=d);p.on('close',code=>done({code,...JSON.parse(out.trim().split('\n').pop())}));
  });
  const results=await Promise.all([run(a,'A'),run(b,'B')]);
  const won=results.filter(r=>r.status==='CLAIMED'),lost=results.filter(r=>r.status==='CAS_REJECTED');
  assert.equal(won.length,1);assert.equal(lost.length,1);assert.equal(lost[0].code,3);
  const after=readSharedAttempt({cwd:c,branch:'main',path});
  const winner=results[0].status==='CLAIMED'?'A':'B',loser=winner==='A'?'B':'A';
  assert.equal(after.head,won[0].head);assert.equal(after.attempt.writers['id:x'],winner);
  assert.equal(after.attempt.version,base.attempt.version+1);assert.equal(after.attempt.attempt,base.attempt.attempt);
  assert.equal(g(c,'rev-parse',after.head+'^'),base.head);
  // The loser re-reads: the same ID stays owned; a disjoint ID is claimed on top, keeping history.
  assert.throws(()=>casClaimWriter({cwd:winner==='A'?b:a,branch:'main',path,claim:{scope:'cell',writer:loser,ids:['x']}}),/scope owned/);
  const disjoint=casClaimWriter({cwd:c,branch:'main',path,claim:{scope:'cell-2',writer:loser,ids:['y']}});
  assert.equal(disjoint.status,'CLAIMED');assert.equal(disjoint.attempt.writers['id:y'],loser);assert.equal(disjoint.attempt.writers['id:x'],winner);
  assert.equal(g(c,'rev-parse',disjoint.head+'^'),after.head);
  // A writer holding a stale observation is rejected by the remote, not overwritten.
  const stale=publishCas({cwd:a,branch:'main',path,parent:base.head,text:after.text,message:'stale'});
  assert.equal(stale.status,'CAS_REJECTED');
  assert.equal(readSharedAttempt({cwd:c,branch:'main',path}).head,disjoint.head);
  assert.equal(casClaimWriter({cwd:a,branch:'main',path,expectHead:base.head,claim:{scope:'cell-3',writer:'C',ids:['z']}}).status,'CAS_REJECTED');
  // Re-claiming what one already owns publishes nothing.
  assert.equal(casClaimWriter({cwd:c,branch:'main',path,claim:{scope:'cell-2',writer:loser,ids:['y']}}).status,'UNCHANGED');
  // Forged or foreign shared state fails closed before any publication.
  const forged=JSON.parse(after.text);forged.continuity_attempt={...forged.continuity_attempt,writers:{}};
  publishCas({cwd:c,branch:'main',path,parent:disjoint.head,text:JSON.stringify(forged),message:'forged'});
  assert.throws(()=>readSharedAttempt({cwd:c,branch:'main',path}),/invalid shared continuity attempt/);
  assert.throws(()=>casClaimWriter({cwd:c,branch:'main',path,claim:{scope:'cell-4',writer:'D',ids:['w']}}),/invalid shared continuity attempt/);
  for(const bad of [{branch:'-x'},{path:'../x'},{path:'/abs'}])
   assert.throws(()=>readSharedAttempt({cwd:c,branch:'main',path,...bad}),/invalid shared continuity location/);
  // seed + winner + disjoint + forged: rejected writers left no commit on the branch.
  assert.equal(g(c,'rev-list','--count','refs/stem-cas/observed'),'4');
 }finally{rmSync(root,{recursive:true,force:true})}
});

test('STEM-08: bound Pages windows preserve the partial-build diagnosis and reject changed evidence',async()=>{
 const {readFileSync}=await import('node:fs');
 const {cellPaceAction}=await import('../qa/certification/macro-coverage.mjs');
 const read=name=>JSON.parse(readFileSync(new URL('../qa/certification/'+name,import.meta.url)));
 const receipt=read('evidence/ADM-NATURALES-01-c09-pages-e1.json');
 const {cell_sim_pace:pace,cell_pages:pages,cell_pages_windows:recent}=read('stem-adm-matrix-2026-12-16.json').cells.find(c=>c.mechanism==='STEM-08').receipts;
 const sim=receipt.rows.filter(r=>r.bank_role==='simulacro');
 const cell={authority:'NATIVE_CELL_PARTIAL_BUILD_OBSERVATION_NO_PASS',
  records:sim.slice(0,pages.prior_admissions).map(r=>({...r,criteria_revision:'7.11',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED'})),
  held_ids:sim.slice(pages.prior_admissions).map(r=>r.id)};
 const observe=r=>cellPaceAction(cell,pace,pages,receipt,r);
 const observed=observe(recent);
 assert.equal(observed.partial_build.action,'DIAGNOSE');
 assert.equal(observed.partial_build.integrated,12);
 assert.equal(observed.observed_checkout,recent.last.checkout);
 assert.equal(observed.net_semantic_pass,0);
 assert.equal(observed.published,18);
 assert.equal(observed.eligible_to_published,1);
 assert.equal(observed.live_verified_now,false);
 assert.equal(observed.new_pass,0);
 for(const mutate of [r=>r.last.marker='',r=>r.diagnosis.net=6,r=>r.cuts.pop()]){
  const altered=structuredClone(recent);mutate(altered);
  assert.deepEqual(observe(altered),observe(undefined));
 }
 cell.records[0].content_hash='0'.repeat(64);
 assert.equal(observe(recent).action,'MEASURE');
});

test('STEM-09 to STEM-15: native ADM PAA matrix has 15 unique cells and no PASS transfer',()=>{
 const matrix=JSON.parse(readFileSync('qa/certification/stem-adm-matrix-2026-12-16.json','utf8'));
 assert.equal(matrix.cells.length,15);
 assert.deepEqual(matrix.cells.map(c=>c.mechanism),[...'01 02 03 04 05 06 07 08 09 10 11 12 13 14 15'.split(' ').map(n=>'STEM-'+n)]);
 for(const c of matrix.cells){
  assert.ok(c.instrument);
  assert.ok(c.consumer);
  assert.ok(c.evidence);
  assert.ok(c.next_action);
 }
 assert.equal(new Set(matrix.cells.map(c=>c.mechanism)).size,15);
});

test('STEM-05 PAA: native 7.11 execution reuses the existing STEM audit workflow and does not alter Pages deployment',()=>{
 const audit=readFileSync('.github/workflows/stem-audit.yml','utf8');
 const deploy=readFileSync('.github/workflows/deploy.yml','utf8');
 const pages=readFileSync('.github/workflows/pages-docente.yml','utf8');
 const nativeAdmission=readFileSync('qa/certification/native-admission-segment-current.mjs','utf8');
 assert.ok(audit.includes('  stem05:'));
 assert.ok(audit.includes('node scripts/phuma-pair-baseline.mjs'));
 assert.ok(audit.includes("if: github.event_name != 'schedule' && github.event_name != 'workflow_dispatch'"));
 assert.ok(audit.includes('artifact-ids: 17012826874'));
 assert.ok(audit.includes('qa/certification/criterion-impact.mjs'));
 assert.ok(audit.includes('qa/certification/native-admission-segment-current.mjs'));
 assert.ok(audit.includes('scripts/phuma-pair-baseline.mjs'));
 assert.ok(!deploy.includes('STEM-05'));
 assert.ok(pages.includes('id: publication_scope'));
 assert.ok(pages.includes('needs.build.outputs.publish'));
 assert.ok(pages.includes('PAGES_PUBLICATION_REQUIRED'));
 assert.ok(nativeAdmission.includes("actual==='dd758c2c3c0537623cacdfb35301ea584dfe1704'"));
});


import {createHash as digest14} from 'node:crypto';
const cryptoHash14=b=>digest14('sha256').update(b).digest('hex');
test('STEM-14 PAA: current Play --uni profiles are consumed without granting PASS', {skip: !process.env.ADM_PLAY_ROOT}, () => {
 const root=process.env.ADM_PLAY_ROOT;
 const reportPath=process.env.ADM_PLAY_PROFILE_REPORT||'reports/adm-cell-current-route.json';
 const route=JSON.parse(readFileSync(reportPath,'utf8'));
 const readPlay=path=>readFileSync(join(root,path));
 const observed=tracePlayProfiles(route,readPlay);
 assert.equal(observed.length,2);
 const cell=observed[0],operations=observed[1];
 for(const row of observed){
  assert.equal(row.promotion_authorized,false);
  for(const file of [row.contract,row.evidence]){
   assert.throws(()=>tracePlayProfiles(route,path=>path===file?Buffer.concat([readPlay(path),Buffer.from(' ')]):readPlay(path)),/foreign publication/);
  }
 }
 const altered=Buffer.concat([readPlay(cell.plan),Buffer.from(' ')]);
 const forged=structuredClone(route);
 forged.profiles[0].report.sha256=cryptoHash14(altered);
 assert.throws(()=>tracePlayProfiles(forged,path=>path===cell.plan?altered:readPlay(path)),/unreviewed UNI profile/);
 assert.equal(cell.block,'NATURALES-01');
 assert.equal(cell.same_plan,false);
 assert.equal(cell.same_component,true);
 assert.equal(cell.status,'REVIEW');
 assert.equal(cell.new_pass,0);
 assert.ok(cell.impacted.includes('src/components/review/CellReviewR4.tsx'));
 assert.equal(operations.block,'MAT-ARIT-01');
 assert.equal(operations.same_plan,false);
 assert.equal(operations.same_component,false);
 assert.equal(operations.status,'REVIEW');
 assert.equal(operations.new_pass,0);
 const clone=value=>JSON.parse(JSON.stringify(value));
 const foreign=clone(route);foreign.checkout='0000000000000000000000000000000000000000';
 assert.throws(()=>tracePlayProfiles(foreign,readPlay),/foreign Play revision/);
 const validatorDrift=clone(route);validatorDrift.profiles[0].validator_sha256='0'.repeat(64);
 assert.throws(()=>tracePlayProfiles(validatorDrift,readPlay),/validator revision drift/);
 const stalePlan=clone(route);stalePlan.profiles[0].report.sha256='0'.repeat(64);
 assert.throws(()=>tracePlayProfiles(stalePlan,readPlay),/stale profile/);
 const dispatchDrift=path=>path==='src/routes/index.tsx'?Buffer.from('export {};'):readPlay(path);
 assert.throws(()=>tracePlayProfiles(route,dispatchDrift),/route dispatch drift/);
});

test('STEM-05 7.11: reviewed dossiers bind assessed criteria only and reject altered sources',async()=>{
 const {BANK}=await import('../data/questionBank.js');
 const {checkDependencies}=await import('../qa/certification/check-provenance.mjs');
 const {reviewNumericReceiptSources,projectDossiers}=await import('../qa/certification/adjudication-current.mjs');
 const {reviewedDossierSources}=await import('../qa/certification/criterion-impact.mjs');
 const {receipts}=JSON.parse(readFileSync('qa/certification/verified-checks.json'));
 const dependencies=checkDependencies();
 const index=reviewNumericReceiptSources(buildIndex(BANK,auditIdentities(BANK),receipts,dependencies),receipts);
 const dossiers=projectDossiers(index,BANK,receipts,dependencies);
 const rows=reviewedDossierSources(index.entries,dossiers);
 const pairs=new Set(rows.map(r=>r.id+'|'+r.criterion));
 assert.equal(pairs.size,327);
 assert.equal(new Set(rows.map(r=>r.id)).size,48);
 for(const r of dossiers.records)for(const [k,c] of Object.entries(r.criteria)){
  assert.equal(pairs.has(r.id+'|'+k),['ASSESSED_SUFFICIENT','ASSESSED_INSUFFICIENT'].includes(c.status));
 }
 const id='matematicas-v2-basico-0';
 const e=index.entries.find(x=>x.id===id),q=BANK.find(x=>x.id===id);
 const options={dependencies,...criterionDependencyPolicy(criterionDependencySnapshot()),source_receipts:rows};
 const inspect=readSource=>attachCriterionEvidence([e],[q],{...options,readSource})[0].criterion_evidence;
 const valid=inspect(readFileSync);
 assert.equal(valid.B.source_status,'BOUND_7.11');
 assert.equal(valid.B.source_files.length,3);
 const edited=inspect(path=>path==='tests/operationsR1-oracle.mjs'?Buffer.from('changed'):readFileSync(path));
 assert.equal(edited.B.source_status,'STALE_7.11');
 assert.deepEqual(edited.H,valid.H);
 const altered=structuredClone(dossiers);
 altered.records.find(r=>r.id===id).criteria.B.score=0;
 const rejected=reviewedDossierSources(index.entries,altered);
 assert.ok(!rejected.some(r=>r.id===id));
 assert.deepEqual(rejected,rows.filter(r=>r.id!==id));
 const swapped=reviewedDossierSources([{...e,check_hash:'0'.repeat(64)}],dossiers);
 assert.deepEqual(swapped,[]);
 assert.throws(()=>reviewedDossierSources(index.entries,{...dossiers,criteria_revision:'7.10'}));
});

import {planStem03Overlap} from '../qa/certification/criterion-impact.mjs';
test('STEM-03: bind workflow obligations to checkout and inventory',()=>{
 const run=(rows,read)=>planStem03Overlap('a'.repeat(40),rows,read);
 const item={id:'one',content_hash:'b'.repeat(64)};
 const receipt=run([item,{...item,id:'two'}]);
 assert.equal(receipt.decision,'KEEP_DISTINCT_OBLIGATIONS');
 assert.equal(receipt.repeated_content_groups,1);
 assert.equal(new Set(receipt.jobs.map(j=>j.obligation)).size,2);
 assert.equal(receipt.reuse_authorized,false);
 assert.equal(receipt.new_pass,0);
 assert.throws(()=>run([item,item]),/identity/);
 assert.throws(()=>run([{...item,content_hash:'stale'}]),/identity/);
 assert.notEqual(run([item]).inventory_sha256,run([{...item,id:'other'}]).inventory_sha256);
 for(const path of [".github/workflows/deploy.yml", ".github/workflows/stem-audit.yml", "qa/certification/preventive-originality.mjs", ".github/workflows/stem03-bilateral.yml"]){
  const changed=run([item],p=>p===path?'changed':readFileSync(p));
  assert.equal(changed.decision,'REVIEW');
  assert.deepEqual(changed.changed,[path]);
 }
});

import {observeNativeM0} from '../qa/certification/criterion-impact.mjs';
test('STEM-04: bind native M0 and reject stale, partial or substituted obligations',()=>{
 const checkout='a'.repeat(40);
 const shape=[
  ["syntax", null, null],
  ["tests", null, null],
  ["coverage", null, null],
  ["quality", null, null],
  ["games", null, null],
  ["inventory", null, null],
  ["build", "syntax", [["npm", ["run", "check:m1"]], ["node", ["scripts/build-current.mjs"]], ["node", ["scripts/publish-study-c09.mjs"]]]]
 ];
 const receipt={module:'M0',gitSha:checkout,ok:true,failed:[],missing:[],
  results:shape.map(([stage,sharedSyntaxFrom,buildCommands])=>({stage,status:'PASS',exitCode:0,error:null,durationMs:1,
   ...(sharedSyntaxFrom?{sharedSyntaxFrom,buildCommands,syntaxExecutions:1}:{})}))};
 const run=r=>observeNativeM0(checkout,()=>JSON.stringify(r));
 assert.equal(run(receipt).decision,'OBSERVED_NATIVE_M0');
 assert.equal(run(receipt).reuse_authorized,false);
 assert.equal(observeNativeM0(checkout,()=>{throw Error('unavailable')}).decision,'REVIEW_FULL_NATIVE_SCOPE');
 for(const mutate of [r=>r.gitSha='b'.repeat(40),r=>r.results.pop(),r=>r.results[1]=r.results[0],
  r=>r.results[0].status='FAIL',r=>r.results[0].exitCode=1,r=>r.results.at(-1).syntaxExecutions=2,r=>r.results.at(-1).buildCommands.pop()]){
  const bad=structuredClone(receipt);
  mutate(bad);
  assert.equal(run(bad).decision,'REVIEW_FULL_NATIVE_SCOPE');
  assert.equal(run(bad).dispatch_authorized,false);
 }
});

import {createHash as stem05Crypto} from 'node:crypto';
import {digest as stem05Digest} from '../qa/certification/incremental-index.mjs';

import {planStem05Review} from '../qa/certification/criterion-impact.mjs';
test('STEM-05: compare sources and dependencies without granting reuse',()=>{
 const checkout='b'.repeat(40);
 const h='a'.repeat(64);
 const sha=value=>stem05Crypto('sha256').update(JSON.stringify(value)).digest('hex');
 const row={id:'id',content_hash:h,check_hash:h,criterion_evidence:Object.fromEntries([...'ABCDEFGH'].map(k=>{
  const x={content_sha256:h,source_status:'MISSING_7.11',source_files:[],source_sha256:null,dependencies:h};
  return [k,{...x,hash:stem05Digest(x)}];
 }))};
 const front={entries:[row],criterion_evidence_index:[row],criterion_dependency_snapshot:{hashes:{test:h}}};
 const reference={repository:'c2melendez/academia-paa-phuma',checkout:'1f1fee9019f14b2bdde9253d5b1ab5ba891d4a1e',reference:{artifact:123,sha256:'d93ccae8e186708f170d1a4320e2b2721fca8254e58cccf2b00d788afefc8548'},
  groups:[Object.fromEntries([...'ABCDEFGH'].map(k=>[k,sha([['id',h,h,'MISSING_7.11',null,[]]])]))],
  dependency_sha256:sha([[['test',h]]])};
 const run=(f=front,r=reference)=>planStem05Review(checkout,[f],()=>JSON.stringify({stem_revalidation_20261227_05:r}));
 assert.equal(run().reason,'MATCHED_WITH_RESIDUALS');
 assert.equal(run().reuse_authorized,false);
 assert.equal(run().decision,'REVIEW_FULL_NATIVE_SCOPE');
 assert.equal(run(front,{...reference,dependency_sha256:h}).reason,'DEPENDENCY_CHANGED');
 assert.deepEqual(run(front,{...reference,groups:[{...reference.groups[0],B:h}]}).changed,[[0,'B']]);
 assert.equal(run(front,{...reference,checkout:checkout.replace(/b/g,'c')}).reason,'INVALID_OR_MISSING_EVIDENCE');
 for(const change of [f=>f.entries=[],f=>delete f.criterion_evidence_index[0].criterion_evidence.H,
  f=>{f.entries.push(row);f.criterion_evidence_index.push(row)},
  f=>f.criterion_evidence_index[0].criterion_evidence.A.source_files.push({source_ref:'test',source_sha256:h})]){
  const f=structuredClone(front);change(f);
  assert.equal(run(f).reason,'INVALID_OR_MISSING_EVIDENCE');
 }
});
