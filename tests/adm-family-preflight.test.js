import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {AREAS} from '../src/catalog.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates as items} from '../data/geneticsIndependentCandidates.js';
import {preflightFamilies} from '../qa/certification/family-preflight.mjs';
const prior=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates];
const witness=(slug,level,decision,visible_anchors)=>({id:'adm-genetics-independent-'+slug,level,decision,visible_anchors});
const family=(id,operation,excluded_shortcut,oracle_limit,witnesses)=>({id,area:'naturales',topic:'Biología',subtopic:'Genética',operation,excluded_shortcut,source_anchor:'Guía pre-U PHUMA 2026, pp. 7–8 impresas',oracle_limit,witnesses});
const families=[
 family('GE-ALLELES','Distinguir variantes de un gen de estructuras celulares','Confundir gen con cromátida','Revisión disciplinaria de significado',[witness('01','basico','Reconocer definición de alelo',['variantes de un mismo gen'])]),
 family('GE-RH','Inferir fenotipo a partir de dominancia explícita y genotipos','Usar etiquetas Rh sin modelar alelos','Modelo mendeliano simplificado; oráculo nativo separado',[witness('02','basico','Aplicar dominancia a dd',['domina sobre','persona dd']),witness('05','avanzado','Inferir genotipo oculto y combinar nacimientos independientes',['progenitor dd','segregación independiente entre nacimientos','dos hijos'])]),
 family('GE-INVERSE','Seleccionar cruce a partir de tres fenotipos posibles','Elegir por apariencia de genotipos sin enumerar descendencia','Enumeración nativa de gametos separada',[witness('03','intermedio','Invertir relación genotipo-fenotipo',['CC produce flores naranjas','Cc amarillas','cc blancas','tres colores'])]),
 family('GE-EXPERIMENT','Inferir efecto potencial de UV bajo control experimental','Afirmar necesidad, universalidad o herencia sin datos','Revisión disciplinaria de inferencia causal',[witness('04','intermedio','Contrastar tratamiento y control',['misma temperatura','Solo uno recibe radiación UV','más cambios'])]),
 family('GE-CONDITIONAL','Inferir genotipos parentales y condicionar por fenotipo','Confundir probabilidad conjunta con condicional','Enumeración nativa con denominador condicionado',[witness('06','avanzado','Excluir descendiente afectado del espacio muestral',['penetrancia completa','tienen un hijo aa','Si el siguiente hijo no presenta el rasgo'])])
];
const run=(c=items,f=families)=>preflightFamilies(BANK,prior,c,f,AREAS);
test('native family preflight screens six isolated real genetics candidates, not semantic acceptance',()=>{
 const result=run();assert.equal(result.families,5);assert.equal(result.witnesses,6);
 assert.equal(result.semantic_pass,0);assert.equal(result.activation_authorized,false);
 assert.ok(result.records.every(r=>r.semantic_status==='REVIEW'&&r.oracle_status==='SEPARATE_NATIVE_REVIEW_REQUIRED'));
 console.log('SIM_FAMILY_PREFLIGHT '+JSON.stringify(result));
});
test('native family preflight rejects stale visible decision, scope and generic feedback',()=>{
 for(const mutate of [
  c=>c[4].prompt=c[4].prompt.replace('dos hijos','tres hijos'),
  c=>c[4].reasoningDepth='application',
  c=>c[1].subtopic='Célula',
  c=>c[0].optionExplanations=Object.fromEntries([0,1,2,3].map(i=>[i,c[0].explanation])),
  c=>c[1].options[0]=c[1].options[1],
  c=>c[0].reviewStatus='PASS_SEMANTIC'
 ]){const c=structuredClone(items);mutate(c);assert.throws(()=>run(c));}
});
test('native family preflight rejects duplicate candidates and missing or unmapped witness',()=>{
 const c=structuredClone(items);c[1].prompt=c[0].prompt;assert.throws(()=>run(c),/duplicate candidate/);
 assert.throws(()=>run(items.slice(1)),/missing or duplicated witness/);
 assert.throws(()=>run(items,families.slice(1)),/unmapped candidate/);
});
