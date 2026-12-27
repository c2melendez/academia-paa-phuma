import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {localPreventive,bilateralOperations,historicalTransfers,stimulusIdentityIndex,buildPaaStimulusIndexes,classifyIdentityPair} from '../qa/certification/preventive-originality.mjs';
import {taskHashes,expressionSignals} from '../scripts/phuma-pair-r53-compare.mjs';
import {readFileSync} from 'node:fs';
const q=(id,prompt,extra={})=>({id,prompt,area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',...extra});
const candidate=(id,prompt,extra={})=>q(id,prompt,{candidateOnly:true,reviewStatus:'REVIEW',...extra});
test('preventive local separates exact hold, structural signal and same declared operation',()=>{
 const active=[q('a','Calcula 3 + 5',{familyId:'sum',operation:'sumar'}),q('b','Calcula 6 + 8',{familyId:'sum',operation:'sumar'})];
 const c=[candidate('x','Calcula 3 + 5',{familyId:'sum',operation:'sumar'}),candidate('y','Calcula 7 + 9',{familyId:'sum',operation:'sumar'})];
 const r=localPreventive(active,c);
 assert.equal(r.records[0].disposition,'HOLD_EXACT_DUPLICATE');
 assert.equal(r.records[1].disposition,'REVIEW_SIGNALS');
 assert.ok(r.records[1].signals.some(s=>s.kinds.includes('NUMERIC_SKELETON_REVIEW')));
 assert.deepEqual(r.family_concentrations.map(x=>[x.active,x.candidates]),[[2,2]]);
 assert.equal(r.semantic_pass,0);assert.equal(r.activation_authorized,false);
});
test('case-sensitive material identity keeps genetics distinctions as review, not exact duplicate',()=>{
 const scope={area:'naturales',topic:'Biología',subtopic:'Genética'};
 const r=localPreventive([q('a','Genotipo CC',scope)],[candidate('c','Genotipo cc',scope)]);
 assert.equal(r.records[0].disposition,'REVIEW_SIGNALS');
 assert.deepEqual(r.records[0].signals[0].kinds,['NORMALIZED_TASK_REVIEW']);
});
test('local screening rejects duplicate IDs and active candidate promotion',()=>{
 assert.throws(()=>localPreventive([q('x','a')],[candidate('x','b')]),/duplicate ID/);
 assert.throws(()=>localPreventive([q('a','a')],[q('b','b')]),/invalid isolation/);
});
test('bilateral preventive rejects stale pin and distinguishes compound structural overlap',()=>{
 const checkout='a'.repeat(40);
 const play={schema:1,scope:'MAT-ARIT-01',authority:'SCREEN_ONLY_NO_PASS',checkout,bank_revision:'ACTIVE_MANIFEST_R64',records:Array.from({length:450},(_,i)=>({id:'p'+i,decision:0,...taskHashes('Calcula '+(i+1)+' × 8 − 3 × 5'),content_sha256:'b'.repeat(64),r64_transfer:i<51,expression_signals:expressionSignals('Calcula '+(i+1)+' × 8 − 3 × 5')}))};
 assert.throws(()=>bilateralOperations(play,[candidate('x','Calcula 999 × 8 − 3 × 5')],'c'.repeat(40)),/stale/);
 const r=bilateralOperations(play,[candidate('x','Calcula 999 × 8 − 3 × 5')],checkout);
 assert.equal(r.records[0].expression_signals.length,450);
 assert.ok(r.records[0].expression_signals.every(x=>x.disposition==='REVIEW_COMPOUND'));
 assert.equal(r.semantic_pass,0);
});
test('actual isolated Sim cohorts all receive local and historical transfer screening',()=>{
 const candidates=candidateBank(),r=localPreventive(BANK,candidates);
 assert.equal(r.records.length,candidates.length);assert.equal(r.active,BANK.length);
 assert.ok(r.records.every(x=>x.semantic_status==='REVIEW'));
 const receipt=JSON.parse(readFileSync(new URL('../qa/certification/r71-play-transfer-fingerprints.json',import.meta.url)));
 const h=historicalTransfers(receipt,candidates);
 assert.equal(h.records.length,candidates.length);assert.equal(h.semantic_pass,0);
 console.log('ADM_PREVENTIVE_LOCAL '+JSON.stringify({active:r.active,candidates:r.candidates,exact_holds:r.records.filter(x=>x.disposition==='HOLD_EXACT_DUPLICATE').length,local_signal_ids:r.records.filter(x=>x.signals.length).length,unmapped:r.unmapped_candidate_families,historical_signals:h.records.filter(x=>x.signals.length).length}));
});

test('versioned stimulus index exposes separate visual and structural hashes without content',()=>{
 const item=q('index-1','Calcula 3 + 5',{familyId:'sum',visual:{type:'diagram',nodes:[1,2]},options:['8','9'],correct:0});
 const index=stimulusIdentityIndex({checkout:'a'.repeat(40),version:'test-stimulus-v1',items:[item]});
 assert.equal(index.checkout,'a'.repeat(40));assert.equal(index.version,'test-stimulus-v1');
 assert.equal(index.identity_revision,'d85040f0457a6411b3e1e9e44b42ed78d11ad4b6');
 assert.equal(index.records.length,1);assert.equal(index.records[0].visual_present,true);
 for(const field of ['stimulus_sha256','prompt_sha256','visual_sha256','structural_sha256'])assert.match(index.records[0][field],/^[a-f0-9]{64}$/);
 assert.equal(index.new_pass,0);assert.equal(JSON.stringify(index).includes(item.prompt),false);
});
test('PAA exports separate per-checkout question and game identity indexes without raw content',()=>{
 const question=q('question-index','Calcula 3 + 5',{familyId:'sum',visual:{type:'diagram',nodes:[1,2]},options:['8','9'],correct:0});
 const game={...q('game-index','Clasifica «sereno» respecto de «tranquilo»'),game:'clasificacion',choices:['Sinónimo','Antónimo']};
 const result=buildPaaStimulusIndexes({checkout:'b'.repeat(40),questionBank:[question],gameBank:[game]});
 assert.equal(result.checkout,'b'.repeat(40));
 assert.equal(result.identity_revision,'d85040f0457a6411b3e1e9e44b42ed78d11ad4b6');
 assert.equal(result.question_bank.version,'active-bank-v3');
 assert.equal(result.game_bank.version,'active-game-bank-v1');
 assert.equal(result.question_bank.records[0].visual_present,true);
 assert.equal(result.game_bank.records[0].visual_present,false);
 for(const index of [result.question_bank,result.game_bank]){
  assert.equal(index.checkout,'b'.repeat(40));
  assert.equal(index.new_pass,0);
  assert.ok(index.records[0].id);
  for(const field of ['stimulus_sha256','prompt_sha256','visual_sha256','structural_sha256'])assert.match(index.records[0][field],/^[a-f0-9]{64}$/);
 }
 const serialized=JSON.stringify(result);
 assert.equal(serialized.includes(question.prompt),false);
 assert.equal(serialized.includes(game.prompt),false);
 assert.equal(serialized.includes('Sinónimo'),false);
 assert.equal(serialized.includes('"correct":0'),false);
 assert.equal(result.new_pass,0);
});
test('versioned index separates material duplicate pairs from G candidates by ID',()=>{
 const a=q('pair-a','Calcula 3 + 5',{familyId:'sum',options:['8','9'],correct:0});
 const b={...a,id:'pair-b'};
 const permuted={...a,id:'pair-c',options:['9','8'],correct:1};
 const g=q('pair-g','Calcula 7 + 9',{familyId:'sum',options:['16','17'],correct:0});
 const index=stimulusIdentityIndex({checkout:'c'.repeat(40),version:'pair-review-v1',items:[a,b,permuted,g]});
 assert.equal(index.duplicate_pair_decisions.length,3);
 assert.equal(index.duplicate_pair_decisions.filter(x=>x.decision==='BLOCK_EXACT_DUPLICATE').length,1);
 assert.equal(index.duplicate_pair_decisions.filter(x=>x.decision==='BLOCK_OPTION_PERMUTATION').length,2);
 assert.equal(index.g_candidates.length,3);
 assert.ok(index.g_candidates.every(x=>x.decision==='ALLOW_PARAMETRIC_CONSOLIDATION_G'&&x.semantic_status==='REVIEW'));
 const serialized=JSON.stringify(index);
 for(const value of [a.prompt,g.prompt,'"8"','"9"','"16"','"17"'])assert.equal(serialized.includes(value),false,'raw identity value leaked: '+value);
 assert.equal(index.new_pass,0);
});
test('identity classifier separates material duplicates from valid G consolidation',()=>{
 const a=q('a','Calcula 3 + 5',{familyId:'sum',options:['8','9'],correct:0});
 const exact={...a,id:'b'};
 const permuted={...a,id:'c',options:['9','8'],correct:1};
 const g=q('d','Calcula 7 + 9',{familyId:'sum',options:['16','17'],correct:0});
 assert.equal(classifyIdentityPair(a,exact).decision,'BLOCK_EXACT_DUPLICATE');
 assert.equal(classifyIdentityPair(a,permuted).decision,'BLOCK_OPTION_PERMUTATION');
 const consolidation=classifyIdentityPair(a,g);
 assert.equal(consolidation.decision,'ALLOW_PARAMETRIC_CONSOLIDATION_G');
 assert.equal(consolidation.semantic_status,'REVIEW');
});

import {criterionDependencySnapshot} from '../qa/certification/criterion-impact.mjs';
import {createHash as hashIdentityDependency} from 'node:crypto';
test('7.11 fingerprints bilateral identity producers and transitive game sources without enabling reuse',()=>{
 const graph=criterionDependencySnapshot();
 assert.equal(graph.graph_complete,false);
 assert.equal(new Set(graph.paths).size,graph.paths.length);
 for(const file of ['data/gameM1Basic.js','data/gameM1Extended.js','qa/certification/preventive-originality.mjs','scripts/phuma-pair-r53-compare.mjs','scripts/phuma-pair-stem03-index.mjs']){
  assert.equal(graph.hashes[file],hashIdentityDependency('sha256').update(readFileSync(file)).digest('hex'));
 }
});
