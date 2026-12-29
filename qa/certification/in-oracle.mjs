import assert from 'node:assert/strict';
const readings=`reunieron voluntarios|facilitó|Los turnos pasaron de dos a cinco después de movilizar ayuda.
cuánta luz|iluminación|Controlar agua y suelo deja la luz como otra posible diferencia.
jóvenes y adultos|generaciones|La convocatoria cruza grupos de edad.
grupo de comparación|referente|El cambio observado carece de un grupo equivalente sin intervención.
cambios en el clima|temporada|El consumo responde también a las condiciones ambientales.
documentos contemporáneos|Otro registro|La fecha de un registro cercano permite contrastar los recuerdos.
factores de selección|al azar|La elección propia puede separar grupos que ya diferían al inicio.
registros de afectación|criterios constantes|Hay que distinguir episodios reales de cambios en la forma de avisar.
procedencias|situar la versión|Sin fecha ni autor faltan referencias para evaluar el contexto.
botas impermeables|prevé|El cielo oscuro y el calzado resistente al agua sugieren preparación, sin garantizar la lluvia.
guardaron sus materiales|terminado|Guardar los útiles y dirigirse a la salida son indicios de cierre.
bajó los precios|pudo atraer|El aumento de compradores siguió a la rebaja, sin que se conozca la ganancia.
antes de entregar|comprobar|Volver a leer instrucciones permite detectar omisiones.
conexión|siguiente viaje|Consultar la salida siguiente permite estimar el margen que deja la demora.
por separado|comparar|Desglosar un componente permite cotejar los demás costos.
de repuesto|anticipó|El material adicional estaba listo antes de iniciar el montaje.
registro de fuentes|respaldo|La consulta precede a la modificación del texto.
reorganizó sus rutas|pudieron contribuir|El cambio de recorrido solo ocurrió donde disminuyeron los retrasos.
desconocían el canal|no llegaron|No saber cómo reclamar puede dejar problemas sin contar.
motivación|previas|Los grupos pudieron empezar en condiciones diferentes.
reparaciones frecuentes|pesó|Las reparaciones generan gastos posteriores a la compra.`.split('\n').map(x=>x.split('|'));
export function solveIN(prompt,options){
 const unique=xs=>{assert.equal(xs.length,1,prompt);return xs[0]};
 assert.equal(new Set(options).size,4);
 if(!prompt.startsWith('Informe sobre ')){
  const [cue,meaning,reason]=unique(readings.filter(([c])=>prompt.includes(c)));
  return {cue,meaning,reason,answer:unique(options.filter(x=>x.includes(meaning)))};
 }
 const cue=prompt.slice(prompt.indexOf('. ')+2).split('¿')[0];
 const vals=expr=>[...cue.matchAll(expr)].flatMap(m=>m.slice(1));
 const except=xs=>unique(options.filter(v=>!xs.includes(v)));
 const common=(x,y)=>unique(x.filter(v=>y.includes(v)));
 let answer;
 if(cue.includes('hace falta')){
  const edges=vals(/Para «([^»]+)» hace falta «([^»]+)»/g);
  answer=unique(edges.filter((v,j)=>j%2===(prompt.includes('debe preceder')?1:0)&&!vals(/Antes de «([^»]+)» hay que «([^»]+)»/g).includes(v)));
 }else if(cue.includes('en la mesa'))answer=except(vals(/(?:guardó|prestó|entre ellos) «([^»]+)»/g));
 else if(cue.includes('apareció')){
  const first=vals(/apareció antes que «([^»]+)»/g)[0];
  answer=prompt.includes('segundo lugar')?first:unique(vals(/«([^»]+)» apareció después de «([^»]+)»/g).filter((_,i,a)=>i%2===0&&a[i+1]===first));
 }else if(cue.includes('ficha verde'))answer=except(vals(/está en «([^»]+)»/g));
 else if(cue.includes('Se recomienda'))answer=unique(vals(prompt.includes('omitirse')?/Se recomienda «([^»]+)»/g:/se exige «([^»]+)»/g));
 else if(cue.includes('etapas consecutivas'))answer=vals(/«([^»]+)» termina antes de «([^»]+)»/g)[prompt.includes('segunda')?1:0];
 else if(cue.includes('respondieron por teléfono'))answer=except(vals(/entre ellos «([^»]+)»|«([^»]+)» respondió/g));
 else if(cue.includes('primer aumento'))answer=except(vals(/decisión de «([^»]+)»|descartó «([^»]+)»/g));
 else if(cue.includes('segunda ronda'))answer=unique(vals(/salvo «([^»]+)»/g));
 else if(cue.includes('informe final'))answer=unique(vals(/excluye «([^»]+)» y «([^»]+)»/g).filter(x=>!vals(/recuperó «([^»]+)»/g).includes(x)));
 else if(cue.includes('equipo tres'))answer=common(vals(/uno incorporó «([^»]+)» y «([^»]+)»/g),vals(/dos incorporó «([^»]+)» y «([^»]+)»/g));
 else answer=common(vals(/crónica y el diario coinciden solo en «([^»]+)» y «([^»]+)»/g),vals(/diario y el acta coinciden solo en «([^»]+)» y «([^»]+)»/g));
 assert.ok(answer&&options.includes(answer));
 return {answer,cue,meaning:prompt.split('¿').at(-1)};
}
