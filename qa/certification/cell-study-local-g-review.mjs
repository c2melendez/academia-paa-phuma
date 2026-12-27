// R243 scoped G review. Reuse the existing A-F/H observations and 7.11 authority.
// No publication, no new ledger; a local pedagogical disposition is not full G.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyReservedRepairs} from './cell-study-reserved-repairs.mjs';
import {observeCurrentCellStudyEvidence} from './cell-study-reserved-evidence.mjs';
import {digest} from './incremental-index.mjs';
import {resolveScopedIdentitySignals} from './native-dossier-gate.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={
  "data/cellStudyBasicDesigns.js": "b002e3217b92db6a4b8b573d2d5fcbbcbe1d7aa1",
  "data/cellStudyIntermediateDesigns.js": "83451d3f2846e7323d68da19151dbd4bf2790bad",
  "data/cellStudyAdvancedDesigns.js": "9a68e08cc837c4eba020ff27acb12ce288f4b063",
  "data/cellExamDesigns.js": "43fdc7eebce3f4bd1313f219e58af49c47f92b8d",
  "qa/certification/cell-study-level-repairs.mjs": "8a90aecc5da246cd2167f2d20baa17a31a56065f",
  "qa/certification/cell-study-remaining-pairs.mjs": "b26d7a5eef6f05a7ae8cf0d97e9925d1304c1d86",
  "qa/certification/cell-study-reserved-repairs.mjs": "d53616b9df893f9378f2735744245dde8d4d4813",
  "qa/certification/cell-study-pair-repairs.mjs": "0024a621e605faac02764f51e75aa8560dd98ec8",
  "qa/certification/cell-study-current-evidence.mjs": "2534097a5bbab9efd02ef825e5ea405ceb29efbd"
};
const review={
  "basico": [
    [
      "teoria-alcance",
      "Los postulados son un conjunto finito; se practica reconocer evidencias y límites de cada uno.",
      [
        "D:Alga unicelular: unidad funcional sin órganos",
        "D:Cortes de corcho y músculo: composición de tejidos",
        "D:Película de linaje: procedencia",
        "D:Cápside y genoma: límite acelular",
        "D:Intercambio: dependencia del medio"
      ]
    ],
    [
      "frontera-celular",
      "Clasificar niveles de organización mediante contextos breves, no inventar otra taxonomía.",
      [
        "V:Unidad con medio interno y metabolismo: nombrar categoría frente a escoger una unidad concreta en B001; consolidación de criterio común",
        "D:Partículas dependientes de hospedero",
        "D:Epidermis: tejido cooperante",
        "D:Compartimento aislado: parte subcelular",
        "D:Microorganismo completo: escala unicelular"
      ]
    ],
    [
      "evidencia-nuclear",
      "Distinguir componentes y relaciones espaciales en modelos procariotas/eucariotas.",
      [
        "D:Región cromosómica bacteriana",
        "D:Micrografía de levadura: núcleo",
        "D:Ribosomas compartidos sin núcleo obligatorio",
        "D:Extensión del límite plasmático en ambos tipos",
        "D:Inclusión espacial nucleoide/citoplasma"
      ]
    ],
    [
      "rasgo-diagnostico",
      "Reiterar clasificación a partir de rasgos diagnósticos, compartidos o ajenos.",
      [
        "V:Ribosomas aislados no discriminan; contrastar 020",
        "D:Envoltura presente: clasificación eucariota",
        "D:Nucleoide sin envoltura: clasificación procariota",
        "D:Color de etiqueta irrelevante",
        "V:ADN aislado no discrimina; otro rasgo compartido frente a 016"
      ]
    ],
    [
      "ruta-proteina",
      "Reconocer etapas y estructuras de un proceso de cuatro componentes.",
      [
        "D:Ensamblaje de cadena según ARN",
        "D:Entrada de cadena secretora al retículo",
        "D:Distribución de productos hacia destinos",
        "D:Identificación del transportador membranoso",
        "D:Límite de la vesícula frente a su carga"
      ]
    ],
    [
      "limites-soporte",
      "Asociar estructuras a sus funciones o ubicación, con estímulos no idénticos.",
      [
        "D:Selectividad de cubierta",
        "D:Resistencia de celulosa",
        "D:Compartimento acuoso",
        "D:Región extranuclear",
        "V:Frontera animal en contexto de intercambio exterior; comparar 046"
      ]
    ],
    [
      "energia-informacion",
      "Distinguir organelos, procesos y naturaleza de sus productos.",
      [
        "D:Pigmentos y organelo fotosintético",
        "D:Compartimento respiratorio productor de ATP",
        "D:ADN como información hereditaria",
        "D:Producto polipeptídico de traducción",
        "D:ATP como molécula de transferencia energética"
      ]
    ],
    [
      "comparacion-modelos",
      "Distinguir rasgos compartidos y exclusivos en modelos de tejidos.",
      [
        "D:Núcleo compartido hoja/epitelio",
        "D:Pared de hoja frente a epitelio",
        "D:Mitocondrias compartidas fruto/músculo",
        "D:Fuente energética luminosa",
        "D:Estructura nuclear frente a categoría eucariota"
      ]
    ],
    [
      "modelo-vegetal",
      "Reconocer combinaciones de rasgos típicos y límites de generalización.",
      [
        "D:Pared y cloroplastos en hoja",
        "D:Pared sin cloroplastos en raíz",
        "D:Núcleo no separa animal de vegetal",
        "D:Origen epitelial y ausencia de pared",
        "D:Funciones conservadas en raíz sin cloroplastos"
      ]
    ],
    [
      "lectura-esquema",
      "Leer rótulos y relaciones espaciales; los componentes se repiten naturalmente.",
      [
        "V:Seleccionar rótulo A del límite de bicapa; comparación 030 y 014",
        "V:Seleccionar rótulo A de envoltura nuclear; distinta representación de 012",
        "D:Seleccionar componentes incluidos en citoplasma",
        "D:Agua vacuolar y presión interna",
        "D:Dirección exterior a citosol"
      ]
    ]
  ],
  "intermedio": [
    [
      "evaluar-postulado",
      "Confrontar afirmaciones con observaciones o balance en diferentes situaciones.",
      [
        "D:Aumento sin linaje no prueba procedencia espontánea",
        "D:Consumo de nutrientes por unidad apoya función",
        "D:Separación y seguimiento de descendientes",
        "D:Cortes de tres organismos apoyan composición",
        "D:Balance cuatro divisiones y cuatro pérdidas"
      ]
    ],
    [
      "virus-control",
      "Interpretar dependencia, persistencia, división, evidencia insuficiente y traslado.",
      [
        "V:Constancia de partículas sin células; comparar avanzado008 con marcador adicional",
        "D:Dependencia de maquinaria de hospedero",
        "D:Comparación P/Q de trayectorias de división",
        "D:Ácido nucleico sin organización no clasifica",
        "D:Marca de origen y paso entre compartimentos"
      ]
    ],
    [
      "comparar-evidencias",
      "Clasificar comparando pares con diferente evidencia; no exige una regla nueva por caso.",
      [
        "V:A delimitado/B cromosoma sin envoltura; comparar 012",
        "V:B delimitado/A ubicación desconocida; cambia calidad de evidencia",
        "D:Dos envolturas pese a forma distinta",
        "D:ADN/ribosomas sin localización no decide",
        "D:Clasificación conservada pese a cambio de síntesis"
      ]
    ],
    [
      "seleccionar-prueba",
      "Elegir evidencia pertinente o detectar variable insuficiente.",
      [
        "D:Separar falta de núcleo de falta de ADN",
        "D:Retiro de complejos ARN-proteína: inferir ribosomas",
        "D:Intercambio selectivo como prueba de límite funcional",
        "D:Tamaño solapado no discrimina",
        "V:Rasgos compartidos: pedir localización nuclear; comparar 016"
      ]
    ],
    [
      "secuencia-secretora",
      "Reutilizar la ruta y localizar etapas con registros diferentes.",
      [
        "D:Registro temporal 2/8 minutos",
        "V:Carga fuera del compartimento inicial; comparar avanzado022",
        "V:Destino incorrecto de una carga; comparar reservado A003 cuantitativo de dos cargas",
        "V:Carga clasificada no llega a superficie; comparar avanzado024 y reservado I003 de mediciones",
        "D:Proteínas antiguas conservadas sin nueva incorporación"
      ]
    ],
    [
      "frontera-agua",
      "Interpretar cambios directos en intercambio, soporte, agua y organización nuclear.",
      [
        "V:Entrada cambia con proteína superficial y forma conservada",
        "D:Resistencia disminuye con intercambio conservado",
        "D:Pérdida de agua y flacidez",
        "D:Marcador cromosómico fuera del límite nuclear",
        "D:Canal pasivo P en gradientes inversos; Q excluido"
      ]
    ],
    [
      "energia-diferencial",
      "Distinguir aportes energéticos y condiciones de medición.",
      [
        "D:Consumo de oxígeno y ATP en raíz",
        "D:Incorporación de carbono bajo luz",
        "D:Una célula fija carbono y consume oxígeno en oscuridad",
        "D:ATP aislado no determina su origen",
        "D:Producción mitocondrial conservada con menor entrega"
      ]
    ],
    [
      "modelos-matriz",
      "Practicar clasificación y límites ante varias combinaciones de rasgos.",
      [
        "V:Hoja frente a epitelio por rasgos y procedencia",
        "V:Músculo frente a vegetal no fotosintético",
        "D:Hoja y raíz como dos tejidos vegetales",
        "D:Núcleo y mitocondrias insuficientes para tipo animal/vegetal",
        "D:Retiro experimental de pared sin reclasificar"
      ]
    ],
    [
      "excepciones-modelo",
      "Corregir generalizaciones a partir de evidencias funcionales o estructurales.",
      [
        "V:Tubérculo con pared sin cloroplastos; contrastar 045 como selección de evidencia",
        "V:Mitocondrias compartidas hoja/músculo; comparar básico038",
        "V:Núcleo compartido raíz/epitelio; comparar básico036",
        "D:Separar pared y membrana en una representación",
        "D:Elegir un contraejemplo válido a universalidad de cloroplastos"
      ]
    ],
    [
      "causa-directa",
      "Predecir efectos directos, no toda consecuencia posible.",
      [
        "D:Inactivar ensamblaje de aminoácidos",
        "D:Interrumpir clasificación con cadenas fabricadas",
        "V:Bloqueo respiratorio y glucólisis conservada; comparar avanzado026",
        "D:Canal bloqueado para soluto específico",
        "D:Inferir orden de aminoácidos según dos mensajes"
      ]
    ]
  ],
  "avanzado": [
    [
      "distinguir-hipotesis",
      "Contrastar hipótesis y alcance de observaciones mediante controles y linaje.",
      [
        "V:Linaje visible y recuentos de cultivos; amplía intermedio003",
        "D:Metabolismo aislado y control sin células; límite a independencia tisular",
        "D:Dependencia y carencia de organización viral",
        "D:Sin seguimiento ni control de contaminación",
        "D:Genoma aislado no prueba virus"
      ]
    ],
    [
      "control-virus",
      "Separar evidencia de traducción, confusores, persistencia, linaje e ingreso.",
      [
        "D:Sistema acelular con ribosomas añadidos y ARN intacto",
        "D:Confusión simultánea temperatura/infección",
        "D:Balance cápsides/genomas y marcador de ensamblaje",
        "D:Linaje membranoso X frente a agente Y dependiente",
        "D:Adhesión/ingreso sin medición de síntesis"
      ]
    ],
    [
      "diagnostico-por-restricciones",
      "Interpretar controles positivos, negativos, mediciones compartidas y preparación.",
      [
        "D:Tinción positiva validada y cromosomas delimitados",
        "V:Cromosoma sin envoltura y maquinaria conservada; distinta evidencia frente a básico018",
        "D:Síntesis cuantitativa no determina organización nuclear",
        "D:Control de tinción también negativo",
        "D:Rotura de membranas puede alterar localización de ADN"
      ]
    ],
    [
      "interpretar-representacion",
      "Interpretar matrices, funciones compartidas, fraccionamiento y límites.",
      [
        "D:Elegir columna diagnóstica en matriz; no agrupar tres registros",
        "D:Gráfico de traducción con y sin núcleo",
        "D:Tabla de flujo selectivo común",
        "D:Marcador nuclear en fracción citoplasmática",
        "D:Corregir límites X/Y de la reconstrucción"
      ]
    ],
    [
      "localizar-fallo-secrecion",
      "Evaluar etapas diferenciadas con controles y resultados selectivos.",
      [
        "D:Sin síntesis nueva con transporte antiguo normal",
        "V:Rastreo de carga secretora que no ingresa a retículo; amplía intermedio022",
        "D:Modificación química alterada con entrega normal",
        "D:Rescate del movimiento de una de dos cargas",
        "D:Intercambio de señal de entrada y predicción Z"
      ]
    ],
    [
      "disociar-energia",
      "Aislar contribuciones, condiciones, coexistencia y límites de ATP agregado.",
      [
        "V:Glucólisis conservada con menor aporte oxidativo; comparar intermedio048",
        "D:Lesión fotosintética y respiración conservada",
        "D:Dos intervenciones separan fijación/respiración",
        "D:Igual ATP total no localiza defecto",
        "D:Mitocondrias aisladas con/sin sustrato"
      ]
    ],
    [
      "separar-funciones-limite",
      "Distinguir variables mecánicas, flujo, agua y compartimentos por intervenciones.",
      [
        "D:X altera flujo; Y resistencia; identificar X",
        "D:Celulosa retirada con presión y selectividad conservadas",
        "D:Restaurar agua sin cambiar pared/proteínas",
        "D:Pérdida de separación cromatina/citosol con superficie conservada",
        "D:Bloqueo/rescate de transportador y trazador cuantitativo"
      ]
    ],
    [
      "inferencia-modelos",
      "Evaluar origen y funciones compartidas con evidencias de tejidos.",
      [
        "V:Dos tejidos mismo organismo con distinto rasgo fotosintético; comparar intermedio038",
        "D:Inhibición mitocondrial en hoja y epitelio y fijación conservada",
        "D:Ocultar columnas diagnósticas",
        "D:Marcador de cloroplastos falla en control",
        "D:Dos marcadores distinguen plastidios de reserva y cloroplastos"
      ]
    ],
    [
      "controlar-generalizacion",
      "Evaluar límites de reglas taxonómicas y de inferencia con ensayos.",
      [
        "V:Rigidez no determina selectividad; segundo ensayo flujo/rigidez",
        "D:Contraejemplo raíz a criterio solo fotosintético",
        "D:Calcular aporte por mitocondria de hoja/músculo",
        "D:Separar eucariota y tejido con clasificador de dos reglas",
        "D:Sesgo de muestreo de un tejido para inferencia universal"
      ]
    ],
    [
      "predecir-disociaciones",
      "Integrar dos intervenciones o mediciones, manteniendo alcance de conclusión.",
      [
        "D:Doble disociación fabricación/distribución",
        "D:Recambio 40/20 con saldo cero y origen no medido",
        "D:Tres combinaciones pared/transportador: condición necesaria",
        "D:Igual presión pese a distinto volumen absoluto",
        "D:Cohortes temporales de proteína y fallo interno no localizado"
      ]
    ]
  ]
};
const reservedReview=[
  [
    "basico-001",
    "Estudio básico006 nombra la categoría de una muestra descrita; B001 exige seleccionar una unidad concreta entre escalas. Mismo fundamento, distinta operación de selección y opciones; no se transfiere el caso reservado."
  ],
  [
    "basico-002",
    "Corregir afirmación errónea sobre órgano frente a célula; Estudio básico010 clasifica microorganismo completo y 002 observa composición de dos tejidos."
  ],
  [
    "basico-003",
    "Dos rótulos ordenados, ribosomas/membrana; Estudio reconoce componentes o relaciones por separado, no esa pareja en el estímulo reservado."
  ],
  [
    "basico-004",
    "Función de distribución de dos cargas hacia destinos distintos; Estudio básico023 identifica organelo por separación de productos, fundamento común legítimo; no mismo caso."
  ],
  [
    "basico-005",
    "Pareja X/Y pared y bicapa; Estudio básico026/027 aplica un rasgo por separado; reconocer funciones es base curricular."
  ],
  [
    "basico-006",
    "Elegir combinación membrana/mitocondrias en dos modelos; Estudio básico036/038 reconoce un rasgo común por caso, no la combinación reservada."
  ],
  [
    "intermedio-001",
    "Dos conclusiones simultáneas sobre composición/procedencia; Estudio intermedio001 y 004 evalúan una conclusión en estímulos diferentes; no entregar la decisión compuesta."
  ],
  [
    "intermedio-002",
    "Agrupar tres registros con tamaño discordante; Estudio 011/012 dos registros y avanzado020 límites X/Y, no agrupación de tres."
  ],
  [
    "intermedio-003",
    "Elegir dos mediciones para discriminar baja secreción; Estudio evalúa registros o localiza etapa, no seleccionar esa pareja de mediciones."
  ],
  [
    "intermedio-004",
    "Elegir plan conjunto mecánico/flujo; Estudio intermedio026/027 interpreta resultados y avanzado031 discrimina intervenciones ya dadas."
  ],
  [
    "intermedio-005",
    "Elegir pareja estructura compartida y función exclusiva de hoja; Estudio básico039/038 y comparaciones de tejidos no dan esa respuesta compuesta."
  ],
  [
    "intermedio-006",
    "Comparar raíz y músculo en tres fichas: mitocondrias comunes y pared solo en raíz; Estudio intermedio037 clasifica con rasgos distintos, no esa combinación de dos atributos."
  ],
  [
    "avanzado-001",
    "Elegir control de integridad/viabilidad durante medición; Estudio avanzado006 sistema acelular y 010 localización de señal ya no dan ese control."
  ],
  [
    "avanzado-002",
    "Control positivo de tinción y muestra negativa sin localizar genoma; Estudio avanzado014 control también negativo, 011 positivo en muestra y 015 destrucción de membranas."
  ],
  [
    "avanzado-003",
    "Dos cargas con conteos 90/15/75 y destino alternativo; Estudio avanzado023 cambio químico con entrega normal, intermedio023 reconoce etapa en una carga sin balance ni selectividad B."
  ],
  [
    "avanzado-004",
    "Balance de fuentes ATP antes/después 80→45 y fijación conservada; Estudio avanzado030 sustrato en organelos aislados y 047 recambio neto cero."
  ],
  [
    "avanzado-005",
    "Predecir rescate de turgencia A y transporte B en dos células; Estudio avanzado033 y 035 evalúan casos independientes, 049 volumen frente a presión."
  ],
  [
    "avanzado-006",
    "Predicción tras eliminar luz en hoja y raíz; Estudio intermedio033 interpreta registros de una célula y avanzado028 intervenciones selectivas distintas."
  ]
];
// R244: the final local near pair is a curricular recurrence, not an automatic
// material duplicate. Verify both visible tasks and reconstruct their answers
// independently of the stored indices. This is scoped to the pair, not full G.
export function reviewCellReservedFocus(projection=projectCellStudyReservedRepairs()){
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 const study=by.get('adm-estudio-celula-basico-006'),exam=by.get('adm-simulacro-celula-basico-001');
 const canonical=new Map(projectCellStudyReservedRepairs().rows.map(q=>[q.id,q]));
 assert.ok(study&&exam);for(const q of [study,exam])assert.equal(digest(q),digest(canonical.get(q.id)),'stale focused reserved identity '+q.id);
 assert.deepEqual([study.bankRole,exam.bankRole,study.objective,exam.objective,study.level,exam.level],['estudio','simulacro','CE-01','CE-01','basico','basico']);
 assert.match(study.prompt,/medio interno, ribosomas y actividad metabólica.*Qué describe esa organización/);
 assert.match(exam.prompt,/preparación de tejido.*cuál de las siguientes unidades corresponde al nivel celular/);
 assert.notEqual(stimulusKey(study),stimulusKey(exam));
 assert.deepEqual(study.options.slice().sort(),['Organelo','Organización celular','Organización viral','Tejido'].sort());
 assert.deepEqual(exam.options.flatMap((o,i)=>/^Una unidad delimitada con citoplasma y maquinaria metabólica$/.test(o)?[i]:[]),[exam.correct]);
 assert.deepEqual(study.options.flatMap((o,i)=>o==='Organización celular'?[i]:[]),[study.correct]);
 assert.ok(exam.options.every(o=>!study.options.includes(o)));
 const decision={decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id:exam.id,item_hash:digest(study),peer_hash:digest(exam),reason:'La práctica identifica una categoría a partir de rasgos dados; la pregunta reservada selecciona una unidad concreta frente a tejido, molécula y componente. No hay estímulo idéntico, opciones compartidas ni traslado de la respuesta reservada. El conocimiento celular común se conserva como consolidación curricular CE-01; no se exige una regla nueva.',evidence_ref:'qa/certification/cell-study-local-g-review.mjs#reviewCellReservedFocus'};
 const result=resolveScopedIdentitySignals({exact:[],compound:[],near:[exam.id]},new Map([[exam.id,decision]]),{itemHash:digest(study),peerHashes:new Map([[exam.id,digest(exam)]])});
 assert.equal(result.hold,false);
 return {id:study.id,content_hash:digest(study),...decision,local_decision:'CONTROLLED_VARIANT_LOCAL',semantic_status:'REVIEW',new_pass:0};
}

