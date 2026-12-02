import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mathM3LivePool} from '../src/lib/math-m3.ts';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {OPERATIONS_ROUTE} from '../src/lib/rdg/operations.ts';
import {selectOperationsRotation,visibleDecisionFamily} from '../src/lib/operations-rotation.ts';
import {emptyRotation,recordRotation} from '../src/lib/rotation.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
import {evaluateVisibleB} from '../qa/certification/rdg/operations-b-executor.mjs';
const classificationRun=process.env.ADM_CLASSIFICATION_G==='1';
const sha=s=>createHash('sha256').update(s).digest('hex');
const math=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3LivePool('Aritmética','Operaciones',l,m)));
assert.equal(math.length,450);assert.equal(new Set(math.map(q=>q.id)).size,450);
const front=JSON.parse(readFileSync(classificationRun?'qa/certification/rdg/continuity-v163.json':'qa/certification/rdg/continuity-v144.json')).fronts[0],selection=front.selection_paths.flatMap(p=>JSON.parse(readFileSync(p)).items),selected=new Map(selection.map(r=>[r.id,r.content_sha256])),passed=new Set(front.ledger_paths.flatMap(p=>JSON.parse(readFileSync(p)).records.filter(r=>r.semantic_status==='PASS_SEMANTIC').map(r=>r.id)));
assert.equal(selected.size,450);assert.equal(passed.size,classificationRun?417:304);assert.ok(math.every(q=>selected.get(q.id)===sha(JSON.stringify(q))));
const independent=q=>q.mode==='clasificar'?q.assertions.flatMap(a=>{const m=/^(?:En otro cálculo, la expresión |La expresión )(.+) vale [-−]?\d+(?:\/\d+)?\.$/.exec(a.text);return m?[m[1]]:a.text.startsWith('En otro cálculo, la expresión ')?[a.text.replace(/ equivale para todo entero □ a .+\.$/,'').replace(/^En otro cálculo, la expresión /,'')]:[]}):[];
const stats=new Map(math.map(q=>[q.id,{appearances:0,max_family:0}]));
for(const level of MATH_LEVELS)for(const mode of MATH_MODES)for(let seed=1;seed<=12;seed++){
 let n=seed,history=emptyRotation();const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 const pool=math.filter(q=>q.level===level&&q.mode===mode);
 for(let s=0;s<8;s++){const chosen=selectOperationsRotation(pool,history,10,random),families=new Map(),visible=new Map();assert.equal(chosen.length,10);assert.equal(new Set(chosen.map(q=>q.id)).size,10);for(const q of chosen){families.set(q.operation,(families.get(q.operation)??0)+1);const v=visibleDecisionFamily(q);if(v)visible.set(v,(visible.get(v)??0)+1);history=recordRotation(history,q.id,s%2===0);}assert.ok(Math.max(...families.values())<=3&&Math.max(0,...visible.values())<=3);for(const q of chosen){const v=stats.get(q.id);v.appearances++;v.max_family=Math.max(v.max_family,families.get(q.operation));}}
}
const decisions=q=>{
 if(!classificationRun||q.mode!=='clasificar')return null;
 assert.equal(q.assertions.length,3);
 const fingerprints=q.assertions.map(a=>fingerprintVisible(a.text).task_sha256);
 assert.equal(new Set(fingerprints).size,3);
 const contextual=q.assertions.map(a=>fingerprintVisible(q.prompt+' | '+a.text));
 const signature=sha(JSON.stringify([fingerprintVisible(q.prompt).task_sha256,[...fingerprints].sort()]));
 const verified=evaluateVisibleB(q);
 return {signature,contextual,decision_count:3,oracle_checked:verified.status==='VERIFIED'&&verified.decisions.length===3};
};
const records=math.map(q=>({id:q.id,hash:selected.get(q.id),mode:q.mode,level:q.level,family:q.operation,pending:!passed.has(q.id),fields:[...new Set([q.prompt,...independent(q)])].map(fingerprintVisible),...stats.get(q.id),...(classificationRun?{classification:decisions(q)}:{})}));
const reserved=[...OPERATIONS_ROUTE.lessons,...OPERATIONS_ROUTE.transfer].map(q=>({id:q.id,fields:[fingerprintVisible(q.prompt)]}));
console.log(JSON.stringify({authority:'CURRENT_PLAY_FINGERPRINTS_ONLY',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),records,reserved,sessions:864,new_pass:0}));