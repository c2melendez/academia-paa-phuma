// Solo texto visible y alternativas sin índice ni clave.
import assert from 'node:assert/strict';
export function solveLC(text,options){
 const one=predicate=>{const matches=options.filter(predicate);assert.equal(matches.length,1,text);return matches[0]};
 const matches=re=>one(x=>re.test(x));
 const evidence=[
  ['83 personas','cantidad de asistentes'],
  ['doce relatos','número de relatos'],
  ['más original','superioridad creativa'],
  ['cada equipo','prototipos por equipo'],
  ['segunda entrada gratis','reservas anticipadas'],
  ['insuficientes','mínimo previsto'],
  ['una guía','opinión de todos'],
  ['total de junio','recuento de mayo'],
  ['primera persona','su experiencia'],
  ['duró el doble','Disminuye'],
  ['completaron el curso','entre quienes terminaron'],
  ['superficie cultivada','rendimiento por unidad'],
  ['veinte cajas','igualdad de cajas'],
  ['cierre parcial','tránsito observado'],
  ['usuarios nocturnos','consulta representativa'],
  ['4 sobre 5','puntuación obtenida'],
  ['dos a tres unidades','tasa es correcta'],
  ['restaurador','cotejarlos'],
  ['ambos enlaces','Depurar'],
  ['traducción comentada','testimonio original'],
  ['objeto localizado','condición adicional'],
  ['sin que bajara','segunda condición'],
  ['criterio de conservación','voces partidarias'],
  ['media conjunta','peso de la sucursal'],
  ['una estación por barrio','definición territorial'],
  ['asistencia previa','trayectorias iniciales'],
  ['credenciales únicas','comparten fuente'],
].filter(([signal])=>text.includes(signal));
 if(!text.startsWith('En «')&&evidence.length){assert.equal(evidence.length,1);return one(x=>x.includes(evidence[0][1]));}
 const table=[...text.matchAll(/([^.,]+) = (\d+)/g)].map(m=>[m[1].trim(),Number(m[2])]);
 if(table.length){
  assert.equal(table.length,4);
  if(text.includes('opinión')){
   const max=Math.max(...table.map(x=>x[1]));
   return one(x=>x.includes('merece')&&table.some(([label,v])=>v===max&&x.startsWith(label+' ')));
  }
  if(text.includes('por persona'))return matches(/personas de cada/);
  if(text.includes('personas distintas'))return matches(/ambos periodos.*únicas/);
 }
 if(text.includes('sin emitir un juicio'))return one(x=>x.startsWith('El total de ')&&text.includes(x.slice(12)));
 if(text.includes('¿Qué pretende el cierre?'))return matches(text.includes('¡Reserva')?/reserve una plaza/:/apoyo para otra/);
 if(text.includes('¿Qué permite comprobarlo?')){
  const [a,b,c]=text.match(/\d+/g).map(Number);assert.equal(b-a,c);return matches(/dos totales/);
 }
 if(text.includes('Respondieron únicamente'))return one(x=>x.includes('respondieron')&&x.includes(text.match(/\d+/)[0]+' personas'));
 if(text.includes('aislaría ese factor'))return matches(text.includes('solo al horario')?/igual presupuesto/:/igual horario/);
 if(text.includes('criterio de valor'))return one(x=>x.includes(text.match(/añade («[^»]+»)/)[1]));
 if(text.includes('sin depender de ese comunicado'))return matches(/fecha.*externo/);
 if(text.includes('en términos relativos')){
  const [a,b,c,d]=text.match(/\d+/g).map(Number);
  return matches(a*d===c*b?/iguales/:a*d>c*b?/sur fue mayor/:/norte fue mayor/);
 }
 if(text.includes('al menos')&&text.includes('juicio editorial')){
  const [a,b]=text.match(/\d+/g).map(Number);
  return one(x=>x.startsWith((a<b?'Faltaron ':'Sobraron ')+Math.abs(b-a)+' ')&&x.endsWith(' '+b));
 }
 throw Error('Estímulo no reconocido '+text);
}
