import test from 'node:test';
import assert from 'node:assert/strict';
import {geneticsStudyCandidates as items,reviewAlleleChoices,reviewABOChoices} from '../data/geneticsStudyCandidates.js';
import {geneticsIndependentCandidates as reserved} from '../data/geneticsIndependentCandidates.js';
import {BANK} from '../data/questionBank.js';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {checkGeneticsConcept} from '../qa/certification/genetics-study-concept-oracle.mjs';
import {checkGeneticsStudy,reconstructGeneticsStudy} from '../qa/certification/genetics-study-oracle.mjs';
import {createHash} from 'node:crypto';
test('150 isolated Genetics Study candidates: three levels, five finite families per level, independent numeric and conceptual reconstruction',()=>{
 assert.equal(items.length,150);assert.equal(new Set(items.map(q=>q.id)).size,150);assert.equal(auditIdentities(items).distinctStimuli,150);
 const ids=new Set([...BANK,...reserved].map(q=>q.id)),keys=new Set([...BANK,...reserved].map(stimulusKey));
 for(const level of ['basico','intermedio','avanzado']){const rows=items.filter(q=>q.level===level);assert.equal(rows.length,50);const groups=new Set(rows.map(q=>q.familyId));assert.equal(groups.size,5);for(const f of groups){const members=rows.filter(q=>q.familyId===f);assert.equal(members.length,10);assert.equal(members.filter(q=>q.variationClass==='ORIGINAL_DESIGN_CANDIDATE').length,1);}}
 for(const q of items){assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.bankRole==='estudio'&&!ids.has(q.id)&&!keys.has(stimulusKey(q)),q.id);ids.add(q.id);keys.add(stimulusKey(q));const check=q.bankVersion===2?checkGeneticsConcept:checkGeneticsStudy;const b=check(q);assert.equal(Object.keys(q.optionExplanations).length,4);assert.ok(Object.values(q.optionExplanations).every(s=>s.includes('Resultado: '+q.options[q.correct]+'.')));assert.throws(()=>check({...q,correct:(q.correct+1)%4}),/incorrect key/);const opts=[...q.options];opts[(q.correct+1)%4]=opts[q.correct];assert.throws(()=>check({...q,options:opts}),/equivalent options/);console.log('ADM_GENETICS_STUDY '+JSON.stringify({...b,content_sha256:createHash('sha256').update(JSON.stringify(q)).digest('hex'),semantic_status:'REVIEW'}));}
 assert.equal(reserved.length,6);assert.throws(()=>reconstructGeneticsStudy('Sin datos suficientes'),/unsupported/);
 console.log('ADM_GENETICS_STUDY_TOTAL '+JSON.stringify({candidates:items.length,numeric_subchecks:items.filter(q=>q.bankVersion===1).length,conceptual_subchecks:items.filter(q=>q.bankVersion===2).length,levels:3,families:15,new_pass:0,activated:0}));
});
test('rejects a changed probability constraint and equivalent fraction distractor',()=>{
 const q=items.find(q=>q.prompt.includes('exactamente 1 descendiente'));assert.ok(q);assert.throws(()=>checkGeneticsStudy({...q,prompt:q.prompt.replace('exactamente 1 descendiente','exactamente 2 descendientes')}),/incorrect key/);const [n,d='1']=q.options[q.correct].split('/');const options=[...q.options];options[(q.correct+1)%4]=2*Number(n)+'/'+2*Number(d);assert.throws(()=>checkGeneticsStudy({...q,options}),/equivalent options/);
});

test('coverage GE-01 through GE-08; only 30 designated successors',()=>{assert.deepEqual([...new Set(items.map(q=>q.objective))].sort(),Array.from({length:8},(_,i)=>'GE-0'+(i+1)));const changed=items.filter(q=>q.bankVersion===2);assert.equal(changed.length,30);for(const objective of ['GE-03','GE-05','GE-08'])assert.equal(changed.filter(q=>q.objective===objective).length,10);for(const q of changed)assert.throws(()=>checkGeneticsConcept({...q,prompt:q.prompt+' Cambio de datos.'}),/unsupported conceptual stimulus/);});

