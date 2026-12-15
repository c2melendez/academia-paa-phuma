import {readFileSync,writeFileSync,unlinkSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {reservedSix} from '../qa/certification/cell-six-reserved.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

const cohort=reservedSix();
const data=readFileSync('scripts/audit-operations-exam-browser.mjs');
assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),'6c35fb13fba2d0c2dd4a926d07f9e56067c7d134');
const runner=data.toString().replace("import {operationsExamCandidates as cohort} from '../data/operationsExamCandidates.js';",
 "import {readFileSync} from 'node:fs'; const cohort=JSON.parse(readFileSync(0,'utf8'));")
 .replace("x.area==='matematicas'","x.area==='naturales'")
 .replaceAll('ADM_OPERACIONES_EXAM_H','ADM_RESERVED_CELL_H')
 .replace('assert.equal(paths,96)','assert.equal(paths,24)').replace('ids:24,paths','ids:6,paths');
const path='scripts/.adm-reserved-'+process.pid+'.mjs';
writeFileSync(path,runner,{flag:'wx'});
try{
 const output=execFileSync(process.execPath,[path],{input:JSON.stringify(cohort),encoding:'utf8'});
 const parse=prefix=>output.split('\n').filter(line=>line.startsWith(prefix)).map(line=>JSON.parse(line.slice(prefix.length)));
 const records=parse('ADM_RESERVED_CELL_H_ID ');
 assert.equal(records.length,6);
 const [summary]=parse('ADM_RESERVED_CELL_H ');
 assert.deepEqual(summary,{ids:6,paths:24,production_ui:true,fixture_only:true,new_pass:0});
 for(const q of cohort){
  const row=records.find(r=>r.id===q.id);
  assert.equal(row.hash,createHash('sha256').update(JSON.stringify(q)).digest('hex'));
  assert.equal(row.paths,4);
  row.content_hash=digest(q);
 }
 const report={checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  run_id:process.env.GITHUB_RUN_ID,summary,records,full_exam_enabled:false,publication_authorized:false};
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/adm-cell-reserved-six.json',JSON.stringify(report,null,2)+'\n');
 console.log(output);
}finally{unlinkSync(path)}
