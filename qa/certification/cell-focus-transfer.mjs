import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {energyTransfer} from './cell-energy-transfer.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';

// Each response is paired with the misconception that makes it plausible.
// The visible inference and the controls for distractors are kept separate.
const cases=[
 ['basico-010','Una descripción enumera una glándula completa, una capa de células que la recubre y una célula de esa capa. ¿Qué orden va de menor a mayor nivel de organización?',
 ['Capa, célula, glándula','Glándula, capa, célula','Célula, capa, glándula','Célula, glándula, capa'],
 ['La capa contiene varias células. No puede preceder a una de ellas en este orden.',
 'Es el recorrido desde el conjunto hasta una de sus partes. La pregunta pide el sentido contrario.',
 'Cada paso reúne unidades del nivel anterior.',
 'La capa de revestimiento forma parte de la glándula, por lo que debe figurar antes.'],
 'Una célula integra el tejido de revestimiento. Ese tejido, junto con otros, forma el órgano.',
 'Ordenar tres niveles relacionados en una misma descripción, sin clasificar organismos unicelulares.'],
 ['basico-031','Una ficha de una hoja tiene dos columnas, «estructura» y «proceso». La primera ya dice «cloroplasto». ¿Qué opción completa la segunda?',
 ['Fotosíntesis','Pigmento verde','Glucosa','Celulosa'],
 ['Nombra la transformación que utiliza energía luminosa para formar compuestos orgánicos.',
 'Un pigmento como la clorofila capta luz. La columna pide la actividad en la que participa.',
 'La glucosa es una sustancia. Que una célula forme azúcares no convierte el azúcar en un proceso.',
 'La celulosa es un material de la pared celular. Su nombre no expresa una actividad del cloroplasto.'],
 'La fotosíntesis es un proceso. El cloroplasto es la estructura que permite realizarlo en la hoja.',
 'Completar una relación estructura-proceso y distinguir proceso, pigmento y sustancia.'],
 ['basico-032','Un esquema muestra una mitocondria y una flecha hacia la contracción muscular. ¿Qué representa el ATP en esa relación?',
 ['Un depósito de información hereditaria','Una cubierta que sostiene la célula','Un complejo que ensambla proteínas','Una molécula que transfiere energía'],
 ['La información hereditaria se almacena en el ADN. La flecha representa el uso de energía.',
 'Una cubierta delimita o sostiene la célula. El ATP no es una parte de esa cubierta.',
 'El ribosoma ensambla proteínas. El ATP cumple una función energética.',
 'La energía que se transfiere al usar ATP permite realizar trabajo celular.'],
 'Las mitocondrias contribuyen a producir ATP. La contracción muscular utiliza la energía que este transfiere.',
 'Interpretar una flecha entre producción y uso de ATP, con la mitocondria ya identificada.'],
 ['intermedio-022','Una animación sigue una proteína secretada. Primero aparece dentro del retículo rugoso y después dentro de una vesícula que viaja hacia el Golgi. Un estudiante dice que el traslado demuestra una segunda fabricación. ¿Qué observación refuta mejor su idea?',
 ['En las dos estructuras se observan membranas que las delimitan.',
 'Se sigue la misma cadena marcada durante el traslado.',
 'La célula contiene numerosos ribosomas activos.',
 'El Golgi está próximo al retículo rugoso.'],
 ['Compartir una cubierta no identifica el contenido de los dos compartimentos.',
 'La continuidad de la marca permite seguir la cadena que ya existía.',
 'La actividad de otros ribosomas no dice si la cadena observada volvió a fabricarse.',
 'La distancia entre estructuras no indica qué pasó con la proteína.'],
 'Seguir una misma cadena demuestra transporte de un producto ya fabricado. La síntesis supone ensamblar una cadena nueva.',
 'Elegir evidencia de continuidad de una carga en movimiento, sin diagnosticar un bloqueo de entrada.'],
 ['intermedio-023','En una célula se observan dos sucesos en el Golgi. A una proteína se le añaden azúcares y después se la coloca en una vesícula destinada a la superficie. ¿Qué relación describe los sucesos en ese orden?',
 ['Síntesis de la cadena y modificación química','Modificación química y clasificación por destino','Clasificación por destino y síntesis de la cadena','Transporte al exterior y modificación química'],
 ['La cadena ya existía antes de recibir azúcares. El segundo evento elige una ruta.',
 'La composición cambia primero. Después se elige el vehículo según el destino.',
 'El primer dato modifica la molécula. Introducirla en una vesícula no ensambla sus aminoácidos.',
 'La selección de la vesícula todavía no demuestra que la carga salió al exterior.'],
 'Añadir azúcares modifica el producto. Separarlo según su destino corresponde a la clasificación.',
 'Asignar dos funciones sucesivas a un organelo a partir de acciones normales.'],
 ['avanzado-012','Dos archivos describen la misma célula intacta. Una imagen completa muestra todo el ADN cromosómico dentro de una envoltura nuclear. Un resumen la llama procariota porque es pequeña y posee ribosomas. Si la imagen es válida, ¿qué revisión corrige el informe sin descartar observaciones compatibles?',
 ['Conservar la clasificación y eliminar el dato de la envoltura por el tamaño observado.',
 'Conservar la clasificación y atribuir los ribosomas únicamente a las procariotas.',
 'Cambiar la clasificación a eucariota y eliminar el dato de los ribosomas.',
 'Cambiar la clasificación a eucariota y conservar el tamaño y los ribosomas.'],
 ['El tamaño puede solaparse entre modelos. No invalida una observación directa del núcleo.',
 'Ambos tipos celulares tienen ribosomas. Su presencia no resuelve la clasificación.',
 'La clasificación se corrige, pero no existe contradicción entre ribosomas y núcleo.',
 'El núcleo decide el modelo en este caso. Los otros dos datos siguen siendo compatibles.'],
 'La envoltura nuclear alrededor de los cromosomas identifica organización eucariota. El tamaño y los ribosomas por sí solos no la excluyen.',
 'Adjudicar una contradicción entre dos informes y conservar simultáneamente dos rasgos compatibles.'],
 ['avanzado-022','Un modelo sigue dos cargas ya procesadas por el Golgi. Las vesículas de ambas llegan a la superficie. La carga P se libera y la Q permanece dentro de su vesícula. En un segundo registro, Q se libera al restablecer únicamente la unión de su vesícula con la membrana. ¿Qué explicación integra ambos registros?',
 ['Se detuvo el ensamblaje de las dos proteínas antes de su paso por el Golgi.',
 'Se interrumpió el desplazamiento de Q desde el Golgi hasta la superficie.',
 'Falló la fusión final de la vesícula de Q, aunque su transporte se conservó.',
 'Falló la salida de todas las cargas porque la membrana perdió su función.'],
 ['Ambas cargas ya fueron procesadas y llegaron a la superficie. Una ausencia de síntesis no explica su presencia.',
 'Q llegó a la superficie dentro de su vesícula. La etapa que falta ocurre después de ese desplazamiento.',
 'La llegada está conservada y restaurar la fusión basta para recuperar la liberación de Q.',
 'P sí salió. Su liberación descarta un bloqueo general de todas las vesículas.'],
 'Llegar a la superficie y liberar el contenido son pasos distintos. La fusión une las membranas y permite que la carga salga.',
 'Combinar control interno, localización y recuperación selectiva de la liberación final.'],
 ['avanzado-032','En un modelo vegetal se miden resistencia a la deformación y paso selectivo de un soluto. En el control valen 10 y 8 unidades, respectivamente. Tras un cambio, bajan a 4 y 3. Al restaurar solo la pared, vuelven a 10 y 3. ¿Qué conclusión se puede sostener sin atribuir una causa que el modelo no demuestra?',
 ['Restaurar la pared recuperó ambas funciones porque la resistencia llegó a 10.',
 'La pared restaurada recuperó la resistencia, pero no el paso selectivo.',
 'La recuperación de la resistencia demuestra que el transportador quedó destruido.',
 'La estabilidad del paso en 3 demuestra que la pared no aporta resistencia mecánica.'],
 ['La segunda medida continúa en 3. El valor 10 describe únicamente la resistencia.',
 'Cada medida se compara con su propio control. Solo la primera volvió al valor inicial.',
 'El registro mide una función, no el estado molecular de un transportador concreto.',
 'La resistencia subió de 4 a 10 al restaurar la pared. La otra medida no anula esa recuperación.'],
 'La pared aporta soporte. El paso selectivo depende de la membrana. Recuperar una función no demuestra que la otra también se haya restablecido.',
 'Comparar dos medidas en tres momentos y separar recuperación funcional de diagnóstico molecular.']
];

