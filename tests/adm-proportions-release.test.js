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
