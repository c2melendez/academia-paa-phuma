import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {BANK} from '../data/questionBank.js';import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';import {projectR116} from '../data/disciplinaryR116Successors.js';import {screenPrompts} from '../qa/certification/bilateral-prompt-screen.mjs';
const f=JSON.parse(readFileSync(new URL('../qa/certification/evidence/MAT-ARIT-01-R122-R119-stimuli.json',import.meta.url)));
test('R122 compares all three R119 observed stimuli against active and projected independent Sim banks',()=>{
 assert.equal(f.records.length,3);assert.equal(f.authority,'OBSERVED_CI_STIMULI_ONLY_NO_PASS');
 for(const q of f.records)assert.deepEqual(Object.keys(q).sort(),['hash','id','prompt']);
 for(const [scope,bank] of [['active',BANK],['projected-R116',projectR116(BANK)]]){
 const pool=[...bank,...candidateBank()];const rows=screenPrompts(f.records,pool);assert.equal(rows.length,3);
 for(const r of rows)console.log('ADM_R122_G_ID '+JSON.stringify({scope,...r}));
 console.log('ADM_R122_SUMMARY '+JSON.stringify({scope,ids:rows.length,inventory:pool.length,exact:rows.filter(r=>r.exact.length).length,structural:rows.filter(r=>r.structural.length).length,new_pass:0}));
 }
});
