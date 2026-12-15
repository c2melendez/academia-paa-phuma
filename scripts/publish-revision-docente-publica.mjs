// Owner-authorized temporary public projection: only explicitly selected teacher-review rows.
// Restore restricted access after teacher certification; never grant native admission.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {preparePublicTeacherBundle} from './export-revision-docente.mjs';
import {validateTeacherBundle} from '../src/revision-docente.js';
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.match(checkout,/^[a-f0-9]{40}$/);
assert.equal(checkout,process.env.RELEASE_SHA);
const bundle={...preparePublicTeacherBundle(),checkout,access:'PUBLIC_TEMPORARY_TEACHER_REVIEW'};
validateTeacherBundle(bundle);
assert.equal(bundle.rows.length,492);
const out='dist/revision-docente-publica.json';
writeFileSync(out,JSON.stringify(bundle)+'\n',{flag:'wx'});
assert.deepEqual(JSON.parse(readFileSync(out,'utf8')),JSON.parse(JSON.stringify(bundle)));
console.log('ADM_TEACHER_PUBLIC_TEMPORARY '+JSON.stringify({checkout,rows:bundle.rows.length,new_pass:0,native_admission:false}));
