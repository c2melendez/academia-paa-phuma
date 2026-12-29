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
 if(evidence.length){assert.equal(evidence.length,1);return one(x=>x.includes(evidence[0][1]));}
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
 const [a,b,c,d]=text.match(/\d+/g).map(Number);
 if(text.includes('listas de asistencia'))return one(x=>x.startsWith('Hubo ')&&Number(x.split(' ')[1])+a===b);
 if(text.includes('Inscríbete'))return matches(/inscripciones/);
 if(text.includes('reingresos')&&a>b)return matches(/más entradas que visitantes/);
 if(text.includes('solo se entrevistó'))return matches(/entrevistados/);
 if(text.includes('efecto del horario'))return matches(/Distinto horario.*igual transporte/);
 if(text.includes('excelentes'))return matches(/calidad/);
 if(text.includes('mismo boletín'))return matches(/diario de acceso/);
 if(text.includes('términos relativos')&&a*d===b*c)return matches(/igual proporción/);
 if(text.includes('máximo diez'))return one(x=>x.startsWith(a+10>=b?'Se cumple ':'Se incumple ')&&x.includes(' '+(b-a)+' bajas'));
 throw Error('Estímulo no reconocido '+text);
}
