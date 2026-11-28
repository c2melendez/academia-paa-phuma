import {BANK} from '../data/questionBank.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const audit=auditIdentities(BANK);
let seed=711;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const capacity=[];
for(const {id:level} of LEVELS){
 const history=[],seen=new Set();let forms=0,block=null;
 for(let n=0;n<20;n++){
  try{
   const {questions}=assembleFreshExam(BANK,AREAS,level,history,rng);
   if(questions.length!==120||questions.some(q=>seen.has(stimulusKey(q))))throw Error('Fresh invariant violated');
   for(const q of questions){history.push(q.id);seen.add(stimulusKey(q));}forms++;
  }catch(e){if(!(e instanceof ExamCapacityError))throw e;block={area:e.area,reason:e.reason};break;}
 }
 capacity.push({level,forms,distinctQuestions:history.length,block});
}
const report={schema:1,checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 status:'BASELINE_REVIEW',...audit,capacity,certificationTransfer:false};
mkdirSync('reports',{recursive:true});writeFileSync('reports/phuma-pair-baseline.json',JSON.stringify(report,null,2)+'\n');
console.log('PHUMA_PAIR_BASELINE '+JSON.stringify({checkout:report.checkout,records:audit.records,distinctStimuli:audit.distinctStimuli,duplicateIdGroups:audit.duplicateIds.length,stimulusCollisionGroups:audit.stimulusCollisions.length,structuralReviewGroups:audit.structuralReview.length,capacity,semanticPass:0}));
if(audit.duplicateIds.length)process.exitCode=1;
