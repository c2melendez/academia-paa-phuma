import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mathM3LivePool} from '../src/lib/math-m3.ts';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {repairOperationR173Candidate} from '../src/lib/math-operations-r173-candidate.ts';
import {evaluateVisibleB} from '../qa/certification/rdg/operations-b-executor.mjs';
import {OPERATIONS_ROUTE} from '../src/lib/rdg/operations.ts';
import {REVIEW_CANDIDATE_ROUTES} from '../src/lib/rdg/reading-cell-candidates.ts';
import {readingPool} from '../src/lib/reading.ts';
import {scienceM3Pool} from '../src/lib/science-m3.ts';
import {cellR147Classification} from '../src/lib/science-cell-r147-candidate.ts';
import {cellR177Quiz,cellR177Construction} from '../src/lib/science-cell-r177-feedback.ts';
import {assessCellR147} from '../src/lib/science-cell-r147-oracle.ts';
import {assessCellQuiz,assessCellConstruction} from '../src/lib/science-cell-r175-oracles.ts';
import {LEVELS} from '../src/lib/grammar.ts';
import {selectOperationsRotation,visibleDecisionFamily} from '../src/lib/operations-rotation.ts';
import {emptyRotation,recordRotation} from '../src/lib/rotation.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const visible=q=>[q.prompt,q.passage,q.question,q.passage&&q.question?q.passage+' '+q.question:null,...(q.claims??[]).map(a=>a.text),...(q.assertions??[]).map(a=>a.text)].filter(s=>typeof s==='string'&&s.trim());
const fields=q=>[...new Set(visible(q))].map(fingerprintVisible);
// Keep historical raw fingerprints and separately model only actual visible decisions.
const generic=s=>/^(?:El resultado (?:solicitado|correcto|de la situación o expresión) es|El valor correcto del paso «.+» es) [−-]?\d+(?:\/\d+)?\.$/.test(s);
const independent=s=>/^(?:En otro cálculo, la expresión |La expresión )(.+) vale [−-]?\d+(?:\/\d+)?\.$/.exec(s)?.[1];
function contextual(q){
 const main=[q.passage,q.question??q.prompt].filter(Boolean).join(' ');
 const f=[main,q.prompt,q.passage&&q.question?q.passage+' '+q.question:null].filter(s=>typeof s==='string'&&s.trim());
 const raw=visible(q).map(s=>({fingerprint:fingerprintVisible(s),disposition:generic(s)?'CONTEXT_BOUND_NUMERIC_RESULT':'OTHER'}));
 const assertions=q.mode==='clasificar'?[...(q.claims??[]),...(q.assertions??[])]:[];
 for(const a of assertions){const e=independent(a.text);if(e)f.push(e);else f.push(main+' | '+a.text);}
 // These are independent disciplinary observations, not answer labels.
 if(q.family?.startsWith('cell-r147-'))f.push(...assessCellR147(q).decisions.map(d=>d.visible));
 if(q.family?.startsWith('cell-r148-'))f.push(...assessCellQuiz(q).map(d=>d.visible));
 if(q.family?.startsWith('cell-r149-'))f.push(...assessCellConstruction(q).stimuli);
 return {raw,decision_fields:[...new Set(f)].map(fingerprintVisible)};
}
const project=(rows,scope,kind)=>rows.map(q=>({id:q.id,scope,kind,hash:sha(q),fields:fields(q),...contextual(q)}));
const math=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3LivePool('Aritmética','Operaciones',l,m)));
assert.equal(math.length,450);
const projected=math.map(repairOperationR173Candidate),changed=projected.filter((q,i)=>sha(q)!==sha(math[i]));
assert.equal(changed.length,11);
const pending=projected.filter(q=>changed.some(c=>c.id===q.id)||/^math-m2-aritmetica-operaciones-clasificar-avanzado-[45]$/.test(q.id));
assert.equal(pending.length,13);
const dist=new Map(projected.map(q=>[q.id,{appearances:0,max_family:0}]));
for(const l of MATH_LEVELS)for(const m of MATH_MODES)for(let seed=1;seed<=12;seed++){
 let n=seed,history=emptyRotation();const rng=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 const pool=projected.filter(q=>q.level===l&&q.mode===m);
 for(let i=0;i<8;i++){
  const chosen=selectOperationsRotation(pool,history,10,rng),families=new Map(),visible=new Map();
  assert.equal(chosen.length,10);assert.equal(new Set(chosen.map(q=>q.id)).size,10);
  for(const q of chosen){families.set(q.operation,(families.get(q.operation)??0)+1);const k=visibleDecisionFamily(q);if(k)visible.set(k,(visible.get(k)??0)+1);history=recordRotation(history,q.id,i%2===0);}
  assert.ok(Math.max(...families.values())<=3&&Math.max(0,...visible.values())<=3);
  for(const q of chosen){const d=dist.get(q.id);d.appearances++;d.max_family=Math.max(d.max_family,families.get(q.operation));}
 }
}
const modes=['clasificar','quiz','construir'];
const reading=LEVELS.flatMap(l=>modes.flatMap(m=>readingPool(l,'Idea principal',m)));
const cell=LEVELS.flatMap(l=>modes.flatMap(m=>scienceM3Pool('Biología','Célula',l,m)));
const cellCandidates=LEVELS.flatMap(l=>[...cellR147Classification(l),...cellR177Quiz(l),...cellR177Construction(l)]);
assert.equal(cellCandidates.length,450);assert.equal(new Set(cellCandidates.map(q=>q.id)).size,450);
assert.deepEqual(cellCandidates.map(q=>q.id).sort(),cell.map(q=>q.id).sort());
const rows=[...project(cellCandidates,'NATURALES-01','GAME_CANDIDATE'),...project(projected,'MAT-ARIT-01','GAME_PROJECTED'),...project([...OPERATIONS_ROUTE.lessons,...OPERATIONS_ROUTE.transfer],'MAT-ARIT-01','RESERVED'),...project(reading,'ESPANOL-01','GAME'),...project(cell,'NATURALES-01','GAME'),...REVIEW_CANDIDATE_ROUTES.flatMap(r=>[...project(r.lessons,r.id,'GUIDED'),...project(r.transfer,r.id,'TRANSFER')])];
const candidates=pending.map(q=>{const b=evaluateVisibleB(q);assert.equal(b.status,'VERIFIED',q.id);return {id:q.id,hash:sha(q),previous_sha256:sha(math.find(x=>x.id===q.id)),mode:q.mode,level:q.level,family:q.operation,fields:fields(q),...contextual(q),oracle_checked:true,...dist.get(q.id),cell_family:projected.filter(x=>x.mode===q.mode&&x.level===q.level&&x.operation===q.operation).length,cell_designs:new Set(projected.filter(x=>x.mode===q.mode&&x.level===q.level).map(x=>x.operation)).size};});
assert.ok(candidates.every(q=>q.appearances>0));
assert.equal(rows.filter(q=>q.kind==='TRANSFER').length,7);
assert.ok(rows.every(q=>q.fields.length));
console.log(JSON.stringify({authority:'FINGERPRINTS_ONLY_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts:{math:math.length,reading:reading.length,cell:cell.length,cell_candidates:cellCandidates.length,sessions:864},rows,candidates}));