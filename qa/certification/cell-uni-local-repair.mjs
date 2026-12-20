// Successor candidate only. Neither historical cohort nor admission receipt is rewritten.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectCellCompositionRepair} from './cell-study-composition-repair.mjs';
import {cellStudyCandidates} from '../../data/cellCandidates.js';
import {digest} from './incremental-index.mjs';
import {stimulusKey,auditIdentities} from '../../src/certification/identity.js';
const root=new URL('../../',import.meta.url);
const read=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const studyId='adm-estudio-celula-basico-023',examId='adm-simulacro-celula-basico-004';
export const heldIds=['basico-002','basico-003','basico-004','intermedio-001','intermedio-005','avanzado-003'].map(s=>'adm-simulacro-celula-'+s);
const key='Modificar químicamente una proteína que ya se ha fabricado';
const rationale='La proteína ya existe y recibe una cadena de azúcares durante su paso por el Golgi. En este registro se observa una modificación de la proteína; no se observa su destino ni la fabricación inicial de la cadena de aminoácidos.';
const wrong=[
 ['Fabricar por primera vez la cadena de aminoácidos','La proteína ya estaba fabricada; el registro no describe traducción.'],
 ['Copiar la información del ADN nuclear','No se está observando la copia del material hereditario.'],
 ['Producir ATP mediante respiración aerobia','Añadir azúcares a una proteína no es el proceso de respiración mitocondrial.']
];
let _localRepairCache;
export function projectCellUniLocalRepair(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _localRepairCache) return structuredClone(_localRepairCache);
 let projection = hasProjection ? _opts.projection : undefined;
 const canonical=projectCellCompositionRepair();
 if(projection===undefined)projection=canonical;
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale successor identity '+q.id);
 const prior=read('qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json');
 const next=read('qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json');
 const priorHeld=prior.held.filter(q=>!next.records.some(p=>p.id===q.id));
 assert.deepEqual(priorHeld.map(q=>q.id).sort(),[...heldIds].sort());
 for(const h of priorHeld)assert.equal(digest(by.get(h.id)),h.content_hash,'stale held exam '+h.id);
 const study=by.get(studyId),exam=by.get(examId),original=cellStudyCandidates.find(q=>q.id===studyId);
 assert.equal(digest(study),digest(original),'study predecessor changed');
 assert.equal(study.bankRole,'estudio');assert.equal(exam.bankRole,'simulacro');
 assert.equal(study.objective,'CE-03');assert.equal(exam.objective,'CE-03');assert.equal(study.level,'basico');
 assert.match(study.prompt,/productos ya procesados que se separan según su destino/);
 assert.match(exam.prompt,/destinos diferentes después del procesamiento inicial/);
 assert.equal(study.options[study.correct],'Golgi');assert.equal(exam.options[exam.correct],'Clasificar la carga según su destino');
 const options=wrong.map(x=>x[0]);options.splice(study.correct,0,key);assert.equal(new Set(options).size,4);
 const feedback=new Map(wrong);
 const successor={...study,prompt:'En un modelo, una proteína ya fabricada pasa por el aparato de Golgi. Allí se le une una pequeña cadena de azúcares. ¿Qué función muestra este paso?',options,explanation:rationale,wrongExplanation:rationale,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===key?rationale:feedback.get(o)+' '+rationale])),bankVersion:study.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.equal(successor.options[successor.correct],key);
 assert.equal(successor.candidateOnly,true);assert.equal(successor.semantic_status,'REVIEW');
 assert.notEqual(stimulusKey(successor),stimulusKey(study));assert.notEqual(stimulusKey(successor),stimulusKey(exam));
 const rows=projection.rows.map(q=>q.id===studyId?successor:q);
 const audit=auditIdentities(rows);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 const changes=rows.filter(q=>digest(q)!==digest(by.get(q.id)));assert.deepEqual(changes.map(q=>q.id),[studyId]);
 const reason='El predecesor identifica Golgi por separación de cargas según destino, anticipando la decisión reservada. El sucesor reconoce modificación de una proteína ya fabricada por incorporación de azúcares, sin decidir distribución ni destino. Se conserva CE-03 y nivel básico. La coincidencia curricular con procesamiento químico en nivel avanzado requiere revisión de materialidad, no una prohibición por tema.';
 const local={id:studyId,predecessor_hash:digest(study),content_hash:digest(successor),reserved_peer:{id:examId,content_hash:digest(exam)},reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0};
 const _result={authority:'CELL_UNI_LOCAL_REPAIR_CANDIDATE_NO_PASS',rows,changes:[local],held:priorHeld,summary:{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0},publication_authorized:false};
 if(!hasProjection) _localRepairCache=structuredClone(_result);
 return _result;
}
