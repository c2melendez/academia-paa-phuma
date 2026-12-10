// Copied into Play's checked-out scripts directory by the existing bilateral job.
// Only fingerprints and identity metadata leave Play; never keys or feedback.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mathM3RuntimePool} from '../src/lib/math-m3.ts';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {repairOperationR123Candidate} from '../src/lib/math-operations-r123-candidate.ts';
import {OPERATIONS_ROUTE} from '../src/lib/rdg/operations.ts';
import {REVIEW_CANDIDATE_ROUTES} from '../src/lib/rdg/reading-cell-candidates.ts';
import {readingPool} from '../src/lib/reading.ts';
import {scienceM3Pool} from '../src/lib/science-m3.ts';
import {LEVELS} from '../src/lib/grammar.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const visible=q=>[q.prompt,q.passage,q.question,...(q.assertions??[]).map(a=>a.text),...((q.passage&&q.prompt)?[q.passage+' '+q.prompt]:[])].filter(s=>typeof s==='string'&&s.trim());
function project(items,scope,kind){return items.map(q=>({id:q.id,scope,kind,content_hash:sha(JSON.stringify(q)),fields:[...new Set(visible(q))].map(fingerprintVisible)}));}
const math=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3RuntimePool('Aritmética','Operaciones',l,m)));
assert.equal(math.length,450);assert.equal(new Set(math.map(q=>q.id)).size,450);
const successors=math.map(repairOperationR123Candidate).filter((q,i)=>sha(JSON.stringify(q))!==sha(JSON.stringify(math[i])));
assert.equal(successors.length,15);
const modes=['clasificar','quiz','construir'];
const reading=LEVELS.flatMap(l=>modes.flatMap(m=>readingPool(l,'Idea principal',m)));
const cell=LEVELS.flatMap(l=>modes.flatMap(m=>scienceM3Pool('Biología','Célula',l,m)));
assert.ok(reading.length>0&&cell.length>0);
const records=[...project(math,'MAT-ARIT-01','ACTIVE'),...project(successors,'MAT-ARIT-01','PROJECTED'),...project([...OPERATIONS_ROUTE.lessons,...OPERATIONS_ROUTE.transfer],'MAT-ARIT-01','REVIEW_RESERVED'),...project(reading,'ESPANOL-01','ACTIVE'),...project(cell,'NATURALES-01','ACTIVE'),...REVIEW_CANDIDATE_ROUTES.flatMap(r=>[...project(r.lessons,r.id,'GUIDED'),...project(r.transfer,r.id,'TRANSFER')])];
assert.equal(records.filter(q=>q.kind==='TRANSFER').length,7);
assert.ok(records.every(q=>q.fields.length));
console.log(JSON.stringify({authority:'CURRENT_PLAY_FINGERPRINTS_ONLY',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts:{math:math.length,successors:successors.length,reading:reading.length,cell:cell.length},records}));
