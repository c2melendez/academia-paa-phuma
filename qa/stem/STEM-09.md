# STEM-09 — Reutilización de evidencia entre etapas · ADM PAA-PHUMA

**Corte observado:** 2026-12-23 · **Rama:** `main` · **HEAD observado:** `ffe8fde2c6be225cfad4f57740dff2e773865cbf`  
**Estado:** PARCIAL · **Vigencia:** REVALIDACIÓN PENDIENTE para cierre STEM-09.  
**Autoridad:** STEM v2.2 §12 STEM-09 y perfil ADM v2.2. Esta ficha no concede PASS de producto, C09, adjudicación pedagógica, publicación ni permiso para omitir CI.

## Alcance y flujo real

Se contrastaron los instrumentos nativos del repositorio:

- `scripts/qa-module.mjs` ejecuta etapas syntax, tests, coverage, quality, games, inventory y build. En el M0 estándar puede compartir la cadena syntax→build solo si la huella de sintaxis permanece idéntica; si hay incertidumbre, conserva el build original. La huella contempla archivos JavaScript rastreados, manifiestos de paquete relevantes, ejecutable Node, versión y entorno. No consolida las etapas tests, coverage, quality, games o inventory.
- `testRuntime()` registra checkout, tree, plataforma/arquitectura, imagen, Node y npm; `testObservation()` solo produce observación para push a `main`, checkout igual a `GITHUB_SHA` y job `validate`, con salida TAP consistente y omisiones identificadas. La observación no es adjudicación ni recibo suficiente para REUSE por sí sola.
- `qa/certification/criterion-impact.mjs` es el planificador 7.11 de STEM-05: vincula bytes de fuente reales y fingerprints de dependencias por criterio; contrasta el índice actual con un baseline y devuelve impacto consultivo, `new_pass:0`, `reuse_authorized:false` y `publication_authorized:false`. Su `criterionDependencySnapshot()` incluye un superset conservador del grafo productor/consumidor, pero declara `graph_complete:false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`; por tanto no habilita reutilización selectiva A–H. Los recibos de fuente requieren `E1_CRITERION_SOURCE_FINGERPRINT`, repositorio, ID, criterio, revisión 7.11, check hash, checkout, run/job exitosos y SHA-256 real de cada archivo.
- `qa/certification/current-continuity-cursor.mjs` valida el orden y la partición del plan nativo; es un cursor de trabajo, no un registro de aceptación ni un recibo de ejecución.
- `.github/workflows/deploy.yml` y `.github/workflows/pages-docente.yml` no se consideran intercambiables. El contrato ADM exige Pages y verificación docente exacta; la mera ejecución de QA o build no demuestra publicación.

## Hallazgos de reutilización

| Etapa / obligación | Evidencia reutilizable | Control que permanece fresco |
|---|---|---|
| Syntax→build dentro de M0 | Cadena exacta y fingerprint estable del runner/inputs | Build completo si cambia cualquier input o no se reconoce la cadena |
| Tests | Observación TAP ligada a push/main/validate y checkout limpio | Pruebas del SHA actual; identidad de fixtures/oráculos y cobertura |
| Fuentes/dependencias 7.11 | `criterion-impact.mjs` liga bytes fuente y huellas de un superset conservador | Completar partición A–H; `graph_complete:false` mantiene REUSE selectivo deshabilitado |
| Índice de estímulos | Huellas de contenido, estímulo y dependencias por ID | Adjudicación individual, A–H y oráculo independiente |
| Adjudicación numérica | Pins históricos exactos y observación de recibos | Vigencia por ID, alcance, criterio y dependencias; no promover PASS |
| Pages | Ninguna equivalencia automática con QA/build | Build, deploy, marcador servido y revisión docente exacta |

**Resultado:** PAA dispone de una optimización real y acotada de comandos dentro de M0, además de observaciones de runtime/TAP y pins de recibos históricos. Sin embargo, el planificador 7.11 confirma que el grafo de dependencias es un superset conservador incompleto (`graph_complete:false`), de modo que REUSE selectivo permanece deshabilitado. Tampoco se demuestra una cadena de recibo entre CI, adjudicación y Pages con productor/consumidor, primer intento, artefacto/digest y dependencias transitivas completas. La evidencia histórica de recibos numéricos no demuestra el mecanismo transversal v2.2. Por tanto STEM-09 queda **PARCIAL**, no IMPLEMENTADO.

## Huellas E2 del consumidor (Git blob SHA en HEAD observado)

| Archivo | Git blob SHA |
|---|---|
| `scripts/qa-module.mjs` | `0f0a1c255b0230b823329784e1bf024e2a84211f` |
| `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| `qa/certification/adjudication-current.mjs` | `f5cbde7b86558ced85cd3c1a6762df785848bc80` |
| `qa/certification/adjudication.mjs` | `2476a30a494083f7ef7f68390495c797b5d05a93` |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `qa/certification/current-continuity-cursor.mjs` | `c9f4cb22e3e090450765f3dbbd3be7a833e882f2` |
| `.github/workflows/deploy.yml` | `519d1ea8b47a34251c2a73e3f1cba178cb92e515` |
| `.github/workflows/pages-docente.yml` | `dd758c2c3c0537623cacdfb35301ea584dfe1704` |
| `package.json` | `63f5bb3d8791a3095baea212f66e2f25afb67018` |

Estas son huellas E2 del HEAD consultado; no se presentan como huellas de un checkout E1 ni como recibos de ejecución. El checkout tree de la observación TAP puede identificar el árbol completo, pero no reemplaza la verificación de run/job/attempt/artefacto ni el análisis de dependencias requerido.

## Pruebas requeridas para cerrar

1. Recibo E1 de un run exitoso del primer intento, con job, checkout, evento y productor autorizados.
2. Artefacto del mismo run, identificador, nombre y digest cotejados; contenido inspeccionado para cobertura y omisiones.
3. Huella transitiva del runner, test files, fixtures, oráculos, workflow, package manifests/lockfiles, runtime y configuración; identidad y multiplicidad por obligación.
4. Positivo: la cadena syntax→build se comparte solo con fingerprint idéntico y el consumidor registra la ejecución una sola vez.
5. Negativos: cambio de fuente/configuración/runtime, árbol sucio, workflow distinto, checkout/run/job/attempt ajeno, artefacto ausente/alterado y omisión nueva impiden la reutilización.
6. Mantener tests, coverage, quality, games, inventory y Pages como obligaciones independientes salvo equivalencia demostrada por separado.

## Instrumentación y continuidad

El auditor `.github/scripts/stem_audit.py` debe leer esta ficha y verificar sus recibos/huellas contra E1; sus resultados son metadatos, no adjudicación. Las pruebas correspondientes deben demostrar que STEM-09 se procesa sin alterar los cierres históricos STEM-01–08 ni aceptar IDs o estados desconocidos. No se ha creado ledger, workflow, gate o planificador paralelo.

**E1 STEM-09:** NO_VERIFICADO. No se declara run/job/artefacto ni se inventa un recibo.  
**Siguiente acción:** producir un recibo auténtico desde el flujo nativo y comprobar consumo/omisión en el consumidor, manteniendo fresca la verificación Pages cuando aplique.
