// Independent reconstruction from visible text only. Does not import the generator.
const bounded=p=>{if(p>100)throw Error('percentage outside part-of-whole domain');return p;};
const positive=n=>{if(n<=0)throw Error('nonpositive denominator');return n;};
const increasing=(a,b)=>{if(b<a)throw Error('contradictory visible increase');return b-a;};
const rules=[
 [/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/,(a,p)=>[a*bounded(p),100n]],
 [/^De (\d+) formularios, (\d+) se enviaron por internet\. ¿Qué porcentaje del total se envió por internet\?$/,(a,b)=>{if(b>a)throw Error('part exceeds whole');return [100n*b,positive(a)];}],
 [/^Un depósito contiene (\d+) litros\. Se utiliza el (\d+)% del contenido\. ¿Cuántos litros quedan\?$/,(a,p)=>[a*(100n-bounded(p)),100n]],
 [/^Un servicio cuesta L (\d+)\. Su precio aumenta (\d+)%\. ¿Cuál es el precio nuevo en lempiras\?$/,(a,p)=>[a*(100n+p),100n]],
 [/^Una mochila tiene precio de L (\d+) y un descuento de (\d+)%\. ¿Cuánto se paga en lempiras\?$/,(a,p)=>[a*(100n-bounded(p)),100n]],
 [/^En una biblioteca, (\d+) libros representan el (\d+)% de la colección\. ¿Cuántos libros contiene la colección\?$/,(part,p)=>[100n*part,positive(bounded(p))]],
 [/^Tras un descuento de (\d+)%, se pagan L (\d+) por una silla\. ¿Cuál era su precio antes del descuento\?$/,(p,paid)=>[100n*paid,positive(100n-bounded(p))]],
 [/^La participación de un curso pasó de (\d+)% a (\d+)%\. ¿En cuántos puntos porcentuales aumentó\?$/,(a,b)=>[increasing(bounded(a),bounded(b)),1n]],
 [/^Una cooperativa produjo (\d+) cajas el mes anterior y (\d+) este mes\. ¿Cuál es el aumento porcentual respecto al mes anterior\?$/,(a,b)=>[100n*increasing(a,b),positive(a)]],
 [/^Un grupo tiene (\d+) integrantes\. El (\d+)% practica teatro y el (\d+)% practica música; nadie participa en ambos\. ¿Cuántos no practican ninguna de esas actividades\?$/,(a,p,q)=>[a*(100n-bounded(bounded(p)+bounded(q))),100n]],
 [/^Una bicicleta cuesta L (\d+)\. Recibe primero un descuento de (\d+)% y luego otro de (\d+)% sobre el precio rebajado\. ¿Cuál es el precio final en lempiras\?$/,(a,p,q)=>[a*(100n-bounded(p))*(100n-bounded(q)),10000n]],
 [/^Una reserva de (\d+) unidades disminuye (\d+)% y queda en (\d+)\. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial\?$/,(a,p,b)=>{if(a*(100n-bounded(p))!==b*100n||b<=0n)throw Error('contradictory visible reserve');return [100n*(a-b),b];}],
 [/^Un taller tenía (\d+) piezas\. El inventario aumentó (\d+)% y luego se vendió el (\d+)% del inventario actualizado\. ¿Cuántas piezas quedaron\?$/,(a,p,q)=>[a*(100n+p)*(100n-bounded(q)),10000n]],
 [/^En dos sedes de una campaña, (\d+) personas tienen una participación del (\d+)% y (\d+) personas tienen una participación del (\d+)%\. ¿Qué porcentaje del conjunto participa\?$/,(a,p,b,q)=>[a*bounded(p)+b*bounded(q),positive(a+b)]],
 [/^Una beca dispone de L (\d+)\. Se destina (\d+)% a materiales y después (\d+)% del saldo a transporte\. ¿Cuántos lempiras quedan sin asignar\?$/,(a,p,q)=>[a*(100n-bounded(p))*(100n-bounded(q)),10000n]]
];
function exactPercentage(prompt){
 if(typeof prompt!=='string')throw Error('invalid visible prompt type');
 const matches=rules.map(([pattern,solve])=>({m:pattern.exec(prompt),solve})).filter(x=>x.m);
 if(matches.length!==1)throw Error('unsupported or ambiguous visible prompt');
 const {m,solve}=matches[0],inputs=m.slice(1).map(Number);
 if(!inputs.every(Number.isSafeInteger))throw Error('unsafe visible integer');
 return solve(...m.slice(1).map(BigInt));
}
function numericValue([numerator,denominator]){
 const value=Number(numerator)/Number(denominator);
 if(!Number.isFinite(value))throw Error('invalid visible arithmetic');
 return value;
}
export function reconstructPercentage(prompt){
 return numericValue(exactPercentage(prompt));
}
export function checkPercentage(q){
 const fraction=exactPercentage(q.prompt),key=numericValue(fraction);
 if(!Array.isArray(q.options)||q.options.length!==4||Array.from(q.options).some(v=>typeof v!=='string'||!/^[-]?\d+(?:\.\d+)?$/.test(v)))throw Error('invalid numeric options');
 const values=q.options.map(Number);
 if(!values.every(Number.isFinite))throw Error('invalid finite numeric options');
 if(new Set(values).size!==4)throw Error('equivalent options');
 const matches=values.map((v,i)=>Math.abs(v-key)<1e-8?i:-1).filter(i=>i>=0);
 if(matches.length!==1||q.correct!==matches[0])throw Error('incorrect or nonunique key');
 // Keep the near-collision guard, but never treat a close decimal as an
 // exact answer. Read the original digits before floating-point rounding.
 const [integer,decimal='']=q.options[matches[0]].split('.');
 const [numerator,denominator]=fraction;
 if(BigInt(integer+decimal)*denominator!==numerator*10n**BigInt(decimal.length))
  throw Error('incorrect exact decimal');
 return {id:q.id,key,option_index:matches[0],subcheck:'VISIBLE_NUMERIC_KEY_ONLY',semantic_status:'REVIEW'};
}

