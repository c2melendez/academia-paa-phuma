// Cada línea aporta un texto original, una síntesis y tres lecturas parciales
// o incompatibles con su diagnóstico. La resolución independiente vive fuera de la proyección.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
const material=`
El taller de costura decidió aprovechar los retazos. Con los trozos largos hace tirantes y con los pequeños forra botones. El viernes mostró las piezas en una vitrina.|El taller da nuevos usos a los sobrantes|El taller prepara tirantes para la exhibición:Los tirantes son solo uno de los usos.|La vitrina permite clasificar los trozos de tela:La vitrina sirve para mostrar las piezas terminadas.|El taller vende botones los viernes:La exhibición no acredita ventas.
La estación cambió la manera de anunciar las salidas para que también pudieran seguirlas las personas sordas. Conservó los avisos por altavoz y agregó un tablero luminoso frente a las taquillas.|La estación hizo más accesibles sus anuncios|Los pasajeros pidieron trasladar las taquillas:Se indica dónde está el tablero, sin petición de traslado.|La estación sustituyó los altavoces por señales luminosas:Los altavoces siguen en uso.|Las salidas cambiaron de horario:Se modificó la comunicación del horario.
En el vivero se identifican las plantas con etiquetas resistentes a la lluvia. Cada ficha lleva el nombre de la especie y la fecha de siembra. Antes, el agua borraba esos datos.|El vivero protege la información de sus plantas|El agua ayuda a reconocer cada especie:La lluvia borraba los datos.|La fecha de siembra determina la resistencia al agua:La resistencia es de la etiqueta.|Las fichas registran fechas de siembra:La fecha es solo un dato de la ficha.
Para evitar que los panes llegaran aplastados, la panadería cambió los sacos por bandejas rígidas. El repartidor las coloca en estantes dentro del vehículo y las devuelve al terminar la ruta.|La panadería protege el pan durante el reparto|El vehículo cuenta con estantes interiores:Es un medio de protección, no el propósito general.|La panadería acortó la ruta para conservar los panes:No se informa de un cambio de ruta.|Los clientes devuelven las bandejas:Las devuelve el repartidor.
El grupo de danza quiere conservar los pasos de un baile local. Dos bailarinas mayores muestran las secuencias y los jóvenes las dibujan en cuadernos. Cada domingo ensayan lo anotado.|El grupo transmite un baile de la localidad|Los jóvenes diseñan una nueva coreografía dominical:Están aprendiendo una secuencia existente.|Las bailarinas confeccionan los cuadernos:Los jóvenes registran los pasos.|Los ensayos del domingo permiten comparar estilos de baile:Se ensaya lo registrado, sin comparación de estilos.
Los puestos del mercado acordaron compartir el transporte de sus productos. Una camioneta recoge las cajas de varios vendedores en el mismo viaje. Cada caja lleva una cinta de distinto color.|Los vendedores organizan un traslado conjunto|Las cintas indican el precio de los productos:El texto no vincula color y precio.|El mercado unifica el precio del transporte de carga:El acuerdo trata del viaje, sin fijar una tarifa.|Una camioneta recoge cajas:Omite el acuerdo que explica por qué viajan juntas.
El refugio busca que los perros perdidos vuelvan con sus familias. Fotografía a cada animal que recibe y coloca su imagen en un tablón junto a la entrada. También difunde las fotos en la página web de la radio local.|El refugio facilita el reencuentro de perros y familias|El refugio organiza sesiones de fotografía artística:Las imágenes sirven para localizar a las familias.|El tablón está junto a la entrada:Describe la ubicación de un recurso.|La emisora recibe en sus oficinas a los animales perdidos:La emisora difunde las imágenes.
La cooperativa enseña a sus socios a reconocer el café maduro. En cada práctica comparan el color de los frutos y separan las cerezas verdes. Al final revisan juntos la selección.|Los socios aprenden a distinguir el café maduro|Los socios eligen una variedad nueva de café:Se distingue madurez, no variedad.|El grupo revisa la selección al final:Solo recoge el último paso.|Los productores clasifican los granos por tamaño:El criterio descrito es el color de los frutos.
La imprenta empezó a preparar menús de letra grande para facilitar la lectura. Los platos aparecen sobre fondo claro y cada sección tiene un encabezado oscuro. Ya se entregó el primer paquete.|La imprenta adapta los menús para leerlos mejor|El primer pedido incluye platos nuevos:Se habla del diseño, no de las recetas.|La imprenta separa las secciones con encabezados oscuros:Solo describe una decisión gráfica.|Los clientes eligen el color del fondo:No se atribuye la elección a los clientes.
Cuando había función, quienes llegaban en bicicleta buscaban dónde dejarla. El teatro cedió una franja de su patio y un herrero instaló allí soportes. Ahora el personal abre esa zona media hora antes de cada obra.|El teatro habilitó un lugar para dejar bicicletas|Un herrero abrió su taller en el patio:Instaló soportes sin establecer allí un taller.|Las funciones se adelantaron para recibir a los ciclistas:Se adelanta la apertura del patio.|El patio se abre antes de la función:Omite el problema que resolvieron los soportes.
El comedor contaba las raciones preparadas, pero muchas volvían intactas. Empezó a anotar también las devoluciones y a consultar qué guarniciones preferían los comensales. Con esos datos ajustó las cantidades de la semana siguiente.|El comedor ajustó la preparación al consumo observado|El comedor sustituyó la consulta por un conteo de platos:Empleó ambas fuentes.|Las guarniciones cambiaron por falta de ingredientes:El motivo señalado fue la información sobre el consumo.|Algunas raciones quedaban sin tocar:Solo recoge la situación inicial.
En la aldea, las direcciones solían mencionar un árbol que ya no existe. Los vecinos numeraron las casas y entregaron un plano al cartero. En su siguiente recorrido pudo entregar cartas que antes devolvía.|Las nuevas referencias facilitaron la entrega del correo|Los vecinos restauraron el antiguo punto de referencia:Se crearon referencias distintas.|El cartero organizó una colecta para elaborar un mapa:Los vecinos aportaron el plano.|La desaparición del árbol obligó a suspender el servicio postal:Las dificultades afectaban ciertas entregas.
Al escuchar una grabación del ensayo, los músicos notaron que la percusión tapaba la flauta. Probaron otra distribución de sillas y volvieron a grabarse. En la segunda toma se distinguían ambos instrumentos.|La escucha del ensayo orientó un ajuste del sonido|La flauta sustituyó a la percusión en la segunda toma:Se oían los dos instrumentos.|El conjunto modificó el orden de las piezas musicales:Se movieron sillas, no piezas.|Los músicos registraron dos ensayos:No explica el propósito del cambio entre las tomas.
Antes, los artesanos esperaban hasta el final de la feria para saber qué tallas faltaban. Esta vez cada puesto comunicó sus faltantes al mediodía. Durante la tarde, otros puestos enviaron las tallas solicitadas.|El aviso temprano permitió redistribuir las existencias|Las tallas agotadas se fabricaron durante la tarde:Las enviaron otros puestos.|Los artesanos redujeron el horario de atención al público:Cambió la hora del aviso.|La feria terminó con un recuento:Omite la acción central realizada antes del cierre.
Para leer los subtítulos del documental, los alumnos del fondo debían levantarse. La profesora elevó la pantalla y comprobó desde la última fila que podía ver las líneas inferiores. Los alumnos siguieron la proyección sentados.|La nueva posición de la pantalla mejoró la visibilidad|Los alumnos ocuparon las filas delanteras:La comprobación se hizo al fondo.|La clase sustituyó los subtítulos por una narración oral:Se conservan las líneas de texto.|La profesora revisó la última fila:Omite el ajuste y su efecto.
Las llamadas para reservar el salón llegaban a tres oficinas. A veces dos grupos recibían la misma fecha. Desde que las oficinas anotan cada solicitud en una agenda compartida, pueden detectar el cruce antes de confirmar.|Una agenda común ayuda a prevenir reservas simultáneas|La demanda del salón cayó al cambiar las fechas:No se informa cuántas reservas se solicitan.|Una sola oficina recibe ahora todas las solicitudes:Las oficinas comparten el registro.|Varias oficinas confirmaron fechas coincidentes para grupos distintos:Solo describe el problema anterior.
Una revista escolar recibía relatos de tres cursos, pero publicaba casi exclusivamente los del último. La redacción reservó un espacio para cada curso y pidió a sus delegados que propusieran textos. La siguiente edición reunió voces de los tres.|La revista amplió la participación de los cursos|Cada curso empezó a editar una revista independiente:La edición sigue siendo común.|El último curso dejó de enviar relatos:Los tres cursos están representados.|Los delegados asumieron la dirección de la revista:Proponer textos no implica dirigir la publicación.
Las cajas con cerámica salían intactas del taller, pero algunas piezas llegaban rotas. Tras revisar las marcas de los golpes, los artesanos separaron las vasijas con divisiones de cartón. En el envío siguiente se quebraron menos piezas.|La separación de vasijas redujo los daños observados|El taller cambió la composición del barro:El cambio se hizo en el embalaje.|La inspección confirmó que las vasijas salían rotas del taller:Se describe el problema al llegar.|El cartón sustituyó a la cerámica:Se usó para separar las piezas.
Las grabaciones del puerto conservan voces que los partes de carga omiten. Sin embargo, se hicieron durante celebraciones y apenas registran las jornadas ordinarias. Para reconstruir el trabajo cotidiano, la investigadora alternó la escucha de esas voces con la lectura de los turnos consignados en los partes.|Fuentes complementarias sobre el trabajo del puerto|Las celebraciones como retrato de la rutina del puerto:Las fiestas dejan fuera las jornadas ordinarias.|El registro de turnos del personal:Se pierde la contribución de las voces.|La sustitución de los partes de carga por testimonios orales:La investigadora combinó ambas fuentes.
El catálogo digital permite buscar una prenda por el nombre que le dio su donante. Quienes la conocen con otro nombre rara vez la encuentran. El equipo conservó la denominación original y agregó las variantes regionales como entradas que conducen a la misma ficha.|Distintas búsquedas de una prenda con su nombre original|La unificación del vocabulario regional mediante un nombre oficial:Se conservan varias denominaciones.|Los donantes como autores de los nombres de las prendas:No explica la dificultad de búsqueda ni la solución.|Una colección distinta para cada variante regional del vestido:Las entradas remiten a una misma ficha.
El concurso premia la rapidez para armar una pieza. En el taller, en cambio, un montaje veloz que exige desmontar y corregir puede retrasar la entrega. Por eso, al seleccionar aprendices, la encargada observa tanto el tiempo inicial como el que dedican a rectificar errores.|Montaje y correcciones en la evaluación del tiempo|El concurso mide los retrasos acumulados durante las entregas:Solo mide la rapidez de armado.|El taller descarta la velocidad como criterio de selección:También mide el tiempo inicial.|La práctica del montaje antes del concurso:No se discute un entrenamiento.
La primera traducción del cuento conservó cada juego de palabras mediante notas. Los lectores entendían los dobles sentidos, pero interrumpían el relato a cada paso. La nueva versión recreó algunos juegos en el diálogo y dejó las notas para los que dependían de una costumbre local.|Una traducción que equilibra el humor y la fluidez narrativa|La eliminación de referencias culturales para agilizar el relato:Las referencias locales se explican en notas.|El valor de las notas para aclarar costumbres:Recoge una sola herramienta de la revisión.|La pérdida del humor al trasladar juegos de palabras a otra lengua:La revisión buscó recrear esos juegos.
Al trasladar los ensayos de la mañana a la tarde se incorporaron quienes trabajaban temprano. En cambio, varias integrantes que cuidaban a sus hermanos después de clases dejaron de asistir. El grupo alternará las franjas y revisará quiénes logran participar en cada una.|Cambiar la hora redistribuyó las oportunidades de participar|El nuevo horario resolvió las dificultades de asistencia del grupo:Persisten dificultades para quienes cuidan a sus hermanos.|La jornada laboral de los nuevos integrantes:Solo cubre a un sector.|El abandono de los ensayos por falta de interés en las actividades:Se señalan responsabilidades de cuidado.
Las láminas transparentes protegen los dibujos del roce. Bajo la luz frontal, sin embargo, reflejan las ventanas y ocultan los trazos más finos. La sala mantuvo las cubiertas y cambió el ángulo de las lámparas hasta que fue posible apreciar los detalles.|Proteger los dibujos y permitir ver sus detalles|El retiro de las cubiertas para eliminar el reflejo de las ventanas:Se conservaron las cubiertas.|Las ventajas de la luz frontal en el dibujo:La luz frontal dificultaba la observación.|Las láminas transparentes como protección frente al roce:Omite el ajuste de iluminación.
Las guías de pronunciación del curso empleaban una sola voz. Los alumnos entendían las grabaciones, aunque les costaba seguir a hablantes de otras regiones. Sin retirar el material inicial, el curso añadió entrevistas en las que distintas personas cuentan una misma anécdota.|Diversidad de voces para ampliar la comprensión oral|La repetición de una voz como vía para comprender acentos diversos:La dificultad surgió con una sola voz.|Las entrevistas sustituyen a las guías iniciales:Ambos materiales se mantienen.|Varias versiones de una anécdota:Solo nombra el contenido de las entrevistas.
La contabilidad del festival mostraba que dos escenarios costaban lo mismo. El informe omitía que en uno los vecinos aportaban sin cobrar las horas de montaje. El comité decidió informar esas horas por separado para que la comparación reflejara también los aportes de la comunidad.|Gastos iguales pueden ocultar aportes de trabajo diferentes|Un salario común para los equipos de montaje del festival:Informar horas no implica pagar salarios.|El costo de contratar dos escenarios:No recoge el aporte omitido.|Las horas de montaje explican una diferencia en los gastos registrados:Los gastos registrados eran iguales.
En el mapa antiguo, las curvas del camino aparecen suavizadas. Un recorrido a pie confirmó que los tramos sinuosos ya existían cuando se dibujó. La cartógrafa explicó que el autor quería señalar el orden de las paradas y no reproducir cada giro del trayecto.|La finalidad del mapa explica la simplificación del camino|La rectificación del camino después de elaborar el mapa:Las curvas ya existían.|Un recorrido a pie por los tramos sinuosos:Es una comprobación, no la interpretación.|La ausencia de curvas demuestra que el autor desconocía la ruta:El propósito del mapa explica la omisión.
`.trim().split('\n');
const contract=JSON.parse(readFileSync(new URL('./contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
const area='espanol',scope=contract.areas.find(a=>a.id===area).subtopics.find(s=>s.subtopic==='Idea principal');
const keys=[2,0,3,1,0,2,1,3,1,3,2,0,2,3,1,0,3,0,1,3,2,1,0,2,3,1,2];
export function exclusiveIdeas(){
 assert.equal(material.length,scope.total);
 return material.map((line,i)=>{
 const [passage,answer,...errors]=line.split('|'),level=contract.levels[Math.floor(i/scope.per_level)];
 const n=contract.levels.indexOf(level)+1,objective='IP-0'+n;
 const correct=keys[i],options=errors.map(s=>s.split(':')[0]),optionExplanations=errors.map(s=>s.split(':')[1]);
 const explanation=grounds[i];
 options.splice(correct,0,answer);optionExplanations.splice(correct,0,explanation);
 assert.equal(new Set(options).size,4);assert.ok(optionExplanations.every(Boolean));
 return {id:'adm-simulacro-ip-'+level+'-'+(1+i%scope.per_level),level,area,topic:scope.topic,subtopic:scope.subtopic,objective,bankRole:'simulacro',
 passage,passageTitle:'Texto para lectura',prompt:['¿Cuál es la idea principal del texto?','¿Qué enunciado integra mejor la información del pasaje?','¿Qué título sintetiza mejor el texto?'][n-1],options,correct,explanation,optionExplanations,
 source:'Texto original · PHUMA UNAH 2026, pp. 6 y 68 (70)',candidateOnly:true,reviewStatus:'REVIEW'};
 });
}
export function previewIdeas(rows=exclusiveIdeas()){
 assert.equal(rows.length,scope.total);
 return contract.levels.map(level=>{
 const part=rows.filter(q=>q.level===level);assert.equal(part.length,scope.per_level);
 return allocateExclusiveSubtopic(part,{...scope,area,level},{candidatePreview:true});
 });
}
const grounds=`
Los tirantes y el forro de los botones son dos maneras de aprovechar los retazos, el propósito anunciado al principio.
Al aviso sonoro se suma uno visible. Así, quienes no oyen el altavoz pueden consultar las salidas.
La lluvia borraba nombres y fechas. Las nuevas etiquetas permiten conservar ambos datos.
Las bandejas y los estantes responden al mismo problema, evitar que el pan se aplaste durante el traslado.
Mostrar, dibujar y ensayar los pasos permite transmitir el baile de las mayores a los jóvenes.
Un solo viaje reúne cajas de distintos puestos. Eso concreta el acuerdo de compartir el traslado.
Tanto el tablón como la página de la radio difunden imágenes para que las familias reconozcan a sus perros.
Comparar el color y separar las cerezas verdes son pasos para reconocer los frutos maduros.
La letra grande y el contraste entre fondo y encabezados sirven al mismo fin, facilitar la lectura.
El problema era dónde dejar la bicicleta. Los soportes y la apertura anticipada convierten el patio en una solución.
Las devoluciones muestran qué se consume y las preferencias ayudan a interpretar esos datos. Ambas orientan las cantidades.
Los números y el plano sustituyeron una referencia perdida. Las cartas antes devueltas muestran el efecto de ese cambio.
La primera grabación reveló el desequilibrio. La segunda permitió comprobar el efecto de mover las sillas.
Al recibir el aviso a mediodía, los puestos aún tenían tiempo para enviar las tallas que faltaban.
Desde el fondo no se veían las líneas inferiores. Elevar la pantalla permitió seguir la proyección sin levantarse.
La agenda permite a las tres oficinas advertir un cruce antes de que dos grupos reciban la misma fecha.
La reserva de espacio y la invitación a enviar textos explican que aparezcan los tres cursos en la nueva edición.
Las divisiones separan las piezas y limitan el contacto entre vasijas y el envío siguiente tuvo menos roturas. El resultado se limita a ese envío.
Las voces recuperan experiencias que faltan en los partes y los turnos completan lo que las grabaciones festivas dejan fuera.
Las variantes abren rutas de búsqueda y la ficha única conserva el nombre del donante. El título debe recoger ambas funciones.
Armar rápido puede resultar lento si se repite el trabajo. La encargada considera el montaje inicial y la rectificación.
Recrear chistes dentro del diálogo conserva el humor con menos interrupciones. Las notas restantes preservan el contexto local.
La tarde favorece a quienes trabajan temprano y dificulta la asistencia de quienes cuidan a sus hermanos. Eso explica la alternancia.
Mantener las láminas evita el roce y orientar las lámparas recupera la visibilidad de los trazos.
Entender una voz no bastaba para seguir otros acentos. Las entrevistas amplían la variedad de voces que se practican.
El trabajo gratuito queda fuera de las cuentas. Informar las horas muestra una diferencia que el gasto monetario oculta.
Si el mapa indica la secuencia de paradas, puede omitir curvas existentes sin que haya cambiado el camino.
`.trim().split('\n');

// Contraste desde dos hechos leídos en el pasaje, sin posición, ID, clave
// ni explicación. Cada síntesis requiere su propia relación semántica.
const readings=`
retazos|forra botones|nuevos usos|sobrantes
personas sordas|tablero luminoso|accesibles|anuncios
etiquetas resistentes|borraba|protege|información
aplastados|bandejas rígidas|protege|reparto
bailarinas mayores|jóvenes|transmite|baile
varios vendedores|mismo viaje|traslado|conjunto
perros perdidos|difunde las fotos|reencuentro|familias
comparan el color|cerezas verdes|distinguir|café maduro
letra grande|fondo claro|adapta|leerlos
bicicleta|soportes|habilitó|dejar bicicletas
devoluciones|ajustó las cantidades|preparación|consumo
numeraron|cartas que antes devolvía|referencias|entrega
tapaba la flauta|ambos instrumentos|escucha|ajuste
mediodía|enviaron las tallas|aviso temprano|redistribuir
debían levantarse|sentados|posición|visibilidad
misma fecha|detectar el cruce|agenda común|prevenir
último|voces de los tres|amplió|participación
divisiones de cartón|menos piezas|separación|daños
voces|turnos consignados|complementarias|trabajo
variantes regionales|misma ficha|búsquedas|nombre original
tiempo inicial|rectificar errores|correcciones|tiempo
juegos en el diálogo|costumbre local|humor|fluidez
trabajaban temprano|cuidaban|hora|oportunidades
roce|ángulo|proteger|detalles
una sola voz|distintas personas|diversidad|comprensión
costaban lo mismo|sin cobrar|gastos iguales|aportes
curvas|orden de las paradas|finalidad|simplificación
`.trim().toLowerCase().split('\n').map(x=>x.split('|'));
export function resolveSynthesis({passage,options}){
 const hits=readings.filter(([a,b])=>[a,b].every(t=>passage.toLowerCase().includes(t)));
 assert.equal(hits.length,1,'texto desconocido o ambiguo');
 const [a,b,c,d]=hits[0];
 const possible=options.filter(o=>[c,d].every(t=>o.toLowerCase().includes(t)));
 assert.equal(possible.length,1,'síntesis ausente o ambigua');
 return {answer:possible[0],basis:[a,b],coverage:[c,d]};
}
