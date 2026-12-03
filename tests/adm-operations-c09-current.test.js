import test from 'node:test';
import assert from 'node:assert/strict';
import {compareFields,retainedLinks,observe} from '../scripts/adm-operations-c09-current.mjs';
const fields=(task,grams=[],expression_signals=[])=>[{task_sha256:task,grams,expression_signals}];
const row=(id,task,grams=[],signals=[])=>({id,kind:'STUDY',fields:fields(task,grams,signals)});
test('C09 flags exact and compound duplicate stimuli without confusing distinct variants',()=>{
 assert.equal(compareFields(row('a','same'),row('b','same')).exact,true);
 assert.equal(compareFields(row('a','a'),row('b','b')),null);
 const compound=[{kind:'COMPOUND_EXPRESSION',exact:'same-expression'}];
 assert.equal(compareFields(row('a','a',[],compound),row('b','b',[],compound)).compound,true);
 assert.ok(compareFields(row('a','a',['1','2','3','4','5']),row('b','b',['1','2','3','4','6'])).near>=.45);
});
test('retained Study family maps to the R5 chapter and its actual decision',()=>{
 for(const level of ['basico','intermedio','avanzado'])for(const family of ['signos','prioridad','agrupacion','division','combinadas']){
  const links=retainedLinks({id:'test',level,familyId:'r128-'+family,objective:'OP-01'});
  assert.equal(links[0],'OP-01');assert.ok(links.length>=2);
 }
 assert.throws(()=>retainedLinks({id:'test',level:'basico',familyId:'unknown',objective:'OP-01'}),/unmapped retained/);
 assert.throws(()=>retainedLinks({id:'test',level:'basico',familyId:'r128-signos',objective:'OP-04'}),/unmapped retained/);
});
test('historical G cannot survive an actual changed visible Play export',()=>{
 const old={authority:'OPERATIONS_R5_FINGERPRINTS_ONLY',checkout:'a',rows:[row('x','a')]};
 assert.throws(()=>observe({historical:old,current:{...old,checkout:'b',rows:[row('x','b')]},prior:{play_checkout:'a'}}),/Play visible export changed/);
});
