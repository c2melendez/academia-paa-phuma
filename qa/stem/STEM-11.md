# STEM-11 — Lotes y adjudicación individual · ADM PAA-PHUMA

**Corte de auditoría:** 2026-12-24 · **Rama observada:** `main` · **HEAD:** `1bb8bb74cf224a4fadf9d42019ca9c720108c9dd`  
**Estado histórico del índice 2026-12-16:** `IMPLEMENTADO` / `VIGENTE` para el alcance registrado. **Resultado actual:** implementación estructural observada; vigencia **REVALIDACIÓN PENDIENTE** para el conjunto de evidencia que cambió después del E1.  
**Aceptación del producto:** NO CONCEDIDA. Esta ficha no concede PASS, C09, adjudicación semántica, publicación ni autorización de REUSE selectivo.

## 1. Alcance real e instrumentos nativos

- `qa/certification/production-batches.mjs`: `buildBatches()` agrupa por scope/etapa/familia/criterios, limita cada lote a 450, conserva todos los IDs y construye `writer_lanes` con índices de lotes seriales por escritor curricular. `simBatches()` deriva tareas desde el índice, dossiers y señales de impacto; `new_pass: 0` y `WORK_BATCHES_ONLY_NO_PASS_NO_REUSE` separan preparación de adjudicación.
- `qa/certification/current-continuity-cursor.mjs`: `currentContinuityCursor()` valida la primera ola de cada writer lane, las particiones, prioridad y tareas restantes sin omitir lotes seriales posteriores.
- `qa/certification/continuity-cas.mjs`: `claimCurrentBatch()` verifica HEAD esperado, checkout, origen y digest del plan de lotes, cursor y pertenencia del lote antes de reclamar; publica mediante CAS. `claimWriter()` conserva la exclusión de ID/archivo/scope.
- `qa/certification/incremental-index.mjs`: calcula huellas del estímulo y de identidad, exige recibos técnicos con repo, checkout, run/job y resultado; su elegibilidad de piloto está limitada explícitamente a `bankVersion===3`, Matemáticas, Aritmética, Operaciones. No acredita indexación general de todos los subtemas ADM.
- `tests/adm-current-continuity-cursor.test.js` cubre lotes 901 → 450+450+1, writer lanes, primera ola, prioridad y rechazos de planes manipulados. `tests/stem-adm-mechanisms.test.js` incluye pruebas de continuidad y carrera CAS entre procesos en repositorios fixture.

## 2. Índice, huellas y planificador 7.11

El índice consultado es `qa/certification/stem-adm-matrix-2026-12-16.json` (blob `a7e99255ddb3ef838b5c525e92985c7e439ff399`). La celda STEM-11 conserva la adjudicación histórica; no se extiende a todos los IDs ni a un lease vivo.

- `qa/certification/criterion-impact.mjs` (blob `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551`) enlaza recibos 7.11 a bytes reales, comprueba SHA-256, ID, criterio, check hash, checkout, run/job y dependencias.
- `criterionDependencySnapshot()` fija 29 rutas locales, pero declara `graph_complete: false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`. La política asigna el superset A–H y marca incompleta la partición por criterio. Esto es una salvaguarda: REUSE selectivo sigue deshabilitado.
- `criterionImpact()` es consultivo, produce `new_pass: 0`, `reuse_authorized: false` y `publication_authorized: false`. No elige suites CI ni autoriza omitir gates.
- El cursor nativo consume `production-batches.mjs`; no es un segundo planificador ni un ledger paralelo.

### Huellas E2 de main (Git blob SHA)

| Archivo | Blob SHA |
|---|---|
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| `qa/certification/current-continuity-cursor.mjs` | `c9f4cb22e3e090450765f3dbbd3be7a833e882f2` |
| `qa/certification/continuity-cas.mjs` | `dc2368b9702d9e386dd4bb5dd3d8875d76990644` |
| `tests/adm-current-continuity-cursor.test.js` | `bd1b5204a79ba9eb86577c3ccbfdec6fdfda6cf4` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |

## 3. Recibo E1 contrastado

