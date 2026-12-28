// Proyección de revisión de identidades existentes. Sin exportación al banco.
import assert from 'node:assert/strict';
import {BANK} from '../../data/questionBank.js';
import {digest} from './incremental-index.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';
import {stimulusKey} from '../../src/certification/identity.js';

// Guía PRE-U UNAH 2026, pp. 6 y 13. Correspondencia propuesta con el plan
// ESPANOL-01 de Play. PC, PF y decisiones individuales siguen pendientes.
const pins = {
  "espanol-basico-0": [
    "64476a511438dfefecf304fd84cfb0b3bbf4c8045eb9708363e01f219ed55073",
    "ff94db2275fcda9e9e096730ad51480b53be3a56f376bc8e7902ee86b92067ae"
  ],
  "espanol-basico-1": [
    "b2f63b40eb1980603162f9a73da38c75a046165a9e8ed00050e4ff5786339450",
    "8d7ac71413cfc40acff6db1adda27893d4ef34a1008028db1c6f8c14e1a9a5d2"
  ],
  "espanol-basico-2": [
    "1903bbb15601f295ea4133da9e81daede2e6957abcfba005bd1240070c787445",
    "b9f7c10373a1f170f656ed331d16dc5df4ede859180cdad5c4ea5a3e4af22e5d"
  ],
  "espanol-basico-3": [
    "3a607ddbd26e22f2b7cc00d59df9e5a7cfed677b65f2727b1e106fffeed0778e",
    "1931cb613090e75556815da5452675b0fa80db9b7a5b8f061e57c4ceda4dcd0a"
  ],
  "reading-original-basico-0-0": [
    "659a41a5a6003321819d89ce60d4c4afeffef6ca3d07b85320c0aff472d3a437",
    "8a82851f9be5ae1d53f0b5db7eb81888ba288d91ac0f8f32d4b70df6be7d2b42"
  ],
  "reading-original-basico-1-0": [
    "c0ff699e56738ec8dc4734615bf4fcb028b3bca15f90fcb6acd8873760d00cf3",
    "5f67fac673d1eed52d0ec0aa0aaa2753675f2848668745a37924eb7ba6611dd5"
  ],
  "reading-original-basico-2-0": [
    "70bfe435c61da5e99941e390439453a17e209e8e7389df3d019914a11f6c1b6f",
    "64e911e33fc727fc82bc18663d642033bef78de271480b1ecdcca5b179d00d63"
  ],
  "reading-original-intermedio-5-0": [
    "14fb1aab6f9b62e4b0e756640fadc8e8546c916be33cbd61e23c9a8091a7e435",
    "6fe4a71f1e858e9ce4343a06a3f34698df861403d68b363c7ad26de53a066d83"
  ]
};
// Tres interpretaciones parciales o no sustentadas por estímulo.
const errors = {
 'espanol-basico-0': [
  ['Los vecinos celebraron la recuperación del parque local','Recuperar el parque era el propósito. El enunciado no informa que se haya logrado.'],
  ['Numerosos visitantes acudieron al parque durante la jornada','La plaza fue el punto de reunión y los asistentes participaron en la siembra.'],
  ['La comunidad transformó una plaza en parque','La plaza y el parque son lugares mencionados con funciones distintas.']],
 'espanol-basico-1': [
  ['La campaña estudiantil logró reducir los residuos plásticos','Se presenta una meta. Para afirmar que se alcanzó haría falta medir la reducción.'],
  ['El colegio organizó una campaña para aumentar el reciclaje de sus alumnos','La iniciativa se atribuye al grupo estudiantil y no se especifica el reciclaje como método.'],
  ['Un grupo de estudiantes midió los residuos de plástico que genera su colegio','La acción descrita fue organizar una campaña. No se menciona una medición.']],
 'espanol-basico-2': [
  ['Las familias inauguraron la biblioteca comunitaria meses después','Abrir la biblioteca era el objetivo. La inauguración no se confirma.'],
  ['Una biblioteca repartió sus libros entre las familias del barrio','Las familias reunieron los libros. La entrega en sentido inverso no aparece.'],
  ['Las familias ampliaron sus propias bibliotecas','El destino previsto era una biblioteca comunal.']],
 'espanol-basico-3': [
  ['Atender en clase facilita dormir más horas','La opción invierte la relación que examinó la investigación.'],
  ['Dormir suficiente garantiza mejores calificaciones escolares','Se estudió la atención. Las notas quedan fuera del resultado.'],
  ['El estudio fijó un horario de sueño para cada alumno','El hallazgo describe un beneficio y no prescribe un horario individual.']],
 'reading-original-basico-0-0': [
  ['Los vecinos cuantificaron el aprendizaje individual','La coordinadora explica por qué aún no pueden cuantificar ese aprendizaje.'],
  ['El aumento de préstamos motivó la ampliación del horario','El aumento se registró después de la ampliación.'],
  ['Los estudiantes entrevistaron a los vecinos de Los Pinos','La entrevista fue un paso del proyecto y deja fuera el cambio de horario.']],
 'reading-original-basico-1-0': [
  ['Un estudio del consumo de agua escolar','Mantener el agua constante era un control del cultivo.'],
  ['Una comparación entre suelos','Los docentes pidieron mantener constante el tipo de tierra.'],
  ['Un registro de iluminación solar','Los estudiantes señalaron ese dato como necesario para comparar resultados.']],
 'reading-original-basico-2-0': [
  ['Conocer las preferencias musicales de la región','La música forma parte del programa y no se describe una encuesta.'],
  ['Medir la participación del público','La asistencia es un dato de la primera semana y no abarca el programa.'],
  ['Preparar una exposición de relatos familiares','Los relatos se comparten en encuentros. Las exposiciones tratan las tradiciones regionales.']],
 'reading-original-intermedio-5-0': [
  ['Preferir la versión con más testimonios','El equipo buscó documentos de la época en vez de contar versiones.'],
  ['Publicar fechas controvertidas como definitivas','La exposición distingue lo confirmado de lo que sigue en estudio.'],
  ['Descartar testimonios orales discrepantes','La discrepancia motivó la consulta de otras fuentes antes de descartar testimonios.']]
};

