import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {canonicalPrompt} from '../src/certification/identity.js';
// Read-only Play source: production CI 46321327381 job 141529878140,
// R36 (31), R37 basic (4), R41 (11); exact candidate hashes. All
// asserted results, truth flags, and explanations removed; never added to BANK.
const cohort=[
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-0",
    "hash": "9101adf208bc1cff37b2092c5d40028df9e6ecf3a82fbd6ec84cdbbf7971be59",
    "stimuli": [
      "11×(4−6)−2×(4−6)",
      "12×(6+9)−(12+1)×6",
      "13×(8−12)−(13−1)×(4+5)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-1",
    "hash": "cee45d8827591603221e7bea381b78f35ab86c78f6c787995c8ece783b5c8ca9",
    "stimuli": [
      "15−(5−5×(7−11))",
      "16×(9−14)−6×(9−14)",
      "14×(5−8)−14×(4−4)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-2",
    "hash": "62f7142647eba5db6075f6bdbe96f26817462bf625312cd26ef6841561f9f358",
    "stimuli": [
      "19×(10−16)−19×(2−7)",
      "17×(6+10)−(17+1)×6",
      "(18×(8−13)−18×(8−14)+42)÷7"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-3",
    "hash": "da71a9f0ef5146faa012d6f8c3172931120652d37c1e9a1aa85df4d645b0958b",
    "stimuli": [
      "20−(2−6×(7−12))",
      "21×(9−15)−(21−1)×(3+7)",
      "22×(11+13)−(22+1)×11"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-4",
    "hash": "4d97db40a7afa74bf8a4d1985c5203b4b2b47b81c7b614a80c831d4d62fb176d",
    "stimuli": [
      "24×(10−12)−5×(10−12)",
      "25−(6−9×(12−15))",
      "(23×(8−14)−23×(8−15)+28)÷4"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-5",
    "hash": "abc97a957f8214ed0d37805d47da50414ad1ddc2e30d586bf2ad7b95924e2aec",
    "stimuli": [
      "(28×(4−8)−28×(4−9)+6)÷2",
      "26×(9−11)−(26−1)×(6+8)",
      "27×(11−14)−27×(7−9)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-6",
    "hash": "7cac95dff723f915e245d85012a40ad5e05ab8283950c3868f4d40cc844d3246",
    "stimuli": [
      "29×(10−13)−2×(10−13)",
      "30×(12+16)−(30+1)×12",
      "31×(5−10)−(31−1)×(4+4)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-7",
    "hash": "7792b91fa08ca4f5dce8ba81a303ad8cc11563c86cbc1346ec7676eedf63ec88",
    "stimuli": [
      "33−(5−4×(4−9))",
      "34×(6−12)−6×(6−12)",
      "32×(11−15)−32×(4−3)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-8",
    "hash": "9f2d231d8aec22fb0a4346bd8a64837b17115af50c79b50dd6b44bed73216d25",
    "stimuli": [
      "37×(7−9)−37×(2−6)",
      "35×(12+17)−(35+1)×12",
      "(36×(5−11)−36×(5−12)+35)÷7"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-9",
    "hash": "2a108a70cb75689249f475341a39aa12782cd3a9e975a016bf12b15b8dd2eddc",
    "stimuli": [
      "38−(2−5×(4−10))",
      "39×(6−8)−(39−1)×(3+6)",
      "40×(8+11)−(40+1)×8"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-10",
    "hash": "aecd563748319e1789f00ecccdd9d839546bcc405c0e8ef38ff20613a75b0dae",
    "stimuli": [
      "42×(7−10)−5×(7−10)",
      "43−(6−8×(9−13))",
      "(41×(5−7)−41×(5−8)+24)÷4"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-11",
    "hash": "332b711188c608d1fddaf42d170677cc14a82373b00608f344f8fa84b556c890",
    "stimuli": [
      "(46×(10−15)−46×(10−16)+18)÷2",
      "44×(6−9)−(44−1)×(6+7)",
      "45×(8−12)−45×(7−8)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-12",
    "hash": "bbb6d859131dd8a3e1b40cba435c905d3322b4792db151e2f74f5fed76ed93d4",
    "stimuli": [
      "47×(7−11)−2×(7−11)",
      "48×(9+14)−(48+1)×9",
      "49×(11−17)−(49−1)×(4+3)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-13",
    "hash": "f8038b888200433e5a5c9d1c4ec8981ed36adbdf9443d13682e0d72a28edda0e",
    "stimuli": [
      "51−(5−3×(10−16))",
      "52×(12−14)−6×(12−14)",
      "50×(8−13)−50×(4−9)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-14",
    "hash": "77d1c445245a32b9beeab37af21f584121aaa7a1b3034fa07317b93d3ffb8987",
    "stimuli": [
      "55×(4−7)−55×(2−5)",
      "53×(9+15)−(53+1)×9",
      "(54×(11−13)−54×(11−14)+28)÷7"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-15",
    "hash": "d5e7efec7293a2265be8bc1d77a92d74593ba4d9daf8b96aa6b2e929e09c4d3a",
    "stimuli": [
      "56−(2−4×(10−12))",
      "57×(12−15)−(57−1)×(3+5)",
      "58×(5+9)−(58+1)×5"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-16",
    "hash": "158f40a0e169fdc666340297499f5b63ce820c8d8ef5f3800e2a5d4fb4d86f33",
    "stimuli": [
      "60×(4−8)−5×(4−8)",
      "61−(6−7×(6−11))",
      "(59×(11−14)−59×(11−15)+20)÷4"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-17",
    "hash": "d6807c3e150189820e7fd4f768c0029a38a4b01b1e133c473ab8c80405b771e7",
    "stimuli": [
      "(64×(7−13)−64×(7−14)+16)÷2",
      "62×(12−16)−(62−1)×(6+6)",
      "63×(5−10)−63×(7−7)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-18",
    "hash": "c2a242a844983ef8723dbccc40077a3f424bfce532e7d3c593885a1603865e28",
    "stimuli": [
      "65×(4−9)−2×(4−9)",
      "66×(6+12)−(66+1)×6",
      "67×(8−10)−(67−1)×(4+9)"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-avanzado-19",
    "hash": "d2f3795c21fff8f419edec95b7d68275674019f2e4ca6db7e1b30c202d1fcaa6",
    "stimuli": [
      "69−(5−9×(7−9))",
      "70×(9−12)−6×(9−12)",
      "68×(5−11)−68×(4−8)"
    ]
  },
  {
    "id": "math-m2-aritmetica-operaciones-clasificar-avanzado-24",
    "hash": "a30596d1e5cda25da8e423bb26468d94f0f9197f90b82b998bd5548ec3595d5e",
    "stimuli": [
      "71×(6+8)−(71+1)×6",
      "(72×(8−11)−72×(8−12)+21)÷7",
      "73×(10−14)−73×(2−4)"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-12",
    "hash": "fd1fc75d4eb397ec68e3de89d01fa5a86d605f81a254189f83d9762c5bda864a",
    "stimuli": [
      "76×(11+16)−(76+1)×11",
      "74−(2−3×(7−10))",
      "75×(9−13)−(75−1)×(3+4)"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-13",
    "hash": "32986e9a9f863afe4896cee842428d6e61f76071f353bd3c2852d760c17c4139",
    "stimuli": [
      "78×(10−15)−5×(10−15)",
      "79−(6−6×(12−18))",
      "(77×(8−12)−77×(8−13)+16)÷4"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-14",
    "hash": "674b27e2f3489059a03654576be06e397e503249887b1d75b31dd46a9346df0e",
    "stimuli": [
      "80×(9−14)−(80−1)×(6+5)",
      "81×(11−17)−81×(7−6)",
      "(82×(4−6)−82×(4−7)+14)÷2"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-15",
    "hash": "6cba1bafbde389da4b43ac8330931393526eed3a0498f1edba3a30ba9cfbdaa7",
    "stimuli": [
      "85×(5−8)−(85−1)×(4+8)",
      "83×(10−16)−2×(10−16)",
      "84×(12+14)−(84+1)×12"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-16",
    "hash": "0fbd458991ab390710806766a22e5cbe783277d4075a9f4677c5192f0d18105f",
    "stimuli": [
      "87−(5−8×(4−7))",
      "88×(6−10)−6×(6−10)",
      "86×(11−13)−86×(4−7)"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-17",
    "hash": "3c1b73ecd2b47e3a6546a2933c4541a098d19a8bf30ab44aeb8e7ce90993b276",
    "stimuli": [
      "89×(12+15)−(89+1)×12",
      "(90×(5−9)−90×(5−10)+63)÷7",
      "91×(7−12)−91×(2−3)"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-18",
    "hash": "ecf074e02872027bd77913f37c2f51c9faca66a1726f164cae499520b96fac35",
    "stimuli": [
      "94×(8+14)−(94+1)×8",
      "92−(2−9×(4−8))",
      "93×(6−11)−(93−1)×(3+3)"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-19",
    "hash": "3c8bcab989bcfe10782290c3f1d18f632170e56e2fdb9a16424960f5e8a26d1b",
    "stimuli": [
      "96×(7−13)−5×(7−13)",
      "97−(6−5×(9−11))",
      "(95×(5−10)−95×(5−11)+12)÷4"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-20",
    "hash": "20e32f5e89014c868836287a9c378c5a3a3c38833af2c7f2e6004ca1f35759d4",
    "stimuli": [
      "98×(6−12)−(98−1)×(6+4)",
      "99×(8−10)−99×(7−5)",
      "(100×(10−13)−100×(10−14)+12)÷2"
    ]
  },
  {
    "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-21",
    "hash": "f5be010fde381a5df9ddf34d8fcd6fd5b51b84119081080a1755699f17f05c3e",
    "stimuli": [
      "103×(11−15)−(103−1)×(4+7)",
      "101×(7−9)−2×(7−9)",
      "102×(9+12)−(102+1)×9"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-principiante-1",
    "hash": "ece9274d5e5681f39ccb91e84bff1212a3862cd45f8b983aba415bfe4b544bc0",
    "stimuli": [
      "6×5−4",
      "(4+2)×3",
      "5+3×4"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-principiante-2",
    "hash": "703a85f21cd02c7f7a38c8a332d48f5316851199a190e8d90bcca5bf12e758e8",
    "stimuli": [
      "7+3×5",
      "8×6−4",
      "(9+5)×3"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-principiante-4",
    "hash": "42eb80be9316ca91f7c0ff38d437925096b2b2f38451c70639c17a4b60a2bee5",
    "stimuli": [
      "12+6×5",
      "10×3−4",
      "(11+5)×4"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-principiante-7",
    "hash": "938e094aa4129521be7172d298b7b05273c32822f40e2ee386984e65e687d8a4",
    "stimuli": [
      "15×3−2",
      "(13+5)×5",
      "14+6×6"
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-0",
    "hash": "ba7a974997f9d076a0259cb800c7a8c09e7d90ead4e4d893ae181e9aa6916d37",
    "stimuli": [
      "En (12+5)×4, aumenta el segundo sumando en 2 y disminuye el factor en 1.",
      "En 13×6+6, disminuye el segundo factor en 3 y aumenta el sumando final en 2.",
      "Tras retirar 8 fichas del total de 7 bolsas iguales, quedan 90 fichas. Se busca la cantidad inicial por bolsa."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-1",
    "hash": "46c0a8d3a2decec4defc01b97bb7c168f39a74b0bd2a020dbf5065962493d929",
    "stimuli": [
      "En (15+6)×5, disminuye el primer sumando en 3 y aumenta el factor en 2.",
      "En 16×7−7, aumenta el primer factor en 4 y disminuye el sustraendo en 1.",
      "De 140 fichas se guardan 4 y se reparte el resto por igual entre 8 personas. Se busca la cantidad por persona."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-5",
    "hash": "49be879aa903d3e000967f45d939012878e279595dce41313c08eee1e6f37872",
    "stimuli": [
      "En (18−7)×6, aumenta el sustraendo en 4 y aumenta el factor en 1.",
      "Hay 8 cajas de 19 fichas. Se retiran 8 fichas de cada caja y se agregan 2 fichas sueltas al total.",
      "Un pedido tiene 20 paquetes de 9 fichas. Otro tiene 17 paquetes de 10 fichas. Se busca el total del primero menos el del segundo."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-6",
    "hash": "1b57935afdaecaa3d7841efddd96cd4e4a3a1ff55a94dcb04a3dfe3fa04acdc8",
    "stimuli": [
      "En (21+8)×7, aumenta el segundo sumando en 2 y disminuye el factor en 2.",
      "En 22×9−4, aumenta el primer factor en 3 y disminuye el sustraendo en 1.",
      "Un pedido tiene 23 paquetes de 10 fichas. Otro tiene 19 paquetes de 12 fichas. Se busca el total del primero menos el del segundo."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-7",
    "hash": "b34bab712d85d61badb6dc2c6620601a1110b96564204b83ce4bdc09a4158147",
    "stimuli": [
      "En (24+9)×8, disminuye el primer sumando en 3 y aumenta el factor en 1.",
      "Hay 10 cajas de 25 fichas. Se retiran 5 fichas de cada caja y se agregan 4 fichas sueltas al total.",
      "Tras retirar 7 fichas del total de 5 bolsas iguales, quedan 123 fichas. Se busca la cantidad inicial por bolsa."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-8",
    "hash": "136763d50c511c0372f16172bed93eeacd3e545dfcdb3fa28126a203413b1639",
    "stimuli": [
      "En (27−10)×4, aumenta el sustraendo en 4 y aumenta el factor en 2.",
      "En 28×5+6, disminuye el segundo factor en 2 y aumenta el sumando final en 1.",
      "De 182 fichas se guardan 8 y se reparte el resto por igual entre 6 personas. Se busca la cantidad por persona."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-9",
    "hash": "a4f8a1ddc7d4c4570b54b50c62643b8519c19bc51543709ecfb6faa1a9fbcc20",
    "stimuli": [
      "En (30+5)×5, aumenta el segundo sumando en 2 y disminuye el factor en 1.",
      "Hay 6 cajas de 31 fichas. Se retiran 7 fichas de cada caja y se agregan 3 fichas sueltas al total.",
      "De 228 fichas se guardan 4 y se reparte el resto por igual entre 7 personas. Se busca la cantidad por persona."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-12",
    "hash": "9211a09de109e767950f41c501f31b9dda1298b22c3c23b7ef0f0bcfe9106916",
    "stimuli": [
      "En (33+6)×6, disminuye el primer sumando en 3 y aumenta el factor en 2.",
      "En 34×7+8, disminuye el segundo factor en 4 y aumenta el sumando final en 1.",
      "Un pedido tiene 35 paquetes de 8 fichas. Otro tiene 33 paquetes de 10 fichas. Se busca el total del primero menos el del segundo."
    ]
  },
  {
    "id": "math-m1-aritmetica-operaciones-clasificar-intermedio-14",
    "hash": "832ce99deceae7381eaf157d0faa770fac2384f26b6a1e09408583365c3cb4a2",
    "stimuli": [
      "En (36−7)×7, aumenta el sustraendo en 4 y aumenta el factor en 1.",
      "En 37×8−4, aumenta el primer factor en 2 y disminuye el sustraendo en 2.",
      "Tras retirar 6 fichas del total de 9 bolsas iguales, quedan 336 fichas. Se busca la cantidad inicial por bolsa."
    ]
  },
  {
    "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-18",
    "hash": "7b9740eee0cdccb106d8dbf134d9c49bd084b98dd21888107797d51f2e362c7f",
    "stimuli": [
      "En (39+8)×8, aumenta el segundo sumando en 2 y disminuye el factor en 2.",
      "En (40+9)×5, disminuye el primer sumando en 3 y aumenta el factor en 1.",
      "Tras retirar 7 fichas del total de 10 bolsas iguales, quedan 403 fichas. Se busca la cantidad inicial por bolsa."
    ]
  },
  {
    "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-19",
    "hash": "5bba821a88b495a389a3cbcba78c9256da95cd2a93dcc01ade32db9a278bb50a",
    "stimuli": [
      "En 42×9+4, disminuye el segundo factor en 3 y aumenta el sumando final en 1.",
      "Hay 10 cajas de 43 fichas. Se retiran 6 fichas de cada caja y se agregan 4 fichas sueltas al total.",
      "Un pedido tiene 44 paquetes de 5 fichas. Otro tiene 42 paquetes de 6 fichas. Se busca el total del primero menos el del segundo."
    ]
  }
];
const norm=s=>canonicalPrompt(s).replace(/×/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-');
const compact=s=>norm(s).replace(/\s/g,'');
const expressions=s=>(compact(s).match(/[0-9()+*/-]+/g)??[]).filter(x=>/\d/.test(x)&&/[+*/-]/.test(x)&&x.replace(/[^0-9]/g,'').length>=2);
const shape=s=>s.replace(/\d+/g,'#');
const tokens=s=>new Set(norm(s).match(/[\p{L}]{3,}/gu)??[]);
const similarity=(a,b)=>{const x=tokens(a),y=tokens(b),common=[...x].filter(k=>y.has(k)).length;return common/(new Set([...x,...y]).size||1);};
test('R45 compares all 138 visible decisions from 46 isolated Play successors against the active Sim math bank',()=>{
 assert.equal(cohort.length,46);
 assert.equal(new Set(cohort.map(r=>r.id)).size,46);
 assert.ok(cohort.every(r=>/^[a-f0-9]{64}$/.test(r.hash)&&r.stimuli.length===3));
 const math=BANK.filter(q=>q.area==='matematicas');
 assert.equal(math.length,415); // observed R43 baseline; changes require new review.
 const prepared=math.map(q=>({id:q.id,prompt:q.prompt,expr:expressions(q.prompt)}));
 const results=cohort.map(row=>({id:row.id,hash:row.hash,decisions:row.stimuli.map((s,j)=>{
   const exp=expressions(s),full=compact(s);
   const exact=prepared.filter(q=>compact(q.prompt)===full||exp.some(e=>q.expr.includes(e))).map(q=>q.id);
   const structural=prepared.filter(q=>exp.some(e=>q.expr.some(v=>shape(e)===shape(v)))).map(q=>q.id);
   const nearby=/\p{L}/u.test(s)?prepared.map(q=>({id:q.id,score:similarity(s,q.prompt)})).filter(q=>q.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,3):[];
   return {decision:j,exact,structural,nearby};
 })}));
 assert.equal(results.reduce((n,r)=>n+r.decisions.length,0),138);
 assert.ok(results.every(r=>!BANK.some(q=>q.id===r.id)));
 for(const r of results)console.log('ADM_R45_DECISION_SCREEN '+JSON.stringify(r));
 const all=results.flatMap(r=>r.decisions);
 console.log('ADM_R45_BILATERAL_SUMMARY '+JSON.stringify({playCandidates:46,decisions:138,simInventory:BANK.length,simMath:math.length,exactSignals:all.filter(x=>x.exact.length).length,structuralSignals:all.filter(x=>x.structural.length).length,contextRankings:all.filter(x=>x.nearby.length).length,semanticPass:0}));
 // Signals are not an adjudication: same structure can be useful or material
 // duplication. Review exact and contextual matches against both visible tasks.
});
