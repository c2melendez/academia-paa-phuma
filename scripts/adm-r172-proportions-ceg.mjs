import {ideaPrincipalStudyQuestions} from '../data/ideaPrincipalStudyBank.js';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates as candidates} from '../data/proportionsR169Candidates.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
// Independent reconstruction of the stated error routes, from visible quantities only.
// No generation parameters, answer index or family labels are inputs.
export function reconstruct(prompt){
 const n=(prompt.match(/\d+/g)??[]).map(Number);let a,b,c,d,e,f,v,wrong;
 const w=(value,reason)=>({value,reason});
 if(prompt.startsWith('En un taller,')){[a,b]=n;v=a*b;wrong=[w(a+b,'Se sumó precio y cantidad.'),w(a*(b-1),'Se contó una brocha menos.'),w((a+1)*b,'Se aumentó el precio unitario en un lempira.')];}
 else if(prompt.startsWith('En un mapa,')){[a,b]=n;v=a*b;wrong=[w(a+b,'Se sumó la longitud dibujada a la escala.'),w(a*(b-1),'Se contó un centímetro menos.'),w(a*(b+1),'Se contó un centímetro de más.')];}
 else if(prompt.startsWith('La razón entre')){[a,b,c]=n;f=c/a;v=b*f;wrong=[w(b+f,'Se sumó el factor de escala en vez de multiplicar.'),w(2*b,'Se aplicó factor 2 en vez de 3.'),w(4*b,'Se aplicó factor 4 en vez de 3.')];}
 else if(prompt.startsWith('Una llenadora')){[a,b]=n;v=a/b;wrong=[w(a-b,'Se restó el tiempo del volumen.'),w(a+b,'Se sumó el tiempo al volumen.'),w(v+1,'Se aumentó la tasa en una unidad.')];}
 else if(prompt.startsWith('Un lote de')){[a,b,c]=n;v=b*c/a;wrong=[w(b,'Se mantuvo el peso del lote inicial.'),w(b+c-a,'Se añadió el número de sobres en vez de su peso.'),w((c+1)*b/a,'Se contó un sobre de más.')];}
 else if(prompt.startsWith('Con ritmo constante')){[a,b,c]=n;v=a*b/c;wrong=[w(b*c/a,'Se aplicó proporcionalidad directa al tiempo.'),w(b,'Se ignoró el cambio de número de operarios.'),w(v+1,'Se añadió una hora a la división exacta.')];}
 else if(prompt.startsWith('Un horno')){[a,b,c]=n;v=a*c/b;wrong=[w(a+c-b,'Se sumó el cambio de minutos al número de piezas.'),w(a*c,'Se multiplicó por el nuevo tiempo sin hallar tasa.'),w(a*b/c,'Se invirtió el factor de escala.')];}
 else if(prompt.startsWith('La oferta A')){[a,b,c,d]=n;v=d/c-b/a;wrong=[w(d-b,'Se compararon los precios totales de paquetes de tamaños distintos.'),w(d/c,'Se dio solo el precio unitario de B.'),w(-v,'Se restó B de A en vez de A de B.')];}
 else if(prompt.startsWith('Un fondo')){[a,b,c]=n;v=a*c/(b+c);wrong=[w(a*b/(b+c),'Se asignó a B la parte de A.'),w(a,'Se asignó a B el fondo completo.'),w(a/(b+c),'Se calculó una sola parte de la razón.')];}
 else if(prompt.startsWith('Un plano')){[a,b,c]=n;v=b*c/100;wrong=[w(b*c,'Se dejó el resultado en centímetros.'),w(b/100,'Se convirtió la escala pero se omitió la longitud dibujada.'),w(b*(c+1)/100,'Se contó un centímetro de más en el plano.')];}
 else if(prompt.startsWith('Una bomba')){[a,b,c,d]=n;v=(d-a*b)/c;wrong=[w(b+v,'Se informó el tiempo total, no el de la segunda etapa.'),w(v+1,'Se agregó un minuto a la duración exacta.'),w(d-a*b,'Se dio el volumen restante sin dividir por la tasa de la segunda etapa.')];}
 else if(prompt.startsWith('Una cuadrilla')){[a,b,c]=n;v=a*(b-c)/(a/2);wrong=[w(b-c,'Se ignoró la reducción de trabajadores.'),w(v+c,'Se incluyeron los días ya trabajados.'),w(2*b,'Se duplicó el plazo original sin descontar lo hecho.')];}
 else if(prompt.startsWith('En ')&&prompt.includes('máquinas iguales')){[a,b,c,d,e]=n;v=c*d*e/(a*b);wrong=[w(c*d/b,'Se duplicaron las máquinas, pero no se ajustó el tiempo.'),w(c*e/a,'Se cambió el tiempo sin ajustar el número de máquinas.'),w(c,'Se conservó la producción inicial.')];}
 else if(prompt.startsWith('Un depósito mezcla')){[a,b,c,d,e]=n;v=e*d/c;wrong=[w(e,'Se agregó igual volumen de B en vez de respetar la razón.'),w(b,'Se dio la cantidad inicial de B.'),w(4*d,'Se escaló B por cuatro partes, no por dos.')];}
 else if(prompt.startsWith('Se juntan')){[a,b]=n;v=a/4+b/6;wrong=[w(a/4,'Se contó el concentrado de una sola mezcla.'),w(a+b,'Se confundió volumen total con concentrado.'),w(a/2+b/6,'Se trató la primera mezcla como si la mitad fuera concentrado, en vez de un cuarto.')];}
 else throw Error('unsupported '+prompt);
 return {value:v,wrong};
}
const fields=q=>[q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' '),...(q.options??[])].filter(x=>typeof x==='string'&&x.trim()).map(fingerprintVisible);
function compare(a,bank){
 const exact=[],compound=[],structural=[],near=[];
 for(const r of bank){
  let e=false,c=false,s=false,n=0;
  for(const x of a)for(const y of r.fields){
   e ||= x.task_sha256===y.task_sha256;
   c ||= x.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&y.expression_signals.some(w=>w.exact===v.exact));
   s ||= x.structure_sha256===y.structure_sha256;
   if(x.grams.length>=6&&y.grams.length>=6){const b=new Set(y.grams),i=x.grams.filter(g=>b.has(g)).length;n=Math.max(n,i/(x.grams.length+b.size-i));}
  }
  if(e)exact.push(r.id);if(c)compound.push(r.id);if(s)structural.push(r.id);if(n>=.6)near.push({id:r.id,score:Math.round(n*10000)/10000});
 }
 return {exact,compound,structural,near};
}
export function audit(play){
 assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(play.checkout,'6d3826ea9ba9ed46b9960684a5da943b47bd14ba');assert.equal(play.scope,'Proporciones');assert.equal(play.records.length,450);
 const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)];
 checkBilateralInventory(live);
 const refs=[...live,...candidateBank(),...projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116'),...candidates].map(q=>({id:q.id,fields:fields(q)}));
 const records=candidates.map(q=>{
  const {value,wrong}=reconstruct(q.prompt);
  assert.equal(Number(q.options[q.correct]),value,q.id);
  assert.equal(new Set([value,...wrong.map(w=>w.value)]).size,4,q.id);
  const checks=wrong.map(w=>{const idx=q.options.indexOf(String(w.value));return {...w,matched:idx>=0&&idx!==q.correct&&q.optionExplanations[idx].startsWith(w.reason+' Eso da '+w.value+'. ') };});
  assert.ok(checks.every(c=>c.matched),q.id);
  const local=compare([fingerprintVisible(q.prompt)],refs.filter(r=>r.id!==q.id)),bilateral=compare([fingerprintVisible(q.prompt)],play.records);
  return {id:q.id,hash:digest(q),level:q.level,family:q.familyId,computed:value,checks,local,bilateral,decision:local.exact.length||local.compound.length||bilateral.exact.length||bilateral.compound.length?'HOLD_IDENTITY_SIGNAL':'REVIEW_SEMANTIC',semantic_status:'REVIEW'};
 });
 return {authority:'CAUSAL_AND_IDENTITY_SUBCHECKS_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),play_checkout:play.checkout,records,new_pass:0};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
const r=audit(JSON.parse(readFileSync(process.argv[2],'utf8')));
writeFileSync(process.argv[3],JSON.stringify(r,null,2)+'\n');
console.log('ADM_R172 '+JSON.stringify({ids:r.records.length,causal_decisions:r.records.reduce((n,x)=>n+x.checks.length,0),holds:r.records.filter(x=>x.decision==='HOLD_IDENTITY_SIGNAL').length,new_pass:0}));

}


// Historical coverage is a set of IDs, not an upper bound on the live bank.
// Keep every added question in the comparison. Check each source separately
// so a replacement cannot hide a missing item behind an unchanged total.
export function checkBilateralInventory(live,includeProportions=false){
 const signature=rows=>digest(rows.map(q=>q.id).sort());
 assert.ok(live.every(q=>typeof q.id==='string'&&q.id.trim()),'missing live ID');
 assert.equal(new Set(live.map(q=>q.id)).size,live.length,'duplicate live ID');
 const base=live.slice(0,BANK.length);
 assert.equal(signature(base.filter(q=>q.id.startsWith('idea-principal-study-'))),signature(ideaPrincipalStudyQuestions),'missing new cohort');
 assert.equal(signature(base),signature(BANK),'shared provider drift');
 assert.equal(signature(base.filter(q=>!q.id.startsWith('idea-principal-study-'))),
  'b959160cc11630ef864bb1b1f78f2f18e50a023c085abf1459effa3a2db56b18','historical provider drift');
 assert.equal(signature(live.slice(BANK.length,BANK.length+150)),
  '7094cbea085401693d60c0a3d91c773f04aced44922d250e6720115b9cfe0534','R128 identity drift');
 const study=live.slice(BANK.length+150);
 if(includeProportions)assert.equal(signature(study),
  'c9f7acf655e69a47ee1854f245eca4b45490e5b69094bfd3f97db7792bcec91c','Proporciones identity drift');
 else assert.equal(study.length,0,'unexpected cohort');
}
