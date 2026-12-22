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
const reviewedStudy=new Map();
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
const browser=JSON.parse(readFileSync(0,'utf8'));
const observed=Object.keys(browser.views).sort();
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

function inspectCandidate(q,source,view){
 assert.match(view,/^[a-f0-9]{64}$/);
 const criteria=structuredClone(source??{});
 // A prior H is never evidence for the presentation under test.
 criteria.H={status:'PARTIAL',evidence:[{id:q.id,content_hash:digest(q),view,
   dependencies:preview.dependency_hashes.ui,revision:'d0243b23062501f4843d465c1993882016d3919c',
   role:q.bankRole??'estudio',interaction:'SINGLE_CHOICE',production:'NO_APLICA',
   physical:{navigation:'PENDING',touch:'PENDING',screen_reader:'PENDING'}}]};
 if(q.subtopic==='Proporciones'){
  const form=inspectForm(q,criteria,view);
  criteria.H.evidence.push(form);
  formEvidence.push(form);
  assert.throws(()=>inspectForm({...q,options:q.options.slice(1)},criteria,view));
  assert.throws(()=>inspectForm(q,{...criteria,B:{oracle_status:'REVIEW'}},view));
 }
 assert.equal(q.options.length,4);
 assert(['estudio','simulacro'].includes(q.bankRole??'estudio'));
 const row={id:q.id,criteria,semantic_status:'REVIEW'};
 const result=decideNativeDossier(row);
 assert.equal(result.new_pass,0);
 assert.equal(result.semantic_status,'REVIEW');
 assert.equal(result.decision,'COMPLETE_CRITERIA');
 assert(result.pending.includes('H'));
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
     if(topic!=='Célula'||recoveredCell.size)assert.equal(key,'H');
     counts[key]=(counts[key]??0)+1;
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
assert.equal(formEvidence.filter(x=>x.role==='simulacro').length,24);
console.log('ADM92_H_CHOICE_ONLY',bank.length,'production=NO_APLICA physical=PENDING new_pass=0');
console.log('ADM92_PR_FORM',formEvidence.length,digest(formEvidence),'H=PARTIAL new_pass=0');
