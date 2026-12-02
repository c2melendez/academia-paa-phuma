import test from 'node:test';import assert from 'node:assert/strict';import {BANK} from '../data/questionBank.js';import {operationsR128Candidates as cohort} from '../data/operationsR128Candidates.js';import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';import {stimulusKey} from '../src/certification/identity.js';import {assembleFreshStudy,assembleFreshExam,measureFiveSessions} from '../src/certification/freshExam.js';import {AREAS,LEVELS} from '../src/catalog.js';import {distinctOptionFeedback} from '../src/feedback.js';
// Independent visible-expression parser, never reads generator coefficients or key.
function evalVisible(src){const s=src.replace(/−/g,'-').replace(/\s/g,''),t=s.match(/\d+|[()+×÷-]/g)??[];assert.equal(t.join(''),s);let i=0;
 const atom=()=>{const x=t[i++];if(x==='('){const v=sum();assert.equal(t[i++],')');return v;}if(x==='-')return -atom();assert.match(x,/^\d+$/);return Number(x);};
 const product=()=>{let v=atom();while(['×','÷'].includes(t[i])){const op=t[i++],b=atom();v=op==='×'?v*b:v/b;}return v;};
 const sum=()=>{let v=product();while(['+','-'].includes(t[i])){const op=t[i++],b=product();v=op==='+'?v+b:v-b;}return v;};const v=sum();assert.equal(i,t.length);assert.ok(Number.isSafeInteger(v));return v;}
const rng=()=>{let n=199;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};};
test('R128 verifies each candidate and five study sessions per level without repeat',()=>{
 assert.equal(cohort.length,150);assert.deepEqual(candidateIsolationErrors(BANK,cohort),[]);assert.equal(new Set(cohort.map(q=>q.id)).size,150);assert.equal(new Set(cohort.map(stimulusKey)).size,150);
 const existing=new Set([...BANK,...candidateBank()].map(stimulusKey));let errors=0;
 for(const q of cohort){assert.ok(!existing.has(stimulusKey(q)));const expr=q.prompt.match(/^Determina el valor exacto de (.+)\.$/)[1];const value=evalVisible(expr);assert.equal(Number(q.options[q.correct].replace('−','-')),value);assert.equal(new Set(q.options).size,4);
 for(let i=0;i<4;i++)if(i!==q.correct){const fb=distinctOptionFeedback(q,i),m=fb.match(/Cálculo del error: (.+) = ([-−]?\d+)\.$/);assert.ok(m,q.id+' '+fb);assert.equal(evalVisible(m[1]),Number(m[2].replace('−','-')));assert.equal(Number(q.options[i].replace('−','-')),Number(m[2].replace('−','-')));assert.notEqual(evalVisible(m[1]),value);errors++;}
 }
 assert.equal(errors,450);
 for(const {id:level} of LEVELS){const scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level};const r=measureFiveSessions(cohort,(b,h)=>assembleFreshStudy(b,scope,h,rng()));assert.equal(r.complete,true);assert.equal(r.distinct,50);assert.ok(r.forms.every(f=>f.length===10));console.log('ADM_R128_STUDY '+JSON.stringify({level,forms:r.forms.length,distinct:r.distinct,authority:'CANDIDATE_CAPACITY_ONLY',new_pass:0}));}
});
test('observe macro Study deficits and five actual strict exam attempts on active inventory; never infer certified capacity',()=>{let S=0,complete=0,deficit=0;for(const a of AREAS)for(const [topic,subs] of Object.entries(a.topics))for(const subtopic of subs){S++;for(const {id:level} of LEVELS){const scope={area:a.id,topic,subtopic,level};const distinct=new Set(BANK.filter(q=>q.area===a.id&&q.topic===topic&&q.subtopic===subtopic&&q.level===level&&!q.reusedBasic).map(stimulusKey)).size;deficit+=Math.max(0,50-distinct);const r=measureFiveSessions(BANK,(b,h)=>assembleFreshStudy(b,scope,h,rng()));if(r.complete)complete++;}}console.log('ADM_R128_MACRO_STUDY '+JSON.stringify({subtopics:S,target:150*S,complete_level_cells:complete,distinct_capacity_deficit:deficit,semanticPass:0}));
 for(const {id:level} of LEVELS){const r=measureFiveSessions(BANK,(b,h)=>assembleFreshExam(b,AREAS,level,h,rng()));for(const ids of r.forms){assert.equal(ids.length,120);for(const a of AREAS)assert.equal(ids.filter(id=>BANK.find(q=>q.id===id).area===a.id).length,a.count);}console.log('ADM_R128_MACRO_EXAM '+JSON.stringify({level,forms:r.forms.length,distinct:r.distinct,error:r.error,semanticPass:0}));}
});

