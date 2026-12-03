import test from 'node:test';
import assert from 'node:assert/strict';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment.mjs';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
test('native Study projection selects 105 historical and 45 reviewed successors without granting PASS',()=>{
 const a=readNativeAdmissionSegment('MAT-ARIT-01','estudio');
 const p=prepareStudyC09Publication({admission:{...a,publication:null}});
 assert.equal(p.bank.length,150);assert.equal(p.retained.length,105);assert.equal(p.held.length,45);assert.equal(p.successors.length,45);assert.equal(p.new_pass,0);assert.equal(p.active_study_semantic_pass,105);assert.deepEqual(p.admissions,[]);
 const ids=new Set(p.bank.map(q=>q.id));
 assert.equal(ids.size,150);
 assert.ok(p.held.every(q=>!ids.has(q.id)));
 assert.ok(p.successors.every(q=>ids.has(q.id)&&q.semantic_status==='REVIEW'&&q.oracle_status==='VERIFIED'));
 assert.ok(prepareExclusivePublication().bank.every(q=>!ids.has(q.id)));
 assert.ok(p.capacity.every(q=>q.forms===5&&q.distinct===50));
});
test('reject decision hash drift and unrecognized publication receipt',()=>{
 const a=readNativeAdmissionSegment('MAT-ARIT-01','estudio');
 a.records[0].reviewed_content_hash='0'.repeat(64);
 assert.throws(()=>prepareStudyC09Publication({admission:a}),/Study decision identity/);
 const b=readNativeAdmissionSegment('MAT-ARIT-01','estudio');b.publication={claimed:true};
 assert.throws(()=>prepareStudyC09Publication({admission:b}),/Invalid Study publication provenance/);
});

test('observed production publication admits exactly 45 successors, preserves 105 and never counts held IDs',()=>{
 const p=prepareStudyC09Publication();
 assert.equal(p.active_study_semantic_pass,150);assert.equal(p.successor_semantic_pass,45);assert.equal(p.admissions.length,45);assert.equal(p.new_pass,0);
 assert.ok(p.successors.every(q=>q.semantic_status==='PASS_SEMANTIC'&&q.oracle_status==='VERIFIED'));
 assert.ok(p.admissions.every(q=>q.bank_role==='estudio'&&q.semantic_status==='PASS_SEMANTIC'&&q.oracle_status==='VERIFIED'));
 assert.ok(p.held.every(q=>!p.admissions.some(a=>a.id===q.id)));
 const a=readNativeAdmissionSegment('MAT-ARIT-01','estudio');
 a.publication.records[0].content_hash='0'.repeat(64);
 assert.throws(()=>prepareStudyC09Publication({admission:a}),/Study published identity or adjudication mismatch/);
 const b=readNativeAdmissionSegment('MAT-ARIT-01','estudio');b.publication.render.checkout='0'.repeat(40);
 assert.throws(()=>prepareStudyC09Publication({admission:b}),/Invalid Study publication provenance/);
});
