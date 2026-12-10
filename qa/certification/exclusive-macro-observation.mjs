// Current macro observer; native scoped publication readers remain authoritative.
// No new admission, no extension of their historical evidence, no exam activation.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';

// Exact normalized visible identity screen only. Historical admissions remain
// historical; the screen does not adjudicate G, certify the union or grant PASS.
export function observeExclusiveIdentity(bank,legacyBank){
 const result={authority:'EXACT_IDENTITY_SCREEN_ONLY_NO_PASS',exclusive_inventory:bank.length,
  legacy_inventory:null,exclusive_duplicate_stimuli:bank.length-new Set(bank.map(stimulusKey)).size,
  legacy_id_overlaps:null,legacy_stimulus_overlaps:null,status:'UNKNOWN',exclusive_union_verified:false};
 if(legacyBank===undefined)return result;
 assert.ok(Array.isArray(legacyBank)&&legacyBank.every(q=>typeof q?.id==='string'&&q.id),'invalid legacy identity inventory');
 const ids=new Set(legacyBank.map(q=>q.id)),stimuli=new Set(legacyBank.map(stimulusKey));
 assert.equal(ids.size,legacyBank.length,'duplicate legacy identity ID');
 result.legacy_inventory=legacyBank.length;
 result.legacy_id_overlaps=bank.filter(q=>ids.has(q.id)).length;
 result.legacy_stimulus_overlaps=bank.filter(q=>stimuli.has(stimulusKey(q))).length;
 result.status=result.exclusive_duplicate_stimuli||result.legacy_id_overlaps||result.legacy_stimulus_overlaps?'REVIEW':'NO_EXACT_OVERLAP_OBSERVED';
 return result;
}

export function combineExclusiveObservations(checkout,build,segments,legacyBank){
 assert.match(checkout,/^[a-f0-9]{40}$/);
 const {EXCLUSIVE_BANK:bank,EXCLUSIVE_ADMISSIONS:admissions,CONTRACT:contract}=build;
 assert.ok(Array.isArray(bank)&&Array.isArray(admissions)&&Array.isArray(segments),'invalid exclusive observation');
 assert.ok(contract?.bank_role==='simulacro'&&Number.isSafeInteger(contract.total)&&contract.total>0,'invalid exam contract');
 const byId=new Map(bank.map(q=>[q.id,q])),accepted=new Map(admissions.map(a=>[a.id,a]));
 assert.equal(byId.size,bank.length,'duplicate exclusive inventory ID');
 assert.equal(accepted.size,admissions.length,'duplicate exclusive admission ID');
 assert.ok(bank.every(q=>typeof q.id==='string'&&q.id&&q.bankRole==='simulacro'&&!q.candidateOnly&&!q.reviewStatus),'invalid exclusive inventory role');
 const records=[],seen=new Set(),byScope=new Map(),curricula=new Set();
 for(const {scope,area,topic,subtopic,records:rows} of segments){
  const key=JSON.stringify([area,topic,subtopic]);
  assert.ok(typeof scope==='string'&&scope&&!byScope.has(scope)&&!curricula.has(key)&&Array.isArray(rows),'duplicate or invalid exclusive scope');
  assert.ok(contract.areas.some(a=>a.id===area&&a.subtopics.some(s=>s.topic===topic&&s.subtopic===subtopic)),'scope outside exam contract');
  curricula.add(key);byScope.set(scope,0);
  for(const row of rows){
   // Only the native observation schema may enter the shared report.
   // A caller must not attach reserved question payloads or arbitrary evidence.
   assert.deepEqual(Object.keys(row).sort(),[
    'id','content_hash','reviewed_content_hash','bank_role','scope','criteria_revision',
    'semantic_status','oracle_status','scores','publication','teacher_status','empirical_status'
   ].sort(),'unexpected or missing exclusive observation field');
   assert.ok(typeof row.reviewed_content_hash==='string'&&/^[a-f0-9]{64}$/.test(row.reviewed_content_hash),'invalid reviewed content hash');
   assert.ok(typeof row.criteria_revision==='string'&&row.criteria_revision.trim(),'missing criteria revision');
   const q=byId.get(row.id),a=accepted.get(row.id);
   assert.ok(q&&a&&!seen.has(row.id),'unobserved or duplicate exclusive admission');
   assert.deepEqual(row.scope,{area,topic,subtopic,level:q.level},'exclusive curricular scope mismatch');
   assert.ok(q.area===area&&q.topic===topic&&q.subtopic===subtopic&&contract.levels.includes(q.level),'exclusive payload scope mismatch');
   assert.equal(row.content_hash,digest(q),'exclusive observed hash mismatch');
   assert.equal(a.content_hash,row.content_hash,'exclusive admission hash mismatch');
   assert.ok(a.bank_role==='simulacro'&&row.bank_role==='simulacro'&&a.semantic_status==='PASS_SEMANTIC'&&row.semantic_status===a.semantic_status&&a.oracle_status==='VERIFIED'&&row.oracle_status===a.oracle_status,'invalid exclusive admission authority');
   assert.ok([...'ABCDEFGH'].every(k=>a.criteria?.[k]?.status==='ASSESSED_SUFFICIENT'&&Number.isInteger(a.criteria[k].score)&&a.criteria[k].score>=3&&a.criteria[k].score<=4)&&a.criteria.B.oracle_status==='VERIFIED','invalid exclusive rubric');
   assert.deepEqual(row.scores,Object.fromEntries([...'ABCDEFGH'].map(k=>[k,a.criteria[k].score])),'exclusive observed rubric mismatch');
   assert.deepEqual(row.publication,a.publication,'exclusive publication mismatch');
   assert.ok(typeof a.publication?.checkout==='string'&&/^[a-f0-9]{40}$/.test(a.publication.checkout)&&Number.isSafeInteger(a.publication.ci_run)&&a.publication.ci_run>0&&typeof a.publication.render_deploy==='string'&&/^dep-[a-z0-9]+$/.test(a.publication.render_deploy),'missing exclusive publication provenance');
   assert.equal(row.teacher_status,a.teacher_status);assert.equal(row.empirical_status,a.empirical_status);
   seen.add(row.id);records.push(row);byScope.set(scope,byScope.get(scope)+1);
  }
 }
 assert.equal(seen.size,accepted.size,'unobserved native exclusive admissions');
 return {schema:1,authority:'NATIVE_EXCLUSIVE_BUILD_OBSERVATION_NO_NEW_PASS',repository:'c2melendez/academia-paa-phuma',checkout,scope:'MULTI_SCOPE',
  inventory:bank.length,semantic_pass:records.length,pending:bank.length-records.length,contract_target:contract.total,
  records,by_scope:Object.fromEntries(byScope),identity_screen:observeExclusiveIdentity(bank,legacyBank),full_exam_enabled:false,new_pass:0};
}
