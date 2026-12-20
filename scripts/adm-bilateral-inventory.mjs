import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {digest} from '../qa/certification/incremental-index.mjs';
// R54: retain the exact historical identities, including their content, while
// screening the entire current bank. Extensions cannot replace baseline rows.
import {ideaPrincipalStudyQuestions} from '../data/ideaPrincipalStudyBank.js';
export function assertBilateralInventory(live, admittedCount) {
 const additions = new Set(ideaPrincipalStudyQuestions.map(q=>q.id));
 const baseline = BANK.filter(q=>!additions.has(q.id));
 // BANK at 748cbc71a7d4148640b8d3c7fbc421fd098ff551
 assert.equal(digest(baseline.map(q=>[q.id,digest(q)]).sort()),
  '2401ea094d5786d6d19e5124f73c84620b0398099e5b32612a28e8ddb82ce217','historical bank drift');
 const expected = [...baseline,...ideaPrincipalStudyQuestions];
 assert.equal(expected.length,BANK.length);
 assert.equal(live.length,expected.length+admittedCount,'incomplete bilateral inventory');
 const byId = new Map(live.map(q=>[q.id,q]));
 assert.equal(byId.size,live.length,'duplicate bilateral identity');
 for(const q of expected)assert.deepEqual(byId.get(q.id),q,'missing or changed '+q.id);
}
