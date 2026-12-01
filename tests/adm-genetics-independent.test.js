import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {AREAS} from '../src/catalog.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates as items} from '../data/geneticsIndependentCandidates.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {stimulusKey} from '../src/certification/identity.js';
const prior=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates];
const cross=(a,b)=>[...a].flatMap(x=>[...b].map(y=>x+y));
const negative=g=>g.toLowerCase()===g;
const fraction=(n,d)=>n===d?'1':n*2===d?'1/2':n*4===d?'1/4':n*3===d*2?'2/3':n+'/'+d;
test('Genetics candidates: unique IDs, four distinct options, feedback and approved local catalog; never delivered',()=>{
 assert.equal(items.length,6);
 assert.deepEqual(candidateIsolationErrors(BANK,[...prior,...items]),[]);
 const keys=new Set([...BANK,...prior].map(stimulusKey));
 const scope=AREAS.find(a=>a.id==='naturales').topics['Biología'];
 assert.ok(scope.includes('Genética'));
 for(const q of items){
  assert.ok(q.candidateOnly);assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>25));
  assert.ok(!keys.has(stimulusKey(q)));keys.add(stimulusKey(q));
 }
 for(const level of ['basico','intermedio','avanzado'])assert.equal(items.filter(q=>q.level===level).length,2);
});
test('Genetics: independent gamete enumeration checks numeric keys; no semantic promotion',()=>{
 const one=cross('Bb','bb');
 const two=cross('Dd','dd');
 const births=cross('01','01'); // 0 = negative, 1 = positive, equiprobable by the single-birth cross
 const carriers=cross('Aa','Aa').filter(g=>!negative(g));
 const expected={'03':fraction(one.filter(negative).length,one.length),'05':fraction(births.filter(x=>x==='00').length,births.length),'06':fraction(carriers.filter(g=>g.toLowerCase()==='aa'&&g!==g.toUpperCase()).length,carriers.length)};
 assert.equal(two.filter(negative).length,2);assert.equal(two.length,4);
 for(const [slug,value] of Object.entries(expected)){
  const q=items.find(q=>q.id.endsWith('-'+slug));assert.equal(q.options[q.correct],value);
  for(let i=0;i<q.options.length;i++)if(i!==q.correct)assert.notEqual(q.options[i],value);
 }
 assert.equal(expected['06'],'2/3');
});
