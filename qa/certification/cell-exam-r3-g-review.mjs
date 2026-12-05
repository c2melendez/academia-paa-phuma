// Individual review following successful bilateral fingerprint screening. No PASS.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins={
  "qa/certification/evidence/ADM-cell-exam-local-browser.json": "58ba26e3da0126e2f4f4b7687848f1701fc7f524",
  "data/cellCandidates.js": "f0e3673ac76c6740b1aa32451dda9b3b5f3e52e2",
  "data/cellExamDesigns.js": "43fdc7eebce3f4bd1313f219e58af49c47f92b8d",
  "data/cellStudyBasicDesigns.js": "b002e3217b92db6a4b8b573d2d5fcbbcbe1d7aa1",
  "data/cellStudyIntermediateDesigns.js": "83451d3f2846e7323d68da19151dbd4bf2790bad",
  "data/cellStudyAdvancedDesigns.js": "9a68e08cc837c4eba020ff27acb12ce288f4b063"
};
export const cellExamR3GObservation={
  "authority": "INDIVIDUAL_G_REVIEW_NO_PASS",
  "run": 47163617032,
  "job": 144457558757,
  "checkout": "cad6b7a0c39a96eb8918e817008a9bdd4675ade9",
  "play_checkout": "fdc30ac267e24924de5e67f35840509b388c8ebf",
  "successor_checkout": "a15ed8b84d79424fbae9be9e66ad263245395c81",
  "counts": {
    "study": 150,
    "simulacro": 18,
    "play": 450,
    "repaso": 58,
    "reference_rows": 1420,
    "whole_signal_ids": 0,
    "subdecision_signal_ids": 0
  },
  "records": [
    {
      "id": "adm-simulacro-celula-basico-001",
      "visible_hash": "9d5c3a40f237229e5b21d02f1af5f62ffaaf7c849824b4b9bf5f753a6ebd5c7f",
      "decision": "SUFFICIENT",
      "reason": "El reactivo elige una unidad celular completa entre molécula, organelo y tejido; Estudio frontera-celular nombra una categoría observada. La selección inversa de cuatro escalas es distinta."
    },
    {
      "id": "adm-simulacro-celula-basico-002",
      "visible_hash": "90e8a4303660428f7f8c33e71e6d7f1a9d78302ef5e2c5789af16ab9ac805d37",
      "decision": "HOLD",
      "reason": "CE-A1 y frontera-celular evalúan la misma ausencia de organización celular y dependencia de hospedero; contraste con bacteria no basta para diferenciar materialmente."
    },
    {
      "id": "adm-simulacro-celula-basico-003",
      "visible_hash": "c5df30efad0da4352c3b90aff4287857b5dfff4e1ae088fdd5dced9002319015",
      "decision": "HOLD",
      "reason": "CE-02 descubrimiento R3 y evidencia-nuclear/rasgo-diagnostico identifican la misma envoltura nuclear; preguntar qué falta en bacteria reproduce la decisión."
    },
    {
      "id": "adm-simulacro-celula-basico-004",
      "visible_hash": "0f7e61b87774e64168a76a8e68fbf4ecb21de3a513a0b785e403f5c7def8c6fc",
      "decision": "HOLD",
      "reason": "El ejemplo resuelto CE-03 R3 muestra exactamente la secuencia de cuatro etapas que se pide reproducir."
    },
    {
      "id": "adm-simulacro-celula-basico-005",
      "visible_hash": "f419f32952d3dfb188df7fd882c634f5b5142442e7f3c608e4b1172b9e5b6b0a",
      "decision": "SUFFICIENT",
      "reason": "Asignar simultáneamente X/Y a soporte e intercambio contrasta con Estudio limites-soporte, que identifica estructuras individuales, y CE-04 R3 que trata turgencia."
    },
    {
      "id": "adm-simulacro-celula-basico-006",
      "visible_hash": "ada420c91c15cfdb546e58982be19ceef47bed0f367d498f30b56b2c8d077ef3",
      "decision": "SUFFICIENT",
      "reason": "Elegir un par compartido por hoja y epitelio con distractores de rasgos vegetales difiere de identificar un solo componente en comparacion-modelos o un rasgo distintivo en CE-A4."
    },
    {
      "id": "adm-simulacro-celula-intermedio-001",
      "visible_hash": "03f550946b430892e89cc8b0a3fda2ff39a25d18523799eb4f578b43cdf372ad",
      "decision": "HOLD",
      "reason": "CE-T1 y evaluar-postulado infieren procedencia de células a partir de división observada; añadir colores conserva la decisión y observación determinante."
    },
    {
      "id": "adm-simulacro-celula-intermedio-002",
      "visible_hash": "09e1d0721d55a4362256933cfd3b2d4db2f4c1f834dcccd2245ecf486a2fcd6c",
      "decision": "SUFFICIENT",
      "reason": "Clasificar tres registros M/N/P incluyendo dos procariotas y un eucariota bajo tamaños discordantes exige agrupación adicional respecto a los dos modelos CE-A2 y comparar-evidencias."
    },
    {
      "id": "adm-simulacro-celula-intermedio-003",
      "visible_hash": "e19cc01af8e7f1e4488c9daa4c902df4f9f5d5297e84695da25bf93ce1a35b76",
      "decision": "SUFFICIENT",
      "reason": "Elegir dos mediciones para discriminar ausencia de síntesis frente a retención Golgi, no localizar una etapa a partir de un resultado ya dado (secuencia-secretora, CE-R2-APP-4)."
    },
    {
      "id": "adm-simulacro-celula-intermedio-004",
      "visible_hash": "84da0303f6207f473b38c024b45cf37d5465c594bda3227c0c398231b0d41bff",
      "decision": "SUFFICIENT",
      "reason": "Seleccionar un plan de dos mediciones ante hipótesis de pared o membrana, distinto de identificar una función alterada ya observada en frontera-agua."
    },
    {
      "id": "adm-simulacro-celula-intermedio-005",
      "visible_hash": "7bf6cfa4f7e370ca9dc7bfec30d2307bb8f6cffdf2840f1e9a07e65831a171e9",
      "decision": "HOLD",
      "reason": "CE-T4 y modelo-vegetal/excepciones-modelo usan tejido de raíz con celulosa y ausencia de cloroplastos. El mismo caso diagnóstico se mantiene."
    },
    {
      "id": "adm-simulacro-celula-intermedio-006",
      "visible_hash": "1dca46a1fe9778a2d91086288ff6c529e5cbf5b50657e4443b9009b836e1c97b",
      "decision": "SUFFICIENT",
      "reason": "Tres fichas de museo, comparación de raíz y músculo restringida a dos entradas y dos rasgos: no es la interpretación de una raíz aislada de CE-T4."
    },
    {
      "id": "adm-simulacro-celula-avanzado-001",
      "visible_hash": "77b863117925c75b9fdd50d8cc0c7c7cf6a166ecf63c51639b0ccc3054fcb95a",
      "decision": "SUFFICIENT",
      "reason": "Seleccionar control de viabilidad antes y durante medición posterior, frente a integridad inicial o destrucción observada de control-virus; nueva decisión experimental sobre confusor."
    },
    {
      "id": "adm-simulacro-celula-avanzado-002",
      "visible_hash": "ec486af2855c5b6abed83c97e891fe9c4fe57f5d781f373c96895a53d644c541",
      "decision": "SUFFICIENT",
      "reason": "Control eucariota positivo y muestra negativa con localización desconocida; diagnostico-por-restricciones aborda control fallido o membranas rotas. Aquí seleccionar prueba posterior con control válido."
    },
    {
      "id": "adm-simulacro-celula-avanzado-003",
      "visible_hash": "610d3be76569a49de361937a2fe5d5868c884e796969aee5160630b48f1d33e9",
      "decision": "HOLD",
      "reason": "localizar-fallo-secrecion caso 4 presenta la misma carga sintetizada y clasificada que se acumula en vesículas sin llegar a superficie. Cambiar a predicción conserva un estímulo materialmente coincidente."
    },
    {
      "id": "adm-simulacro-celula-avanzado-004",
      "visible_hash": "e125a65bfc6fe47aaaea32fd342d59be0ad0ce3dc4ae8ef9f0234bd9c57902ce",
      "decision": "SUFFICIENT",
      "reason": "Balance cuantitativo 60+20 frente a 25+20, fijación conservada y caída de 35 unidades; exige cálculo no presente en disociar-energia ni Repaso."
    },
    {
      "id": "adm-simulacro-celula-avanzado-005",
      "visible_hash": "dcf345640da3ff4e912aeb837c868ee100519baac10b0440d7bb8da139682b1f",
      "decision": "SUFFICIENT",
      "reason": "Dos células con pared intacta y dos intervenciones restauradoras específicas requieren predicción conjunta, no identificar una única función ya alterada como separar-funciones-limite."
    },
    {
      "id": "adm-simulacro-celula-avanzado-006",
      "visible_hash": "64ec959ee4d45ee6d7eec66334c1952a81620ed001fe12b020e87bd8723fba6e",
      "decision": "SUFFICIENT",
      "reason": "Predecir efecto de retirar luz en dos tejidos con consumo de oxígeno y fijación diferencial, no interpretar observaciones ya dadas en disociar-energia o inferencia-modelos."
    }
  ]
};
export function reviewCellExamR3G(bank,reader=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 for(const [p,pin] of Object.entries(pins))assert.equal(blob(reader(p)),pin,'stale G review '+p);
 const byId=new Map(cellExamR3GObservation.records.map(x=>[x.id,x]));
 assert.equal(bank.length,18);assert.equal(new Set(bank.map(q=>q.id)).size,18);
 return bank.map(q=>{
  const row=byId.get(q.id);assert.ok(row&&row.visible_hash===sha(JSON.stringify(q)),'stale visible G identity '+q.id);
  const sufficient=row.decision==='SUFFICIENT',content_hash=digest(q);
  return {...row,content_hash,criterion:{status:sufficient?'ASSESSED_SUFFICIENT':'PARTIAL',score:sufficient?3:null,reason:row.reason,evidence:[{source_ref:'qa/certification/cell-exam-r3-g-review.mjs',run:cellExamR3GObservation.run,job:cellExamR3GObservation.job,play_checkout:cellExamR3GObservation.play_checkout,successor_checkout:cellExamR3GObservation.successor_checkout,visible_hash:row.visible_hash,content_hash}]},semantic_status:'REVIEW',new_pass:0};
 });
}
