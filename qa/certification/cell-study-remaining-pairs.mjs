// R241 replaces one member of each of the 15 R240 retained pairs; no PASS.
import assert from 'node:assert/strict';
import {projectCellStudyLevelRepairs,reviewCellLevelPairs} from './cell-study-level-repairs.mjs';
import {digest} from './incremental-index.mjs';
const specs=[
  [
    "basico-005",
    "basico-001",
    "CE-01",
    "Una célula de un tejido incorpora nutrientes del medio y expulsa productos de desecho. ¿Qué necesita del entorno para mantener esas funciones?",
    "Intercambio de sustancias con el medio",
    "Las funciones celulares dependen del intercambio de materia con el ambiente, aunque se realicen dentro de la célula.",
    [
      [
        "Formar primero un órgano completo",
        "Una célula puede intercambiar sustancias sin constituir por sí sola un órgano."
      ],
      [
        "Eliminar su membrana plasmática",
        "La membrana regula el intercambio; no necesita desaparecer."
      ],
      [
        "Convertirse en una partícula viral",
        "La organización celular permite realizar las funciones descritas."
      ]
    ],
    "Reconocer dependencia ambiental, no identificar postulado de unidad funcional."
  ],
  [
    "basico-010",
    "basico-006",
    "CE-01",
    "Un microorganismo unicelular realiza sus funciones vitales dentro de una sola célula. ¿Qué nivel de organización corresponde al microorganismo completo?",
    "Organismo constituido por una célula",
    "Un organismo unicelular consta de una célula completa; no equivale a un tejido ni a un componente aislado.",
    [
      [
        "Organelo aislado",
        "Un organelo es parte de una célula."
      ],
      [
        "Tejido de muchas células",
        "El enunciado indica una sola célula."
      ],
      [
        "Órgano formado por varios tejidos",
        "Un organismo unicelular no tiene esa organización tisular."
      ]
    ],
    "Reconocer escala organismo/célula, no identificar unidad por metabolismo."
  ],
  [
    "basico-033",
    "basico-012",
    "CE-03",
    "Una ficha indica que el núcleo contiene cromosomas. ¿Qué clase de información se conserva principalmente en el ADN de esos cromosomas?",
    "Información hereditaria",
    "El ADN contiene información genética hereditaria; los cromosomas organizan ese material.",
    [
      [
        "Una reserva de agua vacuolar",
        "El almacenamiento de agua se relaciona con la vacuola."
      ],
      [
        "Una cubierta mecánica de celulosa",
        "La celulosa forma parte de la pared vegetal."
      ],
      [
        "Una colección de proteínas ya secretadas",
        "Las proteínas secretadas no son la información genética del ADN."
      ]
    ],
    "Reconocer naturaleza de información nuclear, no identificar el núcleo."
  ],
  [
    "basico-013",
    "basico-021",
    "CE-02",
    "Un modelo bacteriano y uno eucariota contienen ribosomas. ¿Qué relación correcta une estos complejos con los dos modelos?",
    "Son maquinaria celular compartida; no requieren que el ADN esté dentro de un núcleo delimitado",
    "Los ribosomas participan en traducción en ambos tipos celulares, aunque su organización nuclear difiera.",
    [
      [
        "Solo son funcionales dentro de un núcleo",
        "Los procariotas también poseen ribosomas funcionales."
      ],
      [
        "Son una envoltura que rodea los cromosomas",
        "Los ribosomas no forman una envoltura nuclear."
      ],
      [
        "Son exclusivos de las células con cloroplastos",
        "Las células no fotosintéticas también tienen ribosomas."
      ]
    ],
    "Relacionar maquinaria compartida con organización nuclear, no nombrar estructura."
  ],
  [
    "basico-034",
    "basico-021",
    "CE-03",
    "Una cadena recién sintetizada está constituida por aminoácidos unidos. ¿Qué tipo de producto representa?",
    "Un polipéptido",
    "Una cadena de aminoácidos unidos por enlaces peptídicos es un polipéptido; la traducción produce estas cadenas.",
    [
      [
        "Un cromosoma completo",
        "Los cromosomas contienen ADN organizado, no son una sola cadena de aminoácidos."
      ],
      [
        "Una molécula de ATP",
        "El ATP no es una cadena de aminoácidos."
      ],
      [
        "Una pared de celulosa",
        "La celulosa es un polisacárido."
      ]
    ],
    "Reconocer categoría del producto de traducción, no nombrar ribosoma."
  ],
  [
    "basico-014",
    "basico-030",
    "CE-02",
    "En dos modelos celulares típicos, el límite plasmático rodea el citoplasma y el material hereditario queda dentro de la célula. ¿Cuál afirmación sobre la ubicación del límite es correcta?",
    "Rodea la célula completa tanto en procariotas como en eucariotas",
    "La membrana plasmática delimita la unidad celular completa en ambos tipos; no se confunde con la envoltura del núcleo.",
    [
      [
        "Rodea solo el ADN de las células eucariotas",
        "La envoltura nuclear rodea el compartimento nuclear, no toda la célula."
      ],
      [
        "Está ausente en los procariotas",
        "Los procariotas poseen membrana plasmática."
      ],
      [
        "Solo rodea los ribosomas",
        "Los ribosomas no constituyen una célula completa."
      ]
    ],
    "Reconocer extensión del límite en dos organizaciones, no nombrar membrana."
  ],
  [
    "basico-050",
    "basico-030",
    "CE-03",
    "En un esquema sin pared, dos etiquetas señalan el citosol y el líquido exterior. Una sustancia pasa del exterior al citosol. ¿Qué relación espacial describe ese movimiento?",
    "Pasa de fuera de la célula a su medio interno",
    "El citosol forma parte del medio interno; atravesar desde el líquido exterior implica ingresar a la célula.",
    [
      [
        "Pasa del núcleo al exterior",
        "El punto de origen indicado es el líquido exterior, no el núcleo."
      ],
      [
        "Permanece fuera de la célula",
        "El destino indicado es el citosol."
      ],
      [
        "Pasa de un tejido a un órgano",
        "Se describe un intercambio entre dos lados del límite de una célula."
      ]
    ],
    "Interpretar dirección de intercambio, no nombrar frontera."
  ],
  [
    "basico-039",
    "basico-031",
    "CE-04",
    "Una célula vegetal fotosintética posee cloroplastos. ¿Qué recurso ambiental utiliza la fotosíntesis como fuente de energía?",
    "La luz",
    "La fotosíntesis utiliza energía luminosa para formar compuestos orgánicos; no obtiene esa energía de la pared ni del núcleo.",
    [
      [
        "La rigidez de la pared",
        "La pared proporciona soporte mecánico."
      ],
      [
        "La envoltura nuclear",
        "La envoltura delimita el genoma nuclear."
      ],
      [
        "El tamaño de la vacuola",
        "El volumen vacuolar no es una fuente de energía luminosa."
      ]
    ],
    "Reconocer fuente energética del proceso, no identificar organelo pigmentado."
  ],
  [
    "basico-045",
    "basico-042",
    "CE-04",
    "Una célula de raíz confirmada no tiene cloroplastos, pero conserva mitocondrias y membrana. ¿Qué actividad celular sigue siendo compatible con esas estructuras?",
    "Respirar y regular el intercambio de sustancias",
    "Las mitocondrias pueden participar en respiración y la membrana regula intercambio aun en tejidos vegetales no fotosintéticos.",
    [
      [
        "Captar luz mediante cloroplastos ausentes",
        "El modelo no posee esos organelos."
      ],
      [
        "Realizar únicamente funciones propias de un virus",
        "La célula conserva organización celular."
      ],
      [
        "Perder todo intercambio porque carece de cloroplastos",
        "La regulación del intercambio depende de la membrana."
      ]
    ],
    "Reconocer funciones conservadas, no asignar modelo por ausencia de cloroplastos."
  ],
  [
    "basico-049",
    "basico-028",
    "CE-03",
    "En una célula vegetal, una leyenda identifica la vacuola central como depósito de agua y solutos. ¿Qué función mecánica se relaciona con el agua almacenada?",
    "Contribuir a la presión interna contra la pared",
    "El contenido acuoso de la vacuola contribuye a la turgencia, presión interna que actúa contra la pared.",
    [
      [
        "Fabricar cadenas de aminoácidos",
        "La traducción corresponde a los ribosomas."
      ],
      [
        "Clasificar cromosomas por tamaño",
        "No es una función de almacenamiento acuoso."
      ],
      [
        "Crear la envoltura nuclear a partir de celulosa",
        "La envoltura nuclear es distinta de la pared vegetal."
      ]
    ],
    "Relacionar agua con turgencia, no identificar compartimento acuoso."
  ],
  [
    "basico-048",
    "basico-029",
    "CE-03",
    "En un esquema eucariota se distinguen citosol, mitocondrias y núcleo. ¿Qué elementos forman parte del citoplasma en ese esquema?",
    "Citosol y mitocondrias, fuera del núcleo",
    "El citoplasma comprende citosol y estructuras extranucleares como mitocondrias; no incluye el núcleo.",
    [
      [
        "Solo el núcleo",
        "El núcleo es un compartimento distinto del citoplasma."
      ],
      [
        "Citosol y núcleo, pero no mitocondrias",
        "Las mitocondrias son organelos citoplasmáticos."
      ],
      [
        "Solo el líquido exterior",
        "El líquido exterior no integra el citoplasma."
      ]
    ],
    "Seleccionar componentes incluidos en una región conocida, no identificar región señalada."
  ],
  [
    "avanzado-048",
    "avanzado-031",
    "CE-03",
    "Un modelo vegetal contiene dos barreras en serie: pared permeable al soluto S y membrana con un transportador específico de S. En el grupo A se retira la pared y el transportador funciona; en B se conserva la pared y se bloquea el transportador. Un tercer grupo C pierde pared y transportador. En todos los casos se conserva la membrana y S no dispone de otra vía de entrada. ¿Qué patrón de entrada predice el modelo?",
    "A admite entrada de S; B y C no, porque el transportador es la condición necesaria en este modelo",
    "La pared permite el paso de S y su retiro no elimina el transporte membranoso. B y C carecen de transportador funcional y no tienen ruta alternativa, por lo que no admiten entrada por esa vía.",
    [
      [
        "Solo B admite entrada porque conserva la pared",
        "La pared no sustituye el transportador bloqueado."
      ],
      [
        "A y C admiten entrada porque perdieron pared",
        "C también perdió el transportador necesario y conserva membrana."
      ],
      [
        "Los tres admiten entrada por igual porque todos conservan membrana",
        "La membrana conservada no garantiza una vía funcional para S."
      ]
    ],
    "Inferir necesidad de un componente mediante tres combinaciones, no distinguir dos efectos mecánicos."
  ],
  [
    "avanzado-040",
    "avanzado-036",
    "CE-04",
    "Una muestra de hoja y una de raíz, ambas de una misma planta confirmada, se analizan por separado. El ensayo X usa un marcador de cloroplastos que solo reconoce una proteína presente cuando estos organelos están desarrollados; Y permite observar plastidios de reserva sin detectar esa proteína. En raíz, X es negativo y Y muestra plastidios de reserva; en hoja, X es positivo. Un informe afirma que la raíz carece de todo plastidio. ¿Qué objeción integra las dos técnicas?",
    "El resultado negativo de X no excluye otros plastidios; Y demuestra plastidios de reserva en la raíz",
    "X identifica una señal restringida a cloroplastos desarrollados. Y identifica plastidios de reserva por otra evidencia; los datos no respaldan ausencia de todos los plastidios.",
    [
      [
        "X invalida Y porque todos los plastidios tienen necesariamente la misma proteína detectable",
        "El enunciado limita la señal de X a cloroplastos desarrollados."
      ],
      [
        "Y demuestra que todos los plastidios de raíz son cloroplastos funcionales",
        "Y identifica plastidios de reserva, no actividad fotosintética."
      ],
      [
        "La raíz debe clasificarse como animal porque X es negativo",
        "El origen vegetal está confirmado y X no determina procedencia."
      ]
    ],
    "Evaluar alcance de dos marcadores de subtipos de organelos, no explicar respiración en raíz."
  ],
  [
    "avanzado-050",
    "avanzado-023",
    "CE-03",
    "En un modelo de secreción se siguen dos poblaciones de una misma proteína. A fue marcada antes de una intervención y ya había llegado al exterior; B se sintetiza después. La intervención no cambia la cantidad de B recién fabricada, pero reduce su llegada al exterior. El ensayo termina antes de medir su ubicación interna. ¿Qué conclusión puede sostenerse sin atribuir una etapa concreta?",
    "La fabricación de B continúa, pero su entrega disminuye; la etapa interna responsable todavía no está localizada",
    "La marca temporal distingue la carga nueva de la previamente exportada. La síntesis de B se mantiene y su llegada baja, pero sin seguimiento de compartimentos no se puede determinar si falla entrada, clasificación o transporte posterior.",
    [
      [
        "El aparato de Golgi es necesariamente el único sitio lesionado",
        "No se midió la ubicación interna de B."
      ],
      [
        "La detección exterior de A prueba que B se entrega normalmente",
        "A llegó antes de intervenir y no informa sobre la entrega posterior de B."
      ],
      [
        "La intervención impidió toda fabricación de B",
        "Se comprobó que la cantidad recién fabricada no cambió."
      ]
    ],
    "Distinguir cohortes temporales y no localizar fallo sin evidencia, no inferir clasificación errónea."
  ],
  [
    "avanzado-043",
    "avanzado-037",
    "CE-04",
    "Un modelo comparativo de hoja y músculo registra cantidad de mitocondrias por célula. La hoja tiene 30 y el músculo 60. El ATP aportado por respiración durante el mismo intervalo es de 90 y 120 unidades, respectivamente. Si solo se comparan promedios de aporte por mitocondria, ¿qué conclusión permiten los datos sin atribuirla a todos los tejidos?",
    "En estas muestras, el promedio es 3 en hoja y 2 en músculo; contar organelos no basta para inferir el aporte medio",
    "Dividir 90 entre 30 da 3 y 120 entre 60 da 2. El músculo aporta más en total, pero la hoja presenta mayor promedio por organelo. La comparación no establece una regla universal por origen.",
    [
      [
        "El músculo tiene promedio doble porque tiene el doble de mitocondrias",
        "Su ATP total no es doble y el promedio se calcula dividiendo por cantidad."
      ],
      [
        "La hoja tiene promedio menor porque aporta menos ATP total",
        "El total y el promedio por organelo son medidas diferentes."
      ],
      [
        "La hoja no tiene respiración porque es vegetal",
        "Se midió aporte respiratorio de 90 unidades."
      ]
    ],
    "Calcular aporte medio y limitar generalización, no refutar exclusividad mediante inhibición."
  ]
];
const id=s=>'adm-estudio-celula-'+s;
let _remainingCache;
export function projectCellStudyRemainingPairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _remainingCache) return structuredClone(_remainingCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyLevelRepairs();
 const canonical=projectCellStudyLevelRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale R240 identity '+q.id);
 const held=reviewCellLevelPairs().pairs.slice(8);assert.equal(held.length,15);
 const patches=new Map(specs.map(s=>[id(s[0]),s]));assert.equal(patches.size,15);
 const changes=[];
 const rows=projection.rows.map(q=>{
 const s=patches.get(q.id);if(!s)return q;
 const [,peer,objective,prompt,answer,explanation,wrong,reason]=s;
 assert.equal(q.objective,objective);assert.equal(q.bankRole,'estudio');
 const pair=held.find(r=>r.members.some(m=>m.id===q.id&&m.content_hash===digest(q))&&r.members.some(m=>m.id===id(peer)));
 assert.ok(pair,'missing exact retained pair '+q.id);
 const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);assert.equal(new Set(options).size,4);
 const why=new Map(wrong),next={...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:why.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.notEqual(digest(q),digest(next));assert.equal(next.candidateOnly,true);assert.equal(next.semantic_status,'REVIEW');
 changes.push({id:q.id,bank_role:q.bankRole,predecessor_hash:digest(q),content_hash:digest(next),peer:pair.members.find(m=>m.id!==q.id),reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});return next;
 });
 assert.equal(changes.length,15);assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 // The retained advanced-023 still needs direct comparison to reserved advanced-003.
 const reserved=rows.find(q=>q.id==='adm-simulacro-celula-avanzado-003'),study=rows.find(q=>q.id===id('avanzado-023'));
 assert.ok(reserved&&study);
 const outstanding=[{members:[study,reserved].map(q=>({id:q.id,content_hash:digest(q),bank_role:q.bankRole})),decision:'HOLD_RESERVED_COMPARISON',reason:'Comparar localización de destino incorrecto con síntesis conservada frente al examen reservado; reparar 050 no resuelve 023.',new_pass:0}];
 const _result={authority:'CELL_REMAINING_PAIR_PROJECTION_NO_PASS',rows,changes,outstanding,summary:{study:150,exam:18,changed:15,unchanged_study:135,unchanged_exam:18,full_G_pending:150,new_pass:0},publication_authorized:false};
 if(!hasProjection) _remainingCache=structuredClone(_result);
 return _result;
}
