import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates} from '../data/geneticsIndependentCandidates.js';
import {screenPrompts} from '../qa/certification/bilateral-prompt-screen.mjs';
import {readHReceipt,assessH} from '../qa/certification/browser-h-receipts.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const frozen=JSON.parse(readFileSync(new URL('../qa/certification/evidence/MAT-ARIT-01-R89-R63-stimuli.json',import.meta.url)));
test('R89: all 62 R63 candidate prompts screened against independent active and candidate Sim inventory',()=>{
 const candidates=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates];
 const rows=screenPrompts(frozen.records,[...BANK,...candidates]);
 assert.equal(rows.length,62);assert.equal(new Set(rows.map(x=>x.id)).size,62);
 for(const r of rows)console.log('R89_G_ID '+JSON.stringify(r));
 console.log('R89_G_SUMMARY '+JSON.stringify({play:frozen.checkout,sim:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),active:BANK.length,candidates:candidates.length,screened:rows.length,exact:rows.filter(x=>x.exact.length).length,structural:rows.filter(x=>x.structural.length).length,new_pass:0}));
});
test('screen supports equality and unknown symbols, blocks duplicate IDs and oversized batches',()=>{
 const q={id:'p',hash:'0'.repeat(64),prompt:'Completa 37×(□+12)−3×(□−2) = 620.'};
 assert.equal(screenPrompts([q],[{id:'x',prompt:'Resuelve 37×(□+12)−3×(□−2)=620'}])[0].exact.length,1);
 assert.throws(()=>screenPrompts([q,q],[]),/cohort/);
 assert.throws(()=>screenPrompts(Array.from({length:451},(_,i)=>({...q,id:String(i)})),[]),/cohort/);
});
test('R89: 18 native H decisions bound to current bank hash and actual browser code; mutation invalidates',()=>{
 const r=readHReceipt();assert.equal(r.current,true);
 for(const [id,row] of r.rows){
  const q=BANK.find(q=>q.id===id),e={content_hash:digest(q)};
  assert.equal(assessH(q,e,r).status,'ASSESSED_SUFFICIENT');
  const mutation={...q,prompt:q.prompt+' Otro dato'};
  assert.equal(assessH(mutation,{content_hash:digest(mutation)},r).status,'STALE_SUBCHECK');
 }
 const stale=readHReceipt(r.data,()=>Buffer.from('changed'));
 assert.equal(stale.current,false);
 const q=BANK.find(q=>q.id===r.rows.keys().next().value);
 assert.equal(assessH(q,{content_hash:digest(q)},stale).status,'STALE_SUBCHECK');
 assert.throws(()=>readHReceipt({...r.data,records:[...r.data.records,r.data.records[0]]}),/invalid H row/);
});
