import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates} from '../data/geneticsIndependentCandidates.js';
const fixture=JSON.parse(readFileSync(new URL('../qa/certification/r71-play-transfer-fingerprints.json',import.meta.url),'utf8'));
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('es').replace(/[“”«»]/g,'"').replace(/\s+/g,' ').trim();
const hash=s=>createHash('sha256').update(norm(s)).digest('hex');
function grams(s){const tokens=norm(s).match(/[\p{L}\p{N}]+/gu)||[],out=new Set();for(let i=0;i<tokens.length-1;i++){let h=2166136261;for(const c of tokens.slice(i,i+2).join(' '))h=Math.imul(h^c.codePointAt(0),16777619)>>>0;out.add(h.toString(16).padStart(8,'0'));}return out;}
function fields(q){return [q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim());}
function screen(records,bank){
 return records.map(r=>{const target=new Set(r.bigrams);const exact=[],ranked=[];
 for(const q of bank){let overlap=0;for(const s of fields(q)){if(hash(s)===r.sha256)exact.push(q.id);const g=grams(s);const shared=[...target].filter(x=>g.has(x)).length;overlap=Math.max(overlap,shared/Math.max(1,target.size+g.size-shared));}
 ranked.push({id:q.id,scope:q.area+'/'+q.subtopic,state:q.candidateOnly?'CANDIDATE':'ACTIVE',jaccard:Math.round(overlap*10000)/10000});}
 ranked.sort((a,b)=>b.jaccard-a.jaccard||a.id.localeCompare(b.id));return {id:r.id,exact:[...new Set(exact)],nearest:ranked.slice(0,5)};
 });
}
test('R71 compares seven Play transfers against all active and isolated Sim candidates',()=>{
 assert.equal(fixture.authority,'SCREEN_ONLY_NO_PASS');assert.match(fixture.play_checkout,/^[a-f0-9]{40}$/);assert.equal(fixture.records.length,7);
 assert.deepEqual(fixture.records.map(r=>r.id),['IP-T1','IP-T2','IP-T3','CE-T1','CE-T2','CE-T3','CE-T4']);
 const candidates=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates],bank=[...BANK,...candidates];
 assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);assert.ok(candidates.every(q=>q.candidateOnly));assert.ok(BANK.every(q=>!q.candidateOnly));
 const records=screen(fixture.records,bank);
 console.log('R71_BILATERAL_TRANSFER '+JSON.stringify({play_checkout:fixture.play_checkout,active:BANK.length,candidates:candidates.length,records,authority:'LEXICAL_SCREEN_ONLY',semantic_pass:0,semantic_adjudication:'REVIEW'}));
 assert.ok(records.every(r=>r.exact.length===0),'exact overlap needs repair');
});
test('R71 detects exact and partial matches without using answer or keys',()=>{
 const sample='Una célula conserva su estructura bajo determinadas condiciones';
 const r={id:'mutant',sha256:hash(sample),bigrams:[...grams(sample)]};
 const result=screen([r],[{id:'same',prompt:sample},{id:'near',prompt:sample+' adicionales'},{id:'other',prompt:'Otra situación sin vínculo'}])[0];
 assert.deepEqual(result.exact,['same']);assert.equal(result.nearest[0].jaccard,1);assert.ok(result.nearest[1].jaccard>0.5);assert.equal(result.nearest[2].jaccard,0);
});
