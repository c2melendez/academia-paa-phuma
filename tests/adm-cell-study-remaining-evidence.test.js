import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellRemainingSuccessors} from '../qa/certification/cell-study-remaining-evidence.mjs';
import {projectCellStudyRemainingPairs} from '../qa/certification/cell-study-remaining-pairs.mjs';
test('R242 recover fifteen R241 exact A-F/H observations, keep G pending',()=>{
 const r=recoverCellRemainingSuccessors();assert.equal(r.length,15);assert.ok(r.every(d=>d.pending.join('')==='G'&&d.new_pass===0));
 for(const path of ['qa/certification/evidence/ADM-cell-remaining-successors-executed.json','scripts/adm-cell-remaining-pair-live-screen.mjs'])assert.throws(()=>recoverCellRemainingSuccessors({reader:p=>p===path?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}));
 const p=projectCellStudyRemainingPairs();assert.throws(()=>recoverCellRemainingSuccessors({projection:{...p,rows:p.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale remaining cohort/);
 console.log('ADM_CELL_R242_RECOVERED_R241 '+JSON.stringify({ids:15,verified_B:15,observed_H:15,pending_G:15,new_pass:0}));
});
