// Run from the current Play tree. Emit IDs and hashes only.
import {CELL_CHAPTERS,CELL_R2_LESSONS,CELL_R2_TRANSFER} from '../src/lib/rdg/cell-review-r2.ts';
import {scienceCE01FullCandidatePool} from '../src/lib/science-cell-ce01-provider.ts';
import {SCIENCE_LEVELS,SCIENCE_MODES} from '../src/lib/science-m1.ts';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const sha=data=>createHash('sha256').update(data).digest('hex');
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(checkout,'39f4a460e458db7f69f01e79c4c3e07f423d3115');
const pins={
 'src/lib/rdg/cell-review-r2.ts':'e8c43f469477fcd46dc413fe254d659258607aaa58d101c461bb3739641ada00',
 'src/lib/rdg/cell-review-r3.ts':'e50617eaa09092b7c13a463252be2ca36b688bf120dad7a2dcadf1105f1b5785',
 'src/lib/rdg/reading-cell-candidates.ts':'cdf3f5fd75282d8ddd389b3315ba825e7489b76e301f043fce9ffd39a8206400',
 'src/components/review/CellReviewR4.tsx':'dc9beff26bdd173c4d54ca435d38a06ff7382b2b488f18981c49aa8aa2adcd81',
 'src/components/review/CellApplicationLab.tsx':'fd35ee49cf9a2e2ff59c46acbc8dd67f25072ab5e3bc1d5ecaf9c6e54ddee3b4',
 'src/components/review/LearningBridge.tsx':'a6ac132fd0fac95ed61bcecdb6630170c5cd9987696fd2733bceb5d57f2c3476',
 'src/components/review/CellFoundationMap.tsx':'8d582e7785c6bb4aa8369a40865c19d6736abfab78f79a8c20d3ecbda510acef'
};
for(const [path,hash] of Object.entries(pins))assert.equal(sha(readFileSync(path)),hash,path);
const route=readFileSync('src/components/review/CellReviewR4.tsx','utf8');
assert.match(readFileSync('src/routes/index.tsx','utf8'),/return <CellReviewR4 back=/);
assert.ok(route.includes('visual&&!transfer&&<LearningBridge'));
assert.ok(route.includes('chapter.applications.map('));
const selected=['CE01','R230'].flatMap(s=>JSON.parse(readFileSync('qa/certification/rdg/selections/NATURALES-01-'+s+'.json')).items);
const by=new Map(selected.map(s=>[s.id,s]));
assert.equal(by.size,450);
const games=SCIENCE_LEVELS.flatMap(level=>SCIENCE_MODES.flatMap(mode=>scienceCE01FullCandidatePool('Biología','Célula',level,mode).map(q=>{
 const s=by.get(q.id);
 assert.equal(sha(JSON.stringify(q)),s.content_sha256);
 return {id:q.id,level,mode,objectives:[...new Set(s.objective_ids)],hash:s.content_sha256};
})));
const chapters=CELL_CHAPTERS.map(c=>({
 id:c.id,foundation:sha(JSON.stringify(c)),
 guided:[...CELL_R2_LESSONS.filter(t=>t.objectiveIds.includes(c.id)).map(t=>t.id),...c.applications.map(i=>'CE-R4-APP-'+i)],
 transfer:[...CELL_R2_TRANSFER.filter(t=>t.objectiveIds.includes(c.id)).map(t=>t.id==='CE-T4'?'CE-T4-R4':t.id),
  ...[...route.matchAll(/"id":\s*"(CE-T[56]-R4)",\s*"objectiveIds":\s*\[\s*"(CE-0[1-4])"/g)].filter(m=>m[2]===c.id).map(m=>m[1])]
}));
// Run the producer's validator inside the pinned Play checkout. Only
// structural observations cross the boundary. The earlier C09 stays scoped.
const validator='qa/certification/rdg/validate.mjs';
const profiles=['NATURALES-01-Celula-R4','MAT-ARIT-01-R6'].map(name=>{
 const path='qa/certification/rdg/plans/'+name+'-UNI-candidate.json';
 const report=JSON.parse(execFileSync(process.execPath,
  ['--import','./scripts/ts-resolve.mjs',validator,path,'--uni'],{encoding:'utf8'}));
 return {checkout,validator_sha256:sha(readFileSync(validator)),report};
});
console.log(JSON.stringify({checkout,pins,chapters,games,profiles}));
