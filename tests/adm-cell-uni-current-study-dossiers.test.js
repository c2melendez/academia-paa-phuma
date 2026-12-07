import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCurrentCellStudy} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('six current Study dossiers reopen exact A-F; uncertain inference stays partial and G/H remain pending',()=>{
 const r=reviewCurrentCellStudy();assert.deepEqual(r.summary,{ids:6,complete_A_F:5,partial_A_F:1,full_G_pending:6,current_H_pending:6,new_pass:0});
 for(const x of r.records){assert.equal(x.semantic_status,'REVIEW');assert.equal(x.decision,'COMPLETE_CRITERIA');assert.ok(x.pending.includes('G')&&x.pending.includes('H'));assert.equal(x.new_pass,0);}
 assert.deepEqual(r.records.find(q=>q.id.endsWith('intermedio-002')).pending,['B','D','G','H']);
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>reviewCurrentCellStudy({projection:stale}),/stale current study dossier/);
 console.log('ADM_CELL_UNI_CURRENT_STUDY_DOSSIERS '+JSON.stringify(r.summary));
});
