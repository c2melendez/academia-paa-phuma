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
const frozen=JSON.parse(readFileSync(new URL('../qa/certification/evidence/MAT-ARIT-01-R104-R101-stimuli.json',import.meta.url)));
test('R104: independently compare eight observed R101 replacements against current active and candidate Sim',()=>{
 assert.equal(frozen.authority,'OBSERVED_CI_STIMULI_ONLY_NO_PASS');
 assert.equal(frozen.source_run,46722770701);
 assert.equal(frozen.source_job,142912387131);
 assert.equal(frozen.records.length,8);
 assert.equal(new Set(frozen.records.map(q=>q.id)).size,8);
 assert.ok(frozen.records.every(q=>!Object.hasOwn(q,'expected')&&!Object.hasOwn(q,'key')));
 const pool=[...BANK,...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates];
 const screens=screenPrompts(frozen.records,pool);
 for(const r of screens){const q=frozen.records.find(x=>x.id===r.id);assert.equal(r.hash,q.hash);console.log('R104_G_ID '+JSON.stringify({...r,prompt:q.prompt}));}
 console.log('R104_G_SUMMARY '+JSON.stringify({sim:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),active:BANK.length,candidates:pool.length-BANK.length,ids:screens.length,exact:screens.filter(x=>x.exact.length).length,structural:screens.filter(x=>x.structural.length).length,new_pass:0}));
});
