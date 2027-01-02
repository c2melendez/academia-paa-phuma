import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
// Dos pares por clase. Las dos últimas clases se reservan al simulacro.
const taxonomy=`cítrico|lima|mandarina|toronja|limón
felino|jaguar|tigre|leopardo|puma
ave|colibrí|tucán|pelícano|pingüino
roedor|castor|ardilla|hámster|ratón
insecto|abeja|libélula|escarabajo|avispa
arácnido|escorpión|araña|garrapata|ácaro
reptil|tortuga|camaleón|víbora|caimán
molusco|pulpo|calamar|almeja|caracol
árbol|cedro|caoba|abeto|sauce
flor|orquídea|dalia|azucena|amapola
metal|oro|plata|aluminio|zinc
planeta|Venus|Marte|Saturno|Neptuno
polígono|pentágono|hexágono|octágono|heptágono
unidad de masa|gramo|kilogramo|miligramo|tonelada
unidad de tiempo|hora|día|semana|mes
lengua|italiano|portugués|alemán|japonés
signo de puntuación|coma|punto|punto y coma|dos puntos
instrumento de cuerda|arpa|guitarra|violonchelo|contrabajo
prenda de vestir|falda|chaqueta|pantalón|blusa
mueble|armario|mesa|escritorio|cómoda
embarcación|yate|fragata|góndola|catamarán
herramienta manual|alicate|serrucho|tenaza|cincel
electrodoméstico|licuadora|tostadora|aspiradora|batidora
deporte|tenis|voleibol|béisbol|esgrima
figura retórica|anáfora|personificación|símil|metonimia
crustáceo|langosta marina|cangrejo|camarón|percebe
instrumento de percusión|bombo|platillo|timbal|pandereta`.split('\n').map(s=>s.split('|'));
const members=new Map(taxonomy.flatMap(([c,...xs])=>xs.map(x=>[x,c])));
const show=x=>'«'+x+'»';
function make(level,k,i){
 const j=Math.floor(i/2),u=i%2;
 const [c,...xs]=taxonomy[j],a=xs[2*u],b=xs[2*u+1],z=xs[2*(1-u)];
 const [d,y,t]=taxonomy[i<50?(j+7+u)%25:51-j];
 const bankRole=i<50?'estudio':'simulacro',objective='HY-0'+(k+1);
 let prompt,answers,why;
 if(!k){
  prompt='En un glosario, ¿qué clase reúne '+show(a)+' y '+show(b)+'?';
  answers=[c,d,taxonomy[(j+11)%25][0],taxonomy[(j+14)%25][0]];
  why=o=>'La clase '+show(o)+' incluye '+show(taxonomy.find(r=>r[0]===o)[1])+', no el par propuesto.';
 }else if(k===1){
  prompt='Una ficha de '+show(c)+' contiene '+show(a)+' y '+show(z)+'. ¿Qué palabra se puede añadir sin cambiar la categoría?';
  answers=[b,y,t,taxonomy[(j+12)%25][1]];
  why=o=>show(o)+' pertenece a la clase '+show(members.get(o))+'.';
 }else{
  prompt='Se archivaron '+show(a)+' y '+show(b)+' en una sección, y '+show(u?t:y)+' y '+show(u?y:t)+' en otra. ¿Qué par de rótulos abarca los ejemplos en ese orden?';
  answers=[c+' / '+d,d+' / '+c,c+' / '+c,d+' / '+d];
  why=o=>o===answers[1]?'Los rótulos están invertidos. El primero excluye '+show(a)+' y el segundo excluye '+show(y)+'.':o===answers[2]?'El segundo rótulo excluye '+show(y)+'.':'El primer rótulo excluye '+show(a)+'.';
 }
 const n=(j+u*2+k)%4,options=answers.slice(n).concat(answers.slice(0,n)),correct=options.indexOf(answers[0]);
 const explanation=answers[0]+'. '+show(a)+' y '+show(b)+' pertenecen a la clase '+show(c)+'.'+(k===2?' Tanto '+show(y)+' como '+show(t)+' son ejemplos de '+show(d)+'.':'');
 return {id:'adm-hy-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Hiperonimia',bankRole,objective,prompt,options,correct,explanation,optionExplanations:options.map(o=>o===answers[0]?explanation:why(o)+' '+explanation),familyId:objective+'-'+c,source:'PHUMA-UNAH-2026 · p. física 6 · relaciones semánticas'};
}
export function inspectHY(q){
 const words=[...q.prompt.matchAll(/«([^»]+)»/g)].map(m=>m[1]);
 const [a,b,c,d]=words;
 const fits=(x,label)=>taxonomy.some(([name,...examples])=>name===label&&examples.includes(x));
 const valid=q.options.filter(o=>{
  if(words.length===2)return fits(a,o)&&fits(b,o);
  if(words.length===3)return fits(b,a)&&fits(c,a)&&fits(o,a)&&o!==b&&o!==c;
  const [l,r]=o.split(' / ');return words.length===4&&fits(a,l)&&fits(b,l)&&fits(c,r)&&fits(d,r);
 });
 assert.equal(new Set(q.optionExplanations).size,4);assert.equal(new Set(q.options).size,4);assert.equal(valid.length,1,q.prompt);
 assert.equal(q.options[q.correct],valid[0]);assert(q.explanation.startsWith(valid[0]+'. '));assert.equal(q.optionExplanations[q.correct],q.explanation);return valid[0];
}
export function preflightHY(){
 const all=levels.flatMap((l,k)=>Array.from({length:54},(_,i)=>make(l,k,i)));
 assert.equal(auditIdentities(all).distinctStimuli,162);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectHY(q)}
 return all;
}
