import test from 'node:test';
import assert from 'node:assert/strict';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
const all=[...cellStudyCandidates,...cellExamCandidates];
function mutate(index,change){return all.map((q,i)=>i===index?{...q,...change(q)}:q);}
test('all 168 witnesses bind stimulus, scope, and visible alternatives while remaining REVIEW',()=>{
 const rows=verifyCellProposedWitness(all);
 assert.equal(rows.length,168);
 assert.ok(rows.every(r=>r.status==='PROPOSED_WITNESS_AGREES'&&r.semantic_status==='REVIEW'));
});
for(const [name,change,pattern] of [
 ['stimulus',q=>({prompt:q.prompt+' No se sabe si la observación ocurrió.'}),/visible stimulus differs/],
 ['distractor',q=>({options:q.options.map((o,i)=>i===(q.correct+1)%4?'Alternativa alterada':o)}),/visible options differ/],
 ['objective',q=>({objective:q.objective==='CE-01'?'CE-02':'CE-01'}),/objective differs/],
 ['destination',q=>({bankRole:q.bankRole==='estudio'?'simulacro':'estudio'}),/bank role differs/],
 ['level',q=>({level:q.level==='basico'?'avanzado':'basico'}),/level differs/],
 ['subtopic',()=>({subtopic:'Genética'}),/subtopic differs/]
]){
 test('reject altered '+name+' independently in Study and Simulacro',()=>{
  for(const index of [0,150])assert.throws(()=>verifyCellProposedWitness(mutate(index,change)),pattern);
 });
}
test('a legitimate permutation preserves answer identity, a wrong key does not',()=>{
 const reordered=mutate(150,q=>({options:[...q.options].reverse(),correct:3-q.correct}));
 assert.equal(verifyCellProposedWitness(reordered).length,168);
 assert.throws(()=>verifyCellProposedWitness(mutate(150,q=>({correct:(q.correct+1)%4}))),/proposed key differs/);
});

test('all 168 visible answer identities survive every cyclic option permutation',()=>{
 for(let shift=1;shift<4;shift++){
  const rotated=all.map(q=>({...q,options:q.options.slice(shift).concat(q.options.slice(0,shift)),correct:(q.correct-shift+4)%4}));
  const observed=verifyCellProposedWitness(rotated);
  assert.equal(observed.length,168);
  assert.ok(observed.every((w,i)=>rotated[i].options[rotated[i].correct]===w.expected_answer&&w.semantic_status==='REVIEW'));
 }
});
test('duplicate alternative and substitution of a visible case fail closed',()=>{
 for(const i of [49,99,149,155,161,167]){
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({options:q.options.map((o,j)=>j===(q.correct+1)%4?q.options[q.correct]:o)}))),/visible options differ/);
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({prompt:all[(i+1)%all.length].prompt}))),/visible stimulus differs/);
 }
});

test('advanced Cell causal control excludes treatment-induced cell death, not merely unequal baseline viability',()=>{
 const index=all.findIndex(q=>q.id==='adm-simulacro-celula-avanzado-001');
 assert.ok(index>=0);
 const q=all[index],w=verifyCellProposedWitness(all)[index];
 assert.equal(w.expected_answer,'Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento');
 assert.match(q.explanation,/viabilidad inicial por sí sola no descarta/);
 assert.throws(()=>verifyCellProposedWitness(mutate(index,q=>({options:q.options.map((s,i)=>i===q.correct?'Comprobar integridad y viabilidad inicial comparables de las células en ambos cultivos':s)}))),/visible options differ/);
});

test('negative nuclear marker requires determining presence OR absence, not presupposing prokaryotic organization',()=>{
 const i=all.findIndex(q=>q.id==='adm-simulacro-celula-avanzado-002');
 assert.ok(i>=0);
 const q=all[i],w=verifyCellProposedWitness(all)[i];
 assert.equal(w.expected_answer,'La organización sigue sin resolverse hasta localizar el genoma y determinar si existe una envoltura nuclear');
 assert.match(q.explanation,/cualquiera de los dos resultados/);
 assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({options:q.options.map((s,j)=>j===q.correct?'La organización sigue sin resolverse hasta localizar el genoma y confirmar ausencia de envoltura':s)}))),/visible options differ/);
});

