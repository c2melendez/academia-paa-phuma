// Complete review of the actual Study successor stimuli. No publication or PASS.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {operationsStudyCoverageCandidates as candidates} from './operations-study-coverage-candidates.mjs';
import {projectStudyCoverageReview} from './operations-study-coverage-review.mjs';
import {reconstructStudyCoverage} from './operations-study-coverage-oracle.mjs';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-MAT-ARIT-01-estudio-C09-executed-review.json';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const need=(v,m)=>{if(!v)throw Error(m)};
const fraction=(n,d)=>{let a=Math.abs(n),b=d;while(b)[a,b]=[b,a%b];const g=a||1;return (d/g===1?String(n/g):n/g+'/'+d/g).replace('-','−')};
const pins=['qa/certification/operations-study-coverage-candidates.mjs','qa/certification/operations-study-coverage-review.mjs','qa/certification/operations-study-coverage-oracle.mjs','qa/certification/native-dossier-gate.mjs','scripts/audit-operations-study-c09-browser.mjs','scripts/adm-operations-study-c09-bilateral.mjs','scripts/adm-operations-r5-play-export.mjs','scripts/adm-r140-bilateral-g.mjs','scripts/build-current.mjs','scripts/publish-r128.mjs','src/main.js','src/feedback.js','src/certification/freshExam.js','src/certification/identity.js','src/style.css','qa/certification/verified-checks.json'];
const checks=['visible_prompt','four_choices','no_premature_feedback','keyboard_enter','text_status','focus_after_study','disabled_after_study','per_option_feedback','no_third_party_requests'];
// Independent review of all numerical claims in the displayed solution.
// Extract numbers from the oracle-accepted visible statement, not from the
// generator's parameters, answer key or explanation.
export function expectedStudySolution(prompt){
 const o=reconstructStudyCoverage(prompt),n=prompt.match(/\d+/g).map(Number),key=o.correct;
 switch(o.level+'/'+o.objective){
 case 'basico/OP-02':{const [a,b]=n;return 'Cada cuaderno cuesta L '+b+'. Hay '+a+' cuadernos: '+a+' × '+b+' = '+key+' lempiras.'}
 case 'intermedio/OP-02':{const [a,b,c,d]=n;return 'El precio por artículo es '+b+' − '+c+' = '+(b-c)+'; el envío se suma una vez. Total: '+a+' × '+(b-c)+' + '+d+' = '+key+'.'}
 case 'avanzado/OP-02':{const [a,b,c,d,e,f]=n,A=a*b-a*c+d,B=a*e+f;need(B-A===Number(key),'cost comparison');return 'A: '+a+' × ('+b+' − '+c+') + '+d+' = '+A+'. B: '+a+' × '+e+' + '+f+' = '+B+'. B menos A: '+B+' − '+A+' = '+key+'.'}
 case 'basico/OP-03':{const [a,,c]=n;return 'La distributividad multiplica ambos sumandos por '+a+'. El término faltante es '+a+' × '+c+' = '+key+'.'}
 case 'intermedio/OP-03':{const [a,b,,,c]=n;return 'Extrae '+a+', que no es cero, o divide ambos miembros por él: '+b+' + □ = '+c+'. Entonces □ = '+c+' − '+b+' = '+key+'.'}
 case 'avanzado/OP-03':{const [a,b,c,d,e]=n,x=Number(key);need(a*(x+b)-c===d*x+e,'substitution');return 'Distribuye: '+a+' × □ + '+a*b+' − '+c+' = '+d+' × □ + '+e+'. Agrupa: '+(a-d)+' × □ = '+(e-a*b+c)+'; divide entre '+(a-d)+': □ = '+key+'. Comprueba sustituyendo en ambos miembros.'}
 case 'basico/OP-04':{const [a,b,m,d]=n,k=Math.sqrt(a);need(Math.sqrt(b)===d,'unit');return 'La raíz principal es '+k+'/'+d+', no negativa. Suma numeradores de igual denominador: ('+k+' + '+m+')/'+d+' = '+key+'.'}
 case 'intermedio/OP-04':{const [a,b,m,d,t]=n,k=Math.sqrt(a);need(Math.sqrt(b)===d,'unit');return 'La raíz principal es '+k+'/'+d+'. La diferencia vale ('+k+' − '+m+')/'+d+'. Multiplica todo el grupo por '+t+': '+key+'.'}
 case 'avanzado/OP-04':{const [a,b,t,d,c,e]=n,k=Math.sqrt(a),m=Math.sqrt(c);need(Math.sqrt(b)===d&&Math.sqrt(e)===d,'unit');return 'Las raíces principales son '+k+'/'+d+' y '+m+'/'+d+'. Divide multiplicando por el recíproco: ('+k+'/'+d+') × ('+d+'/'+t+') = '+fraction(k,t)+'. Resta '+m+'/'+d+': '+key+'.'}
 default:throw Error('unreviewed solution family');
 }
}
export function reviewExecutedStudy({bank=candidates,receipt=JSON.parse(read(path)),reader=read}={}){
 const p=receipt,b=p.browser,g=p.bilateral,v=p.validate;
 need(p.authority==='NATIVE_STUDY_C09_REVIEW_E1_NO_PASS'&&p.repository==='c2melendez/academia-paa-phuma'&&p.scope==='MAT-ARIT-01'&&p.checkout==='5ddd2d5cd6f40484c6db16641006f38312b878da'&&p.merge_sha==='a82249d2ba8ed9b267c5cd5cae2c270f0afaec56'&&p.new_pass===0,'review provenance');
 need(b.run===47051952986&&b.job===144065819920&&b.conclusion==='success'&&b.fixture_only&&b.paths===180&&v.run===b.run&&v.job===144065820424&&v.conclusion==='success'&&v.tests===192,'H provenance');
 need(g.run===47051953074&&g.job===144065819980&&g.artifact===15692064379&&g.artifact_digest==='sha256:3efd8fd4f20cf0676ea8e3029e993afc4a74be7ef5cb0d4fa68a05f7db332b13'&&g.conclusion==='success'&&g.play_checkout==='e839225b0e525dec5263496b4afd9d66e6c99278'&&JSON.stringify(g.counts)===JSON.stringify({candidates:45,retained:105,exam:24,games:450,repaso:46})&&JSON.stringify(g.summary)===JSON.stringify({ids_with_signals:0,exact:0,compound:0,near:0}),'G provenance or signals');
 need(Object.keys(p.git_blob_dependencies).sort().join('|')===pins.slice().sort().join('|'),'dependency coverage');
 for(const name of pins)need(blob(reader(name))===p.git_blob_dependencies[name],'stale review dependency '+name);
 const byId=new Map(b.records.map(r=>[r.id,r])),qById=new Map(bank.map(q=>[q.id,q]));
 need(byId.size===45&&b.records.length===45&&qById.size===45,'incomplete review cohort');
 const families=new Map();
 for(const q of bank){const k=q.level+'/'+q.familyId;const rows=families.get(k)??[];rows.push(q);families.set(k,rows)}
 need(families.size===9&&[...families.values()].every(rows=>rows.length===5&&new Set(rows.map(q=>q.prompt)).size===5&&rows.filter(q=>q.variationClass==='ORIGINAL_DESIGN_CANDIDATE').length===1&&rows.filter(q=>q.variationClass==='CONSOLIDACION_PARAMETRICA').length===4),'variation design mismatch');
 const rows=projectStudyCoverageReview(bank).map(d=>{
  const q=qById.get(d.id),h=byId.get(d.id);
  need(h&&h.content_hash===d.content_hash&&h.study_paths===4&&h.authority==='ISOLATED_STUDY_H_SUBCHECK_NO_PASS'&&JSON.stringify(h.checks)===JSON.stringify(checks),'H identity mismatch '+d.id);
  const expected=expectedStudySolution(q.prompt);need(q.explanation===expected&&q.wrongExplanation===expected,'E explanation mismatch '+q.id);
  const e={source_ref:path,checkout:p.checkout,content_hash:d.content_hash};
  const criteria={...d.criteria,
   E:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Desarrollo exacto reconstruido desde estímulo y contrastado con las tres causas individuales de C: '+expected,evidence:[e,...d.criteria.C.evidence]},
   G:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Pantalla exhaustiva de 45 candidatos contra 450 Juegos, 46 estímulos R5, 105 Estudio y 24 Simulacro sin señales. '+(q.variationClass==='CONSOLIDACION_PARAMETRICA'?'Variante controlada: cambia datos, exige resolver de nuevo el mismo procedimiento para consolidarlo.':'Diseño de familia diferenciada por objetivo y nivel, no se afirma originalidad externa absoluta.')+' Cinco estímulos distintos por familia, sin duplicados materiales locales; comparación fijada al alcance observado.',evidence:[e,{run:g.run,job:g.job,artifact:g.artifact,play_checkout:g.play_checkout,summary:g.summary}]},
   H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas por ID exacto en selector aislado de Estudio, en interfaz real Chromium móvil; teclado, foco, estado, retroalimentación individual, ausencia de errores/solicitudes externas y de clave prematura. No acredita producción, lector de pantalla ni dispositivo físico.',evidence:[e,{run:b.run,job:b.job,record:h,fixture_only:true}]}
  };
  const gate=decideNativeDossier({id:d.id,criteria});need(gate.decision==='SUBMIT_NATIVE_ADJUDICATION','incomplete native dossier '+d.id);
  const {candidateOnly,reviewStatus,...live}=q;
  return {...d,criteria,...gate,reviewed_content_hash:d.content_hash,content_hash:digest(live),live,oracle_status:'VERIFIED'};
 });
 return {authority:'NATIVE_STUDY_C09_REVIEW_COMPLETE_PENDING_ADMISSION',scope:p.scope,records:rows,new_pass:0,activation_authorized:false};
}