export function focusTransfer(base=energyTransfer()){
 assert.equal(digest(base.rows.map(q=>[q.id,digest(q)]).sort()),'8da29196c4dea2ebdcc8a3861cae54dc30baf125a891e3a02288f213653a5ec4');
 const by=new Map(base.rows.map(q=>[q.id,q]));
 const repairs=cases.map(([suffix,prompt,options,reasons,rule,operation])=>{
  const id='adm-estudio-celula-'+suffix,prior=by.get(id);
  const q={...prior,prompt,options:[...options],correct:suffix==='basico-031'?0:prior.correct,
   optionExplanations:Object.fromEntries(reasons.map((s,i)=>[i,s+' '+rule])),explanation:rule,wrongExplanation:rule,
   bankVersion:prior.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.ok(q.candidateOnly&&q.semantic_status==='REVIEW');
  assert.equal(new Set(q.options).size,4);
  assert.equal(new Set(q.options.map((_,i)=>distinctOptionFeedback(q,i)).filter(t=>t.trim())).size,3);
  by.set(id,q);
  return {id,operation,objective:q.objective,predecessor_hash:digest(prior),content_hash:digest(q),invalidated:[...'ABCDEFGH']};
 });
 return {rows:[...by.values()],repairs,new_pass:0,publication_authorized:false};
}

export function verifyFocus(p){
 assert.equal(digest(p.rows.map(q=>[q.id,digest(q)]).sort()),'596895d95305c6b6fe46b21c1e3d645189807450ca7df6a9c0801aac8d8096a3');
 // Reconstruct each expected decision from the visible problem, without an ID or key.
 function solve(prompt,options){
  const rules=[
   [/glándula completa/,/^Célula, capa, glándula$/],
   [/columna.*cloroplasto/,/^Fotosíntesis$/],
   [/contracción muscular/,/transfiere energía/],
   [/segunda fabricación/,/misma cadena marcada/],
   [/se le añaden azúcares/,/^Modificación química y clasificación por destino$/],
   [/Dos archivos/,/eucariota y conservar el tamaño y los ribosomas/],
   [/carga P se libera/,/fusión final de la vesícula de Q/],
   [/resistencia a la deformación/,/recuperó la resistencia, pero no el paso selectivo/]
  ];
  const applicable=rules.filter(([test])=>test.test(prompt));
  assert.equal(applicable.length,1);
  const matches=options.filter(text=>applicable[0][1].test(text));
  assert.equal(matches.length,1);
  return options.indexOf(matches[0]);
 }
 assert.equal(p.repairs.length,8);
 for(const r of p.repairs){
  const q=p.rows.find(item=>item.id===r.id);
  assert.equal(r.content_hash,digest(q));
  assert.equal(solve(q.prompt,q.options),q.correct);
  assert.equal(solve(q.prompt,q.options.toReversed()),3-q.correct);
 }
}
