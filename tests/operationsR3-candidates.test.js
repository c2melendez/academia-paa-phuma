import test from 'node:test';
import assert from 'node:assert/strict';
import {distinctOptionFeedback} from '../src/feedback.js';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates as candidates} from '../data/operationsR3Candidates.js';
import {stimulusKey} from '../src/certification/identity.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {solveOperationR1,optionNumber} from './operationsR1-oracle.mjs';

// Independent derivations from each visible prompt, fixed to the actual wording.
// No reference to the candidate's answer, family generator or explanations.
function values(q){
 const p=q.prompt;
 if(p==='¿Cuál es el valor de 48 ÷ 6 × 2?')return {target:16,options:[4,8,16,96]};
 if(p==='¿Cuál expresión no está definida en los números reales?')return {target:'undefined',options:[0,'undefined',0,9]};
 if(p==='Después de pagar L 36 y recibir un abono de L 21, una cuenta queda con L 43. ¿Cuál era el saldo inicial?')return {target:58,options:[28,58,79,100]};
 if(p==='Una persona tenía L 72. Retira L 25 y luego deposita el triple de L 4. ¿Cuál es el saldo final?')return {target:72-25+3*4,options:[35,59,84,67]};
 if(p==='¿Qué expresión es equivalente a −6 × (11 − 4) sin resolver el paréntesis?')return {target:-42,options:[-66+24,-66-24,66-24,-6+77]};
 if(p==='Al simplificar 14 × 9 − 14 × 8 + 5 × 8, ¿qué expresión conserva exactamente el valor?')return {target:126-112+40,options:[40,14+40,126+5,14-40]};
 if(p==='Si 23 × 16 + 23 × 9 = 23 × k, ¿cuál es el valor de k?')return {target:(368+207)/23,options:q.options.map(optionNumber)};
 if(p==='¿Cuál es el valor exacto de √(49/64) − 3/4 + 1/16?')return {target:(14-12+1)/16,options:q.options.map(optionNumber)};
 if(p==='En los números reales, ¿cuál de estas expresiones no está definida?'){
  assert.deepEqual(q.options,['√(−36)','−√36','√0','√(36/9)']);
  return {target:'undefined',options:['undefined',-6,0,2]};
 }
 if(p==='¿Cuánto vale 1/3 − (−5/6 ÷ 5/2) × √16?')return {target:(1+4)/3,options:q.options.map(optionNumber)};
 if(p==='¿Cuánto vale (−3)^2 − [−(3^2)]?')return {target:18,options:q.options.map(optionNumber)};
 if(p==='¿Cuál es el valor de −(2/3)^2 + (−2/3)^2?'){
  // Derive each term by multiplication, not by copying the stored key.
  const exterior=-(2*2)/9, parenthesized=((-2)*(-2))/9;
  return {target:exterior+parenthesized,options:q.options.map(optionNumber)};
 }
 if(p==='¿Cuál afirmación sobre signos y potencias es correcta?')return {target:true,options:[false,false,true,false]};
 throw Error('Unsupported candidate stimulus: '+p);
}
test('R3: twelve isolated original candidates, no activation or exact intra-bank collision',()=>{
 assert.equal(candidates.length,13);
 assert.deepEqual(candidateIsolationErrors(BANK,candidates),[]);
 assert.deepEqual(candidates.reduce((a,q)=>(a[q.objective]=(a[q.objective]||0)+1,a),{}),{'OP-01':2,'OP-02':2,'OP-03':3,'OP-04':6});
 const seen=new Set(BANK.map(stimulusKey)),ids=new Set(BANK.map(q=>q.id));
 for(const q of candidates){
  assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.candidateOnly,true);
  assert.ok(!seen.has(stimulusKey(q)),q.id);assert.ok(!ids.has(q.id),q.id);
  seen.add(stimulusKey(q));ids.add(q.id);
  assert.equal(new Set(q.options).size,4);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  const v=values(q);
  // Check fixed expression options against the exact visible options.
  if(q.id.endsWith('distribution-negative'))assert.deepEqual(q.options,['−66 + 24','−66 − 24','66 − 24','−6 + 77']);
  if(q.id.endsWith('cancellation-condition'))assert.deepEqual(q.options,['5 × 8','14 + 5 × 8','14 × 9 + 5','14 − 5 × 8']);
  const matches=v.options.map((x,i)=>Object.is(x,v.target)?i:-1).filter(i=>i>=0);
  assert.deepEqual(matches,[q.correct],q.id);
  for(let i=0;i<4;i++)if(i!==q.correct){
   assert.notEqual(v.options[i],v.target,q.id+' wrong-key mutant');
   assert.ok(q.optionExplanations[i].endsWith(' '+q.explanation));
   assert.ok(q.optionExplanations[i].length>q.explanation.length+15);
  }
 }
});
test('F5: visible feedback not duplicated; 18 active numeric decisions preserved',()=>{
 const rows=BANK.filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
 assert.equal(rows.length,18);
 for(const q of rows){
  assert.equal(distinctOptionFeedback(q,q.correct),'',q.id);
  assert.equal(distinctOptionFeedback(q,null),'',q.id);
  assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(optionNumber(q.options[q.correct]),solveOperationR1(q.prompt));
  for(let i=0;i<4;i++)if(i!==q.correct){
   const detail=distinctOptionFeedback(q,i);
   assert.ok(detail.length>15,q.id);assert.equal(detail+' '+q.explanation,q.optionExplanations[i]);
  }
 }
});

