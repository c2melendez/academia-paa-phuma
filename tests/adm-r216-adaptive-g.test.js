import test from 'node:test';import assert from 'node:assert/strict';import {resolveSimSignal,resolveCellSignal,reviewedFractionPairDecisions} from '../qa/certification/adm-r216-adaptive-g.mjs';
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

test('DEP-03: reject unbound peer IDs, content aliases and absent structural metadata',()=>{
 const r={id:'a',hash:'a',local:{...empty(),near:[{id:'b'}]},bilateral:empty()};
 const cases=[
  [q,{...peer,id:'c'}],[q,{...peer,hash:q.hash}],[q,{...peer,hash:''}],
  [{...q,scope:undefined},{...peer,scope:undefined}],
  [{...q,level:''},{...peer,level:''}],
  [{...q,structure:undefined},{...peer,structure:undefined}],
  [{...q,structure:' '},{...peer,structure:' '}]
 ];
 for(const [candidate,other] of cases){
  const result=resolveSimSignal(r,new Map([['a',candidate],['b',other]]));
  assert.equal(result.status,'EXCEPTION_REVIEW');
  assert.equal(result.accepted_local_near.length,0);
  assert.equal(result.semantic_status,'REVIEW');
 }
 assert.throws(()=>resolveSimSignal(r,new Map([['a',{...q,id:'alias'}],['b',peer]])),/candidate hash mismatch/);
 const malformed=resolveSimSignal({...r,local:{...empty(),near:[null]}},new Map([['a',q],['b',peer]]));
 assert.equal(malformed.status,'EXCEPTION_REVIEW');
 assert.equal(malformed.accepted_local_near.length,0);
 assert.equal(resolveSimSignal(r,new Map([['a',q],['b',peer]])).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
});
test('DEP-03: bind cell comparison to the actual peer identity; preserve legitimate recurrence',()=>{
 const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64);
 const candidate={id:'a',hash:'a',pair:[a,b]},other={id:'b',hash:'b',pair:[a,c]};
 const r={id:'a',hash:'a',local:{...empty(),near:[{id:'b'}]},reserved:empty(),bilateral:empty()};
 for(const wrong of [{...other,id:'a'},{...other,id:'c'},{...other,hash:'a'},{...other,hash:undefined}]){
  const result=resolveCellSignal(r,new Map([['a',candidate],['b',wrong]]));
  assert.equal(result.status,'EXCEPTION_REVIEW');
  assert.equal(result.accepted_local_near.length,0);
  assert.equal(result.semantic_status,'REVIEW');
 }
 assert.throws(()=>resolveCellSignal(r,new Map([['a',{...candidate,id:'alias'}],['b',other]])),/candidate pair identity/);
 assert.equal(resolveCellSignal({...r,local:{...empty(),near:[null]}},new Map([['a',candidate],['b',other]])).status,'EXCEPTION_REVIEW');
 assert.equal(resolveCellSignal(r,new Map([['a',candidate],['b',other]])).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
});

import {createHash} from 'node:crypto';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';
test('R214: twenty directed cross-family decisions are exact, with independent rational answers',()=>{
 const rows=new Map(fractionsR208Candidates.map(q=>[q.id,q]));
 const meta=new Map([...rows].map(([id,q])=>[id,{id,hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),scope:q.subtopic,level:q.level,family:q.familyId,visible:q.prompt,structure:q.familyId,numbers:JSON.stringify(q.prompt.match(/\\d+/g)),family_size:10}]));
 const decisions=reviewedFractionPairDecisions();assert.equal(decisions.size,20);
 for(const [id,peers] of decisions){
  const [peer,decision]=[...peers][0];const q=rows.get(id),other=rows.get(peer);
  assert.equal(meta.get(id).hash,decision.item_hash);assert.equal(meta.get(peer).hash,decision.peer_hash);
  assert.notEqual(q.familyId,other.familyId);assert.notEqual(checkFraction(q).key,checkFraction(other).key);
  const r={id,hash:decision.item_hash,local:{...empty(),near:[{id:peer}]},bilateral:empty()};
  assert.equal(resolveSimSignal(r,meta).status,'EXCEPTION_REVIEW');
  assert.equal(resolveSimSignal(r,meta,decisions).status,'SCOPED_SIMILARITY_SUBCHECK_RESOLVED');
  const altered=new Map(meta);altered.set(peer,{...meta.get(peer),hash:'a'.repeat(64)});
  assert.equal(resolveSimSignal(r,altered,decisions).status,'EXCEPTION_REVIEW');
  assert.equal(resolveSimSignal({...r,local:{...r.local,exact:[peer]}},meta,decisions).status,'EXCEPTION_REVIEW');
  assert.equal(resolveSimSignal({...r,bilateral:{...empty(),near:[{id:'outside'}]}},meta,decisions).status,'EXCEPTION_REVIEW');
 }
});
