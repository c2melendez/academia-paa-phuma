import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellLiveScreen} from '../qa/certification/cell-study-live-g.mjs';
import {projectCellStudyFocusedRepairs} from '../qa/certification/cell-study-reconciliation.mjs';
test('R237 recovers live 168-identity screen and focal decisions without automatic G',()=>{
 const r=recoverCellLiveScreen();
 assert.deepEqual(r.summary,{screened:168,study:150,focused:6,distinct_focused:5,local_hold_pairs:1,held_ids:2,full_G_pending:150,new_pass:0});
 assert.deepEqual(r.held,['adm-estudio-celula-intermedio-031','adm-estudio-celula-intermedio-035']);
 assert.ok(r.decisions.every(d=>d.semantic_status==='REVIEW'&&d.new_pass===0&&d.comparisons.length>=2));
 console.log('ADM_CELL_LIVE_G_RECOVERED '+JSON.stringify(r.summary));
 for(const d of r.decisions)console.log('ADM_CELL_LIVE_FOCUSED_DECISION '+JSON.stringify(d));
});
test('R237 rejects stale source, restored workflow drift, or any revised identity',()=>{
 for(const path of ['qa/certification/evidence/ADM-cell-live-screen-observed.json','.github/workflows/r54-bilateral.yml','scripts/adm-cell-live-screen.mjs']){
  assert.throws(()=>recoverCellLiveScreen({reader:p=>p===path?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}));
 }
 const projection=projectCellStudyFocusedRepairs();
 assert.throws(()=>recoverCellLiveScreen({projection:{...projection,rows:projection.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale live cohort/);
});
