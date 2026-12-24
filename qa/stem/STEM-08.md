# STEM-08 — Ritmo, productividad y SAC (ADM · Academia PAA-PHUMA)

**Estado: IMPLEMENTADO—VIGENTE en alcance acotado · ventana Pages: REVALIDACIÓN PENDIENTE · productividad global: MEASURE**

**Decisión vigente:** la matriz nativa `qa/certification/stem-adm-matrix-2026-12-16.json` clasifica STEM-08 como `IMPLEMENTADO—VIGENTE` para 18 admisiones nativas de `NATURALES-01/SIM`. El contraste de este corte confirma que el mecanismo falla cerrado. También muestra que su observación de Pages ya es histórica: Pages sirve las mismas 18 identidades, pero 5 de ellas tienen otra versión.

## Contrato verificado

- `qa/certification/macro-coverage.mjs::cellPaceAction` liga la construcción parcial al hash de cohorte y aceptación. Solo eleva la lectura a Pages cuando coinciden la prueba, el recibo y `published_sha256`; aun así responde `live_verified_now=false`.
- `scripts/phuma-pair-baseline.mjs` consume la observación y la incluye en `reports/phuma-certification-continuity.json`.
- **Revalidación:** la matriz registró `NO_INSTRUMENT_CHANGE_SINCE_CLOSURE` en `ffdcc402`. Después cambiaron `scripts/phuma-pair-baseline.mjs` (+47/−17, STEM-14) y `tests/stem-adm-mechanisms.test.js` (pruebas STEM-05/14). El diff no toca la productividad ni el SAC, y las pruebas STEM-08 no cambiaron. La base declarada quedó desactualizada, pero el resultado es una **revalidación selectiva superada**: 8 pruebas STEM-08/15 aprobadas y 3/3 en `adm-cell-continuation-admission.test.js`.
- `scripts/policy_sentinel.py` existe con el mismo blob que Play, pero **ningún workflow de PAA lo ejecuta**. La matriz no lo reclama para PAA. En ejecución local escaneó 403 de 555 archivos y emitió 434 advertencias.

## Evidencia E1 — ejecución real

