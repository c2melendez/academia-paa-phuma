import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reconcileCellStudyDossiers,reviewCellStudyFocusedG} from '../qa/certification/cell-study-reconciliation.mjs';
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

test('focused G resolves explicit pairs without granting semantic PASS or overlooking reserved risk',()=>{
 const r=reviewCellStudyFocusedG();
 assert.deepEqual(r.summary,{focused:11,distinct_pairs:5,held_reserved:3,held_levels:3,full_G_pending:150,new_pass:0});
 assert.equal(new Set(r.decisions.map(x=>x.id)).size,11);
 assert.ok(r.decisions.every(x=>x.semantic_status==='REVIEW'&&x.new_pass===0&&x.comparisons.length&&x.reason.trim()));
 assert.deepEqual(r.decisions.filter(x=>x.decision==='HOLD_RESERVED_CONFLICT').map(x=>x.id),['adm-estudio-celula-avanzado-006','adm-estudio-celula-avanzado-020','adm-estudio-celula-avanzado-030']);
 const original=projectCellRepairs();
 const altered={...original,rows:original.rows.map(x=>x.id==='adm-simulacro-celula-avanzado-001'?{...x,prompt:x.prompt+' alterado'}:x)};
 assert.throws(()=>reviewCellStudyFocusedG({projection:altered}),/stale reserved comparator/);
 console.log('ADM_CELL_STUDY_FOCUSED_G '+JSON.stringify(r.summary));
});