// Prior exact per-ID execution: job 145684058337, CI 47523267857, candidate dfaf86387ed8d848b6ad6a174deda073a5133478.
const priorHashes={
  "adm-estudio-genetica-basico-001": "efefb02b08d7beba1a9ebbd855faaf7a9125d07f5ed0e0d6a2315e2bd090dfa3",
  "adm-estudio-genetica-basico-002": "c4a654dcce3e2a2016448b7dd71946265ee4a25a1b7fc742c5fc441226422829",
  "adm-estudio-genetica-basico-003": "7c34bad3793e672c8f9c50cbd175e407dda93f471b83b720a8139c9047c033e0",
  "adm-estudio-genetica-basico-004": "3ab03d11c9804c0197ddad60dd6b62462ef53d7b15adf4459f3e9d51b6df5dc4",
  "adm-estudio-genetica-basico-005": "a89403f03d2d89ef43f082af80f240796068a6d651151c5f121226bc6f1ea103",
  "adm-estudio-genetica-basico-006": "196b879998108db50f8d3d8a91272aef561300a380c8de7a92907a4e8a476e2e",
  "adm-estudio-genetica-basico-007": "2710d4aa6b047a3f346e62ebdb0f6b379f0ab3e7dd85d83664712ff3a9e746ee",
  "adm-estudio-genetica-basico-008": "c394dd0dd9e7cd010569e038954db281a1515c57aa6fb1274cc2102cd07b1ff9",
  "adm-estudio-genetica-basico-009": "215fd8ac05d86a7c12d8cdd98e298c33b1e7d22fb90ac3ec2b7c2b84a2b98db5",
  "adm-estudio-genetica-basico-010": "7576a30f4268b1397be2f852602c5c0f2a9d57ee982fcbfb92996078275b8c09",
  "adm-estudio-genetica-basico-011": "be9286a585dd09fd7860b9102e3b026d101a889ea290ba4e4f7e5934f13799d1",
  "adm-estudio-genetica-basico-012": "52c6c4eddb6030c2009227a398aa8e3f4d6cd84ca8b7e3762b5ad4aa58b837d0",
  "adm-estudio-genetica-basico-013": "7ba68d1999c5a03a5df736325153b73b36667879566d93d566c52c910807b67c",
  "adm-estudio-genetica-basico-014": "20a86cf09ffc81a20b7874728f27f2ce9518a8f4195f2b3288dcf3b3e2574c93",
  "adm-estudio-genetica-basico-015": "41006ee318881421d009bad01690d88e25a0d9d01896fbbb001f742bd00d1119",
  "adm-estudio-genetica-basico-016": "e6560cb4eb9bba7fcea952e62217c718f1004c2c7ecf645f022044b6f89accef",
  "adm-estudio-genetica-basico-017": "57233c64741cf20f6af8b4d9a3149cd6e2439ca5eeedd45727006231761926c0",
  "adm-estudio-genetica-basico-018": "ba9cb9b70dbb566f439f58fc13f4067df2096d001240d4d5848cbacd41db18ae",
  "adm-estudio-genetica-basico-019": "96e2357471f3cc8d02d75408d0b70c073288a0f8b661c472c2bf371da8ecdf2c",
  "adm-estudio-genetica-basico-020": "57f5ebb7bfbb9d5557dc9949c10be1705f294a4da82985948c8fd7adb1a0997d",
  "adm-estudio-genetica-basico-021": "87b71fe9d90e2132c535cd58389fe8df16a5981786075d7c0fac87cf9c211db2",
  "adm-estudio-genetica-basico-022": "e530953f178d705b8ad914307c0da3427aaa9722d1d09f30846572b941de4b6a",
  "adm-estudio-genetica-basico-023": "8b1f176e7f42c17355789906bfbf867ed86e5b35aa75439bfbf448505e8349c9",
  "adm-estudio-genetica-basico-024": "55afa320a67176d58792de234bd549541675c3a880aef6698c537b9ca04e3f82",
  "adm-estudio-genetica-basico-025": "9e7a08abf3c43dbc0584038b6e488833359d7cf67f2afdec5afb1eedb3aecb16",
  "adm-estudio-genetica-basico-026": "c9b1827c159d903aa0a971c5e51aa21e29327873172e98d9fb6571d2808fa7bd",
  "adm-estudio-genetica-basico-027": "737b273864269f5c8523203c2ff00b82e602a7c7408de45fcbe28db20a2f6b4b",
  "adm-estudio-genetica-basico-028": "d9b11936d35dc227e75648bd8108558c8a9987a8658f9dd3af27cec99e6fc795",
  "adm-estudio-genetica-basico-029": "3f82344ff23e75e61f31fd06ce6c7b73d23b5b6b0e92ec79b72113a632f85d4b",
  "adm-estudio-genetica-basico-030": "bea44bf415663257df471707ddc238e27bf6abcb95f09754d8f76e07df7c6bfe",
  "adm-estudio-genetica-basico-031": "b9f6166de1b80baf46dd88ef479ef0d28975281df149632e2010b09b67e114a5",
  "adm-estudio-genetica-basico-032": "ef6e3a3a5d676a4cd7ef58d1a9a04a6770c23a2eda4e6a311bf85b00f2587378",
  "adm-estudio-genetica-basico-033": "653f7ab0f9c07b97830baa2ce7a3d09d5e12eea3b38919736fa01721e5189355",
  "adm-estudio-genetica-basico-034": "04bd8c359e7cc2e47502283432eec9b1f9c8f193cad88e5ffe2638b278790250",
  "adm-estudio-genetica-basico-035": "62a7d649ae5a5c7c78c1193769dc0d638851d12a9027b9333948cc14e42655b7",
  "adm-estudio-genetica-basico-036": "20192475e66f559d9d1861ed5308e7dc4ff0e7c74bd69f355000aa31f5635de7",
  "adm-estudio-genetica-basico-037": "669f16e74285ea3811663f9042a6a9eebfbf41d04e735df0a15b584bf8211351",
  "adm-estudio-genetica-basico-038": "ae281e9e740b4a4759a1aed6b47cbd2eebff9a420ac7a804824d7651824f5b21",
  "adm-estudio-genetica-basico-039": "db4190479c46ece1592fe672e5390d4dc4849ada9f8e095dc2487e522fd650b7",
  "adm-estudio-genetica-basico-040": "ff420da691add98440eadbab68015e22b0d4657ae1416f0e512064fb0ed6f194",
  "adm-estudio-genetica-basico-041": "5c3f9c734df5c10c71d6b7dd964d57befa0b39e20d31d0b4fd00e39e1565f165",
  "adm-estudio-genetica-basico-042": "d81d7423a6aa9c34b86ed19114d7d1889ebf6f540b7194c975154b66d92d2413",
  "adm-estudio-genetica-basico-043": "310114c2928280a70b2cd1d4a561c10a0ac69e2db01fa1b01bcda195c4fc82c8",
  "adm-estudio-genetica-basico-044": "fb44757b71838a81e15b9d292220f96a2c52fd29ecac86886b00d81182b9559f",
  "adm-estudio-genetica-basico-045": "9841275ee8ca201b3573a61675e80c62ce8c932a414a08d8a7d828071308f2df",
  "adm-estudio-genetica-basico-046": "546441e6ec9ea45efdcb8b8c296e3a75dc39ed1d7547a6ab8e20e0a4b50bd5ef",
  "adm-estudio-genetica-basico-047": "53142fdaea18bbf7f0616fa22df92c352f02854a01f6eeea4f0a8ae2c088cc33",
  "adm-estudio-genetica-basico-048": "0d7ed83c09a688df75048ae7d4740dc167cf213ab11b14d4b53791c31b3b94cf",
  "adm-estudio-genetica-basico-049": "dcba2287dd657552b52c452899bdbb8cc83ca6ab6d9f2f84c992c2cda2651cbb",
  "adm-estudio-genetica-basico-050": "046bf22c81d94531fb2d96a5e8258c393d259b9a4b0b8275012e603ba9022bb2",
  "adm-estudio-genetica-intermedio-001": "bd8d391e0f983874c4844603c22728bc8f075c98b877606c134ce3eb3d9e79e2",
  "adm-estudio-genetica-intermedio-002": "e604ff6194c1d36596f0668fcff5d4278fdd2d15036d3a35835dd57a63dacc8f",
  "adm-estudio-genetica-intermedio-003": "30ebe7ac432fa3ebbe833574c8597dc939d511a5df1c9b254dc5fe575875d8fc",
  "adm-estudio-genetica-intermedio-004": "b47d3a8697a2855e6e49427367ee180080c97fa1c212726addb60f6fb4c916b2",
  "adm-estudio-genetica-intermedio-005": "dc3500decc093dd7fd478f51f04368ac93331afa6516a31e615917f83388684b",
  "adm-estudio-genetica-intermedio-006": "9f57b181711cf60efbf935ebc77eed866e7799f0777b488eea9fea00d4a2acb6",
  "adm-estudio-genetica-intermedio-007": "95d1a58fde29f40e34bbf3571317371091119c5d2489b8d93b1113fece5f7d4d",
  "adm-estudio-genetica-intermedio-008": "e1bf4137089ebe0eb35a052fe2540d84c9c8beafc1c3050971f970874620e6e8",
  "adm-estudio-genetica-intermedio-009": "31c17e3f8d9d630fa3ec20d330edbd6917a4ef32c283cc274d02cfeed672de1a",
  "adm-estudio-genetica-intermedio-010": "48f19af53afecb3c5ca18e244569accf5820586ebb206a15a8d2d0151829ac0f",
  "adm-estudio-genetica-intermedio-011": "ac8fb96d9974d8104fcd7a293e38e0d8371ea020671c21088cade3d222bce2d2",
  "adm-estudio-genetica-intermedio-012": "bb6ff2bf1681f2ffa59715270bb89298a858bb2cd5d7e04b4404d7cba9556ef0",
  "adm-estudio-genetica-intermedio-013": "2b7c1bd242aa8a72fae646a1a4d8a704aa623fd85f83408b9508deb7479511a8",
  "adm-estudio-genetica-intermedio-014": "112c6b150b1feffc841b62d2834a989507114706e91d82d9d2115c54392d5c90",
  "adm-estudio-genetica-intermedio-015": "654ee341b6fb2ad2de8de1cf519236be42c0740a00ceead1efacbd27b510fb73",
  "adm-estudio-genetica-intermedio-016": "e65f8c9a4e20245da46a995b753a8b2f5db57bb5d1bb92376f07313ff2c8e651",
  "adm-estudio-genetica-intermedio-017": "73849fafc557c4e112311b78a1c083d69e8c7a7c0a38affda52b51de14f698ab",
  "adm-estudio-genetica-intermedio-018": "f20f6ff0d42e73462c49db75719d115a1cc791d21b4dcc46a2b56af0cd2beffa",
  "adm-estudio-genetica-intermedio-019": "261e718dcc8867b8049dcf54651686b0f186825e667edb4596946cb83dec802b",
  "adm-estudio-genetica-intermedio-020": "a5ad5e062da7608ab5e0b277c8caa18c95b7af04085f8bb2e71f6da9412de6a1",
  "adm-estudio-genetica-intermedio-021": "7f90e1a50af93af080c8125f73436935512476f024d2e51eab4971a4d9e311a9",
  "adm-estudio-genetica-intermedio-022": "5360901946d60faa1de8544a93ddad25e45e913908ba7efa82bc27fd1318e4d2",
  "adm-estudio-genetica-intermedio-023": "0e283be4da2661df7f48a0788add7a53581d7e2bb07a843982208d0520053c7d",
  "adm-estudio-genetica-intermedio-024": "272c7f4edf83fd57ca6a47528296f632875bd41654668e45d92d2b596c8eaca8",
  "adm-estudio-genetica-intermedio-025": "31b84eeacb9562af167d7a6a4d61e3f61b953fcf655b86196daf81d8fde56ea5",
  "adm-estudio-genetica-intermedio-026": "024e33f174b0d6d9ff25be59e6f49c599e1aaf8f70ad7d6b9aea010925b0652b",
  "adm-estudio-genetica-intermedio-027": "1fbe277d477f4dd227d86edb47786a46558f0c6018b6420b765d2a729ec80856",
  "adm-estudio-genetica-intermedio-028": "ec1da9f9dc1d17da6325e841d55a516831a5c4372ecfd450b7ed0d31d5e82c77",
  "adm-estudio-genetica-intermedio-029": "7e199a428957daefd8b47197e6690e1fe7250426cc59a8a5e190ab48391183f3",
  "adm-estudio-genetica-intermedio-030": "9ba9068ea35b02604ed9b695049ff90e5134b6c0c774af0d8082805d8352d713",
  "adm-estudio-genetica-intermedio-031": "d317a92012b028021caaf856dff3591874cc4ee3ce9825ec2f5a7b564960112e",
  "adm-estudio-genetica-intermedio-032": "2ffaf59eca17110c2ad94324ea675942b9fae6b61e1cd7765bc57d08f24fad70",
  "adm-estudio-genetica-intermedio-033": "c3900a8fada4a4c78632fe218e7ec92e494af14dfd14be7d226d3383cdff9554",
  "adm-estudio-genetica-intermedio-034": "243f61c0a55dba84d99bec7dbab3cbc3f843a6780f1aaa6cf3833e94db349f43",
  "adm-estudio-genetica-intermedio-035": "47fe03e0419d08636973993540ccb2687da439af75ff9dbbedf2126ca9c88416",
  "adm-estudio-genetica-intermedio-036": "3cc92ad401f024567e6344690a8bb4f43b9c8568e914ea71946ae0078554ed5c",
  "adm-estudio-genetica-intermedio-037": "4734e6f0223d3a8f57ab9c99ef2b5e504c3e2547c8a9991a47a1d22fee806325",
  "adm-estudio-genetica-intermedio-038": "fc7d0819d47939f8ac585760392761c4469ad39bd34b9fdbb7b4e09d8b08a018",
  "adm-estudio-genetica-intermedio-039": "0a04623427d767aca208d2a66cf91d13e1b985da7711f34168067a0c8a26d713",
  "adm-estudio-genetica-intermedio-040": "cc8501636dae935843ac668a620c89e2330812adcaeafc331845929f62bf2b60",
  "adm-estudio-genetica-intermedio-041": "2bb589f7efb234405820a01c31cacc554b1f7bf6121014b20f542f1cd594925d",
  "adm-estudio-genetica-intermedio-042": "5e3f4529152c282eaf1e49eb45e54d074765b4ec1f86d051c5568899969624d4",
  "adm-estudio-genetica-intermedio-043": "ece3313d4b6e0b034f0c9bbf26b5a588a37b0c33d83472431cfb23ff9eda4d9f",
  "adm-estudio-genetica-intermedio-044": "dfcffb0ead90490a41e5d5af079c6913b8d01675baa89a22060fa215e6ebe090",
  "adm-estudio-genetica-intermedio-045": "f7c5cc9557ec3f07bec6a66b99154042fd81f77844f62df18cd08f0a19f3aed6",
  "adm-estudio-genetica-intermedio-046": "6d495a7b0316a733ad7ae9692cc67a1d4f673bc928b03485f83887e5ada94596",
  "adm-estudio-genetica-intermedio-047": "0a2a5f18ebcbce85bc8d5c4049098a5128a11e8f0a70491a58b3804af27f7ac6",
  "adm-estudio-genetica-intermedio-048": "9a680207440cc0ce1a574ce25e7558d45a95cddf24d94d902f529f9adc091550",
  "adm-estudio-genetica-intermedio-049": "919a90f9474a0b274d4d0190be1b66f27e3abd1932319eb1e54b6cce16fb3a61",
  "adm-estudio-genetica-intermedio-050": "0be502606619d9794858b1a24ca57ae2258421c8aaefdc9a7147bb8e80710d21",
  "adm-estudio-genetica-avanzado-001": "111bc6313e8298c44c4d6f8a65422d6aa202b1dd114ebebba38a5c0ff2847bb5",
  "adm-estudio-genetica-avanzado-002": "707c472006a0091a5bdbd445f0120f8d06284e617a3fa504a47d8940a7e17152",
  "adm-estudio-genetica-avanzado-003": "06d5d96860f7030ff450c94b07c89ddab6b48b06570a7c73402b11afc814bb59",
  "adm-estudio-genetica-avanzado-004": "ab6b86ba849c89f0e691225a6c1227478fb2c03699840add5c42f858c279201a",
  "adm-estudio-genetica-avanzado-005": "8a8472edb28b18d4426e9558a5f618bad1d9a7466324fffb7b3d302fbf34617d",
  "adm-estudio-genetica-avanzado-006": "d19a9fb7e8093446dfcca32c87748cee6bdddd4eef4402775bae3f3aac44a0b6",
  "adm-estudio-genetica-avanzado-007": "b280e02e2a81c107548c011a76040f2985f51f19d292f1fd2e12a01591385f6d",
  "adm-estudio-genetica-avanzado-008": "893f4ec2ef0c0a5f8c5f3d1d9f6fcf16c94afa5d947087588766dec06991c2c5",
  "adm-estudio-genetica-avanzado-009": "56bc2d159fa7c860fd59c3f0a37cbd5aaefd498fd78a53fb9855a3e1580de4d3",
  "adm-estudio-genetica-avanzado-010": "a5a51c58553421d9c88b7afec2578cf8642469c31c4a8d8f9e0b9d8cffe8190f",
  "adm-estudio-genetica-avanzado-011": "ea4aca7a89ce389751bc28fe10a89524bf86338bcd69b3b19c6f5d97e1667260",
  "adm-estudio-genetica-avanzado-012": "8fadc1921cf7dfe58101cc9c2fe9ca4c94e774b52bafbfc58ef6f8f02d0da68e",
  "adm-estudio-genetica-avanzado-013": "67497201fab0b17bfd3ecda74ab599deb1e3ed1e143864f79beb1419569c4f33",
  "adm-estudio-genetica-avanzado-014": "af9e1757dbf5b34e86ce8dc699a81feea7ab43c9d5d4c5baf049703378e4e227",
  "adm-estudio-genetica-avanzado-015": "85e337dec156255ee7d94f042324942a4be47afa7ddbce70326861f96c0322f1",
  "adm-estudio-genetica-avanzado-016": "a575272e3ca28589280e4ce042a87c11ba7eca6b48d27caa0dd2669efe2fdc24",
  "adm-estudio-genetica-avanzado-017": "50eba2411e71e4fa5f9e5ba5ae54d8022ad595045094025c7d98760260c9277f",
  "adm-estudio-genetica-avanzado-018": "d169eba2c56e14b7f9d43e4799a11cbe76696db74ad5d502e083b9e3a996a005",
  "adm-estudio-genetica-avanzado-019": "36b4467d14be3c62a5def9223228775c5b3a4c885dafb21bd73cee7d6b6316b9",
  "adm-estudio-genetica-avanzado-020": "9b645244c6529a3eb2fb60c4c50a60310c880a105dcff73b14465eb4b9ecdb85",
  "adm-estudio-genetica-avanzado-021": "4a7b36ae0f03a2d111a0c7f56d2652a9a4c8cb4c3cd35e0058f97c037e50f351",
  "adm-estudio-genetica-avanzado-022": "a41eda51d023000a3107e2c14e4a8a8d3f742d7d18d1c6c4966adc30f154b11e",
  "adm-estudio-genetica-avanzado-023": "a77c471aa91c3d755b4883a6b306246288902edfa5d0631e4a87706d714b8801",
  "adm-estudio-genetica-avanzado-024": "3ac1ba6818050cb66d907125a23679ab6434832501bd8dae65f8982596a601a1",
  "adm-estudio-genetica-avanzado-025": "d08125ef99cf3147ef956661d857194781342122410e22176cd05edbd8e084e0",
  "adm-estudio-genetica-avanzado-026": "792f7bc31e78a0f7ed5c65eaf0fe92a9aff2d63d9cbe2f5c777a5cf3d8baa88a",
  "adm-estudio-genetica-avanzado-027": "6297809fa76d7f071d43d59a087bf2dc5284b6a7887d99815b96e1654d42c0f9",
  "adm-estudio-genetica-avanzado-028": "73ac314d7b369d7180f7b73322d552d05d6f147346e0f084a3c8e4b45f652595",
  "adm-estudio-genetica-avanzado-029": "ef4c110e3c5c89eb74961855fcb2eeb87a8563a531c9ee5f93c362d243ce3141",
  "adm-estudio-genetica-avanzado-030": "26d61e9dd25afb9666a7a5224aceb91d4f95c74aff4a92681701243b2d72c2ef",
  "adm-estudio-genetica-avanzado-031": "809f956ba3b146466f7c07e96366cf67ce7b0395bc0b2500298eb9398098ed66",
  "adm-estudio-genetica-avanzado-032": "5f0e54aff86a7c55732188608662d7b472081388d46a328cc2ac84e605ffec1e",
  "adm-estudio-genetica-avanzado-033": "86b39a41808cabc9a8473a7254c23df9d9c6abd8784d257994fc2fde0cb1446b",
  "adm-estudio-genetica-avanzado-034": "7e03f75bd5e6183c67d5b64efbbdd260c1f40c33df3a64d8fb849cc52994814d",
  "adm-estudio-genetica-avanzado-035": "2fcc90fbddbd8c98940d4bbbf2e876ab7b0b2586e2c918b7513a5a2e15aeee26",
  "adm-estudio-genetica-avanzado-036": "e6caa9dfd5e6c7f0a3c6f85362a1dfcc9c2915aaedcd81b62ca90454cad4ecca",
  "adm-estudio-genetica-avanzado-037": "42e79ccd3d58d3b94f5d5b0badc8bda6808a857fc81624771aebe7e42d53300e",
  "adm-estudio-genetica-avanzado-038": "6cfcbfbeed1493034f2926f52dc929d2ee32e5b3625ee5c787ff570990df1975",
  "adm-estudio-genetica-avanzado-039": "73e307756bb18f06918ed8e112cc893eb489571c9034c793da304204978e5e24",
  "adm-estudio-genetica-avanzado-040": "56ced99fc52bfcfa6d6fb3129155edb1dc79f129902d3d6b2b01faf81c8b3057",
  "adm-estudio-genetica-avanzado-041": "a7ea18e2bb2710bdb680e4ceee5c3967ea840eafd17d8df615b2045e49899aeb",
  "adm-estudio-genetica-avanzado-042": "fc8045e5a8172463d0f705cd07fd054e631fc37127254cb691b095cef465d320",
  "adm-estudio-genetica-avanzado-043": "dbe3a09544bbbe7a9b7363be56d59611e466881a924ed09fd37c7a80d2e02547",
  "adm-estudio-genetica-avanzado-044": "9e45b457b7a8bb3d553ab14e9c490b2ae51039799a8a7a81056a5d54f6e0ad96",
  "adm-estudio-genetica-avanzado-045": "681953c3bac8251e38166ebe5b3f14cb749772098ada3b1345762721d21937d5",
  "adm-estudio-genetica-avanzado-046": "915f85d1f11ccf033b8b7ddcb181b3c234d5d0a741c45615967add74cdfd6a42",
  "adm-estudio-genetica-avanzado-047": "ae7bb4f896e738f2a67e3301d3291fc66bd1940900e55bfbf916237862ffbc40",
  "adm-estudio-genetica-avanzado-048": "12834fe3bb756b5306b80c853032626514d47fca855f4400b142accc75fa0bc4",
  "adm-estudio-genetica-avanzado-049": "4b794482743d5f789317322954ad0af3154443a389ed37c0bbcd823499c07ad8",
  "adm-estudio-genetica-avanzado-050": "21d5bbc878ddb504561adf8fb7755ec4858835bee014dc3d7d049a502fd5bb43"
};
test('retains the 120 executed payloads byte-for-byte; changes only 30 targeted identities',()=>{assert.equal(Object.keys(priorHashes).length,150);for(const q of items){const hash=createHash('sha256').update(JSON.stringify(q)).digest('hex');assert.ok(priorHashes[q.id]);if(q.bankVersion===2)assert.notEqual(hash,priorHashes[q.id],q.id);else assert.equal(hash,priorHashes[q.id],q.id);} });

