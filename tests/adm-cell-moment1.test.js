import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCellProposal} from '../scripts/adm-cell-moment1.mjs';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
test('Cell first moment 150/18 distinct candidate payloads and 15 strict study sessions',()=>{
 const p=prepareCellProposal();
 assert.equal(p.records.length,168);
 assert.equal(p.summary.new_pass,0);
 assert.equal(p.summary.exact_signals,0);
 assert.ok(p.records.every(r=>r.oracle_status==='PENDING_INDEPENDENT'&&r.decision==='REVIEW'));
 assert.ok(p.coverage.every(c=>c.distinct===50&&c.study_forms.length===5));
 assert.ok(cellStudyCandidates.every(q=>q.bankRole==='estudio'));
 assert.ok(cellExamCandidates.every(q=>q.bankRole==='simulacro'));
 assert.equal(new Set([...cellStudyCandidates,...cellExamCandidates].map(q=>q.id)).size,168);
});

import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
test('Cell proposed witness agrees on all visible answers, key order is balanced, and mutations are rejected',()=>{
 const candidates=[...cellStudyCandidates,...cellExamCandidates];
 assert.equal(verifyCellProposedWitness(candidates).length,168);
 for(const role of ['estudio','simulacro'])for(const level of ['basico','intermedio','avanzado']){
  const counts=[0,0,0,0];for(const q of candidates.filter(q=>q.bankRole===role&&q.level===level))counts[q.correct]++;
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
 }
 const changed=candidates.map((q,i)=>i===0?{...q,correct:(q.correct+1)%4}:q);
 assert.throws(()=>verifyCellProposedWitness(changed),/proposed key differs/);
 assert.throws(()=>verifyCellProposedWitness(candidates,()=>Buffer.from('changed')),/stale authored stimulus source/);
});

test('R3 reserved scope is 58 exact identities, with 21 new examples/decisions; historical counts unchanged',async()=>{
 const {cellReservedCount,screenPlayCellSuccessors}=await import('../scripts/adm-cell-moment1.mjs');
 assert.equal(cellReservedCount(undefined),31);
 assert.equal(cellReservedCount('CELL_R2_COMBINED_CANDIDATE'),37);
 assert.equal(cellReservedCount('CELL_R3_COMBINED_CANDIDATE'),58);
 assert.equal(cellReservedCount('CELL_R3_NATIVE_CANDIDATE'),64);
 const cell=Array.from({length:450},(_,i)=>({id:'p'+i,kind:i<75?'REPAIRED_CANDIDATE':i<84?'CE01_SUCCESSOR':'RETAINED_CANDIDATE',individual:[{},{}]}));
 assert.throws(()=>screenPlayCellSuccessors({revision:'CELL_R3_COMBINED_CANDIDATE',cell,reserved:Array(37).fill({})},[]),/37 !== 58/);
});

import {observeCellMoment2} from '../scripts/adm-cell-moment2.mjs';
test('native R3 rejects unexpected checkouts and synthetic overlays before comparison',()=>{
 assert.throws(()=>observeCellMoment2({revision:'CELL_R3_NATIVE_CANDIDATE',checkout:'0'.repeat(40)}),/unexpected Play checkout/);
 assert.throws(()=>observeCellMoment2({revision:'CELL_R3_NATIVE_CANDIDATE',checkout:'e6a618cc4880362b09589b3882ba45ff194e829d',successor_checkout:'e6a618cc4880362b09589b3882ba45ff194e829d'}),/native R3 must not claim synthetic overlay/);
});

test('native R3 rejects a legacy 58-stimulus screen even if every game ID is available',()=>{
 const cell=Array.from({length:450},(_,i)=>({id:'fixture-'+i,kind:i<75?'REPAIRED_CANDIDATE':i<84?'CE01_SUCCESSOR':'RETAINED_CANDIDATE',individual:[{},{}]}));
 assert.throws(()=>observeCellMoment2({revision:'CELL_R3_NATIVE_CANDIDATE',checkout:'e6a618cc4880362b09589b3882ba45ff194e829d',authority:'FINGERPRINTS_ONLY_NO_PASS',cell,reserved:Array.from({length:58},(_,i)=>({id:'r'+i}))}),/incomplete Repaso stimulus export/);
});
