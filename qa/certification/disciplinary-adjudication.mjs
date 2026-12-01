// Individual editorial review plus observed browser evidence; no family scoring.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';
const file=new URL('./evidence/ADM-R106-disciplinary-individual.json',import.meta.url);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
export function readDisciplinaryReview(data=JSON.parse(readFileSync(file)),read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 if(data.authority!=='INDIVIDUAL_DISCIPLINARY_REVIEW_NO_PASS'||data.repository!=='c2melendez/academia-paa-phuma'||data.source_browser.run!==46716998849||data.source_browser.job!==142891707402||data.source_browser.checkout!=='79d824898d37331aa5ea507078fef55a5e161037'||data.source_editorial.run!==46726924860||data.source_editorial.job!==142927392828||data.source_browser.conclusion!=='success'||data.source_editorial.conclusion!=='success')throw Error('invalid R106 provenance');
 const deps=data.source_browser.git_blob_dependencies;
 if(Object.keys(deps).length!==8)throw Error('missing browser dependencies');
 const current=Object.entries(deps).every(([p,h])=>blob(read(p))===h);
 const rows=new Map(data.records.map(r=>[r.id,r]));
 if(rows.size!==32||data.records.length!==32)throw Error('invalid R106 cohort');
 return {data,rows,current};
}
export function assessDisciplinary(q,e,review){
 const row=review.rows.get(q.id);if(!row)return null;
 if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q))throw Error('live identity drift '+q.id);
 if(row.repair||row.content_hash!==e.content_hash||row.prompt!==q.prompt||row.answer!==q.options[q.correct])return null;
 if(!['espanol','naturales'].includes(q.area)||q.passage||q.visual||q.options.length!==4||new Set(q.options).size!==4||!row.reason.trim())return null;
 const assessed={},evidence=[{source:'qa/certification/evidence/ADM-R106-disciplinary-individual.json',content_hash:e.content_hash,run:review.data.source_editorial.run,job:review.data.source_editorial.job}];
 const add=(k,reason,extra={})=>assessed[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra};
 add('B','Reconstrucción individual del estímulo: '+row.reason,{score:4,oracle_status:'VERIFIED'});
 add('D','Estímulo textual completo, datos y decisión explícitos: '+row.prompt);
 const feedback=q.options.flatMap((_,i)=>i===q.correct?[]:[distinctOptionFeedback(q,i)]);
 if(JSON.stringify(feedback)===JSON.stringify(row.observed_distractors)&&new Set(feedback).size===3&&feedback.every(x=>x.length>25)&&q.explanation?.trim()){
  // The individual reviewer explicitly distinguished the key and evaluated the existing causal explanations.
  add('E',row.reason+' Retroalimentación observada: '+feedback.join(' | ')+' Solución: '+q.explanation);
 }
 const b=row.browser,checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
 if(review.current&&row.browser_content_hash===hash(q)&&b.content_hash===hash(q)&&b.study_paths===4&&b.exam_review_paths===4&&b.H_status==='BROWSER_SUBCHECK_EXECUTED'&&JSON.stringify(b.checks)===JSON.stringify(checks)){
  add('H','Estímulo textual sin dependencia de figura o color; cuatro decisiones en estudio y cuatro en examen/revisión verificadas con teclado, foco y retroalimentación textual. No prueba lector de pantalla ni dispositivo físico.',{evidence:[...evidence,{source:'CI R98',checkout:review.data.source_browser.checkout,run_id:review.data.source_browser.run,job_id:review.data.source_browser.job,browser_content_hash:row.browser_content_hash,git_blob_dependencies:review.data.source_browser.git_blob_dependencies}]});
 }
 return assessed;
}
