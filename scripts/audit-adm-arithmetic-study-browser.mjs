// Private Study projection. Reuses the checks of audit-operations-study-c09-browser.
// Serve only the checkout's UI modules. Substitute the input of nextStudy in memory.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {percentagesR207Candidates as pct} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates as frac} from '../data/fractionsR208Candidates.js';
import {pathToFileURL} from 'node:url';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';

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
const round4=v=>Math.round(v*1e4)/1e4;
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
 },
 'r207-total-inverso':{
  pin:'d4d3bba4cbab43154fe64cbafc9cb7e6804388bb8db2d8d93f2b9a8d0ad8a864',
  pattern:/^En una biblioteca, (\d+) libros representan el (\d+)% de la colección\. ¿Cuántos libros contiene la colección\?$/,
  designs:[['keyPlusPart','twicePartAdded','doubleKey'],['partAsTotal','keyPlusPart','doubleKey'],['rateAsCount','keyPlusPart','doubleKey'],['partAsTotal','halfKey','keyPlusPart'],['partAsTotal','halfKey','keyMinusRate'],['keyPlusPart','twicePartAdded','doubleKey'],['decreasePart','keyPlusPart','twicePartAdded'],['decreasePart','keyMinusRate','doubleKey'],['partAsTotal','rateAsCount','halfKey'],['decreasePart','incPart','keyMinusRate']],
  errors:(m,key)=>{const part=Number(m[1]),rate=Number(m[2]);return{
   keyPlusPart:[key+part,'Sumaste la parte conocida al total en lugar de dividir.'],
   twicePartAdded:[key+2*part,'Sumaste dos veces la parte conocida al total.'],
   doubleKey:[2*key,'Duplicaste el total recuperado.'],
   partAsTotal:[part,'Confundiste la parte con el total.'],
   rateAsCount:[rate,'Confundiste la tasa con una cantidad de libros.'],
   decreasePart:[part*(100-rate)/100,'Descontaste esa tasa de la parte conocida en lugar de dividir por la fracción que representa.'],
   incPart:[part*(100+rate)/100,'Aumentaste la parte conocida en la tasa indicada en vez de recuperar el total.'],
   halfKey:[key/2,'Dividiste entre dos el total recuperado.'],
   keyMinusRate:[key*(100-rate)/100,'Descontaste la tasa al total recuperado.']};}
 },
 'r207-precio-inicial':{
  pin:'fbdf4115371932db6bda913739de329a303df3d61ee3c7f289533a0f15283a11',
  pattern:/^Tras un descuento de (\d+)%, se pagan L (\d+) por una silla\. ¿Cuál era su precio antes del descuento\?$/,
  designs:[['keyPlusRate','keyPlusPaid','doubleKey'],['paidAsOriginal','keyPlusRate','doubleKey'],['rateAsCount','keyPlusRate','keyPlusPaid'],['paidAsOriginal','addPercentPaid','keyPlusRate'],['paidAsOriginal','doubleDiscount','addPercentPaid'],['keyPlusRate','keyPlusPaid','doubleKey'],['halfKey','keyPlusRate','doubleKey'],['doubleDiscount','discountAmount','keyPlusPaid'],['paidAsOriginal','doubleDiscount','keyMinusRate'],['paidMinusRate','doubleDiscount','addPercentPaid']],
  errors:(m,key)=>{const rate=Number(m[1]),paid=Number(m[2]);return{
   keyPlusRate:[key+rate,'Sumaste la tasa como cantidad de lempiras al precio original.'],
   keyPlusPaid:[key+paid,'Sumaste el precio pagado al precio original.'],
   doubleKey:[2*key,'Duplicaste el precio original.'],
   paidAsOriginal:[paid,'Tomaste el precio final como original.'],
   rateAsCount:[rate,'Confundiste la tasa con una cantidad de lempiras.'],
   halfKey:[key/2,'Dividiste entre dos el precio original.'],
   addPercentPaid:[paid*(100+rate)/100,'Aumentaste el precio pagado en el mismo porcentaje, sin recuperar la base original.'],
   keyMinusRate:[key-rate,'Restaste la tasa como cantidad de lempiras al precio original.'],
   doubleDiscount:[paid*(100-rate)/100,'Volviste a descontar.'],
   discountAmount:[key-paid,'Diste el monto del descuento en lugar del precio original.'],
   paidMinusRate:[paid-rate,'Restaste la tasa como cantidad de lempiras al precio pagado.']};}
 },
 'r207-variacion-relativa':{
  pin:'233a1ef3a2f0cce5efcbc0f8951deffaae2d8f31462c0a1722a333aec18a06cb',
  pattern:/^Una cooperativa produjo (\d+) cajas el mes anterior y (\d+) este mes\. ¿Cuál es el aumento porcentual respecto al mes anterior\?$/,
  designs:[['increaseAbs','finalPercent','newValue'],['finalBase','increaseAbs','finalPercent'],['halfKey','increaseAbs','newValue'],['finalBase','halfKey','increaseAbs'],['finalBase','keyMinus5','halfKey'],['increaseAbs','finalPercent','newValue'],['finalBase','increaseAbs','doubleKey'],['finalBase','newOver100','finalPercent'],['finalBase','halfKey','newOver100'],['finalBase','keyMinus5','halfKey']],
  errors:(m,key)=>{const old=Number(m[1]),current=Number(m[2]),rate=key;return{
   increaseAbs:[current-old,'Diste el aumento absoluto.'],
   finalPercent:[100+rate,'Diste el porcentaje del valor final respecto al inicial.'],
   newValue:[current,'Diste la producción del mes actual como porcentaje.'],
   doubleKey:[2*key,'Duplicaste el porcentaje de aumento.'],
   finalBase:[round4(100*(current-old)/current),'Usaste la producción final como base del aumento.'],
   halfKey:[key/2,'Dividiste el porcentaje de aumento entre dos.'],
   newOver100:[round4(current/100),'Dividiste la producción actual entre cien.'],
   keyMinus5:[key-5,'Usaste una tasa cinco puntos porcentuales menor.']};}
 },
 'r207-rebajas-sucesivas':{
  pin:'7702b1c5be7424f70ec9ab7472bbec231ba4406079669bbccc7acb7c0fd07b3d',
  pattern:/^Una bicicleta cuesta L (\d+)\. Recibe primero un descuento de (\d+)% y luego otro de (\d+)% sobre el precio rebajado\. ¿Cuál es el precio final en lempiras\?$/,
  designs:[['onlyFirst','onlySecond','ignoreBoth'],['sumOnBase','onlyFirst','onlySecond'],['sumOnBase','onlySecond','addBoth'],['sumOnBase','doubleSecond','ignoreBoth'],['sumOnBase','doubleSecond','doubleFirst'],['onlyFirst','ignoreBoth','addBoth'],['doubleSecond','onlyFirst','onlySecond'],['sumOnBase','doubleSecond','onlySecond'],['sumOnBase','doubleSecond','halfKey'],['sumOnBase','doubleSecond','doubleFirst']],
  errors:(m,key)=>{const base=Number(m[1]),first=Number(m[2]),second=Number(m[3]);return{
   onlyFirst:[base*(100-first)/100,'Omitiste el segundo descuento.'],
   onlySecond:[base*(100-second)/100,'Omitiste el primer descuento.'],
   ignoreBoth:[base,'Omitiste ambos descuentos.'],
   addBoth:[base*(100+first+second)/100,'Sumaste los descuentos al precio inicial.'],
   sumOnBase:[base*(100-first-second)/100,'Sumaste los descuentos como si tuvieran la misma base.'],
   doubleSecond:[base*(100-first)*(100-2*second)/10000,'Aplicaste dos veces el segundo descuento.'],
   doubleFirst:[base*(100-2*first)*(100-second)/10000,'Aplicaste dos veces el primer descuento.'],
   halfKey:[key/2,'Dividiste entre dos el precio final.']};}
 },
 'r207-recuperacion':{
  pin:'75214fe6b1bb45e634c77c7505e29286d794fb9c6a8472f8fc84aae1cbe8acaf',
  pattern:/^Una reserva de (\d+) unidades disminuye (\d+)% y queda en (\d+)\. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial\?$/,
  designs:[['initialAsPercent','delta','doubleKey'],['lossRate','delta','keyPlusLoss'],['lossRate','delta','initialAsPercent'],['lossRate','retainedPercent','delta'],['lossRate','retainedPercent','halfKey'],['initialAsPercent','delta','doubleKey'],['lossRate','delta','keyPlusLoss'],['lossRate','retainedPercent','delta'],['lossRate','retainedPercent','keyMinusLoss'],['lossRate','retainedPercent','keyMinusLoss']],
  errors:(m,key)=>{const base=Number(m[1]),loss=Number(m[2]),after=Number(m[3]);return{
   initialAsPercent:[key+100,'Diste el valor inicial como porcentaje del reducido, no el aumento.'],
   delta:[base-after,'Diste la cantidad de unidades perdidas como si fuera el porcentaje de recuperación.'],
   doubleKey:[2*key,'Duplicaste el porcentaje de recuperación.'],
   keyPlusLoss:[key+loss,'Sumaste la tasa de pérdida al porcentaje de recuperación.'],
   lossRate:[loss,'Usaste la tasa de pérdida respecto a la base inicial.'],
   retainedPercent:[100-loss,'Calculaste el porcentaje que quedó respecto al valor inicial, no el aumento requerido.'],
   halfKey:[key/2,'Dividiste entre dos el porcentaje de recuperación.'],
   keyMinusLoss:[key-loss,'Restaste la tasa de pérdida al porcentaje de recuperación.']};}
 },
 'r207-cambio-de-base':{
  pin:'f2f711768c8ba60efb77ffba4855250a11c197b589b3bfbbed17bb5a2ccb57f1',
  pattern:/^Un taller tenía (\d+) piezas\. El inventario aumentó (\d+)% y luego se vendió el (\d+)% del inventario actualizado\. ¿Cuántas piezas quedaron\?$/,
  designs:[['mixedBase','noSale','baseOriginal'],['increaseOnly','mixedBase','noSale'],['halfKey','mixedBase','keyPlusRate'],['increaseOnly','halfKey','noSale'],['increaseOnly','halfKey','keyMinusRate'],['mixedBase','noSale','baseOriginal'],['noIncrease','mixedBase','baseOriginal'],['noIncrease','keyMinusRate','mixedBase'],['noIncrease','increaseOnly','halfKey'],['noIncrease','increaseOnly','halfKey']],
  errors:(m,key)=>{const base=Number(m[1]),rate=Number(m[2]),sale=Number(m[3]),after=base*(100+rate)/100;return{
   mixedBase:[base*(100+rate-sale)/100,'Restaste porcentajes con bases diferentes.'],
   noSale:[after,'Ignoraste la venta.'],
   baseOriginal:[base,'Conservaste el inventario inicial sin aplicar cambios.'],
   keyPlusRate:[key+rate,'Sumaste la tasa como cantidad de piezas al resultado.'],
   keyMinusRate:[key-rate,'Restaste la tasa como cantidad de piezas al resultado.'],
   increaseOnly:[base*rate/100,'Diste solo el aumento del inventario.'],
   halfKey:[key/2,'Dividiste entre dos las piezas que quedaron.'],
   noIncrease:[base*(100-sale)/100,'Ignoraste el aumento inicial.']};}
 },
 'r207-promedio-ponderado':{
  pin:'f975d6b7e685136537761deea6d59ff75dfc9bc495b1b030565098c04cb40753',
  pattern:/^En dos sedes de una campaña, (\d+) personas tienen una participación del (\d+)% y (\d+) personas tienen una participación del (\d+)%\. ¿Qué porcentaje del conjunto participa\?$/,
  designs:[['firstSizeAsPercent','secondSizeAsPercent','sumRates'],['halfKey','firstSizeAsPercent','sumRates'],['keyMinus5','firstSizeAsPercent','secondOnly'],['simpleAverage','halfKey','firstSizeAsPercent'],['simpleAverage','diffRates','reversedWeights'],['firstSizeAsPercent','secondSizeAsPercent','sumRates'],['firstOnly','firstSizeAsPercent','sumRates'],['diffRates','halfKey','secondSizeAsPercent'],['simpleAverage','reversedWeights','halfKey'],['halfKey','keyMinus5','reversedWeights']],
  errors:(m,key)=>{const a=Number(m[1]),x=Number(m[2]),c=Number(m[3]),y=Number(m[4]);return{
   firstSizeAsPercent:[a,'Confundiste la cantidad de la primera sede con un porcentaje.'],
   secondSizeAsPercent:[c,'Confundiste la cantidad de la segunda sede con un porcentaje.'],
   sumRates:[x+y,'Sumaste ambas tasas en lugar de ponderarlas.'],
   halfKey:[key/2,'Dividiste entre dos el porcentaje conjunto.'],
   secondOnly:[y,'Usaste solo la tasa de la segunda sede.'],
   keyMinus5:[key-5,'Restaste cinco puntos porcentuales al porcentaje conjunto.'],
   firstOnly:[x,'Usaste solo la tasa de la primera sede.'],
   simpleAverage:[(x+y)/2,'Promediaste las tasas sin ponderar los tamaños.'],
   diffRates:[y-x,'Restaste la tasa de la primera sede a la de la segunda.'],
   reversedWeights:[(3*x+y)/4,'Invertiste los tamaños de las sedes al ponderar.']};}
 },
 'r207-reparto-condicionado':{
  pin:'b766a00aecbbebc9475fa498f12adf082d2388a5d0d981e1cdcc870616396f99',
  pattern:/^Una beca dispone de L (\d+)\. Se destina (\d+)% a materiales y después (\d+)% del saldo a transporte\. ¿Cuántos lempiras quedan sin asignar\?$/,
  designs:[['noTransport','noMaterials','ignoreAll'],['sumOnBase','noTransport','addBase'],['halfKey','noTransport','noMaterials'],['sumOnBase','halfKey','noMaterials'],['sumOnBase','doubleTransport','doubleMaterials'],['noTransport','ignoreAll','addBase'],['sumOnBase','noTransport','ignoreAll'],['sumOnBase','doubleTransport','ignoreAll'],['sumOnBase','doubleTransport','doubleMaterials'],['sumOnBase','doubleTransport','halfKey']],
  errors:(m,key)=>{const total=Number(m[1]),a=Number(m[2]),c=Number(m[3]);return{
   noTransport:[total*(100-a)/100,'No descontaste transporte.'],
   noMaterials:[total*(100-c)/100,'No descontaste materiales.'],
   ignoreAll:[total,'No descontaste ninguna partida.'],
   addBase:[total*(100+a+c)/100,'Sumaste los porcentajes al fondo en lugar de restarlos.'],
   sumOnBase:[total*(100-a-c)/100,'Descontaste ambos porcentajes sobre el fondo inicial.'],
   halfKey:[key/2,'Dividiste entre dos el fondo sin asignar.'],
   doubleTransport:[total*(100-a)*(100-2*c)/10000,'Aplicaste dos veces el porcentaje de transporte.'],
   doubleMaterials:[total*(100-2*a)*(100-c)/10000,'Aplicaste dos veces el porcentaje de materiales.']};}
 },
 'r207-puntos-porcentuales':{
  pin:'d1acde77a4e133588916d849d2cbae490e57cc27ed8c37c388f0e23b4e9e72f5',
  pattern:/^La participación de un curso pasó de (\d+)% a (\d+)%\. ¿En cuántos puntos porcentuales aumentó\?$/,
  designs:[['finalRate','initialRate','relativeIncrease'],['pMinus5','finalRate','initialRate'],['halfKey','finalRate','relativeIncrease'],['pMinus5','halfKey','finalRate'],['pMinus5','halfKey','pOver100'],['finalRate','initialRate','relativeIncrease'],['pMinus5','initialRate','sumRates'],['pMinus5','pOver100','finalRate'],['pMinus5','halfKey','pOver100'],['pMinus5','halfKey','pOver100']],
  errors:(m,key)=>{const old=Number(m[1]),newRate=Number(m[2]),p=key;return{
   finalRate:[newRate,'Diste la tasa final.'],
   initialRate:[old,'Diste la tasa inicial.'],
   relativeIncrease:[round4(100*(newRate-old)/old),'Calculaste el aumento relativo respecto a la tasa inicial, no la diferencia en puntos porcentuales.'],
   sumRates:[old+newRate,'Sumaste las tasas inicial y final en vez de restarlas.'],
   pMinus5:[p-5,'Usaste cinco puntos porcentuales menos.'],
   halfKey:[p/2,'Dividiste los puntos porcentuales entre dos.'],
   pOver100:[p/100,'Convertiste los puntos porcentuales a proporción.']};}
 },
 'r207-composicion':{
  pin:'27cb905cc60843d2c8a94b039ad80b123a6ab13564654250b1c2a44f4b6d4a80',
  pattern:/^Un grupo tiene (\d+) integrantes\. El (\d+)% practica teatro y el (\d+)% practica música; nadie participa en ambos\. ¿Cuántos no practican ninguna de esas actividades\?$/,
  designs:[['noMusic','noTheater','noneApplied'],['doubleMusic','noMusic','noTheater'],['doubleTheater','noMusic','noTheater'],['doubleMusic','doubleTheater','noMusic'],['doubleMusic','doubleTheater','halfKey'],['noMusic','noTheater','noneApplied'],['doubleMusic','noMusic','noTheater'],['doubleMusic','halfKey','noneApplied'],['doubleMusic','doubleTheater','halfKey'],['doubleMusic','doubleTheater','halfKey']],
  errors:(m,key)=>{const T=Number(m[1]),a=Number(m[2]),c=Number(m[3]);return{
   noMusic:[T*(100-a)/100,'Ignoraste a quienes practican música.'],
   noTheater:[T*(100-c)/100,'Ignoraste a quienes practican teatro.'],
   noneApplied:[T,'No aplicaste ningún porcentaje.'],
   bothParticipants:[T*(a+c)/100,'Contaste quienes sí practican alguna actividad.'],
   doubleMusic:[T*(100-a-2*c)/100,'Descontaste dos veces a quienes practican música.'],
   doubleTheater:[T*(100-2*a-c)/100,'Descontaste dos veces a quienes practican teatro.'],
   halfKey:[key/2,'Dividiste entre dos el resultado.']};}
 }
};
export function projectBasicRankReview(familyId,source=pct.filter(q=>q.familyId===familyId)){
   const design=rankDesigns[familyId];assert.ok(design,'unsupported rank family '+familyId);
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

const fgcd=(a,b)=>b?fgcd(b,a%b):Math.abs(a);
const fr=(n,d=1)=>{assert.ok(Number.isInteger(n)&&Number.isInteger(d)&&d>0&&n>=0,'bad fraction '+n+'/'+d);const g=fgcd(n,d);return d/g===1?String(n/g):n/g+'/'+d/g;};
const fraw=(n,d)=>n+'/'+d;
// Private Study projection for R208 numeric families with a fixed key-rank cue.
// The anchored candidate file and the FV1 lineage stay untouched.
const fractionRankDesigns={
 'r208-parte-entero':{
  pin:'9ebf2c31d4aa4930123a6e9093c62697d172671fc8c8f76bf174b5e7eea6c50d',
  pattern:/^Una caja contiene (\d+) fichas y (\d+) son azules\. ¿Qué fracción del total es azul\?$/,
  designs:[['noAzules','nOverNoAzules','totalOverN'],['oneOverT','noAzules','totalOverN'],['nOver3T','nOverNoAzules','partDouble'],['oneOverT','nOver2T','noAzules'],['oneOverT','nOver2T','nOver3T'],['noAzules','nOverNoAzules','totalOverN'],['nOver2T','noAzules','totalOverN'],['nOver3T','oneOverT','partDouble'],['oneOverT','nOver2T','nOver3T'],['oneOverT','nOver2T','nOver3T']],
  errors:m=>{const T=Number(m[1]),n=Number(m[2]),A=T-n;assert.equal(m[0].includes('caja'),true);return{
   noAzules:[fr(A,T),'Contaste las no azules.'],
   nOverNoAzules:[fr(n,A),'Comparaste con las no azules.'],
   totalOverN:[fr(T,n),'Invertiste parte y total.'],
   partDouble:[fr(2*n,T),'Duplicaste las fichas azules.'],
   oneOverT:[fr(1,T),'Contaste una sola ficha azul como parte.'],
   nOver2T:[fr(n,2*T),'Multiplicaste el total por dos.'],
   nOver3T:[fr(n,3*T),'Multiplicaste el total por tres.']};}
 },
 'r208-equivalencia':{
  pin:'598c2a8c624a37732053382ccd53673a9f4141b104122e813266e6dcb6c2c287',
  pattern:/^Completa (\d+)\/(\d+) = \?\/(\d+)\. ¿Qué numerador falta\?$/,
  designs:[['four','five','denomCommon'],['noScale','four','addDenGap'],['double','five','denomCommon'],['noScale','double','addDenGap'],['noScale','double','keyMinus2'],['four','five','denomCommon'],['noScale','four','addDenGap'],['noScale','keyMinus2','four'],['noScale','double','keyMinus2'],['noScale','double','keyMinus2']],
  errors:m=>{const n=Number(m[1]),target=Number(m[3]);assert.equal(target,3*(n+11));return{
   noScale:[String(n),'No escalaste el numerador.'],
   double:[String(2*n),'Duplicaste en vez de triplicar.'],
   four:[String(4*n),'Cuadruplicaste en vez de triplicar.'],
   five:[String(5*n),'Multiplicaste por cinco en vez de tres.'],
   addDenGap:[String(3*n+22),'Sumaste el aumento del denominador al numerador.'],
   denomCommon:[String(target),'Diste el denominador común en lugar del numerador.'],
   keyMinus2:[String(3*n-2),'Restaste dos al numerador.']};}
 },
 'r208-simplificacion':{
  pin:'caa61b79d8444e7285ce9c50016ab4ef08bc61f2d7283b1cac15d042bb0c8b19',
  pattern:/^Reduce (\d+)\/(\d+) a su mínima expresión\.$/,
  designs:[['inverse','divDen','doubleNum'],['divNum','inverse','divDen'],['half','doubleNum','plusSix'],['divNum','complement','inverse'],['divNum','complement','minusOne'],['inverse','divDen','doubleNum'],['minusOne','inverse','divDen'],['half','minusOne','doubleNum'],['divNum','half','complement'],['divNum','minusOne','complement']],
  errors:m=>{const A=Number(m[1]),B=Number(m[2]);const m1=A/6,d1=B/6;assert.ok(Number.isInteger(m1)&&Number.isInteger(d1)&&m1>1);assert.equal(d1-m1,2,'complement cause');return{
   divNum:[fraw(m1,B),'Solo dividiste el numerador.'],
   divDen:[fraw(A,d1),'Solo dividiste el denominador.'],
   inverse:[fr(d1,m1),'Invertiste la fracción.'],
   half:[fraw(m1,2*d1),'Multiplicaste el denominador por dos.'],
   minusOne:[fr(m1-1,d1),'Restaste uno al numerador.'],
   complement:[fr(2,d1),'Calculaste el complemento de la fracción respecto a uno.'],
   doubleNum:[fr(2*m1,d1),'Duplicaste el numerador.'],
   plusSix:[fr(m1+6,d1),'Sumaste seis al numerador.']};}
 },
 'r208-suma-homogenea':{
  pin:'7253a8c9263b351c47a082707ace31c11468176628664b9a24a378a51cb7e378',
  pattern:/^Calcula 2\/(\d+) \+ 3\/(\d+)\.$/,
  designs:[['multNum','doubleNum','inverse'],['sumDen','multNum','inverse'],['productDen','doubleNum','inverse'],['sumDen','onlySecond','multNum'],['sumDen','restNum','onlyFirst'],['multNum','doubleNum','inverse'],['onlyFirst','multNum','denMinus1'],['onlyFirst','onlySecond','doubleNum'],['productDen','restNum','onlySecond'],['sumDen','onlyFirst','onlySecond']],
  errors:m=>{const D=Number(m[1]);assert.equal(m[2],String(D));return{
   sumDen:[fr(5,2*D),'Sumaste los denominadores.'],
   restNum:[fr(1,D),'Restaste los numeradores.'],
   onlyFirst:[fr(2,D),'Tomaste solo el primer sumando.'],
   onlySecond:[fr(3,D),'Tomaste solo el segundo sumando.'],
   productDen:[fr(5,D*D),'Multiplicaste también los denominadores.'],
   multNum:[fr(6,D),'Multiplicaste los numeradores.'],
   doubleNum:[fr(10,D),'Duplicaste el numerador.'],
   inverse:[fr(D,5),'Invertiste la fracción.'],
   denMinus1:[fr(5,D-1),'Restaste uno al denominador.']};}
 },
 'r208-suma-heterogenea':{
  pin:'319a50198262f61146d046b1ead38e3abba55bfb703e2f33d84ec2dea9458a6e',
  pattern:/^Calcula 1\/(\d+) \+ 2\/(\d+)\.$/,
  designs:[['sumNumFirstDen','inverse','doubleKey'],['sumDen','sumNumFirstDen','inverse'],['noAdjust','sumNumFirstDen','doubleKey'],['sumDen','noAdjust','sumNumFirstDen'],['sumDen','noAdjust','sumNumSecondDen'],['sumNumFirstDen','inverse','doubleKey'],['sumNumSecondDen','sumNumFirstDen','inverse'],['onlyFirst','onlySecond','doubleKey'],['sumNumSecondDen','onlyFirst','onlySecond'],['sumDen','noAdjust','onlyFirst']],
  errors:m=>{const n=Number(m[1]),n2=Number(m[2]);assert.equal(n2,n+1);const num=3*n+1,den=n*(n+1);return{
   sumNumFirstDen:[fr(3,n),'Sumaste los numeradores y conservaste solo el primer denominador.'],
   inverse:[fr(den,num),'Invertiste el resultado.'],
   doubleKey:[fr(2*num,den),'Duplicaste el resultado.'],
   sumDen:[fr(3,2*n+1),'Sumaste los denominadores.'],
   noAdjust:[fr(3,den),'No ajustaste los numeradores.'],
   sumNumSecondDen:[fr(3,n2),'Sumaste los numeradores y conservaste solo el segundo denominador.'],
   onlyFirst:[fr(1,n),'Tomaste solo el primer sumando.'],
   onlySecond:[fr(2,n2),'Tomaste solo el segundo sumando.']};}
 },
 'r208-resta-heterogenea':{
  pin:'bb8b6b51aca72108a2bc92beb340fc4e6b8f036d68d3d64b9ce49113fcd0075d',
  pattern:/^Calcula 3\/(\d+) − 1\/(\d+)\.$/,
  designs:[['sumInstead','onlyFirst','inverse'],['diffNoCommon','sumInstead','onlyFirst'],['noAdjust','sumInstead','inverse'],['diffNoCommon','noAdjust','sumInstead'],['diffNoCommon','diffNumSecondDen','noAdjust'],['sumInstead','onlyFirst','inverse'],['diffNumSecondDen','onlyFirst','doubleKey'],['onlySecond','noAdjust','onlyFirst'],['diffNumSecondDen','onlySecond','noAdjust'],['diffNoCommon','diffNumSecondDen','onlySecond']],
  errors:m=>{const n=Number(m[1]),n2=Number(m[2]);assert.equal(n2,n+1);const num=2*n+3,den=n*(n+1);return{
   sumInstead:[fr(4*n+3,den),'Sumaste en vez de restar.'],
   onlyFirst:[fr(3,n),'Tomaste solo el primer término.'],
   inverse:[fr(den,num),'Invertiste el resultado.'],
   doubleKey:[fr(2*num,den),'Duplicaste el resultado.'],
   diffNoCommon:[fr(2,n),'Restaste sin igualar denominadores.'],
   noAdjust:[fr(2,den),'No ajustaste numeradores.'],
   diffNumSecondDen:[fr(2,n2),'Restaste los numeradores y conservaste solo el segundo denominador.'],
   onlySecond:[fr(1,n2),'Tomaste solo el segundo término.']};}
 },
 'r208-producto':{
  pin:'1fb65e5649b1f03b96087f05ddf13a10d4719443f7c3007ce0f21b0bccad9c12',
  pattern:/^Calcula (\d+)\/(\d+) × 2\/7\.$/,
  designs:[['sumTerms','sumDen','inverse'],['keyOver2','sumTerms','sumDen'],['keyOver7','sumTerms','factorOnly'],['keyOver2','keyOver7','sumTerms'],['keyOver2','keyOver7','oneOverDen'],['sumTerms','sumDen','inverse'],['oneOverDen','sumDen','doubleKey'],['oneOverDen','keyOver2','sumDen'],['keyOver2','keyOver7','oneOverDen'],['keyOver2','keyOver7','oneOverDen']],
  errors:m=>{const n=Number(m[1]),b=Number(m[2]);assert.equal(b,n+11);return{
   sumTerms:[fr(n+2,n+18),'Sumaste numeradores y denominadores.'],
   sumDen:[fr(2*n,n+18),'Sumaste los denominadores.'],
   inverse:[fr(7*(n+11),2*n),'Invertiste el resultado.'],
   factorOnly:[fr(2,7),'Diste solo el factor 2/7 sin la fracción.'],
   invertFactor:[fr(7*n,2*(n+11)),'Multiplicaste por 7/2 en vez de 2/7.'],
   doubleKey:[fr(4*n,7*(n+11)),'Duplicaste el resultado.'],
   keyOver2:[fr(n,7*(n+11)),'Multiplicaste por 1/7 en lugar de 2/7.'],
   keyOver7:[fr(2*n,49*(n+11)),'Dividiste entre siete otra vez.'],
   oneOverDen:[fr(1,7*(n+11)),'Escribiste 1 en el numerador sobre el denominador común.']};}
 },
 'r208-cociente':{
  pin:'c1122d2ef8a0c14459a0ff66d26b235902d84bdde120c34908170fa25340ecf1',
  pattern:/^Calcula (\d+)\/(\d+) ÷ 3\/5\.$/,
  designs:[['multBy3','inverseBoth','onlyDivisorInverse'],['noInvert','multBy3','inverseBoth'],['timesFiveFifths','doubleKey','onlyDivisorInverse'],['noInvert','timesFiveFifths','multBy3'],['noInvert','timesFiveFifths','keyOver3'],['multBy3','inverseBoth','onlyDivisorInverse'],['keyOver5','multBy3','inverseBoth'],['keyOver5','sumDen','inverseBoth'],['noInvert','sumDen','keyOver5'],['timesFiveFifths','keyOver3','sumDen']],
  errors:m=>{const n=Number(m[1]),b=Number(m[2]);assert.equal(b,n+11);return{
   noInvert:[fr(3*n,5*(n+11)),'Multiplicaste sin invertir el divisor.'],
   timesFiveFifths:[fr(5*n,5*(n+11)),'Multiplicaste por 5/5 en lugar de usar el recíproco 5/3.'],
   multBy3:[fr(3*n,n+11),'Multiplicaste por 3 y omitiste el denominador del factor.'],
   keyOver5:[fr(5*n,15*(n+11)),'Dividiste entre cinco otra vez.'],
   keyOver3:[fr(5*n,9*(n+11)),'Dividiste entre tres el resultado.'],
   sumDen:[fr(5*n,8*(n+11)),'Sumaste 5 a 3 en el denominador.'],
   inverseBoth:[fr(3*(n+11),5*n),'Invertiste el cociente.'],
   doubleKey:[fr(10*n,3*(n+11)),'Duplicaste el resultado.'],
   onlyDivisorInverse:[fr(5,3),'Diste solo el recíproco del divisor.']};}
 },
 'r208-fraccion-de-cantidad':{
  pin:'2fc167a24d3ee1f8af0007669a61d51a992e969d268d27e6e1336ad0092c6a9f',
  pattern:/^Una bodega contiene (\d+) sacos\. Se despachan 3\/4 del total\. ¿Cuántos sacos se despachan\?$/,
  designs:[['total','times3','totalPlusKey'],['rest','total','times3'],['divideByThree','total','totalPlusKey'],['rest','divideByThree','total'],['rest','divByTwelve','divideByThree'],['total','times3','totalPlusKey'],['divByTwelve','total','addNumT'],['divByTwelve','divideByThree','times3'],['rest','divByTwelve','divideByThree'],['rest','divByTwelve','divideByThree']],
  errors:m=>{const total=Number(m[1]);assert.equal(total%12,0);const n=total/12;return{
   rest:[String(3*n),'Calculaste los restantes.'],
   total:[String(12*n),'Omitiste aplicar la fracción.'],
   times3:[String(36*n),'Omitiste dividir entre cuatro.'],
   totalPlusKey:[String(21*n),'Sumaste lo despachado al total.'],
   addNumT:[String(15*n),'Sumaste el numerador al total.'],
   divByTwelve:[String(n),'Dividiste el total entre doce en lugar de entre cuatro.'],
   divideByThree:[String(4*n),'Dividiste el total entre tres en lugar de multiplicar por tres cuartos.']};}
 },
 'r208-operacion-compuesta':{
  pin:'bee9dc45a5b24c07c7578319fe01f3c0d1e6f775da925862b4a886e48ddfb692',
  pattern:/^Calcula \(1\/(\d+) \+ 1\/(\d+)\) × 2\/3\.$/,
  designs:[['sumOnly','invertFactor','onlyFactor'],['sumDen','sumOnly','invertFactor'],['sumDiv3','sumOnly','doubleKey'],['sumDen','sumDiv3','sumOnly'],['sumDen','sumDiv3','difference'],['sumOnly','invertFactor','onlyFactor'],['difference','sumOnly','invertFactor'],['difference','sumDiv3','sumOnly'],['sumDen','sumDiv3','difference'],['sumDen','sumDiv3','difference']],
  errors:m=>{const n=Number(m[1]),n2=Number(m[2]);assert.equal(n2,n+1);const num=2*n+1,den=n*(n+1);return{
   sumOnly:[fr(num,den),'Omitiste multiplicar por 2/3.'],
   invertFactor:[fr(3*num,2*den),'Invertiste el factor 2/3.'],
   doubleKey:[fr(4*num,3*den),'Duplicaste el resultado.'],
   onlyFactor:[fr(2,3),'Diste solo el factor 2/3.'],
   sumDen:[fr(4,3*(2*n+1)),'Sumaste los denominadores.'],
   sumDiv3:[fr(num,3*den),'Multiplicaste por 1/3 en lugar de 2/3.'],
   difference:[fr(2,3*den),'Restaste en vez de sumar.']};}
 },
 'r208-division-suma':{
  pin:'8240ce173a6e57320aa0f330dbee467182840dd4549027692c1c6b5327d9fb36',
  pattern:/^Calcula \(3\/(\d+) − 1\/(\d+)\) ÷ 2\/5\.$/,
  designs:[['sumInstead','multiplyByFactor','addFactor'],['omitDivision','sumInstead','addFactor'],['halfKey','sumInstead','inverseResult'],['sumInstead','addFactor','inverseResult'],['omitDivision','multiplyByFactor','halfKey'],['sumInstead','multiplyByFactor','addFactor'],['multiplyByFactor','sumInstead','addFactor'],['sumInstead','addFactor','inverseResult'],['divideBy5','omitDivision','multiplyByFactor'],['halfKey','divideBy5','multiplyByFactor']],
  errors:m=>{const n=Number(m[1]),n2=Number(m[2]);assert.equal(n2,n);return{
   multiplyByFactor:[fr(4,5*n),'Multiplicaste por 2/5.'],
   omitDivision:[fr(2,n),'Omitiste la división final.'],
   sumInstead:[fr(10,n),'Sumaste en vez de restar.'],
   multiplyBy5:[fr(10,n),'Multiplicaste por 5 sin dividir entre dos.'],
   addFactor:[fr(2*n+10,5*n),'Sumaste 2/5 en lugar de dividir.'],
   halfKey:[fr(5,2*n),'Dividiste entre dos el resultado.'],
   divideBy5:[fr(1,n),'Dividiste entre cinco el resultado.'],
   inverseResult:[fr(n,5),'Invertiste el resultado.']};}
 },
 'r208-fraccion-restante':{
  pin:'ce1d5fb8cd8fcc30f038fd81b5d317152198fae570b92df57e5c8f452738f4b1',
  pattern:/^Hay (\d+) litros de agua\. Se consume 1\/3 del total y después 1\/4 de lo que queda\. ¿Cuántos litros quedan al final\?$/,
  designs:[['omitSecond','firstAsFinal','noConsumption'],['subtractBoth','omitSecond','firstAsFinal'],['keyHalf','omitSecond','sumQuarter'],['subtractBoth','keyHalf','omitSecond'],['subtractBoth','keyHalf','secondOnly'],['omitSecond','firstAsFinal','noConsumption'],['keyHalf','firstAsFinal','noConsumption'],['secondOnly','keyHalf','firstAsFinal'],['subtractBoth','secondOnly','keyHalf'],['subtractBoth','secondOnly','keyHalf']],
  errors:m=>{const total=Number(m[1]);assert.equal(total%12,0);const n=total/12;return{
   subtractBoth:[String(5*n),'Restaste ambas fracciones del total inicial.'],
   omitSecond:[String(8*n),'Omitiste el segundo consumo.'],
   secondOnly:[String(2*n),'Diste solo el segundo consumo.'],
   keyHalf:[String(3*n),'Dividiste entre dos el resultado.'],
   firstAsFinal:[String(9*n),'Restaste solo un cuarto al total.'],
   noConsumption:[String(12*n),'No aplicaste ningún consumo.'],
   sumQuarter:[String(11*n),'Sumaste un cuarto del total al saldo en vez de restar un cuarto del saldo.']};}
 },
 'r208-recuperacion-total':{
  pin:'c0bd918740360312bdc185cb759484a37f946504a44f41aa92bbd76c87345781',
  pattern:/^De un fondo se usa 1\/4 del total y después 1\/3 del saldo\. Quedan L (\d+)\. ¿Cuántos lempiras había inicialmente\?$/,
  designs:[['thirdBalance','doubleKey','keyPlusHalfBalance'],['balanceAsTotal','thirdBalance','doubleKey'],['subtractFractions','thirdBalance','keyPlusHalfBalance'],['balanceAsTotal','oneStage','thirdBalance'],['balanceAsTotal','oneStage','keyOver4'],['thirdBalance','doubleKey','keyPlusHalfBalance'],['oneStage','thirdBalance','doubleKey'],['keyOver4','subtractFractions','doubleKey'],['oneStage','subtractFractions','keyOver4'],['balanceAsTotal','keyOver4','subtractFractions']],
  errors:m=>{const bal=Number(m[1]);assert.equal(bal%12,0);const n=bal/12;return{
   balanceAsTotal:[String(12*n),'Confundiste saldo con total.'],
   oneStage:[String(16*n),'Solo recuperaste una de las etapas.'],
   thirdBalance:[String(36*n),'Supusiste que el saldo era un tercio.'],
   keyOver4:[String(6*n),'Dividiste entre cuatro el total recuperado.'],
   subtractFractions:[String(5*n),'Restaste ambas fracciones del saldo.'],
   doubleKey:[String(48*n),'Duplicaste el total recuperado.'],
   keyPlusHalfBalance:[String(30*n),'Sumaste la mitad del saldo al total recuperado.']};}
 },
 'r208-diferencia-productos':{
  pin:'82dcb763bcf89452b51a32c9174a157a44cb064871e37d71b1a6b3628508384f',
  pattern:/^Calcula \(3\/(\d+) × 4\/5\) − \(1\/(\d+) × 2\/5\)\.$/,
  designs:[['sumProducts','omitDen','inverse'],['halfKey','sumProducts','omitSecond'],['differenceFactors','sumProducts','omitDen'],['halfKey','differenceFactors','sumProducts'],['halfKey','differenceFactors','keyOver5'],['sumProducts','omitSecond','doubleKey'],['keyOver5','sumProducts','doubleKey'],['keyOver5','halfKey','omitSecond'],['halfKey','differenceFactors','keyOver5'],['halfKey','differenceFactors','keyOver5']],
  errors:m=>{const n=Number(m[1]),n2=Number(m[2]);assert.equal(n2,n);return{
   sumProducts:[fr(14,5*n),'Sumaste los productos.'],
   omitDen:[fr(10,n),'Omitiste el denominador cinco.'],
   omitSecond:[fr(12,5*n),'Omitiste el segundo producto.'],
   doubleKey:[fr(4,n),'Duplicaste el resultado.'],
   inverse:[fr(n,2),'Invertiste el resultado.'],
   halfKey:[fr(1,n),'Dividiste entre dos el resultado.'],
   keyOver5:[fr(2,5*n),'Dividiste entre cinco el resultado.'],
   differenceFactors:[fr(4,5*n),'Restaste numeradores y denominadores de los factores.']};}
 }
};
export function projectFractionRankReview(familyId,source=frac.filter(q=>q.familyId===familyId)){
 const design=fractionRankDesigns[familyId];assert.ok(design,'unsupported fraction rank family '+familyId);
 assert.equal(digest(source),design.pin,'source drift '+familyId);
 assert.equal(source.length,10);assert.equal(new Set(source.map(q=>q.id)).size,10);
 return source.map((q,i)=>{
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.familyId===familyId);
  const m=design.pattern.exec(q.prompt);assert.ok(m,'unreviewed prompt '+q.id);
  const {key}=checkFraction(q);assert.equal(q.options[q.correct],key);
  const errors=design.errors(m),codes=design.designs[i];assert.equal(codes.length,3);
  const choices=codes.map(code=>{
   const entry=errors[code];assert.ok(entry,code+' '+q.id);
   const [value,reason]=entry;
   assert.match(value,/^\d+(?:\/\d+)?$/,code+' '+q.id);
   assert.ok(typeof reason==='string'&&reason.length>0);
   return [value,reason];
  });
  const all=[...choices];all.splice(q.correct,0,[q.options[q.correct],'']);
  const item={...q,options:all.map(([v])=>v),optionExplanations:Object.fromEntries(all.map(([,why],j)=>[j,why?why+' '+q.explanation:q.explanation]))};
  const check=checkFraction(item);assert.equal(check.key,key);
  return item;
 });
}

