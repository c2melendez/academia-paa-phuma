// Run only inside the exact Play reference checkout. No answers or raw question export.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {scienceCE01FullCandidatePool} from '../src/lib/science-cell-ce01-provider.ts';
import {SCIENCE_LEVELS,SCIENCE_MODES} from '../src/lib/science-m1.ts';
import {CELL_CHAPTERS,CELL_R2_LESSONS,CELL_R2_TRANSFER} from '../src/lib/rdg/cell-review-r2.ts';
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.ok(['a771394fa39f84c527c6e296043a3aa1875ba8b4','747578d7c625db884f7a55e6fde42fc28e28dd46'].includes(checkout));
const r3=checkout==='747578d7c625db884f7a55e6fde42fc28e28dd46';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const selected=['CE01','R230'].flatMap(s=>read('qa/certification/rdg/selections/NATURALES-01-'+s+'.json').items);
assert.equal(selected.length,450);
const by=new Map(selected.map(q=>[q.id,q]));assert.equal(by.size,450);
const objectives=['CE-01','CE-02','CE-03','CE-04'];
const rows=SCIENCE_LEVELS.flatMap(level=>SCIENCE_MODES.flatMap(mode=>scienceCE01FullCandidatePool('Biología','Célula',level,mode).map(q=>{
 const s=by.get(q.id);assert.ok(s);assert.equal(hash(q),s.content_sha256,'stale native selection '+q.id);
 assert.ok(s.objective_ids.length&&s.objective_ids.every(o=>objectives.includes(o)));
 return {id:q.id,hash:s.content_sha256,level,mode,objectives:[...new Set(s.objective_ids)]};
})));
assert.equal(new Set(rows.map(q=>q.id)).size,450);
assert.deepEqual(CELL_CHAPTERS.map(c=>c.id),objectives);
const source=readFileSync('src/components/review/CellReviewR2.tsx','utf8');
assert.ok(source.includes('chapter.applications.map(i=>'));
assert.ok(source.includes('CELL_R2_TRANSFER.map(task=>'));
assert.ok(readFileSync('src/routes/index.tsx','utf8').includes(r3?'return <CellReviewR3 back={back}/>':'return <CellReviewR2 back={back}/>'));
const extra=r3?await import('../src/lib/rdg/cell-review-r3.ts'):null;
const chapters=CELL_CHAPTERS.map(c=>{
 const lessons=CELL_R2_LESSONS.filter(t=>t.objectiveIds.includes(c.id));
 const transfer=CELL_R2_TRANSFER.filter(t=>t.objectiveIds.includes(c.id));
 assert.ok(c.foundation&&c.rules.length>=3&&lessons.length&&transfer.length===1);
 const result={id:c.id,foundation_hash:hash([c.foundation,c.rules]),lessons:lessons.map(t=>({id:t.id,hash:hash(t)})),applications:c.applications.map(i=>'CE-R2-APP-'+i),transfer:transfer.map(t=>({id:t.id,hash:hash(t)}))};
 if(r3){assert.ok(extra.CELL_R3_DISCOVERY[c.id]&&extra.CELL_R3_WORKED[c.id]);result.discovery_hash=hash(extra.CELL_R3_DISCOVERY[c.id]);result.worked_hash=hash(extra.CELL_R3_WORKED[c.id]);}
 return result;
});
assert.equal(chapters.reduce((n,c)=>n+c.lessons.length+c.applications.length,0),14);
console.log(JSON.stringify({authority:'NATIVE_CURRICULAR_COVERAGE_NO_PASS',checkout,revision:r3?'R3_CANDIDATE':'R2_SOURCE',rows,chapters}));
