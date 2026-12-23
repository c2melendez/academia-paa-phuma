// Offline adjudication. Only publicFingerprints is needed at Pages build time.
// The commitments bind individually reviewed dossiers, never a key or option alone.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {checkReservedProjection,readNativeAdmissionSegment} from './native-admission-segment-current.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';

const pins={
  "Fracciones": {
    "bundle": "bbdac432737bec67d2199753ec8a0b11d1b1224938d6efd54d5a910c411f37c4",
    "games": "57ea9c4853ff7f63f2c148fa82b569aa60c2a627bf6edbf20e4cfd2ee2120ebe",
    "study": "73f89094c49e4225a51d656bef75d6b642b5656125e70791eef976bb51f5be4c",
    "exam": "d57346284dcd5713655a0a540b4d2fe873904880d3cba368a52efaa4cc91d49a",
    "studyFile": "fractionsStudyPublished.js"
  },
  "Porcentajes": {
    "bundle": "aa4d493f6544928333e078b13ea1cb1952671a16ad6aae92c97a6c05c968ff90",
    "games": "1130aa53d15fc1ccbbccfdf03895aead6db242a14418b1e79c28bada98a6acb8",
    "study": "6b13eb73b77190b84fd9bf77d243fb1eb78e3ce98087bc005d3c0a6e599ff0cb",
    "exam": "7686ed42524330e2d745e6ec72d36ce0301425c1d36ad247e1186bf4dcfc56e0",
    "studyFile": "percentagesStudyPublished.js"
  }
};
const sha=b=>createHash('sha256').update(b).digest('hex');
const local=p=>readFileSync(new URL(p,import.meta.url));
const scope=name=>'MATEMATICAS-01-'+name.toUpperCase();
function checked(bytes,pin){
 assert.ok(sha(bytes)===pin,'Evidence drift, revalidation required');
 return JSON.parse(bytes);
}
function segment(name){
 assert.ok(Object.hasOwn(pins,name));
 const a=readNativeAdmissionSegment(scope(name),'simulacro');
 assert.deepEqual(a,checked(local('evidence/ADM-'+scope(name)+'-simulacro-native-admissions.json'),pins[name].exam));
 return a;
}
export function publicFingerprints(name,a=segment(name)){
 const expected=segment(name);
 assert.equal(a.scope,scope(name));
 assert.deepEqual([a.activation,a.full_exam_enabled,a.new_pass,a.records.length],[false,false,0,24]);
 const hashes=a.records.map((r,i)=>{
  const ref=expected.records[i];
  for(const k of Object.keys(ref))assert.deepEqual(r[k],ref[k]);
  assert.equal(r.bank_role,'simulacro');
  assert.equal(r.semantic_status,'REVIEW');
  assert.match(r.reviewed_content_hash,/^[a-f0-9]{64}$/);
  return r.reviewed_content_hash;
 });
 assert.equal(new Set(hashes).size,24);
 return hashes.sort();
}
export function verifyPublication(name,pagesRoot,checkout){
 assert.match(checkout,/^[0-9a-f]{40}$/);
 const read=p=>readFileSync(join(pagesRoot,p));
 assert.equal(read('revision-docente.txt').toString().trim(),checkout);
 const bytes=read(name.toLowerCase()+'-simulacro-huellas.json');
 assert.ok(bytes.equals(Buffer.from(JSON.stringify(publicFingerprints(name))+'\n')),'Public projection mismatch');
 // Preserve the tested exam UI and disabled public bank.
 assert.equal(sha(read('data/contractualPublished.js')),'2bba46c4fe65fa30388593440901749c21912d4a06f1efef2ef1aad50957d3a6');
 assert.equal(sha(read('data/questionBank.js')),'4993d7c6635334440ff922b74c8f422ed259a972f763442d042b89d74847fc22');
 assert.equal(sha(read('src/main.js')),'f17cd0024ec05f96635910518585a43a7fd803c609c6f1fb60287eb281d79535');
 assert.equal(sha(read('src/certification/contractualExam.js')),'aeee59fc60af7e549a83e5795c8fae76845149edfe5cac1b413d87704d3947d4');
 return sha(bytes);
}

