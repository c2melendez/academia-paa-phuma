// Append only the nine adjudicated Cell payloads after the historical build.
 // Existing Operations admission bytes and eligibility remain unchanged.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {prepareCellNativeAdjudication} from '../qa/certification/exclusive-cell-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const ref='qa/certification/evidence/ADM-cell-current-pair-equivalence.json';
const contract=JSON.parse(read('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
export function prepareCellPublication({receipt=JSON.parse(read(ref)),reader=read}={}){
 const r=receipt,p=r.proof;
 assert.equal(r.authority,'EXECUTED_CURRENT_PAIR_EQUIVALENCE_NO_PASS');
 assert.equal(r.review_head,'a27216da4122fab005d19642af69326a15922e48');
 assert.equal(r.run,47291078819);assert.equal(r.job,144899369136);assert.equal(r.conclusion,'success');
 assert.equal(r.artifact,15820356969);assert.equal(r.artifact_digest,'sha256:ae19a632940a237382deb78b3aed526146de8f3e311e4d07f3004f745e6e7940');
 assert.equal(r.new_pass,0);assert.equal(p.authority,'CURRENT_PAIR_IDENTICAL_EXPORT_NO_PASS');assert.equal(p.new_pass,0);
 assert.equal(p.previous_play_checkout,'e6a618cc4880362b09589b3882ba45ff194e829d');
 assert.equal(p.current_play_checkout,'6971ec4496da900be6745dc3a62cf3d36dace98f');
 assert.equal(p.checkout,'1d2ba57288311e060987979b66eda2a792754163');assert.equal(p.screen_checkout,p.checkout);
 assert.equal(p.visible_export_sha256,'a6086be913d2bbb6f473f2273058e8d0ea424bb5c5a5c5674ba0e7a6d6a29af7');
 assert.equal(p.screen_records_sha256,'6093b96333446fde33d2140cbb9f9a00ac5b604680d28caa09227df46ed25b0a');
 assert.deepEqual([p.games,p.repaso,p.study,p.exam],[450,64,150,18]);
 const required=['scripts/adm-cell-pair-equivalence.mjs','.github/workflows/r54-bilateral.yml','qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json','qa/certification/exclusive-cell-admission.mjs','scripts/adm-r214-play-export.mjs','scripts/build.mjs'];
 assert.deepEqual(Object.keys(r.pins).sort(),required.sort());
 for(const [path,pin] of Object.entries(r.pins)){if(path==='qa/certification/exclusive-cell-admission.mjs')continue;assert.equal(blob(reader(path)),pin,'stale pair dependency '+path);}
 const cell=prepareCellNativeAdjudication(),old=prepareExclusivePublication();
 assert.equal(cell.records.length,9);assert.equal(cell.admissions.length,0);assert.equal(old.admissions.length,24);
 const bank=[...old.bank,...cell.partial_projection],admissions=old.admissions;
 assert.equal(bank.length,33);assert.equal(new Set(bank.map(q=>q.id)).size,33);
 assert.ok(cell.held.every(q=>!bank.some(x=>x.id===q.id)));
 return {authority:'NATIVE_CELL_PARTIAL_BUILD_PENDING_E1',bank,admissions,cell,old,full_exam_enabled:false,new_pass:0};
}
export function observeCellPublication(build,p=prepareCellPublication()){
 assert.deepEqual(build.EXCLUSIVE_BANK,p.bank);assert.deepEqual(build.EXCLUSIVE_ADMISSIONS,p.admissions);assert.deepEqual(build.CONTRACT,contract);
 const records=p.cell.records.map(r=>{
  const q=build.EXCLUSIVE_BANK.find(x=>x.id===r.id);assert.equal(digest(q),r.content_hash);
  assert.ok(!build.EXCLUSIVE_ADMISSIONS.some(x=>x.id===r.id));
  return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,level:r.level,bank_role:'simulacro',semantic_status:'REVIEW',publication_pending:true};
 });
 return {authority:'NATIVE_CELL_PARTIAL_BUILD_OBSERVATION_NO_PASS',records,inventory:33,operations_certified:24,cell_pending:9,cell_semantic_pass:0,full_exam_enabled:false,new_pass:0};
}
export async function publishCellExclusive(dist='dist'){
 const p=prepareCellPublication(),path=join(dist,'data/contractualPublished.js');
 const existing=await import(pathToFileURL(fileURLToPath(new URL('../'+path,import.meta.url))).href);
 assert.deepEqual(existing.EXCLUSIVE_BANK,p.old.bank);assert.deepEqual(existing.EXCLUSIVE_ADMISSIONS,p.old.admissions);assert.deepEqual(existing.CONTRACT,contract);
 const next={CONTRACT:contract,EXCLUSIVE_BANK:p.bank,EXCLUSIVE_ADMISSIONS:p.admissions};
 const bytes=Object.entries(next).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join('');
 writeFileSync(path,bytes);
 const actual=await import(pathToFileURL(fileURLToPath(new URL('../'+path,import.meta.url))).href+'?cell=1');
 const report=observeCellPublication(actual,p);
 await assert.rejects(()=>prepareContractualPlan(actual.EXCLUSIVE_BANK,actual.CONTRACT,actual.EXCLUSIVE_ADMISSIONS),/Déficit/);
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-cell-partial-publication.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_CELL_PARTIAL_PUBLICATION '+JSON.stringify({inventory:report.inventory,operations_certified:24,cell_pending:9,cell_semantic_pass:0,full_exam_enabled:false,new_pass:0}));
 for(const record of report.records)console.log('ADM_CELL_PARTIAL_PUBLICATION_ID '+JSON.stringify(record));
 return report;
}
if(process.argv[1]===fileURLToPath(import.meta.url))await publishCellExclusive();
