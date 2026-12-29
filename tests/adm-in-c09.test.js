import test from 'node:test';
import assert from 'node:assert/strict';
import {readIN,verifyIN} from '../qa/certification/in-c09.mjs';
import {preflightIN} from '../qa/certification/in-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

test('IN · E1 en ambas direcciones, sin activar examen',()=>{
 const items=preflightIN(),e=readIN(),result=verifyIN(e,items);
 assert.deepEqual([result.c09,result.study.length,result.exam.length,result.full_exam_enabled],['PASS',150,27,false]);
 const actual=new Map([...result.study,...result.exam].map(r=>[r.id,r]));
 for(const q of items){
  const row=actual.get(q.id);
  assert.equal(row.content_hash,digest(q));
  assert.equal(row.oracle_status,'VERIFIED');
  assert.equal(row.bank_role,q.bankRole);
  assert.equal(row.semantic_status,'PASS_SEMANTIC');
 }
 for(const mutate of [
  x=>x.pages.marker='0'.repeat(40),x=>x.ci.conclusion='failure',x=>x.rows.pop(),
  x=>x.study_rows[0].dossier_sha256='0'.repeat(64),x=>x.play.identities.pop(),
  x=>x.play.identities[0].id=x.rows[0].id,x=>x.coverage[0].transfer='IN-T2',
  x=>x.full_exam_enabled=true,x=>x.quota.per_level=7
 ]){
  const copy=structuredClone(e);mutate(copy);
  assert.throws(()=>verifyIN(copy,items));
 }
 assert.throws(()=>verifyIN(e,items.slice(1)));
});
