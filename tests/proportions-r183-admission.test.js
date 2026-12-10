import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
const path=new URL('../qa/certification/evidence/ADM-R183-proportions-AGH-observed.json',import.meta.url);
test('R183 consumes all 150 exact AG and H receipts using native index; proposes activation only',()=>{
 const r=prepareProportions();
 assert.equal(r.records.length,150);assert.equal(new Set(r.records.map(x=>x.id)).size,150);assert.equal(r.new_pass,0);
 for(const x of r.records){assert.equal(x.pending.length,0);assert.equal(x.oracle_status,'VERIFIED');assert.equal(x.semantic_status,'REVIEW');assert.equal(Object.keys(x.criteria).sort().join(''),'ABCDEFGH');assert.ok(Object.values(x.criteria).every(v=>v.score===3));assert.ok(!x.live.candidateOnly&&!x.live.reviewStatus);assert.notEqual(x.live_content_hash,x.reviewed_content_hash);}
 console.log('ADM_R183 '+JSON.stringify({ids:r.records.length,complete_AH:r.records.length,activation_proposed:r.records.length,new_pass:r.new_pass}));
});
test('R183 rejects changed hashes, missing H and stale dependency',()=>{
 for(const mutate of [e=>{e.records[0].content_hash='0'.repeat(64)},e=>{e.records[0].browser.study_paths=3},e=>{e.records[0].criteria.G.evidence.local_exact=['duplicate']},e=>{e.git_blob_dependencies['src/main.js']='0'.repeat(40)}]){
 const e=JSON.parse(readFileSync(path));mutate(e);assert.throws(()=>prepareProportions({evidence:e}));
 }
});
