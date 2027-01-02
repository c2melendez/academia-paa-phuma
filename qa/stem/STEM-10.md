# STEM-10 — Selección de regresión por impacto · ADM PAA-PHUMA

**Corte de código:** 2026-12-24 · **Rama:** `main` · **Checkout E2 observado:** `f60865b721618d73792549755c48fcaff1a0519a`. La tabla de 29 rutas refleja los blobs actuales del grafo A–H; los archivos auxiliares del selector STEM-10 se registran aparte y no se incorporan a ese contrato.  
**Estado heredado de la matriz nativa:** IMPLEMENTADO — VIGENTE para el alcance histórico de selección por criterio probado en la versión anterior. **Estado ampliado actual:** REVALIDACIÓN PENDIENTE; el grafo de dependencias A–H sigue siendo un superset conservador incompleto.  
**Autoridad:** STEM v2.2 §12 STEM-10 y perfil ADM v2.2. Esta ficha no concede PASS de producto, adjudicación, publicación ni permiso para omitir CI.

## Índice y planificador 7.11

La matriz nativa `qa/certification/stem-adm-matrix-2026-12-16.json` conserva el cierre heredado `IMPLEMENTADO — VIGENTE` para el alcance exacto que se verificó entonces. Se conserva ese antecedente; no se transfiere automáticamente a la extensión actual ni se revoca como si fuera una regresión.

El planificador actual `qa/certification/criterion-impact.mjs`:

- liga los recibos por criterio a bytes de fuente reales, valida SHA-256, repositorio, ID, criterio, revisión 7.11, check hash, checkout y run/job;
- compara cambios de contenido, fuente y dependencias por criterio y produce estados `BOUND_7.11`, `STALE_7.11`, `MISSING_7.11` o `UNAUTHENTICATED_7.11`;
- devuelve una proyección consultiva con `new_pass: 0`, `reuse_authorized: false` y `publication_authorized: false`;
- conserva evidencia histórica sintética como historia, pero no la convierte en huella de bytes verificada.

El `criterionDependencySnapshot()` ahora calcula SHA-256 de **29 rutas nativas** del productor, adjudicación, oráculos, runner, pruebas, workflows y manifiesto. El snapshot declara explícitamente `graph_complete: false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`. `criterionDependencyPolicy()` asigna ese superset completo a A–H y marca `dependency_policy_complete: false`. Por tanto, el planificador falla de forma conservadora y **no puede reducir el conjunto de regresión por criterio** usando el snapshot real. Los tests con un mapa exacto de fixture demuestran la capacidad lógica de invalidar solo el criterio afectado; no prueban que el grafo real de producción esté particionado.

`scripts/phuma-pair-baseline.mjs` consume el snapshot y la política reales y pasa esa política al planificador. Por ello, la limitación no es solo documental: está en la ruta de producción.

## Selectores de ejecución y consumidor

Se separan tres mecanismos:

