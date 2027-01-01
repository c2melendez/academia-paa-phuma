const scope='Lectura comparada';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {preflightCM,levels} from '../qa/certification/cm-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
function change(text,needle,value){
 assert.equal(text.split(needle).length,2,needle);
 return text.replace(needle,()=>value);
}
export async function publishComparative(root){
 const file=p=>resolve(root,p),read=p=>readFileSync(file(p),'utf8');
 const load=p=>import(pathToFileURL(file(p)).href+'?cm');
 const all=preflightCM(),study=all.filter(q=>q.bankRole==='estudio'),exam=all.filter(q=>q.bankRole==='simulacro');
 const main='src/main.js',bank='data/questionBank.js',teacher='revision-docente-publica.json';
 const receipt=JSON.parse(read('adm92.json'));
 assert.equal(sha(read(main)),receipt.main);
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await load('data/contractualPublished.js');
 const quota=CONTRACT.areas.flatMap(a=>a.subtopics).find(s=>s.subtopic===scope);
 assert.equal(quota.per_level,9);assert.equal(quota.total,27);
 const combined=[...EXCLUSIVE_BANK,...exam];
 const {verifyCM}=await import('../qa/certification/cm-c09.mjs');
 const approved=verifyCM(undefined,all);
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
 const updated={...b,releases:[...b.releases,{subtopic:scope,per_level:9}],rows:[...b.rows,...rows]};
 validateTeacherBundle(updated);
 assert.equal(new Set(updated.rows.map(q=>q.prompt)).size,new Set(b.rows.map(q=>q.prompt)).size+177);
 const module='export const CM_STUDY='+JSON.stringify(study)+';\n';
 writeFileSync(file('data/comparativeStudyPublished.js'),module,{flag:'wx'});
 const selector=`export function comparativeAvailability({area,topic,subtopic,level},history=[]){
 if(area!=='espanol'||topic!=='Comprensión lectora'||subtopic!=='Lectura comparada')return null;
 const used=new Set(history);
 return CM_STUDY.filter(q=>q.level===level&&!used.has(q.id));
}
`;
 let code='import {CM_STUDY} from "./comparativeStudyPublished.js";\n'+selector+read(bank);
 code=change(code,'const ideas=figurativeAvailability','const ideas=comparativeAvailability({area,topic,subtopic,level},history)??figurativeAvailability');
 const old='q=>q.subtopic!=="Idea principal"&&q.subtopic!=="Vocabulario en contexto"&&q.subtopic!=="Inferencias"&&q.subtopic!=="Lectura crítica"&&q.subtopic!=="Genética"&&q.subtopic!=="Independencia"&&q.subtopic!=="Conectores"&&q.subtopic!=="Corrección"&&q.subtopic!=="Biomoléculas"&&q.subtopic!=="Promedios"&&q.subtopic!=="Probabilidad"&&q.subtopic!=="Dispersión de datos"&&q.subtopic!=="Tablas y gráficas"&&q.subtopic!=="Potencias"&&q.subtopic!=="MCD y MCM"&&q.subtopic!=="Organización textual"&&q.subtopic!=="Elisión y adición"&&q.subtopic!=="Generalización e integración"&&q.subtopic!=="Lenguaje figurado"',filter=old+'&&q.subtopic!=="Lectura comparada"';
 code=change(code,'BANK.filter('+old+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY,IH_STUDY,CN_STUDY,CO_STUDY,BM_STUDY,AV_STUDY,PB_STUDY,DD_STUDY,TG_STUDY,PT_STUDY,MC_STUDY,OT_STUDY,EA_STUDY,GI_STUDY,LF_STUDY)','BANK.filter('+filter+').concat(IDEA_STUDY,VC_STUDY,IN_STUDY,LC_STUDY,GE_STUDY,IH_STUDY,CN_STUDY,CO_STUDY,BM_STUDY,AV_STUDY,PB_STUDY,DD_STUDY,TG_STUDY,PT_STUDY,MC_STUDY,OT_STUDY,EA_STUDY,GI_STUDY,LF_STUDY,CM_STUDY)');
 code=change(code,'matches.filter('+old+')','matches.filter('+filter+')');
 let ui=change(read(main),'nextStudy,figurativeAvailability','nextStudy,comparativeAvailability,figurativeAvailability');
 ui=change(ui,'const proportionsAvailable=figurativeAvailability','const proportionsAvailable=comparativeAvailability(study,state.studySeen)??figurativeAvailability');
 ui=change(ui,'BANK.filter('+old+').concat(figurativeAvailability','BANK.filter('+filter+').concat(comparativeAvailability({...study,topic:"Comprensión lectora",subtopic:"Lectura comparada"},state.studySeen)??[]).concat(figurativeAvailability');
 writeFileSync(file(main),ui);writeFileSync(file(bank),code);
 writeFileSync(file(teacher),JSON.stringify(updated)+'\n');
 const output={CONTRACT,EXCLUSIVE_BANK:combined,EXCLUSIVE_ADMISSIONS:decisions};
 writeFileSync(file('data/contractualPublished.js'),Object.entries(output).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 writeFileSync(file('adm92.json'),JSON.stringify({...receipt,priorCMMain:receipt.main,main:sha(ui),cm:digest(all)}));
 const {nextStudy,comparativeAvailability}=await load(bank);
 for(const level of levels){
  const sel={area:'espanol',topic:'Comprensión lectora',subtopic:scope,level},history=[];
  for(let i=0;i<50;i++){
   assert.equal(comparativeAvailability(sel,history).length,50-i);
   const {question:q,recycled}=nextStudy({...sel,history});
   assert.ok(!recycled&&!history.includes(q.id)&&q.level===level);
   assert.deepEqual(q,study.find(x=>x.id===q.id));history.push(q.id);
  }
  assert.ok(nextStudy({...sel,history}).exhausted);
 }
 for(const level of levels){
  const sel={area:'espanol',topic:'Redacción',subtopic:'Generalización e integración',level};
  const previous=nextStudy({...sel,history:[]});
  assert.equal(previous.question.subtopic,sel.subtopic);
  assert(!previous.question.id.startsWith('adm-cm-'));
 }
 for(const fn of ui.match(/\b\w+Availability(?=\()/g)??[])assert.ok(read(bank).includes('function '+fn+'('),fn);
 console.log('CM_PROJECTED',digest(all),study.length,exam.length);
}
