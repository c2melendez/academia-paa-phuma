// Evidence for one successor per local ID. Never alter or activate a selector.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {compareFields} from './adm-operations-c09-current.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

const reviews=new Map([
 ['estudio-basico-010',['CE-01','CE-R2-APP-1','Distinguir directamente el organismo unicelular de sus partes y de niveles pluricelulares.']],
 ['estudio-basico-031',['CE-03','CE-A4','Asociar la captación de energía luminosa con su organelo.']],
 ['estudio-basico-032',['CE-03','CE-R2-APP-5','Identificar el compartimento de la respiración aerobia entre cuatro organelos.']],
 ['estudio-intermedio-022',['CE-03','CE-R2-APP-4','Situar el compartimento inicial antes de la clasificación y de la entrega.','La opción de entrada repite el compartimento inicial sin exigir reconstruir la secuencia.']],
 ['estudio-intermedio-023',['CE-03','CE-R2-APP-4','Separar la asignación de destino del desplazamiento y la entrega correctos.']],
 ['estudio-intermedio-028',['CE-03','CE-R2-APP-6','Inferir la entrada de agua a partir de la recuperación de presión, controlando la pared.']],
 ['estudio-intermedio-031',['CE-03','CE-R2-APP-5','Combinar morfología de crestas y dependencia del oxígeno para identificar la vía.']],
 ['estudio-intermedio-032',['CE-03','CE-A4','Relacionar el trazador en azúcares y el desprendimiento de oxígeno con un proceso.']],
 ['estudio-intermedio-042',['CE-04','CE-R2-APP-7','Reconocer la estructura por sus crestas y limitar la conclusión al rasgo compartido.']],
 ['estudio-intermedio-049',['CE-03','CE-R2-APP-3','Comparar dos flujos y la recuperación tras retirar el tratamiento.']],
 ['estudio-avanzado-012',['CE-02','CE-R2-EVIDENCE','Clasificar una población con evidencia positiva y suspender la otra por un control fallido.']],
 ['estudio-avanzado-022',['CE-03','CE-R2-APP-4','Ordenar fallos posibles de la vía secretora y descartar un defecto de síntesis mediante controles.']],
 ['estudio-avanzado-032',['CE-03','CE-R2-APP-6','Aislar el efecto mecánico de la celulosa manteniendo turgencia y transporte constantes.']],
 ['simulacro-basico-002',['CE-01','CE-R2-APP-1','Identificar una confusión directa entre órgano y unidad celular.']],
 ['simulacro-basico-004',['CE-03','CE-R2-APP-4','Reconocer la función de clasificación después del procesamiento.']],
 ['simulacro-intermedio-001',['CE-01','CE-R2-LINAGE','Separar evidencia estructural simultánea de la evidencia temporal de procedencia.']],
 ['simulacro-avanzado-001',['CE-01','CE-A1','Distinguir dependencia de la maquinaria celular y pérdida de viabilidad mediante un control.']],
 ['simulacro-avanzado-002',['CE-02','CE-R2-EVIDENCE','Evaluar la tinción y sus límites de resolución antes de inferir organización nuclear.']],
 ['simulacro-avanzado-003',['CE-03','CE-R2-APP-4','Contrastar los destinos de dos proteínas, el control y la cantidad desviada para localizar el fallo.']],
 ['simulacro-avanzado-004',['CE-03','CE-R2-APP-5','Reconstruir los totales de ATP e identificar el aporte que varía sin generalizar a la fijación de carbono.']],
 ['simulacro-avanzado-005',['CE-04','CE-R2-APP-6','Predecir por separado dos recuperaciones controlando la integridad de la pared.']],
 ['simulacro-avanzado-006',['CE-04','CE-A4','Distinguir una función compartida de otra dependiente de luz y tejido.']]
]);

