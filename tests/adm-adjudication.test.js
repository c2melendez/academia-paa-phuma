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
test('Sim real bank dossiers reconcile every current ID without promoting any criterion',()=>{
 const receipts=JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts;
 const deps=checkDependencies(),i=buildIndex(BANK,auditIdentities(BANK),receipts,deps),result=projectDossiers(i,BANK,receipts,deps);
 assert.equal(result.inventory,BANK.length);assert.equal(result.partial_B,i.counts.reuse_checks);assert.equal(result.new_pass,0);
 assert.ok(result.records.every(r=>r.pending.length===8&&r.semantic_status==='REVIEW'));
 console.log('SIM_AH_DOSSIERS '+JSON.stringify({inventory:result.inventory,partial_B:result.partial_B,identity_signals:result.identity_signals,new_pass:0}));
});
