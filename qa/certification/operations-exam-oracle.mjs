// Independent oracle: derive a result only from the visible mathematical
// expression or contextual statement. No generator inputs or stored key.
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n};
const q=(n,d=1n)=>{n=BigInt(n);d=BigInt(d);if(!d)throw Error("zero divisor");if(d<0n){n=-n;d=-d}const g=gcd(n,d);return [n/g,d/g]};
const add=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const neg=a=>q(-a[0],a[1]);
const sub=(a,b)=>add(a,neg(b));
const mul=(a,b)=>q(a[0]*b[0],a[1]*b[1]);
const div=(a,b)=>q(a[0]*b[1],a[1]*b[0]);
const fmt=a=>a[1]===1n?String(a[0]):a.join("/");
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const root=n=>{if(n<0n)throw Error("negative radicand");let lo=0n,hi=n+1n;while(hi-lo>1n){const m=(lo+hi)/2n;if(m*m<=n)lo=m;else hi=m}if(lo*lo!==n)throw Error("nonrational square root");return lo};
export function evaluateVisibleExpression(src,unknown){
 const s=src.replace(/[−–—]/g,"-").replace(/[·⋅*]/g,"×").replace(/\//g,"÷").replace(/\[/g,"(").replace(/\]/g,")").replace(/\s+/g,"");
 const t=s.match(/\d+|[()+\-×÷√□]/g)??[];
 if(!t.length||t.join("")!==s)throw Error("unsupported expression: "+src);
 let p=0;
 const atom=()=>{const c=t[p++];if(c==="("){const v=expr();if(t[p++]!==")")throw Error("missing closing group");return v}
  if(c==="□"){if(unknown===undefined)throw Error("missing unknown");return unknown}
  if(c&&/^\d+$/.test(c))return q(c);throw Error("invalid operand")};
 const unary=()=>{if(t[p]==="-"){p++;return neg(unary())}if(t[p]==="+"){p++;return unary()}if(t[p]==="√"){p++;const v=atom();return q(root(v[0]),root(v[1]))}return atom()};
 const term=()=>{let a=unary();while(t[p]==="×"||t[p]==="÷"){const op=t[p++],b=unary();a=op==="×"?mul(a,b):div(a,b)}return a};
 const expr=()=>{let a=term();while(t[p]==="+"||t[p]==="-"){const op=t[p++],b=term();a=op==="+"?add(a,b):sub(a,b)}return a};
 const v=expr();if(p!==t.length)throw Error("trailing tokens");return v;
}

const fmtValue=v=>v[1]===1n?String(v[0]):v.join('/');
export function solveExamOperation(prompt){
 const p=prompt.replace(/[−–—]/g,'-');let m;
 if((m=/^Calcula (.+)\.$/.exec(p)))return fmtValue(evaluateVisibleExpression(m[1]));
 if((m=/^¿Qué número completa (.+) = (.+)\?$/.exec(p))){
  const target=fmtValue(evaluateVisibleExpression(m[2]));
  // Independent bounded exact substitution, not the options or generator key.
  const matches=[];for(let i=-1000;i<=1000;i++){try{if(fmtValue(evaluateVisibleExpression(m[1],[BigInt(i),1n]))===target)matches.push(i);}catch{/* undefined denominator */}}
  if(matches.length!==1)throw Error('No unique integer solution in audit range');
  return String(matches[0]);
 }
 const patterns=[
 [/^Una cuenta tiene saldo de (-?\d+) lempiras\. Se depositan (\d+) lempiras y se retiran (\d+) lempiras\. ¿Cuál es el saldo final en lempiras\?$/,(a,b,c)=>a+b-c],
 [/^Se empacan (\d+) bolsas con (\d+) fichas cada una y sobran (\d+) fichas\. ¿Cuántas fichas había al inicio\?$/,(a,b,c)=>a*b+c],
 [/^Un tanque contiene (\d+) litros\. Se extraen (\d+) recipientes de (\d+) litros y se agregan (\d+) recipientes de (\d+) litros\. ¿Cuántos litros quedan\?$/,(a,b,c,d,e)=>a-b*c+d*e],
 [/^Se compran (\d+) paquetes de (\d+) unidades; se descartan (\d+) unidades y se reparten las restantes entre (\d+) personas por igual\. ¿Cuántas unidades recibe cada persona\?$/,(a,b,c,d)=>(a*b-c)/d],
 [/^Un inventario termina con (\d+) piezas después de retirar (\d+) grupos de (\d+) piezas y agregar (\d+) grupos de (\d+) piezas\. ¿Cuántas piezas tenía inicialmente\?$/,(a,b,c,d,e)=>a+b*c-d*e],
 [/^Una cooperativa recibe (\d+) cajas de (\d+) cuadernos\. Reserva (\d+) cajas completas, entrega (\d+) cuadernos y reparte el resto entre (\d+) equipos por igual\. ¿Cuántos cuadernos recibe cada equipo\?$/,(a,b,c,d,e)=>(a*b-c*b-d)/e]
 ];
 for(const [rx,fn] of patterns)if((m=rx.exec(p))){const v=fn(...m.slice(1).map(Number));if(!Number.isSafeInteger(v))throw Error('noninteger contextual result');return String(v);}
 throw Error('Estímulo no soportado');
}
export function canonicalExamAnswer(s){return fmtValue(evaluateVisibleExpression(String(s)));}
