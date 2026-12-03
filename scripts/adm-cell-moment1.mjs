import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {compareFields} from './adm-operations-c09-current.mjs';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
const levels=['basico','intermedio','avanzado'], objectives=['CE-01','CE-02','CE-03','CE-04'];
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const row=(q,kind)=>({id:q.id,kind,hash:hash(q),fields:[fingerprintVisible(q.prompt)]});
export function prepareCellProposal({play=null}={}){
 const cohort=[...cellStudyCandidates,...cellExamCandidates],audit=auditIdentities(cohort),activeIds=new Set(BANK.map(q=>q.id));
 assert.equal(audit.records,168);assert.equal(audit.distinctStimuli,168);assert.equal(audit.duplicateIds.length,0);
 assert.ok(cohort.every(q=>!activeIds.has(q.id)&&q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW'&&q.options.length===4&&new Set(q.options).size===4&&q.correct>=0&&q.correct<4&&Object.keys(q.optionExplanations).length===4&&q.options.every((_,i)=>q.optionExplanations[i]?.length>20)));
 const coverage=levels.map(level=>{
  const study=cellStudyCandidates.filter(q=>q.level===level),exam=cellExamCandidates.filter(q=>q.level===level);
  assert.equal(study.length,50);assert.equal(exam.length,6);
  assert.equal(new Set(study.map(q=>q.familyId)).size,10);
  assert.equal(new Set(exam.map(q=>q.familyId)).size,6);
  const count=rows=>Object.fromEntries(objectives.map(o=>[o,rows.filter(q=>q.objective===o).length]));
  assert.ok(Object.values(count(study)).every(n=>n>0));assert.ok(Object.values(count(exam)).every(n=>n>0));
  const scope={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const capacity=measureFiveSessions(study,(bank,history)=>assembleFreshStudy(bank,scope,history,()=>.41));
  assert.ok(capacity.complete&&capacity.distinct===50&&capacity.forms.every(f=>f.length===10));
  return {level,study:count(study),exam:count(exam),study_forms:capacity.forms,distinct:capacity.distinct};
 });
 const legacy=BANK.filter(q=>q.area==='naturales'&&q.topic==='Biología'&&q.subtopic==='Célula');
 const legacyReview=legacy.map(q=>({id:q.id,hash:hash(q),level:q.level,scope_decision:/fase del ciclo|fase S|ciclo de Krebs|codones|traducción ribosomal|ósmosis/i.test(q.prompt)?'REVIEW_CURRICULAR_BOUNDARY':'REVIEW_HISTORICAL_NOT_TRANSFERRED'}));
 const projected=cohort.map(q=>row(q,q.bankRole.toUpperCase()));
 const oldRows=[...BANK.map(q=>row(q,'LEGACY')),...candidateBank().map(q=>row(q,'OTHER_CANDIDATE')),...projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116').map(q=>row(q,'R116')),...prepareStudyC09Publication().bank.map(q=>row(q,'ACTIVE_STUDY')),...prepareExclusivePublication().bank.map(q=>row(q,'ACTIVE_SIMULACRO')),...prepareProportions().records.map(q=>row(q.live,'ACTIVE_PROPORCIONES'))];
 if(play){
  assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');
  assert.equal(play.cell.length,450);assert.equal(play.cell.filter(q=>q.kind==='REPAIRED_CANDIDATE').length,75);
 }
 const refs=[...oldRows,...(play?[...play.cell,...play.reserved]:[])];
 const records=projected.map((q,i)=>{
  const others=[...projected.filter(p=>p.id!==q.id),...refs];
  const signals=others.map(p=>compareFields(q,p)).filter(Boolean);
  return {id:q.id,hash:q.hash,role:cohort[i].bankRole,level:cohort[i].level,objective:cohort[i].objective,signals,decision:'REVIEW',oracle_status:'PENDING_INDEPENDENT',new_pass:0};
 });
 const summary={study:150,simulacro:18,legacy:legacy.length,reference_rows:oldRows.length,play:play?.cell.length??null,repaso:play?.reserved.length??null,ids_with_signals:records.filter(r=>r.signals.length).length,exact_signals:records.reduce((n,r)=>n+r.signals.filter(s=>s.exact).length,0),near_signals:records.reduce((n,r)=>n+r.signals.filter(s=>s.near>=.45).length,0),new_pass:0};
 return {authority:'MOMENT_1_CONTENT_PROPOSAL_NO_PASS',scope:'NATURALES-01',coverage,legacyReview,records,summary,play_checkout:play?.checkout??null,limits:'Candidate inventory and lexical screening only. Full independent B, A–H, material exclusivity, C09 and published browser evidence required in moment 2. No shared-bank import or activation.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [input,out]=process.argv.slice(2);
 const result=prepareCellProposal({play:input?JSON.parse(readFileSync(input,'utf8')):null});
 result.checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(out)writeFileSync(out,JSON.stringify(result,null,2)+'\n');
 console.log('ADM_CELL_MOMENT1 '+JSON.stringify({summary:result.summary,coverage:result.coverage.map(({study_forms,...r})=>r),play_checkout:result.play_checkout,checkout:result.checkout}));
 for(const r of result.records.filter(q=>q.signals.length))console.log('ADM_CELL_MOMENT1_SIGNAL '+JSON.stringify(r));
}
