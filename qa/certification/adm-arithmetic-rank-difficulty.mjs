// Individual F review (difficulty relative) for the private R207/R208 rank
// projections. The difficulty is described qualitatively per family: reasoning
// steps, inferences, conditions, representations and common error patterns.
// All records stay REVIEW; no PASS is granted. No numeric load score is used.
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../../scripts/audit-adm-arithmetic-study-browser.mjs';

const pctFam=['tasa','complemento','aumento','total-inverso','precio-inicial','variacion-relativa','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado','puntos-porcentuales','composicion'];
const fracFam=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];

// Qualitative difficulty rubric per family. Keys are family ids without the
// r207-/r208- prefix grouping is by full family id.
const rubric={
 'r207-parte':{steps:2,inferences:['identificar parte y total','convertir porcentaje a fraccion'],conditions:['total explicito','porcentaje entero'],representations:['verbal','numerico'],error_patterns:['usar el complemento como parte','confundir porcentaje con cantidad']},
 'r207-tasa':{steps:2,inferences:['relacion parte/total','escala a 100'],conditions:['conteo de casos','total explicito'],representations:['verbal','numerico'],error_patterns:['invertir parte y total','olvidar multiplicar por 100']},
 'r207-complemento':{steps:2,inferences:['calcular parte usada','restar del total'],conditions:['porcentaje usado','total explicito'],representations:['verbal','numerico'],error_patterns:['reportar la parte usada en vez del resto','restar el porcentaje directo']},
 'r207-aumento':{steps:2,inferences:['calcular incremento','sumar al valor inicial'],conditions:['valor inicial','porcentaje de aumento'],representations:['verbal','monetario'],error_patterns:['sumar el porcentaje al valor sin convertir','aplicar el aumento al valor final']},
 'r207-descuento':{steps:2,inferences:['calcular rebaja','restar del precio'],conditions:['precio inicial','porcentaje de descuento'],representations:['verbal','monetario'],error_patterns:['restar el porcentaje del precio sin convertir','aplicar descuento sobre precio ya rebajado']},
 'r207-total-inverso':{steps:3,inferences:['parte conocida como porcentaje del total','despejar total'],conditions:['parte y porcentaje dados','division exacta'],representations:['verbal','numerico'],error_patterns:['multiplicar en vez de dividir','invertir parte y total']},
 'r207-precio-inicial':{steps:3,inferences:['precio final como porcentaje del inicial','despejar precio inicial'],conditions:['descuento y precio final','division exacta'],representations:['verbal','monetario'],error_patterns:['sumar el descuento al final','dividir final por porcentaje sin ajustar']},
 'r207-puntos-porcentuales':{steps:2,inferences:['restar porcentajes','distinguir puntos de porcentaje relativo'],conditions:['dos porcentajes dados'],representations:['verbal','numerico'],error_patterns:['calcular variacion relativa en vez de diferencia','confundir puntos con porcentaje']},
 'r207-variacion-relativa':{steps:3,inferences:['diferencia entre valores','dividir por valor base'],conditions:['valor anterior y actual','base explicita'],representations:['verbal','numerico'],error_patterns:['dividir por el valor nuevo','olvidar multiplicar por 100']},
 'r207-composicion':{steps:3,inferences:['calcular cada subgrupo','sumar y restar del total'],conditions:['dos grupos disjuntos','total explicito'],representations:['verbal','numerico'],error_patterns:['sumar porcentajes y restar directo','asumir solapamiento']},
 'r207-rebajas-sucesivas':{steps:3,inferences:['aplicar primer descuento','aplicar segundo sobre saldo'],conditions:['dos descuentos secuenciales','base cambiante'],representations:['verbal','monetario'],error_patterns:['sumar descuentos y aplicar una vez','aplicar segundo sobre precio inicial']},
 'r207-recuperacion':{steps:3,inferences:['valor reducido','porcentaje de aumento para recuperar'],conditions:['valor inicial y reducido','base reducida'],representations:['verbal','numerico'],error_patterns:['usar porcentaje de reduccion como recuperacion','calcular sobre valor inicial']},
 'r207-cambio-de-base':{steps:3,inferences:['actualizar inventario','aplicar segunda operacion'],conditions:['dos operaciones secuenciales','base cambiante'],representations:['verbal','numerico'],error_patterns:['aplicar ambas sobre base inicial','invertir orden de operaciones']},
 'r207-promedio-ponderado':{steps:3,inferences:['ponderar cada grupo','dividir por total'],conditions:['dos grupos con tamaños','porcentajes dados'],representations:['verbal','numerico'],error_patterns:['promedio simple de porcentajes','olvidar ponderar por tamaño']},
 'r207-reparto-condicionado':{steps:3,inferences:['destinar primer porcentaje','destinar segundo del saldo'],conditions:['dos destinos secuenciales','saldo restante'],representations:['verbal','monetario'],error_patterns:['aplicar ambos sobre total inicial','restar solo el primer destino']},
 'r208-parte-entero':{steps:2,inferences:['identificar parte y total','formar fraccion simplificable'],conditions:['conteo de casos','total explicito'],representations:['verbal','fraccion'],error_patterns:['invertir parte y total','no simplificar']},
 'r208-equivalencia':{steps:2,inferences:['mantener valor','hallar numerador faltante'],conditions:['denominador objetivo','fraccion original'],representations:['fraccion','numerico'],error_patterns:['multiplicar solo numerador','cambiar el valor']},
 'r208-simplificacion':{steps:2,inferences:['hallar mcd','dividir numerador y denominador'],conditions:['fraccion dada'],representations:['fraccion','numerico'],error_patterns:['dividir solo un termino','usar factor incorrecto']},
 'r208-suma-homogenea':{steps:2,inferences:['sumar numeradores','conservar denominador'],conditions:['mismo denominador'],representations:['fraccion'],error_patterns:['sumar denominadores','no simplificar']},
 'r208-suma-heterogenea':{steps:3,inferences:['hallar comun denominador','convertir y sumar'],conditions:['denominadores distintos'],representations:['fraccion'],error_patterns:['sumar numeradores y denominadores','usar mcm incorrecto']},
 'r208-resta-heterogenea':{steps:3,inferences:['hallar comun denominador','convertir y restar'],conditions:['denominadores distintos'],representations:['fraccion'],error_patterns:['restar numeradores y denominadores','usar mcm incorrecto']},
 'r208-producto':{steps:2,inferences:['multiplicar numeradores','multiplicar denominadores'],conditions:['dos fracciones'],representations:['fraccion'],error_patterns:['sumar en vez de multiplicar','no simplificar']},
 'r208-cociente':{steps:3,inferences:['invertir divisor','multiplicar'],conditions:['dos fracciones'],representations:['fraccion'],error_patterns:['dividir numeradores y denominadores','no invertir divisor']},
 'r208-fraccion-de-cantidad':{steps:2,inferences:['multiplicar fraccion por total','interpretar cantidad'],conditions:['total y fraccion dados'],representations:['verbal','fraccion'],error_patterns:['dividir en vez de multiplicar','interpretar fraccion como porcentaje']},
 'r208-operacion-compuesta':{steps:3,inferences:['resolver parentesis','multiplicar por fraccion'],conditions:['suma y producto'],representations:['fraccion'],error_patterns:['ignorar orden de operaciones','sumar denominadores']},
 'r208-division-suma':{steps:3,inferences:['resolver parentesis','dividir por fraccion'],conditions:['resta y division'],representations:['fraccion'],error_patterns:['invertir incorrectamente','restar denominadores']},
 'r208-fraccion-restante':{steps:3,inferences:['calcular primera parte','calcular segunda del saldo','restar'],conditions:['dos consumos secuenciales','saldo restante'],representations:['verbal','fraccion'],error_patterns:['aplicar ambos sobre total','restar solo primera parte']},
 'r208-recuperacion-total':{steps:3,inferences:['valor restante como fraccion del total','despejar total'],conditions:['dos consumos y saldo final'],representations:['verbal','fraccion'],error_patterns:['multiplicar en vez de dividir','usar fraccion consumida total']},
 'r208-diferencia-productos':{steps:3,inferences:['calcular cada producto','restar resultados'],conditions:['dos productos de fracciones'],representations:['fraccion'],error_patterns:['restar antes de multiplicar','sumar resultados']},
};

