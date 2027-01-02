import test from 'node:test';
import assert from 'node:assert/strict';
import {readHY,verifyHY} from '../qa/certification/hy-c09.mjs';
import {preflightHY} from '../qa/certification/hy-bank.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

test('HY · E1 en ambas direcciones, sin activar examen',()=>{
 const items=preflightHY(),e=readHY(),result=verifyHY(e,items);
 assert.deepEqual([result.c09,result.study.length,result.exam.length,result.full_exam_enabled],['PASS',150,12,false]);
 const actual=new Map([...result.study,...result.exam].map(r=>[r.id,r]));
 for(const q of items){
  const row=actual.get(q.id);
  assert.equal(row.content_hash,digest(q));
  assert.equal(row.oracle_status,'VERIFIED');
  assert.equal(row.bank_role,q.bankRole);
  assert.equal(row.semantic_status,'PASS_SEMANTIC');
 }
 for(const mutate of [
  x=>x.authority='wrong',x=>x.pages.marker='0'.repeat(40),x=>x.ci.conclusion='failure',x=>x.rows.pop(),
  x=>x.study_rows[0].dossier_sha256='0'.repeat(64),x=>x.play.identities.pop(),
  x=>x.play.identities[0].id=x.rows[0].id,x=>x.coverage[0].transfer='HY-T2',
  x=>x.play.identities[0].links[0][1]='HY-A2',x=>x.pages.paths_per_surface=671,
  x=>x.play.paths=3919,x=>x.quota.reference_forms.push(x.quota.reference_forms.shift()),x=>x.full_exam_enabled=true,x=>x.quota.per_level=6
 ]){
  const copy=structuredClone(e);mutate(copy);
  assert.throws(()=>verifyHY(copy,items));
 }
 assert.throws(()=>verifyHY(e,items.slice(1)));
});

test('HY · el oráculo conserva el significado tras una permutación y detecta dos soluciones',async()=>{
 const {inspectHY}=await import('../qa/certification/hy-bank.mjs');
 for(const q of preflightHY()){
  const key=inspectHY(q);
  const reverse={...q,options:q.options.slice().reverse(),optionExplanations:q.optionExplanations.slice().reverse(),correct:3-q.correct};
  assert.equal(inspectHY(reverse),key);
  const copy=structuredClone(q);copy.options[(q.correct+1)%4]=key;
  assert.throws(()=>inspectHY(copy));
 }
});

test('HY · rechazar un motivo que no explica la interpretación',async()=>{
 const {reviewHY}=await import('../qa/certification/hy-c09.mjs');
 for(const q of preflightHY()){
  reviewHY(q);
  const copy=structuredClone(q);
  copy.optionExplanations[(q.correct+1)%4]=q.explanation;
  assert.throws(()=>reviewHY(copy));
 }
});

test('HY · contraste léxico independiente desde el estímulo publicado',()=>{
 // Referencia por extensión, ordenada por clase. No comparte índices ni generador con el banco.
 const groups={
  'arácnido':'garrapata ácaro araña escorpión','ave':'tucán pingüino colibrí pelícano',
  'cítrico':'toronja lima limón mandarina','crustáceo':'percebe langosta_marina camarón cangrejo',
  'deporte':'voleibol esgrima tenis béisbol','electrodoméstico':'aspiradora tostadora licuadora batidora',
  'embarcación':'fragata catamarán góndola yate','felino':'leopardo puma jaguar tigre',
  'figura retórica':'metonimia anáfora símil personificación','flor':'azucena amapola orquídea dalia',
  'herramienta manual':'tenaza alicate cincel serrucho','insecto':'avispa escarabajo abeja libélula',
  'instrumento de cuerda':'guitarra arpa contrabajo violonchelo','instrumento de percusión':'platillo pandereta timbal bombo',
  'lengua':'alemán japonés italiano portugués','metal':'zinc aluminio oro plata',
  'molusco':'caracol almeja pulpo calamar','mueble':'escritorio cómoda mesa armario',
  'planeta':'Saturno Neptuno Marte Venus','polígono':'octágono pentágono heptágono hexágono',
  'prenda de vestir':'blusa pantalón falda chaqueta','reptil':'caimán víbora tortuga camaleón',
  'roedor':'ratón ardilla castor hámster','signo de puntuación':'dos_puntos punto_y_coma punto coma',
  'unidad de masa':'tonelada miligramo kilogramo gramo','unidad de tiempo':'mes semana día hora',
  'árbol':'sauce abeto caoba cedro'
 };
 const category=word=>Object.keys(groups).find(c=>groups[c].split(' ').includes(word.replaceAll(' ','_')));
 for(const q of preflightHY()){
  const [a,b,c,d]=Array.from(q.prompt.matchAll(/«([^»]+)»/gu),m=>m[1]);
  let valid;
  if(q.level==='intermedio'){
   assert.equal(category(b),a);assert.equal(category(c),a);
   valid=q.options.filter(w=>category(w)===a&&w!==b&&w!==c);
  }else{
   assert.equal(category(a),category(b));assert.ok(category(a));
   if(d){assert.equal(category(c),category(d));assert.notEqual(category(c),category(a))}
   const answer=d?[category(a),category(c)].join(' / '):category(a);
   valid=q.options.filter(x=>x===answer);
  }
  assert.deepEqual(valid,[q.options[q.correct]],q.id);
 }
});
