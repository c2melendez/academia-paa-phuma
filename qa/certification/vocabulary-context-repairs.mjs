// PAA · Proyección privada. La vista del banco y los recibos R125/R143 siguen intactos.
import assert from 'node:assert/strict';
import {BANK} from '../../data/questionBank.js';
import {digest,fingerprint} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
import {distinctOptionFeedback} from '../../src/feedback.js';

// PHUMA 2026, pp. 6 y 13. Objetivos de Repaso de Play, Vocabulario R2.
// La correspondencia se propone para revisión PC. No asigna rol ni acredita PF.
const designs=
[
  {
    "id": "espanol-intermedio-14",
    "prior": "790a33f533e0265cac870dd5c6365ac712c3cb719a9d6738c860290c0d0e4695",
    "objective": "VC-03",
    "anchor": "mismos indicadores",
    "meaning": "Basado en criterios verificables",
    "errors": [
      [
        "Dirigido a conseguir que los tres proyectos tengan igual resultado.",
        "La comisión igualó los criterios de evaluación. Eso permite que los resultados sean distintos."
      ],
      [
        "Determinado por preferencias mayoritarias entre los evaluadores.",
        "El texto indica que se publicaron resultados contrarios a sus preferencias. El consenso no es la prueba."
      ],
      [
        "Limitado a publicar cifras sin interpretar qué revela cada indicador.",
        "Los indicadores comunes permiten interpretar las cifras con el mismo criterio."
      ]
    ]
  },
  {
    "id": "espanol-intermedio-15",
    "prior": "5e5992095648144832b8bf6ed98540e84c81ebe5af4acc2d9de094c69775fb27",
    "objective": "VC-04",
    "anchor": "personal, iluminación y presupuesto",
    "meaning": "Que puede llevarse a cabo",
    "errors": [
      [
        "Que la sala funciona desde la contratación del personal.",
        "Comprobar los recursos permite decidir si se puede abrir. No consta que se haya abierto."
      ],
      [
        "Que los recursos garantizan la asistencia del público de noche.",
        "El centro verificó condiciones de funcionamiento. La asistencia depende también de la demanda."
      ],
      [
        "Que se debe abrir la sala una vez confirmado el presupuesto.",
        "Contar con presupuesto hace posible una decisión, sin convertirla en obligación."
      ]
    ]
  },
  {
    "id": "espanol-avanzado-12",
    "prior": "2c29b5a6e5f5a7455a034d484c650efd0c93855fe6b37fbbe36a8cd97aaeb4ad",
    "objective": "VC-02",
    "anchor": "ninguna propuesta avanzó",
    "meaning": "Significa improductiva",
    "errors": [
      [
        "Significa breve y atribuye el desacuerdo al escaso tiempo disponible para debatir.",
        "El texto destaca que hubo numerosas intervenciones y no informa cuánto duró la discusión."
      ],
      [
        "Significa inconclusa y afirma que las propuestas quedaron pendientes de otra reunión.",
        "Una discusión puede terminar sin dar fruto. El pasaje no anuncia que el debate vaya a continuar."
      ],
      [
        "Significa repetitiva y reprocha que los participantes insistieran en una misma propuesta.",
        "La editorial juzga el avance hacia un acuerdo. No cuenta cuántas veces se trató cada idea."
      ]
    ]
  },
  {
    "id": "espanol-avanzado-13",
    "prior": "a1c57737adc0b0ff1c9a909b5038c6989fc79beeac62564e1763efc1e602d347",
    "objective": "VC-05",
    "anchor": "muestras independientes",
    "meaning": "El hallazgo ofrece una pista",
    "errors": [
      [
        "El hallazgo ya demuestra la conclusión y repetirlo solo serviría para precisar su alcance.",
        "La expresión «aún no concluyente» deja pendiente precisamente la confirmación."
      ],
      [
        "El hallazgo se considera refutado porque todavía falta comprobarlo en muestras distintas.",
        "Falta comprobar si se repite. Una prueba pendiente no equivale a una refutación."
      ],
      [
        "El hallazgo resulta persuasivo por su redacción y se propone revisar cómo se presenta al lector.",
        "La solicitud de repetir la observación apunta a la evidencia disponible, no al estilo del informe."
      ]
    ]
  },
  {
    "id": "espanol-avanzado-14",
    "prior": "a7fda55e3a5deda7e8444dda920f62f428f52a3e5c46755494cadc537c1efdf6",
    "objective": "VC-04",
    "anchor": "marco teórico",
    "meaning": "Aspira a una evaluación",
    "errors": [
      [
        "El marco teórico predetermina los resultados medidos incluso cuando se aplican criterios imparciales.",
        "Elegir qué medir orienta la observación. No determina qué valores se obtendrán."
      ],
      [
        "El uso de mediciones objetivas evita elegir entre distintas variables y permite prescindir de toda teoría.",
        "El autor admite que la elección de variables exige un marco teórico incluso cuando se usan mediciones."
      ],
      [
        "La necesidad de elegir variables convierte la evaluación en una preferencia personal que nadie puede comprobar.",
        "Los criterios explícitos se pueden contrastar. Una decisión metodológica no equivale a un gusto personal."
      ]
    ]
  },
  {
    "id": "espanol-avanzado-15",
    "prior": "fa912b8ce282fc041576192b3d65a651523576f26e00191f00be4609da0e98ca",
    "objective": "VC-04",
    "anchor": "técnicamente viable",
    "meaning": "La operación es posible",
    "errors": [
      [
        "La insuficiencia presupuestaria anual demuestra que los vehículos carecen de capacidad técnica para recorrer la ruta.",
        "La limitación afecta al financiamiento anual. La circulación ya se considera técnicamente posible."
      ],
      [
        "La posibilidad de circular por la ruta permite concluir que el servicio tendrá fondos durante todo el año.",
        "La capacidad de los vehículos no aporta fondos. El informe descarta que exista ese presupuesto."
      ],
      [
        "La ruta puede sostenerse todo el año con el presupuesto actual, aunque falta comprobar si permite el tránsito.",
        "Esta lectura invierte los dos datos. El tránsito es posible y el presupuesto anual está pendiente."
      ]
    ]
  }
];