export function reviewCurrentCellStudyLocalG({projection=projectCellStudyReservedRepairs(),reader=read}={}){
 assert.ok(['e30cd84efc6da71b35c01368681baa11d3facf98','afcd52d603c98b1168cc8cd1359d6c0fafcce354','bb2860ca583107d9c3a4198353dda3a38d97f266'].includes(blob(reader('qa/certification/cell-publication-e1.mjs'))),'stale R243 workflow reader');
 for(const [p,h] of Object.entries(pins)){
  if(p==='qa/certification/cell-study-level-repairs.mjs'||p==='qa/certification/cell-study-remaining-pairs.mjs'||p==='qa/certification/cell-study-reserved-repairs.mjs'||p==='qa/certification/cell-study-pair-repairs.mjs')continue;
  let bytes=reader(p);
  // Reconstruct the prior reader only for the exact #308 adaptation.
  // Pin the newly imported helper as well. The execution check still
  // reads the actual CI file and rejects any unreviewed successor.
  if(p==='qa/certification/cell-study-current-evidence.mjs'&&blob(bytes)==='4e3f7c2e334849e7d6018738473f524aff61a1a0'){
   assert.ok(['6c1dae514649cb43ecbe5e42e4ffdd733e3e14a9','afcd52d603c98b1168cc8cd1359d6c0fafcce354','bb2860ca583107d9c3a4198353dda3a38d97f266'].includes(blob(reader('qa/certification/cell-publication-e1.mjs'))),
    'stale R243 workflow reader');
   bytes=Buffer.from(bytes.toString()
    .replace("import {assertCellWorkflow} from './cell-publication-e1.mjs';\n",'')
    .replace("assertCellWorkflow(reader('.github/workflows/deploy.yml'));",
     "assert.equal(blob(reader('.github/workflows/deploy.yml')),'a88e26c0668275d9a0fbb120ab878931a62dfc9f');"));
  }
  // Verify historical bytes by reversing exactly the two opt-in additions.
  if(p==='qa/certification/cell-study-current-evidence.mjs'&&blob(bytes)==='34ed8be28ed02086edc3dc0fc567e3280863690c'){
   bytes=Buffer.from(bytes.toString().replace('includeDossier=false,','')
    .replace('...(includeDossier&&obs?{observedCriteria:obs.d.criteria}:{}),',''));
  }
  if(p==='qa/certification/cell-study-current-evidence.mjs' && blob(bytes)==='5c930d7a9d0375cb88c8d47a75159e5494626b5c')continue;
  assert.equal(blob(bytes),h,'stale R243 review dependency '+p);
 }
 const canonical=projectCellStudyReservedRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale local G identity '+q.id);
 const reserved_focus=reviewCellReservedFocus(projection);
 const evidence=observeCurrentCellStudyEvidence({projection});
 const obs=new Map(evidence.records.map(x=>[x.id,x]));
 const audit=auditIdentities(projection.rows);assert.equal(audit.distinctStimuli,168);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 const records=[],families=[],capacity=[];
 for(const [level,groups] of Object.entries(review)){
  assert.equal(groups.length,10);
  const study=projection.rows.filter(q=>q.bankRole==='estudio'&&q.level===level);
  assert.equal(study.length,50);
  for(const [i,[family,scope,notes]] of groups.entries()){
   assert.equal(notes.length,5);const members=study.slice(i*5,i*5+5);assert.ok(members.every(q=>q.familyId==='cell-study-'+family));
   const memberKeys=new Set(members.map(stimulusKey));assert.equal(memberKeys.size,5);
   families.push({level,family:'cell-study-'+family,scope,member_ids:members.map(q=>q.id),reviewed_designs:5,reason:'Cinco estímulos inspeccionados por familia; recurrencia conceptual pertinente al contenido finito. No se exige una operación inédita por ID. Las variantes conservan tarea visible distinta y función de consolidación. El agotamiento formal y distribución deben sustentarse con P0 y sesión real antes de G integral.'});
   for(const [j,q] of members.entries()){
    const note=notes[j],tag=note.slice(0,1);
    assert.ok(['D','V','R'].includes(tag)&&note.length>12);
    const local_decision=tag==='R'?'REVIEW_RESERVED_FOCUS':tag==='V'?'CONTROLLED_VARIANT_LOCAL':'DISTINCT_TASK_LOCAL';
    records.push({id:q.id,content_hash:digest(q),level,objective:q.objective,family:q.familyId,local_decision,reason:note.slice(2),peers:members.filter(x=>x.id!==q.id).map(x=>({id:x.id,content_hash:digest(x)})),afh_observed:obs.get(q.id).afh_observed,G:{status:'PARTIAL',score:null,reason:'Adjudicación de diseño local y contraste conceptual reservado; falta reconciliar alcance externo y autoridad de admisión.'},semantic_status:'REVIEW',new_pass:0});
   }
  }
  const scope={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const m=measureFiveSessions(study,(bank,history)=>assembleFreshStudy(bank,scope,history,()=>.41));
  assert.ok(m.complete&&m.distinct===50&&m.forms.length===5&&m.forms.every(f=>f.length===10));
  const ids=m.forms.flat();assert.equal(new Set(ids).size,50);assert.equal(new Set(ids.map(id=>stimulusKey(by.get(id)))).size,50);
  capacity.push({level,sessions:m.forms.map(ids=>({ids,family_counts:Object.fromEntries(groups.map(([f])=>[f,ids.filter(id=>by.get(id).familyId==='cell-study-'+f).length]))})),distinct:50,fixture_only:true});
 }
 const reserved=reservedReview.map(([suffix,reason])=>{const q=by.get('adm-simulacro-celula-'+suffix);assert.ok(q&&q.bankRole==='simulacro');return {id:q.id,content_hash:digest(q),reason,decision:suffix==='basico-001'?'DISTINCT_PEDAGOGICAL_STIMULUS':'DISTINCT_CONCEPTUAL_SCOPE',new_pass:0};});
 assert.equal(reserved.length,18);assert.equal(new Set(reserved.map(x=>x.id)).size,18);
 assert.equal(records.length,150);assert.equal(new Set(records.map(x=>x.id)).size,150);
 return {authority:'CURRENT_STUDY_LOCAL_G_REVIEW_NO_PASS',records,families,reserved,reserved_focus,capacity,summary:{study:150,families:families.length,local_distinct:records.filter(r=>r.local_decision==='DISTINCT_TASK_LOCAL').length,local_controlled:records.filter(r=>r.local_decision==='CONTROLLED_VARIANT_LOCAL').length,local_reserved_focus:records.filter(r=>r.local_decision==='REVIEW_RESERVED_FOCUS').length,reserved_reviewed:18,fixture_sessions:15,exact_AF_H:evidence.summary.exact_AF_H,full_G_pending:150,new_pass:0},publication_authorized:false};
}
