// Run the existing browser assertions against the actual R116 successors,
// with a private temporary checkout projection, never the deployed bank.
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {R116_SUCCESSORS,projectR116} from '../data/disciplinaryR116Successors.js';
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const root=process.cwd(),temp=mkdtempSync(join(tmpdir(),'adm-r121-'));
const original=readFileSync('scripts/audit-adm-r92-browser.mjs','utf8');
const replace=(source,from,to)=>{assert.equal(source.split(from).length,2,'unexpected source fragment '+from);return source.replace(from,to);};
try{
 for(const name of ['data','src','scripts','index.html','package.json'])cpSync(resolve(root,name),join(temp,name),{recursive:true});
 const bankPath=join(temp,'data/questionBank.js');
 let bank=readFileSync(bankPath,'utf8');
 bank=replace(bank,'export const BANK=[','const PREDECESSOR_BANK=[');
 bank=replace(bank,'export function coverage(){','export const BANK=projectR116(PREDECESSOR_BANK);\nexport function coverage(){');
 writeFileSync(bankPath,'import {projectR116} from "./disciplinaryR116Successors.js";\n'+bank);
 let runner=replace(original,"q.editorialRevision==='ADM-R92'","q.editorialRevision==='ADM-R116'");
 runner=replace(runner,'assert.equal(cohort.length,20)','assert.equal(cohort.length,17)');
 runner=replace(runner,'assert.equal(records.length,20)','assert.equal(records.length,17)');
 runner=replace(runner,'SIM_R92_H_ID ','SIM_R121_H_ID ');
 runner=replace(runner,'reports/adm-r92-browser-h.json','reports/adm-r121-browser-h.json');
 runner=replace(runner,'ids:20,study_paths:80,exam_review_paths:80','ids:17,study_paths:68,exam_review_paths:68');
 writeFileSync(join(temp,'scripts/audit-adm-r121-browser.mjs'),runner);
 const child=spawnSync(process.execPath,['scripts/audit-adm-r121-browser.mjs'],{cwd:temp,env:{...process.env,PORT:'4176'},stdio:'inherit',timeout:240000});
 assert.equal(child.status,0,JSON.stringify({status:child.status,signal:child.signal,error:String(child.error??'')}));
 const report=JSON.parse(readFileSync(join(temp,'reports/adm-r121-browser-h.json'),'utf8'));
 const projected=new Map(projectR116(BANK).map(q=>[q.id,q]));
 assert.equal(report.records.length,17);
 assert.deepEqual(report.records.map(r=>r.id).sort(),R116_SUCCESSORS.map(r=>r.id).sort());
 for(const r of report.records){assert.equal(r.content_hash,hash(projected.get(r.id)));assert.equal(r.study_paths,4);assert.equal(r.exam_review_paths,4);assert.equal(r.semantic_status,'REVIEW');}
 report.authority='ISOLATED_CANDIDATE_BROWSER_NO_PASS_NO_ACTIVATION';
 report.runner_source_sha256=createHash('sha256').update(original).digest('hex');
 report.candidate_runner_sha256=createHash('sha256').update(runner).digest('hex');
 report.scope='17 R116 successors in isolated temporary projection; active production bank unchanged';
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r121-browser-h.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R121_BROWSER '+JSON.stringify({ids:17,study_paths:68,exam_review_paths:68,new_pass:0,activation:false}));
}finally{rmSync(temp,{recursive:true,force:true});}