function signals(q){
 const sizes=q.options.map(x=>x.length);
 const unique=n=>sizes.filter(k=>k===n).length===1&&sizes.indexOf(n)===q.correct;
 return {longest:unique(Math.max(...sizes)),shortest:unique(Math.min(...sizes)),spread:Math.max(...sizes)-Math.min(...sizes)};
}

export function verifyVocabulary(q){
 const d=designs.find(x=>x.id===q.id);
 assert.ok(d&&q.prompt.includes(d.anchor),'context drift');
 const supported=q.options.filter(s=>s.startsWith(d.meaning));
 assert.equal(supported.length,1,'ambiguous response');
 assert.equal(q.options[q.correct],supported[0],'key drift');
 assert.equal(q.options.length,4);
 assert.equal(new Set(q.options).size,4);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 for(const [text,reason] of d.errors){
  const i=q.options.indexOf(text);
  assert.ok(i>=0&&i!==q.correct,'distractor drift');
  assert.equal(distinctOptionFeedback(q,i),reason,'feedback drift');
 }
 return signals(q);
}

export function projectVocabulary(bank=BANK){
 return designs.map(({id,prior,objective,errors})=>{
  const matches=bank.filter(q=>q.id===id);
  assert.equal(matches.length,1,'inventory drift');
  const [original]=matches;
  assert.equal(digest(original),prior,'predecessor drift');
  assert.equal(original.reviewStatus,'REVIEW');
  const candidate=structuredClone(original);
  let index=0;
  for(let i=0;i<4;i++){
   if(i===original.correct){
    candidate.optionExplanations[i]=candidate.explanation;
    continue;
   }
   const [option,reason]=errors[index++];
   candidate.options[i]=option;
   candidate.optionExplanations[i]=reason+' '+candidate.explanation;
  }
  assert.equal(stimulusKey(candidate),stimulusKey(original));
  return {id,objective,level:original.level,prior,prior_fingerprint:fingerprint(original),
   candidate_digest:digest(candidate),candidate_fingerprint:fingerprint(candidate),
   before:signals(original),after:verifyVocabulary(candidate),candidate};
 });
}
