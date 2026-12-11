// Repair the missing observation in a reserved item without altering a prior receipt.
import assert from 'node:assert/strict';
import { digest } from './incremental-index.mjs';
import { projectCellV111DistractorRepairs } from './cell-v111-distractor-repairs.mjs';
import { auditIdentities } from '../../src/certification/identity.js';

const id = 'adm-simulacro-celula-intermedio-001';
const predecessor = '833ec36ae097f638076459e6c4121801e0d19455e6ade6c5f10aef0689e3a65f';
const observation = 'En cada corte se observan varias unidades delimitadas por membrana y con citoplasma propio.';
const evidenceScope = [
 'Se comparan dos conclusiones de un informe:',
 'I, todos los organismos observados contienen unidades celulares; II, cada unidad nueva procede de una anterior.',
 'Solo se dispone de cortes de tres organismos tomados al mismo tiempo, sin seguimiento de descendientes.',
].join(' ');
const question = '¿Qué conclusión está sustentada directamente?';
const answer = 'I está sustentada; II requiere seguimiento adicional';
const neither = 'Ninguna está sustentada porque no se midió metabolismo';
const explanation = 'Cada corte muestra unidades con membrana y citoplasma, lo que respalda la composición celular de los tres organismos observados. Los cortes simultáneos no muestran el origen de las unidades. Para sustentar II hace falta seguimiento temporal de su procedencia.';

export function reviewCellCompositionEvidence(prompt) {
 // This witness covers the reviewed stimulus and its predecessor. A quotation
 // or a changed method must be interpreted again before it can support I or II.
 const ending = ' ' + question;
 const visibleEvidence = prompt.slice(evidenceScope.length, -ending.length);
 const composition = visibleEvidence === ' ' + observation;
 assert.ok(
  prompt.startsWith(evidenceScope) && prompt.endsWith(ending) && (visibleEvidence === '' || composition),
  'fuera del estímulo verificado de composición celular',
 );
 return { I: composition, II: false, answer: composition ? answer : null };
}

export function projectCellReservedCompositionEvidence({ projection = projectCellV111DistractorRepairs() } = {}) {
 const source = projection.rows.find(row => row.id === id);
 assert.ok(source && source.bankRole === 'simulacro' && source.level === 'intermedio' && source.objective === 'CE-01');
 assert.equal(digest(source), predecessor, 'stale reserved predecessor');
 assert.equal(source.prompt.split(question).length, 2);
 assert.equal(reviewCellCompositionEvidence(source.prompt).answer, null, 'original ambiguity no longer present');
 const prompt = source.prompt.replace(question, observation + ' ' + question);
 const oracle = reviewCellCompositionEvidence(prompt);
 assert.equal(source.options.filter(option => option === oracle.answer).length, 1);
 assert.equal(source.options[source.correct], oracle.answer);
 const optionExplanations = Object.fromEntries(Object.entries(source.optionExplanations).map(([index, old]) => {
  const option = source.options[index];
  if (option === answer) return [index, explanation];
  if (option === neither) return [index, 'La composición se observa directamente al distinguir membrana y citoplasma en los tres cortes, aunque no se midió metabolismo. ' + explanation];
  const predecessorText = source.explanation;
  assert.ok(old.endsWith(predecessorText), 'stale option feedback');
  return [index, old.slice(0, -predecessorText.length) + explanation];
 }));
 const item = { ...source, prompt, explanation, wrongExplanation: explanation, optionExplanations, bankVersion: source.bankVersion + 1, variationClass: 'REPAIRED_CANDIDATE' };
 assert.equal(item.candidateOnly, true);
 assert.equal(item.semantic_status, 'REVIEW');
 const rows = projection.rows.map(row => row.id === id ? item : row);
 const audit = auditIdentities(rows);
 assert.equal(rows.length, 168);
 assert.deepEqual(audit.duplicateIds, []);
 assert.deepEqual(audit.stimulusCollisions, []);
 return {
  ...projection,
  authority: 'CELL_RESERVED_COMPOSITION_EVIDENCE_REPAIR_NO_PASS',
  rows,
  reserved_repair: {
   id, predecessor_hash: predecessor, content_hash: digest(item), objective: 'CE-01',
   rationale: 'El predecesor menciona los cortes pero no lo observado. El sucesor fija la evidencia de composición sin introducir seguimiento temporal que permita inferir procedencia.',
   open_criteria: [...'ABCDEFGH'], semantic_status: 'REVIEW',
  },
  publication_authorized: false,
  new_pass: 0,
 };
}
