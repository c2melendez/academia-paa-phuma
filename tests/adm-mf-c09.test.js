import test from 'node:test';
import assert from 'node:assert/strict';
import {readMF,verifyMF} from '../qa/certification/mf-c09.mjs';
import {preflightMF} from '../qa/certification/mf-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

test('MF · E1 en ambas direcciones, sin activar examen',()=>{
 const items=preflightMF(),e=readMF(),result=verifyMF(e,items);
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
  x=>x.authority='wrong',x=>x.pages.marker='0'.repeat(40),x=>x.ci.conclusion='failure',x=>x.rows.pop(),
  x=>x.study_rows[0].dossier_sha256='0'.repeat(64),x=>x.play.identities.pop(),
  x=>x.play.identities[0].id=x.rows[0].id,x=>x.coverage[0].transfer='MF-T2',
  x=>x.play.identities[0].links[0][1]='MF-A2',x=>x.pages.paths_per_surface=707,
  x=>x.play.paths=4369,x=>x.quota.reference_forms.push(x.quota.reference_forms.shift()),x=>x.full_exam_enabled=true,x=>x.quota.per_level=4
 ]){
  const copy=structuredClone(e);mutate(copy);
  assert.throws(()=>verifyMF(copy,items));
 }
 assert.throws(()=>verifyMF(e,items.slice(1)));
});

test('MF · el oráculo conserva el significado tras una permutación y detecta dos soluciones',async()=>{
 const {inspectMF}=await import('../qa/certification/mf-bank.mjs');
 for(const q of preflightMF()){
  const key=inspectMF(q);
  const reverse={...q,options:q.options.slice().reverse(),optionExplanations:q.optionExplanations.slice().reverse(),correct:3-q.correct};
  assert.equal(inspectMF(reverse),key);
  const copy=structuredClone(q);copy.options[(q.correct+1)%4]=key;
  assert.throws(()=>inspectMF(copy));
 }
});

test('MF · rechazar un motivo que no explica la interpretación',async()=>{
 const {reviewMF}=await import('../qa/certification/mf-c09.mjs');
 for(const q of preflightMF()){
  reviewMF(q);
  const copy=structuredClone(q);
  copy.optionExplanations[(q.correct+1)%4]=q.explanation;
  assert.throws(()=>reviewMF(copy));
 }
});
