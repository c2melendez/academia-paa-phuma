// Independent evidence-to-conclusion adjudication for the 30 conceptual successors.
// No candidate or generator imports. Rule answers follow visible case constraints;
// unknown/mutated statements do not inherit a decision.
import assert from 'node:assert/strict';
const cases=[
  {
    "anchor": "sustituida por una guanina",
    "answer": "Cambio en la secuencia de ADN",
    "objective": "GE-05",
    "prompt": "Se compara un gen y se observa que una adenina fue sustituida por una guanina. El cariotipo conserva su número habitual. ¿Qué tipo de cambio está documentado?"
  },
  {
    "anchor": "tres copias completas",
    "answer": "Alteración del número de cromosomas",
    "objective": "GE-05",
    "prompt": "Un cariotipo muestra tres copias completas de un cromosoma que normalmente tiene dos. ¿Qué tipo de cambio se documenta?"
  },
  {
    "anchor": "segmento invertido",
    "answer": "Alteración estructural de un cromosoma",
    "objective": "GE-05",
    "prompt": "Un cromosoma tiene un segmento invertido respecto al orden habitual, sin ganar ni perder cromosomas completos. ¿Qué clase de alteración muestra?"
  },
  {
    "anchor": "no se estudian ni su ADN",
    "answer": "No se demuestra una alteración genética",
    "objective": "GE-05",
    "prompt": "Dos plantas de una misma variedad crecen con distinta altura; no se estudian ni su ADN ni sus cromosomas. ¿Qué afirmación sobre un posible cambio genético es correcta?"
  },
  {
    "anchor": "pérdida de dos nucleótidos",
    "answer": "Cambio en la secuencia de ADN",
    "objective": "GE-05",
    "prompt": "En una secuencia de ADN se detecta la pérdida de dos nucleótidos contiguos, sin información que indique pérdida de un cromosoma completo. ¿Qué se ha documentado directamente?"
  },
  {
    "anchor": "una sola copia completa",
    "answer": "Alteración del número de cromosomas",
    "objective": "GE-05",
    "prompt": "Un cariotipo registra una sola copia completa de un cromosoma que habitualmente está presente en dos copias. ¿Qué clase de alteración se observa?"
  },
  {
    "anchor": "se ha unido a otro cromosoma no homólogo",
    "answer": "Alteración estructural de un cromosoma",
    "objective": "GE-05",
    "prompt": "Un análisis cromosómico identifica que un fragmento de un cromosoma se ha unido a otro cromosoma no homólogo. El número total sigue igual. ¿Qué clase de cambio se observa?"
  },
  {
    "anchor": "No se analizan secuencias ni cromosomas",
    "answer": "No se demuestra una alteración genética",
    "objective": "GE-05",
    "prompt": "Una fotografía de un tejido muestra un color diferente al habitual. No se analizan secuencias ni cromosomas. ¿Qué puede concluirse sobre una alteración genética?"
  },
  {
    "anchor": "inserción de un nucleótido",
    "answer": "Cambio en la secuencia de ADN",
    "objective": "GE-05",
    "prompt": "Al comparar un gen con su referencia, aparece una base adicional entre dos bases ya presentes. ¿Qué clase de alteración describe esa inserción de un nucleótido?"
  },
  {
    "anchor": "pérdida de un brazo",
    "answer": "Alteración estructural de un cromosoma",
    "objective": "GE-05",
    "prompt": "Un cariotipo revela pérdida de un brazo de un cromosoma, pero conserva el número total de cromosomas. ¿Qué clase de cambio describe el cariotipo?"
  },
  {
    "anchor": "iguales salvo la luz",
    "answer": "Efecto ambiental respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "Esquejes del mismo clon se distribuyen al azar en dos cámaras iguales salvo la luz. Los de luz intensa desarrollan más hojas. ¿Qué interpretación sustenta el diseño?"
  },
  {
    "anchor": "difieren solo en una variante",
    "answer": "Efecto de la diferencia genética respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "Dos líneas de plantas que difieren solo en una variante del gen estudiado crecen en idénticas condiciones. La línea portadora produce menos pigmento en réplicas controladas. ¿Qué interpretación sustenta el diseño?"
  },
  {
    "anchor": "8 cm con fertilizante y 4 cm sin él",
    "answer": "Interacción genotipo-ambiente respaldada por la comparación",
    "objective": "GE-03",
    "prompt": "En un ensayo replicado, el genotipo P aumenta 8 cm con fertilizante y 4 cm sin él; Q aumenta 4 cm con fertilizante y 4 cm sin él. Las demás condiciones son iguales. ¿Qué muestra la respuesta al fertilizante?"
  },
  {
    "anchor": "otra variedad cultivada a la sombra",
    "answer": "Los datos no permiten separar las explicaciones",
    "objective": "GE-03",
    "prompt": "Se compara una variedad cultivada al sol con otra variedad cultivada a la sombra. La primera da más frutos; no hay más grupos. ¿Qué inferencia permite el diseño?"
  },
  {
    "anchor": "mismo clon reciben al azar distintos niveles de agua",
    "answer": "Efecto ambiental respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "Plantas del mismo clon reciben al azar distintos niveles de agua con igual suelo y temperatura. Las menos regadas producen hojas más pequeñas. ¿Qué explicación respalda el contraste?"
  },
  {
    "anchor": "Controles de edición y réplicas",
    "answer": "Efecto de la diferencia genética respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "En cultivos equivalentes, una línea celular con una variante dirigida y otra sin ella reciben el mismo medio. Controles de edición y réplicas descartan diferencias de procedimiento y la primera expresa menos proteína. ¿Qué interpretación está respaldada?"
  },
  {
    "anchor": "P produce 16 y Q produce 11",
    "answer": "Interacción genotipo-ambiente respaldada por la comparación",
    "objective": "GE-03",
    "prompt": "En un experimento, dos genotipos producen 10 flores cada uno en frío; al aumentar la temperatura, P produce 16 y Q produce 11. Se mantienen los demás factores. ¿Qué conclusión apoya el resultado?"
  },
  {
    "anchor": "procedencia genética desconocida",
    "answer": "Los datos no permiten separar las explicaciones",
    "objective": "GE-03",
    "prompt": "Dos grupos de semillas de procedencia genética desconocida crecen con diferentes fertilizantes y presentan distinto tamaño. No se comparan los grupos bajo un mismo fertilizante. ¿Qué permite concluirse sobre la causa?"
  },
  {
    "anchor": "únicamente la concentración de azúcar",
    "answer": "Efecto ambiental respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "En un mismo clon de levadura distribuido al azar, se modifica únicamente la concentración de azúcar y cambia la tasa de crecimiento de los cultivos replicados. ¿Qué conclusión sustenta el contraste?"
  },
  {
    "anchor": "difieren solo en el alelo estudiado",
    "answer": "Efecto de la diferencia genética respaldado por la comparación",
    "objective": "GE-03",
    "prompt": "Con igual riego, luz y suelo, dos líneas que difieren solo en el alelo estudiado muestran una diferencia reproducible en maduración. ¿Qué interpretación sustenta esa comparación?"
  },
  {
    "anchor": "exclusivamente en una rama de tejido vegetativo",
    "answer": "Variante somática documentada; transmisión germinal no demostrada",
    "objective": "GE-08",
    "prompt": "En una planta, una variante se detecta exclusivamente en una rama de tejido vegetativo. En los gametos analizados no aparece; no se examina descendencia. ¿Cuál es la conclusión de mayor alcance justificada?"
  },
  {
    "anchor": "en espermatozoides de una persona",
    "answer": "Variante germinal documentada; transmisión a descendientes aún no demostrada",
    "objective": "GE-08",
    "prompt": "Se identifica una variante de ADN en espermatozoides de una persona, con confirmación independiente. No se han estudiado hijos ni embriones. ¿Qué se puede afirmar con la evidencia disponible?"
  },
  {
    "anchor": "luego al ADN de una plántula",
    "answer": "Evidencia de transmisión de la variante a la descendencia",
    "objective": "GE-08",
    "prompt": "En un cruce controlado de plantas, un marcador permite rastrear una variante del progenitor a los gametos y luego al ADN de una plántula. ¿Qué conclusión está respaldada por las tres observaciones?"
  },
  {
    "anchor": "no se analiza ADN, gametos ni descendencia",
    "answer": "Cambio fenotípico documentado sin evidencia genética suficiente",
    "objective": "GE-08",
    "prompt": "Un lote de plantas expuestas a una sustancia cambia su color. El color se registra durante dos semanas, pero no se analiza ADN, gametos ni descendencia. ¿Qué conclusión es metodológicamente válida?"
  },
  {
    "anchor": "cultivo de células de piel",
    "answer": "Variante somática documentada; transmisión germinal no demostrada",
    "objective": "GE-08",
    "prompt": "Tras irradiar un cultivo de células de piel, una variante se confirma en un subgrupo de células. No se analiza material germinal ni descendencia. ¿Qué conclusión respeta los límites de la evidencia?"
  },
  {
    "anchor": "en óvulos mediante dos técnicas",
    "answer": "Variante germinal documentada; transmisión a descendientes aún no demostrada",
    "objective": "GE-08",
    "prompt": "En peces adultos se detecta una variante en óvulos mediante dos técnicas concordantes. No se examina fecundación ni descendientes. ¿Cuál es la afirmación más rigurosa?"
  },
  {
    "anchor": "en ADN de gameto y de descendiente",
    "answer": "Evidencia de transmisión de la variante a la descendencia",
    "objective": "GE-08",
    "prompt": "Un análisis de filiación de una familia hipotética identifica el mismo alelo raro y su origen parental mediante marcadores cercanos en ADN de gameto y de descendiente. ¿Qué relación queda respaldada?"
  },
  {
    "anchor": "No se estudian secuencias ni se sigue una segunda generación",
    "answer": "Cambio fenotípico documentado sin evidencia genética suficiente",
    "objective": "GE-08",
    "prompt": "Después de un cambio nutricional, un grupo de animales presenta diferente masa corporal. No se estudian secuencias ni se sigue una segunda generación. ¿Qué conclusión es sostenible?"
  },
  {
    "anchor": "tejido de músculo mediante secuenciación repetida",
    "answer": "Variante somática documentada; transmisión germinal no demostrada",
    "objective": "GE-08",
    "prompt": "Se identifica una variante en células de un tejido de músculo mediante secuenciación repetida; en las células germinales analizadas no se detecta. No hay datos de descendencia. ¿Qué conclusión está respaldada?"
  },
  {
    "anchor": "no se ha realizado ningún cruce ni examinado progenie",
    "answer": "Variante germinal documentada; transmisión a descendientes aún no demostrada",
    "objective": "GE-08",
    "prompt": "Una variante se detecta en gametos de una planta. Aunque el ADN de hojas también contiene la variante, no se ha realizado ningún cruce ni examinado progenie. ¿Qué conclusión de alcance hereditario es defendible?"
  }
];
export function checkGeneticsConcept(q){assert.ok(Array.isArray(q.options)&&q.options.length===4&&Array.from(q.options).every(v=>typeof v==='string'&&v.trim().length>0),'invalid visible alternatives '+q.id);const match=cases.filter(c=>c.prompt===q.prompt&&q.prompt.includes(c.anchor));assert.equal(match.length,1,'unsupported conceptual stimulus');const c=match[0];assert.equal(q.objective,c.objective);assert.equal(new Set(q.options).size,4,'equivalent options');assert.deepEqual(q.options.flatMap((v,i)=>v===c.answer?[i]:[]),[q.correct],'incorrect key '+q.id);return {id:q.id,expected:c.answer,decision:'B_CONCEPTUAL_SUBCHECK',new_pass:0};}
