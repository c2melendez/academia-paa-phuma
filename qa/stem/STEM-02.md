# STEM-02 · Oráculos independientes · ADM PAA-PHUMA

**Estado de esta auditoría:** diagnóstico de trazabilidad, no cierre.  
**Implementación observada:** sí, en porcentajes R207, fracciones R208, operaciones de simulacro, genética de estudio y en la referencia independiente de los ocho modelos de puntuación.  
**Vigencia de evidencia:** REVALIDACIÓN PENDIENTE para promover o reutilizar el alcance en el HEAD actual.  
**Aceptación de producto:** NO CONCEDIDA. No hay PASS nuevo, REUSE, C09 ni publicación.

**Corte:** `main` `4f7266b552b48189f7615c49865bad64d182c395` (2026-12-24). CI de la punta empujada en éxito: `Auditoría STEM horaria` run `51646946206` (test job `159643129697`, stem05 job `159643129249`, audit job `159643228277`, 45/45 pruebas), `Validate and build Academia PAA PHUMA` run `51646946211`, `R54 bilateral visible screen` run `51646946199` y `Revisión docente - GitHub Pages` run `51648953389`.  
**Índice nativo:** `qa/certification/incremental-index.mjs` (blob git `0b6d06c15cc2df1c020044acb96ade23e994782f`).  
**Planificador:** `qa/certification/criterion-impact.mjs` y `qa/certification/production-batches.mjs`. El cursor `qa/certification/current-continuity-cursor.mjs` exige autoridad `WORK_BATCHES_ONLY_NO_PASS_NO_REUSE`, `new_pass=0` y `batch_limit` ≤ 450. No se creó otro índice ni otro planificador.

## Tres dimensiones

| Dimensión | Resultado en este corte | Qué no demuestra |
|---|---|---|
| Implementación real | Los oráculos numéricos citados reconstruyen desde el texto visible y no importan el generador. `tests/stem-scoring-oracle.test.js` define `reference()` y `posteriorScore()` y solo después compara con `evaluarAprobacion`. No es un autooráculo. | No se reejecutó la suite en este HEAD. No cubre todas las familias no numéricas. |
| Trazabilidad | Los ocho blobs citados en la ficha anterior coinciden con este HEAD. `criterionDependencySnapshot()` sigue en `graph_complete: false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`. | El grafo no está partido por criterio. El recibo histórico no es vigencia de este checkout. |
| Conformidad operativa | STEM-02 exige referencia independiente, dominio, negativos y consumidor real por ID. La referencia de puntuación está separada del motor y marcada `certification_transfer: false`. El planificador impide REUSE selectivo. | Metadatos `VERIFIED_*` del auditor anterior no detectaban `graph_complete=false` ni un autooráculo. |

## Huellas contrastadas en este HEAD

| Instrumento | Ruta | Blob git |
|---|---|---|
| Porcentajes R207 | `qa/certification/percentages-r207-oracle.mjs` | `6343a45d0e98dcf14d1693885d8d611d6f0c32f0` |
| Fracciones R208 | `qa/certification/fractions-r208-oracle.mjs` | `b5a8f65c4e3ebaa705534ca0b629beaaee411918` |
| Operaciones de simulacro | `qa/certification/operations-exam-oracle.mjs` | `30ed5930d39164fadfa670fdeab724139f875b44` |
| Genética de estudio | `qa/certification/genetics-study-oracle.mjs` | `686b07db51134e3dfd481bcfd539760fa48a0cc0` |
| Referencia de puntuación | `tests/stem-scoring-oracle.test.js` | `05da7df8706216f6aa591f706dc8e75b2bffda8b` |
| Motor consumidor | `src/scoring/models.js` | `9811f140ffb12217aa187d461b75f8118e412409` |
| Planificador / huella de dependencias | `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| Lotes | `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |

