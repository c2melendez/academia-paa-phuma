import {spawnSync} from 'node:child_process';
import {publishScoring} from './publish-scoring.mjs';
const build=spawnSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
if(build.status!==0)process.exit(build.status??1);
publishScoring('dist');

// Candidate-only exam data is not a public bank. Publish admitted data only through a future verified projection.
const {rm}=await import('node:fs/promises');
await rm('dist/data/operationsExamCandidates.js',{force:true});