import {readSuccessorReview} from '../qa/certification/disciplinary-adjudication.mjs';import {readFileSync} from 'node:fs';
test('R121 browser evidence is independent of unconnected strict selector but fails on runtime drift',()=>{const r=readSuccessorReview();assert.equal(r.current,true);const read=p=>readFileSync(new URL('../'+p,import.meta.url));assert.equal(readSuccessorReview(r.data,p=>p==='src/certification/freshExam.js'?Buffer.from('modified isolated candidate selector'):read(p)).current,true);assert.equal(readSuccessorReview(r.data,p=>p==='src/main.js'?Buffer.from('modified published entry'):read(p)).current,false);});
test('v1.4 strict exam only relaxes approved families after strict search; still forbids repeated identities',()=>{const pool=Array.from({length:4},(_,i)=>({id:'v'+i,area:'matematicas',level:'basico',familyId:'verified',prompt:'Calcula '+(100+i)+' + 1',visual:{type:'table',n:i}})),areas=[{id:'matematicas',count:4}];assert.throws(()=>assembleFreshExam(pool,areas,'basico',[],rng()),/cuotas y diversidad/);const r=assembleFreshExam(pool,areas,'basico',[],rng(),{approvedVariantFamilies:new Set(['verified'])});assert.equal(r.questions.length,4);assert.equal(new Set(r.questions.map(stimulusKey)).size,4);assert.throws(()=>assembleFreshExam(pool.map((q,i)=>i===3?{...q,prompt:pool[0].prompt,visual:pool[0].visual}:q),areas,'basico',[],rng(),{approvedVariantFamilies:new Set(['verified'])}),/cuotas y diversidad/);});


