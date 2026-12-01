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
const frozen=JSON.parse(readFileSync(new URL('../qa/certification/evidence/MAT-ARIT-01-R96-current-stimuli.json',import.meta.url)));
test('R96: current 77 exact successor hashes, complete visible prompt and independent transfer against active/candidate Sim',()=>{
 assert.equal(frozen.records.length,77);assert.equal(new Set(frozen.records.map(x=>x.id)).size,77);
 const pool=[...BANK,...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates];
 const fields=frozen.records.flatMap(q=>[{id:q.id+'#prompt',hash:q.hash,prompt:q.prompt},...(q.transfer?[{id:q.id+'#transfer',hash:q.hash,prompt:q.transfer}]:[])]);
 assert.equal(fields.length,92);
 const screens=new Map(screenPrompts(fields,pool).map(r=>[r.id,r]));
 const rows=frozen.records.map(q=>{
  const prompt=screens.get(q.id+'#prompt'),transfer=screens.get(q.id+'#transfer')??null;
  assert.equal(prompt.hash,q.hash);if(transfer)assert.equal(transfer.hash,q.hash);
  const exact=[...prompt.exact,...(transfer?.exact??[])],structural=[...prompt.structural,...(transfer?.structural??[])];
  const r={id:q.id,hash:q.hash,prompt:q.prompt,transfer:q.transfer,exact,structural,nearest:prompt.near,transfer_nearest:transfer?.near??[],semantic_status:'REVIEW'};
  console.log('R96_G_ID '+JSON.stringify(r));return r;
 });
 console.log('R96_G_SUMMARY '+JSON.stringify({sim:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),active:BANK.length,candidates:pool.length-BANK.length,ids:rows.length,fields:fields.length,exact:rows.filter(x=>x.exact.length).length,structural:rows.filter(x=>x.structural.length).length,new_pass:0}));
});
