// Local, non-publishing teacher package. No change to native admission or public dist.
import assert from 'node:assert/strict';
import {writeFileSync,realpathSync} from 'node:fs';
import {dirname,resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {projectOperationsV111FormRepairs,repairOperationsV111AdvancedExam} from '../qa/certification/operations-uni-procedure-links.mjs';
import {projectCellV111DistractorRepairs} from '../qa/certification/cell-v111-distractor-repairs.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {validateTeacherBundle,EXPANDED_TEACHER_PROFILE} from '../src/revision-docente.js';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
// These are the 19 exact affected identities from executed run 48046532537,
// job 147409034360. This is a selection for review, not a new A-H decision.
const affected=new Map([
  [
    "adm-study-op-c09-basico-op-03-1",
    "8be04d1947a6205283c246805737ffd286788271f12101fa52ff79d2dc18ad90"
  ],
  [
    "adm-study-op-c09-basico-op-03-2",
    "306684a72282196fc7ded8489e3a403f7920dd828866af141b4fcdc505bb234d"
  ],
  [
    "adm-study-op-c09-basico-op-03-3",
    "f1126b8106337411b952038d2ce72d9073aba599957a6809dc3842a90a575ad7"
  ],
  [
    "adm-study-op-c09-basico-op-03-4",
    "f3855c8f7303ba078c6ad90545aca899ae56521de70dbd121ec22fa075754bf4"
  ],
  [
    "adm-study-op-c09-basico-op-03-5",
    "463be9fdb1bff0a62569d6796918c217c2a4ee0f9ecba4aee1006cd3bf3a0272"
  ],
  [
    "adm-study-op-c09-intermedio-op-03-1",
    "c45157023d9d9fcf9b5538440495eb767bf52442dc9aa226c8d4c424e6dcde0d"
  ],
  [
    "adm-study-op-c09-intermedio-op-03-2",
    "116d9a88bae8935b58466e47ece370c5341c06efb972f4ac242bc3dfa92fde3e"
  ],
  [
    "adm-study-op-c09-intermedio-op-03-3",
    "e1845d277b5b21aeddc2c0645157d3669a2b47b1a4b1477b3427deb803e33e12"
  ],
  [
    "adm-study-op-c09-intermedio-op-03-4",
    "a218b636a32bfffce409eab2c94d022d2b16666c726498e5a3e5b71e16edf260"
  ],
  [
    "adm-study-op-c09-intermedio-op-03-5",
    "e249befc93286788187d88dd917b8247e62735195ed849837a0b08dd4a00869b"
  ],
  [
    "adm-study-op-c09-avanzado-op-03-1",
    "8eca8985310144ae5851a3d9b1915e3d8fb6a186ba2b704b7d5b1e9d319ccda9"
  ],
  [
    "adm-study-op-c09-avanzado-op-03-2",
    "cabc001a56b62ac81191007c3fd1732445a41668dd84bdd3a58e3902cbe38c03"
  ],
  [
    "adm-study-op-c09-avanzado-op-03-3",
    "69573ce6d0ef2fe45f8a5ed0f4bbbffa82158051cdc8d5746ae39bbcae641de9"
  ],
  [
    "adm-study-op-c09-avanzado-op-03-4",
    "4cbd0aeb2c1aad01eed4bd4d318d9e4c0f57b26768bb665421d8aefe86cdd708"
  ],
  [
    "adm-study-op-c09-avanzado-op-03-5",
    "557dc485a2500f2271b2070b76749ce550a31d8bfc4d54134d69378af3d07a21"
  ],
  [
    "adm-sim-exam-operaciones-basico-06",
    "b8b028bd0d743dd1d9e2fc0df71b1ec62d5b8d50300802edf67da36479a190ad"
  ],
  [
    "adm-sim-exam-operaciones-intermedio-06",
    "ac0c7c8c84deea7dc5d946428063f12748debc246b4edcb55050aa4d8145c17b"
  ],
  [
    "adm-sim-exam-operaciones-avanzado-05",
    "10af1097dcd5e1f729674a4624bb086fb05ed18514b316bee750638e1632cce5"
  ],
  [
    "adm-sim-exam-operaciones-avanzado-06",
    "efe5d54e3d4be2a73a177b13c520e8c583f7754ef33862000bb0d3ec9f8d8548"
  ]
]);
export function prepareTeacherBundle(){
 const historical=[...prepareStudyC09Publication().bank,...prepareExclusivePublication().bank];
 assert.equal(historical.length,174);
 const impact={records:historical.map(q=>({id:q.id,content_hash:affected.get(q.id)??digest(q),pending:affected.has(q.id)?['H']:[]}))};
 const p=projectOperationsV111FormRepairs({bank:historical,impact});
 const operations=repairOperationsV111AdvancedExam({projection:p}).rows;
 const cell=projectCellV111DistractorRepairs().rows;
 const rows=[...operations,...cell].map(q=>({id:q.id,hash:digest(q),subtopic:q.subtopic,role:q.bankRole??'estudio',level:q.level,objective:q.objective,prompt:q.prompt,options:q.options,correct:q.correct,explanation:q.explanation,optionExplanations:q.optionExplanations??{},review_status:'REVIEW_DOCENTE'}));
 const bundle={schema:'ADM_TEACHER_REVIEW_1',authority:'LOCAL_REVIEW_ONLY_NO_ADMISSION',rows};
 validateTeacherBundle(bundle);
 return bundle;
}
// Reuse exact previously reviewed and published native Study payload; never add
// these rows to the exclusive Simulacro bank or create a new semantic decision.
export function preparePublicTeacherBundle(){
 const original=prepareTeacherBundle();
 const reviewed=prepareProportions().records;
 assert.equal(reviewed.length,150);
 const proportions=reviewed.map(r=>{
  const q=r.live;
  assert.equal(q.subtopic,'Proporciones');
  assert.equal(digest(q),r.live_content_hash);
  assert.equal(r.pending.length,0);
  assert.equal(r.oracle_status,'VERIFIED');
  return {id:q.id,hash:r.live_content_hash,subtopic:q.subtopic,role:'estudio',level:q.level,objective:q.objective??q.skill??'Proporciones',prompt:q.prompt,options:q.options,correct:q.correct,explanation:q.explanation,optionExplanations:q.optionExplanations??{},review_status:'REVIEW_DOCENTE'};
 });
 return validateTeacherBundle({...original,profile:EXPANDED_TEACHER_PROFILE,rows:[...original.rows,...proportions]});
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const target=process.argv[2];assert.ok(target,'Uso: node scripts/export-revision-docente.mjs ../adm-revision-docente.json');
 const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
 const folder=realpathSync(dirname(resolve(target))),rel=relative(root,folder);
 assert.ok(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\')||isAbsolute(rel),'Guardar exclusivamente fuera del repositorio y de dist');
 const data=prepareTeacherBundle();
 data.checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 assert.match(data.checkout,/^[a-f0-9]{40}$/);
 writeFileSync(resolve(folder,resolve(target).split(/[\\/]/).at(-1)),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ADM_REVIEW_LOCAL '+JSON.stringify({rows:data.rows.length,checkout:data.checkout,publication_authorized:false,new_pass:0}));
}