// Independent visible-data misconception evaluator for the exact R207 families.
const wrong=(value,reason)=>({value,reason});
const fmt=value=>String(Number(value.toFixed(4)));
const causalRules=[
 (a,p)=>[wrong(a-a*p/100,'Calculaste el complemento.'),wrong(p,'Usaste la tasa como cantidad de plantas.'),wrong(a/100,'Calculaste solo el 1% del total, sin multiplicarlo por la tasa indicada.')],
 (a,b)=>[wrong(100-100*b/a,'Calculaste el porcentaje no enviado por internet.'),wrong(100*b/(a-b),'Usaste como base los formularios no enviados por internet en vez del total.'),wrong(b,'Confundiste el conteo con el porcentaje.')],
 (a,p)=>[wrong(a*p/100,'Diste el volumen utilizado.'),wrong(a,'Ignoraste el consumo.'),wrong(a-p,'Restaste la tasa como si fuera una cantidad de litros.')],
 (a,p)=>[wrong(a*p/100,'Diste solo el incremento.'),wrong(a*(100-p)/100,'Aplicaste una disminución.'),wrong(a,'Omitiste el incremento.')],
 (a,p)=>[wrong(a*p/100,'Diste el monto de descuento.'),wrong(a*(100+p)/100,'Aplicaste un aumento.'),wrong(a,'No aplicaste el descuento.')],
 (part,p)=>[wrong(part,'Confundiste la parte con el total.'),wrong(part*(100+p)/100,'Aumentaste la parte conocida en la tasa indicada en vez de recuperar el total.'),wrong(part*(100-p)/100,'Descontaste esa tasa de la parte conocida en lugar de dividir por la fracción que representa.')],
 (p,paid)=>[wrong(paid,'Tomaste el precio final como original.'),wrong(paid*(100-p)/100,'Volviste a descontar.'),wrong(paid*(100+p)/100,'Aumentaste el precio pagado en el mismo porcentaje, sin recuperar la base original.')],
 (a,b)=>[wrong(b,'Diste la tasa final.'),a===b-a?wrong(a+b,'Sumaste las tasas inicial y final en vez de restarlas.'):wrong(a,'Diste la tasa inicial.'),wrong(100*(b-a)/a,'Calculaste el aumento relativo respecto a la tasa inicial, no la diferencia en puntos porcentuales.')],
 (a,b)=>[wrong(b-a,'Diste el aumento absoluto.'),wrong(100*b/a,'Diste el porcentaje del valor final respecto al inicial.'),wrong(100*(b-a)/b,'Usaste la producción final como base del aumento.')],
 (a,p,q)=>[p+q===50?wrong(0,'Supusiste que todos practican alguna actividad.'):wrong(a*(p+q)/100,'Contaste quienes sí practican alguna actividad.'),wrong(a*(100-p)/100,'Ignoraste a quienes practican música.'),p===q?wrong(a,'Ignoraste las dos actividades.'):wrong(a*(100-q)/100,'Ignoraste a quienes practican teatro.')],
 (a,p,q)=>[wrong(a*(100-p-q)/100,'Sumaste los descuentos como si tuvieran la misma base.'),wrong(a*(100-p)/100,'Omitiste el segundo descuento.'),p===q?wrong(a,'Omitiste ambos descuentos.'):wrong(a*(100-q)/100,'Omitiste el primer descuento.')],
 (a,p,b)=>{const key=100*(a-b)/b,excluded=[key,p,key+100],delta=a-b,retained=100*b/a;return [wrong(p,'Usaste la tasa de pérdida respecto a la base inicial.'),wrong(key+100,'Diste el valor inicial como porcentaje del reducido, no el aumento.'),!excluded.includes(delta)?wrong(delta,'Diste la cantidad de unidades perdidas como si fuera el porcentaje de recuperación.'):!excluded.includes(retained)?wrong(retained,'Calculaste el porcentaje que quedó respecto al valor inicial, no el aumento requerido.'):wrong(a,'Usaste la cantidad inicial de unidades como si fuera una tasa.')];},
 (a,p,q)=>[wrong(a*(100+p-q)/100,'Restaste porcentajes con bases diferentes.'),wrong(a*(100-q)/100,'Ignoraste el aumento inicial.'),wrong(a*(100+p)/100,'Ignoraste la venta.')],
 (a,p,b,q)=>[wrong((p+q)/2,'Promediaste las tasas sin ponderar los tamaños.'),wrong(p,'Usaste solo la tasa de la primera sede.'),wrong(q,'Usaste solo la tasa de la segunda sede.')],
 (a,p,q)=>[wrong(a*(100-p-q)/100,'Descontaste ambos porcentajes sobre el fondo inicial.'),wrong(a*(100-p)/100,'No descontaste transporte.'),p===q?wrong(a,'No descontaste ninguna partida.'):wrong(a*(100-q)/100,'No descontaste materiales.')]
];
// Editorial witness for the reviewed wording only. Derive every operand
// from the visible question. Never use the proposed explanation as its own
// reference when checking the four branches.
const reasoning=[
 (a,p)=>`Multiplica el total ${a} por ${p}/100.`,
 (a,b)=>`Divide ${b} entre ${a} y multiplica por 100.`,
 (a,p)=>`Queda el ${100-p}% del volumen inicial: multiplica ${a} por ${100-p}/100.`,
 (a,p)=>`Suma al precio original su ${p}%; equivale a multiplicar por ${100+p}/100.`,
 (a,p)=>`Resta el descuento al precio original; paga ${100-p}% de ${a}.`,
 (a,p)=>`Divide la parte ${a} entre la fracción ${p}/100.`,
 (p,b)=>`El monto pagado equivale al ${100-p}% del original; divide ${b} entre ${100-p}/100.`,
 (a,b)=>`Resta las dos tasas: ${b} − ${a}. No dividas entre la tasa inicial.`,
 (a,b)=>`Divide el incremento ${b-a} entre ${a} y multiplica por 100.`,
 ()=>'Suma los porcentajes de grupos disjuntos y resta esa suma de 100%; aplica el complemento al total.',
 (a,p,q)=>`Multiplica el precio por los factores sucesivos ${100-p}/100 y ${100-q}/100; el segundo se aplica a la nueva base.`,
 (a,p,b)=>`Divide la cantidad perdida entre el valor reducido ${b} y multiplica por 100.`,
 ()=>'Calcula el inventario actualizado y después aplica el porcentaje que queda a ese nuevo total.',
 ()=>'Suma participantes de las dos sedes y divide entre la población conjunta; la sede mayor pesa más.',
 (a,p,q)=>`Resta materiales y aplica el segundo porcentaje al saldo; conserva el ${100-q}% de ese saldo.`
];
// This exact-cohort receipt is not a universal pedagogical gate. Novel
// legitimate errors or wording need individual review, not automatic rejection.
export function inspectPercentageCausal(q){
 const key=checkPercentage(q);
 const matches=rules.map(([pattern],i)=>({i,m:pattern.exec(q.prompt)})).filter(x=>x.m);
 if(matches.length!==1)throw Error('unreviewed visible family '+q.id);
 const {i,m}=matches[0],errors=causalRules[i](...m.slice(1).map(Number));
 const values=errors.map(r=>fmt(r.value)),answer=fmt(key.key);
 if(errors.some(r=>!Number.isFinite(r.value))||new Set(values).size!==3||values.includes(answer))throw Error('misconception collision '+q.id);
 const expected=reasoning[i](...m.slice(1).map(Number))+' Resultado: '+answer+'.';
 if(q.explanation!==expected||q.wrongExplanation!==expected)throw Error('unverified reasoning '+q.id);
 if(q.options[q.correct]!==answer||q.optionExplanations?.[q.correct]!==expected)throw Error('correct feedback '+q.id);
 for(const [j,r] of errors.entries()){
  const index=q.options.indexOf(values[j]);
  if(index<0||index===q.correct||q.optionExplanations?.[index]!==r.reason+' '+expected)throw Error('wrong feedback not causal '+q.id+' '+values[j]);
 }
 if(Object.keys(q.optionExplanations).length!==4)throw Error('feedback cardinality '+q.id);
 return {id:q.id,family:i,key:answer,wrong:values,subcheck:'VISIBLE_MISCONCEPTION_RESULTS_AND_FEEDBACK_ALIGNMENT',semantic_status:'REVIEW'};
}

