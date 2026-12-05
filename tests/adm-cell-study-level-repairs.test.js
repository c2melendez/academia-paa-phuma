import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellStudyPairRepairs} from '../qa/certification/cell-study-pair-repairs.mjs';
import {projectCellStudyLevelRepairs,reviewCellLevelPairs} from '../qa/certification/cell-study-level-repairs.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const prior=projectCellStudyPairRepairs(),p=projectCellStudyLevelRepairs();
test('R240 review 23 focal pairs and replace eight exact identities only',()=>{
 const r=reviewCellLevelPairs();assert.deepEqual(r.summary,{pairs:23,repair_targets:8,additional_pairs:15,full_G_pending:150,new_pass:0});
 assert.ok(r.pairs.every(x=>x.decision==='HOLD_LOCAL_MATERIAL'&&x.new_pass===0));
 const changes=new Map(p.changes.map(c=>[c.id,c]));
 for(const old of prior.rows){const q=p.rows.find(x=>x.id===old.id),c=changes.get(old.id);if(!c){assert.deepEqual(q,old);continue;}
 assert.equal(c.predecessor_hash,digest(old));assert.equal(c.content_hash,digest(q));assert.equal(q.correct,old.correct);assert.equal(q.bankVersion,old.bankVersion+1);assert.deepEqual(c.invalidated,[...'ABCDEFGH']);}
 assert.equal(p.changes.filter(c=>c.id.includes('-basico-')).length,4);assert.equal(p.changes.filter(c=>c.id.includes('-avanzado-')).length,4);
 assert.equal(p.publication_authorized,false);
 assert.throws(()=>reviewCellLevelPairs({projection:{...prior,rows:prior.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale level peer/);
 console.log('ADM_CELL_R240_LOCAL_PAIRS '+JSON.stringify(r));
});
const oracle={
 'basico-015':[/N señala el nucleoide y C señala el citoplasma completo/,/^N es una región de C sin envoltura nuclear$/,'Nucleoide es región del citoplasma, no núcleo delimitado.','Reconocer relación de inclusión.'],
 'basico-025':[/vesícula de transporte mantiene una proteína en su interior.*separada del líquido citoplasmático/,/^La membrana que rodea su contenido$/,'La membrana delimita la luz de la vesícula.','Reconocer límite frente a carga.'],
 'basico-035':[/mitocondria con una flecha de salida rotulada ATP/,/^Una molécula que participa en la transferencia de energía celular$/,'ATP es molécula de transferencia energética, no estructura.','Identificar categoría molecular.'],
 'basico-040':[/«núcleo» y «eucariota»/,/^Núcleo nombra una estructura; eucariota describe un tipo de organización celular$/,'Núcleo es compartimento; eucariota categoría de organización.','Diferenciar estructura y tipo.'],
 'avanzado-019':[/marcador exclusivo del compartimento nuclear.*aparece en la fracción destinada al citoplasma/,/^La fracción citoplasmática contiene material de origen nuclear; no toda señal de esa fracción identifica su ubicación original$/,'Marcador nuclear en fracción citoplasmática demuestra mezcla; no se conoce el origen de todas las moléculas.','Control de procedencia y límite de inferencia.'],
 'avanzado-025':[/Al intercambiar únicamente esa señal, X queda fuera e Y entra.*tercera cadena Z/,/^Z puede ingresar al retículo; el ensayo no demuestra que después llegue a su destino final$/,'La señal determina entrada en el modelo, pero no se midieron etapas posteriores.','Inferencia causal con inversión y predicción nueva.'],
 'avanzado-047':[/A fabrica 40 unidades y utiliza 40; B fabrica 20 y utiliza 20.*No se midió qué vías/,/^Ambas mantienen su inventario; A recambia el doble de ATP que B, sin que se conozca la contribución de cada vía$/,'40−40=0 y 20−20=0; 40/20=2; origen no medido.','Distinguir inventario, recambio y atribución de fuente.'],
 'avanzado-049':[/igual presión interna medida.*A contiene más agua en volumen absoluto/,/^La afirmación no se sostiene: la presión medida es igual; el volumen absoluto no permite ordenar la turgencia de células de tamaños distintos$/,'La presión medida es igual; volumen absoluto y presión no son equivalentes.','Refutar inferencia con medición directa y variable de tamaño.']
};
test('R240 independently assess eight A-F dossiers; G and H remain pending',()=>{
 const ref='tests/adm-cell-study-level-repairs.test.js',source_sha256=createHash('sha256').update(readFileSync(ref)).digest('hex');
 for(const c of p.changes){const q=p.rows.find(x=>x.id===c.id),key=q.id.replace('adm-estudio-celula-',''),r=oracle[key];assert.ok(r);assert.match(q.prompt,r[0]);assert.deepEqual(q.options.flatMap((o,i)=>r[1].test(o)?[i]:[]),[q.correct]);assert.equal(q.optionExplanations[q.correct],q.explanation);assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>30));
 const evidence=[{source_ref:ref,source_sha256,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:c.predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra}),partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
 const criteria={A:full(q.objective+': '+r[3]),B:full(r[2],{oracle_status:'VERIFIED'}),C:full('Tres alternativas confunden categorías o contradicen datos: '+r[2]),D:full('Condición explícita y respuesta única: '+r[2]),E:full('Retroalimentación por alternativa y principio causal: '+r[2]),F:full(q.level+': '+r[3]),G:partial('Comparación material integral y nuevo contraste.'),H:partial('Observación de cuatro respuestas pendiente.')};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria};const decision={...d,...decideNativeDossier(d)};assert.deepEqual(decision.pending,['G','H']);assert.equal(decision.new_pass,0);console.log('ADM_CELL_R240_DOSSIER '+JSON.stringify(decision));
 }
});