- **PAA, continuidad y SAC:** [CI run 51487711829, intento 1](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829), job [validate 159115526625](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829/job/159115526625), resultado SUCCESS. Artefacto [m0-verification 17727863655](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829/artifacts/17727863655), SHA-256 `bb250b1afbc02e193ec0fa7fffb0fe28a14b616ba5a1a1433e450916e70a394b`. Checkout: `903c05b090d725a233f3dfb92ae8c4d0a53f5f5d`.
- **PAA, construcción parcial de Célula:** [CI run 51487711829, intento 1](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829), job [browser-adm 159115526109](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829/job/159115526109), resultado SUCCESS. Artefacto [adm-cell-partial-publication 17728129824](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51487711829/artifacts/17728129824), SHA-256 `0b625862aeca9e721d700f003d62641eda738863ae420d1ec5b1078fe8a401cc`. Checkout: `903c05b090d725a233f3dfb92ae8c4d0a53f5f5d`.
- **Play, verificación bilateral:** [CI run 51487541602, intento 1](https://github.com/c2melendez/desafio-gramatical/actions/runs/51487541602), job [verificar 159115338016](https://github.com/c2melendez/desafio-gramatical/actions/runs/51487541602/job/159115338016), resultado SUCCESS. Artefacto [phuma-rdg-incremental-work-queue 17728268099](https://github.com/c2melendez/desafio-gramatical/actions/runs/51487541602/artifacts/17728268099), SHA-256 `ade4eea46fa4114486ec17db15f7cdeaa2237a63e93a633628f7ea97e692e5ba`. Checkout: `964dc282a510b388a6a40920ee33fde1f258409e`.

Se descargaron los ZIP y su SHA-256 coincide con el digest de GitHub. Además, se reprodujo localmente la secuencia de CI: worktree Play fijado en `3d99d26d`, `npm run qa:m0`, `publish-cell-exclusive.mjs` y `phuma-pair-baseline.mjs`. La sección `productivity` y `criterion_dependency_snapshot` son idénticas a las del artefacto.

## Contraste con Pages vigente

Pages sirve `revision-docente.txt` = `903c05b0…` ([despliegue 51489345121](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51489345121)).

| Comparación | Resultado |
|---|---|
| IDs de Célula servidos en `data/contractualPublished.js` | 18; hash de cohorte `d4625581…35f4`, igual al recibo |
| `digest([id, content_hash])` servido | `3c71be92a16f17fbeca4e38aa582b218183ab81fdf2bfd55f796a1da3af4e9b2` |
| `published_sha256` del recibo (checkout `0b15897c`, 17-dic) | `e8726b3580ebe5aa1d89929c75fbf843fa949e2a24a15c5c86e835a86bece8db` — **no coincide** |
| Construcción parcial frente a lo servido | 12 IDs; 7 con la misma versión y 5 `avanzado` (001, 002, 004, 005, 006) con versión distinta |
| Causa probable | #362 (`05f03fa`, 22-dic): sustitución de 22 versiones de Célula tras adjudicación individual |

El instrumento no afirma vigencia en vivo, así que no hay defecto del mecanismo. La observación de Pages del 17-dic ya no describe el banco publicado y no debe presentarse como actual. El `DIAGNOSE/STALLED` de la construcción parcial (12/18, seis IDs retenidos) es estructural: el publicador de Pages agrega esos seis después de M0. No es una señal de productividad.

## Lectura del SAC

| Medida | Valor |
|---|---|
| Productividad global | `MEASURE`; 0 ventanas; neto, integrado y publicado `null` |
| Célula SIM | `REVIEW_CURRENT_PAGES`; 18/18 históricos; neto 0; horas activas `null` |
| Proyección exclusiva | 36 IDs (24 Operaciones + 12 Célula) frente al objetivo 1.800 de Simulacro; `new_pass=0` |
| Índice 7.11 | 1.042 IDs × 8 = 8.336 posiciones; 0 vinculadas a fuente; política de dependencias incompleta |
| Desfase bilateral | no calculable; no hay mapa ni ventanas comparables con Play |

## Huellas E2 — fuentes y dependencias

| Fuente | Blob SHA |
|---|---|
| `qa/certification/macro-coverage.mjs` | `e226048d9a2bd30bf28a349025f3ecd0887108b2` |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `scripts/phuma-pair-baseline.mjs` | `e84dd5e099dc062bb92fce6be19e1b260686e682` |
| `scripts/publish-cell-exclusive.mjs` | `b5aeb51509e2f5756cd38c43120025a0ae49ca29` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |
| `tests/adm-cell-continuation-admission.test.js` | `617e1146fc0574b0a7e47d7068d3c310aa2d04a4` |
| `.github/workflows/deploy.yml` | `519d1ea8b47a34251c2a73e3f1cba178cb92e515` |
| `qa/certification/stem-adm-matrix-2026-12-16.json` | `a7e99255ddb3ef838b5c525e92985c7e439ff399` |

`criterion_dependency_snapshot`: 29 rutas; las 29 coinciden con los bytes actuales; SHA-256 `c76ade7a21c6a674e0610080da6313076465652c3d392c634ec8cbd936f23aad`. `graph_complete=false`; se mantiene el superconjunto conservador.

## E3 — autoridad y límites

No se concede PASS, REUSE, publicación ni aceptación pedagógica. Los recibos acreditan identidad de ejecución y artefacto, no el contenido académico.

**Siguiente acción:** registrar, con el instrumento nativo (`cell_pages_windows`), la observación de la publicación `903c05b0` con su nuevo digest de pares, sin contar las sustituciones como PASS nuevos. Después, alimentar ventanas de productividad global. No crear un ledger, gate ni cron.
