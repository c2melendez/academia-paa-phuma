import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {operationsExamCandidates as cohort} from '../data/operationsExamCandidates.js';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));assert.equal(play.checkout,'358f0328c67cb8537c0ccc1f9a99224eb3faa248');assert.equal(play.authority,'OPERATIONS_FINGERPRINTS_ONLY');assert.equal(play.rows.filter(x=>x.kind==='PLAY_PROJECTED').length,450);
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const row=q=>({id:q.id,hash:hash(q),fields:[fingerprintVisible(q.prompt)]});
const peers=[...BANK,...candidateBank(),...activateReviewedR128(readActivation()).map(r=>r.live),...prepareProportions().records.map(r=>r.live),...cohort].map(row);
function compare(x,rows){const exact=[],compound=[],structural=[],near=[];for(const y of rows){let e=false,c=false,s=false,n=0;for(const a of x.fields)for(const b of y.fields){e||=a.task_sha256===b.task_sha256;c||=a.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&b.expression_signals.some(w=>w.kind==='COMPOUND_EXPRESSION'&&v.exact===w.exact));s||=a.structure_sha256===b.structure_sha256;if(a.grams.length>=5&&b.grams.length>=5){const t=new Set(b.grams),k=a.grams.filter(g=>t.has(g)).length;n=Math.max(n,k/(a.grams.length+t.size-k));}}if(e)exact.push(y.id);if(c)compound.push(y.id);if(s)structural.push(y.id);if(n>=.45)near.push({id:y.id,score:Math.round(n*1e4)/1e4});}return {exact:[...new Set(exact)],compound:[...new Set(compound)],structural:[...new Set(structural)],near};}
const records=cohort.map(q=>{const x=row(q),local=compare(x,peers.filter(y=>y.id!==x.id)),bilateral=compare(x,play.rows),blocked=[local,bilateral].some(a=>a.exact.length||a.compound.length);return {id:q.id,hash:x.hash,level:q.level,local,bilateral,exact_clear:!blocked,semantic_status:'REVIEW'};});
const summary={candidates:records.length,exact_clear:records.filter(x=>x.exact_clear).length,near_review:records.filter(x=>x.local.near.length||x.bilateral.near.length).length,new_pass:0};
const report={authority:'SCOPED_OPERATIONS_IDENTITY_SCREEN_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),summary,records};
writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');for(const r of records)console.log('ADM_OPERACIONES_G_ID '+JSON.stringify(r));console.log('ADM_OPERACIONES_G '+JSON.stringify(summary));
