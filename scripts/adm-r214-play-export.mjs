// Executed inside the pinned Play checkout; output only hashes/IDs, never keys.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {mathM3LivePool} from '../src/lib/math-m3.ts';
import {SCIENCE_LEVELS} from '../src/lib/science-m1.ts';
import {cellR147Classification} from '../src/lib/science-cell-r147-candidate.ts';
import {cellR177Quiz,cellR177Construction} from '../src/lib/science-cell-r177-feedback.ts';
import {cellR212Repairs} from '../src/lib/science-cell-r212-c-repair.ts';
import {REVIEW_CANDIDATE_ROUTES} from '../src/lib/rdg/reading-cell-candidates.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const fields=q=>[...new Set([q.prompt,q.passage,q.question,[q.passage,q.question].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim()))].map(fingerprintVisible);
const row=(q,scope,kind)=>{
 const m=typeof q.prompt==='string'&&/^Registro A: (.+)\. Registro B: (.+)\. Construye dos conclusiones independientes\.$/.exec(q.prompt);
 return {id:q.id,scope,kind,hash:hash(q),fields:fields(q),...(m?{pair:[fingerprintVisible(m[1]).task_sha256,fingerprintVisible(m[2]).task_sha256]}:{})};
};
const math=['Porcentajes','Fracciones'].flatMap(scope=>MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3LivePool('Aritmética',scope,l,m).map(q=>row(q,scope,'PLAY_GAME')))));
for(const scope of ['Porcentajes','Fracciones'])assert.equal(math.filter(q=>q.scope===scope).length,450);
const repairs=SCIENCE_LEVELS.flatMap(cellR212Repairs),byId=new Map(repairs.map(r=>[r.id,r.successor]));
assert.equal(byId.size,75);
const cell=SCIENCE_LEVELS.flatMap(l=>[...cellR147Classification(l),...cellR177Quiz(l),...cellR177Construction(l)]).map(q=>row(byId.get(q.id)??q,'NATURALES-01',byId.has(q.id)?'REPAIRED_CANDIDATE':'RETAINED_CANDIDATE'));
assert.equal(cell.length,450);assert.equal(new Set(cell.map(q=>q.id)).size,450);
const reserved=REVIEW_CANDIDATE_ROUTES.filter(r=>r.id==='NATURALES-01').flatMap(r=>[...r.lessons,...r.transfer]).map(q=>row(q,'NATURALES-01','RESERVED'));
assert.ok(reserved.length>0);
assert.ok([...math,...cell,...reserved].every(r=>r.fields.length));
console.log(JSON.stringify({authority:'FINGERPRINTS_ONLY_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),math,cell,reserved}));
