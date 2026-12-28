// Run in PAA with the Play checkout used for the published R244 ledger.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {digest} from '../qa/certification/incremental-index.mjs';
import {BANK} from '../dist/data/questionBank.js';
import {EXCLUSIVE_BANK} from '../dist/data/contractualPublished.js';
import {CELL_STUDY_PUBLISHED} from '../dist/data/cellStudyPublished.js';
import {OPERATIONS_STUDY_PUBLISHED} from '../dist/data/operationsStudyPublished.js';
import {PROPORTIONS_STUDY} from '../dist/data/approvedProportions.js';
import {FRACTIONS_STUDY} from '../dist/data/fractionsStudyPublished.js';
import {PERCENTAGES_STUDY} from '../dist/data/percentagesStudyPublished.js';
import {canonicalPrompt} from '../src/certification/identity.js';
import {projectMainIdeas} from '../qa/certification/main-idea-repairs.mjs';
import {exclusiveIdeas} from '../qa/certification/main-idea-exclusive.mjs';
const root=process.argv[2],read=p=>readFileSync(join(root,p)),sha=x=>createHash('sha256').update(x).digest('hex');
const head=cwd=>execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim();
const play=head(root),paa=head('.');
const run=args=>execFileSync(process.execPath,['--import','./scripts/ts-resolve.mjs',...args],{cwd:root,maxBuffer:32e6,encoding:'utf8'});
const prefix='qa/certification/rdg/',stem='ESPANOL-01-Idea-principal';
const c=JSON.parse(read(prefix+'contracts/'+stem+'-R2.json'));
assert.equal(c.status,'RDG_READY');
const dependencies={};
for(const [path,pin]of Object.entries(c.dependency_hashes)){
 const h=dependencies[path]=sha(read(path));
 if(h!==pin){
  assert.equal(path,'src/routes/index.tsx');
  assert.equal(h,'794e3f3a4770ff59ccace2fc9ef241d51584545683dda25399ebf49ba0ded705');
  dependencies['src/lib/rdg/review-support.ts']=sha(read('src/lib/rdg/review-support.ts'));
  assert.equal(dependencies['src/lib/rdg/review-support.ts'],'bd7a194e5a155ca331e89050338ccebab71919f6d544603ee966b9b2360f3007');
 }
}
assert.equal(sha(read(c.plan_path)),c.plan_sha256);
const validation=run([prefix+'validate.mjs',c.plan_path,'--uni']);
assert.match(validation,/PASS_STRUCTURAL/);
const {items,route}=JSON.parse(run(['--input-type=module','-e',`
import {readingPool} from './src/lib/reading.ts';
import {MAIN_IDEA_REVIEW as route} from './src/lib/rdg/main-idea-review.ts';
const items=['principiante','intermedio','avanzado'].flatMap(l=>['clasificar','quiz','construir'].flatMap(m=>readingPool(l,'Idea principal',m).map(q=>({q,m}))));
console.log(JSON.stringify({items,route}))`]));
const rows=['R243','R243-19','R243-composed','R244'].flatMap(s=>{
 const a=JSON.parse(read(prefix+'evidence/'+stem+'-'+s+'-pass.json'));return a.records??a.decisions;
});
assert.equal(rows.length,450);assert.equal(items.length,450);
const links=objective=>{const n=objective.slice(-1),lesson='IP-A'+n,transfer='IP-T'+n;
 for(const [list,id]of [[route.lessons,lesson],[route.transfer,transfer]])assert.ok(list.find(x=>x.id===id)?.objectiveIds.includes(objective));
 return {objective,lesson,transfer}};
const games=items.map(({q,m})=>{
 const r=rows.find(x=>x.id===q.id);assert.equal(r.content_hash,sha(JSON.stringify(q)),q.id);
 assert.equal(r.decision??r.semantic_status,'PASS_SEMANTIC');
 assert.ok(r.objective_ids.length);return [q.id,r.content_hash,q.level,m,r.objective_ids.map(links)];
});
assert.equal(new Set(games.map(x=>x[0])).size,450);
const incoming=[...projectMainIdeas(undefined,{balanced:true}).map(x=>({...x.candidate,objective:x.objective})),...exclusiveIdeas()];
const peers=[...BANK,...CELL_STUDY_PUBLISHED,...OPERATIONS_STUDY_PUBLISHED,...PROPORTIONS_STUDY,...FRACTIONS_STUDY,...PERCENTAGES_STUDY,...EXCLUSIVE_BANK,...items.map(i=>i.q),...route.lessons,...route.transfer];
const fields=q=>[q.passage,q.prompt,q.question,...(q.claims??[]).map(c=>c.text),...(q.options??[]).map(x=>x.text??x)].filter(s=>typeof s==='string'&&s.length>24).map(canonicalPrompt);
const grams=s=>{let w=s.match(/[\p{L}\p{N}]+/gu)??[];return new Set(w.slice(1).map((v,i)=>w[i]+' '+v))};
const idx=[...peers,...incoming].map(q=>({q,terms:fields(q).map(s=>({s,t:grams(s)}))}));
const observed=incoming.map(q=>{
 const signals=[];
 for(const {q:p,terms}of idx){
  if(q===p)continue;
  if(p.id===q.id){assert.ok(BANK.includes(p)&&!q.bankRole);continue}
  for(const s of fields(q)){
   if(s===canonicalPrompt(q.prompt)&&q.passage)continue;
   const g=grams(s);
   for(const {s:v,t}of terms){
    if(s===v){signals.push(p.id);continue}
    if(g.size<5||t.size<5)continue;
    const shared=[...g].filter(x=>t.has(x)).length;
    if(shared/(g.size+t.size-shared)>=.45)signals.push(p.id);
   }
  }
 }
 return {id:q.id,level:q.level,...links(q.objective),signals:[...new Set(signals)]};
});
const legacy=BANK.filter(q=>q.subtopic==='Idea principal').map(q=>({id:q.id,level:q.level,hash:digest(q),longest:q.options.every((v,i)=>i===q.correct||v.length<q.options[q.correct].length)}));
const result={play,paa,dependencies,games:digest(games),route:digest(route),count:games.length,peers:peers.length,bank_hash:digest(peers),legacy,observed};
console.log(observed.filter(x=>x.signals.length),result.count,result.peers);
writeFileSync('reports/ip-pair.json',JSON.stringify(result,null,2)+'\n');
