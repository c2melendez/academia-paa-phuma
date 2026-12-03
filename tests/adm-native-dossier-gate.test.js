import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decideNativeDossier,resolveScopedIdentitySignals} from '../qa/certification/native-dossier-gate.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment.mjs';
// Synthetic negative/positive protocol tests only; no content or admissions for other areas.
const rubric=()=>Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'QA fixture',evidence:[{fixture:true}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
test('complete evidence qualifies any area for submission; no R128 prefix or fixed family quota',()=>{
 for(const area of ['matematicas','espanol','naturales','sociales','blandas']){
  const d={id:'QA-'+area,criteria:rubric()};
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');assert.equal(decideNativeDossier(d).new_pass,0);
  assert.deepEqual(decideNativeDossier(d,{staleCriteria:['H']}).pending,['H']);
  assert.equal(decideNativeDossier(d,{identityHold:true}).decision,'ADJUDICATE_IDENTITY_SIGNAL');
  d.criteria.B.oracle_status='PARTIAL';assert.deepEqual(decideNativeDossier(d).pending,['B']);
  d.criteria.C.status='ASSESSED_INSUFFICIENT';assert.equal(decideNativeDossier(d).decision,'REPAIR');
 }
});
test('similarity is not material duplication; exact material collision remains blocking',()=>{
 const near=[{id:'peer'}],decisions=new Map([['peer',{decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id:'peer',item_hash:'a'.repeat(64),peer_hash:'b'.repeat(64),reason:'QA different task',evidence_ref:'QA only'}]]);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near}).hold,true);
 const identity={itemHash:'a'.repeat(64),peerHashes:new Map([['peer','b'.repeat(64)]])};
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions,identity).hold,false);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions,{...identity,itemHash:'c'.repeat(64)}).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:['peer'],compound:[],near},decisions,identity).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:['peer'],near},decisions,identity).hold,true);
 assert.equal(resolveScopedIdentitySignals({exact:[],compound:[],near},decisions).new_pass,0);
});
test('native segment is distinct from fixed historical base; no alias or mutable base',()=>{
 const s=readNativeAdmissionSegment('MAT-ARIT-01','simulacro');assert.equal(s.records.length,24);
 assert.throws(()=>readNativeAdmissionSegment('../x','simulacro'),/Invalid segment/);
 assert.throws(()=>readNativeAdmissionSegment('MAT-ARIT-01','simulacro',p=>p.endsWith('verified-checks.json')?Buffer.from('{}'):readFileSync(p)),/Invalid native segment/);
 const path='qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json';
 const base=JSON.parse(readFileSync('qa/certification/verified-checks.json'));const duplicate=structuredClone(s);duplicate.records[0].id=base.semantic_admissions.records[0].id;
 assert.throws(()=>readNativeAdmissionSegment('MAT-ARIT-01','simulacro',p=>p===path?Buffer.from(JSON.stringify(duplicate)):readFileSync(p)),/Duplicate native admission/);
});
