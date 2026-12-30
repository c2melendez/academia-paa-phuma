# STEM-12 — Paralelismo seguro de pruebas y campañas · ADM PAA-PHUMA

**Corte de auditoría:** 2026-12-26 · **Rama observada:** `main` · **HEAD con observación y recibos E1:** `d80876e66e8be0215c9f33b80e849d827b5ba200` (observación previa `5ecc5b31a8b10022cd07bd2249b52e176071eb45`; anotación previa `5a70f544aefbc2f96fb58abed5b161b8b67a8e0e`)  
**Estado histórico del índice 2026-12-16:** `IMPLEMENTADO` / `VIGENTE` para el alcance registrado. **Resultado actual:** implementación estructural observada; vigencia **REVALIDACIÓN PENDIENTE** por drift de E1 histórico frente a main y con `DEPENDENCY_GRAPH_INCOMPLETE` como límite activo.  
**Aceptación del producto:** NO CONCEDIDA. Esta ficha no concede PASS, C09, adjudicación semántica, publicación ni autorización de REUSE selectivo.

## 1. Alcance real e instrumentos nativos

- `scripts/run-adm-browser-cohorts.mjs`: agregador nativo de tres cohortes con puertos fijos disjuntos (4173 Matemáticas, 4174 Español, 4175 Naturales). `checkIsolation()` falla antes de borrar reportes o lanzar hijos si hay colisión de `lane`, `file`, `script` o `port`, exige el plan exacto y el puerto 4173 para R88. `expectedCohort()` deriva los 50 IDs reales (18+20+12), calcula el hash SHA-256 de cada fuente y rechaza cardinalidad inesperada o ID duplicado. `validateCohortReport()` ata el reporte al checkout y al run, exige `authority: BROWSER_SUBCHECK_NO_SEMANTIC_PASS`, los 8 checks por ID, `semantic_status: REVIEW`, `H_status: BROWSER_SUBCHECK_EXECUTED`, `new_pass: 0` y 400 recorridos totales.
- `withOutputLock()` serializa invocaciones en el mismo workspace con lock `.adm-r98.lock` (rechaza la segunda invocación con `EEXIST`, libera en `finally` sin borrar reportes ajenos); `checkPort()` falla con `EADDRINUSE` antes de lanzar el hijo. `execute()` solo elimina su reporte transitorio, no los históricos.
- El agregador usa dos trabajadores (`Promise.all([worker(), worker()])`), registra `errors` por lane, imprime `ADM_R98_LANE`/`ADM_R98_SUMMARY` y `checkResults()` falla si hay errores, si falta una lane o si la cobertura no es 400; ningún fallo o partición faltante queda oculto.
- `.github/workflows/deploy.yml`, job `browser-adm`: instala Playwright una vez y ejecuta `node scripts/run-adm-browser-cohorts.mjs`; R146 y R184 se ejecutan en paralelo cuando `nproc >= 4` con fallback serial, cada uno con su proyección y reporte; el resto de recorridos (R116/R121, R88/R92/R94, Célula) tienen artefactos disjuntos. `cell_scope` solo condiciona los controles de Célula, no las cohortes base.
- `tests/adm-browser-cohort-receipts.test.js`: prueba carreras del lock, puerto ocupado, unicidad de plan, cobertura exacta de 400 recorridos/50 IDs, trabajador fallido, partición faltante, ID ajeno/duplicado, hash obsoleto, check ausente, `PASS_SEMANTIC`, `new_pass:1`, autoridad inválida, checkout/run distintos y `run_id` ausente. Se ejecuta en CI mediante `npm test` (`node --test tests/*.test.js`) dentro de `npm run qa:m0` en el job `validate`.
- Motor de frentes paralelos en Play (`production-batches.mjs`/`runFronts`) es del consumidor Play, no de PAA; aquí el paralelismo observado es el agregador de cohortes y el job `browser-adm`.

## 2. Índice, planificador 7.11 y huellas

El índice consultado es `qa/certification/stem-adm-matrix-2026-12-16.json` (blob `a7e99255ddb3ef838b5c525e92985c7e439ff399`). La celda STEM-12 conserva la adjudicación histórica (`IMPLEMENTADO`/`VIGENTE`, PR 322 validate run 50201022808, validate job 154822096877, browser job 154822096503, `wall_savings: UNKNOWN`); el bloque compatible `stem_09_15_observations_20261217` registra aislamiento de salidas R146/R184/R98 y cohortes de Célula.

- `qa/certification/criterion-impact.mjs` (blob `136a6e394d54e823b77f105b762facf0354305ad`) es el planificador 7.11; `criterionDependencySnapshot()` fija 29 rutas locales con `graph_complete: false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`. El superset A–H conserva la salvaguarda: REUSE selectivo deshabilitado (`DEPENDENCY_GRAPH_INCOMPLETE`).
- `criterionImpact()` es consultivo (`new_pass: 0`, `reuse_authorized: false`, `publication_authorized: false`); no elige suites CI ni autoriza omitir gates.
- `qa/certification/production-batches.mjs` (blob `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549`) y el cursor de continuidad no son instrumentos STEM-12; se contrastan como dependencias de trazabilidad.

### Huellas E2 de main (Git blob SHA)

| Archivo | Blob SHA |
|---|---|
| `.github/workflows/deploy.yml` | `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79` |
| `scripts/run-adm-browser-cohorts.mjs` | `ae615ca59ac4482269c0a786802d68a26490f541` |
| `tests/adm-browser-cohort-receipts.test.js` | `8c72cd92526706bfeeb74d9c3c7629a9e0d63e88` |
| `qa/certification/criterion-impact.mjs` | `136a6e394d54e823b77f105b762facf0354305ad` |
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |
| `package.json` | `63f5bb3d8791a3095baea212f66e2f25afb67018` |

## 3. Recibos E1 contrastados

