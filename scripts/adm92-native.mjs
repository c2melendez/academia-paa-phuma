import {decideNativeDossier} from '../qa/certification/native-dossier-gate-current.mjs';
import {reconstruct} from './adm-r172-proportions-ceg.mjs';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {reconcileProportionsPublication} from '../qa/certification/proportions-r191-publication.mjs';
import {reconcileProportionsStudyPages} from '../qa/certification/native-admission-segment-current.mjs';
import {prepareCellC09Pages,readCellC09PagesE1,reconcileCellC09PagesE1} from '../qa/certification/cell-c09-adjudication.mjs';
import {BANK as legacyBank} from '../dist/data/questionBank.js';
import {APPROVED_PROPORTIONS as original,PROPORTIONS_STUDY as study} from '../dist/data/approvedProportions.js';
import {CELL_STUDY_PUBLISHED as cell} from '../dist/data/cellStudyPublished.js';
import {EXCLUSIVE_ADMISSIONS as admissions,EXCLUSIVE_BANK as exclusiveBank} from '../dist/data/contractualPublished.js';
import {OPERATIONS_STUDY_PUBLISHED as operations} from '../dist/data/operationsStudyPublished.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const op=prepareStudyC09Publication();
const old=reconcileR128Publication(readActivation(),legacyBank);
const historical=reconcileProportionsPublication(legacyBank);
const pr=reconcileProportionsStudyPages({original,study,historical,legacyBank,exclusiveBank});
const {receipt}=prepareCellC09Pages();
const proof=readCellC09PagesE1();
const ce=reconcileCellC09PagesE1(proof,{receipt,study:cell,exam:exclusiveBank.filter(q=>q.subtopic==='Célula')});
import assert from 'node:assert/strict';
import {prepareCellStudyNativeAdjudication} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {attachCriterionEvidence,criterionImpact} from '../qa/certification/criterion-impact.mjs';
import {fingerprint} from '../qa/certification/incremental-index.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

// Native readers operate on the admitted version. Keep reviewed and live identities separate.
assert.equal(ce.status,'C09_CLOSED');
assert.equal(pr.semantic_pass,150);
assert.equal(op.active_study_semantic_pass,150);
const unique=rows=>{
 const map=new Map(rows.map(r=>[r.id,r]));
 assert.equal(map.size,rows.length);
 return map;
};
const groups=[
 [operations,unique([...old.records,...op.admissions])],
 [study,unique([...historical.records,...pr.admissions])],
 [exclusiveBank,unique(admissions)]
];
const evidence=[];
function check(row){
 assert.equal(row.oracle_status,'VERIFIED',row.id);
 for(const k of 'ABCDEFGH'){
   const c=row.criteria[k];
   assert([3,4].includes(c?.score),row.id+' '+k);
   if(c.status!==undefined)assert.equal(c.status,'ASSESSED_SUFFICIENT',row.id);
 }
 return Array.from('ABCDEFGH',k=>row.criteria[k].score).join('');
}
for(const [bank,rows] of groups)for(const q of bank){
 const row=rows.get(q.id);
 assert.equal(row?.content_hash,digest(q),q.id);
 assert.equal(row.semantic_status,'PASS_SEMANTIC',q.id);
 evidence.push({id:q.id,hash:digest(q),historical_scores:check(row)});
}
// Historical evidence only. The 147 surviving R183 rows predate the array
// representation for A, D, F and G. Never modify the receipt or its scores.
function reviewProportionsStudy(){
 const source='qa/certification/evidence/ADM-R183-proportions-AGH-observed.json';
 const bytes=readFileSync(source);
 const sourceHash=createHash('sha256').update(bytes).digest('hex');
 assert.equal(sourceHash,'ae967bcf5bd13408bebf4f4c7882218006a25ca64217347e744d2d5a580bcc29');
 const raw=JSON.parse(bytes);
 assert.equal(raw.AG.conclusion,'success');
 const observed=unique(raw.records);
 const live=groups.find(([bank])=>bank===study)[1];
 const successors=unique(pr.admissions);
 let recovered=0;
 for(const q of study){
  const row=live.get(q.id);
  const review=structuredClone(row);
  const before=observed.get(q.id);
  if(before){
   assert(!successors.has(q.id));
   assert.equal(before.content_hash,row.reviewed_content_hash,q.id);
   assert.deepEqual(decideNativeDossier(row).pending,[...'ADFG'],q.id);
   for(const key of 'ADFG'){
    const c=review.criteria[key];
    assert.deepEqual(c,before.criteria[key],q.id);
    if(key==='G')assert.equal(c.evidence.distribution.level,q.level,q.id);
    else assert(c.reason.includes(q.prompt),q.id);
    c.evidence=[{source_ref:source,source_sha256:sourceHash,id:q.id,criterion:key,
     reviewed_content_hash:before.content_hash,content_hash:row.content_hash,
     run:raw.AG.run,job:raw.AG.job,observation:c.evidence??c.reason}];
   }
   recovered++;
  }else assert.equal(successors.get(q.id)?.content_hash,digest(q),q.id);

  // Compute from visible quantities first. Never pass the key to the solver.
  const {value,wrong}=before?reconstruct(q.prompt):solveSuccessor(q.prompt);
  const visible=q.options.map(Number);
  assert.equal(visible.length,4,q.id);
  assert.equal(new Set(visible).size,4,q.id);
  assert.deepEqual(new Set(visible),new Set([value,...wrong.map(w=>w.value)]),q.id);
  const valid=i=>visible[i]===value;
  assert(valid(q.correct),q.id);
  for(const i of visible.keys())if(i!==q.correct)assert(!valid(i),q.id);

  const gate=decideNativeDossier(review);
  assert.equal(gate.decision,'SUBMIT_NATIVE_ADJUDICATION',q.id);
  assert.equal(gate.new_pass,0);
  for(const key of 'ADFG'){
   const copy=structuredClone(review);
   copy.criteria[key].evidence=[];
   assert.deepEqual(decideNativeDossier(copy).pending,[key],q.id);
  }
  const unverified=structuredClone(review);
  unverified.criteria.B.oracle_status='REVIEW';
  assert.deepEqual(decideNativeDossier(unverified).pending,['B'],q.id);
  assert.deepEqual(decideNativeDossier(review,{staleCriteria:['H']}).pending,['H'],q.id);
 }
 assert.deepEqual([recovered,study.length,successors.size],[147,150,3]);
 console.log('ADM92_STUDY_PROPORTIONS',{recovered,oracles:study.length,preview:'REVIEW',new_pass:0});
}