// Isolated successors. The M2 browser evidence belongs only to the original
// projections. Keep the stimulus, operation and error-specific explanations.
const contrasts={
 'espanol-basico-2':{
  options:['Las familias inauguraron la biblioteca comunal','La biblioteca repartió libros entre familias','Las familias ampliaron sus bibliotecas privadas'],
  explanation:'Las familias reunieron libros con un fin común. El texto explica para qué lo hicieron, sin confirmar que la biblioteca ya esté abierta.'
 },
 'espanol-basico-3':{
  options:['Prestar atención en las clases ayuda a dormir más horas','Dormir suficientes horas permite obtener mejores notas en clase','La investigación propone horarios de sueño para cada estudiante'],
  explanation:'El hallazgo relaciona el descanso suficiente con una mejor atención en clase. Para resumirlo hay que conservar la dirección de esa relación y el efecto estudiado.'
 },
 'reading-original-basico-0-0':{
  options:['Los vecinos midieron cuánto aprendió cada visitante de la biblioteca','El aumento de préstamos llevó a los vecinos a ampliar el horario','Los estudiantes entrevistaron a los vecinos del barrio Los Pinos']
 },
 'reading-original-intermedio-5-0':{
  options:['Priorizar la versión mayoritaria','Confirmar fechas todavía discutidas','Excluir testimonios orales contradictorios'],
  explanation:'El museo comparó los relatos con documentos de la época. Al distinguir lo confirmado de lo que seguía en estudio, hizo explícitos los límites de la evidencia.'
 }
};
// Keep M2 and the four contrast witnesses immutable. One alternative per
// affected item ties both lengths without changing the misconception.
const balancedOptions={
 'espanol-basico-3':{index:0,text:'Prestar atención favorece el descanso del escolar'},
 'reading-original-intermedio-5-0':{index:2,text:'Descartar los testimonios orales discrepantes'}
};
function distractors(id,contrast,balanced){
 const patch=balanced&&balancedOptions[id];
 if(patch)return errors[id].map(([text,reason],i)=>[i===patch.index?patch.text:text,reason]);
 const edit=contrast&&contrasts[id];
 return edit?errors[id].map(([,reason],i)=>[edit.options[i],reason]):errors[id];
}

function signal(q){
 const sizes=q.options.map(x=>x.trim().length);
 const unique=n=>sizes.filter(k=>k===n).length===1&&sizes[q.correct]===n;
 return {longest:unique(Math.max(...sizes)),shortest:unique(Math.min(...sizes))};
}

export function projectMainIdeas(bank=BANK,{contrast=false,balanced=false}={}){
 assert.ok(!(contrast&&balanced),'mixed projection');
 const originals=contrast||balanced?new Map(projectMainIdeas(bank).map(r=>[r.id,r.candidate_digest])):null;
 return Object.entries(pins).map(([id,[prior,private_hash]])=>{
  const matches=bank.filter(q=>q.id===id);
  assert.equal(matches.length,1,'inventory drift');
  const [original]=matches;
  assert.equal(digest(original),prior,'predecessor drift');
  const q=structuredClone(original);
  if(!q.passage)q.prompt+=' ¿Qué opción expresa mejor la idea principal del enunciado?';
  if(id==='espanol-basico-0'){
   q.options[q.correct]='Los vecinos sembraron árboles para recuperar un parque';
   q.explanation='La acción principal fue sembrar árboles para recuperar el parque. La recuperación era el propósito de los vecinos y el texto no informa su resultado.';
  }
  const edit=contrast&&contrasts[id];
  if(edit?.explanation)q.explanation=edit.explanation;
  const choices=distractors(id,contrast,balanced);
  Object.assign(q,{candidateOnly:true,semantic_status:'REVIEW',reviewStatus:'REVIEW',wrongExplanation:q.explanation,optionExplanations:{}});
  const before=signal(q);
  const stimulus=stimulusKey(q);
  let n=0;
  for(let i=0;i<4;i++){
   if(i===q.correct){q.optionExplanations[i]=q.explanation;continue;}
   const [option,feedback]=choices[n++];
   q.options[i]=option;
   q.optionExplanations[i]=feedback+' '+q.explanation;
  }
  assert.equal(stimulusKey(q),stimulus);
  assert.equal(bank.filter(x=>x.id!==id&&stimulusKey(x)===stimulusKey(q)).length,0);
  return {id,prior,private_hash,objective:q.passage?'IP-02':'IP-01',before,after:verifyMainIdea(q,{contrast,balanced}),...(edit||balanced&&balancedOptions[id]?{previous_candidate_digest:originals.get(id)}:{}),candidate_digest:digest(q),candidate:q};
 });
}

