import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reconcileCellStudyDossiers,reviewCellStudyFocusedG,projectCellStudyFocusedRepairs} from '../qa/certification/cell-study-reconciliation.mjs';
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

test('R233 repairs only six held Study identities and preserves all reserved and unaffected payloads',()=>{
 const p=projectCellRepairs(),r=projectCellStudyFocusedRepairs();
 assert.deepEqual(r.summary,{study:150,simulacro:18,changed:6,unchanged_study:144,unchanged_exam:18,full_G_pending:150,new_pass:0});
 assert.equal(r.publication_authorized,false);
 const changes=new Map(r.changes.map(x=>[x.id,x]));
 const expected=new Map([
 ['intermedio-035','Respiración aerobia mitocondrial'],
 ['intermedio-045','Una célula de raíz de origen vegetal confirmado sin cloroplastos, verificado estructuralmente'],
 ['avanzado-006','La síntesis de esa proteína depende de la maquinaria ribosomal añadida; no se demuestra multiplicación viral completa'],
 ['avanzado-020','Solo Y delimita el compartimento nuclear; X delimita la célula completa'],
 ['avanzado-030','El aporte respiratorio requiere sustrato utilizable además de oxígeno; el ensayo no mide otras fuentes celulares de ATP'],
 ['avanzado-045','Limitar la conclusión al tejido analizado y examinar otros tejidos antes de generalizar a toda la planta']
 ].map(([s,a])=>['adm-estudio-celula-'+s,a]));
 for(const [i,q] of r.rows.entries()){
  const old=p.rows[i],c=changes.get(q.id);
  assert.equal(q.id,old.id);
  if(!expected.has(q.id)){assert.deepEqual(q,old);assert.equal(c,undefined);continue;}
  assert.ok(c);assert.notEqual(c.content_hash,c.predecessor_hash);
  assert.deepEqual(c.invalidated,[...'ABCDEFGH']);assert.equal(c.decision,'REVIEW');
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,old.level);assert.equal(q.objective,old.objective);
  assert.equal(q.correct,old.correct);assert.equal(q.options[q.correct],expected.get(q.id));
  assert.equal(q.bankVersion,old.bankVersion+1);assert.equal(q.candidateOnly,true);
  assert.equal(new Set(q.options).size,4);assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.ok(q.options.every((_,j)=>q.optionExplanations[j]?.trim()));
  assert.notEqual(q.prompt,old.prompt);
 }
 assert.equal(changes.size,expected.size);
 assert.equal(new Set(r.rows.map(q=>q.prompt.normalize('NFC').trim())).size,168);
 // Old executed receipts cannot certify the new stimulus.
 assert.throws(()=>reconcileCellStudyDossiers({projection:r}),e=>e.code==='ERR_ASSERTION'&&e.actual===6&&e.expected===20);
 // Preserve the original lineage metadata to reach the actual identity gate.
 assert.throws(()=>reconcileCellStudyDossiers({projection:{...p,rows:r.rows}}),/stale A-F|stale H/);
 console.log('ADM_CELL_STUDY_FOCUSED_REPAIR '+JSON.stringify(r.summary));
});
