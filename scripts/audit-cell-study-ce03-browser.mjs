import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';

const source = new URL('./audit-cell-study-repaired-browser.mjs', import.meta.url);
const bytes = readFileSync(source);
const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
assert.equal(blob, 'd968f700686f993d9f972e411e525a61e75b3069', 'historical browser harness changed');

let runner = bytes.toString('utf8');
function replaceOnce(from, to) {
  assert.equal(runner.split(from).length, 2, 'CE-03 adaptation anchor: ' + from);
  runner = runner.replace(from, to);
}

replaceOnce(
  "import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';",
  "import {projectCellTransferSuccessors} from '../qa/certification/cell-study-cohort-recovery.mjs';",
);
replaceOnce('const p=projectCellRepairs(),study=', 'const p=projectCellTransferSuccessors(),study=');
replaceOnce('const queue=study.slice(),records=[];', `
const changed = new Set(p.changes.map(change => change.id));
assert.deepEqual([...changed].sort(), [
  'adm-estudio-celula-intermedio-028',
  'adm-estudio-celula-intermedio-049',
]);
const queue = study.filter(item => changed.has(item.id)), records = [];
assert.equal(queue.length, changed.size);
`);
replaceOnce('choices=[q.correct,(q.correct+1)%4]', 'choices=[0,1,2,3]');
replaceOnce('correct_path:true,distractor_path:true,', 'correct_path:true,distractor_path:true,all_distractors:true,');
replaceOnce(
  'assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);',
  'assert.deepEqual(records.map(q=>q.id).sort(), [...changed].sort());',
);
replaceOnce('CELL_REPAIRED_STUDY_BROWSER_SUBCHECK_NO_PASS', 'CELL_CE03_STUDY_BROWSER_SUBCHECK_NO_PASS');
replaceOnce('ids:150,response_paths:300,correct:150,distractor:150', 'ids:2,response_paths:8,correct:2,distractor:6');
replaceOnce(
  'Not publication; no full selector count reconciliation or all distractors exercised.',
  'All four alternatives exercised for two CE-03 successors in an isolated projection. No publication or selector capacity verified.',
);
replaceOnce('reports/adm-cell-repaired-study-browser.json', 'reports/adm-cell-ce03-study-browser.json');
replaceOnce('ADM_CELL_REPAIRED_STUDY_H_ID', 'ADM_CELL_CE03_STUDY_H_ID');
replaceOnce('ADM_CELL_REPAIRED_STUDY_H_SUMMARY', 'ADM_CELL_CE03_STUDY_H_SUMMARY');

const temporary = new URL('./.ce03-browser-' + randomUUID() + '.mjs', import.meta.url);
writeFileSync(temporary, runner, { flag: 'wx' });
try {
  await import(temporary.href);
} finally {
  unlinkSync(temporary);
}