// Same four-visible-options requirement as the repaired Cell and Percentage oracles.
test('Genetics Study: reject sparse, non-text, blank and extra visible alternatives in both existing oracles',()=>{
 for(const q of items){
  const check=q.bankVersion===2?checkGeneticsConcept:checkGeneticsStudy;
  assert.equal(check(q).new_pass,0);
  for(let i=0;i<4;i++){
   const sparse=[...q.options];delete sparse[i];
   assert.throws(()=>check({...q,options:sparse}),/invalid visible alternatives/,q.id+' missing '+i);
   const wrapped=[...q.options];wrapped[i]=Object(q.options[i]);
   assert.throws(()=>check({...q,options:wrapped}),/invalid visible alternatives/,q.id+' non-text '+i);
   const blank=[...q.options];blank[i]='  ';
   assert.throws(()=>check({...q,options:blank}),/invalid visible alternatives/,q.id+' blank '+i);
  }
  assert.throws(()=>check({...q,options:[...q.options,q.options[0]]}),/invalid visible alternatives/,q.id+' extra');
 }
 console.log('ADM_GENETICS_VISIBLE_ALTERNATIVES '+JSON.stringify({candidates:items.length,positive:items.length,negative:items.length*13,new_pass:0}));
});

test('GE-02: private allele choices remove the fixed rank while preserving stimulus and feedback',()=>{
 const base=items.filter(q=>q.familyId==='genetica-estudio-alelos');
 const next=reviewAlleleChoices();
 const digest=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
 const ranks=rows=>rows.reduce((a,q)=>{
  const value=Number(q.options[q.correct]);
  a[q.options.filter(x=>Number(x)<value).length]++;
  return a;
 },[0,0,0,0]);
 assert.equal(base.length,10);
 assert.equal(next.length,10);
 assert.deepEqual(ranks(base),[0,0,10,0]);
 assert.deepEqual(ranks(next),[3,2,3,2]);
 for(const [i,q] of next.entries()){
  const p=base[i];
  assert.equal(digest(p),priorHashes[p.id]);
  assert.notEqual(digest(q),digest(p));
  assert.deepEqual({...q,options:p.options,optionExplanations:p.optionExplanations},p);
  assert.equal(q.options[q.correct],p.options[p.correct]);
  checkGeneticsStudy(q);
  const [,a,b,c]=q.prompt.match(/hay (\d+) individuos \w+, (\d+) \w+ y (\d+) \w+/).map(Number);
  const reasons=new Map([[a+b,'individuos portadores'],[b,'Solo contaste'],[2*(a+b+c),'ambos tipos'],[2*(a+b),'dos copias a cada heterocigoto'],[2*a+b+c,'Sumaste una copia'],[2*a,'Omitiste']]);
  for(const [j,v] of q.options.entries()){
   const msg=q.optionExplanations[j];
   assert.ok(msg.endsWith(q.explanation));
   if(j!==q.correct){
    assert.ok(reasons.has(+v)&&msg.includes(reasons.get(+v)),q.id);
    assert.throws(()=>checkGeneticsStudy({...q,correct:j}),/incorrect key/);
   }
  }
  assert.throws(()=>checkGeneticsStudy({...q,prompt:q.prompt.replace(/alelo [A-Z] /,'alelo Z ')}));
  console.log('ADM_GE_ALLELES_REVIEW',q.id,digest(p),digest(q));
 }
});

