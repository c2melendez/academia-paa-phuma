import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {auditIdentities} from '../src/certification/identity.js';
import {buildIndex,digest,fingerprint,CHECK} from '../qa/certification/incremental-index.mjs';
import {checkDependencies} from '../qa/certification/check-provenance.mjs';
import {projectDossiers} from '../qa/certification/adjudication.mjs';
const q={id:'fixture',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',bankVersion:3,prompt:'2+3',options:['4','5','6','7'],correct:1,explanation:'Suma ambos.'};
const deps=digest('fixture');
const receipt={id:q.id,check:CHECK,status:'VERIFIED_CHECK',content_hash:digest(q),check_hash:fingerprint(q),dependencies:deps,repository:'c2melendez/academia-paa-phuma',checkout:'1'.repeat(40),run_id:1,job_id:2,result:'success',evidence_kind:'E1_CI_EXECUTED_NUMERIC_CHECK'};
const index=(bank,r=[receipt])=>buildIndex(bank,auditIdentities(bank),r,deps);
test('Sim dossier retains numeric B as partial after feedback-only change, never complete B',()=>{
 const bank=[{...q,explanation:'Otro feedback'}],result=projectDossiers(index(bank),bank,[receipt],deps);
 const e=result.records[0];
 assert.equal(e.criteria.B.status,'PARTIAL');assert.equal(e.criteria.B.score,null);
 assert.notEqual(e.content_hash,receipt.content_hash);assert.deepEqual(e.pending,[...'ABCDEFGH']);
 assert.equal(result.new_pass,0);assert.equal(result.activation_authorized,false);
});
test('Sim dossier marks key drift and identity signals; no false semantic pass',()=>{
 const bank=[{...q,correct:0},{...q,id:'alias'}],result=projectDossiers(index(bank),bank,[receipt],deps);
 assert.equal(result.records.find(x=>x.id===q.id).criteria.B.status,'STALE_SUBCHECK');
 assert.equal(result.identity_signals,2);assert.equal(result.new_pass,0);
});
test('Sim dossier rejects unbound receipt, scope transfer and mismatched live hashes',()=>{
 const i=index([q]);
 assert.throws(()=>projectDossiers(i,[q],[{...receipt,repository:'c2melendez/desafio-gramatical'}],deps),/provenance/);
 assert.throws(()=>projectDossiers(i,[q],[{...receipt,dependencies:digest('other')}],deps),/provenance/);
 assert.throws(()=>projectDossiers(i,[{...q,correct:0}],[receipt],deps),/native identity/);
 assert.throws(()=>projectDossiers({...i,semanticPromotionAuthorized:true},[q],[receipt],deps),/native inputs/);
});
test('Sim real bank dossiers reconcile every current ID without promoting semantic status',()=>{
 const receipts=JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts;
 const deps=checkDependencies(),i=buildIndex(BANK,auditIdentities(BANK),receipts,deps),result=projectDossiers(i,BANK,receipts,deps);
 assert.equal(result.inventory,BANK.length);assert.equal(result.partial_B+result.records.filter(r=>r.scope.area==='matematicas'&&r.criteria.B.oracle_status==='VERIFIED').length,i.counts.reuse_checks);assert.equal(result.new_pass,0);
 assert.ok(result.records.every(r=>r.pending.length>0&&r.semantic_status==='REVIEW'));
 assert.equal(result.verified_B,48);assert.equal(result.records.filter(r=>r.criteria.A.status==='ASSESSED_SUFFICIENT').length,48);assert.equal(result.records.filter(r=>r.criteria.D.status==='ASSESSED_SUFFICIENT').length,48);assert.equal(result.records.filter(r=>r.criteria.C.status==='ASSESSED_SUFFICIENT').length,33);assert.equal(result.records.filter(r=>r.criteria.E.status==='ASSESSED_SUFFICIENT').length,47);assert.equal(result.records.filter(r=>r.criteria.F.status==='ASSESSED_SUFFICIENT').length,31);
 console.log('SIM_AH_DOSSIERS '+JSON.stringify({inventory:result.inventory,partial_B:result.partial_B,verified_B:result.verified_B,identity_signals:result.identity_signals,new_pass:0}));
});


import {simBatches,buildBatches} from '../qa/certification/production-batches.mjs';
test('Sim independent production batches cover every live ID once and do not grant PASS',()=>{
 const receipts=JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts;
 const dep=checkDependencies(),i=buildIndex(BANK,auditIdentities(BANK),receipts,dep);
 const d=projectDossiers(i,BANK,receipts,dep),p=simBatches(i,d,BANK);
 const ids=p.batches.flatMap(b=>b.items.map(r=>r.id));
 assert.equal(ids.length,BANK.length);assert.equal(new Set(ids).size,BANK.length);
 assert.ok(p.batches.every(b=>b.items.length<=450));assert.equal(p.new_pass,0);
 const broken={...d,records:d.records.map((r,n)=>n===0?{...r,content_hash:'0'.repeat(64)}:r)};
 assert.throws(()=>simBatches(i,broken,BANK),/native dossier/);
});
test('Sim identity blockers do not remove independent review or truncate work',()=>{
 const bank=[q,{...q,id:'alias'},{...q,id:'separate',prompt:'7+8',options:['15','8','6','9'],correct:0}];
 const i=index(bank),d=projectDossiers(i,bank,[receipt],deps),p=simBatches(i,d,bank);
 assert.ok(p.batches.some(b=>b.stage==='RESOLVE_BLOCKERS'&&b.criteria.join('')==='G'));
 assert.ok(p.batches.some(b=>b.stage==='COMPLETE_CRITERIA'&&b.items.some(r=>r.id==='separate')));
 assert.throws(()=>buildBatches([{id:'x',hash:'0'.repeat(64),scope:'s',stage:'SUBMIT_NATIVE_ADJUDICATION',criteria:['B']}]),/incomplete/);
});

import {assessOperation} from '../qa/certification/operations-adjudication.mjs';
test('Sim full B adjudicates actual visible model, refuses changed wording, duplicate values or mutated key',()=>{
 const q=BANK.find(q=>q.id==='matematicas-v2-basico-0');
 const entry=q=>({content_hash:digest(q),check_hash:fingerprint(q)});
 assert.equal(assessOperation(q,entry(q)).B.oracle_status,'VERIFIED');
 const wrong={...q,correct:(q.correct+1)%4};
 assert.equal(assessOperation(wrong,entry(wrong)).B,undefined);
 const dup={...q,options:q.options.map((v,i)=>i===q.correct?'10/2':i===(q.correct+1)%4?'5':v)};
 assert.equal(assessOperation(dup,entry(dup)).B,undefined);
 const changed={...q,prompt:q.prompt+' Responde el doble.'};
 assert.equal(assessOperation(changed,entry(changed)),null);
 assert.throws(()=>assessOperation(q,entry(wrong)),/identity drift/);
});


import {routeCurrentDossier,projectDossiers as projectCurrentDossiers} from '../qa/certification/adjudication-current.mjs';
test('STEM-01/05 recovers R219 current routing without historical cohort veto or inferred PASS',()=>{
 const bank=[q],i=index(bank),entry={...i.entries[0],reasons:['COSMETIC_REFRAME','STRUCTURAL_REVIEW'],technical_check:'NOT_APPLICABLE_TO_PILOT'};
 const rubric=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'individual exact evidence',evidence:[{source:'fixture'}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
 const original={id:q.id,content_hash:entry.content_hash,criteria:rubric,semantic_status:'REVIEW',decision:'ADJUDICATE_IDENTITY_SIGNAL',pending:[],insufficient:[]};
 const route=(e=entry,r=original)=>routeCurrentDossier(e,r);
 const ready=route();
 assert.equal(ready.decision,'SUBMIT_NATIVE_ADJUDICATION');assert.equal(ready.semantic_status,'REVIEW');
 assert.equal(ready.criteria,rubric);assert.deepEqual(ready.pending,[]);
 const dispatch=(e,r)=>simBatches({...i,entries:[e]},{authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0,records:[r]},bank);
 assert.equal(dispatch(entry,ready).batches[0].stage,'SUBMIT_NATIVE_ADJUDICATION');
 const exact={...entry,reasons:['STIMULUS_COLLISION']};
 assert.equal(route(exact).decision,'ADJUDICATE_IDENTITY_SIGNAL');
 assert.equal(dispatch(exact,route(exact)).batches[0].stage,'RESOLVE_BLOCKERS');
 const missingG={...original,criteria:{...rubric,G:{status:'PARTIAL',score:null,evidence:[]}}};
 assert.equal(route(entry,missingG).decision,'ADJUDICATE_IDENTITY_SIGNAL');
 const failedB={...original,criteria:{...rubric,B:{...rubric.B,oracle_status:'FAILED'}}};
 assert.deepEqual(route(entry,failedB).pending,['B']);assert.equal(dispatch(entry,route(entry,failedB)).batches[0].stage,'COMPLETE_CRITERIA');
 const repair={...original,criteria:{...rubric,E:{...rubric.E,score:2,status:'ASSESSED_INSUFFICIENT'}}};
 assert.equal(route(entry,repair).decision,'REPAIR');
 const stale={...entry,technical_check:'REVALIDATE_CHECK'},s=route(stale);
 assert.equal(s.decision,'REVALIDATE_B_SUBCHECK');assert.deepEqual(s.stale_criteria,['B']);assert.deepEqual(dispatch(stale,s).batches[0].criteria,['B']);
 assert.throws(()=>route({...entry,content_hash:'0'.repeat(64)}),/routing identity/);
 assert.equal(original.decision,'ADJUDICATE_IDENTITY_SIGNAL');
});
test('STEM-01/05 current native consumer preserves actual bank evidence and routes every ID once',()=>{
 const receipts=JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts;
 const dep=checkDependencies(),i=buildIndex(BANK,auditIdentities(BANK),receipts,dep);
 const old=projectDossiers(i,BANK,receipts,dep),now=projectCurrentDossiers(i,BANK,receipts,dep);
 assert.equal(now.new_pass,0);assert.equal(now.activation_authorized,false);assert.equal(now.inventory,old.inventory);
 assert.deepEqual(now.records.map(r=>[r.id,r.content_hash,r.criteria,r.semantic_status]),old.records.map(r=>[r.id,r.content_hash,r.criteria,r.semantic_status]));
 const p=simBatches(i,now,BANK);assert.equal(p.unique_ids,BANK.length);assert.equal(p.new_pass,0);
 assert.equal(new Set(p.batches.flatMap(b=>b.items.map(x=>x.id))).size,BANK.length);
 assert.ok(now.records.filter(r=>r.decision==='SUBMIT_NATIVE_ADJUDICATION').every(r=>r.pending.length===0&&r.criteria.B.oracle_status==='VERIFIED'));
 console.log('STEM_CURRENT_NATIVE_ROUTING '+JSON.stringify({inventory:now.inventory,routing_changes:now.routing_changes,admission_candidates:p.adm_operational.admission_candidates,new_pass:0}));
});


test('STEM-05/06: current batching cannot downgrade to legacy routing or replay a stale identity decision',()=>{
 const bank=[q],i=index(bank),entry={...i.entries[0],reasons:['COSMETIC_REFRAME'],technical_check:'NOT_APPLICABLE_TO_PILOT'};
 const rubric=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'individual fixture',evidence:[{source:'fixture'}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
 const original={id:q.id,content_hash:entry.content_hash,criteria:rubric,semantic_status:'REVIEW',decision:'ADJUDICATE_IDENTITY_SIGNAL',pending:[],insufficient:[]};
 const ready=routeCurrentDossier(entry,original);
 const dispatch=(e,r,revision='7.11')=>simBatches({...i,entries:[e]},{authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0,criteria_revision:revision,records:[r]},bank);
 assert.equal(dispatch(entry,ready).batches[0].stage,'SUBMIT_NATIVE_ADJUDICATION');
 assert.equal(dispatch(entry,{...ready,decision:'ADJUDICATE_IDENTITY_SIGNAL'}).batches[0].stage,'SUBMIT_NATIVE_ADJUDICATION');
 const missing={...ready};delete missing.stale_criteria;
 assert.throws(()=>dispatch(entry,missing),/incomplete current routing/);
 assert.throws(()=>dispatch(entry,original),/incomplete current routing/);
 assert.deepEqual(dispatch({...entry,technical_check:'REVALIDATE_CHECK'},ready).batches[0].criteria,['B']);
 const staleEntry={...entry,technical_check:'REVALIDATE_CHECK'};
 assert.deepEqual(dispatch(staleEntry,routeCurrentDossier(staleEntry,original)).batches[0].criteria,['B']);
 const exact={...entry,reasons:['STIMULUS_COLLISION']};
 assert.equal(dispatch(exact,ready).batches[0].stage,'RESOLVE_BLOCKERS');
 const missingG={...ready,criteria:{...rubric,G:{status:'PARTIAL',score:null,evidence:[]}}};
 assert.equal(dispatch(entry,missingG).batches[0].stage,'RESOLVE_BLOCKERS');
 assert.equal(dispatch(entry,ready).new_pass,0);
});