export function rankItems(){
 return [...projectParteReview(),...projectDiscountReview(),...pctFam.flatMap(f=>projectBasicRankReview('r207-'+f)),...fracFam.flatMap(f=>projectFractionRankReview('r208-'+f))];
}

export function inspectRankDifficulty(items){
 const records=items.map(q=>{
  const r=rubric[q.familyId];
  if(!r) throw new Error('missing rubric for '+q.familyId);
  return {
   id:q.id,
   family_id:q.familyId,
   level:q.level,
   qualitative_difficulty:{
    reasoning_steps:r.steps,
    inferences:r.inferences,
    conditions:r.conditions,
    representations:r.representations,
    common_error_patterns:r.error_patterns,
   },
   subcheck:'QUALITATIVE_DIFFICULTY_RELATIVE_REVIEW',
   semantic_status:'REVIEW',
   status:'REVIEW',
  };
 });
 // Relative difficulty check: advanced families require more steps than basic on average.
 const meanSteps=L=>records.filter(r=>r.level===L).reduce((a,b)=>a+b.qualitative_difficulty.reasoning_steps,0)/records.filter(r=>r.level===L).length;
 const mb=meanSteps('basico'),mi=meanSteps('intermedio'),ma=meanSteps('avanzado');
 const monotonic = mb<=mi && mi<=ma;
 return {records,levels:{basico:{count:records.filter(r=>r.level==='basico').length,mean_steps:mb},intermedio:{count:records.filter(r=>r.level==='intermedio').length,mean_steps:mi},avanzado:{count:records.filter(r=>r.level==='avanzado').length,mean_steps:ma}},monotonic,authority:'OBSERVED_INDIVIDUAL_RANK_F_REVIEW_NO_PASS',new_pass:0};
}