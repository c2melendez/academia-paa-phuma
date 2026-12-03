import test from 'node:test';import assert from 'node:assert/strict';import {resolveSimSignal,resolveCellSignal} from '../qa/certification/adm-r216-adaptive-g.mjs';
const empty=()=>({exact:[],compound:[],structural:[],near:[]});
const q={id:'a',hash:'a',scope:'Fracciones',level:'basico',family:'f',family_size:10,structure:'s',visible:'v1',numbers:'[1,2]'};
const peer={...q,id:'b',hash:'b',visible:'v2',numbers:'[2,3]'};
test('R216 permits a scoped family signal only with distinct numeric conditions and no hard match',()=>{
 const m=new Map([['a',q],['b',peer]]),r={id:'a',hash:'a',local:{...empty(),near:[{id:'b',score:.8}]},bilateral:empty()};
 assert.equal(resolveSimSignal(r,m).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
 assert.equal(resolveSimSignal({...r,local:{...r.local,exact:['b']}},m).status,'EXCEPTION_REVIEW');
 assert.equal(resolveSimSignal({...r,bilateral:{...empty(),near:[{id:'foreign'}]}},m).status,'EXCEPTION_REVIEW');
 assert.equal(resolveSimSignal(r,new Map([['a',q],['b',{...peer,numbers:q.numbers}]] )).status,'EXCEPTION_REVIEW');
});
test('R216 separates one recurring observation from an identical cell pair and protects reserved transfers',()=>{
 const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64),m=new Map([['a',{id:'a',hash:'a',pair:[a,b]}],['b',{id:'b',hash:'b',pair:[a,c]}]]);
 const r={id:'a',hash:'a',local:{...empty(),near:[{id:'b'}]},reserved:empty(),bilateral:empty()};
 assert.equal(resolveCellSignal(r,m).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
 assert.equal(resolveCellSignal({...r,reserved:{...empty(),near:[{id:'transfer'}]}},m).status,'EXCEPTION_REVIEW');
 assert.equal(resolveCellSignal(r,new Map([['a',m.get('a')],['b',{...m.get('b'),pair:[b,a]}]])).status,'EXCEPTION_REVIEW');
});

test('7.11 controlled families have no fixed cardinality; distinct stimuli remain mandatory',()=>{
 for(const size of [2,3,5,9,11,30,70]){
  const a={...q,family_size:size},b={...peer,family_size:size};
  const r={id:'a',hash:'a',local:{...empty(),near:[{id:'b'}]},bilateral:empty()};
  assert.equal(resolveSimSignal(r,new Map([['a',a],['b',b]])).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
  assert.equal(resolveSimSignal(r,new Map([['a',a],['b',{...b,family_size:size+1}]])).status,'EXCEPTION_REVIEW');
  assert.equal(resolveSimSignal(r,new Map([['a',a],['b',{...b,visible:a.visible}]])).status,'EXCEPTION_REVIEW');
 }
});

test('adaptive family cannot waive missing stimulus, missing numeric inputs, aliases, hard or bilateral identity',()=>{
 const r={id:'a',hash:'a',local:{...empty(),near:[{id:'b'}]},bilateral:empty()};
 const a={...q,family_size:5},b={...peer,family_size:5};
 for(const changed of [{...b,visible:''},{...b,visible:undefined},{...b,numbers:''},{...b,numbers:undefined},{...b,id:'a'},{...b,family_size:1},{...b,scope:'Otro'},{...b,level:'avanzado'}]){
  const result=resolveSimSignal(r,new Map([['a',a],['b',changed]]));
  assert.equal(result.status,'EXCEPTION_REVIEW');assert.equal(result.semantic_status,'REVIEW');
 }
 for(const altered of [{...r,local:{...r.local,compound:['b']}},{...r,bilateral:{...empty(),exact:['foreign']}},{...r,bilateral:{...empty(),near:['foreign']}}]){
  assert.equal(resolveSimSignal(altered,new Map([['a',a],['b',b]])).status,'EXCEPTION_REVIEW');
 }
});
