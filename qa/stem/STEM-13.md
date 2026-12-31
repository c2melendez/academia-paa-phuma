# STEM-13 — Activación de controles por obligación y linaje · ADM PAA-PHUMA

**Corte de auditoría:** 2026-12-26 · **Rama observada:** `main` · **HEAD con observación y recibos E1:** `c33c9a18963f8d52e8894dd0f2a869626811d35b` (observación previa `31681e493f04d7435b421fe45c10cd9cb756d4c0`; anotación previa `4e50f6be8f3365978d2f63f98efdeaa22391512c`)  
**Estado histórico del índice 2026-12-16:** `IMPLEMENTADO` / `VIGENTE` para el alcance registrado. **Resultado actual:** implementación estructural observada con `BRANCH_NAME_GATE` residual; vigencia **REVALIDACIÓN PENDIENTE** por drift de E1 histórico frente a main, por `BRANCH_NAME_GATE` y por `DEPENDENCY_GRAPH_INCOMPLETE`.  
**Aceptación del producto:** NO CONCEDIDA. Esta ficha no concede PASS, C09, adjudicación semántica, publicación ni autorización de REUSE selectivo.

## 1. Alcance real e instrumentos nativos

- Obligación histórica localizada: la condición `github.head_ref == 'adm/celula-m2-witness-visible-binding'` gobernaba en `.github/workflows/r54-bilateral.yml` (cuatro pasos y dos cargas de artefacto de reconciliación R3 de Célula) y la activación de pruebas de controlador exclusivo y Estudio. En `deploy.yml` esa condición se sustituyó por el selector operativo `cell_scope`.
- `.github/workflows/deploy.yml`, job `browser-adm`: el paso `Resolve Cell candidate controls on the tested PR tree` (`id: cell_scope`, solo en `pull_request`) invoca `node scripts/qa-module.mjs --cell-scope` con `BASE_SHA` y escribe `required=<true|false>`. La misma expresión `github.event_name == 'pull_request' && steps.cell_scope.outputs.required == 'true'` activa las pruebas `audit-cell-repaired-exclusive-browser.mjs` y `audit-cell-study-repaired-browser.mjs` y las cargas de los artefactos `adm-cell-repaired-exclusive-browser-h` y `adm-cell-repaired-study-browser-h`: la misma decisión cubre prueba, recibo y recuperación.
- `scripts/qa-module.mjs`: `cellCandidateScope()` devuelve `required: true` salvo PR con identidades SHA-40 válidas, `headSha === githubSha`, `firstParentSha === baseSha`, diff completo y cambio exactamente editorial en `README.md` (solo espacios al final de línea). Cualquier otro caso —evento `push`, identidad desconocida (`IDENTITY_UNKNOWN`), linaje incorrecto (`LINEAGE_MISMATCH`), diff incompleto (`DIFF_INCOMPLETE`), cambio sustantivo o mixto (`SUBSTANTIVE_OR_MIXED_CHANGE`)— exige los controles. `resolveCellCandidateScope()` deriva la decisión del diff Git real con `--no-renames`.
- `tests/stem-10-cell-scope.test.js`: prueba nativa del selector para README editorial, README sustantivo, cambio funcional, cambio mixto con contrato, base ausente, linaje incorrecto, diff incompleto, evento `push` y resolución Git simulada. `tests/stem-adm-mechanisms.test.js` cubre espera por branch/SHA conservando intento y M1/M2, y rechazo de escritor o scope ajeno.
- `.github/workflows/pages-docente.yml` y `scripts/wait-exact-ci.mjs`: la publicación exige `workflow_run` exitoso, evento `push`, `head_branch == 'main'` y `head_repository.full_name == github.repository`; `wait-exact-ci.mjs` exige checkout, intento y trabajos exactos de CI y falla cerrado ante productor inesperado. Se conservan las restricciones de confianza, evento, rama protegida y publicación.
- Consumidor de artefactos y recibos: `scripts/publish-cell-exclusive-pending.mjs` (`prepareCellPublication()`) ata `qa/certification/evidence/ADM-cell-current-pair-equivalence.json` a `authority: EXECUTED_CURRENT_PAIR_EQUIVALENCE_NO_PASS`, `new_pass: 0`, `artifact_digest`, `review_head`, run/job/artifact y huellas de dependencias (`stale pair dependency`); no habilita el examen completo (`full_exam_enabled:false`) ni concede PASS.
- Hallazgo residual `BRANCH_NAME_GATE`: subsisten 13 condiciones `github.head_ref == '<rama>'` en nueve workflows: `r54-bilateral.yml` (4 pasos con `adm/celula-m2-witness-visible-binding`), `adm-r238-cell-local-witness.yml`, `adm-r239-cell-pair-witness.yml`, `adm-r240-cell-level-witness.yml`, `adm-r241-cell-remaining-witness.yml`, `adm-r242-cell-reserved-witness.yml`, `adm-r246-cell-bilateral.yml`, `adm-r247-cell-coverage.yml` y `adm-r249-cell-composition.yml` (dos jobs, uno con `adm/celula-c09-ce03-20261212`). Esos controles usan SHAs fijos de Play, no publican ni conceden PASS, pero una rama sucesora con otro nombre los pierde y el nombre histórico por sí solo los activa.

## 2. Índice, planificador 7.11 y huellas

El índice consultado es `qa/certification/stem-adm-matrix-2026-12-16.json` (blob `a7e99255ddb3ef838b5c525e92985c7e439ff399`). La celda STEM-13 conserva la adjudicación histórica (`IMPLEMENTADO`/`VIGENTE`, PR 322 validate run 50201022808, validate job 154822096877) y el bloque `stem_09_15_observations_20261217` registra la causa histórica y la intervención de PR #308 (`053f34b` activa controles por alcance y linaje en PR).

- `qa/certification/criterion-impact.mjs` (blob `136a6e394d54e823b77f105b762facf0354305ad`) es el planificador 7.11; `criterionDependencySnapshot()` fija 29 rutas locales con `graph_complete: false`: persiste `DEPENDENCY_GRAPH_INCOMPLETE` y el REUSE selectivo sigue bloqueado.
- `qa/certification/production-batches.mjs` (blob `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549`) y el cursor de continuidad se contrastan como dependencias de trazabilidad del linaje.
- El observador STEM-13 usa el selector nativo, el workflow, las pruebas y el consumidor de recibos; no crea ledger, gate ni cron paralelo.

### Huellas E2 de main (Git blob SHA)