function solveSuccessor(prompt){
 const numbers=prompt.match(/\d+/g).map(Number);
 let value,errors;
 if(prompt.startsWith('Cada carpeta')){
  const [price,delivered,billed]=numbers;
  assert(delivered>billed);
  value=price*billed;
  errors=[price*delivered,price*(delivered-billed),price*(billed+1)];
 }else if(prompt.startsWith('Tres cuadernos')){
  const [cost,count,discount]=numbers;
  const total=cost*count/3;
  value=total*(100-discount)/100;
  errors=[total,total-value,total-discount];
 }else{
  assert(prompt.startsWith('Un paquete de'));
  const [size,cost,count,free,discount]=numbers;
  const unit=cost/size;
  value=unit*(count-free)*(100-discount)/100;
  errors=[unit*count*(100-discount)/100,unit*(count-free),unit*count-value];
 }
 return {value,wrong:errors.map(value=>({value}))};
}
reviewProportionsStudy();
const prior=unique(prepareCellStudyNativeAdjudication().records);
const decisions=unique(receipt.decisions);
const published=unique(proof.rows);
for(const q of cell){
 const row=published.get(q.id);
 assert.equal(row.content_hash,digest(q),q.id);
 const decision=decisions.get(q.id)??prior.get(q.id);
 assert.equal(decision.reviewed_content_hash,row.reviewed_content_hash,q.id);
 assert.equal(decision.oracle_status,'VERIFIED');
 const scores=decision.criteria_scores??check(decision);
 assert.match(scores,/^[34]{8}$/);
 evidence.push({id:q.id,hash:digest(q),historical_scores:scores});
}
const bank=[...operations,...study,...exclusiveBank,...cell];
assert.equal(unique(evidence).size,516);
const index=bank.map(({id,area,topic,subtopic,level},i)=>({id,area,topic,subtopic,level,
 content_hash:digest(bank[i]),check_hash:fingerprint(bank[i])}));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const candidate=execFileSync('git',['apply','--numstat','qa/certification/adm92-preview.patch'],{encoding:'utf8'});
assert.deepEqual(candidate.trim().split('\n').map(line=>line.split('\t')[2]),['src/main.js']);
const main=readFileSync('src/main.js');
const patch=readFileSync('qa/certification/adm92-preview.patch');
const dependencies=Object.fromEntries(['src/format.mjs','src/notation.mjs','src/vendor/temml.mjs'].map(p=>[p,sha(readFileSync(p))]));
// Only plan the presentation delta. Never use this policy to grant an admission.
const policy=ui=>({dependencies:digest(evidence),
 criterion_dependencies:Object.fromEntries(Array.from('ABCDEFGH',k=>[k,k==='H'?['ui']:['content']])),
 dependency_hashes:{content:digest(index),ui}});
