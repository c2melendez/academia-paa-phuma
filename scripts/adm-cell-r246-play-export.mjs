// Executed inside the pinned Play checkout; output only hashes/IDs, never keys.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {mathM3LivePool} from '../src/lib/math-m3.ts';
import {SCIENCE_LEVELS} from '../src/lib/science-m1.ts';
import {cellR147Classification} from '../src/lib/science-cell-r147-candidate.ts';
import {cellR177Quiz,cellR177Construction} from '../src/lib/science-cell-r177-feedback.ts';
import {cellR212Repairs} from '../src/lib/science-cell-r212-c-repair.ts';
import {REVIEW_CANDIDATE_ROUTES} from '../src/lib/rdg/reading-cell-candidates.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const current=true;
const r3=process.env.ADM_CELL_NATIVE_R3==='1';
const nativeR3=r3&&process.env.ADM_CELL_NATIVE_R3==='1';
if(nativeR3)assert.equal(process.env.ADM_CELL_SUCCESSOR_SHA,undefined,'native checkout must not claim overlay');
const r2=true;

const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const fields=q=>[...new Set([q.prompt,q.passage,q.question,[q.passage,q.question].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim()))].map(fingerprintVisible);
const row=(q,scope,kind)=>{
 const m=typeof q.prompt==='string'&&/^Registro A: (.+)\. Registro B: (.+)\. Construye dos conclusiones independientes\.$/.exec(q.prompt);
 const classification=typeof q.prompt==='string'&&/^Tres registros independientes de .+?: A\) (.+); B\) (.+); C\) (.+)\. Clasifica cada atribución como verdadera o falsa\.$/.exec(q.prompt);
 const quiz=typeof q.prompt==='string'&&/^Caso A: (.+)\. Caso B: (.+)\. ¿Qué interpretación explica cada caso, en ese orden\?$/.exec(q.prompt);
 const individual=current?(m||classification||quiz)?.slice(1).map(fingerprintVisible)??[]:[];
 return {id:q.id,scope,kind,hash:hash(q),fields:fields(q),...(current?{individual}:{}),...(m?{pair:[fingerprintVisible(m[1]).task_sha256,fingerprintVisible(m[2]).task_sha256]}:{})};
};
const math=['Porcentajes','Fracciones'].flatMap(scope=>MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3LivePool('Aritmética',scope,l,m).map(q=>row(q,scope,'PLAY_GAME')))));
for(const scope of ['Porcentajes','Fracciones'])assert.equal(math.filter(q=>q.scope===scope).length,450);
// R236: exact provider used by both public route call sites.
const route=readFileSync('src/routes/naturales.tsx','utf8');
assert.equal(route.split('scienceCE01FullCandidatePool(topic,subtema,nivel,modo)').length,3);
assert.ok(readFileSync('src/routes/index.tsx','utf8').includes(r3?'return <CellReviewR3 back={back}/>':'return <CellReviewR2 back={back}/>'),'public Cell review route drift');
const {scienceCE01FullCandidatePool}=await import('../src/lib/science-cell-ce01-provider.ts');
const {SCIENCE_MODES}=await import('../src/lib/science-m1.ts');
const readSelection=p=>JSON.parse(readFileSync('qa/certification/rdg/selections/'+p,'utf8')).items;
const retained=readSelection('NATURALES-01-CE01.json'),repaired=readSelection('NATURALES-01-R230.json');
assert.equal(retained.length,375);assert.equal(repaired.length,75);
const expected=new Map([...retained,...repaired].map(q=>[q.id,q.content_sha256]));
assert.equal(expected.size,450);
const repairIds=new Set(repaired.map(q=>q.id)),ceIds=new Set(retained.filter(q=>/^science-m1-biologia-celula-clasificar-(principiante|intermedio|avanzado)-[012]$/.test(q.id)).map(q=>q.id));
assert.equal(ceIds.size,9);
const cell=SCIENCE_LEVELS.flatMap(l=>SCIENCE_MODES.flatMap(m=>scienceCE01FullCandidatePool('Biología','Célula',l,m))).map(q=>{
 assert.equal(hash(q),expected.get(q.id),'native selection mismatch '+q.id);
 return row(q,'NATURALES-01',repairIds.has(q.id)?'REPAIRED_CANDIDATE':ceIds.has(q.id)?'CE01_SUCCESSOR':'RETAINED_CANDIDATE');
});
assert.equal(cell.length,450);assert.equal(new Set(cell.map(q=>q.id)).size,450);
const reserved=REVIEW_CANDIDATE_ROUTES.filter(r=>r.id==='NATURALES-01').flatMap(r=>[...r.lessons,...r.transfer]).map(q=>row(q,'NATURALES-01','RESERVED'));
assert.ok(reserved.length>0);
if(current){
 // Read only exported literal data from TSX. No JSX execution, source
 // rewriting, answer export or synthetic prompts. Fail on nonliteral data.
 const ts=(await import('typescript')).default;
 function literalExport(path,name){
  const source=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true,path.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const declarations=source.statements.filter(ts.isVariableStatement).flatMap(s=>[...s.declarationList.declarations]).filter(d=>d.name.getText(source)===name);
  assert.equal(declarations.length,1,'missing exported literal '+name);
  function read(n){
   if(ts.isAsExpression(n)||ts.isSatisfiesExpression(n)||ts.isParenthesizedExpression(n))return read(n.expression);
   if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))return n.text;
   if(ts.isNumericLiteral(n))return Number(n.text);
   if(ts.isArrayLiteralExpression(n))return n.elements.map(read);
   if(ts.isObjectLiteralExpression(n))return Object.fromEntries(n.properties.map(p=>{assert.ok(ts.isPropertyAssignment(p),'nonliteral property '+name);return [ts.isStringLiteral(p.name)?p.name.text:p.name.getText(source),read(p.initializer)];}));
   throw Error('unsupported literal '+name+' '+n.getText(source));
  }
  return read(declarations[0].initializer);
 }
 const discovery=literalExport('src/lib/rdg/reading-cell-discovery.ts','DISCOVERY');
 const lab=literalExport('src/components/review/CellApplicationLab.tsx','CELL_APPLICATIONS');
 const foundation=literalExport('src/components/review/CellFoundationMap.tsx','CELL_FOUNDATIONS');
 const route=REVIEW_CANDIDATE_ROUTES.find(r=>r.id==='NATURALES-01');
 assert.equal(route.lessons.length,4);assert.equal(route.transfer.length,4);
 assert.equal(lab.length,8);assert.equal(foundation.length,11);
 const add=(q,kind)=>reserved.push(row(q,'NATURALES-01',kind));
 for(const task of route.lessons){assert.ok(discovery[task.id]);add({id:task.id+'-DISCOVERY',prompt:discovery[task.id][0]},'DISCOVERY');}
 lab.forEach((v,i)=>add({id:'CE-LAB-'+(i+1),prompt:v[1]},'GUIDED_APPLICATION'));
 foundation.forEach(v=>add({id:'CE-MAP-'+v.id,prompt:v.example},'FOUNDATION_EXAMPLE'));
 assert.equal(reserved.length,31);
 if(r2){
  const {CELL_EXTRA_LESSONS}=await import('../src/lib/rdg/cell-review-r2.ts');
  assert.equal(CELL_EXTRA_LESSONS.length,2);
  CELL_EXTRA_LESSONS.forEach(q=>add(q,'R2_GUIDED_BRIDGE'));
  const source=readFileSync('src/components/review/CellReviewR2.tsx','utf8');
  const states=['ADN dentro de envoltura nuclear; membrana y ribosomas presentes.','ADN en nucleoide sin envoltura; membrana y ribosomas presentes.','Mayor volumen vacuolar; pared intacta.','Menor volumen vacuolar; pared intacta.'];
  states.forEach((prompt,i)=>{assert.ok(source.includes(JSON.stringify(prompt)));add({id:'CE-R2-MODEL-'+i,prompt},'R2_MODEL_STATE');});
 }
 if(r3){
  const {CELL_R3_DISCOVERY,CELL_R3_WORKED}=await import('../src/lib/rdg/cell-review-r3.ts');
  assert.deepEqual(Object.keys(CELL_R3_DISCOVERY).sort(),['CE-01','CE-02','CE-03','CE-04']);
  assert.deepEqual(Object.keys(CELL_R3_WORKED).sort(),Object.keys(CELL_R3_DISCOVERY).sort());
  for(const [id,q] of Object.entries(CELL_R3_DISCOVERY)){
   add({id:id+'-R3-DISCOVERY',prompt:q.context+' '+q.question,passage:q.context,question:q.question},'R3_DISCOVERY');
  }
  for(const [id,q] of Object.entries(CELL_R3_WORKED)){
   add({id:id+'-R3-WORKED',prompt:[q.title,...q.steps.map(s=>s.join(': ')),q.rule].join('. ')},'R3_WORKED_EXAMPLE');
   q.steps.forEach(([label,detail],i)=>add({id:id+'-R3-STEP-'+(i+1),prompt:label+': '+detail},'R3_WORKED_STEP'));
  }
 }
 if(nativeR3){
  // The anatomy explorer is part of the actual R3 route, not decorative prose.
  // Reuse the literal AST reader and preserve the historical 58-row export.
  const path='src/components/review/CellAnatomyExplorer.tsx';
  const models=literalExport(path,'models'),extra=literalExport(path,'extra');
  assert.deepEqual(Object.keys(models).sort(),['animal','bacteria','vegetal']);
  assert.deepEqual(Object.keys(extra).sort(),['nucleoide','pared-bacteria','vesicula']);
  for(const [id,v] of Object.entries(models)){
   assert.ok(v.title&&v.description&&v.parts.length>0);
   add({id:'CE-R3-ANATOMY-MODEL-'+id,prompt:v.description,passage:v.title,question:v.description},'R3_ANATOMY_MODEL');
  }
  for(const [id,v] of Object.entries(extra)){
   assert.ok(v.function&&v.example&&v.models);
   add({id:'CE-R3-ANATOMY-EXTRA-'+id,prompt:v.example,passage:v.function,question:v.example},'R3_ANATOMY_EXAMPLE');
  }
 }
 assert.equal(reserved.length,nativeR3?64:r3?58:r2?37:31);assert.equal(new Set(reserved.map(q=>q.id)).size,reserved.length);
}

assert.ok([...math,...cell,...reserved].every(r=>r.fields.length));
console.log(JSON.stringify({authority:'FINGERPRINTS_ONLY_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),math,cell,reserved,revision:r3?'CELL_R3_NATIVE_CANDIDATE':'CELL_R2_LIVE',provider:'scienceCE01FullCandidatePool',selection_count:expected.size}));
