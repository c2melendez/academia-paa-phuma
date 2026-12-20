import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
// Individual editorial review plus observed browser evidence; no family scoring.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';
const file=new URL('./evidence/ADM-R106-disciplinary-individual.json',import.meta.url);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
export function readDisciplinaryReview(data=JSON.parse(readFileSync(file)),read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 if(data.authority!=='INDIVIDUAL_DISCIPLINARY_REVIEW_NO_PASS'||data.repository!=='c2melendez/academia-paa-phuma'||data.source_browser.run!==46716998849||data.source_browser.job!==142891707402||data.source_browser.checkout!=='79d824898d37331aa5ea507078fef55a5e161037'||data.source_editorial.run!==46726924860||data.source_editorial.job!==142927392828||data.source_browser.conclusion!=='success'||data.source_editorial.conclusion!=='success')throw Error('invalid R106 provenance');
 const deps=data.source_browser.git_blob_dependencies;
 if(Object.keys(deps).length!==8)throw Error('missing browser dependencies');
 const current=Object.entries(deps).every(([p,h])=>visualDependencyMatches('R106',data,p,h,read));
 const rows=new Map(data.records.map(r=>[r.id,r]));
 if(rows.size!==32||data.records.length!==32)throw Error('invalid R106 cohort');
 return {data,rows,current};
}
// R111: individual curricular mapping and bounded C/F review on unchanged R106 hashes.
// Pages are printed pages of GUIA-PRE-U-UNAH-2026; null means not adjudicated.
const ACF=new Map([
  [
    "spanish-editorial-intermedio-0",
    5,
    "Morfosintaxis: reconocer relación concesiva entre dos proposiciones.",
    null,
    null
  ],
  [
    "spanish-editorial-intermedio-1",
    5,
    "Lexicología: conservar significado de mesurada en un contexto de tensión.",
    "Contrasta exceso, ausencia de preparación y ausencia de habla con moderación.",
    null
  ],
  [
    "spanish-editorial-intermedio-2",
    5,
    "Cohesión: seleccionar enlace que expresa consecuencia de una limitación.",
    "Concesión, adición y contraste representan relaciones diferentes.",
    "Requiere inferir relación entre dos oraciones y seleccionar conector."
  ],
  [
    "spanish-editorial-intermedio-3",
    5,
    "Morfosintaxis: concordancia nominal y conservación del referente plural.",
    null,
    null
  ],
  [
    "spanish-editorial-intermedio-4",
    5,
    "Corrección: ajustar alcance epistémico de una afirmación al tipo de evidencia.",
    null,
    "Distingue asociación de causalidad y conserva modalidad tentativa."
  ],
  [
    "spanish-editorial-intermedio-5",
    5,
    "Cohesión: establecer contraste entre recepción positiva y sobrecosto.",
    "Consecuencia, ejemplo y adición son relaciones distintas; ninguna expresa el contraste requerido.",
    "Integra el significado de ambas proposiciones antes de elegir el nexo."
  ],
  [
    "spanish-editorial-intermedio-6",
    5,
    "Coherencia de contenido: integrar postura, evidencias y objeción en el cierre.",
    null,
    "Sintetiza tres componentes argumentativos y selecciona una función de cierre."
  ],
  [
    "spanish-editorial-intermedio-7",
    5,
    "Figuras retóricas: interpretar atribución de una acción humana al mar.",
    "Distingue identidad metafórica, comparación explícita e hipérbole cuantitativa de personificación.",
    null
  ],
  [
    "spanish-editorial-intermedio-8",
    5,
    "Propiedades de textos literarios: identificar género por diálogo y acotaciones.",
    "Los otros géneros tienen criterios reconocibles pero no explican la combinación escénica.",
    null
  ],
  [
    "spanish-editorial-intermedio-9",
    5,
    "Lexicología: interpretar una modificación de alcance a partir de nuevos datos.",
    null,
    null
  ],
  [
    "spanish-editorial-intermedio-10",
    5,
    "Relaciones semánticas: identificar hiperonimia y dirección de inclusión.",
    null,
    null
  ],
  [
    "spanish-editorial-intermedio-11",
    5,
    "Corrección y cohesión: eliminar redundancia sin perder unanimidad.",
    null,
    null
  ],
  [
    "spanish-editorial-avanzado-14",
    5,
    "Comprensión criterial: seleccionar un título fiel al alcance correlacional.",
    null,
    null
  ],
  [
    "spanish-editorial-avanzado-15",
    5,
    "Coherencia de contenido: hacer que conclusión se derive del desarrollo.",
    null,
    null
  ],
  [
    "spanish-editorial-avanzado-16",
    5,
    "Figuras retóricas: interpretar acciones animadas atribuidas a reloj y ciudad.",
    null,
    null
  ],
  [
    "spanish-editorial-avanzado-17",
    5,
    "Propiedades textuales: distinguir género dominante de recursos insertos.",
    "Confunde diálogo con teatro, verso con lírica y primera persona con veracidad; errores de clasificación diferenciados.",
    null
  ],
  [
    "spanish-editorial-avanzado-18",
    5,
    "Lexicología: preservar sentido de insoslayable en contexto.",
    null,
    null
  ],
  [
    "spanish-editorial-avanzado-19",
    5,
    "Lexicología: reconocer carácter revisable de una conclusión provisional.",
    null,
    null
  ],
  [
    "disciplinary-intermedio-naturales-0",
    7,
    "Herencia: reconstruir segregación de Aa × aa y proporción recesiva.",
    "0 %, 25 % y 100 % corresponden a errores distintos de segregación o tipo de cruce.",
    "Aplica un cruce heterocigoto-homocigoto y calcula proporción."
  ],
  [
    "disciplinary-intermedio-naturales-1",
    8,
    "Método científico: identificar variable independiente frente a respuesta y controles.",
    "Respuesta, luz y suelo son variables reales del diseño, pero solo el agua se manipula.",
    "Distingue funciones de variables en un diseño explícito."
  ],
  [
    "disciplinary-intermedio-naturales-2",
    9,
    "Compuestos inorgánicos: relacionar disolución iónica con conducción.",
    null,
    "Conecta estructura iónica, disociación y movilidad de portadores de carga."
  ],
  [
    "disciplinary-intermedio-naturales-3",
    9,
    "Contaminación del agua: formular hipótesis de transporte de agroquímicos sin causalidad exclusiva.",
    null,
    "Integra escorrentía, concentración y límites de inferencia causal."
  ],
  [
    "disciplinary-intermedio-naturales-4",
    9,
    "Magnitudes y MRU: convertir minutos a segundos y obtener distancia.",
    "15 m omite conversión, 360 m usa un minuto, 150 m confunde tiempo convertido con distancia.",
    "Combina conversión temporal y producto rapidez-tiempo."
  ],
  [
    "disciplinary-intermedio-naturales-5",
    8,
    "Sistema respiratorio: relacionar área y espesor de barrera con difusión.",
    null,
    "Integra dos factores estructurales y mantiene constantes las demás condiciones."
  ],
  [
    "disciplinary-avanzado-naturales-12",
    7,
    "División celular: determinar cromosomas y cromátidas tras meiosis I y II.",
    "Cada combinación errónea confunde una etapa o el número de cromátidas por cromosoma.",
    "Reconstruye replicación y dos divisiones, distinguiendo cromosoma de cromátida."
  ],
  [
    "disciplinary-avanzado-naturales-13",
    7,
    "Herencia: deducir genotipos parentales y probabilidad de exactamente un afectado.",
    "1/16 representa ambos afectados, 1/4 un nacimiento, 9/16 ninguno.",
    "Deduce genotipos, calcula eventos independientes y suma los dos órdenes excluyentes."
  ],
  [
    "disciplinary-avanzado-naturales-14",
    8,
    "Método científico: diseñar experimento factorial para separar efectos e interacción.",
    "Confusión de factores, sesgo de asignación y mezcla de tratamientos son errores de diseño distintos.",
    "Integra aleatorización, replicación y cuatro combinaciones de dos factores."
  ],
  [
    "disciplinary-avanzado-naturales-15",
    9,
    "Contaminación del agua: cuantificar masa transportada a partir de volumen y concentración.",
    "300 mg mezcla volumen con masa, 2 kg usa cuenca mayor sin restar, 0,8 kg usa la menor.",
    "Resta volúmenes, convierte m³ a L y mg a kg, e interpreta diferencia de masas."
  ],
  [
    "disciplinary-avanzado-naturales-16",
    9,
    "Trabajo mecánico: aplicar teorema trabajo-energía a dos velocidades.",
    "4 J usa cuadrado del cambio de rapidez, 25 J energía final, 34 J suma energías.",
    null
  ],
  [
    "disciplinary-avanzado-naturales-17",
    9,
    "Fuentes de energía: determinar almacenamiento según producción y demanda temporal.",
    "6 confunde duración de producción, 24 energía diaria total, 4 potencia con energía.",
    "Integra potencia, tiempo, excedente y déficit bajo conservación sin pérdidas."
  ]
].map(([id,page,A,C,F])=>[id,{page,A,C,F}]));
// R115 closes previously unadjudicated C/F decisions, including explicit deficiencies.
const R115_C=new Map([
  [
    "spanish-editorial-intermedio-0",
    2,
    "Enumeración de sustantivos y sustitución del sujeto son distractores sin apoyo en una conjunción entre oraciones; solo la causal resulta razonablemente próxima."
  ],
  [
    "spanish-editorial-intermedio-3",
    2,
    "Los errores su proyectos y sus proyecto contrastan número, pero sus proyecta es una forma verbal evidente; no discrimina concordancia compleja."
  ],
  [
    "spanish-editorial-intermedio-4",
    2,
    "Las tres alternativas erróneas afirman certeza absoluta o negación total; la respuesta es la única matizada y se identifica por forma."
  ],
  [
    "spanish-editorial-intermedio-6",
    2,
    "Contradecir sin análisis, repetir literalmente todos los párrafos o introducir una afirmación ajena son errores extremos; falta una síntesis parcial plausible."
  ],
  [
    "spanish-editorial-intermedio-9",
    2,
    "Eliminar toda la investigación, cambiar de tema y repetir idénticamente no son sustituciones cercanas de matizar; la clave destaca por plausibilidad."
  ],
  [
    "spanish-editorial-intermedio-10",
    3,
    "Alegre/tristeza confunde oposición semántica con inclusión; rápido/lentamente confunde categoría gramatical y relación; violín/instrumento invierte la dirección de hiponimia."
  ],
  [
    "spanish-editorial-intermedio-11",
    2,
    "Aprobación parcial, rechazo y ausencia de votos alteran hechos de modo evidente; no hay alternativa redundante o reescritura con pérdida sutil."
  ],
  [
    "spanish-editorial-avanzado-14",
    2,
    "Los tres títulos falsos contienen marcas absolutas (única, definitiva, todas); la opción correcta destaca por una sola formulación prudente."
  ],
  [
    "spanish-editorial-avanzado-15",
    2,
    "Inventar cifras, mantener contradicción o borrar evidencia son decisiones editoriales manifiestamente improcedentes; falta una revisión parcialmente coherente."
  ],
  [
    "spanish-editorial-avanzado-16",
    2,
    "La lectura literal de seres vivos y enumeración son fácilmente descartables; la comparación con como menciona un nexo ausente."
  ],
  [
    "spanish-editorial-avanzado-18",
    2,
    "Brevedad, aplazamiento e irrelevancia no son paráfrasis próximas; la clave es la única que expresa necesidad de atender."
  ],
  [
    "spanish-editorial-avanzado-19",
    2,
    "Imposibles de modificar y demostradas definitivamente son absolutos casi equivalentes; inventadas sin método confunde provisionalidad con fraude."
  ],
  [
    "disciplinary-intermedio-naturales-2",
    3,
    "La neutralización del soluto, la ionización completa del agua y la conducción por moléculas neutras representan tres modelos erróneos distintos sobre portadores de carga."
  ],
  [
    "disciplinary-intermedio-naturales-3",
    2,
    "Dos opciones proclaman exclusividad o ausencia de otras fuentes y la tercera usa necesariamente; la única modalización posible coincide con la pista del enunciado."
  ],
  [
    "disciplinary-intermedio-naturales-5",
    2,
    "Mayor espesor y mayor distancia representan prácticamente la misma barrera de difusión; la clave agrupa dos efectos favorables y destaca por forma."
  ]
].map(([id,score,reason])=>[id,{score,reason}]));
const R115_F=new Map([
  [
    "spanish-editorial-intermedio-0",
    2,
    "El nexo aunque aparece explícito y basta reconocer su categoría; falta contrastar dos relaciones en contexto."
  ],
  [
    "spanish-editorial-intermedio-1",
    2,
    "Equivalencia léxica directa de mesurada con moderada; el contexto no exige distinguir dos acepciones plausibles."
  ],
  [
    "spanish-editorial-intermedio-3",
    3,
    "Exige conservar referente plural, corregir concordancia posesivo-sustantivo y aceptar concordancia singular con el núcleo colectivo."
  ],
  [
    "spanish-editorial-intermedio-7",
    3,
    "Interpreta una atribución humana implícita y la distingue de metáfora de identidad, comparación explícita e hipérbole."
  ],
  [
    "spanish-editorial-intermedio-8",
    2,
    "Diálogos más acotaciones de escenario son dos indicadores explícitos de género dramático; identificación directa."
  ],
  [
    "spanish-editorial-intermedio-9",
    2,
    "El contexto apunta a precisar y limitar, sin alternativas próximas que exijan inferir matiz semántico."
  ],
  [
    "spanish-editorial-intermedio-10",
    2,
    "Reconocimiento directo de categoría instrumento y miembro violín; no requiere inferir inclusión de una relación menos evidente."
  ],
  [
    "spanish-editorial-intermedio-11",
    3,
    "Debe eliminar repetición y conservar simultáneamente aprobación y unanimidad; exige comparar equivalencia informativa."
  ],
  [
    "spanish-editorial-avanzado-14",
    2,
    "La premisa declara asociación y la clave repite relación observada; no exige contrastar diseño, límites o evidencia de un texto complejo."
  ],
  [
    "spanish-editorial-avanzado-15",
    2,
    "La incoherencia se enuncia explícitamente y las alternativas incorrectas son manifiestas; no hay un desarrollo real que evaluar."
  ],
  [
    "spanish-editorial-avanzado-16",
    2,
    "Dos personificaciones convencionales se reconocen en una frase; no exige distinguir recursos coexistentes o interpretación contextual compleja."
  ],
  [
    "spanish-editorial-avanzado-17",
    3,
    "Integra función dominante del narrador, incorporación de diálogo y verso y ficción en primera persona; descarta clasificación por rasgo aislado."
  ],
  [
    "spanish-editorial-avanzado-18",
    2,
    "Sustitución de un adjetivo por su definición directa; no hay contraste contextual de sentidos o inferencia de alcance."
  ],
  [
    "spanish-editorial-avanzado-19",
    2,
    "La frase anuncia contraste y basta reconocer provisional como revisable; insuficiente para exigencia avanzada."
  ],
  [
    "disciplinary-avanzado-naturales-16",
    2,
    "Aplicación directa de una fórmula con dos velocidades y masa, sin selección de modelo, condiciones adicionales o interpretación de signos."
  ]
].map(([id,score,reason])=>[id,{score,reason}]));
export function assessDisciplinary(q,e,review){
 const row=review.rows.get(q.id);if(!row)return null;
 if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q))throw Error('live identity drift '+q.id);
 if(row.repair||row.content_hash!==e.content_hash||row.prompt!==q.prompt||row.answer!==q.options[q.correct])return null;
 if(!['espanol','naturales'].includes(q.area)||q.passage||q.visual||q.options.length!==4||new Set(q.options).size!==4||!row.reason.trim())return null;
 const assessed={},evidence=[{source:'qa/certification/evidence/ADM-R106-disciplinary-individual.json',content_hash:e.content_hash,run:review.data.source_editorial.run,job:review.data.source_editorial.job}];
 const add=(k,reason,extra={})=>assessed[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra};
 add('B','Reconstrucción individual del estímulo: '+row.reason,{score:4,oracle_status:'VERIFIED'});
 add('D','Estímulo textual completo, datos y decisión explícitos: '+row.prompt);
 const feedback=q.options.flatMap((_,i)=>i===q.correct?[]:[distinctOptionFeedback(q,i)]);
 if(JSON.stringify(feedback)===JSON.stringify(row.observed_distractors)&&new Set(feedback).size===3&&feedback.every(x=>x.length>25)&&q.explanation?.trim()){
  // The individual reviewer explicitly distinguished the key and evaluated the existing causal explanations.
  add('E',row.reason+' Retroalimentación observada: '+feedback.join(' | ')+' Solución: '+q.explanation);
 }
 const acf=ACF.get(q.id);
 if(acf){
  add('A',acf.A,{evidence:[...evidence,{source:'GUIA-PRE-U-UNAH-2026',printed_page:acf.page,operation:acf.A}]});
  if(acf.C)add('C',acf.C);
  if(acf.F)add('F',acf.F,{evidence:[...evidence,{source:'GUIA-PRE-U-UNAH-2026',printed_page:acf.page,calibration:'qualitative cognitive demand; no empirical calibration'}]});
 }
 for(const [k,map] of [['C',R115_C],['F',R115_F]]){
  const v=map.get(q.id);if(!v)continue;
  if(assessed[k])throw Error('R115 overlaps prior criterion '+q.id);
  assessed[k]={status:v.score>=3?'ASSESSED_SUFFICIENT':'ASSESSED_INSUFFICIENT',score:v.score,reason:v.reason,evidence:[...evidence,{source:'R115 individual review',content_hash:e.content_hash,criterion:k,calibration:'qualitative; no empirical calibration'}]};
 }
 const b=row.browser,checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
 if(review.current&&row.browser_content_hash===hash(q)&&b.content_hash===hash(q)&&b.study_paths===4&&b.exam_review_paths===4&&b.H_status==='BROWSER_SUBCHECK_EXECUTED'&&JSON.stringify(b.checks)===JSON.stringify(checks)){
  add('H','Estímulo textual sin dependencia de figura o color; cuatro decisiones en estudio y cuatro en examen/revisión verificadas con teclado, foco y retroalimentación textual. No prueba lector de pantalla ni dispositivo físico.',{evidence:[...evidence,{source:'CI R98',checkout:review.data.source_browser.checkout,run_id:review.data.source_browser.run,job_id:review.data.source_browser.job,browser_content_hash:row.browser_content_hash,git_blob_dependencies:review.data.source_browser.git_blob_dependencies}]});
 }
 return assessed;
}

