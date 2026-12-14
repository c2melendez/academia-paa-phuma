import test from 'node:test';
import assert from 'node:assert/strict';
import {inferReservedAnswer,reservedSix} from '../qa/certification/cell-six-reserved.mjs';

test('the six reserved Célula decisions depend on visible observations',()=>{
 const removedEvidence=[
  ['confunde un nivel de organización con otro','afirma un nivel de organización'],
  ['en ese orden','en orden inverso'],
  ['después del procesamiento inicial','antes de fabricar las proteínas'],
  ['y con citoplasma propio','sin interiores visibles'],
  ['hoja con pared y cloroplastos','hoja con pared y sin cloroplastos'],
  ['solo 15 de la B','solo 16 de la B'],
 ];
 const rows=reservedSix();
 assert.equal(rows.length,removedEvidence.length);
 for(const [i,{prompt,options,correct}] of rows.entries()){
  const witness=inferReservedAnswer(prompt,options);
  assert.equal(witness.index,correct);
  assert.ok(witness.reason.length>20);
  const changed=prompt.replace(...removedEvidence[i]);
  assert.notEqual(changed,prompt);
  assert.throws(()=>inferReservedAnswer(changed,options),assert.AssertionError);
  assert.throws(()=>inferReservedAnswer(prompt,[...options,options[correct]]),/una sola alternativa/);
 }
});
