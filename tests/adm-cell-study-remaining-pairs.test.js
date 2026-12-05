import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellStudyLevelRepairs} from '../qa/certification/cell-study-level-repairs.mjs';
import {projectCellStudyRemainingPairs} from '../qa/certification/cell-study-remaining-pairs.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const p=projectCellStudyRemainingPairs(),prior=projectCellStudyLevelRepairs();
test('R241 preserves exact 153 unchanged payloads and holds reserved comparator',()=>{
 assert.deepEqual(p.summary,{study:150,exam:18,changed:15,unchanged_study:135,unchanged_exam:18,full_G_pending:150,new_pass:0});
 const changes=new Map(p.changes.map(c=>[c.id,c]));for(const old of prior.rows){const q=p.rows.find(x=>x.id===old.id),c=changes.get(old.id);if(!c){assert.deepEqual(q,old);continue;}
 assert.equal(c.predecessor_hash,digest(old));assert.equal(c.content_hash,digest(q));assert.equal(q.correct,old.correct);assert.equal(q.bankVersion,old.bankVersion+1);assert.deepEqual(c.invalidated,[...'ABCDEFGH']);}
 assert.equal(p.changes.filter(c=>c.id.includes('-basico-')).length,11);assert.equal(p.changes.filter(c=>c.id.includes('-avanzado-')).length,4);
 assert.equal(p.outstanding[0].decision,'HOLD_RESERVED_COMPARISON');assert.equal(p.publication_authorized,false);
 assert.throws(()=>projectCellStudyRemainingPairs({projection:{...prior,rows:prior.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale R240 identity/);
});
// Separate disciplinary rules. No answer index is used to derive the response.
const rules={
'basico-005':[/incorpora nutrientes.*expulsa productos/,/Intercambio de sustancias con el medio/,'Incorporación y expulsión requieren intercambio con el entorno.'],
'basico-010':[/microorganismo unicelular.*una sola célula/,/Organismo constituido por una célula/,'Una unidad celular puede ser el organismo completo.'],
'basico-033':[/información.*ADN de esos cromosomas/,/Información hereditaria/,'El ADN cromosómico conserva información genética.'],
'basico-013':[/bacteriano y uno eucariota contienen ribosomas/,/maquinaria celular compartida.*no requieren.*núcleo delimitado/,'Traducción en ambos tipos; núcleo delimitado no es necesario.'],
'basico-034':[/cadena recién sintetizada.*aminoácidos unidos/,/Un polipéptido/,'Cadena de aminoácidos unidos por enlaces peptídicos.'],
'basico-014':[/límite plasmático rodea el citoplasma.*material hereditario queda dentro/,/Rodea la célula completa tanto en procariotas como en eucariotas/,'Límite externo de ambos tipos.'],
'basico-050':[/pasa del exterior al citosol/,/Pasa de fuera de la célula a su medio interno/,'Exterior a citosol implica entrada.'],
'basico-039':[/fotosíntesis como fuente de energía/,/^La luz$/,'Fotosíntesis capta energía luminosa.'],
'basico-045':[/no tiene cloroplastos.*conserva mitocondrias y membrana/,/Respirar y regular el intercambio de sustancias/,'Mitocondrias y membrana permiten esas funciones.'],
'basico-049':[/vacuola central como depósito de agua y solutos/,/Contribuir a la presión interna contra la pared/,'Agua vacuolar contribuye a turgencia.'],
'basico-048':[/citosol, mitocondrias y núcleo/,/Citosol y mitocondrias, fuera del núcleo/,'Citoplasma contiene estructuras extranucleares y citosol.'],
'avanzado-048':[/A se retira la pared.*B se conserva la pared.*C pierde pared y transportador.*no dispone de otra vía/,/A admite entrada de S; B y C no/,'La vía exige transportador funcional; solo A lo conserva.'],
'avanzado-040':[/X es negativo y Y muestra plastidios de reserva/,/negativo de X no excluye otros plastidios; Y demuestra/,'Una señal de subtipo no excluye otros; Y aporta evidencia positiva.'],
'avanzado-050':[/A fue marcada antes.*B se sintetiza después.*reduce su llegada.*antes de medir su ubicación interna/,/fabricación de B continúa, pero su entrega disminuye; la etapa interna.*no está localizada/,'Síntesis conservada y menor llegada no localizan el fallo; A no es B.'],
'avanzado-043':[/hoja tiene 30 y el músculo 60.*90 y 120 unidades/,/promedio es 3 en hoja y 2 en músculo/,'90/30=3; 120/60=2; no universalizar muestras.']
};
test('R241 separately evaluates A-F for fifteen successors, leaves G and H pending',()=>{
 const source='tests/adm-cell-study-remaining-pairs.test.js',source_sha256=createHash('sha256').update(readFileSync(source)).digest('hex');
 for(const c of p.changes){const q=p.rows.find(x=>x.id===c.id),r=rules[q.id.replace('adm-estudio-celula-','')];assert.ok(r);assert.match(q.prompt,r[0]);assert.deepEqual(q.options.flatMap((o,i)=>r[1].test(o)?[i]:[]),[q.correct]);assert.equal(q.optionExplanations[q.correct],q.explanation);assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>30));
 const evidence=[{source_ref:source,source_sha256,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:c.predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra}),partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
 const criteria={A:full(q.objective+': '+c.reason),B:full(r[2],{oracle_status:'VERIFIED'}),C:full('Alternativas contradicen condiciones o categorías; '+r[2]),D:full('Condiciones explícitas y respuesta única; '+r[2]),E:full('Retroalimentación causal por alternativa; '+r[2]),F:full(q.level+': '+c.reason),G:partial('Nuevo contraste y comparación material integral.'),H:partial('Cuatro rutas de respuesta por observar.')};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria};const result={...d,...decideNativeDossier(d)};assert.deepEqual(result.pending,['G','H']);assert.equal(result.new_pass,0);console.log('ADM_CELL_R241_DOSSIER '+JSON.stringify(result));
 }
});
