// R246: bilateral candidate contrast, never admission or public C09.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
import {prepareCellProposal} from './adm-cell-moment1.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {compareFields} from './adm-operations-c09-current.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const [r2path,r3path,out]=process.argv.slice(2);
assert.ok(r2path&&r3path&&out);
const [r2,r3]=[r2path,r3path].map(p=>JSON.parse(readFileSync(p,'utf8')));
assert.deepEqual([r2.checkout,r2.revision,r2.reserved.length],['d24e1a9e0e5325df8b9a67175496aab544cba144','CELL_R2_LIVE',37]);
assert.deepEqual([r3.checkout,r3.revision,r3.reserved.length],['dc4dfbcbcdc981cc692b7cbff581ab1c3c7f3adb','CELL_R3_NATIVE_CANDIDATE',64]);
for(const p of [r2,r3]){
 assert.equal(p.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(p.provider,'scienceCE01FullCandidatePool');assert.equal(p.selection_count,450);assert.equal(p.cell.length,450);
 assert.ok(p.cell.every(q=>q.individual.length>=2));
}
assert.deepEqual(r2.cell,r3.cell,'Play payload changed between revisions');
assert.deepEqual(r2.math,r3.math,'unrelated math payload changed');
const previous=new Map(r2.reserved.map(q=>[q.id,q]));
assert.equal(previous.size,37);
for(const q of r3.reserved.filter(q=>previous.has(q.id)))assert.deepEqual(q,previous.get(q.id),'existing Repaso row changed '+q.id);
const added=r3.reserved.filter(q=>!previous.has(q.id));assert.equal(added.length,27);
const cohort=projectCellStudyReservedRepairs().rows;
assert.equal(cohort.length,168);
const projected=cohort.map(q=>({id:q.id,kind:q.bankRole,hash:digest(q),objective:q.objective,level:q.level,fields:[fingerprintVisible(q.prompt)]}));
const contrast=(p)=>{
 const normalized={...p,revision:p===r2?'CELL_R2_COMBINED_CANDIDATE':p.revision};
 const native=prepareCellProposal({play:normalized,cohort});
 assert.equal(native.records.length,168);assert.equal(native.summary.play_successor_screen.records.length,84);
 const records=projected.map((q,i)=>{
  const n=native.records[i];assert.equal(n.id,q.id);
  return {id:q.id,hash:q.hash,objective:q.objective,level:q.level,kind:q.kind,whole:n.signals,
   subdecisions:p.cell.flatMap(g=>{const h=compareFields(q,{...g,fields:g.individual});return h?[h]:[];}),
   decision:'REVIEW',new_pass:0};
 });
 // Independently traverse the entire Play pool, not only the repaired subset.
 const reverse=p.cell.map(g=>({id:g.id,hash:g.hash,
  study_exam_whole:projected.flatMap(q=>{const h=compareFields(g,q);return h?[h]:[];}),
  study_exam_parts:projected.flatMap(q=>{const h=compareFields({...g,fields:g.individual},q);return h?[h]:[];}),
  repaso_whole:p.reserved.flatMap(q=>{const h=compareFields(g,q);return h?[h]:[];}),
  repaso_parts:p.reserved.flatMap(q=>{const h=compareFields({...g,fields:g.individual},q);return h?[h]:[];})}));
 assert.equal(reverse.length,450);assert.equal(new Set(reverse.map(q=>q.id)).size,450);
 // Negative control for exact copied subdecision, never waived by family recurrence.
 const g=p.cell[0],copy={id:'NEGATIVE-CONTROL',kind:'RESERVED',fields:[g.individual[0]]};
 assert.ok(compareFields({...g,fields:g.individual},copy)?.exact);
 const summary={study:150,exam:18,play:450,repaso:p.reserved.length,reference_rows:native.summary.reference_rows,
  whole_signal_ids:records.filter(q=>q.whole.length).length,subdecision_signal_ids:records.filter(q=>q.subdecisions.length).length,
  play_candidate_signal_ids:reverse.filter(q=>q.study_exam_whole.length||q.study_exam_parts.length).length,
  play_repaso_signal_ids:reverse.filter(q=>q.repaso_whole.length||q.repaso_parts.length).length,new_pass:0};
 return {checkout:p.checkout,revision:p.revision,summary,records,reverse};
};
const result={authority:'R246_BILATERAL_SCREEN_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),added_repaso_ids:added.map(q=>q.id),r2:contrast(r2),r3:contrast(r3),limits:'Lexical and exact-identity screen only. Candidate R3 not public. Conceptual recurrence requires individual semantic adjudication; C09 and G remain open.',new_pass:0};
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log('ADM_CELL_R246 '+JSON.stringify({checkout:result.checkout,r2:result.r2.summary,r3:result.r3.summary,added_repaso:added.length,new_pass:0}));
for(const [v,c] of [['R2',result.r2],['R3',result.r3]])for(const q of c.records.filter(x=>x.whole.length||x.subdecisions.length))console.log('ADM_CELL_R246_SIGNAL '+JSON.stringify({revision:v,...q}));
