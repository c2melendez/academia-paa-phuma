// Pages successor after the six reviewed revisions. Study data only.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
function replace(source,anchor,next){
 assert.equal(source.split(anchor).length,2,anchor);return source.replace(anchor,()=>next);
}
export async function projectIdeaStudy(root,models){
 const file=p=>resolve(root,p),read=p=>readFileSync(file(p),'utf8');
 const bankPath='data/questionBank.js',main='src/main.js',marker=JSON.parse(read('adm92.json'));
 const available='ideaStudyAvailability',original=read(main);
 assert.equal(sha(original),marker.main);
 const clean=models.map(({reviewStatus,candidateOnly,semantic_status,...q})=>q);
 assert.equal(clean.length,150);assert.equal(auditIdentities(clean).distinctStimuli,150);
 const load=p=>import(pathToFileURL(file(p)).href+'?study-ip');
 const {EXCLUSIVE_BANK}=await load('data/contractualPublished.js');
 const identity=auditIdentities([...clean,...EXCLUSIVE_BANK]);
 assert.deepEqual(identity.duplicateIds,[]);assert.deepEqual(identity.stimulusCollisions,[]);
 const selector=`export function ideaStudyAvailability({area,topic,subtopic,level},history=[]){
 if(area!=='espanol'||topic!=='Comprensión lectora'||subtopic!=='Idea principal')return null;
 const used=new Set(history);
 return IDEA_STUDY.filter(q=>q.level===level&&!used.has(q.id));
}
export function nextStudy({area,topic,subtopic,level,history=[]}){
 const ideas=ideaStudyAvailability({area,topic,subtopic,level},history);
 if(ideas!==null)return {question:ideas.length?ideas[Math.floor(Math.random()*ideas.length)]:null,recycled:false,available:ideas.length,exhausted:!ideas.length};`;
 let bank=replace(read(bankPath),'export function nextStudy({area,topic,subtopic,level,history=[]}){',selector);
 bank=replace(bank,'const matches=BANK.map(q=>ipReviewed.get(q.id)??q).filter(q=>q.level===level','const matches=BANK.filter(q=>q.subtopic!=="Idea principal").concat(IDEA_STUDY).filter(q=>q.level===level');
 bank=replace(bank,'const list=unseen.length?unseen:fallback.length?fallback:matches;','const list=unseen.length?unseen:fallback.length?fallback:matches.filter(q=>q.subtopic!=="Idea principal");');
 let ui=replace(original,'generateExam,nextStudy,validateBank','generateExam,nextStudy,ideaStudyAvailability,validateBank');
 ui=replace(ui,'const proportionsAvailable=proportionsStudyAvailability','const proportionsAvailable='+available+'(study,state.studySeen)??proportionsStudyAvailability');
 ui=replace(ui,'??BANK.filter(q=>q.area===study.area','??BANK.filter(q=>q.subtopic!=="Idea principal").concat(ideaStudyAvailability({...study,topic:"Comprensión lectora",subtopic:"Idea principal"},state.studySeen)??[]).filter(q=>q.area===study.area');
 writeFileSync(file('data/ideaStudyPublished.js'),'export const IDEA_STUDY='+JSON.stringify(clean)+';\n',{flag:'wx'});
 writeFileSync(file(bankPath),'import {IDEA_STUDY} from "./ideaStudyPublished.js";\n'+bank);
 writeFileSync(file(main),ui);
 writeFileSync(file('adm92.json'),JSON.stringify({...marker,priorIdeaMain:marker.main,main:sha(ui),ideaStudy:digest(clean)}));
 const {readReview}=await import("../qa/certification/ip-c09.mjs");
 const {environment}=readReview();
 assert.equal(sha(ui),environment.main);assert.equal(marker.style,environment.style);assert.equal(digest(clean),environment.ideaStudy);
 const built=await load(bankPath),rows=[];
 for(const level of ['basico','intermedio','avanzado']){
  const scope={level,area:'espanol',topic:'Comprensión lectora',subtopic:'Idea principal'},history=[];
  for(let i=0;i<50;i++){
   assert.equal(built.ideaStudyAvailability(scope,history).length,50-i);
   const {question:q,recycled}=built.nextStudy({...scope,history});
   assert.equal(recycled,false);assert.equal(q.level,level);assert.ok(!history.includes(q.id));
   assert.deepEqual(q,clean.find(x=>x.id===q.id));history.push(q.id);
   rows.push({id:q.id,hash:digest(q),reviewed:digest(models.find(r=>r.id===q.id))});
  }
  assert.ok(built.nextStudy({...scope,history}).exhausted);
 }
 const prior=JSON.parse(read('idea-principal-huellas.json')).filter(x=>EXCLUSIVE_BANK.some(q=>q.id===x.id));
 assert.equal(prior.length,27);
 writeFileSync(file('idea-principal-huellas.json'),JSON.stringify([...rows,...prior])+'\n');
 const bundle=JSON.parse(read('revision-docente-publica.json'));
 const {validateTeacherBundle}=await load('src/revision-docente.js');
 const updated=withTeacherIdeas(validateTeacherBundle(bundle),[...clean,...EXCLUSIVE_BANK.filter(q=>q.subtopic==='Idea principal')]);
 validateTeacherBundle(updated);
 writeFileSync(file('revision-docente-publica.json'),JSON.stringify(updated)+'\n');
}

export function withTeacherIdeas(bundle,items){
 const rows=items.map(q=>{
  const {id,subtopic,bankRole:role,level,objective,options,correct,explanation,optionExplanations}=q;
  assert.equal(subtopic,'Idea principal');
  const prompt=[q.passageTitle,q.passage,q.prompt].filter(Boolean).join(' ');
  return {id,hash:digest(q),subtopic,role,level,objective,prompt,options,correct,explanation,optionExplanations,review_status:'REVIEW_DOCENTE'};
 });
 return {...bundle,releases:[...bundle.releases,{subtopic:'Idea principal',per_level:9}],rows:[...bundle.rows,...rows]};
}
