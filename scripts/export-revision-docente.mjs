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
import {validateTeacherBundle,EXPANDED_TEACHER_PROFILE,ARITHMETIC_TEACHER_PROFILE} from '../src/revision-docente.js';
import {createHash} from 'node:crypto';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {percentagesR207Candidates} from '../data/percentagesR207Candidates.js';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {stimulusKey} from '../src/certification/identity.js';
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

// Reuse the adjudicated PR-07 payloads; owner's current publication instruction authorizes
// these exact proposed Study substitutions, not the 24 reserved exam keys.
const pr07Successors=[
  {
    "predecessor": "adm-r169-proporciones-basico-0-9",
    "predecessor_visible_sha256": "35362b265d55d7e020aaeb200f75395f588f2f47f2d4bd891d84bd8e2b91ebf9",
    "candidate": {
      "id": "adm-estudio-proporciones-basico-pago-entrega",
      "bankRole": "estudio",
      "area": "matematicas",
      "topic": "Aritmética",
      "subtopic": "Proporciones",
      "level": "basico",
      "objective": "PR-07",
      "familyId": "estudio-pr-pago-entrega",
      "prompt": "Cada carpeta cuesta L 19. Se entregan 14 carpetas y se cobran únicamente 12. ¿Cuántos lempiras indica el recibo por las carpetas?",
      "options": [
        "266",
        "38",
        "247",
        "228"
      ],
      "correct": 3,
      "explanation": "Se paga por 12 carpetas: 12 × 19 = L 228.",
      "wrongExplanation": "Se paga por 12 carpetas: 12 × 19 = L 228.",
      "optionExplanations": {
        "0": "Se cobró todo lo entregado. Se paga por 12 carpetas: 12 × 19 = L 228.",
        "1": "Se dio el valor de las dos carpetas gratuitas. Se paga por 12 carpetas: 12 × 19 = L 228.",
        "2": "Se cobraron trece carpetas. Se paga por 12 carpetas: 12 × 19 = L 228.",
        "3": "Se paga por 12 carpetas: 12 × 19 = L 228."
      },
      "source": "Autoría ADM. Guía PRE-U UNAH 2026, p. impresa 6 (proporcionalidad y porcentaje) y p. impresa 54, reactivo 26 (referencia de forma: situación, relación y cuatro alternativas numéricas).",
      "anchorPrintedPage": 6,
      "bankVersion": 1,
      "candidateOnly": true,
      "reviewStatus": "REVIEW",
      "semantic_status": "REVIEW"
    }
  },
  {
    "predecessor": "adm-r169-proporciones-intermedio-1-9",
    "predecessor_visible_sha256": "51fb41476a24f283953c318792d4a520bb4cfcf49c64a369851dbcdf5e4f3e03",
    "candidate": {
      "id": "adm-estudio-proporciones-intermedio-precio-unitario-rebajado",
      "bankRole": "estudio",
      "area": "matematicas",
      "topic": "Aritmética",
      "subtopic": "Proporciones",
      "level": "intermedio",
      "objective": "PR-07",
      "familyId": "estudio-pr-precio-unitario-rebajado",
      "prompt": "Tres cuadernos iguales cuestan L 144. Para un pedido de 9, cada cuaderno se vende con una rebaja del 25 %. ¿Cuántos lempiras se pagan?",
      "options": [
        "432",
        "108",
        "407",
        "324"
      ],
      "correct": 3,
      "explanation": "El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324.",
      "wrongExplanation": "El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324.",
      "optionExplanations": {
        "0": "Se usó el precio sin rebaja. El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324.",
        "1": "Se calculó únicamente el descuento total. El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324.",
        "2": "Se restaron veinticinco lempiras al pedido completo. El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324.",
        "3": "El precio original por cuaderno es 144 ÷ 3 = L 48. Con rebaja es 48 × 0,75 = L 36; nueve cuestan L 324."
      },
      "source": "Autoría ADM. Guía PRE-U UNAH 2026, p. impresa 6 (proporcionalidad y porcentaje) y p. impresa 54, reactivo 26 (referencia de forma: situación, relación y cuatro alternativas numéricas).",
      "anchorPrintedPage": 6,
      "bankVersion": 1,
      "candidateOnly": true,
      "reviewStatus": "REVIEW",
      "semantic_status": "REVIEW"
    }
  },
  {
    "predecessor": "adm-r169-proporciones-avanzado-2-9",
    "predecessor_visible_sha256": "4a5883641a253476594ba938ba8c4af3d49f41852ce82b7119daf67a925aa7ff",
    "candidate": {
      "id": "adm-estudio-proporciones-avanzado-bonificacion-y-rebaja",
      "bankRole": "estudio",
      "area": "matematicas",
      "topic": "Aritmética",
      "subtopic": "Proporciones",
      "level": "avanzado",
      "objective": "PR-07",
      "familyId": "estudio-pr-bonificacion-y-rebaja",
      "prompt": "Un paquete de 4 lámparas idénticas tiene un precio ordinario de L 360. En un lote de 18 lámparas se bonifican 3 y se rebaja el 10 % del precio unitario de las restantes. ¿Cuántos lempiras se pagan por el lote?",
      "options": [
        "1458",
        "1350",
        "405",
        "1215"
      ],
      "correct": 3,
      "explanation": "El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215.",
      "wrongExplanation": "El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215.",
      "optionExplanations": {
        "0": "Se rebajó el precio pero se cobraron dieciocho unidades. El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215.",
        "1": "Se excluyeron las tres unidades sin aplicar la rebaja. El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215.",
        "2": "Se dio el ahorro total respecto al precio ordinario de las dieciocho lámparas. El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215.",
        "3": "El precio por unidad es L 90. Se cobran 15 lámparas a 90 × 0,90 = L 81; el importe es L 1.215."
      },
      "source": "Autoría ADM. Guía PRE-U UNAH 2026, p. impresa 6 (proporcionalidad y porcentaje) y p. impresa 54, reactivo 26 (referencia de forma: situación, relación y cuatro alternativas numéricas).",
      "anchorPrintedPage": 6,
      "bankVersion": 1,
      "candidateOnly": true,
      "reviewStatus": "REVIEW",
      "semantic_status": "REVIEW"
    }
  }
];
const rawHash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
export function projectProportionsStudy(original,segment=readNativeAdmissionSegment('MATEMATICAS-01-PROPORCIONES','estudio')){
 assert.equal(original.length,150);assert.equal(segment.records.length,3);
 const byId=new Map(segment.records.map(r=>[r.id,r]));
 const retired=new Map(),ids=new Set(original.map(q=>q.id)),stimuli=new Set(original.map(stimulusKey));
 for(const {predecessor,predecessor_visible_sha256,candidate} of pr07Successors){
  const old=original.find(q=>q.id===predecessor),decision=byId.get(candidate.id);
  assert.ok(old&&decision&&old.level===candidate.level&&!retired.has(predecessor));
  assert.equal(rawHash(old),predecessor_visible_sha256);
  assert.equal(decision.proposed_replacement_id,predecessor);
  assert.equal(decision.reviewed_content_hash,digest(candidate));
  assert.equal(decision.criteria_scores,'33333333');assert.equal(decision.oracle_status,'VERIFIED');
  assert.equal(decision.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(decision.semantic_status,'REVIEW');
  const {candidateOnly,reviewStatus,semantic_status,...live}=candidate;
  assert.equal(digest(live),decision.proposed_live_content_hash);
  assert.ok(!ids.has(live.id)&&!stimuli.has(stimulusKey(live)));
  ids.add(live.id);stimuli.add(stimulusKey(live));retired.set(predecessor,live);
 }
 const study=original.map(q=>retired.get(q.id)??q);
 assert.equal(new Set(study.map(q=>q.id)).size,150);
 for(const level of ['basico','intermedio','avanzado'])assert.equal(study.filter(q=>q.level===level).length,50);
 return study;
}
export function projectProportionsStudySources(bankSource,uiSource){
 const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Proporciones Study projection source drift '+a);return s.replace(a,()=>b);};
 const entry='export function nextStudy({area,topic,subtopic,level,history=[]}){';
 const oldPool='const pool=APPROVED_PROPORTIONS.filter(q=>q.level===level),used=new Set(history),remaining=pool.filter(q=>!used.has(q.id)),counts=new Map();';
 let bank=once(bankSource,'import {APPROVED_PROPORTIONS} from "./approvedProportions.js";','import {APPROVED_PROPORTIONS,PROPORTIONS_STUDY} from "./approvedProportions.js";');
 bank=once(bank,oldPool,'const pool=PROPORTIONS_STUDY.filter(q=>q.level===level),used=new Set(history),remaining=proportionsStudyAvailability({area,topic,subtopic,level},history),counts=new Map();');
 bank=once(bank,entry,'export function proportionsStudyAvailability({area,topic,subtopic,level},history=[]){\n if(area!=="matematicas"||topic!=="Aritmética"||subtopic!=="Proporciones")return null;\n const used=new Set(history);return PROPORTIONS_STUDY.filter(q=>q.level===level&&!used.has(q.id));\n}\n'+entry);
 // Preserve the anchors consumed later by publishCellStudyPages. Both scopes
 // use their actual remaining inventory, not the shared legacy BANK count.
 let ui=once(uiSource,'nextStudy,validateBank','nextStudy,validateBank,proportionsStudyAvailability');
 ui=once(ui,'function studySetup(){','function studySetup(){const proportionsAvailable=proportionsStudyAvailability(study,state.studySeen);');
 const hint='📚 ${count} preguntas disponibles para esta combinación. Las no contestadas tendrán prioridad.';
 ui=once(ui,'<div class="hint">'+hint+'</div>','<div class="hint">${proportionsAvailable!==null ? (proportionsAvailable.length===1 ? "📚 1 pregunta inédita de Proporciones disponible." : proportionsAvailable.length ? `📚 ${proportionsAvailable.length} preguntas inéditas de Proporciones disponibles.` : "No hay más preguntas inéditas de Proporciones disponibles en este nivel.") : `'+hint+'`}</div>');
 ui=once(ui,'data-action="start-study" ${count===0?\'disabled\':\'\'}','data-action="start-study" ${(proportionsAvailable?.length??count)===0?\'disabled\':\'\'}');
 return {bank,ui};
}

export function prepareArithmeticTeacherBundle(study=projectProportionsStudy(prepareProportions().records.map(r=>r.live))){
 const existing=preparePublicTeacherBundle();
 const project=(q,candidate_only=false)=>({id:q.id,hash:digest(q),subtopic:q.subtopic,role:'estudio',level:q.level,objective:q.objective??q.familyId??q.subtopic,prompt:q.prompt,options:q.options,correct:q.correct,explanation:q.explanation,optionExplanations:q.optionExplanations??{},review_status:'REVIEW_DOCENTE',...(candidate_only?{candidate_only:true}:{})});
 const candidates=[...fractionsR208Candidates,...percentagesR207Candidates];
 assert.equal(candidates.length,300);
 assert.ok(candidates.every(q=>q.candidateOnly===true&&q.reviewStatus==='REVIEW'));
 const other=existing.rows.filter(q=>q.subtopic!=='Proporciones');
 return validateTeacherBundle({...existing,profile:ARITHMETIC_TEACHER_PROFILE,rows:[...other,...study.map(q=>project(q)),...candidates.map(q=>project(q,true))]});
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
