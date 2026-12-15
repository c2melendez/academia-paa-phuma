import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
const file=new URL('./evidence/MAT-ARIT-01-R89-H.json',import.meta.url);
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
export function readHReceipt(data=JSON.parse(readFileSync(file)),read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 if(data.authority!=='INDIVIDUAL_H_REVIEW_ON_EXECUTED_BROWSER_EVIDENCE'||data.repository!=='c2melendez/academia-paa-phuma'||data.scope!=='MAT-ARIT-01'||data.conclusion!=='success'||!(/^[a-f0-9]{40}$/.test(data.checkout))||!Number.isSafeInteger(data.run_id)||data.run_id<=0||!Number.isSafeInteger(data.job_id)||data.job_id<=0)throw Error('invalid H provenance');
 const required=["src/main.js","src/feedback.js","scripts/audit-adm-r88-browser.mjs","index.html","src/catalog.js","src/style.css","src/visualRenderer.js"];
 if(Object.keys(data.git_blob_dependencies).sort().join('|')!==required.sort().join('|'))throw Error('invalid H dependencies');
 const current=required.every(p=>visualDependencyMatches('R89',data,p,data.git_blob_dependencies[p],read));
 const rows=new Map();
 for(const r of data.records){
  if(rows.has(r.id)||!(/^[a-f0-9]{64}$/.test(r.content_hash))||r.study_paths!==4||r.exam_review_paths!==4||r.H_status!=='BROWSER_SUBCHECK_EXECUTED'||r.semantic_status!=='REVIEW'||r.score!==3||typeof r.reason!=='string'||!r.reason.trim()||JSON.stringify(r.checks)!==JSON.stringify(checks))throw Error('invalid H row');
  rows.set(r.id,r);
 }
 if(rows.size!==18)throw Error('incomplete H cohort');
 return {data,rows,current};
}
export function assessH(q,e,receipt){
 const r=receipt.rows.get(q.id);
 if(!r)return null;
 // R88 logged SHA256 of the original JSON field order, not the canonical RDG digest.
 // Verify both independently; never rewrite a historical evidence hash.
 const browserHash=createHash('sha256').update(JSON.stringify(q)).digest('hex');
 if(!receipt.current||r.content_hash!==browserHash||e.content_hash!==digest(q))return {status:'STALE_SUBCHECK',score:null,evidence:[]};
 if(q.area!=='matematicas'||q.topic!=='Aritmética'||q.subtopic!=='Operaciones'||q.visual||q.passage)return null;
 return {status:'ASSESSED_SUFFICIENT',score:3,reason:r.reason+' Chromium: 4 trayectorias estudio y 4 examen/revisión, teclado, foco y estados en texto. '+receipt.data.limits,evidence:[{content_hash:e.content_hash,browser_content_hash:r.content_hash,browser_hash_algorithm:'sha256-json-insertion-order',checkout:receipt.data.checkout,run_id:receipt.data.run_id,job_id:receipt.data.job_id,source:'qa/certification/evidence/MAT-ARIT-01-R89-H.json',git_blob_dependencies:receipt.data.git_blob_dependencies}]};
}