export function cellDemand(q,spec,aligned=false){
 const prefix='adm-'+q.role+'-celula-'+q.level+'-';
 assert(q.id.startsWith(prefix));
 const [objective,lesson,reason,hold]=reviews.get(q.role+'-'+q.level+'-'+q.id.slice(prefix.length));
 assert.equal(q.objective,objective);
 const linked=Object.entries(spec.objectives).filter(([,v])=>v.lessons.includes(lesson));
 assert.equal(linked.length,1);
 const route=spec.objectives[objective];
 assert(route.transfer_positions.length);
 // Plant support and turgor also occur in the comparison chapter.
 if(linked[0][0]!==objective)assert(objective==='CE-03'&&['CE-A4','CE-R2-APP-6'].includes(lesson));
 assert.equal(spec.plan_sha256,'19b9c7cb3132bfbcaf9f3e667ae62555f62fb2f48215207ba64badaa139fee97');
 if(aligned){
   const reason=new Map([
     ['adm-estudio-celula-intermedio-022','Contrastar dos momentos y un control para localizar el tramo retrasado.'],
     ['adm-simulacro-celula-avanzado-005','Identificar la célula vegetal y predecir qué cambia al retirar solo la pared.'],
     ['adm-simulacro-celula-avanzado-006','Comparar músculo y hoja y aislar el efecto de bloquear la fotosíntesis.']
   ]).get(q.id);
   assert(reason);
   return {objective,source:'PHUMA-UNAH-2026',physicalPage:8,lesson,lessonObjective:linked[0][0],
     transfer:route.transfer_positions,plan:spec.plan_sha256,reason};
 }
 const alignment=objective==='CE-04'&&q.role==='simulacro'?
  'Se comparan tejidos o células vegetales. Falta distinguir las células animales de las vegetales.':null;
 return {objective,source:"PHUMA-UNAH-2026",physicalPage:8,lesson,lessonObjective:linked[0][0],transfer:route.transfer_positions,
   plan:spec.plan_sha256,reason,hold,alignment};
}

// Optional paired replay on a trusted local export. From the reviewed Play
// checkout run node --import ./scripts/ts-resolve.mjs scripts/adm92-c09.mjs
// <private games file> <private index file>. Set ADM92_PLAY_GAMES to the first
// file and ADM92_PLAY_ROOT to that checkout for the PAA browser audit.
export function privateSignals(current,bank,topics,root,file){
 assert.equal(new Set(current.map(q=>q.id)).size,41);
 assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
 const games=JSON.parse(readFileSync(file));
 assert.equal(digest(games),'0129a66193eccf7ca1311295d75fbb3a92eb87c8bcdd86b29e6b947142496a25');
 const project=(q,kind,extra=[])=>({id:q.id,kind,hash:digest(q),
   fields:[q.prompt,q.passage,...extra].filter(Boolean).map(fingerprintVisible)});
 const peers=games.map(([,q])=>project(q,'play',(q.mode==='clasificar'?q.assertions.map(x=>x.text):
   q.mode==='construir'?q.steps.map(x=>x.label):[]).map(s=>q.prompt+' | '+s)));
 for(const [topic,spec] of Object.entries(topics)){
   const bytes=readFileSync(join(root,spec.plan));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),spec.plan_sha256);
   const r=JSON.parse(bytes).route_specs[0];
   for(const q of r.activities)peers.push(project(q,'lesson'));
   for(const [i,q] of r.transfer_tasks.entries())peers.push(project({...q,id:topic+'-t-'+i},'transfer'));
   for(const [i,prompt] of r.worked_examples.entries())peers.push(project({prompt,id:topic+'-e-'+i},'example'));
 }
 peers.push(...bank.map(q=>project(q,'paa')));
 assert.equal(peers.length,3057);
 const targets=current.map(q=>project(q,'private'));
 assert.equal(new Set(targets.map(x=>x.id)).size,41);
 const evidence=new Map(),pairs=new Set();
 const snapshot=digest(peers.map(p=>[p.id,p.kind,p.hash]).sort());
 for(const x of targets){
   const others=[...peers,...targets].filter(y=>!['paa','private'].includes(y.kind)||y.id!==x.id);
   assert(compareFields(x,{...x,id:'control'}).exact);
   const signals=[];
   for(const y of others){
     const hit=compareFields(x,y);
     if(!hit)continue;
     assert(!hit.exact&&!hit.compound&&y.kind==='private','unreviewed identity signal '+x.id);
     const a=current.find(q=>q.id===x.id),b=current.find(q=>q.id===y.id);
     for(const q of [a,b])assert.deepEqual([q.role,q.objective,q.level],['estudio','OP-03',a.level]);
     const operands=q=>{
       const [i,j,k,l,m]=q.prompt.match(/\d+/g).map(Number);
       return q.level==='basico'?[i-k,j]:q.level==='intermedio'?[k/i,j]:[j-l,m-i*j+k];
     };
     assert.notDeepEqual(operands(a),operands(b));
     pairs.add([x.id,y.id].sort().join('|'));
     signals.push([y.id,y.hash,operands(a),operands(b)]);
   }
   evidence.set(x.id,{item:x.hash,snapshot,compared:others.length,signals});
 }
 assert.equal(pairs.size,30);
 assert.equal([...evidence.values()].filter(r=>r.signals.length===4).length,15);
 console.log('ADM92_PRIVATE_SCREEN',evidence.size,[...evidence.values()].reduce((a,x)=>a+x.compared,0),
   'comparisons',pairs.size,'controlled pairs',digest([...evidence].sort()),'new_pass=0');
 return evidence;
}

