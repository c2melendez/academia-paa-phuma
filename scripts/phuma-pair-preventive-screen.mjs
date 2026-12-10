import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates} from '../data/geneticsIndependentCandidates.js';
import {localPreventive,bilateralOperations,historicalTransfers} from '../qa/certification/preventive-originality.mjs';
export const candidateBank=()=>[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates];
export const EXPECTED_PLAY='e835d0a04f4a4a407a71b558f80180f7844544cf';
export function runPreventive(play){
 const candidates=candidateBank();
 const local=localPreventive(BANK,candidates);
 const scope=[...BANK,...candidates].filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
 const bilateral=bilateralOperations(play,scope,EXPECTED_PLAY);
 const transfers=historicalTransfers(JSON.parse(readFileSync(new URL('../qa/certification/r71-play-transfer-fingerprints.json',import.meta.url))),candidates);
 return {schema:1,authority:'PREVENTIVE_SCREEN_ONLY_NO_PASS',sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),local,bilateral,transfers,semantic_pass:0,activation_authorized:false};
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const r=runPreventive(JSON.parse(readFileSync(process.argv[2],'utf8')));
 writeFileSync(process.argv[3]??'preventive-result.json',JSON.stringify(r,null,2));
 console.log('ADM_PREVENTIVE '+JSON.stringify({active:r.local.active,candidates:r.local.candidates,local_exact_holds:r.local.records.filter(x=>x.disposition==='HOLD_EXACT_DUPLICATE').length,local_signal_ids:r.local.records.filter(x=>x.signals.length).length,family_concentrations:r.local.family_concentrations.length,unmapped_candidate_families:r.local.unmapped_candidate_families,play_checkout:r.bilateral.play_checkout,play_items:r.bilateral.play_items,play_decisions:r.bilateral.play_decisions,bilateral_candidate_ids:r.bilateral.records.length,bilateral_signal_ids:r.bilateral.records.filter(x=>x.exact_task_matches.length||x.structural_task_matches.length||x.expression_signals.length).length,historical_transfer_signal_ids:r.transfers.records.filter(x=>x.signals.length).length,new_pass:0}));
}
