import test from 'node:test';
import assert from 'node:assert/strict';
import {cellProcedureLinks,summarizeCellProcedureCoverage,reviewCellV111Parity} from '../qa/certification/cell-uni-procedure-links.mjs';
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

test('v1.11 requires an exact content and taught bridge witness per focal ID; form analogy is not a PASS',()=>{
 const projection=projectCellUniCoverageRepairs(),links=cellProcedureLinks({projection}).records;
 const specs=[['modification','CE-03','foundation'],['growth','CE-01','rule'],['tissue','CE-01','rule'],['fraction','CE-03','rule'],['separate','CE-03','rule'],['balance','CE-03','example']];
 const support=specs.map(([id,objective,key])=>({id,objective,bridge_id:objective+'-UNI-'+key,hash:'a'.repeat(64)}));
 const delta=support.map(x=>({id:x.bridge_id,objective:x.objective,hash:x.hash}));
 const input={projection,links,support,delta,play_checkout:'f59e3e9c15eca7a36662b4447009d7dc54c87831'};
 const r=reviewCellV111Parity(input);assert.equal(r.pc_candidate_support,6);assert.equal(r.pf_analogue,3);assert.equal(r.pf_depth_review,3);assert.equal(r.new_pass,0);assert.equal(r.c09,'REVIEW');
 assert.ok(r.records.every(x=>x.pc.status==='CANDIDATE_SUPPORT_REVIEW'&&x.pf.physical_page===x.pf.printed_page+1));
 const stale=structuredClone(support);stale[0].hash='b'.repeat(64);assert.throws(()=>reviewCellV111Parity({...input,support:stale}),/stale taught support/);
 assert.throws(()=>reviewCellV111Parity({...input,links:links.filter(x=>!x.id.endsWith('basico-023'))}),/missing procedure link/);
 assert.throws(()=>reviewCellV111Parity({...input,play_checkout:'0'.repeat(40)}));
});

test('v1.11 reserved Operations: 24 exact cases, two procedure gaps and four form depth reviews, no PASS',async()=>{
 const {reviewOperationsV111Parity}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {operationsExamCandidates}=await import('../data/operationsExamCandidates.js');
 const by=new Map();const entries=[["OP-01","A11","A12"],["OP-01","A3","A2"],["OP-02","A1","A18"],["OP-02","A7","A19"],["OP-03","A5","A14"],["OP-03","A16","A23-R5"],["OP-04","A6","A9"],["OP-04","A20","A12"],["OP-01","A13","A11"],["OP-01","A3","A13"],["OP-02","A18","A19"],["OP-02","A19","A7"],["OP-03","A14","A5"],["OP-03","A25-R5","A16"],["OP-04","A6","A9"],["OP-04","A9","A20"],["OP-01","A13","A3"],["OP-01","A13","A12"],["OP-02","A18","A7"],["OP-02","A19","A18"],["OP-03","A8","A14"],["OP-03","A25-R5","A23-R5"],["OP-04","A6","A9"],["OP-04","A20","A9"]];
 for(const [objective,...ids] of entries)for(const id of ids){const n=by.get(id)??{id,objective_ids:[],hash:'a'.repeat(64)};if(!n.objective_ids.includes(objective))n.objective_ids.push(objective);by.set(id,n);}
 const input={bank:operationsExamCandidates,support:[...by.values()],play_checkout:'f59e3e9c15eca7a36662b4447009d7dc54c87831'};
 const r=reviewOperationsV111Parity(input);assert.equal(r.records.length,24);assert.equal(r.pc_candidate_support,22);assert.equal(r.pc_gap,2);assert.equal(r.pf_analogue,20);assert.equal(r.pf_depth_review,4);assert.equal(r.new_pass,0);
 const stale=structuredClone(input.bank);stale[0].prompt+=' alterado';assert.throws(()=>reviewOperationsV111Parity({...input,bank:stale}),/stale reserved stimulus/);
 assert.throws(()=>reviewOperationsV111Parity({...input,support:input.support.filter(x=>x.id!=='A11')}),/missing native taught node/);
 const options=structuredClone(input.bank);options[0].options.reverse();assert.throws(()=>reviewOperationsV111Parity({...input,bank:options}),/stale reserved alternatives/);
});
