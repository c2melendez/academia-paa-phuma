// Rebuild the E1 evidence from the published Pages artifact and the Play tree.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {practice,publicFingerprints} from '../qa/certification/private-c09.mjs';
import {publicExam} from '../qa/certification/public-c09.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const [play,pages]=process.argv.slice(2);
const read=p=>readFileSync(resolve(pages,p));
const local=p=>JSON.parse(readFileSync(new URL('../qa/certification/'+p,import.meta.url)));
const checkout='72ecc5753bc3d5f44680b2c46d84a3b057960d0d';
assert.equal(read('revision-docente.txt').toString().trim(),checkout);
const source=read('data/contractualPublished.js').toString().trim().split('\n');
const value=k=>JSON.parse(source.find(l=>l.startsWith('export const '+k+'=')).split(/=(.*)/s)[1].replace(/;$/,''));
const contract=value('CONTRACT');
assert.deepEqual(contract,local('contracts/ADM-SIM-EXAM-001_v1.0.json'));
const exam=value('EXCLUSIVE_BANK').filter(q=>q.subtopic==='Fracciones');
assert.deepEqual(exam,local('fractions-release.json'));
const segment=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','simulacro');
assert.deepEqual(JSON.parse(read('fracciones-simulacro-huellas.json')),publicFingerprints('Fracciones',segment));
const file=resolve(play,'src/lib/rdg/arithmetic-pilots.ts');
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(file)),'8027c60b7217a3d00a16baa2c918d619ca613b6d1d6df3437110ae94460d07cb');
const {FRACTIONS_REVIEW:route}=await import(pathToFileURL(file));
const {link,links,objectives}=practice('Fracciones',{route,source:{plan:segment.source.plan_sha256}},play,pages);
const rows=publicExam(segment,exam,JSON.parse(read('revision-docente-publica.json')).rows,contract,objectives);
// Independent solutions in the order of the pinned public stimuli.
const solutions=[[15,36],[7,12],[63*4,7],[5+7,16],[11-3,11],[8,2*13],[45*2,5],[13-5,18],
 [72-18,72],[5*9-7*6,54],[55*3/5-54*4/9,1],[3*4+5,20],[90*4*2,5*3],[7*16,8],[21*12,7],[5*3,60],
 [120-48-36,120],[21-(56-21-16),56],[60-54,60],[14+15-8,3],[44*7*5,5*2],[5-2,5],[54*20/9-54,1],[15*2,5]];
for(const [i,q] of exam.entries()){
 const [num,den]=solutions[i];
 assert.deepEqual(q.options.filter(o=>{
  const [a,b=1]=o.split('/').map(Number);
  return b>0&&a*den===num*b;
 }),[q.options[q.correct]]);
 const r=segment.records.find(x=>x.id===q.id);
 const ref=links.find(x=>x.objective===q.objective);
 link('Simulacro',q.id,digest(q),q.familyId,q.level,q.objective,ref.lesson,ref.transfer,r.criteria_scores,r.oracle_status);
}
assert.equal(links.length,624);
const coverage=objectives.map(objective=>{
 const group=links.filter(x=>x.objective===objective);
 const profiles=['Juegos','Estudio','Simulacro'].map(bank=>{
  const items=group.filter(x=>x.bank===bank);
  assert.ok(items.length);
  const counts=contract.levels.map(level=>items.filter(x=>(x.level==='principiante'?'basico':x.level)===level).length);
  assert.equal(counts.reduce((a,b)=>a+b),items.length);
  if(bank==='Simulacro')assert.ok(counts.every(Boolean));
  return {bank,counts,families:[...new Set(items.map(x=>x.family))],ids_sha256:digest(items.map(x=>x.id).sort())};
 });
 return {objective,lesson:group[0].lesson,transfer:group[0].transfer,profiles};
});
const assets=Object.fromEntries(['data/contractualPublished.js','data/fractionsStudyPublished.js','revision-docente-publica.json','src/main.js','src/certification/contractualExam.js'].map(p=>[p,sha(read(p))]));
assert.equal(sha(read('data/contractualPublished.js')),'73faa4160d1b4878f694450aebe16c00f1abdaea7c38a457eb6d97e83e52ba8b');
console.log(JSON.stringify({schema:1,authority:'E1_NATIVE_FRACTIONS_C09_GITHUB_PAGES',repository:segment.repository,
 scope:segment.scope,criteria_revision:segment.criteria_revision,decision:'PASS',games:450,study:150,simulacro:24,
 teacher_status:'PENDING',empirical_status:'NOT_RUN',full_exam_enabled:false,
 play:{checkout:'123e1dbd93a7897ef7c1f1e11e436708695b8590',plan_sha256:segment.source.plan_sha256,ci_run:51349081975,
 games_publication:JSON.parse(readFileSync(resolve(play,'qa/certification/rdg/evidence/MATEMATICAS-01-Fracciones-P2-pass.json'))).publication_evidence},
 checkout,ci:{checkout,event:'push',conclusion:'success',run:51379067340,validate_job:158743730311,browser_job:158743731019,bilateral_run:51379067115},
 pages:{marker:checkout,destination:'github-pages',conclusion:'success',run:51381930876,build_job:158753687804,deploy_job:158755231800,
 artifact:17683787305,artifact_sha256:'sha256:b0e228c24aa5f6459941c6fc15394c984b96bae9a962e0eb29e0baac31ad3b44',assets},
 coverage,coverage_index:digest(coverage),links_sha256:digest(links),rows},null,2));
