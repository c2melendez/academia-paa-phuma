// Private Study projection. Reuses the checks of audit-operations-study-c09-browser.
// Serve only the checkout's UI modules. Substitute the input of nextStudy in memory.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {percentagesR207Candidates as pct} from '../data/percentagesR207Candidates.js';
import {pathToFileURL} from 'node:url';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';

// Keep the published inputs immutable. The historical G record binds each predecessor.
export function projectParteReview(source=pct.filter(q=>q.familyId==='r207-parte'),review=JSON.parse(
 readFileSync(new URL('../qa/certification/evidence/ADM-r207-parte-G-observed.json',import.meta.url))).rank_review){
 assert.equal(review.authority,'REVIEW_ONLY_NO_ADMISSION');
 assert.equal(review.new_pass,0);assert.equal(review.activation,false);
 const patches=new Map(review.records.map(r=>[r.id,r]));
 assert.equal(review.records.length,10);assert.equal(patches.size,10);
 assert.equal(source.length,10);assert.equal(new Set(source.map(q=>q.id)).size,10);
 return source.map(q=>{
  const r=patches.get(q.id);
  assert.ok(r&&q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.familyId==='r207-parte');
  assert.equal(digest(q),r.prior);
  const answer=String(checkPercentage(q).key);
  const correct=r.options.indexOf(answer);
  assert.ok(correct>=0);assert.equal(r.reasons.length,4);
  const optionExplanations=Object.fromEntries(r.reasons.map((reason,i)=>{
   assert.equal(typeof reason,'string');assert.equal(reason.trim()==='',i===correct);
   return [i,reason?reason+' '+q.explanation:q.explanation];
  }));
  const row={...q,options:[...r.options],correct,optionExplanations};
  checkPercentage(row);
  return row;
 });
}


// Private alternatives. The original ten prices repeated the tank problems.
export function projectDiscountReview(source=pct.filter(q=>q.familyId==='r207-descuento')){
 assert.equal(digest(source),'e043579e8479e2d0c2042d4aa0afc18f49ed8abe04836f36934ee86d65fdfa5b');
 // Price, rate and three plausible errors in display order (excluding key).
 const designs=[
  [450,20,'amount','double','extra'],[720,25,'up','full','half'],
  [650,12,'half','amount','full'],[840,15,'extra','up','double'],
  [560,25,'double','amount','full'],[950,10,'full','half','up'],
  [520,30,'extra','amount','double'],[750,16,'amount','half','up'],
  [680,15,'up','double','amount'],[570,20,'half','full','extra']
 ];
 return source.map((q,i)=>{
  const [base,rate,...errors]=designs[i],amount=base*rate/100,pay=base-amount;
  const alternatives={
   amount:[amount,'Diste el ahorro en vez del precio final.'],
   double:[base-2*amount,'Restaste dos veces el mismo ahorro.'],
   extra:[pay-base/20,'Aumentaste la rebaja en cinco puntos porcentuales.'],
   up:[base+amount,'Sumaste el ahorro al precio inicial en lugar de restarlo.'],
   full:[base,'Conservaste el precio sin aplicar la rebaja.'],
   half:[base-amount/2,'Restaste solo la mitad del ahorro.']
  };
  const explanation='Resta el descuento al precio original; paga '+(100-rate)+'% de '+base+'. Resultado: '+pay+'.';
  const choices=errors.map(name=>alternatives[name]);
  choices.splice(q.correct,0,[pay,'']);
  const item={...q,prompt:'Una mochila tiene precio de L '+base+' y un descuento de '+rate+'%. ¿Cuánto se paga en lempiras?',
   options:choices.map(([v])=>String(v)),explanation,wrongExplanation:explanation,
   optionExplanations:Object.fromEntries(choices.map(([,why],j)=>[j,why?why+' '+explanation:explanation]))};
  checkPercentage(item);
  return item;
 });
}

