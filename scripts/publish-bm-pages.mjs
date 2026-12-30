import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {preflightBM,scope,levels} from '../qa/certification/bm-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
function change(text,needle,value){
 assert.equal(text.split(needle).length,2,needle);
 return text.replace(needle,()=>value);
}
export async function publishBiomolecules(root){
 const file=p=>resolve(root,p),read=p=>readFileSync(file(p),'utf8');
 const load=p=>import(pathToFileURL(file(p)).href+'?bm');
 const all=preflightBM(),study=all.filter(q=>q.bankRole==='estudio'),exam=all.filter(q=>q.bankRole==='simulacro');
 const main='src/main.js',bank='data/questionBank.js',teacher='revision-docente-publica.json';
 const receipt=JSON.parse(read('adm92.json'));
 assert.equal(sha(read(main)),receipt.main);
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await load('data/contractualPublished.js');
 const quota=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic===scope);
 assert.equal(quota.per_level,6);assert.equal(quota.total,18);
 const combined=[...EXCLUSIVE_BANK,...exam];
 const {verifyBM}=await import('../qa/certification/bm-c09.mjs');
 const admitted=verifyBM(undefined,all);
 assert.deepEqual([admitted.study.length,admitted.exam.length,admitted.full_exam_enabled],[150,18,false]);
 const decisions=[...EXCLUSIVE_ADMISSIONS,...admitted.exam];
 const check=auditIdentities([...combined,...study]);
 assert.deepEqual(check.duplicateIds,[]);assert.deepEqual(check.stimulusCollisions,[]);
 await assert.rejects(()=>prepareContractualPlan(combined,CONTRACT,decisions,{excluded:study}),/Déficit/);
 const b=validateTeacherBundle(JSON.parse(read(teacher)));
 assert.equal(b.checkout,receipt.checkout);
 const rows=all.map(q=>{
  const {id,subtopic,bankRole:role,level,objective,prompt,options,correct,explanation,optionExplanations}=q;
  return {id,hash:digest(q),subtopic,role,level,objective,prompt,options,correct,explanation,optionExplanations,review_status:'REVIEW_DOCENTE'};
 });
 const updated={...b,releases:[...b.releases,{subtopic:scope,per_level:6}],rows:[...b.rows,...rows]};
 validateTeacherBundle(updated);
 assert.equal(new Set(updated.rows.map(q=>q.prompt)).size,new Set(b.rows.map(q=>q.prompt)).size+168);
 const module='export const BM_STUDY='+JSON.stringify(study)+';\n';
 writeFileSync(file('data/biomoleculesStudyPublished.js'),module,{flag:'wx'});
 const selector=`export function biomoleculesAvailability({area,topic,subtopic,level},history=[]){
 if(area!=='naturales'||topic!=='Biología'||subtopic!=='Biomoléculas')return null;
 const used=new Set(history);
 return BM_STUDY.filter(q=>q.level===level&&!used.has(q.id));
}
`;
 let code='import {BM_STUDY} from "./biomoleculesStudyPublished.js";\n'+selector+read(bank);
 code=change(code,'const ideas=correctionAvailability','const ideas=biomoleculesAvailability({area,topic,subtopic,level},history)??correctionAvailability');
 const old='q=>q.subtopic!=="Idea principal"&&q.subtopic!=="Vocabulario en contexto"&&q.subtopic!=="Inferencias"&&q.subtopic!=="Lectura crítica"&&q.subtopic!=="Genética"&&q.subtopic!=="Independencia"&&q.subtopic!=="Conectores"&&q.subtopic!=="Corrección"',filter=old+'&&q.subtopic!=="Biomoléculas"';
 code=change(code,'BANK.filter('+old+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY,IH_STUDY,CN_STUDY,CO_STUDY)','BANK.filter('+filter+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY,IH_STUDY,CN_STUDY,CO_STUDY,BM_STUDY)');
 code=change(code,'matches.filter('+old+')','matches.filter('+filter+')');
 let ui=change(read(main),'nextStudy,correctionAvailability','nextStudy,biomoleculesAvailability,correctionAvailability');
 ui=change(ui,'const proportionsAvailable=correctionAvailability','const proportionsAvailable=biomoleculesAvailability(study,state.studySeen)??correctionAvailability');
 ui=change(ui,'BANK.filter('+old+').concat(correctionAvailability','BANK.filter('+filter+').concat(biomoleculesAvailability({...study,topic:"Biología",subtopic:"Biomoléculas"},state.studySeen)??[]).concat(correctionAvailability');
 writeFileSync(file(main),ui);writeFileSync(file(bank),code);
 writeFileSync(file(teacher),JSON.stringify(updated)+'\n');
 const output={CONTRACT,EXCLUSIVE_BANK:combined,EXCLUSIVE_ADMISSIONS:decisions};
 writeFileSync(file('data/contractualPublished.js'),Object.entries(output).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 writeFileSync(file('adm92.json'),JSON.stringify({...receipt,priorBMMain:receipt.main,main:sha(ui),bm:digest(all)}));
 const {nextStudy,biomoleculesAvailability}=await load(bank);
 for(const level of levels){
  const sel={area:'naturales',topic:'Biología',subtopic:scope,level},history=[];
  for(let i=0;i<50;i++){
   assert.equal(biomoleculesAvailability(sel,history).length,50-i);
   const {question:q,recycled}=nextStudy({...sel,history});
   assert.ok(!recycled&&!history.includes(q.id)&&q.level===level);
   assert.deepEqual(q,study.find(x=>x.id===q.id));history.push(q.id);
  }
  assert.ok(nextStudy({...sel,history}).exhausted);
 }
 for(const level of levels){
  const sel={area:'espanol',topic:'Redacción',subtopic:'Corrección',level};
  const previous=nextStudy({...sel,history:[]});
  assert.equal(previous.question.subtopic,sel.subtopic);
  assert(!previous.question.id.startsWith('adm-bm-'));
 }
 for(const fn of ui.match(/\b\w+Availability(?=\()/g)??[])assert.ok(read(bank).includes('function '+fn+'('),fn);
 console.log('BM_PROJECTED',digest(all),study.length,exam.length);
}
