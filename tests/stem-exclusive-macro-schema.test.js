import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combineExclusiveObservations,observeExclusiveIdentity} from '../qa/certification/exclusive-macro-observation.mjs';
import {exclusiveObservation} from '../qa/certification/exclusive-observation.mjs';
import {prepareCellPublication,observeCellPublication} from '../scripts/publish-cell-exclusive.mjs';
import {assertCellWorkflow} from '../qa/certification/cell-publication-e1.mjs';

function native(){
 const checkout='1'.repeat(40),p=prepareCellPublication();
 const CONTRACT=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
 const build={CONTRACT,EXCLUSIVE_BANK:p.bank,EXCLUSIVE_ADMISSIONS:p.admissions};
 const ops=exclusiveObservation(checkout,{EXCLUSIVE_BANK:p.old.bank,EXCLUSIVE_ADMISSIONS:p.old.admissions},p.old);
 const cell=observeCellPublication(build,p);
 const records=cell.records.map(r=>{
  const q=build.EXCLUSIVE_BANK.find(x=>x.id===r.id),a=build.EXCLUSIVE_ADMISSIONS.find(x=>x.id===r.id);
  return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,bank_role:r.bank_role,
   scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},criteria_revision:r.criteria_revision,
   semantic_status:r.semantic_status,oracle_status:r.oracle_status,scores:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,a.criteria[k].score])),
   publication:r.publication,teacher_status:r.teacher_status,empirical_status:r.empirical_status};
 });
 return {checkout,build,segments:[
  {scope:'MAT-ARIT-01',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',records:ops.records},
  {scope:'NATURALES-01',area:'naturales',topic:records[0].scope.topic,subtopic:'Célula',records}
 ]};
}

test('STEM DEP-07/08: native producers preserve exact admitted identities without exporting question payload',()=>{
 const {checkout,build,segments}=native(),report=combineExclusiveObservations(checkout,build,segments);
 assert.equal(report.semantic_pass,build.EXCLUSIVE_ADMISSIONS.length);
 assert.deepEqual(report.records,segments.flatMap(s=>s.records));
 assert.equal(report.new_pass,0);assert.equal(report.full_exam_enabled,false);
 assert.equal(report.contract_target,build.CONTRACT.total);
});

test('STEM DEP-07/08: reject injected payload, missing provenance fields and invalid reviewed-hash format',()=>{
 const {checkout,build,segments}=native();
 for(const mutate of [
  r=>{r.correct=0;},r=>{r.prompt='reserved';},r=>{r.options=['a','b'];},
  r=>{delete r.reviewed_content_hash;},r=>{r.reviewed_content_hash='invalid';},
  r=>{delete r.criteria_revision;},r=>{r.criteria_revision=' ';}
 ]){
  const copy=structuredClone(segments);mutate(copy[0].records[0]);
  assert.throws(()=>combineExclusiveObservations(checkout,build,copy),/exclusive observation field|reviewed content hash|criteria revision/);
 }
});

test('STEM DEP-07/08: reject duplicate legacy IDs rather than reporting a clean identity screen',()=>{
 const {build}=native();
 const q={...build.EXCLUSIVE_BANK[0],id:'legacy-only'};
 assert.throws(()=>observeExclusiveIdentity(build.EXCLUSIVE_BANK,[q,{...q}]),/duplicate legacy identity ID/);
 assert.equal(observeExclusiveIdentity(build.EXCLUSIVE_BANK,[]).legacy_inventory,0);
});
test('STEM DEP-07/08: matching publication copies cannot hide coercible provenance types',()=>{
 const {checkout,build,segments}=native();
 for(const field of ['checkout','render_deploy']){
  const b=structuredClone(build),s=structuredClone(segments),row=s[0].records[0];
  const a=b.EXCLUSIVE_ADMISSIONS.find(x=>x.id===row.id);
  const invalid=[a.publication[field]];
  a.publication[field]=invalid;row.publication[field]=structuredClone(invalid);
  assert.throws(()=>combineExclusiveObservations(checkout,b,s),/missing exclusive publication provenance/);
 }
 assert.equal(combineExclusiveObservations(checkout,build,segments).new_pass,0);
});

test('STEM-05: exact additive workflow revision preserves Cell E1 and unknown changes remain stale',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/deploy.yml',import.meta.url));
 assert.doesNotThrow(()=>assertCellWorkflow(workflow));
 assert.throws(()=>assertCellWorkflow(Buffer.concat([workflow,Buffer.from('\\n# unreviewed workflow change\\n')])),/Stale Cell E1 material dependency/);
});
