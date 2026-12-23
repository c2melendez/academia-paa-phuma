import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {GAME_BANK} from '../data/gameBank.js';
import {buildPaaStimulusIndexes} from '../qa/certification/preventive-originality.mjs';

const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const index=buildPaaStimulusIndexes({checkout,questionBank:BANK,gameBank:GAME_BANK});
console.log(JSON.stringify(index,null,2));
