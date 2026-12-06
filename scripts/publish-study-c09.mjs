// Post-build successor publication candidate; historical compiler pins and
// legacy BANK/contractual Sim data stay unchanged. Writes only to specified dist.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
export function publishStudyC09(root='dist'){
 const p=prepareStudyC09Publication(),path=join(root,'data/questionBank.js'),out=join(root,'data/operationsStudyPublished.js');
 const source=readFileSync(path,'utf8'),anchor='const pool=APPROVED_R128.filter(q=>q.level===level)';
 if(source.split(anchor).length!==2||existsSync(out))throw Error('Study projection source drift');
 writeFileSync(out,'export const OPERATIONS_STUDY_PUBLISHED='+JSON.stringify(p.bank,null,2)+';\n');
 writeFileSync(path,'import {OPERATIONS_STUDY_PUBLISHED} from "./operationsStudyPublished.js";\n'+source.replace(anchor,'const pool=OPERATIONS_STUDY_PUBLISHED.filter(q=>q.level===level)'));
 const {bank,...report}=p;
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-operations-study-c09-projection.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_STUDY_C09_PROJECTION '+JSON.stringify({retained:p.retained.length,successors:p.successors.length,held:p.held.length,capacity:p.capacity,new_pass:0}));
 return p;
}
if(process.argv[1]===fileURLToPath(import.meta.url))publishStudyC09();
