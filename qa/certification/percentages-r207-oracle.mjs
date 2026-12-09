// Independent reconstruction from visible text only. Does not import the generator.
const bounded=p=>{if(p>100)throw Error('percentage outside part-of-whole domain');return p;};
const positive=n=>{if(n<=0)throw Error('nonpositive denominator');return n;};
const increasing=(a,b)=>{if(b<a)throw Error('contradictory visible increase');return b-a;};
const rules=[
 [/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/,(a,p)=>a/100*bounded(p)],
 [/^De (\d+) formularios, (\d+) se enviaron por internet\. ¿Qué porcentaje del total se envió por internet\?$/,(a,b)=>{if(b>a)throw Error('part exceeds whole');return 100*b/positive(a);}],
 [/^Un depósito contiene (\d+) litros\. Se utiliza el (\d+)% del contenido\. ¿Cuántos litros quedan\?$/,(a,p)=>a*(100-bounded(p))/100],
 [/^Un servicio cuesta L (\d+)\. Su precio aumenta (\d+)%\. ¿Cuál es el precio nuevo en lempiras\?$/,(a,p)=>a+a*p/100],
 [/^Una mochila tiene precio de L (\d+) y un descuento de (\d+)%\. ¿Cuánto se paga en lempiras\?$/,(a,p)=>a*(100-bounded(p))/100],
 [/^En una biblioteca, (\d+) libros representan el (\d+)% de la colección\. ¿Cuántos libros contiene la colección\?$/,(part,p)=>100*part/positive(bounded(p))],
 [/^Tras un descuento de (\d+)%, se pagan L (\d+) por una silla\. ¿Cuál era su precio antes del descuento\?$/,(p,paid)=>100*paid/positive(100-bounded(p))],
 [/^La participación de un curso pasó de (\d+)% a (\d+)%\. ¿En cuántos puntos porcentuales aumentó\?$/,(a,b)=>increasing(bounded(a),bounded(b))],
 [/^Una cooperativa produjo (\d+) cajas el mes anterior y (\d+) este mes\. ¿Cuál es el aumento porcentual respecto al mes anterior\?$/,(a,b)=>100*increasing(a,b)/positive(a)],
 [/^Un grupo tiene (\d+) integrantes\. El (\d+)% practica teatro y el (\d+)% practica música; nadie participa en ambos\. ¿Cuántos no practican ninguna de esas actividades\?$/,(a,p,q)=>a*(100-bounded(bounded(p)+bounded(q)))/100],
 [/^Una bicicleta cuesta L (\d+)\. Recibe primero un descuento de (\d+)% y luego otro de (\d+)% sobre el precio rebajado\. ¿Cuál es el precio final en lempiras\?$/,(a,p,q)=>a*(100-bounded(p))*(100-bounded(q))/10000],
 [/^Una reserva de (\d+) unidades disminuye (\d+)% y queda en (\d+)\. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial\?$/,(a,p,b)=>{if(BigInt(a)*BigInt(100-bounded(p))!==BigInt(b)*100n||b<=0)throw Error('contradictory visible reserve');return 100*(a-b)/b;}],
 [/^Un taller tenía (\d+) piezas\. El inventario aumentó (\d+)% y luego se vendió el (\d+)% del inventario actualizado\. ¿Cuántas piezas quedaron\?$/,(a,p,q)=>{const updated=a+a*p/100;return updated*(100-bounded(q))/100;}],
 [/^En dos sedes de una campaña, (\d+) personas tienen una participación del (\d+)% y (\d+) personas tienen una participación del (\d+)%\. ¿Qué porcentaje del conjunto participa\?$/,(a,p,b,q)=>(a*bounded(p)+b*bounded(q))/positive(a+b)],
 [/^Una beca dispone de L (\d+)\. Se destina (\d+)% a materiales y después (\d+)% del saldo a transporte\. ¿Cuántos lempiras quedan sin asignar\?$/,(a,p,q)=>a*(100-bounded(p))*(100-bounded(q))/10000]
];
export function reconstructPercentage(prompt){
 if(typeof prompt!=='string')throw Error('invalid visible prompt type');
 const matches=rules.map(([pattern,solve])=>({m:pattern.exec(prompt),solve})).filter(x=>x.m);
 if(matches.length!==1)throw Error('unsupported or ambiguous visible prompt');
 const {m,solve}=matches[0],inputs=m.slice(1).map(Number);
 if(!inputs.every(Number.isSafeInteger))throw Error('unsafe visible integer');
 const value=solve(...inputs);
 if(!Number.isFinite(value))throw Error('invalid visible arithmetic');
 return value;
}
export function checkPercentage(q){
 const key=reconstructPercentage(q.prompt);
 if(!Array.isArray(q.options)||q.options.length!==4||Array.from(q.options).some(v=>typeof v!=='string'||!/^[-]?\d+(?:\.\d+)?$/.test(v)))throw Error('invalid numeric options');
 const values=q.options.map(Number);
 if(!values.every(Number.isFinite))throw Error('invalid finite numeric options');
 if(new Set(values).size!==4)throw Error('equivalent options');
 const matches=values.map((v,i)=>Math.abs(v-key)<1e-8?i:-1).filter(i=>i>=0);
 if(matches.length!==1||q.correct!==matches[0])throw Error('incorrect or nonunique key');
 return {id:q.id,key,option_index:matches[0],subcheck:'VISIBLE_NUMERIC_KEY_ONLY',semantic_status:'REVIEW'};
}
