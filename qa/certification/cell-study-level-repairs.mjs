// R240: exact successor layer, material comparisons by identity, no admission.
import assert from 'node:assert/strict';
import {projectCellStudyPairRepairs} from './cell-study-pair-repairs.mjs';
import {digest} from './incremental-index.mjs';
const specs=[
  [
    "basico-015",
    "basico-011",
    "CE-02",
    "En una leyenda de arquea, N señala el nucleoide y C señala el citoplasma completo. ¿Cómo se relacionan N y C?",
    "N es una región de C sin envoltura nuclear",
    "El nucleoide es la región del citoplasma donde se organiza el cromosoma, no un compartimento separado por envoltura nuclear.",
    [
      [
        "C es una región encerrada dentro de N",
        "El citoplasma no está contenido dentro del nucleoide."
      ],
      [
        "N se encuentra fuera de la célula",
        "El nucleoide se ubica dentro del límite celular."
      ],
      [
        "N y C son dos núcleos delimitados",
        "La arquea tiene organización procariota, sin núcleo delimitado."
      ]
    ],
    "Reconocer una relación de inclusión, no nombrar la región cromosómica."
  ],
  [
    "basico-025",
    "basico-024",
    "CE-03",
    "Una vesícula de transporte mantiene una proteína en su interior, separada del líquido citoplasmático mientras se desplaza. ¿Qué componente de la vesícula proporciona esa separación?",
    "La membrana que rodea su contenido",
    "La membrana de la vesícula delimita su espacio interno y permite mantener la carga separada del citosol durante el transporte.",
    [
      [
        "La proteína que lleva en su interior",
        "La carga es el contenido transportado, no su límite."
      ],
      [
        "El núcleo de la célula",
        "La envoltura nuclear no rodea cada vesícula."
      ],
      [
        "La pared celular exterior",
        "La pared no delimita el espacio interno de una vesícula."
      ]
    ],
    "Distinguir límite y carga, no identificar el transportador."
  ],
  [
    "basico-035",
    "basico-032",
    "CE-03",
    "Una ficha representa una mitocondria con una flecha de salida rotulada ATP. ¿Qué clase de elemento identifica ese rótulo?",
    "Una molécula que participa en la transferencia de energía celular",
    "El ATP es una molécula utilizada en transferencias energéticas; no es un organelo ni una estructura de soporte.",
    [
      [
        "Un segundo organelo dentro de la mitocondria",
        "ATP designa una molécula, no un compartimento."
      ],
      [
        "Una pared de celulosa",
        "La celulosa cumple una función de soporte, no representa ATP."
      ],
      [
        "Un tipo de célula eucariota",
        "ATP no identifica un tipo celular."
      ]
    ],
    "Reconocer la naturaleza del producto energético, no identificar el organelo."
  ],
  [
    "basico-040",
    "basico-036",
    "CE-04",
    "Una leyenda de los modelos típicos de raíz y epitelio usa los términos «núcleo» y «eucariota». ¿Qué diferencia hay entre esos términos?",
    "Núcleo nombra una estructura; eucariota describe un tipo de organización celular",
    "El núcleo es un compartimento; eucariota caracteriza la organización de la célula completa. Ambos modelos típicos pueden tener esa organización.",
    [
      [
        "Ambos nombran dos organelos distintos",
        "Eucariota no es un organelo."
      ],
      [
        "Núcleo designa un tejido y eucariota una molécula",
        "Ninguno de esos términos corresponde a esas categorías."
      ],
      [
        "Eucariota nombra solo una estructura de las células animales",
        "La organización eucariota también incluye las células vegetales."
      ]
    ],
    "Diferenciar categoría de organización y estructura, no identificar el rasgo compartido."
  ],
  [
    "avanzado-019",
    "avanzado-015",
    "CE-02",
    "Una célula con envoltura nuclear comprobada se separa en dos fracciones. Un marcador exclusivo del compartimento nuclear, que no cambia de identidad durante la separación, aparece en la fracción destinada al citoplasma. Un informe atribuye cualquier señal de esa fracción únicamente a componentes originalmente citoplasmáticos. ¿Qué revisión exige el control?",
    "La fracción citoplasmática contiene material de origen nuclear; no toda señal de esa fracción identifica su ubicación original",
    "El marcador exclusivo nuclear detectado en la fracción citoplasmática demuestra mezcla durante la separación. La ubicación de una señal después del procedimiento no equivale automáticamente a su ubicación en la célula intacta.",
    [
      [
        "El marcador demuestra que la célula original era procariota",
        "Se comprobó su envoltura nuclear antes del procedimiento."
      ],
      [
        "El marcador dejó de ser nuclear por aparecer en otra fracción",
        "Se establece que conserva su identidad; cambia su ubicación durante el procedimiento."
      ],
      [
        "La detección permite atribuir todas las moléculas de la fracción al núcleo",
        "Un marcador de mezcla no determina el origen de todas las moléculas."
      ]
    ],
    "Interpretar contaminación de una fracción mediante un marcador de procedencia, no solo ausencia del núcleo en una fracción."
  ],
  [
    "avanzado-025",
    "avanzado-022",
    "CE-03",
    "En un modelo de vía secretora, las cadenas X e Y se fabrican normalmente. X lleva una señal de entrada al retículo y entra; Y carece de ella y queda en el citosol. Al intercambiar únicamente esa señal, X queda fuera e Y entra. Una tercera cadena Z se fabrica con normalidad y recibe la misma señal funcional. ¿Qué predicción apoya el modelo y cuál es su límite?",
    "Z puede ingresar al retículo; el ensayo no demuestra que después llegue a su destino final",
    "El intercambio de señal cambia la entrada sin alterar la síntesis, de modo que la señal funcional predice ingreso de Z en este modelo. No se midieron clasificación en Golgi ni entrega posterior.",
    [
      [
        "Z no puede fabricarse porque recibió la señal",
        "La síntesis de Z está comprobada."
      ],
      [
        "Z necesariamente llega a la superficie porque puede ingresar al retículo",
        "El ingreso es una etapa inicial; no demuestra las etapas posteriores."
      ],
      [
        "La entrada depende de la identidad X o Y y no de la señal",
        "Al intercambiar la señal también se intercambia el resultado de entrada."
      ]
    ],
    "Inferir suficiencia de una señal en un modelo controlado y limitar alcance; no localizar un fallo de entrada."
  ],
  [
    "avanzado-047",
    "avanzado-026",
    "CE-03",
    "En dos modelos celulares se mide la misma cantidad de ATP al inicio y al final de un intervalo. Durante ese intervalo, A fabrica 40 unidades y utiliza 40; B fabrica 20 y utiliza 20. No se midió qué vías producen el ATP. ¿Qué conclusión diferencia el inventario de ATP de su recambio?",
    "Ambas mantienen su inventario; A recambia el doble de ATP que B, sin que se conozca la contribución de cada vía",
    "En ambos modelos producción menos consumo es cero; los inventarios permanecen. A fabrica y utiliza 40 unidades frente a 20 de B, por lo que su recambio es doble. El ensayo no identifica la vía productora.",
    [
      [
        "Ambas tienen el mismo recambio porque conservan igual inventario",
        "Un mismo saldo puede resultar de cantidades producidas y utilizadas diferentes."
      ],
      [
        "A acumula 20 unidades más que B",
        "A utiliza todas las 40 unidades que fabrica; su saldo es cero."
      ],
      [
        "A obtiene exactamente el doble de ATP mitocondrial que B",
        "No se midieron contribuciones por vía."
      ]
    ],
    "Distinguir saldo y recambio energético, no explicar ATP residual tras inhibición respiratoria."
  ],
  [
    "avanzado-049",
    "avanzado-033",
    "CE-03",
    "En un modelo de turgencia, dos células vegetales de tamaños distintos conservan sus paredes y presentan igual presión interna medida. La vacuola de A contiene más agua en volumen absoluto que la de B. Un informe afirma que A tiene necesariamente mayor turgencia por ese volumen. ¿Qué evaluación integra ambos datos?",
    "La afirmación no se sostiene: la presión medida es igual; el volumen absoluto no permite ordenar la turgencia de células de tamaños distintos",
    "La turgencia se refiere a presión interna contra la pared, no al volumen absoluto de agua. La medición directa de presión es igual y los tamaños difieren; el volumen por sí solo no establece mayor turgencia.",
    [
      [
        "A tiene mayor presión porque su volumen es mayor, aunque la medición sea igual",
        "La medición directa establece igual presión."
      ],
      [
        "B carece de turgencia porque contiene menos agua",
        "B presenta la misma presión medida que A."
      ],
      [
        "Las dos paredes se rompieron porque difieren los volúmenes",
        "El registro confirma paredes conservadas; diferencia de volumen no demuestra ruptura."
      ]
    ],
    "Evaluar una inferencia basada en volumen absoluto frente a presión medida, no predecir recuperación al rehidratar."
  ]
];
const holds=[
  [
    "basico-001",
    "basico-005",
    "Unidad funcional por metabolismo de una célula aislada."
  ],
  [
    "basico-006",
    "basico-010",
    "Reconocer organización celular por actividad metabólica."
  ],
  [
    "basico-012",
    "basico-033",
    "Identificar núcleo por cromatina y envoltura."
  ],
  [
    "basico-013",
    "basico-021",
    "Identificar ribosoma por ensamblaje de aminoácidos."
  ],
  [
    "basico-021",
    "basico-034",
    "Identificar ribosoma por formación del polipéptido."
  ],
  [
    "basico-014",
    "basico-030",
    "Identificar membrana por delimitación del medio interno."
  ],
  [
    "basico-030",
    "basico-050",
    "Identificar límite externo de célula sin pared."
  ],
  [
    "basico-031",
    "basico-039",
    "Identificar cloroplasto por pigmentos en hoja."
  ],
  [
    "basico-042",
    "basico-045",
    "Asignar modelo vegetal no fotosintético por pared y ausencia de cloroplastos."
  ],
  [
    "basico-028",
    "basico-049",
    "Identificar vacuola por gran compartimento acuoso."
  ],
  [
    "basico-029",
    "basico-048",
    "Identificar citoplasma como región extranuclear."
  ],
  [
    "avanzado-031",
    "avanzado-048",
    "Disociar flujo y resistencia con intervenciones separadas."
  ],
  [
    "avanzado-036",
    "avanzado-040",
    "Interpretar tejido vegetal no fotosintético pese a respiración."
  ],
  [
    "avanzado-023",
    "avanzado-050",
    "Localizar alteración de destino de carga con síntesis conservada; contrastar también examen avanzado 003."
  ],
  [
    "avanzado-037",
    "avanzado-043",
    "Intervención mitocondrial en hoja y fijación conservada; reabrir comparación material pese a decisión focal anterior."
  ]
];
const id=s=>'adm-estudio-celula-'+s;
let _reviewLevelCache;
export function reviewCellLevelPairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _reviewLevelCache) return structuredClone(_reviewLevelCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyPairRepairs();
 const canonical=projectCellStudyPairRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale level peer '+q.id);
 const pairs=[...specs.map(s=>[s[0],s[1],'Repetición material del predecesor: '+s[7]]),...holds].map(([a,b,reason])=>{
 const members=[a,b].map(s=>{const q=by.get(id(s));assert.ok(q&&q.bankRole==='estudio');return {id:q.id,content_hash:digest(q),level:q.level};});
 assert.equal(members[0].level,members[1].level);
 return {members,decision:'HOLD_LOCAL_MATERIAL',reason,new_pass:0};
 });
 const _result={authority:'LEVEL_LOCAL_PAIR_REVIEW_NO_PASS',pairs,summary:{pairs:pairs.length,repair_targets:specs.length,additional_pairs:holds.length,full_G_pending:150,new_pass:0}};
 if(!hasProjection) _reviewLevelCache=structuredClone(_result);
 return _result;
}
let _levelCache;
export function projectCellStudyLevelRepairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _levelCache) return structuredClone(_levelCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyPairRepairs();
 const review=reviewCellLevelPairs({projection}),patch=new Map(specs.map(s=>[id(s[0]),s])),changes=[];
 assert.equal(patch.size,8);
 const rows=projection.rows.map(q=>{
 const s=patch.get(q.id);if(!s)return q;
 const [suffix,peer,objective,prompt,answer,explanation,wrong,reason]=s;
 assert.equal(q.objective,objective);assert.equal(q.bankRole,'estudio');
 const pair=review.pairs.find(r=>r.members.some(m=>m.id===q.id&&m.content_hash===digest(q))&&r.members.some(m=>m.id===id(peer)));
 assert.ok(pair);const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);assert.equal(new Set(options).size,4);
 const why=new Map(wrong);
 const next={...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:why.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.notEqual(digest(next),digest(q));assert.equal(next.semantic_status,'REVIEW');assert.equal(next.candidateOnly,true);
 changes.push({id:q.id,bank_role:q.bankRole,predecessor_hash:digest(q),content_hash:digest(next),peer:pair.members.find(m=>m.id!==q.id),reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
 return next;
 });
 assert.equal(changes.length,8);assert.equal(rows.length,168);
 const _result={authority:'CELL_LEVEL_SUCCESSOR_PROJECTION_NO_PASS',rows,changes,summary:{study:150,exam:18,changed:8,unchanged_study:142,unchanged_exam:18,full_G_pending:150,new_pass:0},publication_authorized:false};
 if(!hasProjection) _levelCache=structuredClone(_result);
 return _result;
}
