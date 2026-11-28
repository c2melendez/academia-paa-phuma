import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {digest,fingerprint,CHECK} from './incremental-index.mjs';
// Exact byte fingerprints of the implementation, independent oracle and test.
const paths=['qa/certification/incremental-index.mjs','qa/certification/check-provenance.mjs','tests/operationsR1-oracle.mjs','tests/math-engine.test.js'];
export function checkDependencies(){
 return digest(paths.map(p=>[p,readFileSync(new URL('../../'+p,import.meta.url)).toString('base64')]));
}
// Call only after all assertions on the actual BANK rows passed in the test.
export function emitExecutedChecks(rows){
 const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const dependencies=checkDependencies();
 const records=rows.map(q=>({id:q.id,check:CHECK,content_hash:digest(q),check_hash:fingerprint(q),dependencies}));
 console.log('PHUMA_EXECUTED_CHECKS '+JSON.stringify({checkout,records}));
}
