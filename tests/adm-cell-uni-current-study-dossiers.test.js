import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCurrentCellStudy,recoverCurrentStudyH} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('six current Study dossiers reopen exact A-F; tissue inference is bounded and G/H remain pending',()=>{
 const r=reviewCurrentCellStudy();assert.deepEqual(r.summary,{ids:6,complete_A_F:6,partial_A_F:0,full_G_pending:6,current_H_pending:1,current_H_compatible:5,new_pass:0});
 for(const x of r.records){assert.equal(x.semantic_status,'REVIEW');assert.equal(x.decision,'COMPLETE_CRITERIA');assert.ok(x.pending.includes('G'));assert.equal(x.new_pass,0);}
 assert.equal(recoverCurrentStudyH().filter(x=>x.current).length,5);
 assert.deepEqual(r.records.find(q=>q.id.endsWith('intermedio-002')).pending,['G','H']);
 const muscle=projectCellUniCoverageRepairs().rows.find(q=>q.id.endsWith('intermedio-002')&&q.bankRole==='estudio');
 assert.ok(!muscle.options[muscle.correct].includes('coordinada'));
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>reviewCurrentCellStudy({projection:stale}),/stale current study dossier/);
 console.log('ADM_CELL_UNI_CURRENT_STUDY_DOSSIERS '+JSON.stringify(r.summary));
});
