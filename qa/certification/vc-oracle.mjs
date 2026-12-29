// Lectura independiente. Únicas entradas: pasaje con consigna y alternativas
// sin posición. Los dos indicios sitúan el uso y la raíz de la paráfrasis.
import assert from 'node:assert/strict';
const senses=`
conciso|pocas palabras|breve
diligente|cuidado y constancia|aplicado
objetivo|preferencias personales|imparcial
viable|recursos y personal|realizable
matizó|nuevos datos|precisiones
provisionales|somete a contraste|sujetas a revisión
provisional|materiales originales|temporal
dispar|los aumentó|desigual
objetivo|mismos indicadores|verificables
viable|sala nocturna|llevarse a cabo
estéril|acuerdo|improductiva
sugestivo|muestras independientes|pista
objetivo|marco teórico|controlable
viable|vehículos|financiera no está
escueto|sola línea|breve
tenue|apenas|débil
asidua|todos los días|frecuente
árido|sin humedad|seco
frágil|romper|delicado
aplazó|después|pospuso
nítida|cada letra|clara
colmar|borde|llenar
gradual|poco a poco|progresiva
prescindible|igual sin ella|opcional
cordial|afecto|amable
opaco|bloquea|impide
efímero|esa tarde|corta
holgado|sobraba|amplio
remoto|seis horas|lejano
sereno|calma|tranquilo
escasean|pocos|muy pocas
reacio|resistía|poco dispuesto
inerte|sin moverse|inmóvil
pulcro|suciedad|limpio
banco|sentarse|asiento
planta|escaleras|piso
copa|ramas|superior
carta|plato|menú
sierra|tabla|corte
capital|financiar|fondos
vela|cera|luminosa
muelle|lancha|embarque
pico|zanja|zanjas
red|sardinas|pesca
gratuita|adultos pagan|menores de doce
parcial|faltan los votos|solo una parte
local|municipio|municipio
temporal|retirará|duración
exclusivo|autos|reservado para bicicletas
mínimo|o más|más baja
anual|cada año|cada año
voluntaria|sin recibir sanciones|elección
posible|cambiar|podría
indicio|más señales|por comprobar
estima|no ha contado|grandes rasgos
supone|espera el aviso|sin confirmación
confirmó|acta|verificó
pendiente|debe decidir|sin resolver
tentativo|modificarse|cambios
descartó|presentes|excluyó
audible|oír|oído
rígido|curvarlo|doblar
hoja|cuaderno|papel
único|viernes|solo uno
prevé|autorización|proyecta
ratón|cursor|control
rectificó|errónea|corrigió
compiló|volumen|reunió
restringió|para beber|limitó
corroboró|coincidían|respaldó
desglosó|separados|detalló
alternó|cada intervención|intercaló
convergen|sola vía|juntan
redistribuir|cada aula|reparto
evocó|memoria|recordó
austera|adornos|sobria
tajante|cualquier cambio|sin concesiones
discreto|dos unidades|modesta
difiere|cerro|distingue
uniforme|siete centímetros|semejante
paulatina|cada semana|etapas
atajaron|dejó de avanzar|frenaron
reticente|evitó|reservada
remontó|al tercero|recuperó
inédito|editorial|sin publicar
corriente|boya|agua
cuadro|filas|tabla
registro|tecnicismos|lenguaje
margen|elegir|libertad
clave|explicaba|decisivo
cauce|procedimiento|tramitación
perfil|destrezas|requisitos
frente|aire frío|atmosférico
raíz|permiso extraviado|causa
respaldo|votó|apoyo
borrador|imprenta|preliminar
preferente|entrar después|pasar antes
compatible|sin adaptar|apta
proporcional|duplica|razón fija
autónoma|horarios|turnos
prorrogable|extenderla|extensión
paralelo|mismo programa|equivalente
selectiva|vidrio|ciertos
promedio|igual cantidad|media
vigente|aún no se cobra|este momento
atribuye|firma|autoría
pronostica|espera recoger|anticipa
aparente|paredes|percibida
postula|para probarla|plantea
preliminar|por puntuar|anterior
documentada|cartas fechadas|registros
condensó|esenciales|sintetizó
fecunda|cuatro proyectos|resultados
trama|enlazan|enlace
flexible|última semana|ajustable
sugiere|debe comparar|posibilidad
sobrio|exageraciones|mesurado
operacional|minutos|medida
tácito|sin pactarlo|conducta
residual|después de pagar|remanente
medió|propuestas|diálogo
homologar|formato común|normalizar
subyacente|sin figurar|de fondo
consolidar|balances|balance conjunto
desestima|rechaza|deniega
periférico|una nota|secundario
sustantivo|quién podía|esencial
equívoco|mediocre|lecturas
lícito|derecho|admisible
inocuo|ruptura|inofensivo
frugal|despensa|sobria
fecundidad|preguntas|abrir investigaciones
concesión|rival|puntual
coyuntural|pasajero|momento
parsimonia|menos supuestos|economía
lectura|retrato|interpretación
articular|transbordos|coordinar
moneda|garantías|negociar
gravedad|solemnidad|seriedad
lente|perspectiva|enfoque
decantar|preferían|inclinarse
eco|radios|repercusión
ancla|partida|referencia
intervenir|pavimento|obras
saldo|acuerdos culturales|general
suficiente|méritos|basta
necesaria|residencia|insuficiente
relativa|clasificación|posición
nominal|compra menos|cifra
parcialmente|indemnización|una de las pretensiones
condicionada|plano|exigencia
complementaria|sesiones|apoyo
subsidiaria|municipio paga|insuficiencia
acotada|urbanos|entorno
plausible|otra lectura|razonable
refuta|1908|generalización
conjetural|analogía|inferido
robusta|apenas varió|estable
presunto|comprobar la firma|provisional
consistente|comercio|compatible
inconcluso|se suspendió|sin completar
cautela|contabilizarlos|prudencia
sistematizó|matriz|criterio común
ambivalente|teme|dividido
vehículo|nietos|transmisión
vinculante|obliga|obligatorio
atribuible|consumo|explicarse
umbral|activa|activación
`.trim().split('\n').map(x=>x.split('|'));
export function solveVC(prompt,options){
 const s=prompt.toLowerCase();
 const hits=senses.filter(([term,cue])=>s.includes(term)&&s.includes(cue));
 assert.equal(hits.length,1,'indicios '+prompt);
 const [word,cue,meaning]=hits[0];
 const found=options.filter(o=>o.toLowerCase().includes(meaning));
 assert.equal(found.length,1,'sentido '+word);
 return {word,cue,meaning,answer:found[0]};
}
