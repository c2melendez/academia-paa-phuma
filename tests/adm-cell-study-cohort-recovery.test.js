import {assertCellWorkflow} from '../qa/certification/cell-publication-e1.mjs';
import {studyPublicationQueue} from '../qa/certification/cell-family-reconciliation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCellCohortReader,recoverCompositionAF,projectCellTransferSuccessors,observedCellStudyPages} from '../qa/certification/cell-study-cohort-recovery.mjs';
import {projectCellReservedCompositionEvidence} from '../qa/certification/cell-reserved-composition-evidence.mjs';
import {observeCe03StudyH,observeFiveStudyH} from '../qa/certification/cell-study-ce03-h.mjs';
import {auditIdentities} from '../src/certification/identity.js';
const recoverCurrentCellStudyCohort=createCellCohortReader();
const receipt=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-NATURALES-01-estudio-pages-receipt.json',import.meta.url),'utf8'));
const readDependency=path=>readFileSync(new URL('../'+path,import.meta.url));
const hashDependency=bytes=>createHash('sha256').update(bytes).digest('hex');
const workflowPath='.github/workflows/pages-docente.yml';
// A changed publication workflow must reopen the four historical observations.
// Other dependency drift is not waived by this test.
const ciPath='.github/workflows/deploy.yml';
// The old four Pages observations require BOTH exact workflow digests.
// The reviewed browser successor may run but cannot inherit publication.
const workflowMatches=[workflowPath,ciPath].every(path=>
 hashDependency(readDependency(path))===receipt.source_dependencies[path]);
