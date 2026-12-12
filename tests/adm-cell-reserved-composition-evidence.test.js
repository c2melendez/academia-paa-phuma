import test from 'node:test';
import assert from 'node:assert/strict';
import { projectCellV111DistractorRepairs } from '../qa/certification/cell-v111-distractor-repairs.mjs';
import { projectCellReservedCompositionEvidence, reviewCellCompositionEvidence } from '../qa/certification/cell-reserved-composition-evidence.mjs';
import { digest } from '../qa/certification/incremental-index.mjs';

test('reserved CE-01 shows composition before asking the learner to compare two conclusions', () => {
 const input = projectCellV111DistractorRepairs();
 const result = projectCellReservedCompositionEvidence({ projection: input });
 const { id, predecessor_hash, content_hash } = result.reserved_repair;
 assert.equal(content_hash, 'a281f693e3d145eac3f85cc8278be53f40c46daa7d2d1c09569eeb23941a70ae');
 const before = input.rows.find(row => row.id === id);
 const after = result.rows.find(row => row.id === id);
 assert.equal(digest(before), predecessor_hash);
 assert.equal(digest(after), content_hash);
 assert.deepEqual(result.rows.filter((row, i) => digest(row) !== digest(input.rows[i])).map(row => row.id), [id]);
 assert.deepEqual(reviewCellCompositionEvidence(before.prompt), { I: false, II: false, answer: null });
 assert.deepEqual(reviewCellCompositionEvidence(after.prompt), { I: true, II: false, answer: after.options[after.correct] });
 assert.throws(() => reviewCellCompositionEvidence(after.prompt.replace('sin seguimiento de descendientes', 'con seguimiento de descendientes')));
 const predicted = after.prompt.replace(/(En cada corte se observan[^.]+\.)/,
  'La frase «$1» era una predicción. Los cortes no mostraron dichas unidades.');
 assert.notEqual(predicted, after.prompt);
 assert.throws(() => reviewCellCompositionEvidence(predicted), /fuera del estímulo verificado/);
 assert.deepEqual(after.options, before.options);
 assert.equal(new Set(Object.values(after.optionExplanations)).size, 4);
 assert.equal(after.semantic_status, 'REVIEW');
 assert.equal(result.publication_authorized, false);
 assert.equal(result.new_pass, 0);
 const stale = { ...input, rows: input.rows.map(row => row.id === id ? { ...row, prompt: row.prompt + ' ' } : row) };
 assert.throws(() => projectCellReservedCompositionEvidence({ projection: stale }), /stale reserved predecessor/);
});
