import test from 'node:test';
import assert from 'node:assert/strict';
import {readCM,verifyCM} from '../qa/certification/cm-c09.mjs';
import {preflightCM} from '../qa/certification/cm-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

test('CM · E1 en ambas direcciones, sin activar examen',()=>{
 const items=preflightCM(),e=readCM(),result=verifyCM(e,items);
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
  x=>x.play.identities[0].id=x.rows[0].id,x=>x.coverage[0].transfer='CM-T2',
  x=>x.play.identities[0].links[0][1]='CM-A2',x=>x.pages.paths_per_surface=707,
  x=>x.play.paths=4499,x=>x.quota.reference_forms.reverse(),x=>x.full_exam_enabled=true,x=>x.quota.per_level=6
 ]){
  const copy=structuredClone(e);mutate(copy);
  assert.throws(()=>verifyCM(copy,items));
 }
 assert.throws(()=>verifyCM(e,items.slice(1)));
});

test('CM · el oráculo conserva el significado tras una permutación y detecta dos soluciones',async()=>{
 const {inspectCM}=await import('../qa/certification/cm-bank.mjs');
 for(const q of preflightCM()){
  const key=inspectCM(q);
  const reverse={...q,options:q.options.slice().reverse(),optionExplanations:q.optionExplanations.slice().reverse(),correct:3-q.correct};
  assert.equal(inspectCM(reverse),key);
  const copy=structuredClone(q);copy.options[(q.correct+1)%4]=key;
  assert.throws(()=>inspectCM(copy));
 }
});

test('CM · rechazar un motivo que no explica la interpretación',async()=>{
 const {reviewCM}=await import('../qa/certification/cm-c09.mjs');
 for(const q of preflightCM()){
  reviewCM(q);
  const copy=structuredClone(q);
  copy.optionExplanations[(q.correct+1)%4]=q.explanation;
  assert.throws(()=>reviewCM(copy));
 }
});
