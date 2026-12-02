import {test} from 'node:test';
import assert from 'node:assert/strict';
import {percentagesR207Candidates as rows} from '../data/percentagesR207Candidates.js';
import {BANK} from '../data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
function solve(q){const n=q.prompt.match(/\d+/g).map(Number);let a,b,c,d;[a,b,c,d]=n;switch(q.familyId){
case "r207-cantidad":case "r207-importe-descuento":return a*b/100;
case "r207-tasa":return b/a*100;
case "r207-complemento":case "r207-precio-final":return a-a*b/100;
case "r207-puntos":return b-a;
case "r207-base-aumento":return b*100/(100+a);
case "r207-crecimiento":return (b-a)*100/a;
case "r207-impuesto-incluido":return a-a*100/(100+b);
case "r207-saldo":return a*(1-b/100)+c;
case "r207-descuentos-sucesivos":return a-a*b/100-(a-a*b/100)*c/100;
case "r207-aumento-disminucion":return (a+a*b/100)-(a+a*b/100)*c/100;
case "r207-base-doble":return c/(1+b/100)/(1+a/100);
case "r207-ponderacion":return (a*b+c*d)/(a+c);
case "r207-asignacion-sucesiva":return a-(a-a*b/100)*(1-c/100);
default:throw Error("unknown");}}
test('R207: independent reconstruction of all 150 percentage keys, scope, quotas and option feedback',()=>{
 assert.equal(rows.length,150); assert.equal(new Set(rows.map(q=>q.id)).size,150); assert.equal(new Set(rows.map(stimulusKey)).size,150);
 const existing=new Set(BANK.map(stimulusKey));
 for(const q of rows){assert.ok(!existing.has(stimulusKey(q)),q.id);assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');assert.equal(new Set(q.options).size,4);assert.ok(Math.abs(Number(q.options[q.correct])-solve(q))<1e-7,q.id);assert.equal(Object.keys(q.optionExplanations).length,4);assert.equal(q.optionExplanations[q.correct],q.explanation);for(let i=0;i<4;i++)if(i!==q.correct)assert.ok(q.optionExplanations[i].includes('Eso da '+q.options[i]+'.'));}
 for(const level of ['basico','intermedio','avanzado']){const group=rows.filter(q=>q.level===level);assert.equal(group.length,50);assert.equal(new Set(group.map(q=>q.familyId)).size,5);for(const family of new Set(group.map(q=>q.familyId)))assert.equal(group.filter(q=>q.familyId===family).length,10);}
});
