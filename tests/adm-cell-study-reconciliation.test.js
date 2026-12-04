import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reconcileCellStudyDossiers} from '../qa/certification/cell-study-reconciliation.mjs';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
const reader=p=>readFileSync(new URL('../'+p,import.meta.url));
test('150 current Cell Study dossiers recover A-F and candidate H individually, G remains pending',()=>{
 const r=reconcileCellStudyDossiers();
 assert.deepEqual(r.summary,{study:150,reused_exact:130,repaired_revalidated:20,verified_B:150,complete_A_F_H:150,hold_G:150,focused_G:11,new_pass:0});
 assert.equal(r.publication_authorized,false);
 assert.ok(r.records.every(d=>d.criteria.B.oracle_status==='VERIFIED'&&d.criteria.H.evidence[0].fixture_only&&d.criteria.G.status==='PARTIAL'&&d.pending.join('')==='G'&&d.semantic_status==='REVIEW'));
 console.log('ADM_CELL_STUDY_RECONCILED '+JSON.stringify(r.summary));
});
test('reject altered evidence, dependency, successor and duplicate ID without promoting Study',()=>{
 for(const target of ['qa/certification/evidence/ADM-cell-study-af-observed.json','qa/certification/evidence/ADM-cell-repaired-executed-h.json','qa/certification/evidence/ADM-cell-current-pair-equivalence.json','src/main.js','tests/adm-cell-repaired-oracle.test.js']){
  assert.throws(()=>reconcileCellStudyDossiers({read:p=>p===target?Buffer.concat([reader(p),Buffer.from('\n')]):reader(p)}),/stale/);
 }
 const p=projectCellRepairs(),q=p.rows.find(x=>x.bankRole==='estudio');
 const alter={...p,rows:p.rows.map(x=>x.id===q.id?{...x,prompt:x.prompt+' alterado'}:x)};
 assert.throws(()=>reconcileCellStudyDossiers({projection:alter}),/stale A-F/);
 const dup={...p,rows:p.rows.map((x,i)=>i===1?p.rows[0]:x)};
 assert.throws(()=>reconcileCellStudyDossiers({projection:dup}));
});
