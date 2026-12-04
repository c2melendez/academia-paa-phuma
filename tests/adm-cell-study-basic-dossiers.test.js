// ADM Cell Study: individual review of the 50 basic cases, on the existing candidate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';

const source='tests/adm-cell-study-basic-dossiers.test.js';
const sha=x=>createHash('sha256').update(x).digest('hex');
// Case-specific interpretation after reading the visible stimuli; no authored
// numeric key is used as the answer oracle. Family contrasts supplement each case.
const groups=[
 ['teoria-alcance','CE-01','Composición describe de qué están hechos los organismos; procedencia describe linaje; función describe actividad; límite acelular excluye partículas sin organización propia.',[
 ['Una sola unidad capta nutrientes y elimina desechos: unidad funcional, no linaje ni composición de tejidos.','Relacionar dos funciones vitales con un postulado.'],
 ['Corcho y músculo tienen unidades delimitadas repetidas: composición celular, no actividad o descendencia.','Generalizar un rasgo común explícito.'],
 ['Película de célula inicial y descendencia directa: continuidad de células preexistentes.','Reconocer un postulado desde observación temporal.'],
 ['Cápside con genoma pero sin maquinaria: límite acelular, no basta poseer material genético.','Reconocer el límite de aplicación de la teoría.'],
 ['Célula aislada conserva intercambio y metabolismo: la función ocurre a nivel celular.','Identificar función de una unidad aislada.']]],
 ['frontera-celular','CE-01','Unidad celular tiene medio y maquinaria propios; virus depende de hospedero; tejido reúne células; organelo es parte de una célula.',[
 ['Medio interno, ribosomas y metabolismo indican unidad celular, no partícula viral ni compartimento aislado.','Clasificar usando rasgos explícitos.'],
 ['Copias solo mediante maquinaria hospedera son compatibles con organización viral; no indican división celular.','Identificar categoría a partir de dependencia.'],
 ['Epidermis con unidades vivas cooperando en protección: tejido, no un organelo.','Identificar nivel organizativo por cooperación.'],
 ['Compartimento vegetal aislado con función específica: organelo, no unidad celular autónoma.','Distinguir parte de unidad.'],
 ['Hongos unicelulares que mantienen metabolismo: organización celular, no tejido.','Clasificar unidades por metabolismo.']]],
 ['evidencia-nuclear','CE-02','Nucleoide aloja cromosoma sin envoltura; núcleo tiene envoltura; ribosomas traducen; membrana delimita toda la célula.',[
 ['Cromosoma bacteriano sin límite membranoso: nucleoide.','Rotular región por descripción directa.'],
 ['Cromatina rodeada de envoltura en levadura: núcleo delimitado.','Reconocer estructura nuclear.'],
 ['Complejos que ensamblan aminoácidos en ambos modelos: ribosomas.','Relacionar estructura y traducción.'],
 ['Contorno de bicapa delimitando todo el medio interno: membrana plasmática.','Interpretar el límite de un modelo.'],
 ['Cromosoma de arquea sin membrana separadora: nucleoide.','Aplicar definición en otro procariota.']]],
 ['rasgo-diagnostico','CE-02','Envoltura nuclear sustenta eucariota; nucleoide sin núcleo sustenta procariota; rasgos comunes son insuficientes; etiquetas no son datos estructurales.',[
 ['Solo ribosomas: compartidos, no permiten decidir tipo.','Reconocer dato insuficiente.'],
 ['Cromosoma rodeado por envoltura nuclear: evidencia eucariota.','Identificar rasgo diagnóstico.'],
 ['Organización celular con cromosoma sin envoltura ni núcleo: procariota.','Aplicar rasgo diagnóstico explícito.'],
 ['Color arbitrario de etiqueta: no es criterio celular.','Separar etiqueta de observación.'],
 ['Solo ADN: ambos tipos lo poseen, falta organización nuclear.','Reconocer evidencia compartida.']]],
 ['ruta-proteina','CE-03','Ribosoma ensambla cadena; retículo recibe proteínas secretoras; Golgi clasifica destinos; vesícula transporta carga.',[
 ['Aminoácidos enlazados según ARN: traducción ribosomal.','Identificar función directa.'],
 ['Proteína de exportación entra en red membranosa mientras se fabrica: retículo rugoso.','Relacionar etapa inicial con estructura.'],
 ['Productos procesados separados por destino: clasificación en Golgi.','Reconocer etapa de distribución.'],
 ['Esfera membranosa que lleva proteína entre compartimentos: vesícula.','Identificar transportador por descripción.'],
 ['Carga transportada hacia superficie: vesícula, no estructura que sintetiza o clasifica.','Reconocer transporte posterior.']]],
 ['limites-soporte','CE-03','Membrana regula intercambio; pared de celulosa resiste; vacuola almacena agua y contribuye a turgencia; citoplasma comprende región extranuclear.',[
 ['Cubierta que selecciona partículas que atraviesan: membrana plasmática.','Relacionar función selectiva con estructura.'],
 ['Cubierta exterior de celulosa resistente: pared vegetal.','Identificar componente mecánico.'],
 ['Compartimento vegetal amplio con solución acuosa: vacuola central.','Reconocer compartimento por contenido.'],
 ['Región fuera del núcleo incluyendo organelos: citoplasma.','Distinguir región de un organelo.'],
 ['Límite de célula animal respecto al líquido externo: membrana plasmática.','Aplicar definición sin pared.']]],
 ['energia-informacion','CE-03','Mitocondria aporta ATP respiratorio; cloroplasto fotosintetiza; núcleo contiene genoma nuclear; ribosoma traduce.',[
 ['Pigmentos fotosintéticos en modelo de hoja: cloroplasto.','Identificar organelo por función.'],
 ['Compartimento que aporta ATP por respiración aerobia: mitocondria.','Asociar respiración y organelo.'],
 ['Cromosomas en compartimento con envoltura: núcleo.','Identificar estructura por contenido.'],
 ['Cadena polipeptídica que emerge de complejo pequeño: ribosoma.','Reconocer traducción.'],
 ['Levadura aerobia con organelo respiratorio sin pigmentos: mitocondria.','Aplicar función a modelo fúngico.']]],
 ['comparacion-modelos','CE-04','Pared de celulosa y cloroplastos distinguen modelos vegetales típicos; núcleo y mitocondria son compartidos por los modelos eucariotas comparados.',[
 ['Envoltura con cromosomas de hoja y epitelio: núcleo compartido.','Reconocer una estructura común indicada.'],
 ['Cubierta exterior de celulosa solo en hoja: pared vegetal.','Identificar diferencia explícita.'],
 ['Organelos respiratorios de fruto y músculo: mitocondrias compartidas.','Identificar función común.'],
 ['Organelos con pigmentos fotosintéticos en hoja iluminada: cloroplastos.','Reconocer rasgo vegetal fotosintético.'],
 ['Compartimentos con cromosomas de raíz y piel: núcleo no discriminante.','Reconocer rasgo común no diagnóstico.']]],
 ['modelo-vegetal','CE-04','Origen tisular y pared sustentan modelo vegetal; cloroplastos sustentan fotosíntesis; núcleo solo no distingue tipo; procedencia animal sustenta modelo animal.',[
 ['Hoja con pared de celulosa y cloroplastos: modelo vegetal fotosintético.','Clasificar a partir de dos rasgos explícitos.'],
 ['Tejido de raíz con pared y sin cloroplastos: compatible con vegetal no fotosintética.','Reconocer excepción al modelo de hoja.'],
 ['Únicamente núcleo delimitado: eucariota sin tipo determinado.','Evitar inferir origen sin datos.'],
 ['Epitelio identificado como animal, con núcleo y sin pared de celulosa: animal típica.','Clasificar usando procedencia y estructura.'],
 ['Pared y núcleo sustentan organización vegetal, pero ningún cloroplasto visible no demuestra ausencia ni incapacidad fotosintética.','La opción compatible requiere distinguir ausencia observada de función demostrada.']]],
 ['lectura-esquema','CE-03','Límite de bicapa separa célula y medio; envoltura nuclear separa cromosomas; citoplasma es región extranuclear; vacuola central es compartimento acuoso.',[
 ['A es contorno de bicapa de toda la célula: límite celular.','Interpretar una leyenda textual directa.'],
 ['A encierra cromosomas y B es resto del interior: compartimento nuclear.','Interpretar compartimento en una leyenda.'],
 ['A entre núcleo y membrana con organelos: medio citoplasmático.','Identificar región por sus límites.'],
 ['Saco acuoso que desplaza núcleo en célula vegetal: compartimento acuoso central.','Reconocer vacuola por descripción.'],
 ['Frontera citosol-líquido externo sin pared: límite celular.','Aplicar lectura de frontera sin pared.']]]
];
const ids=groups.flatMap(([family,objective,contrast,cases],g)=>cases.map(([reason,depth],k)=>({
 id:'adm-estudio-celula-basico-'+String(g*5+k+1).padStart(3,'0'),family:'cell-study-'+family,objective,contrast,reason,depth
})));
function review(bank,all){
 const witness=new Map(verifyCellProposedWitness(all).map(w=>[w.id,w]));
 assert.equal(bank.length,50);assert.equal(new Set(bank.map(q=>q.id)).size,50);
 const table=new Map(ids.map(r=>[r.id,r]));
 return bank.map(q=>{
  const row=table.get(q.id),w=witness.get(q.id);
  assert.ok(row&&w);assert.equal(q.familyId,row.family);assert.equal(q.objective,row.objective);
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,'basico');
  assert.equal(digest(q),digest(all.find(x=>x.id===q.id)),'candidate identity differs');
  assert.equal(q.options[q.correct],w.expected_answer);
  assert.equal(new Set(q.options).size,4);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>typeof q.optionExplanations[i]==='string'&&q.optionExplanations[i].length>20));
  const evidence=[{source_ref:source,source_sha256:sha(readFileSync(new URL('./adm-cell-study-basic-dossiers.test.js',import.meta.url))),content_hash:digest(q),check_hash:fingerprint(q),source_anchor:'UNAH PRE-U 2026 p. impresa 7 / física 8; Célula, teoría, estructura y tipos',criteria_revision:'7.11',authority:'ASSISTED_CANDIDATE_REVIEW_NO_PASS'}];
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
  const partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
  const ambiguous=q.id.endsWith('-045');
  const criteria={
   A:full(row.objective+': '+row.reason),
   B:ambiguous?partial(row.reason):full(row.reason+' Testigo independiente vinculado a estímulo y alternativas.',{oracle_status:'VERIFIED'}),
   C:ambiguous?partial(row.reason):full(row.contrast+' Caso: '+row.reason),
   D:ambiguous?partial('Precisar si faltan cloroplastos funcionales o solo no se observan.'):full('Estímulo textual autosuficiente; '+row.reason),
   E:ambiguous?partial('La explicación debe separar observación de ausencia funcional.'):full('Regla causal: '+row.contrast+' Aplicación: '+row.reason),
   F:full(row.depth+' Exigencia cualitativa básica; no calibración psicométrica.'),
   G:partial('Pendiente contraste semántico individual con Juegos, Repaso y Simulacro vigentes.'),
   H:partial('Pendiente observación de selector y retroalimentación en sesión inédita real de Estudio.')
  };
  const d={id:q.id,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},bank_role:q.bankRole,content_hash:digest(q),criteria};
  return {...d,...decideNativeDossier(d)};
 });
}
const all=[...cellStudyCandidates,...cellExamCandidates],bank=cellStudyCandidates.filter(q=>q.level==='basico');
test('ADM individual Cell Study basic dossiers: 50 cases, unresolved G/H preserved',()=>{
 const rows=review(bank,all);
 assert.equal(rows.length,50);
 assert.equal(rows.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,49);
 assert.equal(rows.filter(r=>r.pending.join('')==='GH').length,49);
 assert.equal(rows.filter(r=>r.pending.join('')==='BCDEGH').length,1);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0&&r.decision==='COMPLETE_CRITERIA'));
 for(const d of rows)console.log('ADM_CELL_STUDY_BASIC_DOSSIER '+JSON.stringify(d));
 console.log('ADM_CELL_STUDY_BASIC_SUMMARY '+JSON.stringify({reviewed:50,verified_B:49,complete_A_F:49,clarification_required:1,pending_G:50,pending_H:50,new_pass:0}));
});
test('study review rejects changed visible stimulus, option feedback, and duplicate ID',()=>{
 const changed=(patch)=>bank.map((q,i)=>i===0?{...q,...patch(q)}:q);
 assert.throws(()=>review(changed(q=>({prompt:q.prompt+' alterado'})),all),/candidate identity differs/);
 assert.throws(()=>review(changed(q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'incorrecto'}})),all),/candidate identity differs/);
 assert.throws(()=>review([bank[0],...bank.slice(0,49)],all));
});