const base=policy(sha(main)),preview=policy(digest({base:sha(main),patch:sha(patch),dependencies}));
const plan=criterionImpact(attachCriterionEvidence(index,bank,preview),attachCriterionEvidence(index,bank,base),preview);
assert.equal(plan.records.length,516);
for(const r of plan.records){
 assert.equal(r.content_changed,false);
 assert.deepEqual(r.stale_criteria,['H']);
}
const observed=JSON.parse(readFileSync(0,'utf8'));
assert(digest(observed)===digest(evidence.map(r=>r.id).sort()),'Native/browser inventory mismatch');
console.log('ADM92_NATIVE_PAA',{historical:evidence.length,H:plan.stale_ids.length,new_pass:0});
// Teacher variants were already pinned by reconcile(). Recheck their visible
// content, separately from the live evidence above. No key or per-ID report leaves CI.
import {reconstructOperationsContextualForm} from '../qa/certification/operations-uni-procedure-links.mjs';
function inspectOperationsForm(q) {
 let oracle;
 if(q.id==='adm-sim-exam-operaciones-avanzado-05'){
  // This successor changes the number of groups. The historical solver
  // requires equal counts. Work backwards from the target with the new facts.
  // The caller verifies the exact reviewed stimulus fingerprint first.
  const quantities=q.prompt.match(/\d+/g);
  assert.equal(quantities?.length,5);
  const [a,b,c,d,e]=quantities.map(Number);
  assert(a!==d&&b>c&&c>0&&d*e>a*b);
  const gap=d*e-a*b+a*c;
  assert.equal(gap+a*(b-c),d*e);
  oracle={answer:String(gap),printed_page:53,example:23,wrong:[
   [String(d*e-a*b),'total inicial'],[String(d*e),'total deseado'],
   [String(d*(e-b+c)),'cantidad de bandejas']
  ]};
 }else oracle=reconstructOperationsContextualForm(q.prompt);
 assert.equal(q.options.length,4);
 assert.equal(new Set(q.options).size,4);
 assert.equal(q.options.indexOf(oracle.answer),q.correct,'Visible decision changed');
 assert.deepEqual(q.options.filter((_,i)=>i!==q.correct).sort(),oracle.wrong.map(([s])=>s).sort());
 for(const [option,reason] of oracle.wrong)
  assert(q.optionExplanations[q.options.indexOf(option)]?.includes(reason),'Missing causal feedback');
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 // Official printed anchors are analogues, not semantic admissions.
 assert(['53/23','55/33','56/38'].includes(oracle.printed_page+'/'+oracle.example));
 return {form:[oracle.printed_page,oracle.example],fractionalCount:q.options.some(s=>s.includes('/'))};
}
function inspectTeacherVersions(rows,items){
 const byID=new Map(items.map(q=>[q.id,q]));
 const variants=rows.filter(q=>q.adm92_review_variant===true);
 assert.equal(new Set(variants.map(q=>q.id)).size,36);
 const visible=q=>[q.prompt,q.options,q.correct,q.explanation,q.optionExplanations??{}];
 const delta=variants.map(t=>[t.id,digest(visible(t))]).sort(([a],[b])=>a<b?-1:1);
 assert.equal(digest(delta),'b8e03ef460061d9dbe7a3ed6702bcc6dc6ad734ef79efb5a8b9ce2bc4dbaccf1');
 let operations=0,cell=0,reviewCounts=0;
 for(const t of variants){
  const source=byID.get(t.id);
  assert.deepEqual([t.subtopic,t.role,t.level],[source.subtopic,source.bankRole??'estudio',source.level]);
  assert.notEqual(digest(visible(source)),digest(visible(t)));
  assert.equal(new Set(t.options).size,4);
  assert(t.options.length===4&&t.options.every((_,i)=>t.optionExplanations[i]?.trim()));
  if(t.subtopic==='Célula'){cell++;continue}
  assert.equal(t.subtopic,'Operaciones');
  const check=inspectOperationsForm(t);
  if(check.fractionalCount)reviewCounts++;
  operations++;
  assert.throws(()=>inspectOperationsForm({...t,correct:(t.correct+1)%4}),/Visible decision changed/);
  assert.throws(()=>inspectOperationsForm({...t,optionExplanations:{}}),/Missing causal feedback/);
 }
 assert.deepEqual([operations,cell,reviewCounts],[19,17,3]);
 console.log('ADM92_VARIANT_REVIEW',{visibleOracles:operations,cellVersions:cell,reviewCounts,new_pass:0});
}
inspectTeacherVersions(JSON.parse(readFileSync('dist/revision-docente-publica.json')).rows,bank);