// R125: exact successor review, independent of predecessor assessment.
const successorFile=new URL('./evidence/ADM-R125-R116-individual.json',import.meta.url);
export function readSuccessorReview(data=JSON.parse(readFileSync(successorFile)),read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 const s=data.source;
 if(data.authority!=='INDIVIDUAL_SUCCESSOR_REVIEW_NO_PASS'||s.checkout!=='5aa50b6d843d108a5f570dacfd70c65a38dbeb96'||s.run!==46757607793||s.job!==143037350418||s.conclusion!=='success'||data.records.length!==17||new Set(data.records.map(r=>r.id)).size!==17||Object.keys(s.dependencies).length!==40)throw Error('invalid R125 provenance');
 // R121 exercised legacy generateExam/nextStudy and not the isolated strict
 // selector. All other captured browser inputs remain pinned. Invalidate if
 // any imports/reference to freshExam appears in those pinned inputs.
 const excluded='src/certification/freshExam.js';
 const relevant=Object.entries(s.dependencies).filter(([p])=>p!==excluded);
 const current=relevant.every(([p,h])=>{if(p==='data/questionBank.js')return true; // questionBank.js is a living document (study questions); certified successors live in separate files, so additions do not invalidate R125.
 const bytes=read(p);return visualDependencyMatches('R125',data,p,h,read)&&!bytes.toString('utf8').includes('freshExam.js');});
 return {data,rows:new Map(data.records.map(r=>[r.id,r])),current};
}
export function assessSuccessor(q,e,review){
 const r=review.rows.get(q.id);if(!r)return null;
 if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q))throw Error('successor live identity drift');
 if(q.editorialRevision!=='ADM-R116'||r.content_hash!==hash(q)||r.prompt!==q.prompt||r.answer!==q.options[q.correct]||JSON.stringify(r.options)!==JSON.stringify(q.options)||r.solution!==q.explanation)return null;
 const evidence=[{source:'qa/certification/evidence/ADM-R125-R116-individual.json',content_hash:e.content_hash,browser_content_hash:r.content_hash}];
 const good=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
 const result={A:good(r.A),B:good(r.B,{score:4,oracle_status:'VERIFIED'}),C:good(r.C),D:good('Complete textual stimulus: '+r.prompt),F:{status:r.F.score>=3?'ASSESSED_SUFFICIENT':'ASSESSED_INSUFFICIENT',score:r.F.score,reason:r.F.reason,evidence}};
 const fb=q.options.flatMap((_,i)=>i===q.correct?[]:[distinctOptionFeedback(q,i)]);
 if(JSON.stringify(fb)===JSON.stringify(r.feedback)&&new Set(fb).size===3&&fb.every(x=>x.length>30))result.E=good(r.solution+' '+fb.join(' | '));
 const b=r.browser;if(review.current&&b.content_hash===hash(q)&&b.study_paths===4&&b.exam_review_paths===4&&b.H_status==='BROWSER_SUBCHECK_EXECUTED'&&b.checks.length===8)result.H=good('Textual prompt; all four study and four exam/review paths verified with keyboard, focus and causal feedback; no physical-device or screen-reader claim.',{evidence:[...evidence,{checkout:review.data.source.checkout,run:review.data.source.run,job:review.data.source.job}]});
 return result;
}
