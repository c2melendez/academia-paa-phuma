import {geneticsCoverageCase} from './geneticsStudyCoverage.js';
// ADM Genética: 150 candidatos de Estudio, no importados en BANK.
// 15 diseños de práctica, 10 variantes controladas por diseño. El contenido
// finito justifica repetir operaciones con datos/condiciones distintos.
// Guía PRE-U UNAH 2026 p. impresa 7, genética, herencia, ABO y Rh.
// Cobertura de los ocho objetivos GE-01..08; no sustituye las seis reservas de Simulacro.
const levels=['basico','intermedio','avanzado'];
const families=[
 ['gametos','escala-alteracion','alelos','cambios-secuencia','abo-tipificacion'],
 ['recesivo','contraste-genotipo-ambiente','codominancia','abo-cruce','rh-cruce'],
 ['dos-loci','exactamente-uno','alcance-evidencia-hereditaria','ligado-x','dos-sistemas']
];
const allele=['A','B','C','E','F','G','H','J','K','M'];
const gen=(u,i)=>[u+u,u+u.toLowerCase(),u.toLowerCase()+u.toLowerCase()][i];
const frac=(n,d)=>{const gcd=(a,b)=>b?gcd(b,a%b):a,g=gcd(n,d);return d===g?String(n/g):n/g+'/'+d/g;};
const cross=(a,b)=>[...a].flatMap(x=>[...b].map(y=>[x,y].sort().join('')));
const fmt=x=>typeof x==='number'?String(x):x;
// Keep wrong alternatives tied to specific miscalculations, not random offsets.
function item(level,j,k,reviewChoices=false){
 const u=allele[k],v=u.toLowerCase(),n=4*(k+3),h=2*(k+2);
 let prompt,key,wrong,why,objective='GE-02';
 const w=(x,r)=>[x,r];
 const coverage=geneticsCoverageCase(level,j,k);
 if(coverage){({prompt,key,wrong,why,objective}=coverage);}else 
 if(level==='basico'){
  if(j===0){const g=gen(u,k%3),N=12+4*k,prob=[1,.5,0][k%3];key=N*prob;prompt='En un modelo de segregación, un individuo '+g+' produce '+N+' gametos. ¿Cuántos se esperan con el alelo '+u+'?';wrong=prob===0?[w(N,'Contaste todos los gametos aunque el individuo no posee '+u+'.'),w(N/2,'Supusiste heterocigosis.'),w(2*N,'Contaste dos alelos por gameto.')]:prob===1?[w(0,'Confundiste el alelo solicitado con el alternativo.'),w(N/2,'Supusiste heterocigosis.'),w(2*N,'Contaste dos alelos por gameto.')]:[w(N,'Supusiste que todos reciben '+u+'.'),w(0,'Ignoraste el alelo '+u+'.'),w(2*N,'Contaste dos alelos por gameto.')];why='Cada gameto recibe un alelo; '+g+' aporta '+u+' con probabilidad '+prob+'. Multiplica '+N+' por esa probabilidad.';}
  if(j===2){const a=k+2,b=k+4,c=2*k+8;key=2*a+b;prompt='En un grupo diploide hay '+a+' individuos '+gen(u,0)+', '+b+' '+gen(u,1)+' y '+c+' '+gen(u,2)+'. ¿Cuántas copias del alelo '+u+' hay en total?';wrong=[w(a+b,'Contaste individuos portadores, no copias.'),w(2*a,'Omitiste la copia de cada heterocigoto.'),w(2*(a+b+c),'Contaste todos los alelos de ambos tipos.')];
   if(reviewChoices){
    const [carriers,onlyHomo,bothTypes]=wrong;
    const onlyHetero=w(b,'Solo contaste la copia de cada heterocigoto. Faltan las dos copias que aporta cada '+gen(u,0)+'.');
    const doubleHetero=w(2*(a+b),'Asignaste dos copias a cada heterocigoto, aunque solo una coincide con el alelo pedido.');
    const extra=w(2*a+b+c,'Sumaste una copia por cada '+gen(u,2)+', que no aporta el alelo solicitado.');
    // Vary the errors themselves, preserving the reviewed prompt and answer.
    wrong=[
     [extra,bothTypes,doubleHetero], [onlyHomo,carriers,onlyHetero],
     [doubleHetero,onlyHetero,carriers], [bothTypes,carriers,extra],
     [onlyHomo,doubleHetero,onlyHetero], [doubleHetero,extra,bothTypes],
     [onlyHetero,onlyHomo,carriers], [extra,onlyHomo,doubleHetero],
     [carriers,onlyHetero,extra], [bothTypes,doubleHetero,extra]
    ][k];
   }
   why='Cada '+gen(u,0)+' aporta dos copias y cada '+gen(u,1)+' una: 2 × '+a+' + '+b+'.';}
  if(j===3){objective='GE-01';const alphabet='ACGT',a=Array.from({length:12},(_,i)=>alphabet[i===0?k%4:i===1?Math.floor(k/4):(i*i+k+i*k)%4]).join(''),positions=Array.from({length:1+k%5},(_,i)=>(k+2*i)%12),b=[...a].map((x,i)=>positions.includes(i)?alphabet[(alphabet.indexOf(x)+1)%4]:x).join('');key=positions.length;prompt='Dos fragmentos de ADN alineados, sin inserciones ni pérdidas, se leen '+a+' y '+b+'. ¿En cuántas posiciones difieren?';wrong=[w(key+1,'Contaste una posición adicional que no cambia.'),w(0,'Ignoraste las diferencias.'),w(12,'Contaste la longitud completa, no las diferencias.')];why='Compara posición por posición. Difieren en las posiciones '+positions.map(i=>i+1).sort((a,b)=>a-b).join(', ')+'.';}
  if(j===4){objective='GE-04';const a=k+3,b=k+5,c=2*k+10,d=3*k+11;key=a+b;prompt='En el modelo ABO habitual, se registran '+a+' individuos IAIA, '+b+' IAi, '+c+' IAIB y '+d+' ii. ¿Cuántos tienen grupo A?';wrong=[w(a,'Omitiste los heterocigotos IAi.'),w(a+b+c,'Incluiste el grupo AB.'),w(d,'Contaste únicamente el grupo O.')];
   if(reviewChoices){
    const [onlyAA,includeAB]=wrong;
    const onlyAi=w(b,'Contaste solo los IAi. También los IAIA tienen grupo A.');
    const copiesAA=w(2*a,'Contaste dos alelos por cada IAIA y omitiste a los IAi. Se piden personas.');
    const copiesA=w(2*a+b,'Ese valor coincide con las copias del alelo IA en el grupo A y también con el número de personas del grupo O. Cuenta una sola vez a cada persona del grupo A.');
    const onlyAB=w(c,'Contaste únicamente a los IAIB. Su grupo es AB.');
    wrong=[
     [includeAB,onlyAB,copiesA], [onlyAi,copiesAA,onlyAA],
     [onlyAB,onlyAA,copiesAA], [onlyAi,copiesA,includeAB],
     [copiesAA,onlyAi,includeAB], [copiesA,onlyAB,includeAB],
     [onlyAA,onlyAi,copiesAA], [copiesA,copiesAA,onlyAB],
     [onlyAA,includeAB,onlyAi], [onlyAB,includeAB,copiesA]
    ][k];
   }
   why='IAIA e IAi expresan grupo A; IAIB es AB e ii es O. Suma '+a+' + '+b+'.';}
 }else if(level==='intermedio'){
  if(j===0){const g1=gen(u,1),g2=gen(u,k%2?2:1),out=cross(g1,g2),target=gen(u,2),count=out.filter(x=>x===target).length;key=n*count/4;prompt='En un modelo de dominancia completa, se cruzan '+g1+' × '+g2+'. De '+n+' descendientes, ¿cuántos se esperan con '+'fenotipo recesivo'+'?';wrong=key===n/2?[w(n/4,'Usaste un cuarto en vez de la proporción del cruce.'),w(3*n/4,'Usaste tres cuartos sin contar las casillas pertinentes.'),w(n,'Supusiste que todos cumplen la condición.')]:[w(n/2,'Contaste dos de las cuatro combinaciones.'),w(3*n/4,'Contaste el complemento.'),w(n,'Supusiste que todos cumplen la condición.')];why='Los cuatro resultados equiprobables son '+out.join(', ')+'. '+count+' de cuatro corresponden a '+target+'; aplica esa fracción a '+n+'.';}
  if(j===2){const g1=gen(u,1),g2=gen(u,k%2?0:2);key=n/2;prompt='En una especie hipotética con codominancia, '+gen(u,0)+' expresa solo el rasgo P, '+gen(u,1)+' expresa P y Q, y '+gen(u,2)+' expresa solo Q. Se cruzan '+g1+' × '+g2+'. ¿Cuántos de '+n+' descendientes se esperan con ambos rasgos?';wrong=[w(n/4,'Usaste la probabilidad de un homocigoto en otro cruce.'),w(0,'Ignoraste que ambos alelos pueden reunirse.'),w(n,'Supusiste que todos serán heterocigotos.')];why='El heterocigoto aporta cada alelo en la mitad de sus gametos y el homocigoto aporta uno solo; dos casillas de cuatro son '+gen(u,1)+'.';}
  if(j===3){objective='GE-04';const mode=k%2,first=mode?'IAIB':'IAi',second=mode?'IBi':'IAi',target=mode?'AB':'O';key=n/4;prompt='Modelo ABO habitual: cruce '+first+' × '+second+'. ¿Cuántos de '+n+' descendientes se esperan de grupo '+target+'?';wrong=[w(n/2,'Contaste dos combinaciones en lugar de una.'),w(3*n/4,'Contaste el complemento del grupo pedido.'),w(0,'Excluiste una combinación posible de alelos.')];why=mode?'IAIB aporta IA o IB; IBi aporta IB o i. Solo IA con IB produce AB. Una de cuatro casillas.':'IAi × IAi da IAIA, IAi, IAi e ii. Solo ii expresa O. Una de cuatro casillas.';}
  if(j===4){objective='GE-06';const first='Dd',second=k%2?'dd':'Dd',count=second==='dd'?2:3;key=n*count/4;prompt='En el modelo Rh simplificado D domina sobre d. Cruce '+first+' × '+second+'. De '+n+' descendientes, ¿cuántos se esperan Rh positivos?';wrong=key===n/2?[w(n/4,'Usaste un cuarto sin enumerar el cruce.'),w(3*n/4,'Usaste la proporción de Dd × Dd.'),w(n,'Ignoraste la combinación dd.')]:[w(n/4,'Contaste los Rh negativos.'),w(n/2,'Usaste la proporción de Dd × dd.'),w(n,'Ignoraste la combinación dd.')];why='Rh positivo requiere al menos un D en el modelo. Hay '+count+' casillas positivas de cuatro; multiplica '+n+' por '+count+'/4.';}
 }else{
  if(j===0){const N=16*(k+2),g2=k%2?'AaBb':'aabb',m=g2==='aabb'?4:9;key=N*m/16;prompt='Modelo de dos genes independientes, dominancia completa en ambos: AaBb × '+g2+'. De '+N+' descendientes, ¿cuántos se esperan con ambos fenotipos dominantes?';wrong=[w(N/16,'Contaste una sola combinación de dos loci.'),w(N/2,'Usaste una probabilidad de un locus para los dos.'),w(N,'Supusiste ambos fenotipos dominantes en todos.')];why='Multiplica las probabilidades dominantes independientes de cada locus: '+(g2==='aabb'?'1/2 × 1/2':'3/4 × 3/4')+'; aplica el producto a '+N+'.';}
  if(j===1){const K=3+k%5,R=k<5?1:2,den=4**K,ways=R===1?K:K*(K-1)/2,num=ways*3**(K-R);key=frac(num,den);prompt='En una especie hipotética '+gen(u,1)+' × '+gen(u,1)+', con dominancia completa y '+K+' nacimientos independientes, ¿cuál es la probabilidad de exactamente '+R+(R===1?' descendiente':' descendientes')+' con fenotipo recesivo?';wrong=[w(frac(3**(K-R),den),'Contaste una sola secuencia de resultados.'),w(frac(1,4),'Diste la probabilidad de un nacimiento recesivo aislado.'),w(frac(1,den),'Calculaste la probabilidad de que todos fueran recesivos.')];why='Hay '+ways+' maneras de ubicar '+R+' nacimientos recesivos entre '+K+'. Cada secuencia tiene probabilidad (1/4)^'+R+' × (3/4)^'+(K-R)+'. Multiplica por '+ways+'.';}
  if(j===3){objective='GE-07';const N=4*(k+5);key=N/4;prompt='En el modelo XX/XY, una madre XᴬXᵃ y un padre XᴬY tienen descendencia. La variante recesiva a se manifiesta en XᵃY y XᵃXᵃ, con penetrancia completa. Si se esperan '+N+' nacimientos con cuatro combinaciones cromosómicas equiprobables, ¿cuántos se esperan XY con el rasgo?';wrong=[w(N/2,'Contaste todos los XY o todos los que reciben Xᵃ.'),w(0,'Ignoraste que la madre puede aportar Xᵃ.'),w(3*N/4,'Contaste las otras tres combinaciones.')];why='Los resultados son XᴬXᴬ, XᴬXᵃ, XᴬY y XᵃY. Solo el último cumple ambas condiciones; un cuarto de '+N+'.';}
  if(j===4){objective='GE-06';const N=16*(k+3),second=k%2?'ii dd':'IAi Dd',count=second==='ii dd'?4:3;key=N*count/16;prompt='Modelo simplificado: ABO y Rh segregan independientemente. Cruce IAi Dd × '+second+'. De '+N+' descendientes, ¿cuántos se esperan de grupo O y Rh positivo?';wrong=[w(N/2,'Usaste una probabilidad marginal, sin exigir ambos rasgos.'),w(N/16,'Contaste solo una casilla de dieciséis.'),w(N,'Supusiste que todos cumplen ambas condiciones.')];why=second==='ii dd'?'La probabilidad de ii es 1/2 y la de Rh positivo es 1/2; su producto es 1/4.':'La probabilidad de ii es 1/4 y la de Rh positivo es 3/4; su producto es 3/16.';}
 }
 const values=[key,...wrong.map(x=>x[0])].map(fmt);
 if(new Set(values).size!==4)throw Error('Nonunique '+level+'/'+j+'/'+k+': '+values);
 const explanation=why+' Resultado: '+fmt(key)+'.';
 const feedback=[explanation,...wrong.map(x=>x[1]+' '+explanation)];
 const order=[0,1,2,3].map(i=>(i+j+k+levels.indexOf(level))%4);
 return {id:'adm-estudio-genetica-'+level+'-'+String(j*10+k+1).padStart(3,'0'),area:'naturales',topic:'Biología',subtopic:'Genética',level,objective,familyId:'genetica-estudio-'+(coverage?.family??families[levels.indexOf(level)][j]),prompt,options:order.map(i=>values[i]),correct:order.indexOf(0),explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(order.map((v,i)=>[i,feedback[v]])),source:'Original ADM; Guía PRE-U UNAH 2026 p. impresa 7; calibración cualitativa.',anchorPrintedPage:7,bankVersion:coverage?2:1,bankRole:'estudio',candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW',variationClass:k===0?'ORIGINAL_DESIGN_CANDIDATE':coverage?'CONSOLIDACION_CONTROLADA_CANDIDATE':'CONSOLIDACION_PARAMETRICA',reasoningDepth:level==='avanzado'?'multi-step':level==='intermedio'?'applied':'recognition'};
}
export const geneticsStudyCandidates=levels.flatMap(l=>families[levels.indexOf(l)].flatMap((_,j)=>Array.from({length:10},(_,k)=>item(l,j,k))));

// Private comparison only. Keep the 150 historical payloads untouched.
export const reviewAlleleChoices=()=>Array.from({length:10},(_,k)=>item('basico',2,k,true));
export const reviewABOChoices=()=>Array.from({length:10},(_,k)=>item('basico',4,k,true));
