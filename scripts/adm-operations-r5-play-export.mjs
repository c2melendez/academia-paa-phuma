// Candidate R5 fingerprint export; no prompt/answer text leaves Play.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mathM3R197CandidatePool} from '../src/lib/math-m3.ts';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {R5_LESSONS,R5_TRANSFER,R5_EXAMPLES} from '../src/lib/rdg/operations-r5.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const rows=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3R197CandidatePool('Aritmética','Operaciones',l,m)));
assert.equal(rows.length,450);assert.equal(new Set(rows.map(q=>q.id)).size,450);
const project=(q,kind)=>({id:q.id,kind,hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),fields:[...new Set([q.prompt,q.question,...(q.assertions??[]).map(a=>/^En otro cálculo, la expresión (.+) vale [−-]?\d+(?:\/\d+)?\.$/.exec(a.text)?.[1])].filter(s=>typeof s==='string'&&s.trim()))].map(fingerprintVisible)});
const repaso=[...R5_LESSONS.map(q=>project(q,'GUIDED')),...R5_TRANSFER.map(q=>project(q,'TRANSFER')),...R5_EXAMPLES.map((q,i)=>project({id:'EXAMPLE-'+i,prompt:q.text},'EXAMPLE'))];
assert.equal(repaso.length,46);
console.log(JSON.stringify({authority:'OPERATIONS_R5_FINGERPRINTS_ONLY',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),rows:[...rows.map(q=>project(q,'PLAY')),...repaso]}));