// Private alternatives for the three remaining basic percentage families whose
// key kept a constant numeric rank across all ten variants. Each successor
// preserves ID, prompt, key, explanation and correct index; it varies only the
// three distractors and their causal reasons. Candidate-only, REVIEW.
const round2=v=>Math.round(v*100)/100;
const rankDesigns={
 'r207-tasa':{
  pin:'85a8d365306e01af25ee75e276cfdfe49e0b750527bfe16270c7fe6fddf901a1',
  pattern:/^De (\d+) formularios, (\d+) se enviaron por internet\. ¿Qué porcentaje del total se envió por internet\?$/,
  designs:[['complement','wrongBase','count'],['minusFive','complement','double'],['minusTen','plusFive','wrongBase'],['minusTen','minusFive','complement'],['minusTen','minusFive','half'],['complement','wrongBase','count'],['minusTen','count','plusTen'],['minusTen','half','plusFive'],['minusTen','minusFive','onePercent'],['minusTen','minusFive','half']],
  errors:(m,key)=>{const total=Number(m[1]),part=Number(m[2]);return{
   complement:[100-key,'Calculaste el porcentaje no enviado por internet.'],
   wrongBase:[round2(100*part/(total-part)),'Usaste como base los formularios no enviados por internet en vez del total.'],
   count:[part,'Confundiste el conteo de formularios con el porcentaje.'],
   double:[2*key,'Duplicaste el porcentaje indicado.'],
   half:[key/2,'Dividiste el porcentaje entre dos.'],
   plusFive:[key+5,'Usaste una tasa cinco puntos porcentuales mayor.'],
   minusFive:[key-5,'Usaste una tasa cinco puntos porcentuales menor.'],
   plusTen:[key+10,'Usaste una tasa diez puntos porcentuales mayor.'],
   minusTen:[key-10,'Usaste una tasa diez puntos porcentuales menor.'],
   onePercent:[round2(part/100),'Desplazaste la coma decimal al dividir entre cien.']};}
 },
 'r207-complemento':{
  pin:'9c251abb0556f787131adba58e342320c173bfd0f399c36c136cbf5a02573f39',
  pattern:/^Un depósito contiene (\d+) litros\. Se utiliza el (\d+)% del contenido\. ¿Cuántos litros quedan\?$/,
  designs:[['ignore','plusRate','doubleKey'],['used','ignore','plusRate'],['onePercent','ignore','doubleKey'],['used','rate','ignore'],['used','doubleUsed','rate'],['ignore','minusRate','doubleKey'],['used','plusUsed','minusRate'],['doubleUsed','onePercent','doubleKey'],['used','doubleUsed','onePercent'],['used','doubleUsed','onePercent']],
  errors:(m,key)=>{const base=Number(m[1]),rate=Number(m[2]),used=base*rate/100;return{
   ignore:[base,'Ignoraste el consumo.'],
   used:[used,'Diste el volumen utilizado.'],
   minusRate:[base-rate,'Restaste la tasa como si fuera una cantidad de litros.'],
   plusRate:[base+rate,'Sumaste la tasa como si fuera una cantidad de litros.'],
   doubleUsed:[base-2*used,'Restaste dos veces el volumen utilizado.'],
   plusUsed:[base+used,'Sumaste el volumen utilizado en lugar de restarlo.'],
   onePercent:[base/100,'Calculaste solo el 1% del volumen, sin considerar el porcentaje consumido.'],
   rate:[rate,'Confundiste la tasa con una cantidad de litros.'],
   doubleKey:[2*key,'Duplicaste el volumen restante.']};}
 },
 'r207-aumento':{
  pin:'3960f95c82cab67043c4ac4ba8235f43781576f7591d8d3c4d172fd7d30dbdf4',
  pattern:/^Un servicio cuesta L (\d+)\. Su precio aumenta (\d+)%\. ¿Cuál es el precio nuevo en lempiras\?$/,
  designs:[['doubleInc','plusFive','compound'],['inc','doubleInc','compound'],['onePercent','doubleInc','plusFive'],['base','minusFive','doubleInc'],['inc','base','minusFive'],['doubleInc','plusFive','compound'],['halfInc','doubleInc','compound'],['inc','halfInc','compound'],['inc','decrease','halfInc'],['inc','decrease','minusFive']],
  errors:(m,key)=>{const base=Number(m[1]),rate=Number(m[2]),inc=base*rate/100;return{
   inc:[inc,'Diste solo el incremento.'],
   decrease:[base*(100-rate)/100,'Aplicaste una disminución.'],
   base:[base,'Omitiste el incremento.'],
   doubleInc:[base+2*inc,'Sumaste dos veces el incremento.'],
   plusFive:[base*(100+rate+5)/100,'Usaste una tasa cinco puntos porcentuales mayor.'],
   minusFive:[base*(100+rate-5)/100,'Usaste una tasa cinco puntos porcentuales menor.'],
   halfInc:[round2(base+inc/2),'Sumaste solo la mitad del incremento.'],
   onePercent:[base/100,'Calculaste solo el 1% del precio, sin aplicar la tasa.'],
   compound:[round2(key*(100+rate)/100),'Aplicaste el aumento sobre el precio ya aumentado en lugar del precio original.']};}
 }
};
export function projectBasicRankReview(familyId,source=pct.filter(q=>q.familyId===familyId)){
 const design=rankDesigns[familyId];assert.ok(design,'unsupported basic rank family '+familyId);
 assert.equal(digest(source),design.pin,'source drift '+familyId);
 assert.equal(source.length,10);assert.equal(new Set(source.map(q=>q.id)).size,10);
 return source.map((q,i)=>{
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.familyId===familyId);
  const m=design.pattern.exec(q.prompt);assert.ok(m,'unreviewed prompt '+q.id);
  const {key}=checkPercentage(q);assert.equal(q.options[q.correct],String(key));
  const errors=design.errors(m,key),codes=design.designs[i];assert.equal(codes.length,3);
  const choices=codes.map(code=>{
   const entry=errors[code];assert.ok(entry,code+' '+q.id);
   const [value,reason]=entry;
   assert.ok(Number.isFinite(value)&&value>=0&&Math.abs(value-key)>1e-9,code+' '+q.id);
   assert.ok(typeof reason==='string'&&reason.length>0);
   return [String(Number(value.toFixed(4))),reason];
  });
  assert.equal(new Set([...choices.map(c=>c[0]),String(key)]).size,4,'duplicate successor options '+q.id);
  const all=[...choices];all.splice(q.correct,0,[String(key),'']);
  const item={...q,options:all.map(([v])=>v),optionExplanations:Object.fromEntries(all.map(([,why],j)=>[j,why?why+' '+q.explanation:q.explanation]))};
  checkPercentage(item);
  return item;
 });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
