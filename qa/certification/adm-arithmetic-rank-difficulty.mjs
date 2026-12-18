// Individual F review (difficulty relative) for the private R207/R208 rank
// projections. The load score is a heuristic of visible demand (number of
// operations, count of numeric data, magnitude and precision). It is not a
// psychometric calibration. Status stays REVIEW; no PASS is granted.
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../../scripts/audit-adm-arithmetic-study-browser.mjs';

const pctFam=['tasa','complemento','aumento','total-inverso','precio-inicial','variacion-relativa','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado','puntos-porcentuales','composicion'];
const fracFam=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];

export function rankItems(){
 return [...projectParteReview(),...projectDiscountReview(),...pctFam.flatMap(f=>projectBasicRankReview('r207-'+f)),...fracFam.flatMap(f=>projectFractionRankReview('r208-'+f))];
}

export function loadScore(q){
 const nums=(q.prompt.match(/\d+/g)||[]).map(Number);
 const ops=(q.prompt.match(/[+\-×÷−]/g)||[]).length;
 const mag=nums.reduce((a,b)=>a+b,0);
 const decimals=(q.prompt.match(/\.\d/g)||[]).length;
 return Number((ops*2+nums.length+Math.log10(mag+1)+decimals).toFixed(4));
}

export function inspectRankDifficulty(items){
 const byLevel={basico:[],intermedio:[],avanzado:[]};
 for(const q of items){byLevel[q.level].push({id:q.id,load:loadScore(q)});}
 const mean=L=>byLevel[L].reduce((a,b)=>a+b.load,0)/byLevel[L].length;
 const mb=mean('basico'),mi=mean('intermedio'),ma=mean('avanzado');
 const monotonic = mb<=mi+0.001 && mi<=ma+0.001;
 const records=items.map(q=>({id:q.id,level:q.level,load:loadScore(q),family:q.familyId,subcheck:'VISIBLE_DIFFICULTY_RELATIVE_HEURISTIC',semantic_status:'REVIEW',status:monotonic?'ASSESSED':'REVIEW'}));
 return {records,levels:{basico:{count:byLevel.basico.length,mean:mb},intermedio:{count:byLevel.intermedio.length,mean:mi},avanzado:{count:byLevel.avanzado.length,mean:ma}},monotonic,authority:'OBSERVED_INDIVIDUAL_RANK_F_REVIEW_NO_PASS',new_pass:0};
}