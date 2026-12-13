import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { digest } from './incremental-index.mjs';

const source = 'qa/certification/evidence/ADM-cell-ce03-study-executed-h.json';
const read = path => readFileSync(new URL('../../' + path, import.meta.url));
const blob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');

export function observeCe03StudyH(reader = read) {
  const bytes = reader(source);
  assert.equal(blob(bytes), '192a832660dfd000040d13a7e776352c56da91e4', 'stale CE-03 H receipt');
  const receipt = JSON.parse(bytes);
  assert.equal(receipt.authority, 'EXECUTED_CE03_STUDY_H_SUBCHECK_NO_PASS');
  const matchingDependencies = Object.entries(receipt.pins).every(([path, hash]) => {
    try {
      return blob(reader(path)) === hash;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return false;
    }
  });
  if (!matchingDependencies) return () => null;

  const records = new Map(receipt.records.map(row => [row.id, row]));
  assert.equal(records.size, 2);
  return item => {
    const row = records.get(item.id);
    if (!row || item.bankRole !== 'estudio' || row.content_hash !== digest(item)) return null;
    assert.deepEqual(
      [row.correct_path, row.distractor_path, row.all_distractors, row.fixture_only, row.new_pass],
      [true, true, true, true, 0],
    );
    return {
      status: 'ASSESSED_SUFFICIENT',
      score: 3,
      reason: 'Las cuatro alternativas se ejecutaron en la proyección aislada de Estudio, con teclado, foco y explicación específica.',
      evidence: [{
        source_ref: source,
        content_hash: row.content_hash,
        checkout: receipt.checkout,
        run: receipt.run,
        job: receipt.job,
        artifact: receipt.artifact,
        fixture_only: true,
      }],
    };
  };
}