// Private M2 corrections only. The original projections remain reproducible
// for the frozen browser, criterion and interface receipts.
const boundRepairs={
 'basico-3-4':['sumDen', 'restNum', 'multNum'],
 'basico-3-8':['restNum', 'onlySecond', 'multNum'],
 'basico-3-9':['sumDen', 'onlyFirst', 'doubleNum'],
 'intermedio-0-3':['doubleKey', 'sumDen', 'noAdjust'],
 'intermedio-0-4':['doubleKey', 'sumDen', 'noAdjust'],
 'intermedio-0-7':['inverse', 'onlyFirst', 'onlySecond'],
 'intermedio-0-8':['noAdjust', 'sumNumSecondDen', 'onlyFirst'],
 'intermedio-0-9':['doubleKey', 'sumDen', 'noAdjust'],
 'intermedio-1-0':['sumInstead', 'onlyFirst', 'diffNoCommon'],
 'intermedio-1-5':['sumInstead', 'onlyFirst', 'diffNoCommon'],
 'intermedio-1-6':['sumInstead', 'onlyFirst', 'diffNumSecondDen'],
 'intermedio-1-8':['sumInstead', 'noAdjust', 'diffNumSecondDen'],
 'intermedio-1-9':['sumInstead', 'diffNoCommon', 'diffNumSecondDen'],
 'intermedio-2-0':['sumTerms', 'sumDen', 'doubleKey'],
 'intermedio-2-1':['sumTerms', 'sumDen', 'keyOver7'],
 'intermedio-2-4':['sumDen', 'keyOver2', 'keyOver7'],
 'intermedio-2-5':['sumTerms', 'sumDen', 'doubleKey'],
 'intermedio-3-4':['noInvert', 'timesFiveFifths', 'inverseBoth'],
 'intermedio-3-8':['noInvert', 'multBy3', 'keyOver5'],
 'intermedio-3-9':['timesFiveFifths', 'multBy3', 'keyOver3'],
 'intermedio-4-0':['rest', 'total', 'times3'],
 'intermedio-4-5':['rest', 'total', 'times3'],
 'intermedio-4-6':['total', 'times3', 'divByTwelve'],
 'intermedio-4-8':['rest', 'total', 'divByTwelve'],
 'intermedio-4-9':['rest', 'total', 'divByTwelve'],
 'avanzado-4-9':['sumProducts', 'halfKey', 'keyOver5'],
};
export function projectFractionBoundReview(familyId){
 const prior=projectFractionRankReview(familyId);
 const design=fractionRankDesigns[familyId];
 return prior.map(q=>{
  const codes=boundRepairs[q.id.slice('adm-r208-fracciones-'.length)];
  if(!codes)return q;
  const errors=design.errors(design.pattern.exec(q.prompt));
  const options=codes.map(code=>errors[code]);
  options.splice(q.correct,0,[checkFraction(q).key,'']);
  const next={...q,options:options.map(([v])=>v),optionExplanations:Object.fromEntries(
   options.map(([,reason],i)=>[i,reason?reason+' '+q.explanation:q.explanation]))};
  assert.equal(checkFraction(next).key,checkFraction(q).key);
  return next;
 });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
const {BANK}=await import('../data/questionBank.js');
const {fractionsR208Candidates:frac}=await import('../data/fractionsR208Candidates.js');
const {checkFraction}=await import('../qa/certification/fractions-r208-oracle.mjs');
const rankFamilies=['tasa','complemento','aumento','total-inverso','precio-inicial','puntos-porcentuales','variacion-relativa','composicion','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado'];
const fractionRankFamilies=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];
const focusedFlags=['parte','descuento',...rankFamilies,...fractionRankFamilies.map(f=>'fra-'+f)].filter(f=>process.argv.includes('--'+f));
assert.ok(focusedFlags.length<=1,focusedFlags.join(' '));
const discount=process.argv.includes('--descuento'),parte=process.argv.includes('--parte');
const rankFocus=rankFamilies.find(f=>process.argv.includes('--'+f));
const fractionRankFocus=fractionRankFamilies.find(f=>process.argv.includes('--fra-'+f));
const focused=discount||parte||!!rankFocus||!!fractionRankFocus;
const require=createRequire(import.meta.url);
const playwrightModule=process.env.ADM_PLAYWRIGHT_ROOT?process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright':'playwright';
const {chromium}=require(playwrightModule);
const playwrightVersion=require(playwrightModule+'/package.json').version;
assert.match(playwrightVersion,/^\d+\.\d+\.\d+/);
const items=discount?projectDiscountReview():parte?projectParteReview():rankFocus?projectBasicRankReview('r207-'+rankFocus):fractionRankFocus?(process.argv.includes('--bounds')?projectFractionBoundReview:projectFractionRankReview)('r208-'+fractionRankFocus):[...pct,...frac], byPrompt=new Map(items.map(q=>[q.prompt,q]));
assert.equal(byPrompt.size,focused?10:300);
for(const q of items){
 assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&!BANK.some(x=>x.id===q.id));
 (q.subtopic==='Porcentajes'?checkPercentage:checkFraction)(q);
}
const origin='http://localhost:4173', errors=[], sources={}, records=new Map();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const tasks=[],focusSpec=focused?{subtopic:items[0].subtopic,level:items[0].level}:null;
for(const width of [390,1365])for(const subtopic of ['Porcentajes','Fracciones'])
 for(const level of ['basico','intermedio','avanzado'])for(let choice=0;choice<4;choice++)if(!focusSpec||(subtopic===focusSpec.subtopic&&level===focusSpec.level))tasks.push({width,subtopic,level,choice});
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
 writeFileSync(discount?'adm-descuento-study-h.json':parte?'adm-parte-study-h.json':rankFocus?'adm-'+rankFocus+'-study-h.json':fractionRankFocus?(process.argv.includes('--bounds')?'adm-fra-bounds-':'adm-fra-')+fractionRankFocus+'-study-h.json':'adm-arithmetic-study-h.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R213_ENV '+JSON.stringify({...report,records:undefined}));
 for(const row of report.records)console.log('ADM_R213_H_ID '+JSON.stringify(row));
 console.log(discount?'DESCUENTO STUDY H':parte?'PARTE STUDY H':rankFocus?rankFocus.toUpperCase()+' STUDY H':fractionRankFocus?'FRA '+fractionRankFocus.toUpperCase()+' STUDY H':'R213 STUDY H',browser.version(),records.size,'IDs,',records.size*8,'paths, no activation');
}finally{await browser.close()}
}
