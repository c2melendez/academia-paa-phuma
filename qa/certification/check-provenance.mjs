import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {digest,fingerprint,CHECK} from './incremental-index.mjs';

// Historical B.numeric_unique_key receipts retain this exact four-file pin.
const paths=['qa/certification/incremental-index.mjs','qa/certification/check-provenance.mjs','tests/operationsR1-oracle.mjs','tests/math-engine.test.js'];
export function checkDependencies(){
 return digest(paths.map(p=>[p,readFileSync(new URL('../../'+p,import.meta.url)).toString('base64')]));
}

// STEM-05 7.11: fingerprint the complete known local producer/consumer graph.
// The same conservative superset is attached to A-H until a reviewed,
// criterion-specific partition exists. This is deliberately not selective.
const criterionDependencyPaths=[
 'data/questionBank.js',
 'src/catalog.js',
 'src/certification/identity.js',
 'src/certification/freshExam.js',
 'src/feedback.js',
 'qa/certification/incremental-index.mjs',
 'qa/certification/criterion-impact.mjs',
 'qa/certification/check-provenance.mjs',
 'qa/certification/adjudication-current.mjs',
 'qa/certification/adjudication.mjs',
 'qa/certification/native-dossier-gate-current.mjs',
 'qa/certification/native-dossier-gate.mjs',
 'qa/certification/disciplinary-adjudication.mjs',
 'qa/certification/operations-adjudication.mjs',
 'qa/certification/browser-h-receipts.mjs',
 'qa/certification/r128-gh-receipts.mjs',
 'qa/certification/reading-visual-compatibility.mjs',
 'qa/certification/production-batches.mjs',
 'qa/certification/current-continuity-cursor.mjs',
 'qa/certification/verified-checks.json',
 'scripts/phuma-pair-baseline.mjs',
 'tests/operationsR1-oracle.mjs',
 'tests/math-engine.test.js',
 'tests/stem-adm-mechanisms.test.js',
 '.github/workflows/deploy.yml',
 'package.json'
];
const CRITERIA=[...'ABCDEFGH'];
export function criterionDependencySnapshot(){
 const paths=[...criterionDependencyPaths].sort();
 const hashes=Object.fromEntries(paths.map(path=>[
  path,createHash('sha256').update(readFileSync(new URL('../../'+path,import.meta.url))).digest('hex')
 ]));
 return {
  schema:1,
  paths,
  hashes,
  sha256:digest({paths,hashes}),
  graph_complete:false,
  policy_mode:'BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC',
  limitation:'All known local producer, consumer, oracle, ledger and runner dependencies are fingerprinted for every criterion. The exact A-H partition is not yet independently mapped; selective reuse is disabled.'
 };
}
export function criterionDependencyPolicy(snapshot){
 if(!snapshot||snapshot.schema!==1||!Array.isArray(snapshot.paths)||
  !snapshot.hashes||snapshot.sha256!==digest({paths:snapshot.paths,hashes:snapshot.hashes}))
  throw Error('Invalid criterion dependency snapshot');
 return {
  criterion_dependencies:Object.fromEntries(CRITERIA.map(k=>[k,[...snapshot.paths]])),
  dependency_hashes:snapshot.hashes,
  dependency_policy_complete:snapshot.graph_complete===true,
  dependency_policy_mode:snapshot.policy_mode
 };
}

// Call only after all assertions on the actual BANK rows passed in the test.
export function emitExecutedChecks(rows){
 const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const dependencies=checkDependencies();
 const records=rows.map(q=>({id:q.id,check:CHECK,content_hash:digest(q),check_hash:fingerprint(q),dependencies}));
 console.log('PHUMA_EXECUTED_CHECKS '+JSON.stringify({checkout,records}));
}
