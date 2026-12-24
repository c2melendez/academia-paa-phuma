# STEM-06 — Continuidad y recuperación (ADM · Academia PAA-PHUMA)

**Estado: IMPLEMENTADO—VIGENTE**

**Decisión vigente:** la matriz nativa `qa/certification/stem-adm-matrix-2026-12-16.json`, registro `stem_revalidation_20261223`, clasifica STEM-06 como `IMPLEMENTADO—VIGENTE`. La decisión corresponde al mecanismo de continuidad; no concede PASS académico, aceptación de banco ni cierre unilateral de ADM.

## Contrato verificado

- `qa/certification/continuity-cas.mjs` lee el intento compartido, aplica CAS sobre la punta exacta de la rama y expone la reclamación explícita `claimCurrentBatch`.
- `qa/certification/production-batches.mjs` conserva la identidad del intento, los momentos M1/M2 y la exclusividad del escritor por alcance, IDs y archivos.
- `qa/certification/current-continuity-cursor.mjs` deriva el cursor de la primera ola nativa, valida inventario/identidad y separa recuperación de aceptación. El límite 80 es el tamaño inicial de ola, **no** un límite de detención.
- `scripts/phuma-pair-baseline.mjs` recupera el intento previo, registra la observación del checkout actual sin reiniciar la identidad, valida la instantánea de continuidad y produce `reports/phuma-certification-continuity.json`.
- `claimCurrentBatch` enlaza el recibo con el intento compartido, el hash del plan, el checkout declarado, el cursor vigente y un único lote. Rechaza checkout ajeno, IDs fuera del cursor, selección entre lotes, deriva del cursor y una segunda reclamación incompatible.
- `assertContinuitySnapshot` contrasta checkout, dependencias y ledger antes de aceptar la instantánea.

## Evidencia E1 — ejecución real

- **PAA:** [CI run 51478720288, intento 1](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51478720288), job [validate 159085734975](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51478720288/job/159085734975), resultado SUCCESS. Suite: **522 pruebas, 517 aprobadas, 0 fallidas, 5 omitidas**. Artefacto [m0-verification 17724515941](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51478720288/artifacts/17724515941), SHA-256 `1950acc1a8b81da4aae9dc3a85bb60a8af5f9075a3a5df619de3f3c1455075ef`. Checkout: `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`.
- **Play, verificación bilateral:** [CI run 51478703304, intento 1](https://github.com/c2melendez/desafio-gramatical/actions/runs/51478703304), job [verify 159085897850](https://github.com/c2melendez/desafio-gramatical/actions/runs/51478703304/job/159085897850), resultado SUCCESS. Suite: **172 pruebas, 172 aprobadas, 0 fallidas, 0 omitidas**. Artefacto [phuma-pair-operations-index 17725040947](https://github.com/c2melendez/desafio-gramatical/actions/runs/51478703304/artifacts/17725040947), SHA-256 `72bfbff8a3d682b6007dff54a5456fd32664ebff04aa64fc0ee9e345d582d09b`. Checkout: `1a6416b63b77b7d98051a39a529c6f2fa296784d`.

La suite PAA verifica la continuidad del intento y los momentos M1/M2, el rechazo de reclamaciones concurrentes, CAS entre procesos independientes y la unión del informe nativo a un solo lote y una sola punta de rama. Las pruebas de cursor comprueban checkout ajeno, IDs fuera del cursor, cruces de lote, deriva del cursor y conflicto de escritor.

## Huellas E2 — fuentes y dependencias

| Fuente | Blob SHA |
|---|---|
| `qa/certification/continuity-cas.mjs` | `dc2368b9702d9e386dd4bb5dd3d8875d76990644` |
| `qa/certification/current-continuity-cursor.mjs` | `c9f4cb22e3e090450765f3dbbd3be7a833e882f2` |
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `scripts/phuma-pair-baseline.mjs` | `e84dd5e099dc062bb92fce6be19e1b260686e682` |
| `tests/adm-current-continuity-cursor.test.js` | `bd1b5204a79ba9eb86577c3ccbfdec6fdfda6cf4` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |
| `qa/certification/stem-adm-matrix-2026-12-16.json` | `a7e99255ddb3ef838b5c525e92985c7e439ff399` |
| `PROMPT_EJECUTOR_REPOSITORIO.md` | `08d586dc2e4b5a7fb3d708a03ed5c5377db07151` |

## Estado compartido y límites

El registro compartido conserva el mismo intento (`attempt=1`, rama `main`) y dos observaciones de historial; no registra momentos M1/M2 ni escritores activos. La matriz establece que no se solicitó un lease de producto. Las pruebas de concurrencia usan repositorios remotos aislados: **no se ha reclamado ni abierto un escritor en el remoto de producción**.

La evidencia acredita continuidad, recuperación y CAS del mecanismo. No acredita adjudicación académica, equivalencia de bancos, publicación ni PASS del producto.

**Siguiente acción:** mantener la reclamación explícita ligada al intento persistente, un lote congelado, el checkout declarado y la punta esperada; no crear un intento nuevo por espera o reintento.


## Recibo de auditoría automatizada de huellas E2 — 24 de diciembre de 2026

Este recibo acredita la ejecución del **instrumento de auditoría**, no una nueva ejecución del mecanismo de continuidad ni una adjudicación académica.

- Auditor actualizado: [`.github/scripts/stem_audit.py`](https://github.com/c2melendez/academia-paa-phuma/blob/d91a7aeca7865605b24ee4fc2a364fbc33854f80/.github/scripts/stem_audit.py), commit `d91a7aeca7865605b24ee4fc2a364fbc33854f80`, blob `08ff10facf81162d0c3706a72b6361ff12417bb9`.
- Suite ampliada: [`.github/scripts/test_stem_audit.py`](https://github.com/c2melendez/academia-paa-phuma/blob/1e4873dc6489799b5fa507a6df732da8c08cbf88/.github/scripts/test_stem_audit.py), commit `1e4873dc6489799b5fa507a6df732da8c08cbf88`, blob `1b71bd19a9e1e5e9e46f9449950180d9c3e459e3`.
- Workflow: [`.github/workflows/stem-audit.yml`](https://github.com/c2melendez/academia-paa-phuma/blob/f62c62337251944ec952379bc420358544e8c0ea/.github/workflows/stem-audit.yml), commit `f62c62337251944ec952379bc420358544e8c0ea`, blob `cc8f7e989ef5f590f0a072c31866998637be43dd`.
- Ejecución de auditoría: [run 51508001505](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51508001505), intento 1, checkout `f62c62337251944ec952379bc420358544e8c0ea`; job [audit 159182652075](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51508001505/job/159182652075), SUCCESS.
- Validación de instrumento: job [test 159182561809](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51508001505/job/159182561809), SUCCESS; incluye `py_compile` y la suite `test_stem_audit.py`.
- Resultado registrado por el auditor: **8/8 recibos E1 con metadatos verificados y 9/9 huellas E2 coincidentes** con los blobs del checkout E1 de STEM-06 (`61dd71f61a8fa4d7edc7fa9d491531bbac35c604`).

La verificación confirma integridad de las fuentes declaradas respecto del checkout histórico; no concede PASS, REUSE, aceptación académica, lease de escritor en producción ni cierre bilateral.
