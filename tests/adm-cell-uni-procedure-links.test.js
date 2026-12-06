import test from 'node:test';
import assert from 'node:assert/strict';
import {cellProcedureLinks} from '../qa/certification/cell-uni-procedure-links.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('procedure links require exact current identities and do not convert shared objectives into PASS',()=>{
 const r=cellProcedureLinks();assert.equal(r.records.length+r.unmatched.length,20);
 assert.ok(r.records.length>=16,'too few native anchors verified');
 assert.ok(['CE-R2-APP-1','CE-R2-APP-5','CE-T3'].every(id=>r.records.some(q=>q.node===id&&q.status==='PROCEDURE_REVIEW')));
 assert.ok(r.records.every(q=>q.content_hash.length===64&&q.procedure&&q.limit&&q.new_pass===0));
 assert.deepEqual(r.gaps,[]);assert.ok(r.records.some(q=>q.node==='CE-R2-APP-0'));assert.ok(r.records.some(q=>q.node==='CE-T6-R4'));
 assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>cellProcedureLinks({projection:stale}),/stale procedure identity/);
});
