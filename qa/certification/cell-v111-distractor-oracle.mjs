// Independent assisted review of the two visible v1.11 Cell Study decisions.
// Scope is deliberately exact: a new stimulus or alternative must be reviewed, not inferred.
// This returns a reasoning observation, never an admission or semantic PASS.
export function reviewVisibleCellV111({prompt,options}){
 const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
 require(typeof prompt==='string'&&Array.isArray(options)&&options.length===4
  &&Array.from(options).every(option=>typeof option==='string')&&new Set(options).size===4,'invalid visible alternatives');
 // Deliberately no item ID, generator key, expected answer or explanation as input.
 const fraction=/^En un modelo experimental se separa una preparación celular en una fracción de citosol y otra con mitocondrias intactas\. Ambas producen ATP con los sustratos apropiados\. Un inhibidor específico de la cadena respiratoria detiene la producción medida en la fracción mitocondrial, pero la fracción citosólica sigue produciendo ATP\. ¿Qué conclusión está respaldada directamente por estos resultados\?$/.test(prompt);
 const measurement=/^En un cultivo aerobio, después de un tratamiento disminuye el ATP total\. Se proponen dos explicaciones: menor aporte de la respiración mitocondrial o menor aporte de la glucólisis\. ¿Qué diseño de medición permite distinguir si cambia uno de los aportes o ambos\?$/.test(prompt);
 require(fraction!==measurement,'unreviewed stimulus or requested decision');
 const decisions=options.map((o,index)=>{
  let supported,reason;
  if(fraction){
   // Observations are from fractions only: inhibitor arrests the mitochondrial
   // measurement, cytosolic production persists, no intact-cell amounts given.
   if(/^El citosol produce ATP sin la cadena respiratoria; falta cuantificar los aportes en células intactas\.$/.test(o)){supported=true;reason='La producción citosólica persiste con la cadena respiratoria inhibida; no hay medición cuantitativa de una célula intacta.';}
   else if(/^El citosol produce ATP sin la cadena respiratoria; su aporte en células intactas supera al mitocondrial\.$/.test(o)){supported=false;reason='No se midió la magnitud relativa de los aportes en células intactas.';}
   else if(/^El ATP mitocondrial disminuye por el inhibidor; el aporte citosólico aumenta en células intactas\.$/.test(o)){supported=false;reason='Persistencia de producción en una fracción no demuestra aumento compensatorio en una célula intacta.';}
   else if(/^Ambas fracciones producen ATP antes del inhibidor; sus aportes son equivalentes en células intactas\.$/.test(o)){supported=false;reason='La presencia de producción en ambas fracciones no permite deducir igualdad cuantitativa.';}
  }else{
   // Distinguishing two changes requires paired observations of each
   // contribution, not a comparison between different pathways or a confound.
   if(/^Medir ambos aportes antes y después del tratamiento, manteniendo comparables las condiciones\.$/.test(o)){supported=true;reason='Dos mediciones temporales de cada vía, en condiciones comparables, permiten distinguir el cambio de cada aporte.';}
   else if(/^Medir ambos aportes después del tratamiento y comparar sus valores entre sí\.$/.test(o)){supported=false;reason='Sin mediciones iniciales no se puede determinar el cambio de cada vía.';}
   else if(/^Medir el aporte mitocondrial antes y el glucolítico después, en las mismas condiciones\.$/.test(o)){supported=false;reason='Faltan observaciones inicial y final de cada vía por separado.';}
   else if(/^Medir ambos aportes antes y después, variando también la temperatura entre las mediciones\.$/.test(o)){supported=false;reason='Cambiar temperatura introduce una explicación alternativa para las diferencias.';}
  }
  require(typeof supported==='boolean','unreviewed alternative at '+index);
  return {index,supported,reason};
 });
 const valid=decisions.filter(d=>d.supported);
 require(valid.length===1,'nonunique supported decision');
 return {operation:fraction?'DISTINGUIR_PROCESOS_Y_LIMITE_EXTRAPOLACION':'SELECCIONAR_MEDICIONES_DISCRIMINANTES',answer_index:valid[0].index,decisions,oracle_kind:'INDEPENDENT_ASSISTED_DISCIPLINARY_REASONING',authority:'VISIBLE_REVIEW_ONLY_NO_PASS'};
}