// Read only the restricted arithmetic notation in the reviewed options.
// Check the equality at the independently solved value. Also reject an
// identity in the unknown, which would not determine a unique quantity.
export function solveTransformation(q){
 const [a,b,c,d,e]=q.prompt.match(/\d+/g).map(Number);
 let value,reason;
 if(q.prompt.startsWith('En un pedido')){
   value=(a-c)*b;
   reason='Factorizar el precio común deja solo los artículos pendientes.';
 }else if(q.prompt.startsWith('Hay ')){
   value=c/a-b;
   reason='Repartir el total y descontar el contenido previo verifica el factor de ambos sumandos.';
 }else if(q.prompt.startsWith('Dos bodegas')){
   const solutions=Array.from({length:e+1},(_,i)=>i).filter(n=>(n+a)*b-c===d*n+e);
   assert.equal(solutions.length,1);
   [value]=solutions;
   reason='Distribuir el contenido de las cajas adicionales y cancelar las aportaciones comunes conserva la igualdad.';
 }else if(q.prompt.startsWith('Para una actividad')){
   value=(c-a)/b;
   reason='La inscripción desaparece al restar el mismo cargo de ambos miembros.';
 }else if(q.prompt.includes('bolsas')){
   value=a*(b-c)/d;
   reason='El número de bolsas afecta tanto a la cantidad original como al retiro.';
 }else if(q.prompt.includes('bandejas')){
   value=d*e-a*(b-c);
   reason='Distribuir la resta del inventario invierte el signo del retiro.';
 }else{
   assert(q.prompt.startsWith('Un centro recibe'));
   value=a*(b-c)/e+d;
   reason='Distribuir por equipos y por cajas conserva la igualdad de cuadernos entregados y disponibles.';
 }
 assert(Number.isInteger(value)&&value>0);
 function side(text,n){
   const flat=text.replace(/\((\d+) ([+−]) (\d+)\)/g,(_,x,op,y)=>String(op==='+'?+x + +y:x-y));
   const tokens=flat.split(' ');
   let answer=0,sign=1;
   while(tokens.length){
     const factor=()=>{
       const t=tokens.shift();
       if(/^[xng]$/.test(t))return n;
       assert(/^\d+$/.test(t));
       return Number(t);
     };
     let product=factor();
     if(tokens[0]==='×'){tokens.shift();product*=factor();}
     answer+=sign*product;
     if(!tokens.length)break;
     const op=tokens.shift();
     assert(['+','−'].includes(op)&&tokens.length);
     sign=op==='+'?1:-1;
   }
   return answer;
 }
 const valid=q.options.filter(option=>{
   const parts=option.split(' = ');
   if(parts.length===1)return side(option,0)===value;
   assert.equal(parts.length,2);
   const matches=n=>side(parts[0],n)===side(parts[1],n);
   return matches(value)&&!matches(value+1);
 });
 assert.deepEqual(valid,[q.options[q.correct]]);
 return reason;
}

import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {resolveScopedIdentitySignals} from '../qa/certification/native-dossier-gate.mjs';