| Archivo | Blob SHA |
|---|---|
| `.github/workflows/deploy.yml` | `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79` |
| `.github/workflows/r54-bilateral.yml` | `c48697f8c59b10a0119cf10483f28a31d103e3f0` |
| `.github/workflows/pages-docente.yml` | `dd758c2c3c0537623cacdfb35301ea584dfe1704` |
| `.github/workflows/adm-r238-cell-local-witness.yml` | `ee819606f4806e4e5dba6fdeedb6a5fb5aa85993` |
| `.github/workflows/adm-r239-cell-pair-witness.yml` | `f4a3f9976590a5476194a659c383de45f10d793e` |
| `.github/workflows/adm-r240-cell-level-witness.yml` | `f7f85fc370cc00e5cedd75ab4410117d42c6e7f6` |
| `.github/workflows/adm-r241-cell-remaining-witness.yml` | `d76d32d7a1f85d753ead591f6890fb56589bbabc` |
| `.github/workflows/adm-r242-cell-reserved-witness.yml` | `84a8db23c7dc44cd86ab6c754d44ff03b922850e` |
| `.github/workflows/adm-r246-cell-bilateral.yml` | `1cbc77bc7f0335ad313b89c453e231243d927968` |
| `.github/workflows/adm-r247-cell-coverage.yml` | `ce73ab697ef0063bd130e9a4a00beb7ece504c30` |
| `.github/workflows/adm-r249-cell-composition.yml` | `6f9f13621aca778f65cb2d4f3544c64870d2c5ff` |
| `.github/workflows/adm-cell-ce03-study-g.yml` | `2486a40f061442c8d08bf36fa965bee63baf3bd2` |
| `scripts/qa-module.mjs` | `e2a2fc4e0274c7c4f8e40a37516f67e9deee1563` |
| `scripts/publish-cell-exclusive-pending.mjs` | `3c0bf0d81a576b29a9c0b0cdaeb81433a334ebfe` |
| `tests/stem-10-cell-scope.test.js` | `3e43763b9796ce6d6a49ce1693036b92e8e1a5cf` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |
| `package.json` | `63f5bb3d8791a3095baea212f66e2f25afb67018` |
| `qa/certification/criterion-impact.mjs` | `136a6e394d54e823b77f105b762facf0354305ad` |
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |

## 3. Recibos E1 contrastados

