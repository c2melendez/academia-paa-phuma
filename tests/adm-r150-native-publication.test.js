import test from 'node:test';import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {activateReviewedR128,readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {simBatches} from '../qa/certification/production-batches.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
test('R150 exact production reconciliation never promotes missing publication or stale payload',()=>{
 const a=readActivation(),rows=activateReviewedR128(a),live=[...BANK,...rows.map(r=>r.live)],pending={...a};delete pending.publication;
 const p=reconcileR128Publication(pending,live);assert.equal(p.semantic_pass,0);assert.equal(p.activated,150);assert.equal(p.inventory,BANK.length+150);assert.ok(p.records.every(r=>r.semantic_status==='REVIEW'));
 assert.throws(()=>reconcileR128Publication(pending,live.slice(0,-1)),/payload mismatch/);
 assert.throws(()=>reconcileR128Publication(pending,[...live,live[0]]),/duplicate production ID/);
 const changed=live.map(q=>q.id===rows[0].id?{...q,explanation:'altered'}:q);assert.throws(()=>reconcileR128Publication(pending,changed),/payload mismatch/);
 assert.throws(()=>reconcileR128Publication({...pending,publication:{authority:'E1_NATIVE_PUBLICATION_VERIFIED',repository:a.repository,checkout:'1'.repeat(40),ci:{conclusion:'success'},render:{status:'live'}}},live),/provenance/);
});
test('R150 complete native dossiers route to admission, not empty criterion review',()=>{
 const q={id:'fixture',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',familyId:'fixture'};
 const h=digest(q),e={id:q.id,content_hash:h,semantic_status:'REVIEW'},d={id:q.id,content_hash:h,semantic_status:'REVIEW',decision:'SUBMIT_NATIVE_ADJUDICATION',pending:[],insufficient:[]};
 const p=simBatches({entries:[e],semanticPromotionAuthorized:false},{records:[d],authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0},[q]);assert.equal(p.batches[0].stage,'SUBMIT_NATIVE_ADJUDICATION');assert.deepEqual(p.batches[0].criteria,[]);assert.equal(p.new_pass,0);
});
