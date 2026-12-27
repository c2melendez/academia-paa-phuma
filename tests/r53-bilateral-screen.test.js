import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,taskHashes,simulatorScope,expressionSignals} from '../scripts/phuma-pair-r53-compare.mjs';
import {createHash} from 'node:crypto';
import {canonicalPrompt,stimulusKey,structuralSignal} from '../src/certification/identity.js';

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

import {compareIdentity} from '../qa/certification/preventive-originality.mjs';
test('R54 indexes full stimulus and visual identity separately from G consolidation',()=>{
 const p=make();p.bank_revision='ACTIVE_MANIFEST_R64';p.identity_revision='d85040f0457a6411b3e1e9e44b42ed78d11ad4b6';
 const sha=s=>createHash('sha256').update(s).digest('hex');
 const q1={id:'s1',prompt:'Calcula 1 + 2',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',familyId:'sum',visual:{type:'diagram',version:1}};
 const q2={id:'s2',prompt:'Calcula 4 + 2',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',familyId:'sum',visual:q1.visual};
 const q3={id:'s3',prompt:'Calcula 7 + 2',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',familyId:'sum',visual:null};
 const identity=q=>({scope:JSON.stringify([q.area,q.topic,q.subtopic]),level_key:q.level,family:q.familyId,
  prompt_sha256:sha(canonicalPrompt([q.passage,q.prompt].filter(Boolean).join(' '))),
  visual_present:q.visual!==undefined&&q.visual!==null,visual_sha256:sha(JSON.stringify(q.visual??null)),
  stimulus_sha256:sha(stimulusKey(q)),structural_sha256:sha(String(structuralSignal({...q,familyId:q.familyId})??''))});
 const ids=[identity(q1),identity(q2),identity(q3)];
 p.records=p.records.map((r,i)=>({...r,content_sha256:'b'.repeat(64),r64_transfer:i<51,
  expression_signals:expressionSignals('Calcula '+(i+1)+' + 2'),
  ...(i===0?ids[0]:i===1?{...ids[2],stimulus_sha256:'c'.repeat(64),visual_present:false,visual_sha256:sha('null')}:{
   scope:ids[0].scope,level_key:'basico',family:null,prompt_sha256:sha('unused '+i),
   visual_present:false,visual_sha256:sha('null'),stimulus_sha256:sha('unused '+i),structural_sha256:sha('unused '+i)
  })}));
 const result=compareIdentity(p,[q1,q2,q3]);
 for(const [key,value] of Object.entries(compare(p,[q1,q2,q3])))assert.deepEqual(result[key],value);
 assert.throws(()=>compareIdentity(p,[q1,q1]),/duplicate Sim identity/);
 assert.equal(result.identity_index_complete,true);
 assert.equal(result.material_duplicate_pairs.some(x=>x.play_id==='p0'&&x.sim_id==='s1'),true);
 assert.equal(result.shared_visual_pairs.some(x=>x.play_id==='p0'&&x.sim_id==='s2'),true);
 assert.equal(result.g_candidates.some(x=>x.play_id==='p1'&&x.sim_id==='s3'&&x.decision==='ALLOW_PARAMETRIC_CONSOLIDATION_G'),true);
 assert.equal(result.semantic_pass,0);assert.equal(result.new_pass,0);assert.equal(result.reuse_authorized,false);
});
test('R54 refuses a claimed current identity revision with missing visual fingerprints',()=>{
 const p=make();p.bank_revision='ACTIVE_MANIFEST_R64';p.identity_revision='d85040f0457a6411b3e1e9e44b42ed78d11ad4b6';
 p.records=p.records.map((r,i)=>({...r,content_sha256:'b'.repeat(64),r64_transfer:i<51,expression_signals:expressionSignals('Calcula '+(i+1)+' + 2'),
  scope:'["matematicas","Aritmética","Operaciones"]',level_key:'basico',family:null,prompt_sha256:'c'.repeat(64),
  visual_present:false,visual_sha256:'d'.repeat(64),stimulus_sha256:'e'.repeat(64),structural_sha256:'f'.repeat(64)}));
 delete p.records[0].visual_sha256;
 assert.throws(()=>compareIdentity(p,[]),/incomplete Play stimulus\/visual identity index/);
});
