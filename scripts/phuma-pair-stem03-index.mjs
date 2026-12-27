import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {GAME_BANK} from '../data/gameBank.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {simulatorScope} from './phuma-pair-r53-compare.mjs';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {compareIdentity,bilateralOperations,localPreventive,historicalTransfers,buildPaaStimulusIndexes} from '../qa/certification/preventive-originality.mjs';

const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(process.argv[2]){
 const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const candidates=candidateBank();
 const scope=[...BANK,...candidates].filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
 const bilateral=bilateralOperations(play,scope,'d7752290712349c88c48d266cc5e3bc9d251f003');
 if(!bilateral.identity_index_complete)throw Error('missing Play identity');
 const local=localPreventive(BANK,candidates);
 const transfers=historicalTransfers(JSON.parse(readFileSync(new URL('../qa/certification/r71-play-transfer-fingerprints.json',import.meta.url))),candidates);
 writeFileSync('preventive-result.json',JSON.stringify({schema:1,authority:'PREVENTIVE_SCREEN_ONLY_NO_PASS',sim_checkout:checkout,local,bilateral,transfers,semantic_pass:0,activation_authorized:false}));
 console.log(JSON.stringify({...compareIdentity(play,simulatorScope()),sim_checkout:checkout}));
}else{
 console.log(JSON.stringify(buildPaaStimulusIndexes({checkout,questionBank:BANK,gameBank:GAME_BANK}),null,2));
}
