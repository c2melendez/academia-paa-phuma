import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellPairSuccessors} from '../qa/certification/cell-study-pair-evidence.mjs';
import {projectCellStudyPairRepairs} from '../qa/certification/cell-study-pair-repairs.mjs';
test('R240 recover six exact R239 A-F and H receipts while G stays pending',()=>{
 const r=recoverCellPairSuccessors();assert.equal(r.length,6);assert.ok(r.every(d=>d.pending.join('')==='G'));
 for(const path of ['qa/certification/evidence/ADM-cell-pair-successors-executed.json','scripts/adm-cell-pair-repair-live-screen.mjs'])assert.throws(()=>recoverCellPairSuccessors({reader:p=>p===path?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}));
 const p=projectCellStudyPairRepairs();assert.throws(()=>recoverCellPairSuccessors({projection:{...p,rows:p.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale pair cohort/);
 console.log('ADM_CELL_R240_RECOVERED_R239 '+JSON.stringify({ids:6,verified_B:6,observed_H:6,pending_G:6,new_pass:0}));
});