test('GE-04: private ABO review removes fixed numeric rank and checks each phenotype error',()=>{
 const base=items.filter(q=>q.familyId==='genetica-estudio-abo-tipificacion');
 const next=reviewABOChoices();
 const digest=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
 const ranks=rows=>rows.reduce((bins,q)=>{
  checkGeneticsStudy(q);
  const [,aa,ai]=q.prompt.match(/(\d+) individuos IAIA, (\d+) IAi/).map(Number);
  bins[q.options.filter(x=>Number(x)<aa+ai).length]++;
  return bins;
 },[0,0,0,0]);
 assert.equal(next.length,10);
 assert.deepEqual(ranks(base),[0,10,0,0]);
 assert.deepEqual(ranks(next),[3,2,3,2]);
 for(const [i,q] of next.entries()){
  const p=base[i];
  assert.equal(digest(p),priorHashes[p.id]);
  assert.notEqual(digest(q),digest(p));
  assert.deepEqual({...q,options:p.options,optionExplanations:p.optionExplanations},p);
  const [,aa,ai,ab,oo]=q.prompt.match(/(\d+) individuos IAIA, (\d+) IAi, (\d+) IAIB y (\d+) ii/).map(Number);
  assert.equal(+q.options[q.correct],aa+ai);
  assert.equal(oo,2*aa+ai); // Same value, never offer both causes as separate choices.
  const reasons=new Map([[aa,'Omitiste los heterocigotos'],[ai,'solo los IAi'],[ab,'únicamente a los IAIB'],[aa+ai+ab,'Incluiste el grupo AB'],[2*aa,'dos alelos por cada IAIA'],[2*aa+ai,'copias del alelo IA']]);
  for(const [j,value] of q.options.entries()){
   const msg=q.optionExplanations[j];
   assert.ok(msg.endsWith(q.explanation));
   if(j===q.correct)continue;
   assert.ok(reasons.has(+value)&&msg.includes(reasons.get(+value)),q.id);
   assert.throws(()=>checkGeneticsStudy({...q,correct:j}),/incorrect key/);
  }
  assert.throws(()=>checkGeneticsStudy({...q,prompt:q.prompt.replace('grupo A?','grupo AB?')}));
  console.log('ADM_GE_ABO_REVIEW',q.id,digest(p),digest(q));
 }
});
