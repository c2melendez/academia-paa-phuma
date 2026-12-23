// Owner-authorized temporary public projection: only explicitly selected teacher-review rows.
// Restore restricted access after teacher certification; never grant native admission.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {prepareArithmeticTeacherBundle,projectProportionsStudy,projectProportionsStudySources} from './export-revision-docente.mjs';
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
const data='dist/data/approvedProportions.js',bank='dist/data/questionBank.js',ui='dist/src/main.js';
const before=readFileSync(data,'utf8');assert.ok(!before.includes('PROPORTIONS_STUDY'));
const sources=projectProportionsStudySources(readFileSync(bank,'utf8'),readFileSync(ui,'utf8'));
writeFileSync(data,before+'\nexport const PROPORTIONS_STUDY='+JSON.stringify(study)+';\n');
writeFileSync(bank,sources.bank);
writeFileSync(ui,sources.ui);
const bundle={...prepareArithmeticTeacherBundle(study),checkout,access:'PUBLIC_TEMPORARY_TEACHER_REVIEW'};
bundle.rows=(await import('../qa/certification/fractions-r208-teacher.mjs')).projectReviewedFractions(bundle).rows;
validateTeacherBundle(bundle);
assert.equal(bundle.rows.length,792);
const out='dist/revision-docente-publica.json';
writeFileSync(out,JSON.stringify(bundle)+'\n',{flag:'wx'});
assert.deepEqual(JSON.parse(readFileSync(out,'utf8')),JSON.parse(JSON.stringify(bundle)));
console.log('ADM_TEACHER_PUBLIC_TEMPORARY '+JSON.stringify({checkout,rows:bundle.rows.length,new_pass:0,native_admission:false}));

// Fracciones practice uses the very same reviewed decisions, never the exam pool.
const {readNativeAdmissionSegment}=await import('../qa/certification/native-admission-segment-current.mjs');
const {reviewedStudy}=await import('../qa/certification/fractions-r208-teacher.mjs');
const {admitFractionStudy,fractionStudySources}=await import('../qa/certification/fractions-r208-practice.mjs');
const {EXCLUSIVE_BANK}=await import('../dist/data/contractualPublished.js');
const {OPERATIONS_STUDY_PUBLISHED}=await import('../dist/data/operationsStudyPublished.js');
const segment=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','estudio');
const live=admitFractionStudy(segment,reviewedStudy(segment),
 bundle.rows.filter(q=>q.subtopic==='Fracciones'&&q.role==='estudio'),
 [...BANK,...study,...OPERATIONS_STUDY_PUBLISHED,...EXCLUSIVE_BANK]);
const projection=fractionStudySources(sources.bank,sources.ui);
writeFileSync('dist/data/fractionsStudyPublished.js','export const FRACTIONS_STUDY='+JSON.stringify(live)+';\n',{flag:'wx'});
writeFileSync(bank,projection.bank);
writeFileSync(ui,projection.ui);
console.log('ADM_R208_PRACTICE',live.length,'individual decisions, publication pending, exam unchanged');