// Generate the optional ADM92_PLAY_OTHER file in Play at 195d32f:
// node --import ./scripts/ts-resolve.mjs --input-type=module -e "
// import {pool} from './scripts/inventory-items.mjs';
// import {coverageRows} from './src/lib/coverage.ts';
// const rows=coverageRows().filter(x=>!['Proporciones','Operaciones','Célula'].includes(x.subtopic));
// process.stdout.write(JSON.stringify(rows.flatMap(x=>pool(x,false,x.area==='naturales'?'CE01':'R222'))))" > /tmp/other.json
// Include every other Play inventory cell once, using the same providers as
// scripts/inventory-items.mjs. The 1,350 games in the paired C09 projection
// are already screened by privateSignals. No external checkout runs in CI.
function extraFields(q){
 const texts=[q.prompt,q.passage,q.question,q.q,q.flawed,q.gap,
    q.tokens?.map(t=>t.t).join(' '),q.tiles?.map(t=>t.w).join(' '),
    ...[q.claims,q.assertions,q.steps].flatMap(list=>(list??[]).map(t=>typeof t==='string'?t:t.text??t.label))];
 return [...new Set(texts.filter(t=>typeof t==='string'&&t.trim()))];
}
function extraScreen(current,teacher,otherFile){
 const inventory=JSON.parse(readFileSync(otherFile));
 assert.equal(inventory.length,39150);
 assert.equal(new Set(inventory.map(q=>q.id)).size,inventory.length);
 const snapshot=digest(inventory);
 assert.equal(snapshot,'8a298e3f022dcf964def5b42eaaa27bc577317ea6d46873f93cc4531adce5ffe');
 const candidates=candidateBank();
 const targets=current.map(q=>({id:q.id,fields:[fingerprintVisible(q.prompt)]}));
 const local=digest([...candidates,...teacher]);
 assert.equal(local,'f1c130eb204b237df5aebdb089e7afb1aa28133943ebaa514e72a031bb1cc6df');
 const hits=[];
 const counts=new Map(current.map(q=>[q.id,0]));
 const cache=new Map();
 for(const q of [...inventory,...candidates,...teacher]){
   const fields=extraFields(q);
   assert(fields.length,q.id);
   const peer={id:q.id,fields:fields.map(str=>{
     if(!cache.has(str))cache.set(str,fingerprintVisible(str));
     return cache.get(str);
   })};
   for(const x of targets){
     if(x.id===q.id)continue;
     counts.set(x.id,counts.get(x.id)+1);
     const hit=compareFields(x,peer);
     if(hit)hits.push(hit);
   }
 }
 assert.deepEqual(hits,[],'New visible signal needs individual review');
 assert([...counts.values()].every(n=>n===40055));
 return {snapshot,local,compared:40055};
}

import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';

function assertIndependent(rows){
 assert.equal(new Set(rows.map(q=>q.id)).size,rows.length,'ID alias');
 assert.equal(new Set(rows.map(stimulusKey)).size,rows.length,'Repeated stimulus');
}