const {BANK}=await import('../data/questionBank.js');
const {fractionsR208Candidates:frac}=await import('../data/fractionsR208Candidates.js');
const {checkFraction}=await import('../qa/certification/fractions-r208-oracle.mjs');
const focusedFlags=['parte','descuento','tasa','complemento','aumento'].filter(f=>process.argv.includes('--'+f));
assert.ok(focusedFlags.length<=1,focusedFlags.join(' '));
const discount=process.argv.includes('--descuento'),parte=process.argv.includes('--parte');
const rankFocus=['tasa','complemento','aumento'].find(f=>process.argv.includes('--'+f));
const focused=discount||parte||!!rankFocus;
const require=createRequire(import.meta.url);
const playwrightModule=process.env.ADM_PLAYWRIGHT_ROOT?process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright':'playwright';
const {chromium}=require(playwrightModule);
const playwrightVersion=require(playwrightModule+'/package.json').version;
assert.match(playwrightVersion,/^\d+\.\d+\.\d+/);
const items=discount?projectDiscountReview():parte?projectParteReview():rankFocus?projectBasicRankReview('r207-'+rankFocus):[...pct,...frac], byPrompt=new Map(items.map(q=>[q.prompt,q]));
assert.equal(byPrompt.size,focused?10:300);
for(const q of items){
 assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&!BANK.some(x=>x.id===q.id));
 (q.subtopic==='Porcentajes'?checkPercentage:checkFraction)(q);
}
const origin='http://localhost:4173', errors=[], sources={}, records=new Map();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const tasks=[];
for(const width of [390,1365])for(const subtopic of ['Porcentajes','Fracciones'])
 for(const level of ['basico','intermedio','avanzado'])for(let choice=0;choice<4;choice++)if(!focused||(subtopic==='Porcentajes'&&level==='basico'))tasks.push({width,subtopic,level,choice});
