// Materialize only the reviewed publication projection. No private dossiers or answer table.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
import {stimulusKey} from '../../src/certification/identity.js';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
export const receipt=read('./evidence/ADM-MATEMATICAS-01-PROPORCIONES-simulacro-R3.json');
const source=read('./proportions-release.json');
const compute={
 'tasa-taller':(a,b)=>a/b,
 'escala-plano':(a,b,c)=>b*c/a,
 'doble-equipo':(a,b,c)=>a*b/c,
 'reparto-mosaicos':(a,b,c)=>a*c/(b+c),
 'tasa-horas':(a,b)=>a*b,
 'partes-sellador':(a,b,c)=>a*c/(a+b),
 'pieza-cortesia':(a,b,c)=>a*(b-c),
 'tasa-alfareria':(a,b,c)=>b*c/a,
 'comparacion-cera':(a,b,c,d)=>b/a-d/c,
 'escala-mural':(a,b,c)=>c*b/a/100,
 'turno-clasificado':(a,b,c,d)=>a*(b-c)/(a+d),
 'saldo-razon':(a,b,c,d)=>a*b/(b+c)-d,
 'registro-turnos':(a,b,c,d)=>a*b+c*d,
 'mezcla-complemento':(a,b,c,d)=>(a-d)*c/(b+c),
 'compra-reducida':(a,b,c,d)=>b/a*d*(100-c)/100,
 'envase-intercambio':(a,b,c,d)=>c/a*b-d,
 'umbral-velocidad':(a,b,c,d)=>(a-b)*(c/d),
 'escala-ampliada':(a,b,c,d)=>d*100/c*b/a/100,
 'equipo-parcial':(a,b,c,d)=>c+a*(b-c)/d,
 'razon-aportes':(a,b,c,d,e)=>d*c/b-e,
 'rendimiento-relevo':(a,b,c,d)=>(a-b)/(c*d),
 'mezcla-proporcion-final':(a,b,c,d)=>d*a/(a+b)*100/(d+c),
 'factura-condicion-acumulada':(a,b,c,d,e)=>b/a*(c-d)*(100-e)/100,
 'rendimiento-meta':(a,b,c,d)=>Math.ceil((a-c)/(b*d)),
};
export function project(contract,peers,study,items=source,proof=receipt){
 assert.equal(digest(proof),'bbe83c768307698144225279094b3c77305091c9e4df2a942bbf7c77d3550bfa','R3 evidence drift');
 assert.equal(digest(study.map(q=>[q.id,digest(q)]).sort((a,b)=>a[0]<b[0]?-1:1)),proof.study,'Study drift');
 const ids=new Set(peers.map(q=>q.id)),stimuli=new Set(peers.map(stimulusKey));
 const quota=contract.areas.find(a=>a.id==='matematicas').subtopics.find(s=>s.subtopic==='Proporciones');
 assert.equal(items.length,quota.total);
 const bank=items.map((item,i)=>{
  const r=proof.records[i];
  assert.equal(r.id,item.id);
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(r.oracle_status,'VERIFIED');
  assert.ok([...'ABCDEFGH'].every(k=>[3,4].includes(r.scores[k])));
  const value=compute[item.familyId](...item.prompt.match(/\d+/g).map(Number));
  const correct=item.options.indexOf(String(value));
  assert.ok(correct>=0&&new Set(item.options.map(Number)).size===4);
  const explanation=item.optionExplanations[correct];
  const q={...item,correct,explanation,wrongExplanation:explanation};
  assert.equal(digest(q),r.proposed_live_content_hash,'projection drift '+r.id);
  assert.equal(digest({...q,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW'}),r.reviewed_content_hash);
  assert.ok(!ids.has(q.id)&&!stimuli.has(stimulusKey(q)),'collision '+q.id);
  ids.add(q.id);stimuli.add(stimulusKey(q));
  return q;
 });
 for(const level of contract.levels){
  const group=bank.filter(q=>q.level===level);
  assert.equal(new Set(group.map(q=>q.objective)).size,7);
  assert.equal(allocateExclusiveSubtopic(group,{...quota,level,area:'matematicas'},{candidatePreview:true}).distinct,group.length);
 }
 return bank;
}

// Extend the native R3 projection with the verified, published cohort only.
export const publication=read('./evidence/ADM-MATEMATICAS-01-PROPORCIONES-c09-pages-e1.json');
export function reconcilePublishedExam(bank,proof=publication){
 const {ci,pages,checkout,play,coverage,rows}=proof;
 assert.equal(proof.authority,'E1_NATIVE_PROPORTIONS_C09_GITHUB_PAGES');
 assert.equal(proof.scope,receipt.scope);
 assert.equal(proof.adjudication_sha256,digest(receipt));
 assert.match(checkout,/^[0-9a-f]{40}$/);
 assert.deepEqual([ci.checkout,ci.event,ci.conclusion],[checkout,'push','success']);
 assert.deepEqual([pages.marker,pages.destination,pages.conclusion],[checkout,'github-pages','success']);
 assert.equal(play.checkout,receipt.play);
 assert.equal(play.plan_sha256,receipt.plan);
 assert.equal(play.games_index,receipt.games);
 assert.equal(proof.study_index,receipt.study);
 assert.ok([ci.run,ci.validate_job,ci.browser_job,pages.run,pages.build_job,pages.deploy_job,pages.artifact].every(x=>Number.isSafeInteger(x)&&x>0));
 assert.match(pages.artifact_sha256,/^sha256:[0-9a-f]{64}$/);
 assert.equal(proof.full_exam_enabled,false);
 assert.deepEqual(coverage.map(m=>m.objective),Array.from({length:7},(_,i)=>'PR-0'+(i+1)));
 const levels=['basico','intermedio','avanzado'];
 for(const [i,m] of coverage.entries()){
  assert.deepEqual([m.lesson,m.transfer],['PR-A'+(i+1),'PR-T'+(i+1)]);
  assert.deepEqual(m.profiles.map(p=>p.bank),['Juegos','Estudio','Simulacro']);
  for(const p of m.profiles){
   assert.ok(p.families.length>0&&p.counts.some(n=>n>0));
   assert.match(p.ids_sha256,/^[0-9a-f]{64}$/);
  }
  const group=bank.filter(q=>q.objective===m.objective),profile=m.profiles[2];
  assert.deepEqual(profile.counts,levels.map(level=>group.filter(q=>q.level===level).length));
  assert.ok(profile.counts.every(n=>n>0));
  assert.deepEqual([...profile.families].sort(),group.map(q=>q.familyId).sort());
 }
 for(const [i,expected] of [[0,[90,150,210]],[1,[50,50,50]],[2,[8,8,8]]]){
  assert.deepEqual(levels.map((_,j)=>coverage.reduce((n,m)=>n+m.profiles[i].counts[j],0)),expected);
 }
 const observed=new Map(rows.map(r=>[r.id,r]));
 assert.equal(observed.size,24);
 assert.equal(rows.length,bank.length);
 assert.equal(new Set(bank.map(q=>q.id)).size,24);
 const admissions=bank.map(q=>{
  const r=receipt.records.find(x=>x.id===q.id),row=observed.get(q.id);
  assert.ok(row&&r&&r.oracle_status==='VERIFIED');
  assert.deepEqual([row.level,row.objective,row.content_hash,row.reviewed_content_hash],
    [q.level,q.objective,digest(q),r.reviewed_content_hash]);
  assert.equal(row.content_hash,r.proposed_live_content_hash);
  assert.equal(row.dossier_sha256,r.dossier_sha256);
  const criteria=Object.fromEntries([...'ABCDEFGH'].map(k=>{
   assert.ok([3,4].includes(r.scores[k]));
   return [k,{score:r.scores[k]}];
  }));
  return {id:q.id,content_hash:row.content_hash,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',
   oracle_status:r.oracle_status,criteria,teacher_status:r.teacher_status,empirical_status:r.empirical_status,
   publication:{checkout,ci_run:ci.run,pages_run:pages.run,pages_deploy_job:pages.deploy_job,artifact:pages.artifact,adjudication_dossier_sha256:r.dossier_sha256}};
 });
 assert.equal(digest(proof),'fe2f893fc659045e95dea11451848dd8b88d0102378ccd908cbf411b5cab9cb2','Proporciones E1 drift');
 return {status:'C09_CLOSED',admissions,full_exam_enabled:false};
}
