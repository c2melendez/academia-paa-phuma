// Owner-authorized temporary public projection: only explicitly selected teacher-review rows.
// Restore restricted access after teacher certification; never grant native admission.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {prepareArithmeticTeacherBundle,projectProportionsStudy} from './export-revision-docente.mjs';
import {APPROVED_PROPORTIONS} from '../dist/data/approvedProportions.js';
import {BANK} from '../dist/data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
import {validateTeacherBundle} from '../src/revision-docente.js';
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.match(checkout,/^[a-f0-9]{40}$/);
assert.equal(checkout,process.env.RELEASE_SHA);
const study=projectProportionsStudy(APPROVED_PROPORTIONS);
const successors=study.filter(q=>!APPROVED_PROPORTIONS.some(old=>old.id===q.id));
const otherIds=new Set(BANK.map(q=>q.id)),otherStimuli=new Set(BANK.map(stimulusKey));
assert.equal(successors.length,3);assert.ok(successors.every(q=>!otherIds.has(q.id)&&!otherStimuli.has(stimulusKey(q))));
// Keep legacy BANK and historical reviewed bytes unchanged; the dedicated Study selector
// receives only the reviewed successor projection. No reserved exam payload is exported.
const data='dist/data/approvedProportions.js',bank='dist/data/questionBank.js';
const replaceOnce=(s,a,b)=>{assert.equal(s.split(a).length,2,'projection drift '+a);return s.replace(a,()=>b);};
const before=readFileSync(data,'utf8');assert.ok(!before.includes('PROPORTIONS_STUDY'));
let bankSource=readFileSync(bank,'utf8');
bankSource=replaceOnce(bankSource,'import {APPROVED_PROPORTIONS} from "./approvedProportions.js";','import {APPROVED_PROPORTIONS,PROPORTIONS_STUDY} from "./approvedProportions.js";');
bankSource=replaceOnce(bankSource,'const pool=APPROVED_PROPORTIONS.filter(q=>q.level===level)','const pool=PROPORTIONS_STUDY.filter(q=>q.level===level)');
writeFileSync(data,before+'\nexport const PROPORTIONS_STUDY='+JSON.stringify(study)+';\n');
writeFileSync(bank,bankSource);
const bundle={...prepareArithmeticTeacherBundle(study),checkout,access:'PUBLIC_TEMPORARY_TEACHER_REVIEW'};
validateTeacherBundle(bundle);
assert.equal(bundle.rows.length,792);
const out='dist/revision-docente-publica.json';
writeFileSync(out,JSON.stringify(bundle)+'\n',{flag:'wx'});
assert.deepEqual(JSON.parse(readFileSync(out,'utf8')),JSON.parse(JSON.stringify(bundle)));
console.log('ADM_TEACHER_PUBLIC_TEMPORARY '+JSON.stringify({checkout,rows:bundle.rows.length,new_pass:0,native_admission:false}));
