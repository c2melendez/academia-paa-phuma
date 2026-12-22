import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {projectProportionsStudy} from '../scripts/export-revision-docente.mjs';
import {project,receipt} from '../qa/certification/proportions-release.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
const read=p=>JSON.parse(readFileSync('qa/certification/'+p));
test('Proporciones R3 | individual hashes, balanced quotas, no fallback or inherited PASS',async()=>{
 const contract=read('contracts/ADM-SIM-EXAM-001_v1.0.json');
 const study=projectProportionsStudy(prepareProportions().records.map(r=>r.live));
 const bank=project(contract,study,study);
 assert.equal(bank.length,24);
 await assert.rejects(prepareContractualPlan(bank,contract,[]),/Déficit/);
 assert.throws(()=>project(contract,[bank[0]],study));
 assert.throws(()=>project(contract,[],study.slice(1)));
 for(const [i,q] of bank.entries()){
  const items=read('proportions-release.json');
  items[i].options.reverse();
  assert.throws(()=>project(contract,[],study,items));
  const proof=structuredClone(receipt);
  proof.records[i].scores.H=2;
  assert.throws(()=>project(contract,[],study,undefined,proof));
  assert.equal(q.subtopic,'Proporciones');
 }
});


test('Proporciones C09 | published evidence is specific to marker, identity and all seven objectives',async()=>{
 const {reconcilePublishedExam,publication}=await import('../qa/certification/proportions-release.mjs');
 const study=projectProportionsStudy(prepareProportions().records.map(r=>r.live));
 const bank=project(read('contracts/ADM-SIM-EXAM-001_v1.0.json'),study,study);
 const {admissions,status}=reconcilePublishedExam(bank);
 assert.equal(status,'C09_CLOSED');
 assert.equal(admissions.length,24);
 assert.ok(admissions.every(a=>a.teacher_status==='PENDING'&&a.empirical_status==='NOT_RUN'));
 for(const change of [p=>p.pages.marker='0'.repeat(40),p=>p.ci.conclusion='failure',p=>p.rows.pop(),
  p=>p.rows[1]=p.rows[0],p=>p.coverage.pop(),p=>p.coverage[0].profiles[2].counts[2]=0,
  p=>p.coverage[1].transfer='PR-T1',p=>p.play.plan_sha256='0'.repeat(64),p=>p.pages.artifact++,
  p=>p.full_exam_enabled=true]){
  const altered=structuredClone(publication);change(altered);
  assert.throws(()=>reconcilePublishedExam(bank,altered));
 }
 for(const [i,q] of bank.entries()){
  const changed=structuredClone(bank);changed[i].correct=(q.correct+1)%4;
  assert.throws(()=>reconcilePublishedExam(changed));
 }
 await assert.rejects(prepareContractualPlan(bank,read('contracts/ADM-SIM-EXAM-001_v1.0.json'),admissions),/Déficit/);
});
