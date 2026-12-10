import test from 'node:test';
import assert from 'node:assert/strict';
import {proportionsR169Candidates as bank} from '../data/proportionsR169Candidates.js';
import {BANK} from '../data/questionBank.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {stimulusKey} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
// Independent visible-prompt parser; no generated metadata, key or explanations.
function solve(p){
 const n=(p.match(/\d+/g)??[]).map(Number);
 if(p.startsWith('En un taller,'))return n[0]*n[1];
 if(p.startsWith('En un mapa,'))return n[0]*n[1];
 if(p.startsWith('La razón entre'))return n[1]*n[2]/n[0];
 if(p.startsWith('Una llenadora'))return n[0]/n[1];
 if(p.startsWith('Un lote de'))return n[1]*n[2]/n[0];
 if(p.startsWith('Con ritmo constante'))return n[0]*n[1]/n[2];
 if(p.startsWith('Un horno'))return n[0]*n[2]/n[1];
 if(p.startsWith('La oferta A'))return n[3]/n[2]-n[1]/n[0];
 if(p.startsWith('Un fondo'))return n[0]*n[2]/(n[1]+n[2]);
 if(p.startsWith('Un plano'))return n[1]*n[2]/100;
 if(p.startsWith('Una bomba'))return (n[3]-n[0]*n[1])/n[2];
 if(p.startsWith('Una cuadrilla'))return 2*(n[1]-n[2]);
 if(p.startsWith('En ')&&p.includes('máquinas iguales'))return n[2]/(n[0]*n[1])*n[3]*n[4];
 if(p.startsWith('Un depósito mezcla'))return n[4]*n[3]/n[2];
 if(p.startsWith('Se juntan'))return n[0]/4+n[1]/6;
 throw Error('unsupported visible prompt: '+p);
}
test('R169: 150 candidates, independently reconstructed keys, isolation and five study sessions per level',()=>{
 assert.equal(bank.length,150);assert.equal(new Set(bank.map(q=>q.id)).size,150);assert.equal(new Set(bank.map(stimulusKey)).size,150);
 assert.deepEqual(candidateIsolationErrors(BANK,bank),[]);
 const known=new Set(BANK.map(stimulusKey));
 for(const q of bank){
  assert.ok(!known.has(stimulusKey(q)),q.id);
  const value=solve(q.prompt);
  assert.ok(Number.isSafeInteger(value),q.id);assert.equal(Number(q.options[q.correct]),value,q.id);
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.equal(q.options.filter(x=>Number(x)===value).length,1);
  for(let i=0;i<4;i++){assert.ok(q.optionExplanations[i].includes('Resultado: '+value+'.'),q.id);if(i!==q.correct)assert.ok(q.optionExplanations[i].includes('Eso da '+q.options[i]+'.'),q.id);}
 }
 for(const level of ['basico','intermedio','avanzado']){
  const rows=bank.filter(q=>q.level===level),families=new Set(rows.map(q=>q.familyId));assert.equal(rows.length,50);assert.equal(families.size,5);
  let seed=42;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level};
  const m=measureFiveSessions(bank,(b,h)=>assembleFreshStudy(b,scope,h,rng));
  assert.equal(m.complete,true);assert.equal(m.distinct,50);
  for(const ids of m.forms)for(const f of families)assert.equal(ids.filter(id=>rows.find(q=>q.id===id)?.familyId===f).length,2);
 }
 console.log('ADM_R169_PROPORTIONS '+JSON.stringify({candidates:150,independent_keys:150,study_sessions:15,semantic_pass:0}));
});