Oráculos presentes y no cubiertos por el recibo E1 histórico: `genetics-study-concept-oracle.mjs` `8fb20e07349de5fddc536e7db998323ec36de175`, `cell-v111-distractor-oracle.mjs` `a8a653962014e5e218468d01fc237fd342ac6852`, `operations-study-coverage-oracle.mjs` `f712f90925aff7de19a91c70b49113f44c13e531`. Sus comentarios dicen que no importan el generador. Esta ventana no los ejecutó. Quedan fuera de la vigencia.

## Recibo E1 histórico (no es este HEAD)

- [CI validate · run 49806947168 · job 153453455435](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/job/153453455435)
- [Artefacto m0-verification · 17004943496](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/artifacts/17004943496) · SHA-256 `2928315f5bd020797aa7dca94ddad96c7931c52744fe29f84754c0e4925c75d1`
- Checkout de aquella observación: `bb93c6ded0fbe7957c17c06cdd309f1bd10dd4e1`. Suite focalizada histórica `25/25`; 14 escenarios y 112 comprobaciones de los ocho modelos. No se repitió aquí.

## Qué hacía el auditor

`stem_audit.py` comprobaba run/job/artefacto y el blob git contra el checkout de ese run. No tenía nota STEM-02. No leía `graph_complete` ni distinguía una referencia independiente de un autooráculo. La misma ceguera estaba en `implementation_audit.py` de Play. Esta ventana añade la observación local, con prueba positiva y negativa, sin ledger paralelo.

## Hallazgos

- **H-01 · DEPENDENCY_GRAPH_INCOMPLETE.** `criterionDependencySnapshot()` declara `graph_complete: false`. Estado: **ABIERTA** como salvaguarda. No autoriza REUSE selectivo. No es un defecto a sortear.
- **H-02 · E1 histórico distinto del HEAD.** Los bytes citados coinciden, la suite no se reejecutó. Estado: **REVALIDACIÓN PENDIENTE**, no regresión demostrada.
- **H-03 · Oráculos adicionales sin E1 en esta ficha.** Concepto de genética, distractores de célula y cobertura de estudio. Estado: **NO_VERIFICADO** en ejecución. No se niega su independencia por el comentario; tampoco se acredita.
- **H-04 · El auditor no veía H-01 ni un autooráculo.** Estado: **CORREGIDA_CANDIDATA** en `.github/scripts/stem_audit.py`. Pruebas locales `45/45` OK. Positivo: grafo incompleto y motor usado como propia referencia. Negativo: `reference()` + `posteriorScore()` comparados con `evaluarAprobacion` no se marcan como autooráculo; un comentario que nombra al generador no cuenta como importación. E1 de CI en la punta `4f7266b`: run `51646946206`, job `audit` `159643228277` en éxito; el log emite la Observación local STEM-02 con `DEPENDENCY_GRAPH_INCOMPLETE`. No concede PASS.
- **H-05 · La puntuación didáctica no es calibración UNAH.** El propio test lo dice (`QA_ONLY_DIDACTIC_EAP`, `certification_transfer: false`). Estado: **VIGENTE como límite**.

## Recomendaciones

| ID | Acción | Estado |
|---|---|---|
| R-01 | No habilitar REUSE selectivo mientras `graph_complete` sea false. | VIGENTE como límite |
| R-02 | Reejecutar la suite focalizada y el planificador en el checkout que se quiera promover, y enlazar el artefacto. | PENDIENTE |
| R-03 | No extender la vigencia histórica a los tres oráculos sin recibo E1. | PENDIENTE |
| R-04 | Conservar la detección en `stem_audit.py` y no tratar su salida como aceptación. | CORREGIDA_CANDIDATA; E1 de CI en la punta `4f7266b` (run `51646946206`) |
| R-05 | No conceder PASS, REUSE ni publicación por esta ficha. | VIGENTE como límite |

## Filas legibles por el auditor de recibos

El lector existente solo une run y artefacto en la misma línea, y solo lee la huella E2 si la ruta está en la primera celda. Sin ese formato, STEM-02 podía quedar fuera de la tabla aunque el job terminara en éxito.

