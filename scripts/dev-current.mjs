import {spawnSync,spawn} from 'node:child_process';
const build=spawnSync(process.execPath,['scripts/build-current.mjs'],{stdio:'inherit'});
if(build.status!==0)process.exit(build.status??1);
const server=spawn(process.execPath,['../scripts/dev.mjs'],{cwd:'dist',stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.kill(signal));
server.on('exit',code=>process.exit(code??0));
