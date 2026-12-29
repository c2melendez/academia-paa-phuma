import assert from 'node:assert/strict';
import {geneticsStudyCandidates as baseline,reviewAlleleChoices,reviewABOChoices} from '../../data/geneticsStudyCandidates.js';
import {geneticsIndependentCandidates as prior} from '../../data/geneticsIndependentCandidates.js';
import {checkGeneticsStudy} from './genetics-study-oracle.mjs';
import {checkGeneticsConcept} from './genetics-study-concept-oracle.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
const replacements=new Map([...reviewAlleleChoices(),...reviewABOChoices()].map(q=>[q.id,q]));
// Break the fixed numerical rank in the five remaining affected families.
const rankFamilies=new Set(['cambios-secuencia','codominancia','abo-cruce','ligado-x','dos-sistemas']);
const study=baseline.map((q,i)=>{
 if(replacements.has(q.id))return replacements.get(q.id);
 if(!rankFamilies.has(q.familyId.replace('genetica-estudio-',''))||i%2===0)return q;
 const r=structuredClone(q),n=Number(q.options[q.correct]);
 const k=q.options.indexOf(String(Math.min(...q.options.map(Number))));
 const alt=[n+1,n+2,n+3,n+4].find(v=>!q.options.includes(String(v)));
 r.options[k]=String(alt);
 r.optionExplanations[k]='Este valor cuenta '+(alt-n)+' de más. Revisa qué casos cumplen la condición. '+q.explanation;
 return r;
});
export const levels=['basico','intermedio','avanzado'],scope='Genética';
const reserve=[
[1,'Una célula utiliza una copia de la información de un gen para dirigir la síntesis de una proteína en un ribosoma. ¿Qué lleva el mensaje?','ARN mensajero|Un cromosoma completo|Un rasgo visible|La membrana celular','El ARN mensajero contiene la información que lee el ribosoma. El cromosoma conserva el ADN, el rasgo es un resultado y la membrana delimita la célula.'],
[3,'Una ficha de un conejo indica Bb y pelaje oscuro. ¿Qué dato corresponde al fenotipo?','Pelaje oscuro|El par Bb|El alelo B|El alelo b','El color es observable. Bb representa el genotipo, mientras que B y b son sus alelos.'],
[4,'En el sistema ABO habitual, un informe indica que los eritrocitos presentan antígeno B y carecen de A. ¿Qué grupo corresponde?','B|A|AB|O','El antígeno B solo identifica el grupo B. A exigiría A, AB ambos y O ninguno de esos dos.'],
[5,'En una especie con 24 cromosomas por célula corporal se cuentan 25 en una de ellas. ¿Qué cambio se observa directamente?','Un cromosoma adicional|Un nucleótido sustituido|Un gen silenciado|Una proteína menos','El recuento aumenta en una unidad cromosómica. No mide bases, expresión génica ni proteínas.'],
[7,'En un árbol familiar con modelo XX y XY, un hijo XY porta un alelo localizado exclusivamente en el cromosoma X. Sin mutaciones nuevas, ¿de quién recibió ese alelo?','De su madre|De su padre|De ambos por igual|De ninguno','La madre aporta el X del hijo XY y el padre aporta el Y. El locus indicado no se encuentra en ese Y.'],
[8,'Una marca genética aparece solo en un pequeño sector de una hoja y se originó al dividirse esas células. ¿Qué conclusión está justificada?','Es un cambio somático local|Todos los gametos lo portan|Se heredó de ambos progenitores|La luz explica por sí sola la marca','La marca surgió en un linaje de la hoja. No hay datos de gametos, origen parental ni causa ambiental concreta.'],
[4,'Una persona de grupo AB y otra de grupo O tienen descendencia en el modelo ABO habitual. ¿Qué grupos son posibles entre sus hijos?','A y B|AB y O|Solo AB|Solo O','El progenitor AB aporta A o B y el otro siempre aporta i. Los resultados son Ai y Bi.'],
[2,'Un heterocigoto Tt se cruza con tt. Con segregación equiprobable y dominancia completa de T, ¿qué proporción teórica expresa el rasgo dominante?','1/2|1/4|3/4|1','Solo el primer progenitor puede aportar T y lo hace en la mitad de sus gametos. El otro aporta t siempre.'],
[7,'Una madre XᴬXᵃ y un padre XᵃY tienen una hija. Para un rasgo recesivo ligado al X con penetrancia completa, ¿cuál es la probabilidad de que la hija exprese el rasgo?','1/2|1/4|0|1','Toda hija recibe Xᵃ del padre. La mitad recibe además Xᵃ de la madre. El cálculo ya está condicionado a que sea hija.'],
[8,'En un estudio de estatura, dos grupos de familias no emparentadas difieren tanto en nutrición como en ascendencia. Las medias son distintas. ¿Qué se puede concluir?','El diseño no separa los dos factores|La diferencia es solo hereditaria|La nutrición explica toda la diferencia|La ascendencia no puede influir','Nutrición y ascendencia varían juntas. Sin comparaciones que separen esos factores no se puede atribuir ni descartar un efecto.'],
[6,'En el modelo habitual, un progenitor ii dd y otro IAi Dd transmiten ABO y Rh de forma independiente. ¿Cuál es la probabilidad de grupo A con Rh negativo?','1/4|1/2|3/4|1/8','Para A se requiere IA del segundo progenitor y para Rh negativo se requiere d de este mismo progenitor. Cada evento tiene probabilidad 1/2 y su producto es 1/4.'],
[5,'Dos hermanos tienen el mismo número de cromosomas. En una región homóloga se informa una base distinta, sin cambio de longitud. ¿Qué interpretación concuerda con ambos datos?','Una sustitución es compatible con igual recuento|El mismo recuento garantiza secuencias idénticas|Falta un cromosoma completo|Hay una copia extra de cada cromosoma','La identidad de una base puede cambiar sin modificar el número de cromosomas. El recuento no determina la secuencia ni muestra pérdida o duplicación cromosómica.']
];
function normalize(q,objective,bankRole){
 const {id,level,prompt,options,correct,explanation}=q;
 return {id,level,area:'naturales',topic:'Biología',subtopic:scope,bankRole,objective,prompt,options,correct,explanation,optionExplanations:Object.values(q.optionExplanations),familyId:q.familyId??objective+'-transferencia',source:'Guía PRE-U UNAH 2026 · p. impresa 7, física 8'};
}
const originals=new Map(study.map(q=>[q.id,q]));
export function inspectGE(q){
 const old=originals.get(q.id);
 if(old){
  assert.deepEqual(q,normalize(old,old.objective,'estudio'));
  const check=old.bankVersion===2?checkGeneticsConcept:checkGeneticsStudy;
  check({...q,options:[...q.options].reverse(),correct:3-q.correct});
 }else{
  const cues=[['variantes de un mismo gen','Alelos'],['persona dd','Rh negativo'],['tres colores','Cc × Cc'],['radiación UV','La exposición UV pudo aumentar las mutaciones bajo esas condiciones'],['dos hijos sean Rh negativos','1/4'],['portador Aa','2/3'],['ribosoma','ARN mensajero'],['conejo','Pelaje oscuro'],['antígeno B y carecen','B'],['se cuentan 25','Un cromosoma adicional'],['un hijo XY','De su madre'],['sector de una hoja','Es un cambio somático local'],['AB y otra de grupo O','A y B'],['Tt se cruza con tt','1/2'],['probabilidad de que la hija','1/2'],['nutrición como en ascendencia','El diseño no separa los dos factores'],['ii dd y otro IAi Dd','1/4'],['base distinta','Una sustitución es compatible con igual recuento']];
  const matches=cues.filter(([key])=>q.prompt.includes(key));assert.equal(matches.length,1,q.id);
  assert.equal(matches[0][1],q.options[q.correct],q.id);
 }
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(new Set(q.options).size,4);assert.equal(new Set(q.optionExplanations).size,4);
 return q.options[q.correct];
}
export function preflightGE(){
 const all=[...study.map(q=>normalize(q,q.objective,'estudio')),...prior.map((q,i)=>normalize(q,'GE-0'+[2,6,2,5,6,2][i],'simulacro')),...reserve.map(([n,prompt,raw,explanation],i)=>{
  const options=raw.split('|'),correct=[2,0,1,2,3,1,2,0,3,2,1,0][i];
  options.splice(correct,0,options.shift());
  return normalize({id:'adm-ge-reserva-'+(i+7),level:levels[Math.floor(i/4)],prompt,options,correct,explanation,optionExplanations:options.map((s,j)=>j===correct?explanation:'Revisa «'+s+'». '+explanation)},'GE-0'+n,'simulacro');
 })];
 const priorKeys=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 for(const q of all){assert(!priorKeys.has(stimulusKey(q)),q.id);inspectGE(q)}
 return all;
}
