import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mathM3LivePool} from '../src/lib/math-m3.ts';
import {MATH_LEVELS,MATH_MODES} from '../src/lib/math-m1.ts';
import {fingerprintVisible} from '../../scripts/adm-r140-bilateral-g.mjs';
const records=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3LivePool('Aritmética','Proporciones',l,m))).map(q=>({id:q.id,fields:[q.prompt,...(q.mode==='clasificar'?q.assertions.map(a=>q.prompt+' | '+a.text):[])].map(fingerprintVisible)}));
assert.equal(records.length,450);assert.equal(new Set(records.map(r=>r.id)).size,450);
console.log(JSON.stringify({authority:'FINGERPRINTS_ONLY_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:'Proporciones',records}));