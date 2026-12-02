import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,taskHashes,simulatorScope,expressionSignals} from '../scripts/phuma-pair-r53-compare.mjs';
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
test('R54 simulator scope preserves thirteen isolated candidates',()=>{
 const rows=simulatorScope();
 assert.equal(rows.filter(q=>q.candidateOnly).length,13);
 assert.ok(rows.some(q=>!q.candidateOnly));
});

test('R77 compares active symbolic expressions across visible wrappers and fails closed on stale scope',()=>{
 const p=make();p.bank_revision='ACTIVE_MANIFEST_R64';
 p.records=p.records.map((r,i)=>({...r,content_sha256:'b'.repeat(64),r64_transfer:i<51,expression_signals:expressionSignals('La expresión '+(i+1)+' × (8 − 3)')}));
 const result=compare(p,[{id:'s1',prompt:'¿Cuál es el valor de 1×[8-3]?'},{id:'s2',prompt:'Calcula 999 × (8 − 3).',candidateOnly:true}]);
 assert.equal(result.r64_transfers,51);assert.equal(result.expressionExact.length,1);assert.equal(result.expressionStructural.length,899);assert.equal(result.semantic_pass,0);
 assert.equal(result.expressionExact[0].play_id,'p0');assert.equal(result.expressionExact[0].sim_id,'s1');
 const bad={...p,records:p.records.map((r,i)=>i===0?{...r,r64_transfer:false}:r)};
 assert.throws(()=>compare(bad,[]),/active revision evidence/);
});

test('R78 preserves shared operands separately from compound expressions',()=>{
 const p=make();p.bank_revision='ACTIVE_MANIFEST_R64';
 p.records=p.records.map((r,i)=>({...r,content_sha256:'b'.repeat(64),r64_transfer:i<51,expression_signals:expressionSignals(i===0?'La raíz es 1/2.':i===1?'Saldo −11.':'Calcula '+(i+1)+' × 8 − 3 × 5')}));
 const result=compare(p,[{id:'fraction',prompt:'Se extrae 1/2 del contenido.'},{id:'signed',prompt:'Saldo inicial −35.'},{id:'compound',prompt:'Calcula 999 × 8 − 3 × 5.'}]);
 assert.equal(result.signalDetails.length,450);
 assert.equal(result.signalDetails.filter(x=>x.disposition==='REVIEW_OPERAND_CONTEXT').length,2);
 assert.equal(result.signalDetails.find(x=>x.sim_id==='fraction').match,'EXACT');
 assert.equal(result.signalDetails.find(x=>x.sim_id==='signed').match,'STRUCTURAL');
 assert.equal(result.signalDetails.filter(x=>x.disposition==='REVIEW_COMPOUND').length,448);
 assert.equal(result.semantic_pass,0);
});
