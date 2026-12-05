// Execute the same audited browser harness on the repaired projection without
// rewriting the historically pinned script or claiming an old H receipt.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
const old=new URL('./audit-cell-exclusive-browser.mjs',import.meta.url);
const bytes=readFileSync(old);
const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.equal(blob,'753ad702bb5f771b5aab31fea6a8960a31ab6172','historical browser harness drift');
const replace=(s,from,to)=>{assert.equal(s.split(from).length,2,'missing unique harness anchor '+from);return s.replace(from,to)};
let code=replace(bytes.toString('utf8'),"import {cellExamCandidates as actual} from '../data/cellCandidates.js';","import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';\nconst actual=projectCellRepairs().rows.filter(q=>q.bankRole==='simulacro');");
code=replace(code,"authority:'CELL_EXCLUSIVE_COMPONENT_BROWSER_NO_PASS'","authority:'CELL_REPAIRED_EXCLUSIVE_BROWSER_SUBCHECK_NO_PASS'");
code=replace(code,"reports/adm-cell-exclusive-browser.json","reports/adm-cell-repaired-exclusive-browser.json");
code=replace(code,"ADM_CELL_EXCLUSIVE_ROUTE_BROWSER ","ADM_CELL_REPAIRED_EXCLUSIVE_ROUTE_BROWSER ");
const temp=fileURLToPath(new URL('./.adm-cell-repaired-exam-'+process.pid+'.mjs',import.meta.url));
try{
 writeFileSync(temp,code,{flag:'wx'});
 const result=spawnSync(process.execPath,[temp],{stdio:'inherit',env:process.env});
 if(result.error)throw result.error;
 assert.equal(result.status,0,'repaired browser harness failed');
 const receipt=JSON.parse(readFileSync('reports/adm-cell-repaired-exclusive-browser.json','utf8'));
 assert.equal(receipt.authority,'CELL_REPAIRED_EXCLUSIVE_BROWSER_SUBCHECK_NO_PASS');
 assert.equal(receipt.fixture_only,true);assert.equal(receipt.semantic_pass,0);
 const actual=projectCellRepairs().rows.filter(q=>q.bankRole==='simulacro');
 const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
 const expected=new Map(actual.map(q=>[q.id,sha(q)]));
 assert.equal(receipt.records.length,18);assert.equal(new Set(receipt.records.map(r=>r.id)).size,18);
 for(const row of receipt.records){
  assert.equal(row.visible_sha,expected.get(row.id),'repaired exact visible identity');
  assert.equal(row.deferred_review_verified,true);assert.equal(row.visible_options_verified,true);
 }
 console.log('ADM_CELL_REPAIRED_EXAM_H_SUMMARY '+JSON.stringify({ids:18,changed:6,forms:15,fixture_only:true,semantic_pass:0}));
}finally{if(existsSync(temp))unlinkSync(temp)}
