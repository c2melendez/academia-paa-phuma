import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankItems,inspectRankDifficulty,loadScore} from '../qa/certification/adm-arithmetic-rank-difficulty.mjs';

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
 assert.ok(evidence.levels.basico.mean<evidence.levels.intermedio.mean);
 assert.ok(evidence.levels.intermedio.mean<evidence.levels.avanzado.mean);
});

test('F inspector monotonic',()=>{
 const r=inspectRankDifficulty(rankItems());
 assert.equal(r.monotonic,true);
 assert.equal(r.records.length,290);
 assert.equal(r.new_pass,0);
});

test('F load score finite',()=>{
 for(const q of rankItems()) assert.ok(Number.isFinite(loadScore(q)));
});