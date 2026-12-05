// Reuse the pinned real-browser harness without editing historical H evidence.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
const original=new URL('./audit-cell-study-repaired-browser.mjs',import.meta.url);
const raw=readFileSync(original);
assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),'d968f700686f993d9f972e411e525a61e75b3069','historical browser harness changed');
let s=raw.toString('utf8');
function once(from,to){assert.equal(s.split(from).length,2,'browser adaptation anchor '+from);s=s.replace(from,to);}
once("import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';","import {projectCellStudyRemainingPairs} from '../qa/certification/cell-study-remaining-pairs.mjs';");
once('const p=projectCellRepairs(),study=', 'const p=projectCellStudyRemainingPairs(),study=');
once('const queue=study.slice(),records=[];','const changed=new Set(p.changes.map(c=>c.id));\nassert.equal(changed.size,15);\nconst queue=study.filter(q=>changed.has(q.id)),records=[];\nassert.equal(queue.length,15);');
once('choices=[q.correct,(q.correct+1)%4]','choices=[q.correct,(q.correct+1)%4,(q.correct+2)%4,(q.correct+3)%4]');
once('correct_path:true,distractor_path:true,','correct_path:true,distractor_path:true,all_distractors:true,');
once('assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);','assert.equal(records.length,15);assert.equal(new Set(records.map(q=>q.id )).size,15);');
once('CELL_REPAIRED_STUDY_BROWSER_SUBCHECK_NO_PASS','CELL_REMAINING_PAIR_STUDY_BROWSER_SUBCHECK_NO_PASS');
once('ids:150,response_paths:300,correct:150,distractor:150','ids:15,response_paths:60,correct:15,distractor:45');
once('Not publication; no full selector count reconciliation or all distractors exercised.','All four alternatives exercised for fifteen successors; not publication or full selector capacity.');
once('reports/adm-cell-repaired-study-browser.json','reports/adm-cell-remaining-pair-study-browser.json');
once('ADM_CELL_REPAIRED_STUDY_H_ID','ADM_CELL_REMAINING_PAIR_STUDY_H_ID');
once('ADM_CELL_REPAIRED_STUDY_H_SUMMARY','ADM_CELL_REMAINING_PAIR_STUDY_H_SUMMARY');
const temporary=new URL('./.focused-browser-'+randomUUID()+'.mjs',import.meta.url);
writeFileSync(temporary,s,{flag:'wx'});
try{await import(temporary.href);}finally{unlinkSync(temporary);}
