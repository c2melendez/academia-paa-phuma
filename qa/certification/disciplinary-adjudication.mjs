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
 const current=Object.entries(deps).every(([p,h])=>blob(read(p))===h);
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
 const b=row.browser,checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
 if(review.current&&row.browser_content_hash===hash(q)&&b.content_hash===hash(q)&&b.study_paths===4&&b.exam_review_paths===4&&b.H_status==='BROWSER_SUBCHECK_EXECUTED'&&JSON.stringify(b.checks)===JSON.stringify(checks)){
  add('H','Estímulo textual sin dependencia de figura o color; cuatro decisiones en estudio y cuatro en examen/revisión verificadas con teclado, foco y retroalimentación textual. No prueba lector de pantalla ni dispositivo físico.',{evidence:[...evidence,{source:'CI R98',checkout:review.data.source_browser.checkout,run_id:review.data.source_browser.run,job_id:review.data.source_browser.job,browser_content_hash:row.browser_content_hash,git_blob_dependencies:review.data.source_browser.git_blob_dependencies}]});
 }
 return assessed;
}
