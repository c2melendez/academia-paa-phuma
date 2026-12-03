// Capa de publicación posterior a los lectores históricos R128/R191.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Deriva de integración de evaluación: '+a);return s.replace(a,b);};
export function integrateScoring(source){
 let s=replace(source,"import {calculateScores, SCORING_NOTICE} from './scoring.js';","import {calculateScores, SCORING_NOTICE} from './scoring.js';\nimport {evaluateExam} from './scoring/models.js';\nimport {renderModelResults,scoringStatus} from './scoring/view.js';");
 s=replace(s,"}const result={id:`exam-${Date.now()}`","}let evaluation=null;try{evaluation=evaluateExam(exam.questions,exam.answers)}catch(error){console.error('Evaluación por modelos no disponible',error)}const result={evaluation,id:`exam-${Date.now()}`");
 s=replace(s,'</div></section><div class="result-grid">','</div></section>${renderModelResults(r.evaluation)}<div class="result-grid">');
 s=replace(s,'<th>Correctas</th></tr></thead><tbody>','<th>Correctas</th><th>Evaluación por modelos</th></tr></thead><tbody>');
 s=replace(s,'<td>${r.correct}/120</td></tr>','<td>${r.correct}/120</td><td><details><summary>${scoringStatus(r.evaluation)}</summary>${renderModelResults(r.evaluation).replace(\' id="model-evaluation" aria-labelledby="model-heading"\',\'\').replace(\' id="model-heading"\',\'\')}</details></td></tr>');
 s=replace(s,'<h1>Modo examen</h1>','<h1>Práctica de examen provisional</h1><p id="contractual-status" role="status">Práctica provisional con banco compartido; el Simulacro contractual independiente todavía no está habilitado.</p><button class="outline" disabled aria-describedby="contractual-status">Simulacro contractual — pendiente de certificación</button>');
 s=replace(s,'<h2>Simulacro completo</h2>','<h2>Práctica de 120 preguntas</h2>');
 s=replace(s,'Iniciar examen de 120 preguntas','Iniciar práctica provisional de 120 preguntas');
 s=replace(s,'<h1>Resultados del examen</h1>','<h1>Resultados de práctica provisional</h1><p>Práctica provisional con banco compartido; el Simulacro contractual independiente todavía no está habilitado.</p>');
 s=replace(s,'<h2>Disponibilidad por dificultad</h2>','<h2>Disponibilidad del banco compartido por dificultad</h2>');
 s=replace(s,'<h2>Historial de simulacros</h2>','<h2>Historial de prácticas de examen</h2>');
 s=replace(s,'const result={evaluation,id:','const result={evaluation,bankRole:"legacy-shared-practice",contractual:false,id:');
 return s;
}
export function publishScoring(root='dist'){
 const path=join(root,'src/main.js');
 writeFileSync(path,integrateScoring(readFileSync(path,'utf8')));
 console.log('ADM_SCORING_BUILD eight models integrated; no semantic PASS');
}
