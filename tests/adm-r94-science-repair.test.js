import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,generateExam} from '../data/questionBank.js';
import {distinctOptionFeedback} from '../src/feedback.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const cohort=BANK.filter(q=>q.editorialRevision==='ADM-R94');
const independent=q=>{
 const p=q.prompt;let m;
 if((m=/cruce ([Aa]{2}) × ([Aa]{2})/.exec(p))){const offspring=[...m[1]].flatMap(a=>[...m[2]].map(b=>a+b));return offspring.filter(x=>x==='aa').length/offspring.length*100+' %';}
 if((m=/mantiene (\d+) m\/s durante ([\d,]+) minutos/.exec(p)))return Number(m[1])*Number(m[2].replace(',','.'))*60+' m';
 if((m=/2n=(\d+) cromosomas/.exec(p)))return Number(m[1])/2+' cromosomas y '+Number(m[1])/2+' cromátidas';
 if(p.includes('exactamente uno de ellos')){const genotypes=['AA','Aa','aA','aa'];const outcomes=genotypes.flatMap(a=>genotypes.map(b=>[a,b]));const n=outcomes.filter(x=>x.filter(v=>v==='aa').length===1).length;assert.equal(n,6);return '3/8';}
 if((m=/descargan (\d+) m³ y (\d+) m³.*? (\d+) mg\/L/.exec(p)))return String((Number(m[2])-Number(m[1]))*1000*Number(m[3])/1e6).replace('.',',')+' kg';
 if((m=/cuerpo de (\d+) kg aumenta su rapidez de (\d+) m\/s a (\d+) m\/s/.exec(p)))return Number(m[1])*(Number(m[3])**2-Number(m[2])**2)/2+' J';
 if((m=/demanda es (\d+) kW constante.*? (\d+) horas sin producción/.exec(p)))return Number(m[1])*Number(m[2])+' kWh';
 return null;
};
test('ADM R94: 12 repaired active natural science items, causal distractors and seven independent numeric reconstructions',()=>{
 assert.equal(cohort.length,12);let numeric=0;
 for(const q of cohort){assert.equal(q.reviewStatus,'REVIEW');assert.equal(new Set(q.options).size,4);
  const details=q.options.flatMap((_,i)=>i===q.correct?[]:[distinctOptionFeedback(q,i)]);assert.equal(new Set(details).size,3);assert.ok(details.every(x=>x.length>25));
  const value=independent(q);if(value!==null){numeric++;assert.deepEqual(q.options.flatMap((x,i)=>x===value?[i]:[]),[q.correct]);assert.notEqual(q.options[(q.correct+1)%4],value);}
  console.log('SIM_R94_ID '+JSON.stringify({id:q.id,hash:digest(q),prompt:q.prompt,key:q.options[q.correct],independent:value,distractors:details,semantic_status:'REVIEW'}));
 }
 assert.equal(numeric,7);for(const level of ['intermedio','avanzado'])assert.equal(generateExam(level,[]).questions.length,120);
 console.log('SIM_R94_SUMMARY '+JSON.stringify({ids:12,causal_distractors:36,independent_numeric:7,new_pass:0}));
});
