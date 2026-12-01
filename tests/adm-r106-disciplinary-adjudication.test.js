import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {readDisciplinaryReview,assessDisciplinary} from '../qa/certification/disciplinary-adjudication.mjs';
test('R106 exact individual decisions, no stale evidence on two repaired stimuli',()=>{
 const review=readDisciplinaryReview(),byId=new Map(BANK.map(q=>[q.id,q]));let b=0,d=0,e=0,h=0,repairs=0;
 assert.equal(review.current,true);
 for(const row of review.rows.values()){
  const q=byId.get(row.id);assert.ok(q);
  const current={content_hash:digest(q),check_hash:fingerprint(q)};
  const a=assessDisciplinary(q,current,review);
  if(row.repair){repairs++;assert.notEqual(current.content_hash,row.content_hash);assert.equal(a,null);continue;}
  assert.equal(a.B.oracle_status,'VERIFIED');b++;assert.equal(a.D.score,3);d++;assert.equal(a.E.score,3);e++;assert.equal(a.H.score,3);h++;
  assert.equal(assessDisciplinary({...q,prompt:q.prompt+' '},{content_hash:digest({...q,prompt:q.prompt+' '}),check_hash:fingerprint({...q,prompt:q.prompt+' '})},review),null);
  assert.equal(assessDisciplinary(q,current,{...review,current:false}).H,undefined);
 }
 assert.deepEqual({b,d,e,h,repairs},{b:30,d:30,e:30,h:30,repairs:2});
 assert.equal(byId.get('spanish-editorial-avanzado-12').options[0],'Los investigadores no hicieron otra cosa que revisar los documentos.');
 assert.equal(byId.get('spanish-editorial-avanzado-13').options[1],'Asimismo, el estudio midió detalladamente los efectos sociales.');
 console.log('ADM_R106_INDIVIDUAL '+JSON.stringify({b,d,e,h,repairs,new_pass:0}));
});
