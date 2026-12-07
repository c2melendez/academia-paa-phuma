import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCurrentCellStudy,recoverCurrentStudyH,recoverCurrentStudyHContinuation,recoverCurrentStudyGScreen} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('six current Study dossiers reopen exact A-F; tissue inference is bounded, all H current, G remains pending',()=>{
 const r=reviewCurrentCellStudy();assert.deepEqual(r.summary,{ids:6,complete_A_F:6,partial_A_F:0,full_G_pending:6,current_H_pending:0,current_H_compatible:6,new_pass:0});
 for(const x of r.records){assert.equal(x.semantic_status,'REVIEW');assert.equal(x.decision,'COMPLETE_CRITERIA');assert.ok(x.pending.includes('G'));assert.equal(x.new_pass,0);}
 assert.equal(recoverCurrentStudyH().filter(x=>x.current).length,5);
 assert.equal(recoverCurrentStudyHContinuation().filter(x=>x.current).length,6);
 assert.deepEqual(r.records.find(q=>q.id.endsWith('intermedio-002')).pending,['G']);
 assert.ok(r.records.every(q=>q.pending.join('')==='G'));
 const renewed=recoverCurrentStudyHContinuation();assert.equal(renewed.find(x=>x.id.endsWith('intermedio-002')).criterion.evidence[0].artifact,16019978149);assert.ok(renewed.filter(x=>!x.id.endsWith('intermedio-002')).every(x=>x.criterion.evidence[0].artifact===16018213471));
 const muscle=projectCellUniCoverageRepairs().rows.find(q=>q.id.endsWith('intermedio-002')&&q.bankRole==='estudio');
 assert.ok(!muscle.options[muscle.correct].includes('coordinada'));
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>reviewCurrentCellStudy({projection:stale}),/stale current study dossier/);
 console.log('ADM_CELL_UNI_CURRENT_STUDY_DOSSIERS '+JSON.stringify(r.summary));
});

test('reuses exact observed G screen without converting zero signals into material PASS',()=>{
 const r=recoverCurrentStudyGScreen();assert.equal(r.length,6);
 for(const x of r){assert.equal(x.criterion.status,'PARTIAL');assert.equal(x.criterion.score,null);assert.equal(x.criterion.evidence[0].compared,697);assert.equal(x.criterion.evidence[0].artifact,16030843346);}
 const dossiers=reviewCurrentCellStudy();for(const x of dossiers.records){assert.deepEqual(x.criteria.G,r.find(q=>q.id===x.id).criterion);assert.ok(x.pending.includes('G'));}
});
test('rejects altered G screen identity, stale focal payload and fabricated counts',async()=>{
 const {readFileSync}=await import('node:fs');
 const receipt=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-cell-uni-current-study-g-screen.json',import.meta.url),'utf8'));
 for(const mutate of [r=>r.records[0].hash='a'.repeat(64),r=>r.records[0].compared=698,r=>r.records[0].signals=[{}],r=>r.records[0].new_pass=1,r=>r.records[1]=r.records[0],r=>r.artifact=1]){
  const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>recoverCurrentStudyGScreen({receipt:bad}));
 }
 const projection=structuredClone(projectCellUniCoverageRepairs());projection.rows[0].prompt+=' alterado';assert.throws(()=>recoverCurrentStudyGScreen({projection}),/stale current Study G scope/);
});