// Replace a version in memory only. Keep the actual selector's scope fields
// but never copy publication decisions or count a revision as another ID.
export function previewDistribution(bank,current,contract){
 const before=digest(bank);
 const projected=bank.map(({id,area,topic,subtopic,level,familyId,bankRole,prompt,passage,visual,options})=>{
   const q=current.get(id);
   if(q)assert.deepEqual([q.role,q.subtopic,q.level],[bankRole??'estudio',subtopic,level]);
   return {id,area,topic,subtopic,level,familyId,bankRole,passage,visual,
     prompt:q?.prompt??prompt,options:q?.options??options,candidateOnly:true};
 });
 assertIndependent(projected);
 const [sample]=projected;
 assert.throws(()=>assertIndependent([sample,{...sample,options:[...sample.options].reverse()}]),/ID alias/);
 assert.throws(()=>assertIndependent([sample,{...sample,id:'alias',options:[...sample.options].reverse()}]),/Repeated stimulus/);
 const distribution=new Map();
 for(const subtopic of ['Proporciones','Operaciones','Célula'])for(const level of contract.levels){
   const cohort=projected.filter(q=>q.subtopic===subtopic&&q.level===level);
   const study=cohort.filter(q=>q.bankRole!=='simulacro');
   const exam=cohort.filter(q=>q.bankRole==='simulacro').sort((a,b)=>a.id.localeCompare(b.id,'es'));
   const area=contract.areas.find(a=>a.id===study[0].area);
   const scope={...area.subtopics.find(t=>t.subtopic===subtopic),area:area.id,level};
   assert.equal(study.length,50);
   assert.equal(exam.length,scope.per_level);
   assert.throws(()=>allocateExclusiveSubtopic(exam,scope),/Déficit/);
   const preview=allocateExclusiveSubtopic(exam,scope,{candidatePreview:true});
   assert.equal(preview.contractual,false);
   assert.deepEqual(preview.forms.map(f=>f.length),scope.reference_forms);
   const remember=(id,form,round,role)=>{
     const item=cohort.find(q=>q.id===id);
     assert.equal(item.bankRole??'estudio',role);
     if(!distribution.has(id))distribution.set(id,{family:item.familyId,role,level,subtopic,positions:[]});
     const entry=distribution.get(id);
     assert.equal(entry.positions.length,round);
     entry.positions.push(form+1);
   };
   preview.forms.forEach((form,i)=>form.forEach(q=>remember(q.id,i,0,'simulacro')));
   for(let round=0;round<10;round++){
     let seed=round+1;
     const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
     const result=measureFiveSessions(study,(pool,h)=>assembleFreshStudy(pool,scope,h,random));
     assert(result.complete&&result.distinct===50);
     for(const [i,ids] of result.forms.entries()){
       assert.equal(ids.length,10);
       ids.forEach(id=>remember(id,i,round,'estudio'));
     }
   }
 }
 assert.equal(distribution.size,516);
 assert.equal(digest(bank),before);
 for(const [id,q] of current){
   const d=distribution.get(id);
   assert(d.family&&d.positions.length===(q.role==='estudio'?10:1));
 }
 console.log('ADM92_PRIVATE_DISTRIBUTION',distribution.size,'study=450 sessions=450 exam=66 preview only',digest([...distribution].sort()),'new_pass=0');
 return distribution;
}

export function reviewDiversity(current,screen,distribution,teacher,otherFile){
 const rows=[...current.values()].sort((a,b)=>a.id<b.id?-1:1);
 assert.equal(digest(rows),'09953bdc84e3449cf7fce16abc46302eac2746a8f8d81393390e3c88dbccba6d');
 const extra=extraScreen(rows,teacher,otherFile);
 const decisions=new Map();
 for(const q of rows){
   const x=screen.get(q.id),scope=distribution.get(q.id);
   assert.equal(x.item,digest(q));
   const peerHashes=new Map(),near=new Map();
   for(const [peer,hash,left,right] of x.signals){
     const y=screen.get(peer);
     assert.equal(hash,y.item);
     assert.equal(scope.family,distribution.get(peer).family);
     assert(y.signals.some(([id,h])=>id===q.id&&h===x.item));
     assert.notDeepEqual(left,right);
     peerHashes.set(peer,hash);
     near.set(peer,{decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id:peer,item_hash:x.item,peer_hash:hash,
       evidence_ref:digest([x.snapshot,scope,left,right]),
       reason:'Cambian los operandos de la transformación que se debe reconocer. '+left.join(', ')+' frente a '+right.join(', ')+'.'});
   }
   const signals={exact:[],compound:[],near:[...near.keys()]};
   const resolve=(s,itemHash=x.item)=>resolveScopedIdentitySignals(s,near,{itemHash,peerHashes});
   assert(!resolve(signals).hold);
   assert(resolve({...signals,exact:['alias']}).hold);
   if(near.size)assert(resolve(signals,digest(q.id)).hold);
   const kind=near.size?'CONSOLIDACION_PARAMETRICA':'VARIANTE_PEDAGOGICA_CONTROLADA';
   const rationale=near.size?
     'La comparación numérica sola no basta. Varían los datos y la posición de las alternativas dentro de la familia.':
     q.role==='simulacro'?'La tarea se reserva a una forma del nivel, sin usarla como ejemplo ni pregunta de Estudio.':
     'La variante ocupa el mismo lugar curricular que su antecedente. Se verifica la rotación sin contar ambas versiones.';
   decisions.set(q.id,{kind,scope,extra,peers:[...near.values()],rationale});
 }
 console.log('ADM92_PRIVATE_G',decisions.size,'extra comparisons',extra.compared*rows.length,digest([...decisions]),'new_pass=0');
 return decisions;
}
