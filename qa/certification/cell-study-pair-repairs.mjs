// R239: replace one member of each of six held pairs; no admission.
import assert from 'node:assert/strict';
import {projectCellStudyLocalRepair,reviewIntermediateLocalPairs} from './cell-study-local-repair.mjs';
import {digest} from './incremental-index.mjs';
const specs=[
  [
    "005",
    "CE-01",
    "En un cultivo se cuentan 12 células al inicio y 12 al final. El seguimiento registra cuatro divisiones completas, cada una con dos hijas en lugar de una progenitora, y la desaparición de cuatro células. ¿Por qué el recuento final no contradice la formación de células nuevas?",
    "Las divisiones agregaron cuatro unidades netas y las pérdidas compensaron ese aumento",
    "Cada división de una progenitora en dos hijas aumenta el recuento en una unidad; cuatro divisiones agregan cuatro y cuatro pérdidas las compensan. Un saldo nulo no significa ausencia de formación.",
    [
      [
        "No ocurrió ninguna división porque ambos recuentos son iguales",
        "El seguimiento registró cuatro divisiones completas."
      ],
      [
        "Cada división agregó dos unidades netas y el recuento necesariamente subió a 16",
        "Dos hijas reemplazan a una progenitora; el aumento neto por división es uno."
      ],
      [
        "Las desapariciones demostraron formación de células sin progenitoras",
        "La pérdida de células no constituye evidencia de su formación."
      ]
    ],
    "Balance de formación y pérdida, no inferencia de un registro final aislado."
  ],
  [
    "010",
    "CE-01",
    "Un compartimento con células infectadas se conecta a otro sin células mediante un paso que deja pasar partículas virales, pero no células. Las partículas del primer compartimento llevan una marca de origen comprobada que no se transfiere entre partículas. Después aparecen partículas con esa marca en el segundo. ¿Qué explica directamente su llegada?",
    "Desplazamiento de partículas desde el primer compartimento, sin demostrar producción local",
    "La marca identifica su origen y el paso permite su traslado. El receptor carece de células hospedadoras; la llegada de partículas no demuestra ensamblaje allí.",
    [
      [
        "División de las células del segundo compartimento",
        "El segundo compartimento no contiene células."
      ],
      [
        "Formación local de partículas solo por atravesar el paso",
        "El paso permite transporte, no aporta maquinaria para ensamblarlas."
      ],
      [
        "Transformación de las partículas en células hospedadoras",
        "No se observa adquisición de organización celular."
      ]
    ],
    "Transporte espacial frente a generación local, no persistencia temporal."
  ],
  [
    "015",
    "CE-02",
    "En un modelo celular se comprueba que los cromosomas permanecen dentro de una envoltura nuclear intacta. Un tratamiento reduce la incorporación de aminoácidos a proteínas sin modificar esa organización. Una ficha propone cambiar la clasificación a procariota por la menor síntesis. ¿Qué corrección corresponde?",
    "Conservar la clasificación eucariota: el cambio de actividad no modifica la organización nuclear demostrada",
    "La clasificación típica depende de la organización del genoma. Disminuir traducción no elimina una envoltura nuclear intacta ni convierte el modelo en procariota.",
    [
      [
        "Clasificar como procariota toda célula que fabrique menos proteínas",
        "La cantidad de proteína producida no distingue los tipos celulares."
      ],
      [
        "Concluir que desapareció la envoltura porque se redujo la traducción",
        "El enunciado establece que la envoltura permanece intacta."
      ],
      [
        "Clasificar como virus porque cambió una función celular",
        "Un cambio de actividad no elimina la organización celular observada."
      ]
    ],
    "Mantener clasificación ante perturbación funcional con organización conservada."
  ],
  [
    "030",
    "CE-03",
    "En un modelo de membrana hay un canal pasivo que solo permite atravesarla al soluto P, no al Q; no existen otras rutas para esos solutos. En el ensayo A, P está inicialmente solo fuera y Q solo dentro. En B se invierten sus posiciones. ¿Qué desplazamiento inicial predice el modelo?",
    "P entra en A y sale en B; Q no atraviesa en ninguno",
    "P puede cruzar por el canal pasivo desde donde está presente hacia donde inicialmente falta. Q no dispone de ruta, aunque cambie de lado. La selectividad no fija una única dirección.",
    [
      [
        "P entra en ambos ensayos y Q sale en ambos",
        "La dirección pasiva de P cambia al invertir su gradiente; Q no cruza."
      ],
      [
        "P y Q cruzan en sentidos opuestos en cada ensayo",
        "Q no tiene una vía disponible para atravesar la membrana."
      ],
      [
        "Ninguno cruza porque se invirtieron las posiciones iniciales",
        "P conserva una vía pasiva en ambos ensayos."
      ]
    ],
    "Dirección y selectividad bajo inversión de condiciones, no identificación de función."
  ],
  [
    "040",
    "CE-04",
    "Durante la preparación de una célula de hoja de origen confirmado se elimina su pared de celulosa sin dañar su membrana plasmática ni sus cloroplastos funcionales. Una ficha la reclasifica como animal porque ya no se observa pared. ¿Qué interpretación respeta el procedimiento?",
    "La ausencia de pared es consecuencia de la preparación; los cloroplastos y el origen confirmado no respaldan reclasificarla como animal",
    "La eliminación experimental de una estructura no cambia el origen de la célula. Los cloroplastos intactos son además compatibles con el modelo vegetal fotosintético.",
    [
      [
        "La eliminación de pared transforma necesariamente la célula en animal",
        "Retirar pared no cambia la procedencia biológica."
      ],
      [
        "La célula perdió necesariamente su membrana plasmática",
        "El procedimiento conservó la membrana."
      ],
      [
        "La presencia de cloroplastos demuestra que la pared sigue intacta",
        "Son estructuras diferentes; la pared fue retirada según el registro."
      ]
    ],
    "Interpretar pérdida de rasgo por preparación, no asignar etiquetas a dos tejidos."
  ],
  [
    "050",
    "CE-03",
    "En un modelo de traducción, dos mensajes indican respectivamente los órdenes de aminoácidos A–B–C y A–C–B. Hay ribosomas funcionales y disponibilidad igual de los tres aminoácidos en ambas preparaciones. Si se siguen los mensajes sin errores, ¿qué diferencia se espera en las cadenas producidas?",
    "Igual número y tipos de aminoácidos, pero distinto orden",
    "Los mensajes especifican secuencias diferentes. Los ribosomas forman las cadenas siguiendo ese orden; ambas contienen A, B y C una vez, pero B y C intercambian posiciones.",
    [
      [
        "Distinto número de aminoácidos, pero idéntico orden",
        "Los dos mensajes indican tres posiciones y cambian el orden."
      ],
      [
        "Las cadenas son idénticas porque contienen los mismos aminoácidos",
        "Tener los mismos componentes no implica tener la misma secuencia."
      ],
      [
        "La segunda preparación no puede traducirse porque cambia el orden del mensaje",
        "Ambas tienen maquinaria y aminoácidos disponibles; el cambio de secuencia no impide por sí mismo la traducción."
      ]
    ],
    "Inferir secuencia del producto, no predecir reducción de síntesis."
  ]
];
let _pairCache;
export function projectCellStudyPairRepairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _pairCache) return structuredClone(_pairCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyLocalRepair();
 const holds=reviewIntermediateLocalPairs({projection});assert.equal(holds.decisions.length,6);
 const patches=new Map(specs.map(s=>['adm-estudio-celula-intermedio-'+s[0],s]));
 assert.equal(patches.size,6);
 for(const hold of holds.decisions)assert.equal(hold.members.filter(q=>patches.has(q.id)).length,1);
 const changes=[];
 const rows=projection.rows.map(q=>{
  const s=patches.get(q.id);if(!s)return q;
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,'intermedio');assert.equal(q.objective,s[1]);
  const pair=holds.decisions.find(h=>h.members.some(m=>m.id===q.id&&m.content_hash===digest(q)));
  assert.ok(pair,'stale held predecessor '+q.id);
  const [,,prompt,answer,explanation,wrong,reason]=s;
  const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);
  assert.equal(new Set(options).size,4);const why=new Map(wrong);
  const next={...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:why.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.notEqual(digest(next),digest(q));assert.equal(next.candidateOnly,true);assert.equal(next.semantic_status,'REVIEW');
  changes.push({id:q.id,bank_role:'estudio',predecessor_hash:digest(q),content_hash:digest(next),peer:pair.members.find(x=>x.id!==q.id),reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return next;
 });
 assert.equal(changes.length,6);assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 const _result={authority:'CELL_LOCAL_PAIR_SUCCESSOR_PROJECTION_NO_PASS',rows,changes,summary:{study:150,exam:18,changed:6,unchanged_study:144,unchanged_exam:18,full_G_pending:150,new_pass:0},publication_authorized:false};
 if(!hasProjection) _pairCache=structuredClone(_result);
 return _result;
}
