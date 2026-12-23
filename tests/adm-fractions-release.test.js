import test from 'node:test';
import assert from 'node:assert/strict';
import {fractionBatch} from '../qa/certification/fractions-release.mjs';

test('Fracciones E0 retains the exact reviewed public versions',()=>{
 const batch=fractionBatch();
 assert.equal(batch.length,24);
 for(const q of batch){
  assert.ok(q.explanation && q.optionExplanations[q.correct]);
  assert.ok(!('criteria' in q || 'dossier' in q || 'semantic_status' in q));
  for(const delta of [{correct:(q.correct+1)%4},{explanation:'otra'},{dossier:{}},{level:'otro'}]){
   assert.throws(()=>fractionBatch(batch.map(x=>x===q?{...q,...delta}:x)));
  }
 }
 assert.throws(()=>fractionBatch(batch.slice(1)));
 assert.throws(()=>fractionBatch([...batch.slice(1),batch[1]]));
});

import {fractionAdmissions} from '../qa/certification/fractions-release.mjs';
test('E1 replays without archives and rejects changed public feedback or a missing ID',()=>{
 const items=fractionBatch();
 const teacher=items.map(q=>({...q,role:'simulacro',hash:digest(q)}));
 const records=fractionAdmissions(items,teacher);
 assert.equal(new Set(records.map(r=>r.id)).size,24);
 assert.ok(records.every(r=>r.semantic_status==='PASS_SEMANTIC'&&r.teacher_status==='PENDING'));
 assert.throws(()=>fractionAdmissions(items,teacher.slice(1)));
 assert.throws(()=>fractionAdmissions(items,[...teacher,teacher[0]]));
 for(const q of teacher){
  const changed=teacher.map(x=>x===q?{...q,correct:(q.correct+1)%4}:x);
  assert.throws(()=>fractionAdmissions(items,changed));
 }
});
import {digest} from '../qa/certification/incremental-index.mjs';