- [validate 153453455435](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/job/153453455435) · [artifact 17004943496](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/artifacts/17004943496) · SHA-256 `2928315f5bd020797aa7dca94ddad96c7931c52744fe29f84754c0e4925c75d1`

| `qa/certification/percentages-r207-oracle.mjs` | `6343a45d0e98dcf14d1693885d8d611d6f0c32f0` |
| `qa/certification/fractions-r208-oracle.mjs` | `b5a8f65c4e3ebaa705534ca0b629beaaee411918` |
| `qa/certification/operations-exam-oracle.mjs` | `30ed5930d39164fadfa670fdeab724139f875b44` |
| `qa/certification/genetics-study-oracle.mjs` | `686b07db51134e3dfd481bcfd539760fa48a0cc0` |
| `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| `tests/stem-scoring-oracle.test.js` | `05da7df8706216f6aa591f706dc8e75b2bffda8b` |

## Próxima acción

No producir reactivos ni completar el grafo por atajo. Si hace falta REUSE selectivo, partir las dependencias en el planificador existente y demostrarlo. Mientras tanto, recuperar la suite histórica solo como evidencia del checkout en que corrió.

<!-- stem-sync:v1 -->
## Sincronización documental · AA-02

- [Informe transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) · 2026-12-24T01:10:18.672433+00:00 · artefacto 17724688023
- Implementación en ese corte · PARCIAL · vigencia · PARCIAL
- SHA observado · `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`
- [Fuente nativa](https://github.com/c2melendez/academia-paa-phuma/blob/main/qa/certification/stem-adm-matrix-2026-12-16.json) · Índice ADM · IMPLEMENTADO / VIGENTE · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.
- Huella de la entrada local · `b75df67ad08a58d51e2307ee9874766be5db830affd628f2363037d5b76a3d3a`
- Acción del informe · Verificar recibos por ID, negativos y puntuación separada; comprobar publicación vigente de GitHub Pages y autoridad local; conservar Render solo como evidencia histórica

Lectura documental. Contrastar con la revisión actual. No otorga aceptación, PASS ni REUSE. Registrar los hallazgos fuera de este bloque.
<!-- /stem-sync:v1 -->

### Continuidad ADM · AA-02 · 26-dic-2026 · 6f25dca3

[Índice y checkpoint](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_6f25dca3 · STEM y ADM v2.2. [Corte transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) anterior al consumidor. Se conserva el dictamen histórico y cada pendiente. Sin nueva aceptación ni reutilización.

**Próxima acción** 26-dic-2026 · AA-02 · main 6f25dca3 · REVIEW. Δ 0. Keep per-family key-free oracles; extend only when a new family is added.


### ADM · AA-02 · 26-dic-2026 · e437e25d

[Auditor de entrada](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909184667) · 1 metadatos verificados, 3 huellas verificadas y 3 filas REVIEW. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_e437e25d. STEM/ADM v2.2. 7.11 conservador. Coordinador PARCIAL, vigencia PARCIAL en 61dd71f6. Se conserva el historial local. Sin nueva aceptación.

**Próxima acción** 26-dic-2026 · AA-02 · main e437e25d · REVIEW. Δ 0 cierres. Keep per-family key-free oracles; extend only when a new family is added.

### AA-02 · 26-dic-2026 · cd28e98e

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52047014248/job/160928975805) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_cd28e98e. Tras #397, 1 metadatos y 3 huellas verificadas, 3 filas REVIEW. Sin cambio de implementación. Conservar pendiente y acción del corte anterior. Δ 0 cierres. Sin PASS ni REUSE.

### AA-02 · verificación tras integración · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933567460) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_38b12cdc · 1 metadatos y 3 huellas verificadas, 3 filas REVIEW. Sin nuevos cierres, PASS ni REUSE.

**Próxima acción** AA-02 · 38b12cdc · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.