- Recibo histórico: [Run 50201022808 / job validate 154822096877](https://github.com/c2melendez/academia-paa-phuma/actions/runs/50201022808/job/154822096877) · PR 322 · checkout `5b6b2578bf5d28e0d926ca4b38bec1769265da45` · SUCCESS; la matriz cita también browser job 154822096503. No verifica los blobs actuales de main.
- Observación local de este corte: implementación observada, vigencia REVALIDACIÓN PENDIENTE, aceptación NOT_GRANTED; hallazgos locales `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE`. La CI del commit que publica el observador se anota en una sección posterior tras verificarla.

## Recibos E1 del commit que publica el observador STEM-13 (2026-12-26)

- Recibo E1: [Run 51975523082 / job browser-adm 160699912776](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082/job/160699912776) / [artefacto adm-r146-published-browser-h 17922568873](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082/artifacts/17922568873) · intento **1** · SUCCESS · rama `main` · checkout `31681e493f04d7435b421fe45c10cd9cb756d4c0` · SHA-256 `efc229a34ed6b187dca3c64f04e0b3bceb91f9760cc36f02cb4a9d60d9a480c8`.
- Run Validate and build Academia PAA PHUMA [51975523082](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082): SUCCESS, intento 1, evento `push`; jobs validate `160699912295` y browser-adm `160699912776`, en éxito. [Artefacto m0-verification 17922807720](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082/artifacts/17922807720) · SHA-256 `79a3e0ec7466cb3c008555f539d25b9dc3ab73e6d380aa048a31c65f7a8bedf9`. [Artefacto adm-r184-proportions-published-browser-h 17923770133](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082/artifacts/17923770133) · SHA-256 `07cc15821b8460834fa170d3b6208bae40bbba527ed713a547b969cd8bfbec54`. [Artefacto adm-cell-partial-publication 17923561102](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523082/artifacts/17923561102) · SHA-256 `d8fd69b07187ab1db62e61c92ae9bfbd2f36638c494a3f8ae57de78312722d75`.
- [Run Auditoría STEM horaria 51975523057 / job test 160699913041](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523057/job/160699913041) · intento 1 · SUCCESS · evento `push` · jobs stem05 `160699912678` y audit `160699994013`; ejecuta 65 pruebas, publica la observación local STEM-13 (`BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE`) y adjunta [artefacto stem05-criterion-impact 17923085282](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523057/artifacts/17923085282) · SHA-256 `2241fef35e82c7be94616aceeb95e29ae26bf89c385d1bb0ec61b7bad842e9cd`.
- [Run R54 bilateral visible screen 51975523071](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523071) · SUCCESS · intento 1 · evento `push`; [artefacto r54-bilateral-screen 17923110949](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51975523071/artifacts/17923110949) · SHA-256 `54567fd2c37ef1e4e8a7c099b0d2ff4f166b901342447b5229e753942f26c373`.
- [Run Revisión docente - GitHub Pages 51976811708](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51976811708) · SUCCESS · evento `workflow_run` sobre `31681e49`, intento 1; jobs build `160703955428` en éxito y deploy `160704699179` omitido (skipped); sin artefacto `github-pages` adjunto.
- Corrección de traza: el primer commit de publicación `db6e0ae4` mostró en CI `CHECKOUT_INCOMPLETE` para STEM-13 porque el `sparse-checkout` de `stem-audit.yml` no incluía los instrumentos nuevos; se corrigió en `31681e49` añadiendo los archivos y `.github/workflows`, y el run 51975523057 confirma `Implementación observada: True` con 65 pruebas y los hallazgos `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE`. Su Validate 51973979028 y su Auditoría 51973979051 se citan solo como antecedente de la corrección.
- Estos recibos documentan CI sobre el commit que publica el observador STEM-13; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE; `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE` continúan.

## Recibos E1 del commit de anotación (2026-12-26)

- Recibo E1: [Run 51977527081 / job browser-adm 160706205329](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081/job/160706205329) / [artefacto adm-r146-published-browser-h 17923617592](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081/artifacts/17923617592) · intento **1** · SUCCESS · rama `main` · checkout `b41d4a801fbab7a154867d0840abbc079a0f7acf` · SHA-256 `c6a638051816a8fc2281fafed82275231b1aa63a6e408c9ecda904c1652afcce`.
- Run Validate and build Academia PAA PHUMA [51977527081](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081): SUCCESS, intento 1, evento `push`; jobs validate `160706205453` y browser-adm `160706205329`, en éxito. [Artefacto m0-verification 17923147641](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081/artifacts/17923147641) · SHA-256 `47c54a6611d298485eb6b21ef092db53e6f759516eb359552375209d5a52704c`. [Artefacto adm-r184-proportions-published-browser-h 17923672422](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081/artifacts/17923672422) · SHA-256 `80288ed2796b47de0b3bb129c3a1df9863f783288563cfde12a981c32c1d5eaf`. [Artefacto adm-cell-partial-publication 17923434579](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527081/artifacts/17923434579) · SHA-256 `29218b6a1ad92c618c97b973bd0d02716a9417ff157658bfa078bf20b5b323f7`.
- [Run Auditoría STEM horaria 51977527091 / job test 160706206005](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527091/job/160706206005) · intento 1 · SUCCESS · evento `push` · jobs stem05 `160706205679` y audit `160706291572`; ejecuta 65 pruebas, publica la observación local STEM-13 y adjunta [artefacto stem05-criterion-impact 17923154132](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527091/artifacts/17923154132) · SHA-256 `0046d9e3fa642bbb279333e522445d3785af33981137767c138b09af77508e05`.
- [Run R54 bilateral visible screen 51977527141](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527141) · SUCCESS · intento 1 · evento `push`; [artefacto r54-bilateral-screen 17923626510](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51977527141/artifacts/17923626510) · SHA-256 `79e25595bfb378ed5797851bacba082d31ca356277df5aec21953192c6ca2aef`.
- [Run Revisión docente - GitHub Pages 51978441452](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51978441452) · SUCCESS · evento `workflow_run` sobre `b41d4a80`; jobs build `160709109986` y deploy `160709730096`, en éxito; [artefacto github-pages 17923474777](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51978441452/artifacts/17923474777) · SHA-256 `cf94a54ae97bb4f8ac5370e4b0a48cdd28e2323013fb3d0854f7ac030958153f`.
- Estos recibos documentan CI sobre el commit que anota los recibos en la ficha PAA; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE; `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE` continúan.

## Recibos E1 del commit que anota los recibos de anotación (2026-12-26)

- Recibo E1: [Run 51979151733 / job browser-adm 160711383408](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733/job/160711383408) / [artefacto adm-r146-published-browser-h 17924012859](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733/artifacts/17924012859) · intento **1** · SUCCESS · rama `main` · checkout `4e50f6be8f3365978d2f63f98efdeaa22391512c` · SHA-256 `74deeb46147a17f8ac69da5c304f3f882deee241385339b0faa1336f2ad3d8a4`.
- Run Validate and build Academia PAA PHUMA [51979151733](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733): SUCCESS, intento 1, evento `push`; jobs validate `160711382957` y browser-adm `160711383408`, en éxito. [Artefacto m0-verification 17924516116](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733/artifacts/17924516116) · SHA-256 `29b6b6bce27ea7315328293692aca6d03a6471048c81850f58e6577a5c65678e`. [Artefacto adm-r184-proportions-published-browser-h 17923389538](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733/artifacts/17923389538) · SHA-256 `3165ab81bd3e61a0da0e5a4e26767789b639f9d0ec4a3cd0398dd1e7322cbf31`. [Artefacto adm-cell-partial-publication 17924142528](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151733/artifacts/17924142528) · SHA-256 `c68d6fb2ff840bc9f1a4305df8ac3148476e038200fe5048b8e14306ec71f1c3`.
- [Run Auditoría STEM horaria 51979151721 / job test 160711383673](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151721/job/160711383673) · intento 1 · SUCCESS · evento `push` · jobs stem05 `160711384006` y audit `160711466027`; ejecuta 65 pruebas, publica la observación local STEM-13 y adjunta [artefacto stem05-criterion-impact 17923668445](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151721/artifacts/17923668445) · SHA-256 `49364b1cf82c07c2a4c66a4af5e8702bbebc0aef6c20a40ffbba9c8b153573f9`.
- [Run R54 bilateral visible screen 51979151804](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151804) · SUCCESS · intento 1 · evento `push`; [artefacto r54-bilateral-screen 17923862878](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51979151804/artifacts/17923862878) · SHA-256 `88e1bfc2cea778d4256b80a840bb25bca38dec78846f3491562341879c67f798`.
- [Run Revisión docente - GitHub Pages 51980161911](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51980161911) · SUCCESS · evento `workflow_run` sobre `4e50f6be`, intento 1; jobs build `160714540719` y deploy `160715225053`, en éxito; [artefacto github-pages 17924197584](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51980161911/artifacts/17924197584) · SHA-256 `c3d5e50cb1c8f3d5f9af6c5d7e9e944eb3db4f00497ac236cbd700e71790110d`.
- Estos recibos documentan CI sobre el commit que anota los recibos de anotación en la ficha PAA; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE; `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE` continúan.


## Recibos E1 del commit que anota los recibos de anotación en ficha PAA (2026-12-26)

- Recibo E1: [Run 51981147393 / job browser-adm 160717656568](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393/job/160717656568) / [artefacto adm-r146-published-browser-h 17924967421](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393/artifacts/17924967421) · intento **1** · SUCCESS · rama `main` · checkout `c33c9a18963f8d52e8894dd0f2a869626811d35b` · SHA-256 `fcfed3a9b7808effd4d322666e8deda69bfe8e2d4ce93c50d80c5e7fc6f05875`.
- Run Validate and build Academia PAA PHUMA [51981147393](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393): SUCCESS, intento 1, evento `push`; jobs validate `160717656327` y browser-adm `160717656568`, en éxito. [Artefacto m0-verification 17924907022](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393/artifacts/17924907022) · SHA-256 `b1a3b5eaa660da8cf0b5bf6c954c3918daa83d289cc38f35a3b5a439c963e450`. [Artefacto adm-r184-proportions-published-browser-h 17924738149](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393/artifacts/17924738149) · SHA-256 `070d4b2c4c60ac432b00d02487812fba7f2de2c9cb04418e36d1b7db414dbeb2`. [Artefacto adm-cell-partial-publication 17924638189](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147393/artifacts/17924638189) · SHA-256 `c8de97118d6c050d844124109cee22944f51a6a38f72d96c49b74955513e20c7`.
- [Run Auditoría STEM horaria 51981147420 / job test 160717657366](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147420/job/160717657366): intento 1 · SUCCESS · evento `push` · jobs stem05 `160717657067` y audit `160717726705`; ejecuta 65 pruebas, publica la observación local STEM-13 y adjunta [artefacto stem05-criterion-impact 17924932914](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147420/artifacts/17924932914) · SHA-256 `655146aa28307f72a54ee267331bb489ccbb6ebe9788d3aefb1a78855dfb9231`.
- [Run R54 bilateral visible screen 51981147396](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147396): SUCCESS, intento 1, evento `push`; [artefacto r54-bilateral-screen 17923709943](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51981147396/artifacts/17923709943) · SHA-256 `8b85ed4a89cb2513426462a4ee638bcedfa9ad3175b80436c357820ee4433c66`.
- [Run Revisión docente - GitHub Pages 51982287187](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51982287187): SUCCESS, evento `workflow_run` sobre `c33c9a18`, intento 1; jobs build `160721294384` y deploy `160721939905`, en éxito; [artefacto github-pages 17924219988](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51982287187/artifacts/17924219988) · SHA-256 `f340052fc423c5dd8f840ef5a1712e79f6274c49b7188f870a0d298135a4295c`.
- Estos recibos documentan CI sobre el commit que anota los recibos en la ficha PAA; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE; `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE` continúan.

## 4. Hallazgos

| ID | Hallazgo | Evidencia / límite | Estado |
|---|---|---|---|
| H13-01 | Sustitución de la condición por nombre de rama en controles de Célula | `deploy.yml` usa `cell_scope.outputs.required`; `cellCandidateScope()`/`resolveCellCandidateScope()` deciden por evento, identidad base/head/primer padre, diff completo y contenido editorial; cualquier duda exige controles. | OBSERVADO |
| H13-02 | Misma decisión para prueba y recibo | La expresión de `cell_scope` activa las pruebas de controlador exclusivo y Estudio y las cargas de sus artefactos; una rama sucesora con el mismo alcance recibe las pruebas exigibles. | OBSERVADO |
| H13-03 | Clasificación de la obligación histórica | Absorbido por alcance/linaje: pruebas de controlador exclusivo y Estudio, sus artefactos y la decisión `cell_scope`. Histórico: reconciliación R3 de pares y los workflows witness R238–R249 con SHAs fijos de Play. Vivo: el alcance no editorial exige controles en toda rama sucesora. | OBSERVADO |
| H13-04 | Linaje, cambio ajeno y rama sin confianza | `cellCandidateScope()` exige PR, SHA-40, `headSha === githubSha`, primer padre igual a `BASE_SHA` y diff completo; falla cerrado ante incertidumbre. La excepción editorial solo aplica a PR con base válida. No se ejecutó un PR ajeno real en esta ventana. | OBSERVADO / SIN EJECUCIÓN DE PR AJENO EN ESTA VENTANA |
| H13-05 | Restricciones de confianza, evento, rama protegida y publicación | `pages-docente.yml` exige `workflow_run` exitoso, `push`, `head_branch == 'main'` y mismo repositorio; `deploy.yml` valida `push`/`pull_request` a `main`; `adm-cell-ce03-study-g.yml` exige `head.repo.full_name == github.repository`. `wait-exact-ci.mjs` falla cerrado ante productor inesperado. | OBSERVADO |
| H13-06 | Consumidor de artefactos y recibo ausente | `prepareCellPublication()` ata el recibo `ADM-cell-current-pair-equivalence.json` a run/job/artifact, digest, checkout y huellas de dependencias; rechaza dependencia obsoleta (`stale pair dependency`), mantiene `new_pass: 0` y `full_exam_enabled:false`. No se acreditó recuperación real de los artefactos `cell-current-pair-equivalence`/`cell-repaired-moment2` en esta ventana. | OBSERVADO / RECUPERACIÓN REAL NO ACREDITADA |
| H13-07 | Compuertas por nombre de rama histórico persistentes | 13 condiciones `github.head_ref == '<rama>'` en nueve workflows (`r54-bilateral.yml` y witness R238–R249); una rama sucesora renombrada pierde esos controles y el nombre histórico los activa sin decidir por alcance. No publican ni conceden PASS; quedan como límite vivo. | OBSERVADO / BRANCH_NAME_GATE |
| H13-08 | Grafo de dependencias incompleto | `criterion-impact.mjs` mantiene `graph_complete: false`; el observador reporta `DEPENDENCY_GRAPH_INCOMPLETE` y el REUSE selectivo sigue bloqueado. | REVALIDACIÓN PENDIENTE |
| H13-09 | Drift E1/E2 | El recibo histórico es de `5b6b2578` y los blobs de main difieren; renovar E1 sobre cada sucesor que cambie los instrumentos. | REVALIDACIÓN PENDIENTE |

## 5. Limitaciones

- El observador es estático: verifica marcadores, estructura y pruebas; no ejecuta workflows, no abre PR ajenos ni demuestra recuperación real de artefactos en una rama sucesora.
- La excepción editorial del selector solo omite dos controles browser específicos de Célula; M0, la suite base y las cohortes R146/R184 continúan ejecutándose.
- Los workflows witness con compuerta por nombre de rama siguen siendo evidencia histórica con SHAs fijos; no se elevan a controles por alcance.
- El recibo histórico no verifica los blobs de main; la CI del corte documenta la ejecución, no el consumo de producto ni publicación.
- `DEPENDENCY_GRAPH_INCOMPLETE` continúa abierto.

## 6. Recomendaciones y estado

| Recomendación | Estado |
|---|---|
| Incorporar STEM-13 a `stem_audit.py`, contrastar selector de alcance, misma decisión prueba/recibo, linaje, confianza/publicación, consumidor de artefactos y compuertas por nombre de rama. | CORREGIDA_CANDIDATA; observación local con `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE`; pendiente CI del commit que la publica |
| Mantener la sustitución de la condición por nombre de rama en los controles vivos de Célula y usar la misma decisión para prueba, recibo y recuperación. | OBSERVADO en `deploy.yml` y `scripts/qa-module.mjs` |
| Retirar o migrar a detección de alcance/linaje las 13 compuertas por `head_ref` de `r54-bilateral.yml` y witness R238–R249. | PENDIENTE; observador reporta `BRANCH_NAME_GATE` |
| Demostrar ejecución real en rama sucesora, PR ajeno/sin confianza, cambio indirecto y recibo ausente en entorno permitido. | PARCIAL: cubierto por pruebas nativas; falta ejecución real de sucesor y PR ajeno en CI |
| Renovar E1 sobre el HEAD sucesor cuando cambien los instrumentos. | PARCIAL: recibo histórico del PR 322; recibos del observador `31681e49` (run 51975523082, browser-adm 160699912776, artefacto 17922568873), del commit de anotación `b41d4a80` (run 51977527081, browser-adm 160706205329, artefacto 17923617592) y del commit que anota esos recibos `4e50f6be` (run 51979151733, browser-adm 160711383408, artefacto 17924012859) y del commit que anota los recibos de anotación en ficha PAA `c33c9a18` (run 51981147393, browser-adm 160717656568, artefacto 17924967421) anotados; no queda commit de anotación posterior pendiente en esta cadena |
| Completar el grafo de dependencias del planificador 7.11. | ABIERTA; observador reporta `DEPENDENCY_GRAPH_INCOMPLETE` |

## Conformidad operativa transversal

- **STEM v2.2:** el mecanismo corresponde a STEM-13 y consume los prerrequisitos 01/04/05/06. La activación por alcance y linaje sustituye la condición histórica en los controles vivos, no confía en etiquetas del autor ni nombres de rama para omitir controles o conceder privilegios y no adjudica semánticamente. No se dictaminan mecanismos posteriores.
- **ADM v2.2:** el alcance y el linaje no sustituyen A–H, B VERIFIED, C09 ni la decisión individual por ID. Se conserva la exclusividad de los bancos y no se transfieren reactivos, claves, PASS o aceptación desde Play. La publicación continúa bajo GitHub Pages y gates nativos.
- **UNI v6.1:** solo se toma como referencia de interoperabilidad técnica; no se importan currículos, aprobaciones humanas, laboratorios ni criterios de aceptación universitarios a ADM.
- **SCI v2.2:** no se trasladan cuotas de runners, umbrales, matrices, gates científicos ni PASS de Lite/Plus. La reutilización técnica exige evidencia y autoridad ADM propias.

## 7. Instrumentación, continuidad y dictamen

Auditor nativo: `.github/scripts/stem_audit.py`; pruebas: `.github/scripts/test_stem_audit.py`; workflow: `.github/workflows/stem-audit.yml`. El observador ampliado contrasta selector de alcance por contenido, misma decisión para pruebas y recibos, linaje exacto, restricciones de confianza y publicación, vínculo del consumidor de artefactos, pruebas nativas, invocación en CI y compuertas por nombre de rama histórico. Su salida se incorpora al cuerpo principal del auditor junto a STEM-02..12. Las señales `BRANCH_NAME_GATE` y `DEPENDENCY_GRAPH_INCOMPLETE` conservan las limitaciones.

**Dictamen STEM-13 PAA:** implementación estructural observada con `BRANCH_NAME_GATE` residual; vigencia E1/E2 **REVALIDACIÓN PENDIENTE**; aceptación del producto **NO CONCEDIDA**. Próxima acción: migrar las compuertas históricas por nombre de rama a alcance/linaje y demostrar ejecución real en rama sucesora y PR sin confianza; completar el grafo de dependencias.

## Observación local STEM-13 (2026-12-26)

Implementación observada: **True**. Vigencia de evidencia: **REVALIDACION_PENDIENTE**. Aceptación de producto: **NOT_GRANTED**. Hallazgos locales: `BRANCH_NAME_GATE` (13 condiciones `head_ref ==` en r54-bilateral.yml, adm-r238, adm-r239, adm-r240, adm-r241, adm-r242, adm-r246, adm-r247 y adm-r249) y `DEPENDENCY_GRAPH_INCOMPLETE`. No se reportan ausencias de selector de alcance, misma decisión prueba/recibo, linaje, confianza/publicación, consumidor de artefactos, pruebas nativas, invocación CI ni guardia sin PASS. Esta observación es estática: no ejecuta workflows ni ramas remotas y no concede PASS ni REUSE. La misma observación se ejecutó en CI (run 51975523057, job audit 160699994013, éxito, 65 pruebas).

<!-- stem-sync:v1 -->
## Sincronización documental · AA-13

- [Informe transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) · 2026-12-24T01:10:18.672433+00:00 · artefacto 17724688023
- Implementación en ese corte · PARCIAL · vigencia · PARCIAL
- SHA observado · `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`
- [Fuente nativa](https://github.com/c2melendez/academia-paa-phuma/blob/main/qa/certification/stem-adm-matrix-2026-12-16.json) · Índice ADM · IMPLEMENTADO / VIGENTE · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.
- Huella de la entrada local · `a8383888575211eefc009dcbdda0484dd27cd11816905faf079058f1149826b9`
- Acción del informe · Conservar controles por alcance y linaje de rama

Lectura documental. Contrastar con la revisión actual. No otorga aceptación, PASS ni REUSE. Registrar los hallazgos fuera de este bloque.
<!-- /stem-sync:v1 -->

### Continuidad ADM · AA-13 · 26-dic-2026 · 6f25dca3

[Índice y checkpoint](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_6f25dca3 · STEM y ADM v2.2. [Corte transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) anterior al consumidor. Se conserva el dictamen histórico y cada pendiente. Sin nueva aceptación ni reutilización.

**Próxima acción** 26-dic-2026 · AA-13 · main 6f25dca3 · REVIEW. Δ 0. Revalidate only on successor contract, branch/SHA or writer-scope change.


### ADM · AA-13 · 26-dic-2026 · e437e25d

[Auditor de entrada](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909184667) · 8 metadatos verificados, 19 huellas verificadas y 0 filas REVIEW. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_e437e25d. STEM/ADM v2.2. 7.11 conservador. Coordinador PARCIAL, vigencia PARCIAL en 61dd71f6. Se conserva el historial local. Sin nueva aceptación.

**Próxima acción** 26-dic-2026 · AA-13 · main e437e25d · REVIEW. Δ 0 cierres. Revalidate only on successor contract, branch/SHA or writer-scope change.

### AA-13 · 26-dic-2026 · cd28e98e

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52047014248/job/160928975805) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_cd28e98e. Tras #397, 8 metadatos y 19 huellas verificadas, 0 filas REVIEW. Sin cambio de implementación. Conservar pendiente y acción del corte anterior. Δ 0 cierres. Sin PASS ni REUSE.

### AA-13 · verificación tras integración · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933567460) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_38b12cdc · 8 metadatos y 19 huellas verificadas, 0 filas REVIEW. Sin nuevos cierres, PASS ni REUSE.

**Próxima acción** AA-13 · 38b12cdc · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.

### AA-13 · 28-dic-2026 · ADM · revisión de linaje

STEM v2.2 §12 y ADM v2.2 en Academia_Play ce5dfe56. [Entrada 18028620098](https://github.com/c2melendez/Academia_Play/actions/runs/52239592403/artifacts/18028620098) PARCIAL. [main observado](https://github.com/c2melendez/academia-paa-phuma/commit/3ca2198af6b4b0f9dc9ed05dc5858d2234d49fa9) · [índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) en `stem13_lineage`. Dependencias 01/04/05/06 verificadas. Plan 7.11 REVIEW_FULL_NATIVE_SCOPE, 30 fuentes, 1042 ID, cola 18026013254. SAC INTERVENE por falta de prueba enlazada, sin ventanas comparables ni ahorro atribuible.

H13-01 a H13-06 · browser-adm, controlador exclusivo y Estudio de Célula en PR. [Referencia](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52236093283). Se conserva el selector nativo. El auditor contrasta ahora el log del checkout probado con ambos padres y la decisión exigible mediante `--stem13-dir DIR` (job.log y ZIP por ID si corresponde). Una rama renombrada conserva el alcance. El nombre anterior no acredita confianza. README editorial aislado conserva la excepción nativa. Cambio indirecto, identidad incierta o recibo ausente exigen revisión amplia. El coordinador debe verificar origen, integración y éxito antes de aceptar evidencia.

H13-09 · corrección candidata frente al desfase E1. H13-07 BRANCH_NAME_GATE pendiente en 13 condiciones de R54 y R238–249. Testigos de versiones fijas fuera del par activo, sin transferencia. H13-08 grafo incompleto. Recuperar el PR sucesor y confirmar árbol, intento y resultados en main. Ante deriva o ausencia, revisar en alcance completo sin reutilizar. Δ 0 cierres hasta recibo transversal. Pruebas positivas y negativas en [test_stem_audit.py](../../.github/scripts/test_stem_audit.py). Sin PASS, REUSE, adjudicación ni publicación.

### AA-13 · 28-dic-2026 · H13-08 · recuperación de Estudio

El [ZIP 18029946479](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52244418794/artifacts/18029946479) de #414 difería del [ZIP 18025444015](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52236093283/artifacts/18025444015) en el orden de llegada de los registros. Los 150 ID únicos, sus 300 rutas y todos los campos coinciden tras ordenar por ID y separar el checkout. Huella de comparación SHA-256 `3eba9fda84d3d360dc59e7e71d66b8edadfeb7aa5f9ba72c4916b22ade492cfe`. Se verifica aparte el digest original de cada ZIP y su revisión. Corrección candidata en stem13_payload. La prueba test_study_order_is_not_identity conserva la equivalencia por permutación y rechaza omisiones, duplicados y diferencias de resultado. Revalidar con el sucesor y ambos artefactos. Sin PASS ni REUSE.

### Lectura crítica · M1 · STEM-13

28 dic 2026 · ADM AA · main bb7d47a81d95c1de9d2c01c24f6f7b9fa60cece3 · ADM/STEM 2.2 · 7.11 REVIEW. H11-10 / H14-03 / H15-03. 61 originales examinados como inventario. 27 tablas de origen reformuladas en Estudio, 123 casos adicionales y 27 reservas propias. 354 pruebas de clave ausente o duplicada. 708 elecciones y 27 respuestas con devolución diferida por ancho. Revisar recurrencias de plantilla, F y G antes de integrar el selector. Prueba local en Chromium a 1365 y 390 px. node --test tests/adm-lc-bank.test.js && python scripts/audit-lc-preview.py <Pages-18117968129> <Chromium>. C09 abierto. Sin PASS, REUSE ni aprobación docente. Falta E1 integrado y proyección de stem_sync. [Recibo lc_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-13 · seguimiento M1**

29 dic 2026 · ADM AA · main e3b1338c1d5bcade73ead9f717681b9c2b273e25 · adm/ih-m1-e3b1338c · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Independencia. H11-10 recurrente. Solo 9 ID técnicos en la cola. IH-01–03. tests/adm-ih-bank.test.js y proyección local de 150 prácticas + 12 exclusivas sin examen global. Corregida colisión de fichas. 369 pruebas aptas, 5 omitidas. Verificar H y E1. SAC sin ventana IH comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ih_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM STEM-13 · 7.11 REVIEW_FULL_NATIVE_SCOPE · [513bec60](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52578612489) · H11-10 · PAA #435 integrado, CI 52576659578, build 162689308208 y deploy 162690714467 SUCCESS. Marcador 513bec60 exacto, artefacto 18166869994. 150 + 12 en REVIEW_DOCENTE, 648 recorridos por superficie, claves alteradas rechazadas. Esperar RDG_READY en Play #633 antes de adjudicar y conciliar C09. H15-03 · MEASURE_AND_CONTINUE. Sin ventana SAC IH equivalente. La acción REVIEW_CURRENT_PAGES de NATURALES-01/SIM queda separada. Coste, ahorro y horas activas desconocidos. Sin PASS nuevo. Proyección pendiente por identidad UNI en 18156969371. Coordinador debe distinguir curriculum/mm110 de main. [Recibo ih_followup_513bec60](../certification/stem-adm-matrix-2026-12-16.json).


29 dic 2026 · ADM AA · c2melendez/academia-paa-phuma main 8836bb56feb08fafd48bc3fd71de4c643f1f5ed4 · adm/run-20261229-independencia-c09 · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. Independencia, 150 Estudio + 12 Simulacro. 7.11 RUN por corrección IH-02 y cambio de admisión. CI 52588552169, Pages 52590469492, marcador exacto. De 0 a 162 decisiones individuales propuestas tras cotejo de huellas. Examen global inactivo. Integración, cola posterior y nueva publicación pendientes de verificación. Docente pendiente y sin validación empírica. Evidencia qa/certification/evidence/ADM-SOCIALES-01-ih-c09-pages-e1.json, pruebas tests/adm-ih-c09.test.js. SAC MEASURE_AND_CONTINUE sin ventana equivalente de consumidor y coordinador. Tiempo activo, tasa neta y coste UNKNOWN. Contract QA 52398595690, artefacto 18156969371, 75 pares. Proyección pendiente: UNI declara el SHA del coordinador en vez de curriculum/mm110. Corregir en el coordinador y repetir stem_sync.py con recibo compatible. Conservar controles amplios y revalidar por impacto.


### 2026-12-29 · STEM-13 · [Conectores M1](../certification/stem-adm-matrix-2026-12-16.json) · cn_m1

PAA · 150 Estudio y 18 Simulacro · 84110560cac7e7f15cec08c2749bb479f04e45e1 main · ADM y STEM v2.2. CN-AA-01 · cuatro entradas de origen insuficientes, reemplazo por cohorte exclusiva 50+6 por nivel. Corrección candidata. CN-H-01 · 8411056 contabilizaba 150 de Estudio de menos pese a observar los 168 ID. Se corrige el total de H sin cambiar bancos y se exige repetir la prueba completa. qa/certification/cn-bank.mjs · scripts/publish-cn-pages.mjs · scripts/audit-teacher-pages.py. 7.11 REVIEW por contenido nuevo. H11-10 y H14-03 abiertos hasta contrastar linaje, controles negativos y Pages por ID. H15-03 MEASURE_AND_CONTINUE, cero altas acreditadas en la ventana inicial. Sin serie del coordinador para esta cohorte. contract QA 52398595690 a otra revisión. Proyección programada pendiente. Sin dictamen ni H físico.

### 2026-12-29 · STEM-13 · Conectores M2

29 dic 2026 · ADM AA · Conectores · c2melendez/academia-paa-phuma main 03580d6f21b5a77abbcd951057244207f55ece82 · ADM/STEM v2.2 · H11-10/H14-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. CN-AA-01 y CN-H-01 · 150 Estudio y 18 Simulacro. 50 y 6 por nivel. 504 claves falsas, permutaciones y dos soluciones, 672 recorridos por superficie. Formas 2/1/1/1/1. Cursor y 64 dependencias cotejados, alerta de NATURALES-01/SIM separada. CI 52619005701, Pages 52620474526, artefacto 18186906557. E1 individual. Examen global deshabilitado. Dictamen docente y H físico pendientes. Revalidar integración, cola y publicación del sucesor ante cambio de contenido, fuente, contrato, índice, interfaz u oráculo. H15-03 · SAC sin tendencia comparable. Ventana local desde el push del contenido hasta el cotejo bilateral. Coste, tiempo activo y ahorro desconocidos. Coordinador 52398595690 intento 2, sin ventana conjunta. Proyección pendiente por identidad de UNI. STEM-05 · 18156969371 tiene 40+35 pares únicos pero las 15 celdas UNI indican 0a59a638 en vez de fdc7677b. stem_sync.py rechazó la matriz y se conservó la anterior. 11 pruebas del sincronizador. Solicitar al coordinador corregir la identidad del consumidor y proyectar un recibo válido. SIM requiere revisión de scripts/qa-module.mjs. Sin transferencia de vigencia. [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [E1](../../qa/certification/evidence/ADM-ESPANOL-03-cn-c09-pages-e1.json) · [Control](../../tests/adm-cn-c09.test.js).

**Hallazgo · STEM-13 · seguimiento M1**

29 dic 2026 · ADM AA · main 46c3fce4341c690e9f1203e6baaf8e13aae72c51 · adm/co-m1-46c3fce4 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. Cinco registros técnicos en la cola. Se generaron 150 prácticas y 27 plazas exclusivas. tests/adm-co-bank.test.js valida soluciones desde el contexto. Prueba local del selector hasta el agotamiento en tres niveles. Falta H y contraste con Play. SAC sin ventana CO comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo co_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-13 · seguimiento M2**

29 dic 2026 · ADM AA · main f24359537fe496c0ff0500b0e72a90cd1b713f6b · adm/co-m2-f2435953 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. 150 de Estudio y 27 de Simulacro. 177 claves mutadas y 177 inversiones, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52656129654 y Pages 52657619189, marcador y 177 huellas de f24359537fe496c0ff0500b0e72a90cd1b713f6b. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana CO comparable, MEASURE_AND_CONTINUE. Sin tasa activa ni coste comparables. Sin aprobación docente ni empírica. Proyección programada pendiente. Corte transversal #52656953686, 75 pares. Conciliación REVIEW. PAA M1, 0 fallos en 5 ejecuciones observadas. Revisar STEM-01 y la compatibilidad de scripts/qa-module.mjs. La medición de 177 ID sustituye el sondeo inicial de cinco legados. Sin transferir vigencia. Reconciliar con el siguiente corte del coordinador. [Recibo co_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-co-c09.test.js).

**Hallazgo · STEM-13 · seguimiento M1**

29 dic 2026 · ADM AA · main 9ab39884a4430ae426d41ad1e89eb387d4d7a0bf · adm/bm-m1-9ab39884 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Biomoléculas. Tres familias con 50 prácticas y 6 reservas por nivel. tests/adm-bm-bank.test.js verifica 168 inversiones y 168 claves mutadas. Se aísla el alcance histórico. Sin habilitar el examen. SAC sin ventana BM comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo bm_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM AA · af3b0e16de68d2e5259dccbf0588a3abd700bd00 · H11-10/H14-03/H15-03 · BM-01. La masa era decorativa. Ahora se comparan dos indicios. Invertir mayor/menor invalida la clave. 56 básicos y 12 exclusivas de otros niveles con valores exclusivos. Revalidar H y marcador. Prueba tests/adm-bm-bank.test.js. 7.11 REVIEW_FULL_NATIVE_SCOPE. Candidata, sin altas. QA 18210667304 bilateral REVIEW, SIM anterior. SAC MEASURE_AND_CONTINUE, horas, coste y ahorro desconocidos. Proyección pendiente. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)

29 dic 2026 · ADM AA · adm/bm-m2-b91cd61f sobre b91cd61f3eec0160ef638a81421cf09425185067 · ADM y STEM v2.2 · H11-10/H14-03/H15-03 · Biomoléculas. 7.11 REVIEW_FULL_NATIVE_SCOPE. Estudio 150 y Simulacro 18. PF de formato en p. 30, alcance limitado. Rechazo de permutación sin corregir clave, deriva de cuota, marcador e ID. CI 52683381447 y Pages 52684440863 coinciden. Cola 168 → 0 al integrar. MEASURE_AND_CONTINUE hasta la adjudicación, tiempo activo, ahorro y coste desconocidos. Proyección automática pendiente. Mantener examen inactivo y separar la evaluación humana. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)


### STEM-13 · [Promedios · av_m1](../certification/stem-adm-matrix-2026-12-16.json)

30 dic 2026 · ADM PAA · adm/averages-m1-f9ba8b97 · 00552b232cad90e7dc53956cc163c7539a826449 · ADM y STEM v2.2. AV-AA-01 · 54 originales insuficientes. Se proyectan 150 prácticas y 12 exclusivas por ID en Pages. tests/adm-av-bank.test.js · mutaciones y exclusividad. scripts/audit-teacher-pages.py · 648 rutas por superficie. Mantener examen global deshabilitado. 7.11 REVIEW por nueva ruta. H11-10/H14-03 requieren CI, marcador y conciliación E1 por ID. H15-03 MEASURE_AND_CONTINUE, sin serie coordinada equivalente. Contract QA 52696253493 sobre main f9ba8b97550657b785e1b62474d3b6019d6e2453, sin trasladar vigencia a PR. Pruebas de deriva y compatibilidad en .github/scripts. Candidato sin dictamen, proyección automática pendiente.


[av_g_repair](../certification/stem-adm-matrix-2026-12-16.json) · 30 dic 2026 · ADM AA · adm/averages-m1-f9ba8b97 · ac30da4ec84694928b36aedccb6a97d845059084 · ADM/STEM v2.2 · AV-G-01. La comparación textual omitía nueve muestras ponderadas de Juegos coincidentes con Estudio avanzado. Conservar ID 10,12,14,16,31,33,34,36,38 y sustituir tamaños y valores. Revisión 7.11 por impacto · pruebas adm-av-bank.test.js con permutación y recálculo independiente. 612 firmas de datos distintas. Sin cambio de cupo, E1 pendiente. H11-10 y H14-03 abiertos hasta verificar Pages. H15-03 sin ahorro inferido.


### 2026-12-30 · STEM-13 · [Promedios E1](../certification/stem-adm-matrix-2026-12-16.json) · av_c09_e1

AA · Promedios · 30 dic 2026 · main c8bd80a123657f003f0342d25380ac1df4920a79 · ADM y STEM v2.2. AV-AA-01 · 54 antecedentes separados. 150 de Estudio y 12 exclusivos de Simulacro. 648 recorridos por superficie. E1 en Pages, ejecución 52703693803 y CI 52702378573. 7.11 REVIEW por contenido sustituido. tests/adm-av-c09.test.js · public-c09.mjs. H11-10 y H14-03 · cotejar integración y marcador sucesor. H15-03 · MEASURE_AND_CONTINUE en ventana inicial, sin serie equivalente del coordinador ni ahorro inferido. Sin aprobación docente ni H físico. Proyección automática pendiente.


### 2026-12-30 · STEM-13 · [Probabilidad m1](../certification/stem-adm-matrix-2026-12-16.json) · pb_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main cd329eaaace1430382088eb916d3b38c2a2b5410 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.

30 dic 2026 · PB-04-01 · PR 447, ejecución 52766475467, revisión 446a39d. publish-pb-pages.mjs compartía la caché de importación ?av con Promedios. Fallo reproducido al precargar questionBank.js y contractualPublished.js. Con ?pb se proyectan 150+15 y se agotan sin repetición los tres niveles. Verificar el orden completo en CI y Pages. Sin cambio de reactivos.


### 2026-12-30 · STEM-13 · [Probabilidad e1](../certification/stem-adm-matrix-2026-12-16.json) · pb_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 499e005051c4a5d9192379b0b8303a6d6a867c33 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente. SAC CONTINUE · 165 decisiones en recibo local. CI 52768668711 y Pages 52770169481 verificados. PB-04-01 · verificados en Pages la caché independiente y el selector completo tras el fallo de 52766475467.


### 2026-12-30 · STEM-13 · [Dispersión de datos m1](../certification/stem-adm-matrix-2026-12-16.json) · dd_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 33110efcee78dd5db5dbdc76f861bf7335878825 · ADM y STEM v2.2 · Dispersión de datos · PHUMA pp. 7, 57 y 59, calibración limitada. DD-G-02 · 4 antecedentes de alcance parcial. Separarlos del selector publicado. Proyección de 50+8 por nivel. PB-04-01 · caché ?dd verificada con ?pb precargada. DD-05-01 · Verificar cambios en archivos compartidos con Probabilidad mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.


### Dispersión de datos · STEM-13 · E1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f9d0f6b00288b4d6b7b3b25e704a3988bafa966e · ADM y STEM v2.2 · Dispersión de datos. PHUMA pp. 7, 57 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. DD-G-02 · sustitución verificada de los cuatro antecedentes. 50+8 por nivel, 696 recorridos por superficie en 163395052890. Exclusivas 2/2/2/1/1. PB-04-01 · conservar el aislamiento de importaciones. DD-05-01 · sucesión exacta de huellas y mutantes de recibo. 0 → 174 decisiones A–H por ID, B por distancias entre pares. CI 52786904724, Pages 52788417133, marcador exacto. Comparación bilateral de 624 estímulos. Integración E1 por verificar. Dictamen docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · CONTINUE en ventana local de CI a adjudicación. Contract QA 52788644770, matriz 18256167891, 40+35 pares. SIM en revisión de contrato. Coordinador 18255453522 sin miembros comparables. Tiempo activo, coste y ahorro desconocidos. Conservar historial, comprobar cola y Pages tras integración. Proyección programada pendiente, sin autorización de REUSE ni PASS de mecanismo.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-dd-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-dd-c09.test.js


### Tablas y gráficas · STEM-13 · tg_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main a821419cea61610a55f3f6c2d44b8c5dccd5d75c · ADM y STEM v2.2 · Tablas y gráficas. Guía PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor, interfaz, contenido y oráculo. TG-G-02 · cinco antecedentes de alcance parcial. Selector aislado para 50 prácticas y siete reservas por nivel. Mutación de 513 claves y contraste con Dispersión. DD-05-01 · sucesión exacta de huellas compartidas, probar mutaciones y conservar los 17 cierres. Primera proyección para revisión. Sin dictamen. Comprobar marcador, CI, rutas y claves antes de E1. Docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52799716937, matriz 18260403639, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. SAC del coordinador en Operaciones, sin ventana comparable. Coste, tiempo activo y ahorro desconocidos. Sin PASS ni REUSE de mecanismo. Proyección de fichas programada pendiente.

[Fuente](../../qa/certification/tg-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main ab079cfe0dd1759ca5124fa119c466c8e98c6f8b · ADM y STEM v2.2 · Tablas y gráficas. PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10 · 150 Estudio y 21 Simulacro. 7 exclusivas por nivel, formas 1/1/1/2/2. TG_PAGES_H · 684 recorridos por superficie, 171 huellas, claves y explicaciones contrastadas con Pages. Oráculo por diferencias entre columnas y tres mutantes por ID. H14-03 · tres objetivos y transferencia sin pistas. A–H individual 0 → 171. CI 52818967854, Pages 52820540750, marcador exacto. C09 bilateral 621 ID. E1 pendiente de integración y relectura de cola. Examen global desactivado. Docente pendiente, sin prueba física ni empírica. H15-03 · CONTINUE local desde CI hasta adjudicación. Contract QA 52819303106, 18269458478 (40+35). AP interoperable, SIM en revisión. Reconciliación REVIEW. Vigencia pendiente STEM-01 y 04 en ese corte. Muestra 18269662879 de cinco ejecuciones por consumidor (4251 s Play, 2909 s PAA) sin equivalencia de cohorte. Tiempo activo, coste y ahorro desconocidos. Conservar historial. Verificar proyección programada y Pages tras integración. Sin PASS de mecanismo. H15-03 · 150 decisiones de Estudio, 21 de Simulacro, 0 pendientes locales. Las exclusivas necesitan proyectarse en el sucesor y comprobar su admisión.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-tg-c09-pages-e1.json) · [Índice y continuidad](../../qa/certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-tg-c09.test.js

**Hallazgo · STEM-13 · Potencias m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 8868946851a28199d126fca792a8ab721c33abe7 · adm/pt-m1-88689468 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-13 · Potencias e1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 0a5f2ccf4b231d341cc13ed28aa604e0b634ac8d · adm/pt-e1-0a5f2ccf · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-13 · MCD y MCM m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 71c4db3291e8db4739778996e31618562edb453f · adm/mc-m1-71c4db32 · 7.11 REVIEW_FULL_NATIVE_SCOPE · MCD y MCM. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52846082559/18280510732). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mc_m1](../certification/stem-adm-matrix-2026-12-16.json).

30 dic 2026 · ADM y STEM v2.2 · AA c2melendez/academia-paa-phuma main 9f0a3f9e48c015ac12ac4d26a4046b08a4900edc. H11-10/H14-03/H15-03 · MC-01 a MC-03. 7.11 REVIEW_FULL_NATIVE_SCOPE. MCD y MCM · PAA #455 integrada. CI 52855334252 y Pages 52856548909 correctas. 150 Estudio y 15 reservas, 660 elecciones por superficie. Conservar contenido y revisión individual hasta E1 de Play. Sin admisión ni cierre 20. Examen deshabilitado. SAC MEASURE_AND_CONTINUE, coste y tasa activa desconocidos. 52821505860/18270817288 previo. stem_sync.py --matrix-only sin cambios, --adm-only detenido en UN-01. Pendiente del coordinador tras sincronización global. Ver mc_review en qa/certification/stem-adm-matrix-2026-12-16.json.


### 2026-12-30 · STEM-13 · [MCD y MCM e1](../certification/stem-adm-matrix-2026-12-16.json) · mc_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main fad5c5bed46f2041899564821be586a9813092c8 · ADM y STEM v2.2 · MCD y MCM · PHUMA p. 7, calibración limitada. MC-01 a MC-03 · H11-10/H14-03/H15-03. Enumeración independiente de divisores o múltiplos, incluso tras un umbral. 150 prácticas, 15 reservas y 660 respuestas por superficie. Play recuperado tras el bloqueo de M0. tests/adm-mc-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo. SAC CONTINUE · 165 decisiones en recibo local. CI 52855334252 y Pages 52856548909 verificados. MC-02 · verificar el selector tras integrar el recibo.


### 2026-12-30 · STEM-13 · [Organización textual m1](../certification/stem-adm-matrix-2026-12-16.json) · ot_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 576dcf2af747864fd395d19f3f9860f91d4f137b · ADM y STEM v2.2 · Organización textual · PHUMA p. 6, calibración limitada. OT-01 a OT-03 · H11-10/H14-03/H15-03. Secuencia, causalidad y alcance de una conclusión. 8 antecedentes en bancos de origen. Selección de 150 prácticas y 27 reservas. Revalidar 708 elecciones por superficie. tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo.


### Organización textual · STEM-13 · ot_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 2a96eee3b3c95c2d661f4c9862f6509530478e21 · ADM y STEM v2.2 · Organización textual. PHUMA pp. 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de admisión y grafo incompleto. OT-01 a 03 · 708 recorridos por superficie. Dos distractores pueden compartir el primer error. El oráculo comprueba la primera posición divergente y su explicación para cada elección. Probar sustitución del motivo. CI 52885901398 y Pages 52887089006 con marcador exacto. A–H y B por ID, 0 → 177 decisiones, 627 ternas exclusivas. H11-10/H14-03 · conservar los 20 cierres, confirmar integración, cola y despliegue de main. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-03-ot-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-ot-c09.test.js


### Organización textual · STEM-13 · ea_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main babd8d78207643dd44d4eef5808b357b46163c64 · ADM y STEM v2.2 · Elisión y adición. PHUMA pp. 6, 14 y 16. EA-01 a 03 · redundancia, omisión y alcance. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. H11-10 · contrastar las 504 claves alternativas y la cuota 6 por nivel. Conservar la proyección anterior mediante huella exacta. Proyección inicial sin dictamen. Confirmar CI, marcador y contenido de Pages antes de E1. H14-03 · conservar los 21 cierres y las 9450 huellas. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/ea-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ea-bank.test.js · scripts/audit-teacher-pages.py


31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main dc72e7c4dac073107705866ca52767c2ef678e72 · ADM y STEM v2.2 · Elisión y adición. PHUMA 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto. EA-01 a EA-03. H11-10 · 150 Estudio, 18 Simulacro y 504 distractores. 672 recorridos por superficie. Proyección y claves verificadas, 6 por nivel, formas 2/1/1/1/1. El diagnóstico de Aritmética no se transfiere a EA. CI 52914501882 y Pages 52915660822, marcador exacto. 0 → 168 decisiones individuales A–H y B en E1. H14-03 · transición exacta de huellas, conservar los 21 cierres anteriores y rechazar deriva. H15-03 · SAC local CONTINUE. Sin medición activa ni ahorro. Contract QA 52914842915, matriz 18308912658 observa Play 47e36789 antes de la corrección y PAA dc72e7c4 tras su integración. SIM con revisión de contrato. No autoriza REUSE ni PASS de mecanismo. Proyección de fichas pendiente del coordinador por divergencia externa. Verificar integración y próxima cola. Examen global desactivado. Docente, H físico y medición empírica pendientes.

[Recibo E1](../../qa/certification/evidence/ADM-ESPANOL-03-ea-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [Pruebas](../../tests/adm-ea-bank.test.js)
