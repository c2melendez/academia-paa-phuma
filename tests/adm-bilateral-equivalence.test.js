import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleSignals,compareCandidateFingerprints,PLAY_PIN} from '../scripts/phuma-pair-candidate-equivalence.mjs';
const q=(id,prompt,options=['0'])=>({id,prompt,options,area:'matematicas',topic:'Aritmética',subtopic:'Operaciones'});
const fixture=()=>({authority:'CANDIDATE_FINGERPRINTS_ONLY',checkout:PLAY_PIN,active:450,records:Array.from({length:12},(_,i)=>({id:'p'+i,previous_sha256:'a'.repeat(64),candidate_sha256:'b'.repeat(64),operands:visibleSignals('3×(□+4)')}))});
test('bilateral candidate comparison recognizes variable aliases and changed numeric structures',()=>{
 const p=fixture(),r=compareCandidateFingerprints(p,[q('a','Selecciona 3 × (x + 4)'),q('b','Elige una expresión',['8×(k+9)']),q('c','Solo texto')]);
 assert.equal(r.records.length,12);
 assert.deepEqual(r.records[0].signals.map(s=>[s.sim_id,s.exact_operands,s.structural_operands]),[['a',1,1],['b',0,1]]);
 assert.equal(r.semantic_pass,0);assert.equal(r.activation_authorized,false);
});
test('bilateral comparison rejects stale checkout, incomplete scope, duplicates and wrong subtopic',()=>{
 assert.throws(()=>compareCandidateFingerprints({...fixture(),checkout:'0'.repeat(40)},[q('a','3×(x+4)')]),/stale/);
 const p=fixture();p.records.pop();assert.throws(()=>compareCandidateFingerprints(p,[q('a','3×(x+4)')]),/stale/);
 assert.throws(()=>compareCandidateFingerprints(fixture(),[q('a','3×(x+4)'),q('a','3×(x+4)')]),/scope/);
 assert.throws(()=>compareCandidateFingerprints(fixture(),[{...q('a','3×(x+4)'),subtopic:'Otro'}]),/scope/);
});
