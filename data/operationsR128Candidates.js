// ADM v1.4: five meaningful operation families per level, ten parameter variants
// each. Independent Sim authorship; candidate-only pending A-H and bilateral review.
// Existing designs (signed numbers, precedence, groups, equal-priority division,
// combined operations) are reused as consolidation, not claimed as 150 originals.
const levels=['basico','intermedio','avanzado'];
const families=['signos','prioridad','agrupacion','division','combinadas'];
const fmt=n=>String(n).replace('-','−');
const row=(level,j,k)=>{
 const a=71+7*k,b=12+k,c=3+(k%5),d=9+k,e=2+(k%3),f=11+k;
 let expr,key,wrong,rule;
 if(level==='basico'){
  const x=41+3*k,y=12+k,z=3+k;
  if(j===0){expr='−'+x+' + '+y;key=-x+y;wrong=[[x+y,x+' + '+y,'Se ignoró el signo negativo inicial.'],[x-y,x+' − '+y,'Se invirtió el signo de la diferencia.'],[-x-y,'−'+x+' − '+y,'Se restó el aumento en lugar de sumarlo.']];rule='Suma enteros de signos opuestos: resta magnitudes y conserva el signo de la mayor.';}
  if(j===1){expr=x+' − '+y;key=x-y;wrong=[[x+y,x+' + '+y,'Se sumó en lugar de restar.'],[y-x,y+' − '+x,'Se invirtió el orden de la resta.'],[x,String(x),'Se omitió el sustraendo.']];rule='La resta quita el segundo número del primero.';}
  if(j===2){expr=x+' × '+z;key=x*z;wrong=[[x+z,x+' + '+z,'Se sumaron los factores en lugar de multiplicarlos.'],[x*(z-1),x+' × '+(z-1),'Se contó un grupo menos.'],[x*(z+1),x+' × '+(z+1),'Se contó un grupo de más.']];rule='Multiplica la cantidad de cada grupo por el número de grupos.';}
  if(j===3){const n=x*z;expr=n+' ÷ '+z;key=x;wrong=[[n-z,n+' − '+z,'Se restó el divisor en lugar de repartir.'],[n*z,n+' × '+z,'Se multiplicó por el divisor en vez de dividir.'],[x+1,String(x+1),'Se aumentó el cociente en una unidad; al multiplicarlo por el divisor se excede el dividendo.']];rule='Busca el cociente que multiplicado por el divisor recupera el dividendo.';}
  if(j===4){expr=x+' + '+y;key=x+y;wrong=[[x-y,x+' − '+y,'Se restó el segundo sumando.'],[y-x,y+' − '+x,'Se invirtió y restó en vez de sumar.'],[x,String(x),'Se omitió el segundo sumando.']];rule='Suma los dos valores positivos.';}
 }else if(level==='intermedio'){
  if(j===0){expr='−'+a+' − (−'+b+') + '+c;key=-a+b+c;wrong=[[-a-b+c,'−'+a+' − '+b+' + '+c,'Se restó la magnitud en vez de restar el número negativo.'],[a+b+c,a+' + '+b+' + '+c,'Se ignoró el signo inicial.'],[-a+b-c,'−'+a+' + '+b+' − '+c,'Se restó el último sumando.']];rule='Restar un negativo equivale a sumar su opuesto; después suma el último término.';}
  if(j===1){expr=a+' + '+b+' × '+c;key=a+b*c;wrong=[[(a+b)*c,'('+a+' + '+b+') × '+c,'Se sumó antes de multiplicar.'],[a+b+c,a+' + '+b+' + '+c,'Se sustituyó el producto por suma.'],[b*c,b+' × '+c,'Se omitió el primer sumando.']];rule='La multiplicación precede a la suma.';}
  if(j===2){expr=a+' × ('+b+' + '+c+')';key=a*(b+c);wrong=[[a*b+c,a+' × '+b+' + '+c,'Se multiplicó solo el primer término del grupo.'],[a+b+c,a+' + '+b+' + '+c,'Se sustituyó el producto por suma.'],[a*c,a+' × '+c,'Se omitió el primer sumando del grupo.']];rule='Resuelve el paréntesis completo antes de multiplicar.';}
  if(j===3){const n=a*b;expr=n+' ÷ '+b+' × '+c;key=a*c;wrong=[[a,n+' ÷ '+b,'Se omitió la multiplicación final.'],[a+c,n+' ÷ '+b+' + '+c,'Se sumó el último factor.'],[a*(c+1),n+' ÷ '+b+' × '+(c+1),'Se usó un factor una unidad mayor.']];rule='Multiplicación y división tienen igual prioridad y se evalúan de izquierda a derecha.';}
  if(j===4){expr=a+' − '+b+' × '+c;key=a-b*c;wrong=[[(a-b)*c,'('+a+' − '+b+') × '+c,'Se restó antes de multiplicar.'],[a+b*c,a+' + '+b+' × '+c,'Se sumó el producto que debía restarse.'],[a-b-c,a+' − '+b+' − '+c,'Se sustituyó el producto por dos restas.']];rule='Calcula primero el producto; después réstalo del primer valor.';}
 }else{
  const A=181+13*k,B=24+2*k,C=8+k,D=13+k,E=3+(k%4),F=19+k;
  if(j===0){expr='−'+A+' × ('+B+' − '+C+') + '+D;key=-A*(B-C)+D;wrong=[[A*(B-C)+D,A+' × ('+B+' − '+C+') + '+D,'Se omitió el signo negativo del factor.'],[-A*B-C+D,'−'+A+' × '+B+' − '+C+' + '+D,'No se distribuyó el factor a la resta interna.'],[-A*(B-C)-D,'−'+A+' × ('+B+' − '+C+') − '+D,'Se restó el último sumando.']];rule='Evalúa el grupo, multiplica por el factor negativo y suma el término final.';}
  if(j===1){expr=A+' − ('+B+' − '+C+' × ('+D+' + '+E+'))';key=A-B+C*(D+E);wrong=[[A-B-C*(D+E),A+' − '+B+' − '+C+' × ('+D+' + '+E+')','Se mantuvo negativo el producto al quitar la resta exterior.'],[A+B-C*(D+E),A+' + '+B+' − '+C+' × ('+D+' + '+E+')','Se sumó el primer término del grupo y restó el producto.'],[A-B+C*D+E,A+' − '+B+' + '+C+' × '+D+' + '+E,'Se multiplicó solo el primer sumando interior.']];rule='Resuelve grupo interior y producto; la resta exterior invierte ambos términos del grupo.';}
  if(j===2){expr=A+' × ('+B+' + '+C+') − '+D+' × '+E;key=A*(B+C)-D*E;wrong=[[A*B+C-D*E,A+' × '+B+' + '+C+' − '+D+' × '+E,'Se dejó el segundo sumando fuera del producto.'],[A*(B+C)+D*E,A+' × ('+B+' + '+C+') + '+D+' × '+E,'Se sumó el producto final en vez de restarlo.'],[A*(B+C),A+' × ('+B+' + '+C+')','Se omitió el segundo producto.']];rule='Resuelve el grupo y ambos productos antes de restarlos.';}
  if(j===3){const N=A*B;expr=N+' ÷ '+B+' × '+C+' − '+D+' × '+E;key=A*C-D*E;wrong=[[A*C+D*E,N+' ÷ '+B+' × '+C+' + '+D+' × '+E,'Se sumó el segundo producto.'],[A+C-D*E,N+' ÷ '+B+' + '+C+' − '+D+' × '+E,'Se sumó el factor de la primera rama.'],[A*C,N+' ÷ '+B+' × '+C,'Se omitió el segundo producto.']];rule='Evalúa división y multiplicación de izquierda a derecha; resta el otro producto.';}
  if(j===4){expr=A+' × '+B+' − '+C+' × ('+D+' − '+E+') + '+F;key=A*B-C*(D-E)+F;wrong=[[A*B+C*(D-E)+F,A+' × '+B+' + '+C+' × ('+D+' − '+E+') + '+F,'Se sumó el producto que debía restarse.'],[A*B-C*D+F,A+' × '+B+' − '+C+' × '+D+' + '+F,'Se omitió el segundo término del grupo.'],[A*B-C*(D-E),A+' × '+B+' − '+C+' × ('+D+' − '+E+')','Se omitió el último sumando.']];rule='Resuelve el grupo, ambos productos y las operaciones aditivas en el orden indicado.';}
 }
 if(new Set([key,...wrong.map(x=>x[0])]).size!==4)throw Error('nonunique generated options '+level+'/'+j+'/'+k);
 const prompt='Determina el valor exacto de '+expr+'.',solution=rule+' '+expr+' = '+fmt(key)+'.';
 const options=[fmt(key),...wrong.map(x=>fmt(x[0]))],feedback=[solution,...wrong.map(([v,err,why])=>why+' Cálculo del error: '+err+' = '+fmt(v)+'. '+solution)];
 const shift=(j+k)%4,order=[0,1,2,3].map(n=>(n+shift)%4);
 return {id:'adm-r128-operaciones-'+level+'-'+j+'-'+k,area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level,objective:'OP-01',familyId:'r128-'+families[j],prompt,options:order.map(n=>options[n]),correct:order.indexOf(0),explanation:solution,wrongExplanation:solution,optionExplanations:Object.fromEntries(order.map((n,i)=>[i,feedback[n]])),source:'Original Sim; variantes de consolidación. Guía PRE-U UNAH 2026, p. impresa 6, operaciones con números reales; calibración cualitativa.',anchorPrintedPage:6,bankVersion:4,reviewStatus:'REVIEW',candidateOnly:true,variationClass:k===0?'ORIGINAL_DESIGN_CANDIDATE':'CONSOLIDACION_PARAMETRICA',reasoningDepth:level==='avanzado'?'multi-step':level==='intermedio'?'applied':'recognition'};
};
export const operationsR128Candidates=levels.flatMap(l=>families.flatMap((_,j)=>Array.from({length:10},(_,k)=>row(l,j,k))));
