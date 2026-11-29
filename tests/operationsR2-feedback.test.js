import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {fingerprint,digest} from '../qa/certification/incremental-index.mjs';
import {checkDependencies} from '../qa/certification/check-provenance.mjs';
import {solveOperationR1,optionNumber} from './operationsR1-oracle.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const mapping=load('../qa/certification/MAT-ARIT-01-objective-map.json');
const receipts=load('../qa/certification/verified-checks.json').receipts;
const rows=BANK.filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
test('R2: all 18 active IDs mapped by actual decision, distinct from certification',()=>{
 assert.equal(mapping.status,'CANDIDATE_MAPPING_NOT_CERTIFICATION');
 assert.equal(rows.length,18);
 assert.equal(mapping.records.length,rows.length);
 assert.deepEqual(new Set(mapping.records.map(m=>m.id)),new Set(rows.map(q=>q.id)));
 assert.deepEqual(Object.fromEntries(['OP-01','OP-02','OP-03','OP-04'].map(o=>[o,mapping.records.filter(m=>m.objective===o).length])),{'OP-01':7,'OP-02':8,'OP-03':1,'OP-04':2});
 for(const m of mapping.records){
  const q=rows.find(q=>q.id===m.id);
  assert.equal(m.level,q.level);
  assert.equal(m.semantic_status,'REVIEW');
  assert.equal(q.reviewStatus,'REVIEW');
  assert.ok(mapping.source.inspected_printed_pages.includes(m.anchor_printed_page));
  assert.ok(m.difficulty_review.length>25);
  assert.ok(m.pending.includes('G_BILATERAL_SEMANTIC_REVIEW'));
 }
});
test('R2: all 54 option-specific feedback checks on actual active rows and unchanged numeric receipt fingerprints',()=>{
 const dependencies=checkDependencies();
 assert.equal(receipts.length,18);
 for(const m of mapping.records){
  const q=rows.find(q=>q.id===m.id),r=receipts.find(r=>r.id===q.id);
  assert.equal(r.check_hash,fingerprint(q),q.id+' numeric scope changed');
  assert.equal(r.dependencies,dependencies,q.id+' numeric dependency changed');
  assert.notEqual(r.content_hash,digest(q),q.id+' full content must be re-adjudicated');
  assert.equal(q.options.map(optionNumber)[q.correct],solveOperationR1(q.prompt),q.id);
  const matched=new Set();
  for(const fragment of m.feedback_checks){
   // All wrong explanations append the common correct solution. Match only the option-specific prefix.
   const hits=q.options.map((_,i)=>i).filter(i=>{
    if(i===q.correct)return false;
    const feedback=q.optionExplanations[i], suffix=' '+q.explanation;
    assert.ok(feedback.endsWith(suffix),q.id+' missing shared correct solution');
    return feedback.slice(0,-suffix.length).includes(fragment);
   });
   assert.equal(hits.length,1,q.id+' missing or ambiguous feedback: '+fragment);
   assert.ok(!matched.has(hits[0]),q.id+' duplicate feedback slot');
   matched.add(hits[0]);
  }
  assert.equal(matched.size,3,q.id);
 }
 const q=rows.find(q=>q.id==='matematicas-v2-intermedio-30');
 const i=q.options.indexOf('71');
 assert.ok(q.optionExplanations[i].includes('53 + (42 − 24) = 71'));
 assert.ok(!q.optionExplanations[i].includes('al resultado inicial'));
});