test('F5: legacy feedback without common suffix is preserved, identical fallback omitted',()=>{
 const q={correct:0,explanation:'Solución base.',wrongExplanation:'Causa diferente.'};
 assert.equal(distinctOptionFeedback(q,1),'Causa diferente.');
 assert.equal(distinctOptionFeedback({...q,wrongExplanation:q.explanation},1),'');
 assert.equal(distinctOptionFeedback({...q,optionExplanations:{1:'Causa. Solución base.'}},1),'Causa.');
});

test('F: qualitative difficulty does not equate large operands or a visible factor with advanced reasoning',()=>{
 const expected={
  'op01-left-to-right':['basico','recognition'],
  'op01-zero-divisor':['basico','recognition'],
  'op02-initial-balance':['intermedio','applied'],
  'op02-balance-three-steps':['intermedio','applied'],
  'op03-distribution-negative':['intermedio','applied'],
  'op03-cancellation-condition':['avanzado','multi-step'],
  'op03-factor-reconstruction':['intermedio','applied'],
  'op04-root-fraction':['intermedio','applied'],
  'op04-negative-radical':['basico','recognition'],
  'op04-order-rational':['avanzado','multi-step'],
  'op04-power-exterior-sign':['intermedio','applied'],
  'op04-fraction-power-sign':['intermedio','applied'],
  'op04-exponent-scope-statement':['basico','recognition']
 };
 for(const q of candidates){
  const slug=q.id.replace('adm-mat-arit-01-r3-','');
  assert.deepEqual([q.level,q.reasoningDepth],expected[slug],q.id);
  assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.candidateOnly,true);
 }
 assert.equal(Object.keys(expected).length,candidates.length);
});

test('R6: exterior-sign candidate separates exponent scope from a leading minus',()=>{
 const q=candidates.find(x=>x.id.endsWith('power-exterior-sign'));
 assert.ok(q);
 assert.deepEqual(q.options.map(optionNumber),[9-9,-9-9,9+3*2,9-(-9)]);
 assert.equal(q.correct,3);
 assert.match(q.optionExplanations[0],/signo exterior/);
 assert.match(q.optionExplanations[1],/orden de la resta/);
 assert.match(q.optionExplanations[2],/3×2=6/);
 assert.equal(q.candidateOnly,true);
 assert.equal(q.reviewStatus,'REVIEW');
});

test('R7: fraction-power candidate preserves the exterior sign',()=>{
 const q=candidates.find(x=>x.id.endsWith('fraction-power-sign'));
 assert.ok(q);
 const exterior=-(2*2)/9, parenthesized=((-2)*(-2))/9;
 assert.ok(exterior<0 && parenthesized>0);
 const target=exterior+parenthesized;
 const errors=[exterior,parenthesized,exterior-parenthesized];
 assert.deepEqual(q.options.map(optionNumber),[target,...errors]);
 assert.equal(new Set([target,...errors]).size,4);
 assert.equal(q.correct,q.options.map(optionNumber).indexOf(target));
 assert.notEqual(q.options.map(optionNumber)[3],target,'former wrong-key mutant');
 assert.match(q.explanation,/exponente par es positiva/);
 assert.match(q.optionExplanations[1],/omite el segundo término/);
 assert.match(q.optionExplanations[2],/omite el primer término/);
 assert.match(q.optionExplanations[3],/producto de dos negativos es positivo/);
 assert.equal(q.candidateOnly,true);
 assert.equal(q.reviewStatus,'REVIEW');
});

