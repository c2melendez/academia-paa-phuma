// Carry only the scoped fingerprint observation when native Play export content
// is exactly identical; changes outside the export are not waived for M4/RDG.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const from='e6a618cc4880362b09589b3882ba45ff194e829d',to='6971ec4496da900be6745dc3a62cf3d36dace98f';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function verifyCellPairEquivalence(old,current,screen){
 assert.equal(old.checkout,from);assert.equal(current.checkout,to);
 for(const x of [old,current]){
  assert.equal(x.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(x.revision,'CELL_R3_NATIVE_CANDIDATE');assert.equal(x.successor_checkout,undefined);
  assert.equal(x.cell.length,450);assert.equal(x.reserved.length,64);
  assert.equal(new Set(x.cell.map(q=>q.id)).size,450);assert.equal(new Set(x.reserved.map(q=>q.id)).size,64);
 }
 assert.equal(screen.authority,'REPAIRED_CELL_MOMENT2_SUBCHECK_NO_PASS');
 assert.equal(screen.play_checkout,from);assert.equal(screen.records.length,168);assert.equal(new Set(screen.records.map(q=>q.id)).size,168);
 assert.deepEqual([screen.summary.study,screen.summary.simulacro,screen.summary.repaired,screen.summary.whole_signal_ids,screen.summary.subdecision_signal_ids,screen.summary.new_pass],[150,18,26,0,0,0]);
 const {checkout:ignoredOld,...a}=old,{checkout:ignoredCurrent,...b}=current;
 assert.deepEqual(b,a,'Play scoped visible export changed: re-run current semantic review');
 return {authority:'CURRENT_PAIR_IDENTICAL_EXPORT_NO_PASS',previous_play_checkout:from,current_play_checkout:to,screen_checkout:screen.checkout,visible_export_sha256:sha(a),games:450,repaso:64,study:150,exam:18,screen_records_sha256:sha(screen.records),new_pass:0,limitations:'Exact export equivalence only; no new semantic decision, public activation, M4/RDG or full contractual capacity.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [a,b,s,out]=process.argv.slice(2);
 const r=verifyCellPairEquivalence(...[a,b,s].map(p=>JSON.parse(readFileSync(p,'utf8'))));
 r.checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log('ADM_CELL_CURRENT_PAIR_EQUIVALENCE '+JSON.stringify(r));
}
