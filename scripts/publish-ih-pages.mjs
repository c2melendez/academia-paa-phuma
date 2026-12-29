import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {preflightIH,scope,levels} from '../qa/certification/ih-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
function change(text,needle,value){
 assert.equal(text.split(needle).length,2,needle);
 return text.replace(needle,()=>value);
}
export async function publishIndependence(root){
 const file=p=>resolve(root,p),read=p=>readFileSync(file(p),'utf8');
 const load=p=>import(pathToFileURL(file(p)).href+'?ih');
 const all=preflightIH(),study=all.filter(q=>q.bankRole==='estudio'),exam=all.filter(q=>q.bankRole==='simulacro');
 const main='src/main.js',bank='data/questionBank.js',teacher='revision-docente-publica.json';
 const receipt=JSON.parse(read('adm92.json'));
 assert.equal(sha(read(main)),receipt.main);
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await load('data/contractualPublished.js');
 const quota=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic===scope);
 assert.equal(quota.per_level,4);assert.equal(quota.total,12);
 const combined=[...EXCLUSIVE_BANK,...exam];
 const {verifyIH}=await import('../qa/certification/ih-c09.mjs');
 const approved=verifyIH(undefined,all);
 assert.equal(approved.c09,'PASS');
 const decisions=[...EXCLUSIVE_ADMISSIONS,...approved.exam];
 const check=auditIdentities([...combined,...study]);
 assert.deepEqual(check.duplicateIds,[]);assert.deepEqual(check.stimulusCollisions,[]);
 await assert.rejects(()=>prepareContractualPlan(combined,CONTRACT,decisions,{excluded:study}),/Déficit/);
 const b=validateTeacherBundle(JSON.parse(read(teacher)));
 assert.equal(b.checkout,receipt.checkout);
 const rows=all.map(q=>{
  const {id,subtopic,bankRole:role,level,objective,prompt,options,correct,explanation,optionExplanations}=q;
  return {id,hash:digest(q),subtopic,role,level,objective,prompt,options,correct,explanation,optionExplanations,review_status:'REVIEW_DOCENTE'};
 });
 const updated={...b,releases:[...b.releases,{subtopic:scope,per_level:4}],rows:[...b.rows,...rows]};
 validateTeacherBundle(updated);
 assert.equal(new Set(updated.rows.map(q=>q.prompt)).size,new Set(b.rows.map(q=>q.prompt)).size+162);
 const module='export const IH_STUDY='+JSON.stringify(study)+';\n';
 writeFileSync(file('data/independenceStudyPublished.js'),module,{flag:'wx'});
 const selector=`export function independenceAvailability({area,topic,subtopic,level},history=[]){
 if(area!=='sociales'||topic!=='Historia de Honduras'||subtopic!=='Independencia')return null;
 const used=new Set(history);
 return IH_STUDY.filter(q=>q.level===level&&!used.has(q.id));
}
`;
 let code='import {IH_STUDY} from "./independenceStudyPublished.js";\n'+selector+read(bank);
 code=change(code,'const ideas=geneticsAvailability','const ideas=independenceAvailability({area,topic,subtopic,level},history)??geneticsAvailability');
 const old='q=>q.subtopic!=="Idea principal"&&q.subtopic!=="Vocabulario en contexto"&&q.subtopic!=="Inferencias"&&q.subtopic!=="Lectura crítica"&&q.subtopic!=="Genética"',filter=old+'&&q.subtopic!=="Independencia"';
 code=change(code,'BANK.filter('+old+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY)','BANK.filter('+filter+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY,IH_STUDY)');
 code=change(code,'matches.filter('+old+')','matches.filter('+filter+')');
 let ui=change(read(main),'nextStudy,geneticsAvailability','nextStudy,independenceAvailability,geneticsAvailability');
 ui=change(ui,'const proportionsAvailable=geneticsAvailability','const proportionsAvailable=independenceAvailability(study,state.studySeen)??geneticsAvailability');
 ui=change(ui,'BANK.filter('+old+').concat(geneticsAvailability','BANK.filter('+filter+').concat(independenceAvailability({...study,topic:"Historia de Honduras",subtopic:"Independencia"},state.studySeen)??[]).concat(geneticsAvailability');
 writeFileSync(file(main),ui);writeFileSync(file(bank),code);
 writeFileSync(file(teacher),JSON.stringify(updated)+'\n');
 const output={CONTRACT,EXCLUSIVE_BANK:combined,EXCLUSIVE_ADMISSIONS:decisions};
 writeFileSync(file('data/contractualPublished.js'),Object.entries(output).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 writeFileSync(file('adm92.json'),JSON.stringify({...receipt,priorIHMain:receipt.main,main:sha(ui),ih:digest(all)}));
 const {nextStudy,independenceAvailability}=await load(bank);
 for(const level of levels){
  const sel={area:'sociales',topic:'Historia de Honduras',subtopic:scope,level},history=[];
  for(let i=0;i<50;i++){
   assert.equal(independenceAvailability(sel,history).length,50-i);
   const {question:q,recycled}=nextStudy({...sel,history});
   assert.ok(!recycled&&!history.includes(q.id)&&q.level===level);
   assert.deepEqual(q,study.find(x=>x.id===q.id));history.push(q.id);
  }
  assert.ok(nextStudy({...sel,history}).exhausted);
 }
 console.log('IH_PROJECTED',digest(all),study.length,exam.length);
}
