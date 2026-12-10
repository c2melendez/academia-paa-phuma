import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {localPreventive,bilateralOperations,historicalTransfers} from '../qa/certification/preventive-originality.mjs';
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