async function worker(){
 while(tasks.length){
 const {width,subtopic,level,choice}=tasks.shift();
 const page=await browser.newPage({viewport:{width,height:844}});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),path=url.pathname.slice(1)||'index.html';
  if(url.origin!==origin||! /^(index\.html|(?:src|data)\/[\w/-]+\.(?:js|css))$/.test(path)){errors.push(url.href);return route.abort()}
  let body=readFileSync(path,'utf8');sources[path]=digest(body);
  if(path==='data/questionBank.js'){
   const anchor='const matches=BANK.filter(';
   assert.equal(body.split(anchor).length,2);
   body=body.replace(anchor,()=> 'const matches='+JSON.stringify(items)+'.filter(');
  }
  await route.fulfill({body,contentType:path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
 });
 await page.goto(origin);
 const action=a=>page.locator('button[data-action="'+a+'"]');
 await action('study').first().click();
 for(const [id,value] of Object.entries({area:'matematicas',topic:'Aritmética',subtopic,level}))await page.selectOption('#s-'+id,value);
 await action('start-study').click();
 const seen=new Set();
 for(let n=0;n<(focused?10:50);n++){
  const before=await page.evaluate(i=>{
   const buttons=[...document.querySelectorAll('button[data-action=answer]')];
   buttons[i].focus();
   return {prompt:document.querySelector('.question-panel h2').innerText,options:buttons.map(b=>b.children[1].innerText),
    leak:!!document.querySelector('.question-panel .correct,.question-panel .feedback'),overflow:document.documentElement.scrollWidth>innerWidth+1};
  },choice);
  const q=byPrompt.get(before.prompt);
  assert.ok(q&&q.level===level&&q.subtopic===subtopic&&!seen.has(q.id),before.prompt);
  seen.add(q.id);assert.deepEqual(before.options,q.options);assert.ok(!before.leak&&!before.overflow,q.id);
  await page.keyboard.press('Enter');
  const after=await page.evaluate(()=>{
   const box=document.querySelector('#study-feedback');
   const result={text:box.innerText,focus:document.activeElement===box,locked:document.querySelectorAll('[data-action=answer]:disabled').length,
    correct:[...document.querySelectorAll('[data-action=answer].correct')].map(b=>+b.dataset.choice),
    overflow:document.documentElement.scrollWidth>innerWidth+1};
   document.querySelector('[data-action=next-study]:enabled').click();return result;
  });
  assert.ok(after.focus&&after.locked===4&&!after.overflow,q.id);assert.deepEqual(after.correct,[q.correct]);
  assert.ok(after.text.includes(choice===q.correct?'¡Correcto!':'Revisa tu respuesta'));
  const norm=s=>s.replace(/\s+/g,' ').trim();
  assert.equal(norm(after.text).split(norm(q.explanation)).length,2,q.id);
  if(choice!==q.correct){
   const reason=q.optionExplanations[choice].replace(q.explanation,'').trim();
   assert.ok(reason&&norm(after.text).includes(norm(reason)),q.id);
  }
  if(!records.has(q.id))records.set(q.id,{id:q.id,content_hash:digest(q),paths:[]});
  records.get(q.id).paths.push(width+'/'+choice);
 }
 await page.close();console.log(width,subtopic,level,choice,seen.size);
 }
}
try{
 await Promise.all([worker(),worker(),worker()]);
 assert.deepEqual(errors,[]);assert.equal(records.size,items.length);
 for(const row of records.values()){row.paths.sort();assert.equal(new Set(row.paths).size,8)}
 const report={run_id:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,authority:'ISOLATED_STUDY_H_SUBCHECK_NO_PASS',checkout:process.env.GITHUB_SHA??null,browser:browser.version(),playwright:playwrightVersion,node:process.version,sources,records:[...records.values()].sort((a,b)=>a.id.localeCompare(b.id)),new_pass:0,activation:false};
 writeFileSync(discount?'adm-descuento-study-h.json':parte?'adm-parte-study-h.json':rankFocus?'adm-'+rankFocus+'-study-h.json':'adm-arithmetic-study-h.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R213_ENV '+JSON.stringify({...report,records:undefined}));
 for(const row of report.records)console.log('ADM_R213_H_ID '+JSON.stringify(row));
 console.log(discount?'DESCUENTO STUDY H':parte?'PARTE STUDY H':rankFocus?rankFocus.toUpperCase()+' STUDY H':'R213 STUDY H',browser.version(),records.size,'IDs,',records.size*8,'paths, no activation');
}finally{await browser.close()}
}
