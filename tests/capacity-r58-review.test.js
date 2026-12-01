import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,candidateRows,review} from '../qa/certification/capacity-r58-review.mjs';
test('R58: individual references and repaired candidates bound to exact sources',()=>{
 const r=evaluate();assert.equal(r.reviewed,72);assert.equal(r.reference_matches,72);assert.equal(r.semantic_pass,0);assert.equal(r.repairs,24);
 assert.equal(r.records.filter(q=>q.kind==='CONTEXTUAL_ASSISTED_NOT_EXPERT').length,50);
 assert.equal(r.records.filter(q=>q.kind==='TEXTUAL_REFERENCE_ASSISTED').length,6);
 assert.equal(r.records.filter(q=>q.kind==='DISCIPLINARY_REFERENCE_ASSISTED').length,16);
 console.log('R62_INDIVIDUAL_REVIEW '+JSON.stringify({authority:r.authority,reviewed:r.reviewed,reference_matches:r.reference_matches,semantic_pass:r.semantic_pass,repairs:r.repairs,by_kind:Object.fromEntries([...new Set(r.records.map(x=>x.kind))].map(k=>[k,r.records.filter(x=>x.kind===k).length]))}));
});
test('R58: reject wrong key, duplicate option, stale source, promotion and missing ID',()=>{
 const clone=()=>structuredClone(candidateRows),mutate=()=>structuredClone(review);
 let a=clone();a[0].correct=(a[0].correct+1)%4;assert.throws(()=>evaluate(a),/reference\/key/);
 a=clone();a[0].options[1]=a[0].options[0];assert.throws(()=>evaluate(a),/alternatives/);
 assert.throws(()=>evaluate(candidateRows,review,()=>Buffer.from('changed')),/stale review/);
 let b=mutate();b.records[0].decision='PASS_SEMANTIC';assert.throws(()=>evaluate(candidateRows,b),/promotion/);
 b=mutate();b.records.pop();assert.throws(()=>evaluate(candidateRows,b),/cohort/);
 a=clone();a[0].candidateOnly=false;assert.throws(()=>evaluate(a),/authority/);
});

test('R59: reviewed source blobs alone cannot authorize a mutated in-memory candidate',()=>{
 for(const mutate of [q=>{q.prompt+=' ¿En otra situación?';},q=>{q.optionExplanations[(q.correct+1)%4]+=' Alteración.';},q=>{q.explanation+=' Alteración.';q.optionExplanations[q.correct]=q.explanation;},q=>{q.level=q.level==='basico'?'intermedio':'basico';}]){
  const rows=structuredClone(candidateRows);mutate(rows[0]);assert.throws(()=>evaluate(rows),/candidate content differs from reviewed source/);
 }
 assert.equal(evaluate(structuredClone(candidateRows)).reviewed,72);
});

test('R60: revised contextual decisions retain explicit references and REVIEW authority',()=>{const r=evaluate();for(const id of ['b05','b15','b20']){const full='adm-capacity-r57-'+id;assert.equal(r.records.find(x=>x.id===full).repair,'F5_CANDIDATE_REVISED');assert.equal(r.records.find(x=>x.id===full).decision,'REVIEW');assert.ok(review.records.find(x=>x.id===full).specific_review.startsWith('R60 F5:'));}assert.equal(r.semantic_pass,0);});

test('R61: seven disciplinary repairs retain references and REVIEW authority',()=>{const r=evaluate();for(const id of ['r55-n01','r55-n05','r55-n07','r56-s02','r56-s03','r56-s07','r56-s08']){const full='adm-capacity-'+id;const entry=r.records.find(x=>x.id===full);assert.equal(entry.repair,'F5_CANDIDATE_REVISED');assert.equal(entry.decision,'REVIEW');assert.ok(review.records.find(x=>x.id===full).specific_review.startsWith('R61 F5:'));}assert.equal(r.semantic_pass,0);});

test('R63: two reading groups with six independent section-specific decisions retain REVIEW',()=>{const rows=candidateRows.filter(q=>/^adm-capacity-r56-e0[1-6]$/.test(q.id));assert.equal(rows.length,6);const groups=new Map();const sections=new Set();for(const q of rows){const m=/^En la sección «([^»]+)»,/.exec(q.prompt);assert.ok(m,q.id);assert.ok(!sections.has(m[1]),q.id);sections.add(m[1]);assert.ok(q.passage.split('\n\n').some(s=>s.startsWith(m[1]+': ')),q.id);if(!groups.has(q.passage))groups.set(q.passage,[]);groups.get(q.passage).push(q);}assert.equal(groups.size,2);for(const [p,g] of groups){assert.equal(g.length,3);assert.equal(p.split('\n\n').length,3);assert.equal(new Set(g.map(q=>q.correct)).size,3);}assert.equal(new Set(rows.map(q=>q.correct)).size,4);assert.ok([0,1,2,3].every(i=>rows.filter(q=>q.correct===i).length<=2));const r=evaluate();for(const q of rows){assert.equal(r.records.find(x=>x.id===q.id).repair,'F5_CANDIDATE_REVISED');assert.ok(review.records.find(x=>x.id===q.id).specific_review.startsWith('R63 F5:'));assert.equal(q.reviewStatus,'REVIEW');}assert.equal(r.semantic_pass,0);});

test('R79: concrete eligibility and optimization over all options, not a memorized key',()=>{
 const q=candidateRows.find(q=>q.id==='adm-capacity-r55-a02');
 const solve=(item)=>{
  const limits=/costo máximo de L (\d+) y atender al menos a (\d+) usuarios nocturnos/.exec(item.prompt);assert.ok(limits);
  const plans=[...item.prompt.matchAll(/Plan ([A-D]): L (\d+), (\d+)(?: usuarios)? totales, (\d+) nocturnos/g)].map(m=>({id:m[1],cost:Number(m[2]),total:Number(m[3]),night:Number(m[4])}));assert.equal(plans.length,4);
  const eligible=plans.filter(p=>p.cost<=Number(limits[1])&&p.night>=Number(limits[2])).sort((a,b)=>b.total-a.total);
  assert.ok(eligible.length&&(!eligible[1]||eligible[0].total>eligible[1].total));
  const options=item.options.map((o,i)=>o==='Elegir el plan '+eligible[0].id?i:-1).filter(i=>i>=0);assert.deepEqual(options,[item.correct]);return eligible[0].id;
 };
 assert.equal(solve(q),'A');
 assert.throws(()=>solve({...q,correct:(q.correct+1)%4}));
 assert.throws(()=>solve({...q,prompt:q.prompt.replace('al menos a 15','al menos a 25')}));
 const n=candidateRows.find(q=>q.id==='adm-capacity-r55-n02');
 assert.match(n.prompt,/Un caracol consume exclusivamente esa planta/);
 assert.equal(n.options[n.correct],'El caracol');
 const r=evaluate();for(const id of [n.id,q.id])assert.equal(r.records.find(x=>x.id===id).repair,'F5_CANDIDATE_REVISED');
});
