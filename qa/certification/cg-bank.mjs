import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const people='Ana Berta Camila Diana Elena Fátima Gloria Helena Inés Julia Karla Laura Marta Nora'.split(' ');
const sets=[
 [
 ['@ guardó el «mapa» nuevo.','Sustantivo','Nombra el objeto guardado y admite el artículo el.'],
 ['@ preparó una sopa «caliente».','Adjetivo','Describe la sopa y concuerda con ella, como en sopas calientes.'],
 ['@ «escribió» dos cartas.','Verbo','Expresa la acción en pasado. En presente se transforma en escribe.'],
 ['@ dibujó «una» estrella.','Determinante','Introduce al nombre estrella y concuerda con él en femenino singular.']
 ],[
 ['@ regresó «ayer» de la feria.','Adverbio','Sitúa el regreso en el tiempo y responde a cuándo.'],
 ['@ abrió la caja «con» cuidado.','Preposición','Introduce el término cuidado para expresar el modo de abrir.'],
 ['@ llamó «pero» nadie respondió.','Conjunción','Enlaza dos oraciones y marca un contraste.'],
 ['@ compró la revista y «la» leyó.','Pronombre','Sustituye a la revista como complemento de leyó.']
 ],[
 ['@ vio un techo bajo y esperó «bajo» el alero.','Preposición','El primer bajo describe el techo. El marcado introduce el lugar donde esperó.'],
 ['@ llegó temprano al primer ensayo y al segundo llegó «tarde».','Adverbio','Modifica llegó e indica cuándo. No nombra una parte del día.'],
 ['@ abrió la puerta y oyó un «bajo» en la orquesta.','Sustantivo','El artículo un introduce el nombre de un instrumento o voz. No introduce un lugar.'],
 ['@ llevaba una camisa «clara» y habló con claridad.','Adjetivo','La palabra marcada concuerda con camisa. En plural sería camisas claras.']
 ]];
const why={Sustantivo:'Un sustantivo nombra una entidad.',Adjetivo:'Un adjetivo atribuye una propiedad al nombre.',Verbo:'Un verbo admite flexión de tiempo y persona.',Determinante:'Un determinante presenta o delimita un sustantivo.',Adverbio:'Un adverbio puede precisar las circunstancias de una acción.',Preposición:'Una preposición introduce un término.',Conjunción:'Una conjunción enlaza unidades.',Pronombre:'Un pronombre puede ocupar el lugar de un grupo nominal.'};
export function solveCG(text,options){
 const rules=[[/el «[^»]+» nuevo/,'Sustantivo'],[/sopa «[^»]+»/,'Adjetivo'],[/«[^»]+» dos/,'Verbo'],[/«una» [a-záéíóú]+/,'Determinante'],[/regresó «[^»]+»/,'Adverbio'],[/caja «con» [a-záéíóú]+/,'Preposición'],[/, «pero» nadie/,'Conjunción'],[/«la» leyó/,'Pronombre'],[/esperó «bajo» el/,'Preposición'],[/llegó «tarde»/,'Adverbio'],[/un «bajo» en/,'Sustantivo'],[/[a-z]+ «clara»/,'Adjetivo']];
 const matches=rules.filter(([r])=>r.test(text));assert.equal(matches.length,1,text);
 const key=matches[0][1];assert.equal(options.filter(o=>o===key).length,1);return key;
}
export function inspectCG(q){
 const key=solveCG(q.prompt,q.options);assert.equal(new Set(q.options).size,4);
 assert.equal(q.options[q.correct],key);assert(q.explanation.startsWith(key+'. '));
 assert.deepEqual(q.optionExplanations,q.options.map(o=>o===key?q.explanation:why[o]+' '+q.explanation));return key;
}
export function preflightCG(){
 const all=levels.flatMap((level,k)=>Array.from({length:56},(_,i)=>{
 const bankRole=i<50?'estudio':'simulacro',objective='CG-0'+(k+1);
 const [phrase,key,reason]=sets[k][i%4],person=people[Math.floor(i/4)];
 const context=['En la biblioteca','Durante el viaje','Al salir de clase','Esa semana','En la capital','En su pueblo','Antes de la fiesta','En la escuela','En casa','Durante las vacaciones','En la oficina','En la costa','En el barrio','Durante su visita'][Math.floor(i/4)];
 const j=Math.floor(i/4);
 const variants=[
 ['mapa','libro reloj mantel espejo cuadro abrigo cuaderno diario retrato tablero disco vestido dibujo álbum'],
 ['caliente','sabrosa espesa nutritiva deliciosa deliciosa ligera fría suave cremosa picante aromática tibia exquisita salada'],
 ['escribió','envió recibió leyó guardó compró encontró perdió rompió abrió firmó preparó revisó entregó redactó'],
 ['estrella','flor nube casa ventana montaña plaza mochila escuela silla puerta fruta planta taza estatua'],
 ['ayer','hoy temprano tarde anoche enseguida después ayer pronto rápidamente lentamente finalmente antes recientemente anteayer'],
 ['cuidado','cautela cariño paciencia destreza atención precisión prudencia delicadeza calma rapidez habilidad dificultad facilidad entusiasmo'],
 ['llamó','preguntó insistió gritó escribió saludó telefoneó llamó consultó habló preguntó insistió escribió saludó gritó'],
 ['revista','novela carta noticia crónica nota historia receta reseña fábula guía biografía obra leyenda lista'],
 ['alero','puente techo árbol toldo balcón portal arco pórtico tejado refugio cobertizo sol cielo paraguas'],
 ['ensayo','curso partido taller debate acto encuentro concierto viaje turno festival entrenamiento examen evento desfile'],
 ['orquesta','banda grabación actuación pieza canción melodía presentación composición obra sinfonía función ópera agrupación sala'],
 ['camisa','blusa falda chaqueta gorra bufanda prenda corbata túnica camiseta sudadera capa blusa falda chaqueta']
 ];
 const [word,forms]=variants[4*k+i%4],variant=forms.split(' ')[j];
 const sentence=phrase.replace(word,variant);
 const prompt=context+', '+sentence.replace('@',person).replace(' «pero»',', «pero»')+' ¿Qué categoría tiene la palabra entre comillas?';
 const choices=sets[k].map(x=>x[1]),p=(i+Math.floor(i/4))%4,options=choices.slice(p).concat(choices.slice(0,p));
 const explanation=key+'. '+(k===0&&i%4===1?'Expresa una propiedad de la sopa y concuerda en femenino singular.':k===0&&i%4===2?'Señala lo que hizo '+person+' en el pasado. Admite cambio de tiempo y persona.':k===1&&i%4===0?'Modifica el verbo regresó y señala una circunstancia de la acción.':reason.replaceAll(word,variant).replace('camisas claras','prendas claras'));
 return {id:'adm-cg-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Categorías gramaticales',bankRole,objective,prompt,options,correct:options.indexOf(key),explanation,optionExplanations:options.map(o=>o===key?explanation:why[o]+' '+explanation),familyId:objective+'-'+key,source:'PHUMA-UNAH-2026 · p. física 6 · morfología'};
 }));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectCG(q)}
 return all;
}
