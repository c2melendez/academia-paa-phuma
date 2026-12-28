// Consume the existing export (scripts/ip-pair-evidence.mjs) and check the
// successor scope against the real distribution without exporting any Play keys.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {canonicalPrompt,stimulusKey} from '../src/certification/identity.js';
import {snapshot} from '../qa/certification/main-idea-adjudication.mjs';
import {studyIdeas} from '../qa/certification/main-idea-study.mjs';
import {exclusiveIdeas} from '../qa/certification/main-idea-exclusive.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {BANK} from '../dist/data/questionBank.js';
import {EXCLUSIVE_BANK} from '../dist/data/contractualPublished.js';
import {CELL_STUDY_PUBLISHED} from '../dist/data/cellStudyPublished.js';
import {OPERATIONS_STUDY_PUBLISHED} from '../dist/data/operationsStudyPublished.js';
import {PROPORTIONS_STUDY} from '../dist/data/approvedProportions.js';
import {FRACTIONS_STUDY} from '../dist/data/fractionsStudyPublished.js';
import {PERCENTAGES_STUDY} from '../dist/data/percentagesStudyPublished.js';
const cwd=process.argv[2],{pair}=snapshot();
assert.equal(execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim(),pair.play);
const {games,route}=JSON.parse(execFileSync(process.execPath,['--import','./scripts/ts-resolve.mjs','--input-type=module','-e',`
import {readingPool} from './src/lib/reading.ts';
import {MAIN_IDEA_REVIEW as route} from './src/lib/rdg/main-idea-review.ts';
const games=['principiante','intermedio','avanzado'].flatMap(level=>['clasificar','quiz','construir'].flatMap(mode=>readingPool(level,'Idea principal',mode)));
console.log(JSON.stringify({games,route}))`],{cwd,encoding:'utf8',maxBuffer:32e6}));
const rows=['R243','R243-19','R243-composed','R244'].flatMap(v=>{
 const x=JSON.parse(readFileSync(cwd+'/qa/certification/rdg/evidence/ESPANOL-01-Idea-principal-'+v+'-pass.json'));
 return x.records??x.decisions});
const reverse={},sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const q of games){
 const r=rows.find(x=>x.id===q.id);
 assert.equal(r.content_hash,sha(q));assert.equal(r.decision??r.semantic_status,'PASS_SEMANTIC');
 for(const o of r.objective_ids)(reverse[o]??=[]).push(q.id);
}
const peers=[...BANK,...CELL_STUDY_PUBLISHED,...OPERATIONS_STUDY_PUBLISHED,...PROPORTIONS_STUDY,...FRACTIONS_STUDY,...PERCENTAGES_STUDY,...EXCLUSIVE_BANK,...games,...route.lessons,...route.transfer];
assert.equal(digest(peers),pair.bank_hash);
const candidates=[...studyIdeas(),...exclusiveIdeas()];
const terms=t=>new Set(canonicalPrompt(t).match(/[\p{L}]{5,}/gu)??[]);
const idx=[...peers,...candidates].map(q=>{
 const text=canonicalPrompt(q.passage||q.prompt).split('¿')[0].trim();
 return {q,text,words:terms(text),key:stimulusKey(q)};
});
const records=candidates.map(q=>{
 const self=idx.find(r=>r.q===q),signals=[];
 for(const r of idx){
  if(r.q===q)continue;
  if(r.q.id===q.id){assert.ok(BANK.includes(r.q)&&q.bankRole==='estudio');continue}
  const common=[...self.words].filter(w=>r.words.has(w)).length;
  const denom=Math.min(self.words.size,r.words.size);
  if(self.key===r.key||self.text===r.text||(denom>=6&&common/denom>=.60))signals.push(r.q.id);
 }
 return {id:q.id,hash:digest(q),signals};
});
console.log(records.filter(x=>x.signals.length));
const h=JSON.parse(readFileSync('reports/ip-study-full.json'));
const {main,style,ideaStudy}=h.marker;
const result={play:pair.play,index:pair.bank_hash,reverse,records,environment:{browser:h.browser,pw:h.pw,main,style,ideaStudy},cases:studyIdeas().map(q=>{
 const rows=h.records.filter(r=>r[0]===q.id);assert.ok(rows.every(r=>r[1]===digest(q)));
 return [q.id,...rows.map(r=>r.slice(2))]})};
writeFileSync('reports/ip-177.json',JSON.stringify(result,null,1)+'\n');