test('all 168 authored causal explanations remain attached to their visible option, including actual feedback renderer',async()=>{
 const {cellBasic}=await import('../data/cellStudyBasicDesigns.js');
 const {cellIntermediate}=await import('../data/cellStudyIntermediateDesigns.js');
 const {cellAdvanced}=await import('../data/cellStudyAdvancedDesigns.js');
 const {cellExamDesigns}=await import('../data/cellExamDesigns.js');
 const {distinctOptionFeedback}=await import('../src/feedback.js');
 verifyCellProposedWitness(all);
 const expected=new Map();
 for(const [level,groups] of Object.entries({basico:cellBasic,intermedio:cellIntermediate,avanzado:cellAdvanced})){
  groups.forEach(([, ,options,cases],g)=>cases.forEach(([,key,reason],k)=>{
   const id='adm-estudio-celula-'+level+'-'+String(g*5+k+1).padStart(3,'0'),base=reason+' '+options[key][1];
   expected.set(id,{base,byText:new Map(options.map(([label,principle],j)=>[label,j===key?base:principle+' En este caso: '+reason]))});
  }));
 }
 for(const level of ['basico','intermedio','avanzado']){
  cellExamDesigns.filter(r=>r[0]===level).forEach(([, , , ,answer,base,wrong],i)=>{
   expected.set('adm-simulacro-celula-'+level+'-'+String(i+1).padStart(3,'0'),{base,byText:new Map([[answer,base],...wrong.map(([label,reason])=>[label,reason+' '+base])])});
  });
 }
 assert.equal(expected.size,168);
 function check(q){
  const e=expected.get(q.id);
  assert.equal(q.explanation,e.base,'solution binding '+q.id);
  assert.equal(q.wrongExplanation,e.base,'fallback binding '+q.id);
  for(const [j,label] of q.options.entries()){
   const exact=e.byText.get(label);
   assert.equal(q.optionExplanations[j],exact,'option feedback binding '+q.id);
   if(j===q.correct)assert.equal(distinctOptionFeedback(q,j),'');
   else {
    const detail=exact.endsWith(' '+e.base)?exact.slice(0,-e.base.length-1).trim():exact.trim();
    assert.ok(detail.length>0&&detail!==e.base,'distinct causal detail '+q.id);
    assert.equal(distinctOptionFeedback(q,j),detail,'renderer binding '+q.id);
   }
  }
 }
 all.forEach(check);
 for(const q of all){
  const j=(q.correct+1)%4;
  assert.throws(()=>check({...q,optionExplanations:{...q.optionExplanations,[j]:'Incorrecto. Intenta nuevamente.'}}),/option feedback binding/);
  const swapped={...q,optionExplanations:{...q.optionExplanations,[j]:q.optionExplanations[q.correct]}};
  assert.throws(()=>check(swapped),/option feedback binding/);
 }
 console.log('ADM_CELL_E_BINDING '+JSON.stringify({ids:168,option_paths:672,wrong_option_paths:504,mutants:336,authority:'AUTHORING_AND_RENDERER_BINDING_SUBCHECK_ONLY',new_pass:0}));
});

