import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
const pilot=JSON.parse(readFileSync(new URL('../qa/stem/arithmetic-pilot.json',import.meta.url),'utf8'));
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
function reduce(n,d){assert.ok(d>0n);const g=gcd(n,d);return [n/g,d/g];}
function squareRoot(n){assert.ok(n>=0n);let x=0n;while((x+1n)**2n<=n)x++;assert.equal(x*x,n,'not an exact square');return x;}
function solve(s){
 const m=/^Calcula √\((\d+)\/(\d+)\) \+ (\d+)\/(\d+) − (\d+)\/(\d+)\.$/u.exec(s);
 assert.ok(m,'unsupported stimulus');const [a,b,c,d,e,f]=m.slice(1).map(BigInt);
 const x=squareRoot(a),y=squareRoot(b);assert.ok(y>0n&&d>0n&&f>0n);
 return reduce(x*d*f+c*y*f-e*y*d,y*d*f).join('/');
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
  assert.notEqual(solve(c.stimulus),reduce(n+d,d).join('/'));
  assert.ok(!ids.has(c.id));assert.ok(!live.has(stimulusKey({prompt:c.stimulus})));
 }
});
