// Execute current changed Study candidates on the existing compiled UI.
 // Historical browser harness is pinned and untouched; no public candidate writes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync,existsSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {projectCellTransferSuccessors} from '../qa/certification/cell-study-cohort-recovery.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';

const pins=new Map([
 ['004','2fc8c4f78fea270fcc10a446a57d2fb2dd3cee46ed23568e600928d16a9e4933'],
 ['028','1c0e905582b2fbf327c0a283e24f25ea78d72b89af0ba78b9b3a01d22340863a'],
 ['034','f7e4ce1594423c052e80069440f4ab045b714b7ebaca6870dcf511a86e4b5d29'],
 ['048','c9452e8d9703254845d4c6e88fdab9bd8a406f1089a50fa45334e25fd90dc4f6'],
 ['049','12798bb7c73b93f51b47b0ee8e90513858dd29520789dcf6db7b3e91b2d0cd6b']
].map(([suffix,hash])=>['adm-estudio-celula-intermedio-'+suffix,hash]));
const p=projectCellTransferSuccessors();
const ids=new Set(pins.keys()),expected=new Map(p.rows.filter(q=>ids.has(q.id)).map(q=>[q.id,q]));
assert.equal(ids.size,5);assert.equal(expected.size,ids.size);
for(const [id,hash] of pins){
 const q=expected.get(id);
 assert.equal(digest(q),hash,'stale H target '+id);
 const reasons=q.options.map((_,i)=>distinctOptionFeedback(q,i)).filter(s=>s.trim());
 assert.equal(new Set(reasons).size,3,'missing distinct feedback '+id);
}
const summary={ids:ids.size,response_paths:4*ids.size,correct:ids.size,distractor:3*ids.size,new_pass:0};
const bytes=readFileSync(new URL('./audit-cell-study-repaired-browser.mjs',import.meta.url));
const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.equal(blob,'d968f700686f993d9f972e411e525a61e75b3069','historical H harness drift');
const replace=(s,from,to)=>{assert.equal(s.split(from).length,2,'missing unique H anchor '+from);return s.replace(from,to)};
// Pass the exact checked snapshot to the isolated harness once, as data.
let code=replace(bytes.toString('utf8'),"import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';","import {readFileSync} from 'node:fs';");
code=replace(code,'const p=projectCellRepairs(),',"const p=JSON.parse(readFileSync(0,'utf8')),");
code=replace(code,'const queue=study.slice(),records=[];','const target=new Set('+JSON.stringify([...ids])+');const queue=study.filter(q=>target.has(q.id)),records=[];');
code=replace(code,'choices=[q.correct,(q.correct+1)%4]','choices=[q.correct,...[0,1,2,3].filter(i=>i!==q.correct)]');
code=replace(code,'correct_path:true,distractor_path:true,fixture_only:true','correct_path:true,distractor_path:true,all_option_paths:[...choices],fixture_only:true');
code=replace(code,'assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);','assert.equal(records.length,target.size);assert.equal(new Set(records.map(q=>q.id)).size,target.size);');
code=replace(code,"authority:'CELL_REPAIRED_STUDY_BROWSER_SUBCHECK_NO_PASS'","authority:'CELL_CURRENT_FIVE_BROWSER_SUBCHECK_NO_PASS'");
code=replace(code,'summary:{ids:150,response_paths:300,correct:150,distractor:150,new_pass:0}','summary:'+JSON.stringify(summary));
code=replace(code,'Not publication; no full selector count reconciliation or all distractors exercised.','All four response paths for the five reviewed Study candidates. Not publication; no full selector count reconciliation or unchanged cohort H renewal.');
code=replace(code,'reports/adm-cell-repaired-study-browser.json','reports/adm-cell-v111-distractor-study-browser.json');
code=replace(code,'ADM_CELL_REPAIRED_STUDY_H_ID ','ADM_CELL_V111_DISTRACTOR_H_ID ');
code=replace(code,'ADM_CELL_REPAIRED_STUDY_H_SUMMARY ','ADM_CELL_V111_DISTRACTOR_H_SUMMARY ');
const temp=fileURLToPath(new URL('./.adm-cell-v111-distractor-'+process.pid+'.mjs',import.meta.url)),reportPath='reports/adm-cell-v111-distractor-study-browser.json';
try{
 rmSync(reportPath,{force:true});writeFileSync(temp,code,{flag:'wx'});
 const run=spawnSync(process.execPath,[temp],{stdio:['pipe','inherit','inherit'],input:JSON.stringify({rows:p.rows}),env:process.env});
 if(run.error)throw run.error;assert.equal(run.status,0,'current H browser harness failed');
 const report=JSON.parse(readFileSync(reportPath,'utf8'));
 assert.equal(report.authority,'CELL_CURRENT_FIVE_BROWSER_SUBCHECK_NO_PASS');
 assert.equal(report.checkout,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
 assert.equal(report.fixture_only,true);assert.deepEqual(report.summary,summary);
 assert.equal(report.records.length,ids.size);assert.equal(new Set(report.records.map(q=>q.id)).size,ids.size);
 for(const q of report.records){
  const native=expected.get(q.id);assert.ok(native);
  assert.equal(q.content_hash,digest(native));assert.equal(q.level,native.level);
  assert.equal(q.correct_path,true);assert.equal(q.distractor_path,true);
  assert.deepEqual([...q.all_option_paths].sort(),[0,1,2,3]);
  assert.equal(q.all_option_paths[0],native.correct);assert.equal(q.fixture_only,true);
  assert.equal(q.semantic_status,'REVIEW');assert.equal(q.new_pass,0);
 }
 report.run_id=process.env.GITHUB_RUN_ID??null;
 report.harness_blob=blob;report.publication_authorized=false;report.new_pass=0;
 writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
 console.log('ADM_CELL_V111_DISTRACTOR_H '+JSON.stringify({checkout:report.checkout,run_id:report.run_id,...report.summary,fixture_only:true,publication_authorized:false}));
}finally{if(existsSync(temp))unlinkSync(temp)}
