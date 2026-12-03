// Independent visible-stimulus reconstruction. No generator, metadata, key or
// explanation is used to calculate the correct result and the three error paths.
function format(n,d=1){
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)throw Error('invalid rational');
 let g=1;for(let i=2;i<=Math.min(Math.abs(n),d);i++)if(n%i===0&&d%i===0)g=i;
 if(n===0)return '0';
 return (d/g===1?String(n/g):n/g+'/'+d/g).replace('-','−');
}
function parsed(s,re){const m=re.exec(s);return m&&m.slice(1).map(Number)}
function root(x){const n=Math.sqrt(x);if(!Number.isInteger(n)||n<=0)throw Error('non-exact positive square');return n}
export function reconstructStudyCoverage(prompt){
 let m;
 if(m=parsed(prompt,/^Una papelería vende (\d+) cuadernos a L (\d+) cada uno\. ¿Cuál es el costo total en lempiras\?$/)){
  const [count,price]=m;return {objective:'OP-02',level:'basico',correct:format(count*price),errors:[format(count+price),format(price-count),format(count*(price-1))],bridges:['OP-02','A19']};
 }
 if(m=parsed(prompt,/^Un pedido incluye (\d+) artículos de L (\d+) cada uno\. Se descuentan L (\d+) por artículo y se cobra L (\d+) de envío una sola vez\. ¿Cuánto se paga en total\?$/)){
  const [count,price,discount,shipping]=m,total=count*price-count*discount+shipping;
  return {objective:'OP-02',level:'intermedio',correct:format(total),errors:[format(total+discount*(count-1)),format(total-shipping),format(total+shipping*(count-1))],bridges:['OP-02','A4','A10']};
 }
 if(m=parsed(prompt,/^Para imprimir (\d+) folletos, el taller A cobra L (\d+) por folleto con descuento de L (\d+) por unidad y un cargo fijo de L (\d+)\. El taller B cobra L (\d+) por folleto y L (\d+) de cargo fijo\. ¿Cuál es el costo de B menos el de A, en lempiras\?$/)){
  const [count,price,discount,fixed,otherPrice,otherFixed]=m,variable=count*(otherPrice-price+discount),difference=variable+otherFixed-fixed;
  return {objective:'OP-02',level:'avanzado',correct:format(difference),errors:[format(difference-count*discount),format(-difference),format(variable)],bridges:['OP-02','A10','A17']};
 }
 if(m=parsed(prompt,/^¿Qué número completa la igualdad (\d+) × \((\d+) \+ (\d+)\) = (\d+) × (\d+) \+ □\?$/)){
  const [factor,first,second,rightFactor,rightFirst]=m;
  if(factor!==rightFactor||first!==rightFirst)throw Error('unexpected equality family');
  const left=factor*(first+second),right=rightFactor*rightFirst;
  return {objective:'OP-03',level:'basico',correct:format(left-right),errors:[format(second),format(right),format(left)],bridges:['OP-03','A5']};
 }
 if(m=parsed(prompt,/^Completa la igualdad (\d+) × (\d+) \+ (\d+) × □ = (\d+) × (\d+)\.$/)){
  const [a,b,c,d,e]=m;if(a!==c||a!==d||c===0)throw Error('factor mismatch');
  return {objective:'OP-03',level:'intermedio',correct:format(d*e-a*b,c),errors:[format(e+b),format(e),format(d*e-a*b)],bridges:['OP-03','A14','A16']};
 }
 if(m=parsed(prompt,/^¿Qué número completa (\d+) × \(□ \+ (\d+)\) − (\d+) = (\d+) × □ \+ (\d+)\?$/)){
  const [a,b,c,d,e]=m;if(a<=d)throw Error('nonunique or unsupported equality');
  // Independent substitution search, not the generator's constructed x.
  const matches=Array.from({length:1000},(_,i)=>i).filter(x=>a*(x+b)-c===d*x+e);
  if(matches.length!==1)throw Error('unique integer solution not found');
  return {objective:'OP-03',level:'avanzado',correct:format(matches[0]),errors:[format(e-a*b-c,a-d),format((a-d)*matches[0]),format(e)],bridges:['OP-03','A21-R5','A23-R5']};
 }
 if(m=parsed(prompt,/^Calcula √\((\d+)\/(\d+)\) \+ (\d+)\/(\d+)\. Expresa el resultado simplificado\.$/)){
  const [a,b,c,d]=m,n=root(a),den=root(b);if(den!==d)throw Error('unit mismatch');
  return {objective:'OP-04',level:'basico',correct:format(n*d+c*den,den*d),errors:[format(c-n,d),format(n,den),format(n+c,den+d)],bridges:['OP-04','A6']};
 }
 if(m=parsed(prompt,/^Calcula \(√\((\d+)\/(\d+)\) − (\d+)\/(\d+)\) × (\d+)\. Expresa el resultado simplificado\.$/)){
  const [a,b,c,d,t]=m,n=root(a),den=root(b);if(den!==d)throw Error('unit mismatch');
  return {objective:'OP-04',level:'intermedio',correct:format(t*(n*d-c*den),den*d),errors:[format(n-c,d),format(-t*(n+c),d),format(t*n-c,d)],bridges:['OP-04','A6','A9','A20']};
 }
 if(m=parsed(prompt,/^Calcula √\((\d+)\/(\d+)\) ÷ \((\d+)\/(\d+)\) − √\((\d+)\/(\d+)\)\. Expresa el resultado simplificado\.$/)){
  const [a,b,c,d,e,f]=m,n=root(a),den=root(b),other=root(e),otherDen=root(f);
  if(!c||den!==d||den!==otherDen)throw Error('unit mismatch');
  return {objective:'OP-04',level:'avanzado',correct:format(n*d*otherDen-other*den*c,den*c*otherDen),errors:[format(c*d-other*n,n*d),format(n,c),format(n*d+other*c,c*d)],bridges:['OP-04','A9','A20']};
 }
 throw Error('unsupported visible stimulus');
}
export function verifyStudyCoverageCandidate(q){
 const x=reconstructStudyCoverage(q.prompt);
 if(q.objective!==x.objective||q.level!==x.level||q.bankRole!=='estudio'||q.candidateOnly!==true||q.reviewStatus!=='REVIEW'||JSON.stringify(q.repasoBridge)!==JSON.stringify(x.bridges))throw Error('candidate scope or bridge mismatch');
 if(q.options.length!==4||new Set(q.options).size!==4||q.options[q.correct]!==x.correct||x.errors.some(v=>!q.options.includes(v))||x.errors.includes(x.correct))throw Error('independent option mismatch');
 if(q.optionExplanations[q.correct]!==q.explanation||q.options.some((v,i)=>typeof q.optionExplanations[i]!=='string'||!q.optionExplanations[i].endsWith(q.explanation)||(i!==q.correct&&q.optionExplanations[i]===q.explanation)))throw Error('incomplete causal feedback');
 return {id:q.id,objective:x.objective,level:x.level,subcheck:'B_VISIBLE_EXACT_RECONSTRUCTION',correct_and_errors:4,bridges:x.bridges,semantic_status:'REVIEW',new_pass:0};
}
