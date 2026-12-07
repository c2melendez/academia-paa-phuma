import test from 'node:test';
import assert from 'node:assert/strict';
import {cellProcedureLinks,summarizeCellProcedureCoverage} from '../qa/certification/cell-uni-procedure-links.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('procedure links require exact current identities and do not convert shared objectives into PASS',()=>{
 const r=cellProcedureLinks();assert.equal(r.records.length+r.unmatched.length,21);
 assert.ok(r.records.length>=16,'too few native anchors verified');
 assert.ok(['CE-R2-APP-1','CE-R2-APP-5','CE-T3'].every(id=>r.records.some(q=>q.node===id&&q.status==='PROCEDURE_REVIEW')));
 assert.ok(r.records.every(q=>q.content_hash.length===64&&q.procedure&&q.limit&&q.new_pass===0));
 assert.deepEqual(r.gaps,[]);assert.ok(r.records.some(q=>q.node==='CE-R2-APP-0'));assert.ok(r.records.some(q=>q.node==='CE-T6-R4'));
 assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>cellProcedureLinks({projection:stale}),/stale procedure identity/);
});

test('all six repaired Study identities have a focal procedure association; CE-03 is bound to worked support',()=>{
 const projection=projectCellUniCoverageRepairs(),r=cellProcedureLinks({projection});
 const repaired=[...projection.changes,...projection.coverage_changes];
 assert.equal(repaired.length,6);
 for(const q of repaired)assert.ok(r.records.some(p=>p.id===q.id&&p.content_hash===q.content_hash&&p.status==='PROCEDURE_REVIEW'),q.id);
 const nodes=r.records.map(p=>({id:p.node,objective_ids:[p.objective]}));
 assert.throws(()=>cellProcedureLinks({projection,nodes}),/missing native CE-03 worked support/);
 const withSupport=nodes.map(n=>n.id==='CE-03'?{...n,worked_example_hash:'a'.repeat(64)}:n);
 assert.equal(cellProcedureLinks({projection,nodes:withSupport}).records.length,r.records.length);
});
test('reverse coverage cannot hide unlinked native IDs, including other levels and modalities',()=>{
 const p=cellProcedureLinks().records[0];
 const a={id:p.id,hash:p.content_hash,role:p.role,family:p.family,level:p.level,objective_ids:[p.objective]};
 const b={...a,id:'unlinked-sibling'},c={...a,id:'unlinked-game',role:'juegos',mode:'clasificar',level:'avanzado'};
 const r=summarizeCellProcedureCoverage([a,b,c],[p]);
 assert.equal(r.linked,1);assert.equal(r.total,3);assert.deepEqual(r.unlinked_ids,[b.id,c.id]);assert.equal(r.buckets.length,2);
 assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
 assert.throws(()=>summarizeCellProcedureCoverage([{...a,hash:'b'.repeat(64)}],[p]),/stale procedure association/);
 assert.throws(()=>summarizeCellProcedureCoverage([a,a],[p]),/duplicate forward identity/);
 assert.throws(()=>summarizeCellProcedureCoverage([{...a,level:'avanzado'}],[p]),/Expected values/);
});
