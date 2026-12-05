// Thirty targeted successors; other 120 remain byte-identical.
// Shared concepts/answer classes are deliberate consolidation, not novelty quotas.
const designs=[
  {
    "level": "basico",
    "j": 1,
    "objective": "GE-05",
    "family": "escala-alteracion",
    "labels": [
      "Cambio en la secuencia de ADN",
      "Alteración estructural de un cromosoma",
      "Alteración del número de cromosomas",
      "No se demuestra una alteración genética"
    ],
    "rules": [
      "Una sustitución o una pequeña inserción o pérdida de bases modifica la secuencia.",
      "Un segmento cromosómico que se invierte, se desplaza o se pierde cambia su estructura.",
      "Una copia adicional o ausente de un cromosoma cambia el número cromosómico.",
      "Una diferencia de apariencia o un resultado no concluyente no demuestra cambio genético."
    ],
    "cases": [
      [
        "Se compara un gen y se observa que una adenina fue sustituida por una guanina. El cariotipo conserva su número habitual. ¿Qué tipo de cambio está documentado?",
        0,
        "La sustitución afecta una base; no se observa cambio de número ni de estructura cromosómica."
      ],
      [
        "Un cariotipo muestra tres copias completas de un cromosoma que normalmente tiene dos. ¿Qué tipo de cambio se documenta?",
        2,
        "Una copia completa adicional cambia el número de cromosomas."
      ],
      [
        "Un cromosoma tiene un segmento invertido respecto al orden habitual, sin ganar ni perder cromosomas completos. ¿Qué clase de alteración muestra?",
        1,
        "La inversión modifica el orden de un segmento cromosómico, no el número de cromosomas."
      ],
      [
        "Dos plantas de una misma variedad crecen con distinta altura; no se estudian ni su ADN ni sus cromosomas. ¿Qué afirmación sobre un posible cambio genético es correcta?",
        3,
        "La diferencia de altura no permite establecer si ocurrió una alteración genética."
      ],
      [
        "En una secuencia de ADN se detecta la pérdida de dos nucleótidos contiguos, sin información que indique pérdida de un cromosoma completo. ¿Qué se ha documentado directamente?",
        0,
        "La pérdida de dos bases es una modificación de la secuencia de ADN."
      ],
      [
        "Un cariotipo registra una sola copia completa de un cromosoma que habitualmente está presente en dos copias. ¿Qué clase de alteración se observa?",
        2,
        "Falta una copia completa; cambia el número cromosómico."
      ],
      [
        "Un análisis cromosómico identifica que un fragmento de un cromosoma se ha unido a otro cromosoma no homólogo. El número total sigue igual. ¿Qué clase de cambio se observa?",
        1,
        "La translocación cambia la organización de los fragmentos, aunque el número total se conserve."
      ],
      [
        "Una fotografía de un tejido muestra un color diferente al habitual. No se analizan secuencias ni cromosomas. ¿Qué puede concluirse sobre una alteración genética?",
        3,
        "El color es una observación fenotípica y no acredita por sí solo un cambio genético."
      ],
      [
        "Al comparar un gen con su referencia, aparece una base adicional entre dos bases ya presentes. ¿Qué clase de alteración describe esa inserción de un nucleótido?",
        0,
        "Una inserción de una base modifica directamente la secuencia del gen."
      ],
      [
        "Un cariotipo revela pérdida de un brazo de un cromosoma, pero conserva el número total de cromosomas. ¿Qué clase de cambio describe el cariotipo?",
        1,
        "La pérdida de una región cromosómica es una alteración estructural; no falta el cromosoma entero."
      ]
    ]
  },
  {
    "level": "intermedio",
    "j": 1,
    "objective": "GE-03",
    "family": "contraste-genotipo-ambiente",
    "labels": [
      "Efecto ambiental respaldado por la comparación",
      "Efecto de la diferencia genética respaldado por la comparación",
      "Interacción genotipo-ambiente respaldada por la comparación",
      "Los datos no permiten separar las explicaciones"
    ],
    "rules": [
      "Comparar el mismo genotipo bajo condiciones controladas distintas permite examinar el ambiente.",
      "Comparar genotipos bajo condiciones equivalentes y con controles adecuados permite examinar el efecto genético.",
      "Si la respuesta a una condición cambia entre genotipos, existe evidencia de interacción.",
      "Si las variables cambian juntas o faltan controles, no se puede aislar una causa."
    ],
    "cases": [
      [
        "Esquejes del mismo clon se distribuyen al azar en dos cámaras iguales salvo la luz. Los de luz intensa desarrollan más hojas. ¿Qué interpretación sustenta el diseño?",
        0,
        "Se conserva el genotipo y solo se modifica la luz; la comparación respalda un efecto ambiental sobre el crecimiento."
      ],
      [
        "Dos líneas de plantas que difieren solo en una variante del gen estudiado crecen en idénticas condiciones. La línea portadora produce menos pigmento en réplicas controladas. ¿Qué interpretación sustenta el diseño?",
        1,
        "Se mantiene el ambiente y cambia la variante genética; la diferencia de pigmento respalda su efecto."
      ],
      [
        "En un ensayo replicado, el genotipo P aumenta 8 cm con fertilizante y 4 cm sin él; Q aumenta 4 cm con fertilizante y 4 cm sin él. Las demás condiciones son iguales. ¿Qué muestra la respuesta al fertilizante?",
        2,
        "El efecto del fertilizante difiere: P aumenta 4 cm adicionales y Q no cambia. Esto apoya interacción."
      ],
      [
        "Se compara una variedad cultivada al sol con otra variedad cultivada a la sombra. La primera da más frutos; no hay más grupos. ¿Qué inferencia permite el diseño?",
        3,
        "El genotipo y la iluminación cambian a la vez, por lo que no se aíslan sus contribuciones."
      ],
      [
        "Plantas del mismo clon reciben al azar distintos niveles de agua con igual suelo y temperatura. Las menos regadas producen hojas más pequeñas. ¿Qué explicación respalda el contraste?",
        0,
        "El genotipo se conserva y la variable manipulada es el agua; el tamaño de hojas responde a esa condición."
      ],
      [
        "En cultivos equivalentes, una línea celular con una variante dirigida y otra sin ella reciben el mismo medio. Controles de edición y réplicas descartan diferencias de procedimiento y la primera expresa menos proteína. ¿Qué interpretación está respaldada?",
        1,
        "La variante es la diferencia controlada y su presencia se relaciona con menor expresión."
      ],
      [
        "En un experimento, dos genotipos producen 10 flores cada uno en frío; al aumentar la temperatura, P produce 16 y Q produce 11. Se mantienen los demás factores. ¿Qué conclusión apoya el resultado?",
        2,
        "El aumento térmico cambia el resultado de modo diferente según el genotipo: 6 flores frente a 1."
      ],
      [
        "Dos grupos de semillas de procedencia genética desconocida crecen con diferentes fertilizantes y presentan distinto tamaño. No se comparan los grupos bajo un mismo fertilizante. ¿Qué permite concluirse sobre la causa?",
        3,
        "Se desconoce el genotipo y cambian las condiciones de fertilización; falta un contraste que separe causas."
      ],
      [
        "En un mismo clon de levadura distribuido al azar, se modifica únicamente la concentración de azúcar y cambia la tasa de crecimiento de los cultivos replicados. ¿Qué conclusión sustenta el contraste?",
        0,
        "El material genético de partida y las demás condiciones se mantienen; la concentración es la variable manipulada."
      ],
      [
        "Con igual riego, luz y suelo, dos líneas que difieren solo en el alelo estudiado muestran una diferencia reproducible en maduración. ¿Qué interpretación sustenta esa comparación?",
        1,
        "El contraste mantiene constantes los factores ambientales y examina la diferencia de alelo."
      ]
    ]
  },
  {
    "level": "avanzado",
    "j": 2,
    "objective": "GE-08",
    "family": "alcance-evidencia-hereditaria",
    "labels": [
      "Variante somática documentada; transmisión germinal no demostrada",
      "Variante germinal documentada; transmisión a descendientes aún no demostrada",
      "Evidencia de transmisión de la variante a la descendencia",
      "Cambio fenotípico documentado sin evidencia genética suficiente"
    ],
    "rules": [
      "Una variante en células somáticas no demuestra por sí sola transmisión por gametos.",
      "Una variante detectada en gametos es germinal, pero eso no prueba que un descendiente la haya recibido.",
      "La identificación de la misma variante heredada en progenitor y descendiente, con evidencia de origen, respalda transmisión.",
      "Una diferencia fenotípica sin medición de ADN no permite establecer una variante hereditaria."
    ],
    "cases": [
      [
        "En una planta, una variante se detecta exclusivamente en una rama de tejido vegetativo. En los gametos analizados no aparece; no se examina descendencia. ¿Cuál es la conclusión de mayor alcance justificada?",
        0,
        "La variante está documentada en tejido somático y no hay evidencia de transmisión por los gametos muestreados."
      ],
      [
        "Se identifica una variante de ADN en espermatozoides de una persona, con confirmación independiente. No se han estudiado hijos ni embriones. ¿Qué se puede afirmar con la evidencia disponible?",
        1,
        "La variante aparece en células germinales; su presencia no demuestra que ya se haya transmitido."
      ],
      [
        "En un cruce controlado de plantas, un marcador permite rastrear una variante del progenitor a los gametos y luego al ADN de una plántula. ¿Qué conclusión está respaldada por las tres observaciones?",
        2,
        "El rastreo confirma el origen parental y la presencia en la descendencia, lo cual acredita transmisión."
      ],
      [
        "Un lote de plantas expuestas a una sustancia cambia su color. El color se registra durante dos semanas, pero no se analiza ADN, gametos ni descendencia. ¿Qué conclusión es metodológicamente válida?",
        3,
        "Solo se documenta el cambio de color; no se identifica una variante ni su posible transmisión."
      ],
      [
        "Tras irradiar un cultivo de células de piel, una variante se confirma en un subgrupo de células. No se analiza material germinal ni descendencia. ¿Qué conclusión respeta los límites de la evidencia?",
        0,
        "La variante se observa en células somáticas; no se ha demostrado transmisión germinal."
      ],
      [
        "En peces adultos se detecta una variante en óvulos mediante dos técnicas concordantes. No se examina fecundación ni descendientes. ¿Cuál es la afirmación más rigurosa?",
        1,
        "Se documenta la variante en gametos, pero falta comprobar si fue transmitida."
      ],
      [
        "Un análisis de filiación de una familia hipotética identifica el mismo alelo raro y su origen parental mediante marcadores cercanos en ADN de gameto y de descendiente. ¿Qué relación queda respaldada?",
        2,
        "Los marcadores rastrean el alelo desde el progenitor hasta el descendiente: hay evidencia de herencia."
      ],
      [
        "Después de un cambio nutricional, un grupo de animales presenta diferente masa corporal. No se estudian secuencias ni se sigue una segunda generación. ¿Qué conclusión es sostenible?",
        3,
        "La masa es un fenotipo; el registro no documenta una variante genética ni su transmisión."
      ],
      [
        "Se identifica una variante en células de un tejido de músculo mediante secuenciación repetida; en las células germinales analizadas no se detecta. No hay datos de descendencia. ¿Qué conclusión está respaldada?",
        0,
        "Se confirma la variante en tejido somático; no se confirma su presencia germinal ni su transmisión."
      ],
      [
        "Una variante se detecta en gametos de una planta. Aunque el ADN de hojas también contiene la variante, no se ha realizado ningún cruce ni examinado progenie. ¿Qué conclusión de alcance hereditario es defendible?",
        1,
        "La variante está documentada en gametos, pero no existe evidencia directa de transmisión a la progenie."
      ]
    ]
  }
];
export function geneticsCoverageCase(level,j,k){const d=designs.find(x=>x.level===level&&x.j===j);if(!d)return null;const [prompt,index,why]=d.cases[k];return {prompt,key:d.labels[index],wrong:d.labels.flatMap((value,i)=>i===index?[]:[[value,d.rules[i]+' '+why]]),why,objective:d.objective,family:d.family};}
