import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
const pilot=JSON.parse(readFileSync(new URL('../qa/stem/arithmetic-pilot.json',import.meta.url),'utf8'));
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
function reduce(n,d){assert.ok(d>0n);const g=gcd(n,d);return [n/g,d/g];}
function squareRoot(n){
 assert.ok(n>=0n);
 let lo=0n,hi=n+1n;
 while(hi-lo>1n){const mid=(lo+hi)/2n;if(mid*mid<=n)lo=mid;else hi=mid;}
 assert.equal(lo*lo,n,'not an exact square');return lo;
}
function format([n,d]){return d===1n?String(n):n+'/'+d;}
function solve(s){
 const m=/^Calcula √\((\d{1,6})\/(\d{1,6})\) \+ (\d{1,6})\/(\d{1,6}) − (\d{1,6})\/(\d{1,6})\.$/u.exec(s);
 assert.ok(m&&m[0]===s,'unsupported stimulus');const [a,b,c,d,e,f]=m.slice(1).map(BigInt);
 assert.ok(b>0n&&d>0n&&f>0n,'zero denominator');
 const [rn,rd]=reduce(a,b);
 const x=squareRoot(rn),y=squareRoot(rd);
 return format(reduce(x*d*f+c*y*f-e*y*d,y*d*f));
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
  assert.notEqual(solve(c.stimulus),format(reduce(n+d,d)));
  assert.ok(!ids.has(c.id));assert.ok(!live.has(stimulusKey({prompt:c.stimulus})));
 }
});

test('STEM-02: reduced radicand and canonical integer/zero results',()=>{
 // Independently derived synthetic witnesses, not exam questions.
 assert.equal(solve('Calcula √(2/8) + 1/2 − 1/4.'),'3/4');
 assert.equal(solve('Calcula √(8/2) + 1/3 − 1/3.'),'2');
 assert.equal(solve('Calcula √(0/8) + 1/3 − 1/3.'),'0');
 assert.equal(solve('Calcula √(998001/1) + 0/1 − 0/1.'),'999');
});
test('STEM-02: unsupported domain and zero denominators fail closed',()=>{
 for(const stimulus of [
  'Calcula √(2/3) + 1/2 − 1/4.',
  'Calcula √(1/0) + 1/2 − 1/4.',
  'Calcula √(1/4) + 1/0 − 1/4.',
  'Calcula √(1/4) + 1/2 − 1/0.',
  'Calcula √(1000000/1) + 1/2 − 1/4.',
  'Calcula √(1/4) + 1/2 − 1/4.\n'
 ]) assert.throws(()=>solve(stimulus));
});