test('R8: exponent-scope statement candidate has exactly one true assertion',()=>{
 const q=candidates.find(x=>x.id.endsWith('exponent-scope-statement'));
 assert.ok(q);
 assert.deepEqual(q.options,['−2^4 = 16.','(−2)^4 = −16.','−(2^4) = −16.','−(−2)^3 = −8.']);
 assert.equal(q.correct,2);
 assert.match(q.optionExplanations[0],/potencia se calcula primero/);
 assert.match(q.optionExplanations[1],/exponente par/);
 assert.match(q.optionExplanations[3],/cambia ese resultado a 8/);
 assert.equal(q.candidateOnly,true);
 assert.equal(q.reviewStatus,'REVIEW');
});

test('R5: root distractors are generated by three distinct reconstructible errors',()=>{
 const q=candidates.find(x=>x.id.endsWith('root-fraction'));
 assert.ok(q);
 const errors=[-(14-12+1)/16,(49-48+4)/64,(14-12)/16];
 assert.deepEqual(q.options.slice(0,3).map(optionNumber),errors);
 assert.equal(new Set([...errors,3/16]).size,4);
 assert.match(q.optionExplanations[0],/invierte el signo/);
 assert.match(q.optionExplanations[1],/sin extraer su raíz/);
 assert.match(q.optionExplanations[2],/omitir el último sumando/);
 assert.equal(q.correct,3);
 assert.equal(q.candidateOnly,true);
 assert.equal(q.reviewStatus,'REVIEW');
});


test('R9: OP-01 and OP-02 candidates retain independent arithmetic oracles and remain isolated',()=>{
 const left=candidates.find(q=>q.id.endsWith('op01-left-to-right'));
 const zero=candidates.find(q=>q.id.endsWith('op01-zero-divisor'));
 const balance=candidates.find(q=>q.id.endsWith('op02-initial-balance'));
 assert.deepEqual(left.options.map(optionNumber),[4,8,16,96]);
 assert.equal(left.correct,2);
 assert.deepEqual(zero.options,['0 ÷ 9','9 ÷ 0','0 × 9','9 − 0']);
 assert.equal(zero.correct,1);
 const money=option=>{assert.match(option,/^L \d+$/);return optionNumber(option.slice(2));};
 assert.deepEqual(balance.options.map(money),[28,58,79,100]);
 assert.throws(()=>money('USD 58'));
 const initial=43+36-21;
 assert.deepEqual(balance.options.map(money).flatMap((v,i)=>v===initial?[i]:[]),[balance.correct]);
 assert.equal(balance.correct,1);
 const threeSteps=candidates.find(q=>q.id.endsWith('op02-balance-three-steps'));
 assert.ok(threeSteps);
 assert.deepEqual(threeSteps.options.map(money),[35,59,84,67]);
 assert.deepEqual(threeSteps.options.map(money).flatMap((v,i)=>v===72-25+3*4?[i]:[]),[threeSteps.correct]);
 assert.equal(threeSteps.correct,1);
 for(const q of [left,zero,balance,threeSteps]){
  assert.equal(q.candidateOnly,true);
  assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(new Set(q.options).size,4);
 }
});

test('R51: OP01 and OP02 distractors reconstruct distinct actual errors',()=>{
 const left=candidates.find(q=>q.id.endsWith('op01-left-to-right'));
 const balance=candidates.find(q=>q.id.endsWith('op02-initial-balance'));
 assert.deepEqual(left.options.map(optionNumber),[48/(6*2),48/6,48/6*2,48*2]);
 assert.match(left.optionExplanations[0],/48 ÷ \(6 × 2\) = 4/);
 assert.match(left.optionExplanations[3],/omitir por completo la división/);
 const money=s=>{assert.match(s,/^L \d+$/);return optionNumber(s.slice(2));};
 assert.deepEqual(balance.options.map(money),[43-36+21,43+36-21,43+36,43+36+21]);
 assert.match(balance.optionExplanations[0],/43 − 36 \+ 21 = 28/);
 assert.match(balance.optionExplanations[2],/43 \+ 36 = 79/);
 assert.match(balance.optionExplanations[3],/43 \+ 36 \+ 21 = 100/);
 for(const q of [left,balance]){assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');assert.ok(!BANK.some(x=>x.id===q.id));}
});


test('R10: isolation guard rejects candidate leakage and altered review state',()=>{
 const q=candidates[0];
 assert.deepEqual(candidateIsolationErrors([{...q,candidateOnly:false}], [q]),[`candidate ID activated ${q.id}`,`candidate stimulus activated ${q.id}`]);
 assert.deepEqual(candidateIsolationErrors([], [{...q,reviewStatus:'PASS'}]),[`candidate status changed ${q.id}`]);
});
