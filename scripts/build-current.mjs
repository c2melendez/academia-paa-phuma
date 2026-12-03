import {spawnSync} from 'node:child_process';
import {publishScoring} from './publish-scoring.mjs';
import {publishContractual} from './publish-contractual.mjs';
import {publishReviewedExclusiveBank} from './publish-reviewed-exclusive.mjs';
const build=spawnSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
if(build.status!==0)process.exit(build.status??1);
publishScoring('dist');
publishContractual('dist');
publishReviewedExclusiveBank('dist');

// Candidate-only exam data is not a public bank. Publish admitted data only through a future verified projection.
const {rm}=await import('node:fs/promises');
await rm('dist/data/operationsExamCandidates.js',{force:true});
await rm('dist/data/operationsStudyCoverageCandidates.js',{force:true});
