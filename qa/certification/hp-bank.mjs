import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
// Contextos originales. Cada asterisco introduce el indicio que justifica la lectura.
const lexicon=`banco|asiento|institución financiera|El banco tiene *respaldo|El banco aprobó el *préstamo|Pintaron el banco del *parque|El banco abrió una *sucursal|Arreglaron el banco donde nos *sentamos|El banco redujo la tasa de *interés
gato|felino|elevador mecánico|El gato *maulló|El gato permitió alzar el *automóvil|El gato persiguió al *ratón|El gato falló al levantar el *camión|El gato del vecino *ronroneaba|Guardaron el gato junto a la llanta de *repuesto
planta|vegetal|nivel de edificio|La planta necesita *riego|La planta tiene seis *apartamentos|La planta echó *raíces|El ascensor llegó a la última *planta|La planta produjo *semillas|La planta baja aloja la *recepción
vela|cilindro de cera|lona náutica|La vela se *derritió|La vela impulsó la *barca|Encendió la vela con un *fósforo|Izaron la vela del *yate|La vela se apagó al soplar la *mecha|El marinero ató la vela al *mástil
cola|fila|apéndice animal|La cola avanzó hacia la *taquilla|La ardilla levantó la *cola|La cola rodeaba la *boletería|El zorro ocultó su larga *cola|La cola de clientes llegó a la *esquina|La lagartija desprendió su *cola
copa|recipiente|premio deportivo|Llenó la copa de *agua|La copa acredita el *campeonato|La copa contenía *jugo|El campeón alzó la copa en el *podio|La copa de cristal se quebró al *brindar|La liga grabó en la copa el nombre del *vencedor
llave|pieza de cerradura|válvula|Giró la llave en la *puerta|Cerró la llave del *lavabo|La llave abrió el *candado|La llave cortó el suministro de *gas|La llave quedó dentro de la *cerradura|El fontanero cambió la llave de *paso
pico|cumbre|parte de un ave|Ascendieron al pico *nevado|El tucán abrió el *pico|Un glaciar cubría el *pico|El loro sostuvo la nuez con el *pico|Los alpinistas divisaron el pico entre *nubes|El colibrí introdujo el pico en la *flor
ratón|roedor|dispositivo informático|El ratón mordió el *queso|El ratón mueve el *puntero|El ratón escapó del *gato|Falló el botón del ratón *inalámbrico|El ratón dejó huellas junto a la *madriguera|Con el ratón seleccionó varios *iconos
hoja|órgano vegetal|lámina de papel|La hoja brotó del *tallo|Imprimió la hoja por ambas *caras|La hoja del roble se secó en *otoño|La hoja quedó en la *impresora|La hoja conserva gotas sobre sus *nervaduras|El secretario firmó la hoja del *acta
brazo|extremidad|ramal fluvial|El brazo se flexiona por el *codo|El brazo del río desemboca en la *laguna|El brazo llevaba una *venda|El brazo del delta quedó sin *caudal|El médico inmovilizó el brazo *fracturado|Las canoas recorrieron el brazo del *río
red|malla|conjunto informático|La red atrapó *peces|La red conecta los *equipos|Un balón rompió la red de la *portería|La red del laboratorio perdió la conexión a *internet|Repararon los nudos de la red de *pesca|El técnico bloqueó el acceso a la red *inalámbrica
puerto|zona de atraque|conector|El puerto recibió un *buque|El puerto admite un cable *USB|El puerto alberga varios *muelles|El puerto del ordenador conecta el *teclado|El puerto autorizó el desembarco de los *pasajeros|El técnico soldó el puerto de carga del *teléfono
carta|mensaje escrito|menú|Envió la carta por *correo|La carta incluye dos *postres|El remitente selló la carta en un *sobre|El camarero ofreció la carta de *vinos|La carta tardó semanas en llegar al *destinatario|El chef renovó la carta con platos de *temporada
sierra|herramienta dentada|cordillera|La sierra cortó el *tablón|La sierra reúne varias *montañas|La sierra perdió tres *dientes|Un sendero atraviesa la *sierra|La carpintera afiló la sierra del *taller|La sierra separa dos *valles
batería|acumulador eléctrico|instrumento de percusión|La batería perdió su *carga|La batería marcó el *ritmo|La batería alimenta el *circuito|La batería incluye dos *platillos|El automóvil necesita una batería de doce *voltios|El músico golpeó la batería con *baquetas
banda|agrupación musical|tira flexible|La banda ensayó el *himno|La banda elástica sujetaba los *lápices|La banda inició su *concierto|La banda de goma se *estiró|La banda afinó sus instrumentos antes del *desfile|Ajustó el paquete con una banda de *caucho
fuente|surtidor|origen informativo|La fuente salpica *agua|El reportero citó su *fuente|La fuente adorna la *plaza|La fuente confirmó la *noticia|La fuente volvió a funcionar al reparar la *bomba|El periódico protegió la identidad de la *fuente
campo|terreno agrícola|ámbito de estudio|El campo produjo *maíz|La genética es un campo de la *biología|El campo requiere *abono|La robótica es un campo de *investigación|El agricultor aró el campo antes de la *siembra|El lingüista delimitó el campo de su *tesis
tabla|pieza de madera|cuadro de datos|La tabla tiene *astillas|La tabla resume los *resultados|La tabla sostuvo el peso del *estante|La tabla tiene seis *columnas|El carpintero lijó la tabla de *pino|La tabla ordena las cifras por *municipio
carrera|competición|programa universitario|La carrera acabó en la *meta|La carrera exige aprobar seis *semestres|La carrera comenzó en la *pista|La carrera incluye prácticas *clínicas|La corredora terminó la carrera en diez *minutos|La universidad revisó el plan de la carrera de *medicina
radio|medio sonoro|segmento geométrico|La radio transmite *música|El radio mide cinco *centímetros|La radio difundió la *entrevista|El radio equivale a la mitad del *diámetro|La emisora anunció por radio el nuevo *horario|El radio une el centro con un punto de la *circunferencia
barra|pieza rígida|mostrador|La barra de acero resistió la *carga|El mesero sirve bebidas en la *barra|La barra refuerza el *hormigón|El cliente pidió café en la *barra|La barra de hierro quedó dentro de la *viga|Los comensales pagaron en la barra del *restaurante
capa|prenda|estrato|La capa cubre los *hombros|La capa de hielo se *fundió|La capa se abrocha al *cuello|La capa de polvo cubría los *muebles|La costurera cosió el forro de la *capa|El geólogo analizó la capa de *arcilla
muelle|embarcadero|resorte|El barco atracó en el *muelle|El muelle del colchón perdió *elasticidad|El muelle recibió a los *pescadores|El muelle comprimido recuperó su *longitud|El muelle permite descargar los *contenedores|El relojero sustituyó el muelle del *mecanismo
capital|ciudad principal|recursos económicos|La capital alberga el *parlamento|El capital generó *intereses|La capital concentra varias *embajadas|El socio aportó capital al *negocio|La capital del país inauguró su nuevo *metro|Los inversionistas duplicaron su capital en la *bolsa
vino|bebida|acción de venir|El vino procede de la *uva|Mi primo vino a *visitarme|El vino maduró en una *barrica|La profesora vino desde *Choluteca|El vino se sirvió en una *copa|El mensajero vino a entregar un *paquete
cura|sacerdote|remedio|El cura celebró la *misa|La cura eliminó la *infección|El cura presidió el *bautizo|La cura alivió la *enfermedad|El cura dirigió la ceremonia en la *parroquia|La investigación busca una cura para el *mal`.split('\n').map(row=>row.split('|'));
const contexts=lexicon.flatMap(([word,a,b,...texts])=>texts.map((text,i)=>({
 word,text:text.replace('*',''),meaning:i%2?b:a,other:i%2?a:b,
 cue:text.split('*')[1]===word?text.split('*')[0].trim():text.split('*')[1]
})));
// Second reading: independently identified cues, grouped by interpretation.
const signals=`respaldo,parque,sentamos|préstamo,sucursal,interés
maulló,persiguió,ronroneaba|automóvil,camión,repuesto
riego,raíces,semillas|apartamentos,ascensor,recepción
derritió,fósforo,mecha|barca,yate,mástil
taquilla,boletería,clientes|ardilla,zorro,lagartija
agua,jugo,brindar|campeonato,campeón,vencedor
puerta,candado,cerradura|lavabo,gas,fontanero
nevado,glaciar,alpinistas|tucán,loro,colibrí
queso,escapó,madriguera|puntero,inalámbrico,iconos
tallo,roble,nervaduras|Imprimió,impresora,firmó
codo,venda,fracturado|río,caudal,canoas
peces,portería,pesca|equipos,internet,técnico
buque,muelles,desembarco|USB,teclado,soldó
correo,sobre,destinatario|postres,camarero,chef
tablón,dientes,afiló|montañas,sendero,valles
carga,circuito,voltios|ritmo,platillos,baquetas
himno,concierto,instrumentos|elástica,goma,caucho
salpica,plaza,bomba|reportero,noticia,periódico
maíz,abono,siembra|genética,robótica,tesis
astillas,estante,lijó|resultados,columnas,cifras
meta,pista,corredora|semestres,clínicas,universidad
música,entrevista,emisora|centímetros,diámetro,circunferencia
acero,hormigón,viga|mesero,cliente,comensales
hombros,cuello,costurera|hielo,polvo,geólogo
atracó,pescadores,descargar|colchón,comprimido,relojero
parlamento,embajadas,metro|intereses,socio,inversionistas
uva,barrica,copa|primo,profesora,mensajero
misa,bautizo,parroquia|infección,enfermedad,investigación`.split('\n').map(x=>x.split('|').map(y=>y.split(',')));
function solve(word,s){
 const j=lexicon.findIndex(row=>row[0]===word);assert(j>=0&&s.split(' ').includes(word));
 const answers=signals[j].flatMap((list,k)=>list.some(c=>s.includes(c))?[lexicon[j][1+k]]:[]);
 assert.equal(answers.length,1,s);return answers[0];
}
export function inspectHP(q){
 const parts=[...q.prompt.matchAll(/«([^»]+)»/g)].map(m=>m[1]);
 const key=parts.length===2?solve(parts[1],parts[0]):solve(parts[1],parts[0])+' / '+solve(parts[3],parts[2]);
 assert.equal(new Set(q.options).size,4);
 assert.equal(q.options.filter(x=>x===key).length,1);
 assert.equal(q.options[q.correct],key);assert(q.explanation.startsWith(key+'. '));
 assert.equal(q.optionExplanations[q.correct],q.explanation);return key;
}
function question(level,k,i){
 const bankRole=i<50?'estudio':'simulacro',objective='HP-0'+(k+1);
 const offset=i<50?0:25,num=i%50,count=i<50?25:3;
 const j=offset+Math.floor(num/2),side=num%2;
 const select=(j,k,h)=>contexts[6*j+2*k+h];
 const a=select(j,k,side),b=select(offset+(j-offset+1+(side&&count>3?3:0))%count,k,(j+side)%2);
 const show=x=>'«'+x.text+'»',describe=x=>'El indicio «'+x.cue+'» en '+show(x)+' apunta a '+x.meaning+'.';
 const prompt=k===0?show(a)+'. ¿Qué significa «'+a.word+'»?':k===1?
 show(a)+'. ¿Qué acepción de «'+a.word+'» conserva el sentido de la frase?':
 show(a)+' ('+'«'+a.word+'»). '+show(b)+' («'+b.word+'»). ¿Qué interpretación de las dos palabras señaladas respeta el orden de los textos?';
 const meanings=k<2?[a.meaning,a.other,b.meaning,b.other]:
 [a.meaning+' / '+b.meaning,a.other+' / '+b.meaning,a.meaning+' / '+b.other,a.other+' / '+b.other];
 const key=meanings[0],n=(j+2*side+k)%4,options=meanings.slice(n).concat(meanings.slice(0,n));
 const explanation=key+'. '+describe(a)+(k===2?' '+describe(b):'');
 const why=x=>k<2?(x===a.other?'Es el sentido de «'+a.word+'» en '+show(select(j,k,1-side))+'.':'Esa lectura corresponde a «'+b.word+'» en '+show(select(offset+(j-offset+1+(side&&count>3?3:0))%count,k,(j+side)%2^(x===b.other?1:0)))+'.'):
 'Cambia el sentido '+(x===meanings[3]?'de ambas palabras':x===meanings[1]?'de la primera palabra':'de la segunda palabra')+'.';
 return {id:'adm-hp-'+bankRole+'-'+level+'-'+(num+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Homonimia y polisemia',bankRole,objective,prompt,options,correct:options.indexOf(key),explanation,optionExplanations:options.map(o=>o===key?explanation:'«'+o+'». '+why(o)+' '+explanation),familyId:objective+'-'+a.word,source:'PHUMA-UNAH-2026 · p. física 6 · relaciones semánticas'};
}
export function preflightHP(){
 const all=levels.flatMap((level,k)=>Array.from({length:56},(_,i)=>question(level,k,i)));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectHP(q)}
 return all;
}
