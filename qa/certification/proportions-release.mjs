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
