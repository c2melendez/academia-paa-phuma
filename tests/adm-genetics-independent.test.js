import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {AREAS} from '../src/catalog.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates as items} from '../data/geneticsIndependentCandidates.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {stimulusKey} from '../src/certification/identity.js';
const prior=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates];
const cross=(a,b)=>[...a].flatMap(x=>[...b].map(y=>x+y));
const canonical=g=>[...g].sort().join('');
const genotypes=(dom,rec)=>[dom+dom,dom+rec,rec+rec];
const gcd=(a,b)=>b?gcd(b,a%b):a;
const fraction=(n,d)=>{assert.ok(d>0);const g=gcd(n,d);return d===g?String(n/g):(n/g)+'/'+(d/g);};
const rational=s=>{const m=/^(\d+)(?:\/(\d+))?$/.exec(s);if(!m)throw Error('unsupported fraction');return fraction(Number(m[1]),Number(m[2]??1));};
test('Genetics candidates: unique IDs, four distinct options, feedback and approved local catalog; never delivered',()=>{
 assert.equal(items.length,6);
 assert.deepEqual(candidateIsolationErrors(BANK,[...prior,...items]),[]);
 const keys=new Set([...BANK,...prior].map(stimulusKey));
 const scope=AREAS.find(a=>a.id==='naturales').topics['Biología'];
 assert.ok(scope.includes('Genética'));
 for(const q of items){
  assert.ok(q.candidateOnly);assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>25));
  assert.ok(!keys.has(stimulusKey(q)));keys.add(stimulusKey(q));
 }
 for(const level of ['basico','intermedio','avanzado'])assert.equal(items.filter(q=>q.level===level).length,2);
});
// Derive the model and constraints from the visible question. A changed
// unsupported stimulus fails closed instead of inheriting an old key.
function reconstruct(q){
 const p=q.prompt;let m;
 if((m=/^En una población de plantas, ([A-Z]) y ([a-z]) representan dos variantes de un mismo gen\. ¿Cómo se denominan esas variantes\?$/.exec(p))){
  assert.equal(m[1].toLowerCase(),m[2]);
  return q.options.flatMap((v,i)=>v.trim().toLocaleLowerCase('es')==='alelos'?[i]:[]);
 }
 if(/^Dos cultivos celulares inicialmente equivalentes se mantienen a la misma temperatura\. Solo uno recibe radiación UV; después se detectan más cambios en secuencias de ADN en ese cultivo\. ¿Qué conclusión apoya el diseño\?$/.test(p)){
  // Under the stated comparison UV is the varied condition. A defensible
  // inference is limited to the observed sequence changes and these conditions.
  return q.options.flatMap((v,i)=>/^La exposición UV pudo aumentar las mutaciones bajo esas condiciones$/i.test(v.trim())?[i]:[]);
 }

 if((m=/^En una especie hipotética, ([A-Z]{2}) produce flores (\w+), ([A-Za-z]{2}) (\w+) y ([a-z]{2}) (\w+)\. ¿Qué cruce puede producir descendientes de los tres colores\?$/.exec(p))){
  const phenotype=new Map([[canonical(m[1]),m[2]],[canonical(m[3]),m[4]],[canonical(m[5]),m[6]]]);
  assert.equal(phenotype.size,3);assert.equal(new Set(phenotype.values()).size,3);
  return q.options.map((option,i)=>{
   const pair=/^([A-Za-z]{2}) × ([A-Za-z]{2})$/.exec(option);if(!pair)throw Error('unsupported cross');
   assert.ok(phenotype.has(canonical(pair[1]))&&phenotype.has(canonical(pair[2])));
   const colors=new Set(cross(pair[1],pair[2]).map(g=>phenotype.get(canonical(g))));
   assert.ok(!colors.has(undefined));return colors.size===3?i:-1;
  }).filter(i=>i>=0);
 }
 if((m=/^En un modelo simplificado del factor Rh, el alelo ([A-Z]) domina sobre ([a-z])\. Un estudiante representa a una persona ([A-Za-z]{2})\. ¿Qué fenotipo corresponde al modelo\?$/.exec(p))){
  assert.ok(genotypes(m[1],m[2]).map(canonical).includes(canonical(m[3])));
  const value=m[3].includes(m[1])?'Rh positivo':'Rh negativo';
  return q.options.flatMap((v,i)=>v===value?[i]:[]);
 }
 if((m=/^En un modelo mendeliano de Rh, ([A-Z]) domina sobre ([a-z])\. Una persona Rh positiva tiene un progenitor ([a-z]{2}); su pareja es ([a-z]{2})\. Suponiendo segregación independiente entre nacimientos, ¿cuál es la probabilidad de que (dos|tres) hijos sean Rh negativos\?$/.exec(p))){
  const [dom,rec,parent,partner,word]=m.slice(1);assert.equal(parent,rec+rec);assert.equal(partner,rec+rec);
  const possible=genotypes(dom,rec).filter(g=>g.includes(dom)&&[...parent].some(a=>g.includes(a)));assert.equal(possible.length,1);
  const offspring=cross(possible[0],partner),n=offspring.filter(g=>g===rec+rec).length,k=word==='dos'?2:3;
  const value=fraction(n**k,offspring.length**k);
  return q.options.flatMap((v,i)=>rational(v)===value?[i]:[]);
 }
 if((m=/^Una variante recesiva autosómica produce un rasgo únicamente en ([a-z]{2}), con penetrancia completa\. Dos progenitores sin el rasgo tienen un hijo ([a-z]{2})\. Si el siguiente hijo no presenta el rasgo, ¿qué probabilidad tiene de ser portador ([A-Za-z]{2})\?$/.exec(p))){
  const rec=m[1][0],dom=rec.toUpperCase();assert.equal(m[1],rec+rec);assert.equal(m[2],m[1]);assert.equal(canonical(m[3]),canonical(dom+rec));
  const unaffected=genotypes(dom,rec).filter(g=>g!==m[1]);
  const pairs=unaffected.flatMap(a=>unaffected.map(b=>cross(a,b))).filter(children=>children.includes(m[2]));assert.equal(pairs.length,1);
  const eligible=pairs[0].filter(g=>g!==m[1]),carriers=eligible.filter(g=>canonical(g)===canonical(m[3]));
  const value=fraction(carriers.length,eligible.length);
  return q.options.flatMap((v,i)=>rational(v)===value?[i]:[]);
 }
 throw Error('unsupported visible genetics stimulus');
}
function verify(q){assert.deepEqual(reconstruct(q),[q.correct]);}
test('Genetics: visible-stimulus reconstruction, unique equivalent answer and mutation controls',()=>{
 assert.equal(items.length,6);
 for(const q of items){
  verify(q);
  assert.throws(()=>verify({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>verify({...q,prompt:'Enunciado sustituido sin evidencia'}));
  const options=[...q.options];options[(q.correct+1)%4]=q.options[q.correct];
  assert.throws(()=>verify({...q,options}));
  console.log('ADM_GENETICS_ORACLE '+JSON.stringify({id:q.id,scope:'B_PARTIAL_VISIBLE_RECONSTRUCTION',status:'CHECKED',semantic_status:'REVIEW'}));
 }
 const comparison=items.find(q=>q.id.endsWith('-04'));
 assert.throws(()=>verify({...comparison,prompt:comparison.prompt.replace('a la misma temperatura','a temperaturas distintas')}),/unsupported visible genetics stimulus/);
 const rh=items.find(q=>q.id.endsWith('-05'));
 assert.throws(()=>verify({...rh,prompt:rh.prompt.replace('dos hijos','tres hijos')}));
 const conditional=items.find(q=>q.id.endsWith('-06'));
 const options=[...conditional.options];options[(conditional.correct+1)%4]='4/6';assert.throws(()=>verify({...conditional,options}));
});