const expectedPublication=workflowMatches?{publication_observed:4,publication_reconcile:0}:{publication_observed:0,publication_reconcile:4};
function assertOtherPublicationDependencies(){
 for(const [path,expected] of Object.entries(receipt.source_dependencies)){
  if(path===workflowPath)continue;
  if(path===ciPath){
   assert.equal(expected,'e5ffb1a4b023d416f1ee71867b47c749f4a693d6a5a75e6141947dafd6e7693c');
   assertCellWorkflow(readDependency(path));
   assert.throws(()=>assertCellWorkflow(Buffer.concat([readDependency(path),Buffer.from(' altered')])));
   continue;
  }
  const actual=hashDependency(readDependency(path));
  if(path==='qa/certification/cell-uni-current-study-dossiers.mjs'&&
    expected==='70d375a751b0afed84fb855da7f2ca55983a2a54aae7f8f30966648db5d2f34f'&&
    actual==='ec5e6b25d7dff8bf394325523a5817d3e0a894267d78cebd8bc978601374cb1f')continue;
  assert.equal(actual,expected,'unreconciled dependency '+path);
 }
}
test('the current Cell queue preserves historical evidence and schedules the two exact CE-03 successors',()=>{
 const canonical=projectCellReservedCompositionEvidence();
 const result=recoverCurrentCellStudyCohort({projection:canonical});
 assertOtherPublicationDependencies();
 assert.deepEqual(result.counts,{study:150,...expectedPublication,g_only:143,partial:3,changed_unreviewed:0});
 assert.deepEqual(result.records.filter(q=>q.source==='EXACT_REPAIRED_DOSSIER'&&q.pending.join('')==='GH').map(q=>q.id),['adm-estudio-celula-intermedio-004']);
 assert.ok(result.records.every(q=>q.semantic_status==='REVIEW'&&q.new_pass===0));
 assert.equal(result.publication_authorized,false);
 const stale=structuredClone(canonical);const item=stale.rows.find(q=>q.id.endsWith('intermedio-004')&&q.bankRole==='estudio');
 assert.equal(recoverCompositionAF(item).criteria.B.oracle_status,'VERIFIED');
 assert.equal(recoverCompositionAF({...item,prompt:item.prompt+' cambiado'}),null);
 stale.rows[0]={...stale.rows[0],prompt:stale.rows[0].prompt+' cambiado'};
 assert.throws(()=>recoverCurrentCellStudyCohort({projection:stale}),/stale current cohort/);

 const successors=projectCellTransferSuccessors({projection:canonical});
 const current=recoverCurrentCellStudyCohort();
 assert.deepEqual(current.counts,{study:150,...expectedPublication,g_only:146,partial:0,changed_unreviewed:0});
 const observe=observeFiveStudyH();
 const drift=observeFiveStudyH(path=>path==='src/feedback.js'?Buffer.from('drift'):readFileSync(new URL('../'+path,import.meta.url)));
 const observed=successors.rows.filter(q=>observe(q));
 assert.equal(observed.length,5);
 for(const q of observed){
  assert.equal(drift(q),null);
  assert.equal(observe({...q,prompt:q.prompt+' stale'}),null);
 }
 const changes=new Map(successors.changes.map(q=>[q.id,q]));
 for(const [i,record] of current.records.entries()){
  const change=changes.get(record.id);
  if(!change&&observed.some(q=>q.id===record.id)){
   const prior=result.records[i];
   assert.equal(record.criteria.H.evidence[0].artifact,16695128861);
   assert.deepEqual(record.pending,['G']);
   for(const k of Object.keys(prior.criteria))assert.deepEqual(record.criteria[k],prior.criteria[k]);
   for(const k of ['A','F'])assert.equal(record.criteria[k].score,3);
   assert.equal(record.content_hash,prior.content_hash);
   assert.equal(record.new_pass,0);
   continue;
  }
  if(!change){assert.deepEqual(record,result.records[i]);continue;}
  assert.equal(record.content_hash,change.content_hash);
  assert.equal(record.previous_hash,change.predecessor_hash);
  assert.equal(record.next,'REVIEW_BILATERAL_G');
  assert.deepEqual(record.pending,['G']);
  assert.equal(record.criteria.B.oracle_status,'VERIFIED');
  assert.deepEqual(Object.keys(record.criteria),[...'ABCDEFH']);
  assert.equal(record.criteria.H.evidence[0].content_hash,change.content_hash);
  assert.equal(record.criteria.H.evidence[0].artifact,16668974882);
  assert.equal(record.pc.node,'CE-03');
  assert.equal(record.pc.bridge,record.id.endsWith('028')?'Ósmosis y turgencia':'Transporte selectivo');
 }
 assert.equal(current.publication_authorized,false);
 assert.equal(current.new_pass,0);
 const mixed={rows:successors.rows.map(q=>q.id===successors.changes[0].id?canonical.rows.find(old=>old.id===q.id):q)};
 assert.throws(()=>recoverCurrentCellStudyCohort({projection:mixed}),/incomplete transfer cohort/);
 for(const change of successors.changes){
  const wrongKey={rows:successors.rows.map(q=>q.id===change.id?{...q,correct:(q.correct+1)%4}:q)};
  assert.throws(()=>recoverCurrentCellStudyCohort({projection:wrongKey}),/stale current cohort/);
 }
 console.log('ADM_CELL_CURRENT_COHORT '+JSON.stringify(current.counts));
});

test('CE-03 H only recovers matching browser evidence for the exact two successors',()=>{
 const projection=projectCellTransferSuccessors();
 const observe=observeCe03StudyH();
 const withDrift=observeCe03StudyH(path=>path==='src/main.js'
  ? Buffer.from('different Study interaction')
  : readFileSync(new URL('../'+path,import.meta.url)));
 for(const change of projection.changes){
  const item=projection.rows.find(row=>row.id===change.id);
  assert.equal(observe(item).score,3);
  assert.equal(observe({...item,correct:(item.correct+1)%4}),null);
  assert.equal(observe({...item,id:item.id+'-other'}),null);
  assert.equal(withDrift(item),null);
 }
});

