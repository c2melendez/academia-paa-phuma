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
 assert.throws(()=>buildBatches([{id:'repair',hash:'0'.repeat(64),scope:'s',stage:'REPAIR',criteria:[]}]),/missing repair criterion/);
 assert.throws(()=>buildBatches([{id:'blocker',hash:'0'.repeat(64),scope:'s',stage:'RESOLVE_BLOCKERS',criteria:['H']}]),/invalid blocker criterion/);
 const prioritized=buildBatches([{id:'priority',hash:'0'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',criteria:['A','F','H','G','E']}]);
 assert.deepEqual(prioritized.batches[0].criteria,['G','H','E','F','A']);
 assert.deepEqual(prioritized.priority_criteria,['G','H','E','F']);
 assert.equal(buildBatches([{id:'trimmed',hash:'3'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',family:'  algebra  ',criteria:['H']}]).batches[0].family,'algebra');
 const unicodeFamily=buildBatches([{id:'composed',hash:'4'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',family:'café',criteria:['H']},{id:'decomposed',hash:'5'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',family:'cafe\u0301',criteria:['H']}]);
 assert.equal(unicodeFamily.batches.length,1);assert.equal(unicodeFamily.batches[0].items.length,2);assert.equal(unicodeFamily.batches[0].family,'café');
 assert.throws(()=>buildBatches([{id:'control-family',hash:'6'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',family:'algebra\u0000',criteria:['H']}]),/invalid task family/);
 assert.deepEqual(buildBatches([{id:'criteria',hash:'1'.repeat(64),scope:'s',stage:'COMPLETE_CRITERIA',criteria:['H']},{id:'blocker',hash:'2'.repeat(64),scope:'s',stage:'RESOLVE_BLOCKERS',criteria:['G']}]).batches.map(batch=>batch.stage),['RESOLVE_BLOCKERS','COMPLETE_CRITERIA']);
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

import {migrateCriteria711} from '../qa/certification/adjudication.mjs';
test('ADM v7.11 native migration reopens only F/G and never promotes a dossier',()=>{
 const migrated=migrateCriteria711(projectDossiers(index([q]),[q],[receipt],deps));
 const record=migrated.records[0];
 assert.equal(migrated.authority,'DOSSIER_MIGRATION_7_11_NO_PASS_NO_REUSE');
 assert.equal(migrated.new_pass,0);assert.equal(migrated.activation_authorized,false);
 assert.equal(record.criteria_revision,'7.11');
 assert.equal(record.criteria.F.status,'REVIEW_7_11');assert.equal(record.criteria.G.status,'REVIEW_7_11');
 assert.equal(record.criteria.A.status,'MISSING');assert.equal(record.criteria.B.status,'PARTIAL');
 assert.ok(record.pending.includes('F')&&record.pending.includes('G'));
 record.criteria.A.evidence.push('mutated');
 assert.equal(projectDossiers(index([q]),[q],[receipt],deps).records[0].criteria.A.evidence.includes('mutated'),false);
 assert.throws(()=>migrateCriteria711({...projectDossiers(index([q]),[q],[receipt],deps),authority:'PASS'}),/native dossier/);
 const base=projectDossiers(index([q]),[q],[receipt],deps);
 assert.throws(()=>migrateCriteria711({...base,records:[...base.records,base.records[0]]}),/invalid native dossier/);
 assert.throws(()=>migrateCriteria711({...base,inventory:2}),/invalid native dossier/);
 assert.throws(()=>migrateCriteria711({...base,records:[{...base.records[0],pending:[...base.records[0].pending,"PASS_SEMANTIC"]}]}),/invalid migration pending criterion/);
 assert.throws(()=>migrateCriteria711({...base,records:[{...base.records[0],pending:[...base.records[0].pending,"Z"]}]}),/invalid migration pending criterion/);
});
