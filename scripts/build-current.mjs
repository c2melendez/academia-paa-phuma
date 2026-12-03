import {spawnSync} from 'node:child_process';
import {publishScoring} from './publish-scoring.mjs';
const build=spawnSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
if(build.status!==0)process.exit(build.status??1);
publishScoring('dist');
