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
 return s;
}
export function publishScoring(root='dist'){
 const path=join(root,'src/main.js');
 writeFileSync(path,integrateScoring(readFileSync(path,'utf8')));
 console.log('ADM_SCORING_BUILD eight models integrated; no semantic PASS');
}