- Recibo histórico: [Run 50201022808 / job validate 154822096877](https://github.com/c2melendez/academia-paa-phuma/actions/runs/50201022808/job/154822096877) · intento 1 · SUCCESS · checkout `5b6b2578bf5d28e0d926ca4b38bec1769265da45`; la matriz cita también browser job 154822096503 (PR 322). Los blobs actuales de `deploy.yml` y del agregador no están verificados por ese recibo histórico.
- Recibo E1 del corte: [Run 51954162267 / job browser-adm 160632588142](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/job/160632588142) / [artefacto adm-r146-published-browser-h 17913769526](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17913769526) · intento **1** · SUCCESS · checkout `f89185929ad991ccdfff2032520ae13f1a06b871` · SHA-256 `75c71629b09c14f80f47f161c75505b4f314dd9fc87ab4a214032b42ef848c26`.
- Corte 2026-12-26, HEAD `f89185929ad991ccdfff2032520ae13f1a06b871`: [Run Validate and build Academia PAA PHUMA 51954162267 / job browser-adm 160632588142](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/job/160632588142) · [job validate 160632588403](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/job/160632588403) · intento 1 · SUCCESS · rama `main` · evento `push`.
- [Artefacto m0-verification 17914412864](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17914412864) · SHA-256 `2abd78080a9350b4ad1999156f39aa767110be569c23bf79d5edf36d0e8bd6ed`, no expirado. [Artefacto adm-r88-browser-h 17914128531](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17914128531) · SHA-256 `02e6c87ecf291fe80d8faa5f5d00dcf349f781213d2f7cdc1aedc110d876b189`. [Artefacto adm-r92-browser-h 17913839159](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17913839159) · SHA-256 `c18c9131929708d47bca56fbe33aee133d361680c55f19b57770f009171fd45e`. [Artefacto adm-r94-browser-h 17914706904](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17914706904) · SHA-256 `518b27b5e1332ebea0f99d0356419efe3f566da3e5a5a804a706e072a906f3d3`. [Artefacto adm-r121-browser-h 17914008627](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17914008627) · SHA-256 `be56a1e874c4d8506289b071b10da81f7336705f996fe7347fd70f03e7ac4e2e`. [Artefacto adm-r146-published-browser-h 17913769526](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17913769526) · SHA-256 `75c71629b09c14f80f47f161c75505b4f314dd9fc87ab4a214032b42ef848c26`. [Artefacto adm-r184-proportions-published-browser-h 17914497271](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17914497271) · SHA-256 `c38a51a0d80098ffb892405da1677582fbd6a71215fe2cc191f1f592387c75b6`. [Artefacto adm-cell-partial-publication 17915140388](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162267/artifacts/17915140388) · SHA-256 `7fc39ccee6271365ce363e9b09e7adc2bc49da457f58051635a144c140d26e77`.
- [Run Auditoría STEM horaria 51954162326 / job test 160632589175](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162326/job/160632589175) · intento 1 · SUCCESS · jobs stem05 `160632588779` y audit `160632654105`; [artefacto stem05-criterion-impact 17913493975](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162326/artifacts/17913493975) · SHA-256 `fdcf24a7c771f3894314895f1c58cdced24b764a2ab5c47fdf01ca70f60a94d9`.
- [Run R54 bilateral visible screen 51954162307 / job compare 160632588315](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162307/job/160632588315) · intento 1 · SUCCESS · [artefacto r54-bilateral-screen 17914331828](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51954162307/artifacts/17914331828) · SHA-256 `778d807e01103469b46a836e0e28f3f81778d0290f073366a599ef056abd32d6`.
- [Run Revisión docente - GitHub Pages 51955328972](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51955328972) · SUCCESS · evento `workflow_run` sobre `f891859`.
- Estos recibos documentan el corte y la CI del commit de docs; no conceden PASS, REUSE ni adjudicación. El commit que publica esta ficha y la observación STEM-12 se anota en una sección posterior tras su CI.

## Recibos E1 del commit que publica el observador (2026-12-26)

- Recibo E1: [Run 51959914889 / job browser-adm 160650595572](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889/job/160650595572) / [artefacto adm-r146-published-browser-h 17917007548](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889/artifacts/17917007548) · intento **1** · SUCCESS · rama `main` · checkout `5ecc5b31a8b10022cd07bd2249b52e176071eb45` · SHA-256 `ae653b9da31b21eaa9e6a8fbf605776879a60f568616319ac61bdb966fff7d4b`.
- Run Validate and build Academia PAA PHUMA [51959914889](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889): SUCCESS, intento 1, evento `push`; jobs validate `160650595378` y browser-adm `160650595572`, en éxito. [Artefacto m0-verification 17916118779](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889/artifacts/17916118779) · SHA-256 `f87bfb571371aea7be9c9bbd80d93a99e8f27c1177c8ab59d2811db4318be4d6`. [Artefacto adm-r184-proportions-published-browser-h 17916772390](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889/artifacts/17916772390) · SHA-256 `7f1d9a7d98e83612a1b7e0a17edbd9e0df51af38e9d0661e3acbf4cc79bb8f2d`. [Artefacto adm-cell-partial-publication 17917151143](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914889/artifacts/17917151143) · SHA-256 `c6b58d2c7699cb37bdbe6753696ad897dafa6c5080d7470cc23a6264d96e2a8b`.
- [Run Auditoría STEM horaria 51959914965 / job stem05 160650595722](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914965/job/160650595722) / [artefacto stem05-criterion-impact 17916403825](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914965/artifacts/17916403825) · intento 1 · SUCCESS · evento `push` · jobs test `160650595355` y audit `160650676232`; ejecuta 61 pruebas y publica la observación local STEM-12 · SHA-256 `5eb852e05f4caf12a0578c9c45a3b0d237296540a422b0739e4309b4122eb3ab`.
- [Run R54 bilateral visible screen 51959914879 / job compare 160650594687](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914879/job/160650594687) / [artefacto r54-bilateral-screen 17916606848](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51959914879/artifacts/17916606848) · intento 1 · SUCCESS · SHA-256 `260bd1c1deb638a47099f3c523b55bfe80efaa46e3f59c61916de006003fbea1`.
- [Run Revisión docente - GitHub Pages 51960843373](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51960843373) · SUCCESS · evento `workflow_run` sobre `5ecc5b3`.
- Estos recibos documentan CI sobre el commit del observador; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE y `DEPENDENCY_GRAPH_INCOMPLETE` continúa.

## Recibos E1 del commit de anotación (2026-12-26)

- Recibo E1: [Run 51961156786 / job browser-adm 160654507245](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156786/job/160654507245) / [artefacto adm-r146-published-browser-h 17917736882](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156786/artifacts/17917736882) · intento **1** · SUCCESS · rama `main` · checkout `86859222fdcfe58c66b54b44ae50ab36527c60f5` · SHA-256 `6b0373a61e2b99cac3402e46e91da87e8ad7c0397d9c7676ceafb2bc054f4a8c`.
- Run Validate and build Academia PAA PHUMA [51961156786](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156786): SUCCESS, intento 1, evento `push`; jobs browser-adm `160654507245` y validate `160654507719`, en éxito. [Artefacto m0-verification 17916669952](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156786/artifacts/17916669952) · SHA-256 `864b35921143c25789cdfcf7739cf8349bbf75085068eb9c14fd7466d462467b`. [Artefacto adm-r184-proportions-published-browser-h 17917417162](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156786/artifacts/17917417162) · SHA-256 `0bf4ddda6f0a129c55864155b04825411b073c7c1c3569b8be5c32fb9d25a348`.
- [Run Auditoría STEM horaria 51961156959 / job stem05 160654507900](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156959/job/160654507900) / [artefacto stem05-criterion-impact 17917111311](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156959/artifacts/17917111311) · intento 1 · SUCCESS · evento `push` · jobs test `160654508093` y audit `160654560729`; ejecuta 61 pruebas y publica la observación local STEM-12 · SHA-256 `b3f08140bb5fd7c255b3a768c4f90ec8356f2eae35243e2df75016a94aa31157`.
- [Run Auditoría STEM horaria 51961283413 / job test 160654919203](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961283413/job/160654919203) · intento 1 · SUCCESS · evento `schedule` · job stem05 omitido y audit `160655050654`; sin artefactos.
- [Run R54 bilateral visible screen 51961156801 / job compare 160654507363](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156801/job/160654507363) / [artefacto r54-bilateral-screen 17916977721](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51961156801/artifacts/17916977721) · intento 1 · SUCCESS · SHA-256 `43ca02c586631b99152c7eef2bdd250b9259eb05d98a39f932a736bfcdd042b9`.
- [Run Revisión docente - GitHub Pages 51962384119](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51962384119) · SUCCESS · evento `workflow_run` sobre `8685922`; jobs build `160658360201` y deploy `160658911515`; [artefacto github-pages 17916954094](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51962384119/artifacts/17916954094) · SHA-256 `936adc129bd178714b503bb90e2e8c5c1262ec977cd14cf38163f062a5dceac9`.
- Estos recibos documentan CI sobre el commit que anota los recibos en ficha; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE y `DEPENDENCY_GRAPH_INCOMPLETE` continúa.

## Recibos E1 del commit que anota los recibos del commit de anotación (2026-12-26)

- Recibo E1: [Run 51964110290 / job browser-adm 160663807713](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290/job/160663807713) / [artefacto adm-r146-published-browser-h 17918387798](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290/artifacts/17918387798) · intento **1** · SUCCESS · rama `main` · checkout `5a70f544aefbc2f96fb58abed5b161b8b67a8e0e` · SHA-256 `5a87e0bff4a805ad664daef286313c80c5629370b1e40951083b4445993f7a17`.
- Run Validate and build Academia PAA PHUMA [51964110290](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290): SUCCESS, intento 1, evento `push`; jobs browser-adm `160663807713` y validate `160663807969`, en éxito. [Artefacto m0-verification 17917748738](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290/artifacts/17917748738) · SHA-256 `ec6c60df7a06ae50fe9223b99134a18a2f87ae20742ffa2af662e5efb897b12f`. [Artefacto adm-r184-proportions-published-browser-h 17918108622](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290/artifacts/17918108622) · SHA-256 `6e5fc45194a7b229d5ef68f6934170716a118e7559f09ff88e04fde7924a1e5a`. [Artefacto adm-cell-partial-publication 17918238394](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110290/artifacts/17918238394) · SHA-256 `3033ddf7f92aa6d001617a9470dcac4caafb16ac11f3682a30f789fcbb096015`.
- [Run Auditoría STEM horaria 51964110296 / job stem05 160663808234](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110296/job/160663808234) / [artefacto stem05-criterion-impact 17918362347](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110296/artifacts/17918362347) · intento 1 · SUCCESS · evento `push` · jobs test `160663807930` y audit `160663870925`; ejecuta 61 pruebas y publica la observación local STEM-12 · SHA-256 `acd51cf604fdeb6d1d53f0f915ba7a2cf6dfd6c5a9312de751867fa5ad554a48`.
- [Run R54 bilateral visible screen 51964110341 / job compare 160663808506](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110341/job/160663808506) / [artefacto r54-bilateral-screen 17918520967](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51964110341/artifacts/17918520967) · intento 1 · SUCCESS · SHA-256 `0e2a097fd1c4802c89beeec6ed427a7f73654fa216716afc50cc9575620944de`.
- [Run Revisión docente - GitHub Pages 51965136419](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51965136419) · SUCCESS · evento `workflow_run` sobre `5a70f54`; jobs build `160667032803` y deploy `160667550449`; [artefacto github-pages 17917773882](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51965136419/artifacts/17917773882) · SHA-256 `9af342b4d3f0ccde804121e77e28c98a009e6555fde4f5efbb8b03447d42a03a`.
- Estos recibos documentan CI sobre el commit que anota los recibos del commit de anotación; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE y `DEPENDENCY_GRAPH_INCOMPLETE` continúa.

## Recibos E1 del commit que anota los recibos de anotación (2026-12-26)

- Recibo E1: [Run 51966477255 / job browser-adm 160671280725](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255/job/160671280725) / [artefacto adm-r146-published-browser-h 17919382538](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255/artifacts/17919382538) · intento **1** · SUCCESS · rama `main` · checkout `d80876e66e8be0215c9f33b80e849d827b5ba200` · SHA-256 `c49170142b4a3cfc7f8a92e66f4cf6ab67a330c5d3edc67baf81b18d0516791d`.
- Run Validate and build Academia PAA PHUMA [51966477255](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255): SUCCESS, intento 1, evento `push`; jobs validate `160671280509` y browser-adm `160671280725`, en éxito. [Artefacto m0-verification 17919580177](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255/artifacts/17919580177) · SHA-256 `17c2e052fa713ac6f32c3eb7f86115f70769b784cdf81a9a090e01fd28656466`. [Artefacto adm-r184-proportions-published-browser-h 17919682319](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255/artifacts/17919682319) · SHA-256 `33470c1964314ce89449f85e4ac06a059dde57ccb0589c45715af95bd9e030ab`. [Artefacto adm-cell-partial-publication 17919517142](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477255/artifacts/17919517142) · SHA-256 `4a1a425a7fd8bfc371f9590fd9e7745d2786b949524986daca64f08576892543`.
- [Run Auditoría STEM horaria 51966477144 / job stem05 160671280077](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477144/job/160671280077) / [artefacto stem05-criterion-impact 17918214032](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477144/artifacts/17918214032) · intento 1 · SUCCESS · evento `push` · jobs test `160671279790` y audit `160671366309`; ejecuta 61 pruebas y publica la observación local STEM-12 · SHA-256 `412ecf8cfbb11766d670675c04389661c41dd3dee54c6a56884accdeb28454c4`.
- [Run R54 bilateral visible screen 51966477212 / job compare 160671279818](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477212/job/160671279818) / [artefacto r54-bilateral-screen 17919510854](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51966477212/artifacts/17919510854) · intento 1 · SUCCESS · SHA-256 `ed84cba49029f82a190bbff2e594ccb1158c0363fb4e5cdf433721216bc13089`.
- [Run Revisión docente - GitHub Pages 51967664169](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51967664169) · SUCCESS · evento `workflow_run` sobre `d80876e`; jobs build `160675076745` y deploy `160675685633`; [artefacto github-pages 17919517451](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51967664169/artifacts/17919517451) · SHA-256 `7d5bcd24ec889f3c55998c84f3897709b79546b69914edea7f2afd49797f2fcf`.
- Estos recibos documentan CI sobre el commit que anota los recibos de anotación; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE y `DEPENDENCY_GRAPH_INCOMPLETE` continúa.

## 4. Hallazgos

| ID | Hallazgo | Evidencia / límite | Estado |
|---|---|---|---|
| H12-01 | Aislamiento de cohortes por plan exacto | `checkIsolation()` exige unicidad de lane/file/script/port, el plan esperado y el puerto 4173 para R88; falla antes de borrar reportes o lanzar hijos. | OBSERVADO |
| H12-02 | Lock de salida y puerto exclusivo | `withOutputLock()` rechaza invocaciones concurrentes con `EEXIST` y libera en `finally`; `checkPort()` detecta puerto ocupado (`EADDRINUSE`) antes de lanzar el hijo. | OBSERVADO |
| H12-03 | Identidad y recibo ligados al checkout/run | `expectedCohort()` usa 50 IDs reales y hash de contenido; `validateCohortReport()` ata checkout, run, autoridad sin PASS, 8 checks por ID y 400 recorridos; las pruebas rechazan ID ajeno/duplicado, hash obsoleto, check ausente y `PASS_SEMANTIC`. | OBSERVADO |
| H12-04 | Trabajadores acotados y agregador fail-closed | Dos trabajadores con cola compartida; `checkResults()` rechaza errores, lane faltante, duplicado y cobertura distinta de 400. La prueba cubre trabajador fallido y partición faltante. | OBSERVADO |
| H12-05 | Paralelismo del job browser-adm | R146 y R184 se ejecutan en paralelo si `nproc >= 4` con fallback serial; los artefactos del run del corte son disjuntos por recorrido (adm-r88/r92/r94/r121/r146/r184 y cell-partial-publication). | OBSERVADO |
| H12-06 | Invocación en CI de la suite nativa | `npm test` (`node --test tests/*.test.js`) se ejecuta dentro de `npm run qa:m0` en el job `validate`; `deploy.yml` ejecuta `node scripts/run-adm-browser-cohorts.mjs` en `browser-adm`. | OBSERVADO |
| H12-07 | Recuperación de solo particiones compatibles pendientes | Cada invocación del agregador elimina y reejecuta las tres cohortes; no reutiliza recibos compatibles de una ejecución parcial previa. No oculta particiones, pero repite trabajo. | LIMITACIÓN ABIERTA |
| H12-08 | El job browser-adm ejecuta siempre las cohortes base | Solo los controles de Célula se condicionan por `cell_scope`; R98/R146/R184 y demás recorridos corren en todo push/PR. Cobertura amplia conservada; coste sin medir. | OBSERVADO / LIMITACIÓN |
| H12-09 | Grafo de dependencias incompleto | `criterion-impact.mjs` declara `graph_complete: false` y superset conservador; el observador reporta `DEPENDENCY_GRAPH_INCOMPLETE` y REUSE selectivo permanece bloqueado. | SALVAGUARDA ACTIVA |
| H12-10 | Medición de tiempo de pared, runner acumulado, cola e inestabilidad | No hay ventanas comparables medidas; la matriz histórica registra `wall_savings: UNKNOWN`. La observación no mide coste ni tiempo. | NO VERIFICADO / UNKNOWN |
| H12-11 | Drift E1/E2 | El recibo histórico es de `5b6b2578`; los blobs actuales de `deploy.yml` y del agregador no se verifican con ese recibo. El recibo del corte es sobre `f891859`; renovar E1 en cada sucesor que cambie instrumentos. | REVALIDACIÓN PENDIENTE |

## 5. Limitaciones

- El observador es estático: verifica marcadores, estructura y pruebas, no ejecuta navegadores ni el agregador.
- No se midieron tiempo de pared, runner acumulado, cola ni inestabilidad.
- La recuperación selectiva de particiones pendientes no está implementada; cada ejecución repite las tres cohortes.
- El job browser-adm no selecciona cohortes por impacto; conserva cobertura amplia.
- El grafo de dependencias 7.11 sigue incompleto (`graph_complete: false`) y bloquea REUSE selectivo.
- El recibo histórico no verifica los blobs de main; la CI del corte documenta la ejecución, no el consumo de producto ni publicación.
- No se acredita estabilidad mediante repeticiones comparables.

## 6. Recomendaciones y estado

| Recomendación | Estado |
|---|---|
| Incorporar STEM-12 a `stem_audit.py`, contrastar aislamiento, lock, trabajadores, agregador, recibo y pruebas nativas. | CORREGIDA_CANDIDATA; observación local sin ausencias; pendiente CI del commit que la publica |
| Verificar en el auditor la invocación real (`qa:m0` → `npm test` y `run-adm-browser-cohorts.mjs` en deploy). | CORREGIDA_CANDIDATA; observación local y CI del corte conformes (run 51954162326) |
| Renovar E1 sobre el HEAD sucesor cuando cambien los instrumentos. | PARCIAL: recibos del corte sobre `f891859` (run 51954162267, browser-adm 160632588142, artefactos r88/r92/r94/r121/r146/r184), del observador `5ecc5b3` (run 51959914889) y del commit de anotación `8685922` (run 51961156786), del commit que anota esos recibos `5a70f54` (run 51964110290) y del commit que anota los recibos de anotación `d80876e` (run 51966477255); los recibos del nuevo commit de publicación quedan pendientes de CI |
| Mantener fallback serial si `nproc < 4` y salvaguarda de grafo incompleto. | VIGENTE COMO LÍMITE; observador reporta `DEPENDENCY_GRAPH_INCOMPLETE` |
| Añadir recuperación de solo particiones compatibles pendientes sin reutilizar recibos ajenos. | PENDIENTE |
| Medir tiempo de pared, runner acumulado, cola e inestabilidad en ventanas comparables. | PENDIENTE |
| Completar la partición de dependencias 7.11 por criterio si se pretende REUSE selectivo. | ABIERTA; fuera de STEM-12 |

## Conformidad operativa transversal

- **STEM v2.2:** el mecanismo corresponde a STEM-12 y sus prerrequisitos STEM-02/04/06/07. El agregador conserva resultados individuales, no oculta fallos ni particiones faltantes y no adjudica semánticamente. No se dictaminan mecanismos posteriores.
- **ADM v2.2:** las cohortes de navegador no sustituyen A–H, B VERIFIED, C09 ni la decisión individual por ID. Se conserva la exclusividad de los bancos y no se transfieren reactivos, claves, PASS o aceptación desde Play. La publicación continúa bajo GitHub Pages y gates nativos.
- **UNI v6.1:** solo se toma como referencia de interoperabilidad técnica; no se importan currículos, aprobaciones humanas, laboratorios ni criterios de aceptación universitarios a ADM.
- **SCI v2.2:** no se trasladan cuotas de runners, umbrales, matrices, gates científicos ni PASS de Lite/Plus. La reutilización técnica exige evidencia y autoridad ADM propias.

## 7. Instrumentación, continuidad y dictamen

Auditor nativo: `.github/scripts/stem_audit.py`; pruebas: `.github/scripts/test_stem_audit.py`; workflow: `.github/workflows/stem-audit.yml`. El observador ampliado contrasta aislamiento de cohortes, lock de salida, trabajadores acotados, agregador fail-closed, vínculo de recibo, pruebas nativas, invocación en CI y guarda sin PASS. Su salida se incorpora al cuerpo principal del auditor junto a STEM-02..11. La señal `DEPENDENCY_GRAPH_INCOMPLETE` conserva la limitación.

**Dictamen STEM-12 PAA:** implementación estructural observada en el alcance de los instrumentos nativos; vigencia E1/E2 **REVALIDACIÓN PENDIENTE**; aceptación del producto **NO CONCEDIDA**. Próxima acción: medir tiempo de pared, runner, cola e inestabilidad en ventanas comparables y añadir recuperación selectiva de particiones compatibles pendientes, sin habilitar REUSE selectivo.

## Observación local STEM-12 (2026-12-26)

Implementación observada: **True**. Vigencia de evidencia: **REVALIDACION_PENDIENTE**. Aceptación de producto: **NOT_GRANTED**. Hallazgo local: `DEPENDENCY_GRAPH_INCOMPLETE` (snapshot conservador incompleto; REUSE selectivo permanece bloqueado). No se reportan ausencias de aislamiento de cohortes, lock de salida, trabajadores acotados, agregador fail-closed, vínculo de recibo, pruebas nativas, invocación CI ni guarda sin PASS. Esta observación es estática: no ejecuta navegadores, no mide tiempo de pared ni coste y no concede PASS ni REUSE. La misma observación se ejecutó en CI (run 51959914965, job audit 160650676232, éxito).

<!-- stem-sync:v1 -->
## Sincronización documental · AA-12

- [Informe transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) · 2026-12-24T01:10:18.672433+00:00 · artefacto 17724688023
- Implementación en ese corte · PARCIAL · vigencia · PARCIAL
- SHA observado · `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`
- [Fuente nativa](https://github.com/c2melendez/academia-paa-phuma/blob/main/qa/certification/stem-adm-matrix-2026-12-16.json) · Índice ADM · IMPLEMENTADO / VIGENTE · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.
- Huella de la entrada local · `aa337d78f6c5131ffe47c01f27c2160d10dd7db1e67c3ccf9ba2917e34c0122c`
- Acción del informe · Aislar cohorts y salidas sin ocultar fallos

Lectura documental. Contrastar con la revisión actual. No otorga aceptación, PASS ni REUSE. Registrar los hallazgos fuera de este bloque.
<!-- /stem-sync:v1 -->

### Continuidad ADM · AA-12 · 26-dic-2026 · 6f25dca3

[Índice y checkpoint](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_6f25dca3 · STEM y ADM v2.2. [Corte transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) anterior al consumidor. Se conserva el dictamen histórico y cada pendiente. Sin nueva aceptación ni reutilización.

**Próxima acción** 26-dic-2026 · AA-12 · main 6f25dca3 · REVIEW. Δ 0. Preserve bounded workers and isolate sessions/output; measure cost only with comparable native windows.


### ADM · AA-12 · 26-dic-2026 · e437e25d

[Auditor de entrada](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909184667) · 15 metadatos verificados, 6 huellas verificadas y 0 filas REVIEW. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_e437e25d. STEM/ADM v2.2. 7.11 conservador. Coordinador PARCIAL, vigencia PARCIAL en 61dd71f6. Se conserva el historial local. Sin nueva aceptación.

**Próxima acción** 26-dic-2026 · AA-12 · main e437e25d · REVIEW. Δ 0 cierres. Preserve bounded workers and isolate sessions/output; measure cost only with comparable native windows.

### AA-12 · 26-dic-2026 · cd28e98e

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52047014248/job/160928975805) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_cd28e98e. Tras #397, 15 metadatos y 6 huellas verificadas, 0 filas REVIEW. Sin cambio de implementación. Conservar pendiente y acción del corte anterior. Δ 0 cierres. Sin PASS ni REUSE.

### AA-12 · verificación tras integración · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933567460) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_38b12cdc · 15 metadatos y 6 huellas verificadas, 0 filas REVIEW. Sin nuevos cierres, PASS ni REUSE.

**Próxima acción** AA-12 · 38b12cdc · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.

### AA-12 · 28 dic 2026 · conciliación por partición

STEM y ADM v2.2 · [main 6341a3ef](https://github.com/c2melendez/academia-paa-phuma/commit/6341a3efb61b000405390ef67ba3f1e57c3b997f) · [Trabajo de navegador](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/job/161510608273) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · `stem12_browser`.

R98 conserva 400 recorridos en tres cohortes. R146 (Operaciones R128) y R184 añaden 1.200 cada uno. Se conservan los dos trabajadores, puertos disjuntos y la barrera previa a la siguiente mutación. [adm-r146-published-browser-h](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/artifacts/18023472105) · [adm-r184-proportions-published-browser-h](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/artifacts/18023168859) · [adm-r94-browser-h](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/artifacts/18023023116) · [adm-r88-browser-h](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/artifacts/18022608646) · [adm-r92-browser-h](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52228497674/artifacts/18022189555).

H12-07/08/11 · CORREGIDA_CANDIDATA para recuperación de evidencia. El auditor comprueba 14 huellas de fuente, digest del ZIP, particiones, resultados y aserciones. Ejecutar `python3 .github/scripts/stem_audit.py --stem12-dir DIRECTORIO` con ZIP nombrados por ID. Si falta un archivo, recuperar solo el indicado del mismo intento. Una colisión o un trabajador fallido impiden confirmar la unión. Las campañas mantienen sus controles completos.

H12-09/10 · Pendiente. Grafo incompleto. Mantener revisión amplia 7.11 y CAS. Sin ventanas de coste comparables, sin ahorro atribuido ni PASS ni REUSE. [Recibo previo](https://github.com/c2melendez/Academia_Play/actions/runs/52232090752/artifacts/18025550170) parcial. Verificar el sucesor con STEM-02/04/06/07 y conservar los hallazgos históricos.

### Lectura crítica · M1 · STEM-12

28 dic 2026 · ADM AA · main bb7d47a81d95c1de9d2c01c24f6f7b9fa60cece3 · ADM/STEM 2.2 · 7.11 REVIEW. H11-10 / H14-03 / H15-03. 61 originales examinados como inventario. 27 tablas de origen reformuladas en Estudio, 123 casos adicionales y 27 reservas propias. 354 pruebas de clave ausente o duplicada. 708 elecciones y 27 respuestas con devolución diferida por ancho. Revisar recurrencias de plantilla, F y G antes de integrar el selector. Prueba local en Chromium a 1365 y 390 px. node --test tests/adm-lc-bank.test.js && python scripts/audit-lc-preview.py <Pages-18117968129> <Chromium>. C09 abierto. Sin PASS, REUSE ni aprobación docente. Falta E1 integrado y proyección de stem_sync. [Recibo lc_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-12 · seguimiento M1**

29 dic 2026 · ADM AA · main e3b1338c1d5bcade73ead9f717681b9c2b273e25 · adm/ih-m1-e3b1338c · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Independencia. H11-10 recurrente. Solo 9 ID técnicos en la cola. IH-01–03. tests/adm-ih-bank.test.js y proyección local de 150 prácticas + 12 exclusivas sin examen global. Corregida colisión de fichas. 369 pruebas aptas, 5 omitidas. Verificar H y E1. SAC sin ventana IH comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ih_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM STEM-12 · 7.11 REVIEW_FULL_NATIVE_SCOPE · [513bec60](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52578612489) · H11-10 · PAA #435 integrado, CI 52576659578, build 162689308208 y deploy 162690714467 SUCCESS. Marcador 513bec60 exacto, artefacto 18166869994. 150 + 12 en REVIEW_DOCENTE, 648 recorridos por superficie, claves alteradas rechazadas. Esperar RDG_READY en Play #633 antes de adjudicar y conciliar C09. H15-03 · MEASURE_AND_CONTINUE. Sin ventana SAC IH equivalente. La acción REVIEW_CURRENT_PAGES de NATURALES-01/SIM queda separada. Coste, ahorro y horas activas desconocidos. Sin PASS nuevo. Proyección pendiente por identidad UNI en 18156969371. Coordinador debe distinguir curriculum/mm110 de main. [Recibo ih_followup_513bec60](../certification/stem-adm-matrix-2026-12-16.json).


29 dic 2026 · ADM AA · c2melendez/academia-paa-phuma main 8836bb56feb08fafd48bc3fd71de4c643f1f5ed4 · adm/run-20261229-independencia-c09 · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. Independencia, 150 Estudio + 12 Simulacro. 7.11 RUN por corrección IH-02 y cambio de admisión. CI 52588552169, Pages 52590469492, marcador exacto. De 0 a 162 decisiones individuales propuestas tras cotejo de huellas. Examen global inactivo. Integración, cola posterior y nueva publicación pendientes de verificación. Docente pendiente y sin validación empírica. Evidencia qa/certification/evidence/ADM-SOCIALES-01-ih-c09-pages-e1.json, pruebas tests/adm-ih-c09.test.js. SAC MEASURE_AND_CONTINUE sin ventana equivalente de consumidor y coordinador. Tiempo activo, tasa neta y coste UNKNOWN. Contract QA 52398595690, artefacto 18156969371, 75 pares. Proyección pendiente: UNI declara el SHA del coordinador en vez de curriculum/mm110. Corregir en el coordinador y repetir stem_sync.py con recibo compatible. Conservar controles amplios y revalidar por impacto.


### 2026-12-29 · STEM-12 · [Conectores M1](../certification/stem-adm-matrix-2026-12-16.json) · cn_m1

PAA · 150 Estudio y 18 Simulacro · 84110560cac7e7f15cec08c2749bb479f04e45e1 main · ADM y STEM v2.2. CN-AA-01 · cuatro entradas de origen insuficientes, reemplazo por cohorte exclusiva 50+6 por nivel. Corrección candidata. CN-H-01 · 8411056 contabilizaba 150 de Estudio de menos pese a observar los 168 ID. Se corrige el total de H sin cambiar bancos y se exige repetir la prueba completa. qa/certification/cn-bank.mjs · scripts/publish-cn-pages.mjs · scripts/audit-teacher-pages.py. 7.11 REVIEW por contenido nuevo. H11-10 y H14-03 abiertos hasta contrastar linaje, controles negativos y Pages por ID. H15-03 MEASURE_AND_CONTINUE, cero altas acreditadas en la ventana inicial. Sin serie del coordinador para esta cohorte. contract QA 52398595690 a otra revisión. Proyección programada pendiente. Sin dictamen ni H físico.

### 2026-12-29 · STEM-12 · Conectores M2

29 dic 2026 · ADM AA · Conectores · c2melendez/academia-paa-phuma main 03580d6f21b5a77abbcd951057244207f55ece82 · ADM/STEM v2.2 · H11-10/H14-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. CN-AA-01 y CN-H-01 · 150 Estudio y 18 Simulacro. 50 y 6 por nivel. 504 claves falsas, permutaciones y dos soluciones, 672 recorridos por superficie. Formas 2/1/1/1/1. Cursor y 64 dependencias cotejados, alerta de NATURALES-01/SIM separada. CI 52619005701, Pages 52620474526, artefacto 18186906557. E1 individual. Examen global deshabilitado. Dictamen docente y H físico pendientes. Revalidar integración, cola y publicación del sucesor ante cambio de contenido, fuente, contrato, índice, interfaz u oráculo. H15-03 · SAC sin tendencia comparable. Ventana local desde el push del contenido hasta el cotejo bilateral. Coste, tiempo activo y ahorro desconocidos. Coordinador 52398595690 intento 2, sin ventana conjunta. Proyección pendiente por identidad de UNI. STEM-05 · 18156969371 tiene 40+35 pares únicos pero las 15 celdas UNI indican 0a59a638 en vez de fdc7677b. stem_sync.py rechazó la matriz y se conservó la anterior. 11 pruebas del sincronizador. Solicitar al coordinador corregir la identidad del consumidor y proyectar un recibo válido. SIM requiere revisión de scripts/qa-module.mjs. Sin transferencia de vigencia. [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [E1](../../qa/certification/evidence/ADM-ESPANOL-03-cn-c09-pages-e1.json) · [Control](../../tests/adm-cn-c09.test.js).

**Hallazgo · STEM-12 · seguimiento M1**

29 dic 2026 · ADM AA · main 46c3fce4341c690e9f1203e6baaf8e13aae72c51 · adm/co-m1-46c3fce4 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. Cinco registros técnicos en la cola. Se generaron 150 prácticas y 27 plazas exclusivas. tests/adm-co-bank.test.js valida soluciones desde el contexto. Prueba local del selector hasta el agotamiento en tres niveles. Falta H y contraste con Play. SAC sin ventana CO comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo co_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-12 · seguimiento M2**

29 dic 2026 · ADM AA · main f24359537fe496c0ff0500b0e72a90cd1b713f6b · adm/co-m2-f2435953 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. 150 de Estudio y 27 de Simulacro. 177 claves mutadas y 177 inversiones, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52656129654 y Pages 52657619189, marcador y 177 huellas de f24359537fe496c0ff0500b0e72a90cd1b713f6b. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana CO comparable, MEASURE_AND_CONTINUE. Sin tasa activa ni coste comparables. Sin aprobación docente ni empírica. Proyección programada pendiente. Corte transversal #52656953686, 75 pares. Conciliación REVIEW. PAA M1, 0 fallos en 5 ejecuciones observadas. Revisar STEM-01 y la compatibilidad de scripts/qa-module.mjs. La medición de 177 ID sustituye el sondeo inicial de cinco legados. Sin transferir vigencia. Reconciliar con el siguiente corte del coordinador. [Recibo co_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-co-c09.test.js).

**Hallazgo · STEM-12 · seguimiento M1**

29 dic 2026 · ADM AA · main 9ab39884a4430ae426d41ad1e89eb387d4d7a0bf · adm/bm-m1-9ab39884 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Biomoléculas. Tres familias con 50 prácticas y 6 reservas por nivel. tests/adm-bm-bank.test.js verifica 168 inversiones y 168 claves mutadas. Se aísla el alcance histórico. Sin habilitar el examen. SAC sin ventana BM comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo bm_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM AA · af3b0e16de68d2e5259dccbf0588a3abd700bd00 · H11-10/H14-03/H15-03 · BM-01. La masa era decorativa. Ahora se comparan dos indicios. Invertir mayor/menor invalida la clave. 56 básicos y 12 exclusivas de otros niveles con valores exclusivos. Revalidar H y marcador. Prueba tests/adm-bm-bank.test.js. 7.11 REVIEW_FULL_NATIVE_SCOPE. Candidata, sin altas. QA 18210667304 bilateral REVIEW, SIM anterior. SAC MEASURE_AND_CONTINUE, horas, coste y ahorro desconocidos. Proyección pendiente. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)

29 dic 2026 · ADM AA · adm/bm-m2-b91cd61f sobre b91cd61f3eec0160ef638a81421cf09425185067 · ADM y STEM v2.2 · H11-10/H14-03/H15-03 · Biomoléculas. 7.11 REVIEW_FULL_NATIVE_SCOPE. Estudio 150 y Simulacro 18. PF de formato en p. 30, alcance limitado. Rechazo de permutación sin corregir clave, deriva de cuota, marcador e ID. CI 52683381447 y Pages 52684440863 coinciden. Cola 168 → 0 al integrar. MEASURE_AND_CONTINUE hasta la adjudicación, tiempo activo, ahorro y coste desconocidos. Proyección automática pendiente. Mantener examen inactivo y separar la evaluación humana. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)


### STEM-12 · [Promedios · av_m1](../certification/stem-adm-matrix-2026-12-16.json)

30 dic 2026 · ADM PAA · adm/averages-m1-f9ba8b97 · 00552b232cad90e7dc53956cc163c7539a826449 · ADM y STEM v2.2. AV-AA-01 · 54 originales insuficientes. Se proyectan 150 prácticas y 12 exclusivas por ID en Pages. tests/adm-av-bank.test.js · mutaciones y exclusividad. scripts/audit-teacher-pages.py · 648 rutas por superficie. Mantener examen global deshabilitado. 7.11 REVIEW por nueva ruta. H11-10/H14-03 requieren CI, marcador y conciliación E1 por ID. H15-03 MEASURE_AND_CONTINUE, sin serie coordinada equivalente. Contract QA 52696253493 sobre main f9ba8b97550657b785e1b62474d3b6019d6e2453, sin trasladar vigencia a PR. Pruebas de deriva y compatibilidad en .github/scripts. Candidato sin dictamen, proyección automática pendiente.


[av_g_repair](../certification/stem-adm-matrix-2026-12-16.json) · 30 dic 2026 · ADM AA · adm/averages-m1-f9ba8b97 · ac30da4ec84694928b36aedccb6a97d845059084 · ADM/STEM v2.2 · AV-G-01. La comparación textual omitía nueve muestras ponderadas de Juegos coincidentes con Estudio avanzado. Conservar ID 10,12,14,16,31,33,34,36,38 y sustituir tamaños y valores. Revisión 7.11 por impacto · pruebas adm-av-bank.test.js con permutación y recálculo independiente. 612 firmas de datos distintas. Sin cambio de cupo, E1 pendiente. H11-10 y H14-03 abiertos hasta verificar Pages. H15-03 sin ahorro inferido.


### 2026-12-30 · STEM-12 · [Promedios E1](../certification/stem-adm-matrix-2026-12-16.json) · av_c09_e1

AA · Promedios · 30 dic 2026 · main c8bd80a123657f003f0342d25380ac1df4920a79 · ADM y STEM v2.2. AV-AA-01 · 54 antecedentes separados. 150 de Estudio y 12 exclusivos de Simulacro. 648 recorridos por superficie. E1 en Pages, ejecución 52703693803 y CI 52702378573. 7.11 REVIEW por contenido sustituido. tests/adm-av-c09.test.js · public-c09.mjs. H11-10 y H14-03 · cotejar integración y marcador sucesor. H15-03 · MEASURE_AND_CONTINUE en ventana inicial, sin serie equivalente del coordinador ni ahorro inferido. Sin aprobación docente ni H físico. Proyección automática pendiente.


### 2026-12-30 · STEM-12 · [Probabilidad m1](../certification/stem-adm-matrix-2026-12-16.json) · pb_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main cd329eaaace1430382088eb916d3b38c2a2b5410 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.

30 dic 2026 · PB-04-01 · PR 447, ejecución 52766475467, revisión 446a39d. publish-pb-pages.mjs compartía la caché de importación ?av con Promedios. Fallo reproducido al precargar questionBank.js y contractualPublished.js. Con ?pb se proyectan 150+15 y se agotan sin repetición los tres niveles. Verificar el orden completo en CI y Pages. Sin cambio de reactivos.


### 2026-12-30 · STEM-12 · [Probabilidad e1](../certification/stem-adm-matrix-2026-12-16.json) · pb_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 499e005051c4a5d9192379b0b8303a6d6a867c33 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente. SAC CONTINUE · 165 decisiones en recibo local. CI 52768668711 y Pages 52770169481 verificados. PB-04-01 · verificados en Pages la caché independiente y el selector completo tras el fallo de 52766475467.


### 2026-12-30 · STEM-12 · [Dispersión de datos m1](../certification/stem-adm-matrix-2026-12-16.json) · dd_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 33110efcee78dd5db5dbdc76f861bf7335878825 · ADM y STEM v2.2 · Dispersión de datos · PHUMA pp. 7, 57 y 59, calibración limitada. DD-G-02 · 4 antecedentes de alcance parcial. Separarlos del selector publicado. Proyección de 50+8 por nivel. PB-04-01 · caché ?dd verificada con ?pb precargada. DD-05-01 · Verificar cambios en archivos compartidos con Probabilidad mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.


### Dispersión de datos · STEM-12 · E1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f9d0f6b00288b4d6b7b3b25e704a3988bafa966e · ADM y STEM v2.2 · Dispersión de datos. PHUMA pp. 7, 57 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. DD-G-02 · sustitución verificada de los cuatro antecedentes. 50+8 por nivel, 696 recorridos por superficie en 163395052890. Exclusivas 2/2/2/1/1. PB-04-01 · conservar el aislamiento de importaciones. DD-05-01 · sucesión exacta de huellas y mutantes de recibo. 0 → 174 decisiones A–H por ID, B por distancias entre pares. CI 52786904724, Pages 52788417133, marcador exacto. Comparación bilateral de 624 estímulos. Integración E1 por verificar. Dictamen docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · CONTINUE en ventana local de CI a adjudicación. Contract QA 52788644770, matriz 18256167891, 40+35 pares. SIM en revisión de contrato. Coordinador 18255453522 sin miembros comparables. Tiempo activo, coste y ahorro desconocidos. Conservar historial, comprobar cola y Pages tras integración. Proyección programada pendiente, sin autorización de REUSE ni PASS de mecanismo.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-dd-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-dd-c09.test.js


### Tablas y gráficas · STEM-12 · tg_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main a821419cea61610a55f3f6c2d44b8c5dccd5d75c · ADM y STEM v2.2 · Tablas y gráficas. Guía PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor, interfaz, contenido y oráculo. TG-G-02 · cinco antecedentes de alcance parcial. Selector aislado para 50 prácticas y siete reservas por nivel. Mutación de 513 claves y contraste con Dispersión. DD-05-01 · sucesión exacta de huellas compartidas, probar mutaciones y conservar los 17 cierres. Primera proyección para revisión. Sin dictamen. Comprobar marcador, CI, rutas y claves antes de E1. Docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52799716937, matriz 18260403639, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. SAC del coordinador en Operaciones, sin ventana comparable. Coste, tiempo activo y ahorro desconocidos. Sin PASS ni REUSE de mecanismo. Proyección de fichas programada pendiente.

[Fuente](../../qa/certification/tg-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main ab079cfe0dd1759ca5124fa119c466c8e98c6f8b · ADM y STEM v2.2 · Tablas y gráficas. PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10 · 150 Estudio y 21 Simulacro. 7 exclusivas por nivel, formas 1/1/1/2/2. TG_PAGES_H · 684 recorridos por superficie, 171 huellas, claves y explicaciones contrastadas con Pages. Oráculo por diferencias entre columnas y tres mutantes por ID. H14-03 · tres objetivos y transferencia sin pistas. A–H individual 0 → 171. CI 52818967854, Pages 52820540750, marcador exacto. C09 bilateral 621 ID. E1 pendiente de integración y relectura de cola. Examen global desactivado. Docente pendiente, sin prueba física ni empírica. H15-03 · CONTINUE local desde CI hasta adjudicación. Contract QA 52819303106, 18269458478 (40+35). AP interoperable, SIM en revisión. Reconciliación REVIEW. Vigencia pendiente STEM-01 y 04 en ese corte. Muestra 18269662879 de cinco ejecuciones por consumidor (4251 s Play, 2909 s PAA) sin equivalencia de cohorte. Tiempo activo, coste y ahorro desconocidos. Conservar historial. Verificar proyección programada y Pages tras integración. Sin PASS de mecanismo. H15-03 · 150 decisiones de Estudio, 21 de Simulacro, 0 pendientes locales. Las exclusivas necesitan proyectarse en el sucesor y comprobar su admisión.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-tg-c09-pages-e1.json) · [Índice y continuidad](../../qa/certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-tg-c09.test.js

**Hallazgo · STEM-12 · Potencias m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 8868946851a28199d126fca792a8ab721c33abe7 · adm/pt-m1-88689468 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-12 · Potencias e1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 0a5f2ccf4b231d341cc13ed28aa604e0b634ac8d · adm/pt-e1-0a5f2ccf · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-12 · MCD y MCM m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 71c4db3291e8db4739778996e31618562edb453f · adm/mc-m1-71c4db32 · 7.11 REVIEW_FULL_NATIVE_SCOPE · MCD y MCM. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52846082559/18280510732). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mc_m1](../certification/stem-adm-matrix-2026-12-16.json).