// Individual causal review for the private R207 rank projections. The ranges,
// causes and option values are rebuilt from each visible prompt; the projection
// generator and its error maps are not imported. Each item uses only three of
// the reviewed causes below, so the check accepts any matching cause for the
// three displayed wrong options and requires three distinct causes.
const rankFmt=value=>String(Number(value.toFixed(4)));
const r2=value=>Math.round(value*100)/100;
const r4=value=>Math.round(value*1e4)/1e4;
const pctErrors={
 'r207-parte':m=>{const a=Number(m[1]),p=Number(m[2]),key=a*p/100;return[
  [a*(100-p)/100,'Calculaste las plantas que no son aromáticas.'],[p,'Confundiste la tasa por cada cien con el número de plantas.'],
  [a/100,'Calculaste únicamente el 1 % de las plantas.'],[a/10,'Dividiste el total entre diez y obtuviste el 10 %.'],
  [a*(p+5)/100,'Usaste una tasa cinco puntos porcentuales mayor.'],[2*key,'Aplicaste dos veces la tasa indicada y duplicaste la cantidad.']];},
 'r207-tasa':m=>{const a=Number(m[1]),b=Number(m[2]),key=100*b/a;return[
  [100-key,'Calculaste el porcentaje no enviado por internet.'],[r2(100*b/(a-b)),'Usaste como base los formularios no enviados por internet en vez del total.'],
  [b,'Confundiste el conteo de formularios con el porcentaje.'],[2*key,'Duplicaste el porcentaje indicado.'],[key/2,'Dividiste el porcentaje entre dos.'],
  [key+5,'Usaste una tasa cinco puntos porcentuales mayor.'],[key-5,'Usaste una tasa cinco puntos porcentuales menor.'],
  [key+10,'Usaste una tasa diez puntos porcentuales mayor.'],[key-10,'Usaste una tasa diez puntos porcentuales menor.'],
  [r2(b/100),'Desplazaste la coma decimal al dividir entre cien.']];},
 'r207-complemento':m=>{const a=Number(m[1]),p=Number(m[2]),used=a*p/100,key=a-used;return[
  [a,'Ignoraste el consumo.'],[used,'Diste el volumen utilizado.'],[a-p,'Restaste la tasa como si fuera una cantidad de litros.'],
  [a+p,'Sumaste la tasa como si fuera una cantidad de litros.'],[a-2*used,'Restaste dos veces el volumen utilizado.'],
  [a+used,'Sumaste el volumen utilizado en lugar de restarlo.'],[a/100,'Calculaste solo el 1% del volumen, sin considerar el porcentaje consumido.'],
  [p,'Confundiste la tasa con una cantidad de litros.'],[2*key,'Duplicaste el volumen restante.']];},
 'r207-aumento':m=>{const a=Number(m[1]),p=Number(m[2]),inc=a*p/100,key=a+inc;return[
  [inc,'Diste solo el incremento.'],[a*(100-p)/100,'Aplicaste una disminución.'],[a,'Omitiste el incremento.'],
  [a+2*inc,'Sumaste dos veces el incremento.'],[a*(100+p+5)/100,'Usaste una tasa cinco puntos porcentuales mayor.'],
  [a*(100+p-5)/100,'Usaste una tasa cinco puntos porcentuales menor.'],[r2(a+inc/2),'Sumaste solo la mitad del incremento.'],
  [a/100,'Calculaste solo el 1% del precio, sin aplicar la tasa.'],
  [r2(key*(100+p)/100),'Aplicaste el aumento sobre el precio ya aumentado en lugar del precio original.']];},
 'r207-total-inverso':m=>{const part=Number(m[1]),rate=Number(m[2]),key=100*part/rate;return[
  [key+part,'Sumaste la parte conocida al total en lugar de dividir.'],[key+2*part,'Sumaste dos veces la parte conocida al total.'],
  [2*key,'Duplicaste el total recuperado.'],[part,'Confundiste la parte con el total.'],[rate,'Confundiste la tasa con una cantidad de libros.'],
  [part*(100-rate)/100,'Descontaste esa tasa de la parte conocida en lugar de dividir por la fracción que representa.'],
  [part*(100+rate)/100,'Aumentaste la parte conocida en la tasa indicada en vez de recuperar el total.'],
  [key/2,'Dividiste entre dos el total recuperado.'],[key*(100-rate)/100,'Descontaste la tasa al total recuperado.']];},
 'r207-precio-inicial':m=>{const rate=Number(m[1]),paid=Number(m[2]),key=100*paid/(100-rate);return[
  [key+rate,'Sumaste la tasa como cantidad de lempiras al precio original.'],[key+paid,'Sumaste el precio pagado al precio original.'],
  [2*key,'Duplicaste el precio original.'],[paid,'Tomaste el precio final como original.'],[rate,'Confundiste la tasa con una cantidad de lempiras.'],
  [key/2,'Dividiste entre dos el precio original.'],[paid*(100+rate)/100,'Aumentaste el precio pagado en el mismo porcentaje, sin recuperar la base original.'],
  [key-rate,'Restaste la tasa como cantidad de lempiras al precio original.'],[paid*(100-rate)/100,'Volviste a descontar.'],
  [key-paid,'Diste el monto del descuento en lugar del precio original.'],[paid-rate,'Restaste la tasa como cantidad de lempiras al precio pagado.']];},
 'r207-variacion-relativa':m=>{const old=Number(m[1]),cur=Number(m[2]),key=100*(cur-old)/old;return[
  [cur-old,'Diste el aumento absoluto.'],[100+key,'Diste el porcentaje del valor final respecto al inicial.'],
  [cur,'Diste la producción del mes actual como porcentaje.'],[2*key,'Duplicaste el porcentaje de aumento.'],
  [r4(100*(cur-old)/cur),'Usaste la producción final como base del aumento.'],[key/2,'Dividiste el porcentaje de aumento entre dos.'],
  [r4(cur/100),'Dividiste la producción actual entre cien.'],[key-5,'Usaste una tasa cinco puntos porcentuales menor.']];},
 'r207-rebajas-sucesivas':m=>{const base=Number(m[1]),f=Number(m[2]),s=Number(m[3]),key=base*(100-f)*(100-s)/10000;return[
  [base*(100-f)/100,'Omitiste el segundo descuento.'],[base*(100-s)/100,'Omitiste el primer descuento.'],[base,'Omitiste ambos descuentos.'],
  [base*(100+f+s)/100,'Sumaste los descuentos al precio inicial.'],[base*(100-f-s)/100,'Sumaste los descuentos como si tuvieran la misma base.'],
  [base*(100-f)*(100-2*s)/10000,'Aplicaste dos veces el segundo descuento.'],[base*(100-2*f)*(100-s)/10000,'Aplicaste dos veces el primer descuento.'],
  [key/2,'Dividiste entre dos el precio final.']];},
 'r207-recuperacion':m=>{const base=Number(m[1]),loss=Number(m[2]),after=Number(m[3]),key=100*(base-after)/after;return[
  [key+100,'Diste el valor inicial como porcentaje del reducido, no el aumento.'],
  [base-after,'Diste la cantidad de unidades perdidas como si fuera el porcentaje de recuperación.'],
  [2*key,'Duplicaste el porcentaje de recuperación.'],[key+loss,'Sumaste la tasa de pérdida al porcentaje de recuperación.'],
  [loss,'Usaste la tasa de pérdida respecto a la base inicial.'],
  [100-loss,'Calculaste el porcentaje que quedó respecto al valor inicial, no el aumento requerido.'],
  [key/2,'Dividiste entre dos el porcentaje de recuperación.'],[key-loss,'Restaste la tasa de pérdida al porcentaje de recuperación.']];},
 'r207-cambio-de-base':m=>{const base=Number(m[1]),r=Number(m[2]),s=Number(m[3]),after=base*(100+r)/100,key=after*(100-s)/100;return[
  [base*(100+r-s)/100,'Restaste porcentajes con bases diferentes.'],[after,'Ignoraste la venta.'],[base,'Conservaste el inventario inicial sin aplicar cambios.'],
  [key+r,'Sumaste la tasa como cantidad de piezas al resultado.'],[key-r,'Restaste la tasa como cantidad de piezas al resultado.'],
  [base*r/100,'Diste solo el aumento del inventario.'],[key/2,'Dividiste entre dos las piezas que quedaron.'],
  [base*(100-s)/100,'Ignoraste el aumento inicial.']];},
 'r207-promedio-ponderado':m=>{const a=Number(m[1]),x=Number(m[2]),c=Number(m[3]),y=Number(m[4]),key=(a*x+c*y)/(a+c);return[
  [a,'Confundiste la cantidad de la primera sede con un porcentaje.'],[c,'Confundiste la cantidad de la segunda sede con un porcentaje.'],
  [x+y,'Sumaste ambas tasas en lugar de ponderarlas.'],[key/2,'Dividiste entre dos el porcentaje conjunto.'],[y,'Usaste solo la tasa de la segunda sede.'],
  [key-5,'Restaste cinco puntos porcentuales al porcentaje conjunto.'],[x,'Usaste solo la tasa de la primera sede.'],
  [(x+y)/2,'Promediaste las tasas sin ponderar los tamaños.'],[y-x,'Restaste la tasa de la primera sede a la de la segunda.'],
  [ (3*x+y)/4,'Invertiste los tamaños de las sedes al ponderar.']];},
 'r207-reparto-condicionado':m=>{const total=Number(m[1]),a=Number(m[2]),c=Number(m[3]),key=total*(100-a)*(100-c)/10000;return[
  [total*(100-a)/100,'No descontaste transporte.'],[total*(100-c)/100,'No descontaste materiales.'],[total,'No descontaste ninguna partida.'],
  [total*(100+a+c)/100,'Sumaste los porcentajes al fondo en lugar de restarlos.'],[total*(100-a-c)/100,'Descontaste ambos porcentajes sobre el fondo inicial.'],
  [key/2,'Dividiste entre dos el fondo sin asignar.'],[total*(100-a)*(100-2*c)/10000,'Aplicaste dos veces el porcentaje de transporte.'],
  [total*(100-2*a)*(100-c)/10000,'Aplicaste dos veces el porcentaje de materiales.']];},
 'r207-puntos-porcentuales':m=>{const old=Number(m[1]),cur=Number(m[2]),p=cur-old;return[
  [cur,'Diste la tasa final.'],[old,'Diste la tasa inicial.'],
  [r4(100*(cur-old)/old),'Calculaste el aumento relativo respecto a la tasa inicial, no la diferencia en puntos porcentuales.'],
  [old+cur,'Sumaste las tasas inicial y final en vez de restarlas.'],[p-5,'Usaste cinco puntos porcentuales menos.'],
  [p/2,'Dividiste los puntos porcentuales entre dos.'],[p/100,'Convertiste los puntos porcentuales a proporción.']];},
 'r207-composicion':m=>{const T=Number(m[1]),a=Number(m[2]),c=Number(m[3]),key=T*(100-a-c)/100;return[
  [T*(100-a)/100,'Ignoraste a quienes practican música.'],[T*(100-c)/100,'Ignoraste a quienes practican teatro.'],
  [T,'No aplicaste ningún porcentaje.'],[T*(a+c)/100,'Contaste quienes sí practican alguna actividad.'],
  [T*(100-a-2*c)/100,'Descontaste dos veces a quienes practican música.'],[T*(100-2*a-c)/100,'Descontaste dos veces a quienes practican teatro.'],
  [key/2,'Dividiste entre dos el resultado.']];},
 'r207-descuento':m=>{const base=Number(m[1]),rate=Number(m[2]),amount=base*rate/100,key=base-amount;return[
  [amount,'Diste el ahorro en vez del precio final.'],[base-2*amount,'Restaste dos veces el mismo ahorro.'],
  [key-base/20,'Aumentaste la rebaja en cinco puntos porcentuales.'],[base+amount,'Sumaste el ahorro al precio inicial en lugar de restarlo.'],
  [base,'Conservaste el precio sin aplicar la rebaja.'],[base-amount/2,'Restaste solo la mitad del ahorro.']];}
};
const pctRankRules=[
 ['r207-parte',/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/],
 ['r207-tasa',/^De (\d+) formularios, (\d+) se enviaron por internet\. ¿Qué porcentaje del total se envió por internet\?$/],
 ['r207-complemento',/^Un depósito contiene (\d+) litros\. Se utiliza el (\d+)% del contenido\. ¿Cuántos litros quedan\?$/],
 ['r207-aumento',/^Un servicio cuesta L (\d+)\. Su precio aumenta (\d+)%\. ¿Cuál es el precio nuevo en lempiras\?$/],
 ['r207-total-inverso',/^En una biblioteca, (\d+) libros representan el (\d+)% de la colección\. ¿Cuántos libros contiene la colección\?$/],
 ['r207-precio-inicial',/^Tras un descuento de (\d+)%, se pagan L (\d+) por una silla\. ¿Cuál era su precio antes del descuento\?$/],
 ['r207-variacion-relativa',/^Una cooperativa produjo (\d+) cajas el mes anterior y (\d+) este mes\. ¿Cuál es el aumento porcentual respecto al mes anterior\?$/],
 ['r207-rebajas-sucesivas',/^Una bicicleta cuesta L (\d+)\. Recibe primero un descuento de (\d+)% y luego otro de (\d+)% sobre el precio rebajado\. ¿Cuál es el precio final en lempiras\?$/],
 ['r207-recuperacion',/^Una reserva de (\d+) unidades disminuye (\d+)% y queda en (\d+)\. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial\?$/],
 ['r207-cambio-de-base',/^Un taller tenía (\d+) piezas\. El inventario aumentó (\d+)% y luego se vendió el (\d+)% del inventario actualizado\. ¿Cuántas piezas quedaron\?$/],
 ['r207-promedio-ponderado',/^En dos sedes de una campaña, (\d+) personas tienen una participación del (\d+)% y (\d+) personas tienen una participación del (\d+)%\. ¿Qué porcentaje del conjunto participa\?$/],
 ['r207-reparto-condicionado',/^Una beca dispone de L (\d+)\. Se destina (\d+)% a materiales y después (\d+)% del saldo a transporte\. ¿Cuántos lempiras quedan sin asignar\?$/],
 ['r207-puntos-porcentuales',/^La participación de un curso pasó de (\d+)% a (\d+)%\. ¿En cuántos puntos porcentuales aumentó\?$/],
 ['r207-composicion',/^Un grupo tiene (\d+) integrantes\. El (\d+)% practica teatro y el (\d+)% practica música; nadie participa en ambos\. ¿Cuántos no practican ninguna de esas actividades\?$/],
 ['r207-descuento',/^Una mochila tiene precio de L (\d+) y un descuento de (\d+)%\. ¿Cuánto se paga en lempiras\?$/]
];
export function inspectPercentageRankCausal(q){
 const {key,option_index}=checkPercentage(q),keyStr=String(key);
 const matches=pctRankRules.map(([family,pattern])=>({family,m:pattern.exec(q.prompt)})).filter(x=>x.m);
 if(matches.length!==1)throw Error('unreviewed visible rank family '+q.id);
 const {family,m}=matches[0];
 const entries=pctErrors[family](m).map(([value,reason])=>[rankFmt(value),reason]);
 const byValue=new Map();
 for(const [value,reason] of entries){if(!byValue.has(value))byValue.set(value,[]);byValue.get(value).push(reason);}
 if(!Array.isArray(q.options)||q.options.length!==4||q.options[option_index]!==keyStr)throw Error('rank key option '+q.id);
 if(!q.explanation||!q.explanation.endsWith(' Resultado: '+keyStr+'.')||q.explanation.slice(0,q.explanation.lastIndexOf(' Resultado:')).length<30)throw Error('rank correct rule '+q.id);
 const exps=q.optionExplanations;
 if(!exps||Object.keys(exps).length!==4||exps[option_index]!==q.explanation)throw Error('rank correct feedback '+q.id);
 const matched=[];
 for(let i=0;i<4;i++){
  if(i===option_index)continue;
  const reasons=byValue.get(q.options[i]);
  if(!reasons)throw Error('rank option without reviewed cause '+q.id+' '+q.options[i]);
  const hit=reasons.find(reason=>exps[i]===reason+' '+q.explanation);
  if(!hit)throw Error('rank wrong feedback not causal '+q.id+' '+q.options[i]);
  matched.push(hit);
 }
 if(new Set(matched).size!==3)throw Error('rank repeated cause '+q.id);
 return {id:q.id,family,key:keyStr,wrong:matched,subcheck:'VISIBLE_MISCONCEPTION_RESULTS_AND_FEEDBACK_ALIGNMENT',semantic_status:'REVIEW'};
}
