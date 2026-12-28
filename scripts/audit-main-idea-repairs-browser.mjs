// Run the existing browser assertions against the eight repaired Idea principal
// identities, with a private temporary checkout projection, never the deployed
// bank. This produces H subcheck evidence only: no PASS, no admission, no export.
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {projectMainIdeas} from '../qa/certification/main-idea-repairs.mjs';
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const playwrightRoot=process.env.ADM_PLAYWRIGHT_ROOT;
assert.ok(playwrightRoot,'ADM_PLAYWRIGHT_ROOT required');
const playwrightVersion=JSON.parse(readFileSync(join(playwrightRoot,'node_modules/playwright/package.json'),'utf8')).version;
const contrast=process.argv.includes('--contrast');
const balanced=process.argv.includes('--balanced');
const rows=projectMainIdeas(undefined,{contrast,balanced}).filter(r=>!(contrast||balanced)||r.previous_candidate_digest);
const count=balanced?2:contrast?4:8;
const output=balanced?'reports/adm-main-idea-balanced-browser.json':contrast?'reports/adm-main-idea-contrast-browser.json':'reports/adm-main-idea-repairs-browser.json';
assert.equal(rows.length,count,'repair inventory drift');
const candidates=rows.map(r=>r.candidate);
const ids=candidates.map(q=>q.id).sort();
const root=process.cwd(),temp=mkdtempSync(join(tmpdir(),'adm-main-idea-'));
const original=readFileSync('scripts/audit-adm-r92-browser.mjs','utf8');
const replace=(source,from,to)=>{assert.equal(source.split(from).length,2,'unexpected source fragment '+from);return source.replace(from,to);};
try{
 for(const name of ['data','src','scripts','index.html','package.json'])cpSync(resolve(root,name),join(temp,name),{recursive:true});
 writeFileSync(join(temp,'data/mainIdeaRepairProjection.js'),
  'const REPAIRS = '+JSON.stringify(candidates)+';\n'+
  'export function applyMainIdeaRepairProjection(bank){\n'+
  ' const byId=new Map(REPAIRS.map(q=>[q.id,q])); let n=0;\n'+
  ' const out=bank.map(q=>{const c=byId.get(q.id); if(c){n++;return structuredClone(c);} return q;});\n'+
  ' if(n!==REPAIRS.length) throw Error("main idea repair inventory drift");\n'+
  ' return out;\n}\n');
 const bankPath=join(temp,'data/questionBank.js');
 let bank=readFileSync(bankPath,'utf8');
 bank=replace(bank,'export const BANK=[','const PREDECESSOR_BANK=[');
 bank=replace(bank,'export function coverage(){','export const BANK=applyMainIdeaRepairProjection(PREDECESSOR_BANK);\nexport function coverage(){');
 writeFileSync(bankPath,'import {applyMainIdeaRepairProjection} from "./mainIdeaRepairProjection.js";\n'+bank);
 let runner=replace(original,"const cohort=BANK.filter(q=>q.editorialRevision==='ADM-R92');","const cohort=BANK.filter(q=>"+JSON.stringify(ids)+".includes(q.id));");
 runner=replace(runner,'assert.equal(cohort.length,20)','assert.equal(cohort.length,'+count+')');
 runner=replace(runner,'assert.equal(records.length,20)','assert.equal(records.length,'+count+')');
 runner=replace(runner,'SIM_R92_H_ID ','ADM_MAIN_IDEA_REPAIRS_H_ID ');
 runner=replace(runner,'reports/adm-r92-browser-h.json',output);
 runner=replace(runner,'ids:20,study_paths:80,exam_review_paths:80',`ids:${count},study_paths:${count*4},exam_review_paths:${count*4}`);
 runner=replace(runner,'authority:\'BROWSER_SUBCHECK_NO_SEMANTIC_PASS\'','authority:\'ISOLATED_CANDIDATE_BROWSER_NO_PASS_NO_ACTIVATION\'');
 writeFileSync(join(temp,'scripts/audit-main-idea-repairs-runner.mjs'),runner);
 const child=spawnSync(process.execPath,['scripts/audit-main-idea-repairs-runner.mjs'],{cwd:temp,env:{...process.env,PORT:'4177'},stdio:'inherit',timeout:600000});
 assert.equal(child.status,0,JSON.stringify({status:child.status,signal:child.signal,error:String(child.error??'')}));
 const report=JSON.parse(readFileSync(join(temp,output),'utf8'));
 const projected=new Map(candidates.map(q=>[q.id,q]));
 assert.equal(report.records.length,count);
 assert.deepEqual(report.records.map(r=>r.id).sort(),ids);
 for(const r of report.records){
  assert.equal(r.content_hash,hash(projected.get(r.id)));
  assert.equal(r.study_paths,4);
  assert.equal(r.exam_review_paths,4);
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(r.H_status,'BROWSER_SUBCHECK_EXECUTED');
 }
 report.scope=count+' repaired Idea principal identities in isolated temporary projection; active production bank unchanged';
 report.checkout=checkout;
 report.command='ADM_PLAYWRIGHT_ROOT=<root> node scripts/audit-main-idea-repairs-browser.mjs'+(balanced?' --balanced':contrast?' --contrast':'');
 report.exit_code=0;
 report.playwright_version=playwrightVersion;
 report.runner_source_sha256=createHash('sha256').update(original).digest('hex');
 report.runner_sha256=createHash('sha256').update(readFileSync(join(temp,'scripts/audit-main-idea-repairs-runner.mjs'))).digest('hex');
 report.projection_sha256=createHash('sha256').update(readFileSync(join(temp,'data/mainIdeaRepairProjection.js'))).digest('hex');
 report.candidates=rows.map(r=>({id:r.id,objective:r.objective,prior:r.prior,private_hash:r.private_hash,candidate_digest:r.candidate_digest,browser_content_hash:hash(r.candidate),before:r.before,after:r.after}));
 report.limits='Chromium keyboard and DOM checks on the isolated projection; not screen-reader, contrast, full H, teacher or empirical certification.';
 mkdirSync('reports',{recursive:true});
 writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log('ADM_MAIN_IDEA_REPAIRS '+JSON.stringify({ids:count,study_paths:count*4,exam_review_paths:count*4,new_pass:0,activation:false}));
}finally{rmSync(temp,{recursive:true,force:true});}