- Recibo E1: [Run 50201022808 / job validate 154822096877](https://github.com/c2melendez/academia-paa-phuma/actions/runs/50201022808/job/154822096877) / [artefacto m0-verification 17184976850](https://github.com/c2melendez/academia-paa-phuma/actions/runs/50201022808/artifacts/17184976850) · intento **1** · SUCCESS · rama `stem/adm-09-15-observations-20261217` · checkout `5b6b2578bf5d28e0d926ca4b38bec1769265da45` · SHA-256 `2dbabbce3e3415b0482a98d47b8a55679d4a35d154b22b9fae55235b8f6a1c3d`.
- Comparación E1 vs main: `production-batches.mjs`, `incremental-index.mjs` y `continuity-cas.mjs` conservan sus blobs; `criterion-impact.mjs` cambió de `d098bb621a7e7ca62e1b08d9e705a5e47993ce79` a `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551`; `current-continuity-cursor.mjs` cambió de `f8be109b307a` a `c9f4cb22e3e090450765f3dbbd3be7a833e882f2`; `tests/stem-adm-mechanisms.test.js` cambió de `4ab0ab1e3b6557a7e45865fe8a5cc161b29df0c8` a `6cff49f34f890afb8fa98916d8c69831a15a3abe`; `tests/adm-current-continuity-cursor.test.js` conserva blob `bd1b5204...`.
- La matriz anterior registra pruebas de writer/continuidad y un residual de GPG al reclamar CAS en el entorno local. El test de carrera en repositorio fixture no equivale a un lease de producto activo.

## 4. Hallazgos

| ID | Hallazgo | Evidencia / límite | Estado |
|---|---|---|---|
| H11-01 | Agrupación y partición nativas | Lotes deterministas, límite 450, unión sin IDs duplicados y writer lanes. | OBSERVADO |
| H11-02 | Adjudicación separada | El batch planner conserva `new_pass: 0`; cada dossier mantiene decisión por ID. | OBSERVADO |
| H11-03 | Cursor y continuidad | Cursor valida first-wave y trabajo serial diferido; M1/M2 y control de escritor se conservan. | OBSERVADO |
| H11-04 | CAS con identidad de lote | Comprueba HEAD, checkout, plan digest, cursor y pertenencia del lote; pruebas de carrera fixture. | OBSERVADO / LEASE REAL NO VERIFICADO |
| H11-05 | Alcance del índice piloto | `isEligible()` solo incluye Matemáticas/Aritmética/Operaciones, bankVersion 3. No generalizar a todos los subtemas. | LIMITACIÓN EXPLÍCITA |
| H11-06 | Grafo de dependencias incompleto | 29 rutas, `graph_complete=false`; REUSE selectivo A–H deshabilitado. | SALVAGUARDA ACTIVA |
| H11-07 | Drift E1/E2 parcial | Planner 7.11, módulo de cursor y test de mecanismos cambiaron después del checkout E1; el test del cursor y los módulos batch/CAS/index siguen iguales. | REVALIDACIÓN PENDIENTE PARCIAL |
| H11-08 | Ejecución real del consumidor | No hay recibo que demuestre todas las olas de todos los subtemas, leases vivos y adjudicación/publicación completa. | NO VERIFICADO |

## 5. Limitaciones

- El índice incremental identificado es un piloto de Operaciones, no el inventario general de ADM.
- El planificador de impacto 7.11 no selecciona suites CI; no autoriza reducir el runner M0.
- `graph_complete=false` impide REUSE selectivo por criterio, aunque el fixture exacto demuestre que el algoritmo puede aislar criterios.
- El test CAS opera sobre repositorios fixture; no acredita lease de un escritor real en la rama de producto.
- No se midieron tiempo por ID, espera, coste ni productividad antes/después.

## 6. Recomendaciones y estado

| Recomendación | Estado |
|---|---|
| Incorporar STEM-11 a `stem_audit.py`, inspeccionar lotes, cursor, índice, CAS y planificador 7.11. | CORREGIDA_CANDIDATA; CI pendiente |
| Hacer que el auditor consulte el intento real del run, no `attempts/1/jobs`. | CORREGIDA_CANDIDATA; CI pendiente |
| Renovar E1 del planner, cursor y suite de mecanismos en main, manteniendo los módulos que ya coinciden. | PENDIENTE |
| No extrapolar el piloto de Operaciones a los 90 subtemas; extender solo mediante consumidor e inventario nativos. | VIGENTE COMO LÍMITE |
| Mantener fallback amplio mientras `graph_complete=false`; no fabricar partición A–H. | VIGENTE COMO LÍMITE |
| Capturar una reclamación CAS real de la rama y rechazos de HEAD/propietario obsoletos. | PENDIENTE |
| Medir ventanas comparables de throughput y tiempo por ID antes/después. | PENDIENTE |

## Conformidad operativa transversal

- **STEM v2.2:** el mecanismo corresponde a STEM-11 y sus prerrequisitos STEM-02/04/05/06/07. El cursor conserva la primera ola por writer lane y el trabajo serial pendiente; la agrupación mantiene `new_pass: 0`. No se dictaminan mecanismos posteriores.
- **ADM v2.2:** las tareas agrupadas no sustituyen la rúbrica A–H, B VERIFIED, C09 ni la decisión individual por ID. Se conserva la exclusividad de los bancos y no se transfieren reactivos, claves, PASS o aceptación desde Play. La publicación continúa bajo GitHub Pages y gates nativos.
- **UNI v6.1:** solo se toma como referencia de interoperabilidad técnica y aprendizaje activo; no se importan currículos, aprobaciones humanas, laboratorios ni criterios de aceptación universitarios a ADM.
- **SCI v2.2:** no se trasladan cuotas de runners, umbrales, matrices, gates científicos ni PASS de Lite/Plus. La reutilización técnica exige evidencia y autoridad ADM propias.
- **Residual:** las pruebas de carrera en repositorios fixture no demuestran lease vivo en la rama de producto; tampoco se ha demostrado la utilización integral del mecanismo en todos los subtemas.

## 7. Instrumentación, continuidad y dictamen

Auditor nativo: `.github/scripts/stem_audit.py`; pruebas: `.github/scripts/test_stem_audit.py`; workflow: `.github/workflows/stem-audit.yml`. El observador ampliado contrasta batching, indexación, cursor, continuidad, CAS, planificador y tests. La señal `DEPENDENCY_GRAPH_INCOMPLETE` conserva la limitación, pero no declara ausente el mecanismo.

**Dictamen STEM-11 PAA:** implementación estructural observada en el alcance de los instrumentos nativos; vigencia E1/E2 **REVALIDACIÓN PENDIENTE PARCIAL**; aceptación del producto **NO CONCEDIDA**. Próxima acción: ejecutar el auditor actualizado y renovar E1 para el planificador y la suite que cambiaron, sin ampliar el piloto ni habilitar REUSE selectivo.
