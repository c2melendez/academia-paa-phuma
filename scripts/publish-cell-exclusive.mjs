// Successor to the immutable pending projection: E1 grants eligibility only
// to the nine exact published identities. The 24 historical admissions survive.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {prepareCellPublication as preparePending} from './publish-cell-exclusive-pending.mjs';
import {reconcileCellE1,reconcileCellContinuationE1} from '../qa/certification/cell-publication-e1.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {prepareCellContinuation} from '../qa/certification/cell-exam-continuation-admission.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
const contract=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
export function prepareCellPublication(options={}){
 const p=preparePending(options),cellAdmissions=reconcileCellE1(p.cell,{...(options.proof?{proof:options.proof}:{}),...(options.reader?{reader:options.reader}:{})});
 const admissions=[...p.old.admissions,...cellAdmissions];
 assert.equal(admissions.length,33);assert.equal(new Set(admissions.map(x=>x.id)).size,33);
 assert.ok(p.cell.held.every(h=>!admissions.some(x=>x.id===h.id)));
 return {...p,authority:'NATIVE_CELL_PARTIAL_PUBLISHED_E1',admissions,cellAdmissions,semantic_pass:33};
}
export function observeCellPublication(build,p=prepareCellPublication()){
 assert.deepEqual(build.EXCLUSIVE_BANK,p.bank);assert.deepEqual(build.EXCLUSIVE_ADMISSIONS,p.admissions);assert.deepEqual(build.CONTRACT,contract);
 const records=p.cell.records.map(r=>{
  const q=build.EXCLUSIVE_BANK.find(x=>x.id===r.id),a=build.EXCLUSIVE_ADMISSIONS.find(x=>x.id===r.id);
  assert.equal(digest(q),r.content_hash);assert.equal(a.content_hash,r.content_hash);assert.equal(a.semantic_status,'PASS_SEMANTIC');assert.equal(a.oracle_status,'VERIFIED');assert.deepEqual(a.criteria,r.criteria);
  return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,level:r.level,bank_role:'simulacro',semantic_status:a.semantic_status,oracle_status:a.oracle_status,criteria_revision:'7.11',teacher_status:a.teacher_status,empirical_status:a.empirical_status,publication:a.publication,publication_pending:false};
 });
 return {authority:'NATIVE_CELL_PARTIAL_BUILD_OBSERVATION_NO_PASS',records,inventory:33,operations_certified:24,cell_pending:0,cell_semantic_pass:9,full_exam_enabled:false,new_pass:0};
}
// Extend the existing native projection without adding unobserved PASS.
export function observeCurrentCellPublication(build,p=prepareCellPublication()){
 const next=prepareCellContinuation({historical:p});
 const admissions=reconcileCellContinuationE1(next);
 assert.deepEqual(build.EXCLUSIVE_BANK,[...p.bank,...next.bank]);assert.deepEqual(build.EXCLUSIVE_ADMISSIONS,[...p.admissions,...admissions]);
 const historical=observeCellPublication({...build,EXCLUSIVE_BANK:build.EXCLUSIVE_BANK.slice(0,p.bank.length),EXCLUSIVE_ADMISSIONS:build.EXCLUSIVE_ADMISSIONS.slice(0,p.admissions.length)},p);
 const records=next.records.map((r,i)=>({id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,level:r.level,bank_role:'simulacro',semantic_status:admissions[i].semantic_status,oracle_status:admissions[i].oracle_status,criteria_revision:'7.11',teacher_status:r.teacher_status,empirical_status:r.empirical_status,publication:admissions[i].publication,publication_pending:false}));
 return {...historical,records:[...historical.records,...records],inventory:build.EXCLUSIVE_BANK.length,cell_semantic_pass:historical.cell_semantic_pass+records.length,cell_pending:0,pending_records:[],held_ids:next.remaining.map(x=>x.id)};
}
// Reusable E1 witness for exact pending identities observed in the built bank.
// No questions, options, feedback or keys leave the native build report.
// Scope and cardinality are derived from the actual pending projection.
export function pendingPublicationIdentities(build,report){
 const rows=report.pending_records,byId=new Map(build.EXCLUSIVE_BANK.map(q=>[q.id,q])),admitted=new Set(build.EXCLUSIVE_ADMISSIONS.map(a=>a.id));
 assert.ok(Array.isArray(rows));assert.equal(rows.length,report.cell_pending);
 assert.equal(byId.size,build.EXCLUSIVE_BANK.length);
 assert.equal(new Set(rows.map(x=>x.id)).size,rows.length);
 return rows.map(r=>{
  const q=byId.get(r.id);
  assert.ok(q&&!admitted.has(r.id),'pending publication identity absent or already admitted '+r.id);
  assert.equal(q.bankRole,'simulacro');assert.equal(r.bank_role,q.bankRole);assert.equal(r.level,q.level);
  assert.equal(r.content_hash,digest(q));assert.match(r.reviewed_content_hash,/^[a-f0-9]{64}$/);
  assert.equal(r.semantic_status,'REVIEW');assert.equal(r.oracle_status,'VERIFIED');assert.equal(r.publication_pending,true);
  return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,bank_role:r.bank_role,level:r.level,semantic_status:r.semantic_status,oracle_status:r.oracle_status,publication_pending:true,new_pass:0};
 });
}
export async function publishCellExclusive(dist='dist'){
 const p=prepareCellPublication(),path=join(dist,'data/contractualPublished.js');
 const url=pathToFileURL(fileURLToPath(new URL('../'+path,import.meta.url))).href;
 const existing=await import(url);
 assert.deepEqual(existing.EXCLUSIVE_BANK,p.old.bank);assert.deepEqual(existing.EXCLUSIVE_ADMISSIONS,p.old.admissions);assert.deepEqual(existing.CONTRACT,contract);
 const continuation=prepareCellContinuation({historical:p});
 const next={CONTRACT:contract,EXCLUSIVE_BANK:[...p.bank,...continuation.bank],EXCLUSIVE_ADMISSIONS:[...p.admissions,...reconcileCellContinuationE1(continuation)]};
 writeFileSync(path,Object.entries(next).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 const actual=await import(url+'?cell=2'),report=observeCurrentCellPublication(actual,p);
 await assert.rejects(()=>prepareContractualPlan(actual.EXCLUSIVE_BANK,actual.CONTRACT,actual.EXCLUSIVE_ADMISSIONS),/Déficit/);
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-cell-partial-publication.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_CELL_PARTIAL_PUBLICATION '+JSON.stringify({inventory:report.inventory,operations_certified:24,cell_pending:report.cell_pending,cell_semantic_pass:report.cell_semantic_pass,full_exam_enabled:false,new_pass:0}));
 console.log('ADM_CELL_R250_NATIVE_ADMISSION '+JSON.stringify({adjudicated_pending_publication:report.cell_pending,held:report.held_ids.length,prior_pass:report.cell_semantic_pass,new_pass:0,ids:report.pending_records.map(x=>x.id)}));
 for(const record of report.records)console.log('ADM_CELL_PARTIAL_PUBLICATION_ID '+JSON.stringify(record));
 for(const record of pendingPublicationIdentities(actual,report))console.log('ADM_NATIVE_PENDING_PUBLICATION_ID '+JSON.stringify(record));
 return report;
}
if(process.argv[1]===fileURLToPath(import.meta.url))await publishCellExclusive();