export function verifyMainIdea(q,{contrast=false,balanced=false}={}){
 assert.ok(Object.hasOwn(errors,q.id)&&q.candidateOnly===true&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW','scope drift');
 assert.equal(q.options.length,4);
 assert.equal(new Set(q.options.map(s=>s.trim())).size,4,'duplicate option');
 for(const [text,reason] of distractors(q.id,contrast,balanced)){
  const i=q.options.indexOf(text);
  assert.ok(i>=0&&i!==q.correct,'distractor drift');
  assert.equal(distinctOptionFeedback(q,i),reason,'feedback drift');
 }
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 return signal(q);
}

// Reconciliar M2 contra la proyección equilibrada, sin exponerla al banco.
// El recibo histórico conserva su propia redacción y sus ocho huellas.
import {createHash} from 'node:crypto';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
export function reconcileMainIdeaStudy(receipt,bank=BANK){
 const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const only=(rows,id)=>{
  const matches=rows.filter(x=>x.id===id);
  assert.equal(matches.length,1,'identidad no única '+id);
  return matches[0];
 };
 assert.equal(receipt.criteria_revision,'7.11');
 assert.equal(receipt.records.length,8);
 const seeds=projectMainIdeas(bank);
 return projectMainIdeas(bank,{balanced:true}).map(row=>{
  const {id,candidate:q,objective}=row;
  const prior=only(receipt.records,id),seed=only(seeds,id);
  assert.equal(prior.prior_hash,row.prior);
  assert.equal(prior.content_sha256,seed.candidate_digest);
  assert.equal(prior.private_hash,row.private_hash);
  assert.equal(prior.level,q.level);
  assert.equal(prior.objective,objective);
  assert.equal(prior.pc.lesson,objective==='IP-01'?'IP-A1':'IP-A2');
  assert.equal(prior.pf.status,'STRUCTURAL_MATCH_DOCUMENTED_NOT_PSYCHOMETRIC');
  const changed=seed.candidate_digest!==row.candidate_digest;
  const source=changed?'balanced_observation':'ci_observation';
  const h=receipt.h_evidence[source],observed=only(h.records,id);
  if(changed){
   const pin=only(h.candidates,id);
   assert.equal(pin.candidate_digest,row.candidate_digest);
   assert.equal(pin.browser_content_hash,sha(q));
   assert.equal(pin.prior,row.prior);
   assert.equal(row.previous_candidate_digest,prior.content_sha256);
   const delta=q.options.filter((s,i)=>s!==seed.candidate.options[i]);
   assert.deepEqual(delta,[balancedOptions[id].text]);
   assert.equal(q.options[q.correct],seed.candidate.options[seed.candidate.correct]);
  }
  assert.equal(observed.content_hash,sha(q),'H ajena '+id);
  assert.equal(observed.H_status,'BROWSER_SUBCHECK_EXECUTED');
  assert.equal(observed.study_paths,4);
  assert.equal(observed.exam_review_paths,4);
  assert.deepEqual(observed.checks,['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback']);
  const criteria={};
  for(const k of 'ABCDEFGH'){
   const c=prior.criteria[k];
   assert.ok(c.evidence_ref&&c.reason.trim());
   criteria[k]={...c,evidence:[c.evidence_ref]};
  }
  // La prueba aislada de escritorio acredita recorridos, no H completo.
  // Reexaminar C y E para las dos alternativas sustituidas.
  if(changed){
   const reason=id==='espanol-basico-3'
    ?'La alternativa convierte la atención en causa del descanso. El enunciado establece la dirección inversa.'
    :'Descartar los testimonios elimina la discrepancia que origina la verificación documental del museo.';
   const option=balancedOptions[id].text;
   const feedback=distinctOptionFeedback(q,q.options.indexOf(option));
   assert.equal(feedback,errors[id][balancedOptions[id].index][1]);
   for(const k of ['C','E'])criteria[k]={status:'ASSESSED_SUFFICIENT',score:3,
    reason:k==='C'?reason:feedback+' '+reason,evidence:[row.candidate_digest,observed.content_hash]};
  }
  const staleCriteria=['H'];
  return {id,objective,level:q.level,prior:row.prior,predecessor:seed.candidate_digest,
   content_sha256:row.candidate_digest,source,revision_ce:changed?{C:criteria.C,E:criteria.E}:null,browser_sha256:observed.content_hash,
   transfer:objective==='IP-01'?'IP-T1':'IP-T2',
   ...decideNativeDossier({id,criteria},{staleCriteria})};
 });
}
