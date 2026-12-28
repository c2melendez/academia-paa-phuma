import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {adjudicateIdeas,snapshot} from '../qa/certification/main-idea-adjudication.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';

export async function publishIdeas(root){
 const file=p=>resolve(root,'data',p+'.js'),load=p=>import(pathToFileURL(file(p)).href+'?ip-in');
 const {BANK}=await load('questionBank'),{EXCLUSIVE_BANK,CONTRACT,EXCLUSIVE_ADMISSIONS}=await load('contractualPublished');
 const {study,exam,decisions,held}=adjudicateIdeas();
 const clean=({candidateOnly,reviewStatus,semantic_status,...item})=>item;
 const approved=study.map(clean),reserved=exam.map(clean);
 const other=[...BANK,...EXCLUSIVE_BANK];
 for(const [path,name] of [['cellStudyPublished','CELL_STUDY_PUBLISHED'],['operationsStudyPublished','OPERATIONS_STUDY_PUBLISHED'],['approvedProportions','PROPORTIONS_STUDY'],['fractionsStudyPublished','FRACTIONS_STUDY'],['percentagesStudyPublished','PERCENTAGES_STUDY']])other.push(...(await load(path))[name]);
 for(const q of approved){
  const prior=other.filter(x=>x.id===q.id);
  assert.equal(prior.length,1);assert.equal(digest(prior[0]),snapshot().pair.legacy.find(x=>x.id===q.id).hash);
  assert.ok(!other.some(x=>x.id!==q.id&&stimulusKey(x)===stimulusKey(q)));
 }
 for(const q of reserved)assert.ok(!other.some(x=>x.id===q.id||stimulusKey(x)===stimulusKey(q)));
 const bank=[...EXCLUSIVE_BANK,...reserved];
 await assert.rejects(()=>prepareContractualPlan(bank,CONTRACT,EXCLUSIVE_ADMISSIONS,{excluded:[...BANK,...approved]}),/Déficit/);
 const source=readFileSync(file('questionBank'),'utf8'),anchor='const matches=BANK.filter(q=>q.level===level';
 assert.equal(source.split(anchor).length,2);
 // Only nextStudy selects the reviewed revisions. Preserve the original exam generator.
 const module='const ipReviewed=new Map('+JSON.stringify(approved)+'.map(q=>[q.id,q]));\n';
 writeFileSync(file('questionBank'),module+source.replace(anchor,'const matches=BANK.map(q=>ipReviewed.get(q.id)??q).filter(q=>q.level===level'));
 writeFileSync(file('contractualPublished'),Object.entries({CONTRACT,EXCLUSIVE_BANK:bank,EXCLUSIVE_ADMISSIONS}).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 const built=await import(pathToFileURL(file('questionBank')).href+'?ip-out');
 assert.deepEqual(built.BANK,BANK);
 for(const q of approved){
  const history=BANK.filter(x=>x.id!==q.id).map(x=>x.id);
  assert.deepEqual(built.nextStudy({...q,history}).question,q);
 }
 const output=await import(pathToFileURL(file('contractualPublished')).href+'?ip-out');
 assert.deepEqual(output.EXCLUSIVE_BANK,bank);assert.deepEqual(output.EXCLUSIVE_ADMISSIONS,EXCLUSIVE_ADMISSIONS);
 const records=[...approved,...reserved].map(q=>({id:q.id,hash:digest(q),reviewed:decisions.find(d=>d.id===q.id).content_hash}));
 writeFileSync(resolve(root,'idea-principal-huellas.json'),JSON.stringify(records)+'\n',{flag:'wx'});
 console.log('ADM_IP_PAGES',JSON.stringify({estudio:approved.length,simulacro:reserved.length,held:held.length,new_pass:0,full_exam_enabled:false}));
}
