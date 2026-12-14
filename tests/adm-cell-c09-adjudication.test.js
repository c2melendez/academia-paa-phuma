import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellC09Pages,receiptPath} from '../qa/certification/cell-c09-adjudication.mjs';

test('C09 publication uses the reviewed 146 Study and six reserved identities',()=>{
 const receipt=JSON.parse(readFileSync(new URL('../'+receiptPath,import.meta.url)));
 const invalid=structuredClone(receipt);
 invalid.decisions[0].reviewed_content_hash='0'.repeat(64);
 assert.throws(()=>prepareCellC09Pages(invalid),/cambió la adjudicación/);
 const current=prepareCellC09Pages(receipt);
 assert.equal(current.study.length,150);
 assert.equal(current.exam.length,6);
 assert.equal(receipt.decisions.filter(q=>q.bank_role==='estudio').length,146);
 assert.equal(receipt.published.length,4);
 assert.equal(receipt.full_exam_enabled,false);
 assert.equal(receipt.new_pass,0);
});
