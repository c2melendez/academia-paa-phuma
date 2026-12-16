import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {percentagesR207Candidates as cohort} from '../data/percentagesR207Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {measureFiveSessions,assembleFreshStudy} from '../src/certification/freshExam.js';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-r207-parte-G-observed.json',import.meta.url)));
const rows=cohort.filter(q=>q.familyId==='r207-parte');
const template=/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/;

function verifyRecord(q,r){
 assert.equal(r.id,q.id);
 assert.equal(r.content_hash,digest(q));
 assert.equal(r.prompt,q.prompt);
 assert.equal(r.level,q.level);
 assert.equal(r.family,q.familyId);
 assert.equal(r.variation_class,q.variationClass);
 assert.deepEqual(r.options,q.options);
 assert.equal(r.answer_index,q.correct);
 const m=template.exec(q.prompt);assert.ok(m);
 const [base,rate]=m.slice(1).map(Number);
 assert.equal(r.base,base);assert.equal(r.rate,rate);
 assert.equal(r.key,Number(q.options[q.correct]));
 assert.equal(BigInt(base)*BigInt(rate),BigInt(r.key)*100n);
 assert.equal(checkPercentage(q).key,r.key);
 assert.equal(r.G.criterion,'G');assert.equal(r.G.score,3);
 assert.equal(r.G.prohibited_duplicate,false);
 assert.equal(r.semantic_status,'REVIEW');
}

test('R207 r207-parte: revisión G por identidad con pantalla local de duplicado y distribución',async()=>{
 assert.equal(evidence.authority,'OBSERVED_INDIVIDUAL_R207_PARTE_G_NO_PASS');
 assert.equal(evidence.new_pass,0);
 assert.equal(evidence.semantic_status,'REVIEW');
 assert.equal(evidence.records.length,10);
 assert.equal(rows.length,10);
 assert.deepEqual(evidence.records.map(r=>r.id),rows.map(q=>q.id));
 for(const [i,q] of rows.entries())verifyRecord(q,evidence.records[i]);
 assert.equal(rows.filter(q=>q.variationClass==='ORIGINAL_DESIGN_CANDIDATE').length,1);
 assert.equal(rows.filter(q=>q.variationClass==='CONSOLIDACION_PARAMETRICA').length,9);
 assert.equal(new Set(rows.map(stimulusKey)).size,10);

 const pool=cohort.filter(q=>q.level==='basico');assert.equal(pool.length,50);
 const scope={area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level:'basico'};
 let seed=213;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const result=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,rng));
 assert.equal(result.complete,true);assert.equal(result.distinct,50);
 const ids=new Set(rows.map(q=>q.id));
 assert.deepEqual(result.forms.map(f=>f.filter(id=>ids.has(id)).length),[2,2,2,2,2]);
 assert.equal(new Set(result.forms.flat().filter(id=>ids.has(id))).size,10);
 assert.deepEqual(evidence.distribution,{level:'basico',family:'r207-parte',items:10,families_in_level:5,items_per_family:10,sessions:5,items_per_session:10,family_items_per_session:2,all_items_once:true});

 const target=new Set(rows.map(stimulusKey));let files=0,scanned=0;const self=[],external=[];
 const dataDir=fileURLToPath(new URL('../data/',import.meta.url));
 for(const file of readdirSync(dataDir).filter(f=>f.endsWith('.js'))){
  const mod=await import(pathToFileURL(resolve(dataDir,file)).href);files++;
  for(const value of Object.values(mod))if(Array.isArray(value))for(const item of value){
   if(!item||typeof item!=='object'||typeof item.prompt!=='string')continue;scanned++;
   if(target.has(stimulusKey(item)))(file==='percentagesR207Candidates.js'?self:external).push(item.id);
  }
 }
 assert.equal(files,36);assert.equal(scanned,2962);
 assert.equal(external.length,0);assert.equal(self.length,10);
 assert.equal(evidence.duplicate_screen.files,36);
 assert.equal(evidence.duplicate_screen.rows,2962);
 assert.deepEqual(evidence.duplicate_screen.self_matches,self);
 assert.deepEqual(evidence.duplicate_screen.external_matches,[]);

 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],content_hash:'0'.repeat(64)}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],key:evidence.records[0].key+1}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],G:{...evidence.records[0].G,score:2}}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],G:{...evidence.records[0].G,prohibited_duplicate:true}}));
});
