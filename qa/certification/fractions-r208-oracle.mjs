// Exact independent rational evaluator from the visible stimulus; no generator imports.
const abs=n=>n<0n?-n:n;
const gcd=(a,b)=>b===0n?abs(a):gcd(b,a%b);
const R=(n,d=1n)=>{n=BigInt(n);d=BigInt(d);if(d===0n)throw Error('zero denominator');const g=gcd(n,d)*(d<0n?-1n:1n);return [n/g,d/g];};
const plus=(a,b)=>R(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const minus=(a,b)=>plus(a,[-b[0],b[1]]);
const mul=(a,b)=>R(a[0]*b[0],a[1]*b[1]);
const div=(a,b)=>R(a[0]*b[1],a[1]*b[0]);
const canon=a=>a[1]===1n?String(a[0]):a[0]+'/'+a[1];
function expression(s){
 const tokens=s.match(/\d+|[()+×÷−/]/g)||[];
 if(tokens.join('')!==s.replace(/\s/g,''))throw Error('unsupported expression');
 let i=0;
 function atom(){if(tokens[i]==='('){i++;const x=sum();if(tokens[i++]!==')')throw Error('missing close');return x;}const n=tokens[i++];if(!/^\d+$/.test(n||''))throw Error('missing operand');if(tokens[i]==='/'){i++;const d=tokens[i++];if(!/^\d+$/.test(d||''))throw Error('missing denominator');return R(n,d);}return R(n);}
 function product(){let x=atom();while(['×','÷'].includes(tokens[i])){const op=tokens[i++],y=atom();x=op==='×'?mul(x,y):div(x,y);}return x;}
 function sum(){let x=product();while(['+','−'].includes(tokens[i])){const op=tokens[i++],y=product();x=op==='+'?plus(x,y):minus(x,y);}return x;}
 const result=sum();if(i!==tokens.length)throw Error('unconsumed expression');return result;
}
// Contextual parts must be within their whole; arithmetic expressions retain their full rational domain.
const part=(n,d)=>{const a=R(n,d);if(BigInt(n)>BigInt(d))throw Error('part exceeds whole');return a;};
export function reconstructFraction(prompt){
 let m;
 if((m=/^Calcula (?:la diferencia )?(.+)\.$/.exec(prompt)))return canon(expression(m[1]));
 if((m=/^Una caja contiene (\d+) fichas y (\d+) son azules\. ¿Qué fracción del total es azul\?$/.exec(prompt)))return canon(part(m[2],m[1]));
 if((m=/^Completa (\d+)\/(\d+) = \?\/(\d+)\. ¿Qué numerador falta\?$/.exec(prompt))){
  if(BigInt(m[3])===0n)throw Error('zero denominator in target');
  return canon(mul(R(m[1],m[2]),R(m[3])));
 }
 if((m=/^Reduce (\d+)\/(\d+) a su mínima expresión\.$/.exec(prompt)))return canon(R(m[1],m[2]));
 if((m=/^¿Qué fracción es mayor: (\d+)\/(\d+) o (\d+)\/(\d+)\?$/.exec(prompt))){const a=R(m[1],m[2]),b=R(m[3],m[4]);const delta=minus(a,b)[0];if(delta===0n)throw Error('equal comparison');return canon(delta>0n?a:b);}
 if((m=/^Una bodega contiene (\d+) sacos\. Se despachan (\d+)\/(\d+) del total\. ¿Cuántos sacos se despachan\?$/.exec(prompt)))return canon(mul(R(m[1]),part(m[2],m[3])));
 if((m=/^Hay (\d+) litros de agua\. Se consume (\d+)\/(\d+) del total y después (\d+)\/(\d+) de lo que queda\. ¿Cuántos litros quedan al final\?$/.exec(prompt)))return canon(mul(mul(R(m[1]),minus(R(1),part(m[2],m[3]))),minus(R(1),part(m[4],m[5]))));
 if((m=/^De un fondo se usa (\d+)\/(\d+) del total y después (\d+)\/(\d+) del saldo\. Quedan L (\d+)\. ¿Cuántos lempiras había inicialmente\?$/.exec(prompt)))return canon(div(R(m[5]),mul(minus(R(1),part(m[1],m[2])),minus(R(1),part(m[3],m[4])))));
 throw Error('unsupported visible prompt');
}
export function checkFraction(q){
 const key=reconstructFraction(q.prompt);
 if(!Array.isArray(q.options)||q.options.length!==4||Array.from(q.options).some(v=>typeof v!=='string'||!/^\d+(?:\/\d+)?$/.test(v)))throw Error('invalid options');
 const values=q.options.map(v=>{const [n,d='1']=v.split('/');return canon(R(n,d));});
 if(new Set(values).size!==4)throw Error('equivalent options');
 const i=values.indexOf(key);if(i<0||q.correct!==i)throw Error('incorrect key');
 // Reduction requires the displayed answer itself to be in lowest terms.
 // Canonicalizing for numeric comparison erases that distinction.
 if(q.prompt.startsWith('Reduce ')){
  const [n,d='1']=q.options[i].split('/');
  if(gcd(BigInt(n),BigInt(d))!==1n)throw Error('answer not in lowest terms');
 }
 return {id:q.id,key,option_index:i,subcheck:'VISIBLE_RATIONAL_KEY_ONLY',semantic_status:'REVIEW'};
}

// R208 only. Parse visible operands, never the ID, family, answer or generator
// parameters. The three predictions are paired with the reviewed feedback.
function fractionErrors(prompt){
 const [a,b,c,d,e,f,g,h]=prompt.match(/\d+/g).map(BigInt);
 const error=(value,reason)=>[canon(value),reason];
 const reciprocal=x=>div(R(1),x);
 if(prompt.startsWith('Una caja'))return [
  error(R(a-b,a),'Contaste las no azules.'),
  error(R(b,a-b),'Comparaste con las no azules.'),
  error(R(a,b),'Invertiste parte y total.')];
 if(prompt.startsWith('Completa')&&c===3n*b)return [
  error(R(a),'No escalaste el numerador.'),
  error(R(a*2n),'Duplicaste en vez de triplicar.'),
  error(R(a*4n),'Cuadruplicaste en vez de triplicar.')];
 if(prompt.startsWith('Reduce')&&gcd(a,b)===6n)return [
  error(R(b,a),'Invertiste la fracción.'),
  error(R(a,b/6n),'Solo dividiste el denominador.'),
  error(R(a/6n,b),'Solo dividiste el numerador.')];
 if(prompt.startsWith('¿Qué fracción')&&b===d&&c>a)return [
  error(R(a,b),'Elegiste el numerador menor.'),
  error(minus(R(c,d),R(a,b)),'Calculaste la diferencia.'),
  error(plus(R(a,b),R(c,d)),'Calculaste la suma.')];
 if(prompt.startsWith('Una bodega')&&b===3n&&c===4n)return [
  error(minus(R(a),mul(R(a),R(b,c))),'Calculaste los restantes.'),
  error(R(a),'Omitiste aplicar la fracción.'),
  error(R(a*b),'Omitiste dividir entre cuatro.')];
 if(prompt.startsWith('Hay ')){
  const first=mul(R(a),R(b,c)),balance=minus(R(a),first);
  return [
   error(minus(balance,mul(R(a),R(d,e))),'Restaste ambas fracciones del total inicial.'),
   error(balance,'Omitiste el segundo consumo.'),
   error(mul(balance,R(d,e)),'Diste solo el segundo consumo.')];
 }
 if(prompt.startsWith('De un fondo'))return [
  error(R(e),'Confundiste saldo con total.'),
  error(div(R(e),minus(R(1),R(a,b))),'Solo recuperaste una de las etapas.'),
  error(mul(R(e),R(3)),'Supusiste que el saldo era un tercio.')];
 const pattern=prompt.replace(/\d+/g,'#');
 const x=R(a,b),y=R(c,d);
 switch(pattern){
 case 'Calcula #/# + #/#.':
  return b===d?[
   error(R(a+c,b+d),'Sumaste los denominadores.'),
   error(R(a*c,b),'Multiplicaste los numeradores.'),
   error(R(abs(a-c),b),'Restaste los numeradores.')]:[
   error(R(a+c,b+d),'Sumaste los denominadores.'),
   error(R(a+c,b*d),'No ajustaste los numeradores.'),
   error(R(a+c,b),'Sumaste los numeradores y conservaste solo el primer denominador.')];
 case 'Calcula #/# − #/#.':return [
  error(R(a-c,b),'Restaste sin igualar denominadores.'),
  error(R(a-c,b*d),'No ajustaste numeradores.'),
  error(plus(x,y),'Sumaste en vez de restar.')];
 case 'Calcula #/# × #/#.':return [
  error(R(a+c,b+d),'Sumaste términos.'),
  error(R(a*c,b+d),'Sumaste los denominadores.'),
  error(reciprocal(mul(x,y)),'Invertiste el resultado.')];
 case 'Calcula #/# ÷ #/#.':
  if(c!==3n||d!==5n)break;
  return [
   error(mul(x,y),'Multiplicaste sin invertir el divisor.'),
   error(x,'Multiplicaste por 5/5 en lugar de usar el recíproco 5/3.'),
   error(mul(x,R(c)),'Multiplicaste por 3 y omitiste el denominador del factor.')];
 case 'Calcula (#/# + #/#) × #/#.':
  if(e!==2n||f!==3n)break;
  return [
   error(plus(x,y),'Omitiste multiplicar por 2/3.'),
   error(mul(R(a+c,b+d),R(e,f)),'Sumaste los denominadores.'),
   error(div(plus(x,y),R(e,f)),'Invertiste el factor 2/3.')];
 case 'Calcula (#/# − #/#) ÷ #/#.':
  if(e!==2n||f!==5n)break;
  return [
   error(mul(minus(x,y),R(e,f)),'Multiplicaste por 2/5.'),
   error(minus(x,y),'Omitiste la división final.'),
   error(div(plus(x,y),R(e,f)),'Sumaste en vez de restar.')];
 case 'Calcula (#/# × #/#) − (#/# × #/#).':
  if(d!==5n||h!==5n)break;
  return [
   error(plus(mul(x,y),mul(R(e,f),R(g,h))),'Sumaste los productos.'),
   error(minus(mul(x,R(c)),mul(R(e,f),R(g))),'Omitiste el denominador cinco.'),
   error(mul(x,y),'Omitiste el segundo producto.')];
 }
 throw Error('unreviewed visible family');
}

export function inspectFractionCausal(q){
 const {key,option_index}=checkFraction(q);
 const errors=fractionErrors(q.prompt);
 const wrong=errors.map(([value])=>value);
 if(new Set([key,...wrong]).size!==4)throw Error('misconception collision');
 if(q.options[option_index]!==key||typeof q.explanation!=='string'||
    !q.explanation.endsWith(' Resultado: '+key+'.')||
    q.optionExplanations?.[option_index]!==q.explanation||
    Object.keys(q.optionExplanations).length!==4)throw Error('correct feedback');
 for(const [value,reason] of errors){
  const index=q.options.indexOf(value);
  if(index<0||q.optionExplanations[index]!==reason+' '+q.explanation)
   throw Error('wrong feedback not causal '+q.id+' '+value);
 }
 return {id:q.id,key,wrong,subcheck:'VISIBLE_MISCONCEPTION_RESULTS_AND_FEEDBACK_ALIGNMENT',semantic_status:'REVIEW'};
}
