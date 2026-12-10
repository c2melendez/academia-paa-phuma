import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {auditIdentities} from '../src/certification/identity.js';
import {buildIndex} from '../qa/certification/incremental-index.mjs';
import {checkDependencies} from '../qa/certification/check-provenance.mjs';
import {projectDossiers} from '../qa/certification/adjudication.mjs';
import {simBatches} from '../qa/certification/production-batches.mjs';
test('R115 explicit insufficient criteria route to real repair queue, never promotion',()=>{
 const receipts=JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts,dep=checkDependencies();
 const i=buildIndex(BANK,auditIdentities(BANK),receipts,dep),d=projectDossiers(i,BANK,receipts,dep),p=simBatches(i,d,BANK);
 const deficient=d.records.filter(r=>r.insufficient.length);assert.equal(deficient.reduce((n,r)=>n+r.insufficient.length,0),24);
 const repairs=p.batches.filter(b=>b.stage==='REPAIR');for(const r of deficient){assert.ok(r.pending.length>0);assert.equal(r.semantic_status,'REVIEW');if(r.decision==='REPAIR')assert.ok(repairs.some(b=>b.items.some(x=>x.id===r.id)&&JSON.stringify(b.criteria)===JSON.stringify(r.insufficient)));}
 assert.ok(repairs.length>0);assert.equal(d.new_pass,0);assert.equal(p.new_pass,0);console.log('ADM_R115_REPAIR '+JSON.stringify({insufficient_criteria:24,deficient_ids:deficient.length,repair_ids:repairs.flatMap(b=>b.items).length,new_pass:0}));
});