import {buildIndex,digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {projectDossiers} from '../qa/certification/adjudication.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {assessR128Operation,evaluateR128Visible} from '../qa/certification/operations-adjudication.mjs';
test('R137 native A/B/C/D/E/F decisions for each R128 candidate; G/H open',()=>{
 const deps=digest('R133 candidate review'),idx=buildIndex(cohort,auditIdentities(cohort),[],deps);
 const d=projectDossiers(idx,cohort,[],deps,{includeR128GH:false});
 assert.equal(d.records.length,150);assert.equal(d.verified_B,150);assert.equal(d.new_pass,0);assert.equal(d.activation_authorized,false);
 for(const row of d.records){for(const k of ['A','B','C','D','E','F'])assert.equal(row.criteria[k].status,'ASSESSED_SUFFICIENT',row.id+'/'+k);
  assert.ok(row.pending.includes('G')&&row.pending.includes('H'));assert.equal(row.semantic_status,'REVIEW');
  console.log('ADM_R133_NATIVE_ID '+JSON.stringify({id:row.id,hash:row.content_hash,criteria:Object.fromEntries(Object.entries(row.criteria).map(([k,v])=>[k,v.status])),oracle:row.criteria.B.oracle_status}));
 }
});
test('R133 rejects wrong key, incomplete expression, zero denominator and stale identity',()=>{
 const q=cohort[0],entry=x=>({content_hash:digest(x),check_hash:fingerprint(x)});
 const wrong={...q,correct:(q.correct+1)%4};
 assert.equal(assessR128Operation(wrong,entry(wrong)).B,undefined);
 assert.throws(()=>assessR128Operation(wrong,entry(q)),/identity drift/);
 assert.throws(()=>evaluateR128Visible('2 ÷ 0'),/division by zero/);
 assert.throws(()=>evaluateR128Visible('2 + 3 foo'),/unsupported/);
 const mutated={...q,optionExplanations:{...q.optionExplanations,[(q.correct+1)%4]:'Incorrecto.'}};
 assert.equal(assessR128Operation(mutated,entry(mutated)).E,undefined);
});

test('R137 rejects false causal explanations even when the numerical distractor is unchanged',()=>{
 const q=cohort[0],entry=x=>({content_hash:digest(x),check_hash:fingerprint(x)});
 const i=(q.correct+1)%4;
 const original=q.optionExplanations[i];
 const bad={...q,optionExplanations:{...q.optionExplanations,[i]:original.replace(/^.+? Cálculo del error:/,'Se aplicó correctamente la regla. Cálculo del error:')}};
 const r=assessR128Operation(bad,entry(bad));assert.equal(r.B.oracle_status,'VERIFIED');assert.equal(r.C.status,'PARTIAL');assert.equal(r.E.status,'PARTIAL');
 const wrongRule=q.explanation.replace(/^.+?\. /,'La suma siempre cambia el signo. ');
 const b={...q,explanation:wrongRule,optionExplanations:Object.fromEntries(Object.entries(q.optionExplanations).map(([i,s])=>[i,s.replace(q.explanation,wrongRule)]))};
 assert.equal(assessR128Operation(b,entry(b)).E.status,'PARTIAL');
});

import {readR128GH,assessR128GH} from '../qa/certification/r128-gh-receipts.mjs';
test('R143 joins exact G/H evidence into 150 individual A-H dossiers, never auto PASS',()=>{
 const deps=digest('R143 candidate review'),idx=buildIndex(cohort,auditIdentities(cohort),[],deps),d=projectDossiers(idx,cohort,[],deps);
 assert.equal(d.records.length,150);assert.equal(d.new_pass,0);assert.equal(d.activation_authorized,false);
 for(const row of d.records){for(const k of 'ABCDEFGH')assert.equal(row.criteria[k].status,'ASSESSED_SUFFICIENT',row.id+'/'+k);assert.equal(row.criteria.B.oracle_status,'VERIFIED');assert.deepEqual(row.pending,[]);assert.equal(row.decision,'SUBMIT_NATIVE_ADJUDICATION');assert.equal(row.semantic_status,'REVIEW');console.log('ADM_R143_COMPLETE_ID '+JSON.stringify({id:row.id,hash:row.content_hash,criteria:8,semantic_status:'REVIEW'}));}
 console.log('ADM_R143_SUMMARY '+JSON.stringify({ids:150,criteria:1200,eligible:150,new_pass:0}));
});
test('R143 rejects stale hashes and isolates changed G/H dependencies',()=>{const receipt=readR128GH(),q=cohort[0],e={content_hash:digest(q),check_hash:fingerprint(q)};assert.deepEqual(receipt.current,{G:true,H:true});const changed={...q,prompt:q.prompt+' cambiado'};const stale=assessR128GH(changed,{content_hash:digest(changed),check_hash:fingerprint(changed)},receipt);assert.equal(stale.G.status,'STALE_SUBCHECK');assert.equal(stale.H.status,'STALE_SUBCHECK');const hStale=readR128GH(receipt.data,p=>p==='src/main.js'?Buffer.from('changed UI'):readFileSync(new URL('../'+p,import.meta.url)));assert.equal(hStale.current.G,true);assert.equal(hStale.current.H,false);assert.equal(assessR128GH(q,e,hStale).H.status,'STALE_SUBCHECK');});
