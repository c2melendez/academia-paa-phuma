import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,taskHashes,simulatorScope} from '../scripts/phuma-pair-r53-compare.mjs';
const make=()=>({schema:1,scope:'MAT-ARIT-01',authority:'SCREEN_ONLY_NO_PASS',checkout:'a'.repeat(40),records:Array.from({length:450},(_,i)=>({id:'p'+i,decision:0,...taskHashes('Calcula '+(i+1)+' + 2')}))});
test('R54 detects exact and structural overlap without granting PASS',()=>{
 const p=make(),sim=[{id:'s1',prompt:'Calcula 1 + 2'},{id:'s2',prompt:'Calcula 999 + 2',candidateOnly:true}];
 const r=compare(p,sim);
 assert.equal(r.exact.length,1);
 assert.equal(r.structural.length,899);
 assert.equal(r.semantic_pass,0);
 assert.equal(r.exact[0].sim_id,'s1');
 assert.equal(r.structural.filter(x=>x.sim_state==='CANDIDATE').length,450);
});
test('R54 rejects incomplete or duplicate Play index',()=>{
 const p=make();p.records.pop();assert.throws(()=>compare(p,[]),/incomplete/);
 const q=make();q.records.push(q.records[0]);assert.throws(()=>compare(q,[]),/duplicate/);
});
test('R54 simulator scope preserves twelve isolated candidates',()=>{
 const rows=simulatorScope();
 assert.equal(rows.filter(q=>q.candidateOnly).length,12);
 assert.ok(rows.some(q=>!q.candidateOnly));
});
