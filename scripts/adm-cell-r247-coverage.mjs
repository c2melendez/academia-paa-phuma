// Coverage is a curricular mapping witness, not G or C09 admission.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
import {observeCurrentCellStudyEvidence} from '../qa/certification/cell-study-reserved-evidence.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const [a,b,out]=process.argv.slice(2);assert.ok(a&&b&&out);
const [r2,r3]=[a,b].map(p=>JSON.parse(readFileSync(p,'utf8')));
assert.deepEqual([r2.checkout,r3.checkout],['a771394fa39f84c527c6e296043a3aa1875ba8b4','747578d7c625db884f7a55e6fde42fc28e28dd46']);
assert.deepEqual([r2.revision,r3.revision],['R2_SOURCE','R3_CANDIDATE']);
for(const r of [r2,r3])assert.equal(r.authority,'NATIVE_CURRICULAR_COVERAGE_NO_PASS');
assert.deepEqual(r2.rows,r3.rows);
assert.deepEqual(r2.chapters,r3.chapters.map(({discovery_hash,worked_hash,...c})=>{assert.ok(discovery_hash&&worked_hash);return c;}));
const objectives=['CE-01','CE-02','CE-03','CE-04'],levels=['basico','intermedio','avanzado'],playLevels=['principiante','intermedio','avanzado'],modes=['clasificar','quiz','construir'];
assert.equal(r2.rows.length,450);assert.equal(new Set(r2.rows.map(q=>q.id)).size,450);
const chapters=new Map(r3.chapters.map(c=>[c.id,c]));assert.deepEqual([...chapters.keys()],objectives);
const projection=projectCellStudyReservedRepairs(),e=observeCurrentCellStudyEvidence({projection});
assert.equal(e.summary.exact_AF_H,150);
const cohort=projection.rows.map(q=>{
 const ch=chapters.get(q.objective);assert.ok(ch&&q.repasoBridge.length&&q.repasoBridge.every(id=>ch.lessons.some(t=>t.id===id)));
 return {id:q.id,hash:digest(q),role:q.bankRole,level:q.level,objective:q.objective,family:q.familyId,bridge:q.repasoBridge,transfer:ch.transfer.map(t=>t.id)};
});
assert.equal(cohort.length,168);assert.equal(new Set([...cohort,...r2.rows].map(q=>q.id)).size,618);
const tally=(rows,match)=>Object.fromEntries(objectives.map(o=>[o,rows.filter(q=>match(q,o)).length]));
const matrix=levels.map((level,i)=>{
 const study=cohort.filter(q=>q.role==='estudio'&&q.level===level),exam=cohort.filter(q=>q.role==='simulacro'&&q.level===level);
 assert.equal(study.length,50);assert.equal(exam.length,6);
 const counts={level,study:tally(study,(q,o)=>q.objective===o),exam:tally(exam,(q,o)=>q.objective===o),play:{}};
 for(const mode of modes){const rows=r2.rows.filter(q=>q.level===playLevels[i]&&q.mode===mode);assert.equal(rows.length,[30,50,70][i]);counts.play[mode]=tally(rows,(q,o)=>q.objectives.includes(o));}
 return counts;
});
// Objective absence in a particular mode is an observation, not automatic failure:
// a finite curriculum may legitimately distribute work across complementary modes.
const missing=[];
for(const row of matrix)for(const o of objectives){if(!row.study[o]||!row.exam[o]||!Object.values(row.play).some(m=>m[o]>0))missing.push({level:row.level,objective:o,study:row.study[o],exam:row.exam[o],play:row.play});}
const result={authority:'CELL_CURRICULAR_LINKS_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),play_checkout:r2.checkout,r3_checkout:r3.checkout,chapters:r3.chapters,matrix,missing,cohort,play:r2.rows,summary:{study:150,exam:18,play:450,chapters:4,study_families:new Set(cohort.filter(q=>q.role==='estudio').map(q=>q.family)).size,missing_objective_level_links:missing.length,new_pass:0},limits:'Native declared objectives and exact identity bridge links; not semantic sufficiency, empirical readiness, current publication or C09 PASS.'};
writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log('ADM_CELL_R247 '+JSON.stringify({summary:result.summary,matrix,missing}));
