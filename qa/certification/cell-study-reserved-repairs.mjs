// R242: preserve reserved payloads; repair Study only.
import assert from 'node:assert/strict';
import {projectCellStudyRemainingPairs} from './cell-study-remaining-pairs.mjs';
import {digest} from './incremental-index.mjs';
const specs=[
  [
    "avanzado-023",
    "avanzado-003",
    "CE-03",
    "En un modelo de vía secretora se sigue una proteína que entra al retículo y llega al Golgi. En el control recibe una modificación química durante el paso por Golgi. En el grupo tratado llega al destino correcto en igual cantidad, pero conserva la forma química anterior. Un informe afirma que todo procesamiento en Golgi está intacto porque la entrega es normal. ¿Qué conclusión distingue los registros?",
    "La entrega correcta no demuestra procesamiento químico normal; la modificación medida está alterada aunque el destino se conserve",
    "El registro separa dos funciones: la modificación de la carga y su distribución. La llegada al destino se conserva, pero la diferencia química demuestra que al menos la modificación observada no ocurre normalmente.",
    [
      [
        "La modificación es normal porque la proteína llega al destino correcto",
        "El registro químico muestra que la modificación observada no ocurrió."
      ],
      [
        "La proteína nunca entró al retículo ni llegó al Golgi",
        "El seguimiento confirma ambas etapas."
      ],
      [
        "La carga necesariamente fue enviada a otro destino",
        "La entrega al destino correcto se conservó."
      ]
    ],
    "Disociar procesamiento químico y entrega correcta, en vez de localizar un error de clasificación de destino."
  ],
  [
    "avanzado-010",
    "avanzado-001",
    "CE-01",
    "En un modelo de infección, una imagen distingue partículas virales adheridas a la superficie de una célula y material viral localizado en su interior. Se comparan dos registros: A muestra partículas adheridas y ninguna señal interna; B muestra adhesión y señal interna. No se midió síntesis de componentes virales nuevos. ¿Qué conclusión diferencia los registros sin exceder la evidencia?",
    "B aporta evidencia de ingreso de material viral; ninguno demuestra por sí solo formación de partículas nuevas",
    "La señal interna distingue B de A y respalda ingreso de material viral en el modelo. La adhesión o el ingreso no equivalen a fabricación de nuevos componentes ni ensamblaje de descendientes.",
    [
      [
        "Ambos demuestran multiplicación completa porque hay partículas adheridas",
        "La adhesión no prueba producción ni ensamblaje."
      ],
      [
        "A demuestra ingreso porque las partículas están en la superficie",
        "El registro A no aporta señal interna."
      ],
      [
        "B demuestra que las partículas se dividieron como células",
        "No se observó división celular ni formación de nuevas partículas."
      ]
    ],
    "Distinguir adhesión, ingreso y multiplicación mediante ubicación de evidencia; no revelar el control de viabilidad reservado."
  ]
];
const sid=s=>'adm-estudio-celula-'+s,eid=s=>'adm-simulacro-celula-'+s;
let _reservedCache;
export function projectCellStudyReservedRepairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _reservedCache) return structuredClone(_reservedCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyRemainingPairs();
 const canonical=projectCellStudyRemainingPairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale R241 identity '+q.id);
 const pairs=specs.map(([s,e])=>{const q=by.get(sid(s)),r=by.get(eid(e));assert.ok(q&&r&&r.bankRole==='simulacro');
 const reason=s==='avanzado-023'?'Ambos predecesores localizan clasificación errónea de destino con fabricación e ingreso conservados.':'Estudio 010 proporciona la destrucción de hospedadores como explicación alternativa que el examen 001 exige descartar.';
 return {members:[q,r].map(x=>({id:x.id,content_hash:digest(x),bank_role:x.bankRole})),decision:'HOLD_RESERVED_CONFLICT',reason,new_pass:0};});
 assert.deepEqual(pairs[0].members,projection.outstanding[0].members);
 const patch=new Map(specs.map(s=>[sid(s[0]),s])),changes=[];
 const rows=projection.rows.map(q=>{const s=patch.get(q.id);if(!s)return q;
 const [,peer,objective,prompt,answer,explanation,wrong,reason]=s;
 assert.equal(q.objective,objective);assert.equal(q.bankRole,'estudio');assert.equal(q.level,'avanzado');
 const pair=pairs.find(p=>p.members[0].id===q.id&&p.members[0].content_hash===digest(q));assert.ok(pair);
 const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);assert.equal(new Set(options).size,4);const why=new Map(wrong);
 const next={...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:why.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.notEqual(digest(q),digest(next));assert.equal(next.candidateOnly,true);assert.equal(next.semantic_status,'REVIEW');
 changes.push({id:q.id,bank_role:q.bankRole,predecessor_hash:digest(q),content_hash:digest(next),reserved_peer:pair.members[1],reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});return next;});
 assert.equal(changes.length,2);assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 const _result={authority:'CELL_RESERVED_REPAIR_PROJECTION_NO_PASS',rows,changes,pairs,summary:{study:150,exam:18,changed:2,unchanged_study:148,unchanged_exam:18,full_G_pending:150,new_pass:0},publication_authorized:false};
 if(!hasProjection) _reservedCache=structuredClone(_result);
 return _result;
}
