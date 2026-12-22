import test from 'node:test';
import assert from 'node:assert/strict';
import {notation} from '../src/notation.mjs';

test('ADM 9.2 preserves the exact source and generates only bounded notation',()=>{
  const source='1/2 y 1/3, 0,5, 2 × 3 ÷ 4, −2² y (−2)², CO₂, √9, cm y cm², 1/0';
  const parts=notation(source);
  assert.equal(parts.map(p=>p.raw).join(''),source);
  const markup=parts.map(p=>p.math).join('');
  for(const tag of ['mfrac','msup','msub','msqrt','mo']) assert.ok(markup.includes('<'+tag+'>'));
  assert.equal(parts.filter(p=>p.math?.includes('<mfrac>')).length,3);
  assert.ok(!markup.includes('NaN'));
});

test('ADM 9.2 leaves prose, dates, chained divisions and custom commands inert',()=>{
  for(const raw of ['fecha 2/3','12/10/2026','x1/2','1/2/3','0,5/2','√9/49','\\href{evil}{x}','<img src=x>'])
    assert.deepEqual(notation(raw),[{raw}]);
  const raw='CO₂ y 1/2';
  assert.deepEqual(notation(raw,()=>{throw Error('offline')}),[{raw}]);
});

test("keeps scales distinct from times and preserves factor order",()=>{
  assert.deepEqual(notation("Hora 10:30"),[{raw:"Hora 10:30"}]);
  for(const raw of ["escala 1:2500","razón 3:4","operarios × horas","11(x + 5) − 6 = 5x + 115"]){
    const parts=notation(raw);
    assert.equal(parts.map(p=>p.raw).join(""),raw);
    assert.ok(parts.some(p=>p.math));
  }
});

test('ADM preserves the radical scope and the accessible fraction',()=>{
  const raw='√(9/289)';
  const parts=notation(raw);
  assert.deepEqual(parts.map(p=>p.raw),[raw]);
  assert.match(parts[0].math,/<msqrt>[\s\S]*<mfrac>[\s\S]*<\/mfrac>[\s\S]*<\/msqrt>/);
  assert.deepEqual(notation(raw,()=>{throw Error('offline')}),[{raw}]);
  assert.deepEqual(notation('√9/289'),[{raw:'√9/289'}]);
});
