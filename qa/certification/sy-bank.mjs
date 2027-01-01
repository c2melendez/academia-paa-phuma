import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const subjects=[["paso", "camino", "puente", "sendero", "corredor"], ["plato", "jarrón", "frasco", "adorno", "cristal"], ["estadio", "teatro", "autobús", "comedor", "auditorio"], ["queso", "bizcocho", "turrón", "caramelo", "chocolate"], ["leche", "sopa", "bebida", "limonada", "infusión"], ["bolsa", "caja", "canasta", "bandeja", "carretilla"], ["manta", "prenda", "bufanda", "toalla", "alfombra"], ["gato", "caballo", "conejo", "zorro", "potro"], ["sala", "cueva", "casa", "oficina", "bodega"], ["conductor", "instructor", "piloto", "entrenador", "profesor"], ["comisión", "dirección", "asamblea", "universidad", "alcaldía"], ["juez", "médico", "vecino", "turista", "periodista"], ["ventilador", "soplador", "remolino", "huracán", "vendaval"], ["asociación", "comunidad", "sociedad", "empresa", "fundación"], ["junta", "asamblea", "directiva", "cámara", "corporación"], ["ensayo", "partido", "entrenamiento", "curso", "proyecto"], ["sirena", "señal", "campana", "alerta", "luz"], ["llovizna", "tormenta", "precipitación", "humedad", "garúa"], ["pacto", "consenso", "compromiso", "permiso", "consentimiento"], ["detalle", "inciso", "comentario", "ejemplo", "párrafo"], ["dictamen", "pronóstico", "informe", "análisis", "resultado"], ["testimonio", "reporte", "documento", "registro", "escrito"], ["protocolo", "método", "procedimiento", "reglamento", "sistema"], ["chiste", "reproche", "discurso", "mensaje", "artículo"], ["éxito", "alivio", "entusiasmo", "ruido", "brillo"], ["problema", "error", "cambio", "avance", "contraste"], ["pago", "viaje", "lujo", "trámite", "servicio"]];
const groups=[
['El acceso quedó «libre» y pudimos entrar','despejado','bloqueado','luminoso','cercano','Se puede pasar sin obstáculos.'],
['El vaso es «frágil» y se rompe con facilidad','quebradizo','resistente','redondo','transparente','La prueba es lo fácil que resulta romperlo.'],
['El salón quedó «vacío» cuando salió el grupo','desocupado','lleno','limpio','oscuro','La salida del grupo explica la ausencia de personas.'],
['El pan estaba «duro» y costaba morderlo','rígido','blando','dulce','salado','La dificultad para morderlo señala su consistencia.'],
['El agua estaba «fría» y nos hizo tiritar','helada','caliente','limpia','turbia','El temblor indica una temperatura baja.'],
['La cesta estaba «colmada» de mangos hasta el borde','llena','vacía','rota','tejida','Hasta el borde indica que no quedaba espacio.'],
['La tela era «suave» al tacto, como la seda','sedosa','áspera','blanca','barata','La comparación describe la textura.'],
['El perro se quedó «quieto» sin mover una pata','inmóvil','inquieto','sano','mojado','El indicio es la falta de movimiento.'],
['La habitación estaba «oscura» porque faltaba luz','sombría','iluminada','pequeña','cómoda','La falta de luz identifica el rasgo relevante.'],
['El guía pidió «reducir» la velocidad en la curva','disminuir','aumentar','medir','anotar','Se pide ir más despacio.'],
['La junta decidió «admitir» la solicitud tras verificar los datos','aceptar','rechazar','copiar','traducir','La solicitud recibe una respuesta favorable.'],
['El testigo pudo «recordar» la fecha al ver la foto','evocar','olvidar','cambiar','publicar','La imagen le devuelve un dato a la memoria.'],
['El viento logró «dispersar» las hojas por todo el patio','esparcir','juntar','pintar','contar','Las hojas quedan separadas en distintos lugares.'],
['La cooperativa acordó «repartir» los víveres entre los socios','distribuir','acaparar','pesar','comprar','Los víveres pasan a varias personas.'],
['La comisión votó por «suprimir» el cobro en vez de dejarlo vigente','eliminar','mantener','calcular','describir','Deja de cobrarse la cuota.'],
['El taller permitió «fortalecer» la confianza del equipo','reforzar','debilitar','evaluar','describir','La confianza gana firmeza.'],
['La alarma sirve para «advertir» a los vecinos del riesgo','avisar','desinformar','reunir','acompañar','Se comunica un peligro para que puedan actuar.'],
['La lluvia hizo «descender» el nivel de polvo en el aire','bajar','subir','medir','comparar','Queda menos polvo suspendido.'],
['El acuerdo fue «tácito» y nadie tuvo que expresarlo','implícito','explícito','reciente','legal','La clave es que se entiende sin decirlo.'],
['El dato es «accesorio» y puede omitirse sin alterar la conclusión','secundario','esencial','numérico','reciente','Puede retirarse sin afectar la conclusión.'],
['El diagnóstico era «tentativo» y estaba sujeto a revisión','provisional','definitivo','detallado','médico','Se admite una revisión posterior.'],
['El relato es «fidedigno» y coincide con las pruebas','fiable','engañoso','extenso','anónimo','Su concordancia con las pruebas inspira confianza.'],
['El criterio fue «uniforme» porque se aplicó igual en todas las sedes','homogéneo','variable','público','estricto','La aplicación es constante entre sedes.'],
['El comentario fue «mordaz» y su ironía hirió al aludido','hiriente','benévolo','breve','espontáneo','Importa la intención punzante de la ironía.'],
['El efecto fue «efímero» y se disipó en minutos','fugaz','duradero','visible','intenso','Los minutos delimitan una duración muy corta.'],
['El vínculo es «patente» y cualquiera puede reconocerlo','evidente','oculto','reciente','afectivo','Aquí patente significa fácil de reconocer.'],
['El gasto es «prescindible» porque el plan funciona sin él','innecesario','indispensable','mensual','elevado','El plan puede realizarse aunque se quite ese gasto.']
];
const lexicon=Object.fromEntries(`libre despejado bloqueado
frágil quebradizo resistente
vacío desocupado lleno
duro rígido blando
fría helada caliente
colmada llena vacía
suave sedosa áspera
quieto inmóvil inquieto
oscura sombría iluminada
reducir disminuir aumentar
admitir aceptar rechazar
recordar evocar olvidar
dispersar esparcir juntar
repartir distribuir acaparar
suprimir eliminar mantener
fortalecer reforzar debilitar
advertir avisar desinformar
descender bajar subir
tácito implícito explícito
accesorio secundario esencial
tentativo provisional definitivo
fidedigno fiable engañoso
uniforme homogéneo variable
mordaz hiriente benévolo
efímero fugaz duradero
patente evidente oculto
prescindible innecesario indispensable`.split('\n').map(s=>{const [w,...pair]=s.split(' ');return [w,pair]}));
export function inspectSY(q){
 const [,word]=q.prompt.match(/«([^»]+)»/);
 const opposite=/opuesto|contrario|invierte/.test(q.prompt.split('¿').at(-1));
 const key=lexicon[word][Number(opposite)];
 assert.equal(new Set(q.options).size,4);
 assert.equal(q.options[q.correct],key);assert(q.explanation.startsWith(key+'. '));
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 return key;
}
export function preflightSY(){
 const all=levels.flatMap((level,k)=>Array.from({length:54},(_,i)=>{
 const bankRole=i<50?'estudio':'simulacro',objective='SY-0'+(k+1);
 const [line,s,a,x,y,why]=groups[9*k+i%9],j=Math.floor(i/9),opp=(j+i%9)%2,key=opp?a:s;
 const question=[['¿Qué término tiene un sentido similar?','¿Qué término tiene el sentido opuesto?'],['¿Qué sustitución conserva la idea?','¿Qué sustitución invierte la idea?'],['¿Cuál es el sinónimo contextual?','¿Cuál es el antónimo con sentido contrario?']][j%3][opp];
 const sentence=j===0?line:line.replace(/^(El|La) [^ ]+/,(_,article)=>((k===0&&i%9===4)?'La':article)+' '+subjects[9*k+i%9][j-1]);
 const prompt=['En un apunte se lee','En la narración aparece','Una estudiante escribe','El borrador dice','El informe recoge esta frase','Un editor revisa esta oración'][j]+': “' +sentence+'”. '+question;
 const opts=[s,a,x,y],n=(i+opp+Math.floor(i/2))%4,options=opts.slice(n).concat(opts.slice(0,n));
 const explanation=key+'. '+why+' «'+s+'» conserva el sentido y «'+a+'» lo invierte. Se pide '+(opp?'oposición.':'equivalencia.');
 return {id:'adm-sy-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Sinónimos y antónimos',bankRole,objective,prompt,options,correct:options.indexOf(key),explanation,optionExplanations:options.map(o=>o===key?explanation:'«'+o+'» '+([s,a].includes(o)?'responde a la relación inversa.':'introduce otro rasgo o acción. ')+ ' '+explanation),familyId:objective+'-'+(opp?'oposición':'sustitución'),source:'PHUMA-UNAH-2026 · p. física 6 · relaciones semánticas'};
 }));
 assert.equal(auditIdentities(all).distinctStimuli,162);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectSY(q)}
 return all;
}
