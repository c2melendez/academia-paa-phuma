import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankItems,inspectRankDifficulty} from '../qa/certification/adm-arithmetic-rank-difficulty.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-F-observed.json',import.meta.url),'utf8'));

test('F evidence structure',()=>{
 assert.equal(evidence.criterion,'F');
 assert.equal(evidence.new_pass,0);
 assert.equal(evidence.records.length,290);
 assert.equal(new Set(evidence.records.map(r=>r.id)).size,290);
 assert.equal(evidence.monotonic_progression,true);
 assert.equal(evidence.levels.basico.count,90);
 assert.equal(evidence.levels.intermedio.count,100);
 assert.equal(evidence.levels.avanzado.count,100);
 assert.ok(evidence.levels.basico.mean_steps<evidence.levels.intermedio.mean_steps);
 assert.ok(evidence.levels.intermedio.mean_steps<evidence.levels.avanzado.mean_steps);
 for(const r of evidence.records){
  const qd=r.qualitative_difficulty;
  assert.ok(qd && Array.isArray(qd.inferences) && qd.inferences.length>0);
  assert.ok(Array.isArray(qd.conditions) && qd.conditions.length>0);
  assert.ok(Array.isArray(qd.representations) && qd.representations.length>0);
  assert.ok(Array.isArray(qd.common_error_patterns) && qd.common_error_patterns.length>0);
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(r.status,'REVIEW');
 }
});

test('F inspector monotonic',()=>{
 const r=inspectRankDifficulty(rankItems());
 assert.equal(r.monotonic,true);
 assert.equal(r.records.length,290);
 assert.equal(r.new_pass,0);
});

test('F qualitative rubric covers all families',()=>{
 const ids=new Set(rankItems().map(q=>q.familyId));
 const r=inspectRankDifficulty(rankItems());
 const covered=new Set(r.records.map(x=>x.family_id));
 assert.equal(covered.size,ids.size);
});