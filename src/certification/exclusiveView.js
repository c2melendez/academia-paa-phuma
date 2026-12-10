// UI for a validated, complete exclusive controller; no question material here.
export function renderExclusiveSetup(controller,progress,legacyDraft,levels){
 const active=progress?.draft;
 let counts;try{counts=levels.map(l=>({...l,left:controller.remaining(progress,l.id)}))}catch{
  return '<section class="panel"><h1>Simulacro contractual</h1><p role="alert">Historial incompatible con el plan; no se iniciará otro intento.</p></section>';
 }
 const html=['<div class="page-heading"><h1>Simulacro contractual independiente</h1><p>120 preguntas · 170 minutos · cinco formas por nivel · evaluación diferida</p></div><section class="panel">'];
 if(active)html.push('<button class="primary" data-action="resume-contractual">Reanudar simulacro contractual</button>');
 else if(legacyDraft)html.push('<p>Finaliza la práctica provisional guardada; el historial se mantiene separado.</p><button class="outline" data-action="resume-exam">Reanudar práctica provisional</button>');
 else {
  html.push('<label>Dificultad<select id="e-level">'+counts.map(c=>'<option value="'+c.id+'" '+(c.left===0?'disabled':'')+'>'+c.label+' · '+c.left+'/5 formas disponibles</option>').join('')+'</select></label>');
  html.push('<button class="primary" data-action="start-contractual" '+(counts.every(c=>c.left===0)?'disabled':'')+'>Iniciar simulacro contractual</button>');
  for(const c of counts.filter(c=>c.left===0))html.push('<button class="outline" data-action="reset-contractual" data-level="'+c.id+'">Reiniciar ciclo de '+c.label+'</button>');
 }
 html.push('<p>Sin respuestas reveladas durante el intento. Reiniciar tras cinco formas requiere confirmación.</p></section>');
 return html.join('');
}
