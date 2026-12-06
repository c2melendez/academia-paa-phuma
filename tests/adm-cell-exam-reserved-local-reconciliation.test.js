import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
import {reconcileCellReservedLocalHolds} from '../qa/certification/cell-exam-reserved-local-reconciliation.mjs';
test('R248 three obsolete reserved pair holds resolve locally without changing questions or granting full G',()=>{
 const records=reconcileCellReservedLocalHolds();
 assert.equal(records.length,3);assert.equal(new Set(records.map(x=>x.id)).size,3);
 assert.ok(records.every(x=>x.local_hold_resolved&&x.full_G_pending&&x.semantic_status==='REVIEW'&&x.new_pass===0&&x.previous_peer_hash!==x.peer_hash));
 const p=projectCellStudyReservedRepairs(),old=projectCellRepairs();
 for(const d of records){
  assert.throws(()=>reconcileCellReservedLocalHolds({projection:{...p,rows:p.rows.map(q=>q.id===d.peer_id?old.rows.find(x=>x.id===q.id):q)}}),/stale current identity/);
  assert.throws(()=>reconcileCellReservedLocalHolds({projection:{...p,rows:p.rows.map(q=>q.id===d.id?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale current identity/);
 }
 console.log('ADM_CELL_R248_LOCAL_RESERVED '+JSON.stringify({reviewed:3,resolved:3,full_G_pending:3,new_pass:0,records}));
});
