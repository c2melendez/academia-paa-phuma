// Scope-specific extension of existing native dossier projection. Candidate review only;
// does not modify the R128 historical assembler, ledger or published dependencies.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {proportionsR169Candidates as candidates} from '../data/proportionsR169Candidates.js';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {buildIndex,digest} from '../qa/certification/incremental-index.mjs';
import {projectDossiers} from '../qa/certification/adjudication.mjs';
import {reconstruct} from './adm-r172-proportions-ceg.mjs';
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const evidence=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(evidence.authority,'CAUSAL_AND_IDENTITY_SUBCHECKS_NO_PASS');assert.equal(evidence.checkout,checkout);assert.equal(evidence.records.length,150);assert.equal(new Set(evidence.records.map(r=>r.id)).size,150);
const designs=[
 ['precio-unitario','basico','En un taller,','Multiplicar cantidad por precio unitario; consolidar razón constante.'],
 ['escala-mapa','basico','En un mapa,','Convertir longitud mediante una tasa explícita de km/cm.'],
 ['razon-equivalente','basico','La razón entre','Escalar los dos términos por el mismo factor.'],
 ['tasa-unitaria','basico','Una llenadora','Obtener tasa por división exacta.'],
 ['lotes-equivalentes','basico','Un lote de','Reconocer duplicación de cantidad y peso.'],
 ['proporcion-inversa','intermedio','Con ritmo constante','Distinguir relación inversa del tiempo de trabajo a productividad constante.'],
 ['proporcion-no-entera','intermedio','Un horno','Aplicar factor racional 3/2 o recuperar tasa antes de escalar.'],
 ['comparacion-tasas','intermedio','La oferta A','Comparar tasas unitarias de dos paquetes y diferencia orientada.'],
 ['parte-de-razon','intermedio','Un fondo','Reconstruir una parte de la razón a partir de la suma de las partes.'],
 ['escala-unidades','intermedio','Un plano','Coordinar escala y conversión cm a m.'],
 ['tasa-por-tramos','avanzado','Una bomba','Separar dos tasas, descontar volumen inicial y resolver duración restante.'],
 ['trabajo-restante','avanzado','Una cuadrilla','Reconstruir trabajo pendiente tras cambio de tamaño de cuadrilla.'],
 ['proporcion-compuesta','avanzado','En ','Coordinar máquinas y horas mediante una tasa por máquina-hora.'],
 ['restaurar-razon','avanzado','Un depósito mezcla','Restaurar razón después de cambio de una cantidad, no sumar iguales volúmenes.'],
 ['mezcla-compuesta','avanzado','Se juntan','Convertir razones parte:agua a fracciones del total y sumar cantidades de dos mezclas.']
];
function rule(prompt){
 const n=(prompt.match(/\d+/g)??[]).map(Number),[a,b,c,d,e]=n;
 if(prompt.startsWith('En un taller,'))return 'Multiplica el precio unitario '+a+' por la cantidad '+b+'.';
 if(prompt.startsWith('En un mapa,'))return 'Multiplica los kilómetros por centímetro por la longitud del mapa: '+a+' × '+b+'.';
 if(prompt.startsWith('La razón entre'))return 'La primera cantidad se triplicó; la segunda también debe triplicarse.';
 if(prompt.startsWith('Una llenadora'))return 'Divide el volumen total entre los minutos: '+a+' ÷ '+b+'.';
 if(prompt.startsWith('Un lote de'))return 'El segundo lote contiene el doble de sobres, por lo que pesa el doble.';
 if(prompt.startsWith('Con ritmo constante'))return 'Para el mismo trabajo se conserva operarios × horas; duplicar operarios reduce el tiempo a la mitad.';
 if(prompt.startsWith('Un horno'))return 'Halla '+a/b+' piezas por minuto y multiplícalas por '+c+'.';
 if(prompt.startsWith('La oferta A'))return 'Divide cada precio por su cantidad y resta las tasas: '+d/c+' − '+b/a+'.';
 if(prompt.startsWith('Un fondo'))return 'Divide el total entre '+(b+c)+' partes iguales y multiplica por las '+c+' partes de B.';
 if(prompt.startsWith('Un plano'))return 'Multiplica por '+b+' para obtener centímetros reales y divide entre 100 para obtener metros.';
 if(prompt.startsWith('Una bomba'))return 'Resta el volumen de la primera etapa ('+a*b+') del total y divide el resto entre '+c+'.';
 if(prompt.startsWith('Una cuadrilla'))return 'Conserva las jornadas-persona: el trabajo restante equivale a '+(b-c)+' días de la cuadrilla original; con la mitad, requiere el doble.';
 if(prompt.startsWith('En ')&&prompt.includes('máquinas iguales'))return 'Divide la producción inicial entre máquinas y horas; luego multiplica la tasa por las nuevas máquinas y horas.';
 if(prompt.startsWith('Un depósito mezcla'))return 'El aumento de A equivale a dos grupos de '+c+' litros; por cada grupo se agregan '+d+' litros de B.';
 if(prompt.startsWith('Se juntan'))return 'La primera mezcla contiene 1/4 de concentrado y la segunda 1/6. Divide sus volúmenes por 4 y 6 y suma ambos resultados.';
 throw Error('unknown rule');
}
const byId=new Map(candidates.map(q=>[q.id,q])),checks=new Map(evidence.records.map(r=>[r.id,r]));
const dep=digest('R176 exact proportionality review'),index=buildIndex(candidates,auditIdentities(candidates),[],dep),base=projectDossiers(index,candidates,[],dep,{includeR128GH:false});
const adequate=(reason,evidence=[],more={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...more});
const distributions=[];
for(const level of ['basico','intermedio','avanzado']){
 const pool=candidates.filter(q=>q.level===level),families=new Set(pool.map(q=>q.familyId));
 assert.equal(pool.length,50);assert.equal(families.size,5);
 for(const f of families)assert.equal(pool.filter(q=>q.familyId===f).length,10);
 let seed=347;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const scope={area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level},m=measureFiveSessions(candidates,(b,h)=>assembleFreshStudy(b,scope,h,rng));
 assert.equal(m.complete,true);assert.equal(m.distinct,50);
 for(const form of m.forms)for(const f of families)assert.equal(form.filter(id=>byId.get(id).familyId===f).length,2);
 distributions.push({level,forms:5,distinct:50,families:5,per_session_family:2});
}
const records=base.records.map(d=>{
 const q=byId.get(d.id),e=checks.get(d.id),design=designs.find(x=>q.familyId==='r169-'+x[0]);
 assert.ok(q&&e&&design&&e.hash===digest(q)&&d.content_hash===e.hash&&q.level===design[1]&&q.prompt.startsWith(design[2]));
 assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.anchorPrintedPage===6&&q.source.includes('p. impresa 6'));
 const o=reconstruct(q.prompt),solution=rule(q.prompt)+' Resultado: '+o.value+'.';
 assert.equal(q.explanation,solution);assert.equal(q.optionExplanations[q.correct],solution);
 assert.equal(q.options[q.correct],String(o.value));assert.equal(new Set(q.options).size,4);
 const mistakes=o.wrong.map(w=>{const option=q.options.indexOf(String(w.value));assert.ok(option>=0&&option!==q.correct);assert.equal(q.optionExplanations[option],w.reason+' Eso da '+w.value+'. '+solution);return {...w,option};});
 assert.equal(mistakes.length,3);assert.equal(new Set(mistakes.map(w=>w.option)).size,3);
 assert.equal(e.computed,o.value);assert.ok(e.checks.every(w=>w.matched));
 const localCross=e.local.near.filter(x=>byId.get(x.id)?.familyId!==q.familyId);
 const clean=[e.local,e.bilateral].every(x=>x.exact.length===0&&x.compound.length===0)&&!localCross.length&&!e.bilateral.near.length;
 const criteria={...d.criteria,
 A:adequate('Guía PRE-U UNAH 2026, p. impresa 6: proporcionalidad. '+design[3]+' '+q.prompt),
 B:adequate('Clave única reconstruida desde las magnitudes visibles; '+o.value,[{computed:o.value}],{oracle_status:'VERIFIED'}),
 C:adequate('Tres rutas de error distintas y opciones únicas, reconstruidas por separado.',mistakes),
 D:adequate('Datos, unidades o razón y cantidad solicitada explícitos; '+q.prompt),
 E:adequate(solution,mistakes),
 F:adequate('Carga relativa al subtema, '+q.level+': '+design[3]+' '+q.prompt),
 G:clean?adequate('Consolidación controlada: '+design[3]+' Diez estímulos de esta familia, dos por sesión, sin señal exacta/compuesta ni similitud léxica interfamilia no resuelta.',[{local:e.local,bilateral:e.bilateral,distribution:distributions.find(x=>x.level===q.level)}]):{status:'SIGNAL_REVIEW',score:null,evidence:[{localCross,bilateral:e.bilateral,local:e.local}]}
 };
 const pending='ABCDEFGH'.split('').filter(k=>criteria[k].status!=='ASSESSED_SUFFICIENT');
 return {...d,criteria,pending,decision:'COMPLETE_CRITERIA',criteria_revision:'7.10',semantic_status:'REVIEW',new_pass:0};
});
assert.equal(records.length,150);
writeFileSync(process.argv[3],JSON.stringify({authority:'NATIVE_SCOPE_ADJUDICATION_NO_PASS',checkout,play_checkout:evidence.play_checkout,criteria_revision:'7.10',records,distributions,new_pass:0},null,2)+'\n');
for(const r of records)console.log('ADM_R176_AG_ID '+JSON.stringify({id:r.id,hash:r.content_hash,pending:r.pending,criteria:r.criteria}));
console.log('ADM_R176_AG '+JSON.stringify({ids:records.length,verified_B:records.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,ag_complete:records.filter(r=>r.pending.join('')==='H').length,g_review:records.filter(r=>r.pending.includes('G')).length,new_pass:0}));