test('native dossiers for the 18 exclusive Cell exam items: case-specific A-F and explicit G/H limits',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createHash}=await import('node:crypto');
 const {buildIndex,digest,fingerprint}=await import('../qa/certification/incremental-index.mjs');
 const {projectDossiers}=await import('../qa/certification/adjudication.mjs');
 const {decideNativeDossier}=await import('../qa/certification/native-dossier-gate.mjs');
 const {checkDependencies}=await import('../qa/certification/check-provenance.mjs');
 const {auditIdentities}=await import('../src/certification/identity.js');
 const {allocateExclusiveSubtopic}=await import('../src/certification/exclusiveSubtopic.js');
 const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const pins={
  'data/cellExamDesigns.js':'43fdc7eebce3f4bd1313f219e58af49c47f92b8d',
  'data/cellCandidates.js':'f0e3673ac76c6740b1aa32451dda9b3b5f3e52e2',
  'qa/certification/cell-proposed-witness.mjs':'f08faa186cea5e948f4e399ac83b365d5d18f8fd',
  'qa/certification/native-dossier-gate.mjs':'c0d21d330514eeae4da1e9c559e5504b2794df6b',
  'qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json':'b26b3e523c7f1bae63496100a7c8799870192a21'
 };
 for(const [p,pin] of Object.entries(pins))assert.equal(blob(readFileSync(p)),pin,'stale review dependency '+p);
 const c=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const scope=c.areas.find(a=>a.id==='naturales').subtopics.find(s=>s.subtopic==='Célula');
 assert.equal(scope.total,18);assert.equal(scope.per_level,6);
 const witness=new Map(verifyCellProposedWitness(all).map(w=>[w.id,w]));
 const reviews={
  basico:[
   ['CE-01','Distingue niveles de organización por delimitación, citoplasma y metabolismo.','Tejido es conjunto; ADN es molécula; saco membranoso aislado es componente subcelular.','Reconocimiento directo de unidad celular.'],
   ['CE-01','Virus acelular depende de maquinaria hospedera; bacteria viable tiene organización celular.','Virus no se divide ni tiene ribosomas; bacteria sí contiene ribosomas y ADN.','Comparación directa de rasgos diagnósticos.'],
   ['CE-02','La bacteria típica carece de núcleo delimitado, no de material genético, ribosomas ni membrana.','Los tres distractores eliminan componentes celulares básicos.','Identificar rasgo no universal.'],
   ['CE-03','La ruta secretora se inicia en ribosomas asociados a RER, continúa por Golgi y vesículas.','Los órdenes incorrectos adelantan clasificación o entrega a la síntesis, o invierten retículo y Golgi.','Relacionar cuatro etapas conocidas; secuencia conceptual directa, no cálculo.'],
   ['CE-03','Celulosa exterior aporta soporte; bicapa interior controla el paso selectivo.','Intercambiar funciones confunde pared y membrana; traducción, almacenamiento y núcleo no son esas cubiertas.','Asociar dos estructuras rotuladas con funciones.'],
   ['CE-04','Modelos típicos de hoja y epitelio tienen membrana y mitocondrias.','Cada distractor incluye pared de celulosa o cloroplastos ausentes en modelo animal.','Reconocer rasgos compartidos en modelos típicos.']
  ],
  intermedio:[
   ['CE-01','Se observa división y conservación de marcas: linaje desde células iniciales.','La marca rastrea y no crea células; color no implica tejido; no demuestra pérdida universal de organización.','Inferir postulado mediante dos evidencias concordantes.'],
   ['CE-02','M y P tienen nucleoide; N tiene envoltura nuclear, sin depender del tamaño.','Las agrupaciones alternativas contradicen nucleoide o envoltura; ADN es común.','Integrar tres registros e ignorar distractor tamaño.'],
   ['CE-03','Medir cadenas nuevas distingue traducción; localizar carga retenida identifica etapa Golgi.','Cromosomas, pared, volumen, color, ADN y oxígeno no discriminan directamente ambas causas.','Seleccionar par de mediciones para separar hipótesis.'],
   ['CE-03','La resistencia evalúa pared y flujo selectivo evalúa membrana.','Ribosomas y diámetro nuclear son ajenos; forma previa no mide efecto posterior.','Elegir plan con dos variables funcionales.'],
   ['CE-04','Raíz con cubierta de celulosa es evidencia de origen vegetal sin pigmentos.','Ribosomas, respiración y ADN son compartidos; no sustentan por sí solos el origen.','Rebatir inferencia mediante evidencia diagnóstica.'],
   ['CE-04','Raíz y músculo poseen mitocondrias; pared vegetal diferencia raíz.','Plantas respiran; pared no sustituye membrana; ausencia de cloroplastos no implica origen animal.','Comparar registros y descartar generalizaciones.']
  ],
  avanzado:[
   ['CE-01','Viabilidad comparable antes y durante medición discrimina destrucción celular como confusor del bloqueo de traducción.','Genoma inicial y tamaño no prueban viabilidad; variar temperatura y nutrientes añade confusores.','Control causal con mediciones temporales y alternativa explicativa.'],
   ['CE-02','La tinción negativa no demuestra ausencia de envoltura; localizar ADN y determinar presencia o ausencia discrimina tipos.','Marcador negativo, ADN y ribosomas no justifican las tres clasificaciones absolutas propuestas.','Evaluar insuficiencia de observación y prueba discriminante sin presuponer resultado.'],
   ['CE-03','La carga ya sintetizada y clasificada no llega a superficie: falla entrega, no fabricación de nuevas cadenas.','Restaurar traducción no garantiza liberar carga; acumulación contradice entrega; pérdida de ADN no está demostrada.','Predecir resultado de restaurar una etapa diferente de la afectada.'],
   ['CE-03','Control 60+20=80; tratamiento 25+20=45; descenso 35 mitocondrial con fijación conservada.','ATP no desaparece, otras vías no disminuyen y el registro no muestra caída a cero de fijación.','Integrar balance de dos vías y variable conservada.'],
   ['CE-04','Rehidratar A puede restaurar turgencia; restaurar transportador B puede recuperar flujo con paredes intactas.','No hay lesión de pared; rehidratar no restaura todo transporte ni crea cloroplastos; B no perdió firmeza.','Doble intervención sobre mecanismos separados, predicción condicional.'],
   ['CE-04','Sin luz cae fijación fotosintética de hoja; respiración puede persistir en ambos tejidos con oxígeno y sustratos.','Pared no confiere fotosíntesis; ausencia de luz no elimina todo ATP ni núcleo.','Predecir efectos distintos en dos tejidos y procesos.']
  ]
 };
 const dep=checkDependencies(),bank=cellExamCandidates,idx=buildIndex(bank,auditIdentities(bank),[],dep);
 const native=projectDossiers(idx,bank,[],dep,{includeR128GH:false});
 const by=new Map(bank.map(q=>[q.id,q]));
 const {reviewCellExamR3G}=await import('../qa/certification/cell-exam-r3-g-review.mjs');
 const gById=new Map(reviewCellExamR3G(bank).map(r=>[r.id,r]));
 const evidencePath='tests/adm-cell-witness-visible.test.js',source_sha256=sha(readFileSync(evidencePath));
 const routePath='qa/certification/evidence/ADM-cell-exam-local-browser.json';
 const route=JSON.parse(readFileSync(routePath));
 assert.equal(route.authority,'LOCAL_CELL_EXAM_BROWSER_OBSERVATION_NO_PASS');
 assert.equal(route.checkout,'b29e39a88653fb1e9d41dee1b03203c8bf7d16b6');
 assert.equal(route.forms,15);
 assert.equal(route.semantic_pass,0);
 const routeRows=new Map(route.records.map(row=>[row.id,row]));
 assert.equal(routeRows.size,18);
 assert.equal(route.records.length,18);
 for(const [path,expected] of Object.entries(route.git_blobs))
  assert.equal(blob(readFileSync(path)),expected,'stale local route observation '+path);
 const rows=native.records.map(d=>{
  const q=by.get(d.id),n=Number(q.id.split('-').at(-1))-1,[objective,answer,contrast,depth]=reviews[q.level][n],w=witness.get(q.id);
  assert.equal(q.objective,objective);assert.equal(w.expected_answer,q.options[q.correct]);assert.equal(q.bankRole,'simulacro');
  assert.equal(d.content_hash,digest(q));assert.equal(new Set(q.options).size,4);
  assert.ok(q.optionExplanations[q.correct]===q.explanation&&q.options.every((_,j)=>q.optionExplanations[j]?.length>20));
  const receipt={source_ref:evidencePath,source_sha256,content_hash:d.content_hash,visible_hash:sha(JSON.stringify(q)),check_hash:fingerprint(q),repository:native.repository,scope:'NATURALES-01',criteria_revision:'7.11',bank_role:'simulacro',review_head:'0affec6d02bfee53db9105c09ee9399758c26a23',review_run:47127010175,review_job:144326079993};
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[receipt],...extra});
  d.criteria.A=full('Guía UNAH PRE-U 2026 p. impresa 7, plan NATURALES-01-R205 '+objective+'; '+answer);
  d.criteria.B=full(answer+' Testigo disciplinar de estímulo y alternativas fijados.',{oracle_status:'VERIFIED'});
  d.criteria.C=full(contrast);
  d.criteria.D=full('Estímulo autosuficiente y cuatro alternativas diferenciadas; '+answer);
  d.criteria.E=full(answer+' '+contrast+'; vinculación de retroalimentación comprobada en CI 47127010175.');
  d.criteria.F=full(depth+' Calibración cualitativa, no psicométrica.');
  const g=gById.get(q.id);assert.equal(g.content_hash,d.content_hash);d.criteria.G=g.criterion;
  const observed=routeRows.get(q.id);
  assert.equal(observed?.visible_sha,sha(JSON.stringify(q)));
  assert.equal(observed.level,q.level);
  assert.equal(observed.fixture_only,true);
  assert.ok(Number.isInteger(observed.form)&&observed.form>=0&&observed.form<5);
  d.criteria.H={status:'PARTIAL',score:null,reason:'Recorrido local del selector contractual con estímulo visible, teclado, estado ARIA y reanudación. Pendiente decisión nativa H.',evidence:[{source_ref:routePath,source_sha256:sha(readFileSync(routePath)),checkout:route.checkout,visible_hash:observed.visible_sha,form:observed.form,fixture_only:true}]};
  return {...d,...decideNativeDossier(d),bank_role:'simulacro'};
 });
 assert.equal(rows.length,18);assert.ok(rows.every(r=>r.decision==='COMPLETE_CRITERIA'&&r.criteria.B.oracle_status==='VERIFIED'));
 assert.equal(rows.filter(r=>r.pending.join('')==='H').length,12);assert.equal(rows.filter(r=>r.pending.join('')==='GH').length,6);
 for(const level of c.levels){
  const pool=bank.filter(q=>q.level===level);
  const preview=allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level},{candidatePreview:true});
  assert.equal(preview.distinct,6);assert.deepEqual(preview.forms.map(f=>f.length),[2,1,1,1,1]);assert.equal(preview.contractual,false);
  assert.throws(()=>allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level}),/Déficit/);
 }
 console.log('ADM_CELL_EXAM_NATIVE_DOSSIERS '+JSON.stringify({authority:'NATIVE_CANDIDATE_REVIEW_NO_PASS',records:rows,reviewed:18,verified_B:18,pending_G:6,pending_H:18,new_pass:0}));
});

test('individual R3 G review distinguishes 12 assessment cases from six material overlap holds without granting PASS',async()=>{
 const {reviewCellExamR3G}=await import('../qa/certification/cell-exam-r3-g-review.mjs');
 const rows=reviewCellExamR3G(cellExamCandidates);
 assert.equal(rows.filter(r=>r.criterion.status==='ASSESSED_SUFFICIENT').length,12);
 assert.equal(rows.filter(r=>r.criterion.status==='PARTIAL').length,6);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0));
 assert.throws(()=>reviewCellExamR3G(cellExamCandidates.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)),/stale visible G identity/);
 console.log('ADM_CELL_EXAM_G_REVIEW '+JSON.stringify({reviewed:18,sufficient:12,held:6,records:rows,new_pass:0}));
});
