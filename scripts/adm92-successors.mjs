import {publicFingerprints} from '../qa/certification/private-c09.mjs';
// Replace versions in the Pages projection only. Each prior version must
// still be present exactly once. Immutable admission sources remain readable.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest} from '../qa/certification/incremental-index.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate-current.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
import {revalidateVersions} from './adm92-c09.mjs';
import {technicalReceipt,proportionsIndex} from './adm92-pages.mjs';
import {previewDistribution} from './adm92-private-review.mjs';

const pins={estudio:'8b291abbf04a98f61e4e3189d0302e528d3a41ed9552db3144ab03151294b151',simulacro:'920d429199b3d15252d1bc6b59f4a778fb00b2ae42ec0f411d155d6ce4f20747'};
const visible=({prompt,options,correct,explanation,optionExplanations})=>({prompt,options,correct,explanation,optionExplanations});
const unique=rows=>{
 const m=new Map(rows.map(r=>[r.id,r]));
 assert.equal(m.size,rows.length);
 return m;
};
export function versions(){
 const all=[];
 for(const role of Object.keys(pins)){
   const segment=readNativeAdmissionSegment('PRESENTACION-92-REV1',role);
   assert.equal(digest(segment),pins[role],role);
   assert.equal(segment.source.technical,technicalReceipt);
   for(const r of segment.records)all.push({...r,source:segment.source});
 }
 assert.equal(all.length,41);
 return unique(all);
}
export function admitVersion(base,q,r){
 const {id}=q;
 assert.equal(id,r.id);
 assert.equal(digest(base),r.prior_hash,id);
 assert.equal(digest(q),r.reviewed_content_hash,id);
 assert.equal(r.decision,'ACTIVATION_APPROVED_PENDING_PUBLICATION');
 assert.equal(r.semantic_status,'REVIEW');
 assert.equal(r.oracle_status,'VERIFIED');
 assert.equal(r.source.technical,technicalReceipt);
 assert.equal(r.observation.decision,'SUBMIT_NATIVE_ADJUDICATION');
 const {prompt,options,correct,explanation,optionExplanations}=q;
 assert.equal(digest([id,q.level,q.role,q.objective,[prompt,options,correct,explanation,optionExplanations]]),r.observation.hash);
 assert.deepEqual([base.id,base.level,base.subtopic,base.bankRole,base.objective],[id,q.level,q.subtopic,q.role,q.objective]);
 assert.equal(optionExplanations[correct],explanation);
 assert.equal(new Set(options).size,4);
 assert(options.every((v,i)=>v.trim()&&optionExplanations[i].trim()));
 const next={...base,...visible(q),wrongExplanation:explanation,bankVersion:base.bankVersion+1};
 assert.equal(digest(next),r.content_hash);
 const reasons={A:r.demand,B:r.oracle,C:r.feedback,D:r.clarity,E:r.feedback+' '+r.oracle,
    F:r.depth,G:r.diversityReason,H:r.interaction};
 const evidence={id,reviewed:r.reviewed_content_hash,prior:r.prior_hash,content:r.content_hash,
   dossier:r.observation.dossier,view:r.observation.view,source:r.source,printed_page:r.source_page,
   item:r.example,lesson:r.lesson,transfer:r.transfer,comparison:r.diversity};
 const criteria=Object.fromEntries(Array.from('ABCDEFGH',k=>[k,{status:'ASSESSED_SUFFICIENT',
    score:r.observation.scores[k],reason:reasons[k],evidence:[evidence],...(k==='B'?{oracle_status:r.oracle_status}:{})}]));
 const row={id,criteria,semantic_status:'REVIEW'};
 const verdict=decideNativeDossier(row);
 assert.equal(verdict.decision,'SUBMIT_NATIVE_ADJUDICATION');
 assert.equal(verdict.new_pass,0);
 for(const k of 'ABCDEFGH')assert(decideNativeDossier(row,{staleCriteria:[k]}).pending.includes(k));
 return {next,admission:{id,bank_role:q.role,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,
    prior_hash:r.prior_hash,criteria_revision:r.criteria_revision,semantic_status:'PASS_SEMANTIC',
    oracle_status:r.oracle_status,criteria,teacher_status:r.teacher_status,empirical_status:r.empirical_status}};
}
export function selected(bundle){
 const rows=JSON.parse(execFileSync('python3',['-B','scripts/adm92-selected.py'],{
   input:JSON.stringify(bundle),maxBuffer:2**21,encoding:'utf8'}));
 return unique(rows);
}
export async function projectVersions({operations,cell,study,bank,admissions,contract,bundle,excluded}){
 const approved=versions(),current=selected(bundle);
 assert.deepEqual(new Set(approved.keys()),new Set(current.keys()));
 const previous=[...operations,...study,...bank,...cell],live=unique(previous);
 assert.equal(live.size,516);
 const cohort=previewDistribution(previous,current,contract);
 const teacher=unique(bundle.rows),priorAdmissions=unique(admissions);
 const changed=new Map(),summary={};
 for(const [id,q] of current){
   const r=approved.get(id),base=live.get(id);
   assert([r.subtopic,q.subtopic].every(s=>['Operaciones','Célula'].includes(s)));
   assert.equal(cohort.get(id).role,r.bank_role);
   const version=admitVersion(base,q,r);
   if(q.role==='simulacro')assert.equal(priorAdmissions.get(id).content_hash,digest(base));
   else assert(!priorAdmissions.has(id));
   changed.set(id,version);
   const key=q.subtopic+'/'+q.role;
   summary[key]=(summary[key]??0)+1;
   const {adm92_review_variant,...t}=teacher.get(id);
   teacher.set(id,{...t,...visible(q),hash:digest(version.next),review_status:'REVIEW_DOCENTE'});
 }
 assert.deepEqual(summary,{'Operaciones/estudio':15,'Operaciones/simulacro':4,'Célula/estudio':13,'Célula/simulacro':9});
 const project=rows=>rows.map(q=>changed.get(q.id)?.next??q);
 const next=project(previous);
 assert.equal(next.filter((q,i)=>q===previous[i]).length,475);
 assert.equal(proportionsIndex(previous),proportionsIndex(next));
 for(const q of next)assert.equal(digest(visible(teacher.get(q.id))),digest(visible(q)),q.id);
 const nextBundle=validateTeacherBundle({...bundle,rows:[...teacher.values()]});
 const exclusive=project(bank),records=admissions.map(r=>changed.get(r.id)?.admission??r);
 await assert.rejects(()=>prepareContractualPlan(exclusive,contract,records,{excluded:[...excluded,...study,...project(operations),...project(cell)]}),/Déficit/);
 const indices=revalidateVersions(previous,next,changed);
 return {operations:project(operations),cell:project(cell),exclusive,records,bundle:nextBundle,
   summary,indices,changed,studyAdmissions:[...changed.values()].map(x=>x.admission).filter(r=>r.bank_role==='estudio')};
}
function approvedStudySegment(segment,scope){
 const teacherApproved=new Set(['APPROVED','SIGNED','PASS','VERIFIED']);
 const empiricalApproved=new Set(['APPROVED','PASS','VERIFIED']);
 if(!segment||segment.scope!==scope||segment.bank_role!=='estudio'||
    !Array.isArray(segment.records)||segment.records.length!==150)return false;
 const ids=new Set(segment.records.map(r=>r.id));
 return ids.size===150&&segment.activation===true&&segment.full_exam_enabled===false&&
  segment.new_pass===150&&segment.records.every(r=>r.semantic_status==='PASS_SEMANTIC'&&
   r.oracle_status==='VERIFIED'&&teacherApproved.has(r.teacher_status)&&
   empiricalApproved.has(r.empirical_status));
}
export function studySuccessorPublicationState(e1,bundle,candidateSegments=[]){
 if(!e1)return {allow:false,status:'BLOCKED_MISSING_E1'};
 const ready=e1.authority==='NATIVE_PROPORTIONS_STUDY_E1_RECONCILED'&&e1.semantic_pass===150&&
  e1.new_pass===0&&(e1.revalidation_pending??0)===0&&e1.checkout===bundle?.checkout&&
  e1.publication?.marker===bundle?.checkout&&e1.publication?.conclusion==='success'&&
  e1.publication?.destination==='github-pages'&&/^[a-f0-9]{64}$/.test(e1.publication?.artifact_sha256??'')&&
  (!Array.isArray(e1.untracked_dependencies)||e1.untracked_dependencies.length===0);
 if(!ready){
  const held=e1.authority==='REVALIDATION_PENDING'&&e1.historical_semantic_pass===150&&
   e1.semantic_pass===147&&e1.revalidation_pending===3&&e1.new_pass===0&&
   Array.isArray(e1.admissions)&&e1.admissions.length===0&&
   Array.isArray(e1.pending_records)&&e1.pending_records.length===3&&
   Array.isArray(e1.impacted_dependencies)&&e1.impacted_dependencies.some(x=>['.github/workflows/pages-docente.yml','scripts/audit-teacher-pages.py','scripts/publish-cell-c09-pages.mjs'].includes(x.path))&&
   Array.isArray(e1.untracked_dependencies)&&['scripts/publish-proportions-exam.mjs','scripts/adm92-successors.mjs']
    .every(path=>e1.untracked_dependencies.some(x=>x.path===path));
  if(held)return {allow:false,status:'HELD_REVALIDATION_PENDING',revalidation_pending:3,candidate_review_pending:300,candidate_new_pass:0};
  return {allow:false,status:'BLOCKED_INVALID_E1'};
 }
 const scopes=['MATEMATICAS-01-FRACCIONES','MATEMATICAS-01-PORCENTAJES'];
 const valid=Array.isArray(candidateSegments)&&candidateSegments.length===2&&
  scopes.every(scope=>candidateSegments.some(s=>s?.scope===scope));
 if(!valid)return {allow:false,status:'BLOCKED_CANDIDATE_EVIDENCE',revalidation_pending:0,candidate_review_pending:300,candidate_new_pass:0};
 const approved=scopes.map(scope=>approvedStudySegment(candidateSegments.find(s=>s.scope===scope),scope));
 if(!approved.every(Boolean))return {allow:false,status:'HELD_CANDIDATE_REVIEW',revalidation_pending:0,candidate_review_pending:300,candidate_new_pass:0};
 return {allow:true,status:'READY',revalidation_pending:0,candidate_review_pending:0,candidate_new_pass:300};
}
export async function publishVersions(root,input){
 const candidateSegments=[readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','estudio'),readNativeAdmissionSegment('MATEMATICAS-01-PORCENTAJES','estudio')];
 const studyState=studySuccessorPublicationState(input?.proportionsStudyE1,input?.bundle,candidateSegments);
 assert.ok(['READY','HELD_REVALIDATION_PENDING','HELD_CANDIDATE_REVIEW','BLOCKED_CANDIDATE_EVIDENCE'].includes(studyState.status),
  'Proporciones Study E1 missing or invalid; refuse arithmetic successor publication');
 const out=await projectVersions(input);
 const file=name=>resolve(root,name);
 const write=(name,values)=>writeFileSync(file('data/'+name+'.js'),Object.entries(values)
   .map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 write('operationsStudyPublished',{OPERATIONS_STUDY_PUBLISHED:out.operations});
 write('cellStudyPublished',{CELL_STUDY_PUBLISHED:out.cell});
 write('contractualPublished',{CONTRACT:input.contract,EXCLUSIVE_BANK:out.exclusive,EXCLUSIVE_ADMISSIONS:out.records});
 writeFileSync(file('revision-docente-publica.json'),JSON.stringify(out.bundle)+'\n');
 const marker=JSON.parse(readFileSync(file('adm92.json')));
 assert.equal(marker.checkout,out.bundle.checkout);
 for(const [name,key,expected] of [['operationsStudyPublished','OPERATIONS_STUDY_PUBLISHED',out.operations],
  ['cellStudyPublished','CELL_STUDY_PUBLISHED',out.cell],['contractualPublished','EXCLUSIVE_BANK',out.exclusive],
  ['contractualPublished','EXCLUSIVE_ADMISSIONS',out.records]]){
   const built=await import(pathToFileURL(file('data/'+name+'.js')).href+'?adm92-final');
   assert.equal(digest(built[key]),digest(expected));
 }
 const changes={replacements:out.summary,indices:out.indices,admissions:digest([...out.changed.values()].map(x=>x.admission)),net_new_ids:0};
 writeFileSync(file('adm92.json'),JSON.stringify({...marker,...changes,study_successors_status:studyState.status,revalidation_pending:studyState.revalidation_pending??0,candidate_review_pending:studyState.candidate_review_pending??300,candidate_new_pass:studyState.candidate_new_pass??0}));
 console.log('ADM92_REPLACEMENTS',JSON.stringify(changes));
 // Candidate pools remain available for authorized teacher review in both states.
 // Student selector integration is withheld until the exact Proporciones E1 receipt is current.
 const {reviewedStudy}=await import('../qa/certification/fractions-r208-teacher.mjs');
 const {admitFractionStudy,fractionStudySources}=await import('../qa/certification/fractions-r208-practice.mjs');
 const segment=candidateSegments[0];
 const live=admitFractionStudy(segment,reviewedStudy(segment),
   out.bundle.rows.filter(q=>q.subtopic==='Fracciones'&&q.role==='estudio'),
   [...input.excluded,...input.study,...out.operations,...out.cell,...out.exclusive]);
 const bank=file('data/questionBank.js'),ui=file('src/main.js');
 const {createHash}=await import('node:crypto');
 const hash=s=>createHash('sha256').update(s).digest('hex');
 const shell=readFileSync(ui,'utf8');
 assert.equal(hash(shell),marker.main);
 const projection=fractionStudySources(readFileSync(bank,'utf8'),shell);
 assert.equal(hash(projection.ui),'b19dde6b8a9b2cfbd50ae83c4b3900b817d15fc4dfca0b3e80dbf5eb6531f6c0');
 const original="from './certification/exclusiveController.js'";
 assert.equal(projection.ui.split(original).length,2,'exclusive controller import drift');
 projection.ui=projection.ui.replace(original,"from './certification/exclusiveDraft.js'");
 Object.assign(projection,fractionStudySources(projection.bank,projection.ui,true));
 const {percentageProjection}=await import('../qa/certification/percentages-r207-practice.mjs');
 const pc=percentageProjection(out.bundle,[...live,...input.excluded,...input.study,...out.operations,...out.cell,...out.exclusive]);
 write('fractionsStudyPublished',{FRACTIONS_STUDY:live});
 write('percentagesStudyPublished',{PERCENTAGES_STUDY:pc.live});
 const {projectFractions,fractionAdmissions}=await import('../qa/certification/fractions-release.mjs');
 const published=await projectFractions(input.contract,out.exclusive,out.records,pc.bundle,
  [...input.excluded,...input.study,...out.operations,...out.cell,...live,...pc.live]);
 const additions=fractionAdmissions(published.bank.filter(q=>q.subtopic==='Fracciones'),published.bundle.rows);
 const records=[...out.records,...additions];
 await assert.rejects(()=>prepareContractualPlan(published.bank,input.contract,records,
  {excluded:[...input.excluded,...input.study,...out.operations,...out.cell,...live,...pc.live]}),/Déficit/);
 write('contractualPublished',{CONTRACT:input.contract,EXCLUSIVE_BANK:published.bank,EXCLUSIVE_ADMISSIONS:records});
 writeFileSync(file('revision-docente-publica.json'),JSON.stringify(published.bundle)+'\n');
 console.log('ADM_FRACTIONS_E1',JSON.stringify({inventory:published.bank.length,teacher:published.bundle.rows.length,admissions:records.length,exam_enabled:false,fractions_admitted:additions.length}));
 let markerChanges={...changes,priorMain:marker.main,main:marker.main,
  fractionsStudyCandidates:digest(live),percentagesStudyCandidates:digest(pc.live),
  study_successors_status:studyState.status,revalidation_pending:studyState.revalidation_pending??0,
  candidate_review_pending:studyState.candidate_review_pending??300,candidate_new_pass:studyState.candidate_new_pass??0};
 if(studyState.allow){
  writeFileSync(bank,projection.bank);
  writeFileSync(ui,projection.ui);
  const built=await import(pathToFileURL(bank).href+'?pc-final');
  const permitted=new Map(pc.live.map(q=>[q.id,digest(q)]));
  for(const level of ['basico','intermedio','avanzado']){
   const scope={area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level},history=[];
   for(let i=0;i<50;i++){
    assert.equal(built.percentageStudyAvailability(scope,history).length,50-i);
    const {question:q}=built.nextStudy({...scope,history});
    assert.equal(q.level,level);
    assert.equal(permitted.get(q.id),digest(q));
    permitted.delete(q.id);history.push(q.id);
   }
   assert.ok(built.nextStudy({...scope,history}).exhausted);
  }
  assert.equal(permitted.size,0);
  markerChanges={...changes,priorMain:marker.main,main:hash(projection.ui),
   fractionsStudy:digest(live),percentagesStudy:digest(pc.live),
   study_successors_status:'PUBLISHED',revalidation_pending:0};
  console.log('ADM_R208_PRACTICE',live.length,'individual decisions, publication pending, exam unchanged');
 }else{
  console.log('ADM92_STUDY_SUCCESSORS_HELD',JSON.stringify({status:studyState.status,
   fractions_candidates:live.length,percentages_candidates:pc.live.length,
   revalidation_pending:studyState.revalidation_pending??0,candidate_review_pending:studyState.candidate_review_pending??300,
   candidate_new_pass:studyState.candidate_new_pass??0,new_pass:0}));
 }
 writeFileSync(file('adm92.json'),JSON.stringify({...marker,...markerChanges}));
 for(const name of ['Porcentajes','Fracciones']){
  const hashes=publicFingerprints(name);
  const out=file(name.toLowerCase()+'-simulacro-huellas.json');
  writeFileSync(out,JSON.stringify(hashes)+'\n');
  assert.deepEqual(JSON.parse(readFileSync(out)),hashes);
 }
 return {...out,studyAdmissions:[...out.changed.values()].map(x=>x.admission).filter(r=>r.bank_role==='estudio'),study_successors_status:studyState.status};
}


export function percentageExamFingerprints(segment){
 return publicFingerprints('Porcentajes',segment);
}
