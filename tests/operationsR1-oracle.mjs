// Independent visible-stimulus decoder; no input from the answer or generating rows.
export function solveOperationR1(prompt){
 const p=prompt.replaceAll('−','-');
 const n=(re)=>{const m=re.exec(p);if(!m)throw Error('Unsupported visible stimulus: '+p);return m.slice(1).map(Number);};
 let a,b,c,d,e;
 if(p.startsWith('En una cámara')){[a,b]=n(/era (-?\d+) °C y subió (\d+) °C/);return a+b;}
 if(p.startsWith('Un rótulo')){[a,b,c]=n(/muestra (\d+) - (\d+) ÷ (\d+)/);return a-b/c;}
 if(p.startsWith('¿Qué valor tiene')){[a,b,c]=n(/(\d+) × \((\d+) - (\d+)\)/);return a*b-a*c;}
 if(p.startsWith('En ')&&p.includes(' ÷ ')){[a,b,c]=n(/En (\d+) ÷ (\d+) × (\d+)/);return a/b*c;}
 if(p.startsWith('Al repartir')){[a,b]=n(/repartir (\d+) fichas entre (\d+) cajas/);if(!b)throw Error('Zero divisor');return a/b;}
 if(p.startsWith('Una máquina')){[a,b]=n(/saldo negativo (-\d+) de un saldo de (\d+)/);return b-a;}
 if(p.startsWith('Una biblioteca')){[a,b]=n(/recibe L (\d+).*envíos de L (\d+)/);[c]=n(/recupera L (\d+)/);if(!p.includes('tres envíos'))throw Error('Unknown count');return a-b-b-b+c;}
 if(p.startsWith('En una campaña')){[a,b]=n(/quedaron (\d+) unidades sueltas. Se usaron (\d+) unidades/);if(!p.includes('7 bolsas'))throw Error('Unknown count');return (b-a)/7;}
 if(p.startsWith('Un registro')){[a,b,c,d,e]=n(/resta (\d+) × (\d+) a (\d+).*restar (\d+) × (\d+)/);return c-d*e;}
 if(p.startsWith('Un vehículo')){[a,b]=n(/entregar (\d+) paquetes.*máximo (\d+)/);if(!b)throw Error('Zero capacity');return Math.floor(a/b)+(a%b===0?0:1);}
 if(p.startsWith('Dos turnos')){const [x,y,z,u,v,w]=n(/A: (-?\d+) \+ (\d+) × (\d+). B: (\d+) × \((\d+) - (\d+)\)/);return u*v-u*w-x-y*z;}
 if(p.startsWith('Una cuenta')){[a,b,c]=n(/empieza en (-?\d+), recibe dos abonos de (\d+) y paga (\d+)/);return a+b+b-c;}
 if(p.startsWith('Sin efectuar')){[a,b,c,d]=n(/(\d+) × (\d+) - (\d+) × (\d+)/);return a*b-c*d;}
 if(p.startsWith('Un depósito')){const [an,ad,bn,bd,cn,cd]=n(/contiene (\d+)\/(\d+) de litro. Se extrae (\d+)\/(\d+) de esa cantidad y luego se agrega (\d+)\/(\d+) de litro/);if(!ad||!bd||!cd)throw Error('Zero denominator');const num=BigInt(an)*BigInt(bd-bn)*BigInt(cd)+BigInt(cn)*BigInt(ad)*BigInt(bd),den=BigInt(ad)*BigInt(bd)*BigInt(cd);return Number(num)/Number(den);}
 if(p.startsWith('¿Cuál es el valor de')){[a,b,c,d]=n(/(-?\d+) × \[(\d+) - \((-?\d+)\)\] \+ (\d+)/);return a*b-a*c+d;}
 if(p.startsWith('Una imprenta')){[a,b,c,d,e]=n(/A cobra L (\d+) fijos más L (\d+) por copia; B cobra L (\d+) fijos más L (\d+) por copia. Para (\d+) copias/);return (c-a)+(d-b)*e;}
 if(p.startsWith('Una expresión')){[a,b,c,d]=n(/\(√(\d+) - √(\d+)\) × \((-?\d+)\) \+ (\d+)/);const x=Math.sqrt(a),y=Math.sqrt(b);if(!Number.isInteger(x)||!Number.isInteger(y))throw Error('Unsupported radical');return x*c-y*c+d;}
 if(p.startsWith('Tras retirar')){[a,b,c,d,e]=n(/retirar (\d+) paquetes de (\d+) piezas y añadir (\d+) paquetes de (\d+), un almacén tiene (\d+)/);return e-c*d+a*b;}
 throw Error('Unsupported stimulus');
}
export function optionNumber(s){
 const v=String(s).replaceAll('−','-');
 const m=/^(-?\d+)\/(\d+)$/.exec(v);
 if(m){if(+m[2]===0)throw Error('Zero denominator');return +m[1]/+m[2];}
 if(!/^-?\d+$/.test(v))throw Error('Invalid numeric option');
 return Number(v);
}
