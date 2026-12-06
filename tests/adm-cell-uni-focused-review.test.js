import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCellUniLocalPairs} from '../qa/certification/cell-uni-focused-review.mjs';
import {projectCellUniLocalRepair} from '../qa/certification/cell-uni-local-repair.mjs';
test('six exact local distinctions are bounded to reviewed peers, not full G',()=>{
 const result=reviewCellUniLocalPairs();assert.equal(result.records.length,6);assert.equal(result.new_pass,0);
 assert.equal(result.full_G_pending,6);assert.ok(result.records.every(q=>q.full_G_pending&&q.semantic_status==='REVIEW'&&q.comparisons.length>0&&q.reason.length>80));
 const stale=projectCellUniLocalRepair();stale.rows.find(q=>q.id==='adm-estudio-celula-basico-023').prompt+=' cambio';
 assert.throws(()=>reviewCellUniLocalPairs({projection:stale}),/stale local review identity/);
});
