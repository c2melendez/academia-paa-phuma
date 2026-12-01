import test from 'node:test';import assert from 'node:assert/strict';import {BANK} from '../data/questionBank.js';import {projectR116,R116_SUCCESSORS} from '../data/disciplinaryR116Successors.js';import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';import {readSuccessorReview,assessSuccessor} from '../qa/certification/disciplinary-adjudication.mjs';
test('R125 individually adjudicates seven criteria on exact 17 successors and refuses predecessor/mutation',()=>{
 const review=readSuccessorReview();assert.equal(review.current,true);const entry=q=>({content_hash:digest(q),check_hash:fingerprint(q)}),map=new Map(projectR116(BANK).map(q=>[q.id,q]));let repairs=0;
 for(const {id} of R116_SUCCESSORS){const old=BANK.find(q=>q.id===id),q=map.get(id);assert.equal(assessSuccessor(old,entry(old),review),null);
 const d=assessSuccessor(q,entry(q),review);assert.deepEqual(Object.keys(d).sort(),[...'ABCDEFH']);assert.equal(d.B.oracle_status,'VERIFIED');assert.equal(d.H.status,'ASSESSED_SUFFICIENT');assert.equal(d.G,undefined);
 if(d.F.score===2)repairs++;const mutated={...q,prompt:q.prompt+'?'};assert.equal(assessSuccessor(mutated,entry(mutated),review),null);assert.equal(assessSuccessor(q,entry(q),{...review,current:false}).H,undefined);}
 assert.equal(repairs,6);console.log('ADM_R125_ADJUDICATION '+JSON.stringify({ids:17,criteria:119,repair_f:repairs,remaining_g:17,new_pass:0}));
});
