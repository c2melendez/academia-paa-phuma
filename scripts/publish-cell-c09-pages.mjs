import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {prepareCellC09Pages,readCellC09PagesE1,reconcileCellC09PagesE1} from '../qa/certification/cell-c09-adjudication.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {publishCellStudyPages} from './publish-cell-study-pages.mjs';

const [scaleRoot,root='dist']=process.argv.slice(2);
const cohort=prepareCellC09Pages();
const examPath=resolve(root,'data/contractualPublished.js');
const studyPath=resolve(root,'data/cellStudyPublished.js');
const moduleAt=path=>import(pathToFileURL(resolve(root,path)).href);
const [{CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS},{BANK},{OPERATIONS_STUDY_PUBLISHED}]=await Promise.all([
 moduleAt('data/contractualPublished.js'),moduleAt('data/questionBank.js'),moduleAt('data/operationsStudyPublished.js'),
]);
const existingStudy=await publishCellStudyPages(scaleRoot,root);
const oldStudy=new Map(existingStudy.map(r=>[r.id,r]));
assert.equal(oldStudy.size,cohort.receipt.published.length);
for(const {id,hash} of cohort.receipt.published)assert.equal(oldStudy.get(id)?.reviewed_content_hash,hash);
const other=[...BANK,...OPERATIONS_STUDY_PUBLISHED,...EXCLUSIVE_BANK];
const ids=new Set(other.map(q=>q.id));
const stimuli=new Set(other.map(stimulusKey));
function projection(item){
 const {candidateOnly,reviewStatus,semantic_status,...q}=item;
 const stimulus=stimulusKey(q);
 assert.ok(!ids.has(q.id)&&!stimuli.has(stimulus),'Cell identity collision '+q.id);
 ids.add(q.id);
 stimuli.add(stimulus);
 return q;
}

const study=cohort.study.map(projection);
const reserved=cohort.exam.map(projection);
for(const q of study)if(oldStudy.has(q.id))assert.equal(digest(q),oldStudy.get(q.id).content_hash);
const bank=[...EXCLUSIVE_BANK,...reserved];
const evidence=readCellC09PagesE1();
const closure=evidence&&reconcileCellC09PagesE1(evidence,{
 receipt:cohort.receipt, study, exam:bank.filter(q=>q.id.startsWith('adm-simulacro-celula-')),
});
const admissions=[...EXCLUSIVE_ADMISSIONS,...(closure?.admissions??[])];
await assert.rejects(()=>prepareContractualPlan(bank,CONTRACT,admissions),/Déficit/);
writeFileSync(examPath,Object.entries({CONTRACT,EXCLUSIVE_BANK:bank,EXCLUSIVE_ADMISSIONS:admissions})
 .map(([key,value])=>'export const '+key+'='+JSON.stringify(value)+';\n').join(''));
writeFileSync(studyPath,'export const CELL_STUDY_PUBLISHED='+JSON.stringify(study)+';\n');
const appPath=resolve(root,'src/main.js');
const app=readFileSync(appPath,'utf8');
const notice='preguntas inéditas de Célula disponibles en esta publicación parcial.';
assert.equal(app.split(notice).length,2,'expected the original Study selector');
writeFileSync(appPath,app.replace(notice,'preguntas inéditas de Célula disponibles.'));

function identities(actual,reviewed){
 return actual.map((q,i)=>({id:q.id,level:q.level,content_hash:digest(q),reviewed_content_hash:digest(reviewed[i])}));
}
const report={scope:'NATURALES-01',channel:'github-pages',publication_pending:!closure,full_exam_enabled:false,
 study:identities(study,cohort.study),exam:identities(reserved,cohort.exam),new_pass:closure?.new_pass??0,
 ...(closure&&{status:closure.status,publication:closure.publication})};
mkdirSync('reports',{recursive:true});
writeFileSync('reports/adm-cell-c09-pages.json',JSON.stringify(report,null,2)+'\n');
console.log('ADM_CELL_C09_PUBLICATION_PROJECTION '+JSON.stringify({
 study:study.length,exam:reserved.length,publication_pending:report.publication_pending,new_pass:report.new_pass,
}));

// The last Pages projection must consume the complete Cell bank.
if(process.env.RELEASE_SHA){
 const {publishExam}=await import('./publish-proportions-exam.mjs');
 await publishExam(root);
}
