import test from 'node:test';
import assert from 'node:assert/strict';
import {readAR,verifyAR} from '../qa/certification/ar-c09.mjs';
import {preflightAR} from '../qa/certification/ar-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

test('AR · E1 en ambas direcciones, sin activar examen',()=>{
 const items=preflightAR(),e=readAR(),result=verifyAR(e,items);
 assert.deepEqual([result.c09,result.study.length,result.exam.length,result.full_exam_enabled],['PASS',150,18,false]);
 const actual=new Map([...result.study,...result.exam].map(r=>[r.id,r]));
 for(const q of items){
  const row=actual.get(q.id);
  assert.equal(row.content_hash,digest(q));
  assert.equal(row.oracle_status,'VERIFIED');
  assert.equal(row.bank_role,q.bankRole);
  assert.equal(row.semantic_status,'PASS_SEMANTIC');
 }
 for(const mutate of [
  x=>x.play.identities.find(q=>q.links.length===2).links.pop(),x=>x.authority='wrong',x=>x.pages.marker='0'.repeat(40),x=>x.ci.conclusion='failure',x=>x.rows.pop(),
  x=>x.study_rows[0].dossier_sha256='0'.repeat(64),x=>x.play.identities.pop(),
  x=>x.play.identities[0].id=x.rows[0].id,x=>x.coverage[0].transfer='AR-T2',
  x=>x.play.identities[0].links[0][1]='AR-A2',x=>x.pages.paths_per_surface=671,
  x=>x.play.paths=3919,x=>x.quota.reference_forms.push(x.quota.reference_forms.shift()),x=>x.full_exam_enabled=true,x=>x.quota.per_level=4
 ]){
  const copy=structuredClone(e);mutate(copy);
  assert.throws(()=>verifyAR(copy,items));
 }
 assert.throws(()=>verifyAR(e,items.slice(1)));
});
