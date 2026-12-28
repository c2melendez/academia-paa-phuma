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
import {CONTRACT,EXCLUSIVE_ADMISSIONS as admissions,EXCLUSIVE_BANK as exclusiveBank} from '../dist/data/contractualPublished.js';
import {OPERATIONS_STUDY_PUBLISHED as operations} from '../dist/data/operationsStudyPublished.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const op=prepareStudyC09Publication();
const old=reconcileR128Publication(readActivation(),legacyBank);
const historical=reconcileProportionsPublication(legacyBank);
const pr=reconcileProportionsStudyPages({original,study,historical,legacyBank,exclusiveBank},{allowRevalidationPending:true});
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
if(pr.authority==='REVALIDATION_PENDING'){
 assert.equal(pr.historical_semantic_pass,150);
 assert.equal(pr.semantic_pass,147);
 assert.equal(pr.revalidation_pending,3);
 assert.equal(pr.pending_records.length,3);
 assert.equal(pr.new_pass,0);
}else assert.equal(pr.semantic_pass,150);
assert.equal(op.active_study_semantic_pass,150);
const unique=rows=>{
 const map=new Map(rows.map(r=>[r.id,r]));
 assert.equal(map.size,rows.length);
 return map;
};
const activeStudy=study.filter(q=>pr.records.some(r=>r.id===q.id));
const pendingStudy=unique(pr.pending_records??[]);
const activeStudyIds=new Set(activeStudy.map(q=>q.id));
// The reconciliation result is intentionally a summary index. Restore the
// full native dossiers from their authoritative sources before checking A-H:
// retained IDs from the historical publication, successors from native
// admissions. Never treat a summary row as a dossier or copy a PASS.
const studyDossiers=unique([
 ...historical.records.filter(r=>activeStudyIds.has(r.id)),
 ...(pr.admissions??[]).filter(r=>activeStudyIds.has(r.id))
]);
assert.equal(studyDossiers.size,activeStudy.length,'Study dossier inventory mismatch');
const groups=[
 [operations,unique([...old.records,...op.admissions])],
 [activeStudy,studyDossiers],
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
const reviewedStudy=new Map();
function reviewProportionsStudy(){
 const source='qa/certification/evidence/ADM-R183-proportions-AGH-observed.json';
 const bytes=readFileSync(source);
 const sourceHash=createHash('sha256').update(bytes).digest('hex');
 assert.equal(sourceHash,'ae967bcf5bd13408bebf4f4c7882218006a25ca64217347e744d2d5a580bcc29');
 const raw=JSON.parse(bytes);
 assert.equal(raw.AG.conclusion,'success');
 const observed=unique(raw.records);
 const live=groups.find(([bank])=>bank===activeStudy)[1];
 const successors=unique(pr.admissions);
 const pending=pendingStudy;
 let recovered=0;
 for(const q of study){
  const row=live.get(q.id);
  const pendingRecord=pending.get(q.id);
  const review=structuredClone(row??pendingRecord);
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
  }else if(pr.authority==='REVALIDATION_PENDING'){
   assert.equal(pendingRecord?.content_hash,digest(q),q.id);
   assert.equal(pendingRecord?.semantic_status,'REVIEW',q.id);
   assert.deepEqual(pendingRecord?.revalidation_pending,['H'],q.id);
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

  reviewedStudy.set(q.id,review.criteria);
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
 assert.deepEqual([recovered,study.length,successors.size,pending.size],pr.authority==='REVALIDATION_PENDING'?[147,150,0,3]:[147,150,3,0]);
 console.log('ADM92_STUDY_PROPORTIONS',{recovered,oracles:study.length,preview:'REVIEW',revalidation_pending:pending.size,new_pass:0});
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
assert.equal(unique(evidence).size,pr.authority==='REVALIDATION_PENDING'?513:516);
const index=bank.map(({id,area,topic,subtopic,level},i)=>({id,area,topic,subtopic,level,
 content_hash:digest(bank[i]),check_hash:fingerprint(bank[i])}));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const candidate=execFileSync('git',['apply','--numstat','qa/certification/adm92-preview.patch'],{encoding:'utf8'});
assert.deepEqual(candidate.trim().split('\n').map(line=>line.split('\t')[2]),['src/main.js','src/style.css']);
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
const browser=JSON.parse(readFileSync(0,'utf8'));
const observed=Object.keys(browser.views).sort();
assert(digest(observed)===digest(bank.map(q=>q.id).sort()),'Native/browser inventory mismatch');
console.log('ADM92_NATIVE_PAA',{historical:evidence.length,inventory:bank.length,H:plan.stale_ids.length,revalidation_pending:pendingStudy.size,new_pass:0});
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

import {nextStudy} from '../dist/data/questionBank.js';
import {stimulusKey,canonicalPrompt} from '../src/certification/identity.js';

// Separate versions of one ID. Never append the teacher rows to the student bank.
function checkDistribution(items,rows){
 const live=new Map(items.map(q=>[q.id,q]));
 const variants=rows.filter(t=>t.adm92_review_variant);
 const byId=new Map(variants.map(t=>[t.id,t]));
 assert.equal(byId.size,36);
 const owner=new Map();
 for(const q of [...rows,...items]){
  const key=stimulusKey(q);
  if(!owner.has(key))owner.set(key,new Set());
  owner.get(key).add(q.id);
 }
 const families=new Map(),seen=new Set(),changed=[];
 for(const t of variants){
  const q=live.get(t.id);
  assert.deepEqual([t.objective,t.role,t.level],[q.objective,q.bankRole??'estudio',q.level]);
  assert.deepEqual([...owner.get(stimulusKey(t))],[t.id],t.id);
  const template=canonicalPrompt(t.prompt).replace(/\d+(?:[.,]\d+)?/gu,'#');
  if(!families.has(template))families.set(template,[]);
  families.get(template).push(t);
  if(canonicalPrompt(q.prompt)!==canonicalPrompt(t.prompt))changed.push(t.id);
 }
 let pairs=0;
 for(const group of families.values()){
  for(const [i,a] of group.entries())for(const b of group.slice(i+1)){
   assert.equal(a.subtopic,'Operaciones');
   assert.equal(a.role,'estudio');
   assert.equal(a.level,b.level);
   assert.notDeepEqual(a.prompt.match(/\d+/g),b.prompt.match(/\d+/g));
   pairs++;
  }
 }
 assert.equal(pairs,30);
 assert.equal(changed.length,33);
 for(const q of items.filter(q=>q.subtopic==='Proporciones')){
  assert.deepEqual([...owner.get(stimulusKey(q))],[q.id],q.id);
 }
 const traces=[];
 for(const topic of ['Proporciones','Operaciones','Célula']){
  for(const level of ['basico','intermedio','avanzado']){
   const pool=items.filter(q=>q.subtopic===topic && q.level===level && q.bankRole!=='simulacro');
   const pending=new Map(pool.map(q=>[q.id,q]));
   assert.equal(pending.size,50);
   const history=[],counts=new Map();
   while(pending.size){
    const {question:q,recycled}=nextStudy({...pool[0],history});
    assert(q&&!recycled&&pending.has(q.id));
    assert.equal(digest(q),digest(pending.get(q.id)));
    const n=counts.get(q.familyId)??0;
    if(topic!=='Célula')assert.equal(n,Math.min(...Array.from(pending.values(),x=>counts.get(x.familyId)??0)));
    counts.set(q.familyId,n+1);
    pending.delete(q.id);
    history.push(q.id);
    seen.add(q.id);
   }
   const end=nextStudy({...pool[0],history});
   assert(end.exhausted&&!end.question&&!end.recycled);
   traces.push([topic,level,[...counts].sort()]);
  }
 }
 assert.equal(seen.size,450);
 for(const q of items)assert.equal(seen.has(q.id),q.bankRole!=='simulacro');
 assert.equal(variants.filter(t=>seen.has(t.id)).length,28);
 assert.equal(digest(traces),'a419670910aa8cdaaa2ba268e107fea68bc582ca6e31275ad07702675c3112d1');
 console.log('ADM92_G_LOCAL',{study:seen.size,exclusive:items.length-seen.size,
  changed:changed.length,pairs,distribution:digest(traces),new_pass:0});
}
checkDistribution(bank,JSON.parse(readFileSync('dist/revision-docente-publica.json')).rows);

// Reconstruct a content-only review from the pinned R3 decision and the
// published projection. This is not the private original dossier or a new PASS.
import {receipt as r3,project,reconcilePublishedExam} from '../qa/certification/proportions-release.mjs';
const quotaFile='qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json';
const examRows=exclusiveBank.filter(q=>q.subtopic==='Proporciones');
const projected=project(JSON.parse(readFileSync(quotaFile)),
 [...study,...operations,...cell,...exclusiveBank.filter(q=>q.subtopic!=='Proporciones')],study);
const publishedExam=unique(reconcilePublishedExam(examRows).admissions);
const reconstructed=unique(projected),recordsR3=unique(r3.records);
const c09=JSON.parse(readFileSync('qa/certification/adm92-c09.json')).topics;
assert.equal(r3.screen.external_signals.length+r3.screen.internal_signals.length,0);
assert.equal(r3.screen.internal_pairs,276);
function examCriteria(q){
 const r=recordsR3.get(q.id),publication=publishedExam.get(q.id);
 assert.equal(digest(q),r.proposed_live_content_hash);
 assert.equal(digest(reconstructed.get(q.id)),digest(q));
 assert.equal(publication.publication.adjudication_dossier_sha256,r.dossier_sha256);
 assert.deepEqual([r.level,r.objective,r.family],[q.level,q.objective,q.familyId]);
 const map=c09.Proporciones.objectives[q.objective];
 assert(map.lessons.includes(r.lesson)&&map.transfer_positions.some(i=>'PR-T'+i===r.transfer));
 const anchors=r.form.anchors??[r.form];
 assert(anchors.every(a=>Number.isInteger(a.page)&&Number.isInteger(a.item)));
 const causes=q.options.map((_,i)=>q.optionExplanations[i]);
 assert.equal(new Set(causes).size,4);
 assert(causes.every(v=>v.trim())&&causes[q.correct]===q.explanation);
 assert.equal(new Set(q.options.map(Number)).size,4);
 assert(q.options.every(x=>Number.isFinite(Number(x))));
 assert.equal(q.anchorPrintedPage,6);
 const reasons={
  A:[q.objective,r.lesson,r.transfer,r.rationale].join(' / '),
  B:reconstructed.get(q.id).explanation,
  C:causes.filter((_,i)=>i!==q.correct).join(' / '),
  D:q.prompt+' '+r.rationale,
  E:causes.join(' / '),
  F:[q.level,r.form.scope,r.rationale].join(' / '),
  G:[q.familyId,q.level,r.lesson,r.transfer,r.rationale].join(' / ')
 };
 return Object.fromEntries([... 'ABCDEFG'].map(k=>{
   const score=r.scores[k];
   assert.equal(score,publication.criteria[k].score);
   assert([3,4].includes(score)&&reasons[k].trim());
   const support={source_ref:'ADM-MATEMATICAS-01-PROPORCIONES-simulacro-R3.json',
    id:q.id,criterion:k,content_hash:digest(q),prior_dossier:r.dossier_sha256,
    form:anchors,screen:r3.screen.input_sha256,reviewed_content_hash:r.reviewed_content_hash};
   return [k,{status:'ASSESSED_SUFFICIENT',score,reason:reasons[k],evidence:[support],
     ...(k==='B'?{oracle_status:r.oracle_status}:{})}];
 }));
}

// PHUMA 2026, páginas impresas. Comparación cualitativa de la demanda
// y del modo de respuesta. No se equipara dificultad ni acceso físico.
const formPages={21:53,23:53,26:54,33:55,36:56,38:56};
const studyForms=[
 [/^En un taller/,[23,26],'precio por unidad y cantidad'],
 [/^En un mapa/,[26],'distancia a partir de una escala directa'],
 [/^La razón/,[26],'conservación de una razón entre dos cantidades'],
 [/^Una llenadora/,[26,33],'tasa unitaria por división'],
 [/^Un lote/,[26],'peso modificado en el mismo factor que la cantidad'],
 [/^Con ritmo/,[33,26],'tiempo inverso a la capacidad conjunta'],
 [/^Un horno/,[26],'producción en un intervalo distinto'],
 [/^La oferta/,[21,26],'diferencia entre dos precios normalizados'],
 [/^Un fondo/,[26],'cuota de un total repartido por razón'],
 [/^Un plano/,[26],'escala con conversión de unidades'],
 [/^Una bomba/,[33,26],'tiempo para producir el saldo tras una etapa'],
 [/^Una cuadrilla/,[33,26],'duración restante con cambio de capacidad'],
 [/^En \d+ horas?,? \d+ máquinas/,[26,33],'producción por máquina y tiempo'],
 [/^Un depósito/,[26],'restablecimiento de la razón tras cambiar una parte'],
 [/^Se juntan/,[26,23],'acumulación de aportes en dos mezclas'],
 [/^Cada carpeta/,[23],'importe sobre las unidades facturadas'],
 [/^Tres cuadernos/,[26,36],'precio proporcional con rebaja'],
 [/^Un paquete de/,[23,26,36],'precio unitario, cortesía y descuento']
];
const formEvidence=[];
function inspectForm(q,criteria,view){
 assert.equal(q.subtopic,'Proporciones');
 assert.equal(q.prompt.match(/¿/g)?.length,1);
 assert.equal(q.options.length,4);
 assert(q.options.every(v=>String(v).trim()&&Number.isFinite(Number(v))));
 assert.equal(new Set(q.options.map(Number)).size,4);
 assert.equal(criteria.B.oracle_status,'VERIFIED');
 assert.match(view,/^[a-f0-9]{64}$/);
 let items,demand;
 if(q.bankRole==='simulacro'){
  const r=recordsR3.get(q.id);
  const anchors=r.form.anchors??[r.form];
  for(const a of anchors)assert.equal(formPages[a.item],a.page);
  items=anchors.map(a=>a.item);
  demand=r.rationale;
 }else{
  const matches=studyForms.filter(([pattern])=>pattern.test(q.prompt));
  assert.equal(matches.length,1,q.id);
  [,items,demand]=matches[0];
 }
 assert(demand?.trim());
 return {source_ref:'https://admisiones.unah.edu.hn/assets/Uploads/GUIA-PRE-U-UNAH-2026.pdf',
  anchors:items.map(item=>({item,page:formPages[item]})),demand,
  id:q.id,content_hash:digest(q),view,level:q.level,role:q.bankRole??'estudio',
  scope:'Respuesta numérica contextual entre cuatro alternativas. Las anclas combinadas describen operaciones parciales.',
  status:'FORM_ONLY'};
}

// Bind the physical follow-up to the actual projection, including the
// stylesheet and built application. Do not manufacture a hardware receipt.
assert.match(browser.browserVersion,/^\d+\./);
const environment={engine:'Chromium',version:browser.browserVersion,viewport:[390,844],
 magnification:{viewport:[780,844],cssZoom:2,states:'prompt, alternatives, feedback'},
 probe:sha(readFileSync('scripts/probe-adm92.js')),driver:sha(readFileSync('scripts/audit_adm92.py')),
 mandate_sha256:'93cfcfcad3b25272cfab6ce40ae16ba047871fc2b589f821ef3c3552a632e3a1'};
const physicalQueue=new Map();
assert.equal(browser.candidateStyle,'b445c3aab7d1f3dfe4f81c055fc63da2951a32f898b9467087416b007a273bfb');
const surfaceVersion=digest([preview.dependency_hashes.ui,browser.candidateStyle,...['dist/src/main.js','dist/src/style.css','dist/index.html'].map(p=>sha(readFileSync(p)))]);
function pendingAccess(role,id,hash,view){
 const component=role==='estudio'?'studySession':'examInProgress+examReviewScreen';
 assert(['estudio','simulacro'].includes(role));
 const key=digest([component,surfaceVersion]);
 if(!physicalQueue.has(key))physicalQueue.set(key,{component,version:surfaceVersion,bindings:new Set()});
 const bindings=physicalQueue.get(key).bindings;
 const binding=digest([id,hash,view,key]);
 assert(!bindings.has(binding));
 bindings.add(binding);
 return {component,key,binding,environment,navigation:'PENDING',touch:'PENDING',screen_reader:'PENDING'};
}
const sizes={views:516,variants:36,study:5,exam:6,reasoning:6,tray:1,section:1,aligned:22};
function validateTechnical(t){
 assert.deepEqual(t.defects,[]);
 assert.deepEqual(t.inputs,['Enter','Space','tap','Tab','Shift+Tab']);
 assert.equal(t.zoom,2);
 assert.deepEqual(t.sources,Object.fromEntries(['scripts/probe-adm92.js','scripts/audit_adm92.py',
   'qa/certification/adm92-preview.patch','dist/src/main.js','dist/src/style.css','dist/index.html']
   .map(path=>[path,sha(readFileSync(path))])));
 assert.deepEqual(Object.keys(t.coverage).sort(),Object.keys(sizes).sort());
 for(const [name,n] of Object.entries(sizes)){
   const group=t.coverage[name];
   assert.equal(group.paths,4*n);
   assert.equal(Object.keys(group.views).length,n);
   assert.deepEqual(group.views,browser[name]);
 }
}
const technical=browser.technical;
validateTechnical(technical);
assert.throws(()=>validateTechnical({...technical,defects:['focus']}));
assert.throws(()=>validateTechnical({...technical,sources:{}}));
assert.throws(()=>validateTechnical({...technical,coverage:{...technical.coverage,views:{paths:0}}}));
const receiptHash=digest(technical);
import {technicalReceipt,proportionsIndex,reviewedSurface} from './adm92-pages.mjs';
assert.equal(receiptHash,technicalReceipt,'Review changed browser evidence before release');
reviewedSurface(readFileSync('dist/src/main.js','utf8'));
const retained=[];
// R5 task hashes and the OP-03 LearningBridge rule/example from the exact
// Play checkout below, as projected by adm-uni-successors-bilateral.mjs.
const opBytes=readFileSync('qa/certification/adm92-op-support.json');
assert.equal(sha(opBytes),'c59720c72e9c82c145f33eb15175506a8d31fad3bb900e3620eef4de3313d04b');
import {reviewOperationsStudyV111Parity,reviewOperationsV111Parity} from '../qa/certification/operations-uni-procedure-links.mjs';
const support=JSON.parse(opBytes),play_checkout='9edbb4d3add1921b70774e7c05deae72de5a45e2';
const forms=unique([...reviewOperationsStudyV111Parity({bank:operations,support,play_checkout}).records,
 ...reviewOperationsV111Parity({bank:exclusiveBank.filter(q=>q.subtopic==='Operaciones'),support,play_checkout}).records]);
assert.equal(forms.size,174);
assert.equal([...forms.values()].filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,19);
const guideHash='cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0';
// Printed pages of the UNAH guide. The family describes the task; individual
// B, D and F establish the actual decision, clarity and level for this ID.
const cellTasks=[
 [72,86,'Identificar una función, estructura o proceso a partir de un indicio.',
 'frontera-celular evidencia-nuclear rasgo-diagnostico ruta-proteina limites-soporte energia-informacion modelo-vegetal lectura-esquema escala-organizacion intercambio-frontera asociar-proceso'],
 [73,96,'Ordenar o localizar etapas de un proceso por la secuencia observada.',
 'secuencia-secretora localizar-fallo-secrecion doble-intervencion'],
 [73,92,'Distinguir un dato ausente, un control o una medición discriminante.',
 'seleccionar-prueba control-aporte-oxidativo distinguir-hipotesis diagnostico-por-restricciones comparar-flujo-carga contrastar-soporte control-marcador seleccionar-indicio'],
 [72,88,'Relacionar dos cantidades y obtener el valor solicitado por cálculo encadenado.',
 'balance-reconstruccion balance-energia'],
 [74,99,'Integrar rasgos del caso para escoger una combinación compatible.',
 'comparacion-modelos comparar-evidencias modelos-matriz excepciones-modelo interpretar-representacion inferencia-modelos compartido-diagnostico tabla-rasgos modelo-predictivo rasgo-no-universal tejido-no-verde'],
 [73,93,'Escoger la consecuencia o explicación compatible con el mecanismo descrito.',
 'teoria-alcance crecimiento-proliferacion funcion-tejido evaluar-postulado virus-control frontera-agua energia-diferencial fracciones-energeticas causa-directa control-virus disociar-energia separar-funciones-limite controlar-generalizacion predecir-disociaciones disociacion-turgencia causalidad-control hospedero-contraste evidencia-linaje']
];
function formForBase(q,criteria,view){
 assert.equal(criteria.B.oracle_status,'VERIFIED');
 assert.equal(new Set(q.options).size,4);
 assert(q.options.every(v=>String(v).trim()));
 if(q.subtopic==='Proporciones')return inspectForm(q,criteria,view);
 if(q.subtopic==='Operaciones'){
   const r=forms.get(q.id);
   assert.equal(r.content_hash,digest(q));
   assert.equal(r.pf.source.sha256,guideHash);
   assert(r.pf.comparison.trim()&&r.pc.procedure.trim());
   return {...r.pf,demand:r.pc.procedure,play_checkout};
 }
 assert.equal(q.subtopic,'Célula');
 const family=q.familyId.replace(/^cell-(study|exam)-/,'');
 const matches=cellTasks.filter(t=>t[3].split(' ').includes(family));
 assert.equal(matches.length,1,q.id);
 const [[printed_page,example,demand]]=matches;
 return {printed_page,example,demand,family,scope:'Analogía de selección única y demanda, sin equivalencia empírica.'};
}
function assessInteraction(h,context,form){
 const e=h.evidence[0];
 assert.equal(technical.coverage[e.series??'views'].views[e.id],e.view);
 e.technical={receiptHash,surfaceVersion,paths:4,physical:'COMPLEMENTARY_NOT_OBSERVED'};
 // The browser cannot supply the individual curricular context.
 if(context?.status!=='ASSESSED_SUFFICIENT'||!context.reason?.trim()||!context.evidence?.length)return;
 assert(form.demand?.trim());
 e.form={...form,guideHash};
 if(form.status==='FORM_DEPTH_REVIEW'){
   h.reason=form.comparison;
   return;
 }
 h.status='ASSESSED_SUFFICIENT';
 h.score=3;
 h.reason='Selección entre cuatro opciones, lectura accesible, foco, teclado, toque emulado, ampliación y recuperación en Chromium. '+context.reason;
 e.context=digest(context);
}
function inspectCandidate(q,source,view){
 assert.match(view,/^[a-f0-9]{64}$/);
 const criteria=structuredClone(source??{});
 // A prior H is never evidence for the presentation under test.
 criteria.H={status:'PARTIAL',evidence:[{id:q.id,content_hash:digest(q),view,
   dependencies:preview.dependency_hashes.ui,revision:'e6a8b504050cfc3818e4a6a7b150a5ebf0d73f8d',
   role:q.bankRole??'estudio',interaction:'SINGLE_CHOICE',production:'NO_APLICA',
   physical:pendingAccess(q.bankRole??'estudio',q.id,digest(q),view)}]};
 const form=source?formForBase(q,criteria,view):null;
 if(q.subtopic==='Proporciones'){
  assert.equal(form.id,q.id);
  assert.equal(form.content_hash,digest(q));
  assert.equal(form.view,view);
  assert(form.anchors.length>0&&form.anchors.every(a=>Number.isInteger(a.page)&&a.page===formPages[a.item]));
  criteria.H.evidence.push(form);
  formEvidence.push(form);
  assert.throws(()=>inspectForm({...q,options:q.options.slice(1)},criteria,view));
  assert.throws(()=>inspectForm(q,{...criteria,B:{oracle_status:'REVIEW'}},view));
 }
 assert.equal(q.options.length,4);
 assert(['estudio','simulacro'].includes(q.bankRole??'estudio'));
 assessInteraction(criteria.H,criteria.D,form);
 const row={id:q.id,criteria,semantic_status:'REVIEW'};
 const result=decideNativeDossier(row);
 assert.equal(result.new_pass,0);
 assert.equal(result.semantic_status,'REVIEW');
 if(q.subtopic==='Proporciones'){
   const admission=evidence.find(e=>e.id===q.id);
   if(!admission){
     const pending=pendingStudy.get(q.id);
     assert.equal(pr.authority,'REVALIDATION_PENDING');
     assert.equal(pr.pending_records.length,3);
     assert.equal(pr.new_pass,0);
     assert.ok(pending, `Missing admission outside the three pending Proporciones IDs: ${q.id}`);
     assert.equal(pending.content_hash,digest(q));
     assert.equal(pending.semantic_status,'REVIEW');
     assert.equal(pending.teacher_status,'PENDING');
     assert.equal(pending.empirical_status,'NOT_RUN');
     assert.deepEqual(pending.revalidation_pending,['H']);
   }else{
     assert.equal(admission.hash,digest(q));
     retained.push(q);
   }
   assert.equal(result.decision,'SUBMIT_NATIVE_ADJUDICATION');
   assert.equal(criteria.B.oracle_status,'VERIFIED');
   assert.equal(criteria.H.evidence[0].technical.receiptHash,technicalReceipt);
   assert([...('ABCDEFGH')].every(k=>[3,4].includes(criteria[k].score)));
 }
 assert.equal(result.decision,result.pending.length?'COMPLETE_CRITERIA':'SUBMIT_NATIVE_ADJUDICATION');
 assert(decideNativeDossier(row,{staleCriteria:['H']}).pending.includes('H'));
 for(const k of 'ABCDEFG')if(!result.pending.includes(k)){
   const stripped={...criteria,[k]:{...criteria[k],evidence:[]}};
   assert(decideNativeDossier({...row,criteria:stripped}).pending.includes(k));
 }
 return result.pending.join('');
}
import {adjudicateCellC09} from '../qa/certification/cell-c09-adjudication.mjs';
const recoveredCell=new Map();
if(process.env.ADM92_CELL_REPORT){
 let dossiers;
 const replay=adjudicateCellC09(readFileSync(process.env.ADM92_CELL_REPORT),rows=>{dossiers=unique(rows)});
 assert.equal(digest(replay),digest(receipt));
 const cohort=prepareCellC09Pages();
 const originalCell=unique([...cohort.study,...cohort.exam]);
 const live=unique(bank);
 for(const [id,d] of dossiers){
  const decision=decisions.get(id);
  assert.equal(d.content_hash,decision.reviewed_content_hash);
  assert.equal(digest(d.criteria),decision.dossier_sha256);
  const {candidateOnly,reviewStatus,semantic_status,...projection}=originalCell.get(id);
  assert.equal(digest(projection),digest(live.get(id)));
  assert.equal(published.get(id).reviewed_content_hash,d.content_hash);
  assert.equal(published.get(id).content_hash,digest(projection));
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');
  recoveredCell.set(id,d.criteria);
 }
 assert.equal(recoveredCell.size,152);
}
console.log('ADM92_CELL_REPLAY',recoveredCell.size,'new_pass=0');
const bySource=new Map(groups.flatMap(([,m])=>[...m]));
for(const topic of ['Proporciones','Operaciones','Célula']){
 for(const role of ['estudio','simulacro']){
   const counts={};
   for(const q of bank.filter(x=>x.subtopic===topic&&(x.bankRole??'estudio')===role)){
     let source=bySource.get(q.id)?.criteria;
     if(topic==='Proporciones')source=role==='estudio'?reviewedStudy.get(q.id):examCriteria(q);
     if(topic==='Célula'&&role==='estudio')source=decisions.has(q.id)?undefined:prior.get(q.id)?.criteria;
     if(recoveredCell.has(q.id))source=recoveredCell.get(q.id);
     const key=inspectCandidate(q,source,browser.views[q.id]);
     if(topic!=='Célula'||recoveredCell.size)assert.equal(key,forms.get(q.id)?.pf.status==='FORM_DEPTH_REVIEW'?'H':'');
     const state=key||'SUBMIT_NATIVE_ADJUDICATION';
     counts[state]=(counts[state]??0)+1;
   }
   console.log('ADM92_CONTENT_PENDING',topic,role,JSON.stringify(counts),'new_pass=0');
 }
}
// Alternate wordings are distinct dossiers even if the local ID is unchanged.
for(const [name,n] of [['variants',36],['study',5],['exam',6]]){
 const series=Object.entries(browser[name]);
 assert.equal(series.length,n);
 for(const [id,view] of series){
   assert.match(view,/^[a-f0-9]{64}$/);
   assert(browser.views[id]&&browser.views[id]!==view);
   if(name!=='variants')assert.notEqual(browser.variants[id],view);
 }
}

assert.equal(unique(formEvidence).size,174);
assert.equal(retained.filter(q=>q.subtopic==='Proporciones'&&(q.bankRole??'estudio')==='estudio').length+pendingStudy.size,150);
console.log('ADM92_RETAIN_NATIVE Proporciones',retained.length,proportionsIndex([...study,...exclusiveBank.filter(q=>q.subtopic==='Proporciones')]),'new_pass=0');
assert.equal(formEvidence.filter(x=>x.role==='simulacro').length,24);
console.log('ADM92_H_CHOICE_ONLY',bank.length,'production=NO_APLICA physical=PENDING new_pass=0');
console.log('ADM92_PR_FORM',formEvidence.length,digest(formEvidence),'H=TECHNICAL new_pass=0');

// Private versions never replace rows in the active selector. Each science
// observation is scoped to the exact stimulus and unordered set of choices.
// No generated key, ID or answer position enters the visible reasoning step.
const reviewedScience=new Map([
 ["b8164eb13003cc0dbcd777b580324b3fc981ebb81a204df63b3f9c174970811f",["^Transporte desde el retículo","El control ya alcanzó el Golgi y la proteína experimental sigue dentro del retículo. Se investiga el tránsito entre ambos.",92]],
 ["933714affd05d23bd1fadaaee51a36943e7e1d638644a31c2c789c3c4216a9af",["^Y es vegetal y aumenta","La celulosa identifica a la vegetal. La membrana sola no proporciona el soporte que limita la expansión.",93]],
 ["135ce436f6ed78b694d659368e189958fa0b6ad11c0b9506326471be6b47487e",["^P es hoja y ambas","La fijación dependiente de luz identifica a P y el consumo en oscuridad muestra respiración en ambas muestras.",93]],
 ["f9a51183d1b1cdd0702a8b4195ae21c6e37d79f82ed8b0064993cceea2d82e7c",["^El efecto sobre el transporte","La serie 80, 20, 80 distingue reversibilidad y el valor estable de Y descarta una pérdida general del transporte.",93]],
 ["0e0a2e12a8c07add5e84061a44e594e5e67169501ff63a3243960542172e779b",["^Entrada de agua","El aumento de presión con pared estable se explica por la recuperación de agua y de la turgencia.",93]],
 ["ffaa62ad300e58e40f8e712312e484b006e59a0cfedc9384f4ebb8db4da480ea",["^I está sustentada","Las tres muestras presentan células. Una sola observación por organismo no reconstruye el origen de las células nuevas.",92]],
 ["a589aee4bcfb6e7dc8c3775ad052a50e2166f6186da517c55cf30078f02fbad3",["^Organismo constituido","La unidad observada realiza por sí misma las funciones de un organismo.",86]],
 ["e83f6d83b24a84d43cbc406da20c46f36eb3e169484e09e74174f43c73e35249",["^Cloroplasto","La captación de luz en una hoja identifica el orgánulo fotosintético.",86]],
 ["ed01048480b76805b82bfb73ababe3a9f997c3b607ec6ae8271ec410fcf0b1b7",["^Mitocondria","El aporte respiratorio de ATP en la célula aerobia identifica el orgánulo.",86]],
 ["e69f58463e261b7eb400e2cb7a1c9c020b0bfcfadfc1a37665279ff8645e95e0",["^Entrada al compartimento","La carga ya formada permanece fuera del primer compartimento de la vía.",93]],
 ["d6b7a460cbb49efcdb13615d5b3328a8c3840cb8d5c083f8f4af2cb9d400db3a",["^Clasificación posterior","Falta separar el error de clasificación del de entrega mediante un control de destino.",92,"REVIEW"]],
 ["149ac225e66aff231686fac8e0f4bf7eadb83e3e172af948227d21ece19c164d",["^Turgencia","La pérdida de agua reduce la presión vacuolar sin exigir rotura de la pared.",93]],
 ["bd74c3025291e73fe02b69961a61152f28045569586b98c4e12c0eb06808c439",["^Respiración aerobia","El consumo de oxígeno por sí solo no localiza inequívocamente la función.",92,"REVIEW"]],
 ["2516fdd8fa5f2fe4026f0be8b27072b3605c979c42c5bb3cf55dd64b41cdc1de",["^Fotosíntesis","Se requiere distinguir la incorporación de carbono de otras rutas de fijación.",92,"REVIEW"]],
 ["fbbad7e71d2c4a0b331bdbe09961c28541970881b29d451c7da14b8e1e1ec2a9",["^Animales y vegetales","La comparación de tejidos apoya la presencia común de mitocondrias, sin evaluar pared o núcleo.",93]],
 ["7aadd384cf4ea34390eb2bc75247993a44ede64f6cab00637b4d37440e6a0073",["^Se altera intercambio","La pérdida del canal afecta al flujo del soluto transportado.",93]],
 ["2f6c332d8fa58059a769c1925fa3042bc683e60128c59df9174227e042056809",["^Procariota identificada","El cromosoma se localiza en una región sin envoltura nuclear.",86]],
 ["7e10a5b3878246e21cfb6c83493bf2f20ceb77eb582a3b188b37946021d79f3a",["^Entrada al retículo","La síntesis se conserva y la carga no entra al retículo, antes de la clasificación.",93]],
 ["5d4074efc1bec3b7bd103c7afc4679ba499a6d05745ad45262bdbda4a3d4be5d",["^Pared resistente","La eliminación de celulosa compromete la resistencia de la pared.",93]],
 ["c79002638c3e0d0d8077bca944a5c5d4f534292dc8a74700700c45f9b506259b",["^Un órgano completo","Una función compartida no convierte un órgano multicelular en una única célula.",89]],
 ["2d826e27fea861441a31eb680f6b3a1558b9571fc57d8931d7529e587e7a68e9",["^Clasificar la carga","Dos destinos después del procesamiento requieren separar la carga.",93]],
 ["0a01ca590a2f45a02bc7235d8365e799304c3885d079804d52ddef2f9bcac756",["^I está sustentada","Los cortes simultáneos muestran composición pero no procedencia temporal.",92]],
 ["eba6ed1db2315399c3b1540f19fbd4680fa68e32e8bef1f0836558d4c1eb3727",["^La clasificación de la proteína B","Las 75 unidades desviadas explican la caída de 90 a 15 sin impedir el desplazamiento.",93]],
 ["6dfc673185dfb576d5c9a64882fd6dbee378c40a235bb53b4d5ae6fa8aba0ef0",["^Comparar viabilidad","El control de integridad distingue destrucción celular de inhibición específica.",92]],
 ["e69df89d35cd4e5c2466f23df051c8a87d407a3173b3c29345e8d9430aa0e8ec",["^Falta determinar","El marcador negativo no resuelve si hay envoltura. ADN y ribosomas no deciden la clasificación.",92]],
 ["8963adb45ecaecb851850bb76d4031a75c0f035f4af836a1bdfbbf4358b51f4a",["^Se altera la clasificación","A conserva su entrega y 90 menos 15 coincide con las 75 moléculas de B desviadas.",93]],
 ["3602271c27da5ece1f18e31075495523baad873ee5c75eba13bd8782d0728712",["^El total baja de 80 a 45 por el descenso del ATP mitocondrial","60 + 20 y 25 + 20 difieren en 35. Las otras vías mantienen su aporte.",93]],
 ["d380ff5d4439cf1116fdeea3412cb9969f984499c209be1d434d7fb2c9a993f1",["^A puede recuperar su turgencia","El agua restituye presión y el transportador recupera el flujo específico del ion.",93]],
 ["e5f5fe09d97e051d292cd6fff99758674db03bfdd8ba12864113d703b3534e08",["^La hoja fija menos carbono","Sin luz disminuye la fijación y la respiración aerobia sigue siendo posible.",93]],
 ["09ceda4d8e5b2acae15347b1fd9dd8919bb9a4e3bc356daf9f21fc187a243394",["^Clasificación posterior","La vesícula entrega según la etiqueta. El primer desvío ocurre al clasificar la carga.",93]],
 ["e4a8ae50fb111c236068c103c71f7b53198db58ecee30eaac8aab09f11c66aa2",["^Respiración aerobia$","Las crestas y el descenso del ATP al retirar oxígeno identifican la respiración aerobia.",93]],
 ["95722990ae839a3d38d7b16523f37bc346d51695ca462a9a579972a3e95c9315",["^Fotosíntesis$","El carbono marcado llega al azúcar con luz y se libera oxígeno en el cloroplasto.",93]],
 ["9f630496f853285b2a6a4eee9452cc9ca4800f5bc988c11c250b2f5332518124",["^Animales y vegetales","Ambos tejidos contienen orgánulos con crestas y respiración aerobia, compatibles con mitocondrias.",93]],
 ["a9ddbc3ff887e0870b590c8232feca59ec490571b235faa2e32d282d45d9c0af",["^A es procariota y B queda","A carece de envoltura nuclear. En B falló el control positivo y la ausencia de señal es inconcluyente.",92]],
 ["1121352f647c23e1ca2cd294096cfc93715d21ee018d69385f513d57b874df1a",["^Menor resistencia mecánica","Con presión y transporte constantes, retirar celulosa explica la menor resistencia mecánica.",93]]
]);
function scienceDecision(prompt,options){
 const signature=digest([prompt,[...options].sort()]);
 const spec=reviewedScience.get(signature);
 assert(spec,'Unreviewed science stimulus or alternatives');
 const [interpretation,reason,item,hold]=spec;
 const matches=options.flatMap((v,i)=>new RegExp(interpretation,'u').test(v)?[i]:[]);
 assert.equal(matches.length,1);
 return {index:matches[0],reason,item,page:item<91?72:73,signature,hold};
}
// Individual distractor and feedback review of the science repairs.
const reviewedFeedback=new Map([
 ['b8164eb13003cc0dbcd777b580324b3fc981ebb81a204df63b3f9c174970811f',['4473c0f4fb7270f77c0d3ffc564b76a838959aa1d1383dcbbd031c2217901f5b','Se separa síntesis ya observada de clasificación y liberación posteriores a la llegada al Golgi.']],
 ['933714affd05d23bd1fadaaee51a36943e7e1d638644a31c2c789c3c4216a9af',['2dd5bde9301bda50b5498d0d46207134e33025c7e1aad9798c5c6e6640f82e8f','Se distingue pared de membrana, paso del agua de soporte y riesgo de ruptura de certeza.']],
 ['135ce436f6ed78b694d659368e189958fa0b6ad11c0b9506326471be6b47487e',['78651e84fbd40badb53eaad6aa7fc7ce321c5da11c3ce4935bd9f23e660ae548','Se corrige la atribución de fotosíntesis al músculo y la exclusión de la respiración de una u otra muestra.']],
 ["f9a51183d1b1cdd0702a8b4195ae21c6e37d79f82ed8b0064993cceea2d82e7c",["4e275c1abef78c303f35dbf576c3dfcb7ebd809f87b51964e0024c4ae9cff14a","El control estable y la recuperación descartan bloqueo global, compensación e irreversibilidad."]],
 ["0e0a2e12a8c07add5e84061a44e594e5e67169501ff63a3243960542172e779b",["186733d0bc1190d8b634300857114eb76905d877ee597aa007b61f881a8a80a7","Se distingue el sentido del flujo de agua de un cambio en la pared y de la pérdida de solutos."]],
 ["ffaa62ad300e58e40f8e712312e484b006e59a0cfedc9384f4ebb8db4da480ea",["a499bcc014fe5bd26486ec5641890595d0f17f8c1d163fd07e9a09fe8e3f2938","La presencia en las tres muestras sustenta I. Para II se necesita evidencia de descendencia. Ni la delimitación ni el metabolismo establecen el linaje."]],
 ["6dfc673185dfb576d5c9a64882fd6dbee378c40a235bb53b4d5ae6fa8aba0ef0",["fc6760020317d9b054833bea07a9428e1172034014cf3b5bcc1be32bbc2488bf","Medir tamaño o genoma inicial no controla viabilidad. Cambiar dos condiciones introduce confusión."]],
 ["e69df89d35cd4e5c2466f23df051c8a87d407a3173b3c29345e8d9430aa0e8ec",["887c3d7145f02214b8e2a5e2bc5f5fcdfae6f50f582b7eedfb405e00d9064cb5","Ni ADN, ni ribosomas, ni un marcador negativo permiten por separado asignar la organización propuesta."]],
 ["8963adb45ecaecb851850bb76d4031a75c0f035f4af836a1bdfbbf4358b51f4a",["0486b0907c46f4372389b4c6b311e9ffa5ac4ad4febaa1803d89667c59fee418","El control de A y la trayectoria de B descartan una falla general de síntesis, transporte o entrada."]],
 ["3602271c27da5ece1f18e31075495523baad873ee5c75eba13bd8782d0728712",["130ffe1e54d2597bfe74b5ae7a9ce27b628896ba63ba1ad5f457a56938466a9a","Los distractores confunden caída parcial con pérdida total, otra vía de ATP o fijación de carbono."]],
 ["d380ff5d4439cf1116fdeea3412cb9969f984499c209be1d434d7fb2c9a993f1",["934c0057214e5a967d9b83b26b809fb097a0a8c240c6534ca75a82218a70c9f0","Las alternativas confunden pared, estado inicial e inversión de las intervenciones A y B."]],
 ["e5f5fe09d97e051d292cd6fff99758674db03bfdd8ba12864113d703b3534e08",["ab48142d64ae6c73f8b9a22e2f5870bbf1a1ade898286bda4fa0d1fbba780535","Se contrasta la continuidad respiratoria con inversión de procesos, compensación sin evidencia y cese total."]],
 ["09ceda4d8e5b2acae15347b1fd9dd8919bb9a4e3bc356daf9f21fc187a243394",["1aad627b05a9b8f23642b5dc33f6bb75ac456b44f2b67b9f0783653d6418ce1f","Se separan las etapas de síntesis, entrada, clasificación y entrega según el recorrido marcado."]],
 ["e4a8ae50fb111c236068c103c71f7b53198db58ecee30eaac8aab09f11c66aa2",["5ce110f8f71fa90d5df269806c114ab1a7211e5a730b2542196806b09a43415a","Las vías alternativas no explican conjuntamente crestas, dependencia del oxígeno y aporte de ATP."]],
 ["95722990ae839a3d38d7b16523f37bc346d51695ca462a9a579972a3e95c9315",["a3c43e6669e74f283347ffb6faba7403c88a2eecadf1a52a1ffdb6b2808bdb22","Las tres vías catabólicas propuestas no explican carbono marcado en azúcares y liberación de oxígeno."]],
 ["9f630496f853285b2a6a4eee9452cc9ca4800f5bc988c11c250b2f5332518124",["d945ef0f64c05c355853694b451abbcd915bf99f65690869f228f4ae5230e734","Las otras generalizaciones exceden los tejidos y las estructuras comparadas."]],
 ["a9ddbc3ff887e0870b590c8232feca59ec490571b235faa2e32d282d45d9c0af",["16d79d9a99d9d3cf98232e08bfaedd6cc91577067bc02b7e3f3bbbc4d7a4a8dd","Las alternativas afirman más de lo que permite el control de B o descartan el dato válido de A."]],
 ["1121352f647c23e1ca2cd294096cfc93715d21ee018d69385f513d57b874df1a",["b2a4d0dcc5a3cb8b01ca9b742583577ab8775046b591a7cbd2ebb2b857f2c3fc","Transporte y presión permanecen estables. La envoltura nuclear no justifica la reducción de resistencia."]]
]);
// Independent feedback checks of teacher versions, including predecessors.
// Pin order and causal feedback separately from the unordered B oracle.
const cellFeedbackById=new Map([
 ['adm-estudio-celula-basico-010',['c75d6ffe8b49b435285b6aee5340746e9498b33f308afc17814df61400e7ef3a','El organismo completo se distingue de una parte subcelular, de un tejido y de un órgano pluricelular.']],
 ['adm-estudio-celula-basico-031',['6397245733760d304ea68b22d0735fb58a1db6f92e24b24057bbfcfb8eb117cf','El pigmento que capta luz permite discriminar fotosíntesis frente a respiración, síntesis de proteínas y organización del ADN.']],
 ['adm-estudio-celula-basico-032',['69eb938c6ec4438a795ff12c7278f8557398814952b3870efc4a0e335edfdc6f','La fuente de ATP especificada es respiratoria. La devolución diferencia captación de luz, traducción y almacenamiento de ADN.']],
 ['adm-estudio-celula-intermedio-022',['73db44b8d967543c6580b17f40db29464838e433364e85fa03d50b8edf302e45','La localización externa de la carga orienta a investigar el ingreso antes de buscar fallos de clasificación o entrega.']],
 ['adm-estudio-celula-intermedio-028',['f6903e755f6c22806b1b381b2d924fdee048d2ace385e51a31cd6587f010496b','La pérdida de agua con pared intacta distingue la presión vacuolar del soporte estructural, la permeabilidad y la organización del genoma.']],
 ['adm-estudio-celula-intermedio-049',['b98f1469432d69ba34cb86d2988d0a2ae9bb468980157c99de2847c5cfbdfa96','El efecto inmediato del bloqueo es específico del soluto. Las demás opciones atribuyen fallos a organelos que siguen funcionando.']],
 ['adm-estudio-celula-avanzado-022',['dc4f7a201732c27349952bfb3dca6ccf42de68a12892fa01faa933e014986b6b','La síntesis normal y la ausencia de entrada al retículo ordenan las etapas y excluyen como primer fallo la clasificación o entrega.']],
 ['adm-simulacro-celula-basico-002',['50479826193457dd7c4c91fdee8d5db7e714a8696cdcb6fa9983d24152f978a4','Composición, metabolismo y procedencia son afirmaciones compatibles. Solo la equivalencia de órgano y célula confunde niveles.']],
 ['adm-simulacro-celula-basico-004',['40cac1d678e9b61cb686fa00676d9b5e02a3662fd1dc43b9ea95569377eef770','Tras el procesamiento se distingue la clasificación de la copia del ADN, la traducción y el almacenamiento de agua.']],
 ['adm-simulacro-celula-intermedio-001',['2c51ceb51da54de54f08346d833c14e07e7a1ce58106eeac9b4efb746cc6c564','La observación estructural y el seguimiento de linajes requieren datos distintos. La medición de metabolismo no acredita procedencia.']]
]);
const trayId='adm-sim-exam-operaciones-avanzado-05';
function trayReview(q){
 assert.equal(q.id,trayId);
 const base=teacherById.get(q.id);
 assert.equal(q.prompt,base.prompt.replace('17 bandejas de 28','18 bandejas de 28'));
 const {form:[page,item]}=inspectOperationsForm(q);
 const [a,b,c,d,e]=q.prompt.match(/\d+/g).map(Number);
 const stock=a*(b-c),target=d*e;
 assert.equal(stock,238);
 assert.notEqual(target-stock,stock);
 assert.deepEqual(q.options.filter(x=>stock+Number(x)===target),['266']);
 assert.equal(q.explanation,'Quedan 14 × (26 − 9) = 238 piezas. La meta es 18 × 28 = 504. Faltan 504 − 238 = 266 piezas.');
 return {page,item,reason:'Solo 266 completa la meta de 504 desde 238. El inventario restante ya no coincide con el incremento.'};
}
function reviewFeedback(q,o){
 const causes=q.options.map((_,i)=>q.optionExplanations[i]);
 assert.equal(new Set(causes).size,4);
 if(q.subtopic==='Célula'){
  const [pin,reason]=o.teacher?cellFeedbackById.get(q.id):reviewedFeedback.get(o.signature);
  assert.equal(digest([q.prompt,q.options,q.explanation,q.optionExplanations]),pin);
  return reason;
 }
 if(o.transformation){
   assert.equal(digest(q),alignedPins.get(q.id));
   return 'Se contrasta cada transformación con el resultado del problema original y se identifica el factor, cargo o signo equivocado. '+o.reason;
 }
 if(q.id===trayId){
   trayReview(q);
   return 'Se distingue omitir los retiros, dar la meta y aplicar el número de bandejas nuevo al inventario previo.';
 }
 if(q.adm92_review_variant&&o.original){
   const model=reconstructOperationsContextualForm(q.prompt);
   assert.equal(q.explanation,model.solution);
   for(const [value,error] of model.wrong)
     assert.equal(causes[q.options.indexOf(value)],error+' '+model.solution);
   return model.wrong.map(([,why])=>why).join(' ');
 }
 const oracle=reconstructOperationsContextualForm(q.prompt);
 const extra=Number(q.prompt.match(/\d+/)[0]);
 assert.equal(q.explanation,oracle.solution);
 for(const [value,why] of oracle.wrong){
   const changed=value.includes('/');
   const option=changed?String(Number(oracle.answer)+extra):value;
   const position=q.options.indexOf(option);
   assert(position>=0&&position!==q.correct);
   const error=changed?'Contaste todas las cajas de la primera bodega. Hay que separar las adicionales.':why;
   assert.equal(causes[position],error+' '+oracle.solution);
 }
 return 'Se contrastan tres errores enteros: contar las cajas extra, omitir la división y confundir piezas con cajas.';
}
function privateOracle(q,series){
 if(q.subtopic==='Célula'){
   const o=scienceDecision(q.prompt,q.options);
   assert.equal(scienceDecision(q.prompt,q.options.toReversed()).index,3-o.index);
   assert.throws(()=>scienceDecision(q.prompt+' ?',q.options));
   assert.throws(()=>scienceDecision(q.prompt,[q.options[1],...q.options.slice(1)]));
   assert.equal(o.index,q.correct);
   return {...o,teacher:series==='variants'};
 }
 assert.equal(q.subtopic,'Operaciones');
 if(series==='variants'){
   const {form:[page,item],fractionalCount}=inspectOperationsForm(q);
   if(q.id===trayId){
     const [a,b,c,d,e]=q.prompt.match(/\d+/g).map(Number);
     assert.equal(d*e,2*a*(b-c));
     return {page,item,reason:'El incremento es único, pero coincide con el inventario.',
       repair:'Se puede acertar calculando solo las existencias, sin comparar con la meta.'};
   }
   return {page,item,original:true,reason:'Resolución desde los datos visibles y reconstrucción de los tres modelos de error.',
     repair:fractionalCount?'Una fracción de caja contradice la unidad discreta solicitada.':null};
 }
 if(series==='aligned'){
   const previous=priorVersions.get(q.id);
   const {page,item}=privateOracle(previous,previous===teacherById.get(q.id)?'variants':q.id===trayId?'tray':'study');
   const reason=solveTransformation(q);
   return {page,item,reason,transformation:true};
 }
 if(series==='tray')return trayReview(q);
 assert.equal(series,'study');
 const model=reconstructOperationsContextualForm(q.prompt);
 const [extra,a,removed,b,added]=q.prompt.match(/\d+/g).map(Number);
 const common=Number(model.answer);
 assert(Number.isInteger(common)&&common>0&&a>b);
 assert.equal(a*(common+extra)-removed,b*common+added);
 const solutions=q.options.filter(x=>a*(Number(x)+extra)-removed===b*Number(x)+added);
 assert.deepEqual(solutions,[model.answer]);
 assert.equal(q.options[q.correct],model.answer);
 const wrong=model.wrong.map(([v])=>v.includes('/')?String(common+extra):v);
 assert.deepEqual(q.options.filter((v,i)=>i!==q.correct).sort(),wrong.sort());
 assert(q.options.every(x=>Number.isInteger(Number(x))&&Number(x)>0));
 assert(q.optionExplanations[q.options.indexOf(String(common+extra))].includes('adicionales'));
 return {item:model.example,page:model.printed_page,reason:'La igualdad de inventarios determina la parte común. Contar también las cajas adicionales es un error entero distinto.'};
}
function operationDemand(q){
 const rules=[
  [/^En un pedido/,'basico','Se pide el saldo en lempiras, con cantidad cobrada y precio unitario.','Resta directa de cantidades y conversión a importe.'],
  [/^Hay /,'intermedio','Distingue el aumento por caja de la cantidad final.','Reconstruir el reparto uniforme y descontar el contenido previo.'],
  [/^Dos bodegas/,'avanzado','La incógnita es el número común de cajas, sin las adicionales.','Igualar dos inventarios con tasas distintas y compensar retiros y adiciones.'],
  [/^Para una actividad/,'basico','Se separan inscripción y precio por boleto.','Descontar un cargo fijo y dividir el saldo por una tarifa.'],
  [/^Se preparan .* bolsas/,'intermedio','Se piden grupos completos tras el retiro por bolsa.','Distinguir cantidad por bolsa, total remanente y tamaño del grupo.'],
  [/^Se preparan .* bandejas/,'avanzado','La meta y las existencias usan cantidades distintas de bandejas.','Reconstruir el total tras el retiro y compararlo con una agrupación nueva.'],
  [/^Un centro recibe/,'avanzado','Se solicitan los inscritos antes de los retiros.','Calcular sobrante por caja, reunirlo, repartir y revertir el cambio de equipos.']
 ];
 const matched=rules.filter(([re])=>re.test(q.prompt));
 assert.equal(matched.length,1);
 const [[,level,clarity,load]]=matched;
 assert.equal(q.level,level);
 return [clarity,load];
}
const teacherRows=JSON.parse(readFileSync('dist/revision-docente-publica.json')).rows;
const teacherById=unique(teacherRows.filter(t=>t.adm92_review_variant));
const liveById=unique(bank);
import {cellDemand,privateSignals,solveTransformation,previewDistribution,reviewDiversity} from './adm92-private-review.mjs';
const {aligned,...earlier}=browser.privateRows;
const successors=unique(Object.values(earlier).flat());
assert.equal(successors.size,19);
const priorVersions=new Map([...teacherById,...successors]);
const transformed=aligned.filter(q=>q.subtopic==='Operaciones');
assert.equal(transformed.length,19);
assert.equal(digest(transformed),'90c76e42558acfb463c461bec3b9b938b68b6c6d7b5a9c68b0a090726374a330');
const alignedPins=new Map(transformed.map(q=>[q.id,digest(q)]));
const current=new Map([...priorVersions,...unique(aligned)]);
assert.equal(current.size,41);
const ledgerBank=new Map([...legacyBank,...bank].map(q=>[q.id,q]));
const {ADM92_PLAY_GAMES:gamesFile,ADM92_PLAY_ROOT:playRoot}=process.env;
assert.equal(Boolean(gamesFile),Boolean(playRoot));
const screen=gamesFile?privateSignals([...current.values()],[...ledgerBank.values()],c09,playRoot,gamesFile):null;
const distribution=previewDistribution(bank,current,CONTRACT);
const otherFile=process.env.ADM92_PLAY_OTHER;
assert(!otherFile||screen,'Full inventory requires C09 games and the reviewed Play checkout');
import {verifyFractionDelta} from './adm92-fractions-witness.mjs';
// Reuse the private comparison only on this exact inventory. Never attach
// the decision for a predecessor to a successor sharing the same local ID.
const gBytes=readFileSync('qa/certification/adm92-private-g.json');
assert.equal(sha(gBytes),'06034b0d31574f9281e2a638f89a5fc22b850ab64aa5b77c12f2db93bae61316');
const gReceipt=JSON.parse(gBytes);
for(const [file,hash] of Object.entries(gReceipt.sources))assert.equal(sha(readFileSync(file)),hash,file);
assert.equal(digest([...ledgerBank.values()]),gReceipt.bank);
const priorTeacher=verifyFractionDelta(teacherRows,current,gReceipt);
const frIndex=teacherRows.findIndex(q=>q.objective==="r208-equivalencia");
assert(frIndex>=0);
for(const delta of [{prompt:"changed"},{options:[]},{optionExplanations:{}}]){
 const altered=teacherRows.with(frIndex,{...teacherRows[frIndex],...delta});
 assert.throws(()=>verifyFractionDelta(altered,current,gReceipt),/unexpected teacher inventory/);
}
assert.throws(()=>verifyFractionDelta(teacherRows,current,{...gReceipt,teacher:"0".repeat(64)}),/historical inventory drift/);
const diversity=otherFile?reviewDiversity(current,screen,distribution,priorTeacher,otherFile):null;
assert.equal(digest([...distribution].sort()),gReceipt.distribution);
const gRows=unique(gReceipt.results);
assert.equal(gRows.size,current.size);
function reviewedG(id,q){
 const row=gRows.get(id);
 assert.equal(row.item,digest(q),id);
 const scope=distribution.get(id);
 assert.equal(row.scope,digest(scope));
 assert.equal(scope.family,liveById.get(id).familyId);
 assert.equal(scope.role,q.role);
 assert.equal(scope.level,q.level);
 for(const p of row.peers)assert(gRows.get(p.id).peers.some(other=>other.id===id));
 return {status:'ASSESSED_SUFFICIENT',score:3,reason:row.kind+' · '+row.rationale,
   evidence:[{...row,scope,extra:gReceipt.extra,review:gReceipt.review,play:gReceipt.play,
   source_ref:'qa/certification/adm92-private-g.json',source_sha256:sha(gBytes),new_pass:0}]};
}
for(const [id,q] of current){
 reviewedG(id,q);
 assert.throws(()=>reviewedG(id,{...q,prompt:q.prompt+' ?'}));
}
if(diversity)assert.equal(digest([...diversity]),gReceipt.review);
import {versions,admitVersion,selected as releaseSelection} from './adm92-successors.mjs';
const acceptedVersions=versions();
assert.deepEqual(releaseSelection({rows:teacherRows}),current);
const privateDecisions=[],observedScience=new Set();
const visiblePayload=q=>[q.prompt,q.options,q.correct,q.explanation,q.optionExplanations];
for(const [series,n] of [['variants',36],['study',5],['exam',6],['reasoning',6],['tray',1],['section',1],['aligned',22]]){
 const source=series==='variants'?teacherById:unique(browser.privateRows[series]);
 assert.equal(source.size,n);
 assert.deepEqual([...source.keys()].sort(),Object.keys(browser[series]).sort());
 for(const [id,q] of source){
  const base=liveById.get(id),view=browser[series][id];
  assert.match(view,/^[0-9a-f]{64}$/);
  assert.notEqual(view,browser.views[id]);
  assert.deepEqual([q.level,q.objective,q.role,q.subtopic],[base.level,base.objective,base.bankRole??'estudio',base.subtopic]);
  if(series!=='variants'){
    assert.equal(q.review_status,'PRIVATE_REVIEW');
    assert(!Object.hasOwn(q,'hash'));
    assert.notEqual(view,browser.variants[id]);
  }
  const hash=digest([id,q.level,q.role,q.objective,visiblePayload(q)]);
  assert(!privateDecisions.some(x=>x.hash===hash||x.id===id&&x.view===view));
  assert.equal(new Set(q.options).size,4);
  assert(q.options.every((_,i)=>q.optionExplanations[i]?.trim()));
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  const o=privateOracle(q,series);
  assert.throws(()=>privateOracle({...q,correct:(q.correct+1)%4},series));
  if(o.signature)observedScience.add(o.signature);
  const support={id,series,physical:pendingAccess(q.role,id,hash,view),content_hash:hash,live_hash:digest(base),view,
    dependency:preview.dependency_hashes.ui,review:sha(readFileSync('scripts/audit_adm92.py')),
    source_ref:'GUIA-PRE-U-UNAH-2026.pdf',printed_page:o.page,item:o.item,
    scope:'Analogía de demanda y forma. No establece equivalencia psicométrica.'};
  const criteria={
    B:o.hold?{status:'PARTIAL',reason:o.reason,evidence:[support]}:
      {status:'ASSESSED_SUFFICIENT',score:3,oracle_status:'VERIFIED',reason:o.reason,evidence:[support]},
    H:{status:'PARTIAL',reason:'Interacción y devolución verificadas por versión. Antecedente sin adjudicación actual.',evidence:[support]}
  };
  const selected=current.get(id)===q;
  if(selected&&screen){
    const signal=screen.get(id);
    assert.equal(signal.item,digest(q));
    criteria.G={status:'PARTIAL',reason:signal.signals.length?
      'Consolidación con operandos distintos. Alcance limitado a la comparación de tres subtemas.':
      'Sin coincidencia en el cotejo acotado. Falta la revisión integral de diversidad.',
      evidence:[{...signal,content_hash:hash}]};
  }
  if(o.repair)criteria.C={status:'ASSESSED_INSUFFICIENT',score:2,reason:o.repair,evidence:[support]};
  const completeFeedback=series!=='variants'||cellFeedbackById.has(id)||(q.subtopic==='Operaciones'&&!o.repair);
  if(completeFeedback){
    const reason=reviewFeedback(q,o);
    const wrong=structuredClone(q);
    const i=(q.correct+1)%4,j=(q.correct+2)%4;
    [wrong.optionExplanations[i],wrong.optionExplanations[j]]=[wrong.optionExplanations[j],wrong.optionExplanations[i]];
    assert.throws(()=>reviewFeedback(wrong,o));
    const review={...support,reviewed:digest(visiblePayload(q)),feedback:digest(q.optionExplanations)};
    criteria.C={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[review]};
    criteria.E={status:'ASSESSED_SUFFICIENT',score:3,reason:reason+' '+o.reason,evidence:[review]};
  }
  if(o.transformation){
    assert.equal(q.objective,'OP-03');
    const spec=c09.Operaciones;
    assert.equal(spec.plan_sha256,'c11f1346135c90b75ac5a090f95c8ac353b115459758d4c032297b1c39b7845b');
    const route=spec.objectives[q.objective];
    assert(route.lessons.includes('A5')&&route.transfer_positions.length);
    const evidence=[{...support,plan:spec.plan_sha256,route,previous:digest(priorVersions.get(id))}];
    const depth={basico:'Reconocer el factor o cargo común.',intermedio:'Vincular un reparto con la expansión de un producto.',
      avanzado:'Combinar dos inventarios, compensar signos o transformar ambos miembros.'};
    for(const [k,reason] of Object.entries({A:o.reason,D:'Se especifica la cantidad representada y la transformación solicitada.',F:depth[q.level]+' '+o.reason}))
      criteria[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence};
  }else if(q.subtopic==='Operaciones'&&!o.repair){
    assert.equal(q.objective,'OP-03');
    const [clarity,load]=operationDemand(q);
    const ref={...support,objective:q.objective,level:q.level,role:q.role};
    // A numerical result does not establish which equivalent expression
    // the learner used. Keep the OP-03 alignment question explicit.
    criteria.A={status:'PARTIAL',reason:'La elección numérica no distingue la transformación distributiva de otro cálculo válido. '+load,
      evidence:[{...ref,plan:'MAT-ARIT-01-R6-UNI-candidate.json',plan_sha256:'c11f1346135c90b75ac5a090f95c8ac353b115459758d4c032297b1c39b7845b'}]};
    assert.throws(()=>operationDemand({...q,level:'unknown'}));
    for(const [key,reason] of Object.entries({D:clarity,F:load}))criteria[key]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ref]};
  }
  if(q.subtopic==='Célula'&&completeFeedback){
    assert(o.teacher?cellFeedbackById.has(id):reviewedFeedback.has(o.signature));
    assert.equal(q.prompt.match(/¿/g)?.length,1);
    assert(q.prompt.endsWith('?'));
    if(selected){
      const demand=cellDemand(q,c09['Célula'],series==='aligned');
      assert.throws(()=>cellDemand({...q,objective:'unknown'},c09['Célula']));
      const evidence=[{...support,demand,stimulus:o.signature}];
      for(const [k,hold] of [['A',demand.alignment],['F',demand.hold]]){
        criteria[k]=hold?{status:'PARTIAL',reason:hold,evidence}:
          {status:'ASSESSED_SUFFICIENT',score:3,reason:q.level+' · '+demand.reason,evidence};
      }
    }
    if(o.teacher&&id==='adm-simulacro-celula-intermedio-001'){
      criteria.D={status:'PARTIAL',reason:'Se indica que hay cortes simultáneos, pero falta explicitar qué se observó en ellos.',evidence:[support]};
    }else criteria.D={status:'ASSESSED_SUFFICIENT',score:3,
      reason:'El estímulo delimita la observación y la inferencia solicitada. '+o.reason,
      evidence:[{...support,stimulus:o.signature}]};
  }
  if(selected&&diversity){
    const {kind,scope,extra,peers,rationale}=diversity.get(id);
    assert.equal(scope.role,q.role);
    assert.equal(scope.level,q.level);
    assert.equal(scope.family,base.familyId);
    assert.equal(criteria.B.oracle_status,'VERIFIED');
    assert.equal(criteria.A.status,'ASSESSED_SUFFICIENT');
    criteria.G={status:'ASSESSED_SUFFICIENT',score:3,
      reason:kind+' · '+rationale+' '+criteria.A.reason+' '+o.reason,
      evidence:[{...criteria.G.evidence[0],scope,kind,extra,peers,source:digest(base),
        sameStimulus:stimulusKey(base)===stimulusKey(q),reuseId:true,new_pass:0}]};
  }
  if(selected){
    if(!diversity)criteria.G=reviewedG(id,q);
    if(q.subtopic==='Operaciones')assert.equal(forms.get(id).pf.status,'FORM_DEPTH_REVIEW');
    assert(Number.isInteger(o.page)&&Number.isInteger(o.item));
    assessInteraction(criteria.H,criteria.D,{printed_page:o.page,example:o.item,demand:o.reason});
  }
  const row={id,content_hash:hash,criteria,semantic_status:'REVIEW'};
  const verdict=decideNativeDossier(row);
  assert.equal(verdict.new_pass,0);
  assert.equal(verdict.decision,o.repair?'REPAIR':selected?'SUBMIT_NATIVE_ADJUDICATION':'COMPLETE_CRITERIA');
  assert.equal(verdict.pending.includes('B'),Boolean(o.hold));
  assert.equal(verdict.pending.includes('H'),!selected);
  for(const k of 'ABCDEFG')if(criteria[k]?.score===3){
    assert(!verdict.pending.includes(k));
    const stripped=structuredClone(row);
    stripped.criteria[k].evidence=[];
    assert(decideNativeDossier(stripped).pending.includes(k));
  }
  if(selected){
    assert.equal(verdict.decision,'SUBMIT_NATIVE_ADJUDICATION');
    const scores=Object.fromEntries(Array.from('ABCDEFGH',k=>[k,criteria[k].score]));
    const accepted=acceptedVersions.get(id);
    assert(acceptedVersions.delete(id));
    assert.equal(accepted.observation.view,view,id);
    assert.equal(accepted.observation.hash,hash,id);
    assert.deepEqual(accepted.observation.scores,scores);
    assert.equal(accepted.series,series);
    assert.equal(accepted.oracle,o.reason);
    assert.equal(accepted.feedback,criteria.C.reason);
    assert.equal(accepted.source_page,o.page);
    assert.equal(accepted.example,o.item);
    const {admission}=admitVersion(base,q,accepted);
    for(const k of 'BCDEFH')assert.equal(admission.criteria[k].reason,criteria[k].reason,id+' '+k);
    assert.throws(()=>admitVersion(base,{...q,correct:(q.correct+1)%4},accepted));
    assert.throws(()=>admitVersion({...base,prompt:'changed'},q,accepted));
    assert.throws(()=>admitVersion(base,q,{...accepted,oracle_status:'REVIEW'}));
    console.log('ADM92_VERSION_EVIDENCE',JSON.stringify({id,hash,view,series,scores,
      dossier:digest(criteria),oracle:criteria.B.oracle_status,base:digest(base),reviewed:digest(q),
      technical:receiptHash,decision:verdict.decision}));
  }
  privateDecisions.push({id,hash,view,series,selected,dossier:digest(criteria),decision:verdict.decision,pending:verdict.pending});
 }
}
assert.equal(acceptedVersions.size,0);
assert.equal(observedScience.size,35);
for(const q of aligned){
 const history=privateDecisions.filter(x=>x.id===q.id);
 assert(history.length>=2&&history.at(-1).selected);
 assert.equal(history.filter(x=>x.selected).length,1);
}
for(const topic of ['Operaciones','Célula']){
 const rows=privateDecisions.filter(r=>liveById.get(r.id).subtopic===topic);
 const counts={};
 for(const r of rows){
   const key=r.decision+'/'+r.pending.join('');
   counts[key]=(counts[key]??0)+1;
 }
 console.log('ADM92_PRIVATE_PENDING',topic,counts);
}
assert.equal(privateDecisions.filter(r=>r.decision==='REPAIR').length,4);
assert.equal(privateDecisions.filter(r=>!r.pending.includes('E')).length,66);
assert.equal(privateDecisions.length,77);
console.log('ADM92_PRIVATE_NATIVE',{versions:privateDecisions.length,byId:new Set(privateDecisions.map(r=>r.id)).size,
 B_verified:privateDecisions.filter(x=>!x.pending.includes('B')).length,
 B_review:privateDecisions.filter(x=>x.pending.includes('B')).length,
 CE_reviewed:privateDecisions.filter(x=>!x.pending.includes('C')&&!x.pending.includes('E')).length,
 repair:privateDecisions.filter(x=>x.decision==='REPAIR').length,
 fingerprint:digest(privateDecisions),new_pass:0});

assert.equal(physicalQueue.size,2);
assert.deepEqual([...physicalQueue.values()].map(v=>v.bindings.size).sort((a,b)=>a-b),[88,505]);
assert.equal(privateDecisions.filter(x=>!x.pending.includes('D')).length,65);
const latest=privateDecisions.filter(x=>x.selected);
assert.equal(latest.length,41);
assert(latest.every(x=>!x.pending.some(k=>'BCDE'.includes(k))));
assert.equal(latest.filter(x=>!x.pending.includes('A')).length,41);
assert.equal(latest.filter(x=>!x.pending.includes('F')).length,41);
for(const r of latest)assert.deepEqual(r.pending,[]);
console.log('ADM92_CURRENT_PRIVATE',latest.length,'A=41 BCDE=41 F=41 H=TECHNICAL new_pass=0',
 diversity?'G=41_LOCAL_REVIEW_ONLY':'G=41_LOCAL_REPLAY_ONLY');
for(const old of privateDecisions.filter(r=>r.decision==='REPAIR'||r.pending.includes('B')||r.pending.includes('D')&&!r.pending.includes('E'))){
 const successors=privateDecisions.filter(r=>r.id===old.id&&r.selected&&r.hash!==old.hash);
 assert.equal(successors.length,1);
 const [next]=successors;
 assert(!next.pending.some(k=>'BCDE'.includes(k)));
 assert.notEqual(next.dossier,old.dossier);
}
assert.equal([...physicalQueue.values()].reduce((s,x)=>s+x.bindings.size,0),593);
for(const [key,{component,bindings}] of physicalQueue)
 console.log('ADM92_H_COMPONENT',component,key,bindings.size,digest([...bindings].sort()),'physical=PENDING new_pass=0');

console.log('ADM92_H_TECHNICAL',receiptHash,'physical=COMPLEMENTARY_PENDING new_pass=0');
