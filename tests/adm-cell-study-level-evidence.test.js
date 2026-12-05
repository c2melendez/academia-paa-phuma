import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellLevelSuccessors} from '../qa/certification/cell-study-level-evidence.mjs';
import {projectCellStudyLevelRepairs} from '../qa/certification/cell-study-level-repairs.mjs';
test('R241 recover eight exact R240 A-F and H records, no G transfer',()=>{
 const r=recoverCellLevelSuccessors();assert.equal(r.length,8);assert.ok(r.every(d=>d.pending.join('')==='G'));
 for(const path of ['qa/certification/evidence/ADM-cell-level-successors-executed.json','scripts/adm-cell-level-repair-live-screen.mjs'])assert.throws(()=>recoverCellLevelSuccessors({reader:p=>p===path?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}));
 const p=projectCellStudyLevelRepairs();assert.throws(()=>recoverCellLevelSuccessors({projection:{...p,rows:p.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale level cohort/);
 console.log('ADM_CELL_R241_RECOVERED_R240 '+JSON.stringify({ids:8,verified_B:8,observed_H:8,pending_G:8,new_pass:0}));
});
