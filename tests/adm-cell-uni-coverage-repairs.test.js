import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
import {projectCellUniLocalRepair} from '../qa/certification/cell-uni-local-repair.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
test('coverage successors preserve reserved identities and original levels, keys and objective',()=>{
 const old=projectCellUniLocalRepair(),p=projectCellUniCoverageRepairs(),by=new Map(old.rows.map(q=>[q.id,q]));
 assert.equal(p.rows.length,168);assert.equal(p.coverage_changes.length,5);assert.equal(p.publication_authorized,false);
 const changed=p.rows.filter(q=>digest(q)!==digest(by.get(q.id)));assert.equal(changed.length,5);
 for(const q of changed){const o=by.get(q.id);assert.equal(q.level,o.level);assert.equal(q.objective,o.objective);assert.equal(q.correct,o.correct);assert.equal(q.semantic_status,'REVIEW');assert.equal(Object.keys(q.optionExplanations).length,4);}
 assert.ok(p.rows.filter(q=>q.bankRole==='simulacro').every(q=>digest(q)===digest(by.get(q.id))));
 const a=changed.find(q=>q.id.endsWith('intermedio-001')),b=changed.find(q=>q.id.endsWith('avanzado-026'));
 assert.equal(a.options[a.correct],'A muestra crecimiento individual sin aumento del número; B muestra proliferación aunque el volumen medio no aumente');
 const mito=72-24,otherB=60-mito;assert.equal(mito,48);assert.equal(otherB,12);assert.match(b.options[b.correct],/48 en ambos.*12 en B/);
 const stale=structuredClone(old);stale.rows[0].prompt+=' alterado';assert.throws(()=>projectCellUniCoverageRepairs({projection:stale}),/stale coverage identity/);
});