export function practice(name,b,playRoot,pagesRoot){
 const pin=pins[name],base='MATEMATICAS-01-'+name;
 const rdg=p=>readFileSync(join(playRoot,'qa/certification/rdg',p));
 const front=JSON.parse(rdg('continuity-v242.json')).fronts.find(f=>f.scope.subtopic===name);
 assert.equal(front.rdg_status,'RDG_READY');
 assert.equal(front.registered_pass,450);
 assert.equal(sha(readFileSync(join(playRoot,'src/lib/rdg/arithmetic-pilots.ts'))),'8027c60b7217a3d00a16baa2c918d619ca613b6d1d6df3437110ae94460d07cb');
 const plan=checked(rdg('plans/'+base+'.json'),b.source.plan).route_specs[0];
 const objectives=plan.objectives.map(o=>o.id);
 const links=[],ids=new Set();
 function link(bank,id,hash,family,level,objective,lesson,transfer,scores,oracle){
  assert.ok(!ids.has(id)&&family&&level&&objectives.includes(objective));
  ids.add(id);
  assert.match(scores,/^[34]{8}$/);
  assert.equal(oracle,'VERIFIED');
  assert.ok(plan.activities.some(a=>a.id===lesson&&a.objective_ids.includes(objective)));
  assert.ok(b.route.lessons.some(a=>a.id===lesson&&a.objectiveIds.includes(objective)));
  const task=b.route.transfer.find(t=>t.id===transfer&&t.objectiveIds.includes(objective));
  assert.ok(task&&plan.transfer_tasks.some(t=>t.prompt===task.prompt&&t.objective_ids.includes(objective)));
  links.push({bank,id,hash,family,level,objective,lesson,transfer});
 }
 const game=checked(rdg('evidence/'+base+'-P2-pass.json'),pin.games);
 const items=checked(rdg('selections/'+base+'-R2.json'),game.selection_sha256).items;
 assert.equal(items.length,450);
 assert.equal(game.decisions.length,450);
 for(const q of items){
  const d=game.decisions.find(x=>x[0]===q.id);
  assert.deepEqual(d.slice(1,4),[q.content_sha256,q.scores,'PASS_SEMANTIC']);
  assert.equal(q.objective_ids.length,1);
  link('Juegos',q.id,q.content_sha256,q.mode,q.level,q.objective_ids[0],q.lesson,q.transfer,q.scores,q.oracle_status);
 }
 const study=checked(local('evidence/ADM-'+scope(name)+'-estudio-publication-e1.json'),pin.study);
 const data=readFileSync(join(pagesRoot,'data',pin.studyFile),'utf8');
 const rows=JSON.parse(data.slice(data.indexOf('=')+1).trim().replace(/;$/,''));
 assert.equal(digest(rows),study.projection);
 assert.equal(rows.length,150);
 for(const q of rows){
  const r=study.records.find(x=>x.id===q.id);
  assert.deepEqual([digest(q),q.level,q.familyId,'PASS_SEMANTIC'],[r.content_hash,r.level,r.family,r.semantic_status]);
  link('Estudio',q.id,r.content_hash,r.family,r.level,r.objective,r.lesson,r.transfer,r.criteria_scores,r.oracle_status);
 }
 return {link,links,objectives};
}

// checkout must come from independently verified CI + Pages jobs, never inferred from the folder.
export function admitPrivateC09(name,bytes,{playRoot,pagesRoot,checkout}){
 const a=segment(name);
 assert.ok(Buffer.isBuffer(bytes),'Optional archive replay expects a Buffer');
 const b=checked(bytes,pins[name].bundle);
 assert.deepEqual([b.mode,b.topic,b.criteria_revision,b.source.plan,b.rows.length],
  ['PRIVATE_ONLY',a.scope,a.criteria_revision,a.source.plan_sha256,24]);
 const publication=verifyPublication(name,pagesRoot,checkout);
 assert.ok(b.screen.every(x=>!x.hits.length)&&b.screen.reduce((s,x)=>s+x.n,0)===2067624);
 const {link,links,objectives}=practice(name,b,playRoot,pagesRoot);
 const contract=checked(local('contracts/ADM-SIM-EXAM-001_v1.0.json'),'e6b1e22a5329cd21c1c2bdf74db6ed9bbbb68ab7682fb51b0ed6f874d7db3d3e');
 const area='matematicas';
 const quota=contract.areas.find(x=>x.id===area).subtopics.find(x=>x.topic==='Aritmética'&&x.subtopic===name);
 assert.equal(quota.total,b.rows.length);
 const live=[],admissions=[];
 for(const row of b.rows){
  const {item:q,criteria,prior,answered,omitted,oracle}=row;
  const r=a.records.find(x=>x.id===q.id);
  live.push(checkReservedProjection(q,r));
  assert.equal(prior,r.dossier_sha256);
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(decideNativeDossier({id:q.id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  const scores=Array.from('ABCDEFGH',k=>criteria[k].score).join('');
  assert.equal(scores,r.criteria_scores);
  assert.ok(oracle.source==='VISIBLE_STIMULUS'&&oracle.stimulus===digest(q.prompt)&&oracle.result===q.options[q.correct]);
  assert.ok(new Set(q.options).size===4&&q.objective===row.objective);
  for(const e of [answered,omitted])assert.ok(e.id===q.id&&e.level===q.level&&e.fixture_only&&e.visible_sha===sha(JSON.stringify(q)));
  assert.ok(answered.answer===3&&omitted.answer===null&&answered.form===omitted.form);
  link('Simulacro',q.id,r.reviewed_content_hash,q.familyId,q.level,row.objective,row.lesson,row.transfer,scores,criteria.B.oracle_status);
  admissions.push({id:q.id,level:q.level,reviewed_content_hash:r.reviewed_content_hash,prior,
   dossier_sha256:digest(criteria),scores,oracle_status:'VERIFIED',semantic_status:'PASS_SEMANTIC',private_only:true});
 }
 for(const level of contract.levels){
  const rows=live.filter(q=>q.level===level).sort((x,y)=>x.id.localeCompare(y.id,'es'));
  assert.equal(rows.length,quota.per_level);
  const admitted=new Map(rows.map(q=>[q.id,JSON.stringify(q)]));
  const selection=allocateExclusiveSubtopic(rows,{...quota,area,level},{admitted});
  assert.ok(selection.contractual&&selection.distinct===rows.length);
  assert.deepEqual(selection.forms.map(f=>f.length),quota.reference_forms);
  selection.forms.forEach((form,i)=>form.forEach(q=>assert.equal(b.rows.find(x=>x.item.id===q.id).answered.form,i)));
  for(const o of objectives)assert.ok(rows.some(q=>q.objective===o));
 }
 for(const bank of ['Juegos','Estudio','Simulacro']){
  for(const o of objectives)assert.ok(links.some(x=>x.bank===bank&&x.objective===o));
 }
 return {scope:a.scope,checkout,publication,bundle:sha(bytes),source:b.source,private_c09:'PASS',
  activation:false,full_exam_enabled:false,public_new_pass:0,admissions,links};
}
