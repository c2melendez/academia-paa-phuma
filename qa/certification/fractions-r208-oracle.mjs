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
 if((m=/^Completa (\d+)\/(\d+) = \?\/(\d+)\. ¿Qué numerador falta\?$/.exec(prompt)))return canon(mul(R(m[1],m[2]),R(m[3])));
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
 return {id:q.id,key,option_index:i,subcheck:'VISIBLE_RATIONAL_KEY_ONLY',semantic_status:'REVIEW'};
}
