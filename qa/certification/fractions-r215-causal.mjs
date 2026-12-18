// Independent reconstruction of misconception results from visible text only.
// No import of the candidate generator. No semantic PASS or activation.
import {checkFraction} from './fractions-r208-oracle.mjs';
const gcd=(a,b)=>b===0n?(a<0n?-a:a):gcd(b,a%b);
const f=(a,b=1n)=>{a=BigInt(a);b=BigInt(b);if(!b)throw Error('zero denominator');const g=gcd(a,b);return b/g===1n?String(a/g):a/g+'/'+b/g;};
const need=(ok,m)=>{if(!ok)throw Error(m);};
const d=(value,reason)=>({value,reason});
const families=[
 [/^Una caja contiene (\d+) fichas y (\d+) son azules\. ¿Qué fracción del total es azul\?$/,(t,a)=>[d(f(t-a,t),'Contaste las no azules.'),d(f(a,t-a),'Comparaste con las no azules.'),d(f(t,a),'Invertiste parte y total.')]],
 [/^Completa (\d+)\/(\d+) = \?\/(\d+)\. ¿Qué numerador falta\?$/,(a,b,c)=>{need(c===3n*b,'scale');return [d(f(a),'No escalaste el numerador.'),d(f(2n*a),'Duplicaste en vez de triplicar.'),d(f(4n*a),'Cuadruplicaste en vez de triplicar.')];}],
 [/^Reduce (\d+)\/(\d+) a su mínima expresión\.$/,(a,b)=>{const g=gcd(a,b);need(g===6n,'simplification family');return [d(f(b,a),'Invertiste la fracción.'),d(a+'/'+b/g,'Solo dividiste el denominador.'),d(a/g+'/'+b,'Solo dividiste el numerador.')];}],
 [/^Calcula (\d+)\/(\d+) \+ (\d+)\/\2\.$/,(a,b,c)=>[d(f(a+c,2n*b),'Sumaste los denominadores.'),d(f(a*c,b),'Multiplicaste los numeradores.'),d(f(c-a,b),'Restaste los numeradores.')]],
 [/^Dos fracciones del mismo entero: (\d+)\/(\d+) y (\d+)\/\2\. ¿Qué afirmación es correcta\?$/,(a,b,c)=>{need(c>a,'comparison family');const x=a+'/'+b,y=c+'/'+b;return [d(x+' es mayor que '+y,'Elegiste el numerador menor.'),d(x+' y '+y+' son iguales','Supusiste que el mismo denominador implica el mismo valor.'),d('No se puede saber sin conocer el tamaño del entero','Las dos fracciones son del mismo entero.')];}],
 [/^Calcula (\d+)\/(\d+) \+ (\d+)\/(\d+)\.$/,(a,b,c,e)=>{need(b!==e,'heterogeneous family');return [d(f(a+c,b+e),'Sumaste los denominadores.'),d(f(a+c,b*e),'No ajustaste los numeradores.'),d(f(a+c,b),'Sumaste los numeradores y conservaste solo el primer denominador.')];}],
 [/^Calcula (\d+)\/(\d+) − (\d+)\/(\d+)\.$/,(a,b,c,e)=>[d(f(a-c,b),'Restaste sin igualar denominadores.'),d(f(a-c,b*e),'No ajustaste numeradores.'),d(f(a*e+c*b,b*e),'Sumaste en vez de restar.')]],
 [/^Calcula (\d+)\/(\d+) × (\d+)\/(\d+)\.$/,(a,b,c,e)=>[d(f(a+c,b+e),'Sumaste términos.'),d(f(a*c,b+e),'Sumaste los denominadores.'),d(f(b*e,a*c),'Invertiste el resultado.')]],
 [/^Calcula (\d+)\/(\d+) ÷ (\d+)\/(\d+)\.$/,(a,b,c,e)=>{need(c===3n&&e===5n,'division family');return [d(f(a*c,b*e),'Multiplicaste sin invertir el divisor.'),d(f(a*e,b*e),'Multiplicaste por 5/5 en lugar de usar el recíproco 5/3.'),d(f(a*c,b),'Multiplicaste por 3 y omitiste el denominador del factor.')];}],
 [/^Una bodega contiene (\d+) sacos\. Se despachan (\d+)\/(\d+) del total\. ¿Cuántos sacos se despachan\?$/,(t,a,b)=>[d(f(t*(b-a),b),'Calculaste los restantes.'),d(f(t),'Omitiste aplicar la fracción.'),d(f(t*a),'Omitiste dividir entre cuatro.')]],
 [/^Calcula \((\d+)\/(\d+) \+ (\d+)\/(\d+)\) × (\d+)\/(\d+)\.$/,(a,b,c,e,g,h)=>[d(f(a*e+c*b,b*e),'Omitiste multiplicar por 2/3.'),d(f((a+c)*g,(b+e)*h),'Sumaste los denominadores.'),d(f((a*e+c*b)*h,b*e*g),'Invertiste el factor 2/3.')]],
 [/^Calcula \((\d+)\/(\d+) − (\d+)\/\2\) ÷ (\d+)\/(\d+)\.$/,(a,b,c,g,h)=>[d(f((a-c)*g,b*h),'Multiplicaste por 2/5.'),d(f(a-c,b),'Omitiste la división final.'),d(f((a+c)*h,b*g),'Sumaste en vez de restar.')]],
 [/^Hay (\d+) litros de agua\. Se consume (\d+)\/(\d+) del total y después (\d+)\/(\d+) de lo que queda\. ¿Cuántos litros quedan al final\?$/,(t,a,b,c,e)=>[d(f(t*(b*e-a*e-c*b),b*e),'Restaste ambas fracciones del total inicial.'),d(f(t*(b-a),b),'Omitiste el segundo consumo.'),d(f(t*(b-a)*c,b*e),'Diste solo el segundo consumo.')]],
 [/^De un fondo se usa (\d+)\/(\d+) del total y después (\d+)\/(\d+) del saldo\. Quedan L (\d+)\. ¿Cuántos lempiras había inicialmente\?$/,(a,b,c,e,t)=>[d(f(t),'Confundiste saldo con total.'),d(f(t*b,b-a),'Solo recuperaste una de las etapas.'),d(f(3n*t),'Supusiste que el saldo era un tercio.')]],
 [/^Calcula \((\d+)\/(\d+) × (\d+)\/(\d+)\) − \((\d+)\/\2 × (\d+)\/\4\)\.$/,(a,b,c,e,g,h)=>[d(f(a*c+g*h,b*e),'Sumaste los productos.'),d(f(a*c-g*h,b),'Omitiste el denominador cinco.'),d(f(a*c,b*e),'Omitiste el segundo producto.')]]
];
// Exact editorial witnesses for R208. Reconstruct intermediate values
// from the visible operands, independently of the supplied answer text.
const reasoning=[
 ()=>'Divide la parte azul entre el total.',
 ()=>'Multiplica ambos términos por tres.',
 ()=>'Divide ambos términos entre su máximo común divisor, seis.',
 ()=>'Suma los numeradores y conserva el denominador común.',
 ()=>'Con el mismo entero y el mismo denominador, las partes tienen igual tamaño; es mayor la fracción que toma más partes.',
 (a,b,c,e)=>`Convierte al denominador común ${b*e} y suma.`,
 ()=>'Convierte al denominador común y resta los numeradores ajustados.',
 ()=>'Multiplica los numeradores y los denominadores por separado.',
 (a,b,c,e)=>`Multiplica por el recíproco ${e}/${c}.`,
 (t,a,b)=>{need(a===3n&&b===4n,'dispatch fraction');return 'Divide entre cuatro y multiplica por tres.';},
 (a,b,c,e,g,h)=>{need(g===2n&&h===3n,'product factor');return 'Resuelve la suma con denominador común; multiplica por 2/3.';},
 (a,b,c,g,h)=>{need(g===2n&&h===5n,'division factor');return `La resta da ${a-c}/${b}; multiplica por ${h}/${g}.`;},
 (t,a,b,c,e)=>{need(2n*(b-a)*(e-c)===b*e,'retained half');return `Conserva ${b-a}/${b} del total y luego ${e-c}/${e} del saldo: queda la mitad.`;},
 (a,b,c,e)=>{need(2n*(b-a)*(e-c)===b*e,'original double');return `Se conserva (${b-a}/${b})×(${e-c}/${e})=1/2; duplica el saldo.`;},
 (a,b,c,e)=>{need(e===5n,'second denominator');return 'Multiplica por separado, resta sobre el denominador común y simplifica.';}
];
export function inspectFractionCausal(q){
 const key=checkFraction(q);
 // Prefer the equal-denominator special case over the generic sum.
 const matches=families.map(([re,solve],i)=>({m:re.exec(q.prompt),solve,i})).filter(x=>x.m&&!(x.i===5&&x.m[2]===x.m[4]));
 need(matches.length===1,'unreviewed visible family '+q.id);
 const {m,solve,i}=matches[0],wrong=solve(...m.slice(1).map(BigInt));
 need(new Set(wrong.map(r=>r.value)).size===3&&!wrong.some(r=>r.value===key.key),'misconception collision '+q.id);
 const suffix=' Resultado: '+key.key+'.';
 const expected=reasoning[i](...m.slice(1).map(BigInt))+suffix;
 need(q.explanation===expected&&q.wrongExplanation===expected,'unverified reasoning '+q.id);
 need(Object.keys(q.optionExplanations).length===4&&q.optionExplanations[q.correct]===expected,'correct feedback '+q.id);
 for(const r of wrong){
  const index=q.options.indexOf(r.value);
  need(index>=0&&index!==q.correct,'wrong option not reconstructed '+q.id);
  need(q.optionExplanations[index]===r.reason+' '+expected,'wrong feedback not causal '+q.id);
 }
 return {id:q.id,family:i,key:key.key,wrong,subcheck:'VISIBLE_MISCONCEPTION_RESULTS_AND_FEEDBACK_ALIGNMENT',semantic_status:'REVIEW'};
}
