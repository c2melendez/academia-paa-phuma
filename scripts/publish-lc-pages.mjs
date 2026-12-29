import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {preflightLC,scope,levels} from '../qa/certification/lc-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
function change(text,needle,value){
 assert.equal(text.split(needle).length,2,needle);
 return text.replace(needle,()=>value);
}
export async function publishCritical(root){
 const file=p=>resolve(root,p),read=p=>readFileSync(file(p),'utf8');
 const load=p=>import(pathToFileURL(file(p)).href+'?lc');
 const all=preflightLC(),study=all.filter(q=>q.bankRole==='estudio'),exam=all.filter(q=>q.bankRole==='simulacro');
 const main='src/main.js',bank='data/questionBank.js',teacher='revision-docente-publica.json';
 const receipt=JSON.parse(read('adm92.json'));
 assert.equal(sha(read(main)),receipt.main);
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await load('data/contractualPublished.js');
 const quota=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic===scope);
 assert.equal(quota.per_level,9);assert.equal(quota.total,27);
 const combined=[...EXCLUSIVE_BANK,...exam];
 const {verifyLC}=await import('../qa/certification/lc-c09.mjs');
 const admitted=verifyLC(undefined,all);
 assert.deepEqual([admitted.study.length,admitted.exam.length,admitted.full_exam_enabled],[150,27,false]);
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
 const updated={...b,releases:[...b.releases,{subtopic:scope,per_level:9}],rows:[...b.rows,...rows]};
 validateTeacherBundle(updated);
 assert.equal(new Set(updated.rows.map(q=>q.prompt)).size,new Set(b.rows.map(q=>q.prompt)).size+177);
 const module='export const LC_STUDY='+JSON.stringify(study)+';\n';
 writeFileSync(file('data/criticalStudyPublished.js'),module,{flag:'wx'});
 const selector=`export function criticalAvailability({area,topic,subtopic,level},history=[]){
 if(area!=='espanol'||topic!=='Comprensión lectora'||subtopic!=='Lectura crítica')return null;
 const used=new Set(history);
 return LC_STUDY.filter(q=>q.level===level&&!used.has(q.id));
}
`;
 let code='import {LC_STUDY} from "./criticalStudyPublished.js";\n'+selector+read(bank);
 code=change(code,'const ideas=inferenceAvailability','const ideas=criticalAvailability({area,topic,subtopic,level},history)??inferenceAvailability');
 const old='q=>q.subtopic!=="Idea principal"&&q.subtopic!=="Vocabulario en contexto"&&q.subtopic!=="Inferencias"',filter=old+'&&q.subtopic!=="Lectura crítica"';
 code=change(code,'BANK.filter('+old+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY)','BANK.filter('+filter+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY)');
 code=change(code,'matches.filter('+old+')','matches.filter('+filter+')');
 let ui=change(read(main),'nextStudy,inferenceAvailability','nextStudy,criticalAvailability,inferenceAvailability');
 ui=change(ui,'const proportionsAvailable=inferenceAvailability','const proportionsAvailable=criticalAvailability(study,state.studySeen)??inferenceAvailability');
 ui=change(ui,'BANK.filter('+old+').concat(inferenceAvailability','BANK.filter('+filter+').concat(criticalAvailability({...study,topic:"Comprensión lectora",subtopic:"Lectura crítica"},state.studySeen)??[]).concat(inferenceAvailability');
 writeFileSync(file(main),ui);writeFileSync(file(bank),code);
 writeFileSync(file(teacher),JSON.stringify(updated)+'\n');
 const output={CONTRACT,EXCLUSIVE_BANK:combined,EXCLUSIVE_ADMISSIONS:decisions};
 writeFileSync(file('data/contractualPublished.js'),Object.entries(output).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 writeFileSync(file('adm92.json'),JSON.stringify({...receipt,priorLCMain:receipt.main,main:sha(ui),lc:digest(all)}));
 const {nextStudy,criticalAvailability}=await load(bank);
 for(const level of levels){
  const sel={area:'espanol',topic:'Comprensión lectora',subtopic:scope,level},history=[];
  for(let i=0;i<50;i++){
   assert.equal(criticalAvailability(sel,history).length,50-i);
   const {question:q,recycled}=nextStudy({...sel,history});
   assert.ok(!recycled&&!history.includes(q.id)&&q.level===level);
   assert.deepEqual(q,study.find(x=>x.id===q.id));history.push(q.id);
  }
  assert.ok(nextStudy({...sel,history}).exhausted);
 }
 console.log('LC_PROJECTED',digest(all),study.length,exam.length);
}
