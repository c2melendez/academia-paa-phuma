import test from 'node:test';
import assert from 'node:assert/strict';
import {geneticsStudyCandidates as items} from '../data/geneticsStudyCandidates.js';
import {geneticsIndependentCandidates as reserved} from '../data/geneticsIndependentCandidates.js';
import {BANK} from '../data/questionBank.js';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {checkGeneticsStudy,reconstructGeneticsStudy} from '../qa/certification/genetics-study-oracle.mjs';
import {createHash} from 'node:crypto';
test('150 isolated Genetics Study candidates: three levels, five finite families per level, independent reconstruction',()=>{
 assert.equal(items.length,150);assert.equal(new Set(items.map(q=>q.id)).size,150);assert.equal(auditIdentities(items).distinctStimuli,150);
 const ids=new Set([...BANK,...reserved].map(q=>q.id)),keys=new Set([...BANK,...reserved].map(stimulusKey));
 for(const level of ['basico','intermedio','avanzado']){const rows=items.filter(q=>q.level===level);assert.equal(rows.length,50);const groups=new Set(rows.map(q=>q.familyId));assert.equal(groups.size,5);for(const f of groups){const members=rows.filter(q=>q.familyId===f);assert.equal(members.length,10);assert.equal(members.filter(q=>q.variationClass==='ORIGINAL_DESIGN_CANDIDATE').length,1);}}
 for(const q of items){assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.bankRole==='estudio'&&!ids.has(q.id)&&!keys.has(stimulusKey(q)),q.id);ids.add(q.id);keys.add(stimulusKey(q));const b=checkGeneticsStudy(q);assert.equal(Object.keys(q.optionExplanations).length,4);assert.ok(Object.values(q.optionExplanations).every(s=>s.includes('Resultado: '+q.options[q.correct]+'.')));assert.throws(()=>checkGeneticsStudy({...q,correct:(q.correct+1)%4}),/incorrect key/);const opts=[...q.options];opts[(q.correct+1)%4]=opts[q.correct];assert.throws(()=>checkGeneticsStudy({...q,options:opts}),/equivalent options/);console.log('ADM_GENETICS_STUDY '+JSON.stringify({...b,content_sha256:createHash('sha256').update(JSON.stringify(q)).digest('hex'),semantic_status:'REVIEW'}));}
 assert.equal(reserved.length,6);assert.throws(()=>reconstructGeneticsStudy('Sin datos suficientes'),/unsupported/);
 console.log('ADM_GENETICS_STUDY_TOTAL '+JSON.stringify({candidates:items.length,numeric_subchecks:items.length,levels:3,families:15,new_pass:0,activated:0}));
});
test('rejects a changed probability constraint and equivalent fraction distractor',()=>{
 const q=items.find(q=>q.prompt.includes('exactamente 1 descendiente'));assert.ok(q);assert.throws(()=>checkGeneticsStudy({...q,prompt:q.prompt.replace('exactamente 1 descendiente','exactamente 2 descendientes')}),/incorrect key/);const [n,d='1']=q.options[q.correct].split('/');const options=[...q.options];options[(q.correct+1)%4]=2*Number(n)+'/'+2*Number(d);assert.throws(()=>checkGeneticsStudy({...q,options}),/equivalent options/);
});
