// Derive keys from visible questions, without importing the generator or using its family tags.
import assert from 'node:assert/strict';
const gcd=(a,b)=>b?gcd(b,a%b):a;
const rational=(n,d=1)=>{assert.ok(Number.isSafeInteger(n)&&Number.isSafeInteger(d)&&n>=0&&d>0);const g=gcd(n,d);return n/g+'/'+d/g;};
function parseOption(v){const m=/^(\d+)(?:\/(\d+))?$/.exec(v);assert.ok(m,'unsupported numeric option '+v);return rational(+m[1],+(m[2]??1));}
const offspring=(a,b)=>Array.from(a).flatMap(x=>Array.from(b).map(y=>[x,y]));
const count=(xs,p)=>xs.filter(p).length;
const homo=g=>g[0]===g[1];
const uppercase=x=>x===x.toUpperCase();
const recessive=g=>g.every(x=>!uppercase(x));
const dominant=g=>g.some(uppercase);
const asExpected=(n,rows,condition)=>rational(n*count(rows,condition),rows.length);
const aboTokens=g=>{const t=g.match(/IA|IB|i/g);assert.equal(t?.join(''),g);assert.equal(t.length,2);return t;};
const aboPhenotype=g=>g.includes('IA')?(g.includes('IB')?'AB':'A'):g.includes('IB')?'B':'O';
export function reconstructGeneticsStudy(p){
 let m;
 if((m=/^En un modelo de segregación, un individuo ([A-Za-z]{2}) produce (\d+) gametos\. ¿Cuántos se esperan con el alelo ([A-Z])\?$/.exec(p))){return rational(+m[2]*count([...m[1]],x=>x===m[3]),2);}
 if((m=/^Una muestra diploide tiene (\d+) individuos ([A-Za-z]{2}), (\d+) ([A-Za-z]{2}) y (\d+) ([A-Za-z]{2})\. ¿Cuántos son heterocigotos para ese gen\?$/.exec(p))){return rational([[+m[1],m[2]],[+m[3],m[4]],[+m[5],m[6]]].reduce((s,[n,g])=>s+(homo(g)?0:n),0));}
 if((m=/^En un grupo diploide hay (\d+) individuos ([A-Za-z]{2}), (\d+) ([A-Za-z]{2}) y (\d+) ([A-Za-z]{2})\. ¿Cuántas copias del alelo ([A-Z]) hay en total\?$/.exec(p))){return rational([[+m[1],m[2]],[+m[3],m[4]],[+m[5],m[6]]].reduce((s,[n,g])=>s+n*count([...g],x=>x===m[7]),0));}
 if((m=/^Dos fragmentos de ADN alineados, sin inserciones ni pérdidas, se leen ([ACGT]+) y ([ACGT]+)\. ¿En cuántas posiciones difieren\?$/.exec(p))){assert.equal(m[1].length,m[2].length);return rational([...m[1]].reduce((s,x,i)=>s+(x!==m[2][i]),0));}
 if((m=/^En el modelo ABO habitual, se registran (\d+) individuos (IAIA), (\d+) (IAi), (\d+) (IAIB) y (\d+) (ii)\. ¿Cuántos tienen grupo A\?$/.exec(p))){return rational([[+m[1],m[2]],[+m[3],m[4]],[+m[5],m[6]],[+m[7],m[8]]].reduce((s,[n,g])=>s+(aboPhenotype(aboTokens(g))==='A'?n:0),0));}
 if((m=/^En un modelo de dominancia completa, se cruzan ([A-Za-z]{2}) × ([A-Za-z]{2})\. De (\d+) descendientes, ¿cuántos se esperan con (fenotipo recesivo|genotipo heterocigoto)\?$/.exec(p))){return asExpected(+m[3],offspring(m[1],m[2]),m[4]==='fenotipo recesivo'?recessive:g=>!homo(g));}
 if((m=/^En una especie hipotética con codominancia, ([A-Za-z]{2}) expresa solo el rasgo P, ([A-Za-z]{2}) expresa P y Q, y ([A-Za-z]{2}) expresa solo Q\. Se cruzan ([A-Za-z]{2}) × ([A-Za-z]{2})\. ¿Cuántos de (\d+) descendientes se esperan con ambos rasgos\?$/.exec(p))){const canonical=g=>[...g].sort().join('');assert.ok(homo(m[1])&&homo(m[3])&&!homo(m[2]));return asExpected(+m[6],offspring(m[4],m[5]),g=>canonical(g)===canonical(m[2]));}
 if((m=/^Modelo ABO habitual: cruce (\w+) × (\w+)\. ¿Cuántos de (\d+) descendientes se esperan de grupo (A|B|AB|O)\?$/.exec(p))){return asExpected(+m[3],offspring(aboTokens(m[1]),aboTokens(m[2])),g=>aboPhenotype(g)===m[4]);}
 if((m=/^En el modelo Rh simplificado D domina sobre d\. Cruce ([Dd]{2}) × ([Dd]{2})\. De (\d+) descendientes, ¿cuántos se esperan Rh positivos\?$/.exec(p))){return asExpected(+m[3],offspring(m[1],m[2]),g=>g.includes('D'));}
 if((m=/^Modelo de dos genes independientes, dominancia completa en ambos: ([Aa]{2}[Bb]{2}) × ([Aa]{2}[Bb]{2})\. De (\d+) descendientes, ¿cuántos se esperan con ambos fenotipos dominantes\?$/.exec(p))){const a=offspring(m[1].slice(0,2),m[2].slice(0,2)),b=offspring(m[1].slice(2),m[2].slice(2)),rows=a.flatMap(x=>b.map(y=>[x,y]));return asExpected(+m[3],rows,([x,y])=>dominant(x)&&dominant(y));}
 if((m=/^En una especie hipotética ([A-Za-z]{2}) × ([A-Za-z]{2}), con dominancia completa y (\d+) nacimientos independientes, ¿cuál es la probabilidad de exactamente (\d+) descendientes? con fenotipo recesivo\?$/.exec(p))){const rows=offspring(m[1],m[2]),K=+m[3],R=+m[4];assert.ok(K<=12&&R<=K);let counts=[1];for(let i=0;i<K;i++){const next=Array(counts.length+1).fill(0);for(const [j,n] of counts.entries())for(const child of rows)next[j+(recessive(child)?1:0)]+=n;counts=next;}return rational(counts[R],counts.reduce((a,b)=>a+b,0));}
 if((m=/^En una muestra genotipada de una especie con dominancia completa, hay (\d+) individuos ([A-Za-z]{2}), (\d+) ([A-Za-z]{2}) y (\d+) ([A-Za-z]{2})\. Si se selecciona al azar un individuo con fenotipo dominante, ¿cuál es la probabilidad de que sea homocigoto dominante\?$/.exec(p))){const rows=[[+m[1],m[2]],[+m[3],m[4]],[+m[5],m[6]]].filter(([,g])=>dominant([...g]));return rational(rows.filter(([,g])=>homo(g)).reduce((s,[n])=>s+n,0),rows.reduce((s,[n])=>s+n,0));}
 if((m=/^En el modelo XX\/XY, una madre (XᴬXᵃ) y un padre (XᴬY) tienen descendencia\. La variante recesiva a se manifiesta en XᵃY y XᵃXᵃ, con penetrancia completa\. Si se esperan (\d+) nacimientos con cuatro combinaciones cromosómicas equiprobables, ¿cuántos se esperan XY con el rasgo\?$/.exec(p))){const a=m[1].match(/X[ᴬᵃ]/g),b=m[2].match(/X[ᴬᵃ]|Y/g);return asExpected(+m[3],offspring(a,b),g=>g.includes('Y')&&g.includes('Xᵃ'));}
 if((m=/^Modelo simplificado: ABO y Rh segregan independientemente\. Cruce (\w+) ([Dd]{2}) × (\w+) ([Dd]{2})\. De (\d+) descendientes, ¿cuántos se esperan de grupo O y Rh positivo\?$/.exec(p))){const a=offspring(aboTokens(m[1]),aboTokens(m[3])),b=offspring(m[2],m[4]);return asExpected(+m[5],a.flatMap(x=>b.map(y=>[x,y])),([x,y])=>aboPhenotype(x)==='O'&&y.includes('D'));}
 throw Error('unsupported genetics stimulus');
}
export function checkGeneticsStudy(q){assert.ok(Array.isArray(q.options)&&q.options.length===4&&Array.from(q.options).every(v=>typeof v==='string'&&v.trim().length>0),'invalid visible alternatives '+q.id);const expected=reconstructGeneticsStudy(q.prompt),values=q.options.map(parseOption);assert.equal(new Set(values).size,4,'equivalent options '+q.id);assert.deepEqual(values.flatMap((v,i)=>v===expected?[i]:[]),[q.correct],'incorrect key '+q.id);return {id:q.id,expected,decision:'B_NUMERIC_SUBCHECK',new_pass:0};}
