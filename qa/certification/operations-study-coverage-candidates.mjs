// ADM C09: candidate-only, separate from production. Preserve historical ledger and 105 retained positions; no new PASS.
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a||1}
function fr(n,d=1){if(d===0)throw Error("zero denominator");if(d<0){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;return (d===1?String(n):n+"/"+d).replace("-","−")}
function make(level,objective,k){
 const p=k+1;let prompt,correct,wrong,solution,bridge,family;
 if(objective==="OP-02"){
  if(level==="basico"){
   const a=8+p,b=23+2*p;prompt=`Una papelería vende ${a} cuadernos a L ${b} cada uno. ¿Cuál es el costo total en lempiras?`;correct=fr(a*b);
   solution=`Cada cuaderno cuesta L ${b}. Hay ${a} cuadernos: ${a} × ${b} = ${correct} lempiras.`;
   wrong=[[fr(a+b),"Sumaste la cantidad de cuadernos y el precio unitario; son magnitudes distintas."],[fr(b-a),"Restaste la cantidad al precio; se necesita el precio de todos los cuadernos."],[fr(a*(b-1)),"Usaste un precio unitario un lempira menor que el indicado."]];bridge=["OP-02","A19"];family="costo-unidades";
  }else if(level==="intermedio"){
   const a=12+p,b=35+2*p,c=4+p,d=19+p;prompt=`Un pedido incluye ${a} artículos de L ${b} cada uno. Se descuentan L ${c} por artículo y se cobra L ${d} de envío una sola vez. ¿Cuánto se paga en total?`;correct=fr(a*(b-c)+d);
   solution=`El precio por artículo es ${b} − ${c} = ${b-c}; el envío se suma una vez. Total: ${a} × ${b-c} + ${d} = ${correct}.`;
   wrong=[[fr(a*b-c+d),"Aplicaste el descuento una sola vez, aunque corresponde a cada artículo."],[fr(a*(b-c)),"Omitiste el envío."],[fr(a*(b-c+d)),"Cargaste el envío a cada artículo; solo se cobra una vez."]];bridge=["OP-02","A4","A10"];family="descuento-envio";
  }else{
   const a=23+p,b=12+p,c=3+p,d=17+p,e=10+p,f=5+p,A=a*(b-c)+d,B=a*e+f;prompt=`Para imprimir ${a} folletos, el taller A cobra L ${b} por folleto con descuento de L ${c} por unidad y un cargo fijo de L ${d}. El taller B cobra L ${e} por folleto y L ${f} de cargo fijo. ¿Cuál es el costo de B menos el de A, en lempiras?`;correct=fr(B-A);
   solution=`A: ${a} × (${b} − ${c}) + ${d} = ${A}. B: ${a} × ${e} + ${f} = ${B}. B menos A: ${B} − ${A} = ${correct}.`;
   wrong=[[fr(B-(a*b+d)),"Ignoraste el descuento por unidad de A."],[fr(A-B),"Invertiste el orden solicitado de la diferencia."],[fr(a*(e-b+c)),"Comparaste solo costos variables, sin los cargos fijos."]];bridge=["OP-02","A10","A17"];family="comparacion-descuento";
  }
 }else if(objective==="OP-03"){
  if(level==="basico"){
   const a=17+p,b=6+p,c=2+p;prompt=`¿Qué número completa la igualdad ${a} × (${b} + ${c}) = ${a} × ${b} + □?`;correct=fr(a*c);
   solution=`La distributividad multiplica ambos sumandos por ${a}. El término faltante es ${a} × ${c} = ${correct}.`;
   wrong=[[fr(c),"Conservaste el segundo sumando sin multiplicarlo por el factor."],[fr(a*b),"Repetiste el primer producto."],[fr(a*(b+c)),"Usaste el valor completo del miembro izquierdo, sin descontar el producto ya presente."]];bridge=["OP-03","A5"];family="termino-distributivo";
  }else if(level==="intermedio"){
   const a=13+p,b=8+p,c=19+2*p;prompt=`Completa la igualdad ${a} × ${b} + ${a} × □ = ${a} × ${c}.`;correct=fr(c-b);
   solution=`Extrae ${a}, que no es cero, o divide ambos miembros por él: ${b} + □ = ${c}. Entonces □ = ${c} − ${b} = ${correct}.`;
   wrong=[[fr(c+b),"Sumaste el término conocido en vez de restarlo al aislar la incógnita."],[fr(c),"Ignoraste el primer sumando."],[fr(a*(c-b)),"Calculaste la diferencia de productos, pero no dividiste entre el factor común."]];bridge=["OP-03","A14","A16"];family="factor-igualdad";
  }else{
   const a=9+p,b=3+p,c=4+p,d=3+p,x=7+2*p,e=(a-d)*x+a*b-c;prompt=`¿Qué número completa ${a} × (□ + ${b}) − ${c} = ${d} × □ + ${e}?`;correct=fr(x);
   solution=`Distribuye: ${a} × □ + ${a*b} − ${c} = ${d} × □ + ${e}. Agrupa: ${a-d} × □ = ${e-a*b+c}; divide entre ${a-d}: □ = ${correct}. Comprueba sustituyendo en ambos miembros.`;
   wrong=[[fr(e-a*b-c,a-d),"Al trasladar la resta exterior, restaste de nuevo su magnitud en vez de sumarla."],[fr(e-a*b+c),"Aislaste el producto, pero olvidaste dividir entre el coeficiente."],[fr(e),"Tomaste el término independiente del segundo miembro como incógnita."]];bridge=["OP-03","A21-R5","A23-R5"];family="igualdad-dos-miembros";
  }
 }else{
  if(level==="basico"){
   const n=6+p,d=17+2*p,m=2+p;prompt=`Calcula √(${n*n}/${d*d}) + ${m}/${d}. Expresa el resultado simplificado.`;correct=fr(n+m,d);
   solution=`La raíz principal es ${n}/${d}, no negativa. Suma numeradores de igual denominador: (${n} + ${m})/${d} = ${correct}.`;
   wrong=[[fr(m-n,d),"Elegiste la raíz negativa en vez de la principal."],[fr(n,d),"Omitiste el segundo sumando."],[fr(n+m,2*d),"Sumaste los denominadores aunque las unidades fraccionarias son iguales."]];bridge=["OP-04","A6"];family="raiz-suma-fraccion";
  }else if(level==="intermedio"){
   const n=11+p,d=29+2*p,m=3+p,t=3+p;prompt=`Calcula (√(${n*n}/${d*d}) − ${m}/${d}) × ${t}. Expresa el resultado simplificado.`;correct=fr((n-m)*t,d);
   solution=`La raíz principal es ${n}/${d}. La diferencia vale (${n} − ${m})/${d}. Multiplica todo el grupo por ${t}: ${correct}.`;
   wrong=[[fr(n-m,d),"Omitiste el factor exterior."],[fr((-n-m)*t,d),"Usaste la raíz negativa."],[fr(n*t-m,d),"Multiplicaste solo el primer término; el factor afecta a toda la diferencia."]];bridge=["OP-04","A6","A9","A20"];family="raiz-diferencia-producto";
  }else{
   const n=15+p,d=31+2*p,m=2+p,t=4+p;prompt=`Calcula √(${n*n}/${d*d}) ÷ (${t}/${d}) − √(${m*m}/${d*d}). Expresa el resultado simplificado.`;correct=fr(n*d-m*t,t*d);
   solution=`Las raíces principales son ${n}/${d} y ${m}/${d}. Divide multiplicando por el recíproco: (${n}/${d}) × (${d}/${t}) = ${fr(n,t)}. Resta ${m}/${d}: ${correct}.`;
   wrong=[[fr(t*d-m*n,n*d),"Invertiste el cociente de las dos primeras fracciones."],[fr(n,t),"Omitiste la resta de la segunda raíz."],[fr(n*d+m*t,t*d),"Sumaste la segunda raíz en vez de restarla."]];bridge=["OP-04","A9","A20"];family="raices-cociente";
  }
 }
 const choices=[correct,...wrong.map(x=>x[0])];if(new Set(choices).size!==4)throw Error("duplicate choices "+level+objective+k);
 const offset=(k+Number(objective.slice(-1))+["basico","intermedio","avanzado"].indexOf(level))%4,order=[0,1,2,3].map(x=>(x+offset)%4);
 return {id:`adm-study-op-c09-${level}-${objective.toLowerCase()}-${k+1}`,area:"matematicas",topic:"Aritmética",subtopic:"Operaciones",level,objective,familyId:"study-c09-"+family,bankRole:"estudio",prompt,options:order.map(i=>choices[i]),correct:order.indexOf(0),explanation:solution,wrongExplanation:solution,optionExplanations:Object.fromEntries(order.map((i,j)=>[j,i===0?solution:wrong[i-1][1]+" "+solution])),source:"Autoría ADM; objetivo de MAT-ARIT-01-R4/R5, guía PRE-U UNAH 2026 p. impresa 6 y anclas de Operaciones ya revisadas; calibración cualitativa.",anchorPrintedPage:6,bankVersion:5,candidateOnly:true,reviewStatus:"REVIEW",variationClass:k===0?"ORIGINAL_DESIGN_CANDIDATE":"CONSOLIDACION_PARAMETRICA",reasoningDepth:level==="basico"?"recognition":level==="intermedio"?"applied":"multi-step",repasoBridge:bridge};
}
export const operationsStudyCoverageCandidates=["basico","intermedio","avanzado"].flatMap(l=>["OP-02","OP-03","OP-04"].flatMap(o=>Array.from({length:5},(_,k)=>make(l,o,k))));