1. **Impacto por ID/criterio 7.11:** planifica revalidación de evidencia; no elige suites CI ni autoriza omitirlas.
2. **Runner M0 en `scripts/qa-module.mjs`:** conserva syntax, tests, coverage, quality, games, inventory y build. Solo comparte syntax→build cuando la cadena exacta y su fingerprint permanecen idénticos; las demás obligaciones continúan ejecutándose.
3. **Selector `cell_scope` de `.github/workflows/deploy.yml`:** acota exclusivamente dos controles browser de Célula en PR. La excepción es `required=false) únicamente cuando el diff contiene exactamente `README.md`, solo con cambios de espacio al final de línea, y coinciden BASE_SHA, HEAD, GITHUB_SHA y primer padre. Cualquier archivo funcional, cambio mixto, README sustantivo, base ausente, linaje incorrecto o diff fallido produce `required=true`. El resto de M0 y de la suite browser no se reduce.

Para que la regla sea verificable sin duplicar un selector paralelo, se extrajo al mismo módulo `scripts/qa-module.mjs` como `cellCandidateScope()` / `resolveCellCandidateScope()`; el paso nativo del workflow ahora invoca `node scripts/qa-module.mjs --cell-scope`. Las pruebas aisladas `tests/stem-10-cell-scope.test.js` cubren README editorial, README sustantivo, cambio funcional, cambio mixto, identidad/linaje desconocido, diff incompleto y resolución Git simulada. Se mantienen fuera de `tests/stem-adm-mechanisms.test.js` para no alterar el instrumento de STEM-05. El helper `scripts/qa-module.mjs` y el test nuevo se registran como fuentes suplementarias de STEM-10, no como dependencias criterio A–H.

`scripts/wait-exact-ci.mjs` + `pages-docente.yml` corresponden al mecanismo STEM-09 de reutilización del inventario M0 entre CI y Pages. No son el selector de regresión por impacto STEM-10 y no se usan para afirmar que se seleccionaron suites según los archivos modificados.

## Evidencia E1 y límites de revalidación

**Antecedente de PR con el selector anterior (antes de extraer la función):**

- Recibo E1 histórico del selector de browser: [browser-adm 159177569655](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/job/159177569655) · [adm-cell-repaired-exclusive-browser-h 17736810114](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/artifacts/17736810114) · SHA-256 `4e127276ded1346e65b2c94d53ee0a9fe039e45114bded0d972be4016035f800`.
- Recibo E1 histórico de M0: [validate 159177570159](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/job/159177570159) · [m0-verification 17735918412](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/artifacts/17735918412) · SHA-256 `8c684446933b8e46916671c669423cd87a063f1a2930299a1fee8e712186e36e`.

- [Run PR 51506562105](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105), checkout `2a880e8aaf3b9955d6be66fd2b999fbb2f76a065`, SUCCESS.
- [Job browser-adm 159177569655](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/job/159177569655) y [artefacto adm-cell-repaired-exclusive-browser-h 17736810114](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/artifacts/17736810114), SHA-256 `4e127276ded1346e65b2c94d53ee0a9fe039e45114bded0d972be4016035f800`. El log registró `cell_scope required=true` y ejecutó los controles browser específicos.
- [Job validate 159177570159](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/job/159177570159) y [artefacto m0-verification 17735918412](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51506562105/artifacts/17735918412), SHA-256 `8c684446933b8e46916671c669423cd87a063f1a2930299a1fee8e712186e36e`. La suite M0 registró 522 tests, 517 pass, 0 fail y 5 skipped.
- Los blobs del planificador, índice, runner, workflow Pages y pruebas en ese checkout coincidían con la versión anterior observada; este recibo no incluye el nuevo helper ni sus pruebas, por lo que no se utiliza para cerrar la refactorización actual.

**Refactorización actual:** el run push [51514812348](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51514812348), checkout `9b5035eea873890abfab2da822e250dfd02dc309`, terminó con FAILURE: 525 tests, 519 pass, 1 fail y 5 skipped. Los tres tests STEM-10 (497–499) aprobaron; el único fallo restante fue el lector R243 que no reconocía el nuevo blob del validador E1. Se amplió ese allowlist y se separaron los tests STEM-10 en `tests/stem-10-cell-scope.test.js`, restaurando `tests/stem-adm-mechanisms.test.js` a su blob anterior para no modificar el instrumento de STEM-05.

El intento anterior [51514474192](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51514474192) también falló por el pin E1 de `deploy.yml` y delimitadores escapados de más en el fixture; ambos se corrigieron. Ninguno de esos runs se presenta como aprobación.

El sucesor [51516246920](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51516246920), checkout `02fe1bb02e024e49306c75a92b6884b3d8b0a8af`, estaba queued al corte. Es un evento push: ejecutará M0 y las pruebas unitarias, pero no el paso `cell_scope`, que solo corre en PR. El primer PR posterior a la refactorización todavía debe confirmar que el workflow consume el helper en el evento real.

## Huellas E2 del grafo de dependencias (Git blob SHA en HEAD observado)

El snapshot actual incluye estas 29 rutas; los hashes de esta tabla son Git blob SHA del checkout `9b5035ee`, no hashes SHA-256 del contenido calculados por el snapshot.

| Ruta | Git blob SHA |
|---|---|
| `data/questionBank.js` | `703dad5979e50a27ce271cfee6304a560d1319a1` |
| `src/catalog.js` | `6fa93116f47913bc180d373f69cfe9de49f3dcb0` |
| `src/certification/identity.js` | `ca3a30d20868b78871e94c313be6437cd3110462` |
| `src/certification/freshExam.js` | `7a5460bcb2693d281a3e0ee84eaaeae44775e5c8` |
| `src/feedback.js` | `7d395346b32b6fc0f7a9b064dcc57f9ebcafefbf` |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| `qa/certification/check-provenance.mjs` | `701367b23b67bdd238b4742f302c1bf6cfe3b0de` |
| `qa/certification/adjudication-current.mjs` | `f5cbde7b86558ced85cd3c1a6762df785848bc80` |
| `qa/certification/adjudication.mjs` | `2476a30a494083f7ef7f68390495c797b5d05a93` |
| `qa/certification/native-dossier-gate-current.mjs` | `48cdd76f48ac3444777ecf2356c76a16f2e9a495` |
| `qa/certification/native-dossier-gate.mjs` | `c0d21d330514eeae4da1e9c559e5504b2794df6b` |
| `qa/certification/disciplinary-adjudication.mjs` | `daf46b7663c510c8e153912198c11932d881fc98` |
| `qa/certification/operations-adjudication.mjs` | `fd07829af7873565460c1543a69574dcd9caa179` |
| `qa/certification/browser-h-receipts.mjs` | `1cd069ff189ec6ab5b6b87d31cb60ccdf5ecd278` |
| `qa/certification/r128-gh-receipts.mjs` | `bd5a0b12e37ccbfbd0fe342169c5db54b3c19673` |
| `qa/certification/reading-visual-compatibility.mjs` | `b9d52ee2b633e225822177e0b99c735b56424e49` |
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |
| `qa/certification/current-continuity-cursor.mjs` | `c9f4cb22e3e090450765f3dbbd3be7a833e882f2` |
| `qa/certification/verified-checks.json` | `3e0bb87b8ec0d3b0fd463cd81c8617bb8b6b1bc6` |
| `scripts/phuma-pair-baseline.mjs` | `e84dd5e099dc062bb92fce6be19e1b260686e682` |
| `tests/operationsR1-oracle.mjs` | `efedea0cca8382ebeaf108aa53ec7f33a01cdd01` |
| `tests/math-engine.test.js` | `708ddb553d3a93db1f370890b23ab4a3ec191554` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |
| `.github/workflows/deploy.yml` | `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79` |
| `.github/workflows/stem-audit.yml` | `cc8f7e989ef5f590f0a072c31866998637be43dd` |
| `.github/workflows/pages-docente.yml` | `dd758c2c3c0537623cacdfb35301ea584dfe1704` |
| `qa/certification/native-admission-segment-current.mjs` | `583c8aacbaa89474fe7a9677abd354f4755e0a34` |
| `package.json` | `63f5bb3d8791a3095baea212f66e2f25afb67018` |

Fuera del snapshot de 29 rutas, pero relevantes para el selector y la compatibilidad del recibo E1 del selector Cell:

| Archivo | Git blob SHA |
|---|---|
| `scripts/qa-module.mjs` | `e2a2fc4e0274c7c4f8e40a37516f67e9deee1563` |
| `tests/stem-10-cell-scope.test.js` | `3e43763b9796ce6d6a49ce1693036b92e8e1a5cf` |
| `qa/certification/cell-publication-e1.mjs` | `bb2860ca583107d9c3a4198353dda3a38d97f266` |
| `qa/certification/cell-study-local-g-review.mjs` | `60bed15b1fbd0df1a28947c092784e07eead97f1` |

Fuera del snapshot, pero relevantes para separar mecanismos: `scripts/wait-exact-ci.mjs` `9742d4cef7c0c7babb1fc69b4dfa2d066de5d804`, `tests/wait-exact-ci.test.js` `f09bf214e1fb4769e7b709d80c747492297d17c8` y `.github/workflows/pages-docente.yml` `dd758c2c3c0537623cacdfb35301ea584dfe1704` sustentan STEM-09, no una selección de regresión por diff.

## Observación local STEM-10

Implementación observada: **True**. Vigencia de evidencia: **REVALIDACION_PENDIENTE**. Aceptación de producto: **NOT_GRANTED**. Sin discrepancias de las reglas locales STEM-10 en los archivos presentes (selector Cell, pruebas, invocación en deploy, guarda sin PASS y vínculo del planificador 7.11). Esto no es PASS ni vigencia del HEAD; el grafo A–H sigue incompleto (`graph_complete:false`).

## Recibos E1 del corte STEM-10 (2026-12-26)

- Run Validate and build Academia PAA PHUMA [51904330668](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330668): SUCCESS, intento 1, checkout `843a99295b4cb2fd5972b177f66a1e5a4e0aeb18`. Jobs validate 160474838140 y browser-adm 160474838454, en éxito.
- Artefacto m0-verification [17895082325](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330668/artifacts/17895082325) · SHA-256 `dfd56d02032cc159ae59b86ca50b513a7e951a28404bdc63b208ddbcd3c44747`, no expirado.
- Artefacto adm-r88-browser-h [17895720376](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330668/artifacts/17895720376) · SHA-256 `9e31ded797fec08f3fdc7cf3150a531151e83678498c133b61f4bdab01755db7`, no expirado.
- Run Auditoría STEM horaria [51904330713](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330713): SUCCESS, intento 1. Jobs test 160474838997, stem05 160474839200 y audit 160474901538, en éxito. Artefacto stem05-criterion-impact [17894853206](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330713/artifacts/17894853206) · SHA-256 `646b4dd5ff060c4dab0f6d7ba20bbee9d79988f92499debd14cae84dae3261f6`.
- Run R54 bilateral visible screen [51904330653](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51904330653): SUCCESS, intento 1. Job compare 160474838031, en éxito.

Estos recibos documentan la ejecución del corte; no conceden PASS ni acreditan selección integral de suites.

## Instrumentación y continuidad

Huellas E2 de los lectores actualizados: `.github/scripts/stem_audit.py` `b6132d9dd4517d59cfc66abc81e33c670790553f`; `.github/scripts/test_stem_audit.py` `9420b8e73ebc0fafbd4fa843523750b292b61c2a`. El lector incluye STEM-10 sin añadir IDs ausentes ni transferir el cierre histórico a la extensión actual.

`.github/scripts/stem_audit.py` incluye STEM-10 en el lector de recibos y huellas; `.github/scripts/test_stem_audit.py` prueba el parseo de su recibo y sus fuentes E2. El workflow `.github/workflows/stem-audit.yml` conserva la auditoría nativa. No se creó un ledger, planificador, workflow o gate paralelo.

**Dictamen:** IMPLEMENTADO — VIGENTE solo para el alcance histórico exacto ya probado; **REVALIDACIÓN PENDIENTE** para la selección actual por impacto. El cambio de `.github/workflows/deploy.yml` altera una de las 29 huellas compartidas y debe invalidar conservadoramente el snapshot A–H; no se transfiere el cierre histórico de STEM-05 a la nueva huella. El helper y su prueba se registran aparte, sin modificar el planificador ni el test nativo de STEM-05. El snapshot no constituye un grafo A–H completo ni habilita omitir suites. El helper de `cell_scope` reduce únicamente dos controles browser específicos bajo una excepción editorial estricta; la suite M0 y las demás pruebas permanecen obligatorias.  
**Siguiente acción:** confirmar un PR posterior a la refactorización donde el workflow ejecute `--cell-scope` en su rama positiva y, en una prueba controlada de README editorial, la rama de excepción; completar y revisar la partición de dependencias A–H antes de cualquier selección más estrecha.

<!-- stem-sync:v1 -->
## Sincronización documental · AA-10

- [Informe transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) · 2026-12-24T01:10:18.672433+00:00 · artefacto 17724688023
- Implementación en ese corte · PARCIAL · vigencia · PARCIAL
- SHA observado · `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`
- [Fuente nativa](https://github.com/c2melendez/academia-paa-phuma/blob/main/qa/certification/stem-adm-matrix-2026-12-16.json) · Índice ADM · IMPLEMENTADO / VIGENTE · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.
- Huella de la entrada local · `7ef41560d85d6a0fd24cad90f08d4067a9c03433bc2974748f812d0781b92913`
- Acción del informe · Seleccionar regresión mínima con fallback amplio ante grafo incompleto

Lectura documental. Contrastar con la revisión actual. No otorga aceptación, PASS ni REUSE. Registrar los hallazgos fuera de este bloque.
<!-- /stem-sync:v1 -->

### Continuidad ADM · AA-10 · 26-dic-2026 · 6f25dca3

[Índice y checkpoint](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_6f25dca3 · STEM y ADM v2.2. [Corte transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) anterior al consumidor. Se conserva el dictamen histórico y cada pendiente. Sin nueva aceptación ni reutilización.

**Próxima acción** 26-dic-2026 · AA-10 · main 6f25dca3 · REVIEW. Δ 0. Revalidate only criterion-impact/index/oracle contract changes.

H-09-ADM-PAGES · pages-docente.yml clasificaba el diff de este PR como publicable por las fichas y auditores. R-09-ADM-PAGES en validación. Al ejecutar las funciones Bash del workflow, el conjunto exacto pasó de publicar a omitir. Alcance vacío, mixto o desconocido conserva la ruta de publicación y sus controles. Sin cambios de permisos ni producto.

**Próxima acción** H-09-ADM-PAGES · publicación indebida por metadatos STEM. Corrección candidata en publication_scope. Verificar alcance y deploy omitido en main.

### Contraste tras integración · AA-10 · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52039031872/job/160903246148) · 43/45 metadatos, 75/121 huellas en el conjunto de fichas. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_0188a7cd. Vigencia pendiente. Sin aceptación de producto.

El valor anterior 4e127276ded134e6a0a9fe8e03ee0a9fe039e45114bded0d972be4016035f800 discrepaba de GitHub. Se descargó y calculó de nuevo el SHA-256 del ZIP 17736810114. Las dos citas identifican una sola observación. Se conserva H-09-ADM-PAGES.

**Próxima acción** 26-dic-2026 · AA-10 · main 0188a7cd · REVIEW. H-10-PAA-17736810114 · corregida la transcripción repetida de la huella del ZIP. Confirmar metadatos en el auditor sin trasladar el resultado del PR.


### ADM · AA-10 · 26-dic-2026 · e437e25d

[Auditor de entrada](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909184667) · 4 metadatos verificados, 27 huellas verificadas y 6 filas REVIEW. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_e437e25d. STEM/ADM v2.2. 7.11 conservador. Coordinador PARCIAL, vigencia PARCIAL en 61dd71f6. Se conserva el historial local. Sin nueva aceptación.

**Próxima acción** 26-dic-2026 · AA-10 · main e437e25d · REVIEW. Δ 0 cierres. H-10-PAA-17736810114 · corregida la transcripción repetida de la huella del ZIP. Confirmar metadatos en el auditor sin trasladar el resultado del PR.

### AA-10 · 26-dic-2026 · cd28e98e

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52047014248/job/160928975805) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_cd28e98e. Tras #397, 4 metadatos y 27 huellas verificadas, 6 filas REVIEW. Sin cambio de implementación. Conservar pendiente y acción del corte anterior. Δ 0 cierres. Sin PASS ni REUSE.

### AA-10 · verificación tras integración · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933567460) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_38b12cdc · 4 metadatos y 27 huellas verificadas, 6 filas REVIEW. Sin nuevos cierres, PASS ni REUSE.

**Próxima acción** AA-10 · 38b12cdc · Sin cambio de dictamen. Conservar las obligaciones y acciones anteriores hasta verificar su resolución.

### AA-10 · 27-dic-2026 · regresión por impacto

STEM y ADM v2.2 · Academia_Play 939abc39 · c2melendez/academia-paa-phuma · main `74556052f2ef82d00085b1e9b9f858178a4c6051` · [índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261227_10.

Se verificó el CLI real con Git y GITHUB_OUTPUT. Solo el README editorial exime dos controles de Célula en PR. Contrato, cambio mixto, renombrado, borrado y base desconocida los conservan. M0 y el resto de browser siguen completos. Prueba local `node --test tests/stem-10-cell-scope.test.js` (exit 0). H-10-ADM · El lector aceptaba nombres en comentarios. Ahora compara 8 blobs y rechaza cada mutación por separado. R-10-ADM · Conservar la cobertura amplia ante entradas desconocidas. [CI de referencia](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52211278237/job/161455539167) · [inventario M0](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52211278237/artifacts/18016027366) · SHA-256 `7e02909e7e9d21af88208e3f5ee79c68f96e038ab05c386f80807de6aa745aee`. El artefacto es anterior al cambio y no certifica el selector nuevo.

**Próxima acción** REVIEW · verificar CI del sucesor y reconciliar el lector transversal. 7.11 RUN técnico, Δ 0 ID, sin PASS, REUSE ni publicación. Sin ventanas SAC comparables. Se mantienen los pendientes anteriores.

### Inferencias · M2 · STEM-10

H11-10 / H14-03 / H15-03 · 28 dic 2026 · ADM AA · main 9479316812c7c3a67dc96ecc68bc1771e2ad86c7 · ADM/STEM 2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Inferencias M2 recupera CI 52444667097 y Pages 52445717599 del mismo checkout. 177 decisiones individuales, 0 altas de contenido. node --test tests/adm-in-c09.test.js verifica identidad y rechaza deriva. 18093576317 MEASURE sin ventana comparable. Play archive too large. MEASURE_AND_CONTINUE. Coste, tasa, cola temporal y retrabajo UNKNOWN. H11-10 / H14-03 / H15-03 · M1 sin adjudicar. M2 cotejo E1 individual, tres objetivos, transferencia y exclusividad. Conservar 7 cierres. Revalidar cambios de contenido, interfaz, oráculo o contrato. Sin dictamen docente ni empírico. Proyección pendiente. [Recibo in_c09_e1](../certification/stem-adm-matrix-2026-12-16.json)

### Lectura crítica · M1 · STEM-10

28 dic 2026 · ADM AA · main bb7d47a81d95c1de9d2c01c24f6f7b9fa60cece3 · ADM/STEM 2.2 · 7.11 REVIEW. H11-10 / H14-03 / H15-03. 61 originales examinados como inventario. 27 tablas de origen reformuladas en Estudio, 123 casos adicionales y 27 reservas propias. 354 pruebas de clave ausente o duplicada. 708 elecciones y 27 respuestas con devolución diferida por ancho. Revisar recurrencias de plantilla, F y G antes de integrar el selector. Prueba local en Chromium a 1365 y 390 px. node --test tests/adm-lc-bank.test.js && python scripts/audit-lc-preview.py <Pages-18117968129> <Chromium>. C09 abierto. Sin PASS, REUSE ni aprobación docente. Falta E1 integrado y proyección de stem_sync. [Recibo lc_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · seguimiento M2**

29 dic 2026 · ADM AA · main b5b00db1483c3738eccc514da37cf3badc1642fa · adm/lc-c09-b5b00db1 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Lectura crítica. 150 de Estudio y 27 de Simulacro. 354 negativos, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52465344530 y Pages 52467489773, marcador y 177 huellas de b5b00db1. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana LC comparable, MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin aprobación docente ni empírica. Proyección programada pendiente. [Recibo lc_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-lc-c09.test.js).

**Hallazgo · STEM-10 · seguimiento M1**

29 dic 2026 · ADM AA · main 327eee1f32e447a42b917208bb25a455069bb02b · adm/ge-m1-327eee1f · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Genética. Recuperados 150 de Estudio y seis de #43. Doce vacantes cubiertas. Opciones de rango fijo corregidas en siete familias. 336 negativos y selector 50/50/50 con agotamiento. tests/adm-ge-bank.test.js. Examen bloqueado. SAC sin ventana GE comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ge_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic · H14-03/H15-03 · f9b70fa · 52473574826 rechazó el ancla duplicada en audit-teacher-pages.py. Restaurado el literal histórico. AST válido y 5/5 en adm-revision-docente-local.test.js con negativo. Revalidar publicación, sin altas.

**Hallazgo · STEM-10 · seguimiento M2**

29 dic 2026 · ADM AA · main e154aaa321e340a54d8ff17295cf260bc6cff9d3 · adm/ge-m2-e154aaa3 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Genética. 150 de Estudio y 18 de Simulacro. 336 negativos, 672 recorridos por pantalla y agotamiento 50/50/50. CI 52549861018 y Pages 52551458784, marcador y 168 huellas de e154aaa321e340a54d8ff17295cf260bc6cff9d3. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana GE comparable, MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin aprobación docente ni empírica. Proyección programada pendiente. [Recibo ge_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-ge-c09.test.js).

**Hallazgo · STEM-10 · seguimiento M1**

29 dic 2026 · ADM AA · main e3b1338c1d5bcade73ead9f717681b9c2b273e25 · adm/ih-m1-e3b1338c · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Independencia. H11-10 recurrente. Solo 9 ID técnicos en la cola. IH-01–03. tests/adm-ih-bank.test.js y proyección local de 150 prácticas + 12 exclusivas sin examen global. Corregida colisión de fichas. 369 pruebas aptas, 5 omitidas. Verificar H y E1. SAC sin ventana IH comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ih_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM STEM-10 · 7.11 REVIEW_FULL_NATIVE_SCOPE · [513bec60](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52578612489) · H11-10 · PAA #435 integrado, CI 52576659578, build 162689308208 y deploy 162690714467 SUCCESS. Marcador 513bec60 exacto, artefacto 18166869994. 150 + 12 en REVIEW_DOCENTE, 648 recorridos por superficie, claves alteradas rechazadas. Esperar RDG_READY en Play #633 antes de adjudicar y conciliar C09. H15-03 · MEASURE_AND_CONTINUE. Sin ventana SAC IH equivalente. La acción REVIEW_CURRENT_PAGES de NATURALES-01/SIM queda separada. Coste, ahorro y horas activas desconocidos. Sin PASS nuevo. Proyección pendiente por identidad UNI en 18156969371. Coordinador debe distinguir curriculum/mm110 de main. [Recibo ih_followup_513bec60](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · b281d8a8 · H14-03 / H11-10 · Estudio IH-02, adm-ih-estudio-intermedio-32 y 44 repetían los pares 6 y 18. Se cambia el documento de contraste. 160 huellas conservadas. PAA 513bec60 queda histórico para ambos ID. Control negativo de inversión y oráculo desde el estímulo. Revalidar CI, H y Pages antes de P2. Sin admisión. H15-03 MEASURE_AND_CONTINUE, sin ventana IH comparable. [ih_g_repair](../certification/stem-adm-matrix-2026-12-16.json).


29 dic 2026 · ADM AA · c2melendez/academia-paa-phuma main 8836bb56feb08fafd48bc3fd71de4c643f1f5ed4 · adm/run-20261229-independencia-c09 · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. Independencia, 150 Estudio + 12 Simulacro. 7.11 RUN por corrección IH-02 y cambio de admisión. CI 52588552169, Pages 52590469492, marcador exacto. De 0 a 162 decisiones individuales propuestas tras cotejo de huellas. Examen global inactivo. Integración, cola posterior y nueva publicación pendientes de verificación. Docente pendiente y sin validación empírica. Evidencia qa/certification/evidence/ADM-SOCIALES-01-ih-c09-pages-e1.json, pruebas tests/adm-ih-c09.test.js. SAC MEASURE_AND_CONTINUE sin ventana equivalente de consumidor y coordinador. Tiempo activo, tasa neta y coste UNKNOWN. Contract QA 52398595690, artefacto 18156969371, 75 pares. Proyección pendiente: UNI declara el SHA del coordinador en vez de curriculum/mm110. Corregir en el coordinador y repetir stem_sync.py con recibo compatible. Conservar controles amplios y revalidar por impacto.


### 2026-12-29 · STEM-10 · [Conectores M1](../certification/stem-adm-matrix-2026-12-16.json) · cn_m1

PAA · 150 Estudio y 18 Simulacro · 84110560cac7e7f15cec08c2749bb479f04e45e1 main · ADM y STEM v2.2. CN-AA-01 · cuatro entradas de origen insuficientes, reemplazo por cohorte exclusiva 50+6 por nivel. Corrección candidata. CN-H-01 · 8411056 contabilizaba 150 de Estudio de menos pese a observar los 168 ID. Se corrige el total de H sin cambiar bancos y se exige repetir la prueba completa. qa/certification/cn-bank.mjs · scripts/publish-cn-pages.mjs · scripts/audit-teacher-pages.py. 7.11 REVIEW por contenido nuevo. H11-10 y H14-03 abiertos hasta contrastar linaje, controles negativos y Pages por ID. H15-03 MEASURE_AND_CONTINUE, cero altas acreditadas en la ventana inicial. Sin serie del coordinador para esta cohorte. contract QA 52398595690 a otra revisión. Proyección programada pendiente. Sin dictamen ni H físico.

### 2026-12-29 · STEM-10 · Conectores M2

29 dic 2026 · ADM AA · Conectores · c2melendez/academia-paa-phuma main 03580d6f21b5a77abbcd951057244207f55ece82 · ADM/STEM v2.2 · H11-10/H14-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. CN-AA-01 y CN-H-01 · 150 Estudio y 18 Simulacro. 50 y 6 por nivel. 504 claves falsas, permutaciones y dos soluciones, 672 recorridos por superficie. Formas 2/1/1/1/1. Cursor y 64 dependencias cotejados, alerta de NATURALES-01/SIM separada. CI 52619005701, Pages 52620474526, artefacto 18186906557. E1 individual. Examen global deshabilitado. Dictamen docente y H físico pendientes. Revalidar integración, cola y publicación del sucesor ante cambio de contenido, fuente, contrato, índice, interfaz u oráculo. H15-03 · SAC sin tendencia comparable. Ventana local desde el push del contenido hasta el cotejo bilateral. Coste, tiempo activo y ahorro desconocidos. Coordinador 52398595690 intento 2, sin ventana conjunta. Proyección pendiente por identidad de UNI. STEM-05 · 18156969371 tiene 40+35 pares únicos pero las 15 celdas UNI indican 0a59a638 en vez de fdc7677b. stem_sync.py rechazó la matriz y se conservó la anterior. 11 pruebas del sincronizador. Solicitar al coordinador corregir la identidad del consumidor y proyectar un recibo válido. SIM requiere revisión de scripts/qa-module.mjs. Sin transferencia de vigencia. [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [E1](../../qa/certification/evidence/ADM-ESPANOL-03-cn-c09-pages-e1.json) · [Control](../../tests/adm-cn-c09.test.js).

**Hallazgo · STEM-10 · seguimiento M1**

29 dic 2026 · ADM AA · main 46c3fce4341c690e9f1203e6baaf8e13aae72c51 · adm/co-m1-46c3fce4 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. Cinco registros técnicos en la cola. Se generaron 150 prácticas y 27 plazas exclusivas. tests/adm-co-bank.test.js valida soluciones desde el contexto. Prueba local del selector hasta el agotamiento en tres niveles. Falta H y contraste con Play. SAC sin ventana CO comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo co_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · seguimiento M2**

29 dic 2026 · ADM AA · main f24359537fe496c0ff0500b0e72a90cd1b713f6b · adm/co-m2-f2435953 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. 150 de Estudio y 27 de Simulacro. 177 claves mutadas y 177 inversiones, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52656129654 y Pages 52657619189, marcador y 177 huellas de f24359537fe496c0ff0500b0e72a90cd1b713f6b. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana CO comparable, MEASURE_AND_CONTINUE. Sin tasa activa ni coste comparables. Sin aprobación docente ni empírica. Proyección programada pendiente. Corte transversal #52656953686, 75 pares. Conciliación REVIEW. PAA M1, 0 fallos en 5 ejecuciones observadas. Revisar STEM-01 y la compatibilidad de scripts/qa-module.mjs. La medición de 177 ID sustituye el sondeo inicial de cinco legados. Sin transferir vigencia. Reconciliar con el siguiente corte del coordinador. [Recibo co_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-co-c09.test.js).

**Hallazgo · STEM-10 · seguimiento M1**

29 dic 2026 · ADM AA · main 9ab39884a4430ae426d41ad1e89eb387d4d7a0bf · adm/bm-m1-9ab39884 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Biomoléculas. Tres familias con 50 prácticas y 6 reservas por nivel. tests/adm-bm-bank.test.js verifica 168 inversiones y 168 claves mutadas. Se aísla el alcance histórico. Sin habilitar el examen. SAC sin ventana BM comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo bm_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM AA · af3b0e16de68d2e5259dccbf0588a3abd700bd00 · H11-10/H14-03/H15-03 · BM-01. La masa era decorativa. Ahora se comparan dos indicios. Invertir mayor/menor invalida la clave. 56 básicos y 12 exclusivas de otros niveles con valores exclusivos. Revalidar H y marcador. Prueba tests/adm-bm-bank.test.js. 7.11 REVIEW_FULL_NATIVE_SCOPE. Candidata, sin altas. QA 18210667304 bilateral REVIEW, SIM anterior. SAC MEASURE_AND_CONTINUE, horas, coste y ahorro desconocidos. Proyección pendiente. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)

29 dic 2026 · ADM AA · adm/bm-m2-b91cd61f sobre b91cd61f3eec0160ef638a81421cf09425185067 · ADM y STEM v2.2 · H11-10/H14-03/H15-03 · Biomoléculas. 7.11 REVIEW_FULL_NATIVE_SCOPE. Estudio 150 y Simulacro 18. PF de formato en p. 30, alcance limitado. Rechazo de permutación sin corregir clave, deriva de cuota, marcador e ID. CI 52683381447 y Pages 52684440863 coinciden. Cola 168 → 0 al integrar. MEASURE_AND_CONTINUE hasta la adjudicación, tiempo activo, ahorro y coste desconocidos. Proyección automática pendiente. Mantener examen inactivo y separar la evaluación humana. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)

30 dic 2026 · ADM v2.2 / STEM v2.2 · c2melendez/academia-paa-phuma main f9ba8b97550657b785e1b62474d3b6019d6e2453 → adm/averages-m1-f9ba8b97 · MATEMATICAS-04 Promedios M1 · H11-10/H14-03/H15-03. M0 52688454574. De 54 registros, 36 miden suma o variación y 18 permiten copiar el centro. Conservar legado sin transferir PASS. Variar tamaños, registros y opciones en av-bank.mjs. node --test tests/adm-av-bank.test.js. Exigir navegador por ID y revisar publicación diferida. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC REVIEW_CURRENT_PAGES es de NATURALES-01, sin ventana AV comparable. MEASURE_AND_CONTINUE. Coste y tasa UNKNOWN. Contract QA 52696253493, recibo 18218975202, 75 pares. PAA REVIEW_REQUIRED. REVIEW hasta comprobar CI, E1, PC/PF y exclusividad bilateral. Sin RDG_READY ni admisión. Siguiente paso, recuperar el intento por SHA, verificar mutantes y evaluar por ID.


### STEM-10 · [Promedios · av_m1](../certification/stem-adm-matrix-2026-12-16.json)

30 dic 2026 · ADM PAA · adm/averages-m1-f9ba8b97 · 00552b232cad90e7dc53956cc163c7539a826449 · ADM y STEM v2.2. AV-AA-01 · 54 originales insuficientes. Se proyectan 150 prácticas y 12 exclusivas por ID en Pages. tests/adm-av-bank.test.js · mutaciones y exclusividad. scripts/audit-teacher-pages.py · 648 rutas por superficie. Mantener examen global deshabilitado. 7.11 REVIEW por nueva ruta. H11-10/H14-03 requieren CI, marcador y conciliación E1 por ID. H15-03 MEASURE_AND_CONTINUE, sin serie coordinada equivalente. Contract QA 52696253493 sobre main f9ba8b97550657b785e1b62474d3b6019d6e2453, sin trasladar vigencia a PR. Pruebas de deriva y compatibilidad en .github/scripts. Candidato sin dictamen, proyección automática pendiente.


[av_g_repair](../certification/stem-adm-matrix-2026-12-16.json) · 30 dic 2026 · ADM AA · adm/averages-m1-f9ba8b97 · ac30da4ec84694928b36aedccb6a97d845059084 · ADM/STEM v2.2 · AV-G-01. La comparación textual omitía nueve muestras ponderadas de Juegos coincidentes con Estudio avanzado. Conservar ID 10,12,14,16,31,33,34,36,38 y sustituir tamaños y valores. Revisión 7.11 por impacto · pruebas adm-av-bank.test.js con permutación y recálculo independiente. 612 firmas de datos distintas. Sin cambio de cupo, E1 pendiente. H11-10 y H14-03 abiertos hasta verificar Pages. H15-03 sin ahorro inferido.


### 2026-12-30 · STEM-10 · [Promedios E1](../certification/stem-adm-matrix-2026-12-16.json) · av_c09_e1

AA · Promedios · 30 dic 2026 · main c8bd80a123657f003f0342d25380ac1df4920a79 · ADM y STEM v2.2. AV-AA-01 · 54 antecedentes separados. 150 de Estudio y 12 exclusivos de Simulacro. 648 recorridos por superficie. E1 en Pages, ejecución 52703693803 y CI 52702378573. 7.11 REVIEW por contenido sustituido. tests/adm-av-c09.test.js · public-c09.mjs. H11-10 y H14-03 · cotejar integración y marcador sucesor. H15-03 · MEASURE_AND_CONTINUE en ventana inicial, sin serie equivalente del coordinador ni ahorro inferido. Sin aprobación docente ni H físico. Proyección automática pendiente.


### 2026-12-30 · STEM-10 · [Probabilidad m1](../certification/stem-adm-matrix-2026-12-16.json) · pb_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main cd329eaaace1430382088eb916d3b38c2a2b5410 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.

30 dic 2026 · PB-04-01 · PR 447, ejecución 52766475467, revisión 446a39d. publish-pb-pages.mjs compartía la caché de importación ?av con Promedios. Fallo reproducido al precargar questionBank.js y contractualPublished.js. Con ?pb se proyectan 150+15 y se agotan sin repetición los tres niveles. Verificar el orden completo en CI y Pages. Sin cambio de reactivos.


### 2026-12-30 · STEM-10 · [Probabilidad e1](../certification/stem-adm-matrix-2026-12-16.json) · pb_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 499e005051c4a5d9192379b0b8303a6d6a867c33 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente. SAC CONTINUE · 165 decisiones en recibo local. CI 52768668711 y Pages 52770169481 verificados. PB-04-01 · verificados en Pages la caché independiente y el selector completo tras el fallo de 52766475467.


### 2026-12-30 · STEM-10 · [Dispersión de datos m1](../certification/stem-adm-matrix-2026-12-16.json) · dd_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 33110efcee78dd5db5dbdc76f861bf7335878825 · ADM y STEM v2.2 · Dispersión de datos · PHUMA pp. 7, 57 y 59, calibración limitada. DD-G-02 · 4 antecedentes de alcance parcial. Separarlos del selector publicado. Proyección de 50+8 por nivel. PB-04-01 · caché ?dd verificada con ?pb precargada. DD-05-01 · Verificar cambios en archivos compartidos con Probabilidad mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.


### Dispersión de datos · STEM-10 · E1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f9d0f6b00288b4d6b7b3b25e704a3988bafa966e · ADM y STEM v2.2 · Dispersión de datos. PHUMA pp. 7, 57 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. DD-G-02 · sustitución verificada de los cuatro antecedentes. 50+8 por nivel, 696 recorridos por superficie en 163395052890. Exclusivas 2/2/2/1/1. PB-04-01 · conservar el aislamiento de importaciones. DD-05-01 · sucesión exacta de huellas y mutantes de recibo. 0 → 174 decisiones A–H por ID, B por distancias entre pares. CI 52786904724, Pages 52788417133, marcador exacto. Comparación bilateral de 624 estímulos. Integración E1 por verificar. Dictamen docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · CONTINUE en ventana local de CI a adjudicación. Contract QA 52788644770, matriz 18256167891, 40+35 pares. SIM en revisión de contrato. Coordinador 18255453522 sin miembros comparables. Tiempo activo, coste y ahorro desconocidos. Conservar historial, comprobar cola y Pages tras integración. Proyección programada pendiente, sin autorización de REUSE ni PASS de mecanismo.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-dd-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-dd-c09.test.js


### Tablas y gráficas · STEM-10 · tg_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main a821419cea61610a55f3f6c2d44b8c5dccd5d75c · ADM y STEM v2.2 · Tablas y gráficas. Guía PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor, interfaz, contenido y oráculo. TG-G-02 · cinco antecedentes de alcance parcial. Selector aislado para 50 prácticas y siete reservas por nivel. Mutación de 513 claves y contraste con Dispersión. DD-05-01 · sucesión exacta de huellas compartidas, probar mutaciones y conservar los 17 cierres. Primera proyección para revisión. Sin dictamen. Comprobar marcador, CI, rutas y claves antes de E1. Docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52799716937, matriz 18260403639, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. SAC del coordinador en Operaciones, sin ventana comparable. Coste, tiempo activo y ahorro desconocidos. Sin PASS ni REUSE de mecanismo. Proyección de fichas programada pendiente.

[Fuente](../../qa/certification/tg-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main ab079cfe0dd1759ca5124fa119c466c8e98c6f8b · ADM y STEM v2.2 · Tablas y gráficas. PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10 · 150 Estudio y 21 Simulacro. 7 exclusivas por nivel, formas 1/1/1/2/2. TG_PAGES_H · 684 recorridos por superficie, 171 huellas, claves y explicaciones contrastadas con Pages. Oráculo por diferencias entre columnas y tres mutantes por ID. H14-03 · tres objetivos y transferencia sin pistas. A–H individual 0 → 171. CI 52818967854, Pages 52820540750, marcador exacto. C09 bilateral 621 ID. E1 pendiente de integración y relectura de cola. Examen global desactivado. Docente pendiente, sin prueba física ni empírica. H15-03 · CONTINUE local desde CI hasta adjudicación. Contract QA 52819303106, 18269458478 (40+35). AP interoperable, SIM en revisión. Reconciliación REVIEW. Vigencia pendiente STEM-01 y 04 en ese corte. Muestra 18269662879 de cinco ejecuciones por consumidor (4251 s Play, 2909 s PAA) sin equivalencia de cohorte. Tiempo activo, coste y ahorro desconocidos. Conservar historial. Verificar proyección programada y Pages tras integración. Sin PASS de mecanismo. H15-03 · 150 decisiones de Estudio, 21 de Simulacro, 0 pendientes locales. Las exclusivas necesitan proyectarse en el sucesor y comprobar su admisión.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-tg-c09-pages-e1.json) · [Índice y continuidad](../../qa/certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-tg-c09.test.js

**Hallazgo · STEM-10 · Potencias m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 8868946851a28199d126fca792a8ab721c33abe7 · adm/pt-m1-88689468 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Potencias e1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 0a5f2ccf4b231d341cc13ed28aa604e0b634ac8d · adm/pt-e1-0a5f2ccf · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · MCD y MCM m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 71c4db3291e8db4739778996e31618562edb453f · adm/mc-m1-71c4db32 · 7.11 REVIEW_FULL_NATIVE_SCOPE · MCD y MCM. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52846082559/18280510732). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mc_m1](../certification/stem-adm-matrix-2026-12-16.json).

30 dic 2026 · ADM/AA · c2melendez/academia-paa-phuma · adm/mc-m1-71c4db32 · 0b19d141d5feb962746b125fbdfe601f1b86993a · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. MC-01 a MC-03. 7.11 DIAGNOSE → RUN. En los 165 ID se podía elegir por rango numérico (2, 3, 3 según nivel). Se varían distractores y ciclos transcurridos. tests/adm-mc-bank.test.js comprueba diversidad en los seis estratos, enumeración y rechazo de 495 claves incorrectas y 165 conjuntos repetidos. Proyección local 150 + 15. CI y H de la nueva huella pendientes. Sin PASS, ventana SAC no comparable. Revisar el marcador y la cobertura por ID antes de E1.

30 dic 2026 · ADM y STEM v2.2 · AA c2melendez/academia-paa-phuma main 9f0a3f9e48c015ac12ac4d26a4046b08a4900edc. H11-10/H14-03/H15-03 · MC-01 a MC-03. 7.11 REVIEW_FULL_NATIVE_SCOPE. MCD y MCM · PAA #455 integrada. CI 52855334252 y Pages 52856548909 correctas. 150 Estudio y 15 reservas, 660 elecciones por superficie. Conservar contenido y revisión individual hasta E1 de Play. Sin admisión ni cierre 20. Examen deshabilitado. SAC MEASURE_AND_CONTINUE, coste y tasa activa desconocidos. 52821505860/18270817288 previo. stem_sync.py --matrix-only sin cambios, --adm-only detenido en UN-01. Pendiente del coordinador tras sincronización global. Ver mc_review en qa/certification/stem-adm-matrix-2026-12-16.json.


### 2026-12-30 · STEM-10 · [MCD y MCM e1](../certification/stem-adm-matrix-2026-12-16.json) · mc_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main fad5c5bed46f2041899564821be586a9813092c8 · ADM y STEM v2.2 · MCD y MCM · PHUMA p. 7, calibración limitada. MC-01 a MC-03 · H11-10/H14-03/H15-03. Enumeración independiente de divisores o múltiplos, incluso tras un umbral. 150 prácticas, 15 reservas y 660 respuestas por superficie. Play recuperado tras el bloqueo de M0. tests/adm-mc-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo. SAC CONTINUE · 165 decisiones en recibo local. CI 52855334252 y Pages 52856548909 verificados. MC-02 · verificar el selector tras integrar el recibo.


### 2026-12-30 · STEM-10 · [Organización textual m1](../certification/stem-adm-matrix-2026-12-16.json) · ot_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 576dcf2af747864fd395d19f3f9860f91d4f137b · ADM y STEM v2.2 · Organización textual · PHUMA p. 6, calibración limitada. OT-01 a OT-03 · H11-10/H14-03/H15-03. Secuencia, causalidad y alcance de una conclusión. 8 antecedentes en bancos de origen. Selección de 150 prácticas y 27 reservas. Revalidar 708 elecciones por superficie. tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo.


### Organización textual · STEM-10 · ot_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 2a96eee3b3c95c2d661f4c9862f6509530478e21 · ADM y STEM v2.2 · Organización textual. PHUMA pp. 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de admisión y grafo incompleto. OT-01 a 03 · 708 recorridos por superficie. Dos distractores pueden compartir el primer error. El oráculo comprueba la primera posición divergente y su explicación para cada elección. Probar sustitución del motivo. CI 52885901398 y Pages 52887089006 con marcador exacto. A–H y B por ID, 0 → 177 decisiones, 627 ternas exclusivas. H11-10/H14-03 · conservar los 20 cierres, confirmar integración, cola y despliegue de main. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-03-ot-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-ot-c09.test.js


### Organización textual · STEM-10 · ea_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main babd8d78207643dd44d4eef5808b357b46163c64 · ADM y STEM v2.2 · Elisión y adición. PHUMA pp. 6, 14 y 16. EA-01 a 03 · redundancia, omisión y alcance. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. H11-10 · contrastar las 504 claves alternativas y la cuota 6 por nivel. Conservar la proyección anterior mediante huella exacta. Proyección inicial sin dictamen. Confirmar CI, marcador y contenido de Pages antes de E1. H14-03 · conservar los 21 cierres y las 9450 huellas. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/ea-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ea-bank.test.js · scripts/audit-teacher-pages.py


31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main dc72e7c4dac073107705866ca52767c2ef678e72 · ADM y STEM v2.2 · Elisión y adición. PHUMA 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto. EA-01 a EA-03. H11-10 · 150 Estudio, 18 Simulacro y 504 distractores. 672 recorridos por superficie. Proyección y claves verificadas, 6 por nivel, formas 2/1/1/1/1. El diagnóstico de Aritmética no se transfiere a EA. CI 52914501882 y Pages 52915660822, marcador exacto. 0 → 168 decisiones individuales A–H y B en E1. H14-03 · transición exacta de huellas, conservar los 21 cierres anteriores y rechazar deriva. H15-03 · SAC local CONTINUE. Sin medición activa ni ahorro. Contract QA 52914842915, matriz 18308912658 observa Play 47e36789 antes de la corrección y PAA dc72e7c4 tras su integración. SIM con revisión de contrato. No autoriza REUSE ni PASS de mecanismo. Proyección de fichas pendiente del coordinador por divergencia externa. Verificar integración y próxima cola. Examen global desactivado. Docente, H físico y medición empírica pendientes.

[Recibo E1](../../qa/certification/evidence/ADM-ESPANOL-03-ea-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [Pruebas](../../tests/adm-ea-bank.test.js)

**STEM-10 · EA · verificación de Pages**

31 dic 2026 · ADM y STEM v2.2 · Elisión y adición · c2melendez/academia-paa-phuma main c9052ad2a33f605effcf279cea1c8d57bd931e0c. 168 reactivos cotejados con el banco, la vista docente y sus explicaciones. 50 prácticas sin repetición y seis reservas por nivel. 18 admisiones exclusivas. Cuatro pruebas de banco y E1, dos del lector. Cursor de PAA verificado. H11-10, H14-03 y H15-03 · cotejo posterior a E1. Marcador exacto. 7.11 REVIEW del alcance EA. Se conserva el C09 integrado sin sumar otro cierre. SAC CONTINUE solo en la ventana de ea_e1. El flujo del coordinador mide otro alcance y no acredita rendimiento de EA. Mantener separados los pendientes de vigencia transversal, revisión docente, H físico, lector de pantalla y medición empírica. Próxima acción, revalidar solo ante cambio de huella y conciliar el siguiente corte del coordinador. [Índice y continuidad · ea_pages_20261231](../certification/stem-adm-matrix-2026-12-16.json) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52921742219) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52920558671).

31 dic 2026 · ADM AA c2melendez/academia-paa-phuma main a2dee8313b5017bfc5c0f7bcad1d14ac1136c346 → adm/gi-m1-a2dee831 · ADM/STEM v2.2 · H11-10/H14-03/H15-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Generalización e integración · gi_m1. 150 prácticas y 27 reservas. Tres semillas previas sin expediente equivalente. Contrastar gi-bank.mjs y las 708 elecciones por superficie.Sin admisión. Recuperar CI, M4 y Pages. SAC MEASURE_AND_CONTINUE. Tiempo activo y coste desconocidos. Coordinador 52926246330/18313004154 previo, proyección pendiente. Examen deshabilitado.

31 dic 2026 · ADM AA c2melendez/academia-paa-phuma main bb07b6ec116657736dc24f476951e3718c6d8ac7 → adm/gi-e1-bb07b6ec · ADM/STEM v2.2 · H11-10/H14-03/H15-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Generalización e integración · gi_e1. 150 prácticas y 27 reservas. Tres semillas previas sin expediente equivalente. Contrastar gi-bank.mjs y las 708 elecciones por superficie. CI 53021374664 y Pages 53022706176. E1 individual. Confirmar integración y marcador sucesor. Compatibilidad M1→E1 corregida tras detectar recursión local entre lectores de huellas. Verificar ambos sentidos y negativos. SAC CONTINUE. Tiempo activo y coste desconocidos. Coordinador 52926246330/18313004154 previo, proyección pendiente por divergencia UN-01 fuera del alcance ADM. Conciliar en el coordinador antes de sincronizar. Examen deshabilitado.


### 2026-12-31 · STEM-10 · [Lenguaje figurado m1](../certification/stem-adm-matrix-2026-12-16.json) · lf_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 21f9582957422ba45483b69a08aef129eb894479 · ADM y STEM v2.2 · Lenguaje figurado · PHUMA pp. 6 y 62, calibración limitada. LF-01 a LF-03 · H11-10/H14-03/H15-03. Sentido contextual, efecto y límites de la interpretación. LF-14-01 · Job 164299644752. El lector PR-07 rechazó el sucesor del auditor docente. Se comprueba su transformación inversa por blob exacto y se exige rechazo ante mutación. LF-01-01 · 24 repeticiones de pasaje en origen. Controlar unicidad y preservar los ID. STEM-02 de UNI requiere conciliación externa por edición concurrente. 3 antecedentes en bancos de origen. Selección de 150 prácticas y 18 reservas. Revalidar 672 elecciones por superficie. tests/adm-lf-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52926246330 anterior a ambos consumidores, sin SAC comparable. Material de revisión sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18313004154 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo.


### Lenguaje figurado · STEM-10 · lf_e1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 3f3a598af41fbac8e20934d3ab80f055b4892f36 · ADM y STEM v2.2 · Lenguaje figurado LF-01 a LF-03. PHUMA pp. 6 y 62. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto. H11-10 · 504 claves falsas rechazadas. 672 recorridos por superficie. Se corrigió la etiqueta GITHUB_PAGES y se añadió una prueba negativa de autoridad. Se corrigió la discrepancia de serialización del índice bilateral mediante digest nativo. Controlar cuota 6 por nivel y correspondencia tras cada despliegue. CI 53060837779 y Pages 53061762764 verificados con marcador y contenido. A–H con B independiente. 0 → 168 decisiones locales. Confirmar E1 tras integración. H14-03 · conservar 23 cierres y 10350 huellas. H15-03 · CONTINUE. Coordinador 52926246330, matriz 18313004154, 40+35. PLAY y SIM REVIEW por revisiones anteriores. SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Pendiente sincronizar cinco fuentes por divergencia externa y conciliar STEM-02 UNI. Docente, H físico y calibración pendientes. Examen desactivado.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-01-lf-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-lf-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-lf-c09.test.js


### Lectura comparada · STEM-10 · cm_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 7f53d1b3ff550a32ea61cdd665bbea7519e92df9 · ADM y STEM v2.2 · Lectura comparada CM-01 a CM-03 · meta, contraste de decisiones y límites de consultas. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. CM-14-01 · Pages 53072201477 reutilizó el módulo en caché de LF. Aislar la importación con ?cm y probar con LF precargado. H11-10 · 531 claves falsas rechazadas. Comprobar 50 prácticas y 9 reservas por nivel. Preservar por huella el controlador previo y comprobar el nuevo en navegador. Proyección de revisión sin admisión. Exigir evidencia por ID y despliegue antes de adjudicar. H14-03 · conservar 24 cierres y 10800 huellas. H15-03 · MEASURE_AND_CONTINUE. Contract QA 53071626092, matriz 18373568064, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/cm-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-cm-bank.test.js · scripts/audit-teacher-pages.py


### Lectura comparada · STEM-10 · cm_e1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 129b8614584fdc8bc4ec998f5c96e6b7100dca2d · ADM y STEM v2.2 · Lectura comparada CM-01 a CM-03 · meta, contraste de decisiones y límites de consultas. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. CM-14-01 · Pages 53072201477 reutilizó el módulo en caché de LF. Aislar la importación con ?cm y probar con LF precargado. H11-10 · 531 claves falsas rechazadas. Comprobar 50 prácticas y 9 reservas por nivel. Preservar por huella el controlador previo y comprobar el nuevo en navegador. CI 53073676634, Pages 53074652498, marcador y contenido exactos. A–H con B independiente. 0 → 177 decisiones. Volver a verificar tras integrar. H14-03 · conservar 24 cierres y 10800 huellas. H15-03 · CONTINUE. Contract QA 53071626092, matriz 18373568064, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-01-cm-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-cm-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-cm-c09.test.js


### Análisis de textos · STEM-10 · ax_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f4b39aa84420f19478837e7866637c1dfdbf7376 · ADM y STEM v2.2 · Análisis de textos AX-01 a AX-03 · finalidad, concesión y evidencia causal. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. AX-14-01 · Pages 53087067284 rechazó un filtro con MAX en vez de MCM. Se restauró el literal y se verificó la proyección de los 177 ID sobre el artefacto 18378200775. Revalidar en CI. CM-14-01 · importación aislada con ?ax. H11-10 · 531 claves falsas rechazadas. Verificar 50 prácticas y 9 reservas por nivel con el auditor de Pages. Proyección de revisión sin admisión. Exigir evidencia por ID y despliegue antes de adjudicar. H14-03 · conservar 25 cierres y 11250 huellas. H15-03 · MEASURE_AND_CONTINUE. Contract QA 53077601531, matriz 18375783401, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/ax-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ax-bank.test.js · scripts/audit-teacher-pages.py

### Análisis de textos · STEM-10 · ax_e1

2026-12-31 · ADM AA · c2melendez/academia-paa-phuma main e6f087cbc324984cd59b67f879bdeda8b88b1574 · ADM y STEM v2.2. AX-01–03, finalidad, concesión y causalidad. 7.11 REVIEW_FULL_NATIVE_SCOPE. AX-01-01 y AX-H-02 · 627 estímulos distintos en Juegos, Estudio y Simulacro. Corrección de títulos M3 y control de las tres fuentes en Play. G → H → E → F, A–H individual, B desde el texto, variantes controladas. CI 53091455854, Pages 53092327776, marcador exacto y contenido cotejado. H14-03 · conservar los 25 cierres previos. H15-03 · CONTINUE, 0 → 177 en el expediente. Contract QA 53091364932, matriz 18382980649, 75 pares. PLAY 788b820b, SIM e6f087cb. Revisión de contrato SIM pendiente. Proyección --adm-only detenida por cambios externos. Solicitar sincronización completa al coordinador. Sin tasa activa, ahorro ni SAC comparable del coordinador. Sin cambio de dictamen de mecanismo. Verificar integración y proyección del coordinador. Docente, H físico y calibración pendientes. Examen global deshabilitado.

[Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [Evidencia](../../qa/certification/evidence/ADM-ESPANOL-01-ax-c09-pages-e1.json) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53091455854) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53092327776)

**STEM-10 · AX · verificación de Pages**

1 ene 2027 · ADM y STEM v2.2 · Análisis de textos · c2melendez/academia-paa-phuma main 83d605cf6211b87e405789f4fb1744d98f297d24. 177 reactivos cotejados con el banco, la vista docente y sus explicaciones. 50 prácticas sin repetición y nueve reservas por nivel. 27 admisiones exclusivas. Cuatro pruebas de banco y E1, dos del lector. Cursor de PAA verificado. H11-10, H14-03 y H15-03 · cotejo posterior a E1. Marcador exacto. 7.11 REVIEW del alcance AX. Se conserva el C09 integrado sin sumar otro cierre. SAC CONTINUE solo en la ventana de ax_e1. El corte 53095121034 de coordinación antecede a los cierres en ambas ramas. El flujo del coordinador mide otro alcance y no acredita rendimiento de AX. Mantener separados los pendientes de vigencia transversal, revisión docente, H físico, lector de pantalla y medición empírica. Próxima acción, revalidar solo ante cambio de huella y conciliar el siguiente corte del coordinador. [Índice y continuidad · ax_pages_20270101](../certification/stem-adm-matrix-2026-12-16.json) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53097308778) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53096550143).

**Hallazgo · STEM-10 · Categorías gramaticales m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 287ed3a32c8b57c899a046aaf013ba45863f8a0b · adm/cg-m1-287ed3a3 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Categorías gramaticales. H11-10/H14-03/H15-03. 150 prácticas y 18 reservas propias, seis por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53096550143/18384536183). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo cg_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Categorías gramaticales e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 119be09e8d486e9c7908dca2ee31df549ed7c633 · adm/cg-e1-119be09e · 7.11 REVIEW_FULL_NATIVE_SCOPE · Categorías gramaticales. H11-10/H14-03/H15-03. 150 prácticas y 18 reservas propias, seis por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53096550143/18384536183). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo cg_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Sinónimos y antónimos m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main a8e05f67bb6ec2d070eb50ddc90f8beb2fb85ac6 · adm/sy-m1-a8e05f67 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Sinónimos y antónimos. H11-10/H14-03/H15-03. 150 prácticas y 12 reservas propias, cuatro por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53121656261/18394780652). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo sy_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Sinónimos y antónimos e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 57fb78a4c7de8076700d53a7d3f63b145981fa4a · adm/sy-e1-57fb78a4 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Sinónimos y antónimos. H11-10/H14-03/H15-03. 150 prácticas y 12 reservas propias, cuatro por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53121656261/18394780652). Adjudicación por ID tras M1. Integración de Play #675 y PAA #473 confirmada. H11-10 resuelto para el banco. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo sy_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Cohesión y coherencia m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 7d06fa7ce752f6e92d94e6366c8eeebd85baaa9c · adm/ch-m1-7d06fa7c · 7.11 REVIEW_FULL_NATIVE_SCOPE · Cohesión y coherencia. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53180094884/18417243464). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo ch_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Cohesión y coherencia e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 69c1d7fdf48b54efb525cadbbd74ddbfafc98cf4 · adm/ch-e1-69c1d7fd · 7.11 REVIEW_FULL_NATIVE_SCOPE · Cohesión y coherencia. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53180094884/18417243464). Adjudicación por ID tras M1. Verificar la continuidad de ambos consumidores. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo ch_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Morfosintaxis m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 695d6ab63b2191fc5c6d0f35b037e1c883691e15 · adm/mf-m1-695d6ab6 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Morfosintaxis. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53206089764/18427864392). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mf_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Morfosintaxis e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 9ebb74ee49879be1c4e2f6b28614a4ecad55b486 · adm/mf-e1-9ebb74ee · 7.11 REVIEW_FULL_NATIVE_SCOPE · Morfosintaxis. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53206089764/18427864392). Adjudicación por ID tras M1. Verificar la continuidad de ambos consumidores. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mf_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Homonimia y polisemia m1**

2027-01-02 UTC · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main f41f79bceb74b9c7f141e7df98f893409ec8a3c2 · adm/hp-m1-f41f79bc · 7.11 REVIEW_FULL_NATIVE_SCOPE · Homonimia y polisemia. 150 prácticas y 18 reservas, seis por nivel. Cursor inicial de 80 sobre 1.042 del legado. La partición nueva se verifica por separado. H11-10 · Contrastar las alternativas con las pistas de cada uso. H14-03 · Invalidar solo el linaje afectado si cambia una fuente. Revisar el despliegue, registrar H web y adjudicar cada ID. H15-03 · SAC MEASURE_AND_CONTINUE. Sin tasa activa ni ahorro comparable. El corte de coordinación 53172907796 antecede al consumidor. Proyección pendiente. Sin aval docente ni prueba física. [Recibo hp_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-10 · Homonimia y polisemia e1**

2027-01-02 UTC · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main e06735a3d51af11c6665a5fd91f9feb3b840d30d · adm/hp-e1-e06735a3 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Homonimia y polisemia. 150 prácticas y 18 reservas, seis por nivel. Cursor inicial de 80 sobre 1.042 del legado. La partición nueva se verifica por separado. H11-10 · Contrastar las alternativas con las pistas de cada uso. H14-03 · Invalidar solo el linaje afectado si cambia una fuente. Dictámenes individuales E1. Verificar integración de ambos consumidores y marcadores finales. H15-03 · SAC MEASURE_AND_CONTINUE. Sin tasa activa ni ahorro comparable. El corte de coordinación 53172907796 antecede al consumidor. Proyección pendiente. Sin aval docente ni prueba física. [Recibo hp_e1](../certification/stem-adm-matrix-2026-12-16.json).

**STEM-10 · Hiperonimia M1**

2027-01-01 Honduras · ADM/STEM v2.2 · AA c2melendez/academia-paa-phuma main 236e9ff7ac6d13f458b20700662be7cfac215d30 · adm/hy-m1-236e9ff7 · 7.11 REVIEW_FULL_NATIVE_SCOPE · H11-10 · H14-03 · H15-03 · Hiperonimia M1. 150 Estudio y 12 Simulacro. Se corrigieron explicaciones coincidentes de 54 avanzados. Prueba local de las cuatro opciones por ID. La revisión automática rechazó modificar el publicador común. Solo banco y pruebas, sin conexión a Pages. Pendiente autorización específica, validar cupos, agotamiento, exclusividad y claves en Pages. Corrección candidata. Sin PASS ni REUSE. Ventana local sin base comparable, horas activas y ahorro desconocidos. Coordinador 53172907796 con otros SHA de ADM. Pendientes E1 bilateral y proyección programada. [Recibo hy_m1](../certification/stem-adm-matrix-2026-12-16.json)

**STEM-10 · Hiperonimia · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main c40a852bd1dfdeeb3e1b64ec0cd25281203d7cb4 · [Recibo hy_pages](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · PAA. Faltaba conectar el banco. Proyección local con scripts/publish-cell-c09-pages.mjs, scripts/publish-hy-pages.mjs y tests/adm-hy-bank.test.js. HY_PROJECTED 150 + 12. Cuatro por nivel, agotamiento y exclusión. Sin nuevas admisiones. Validar 648 rutas por superficie y marcador en Pages antes de conciliar. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC VERIFY_CANDIDATE. Sin serie comparable ni ahorro estimado. Coordinador 53172907796 anterior, proyección programada pendiente. Sin aval docente ni H físico.

**STEM-10 · Hiperonimia E1 · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main ab00940154e23042b2a91945ab0f51d949e50384 · [Recibo hy_e1](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · AA. Publicador conectado en #482. Validar admisión por ID con tests/adm-hy-c09.test.js y public-c09.mjs. Estudio 150 y 12 reservas. Chromium 648 recorridos por superficie. C09 bilateral, 612 identidades. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC CONTINUE. Ventana local de adjudicación sin tasa activa comparable. Coordinador 53172907796 desfasado. Proyección pendiente por edición concurrente de UNI STEM-02, conciliar mediante el escritor programado. Sin aval docente ni H físico. Revalidar por cambio de contenido, fuente, oráculo, contrato o interfaz.

**STEM-10 · Adecuación y referente · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main ed51d7a51a6e7a258da6878d7a8b981b639427b4 · [Recibo ar_m1](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · AA. Faltaba la proyección de 150 ejercicios y 18 reservas. scripts/publish-ar-pages.mjs y tests/adm-ar-bank.test.js. Validar cupo, explicaciones y agotamiento de cada nivel. M1 sin admisiones. Verificar marcador y H antes de adjudicar. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC MEASURE_AND_CONTINUE. Sin horas activas ni ahorro comparable. Coordinador 53255204982, proyección de fichas pendiente. Sin aval docente ni prueba física.

### Adecuación y referente · E1 · 2 ene 2027

2027-01-02 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 13265538ddb1d0ab5122c9f9ff19f770d4a498c1 · [ar_e1](../certification/stem-adm-matrix-2026-12-16.json) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53257998932) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53259069944). H11-10 · H14-03 · H15-03 · AA · 150 de Estudio y 18 reservas. 672 recorridos por superficie. Seis reservas por nivel en cinco formas. La alerta MAT-ARIT-01 no corresponde a esta cohorte. Brecha M1 resuelta en el producto observado. A–H por ID y B independiente. Conservar claves, huellas, transferencias y rechazo de alteraciones. Si cambia una dependencia, revalidar los ID afectados. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC CONTINUE. Sin horas activas ni ahorro comparables. Coordinador 53255204982 anterior a M1, política 76 archivos y 94 señales globales. Proyección y vigencia actuales pendientes. Sin PASS de mecanismos, aval docente, H físico ni medición empírica. Control stem_audit.py y test_stem_audit.py. Integración E1 sujeta a CI.
