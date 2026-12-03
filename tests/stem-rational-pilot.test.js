import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BANK} from '../data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
const pilot=JSON.parse(readFileSync(new URL('../qa/stem/arithmetic-pilot.json',import.meta.url),'utf8'));
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
function reduce(n,d){assert.ok(d>0n);const g=gcd(n,d);return [n/g,d/g];}
// Independent integer arithmetic; no call to the native evaluator or answer key.
function squareRoot(n){
 assert.ok(n>=0n);
 let lo=0n,hi=n+1n;
 while(hi-lo>1n){const mid=(lo+hi)/2n;if(mid*mid<=n)lo=mid;else hi=mid;}
 assert.equal(lo*lo,n,'not an exact square');return lo;
}
function canonical(n,d){const [p,q]=reduce(n,d);return q===1n?String(p):p+'/'+q;}
function solve(s){
 const m=/^Calcula √\(([0-9]{1,6})\/([0-9]{1,6})\) \+ ([0-9]{1,6})\/([0-9]{1,6}) − ([0-9]{1,6})\/([0-9]{1,6})\.$/u.exec(s);
 assert.ok(m&&m[0]===s,'unsupported stimulus');
 const [a,b,c,d,e,f]=m.slice(1).map(BigInt);
 assert.ok(b>0n&&d>0n&&f>0n,'zero denominator');
 const [rn,rd]=reduce(a,b);
 const x=squareRoot(rn),y=squareRoot(rd);
 return canonical(x*d*f+c*y*f-e*y*d,y*d*f);
}
test('STEM-02: independent exact rational oracle on frozen QA-only interdisciplinary pilot',()=>{
 assert.equal(pilot.schema_version,1);assert.equal(pilot.cases.length,3);
 assert.equal(pilot.source.repository,'c2melendez/desafio-gramatical');
 const live=new Set(BANK.map(stimulusKey));
 const ids=new Set(BANK.map(q=>q.id));
 for(const c of pilot.cases){
  assert.match(c.content_hash,/^[a-f0-9]{64}$/);assert.equal(solve(c.stimulus),c.expected);
  const mutated=c.stimulus.replace(/ − /,' + ');
  assert.throws(()=>solve(mutated));
  const [n,d]=c.expected.split('/').map(BigInt);
  assert.notEqual(solve(c.stimulus),canonical(n+d,d));
  assert.ok(!ids.has(c.id));assert.ok(!live.has(stimulusKey({prompt:c.stimulus})));
  // QA-only frozen source identity; no native bank content hash or answer in the receipt.
  console.log("STEM_PILOT_ID "+JSON.stringify({schema:1,id:c.id,content_hash:c.content_hash,stimulus_sha256:createHash("sha256").update(c.stimulus,"utf8").digest("hex"),oracle:"SIM_BIGINT_RATIONAL_V1",checks:["exact_oracle","wrong_operator_rejected","wrong_answer_rejected","excluded_from_bank"],certification_transfer:false}));
 }
});


// Synthetic witnesses, not bank records, and not a new certification scope.
test('STEM-02: reduced radicand, canonical integers and exact bounds',()=>{
 for(const [stimulus,expected] of [
  ['Calcula √(2/8) + 1/2 − 1/4.','3/4'],
  ['Calcula √(8/2) + 1/3 − 1/3.','2'],
  ['Calcula √(0/8) + 1/3 − 1/3.','0'],
  ['Calcula √(998001/1) + 0/1 − 0/1.','999'],
  ['Calcula √(1/4) + 0/1 − 1/1.','-1/2'],
 ])assert.equal(solve(stimulus),expected);
});
test('STEM-02: reject unsupported syntax, nonrational roots and every zero denominator',()=>{
 for(const stimulus of [
  'Calcula √(2/3) + 1/2 − 1/4.',
  'Calcula √(1/0) + 1/2 − 1/4.',
  'Calcula √(1/4) + 1/0 − 1/4.',
  'Calcula √(1/4) + 1/2 − 1/0.',
  'Calcula √(1000000/1) + 1/2 − 1/4.',
  'Calcula √(1/4) + 1/2 − 1/4.\n',
  'Calcula √(١/٤) + 1/2 − 1/4.',
  'Calcula √(1/4) + 1/2 + 1/4.',
 ])assert.throws(()=>solve(stimulus));
});