test('CE-03 compares conditions and reconstructs conclusions without reading the key',()=>{
 const projection=projectCellReservedCompositionEvidence();
 const result=projectCellTransferSuccessors({projection});
 assert.equal(result.changes.length,2);
 const audit=auditIdentities(result.rows);
 assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 for(const [i,q] of result.rows.entries()){
  const old=projection.rows[i],change=result.changes.find(x=>x.id===q.id);
  if(!change){assert.deepEqual(q,old);continue;}
  assert.equal(q.objective,'CE-03');assert.equal(q.level,'intermedio');assert.equal(q.bankRole,'estudio');
  assert.equal(q.familyId,old.familyId);assert.equal(q.bankVersion,old.bankVersion+1);
  assert.equal(new Set(q.options).size,4);
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  let answer;
  if(q.prompt.includes('grupo P')){
   assert.match(q.prompt,/P permanece en un medio isotónico.*Q pasa a un medio hipertónico.*no atraviesan/);
   answer=/En P se mantiene la presión y en Q disminuye/;
  }else{
   const [r,s,r2,s2]=q.prompt.match(/\d+/g).map(Number);
   assert.ok(r>r2&&r2>0&&s===s2&&s>0);
   answer=/entrada de R disminuyó y la de S se mantuvo/;
  }
  assert.deepEqual(q.options.flatMap((v,j)=>answer.test(v)?[j]:[]),[q.correct]);
  assert.deepEqual(change.invalidated,[...'ABCDEFGH']);
  assert.notEqual(change.content_hash,change.predecessor_hash);
 }
 assert.throws(()=>projectCellTransferSuccessors({projection:result}),/stale transfer predecessor/);
 assert.equal(result.new_pass,0);assert.equal(result.publication_authorized,false);
});

test('Cell Study Pages receipt binds exact IDs and hashes and reopens on workflow or projection drift', () => {
 assertOtherPublicationDependencies();
 const current=recoverCurrentCellStudyCohort();
 const admitted=current.records.filter(row=>row.source==='EXACT_NATIVE_ADJUDICATION');
 assert.deepEqual(admitted.map(row=>row.id).sort(),receipt.rows.map(row=>row.id).sort());
 const queue=studyPublicationQueue();
 for(const row of admitted){
  assert.equal(queue(row),row.next);
  assert.throws(()=>queue({...row,content_hash:'0'.repeat(64)}),/foreign Study/);
  assert.throws(()=>queue({...row,publication:{}}),/unverified Study/);
  assert.throws(()=>queue({...row,next:'SUBMIT_NATIVE_ADJUDICATION'}),/inconsistent publication/);
 }
 const observe=observedCellStudyPages(receipt);
 const projectionDrift=observedCellStudyPages(receipt,path=>path==='scripts/publish-cell-study-pages.mjs'
  ?Buffer.from('different projection'):readDependency(path));
 const workflowDrift=observedCellStudyPages(receipt,path=>path===workflowPath
  ?Buffer.from('different workflow'):readDependency(path));
 for(const row of admitted){
  const historic=receipt.rows.find(entry=>entry.id===row.id);
  assert.equal(row.content_hash,historic.reviewed_content_hash);
  assert.equal(row.semantic_status,'REVIEW');
  if(workflowMatches){
   assert.equal(row.next,'PUBLICATION_OBSERVED');
   assert.equal(row.publication.checkout,receipt.checkout);
   assert.equal(row.publication.deployment,receipt.deployment);
   assert.equal(row.publication.published_content_hash,historic.content_hash);
   assert.deepEqual(observe(row),row.publication);
  }else{
   assert.equal(row.next,'RECONCILE_PUBLICATION');
   assert.equal(row.publication,null);
   assert.equal(observe(row),null);
  }
  assert.equal(observe({...row,content_hash:'0'.repeat(64)}),null);
  assert.equal(observe({...row,id:row.id+'-other'}),null);
  assert.equal(projectionDrift(row),null);
  assert.equal(workflowDrift(row),null);
 }
 assert.equal(current.new_pass,0);
 assert.equal(current.publication_authorized,false);
});
