# STEM-05 · Evidencia incremental · PAA

**Parcial · 24 de diciembre de 2026**
Corte de main `4703ae797b98b764c21e3d92f654ff7fccab2e46` (CI del corte en éxito; observación STEM-05 empujada en este corte).

Ejecuté `node scripts/phuma-pair-baseline.mjs` con `reports/stem05-reviewed-baseline.json`; reprodujo el índice, las dependencias, el impacto y los lotes del trabajo STEM-05. Pasaron las pruebas locales de mecanismos STEM-05. Conservar la comprobación de entradas del recibo compartido antes de compilar. Este flujo general registra `RECOVER_BASELINE` para STEM-05. La comparación completa pertenece al trabajo específico que se documenta en [STEM-05](STEM-05.md).

## AA-05 · 28-dic-2026 · Consumidor de interfaces ADM §9.2

[PR 385 · 9b5376fa · fallo de Chromium](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52302004507/job/161750933504) · ADM y STEM v2.2 · [huellas y continuidad](../certification/stem-adm-matrix-2026-12-16.json) en stem05_adm92_20261228.

H-05-02 / H-05-03 · scripts/adm92-native.mjs:176 esperaba solo H obsoleto aun sin fuentes 7.11. R-05-05 conserva A–H en REVIEW y separa el cambio de huellas de dependencia exclusivo de H. Reproducción local en 24 versiones públicas de Porcentajes con el planificador nativo. El control acepta el cambio exclusivo de H y rechaza tanto la ausencia de cambio como G+H. El auditor local mantiene DEPENDENCY_GRAPH_INCOMPLETE. Candidata. Verificar 516 ID en Chromium y conservar conciliación Pages pendiente para 24 de Porcentajes. Sin REUSE ni promoción. Actualizar la proyección AA-05 por el escritor de Play. Beneficio y tiempo académico UNKNOWN.

## Recibos verificados

- [m0-verification · ejecución 51437380009, trabajo 158945610229](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380009/job/158945610229) · [ZIP 17705278732](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380009/artifacts/17705278732) · SHA-256 `0ced276ebcd861fd993cb4c9feb60d0f9055b881c46ae9426771565d7e1067cc`
- [stem05-criterion-impact · ejecución 51437380028, trabajo 158945610669](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380028/job/158945610669) · [ZIP 17705578438](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380028/artifacts/17705578438) · SHA-256 `01cdd185025d8ffebba6df9a9ade1b12eb4eb40507bc3a86a764f949ece7c8bb`

Observación técnica sin nuevos PASS, autorización de REUSE ni publicación.

## Auditoría independiente STEM-05 · corte 2026-12-24 · PAA

**Alcance:** evidencia incremental por ID y hash, vinculación per-criterio a bytes de fuente, baseline y planificador 7.11 en PAA-PHUMA. Contrasta índice STEM, huellas de fuente y dependencias, planificador 7.11, consumidores y recibos. Es diagnóstico de trazabilidad: no concede PASS de reactivos, REUSE ni publicación.

### Alcance real implementado

- **Índice incremental nativo.** `qa/certification/incremental-index.mjs` (blob `0b6d06c15cc2df1c020044acb96ade23e994782f`) exporta `digest`, `fingerprint` y `buildIndex`. Reconstruye la identidad de estímulos, agrupa colisiones y señales estructurales, y compara contra el baseline; no concede promoción semántica.
- **Consumidor del baseline.** `scripts/phuma-pair-baseline.mjs` (blob `e84dd5e099dc062bb92fce6be19e1b260686e682`) consume el índice incremental y publica el baseline revisado `reports/stem05-reviewed-baseline.json`.
- **Pruebas nativas.** `tests/stem-adm-mechanisms.test.js` (blob `6cff49f34f890afb8fa98916d8c69831a15a3abe`) contiene pruebas STEM-05 de evidencia per-criterio, hashes falsos, digest de dependencias, nuevos y retirados IDs, y consumo del workflow STEM.
- **Workflow y entrada.** `.github/workflows/deploy.yml` (blob `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79`) invoca `node scripts/phuma-pair-baseline.mjs` en el job `validate`. `.github/workflows/stem-audit.yml` (blob `2bc8ffdcde6ea211e058ba722726daa650573d7a`) ejecuta el baseline y publica `stem05-criterion-impact`.
- **Planificador 7.11.** `qa/certification/criterion-impact.mjs` (blob `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551`) declara `graph_complete:false` y referencia un baseline histórico de artefacto M0 marcado `HISTORICAL_SYNTHETIC_IDENTITY_ONLY`. No autentica los bytes actuales ni vincula el recibo STEM-05 del HEAD.

### Trazabilidad, huellas, dependencias y planificador 7.11

| Archivo (E2 de main) | Blob SHA |
|---|---|
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` |
| `scripts/phuma-pair-baseline.mjs` | `e84dd5e099dc062bb92fce6be19e1b260686e682` |
| `tests/stem-adm-mechanisms.test.js` | `6cff49f34f890afb8fa98916d8c69831a15a3abe` |
| `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| `.github/workflows/deploy.yml` | `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79` |
| `.github/workflows/stem-audit.yml` | `2bc8ffdcde6ea211e058ba722726daa650573d7a` |

- Al comparar con el checkout E1 `1072b4748aab71a0a8e7dfd884155e3b2c5e4dfe` de la ficha: `qa/certification/criterion-impact.mjs` conserva el blob; `qa/certification/incremental-index.mjs` y `scripts/phuma-pair-baseline.mjs` cambiaron después del checkout E1. La evidencia histórica se conserva, pero no verifica esos sucesores.
- El planificador 7.11 declara `graph_complete=false`; el REUSE selectivo permanece bloqueado.
- La matriz `qa/certification/stem-adm-matrix-2026-12-16.json` (blob `a7e99255ddb3ef838b5c525e92985c7e439ff399`) declara STEM-05 `IMPLEMENTADO / VIGENTE` con el E1 histórico, no con este HEAD.

### Recibos contrastados

- **Recibo E1 de la ficha.** Run `51437380009`, job `validate` `158945610229` en éxito, checkout `1072b4748aab71a0a8e7dfd884155e3b2c5e4dfe`, evento `push`, intento 1; artefacto `m0-verification` `17705278732` no expirado con digest `sha256:0ced276ebcd861fd993cb4c9feb60d0f9055b881c46ae9426771565d7e1067cc`, igual al declarado. Run `51437380028`, job `stem05` `158945610669` en éxito; artefacto `stem05-criterion-impact` `17705578438` con digest `sha256:01cdd185025d8ffebba6df9a9ade1b12eb4eb40507bc3a86a764f949ece7c8bb`, igual al declarado.
- **CI del corte.** Sobre la punta `4703ae7`: `Auditoría STEM horaria` run `51668167987` en éxito (test job `159713666692`, stem05 `159713666962`, auditor `159713737693`), `R54 bilateral visible screen` run `51668168130` en éxito (compare `159713666846`) y `Validate and build Academia PAA PHUMA` run `51668168084` en éxito (validate `159708471888`, browser-adm `159708472398`). Son ejecuciones del corte documental; no conceden PASS ni REUSE. La observación local STEM-05 ya tiene ejecución CI propia en este corte.

### Hallazgos

- **H-05-01 · Evidencia incremental observada.** Índice incremental por ID y hash, consumidor del baseline, pruebas nativas y ejecución en CI están implementados. Estado: **OBSERVADO** (no equivale a PASS).
- **H-05-02 · El planificador 7.11 no vincula recibos ni bytes STEM-05.** Solo conserva un baseline histórico declarado identidad sintética; no verifica bytes ni recibos actuales. Estado: **ABIERTA**.
- **H-05-03 · Grafo de dependencias incompleto.** `graph_complete=false` mantiene bloqueado el REUSE selectivo; ya registrado en STEM-02. Estado: **SALVAGUARDA ACTIVA**.
- **H-05-04 · Drift E1/E2 parcial.** `qa/certification/incremental-index.mjs` y `scripts/phuma-pair-baseline.mjs` cambiaron después del checkout E1; la ficha y el recibo no verifican los blobs actuales. Estado: **REVALIDACIÓN PENDIENTE PARCIAL**.
- **H-05-05 · Sin observador de solapamiento CI/M0.** Heredado de H-03-01 PAA; no hay medición de comandos o pasos repetidos en M0 ni entre workflows. Estado: **ABIERTA** (ya registrado; no es regresión).
- **H-05-06 · Corte y recibo desactualizados en la ficha.** La ficha citaba corte `1072b474` y recibos del 23 de diciembre. Estado: **CORREGIDA** en esta actualización a `4703ae7`, con CI del corte en éxito y recibo E1 contrastado.

### Limitaciones y actualización de los instrumentos auditores

Antes, `stem_audit.py` verificaba metadatos de run/job/artefacto y huellas E2 declaradas, pero no contrastaba el índice incremental, el consumidor del baseline, la prueba nativa, la invocación en CI ni el vínculo STEM-05 en el planificador 7.11. Un recibo válido podía quedar `VERIFIED_METADATA` sin mostrar estas brechas.

Ahora `stem_audit.py` emite una **Observación local STEM-05** cuando el checkout incluye `qa/certification/incremental-index.mjs`, `scripts/phuma-pair-baseline.mjs`, `tests/stem-adm-mechanisms.test.js` y `qa/certification/criterion-impact.mjs`. Detecta índice ausente, consumidor ausente, pruebas ausentes, invocación de CI ausente, planificador sin vínculo STEM-05 y grafo de dependencias incompleto. Separa implementación observada, vigencia de evidencia y aceptación de producto (`NOT_GRANTED`); no concede PASS ni REUSE.

**Pruebas locales:** `test_stem_audit.py` **53/53 OK**. La observación local real devuelve: implementación observada `True`; hallazgo `DEPENDENCY_GRAPH_INCOMPLETE`; vigencia `REVALIDACION_PENDIENTE`; aceptación `NOT_GRANTED`.

### Recomendaciones y estado

- **R-05-01 — Actualizar corte y recibos de la ficha.** Estado: **CUMPLIDA** con esta entrada; sin conceder PASS ni REUSE.
- **R-05-02 — Incorporar la observación STEM-05 al auditor con pruebas positivas y negativas.** Estado: **CUMPLIDA** (53/53 en local; CI del corte en éxito).
- **R-05-03 — Vincular los recibos STEM-05 al planificador 7.11 o declarar formalmente su exclusión de alcance.** Estado: **PENDIENTE**.
- **R-05-04 — Renovar un E1 del HEAD actual para `qa/certification/incremental-index.mjs` y `scripts/phuma-pair-baseline.mjs`, conservando test y planificador que ya coinciden.** Estado: **PENDIENTE**.
- **R-05-05 — Mantener fallback amplio mientras `graph_complete=false`; no habilitar REUSE selectivo.** Estado: **VIGENTE como límite de alcance**.
- **R-05-06 — Incorporar un observador nativo de solapamiento CI/M0 reutilizando el instrumento de Play o el de Academia_Play, sin crear ledger paralelo.** Estado: **PENDIENTE** (heredada de R-03-03).
- **R-05-07 — Mantener la identidad por ID y hash; no atribuir ahorro temporal.** Estado: **VIGENTE como límite de alcance**.
- **R-05-08 — No usar esta observación como PASS, REUSE ni publicación.** Estado: **VIGENTE como límite de alcance**.

**Dictamen:** evidencia incremental observada en PAA-PHUMA con índice por ID y hash y consumidor del baseline; el vínculo 7.11, el grafo completo y la renovación del recibo al HEAD siguen pendientes. Estado de auditoría: **REVIEW localizado / revalidación pendiente**. No se revoca el cierre histórico de la matriz ni se concede PASS.
<!-- stem-sync:v1 -->
## Sincronización documental · AA-05

- [Informe transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) · 2026-12-24T01:10:18.672433+00:00 · artefacto 17724688023
- Implementación en ese corte · PARCIAL · vigencia · PARCIAL
- SHA observado · `61dd71f61a8fa4d7edc7fa9d491531bbac35c604`
- [Fuente nativa](https://github.com/c2melendez/academia-paa-phuma/blob/main/qa/certification/stem-adm-matrix-2026-12-16.json) · Índice ADM · IMPLEMENTADO / PARCIAL · H-03-02 y R-03-04 · 64 rutas en 7.11, control amplio. H-05-04 integrado. 327 criterios evaluados con fuente, 7601 ausentes y 408 señales. R-05-03 pendiente hasta completar las dependencias y fuentes admisibles.
- Huella de la entrada local · `a4fd29fb6b832a882c69f9e416df769266db4a027de908d4955bc427df4b1fe0`
- Acción del informe · WAIT_EXISTING run 51478720288 attempt 1; preservar productor exacto y recuperar su resultado, sin nuevo despacho equivalente; trabajo independiente continúa; Ampliar recibos semánticos y revalidación por ID

Lectura documental. Contrastar con la revisión actual. No otorga aceptación, PASS ni REUSE. Registrar los hallazgos fuera de este bloque.
<!-- /stem-sync:v1 -->

### Continuidad ADM · AA-05 · 26-dic-2026 · 6f25dca3

[Índice y checkpoint](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_6f25dca3 · STEM y ADM v2.2. [Corte transversal](https://github.com/c2melendez/Academia_Play/actions/runs/51479359723) anterior al consumidor. Se conserva el dictamen histórico y cada pendiente. Sin nueva aceptación ni reutilización.

- [CI 160889601552](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52034813496/job/160889601552) · [ZIP 17945613978](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52034813496/artifacts/17945613978) · SHA-256 `6b2675e28cb1c4d2599dcbb93eb67a0caea74a96c560aaff7d2a310466237ae0`

H-05-04 · El auditor aceptaba como VERIFIED_METADATA artefactos de otro repositorio, run o checkout y digest ausente. Cuatro fallos reproducidos por consumidor. R-05-03 sigue abierta. Se aplica el control local de STEM-01 a STEM-05 y se excluyen recibos REVIEW de la comparación E2. Probar con python -m unittest discover -s .github/scripts y verificar en CI antes de integrar. El recibo de main documenta la entrada, no certifica el parche. phuma-pair-baseline.mjs · COMPARED desde espanol-avanzado-24, 80 visibles de 1042, lote ≤450. Sin baseline inicia en blandas-avanzado-20, no mezclar. Célula Sim REVIEW_CURRENT_PAGES, 18 históricos.

H-05-02 y H-05-03 · La salida original registra cero vínculos. SAC RECOVER_EXISTING #389. Se cotejaron los expedientes de 17705578438 y 17945613978, incluidas evaluaciones insuficientes. Conservar el control amplio y ejecutar tests/stem-adm-mechanisms.test.js.

**Próxima acción** 26-dic-2026 · AA-05 · main 6f25dca3 · REVIEW. H-05-04 / R-05-03 · corrección candidata de identidad E1. PR #389 recuperado. 753 referencias cotejadas en siete archivos para 327/8336 criterios de 48 ID. Restan 8009 sin vínculo y grafo incompleto. Verificar manifiesto de CI.

[Trabajo 160897630236](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52037296089/job/160897630236) · [ZIP 17946509357](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52037296089/artifacts/17946509357) · SHA-256 `00ed3106f7304b2ba9d0e571229562c27fed5010689272e84f17a2186f32b7a7`

Cabeza 19043744fb1bb52fd3ccd70d10d2a4a433f6c917 · revisión de integración del PR 1cdcdd176ddf9b20998b88039d57896ba053f9fd. COMPARED · 0 → 327 vínculos. 8009 sin vínculo. Lotes idénticos y 1042 ID pendientes. Nueva dependencia Pages obliga a revalidar. Sin transferencia al siguiente SHA.

**Próxima acción** COMPARED · 0 → 327 vínculos. 8009 sin vínculo. Lotes idénticos y 1042 ID pendientes. Nueva dependencia Pages obliga a revalidar.

### Contraste tras integración · AA-05 · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52039031872/job/160903246148) · 43/45 metadatos, 75/121 huellas en el conjunto de fichas. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_0188a7cd. Vigencia pendiente. Sin aceptación de producto.

[Trabajo 160903177808](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52039031872/job/160903177808) · [ZIP 17947224583](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52039031872/artifacts/17947224583) · SHA-256 `223959fe5aadc6e55499d8a58fc6f18a9382f0bbb4d63c12e97028e6776d9082`

**Próxima acción** 26-dic-2026 · AA-05 · main 0188a7cd · REVIEW. H-05-04 · procedencia E1 integrada. R-05-03 pendiente. 327/8336 vínculos en 48 ID, 24 insuficientes. Quedan 8009 sin fuente. Los 1042 ID conservan lotes y cursor desde espanol-avanzado-24. Completar dependencias antes de reutilizar.


### ADM · AA-05 · 26-dic-2026 · e437e25d

[Auditor de entrada](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909184667) · 5 metadatos verificados, 2 huellas verificadas y 4 filas REVIEW. [Continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_e437e25d. STEM/ADM v2.2. 7.11 conservador. Coordinador PARCIAL, vigencia PARCIAL en 61dd71f6. Se conserva el historial local. Sin nueva aceptación.

[stem05-criterion-impact](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/job/160909131807) · [ZIP 17948650674](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52040899095/artifacts/17948650674) · SHA-256 `77b251b75d5f747808bb7b60d3fa781f12dc6bb2c03b49e89c84cb4d7b7feb7a`

| Fuente observada | Blob Git | Artefacto |
|---|---|---|
| `qa/certification/criterion-impact.mjs` | `9ee2c84729bd65172eed3bb0c16e3a0c87822852` | E1=17948650674 |
| `qa/certification/current-continuity-cursor.mjs` | `c9f4cb22e3e090450765f3dbbd3be7a833e882f2` | E1=17948650674 |
| `scripts/phuma-pair-baseline.mjs` | `ef7d0a64d204ad1d6e1c51b966040268f1ec0865` | E1=17948650674 |

python -m unittest discover -s .github/scripts · Stem05SourceBindingTests · 6 fallos antes, 80 pruebas correctas después. E1 acredita la entrada. Confirmar el parche con el auditor de main. Las filas antiguas ambiguas requieren cotejo individual.

**Próxima acción** 26-dic-2026 · AA-05 · main e437e25d · REVIEW. Δ 0 cierres. H-05-04 · R-05-03 abierta. El primer E1 podía atribuir E2 a otro SHA. Corrección candidata en 01/05. Exigir referencia por artefacto si hay varios SHA. Confirmar la salida integrada.

### AA-05 · 26-dic-2026 · cd28e98e

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52047014248/job/160928975805) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_cd28e98e. Tras #397, 6 metadatos y 3 huellas verificadas, 6 filas REVIEW. H-05-04 · lector E2 integrado. R-05-03 pendiente por fuentes incompletas. Δ 0 cierres. Sin PASS ni REUSE.

### AA-05 · verificación tras integración · 26-dic-2026

[Auditor de main](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933567460) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261226_38b12cdc · 6 metadatos y 3 huellas verificadas, 6 filas REVIEW. Sin nuevos cierres, PASS ni REUSE.

[Productor STEM-05](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/job/160933458467) · [ZIP 17950884938](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52048431084/artifacts/17950884938) · SHA-256 `31b7b0608c63fa0b125e6fec89a0e6cf8115475af741058a31566c69f67971a9`

**Próxima acción** AA-05 · 38b12cdc · H-03-02 y R-03-04 · 64 rutas en 7.11, control amplio. H-05-04 integrado. 327 criterios evaluados con fuente, 7601 ausentes y 408 señales. R-05-03 pendiente hasta completar las dependencias y fuentes admisibles.

H-05-04 · Procedencia E1 y E2 del productor. La auditoría se cita por separado.

| Fuente | Blob | Recibo |
|---|---|---|
| `qa/certification/criterion-impact.mjs` | `6b590e74c9172de3bab5125edcbf065b406baf6f` | E1=17950884938 |
| `scripts/phuma-pair-baseline.mjs` | `9a2b9bbb8bf03bc9b5cae29a47b8db5b5b4e3265` | E1=17950884938 |
| `qa/certification/preventive-originality.mjs` | `7b584c2c871be116553079d04ba2fdc1ee9c7abb` | E1=17950884938 |

### AA-05 · 27-dic-2026 · ADM · vigencia de evidencia

Main `1f1fee9019f14b2bdde9253d5b1ab5ba891d4a1e` · STEM y ADM v2.2 · Academia_Play 9455d14c · [índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · stem_revalidation_20261227_05.

[Productor 7.11](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52147314527/job/161249875951) · [ZIP 17990859667](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52147314527/artifacts/17990859667) · intento 1 · SHA-256 `d93ccae8e186708f170d1a4320e2b2721fca8254e58cccf2b00d788afefc8548`

| Entrada observada | Blob Git | Recibo |
|---|---|---|
| `qa/certification/criterion-impact.mjs` | `c5b0999af657dcb14af68108b278d9099a0ee7e1` | E1=17990859667 |
| `scripts/phuma-pair-baseline.mjs` | `f59f0589a2977d214f737dc302ed9d33061e40f3` | E1=17990859667 |
| `tests/stem-adm-mechanisms.test.js` | `c293197941a5d5fa483113fcd5f897d1b237b77b` | E1=17990859667 |
| `.github/workflows/deploy.yml` | `f1661c3bcb7da8ef8d057b3ad70bec8eded31a79` | E1=17990859667 |
| `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` | E1=17990859667 |
| `qa/certification/incremental-index.mjs` | `0b6d06c15cc2df1c020044acb96ade23e994782f` | E1=17990859667 |

H-05-01/02 · R-05-02/03 · 1.042 ID. 327 criterios con fuente y 8.009 sin vínculo. El índice histórico de 989 ID conserva su carácter de referencia. La comparación conserva el baseline admitido. Lee los bytes de fuente, contrasta A–H por ID y la huella del conjunto de dependencias. En `tests/stem-adm-mechanisms.test.js` y `.github/scripts/test_stem_audit.py` se prueban sustituciones, duplicados, referencias caducadas y desconexión del consumidor. Corrección candidata hasta comprobar E1 integrado.

H-05-03 · R-05-05 · 64 rutas en la política conservadora. El grafo por criterio sigue incompleto. Los hashes históricos de identidad no acreditan bytes de fuente. H-05-05 · R-05-06 · mantener las mediciones de STEM-03 y M0. Sin ventanas SAC comparables ni ahorro atribuido. R-05-07/08 · Δ 0 ID, sin PASS ni REUSE.

**Próxima acción** H-05-04/06 · R-05-01/04 · Cotejar la salida stem05 con el ZIP integrado y sus controles. Mantener revisión amplia ante fuentes o dependencias incompletas. Recuperar ejecuciones equivalentes. Consultar el [consolidado](https://github.com/c2melendez/desafio-gramatical/blob/main/qa/stem/Auditoria-STEM-UNI-ADM-SCI.html) para la verificación transversal. Proyección automática pendiente.

**Hallazgo · STEM-05 · VC** 28-dic-2026 · ADM y STEM v2.2 · PAA main c9838134d5c06b5706eac70df17c007a0476b9b1 → adm/vc-168-c9838134. H15-03 · ESPANOL-01 · Vocabulario en contexto. [Selección](../certification/vc-bank.mjs) y [controles](../../tests/adm-vc-bank.test.js). 14 REVIEW recuperados, seis reparaciones conservadas y ocho distractores o conjuntos de alternativas ajustados. 154 vacantes cubiertas. 150 Estudio y 18 exclusivos en M1. C09 abierto. Sin PASS ni examen completo. Comprobar 672 recorridos por interfaz, CI y Pages de main antes de M2.

**Hallazgo H15-03 · 28-dic-2026** La extensión de audit-teacher-pages.py invalidó la reconstrucción histórica de Proporciones PR-07 en c9838134. Se limita la proyección inversa a 06d2a21d y se exige recuperar el blob ea7da09c completo. tests/adm-revision-docente-local.test.js pasó de un fallo a cinco pruebas correctas, incluida una mutación del auditor. Confirmar CI amplia antes de integrar. Sin reutilizar resultados de Proporciones para VC.

### Vocabulario en contexto · 28 dic 2026 · VC E1

ADM y STEM v2.2 · 0a59a638 · PAA main f538700f → adm/vc-c09-f538700f. Comparar por ID las versiones de 450 Juegos y 168 reactivos, sin recertificar Juegos. 7.11 REVIEW_FULL_NATIVE_SCOPE. RECOVER_EVIDENCE y MEASURE_AND_CONTINUE. [Recibo E1](../certification/evidence/ADM-ESPANOL-01-vc-c09-pages-e1.json) · [Índice y dependencias](../certification/stem-adm-matrix-2026-12-16.json) · [Play](https://github.com/c2melendez/desafio-gramatical/actions/runs/52421482518) · [PAA](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52430064967). Contenido contrastado con Pages. Verificar integración de metadatos y proyección por stem_sync.py. 18092853675 observó versiones anteriores. Sin transferencia de vigencia, E2, E3 ni activación del examen.

### Inferencias · AA · 28 dic 2026

H11-10 / H14-03 / H15-03 · 28 dic 2026 · AA · 64eae493 → adm/run-20261228-inferencias-177. ADM + STEM v2.2. 7.11 RUN. SAC MAT-ARIT-01 INVESTIGATE fuera de cohorte. MEASURE_AND_CONTINUE sin ventana equivalente, tasa y coste desconocidos. 21 ID recuperados + 156 vacantes. node --test tests/adm-in-bank.test.js y publishInference sobre Pages 52435136819: 150 + 27, sin duplicados, se rechaza clave alterada y opción ausente. Recuperar CI y H por ID, cotejar marcador, adjudicar y contrastar con AP #517. C09 abierto. [Recibo inference_m1](../certification/stem-adm-matrix-2026-12-16.json)

### Inferencias · M2 · STEM-05

H11-10 / H14-03 / H15-03 · 28 dic 2026 · ADM AA · main 9479316812c7c3a67dc96ecc68bc1771e2ad86c7 · ADM/STEM 2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Inferencias M2 recupera CI 52444667097 y Pages 52445717599 del mismo checkout. 177 decisiones individuales, 0 altas de contenido. node --test tests/adm-in-c09.test.js verifica identidad y rechaza deriva. 18093576317 MEASURE sin ventana comparable. Play archive too large. MEASURE_AND_CONTINUE. Coste, tasa, cola temporal y retrabajo UNKNOWN. H11-10 / H14-03 / H15-03 · M1 sin adjudicar. M2 cotejo E1 individual, tres objetivos, transferencia y exclusividad. Conservar 7 cierres. Revalidar cambios de contenido, interfaz, oráculo o contrato. Sin dictamen docente ni empírico. Proyección pendiente. [Recibo in_c09_e1](../certification/stem-adm-matrix-2026-12-16.json)

### Lectura crítica · M1 · STEM-05

28 dic 2026 · ADM AA · main bb7d47a81d95c1de9d2c01c24f6f7b9fa60cece3 · ADM/STEM 2.2 · 7.11 REVIEW. H11-10 / H14-03 / H15-03. 61 originales examinados como inventario. 27 tablas de origen reformuladas en Estudio, 123 casos adicionales y 27 reservas propias. 354 pruebas de clave ausente o duplicada. 708 elecciones y 27 respuestas con devolución diferida por ancho. Revisar recurrencias de plantilla, F y G antes de integrar el selector. Prueba local en Chromium a 1365 y 390 px. node --test tests/adm-lc-bank.test.js && python scripts/audit-lc-preview.py <Pages-18117968129> <Chromium>. C09 abierto. Sin PASS, REUSE ni aprobación docente. Falta E1 integrado y proyección de stem_sync. [Recibo lc_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · seguimiento M2**

29 dic 2026 · ADM AA · main b5b00db1483c3738eccc514da37cf3badc1642fa · adm/lc-c09-b5b00db1 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Lectura crítica. 150 de Estudio y 27 de Simulacro. 354 negativos, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52465344530 y Pages 52467489773, marcador y 177 huellas de b5b00db1. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana LC comparable, MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin aprobación docente ni empírica. Proyección programada pendiente. [Recibo lc_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-lc-c09.test.js).

**Hallazgo · STEM-05 · seguimiento M1**

29 dic 2026 · ADM AA · main 327eee1f32e447a42b917208bb25a455069bb02b · adm/ge-m1-327eee1f · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Genética. Recuperados 150 de Estudio y seis de #43. Doce vacantes cubiertas. Opciones de rango fijo corregidas en siete familias. 336 negativos y selector 50/50/50 con agotamiento. tests/adm-ge-bank.test.js. Examen bloqueado. SAC sin ventana GE comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ge_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic · H14-03/H15-03 · f9b70fa · 52473574826 rechazó el ancla duplicada en audit-teacher-pages.py. Restaurado el literal histórico. AST válido y 5/5 en adm-revision-docente-local.test.js con negativo. Revalidar publicación, sin altas.

**Hallazgo · STEM-05 · seguimiento M2**

29 dic 2026 · ADM AA · main e154aaa321e340a54d8ff17295cf260bc6cff9d3 · adm/ge-m2-e154aaa3 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Genética. 150 de Estudio y 18 de Simulacro. 336 negativos, 672 recorridos por pantalla y agotamiento 50/50/50. CI 52549861018 y Pages 52551458784, marcador y 168 huellas de e154aaa321e340a54d8ff17295cf260bc6cff9d3. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana GE comparable, MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin aprobación docente ni empírica. Proyección programada pendiente. [Recibo ge_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-ge-c09.test.js).

**Hallazgo · STEM-05 · seguimiento M1**

29 dic 2026 · ADM AA · main e3b1338c1d5bcade73ead9f717681b9c2b273e25 · adm/ih-m1-e3b1338c · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Independencia. H11-10 recurrente. Solo 9 ID técnicos en la cola. IH-01–03. tests/adm-ih-bank.test.js y proyección local de 150 prácticas + 12 exclusivas sin examen global. Corregida colisión de fichas. 369 pruebas aptas, 5 omitidas. Verificar H y E1. SAC sin ventana IH comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo ih_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM STEM-05 · 7.11 REVIEW_FULL_NATIVE_SCOPE · [513bec60](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52578612489) · H11-10 · PAA #435 integrado, CI 52576659578, build 162689308208 y deploy 162690714467 SUCCESS. Marcador 513bec60 exacto, artefacto 18166869994. 150 + 12 en REVIEW_DOCENTE, 648 recorridos por superficie, claves alteradas rechazadas. Esperar RDG_READY en Play #633 antes de adjudicar y conciliar C09. H15-03 · MEASURE_AND_CONTINUE. Sin ventana SAC IH equivalente. La acción REVIEW_CURRENT_PAGES de NATURALES-01/SIM queda separada. Coste, ahorro y horas activas desconocidos. Sin PASS nuevo. Proyección pendiente por identidad UNI en 18156969371. Coordinador debe distinguir curriculum/mm110 de main. [Recibo ih_followup_513bec60](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · b281d8a8 · H14-03 / H11-10 · Estudio IH-02, adm-ih-estudio-intermedio-32 y 44 repetían los pares 6 y 18. Se cambia el documento de contraste. 160 huellas conservadas. PAA 513bec60 queda histórico para ambos ID. Control negativo de inversión y oráculo desde el estímulo. Revalidar CI, H y Pages antes de P2. Sin admisión. H15-03 MEASURE_AND_CONTINUE, sin ventana IH comparable. [ih_g_repair](../certification/stem-adm-matrix-2026-12-16.json).


29 dic 2026 · ADM AA · c2melendez/academia-paa-phuma main 8836bb56feb08fafd48bc3fd71de4c643f1f5ed4 · adm/run-20261229-independencia-c09 · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. Independencia, 150 Estudio + 12 Simulacro. 7.11 RUN por corrección IH-02 y cambio de admisión. CI 52588552169, Pages 52590469492, marcador exacto. De 0 a 162 decisiones individuales propuestas tras cotejo de huellas. Examen global inactivo. Integración, cola posterior y nueva publicación pendientes de verificación. Docente pendiente y sin validación empírica. Evidencia qa/certification/evidence/ADM-SOCIALES-01-ih-c09-pages-e1.json, pruebas tests/adm-ih-c09.test.js. SAC MEASURE_AND_CONTINUE sin ventana equivalente de consumidor y coordinador. Tiempo activo, tasa neta y coste UNKNOWN. Contract QA 52398595690, artefacto 18156969371, 75 pares. Proyección pendiente: UNI declara el SHA del coordinador en vez de curriculum/mm110. Corregir en el coordinador y repetir stem_sync.py con recibo compatible. Conservar controles amplios y revalidar por impacto.


### 2026-12-29 · STEM-05 · [Conectores M1](../certification/stem-adm-matrix-2026-12-16.json) · cn_m1

PAA · 150 Estudio y 18 Simulacro · 84110560cac7e7f15cec08c2749bb479f04e45e1 main · ADM y STEM v2.2. CN-AA-01 · cuatro entradas de origen insuficientes, reemplazo por cohorte exclusiva 50+6 por nivel. Corrección candidata. CN-H-01 · 8411056 contabilizaba 150 de Estudio de menos pese a observar los 168 ID. Se corrige el total de H sin cambiar bancos y se exige repetir la prueba completa. qa/certification/cn-bank.mjs · scripts/publish-cn-pages.mjs · scripts/audit-teacher-pages.py. 7.11 REVIEW por contenido nuevo. H11-10 y H14-03 abiertos hasta contrastar linaje, controles negativos y Pages por ID. H15-03 MEASURE_AND_CONTINUE, cero altas acreditadas en la ventana inicial. Sin serie del coordinador para esta cohorte. contract QA 52398595690 a otra revisión. Proyección programada pendiente. Sin dictamen ni H físico.

### 2026-12-29 · STEM-05 · Conectores M2

29 dic 2026 · ADM AA · Conectores · c2melendez/academia-paa-phuma main 03580d6f21b5a77abbcd951057244207f55ece82 · ADM/STEM v2.2 · H11-10/H14-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. CN-AA-01 y CN-H-01 · 150 Estudio y 18 Simulacro. 50 y 6 por nivel. 504 claves falsas, permutaciones y dos soluciones, 672 recorridos por superficie. Formas 2/1/1/1/1. Cursor y 64 dependencias cotejados, alerta de NATURALES-01/SIM separada. CI 52619005701, Pages 52620474526, artefacto 18186906557. E1 individual. Examen global deshabilitado. Dictamen docente y H físico pendientes. Revalidar integración, cola y publicación del sucesor ante cambio de contenido, fuente, contrato, índice, interfaz u oráculo. H15-03 · SAC sin tendencia comparable. Ventana local desde el push del contenido hasta el cotejo bilateral. Coste, tiempo activo y ahorro desconocidos. Coordinador 52398595690 intento 2, sin ventana conjunta. Proyección pendiente por identidad de UNI. STEM-05 · 18156969371 tiene 40+35 pares únicos pero las 15 celdas UNI indican 0a59a638 en vez de fdc7677b. stem_sync.py rechazó la matriz y se conservó la anterior. 11 pruebas del sincronizador. Solicitar al coordinador corregir la identidad del consumidor y proyectar un recibo válido. SIM requiere revisión de scripts/qa-module.mjs. Sin transferencia de vigencia. [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [E1](../../qa/certification/evidence/ADM-ESPANOL-03-cn-c09-pages-e1.json) · [Control](../../tests/adm-cn-c09.test.js).

**Hallazgo · STEM-05 · seguimiento M1**

29 dic 2026 · ADM AA · main 46c3fce4341c690e9f1203e6baaf8e13aae72c51 · adm/co-m1-46c3fce4 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. Cinco registros técnicos en la cola. Se generaron 150 prácticas y 27 plazas exclusivas. tests/adm-co-bank.test.js valida soluciones desde el contexto. Prueba local del selector hasta el agotamiento en tres niveles. Falta H y contraste con Play. SAC sin ventana CO comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo co_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · seguimiento M2**

29 dic 2026 · ADM AA · main f24359537fe496c0ff0500b0e72a90cd1b713f6b · adm/co-m2-f2435953 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Corrección. 150 de Estudio y 27 de Simulacro. 177 claves mutadas y 177 inversiones, 708 recorridos por pantalla y agotamiento 50/50/50. CI 52656129654 y Pages 52657619189, marcador y 177 huellas de f24359537fe496c0ff0500b0e72a90cd1b713f6b. M2 por ID resuelve la falta de decisión en M1. Confirmar integración y nueva proyección de admisiones. Examen deshabilitado. SAC sin ventana CO comparable, MEASURE_AND_CONTINUE. Sin tasa activa ni coste comparables. Sin aprobación docente ni empírica. Proyección programada pendiente. Corte transversal #52656953686, 75 pares. Conciliación REVIEW. PAA M1, 0 fallos en 5 ejecuciones observadas. Revisar STEM-01 y la compatibilidad de scripts/qa-module.mjs. La medición de 177 ID sustituye el sondeo inicial de cinco legados. Sin transferir vigencia. Reconciliar con el siguiente corte del coordinador. [Recibo co_c09_e1](../certification/stem-adm-matrix-2026-12-16.json) · [Prueba](../../tests/adm-co-c09.test.js).

**Hallazgo · STEM-05 · seguimiento M1**

29 dic 2026 · ADM AA · main 9ab39884a4430ae426d41ad1e89eb387d4d7a0bf · adm/bm-m1-9ab39884 · ADM y STEM v2.2 · 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10/H14-03/H15-03 · Biomoléculas. Tres familias con 50 prácticas y 6 reservas por nivel. tests/adm-bm-bank.test.js verifica 168 inversiones y 168 claves mutadas. Se aísla el alcance histórico. Sin habilitar el examen. SAC sin ventana BM comparable. MEASURE_AND_CONTINUE. Tasa, coste y horas activas desconocidos. Sin PASS ni aprobación docente. Verificar CI, H, marcador e identidad en Pages y adjudicar por ID. Proyección programada pendiente. [Recibo bm_m1](../certification/stem-adm-matrix-2026-12-16.json).

29 dic 2026 · ADM AA · af3b0e16de68d2e5259dccbf0588a3abd700bd00 · H11-10/H14-03/H15-03 · BM-01. La masa era decorativa. Ahora se comparan dos indicios. Invertir mayor/menor invalida la clave. 56 básicos y 12 exclusivas de otros niveles con valores exclusivos. Revalidar H y marcador. Prueba tests/adm-bm-bank.test.js. 7.11 REVIEW_FULL_NATIVE_SCOPE. Candidata, sin altas. QA 18210667304 bilateral REVIEW, SIM anterior. SAC MEASURE_AND_CONTINUE, horas, coste y ahorro desconocidos. Proyección pendiente. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)

29 dic 2026 · ADM AA · adm/bm-m2-b91cd61f sobre b91cd61f3eec0160ef638a81421cf09425185067 · ADM y STEM v2.2 · H11-10/H14-03/H15-03 · Biomoléculas. 7.11 REVIEW_FULL_NATIVE_SCOPE. Estudio 150 y Simulacro 18. PF de formato en p. 30, alcance limitado. Rechazo de permutación sin corregir clave, deriva de cuota, marcador e ID. CI 52683381447 y Pages 52684440863 coinciden. Cola 168 → 0 al integrar. MEASURE_AND_CONTINUE hasta la adjudicación, tiempo activo, ahorro y coste desconocidos. Proyección automática pendiente. Mantener examen inactivo y separar la evaluación humana. [Recibo](../certification/stem-adm-matrix-2026-12-16.json)


29 dic 2026 · H15-03 / STEM-05 · a10bba8ade26c8e57661e1d8d1406265dc00dda5 · Auditoría 52685553629 agotó 5 min. stem_audit.py repetía git show y ls-files por dependencia. SparseReceiptReadTest comprueba 2 llamadas para dos consultas, cambio de HEAD, edición y eliminación. Limitar caché a objeto inmutable e índice estable. Revalidar la misma suite con el mismo límite. Sin altas adicionales.

30 dic 2026 · ADM v2.2 / STEM v2.2 · c2melendez/academia-paa-phuma main f9ba8b97550657b785e1b62474d3b6019d6e2453 → adm/averages-m1-f9ba8b97 · MATEMATICAS-04 Promedios M1 · H11-10/H14-03/H15-03. M0 52688454574. De 54 registros, 36 miden suma o variación y 18 permiten copiar el centro. Conservar legado sin transferir PASS. Variar tamaños, registros y opciones en av-bank.mjs. node --test tests/adm-av-bank.test.js. Exigir navegador por ID y revisar publicación diferida. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC REVIEW_CURRENT_PAGES es de NATURALES-01, sin ventana AV comparable. MEASURE_AND_CONTINUE. Coste y tasa UNKNOWN. Contract QA 52696253493, recibo 18218975202, 75 pares. PAA REVIEW_REQUIRED. REVIEW hasta comprobar CI, E1, PC/PF y exclusividad bilateral. Sin RDG_READY ni admisión. Siguiente paso, recuperar el intento por SHA, verificar mutantes y evaluar por ID.


### STEM-05 · [Promedios · av_m1](../certification/stem-adm-matrix-2026-12-16.json)

30 dic 2026 · ADM PAA · adm/averages-m1-f9ba8b97 · 00552b232cad90e7dc53956cc163c7539a826449 · ADM y STEM v2.2. AV-AA-01 · 54 originales insuficientes. Se proyectan 150 prácticas y 12 exclusivas por ID en Pages. tests/adm-av-bank.test.js · mutaciones y exclusividad. scripts/audit-teacher-pages.py · 648 rutas por superficie. Mantener examen global deshabilitado. 7.11 REVIEW por nueva ruta. H11-10/H14-03 requieren CI, marcador y conciliación E1 por ID. H15-03 MEASURE_AND_CONTINUE, sin serie coordinada equivalente. Contract QA 52696253493 sobre main f9ba8b97550657b785e1b62474d3b6019d6e2453, sin trasladar vigencia a PR. Pruebas de deriva y compatibilidad en .github/scripts. Candidato sin dictamen, proyección automática pendiente.


[av_g_repair](../certification/stem-adm-matrix-2026-12-16.json) · 30 dic 2026 · ADM AA · adm/averages-m1-f9ba8b97 · ac30da4ec84694928b36aedccb6a97d845059084 · ADM/STEM v2.2 · AV-G-01. La comparación textual omitía nueve muestras ponderadas de Juegos coincidentes con Estudio avanzado. Conservar ID 10,12,14,16,31,33,34,36,38 y sustituir tamaños y valores. Revisión 7.11 por impacto · pruebas adm-av-bank.test.js con permutación y recálculo independiente. 612 firmas de datos distintas. Sin cambio de cupo, E1 pendiente. H11-10 y H14-03 abiertos hasta verificar Pages. H15-03 sin ahorro inferido.


### 2026-12-30 · STEM-05 · [Promedios E1](../certification/stem-adm-matrix-2026-12-16.json) · av_c09_e1

AA · Promedios · 30 dic 2026 · main c8bd80a123657f003f0342d25380ac1df4920a79 · ADM y STEM v2.2. AV-AA-01 · 54 antecedentes separados. 150 de Estudio y 12 exclusivos de Simulacro. 648 recorridos por superficie. E1 en Pages, ejecución 52703693803 y CI 52702378573. 7.11 REVIEW por contenido sustituido. tests/adm-av-c09.test.js · public-c09.mjs. H11-10 y H14-03 · cotejar integración y marcador sucesor. H15-03 · MEASURE_AND_CONTINUE en ventana inicial, sin serie equivalente del coordinador ni ahorro inferido. Sin aprobación docente ni H físico. Proyección automática pendiente.


### 2026-12-30 · STEM-05 · [Probabilidad m1](../certification/stem-adm-matrix-2026-12-16.json) · pb_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main cd329eaaace1430382088eb916d3b38c2a2b5410 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.

30 dic 2026 · PB-04-01 · PR 447, ejecución 52766475467, revisión 446a39d. publish-pb-pages.mjs compartía la caché de importación ?av con Promedios. Fallo reproducido al precargar questionBank.js y contractualPublished.js. Con ?pb se proyectan 150+15 y se agotan sin repetición los tres niveles. Verificar el orden completo en CI y Pages. Sin cambio de reactivos.


### 2026-12-30 · STEM-05 · [Probabilidad e1](../certification/stem-adm-matrix-2026-12-16.json) · pb_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 499e005051c4a5d9192379b0b8303a6d6a867c33 · ADM y STEM v2.2 · Probabilidad · PAA complementaria, calibración limitada. PB-G-02 · 39 registros previos, 21 enunciados, incluidos porcentajes y gráficos. Aislarlos del selector publicado. Proyección de 50+5 por nivel. PB-05-01 · Control de cambios en archivos compartidos con Promedios mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-pb-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente. SAC CONTINUE · 165 decisiones en recibo local. CI 52768668711 y Pages 52770169481 verificados. PB-04-01 · verificados en Pages la caché independiente y el selector completo tras el fallo de 52766475467.


### 2026-12-30 · STEM-05 · [Dispersión de datos m1](../certification/stem-adm-matrix-2026-12-16.json) · dd_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 33110efcee78dd5db5dbdc76f861bf7335878825 · ADM y STEM v2.2 · Dispersión de datos · PHUMA pp. 7, 57 y 59, calibración limitada. DD-G-02 · 4 antecedentes de alcance parcial. Separarlos del selector publicado. Proyección de 50+8 por nivel. PB-04-01 · caché ?dd verificada con ?pb precargada. DD-05-01 · Verificar cambios en archivos compartidos con Probabilidad mediante sucesión exacta y prueba de mutación. Conservar los pendientes previos. tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52696253493 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Proyección programada pendiente.


### Dispersión de datos · STEM-05 · E1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f9d0f6b00288b4d6b7b3b25e704a3988bafa966e · ADM y STEM v2.2 · Dispersión de datos. PHUMA pp. 7, 57 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. DD-G-02 · sustitución verificada de los cuatro antecedentes. 50+8 por nivel, 696 recorridos por superficie en 163395052890. Exclusivas 2/2/2/1/1. PB-04-01 · conservar el aislamiento de importaciones. DD-05-01 · sucesión exacta de huellas y mutantes de recibo. 0 → 174 decisiones A–H por ID, B por distancias entre pares. CI 52786904724, Pages 52788417133, marcador exacto. Comparación bilateral de 624 estímulos. Integración E1 por verificar. Dictamen docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · CONTINUE en ventana local de CI a adjudicación. Contract QA 52788644770, matriz 18256167891, 40+35 pares. SIM en revisión de contrato. Coordinador 18255453522 sin miembros comparables. Tiempo activo, coste y ahorro desconocidos. Conservar historial, comprobar cola y Pages tras integración. Proyección programada pendiente, sin autorización de REUSE ni PASS de mecanismo.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-dd-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-dd-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-dd-c09.test.js


### Tablas y gráficas · STEM-05 · tg_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main a821419cea61610a55f3f6c2d44b8c5dccd5d75c · ADM y STEM v2.2 · Tablas y gráficas. Guía PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor, interfaz, contenido y oráculo. TG-G-02 · cinco antecedentes de alcance parcial. Selector aislado para 50 prácticas y siete reservas por nivel. Mutación de 513 claves y contraste con Dispersión. DD-05-01 · sucesión exacta de huellas compartidas, probar mutaciones y conservar los 17 cierres. Primera proyección para revisión. Sin dictamen. Comprobar marcador, CI, rutas y claves antes de E1. Docente pendiente, sin prueba física ni empírica. Examen global desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52799716937, matriz 18260403639, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. SAC del coordinador en Operaciones, sin ventana comparable. Coste, tiempo activo y ahorro desconocidos. Sin PASS ni REUSE de mecanismo. Proyección de fichas programada pendiente.

[Fuente](../../qa/certification/tg-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main ab079cfe0dd1759ca5124fa119c466c8e98c6f8b · ADM y STEM v2.2 · Tablas y gráficas. PHUMA pp. 7, 55, 56 y 59. 7.11 REVIEW_FULL_NATIVE_SCOPE. H11-10 · 150 Estudio y 21 Simulacro. 7 exclusivas por nivel, formas 1/1/1/2/2. TG_PAGES_H · 684 recorridos por superficie, 171 huellas, claves y explicaciones contrastadas con Pages. Oráculo por diferencias entre columnas y tres mutantes por ID. H14-03 · tres objetivos y transferencia sin pistas. A–H individual 0 → 171. CI 52818967854, Pages 52820540750, marcador exacto. C09 bilateral 621 ID. E1 pendiente de integración y relectura de cola. Examen global desactivado. Docente pendiente, sin prueba física ni empírica. H15-03 · CONTINUE local desde CI hasta adjudicación. Contract QA 52819303106, 18269458478 (40+35). AP interoperable, SIM en revisión. Reconciliación REVIEW. Vigencia pendiente STEM-01 y 04 en ese corte. Muestra 18269662879 de cinco ejecuciones por consumidor (4251 s Play, 2909 s PAA) sin equivalencia de cohorte. Tiempo activo, coste y ahorro desconocidos. Conservar historial. Verificar proyección programada y Pages tras integración. Sin PASS de mecanismo. H15-03 · 150 decisiones de Estudio, 21 de Simulacro, 0 pendientes locales. Las exclusivas necesitan proyectarse en el sucesor y comprobar su admisión.

[Recibo](../../qa/certification/evidence/ADM-MATEMATICAS-04-tg-c09-pages-e1.json) · [Índice y continuidad](../../qa/certification/stem-adm-matrix-2026-12-16.json) · tests/adm-tg-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-tg-c09.test.js

**Hallazgo · STEM-05 · Potencias m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 8868946851a28199d126fca792a8ab721c33abe7 · adm/pt-m1-88689468 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_m1](../certification/stem-adm-matrix-2026-12-16.json).

H14-03 · 30 dic 2026 · PR 453, CI 52836125111. El total fijo omitía 150 prácticas en audit-teacher-pages.py. Calcular desde cuotas y descontar los tres bancos fuera de la sonda. Revalidar las 2793 identidades y 11172 rutas, también ante pérdida de un ID.

**Hallazgo · STEM-05 · Potencias e1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 0a5f2ccf4b231d341cc13ed28aa604e0b634ac8d · adm/pt-e1-0a5f2ccf · 7.11 REVIEW_FULL_NATIVE_SCOPE · Potencias. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52828271097/18273191495). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo pt_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · MCD y MCM m1**

30 dic 2026 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 71c4db3291e8db4739778996e31618562edb453f · adm/mc-m1-71c4db32 · 7.11 REVIEW_FULL_NATIVE_SCOPE · MCD y MCM. H11-10/H14-03/H15-03. 150 prácticas y 15 reservas propias, cinco por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (52846082559/18280510732). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 52821505860 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mc_m1](../certification/stem-adm-matrix-2026-12-16.json).

30 dic 2026 · ADM/AA · c2melendez/academia-paa-phuma · adm/mc-m1-71c4db32 · 0b19d141d5feb962746b125fbdfe601f1b86993a · ADM y STEM v2.2 · H11-10 / H14-03 / H15-03. MC-01 a MC-03. 7.11 DIAGNOSE → RUN. En los 165 ID se podía elegir por rango numérico (2, 3, 3 según nivel). Se varían distractores y ciclos transcurridos. tests/adm-mc-bank.test.js comprueba diversidad en los seis estratos, enumeración y rechazo de 495 claves incorrectas y 165 conjuntos repetidos. Proyección local 150 + 15. CI y H de la nueva huella pendientes. Sin PASS, ventana SAC no comparable. Revisar el marcador y la cobertura por ID antes de E1.

30 dic 2026 · ADM y STEM v2.2 · AA c2melendez/academia-paa-phuma main 9f0a3f9e48c015ac12ac4d26a4046b08a4900edc. H11-10/H14-03/H15-03 · MC-01 a MC-03. 7.11 REVIEW_FULL_NATIVE_SCOPE. MCD y MCM · PAA #455 integrada. CI 52855334252 y Pages 52856548909 correctas. 150 Estudio y 15 reservas, 660 elecciones por superficie. Conservar contenido y revisión individual hasta E1 de Play. Sin admisión ni cierre 20. Examen deshabilitado. SAC MEASURE_AND_CONTINUE, coste y tasa activa desconocidos. 52821505860/18270817288 previo. stem_sync.py --matrix-only sin cambios, --adm-only detenido en UN-01. Pendiente del coordinador tras sincronización global. Ver mc_review en qa/certification/stem-adm-matrix-2026-12-16.json.


### 2026-12-30 · STEM-05 · [MCD y MCM e1](../certification/stem-adm-matrix-2026-12-16.json) · mc_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main fad5c5bed46f2041899564821be586a9813092c8 · ADM y STEM v2.2 · MCD y MCM · PHUMA p. 7, calibración limitada. MC-01 a MC-03 · H11-10/H14-03/H15-03. Enumeración independiente de divisores o múltiplos, incluso tras un umbral. 150 prácticas, 15 reservas y 660 respuestas por superficie. Play recuperado tras el bloqueo de M0. tests/adm-mc-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Admisión individual sobre E1. Verificar integración y despliegue sucesor. Sin examen global, dictamen docente ni medición física H. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo. SAC CONTINUE · 165 decisiones en recibo local. CI 52855334252 y Pages 52856548909 verificados. MC-02 · verificar el selector tras integrar el recibo.


### 2026-12-30 · STEM-05 · [Organización textual m1](../certification/stem-adm-matrix-2026-12-16.json) · ot_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 576dcf2af747864fd395d19f3f9860f91d4f137b · ADM y STEM v2.2 · Organización textual · PHUMA p. 6, calibración limitada. OT-01 a OT-03 · H11-10/H14-03/H15-03. Secuencia, causalidad y alcance de una conclusión. 8 antecedentes en bancos de origen. Selección de 150 prácticas y 27 reservas. Revalidar 708 elecciones por superficie. tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52821505860 anterior a ambos consumidores, sin SAC comparable. Candidatos locales sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18270817288 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo.


### Organización textual · STEM-05 · ot_e1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 2a96eee3b3c95c2d661f4c9862f6509530478e21 · ADM y STEM v2.2 · Organización textual. PHUMA pp. 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de admisión y grafo incompleto. OT-01 a 03 · 708 recorridos por superficie. Dos distractores pueden compartir el primer error. El oráculo comprueba la primera posición divergente y su explicación para cada elección. Probar sustitución del motivo. CI 52885901398 y Pages 52887089006 con marcador exacto. A–H y B por ID, 0 → 177 decisiones, 627 ternas exclusivas. H11-10/H14-03 · conservar los 20 cierres, confirmar integración, cola y despliegue de main. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-03-ot-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ot-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-ot-c09.test.js


### Organización textual · STEM-05 · ea_m1

30 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main babd8d78207643dd44d4eef5808b357b46163c64 · ADM y STEM v2.2 · Elisión y adición. PHUMA pp. 6, 14 y 16. EA-01 a 03 · redundancia, omisión y alcance. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. H11-10 · contrastar las 504 claves alternativas y la cuota 6 por nivel. Conservar la proyección anterior mediante huella exacta. Proyección inicial sin dictamen. Confirmar CI, marcador y contenido de Pages antes de E1. H14-03 · conservar los 21 cierres y las 9450 huellas. Docente y H físico pendientes, sin calibración empírica. Examen desactivado. H15-03 · MEASURE_AND_CONTINUE. Contract QA 52821505860, matriz 18270817288, 40+35 pares. PLAY y SIM en REVIEW, SIM con revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro medido. Sin PASS ni REUSE de mecanismo. Sincronización de fichas pendiente del coordinador por divergencia externa.

[Fuente](../../qa/certification/ea-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ea-bank.test.js · scripts/audit-teacher-pages.py


31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main dc72e7c4dac073107705866ca52767c2ef678e72 · ADM y STEM v2.2 · Elisión y adición. PHUMA 6, 14 y 16. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto. EA-01 a EA-03. H11-10 · 150 Estudio, 18 Simulacro y 504 distractores. 672 recorridos por superficie. Proyección y claves verificadas, 6 por nivel, formas 2/1/1/1/1. El diagnóstico de Aritmética no se transfiere a EA. CI 52914501882 y Pages 52915660822, marcador exacto. 0 → 168 decisiones individuales A–H y B en E1. H14-03 · transición exacta de huellas, conservar los 21 cierres anteriores y rechazar deriva. H15-03 · SAC local CONTINUE. Sin medición activa ni ahorro. Contract QA 52914842915, matriz 18308912658 observa Play 47e36789 antes de la corrección y PAA dc72e7c4 tras su integración. SIM con revisión de contrato. No autoriza REUSE ni PASS de mecanismo. Proyección de fichas pendiente del coordinador por divergencia externa. Verificar integración y próxima cola. Examen global desactivado. Docente, H físico y medición empírica pendientes.

[Recibo E1](../../qa/certification/evidence/ADM-ESPANOL-03-ea-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [Pruebas](../../tests/adm-ea-bank.test.js)

**STEM-05 · EA · verificación de Pages**

31 dic 2026 · ADM y STEM v2.2 · Elisión y adición · c2melendez/academia-paa-phuma main c9052ad2a33f605effcf279cea1c8d57bd931e0c. 168 reactivos cotejados con el banco, la vista docente y sus explicaciones. 50 prácticas sin repetición y seis reservas por nivel. 18 admisiones exclusivas. Cuatro pruebas de banco y E1, dos del lector. Cursor de PAA verificado. H11-10, H14-03 y H15-03 · cotejo posterior a E1. Marcador exacto. 7.11 REVIEW del alcance EA. Se conserva el C09 integrado sin sumar otro cierre. SAC CONTINUE solo en la ventana de ea_e1. El flujo del coordinador mide otro alcance y no acredita rendimiento de EA. Mantener separados los pendientes de vigencia transversal, revisión docente, H físico, lector de pantalla y medición empírica. Próxima acción, revalidar solo ante cambio de huella y conciliar el siguiente corte del coordinador. [Índice y continuidad · ea_pages_20261231](../certification/stem-adm-matrix-2026-12-16.json) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52921742219) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/52920558671).

31 dic 2026 · ADM AA c2melendez/academia-paa-phuma main a2dee8313b5017bfc5c0f7bcad1d14ac1136c346 → adm/gi-m1-a2dee831 · ADM/STEM v2.2 · H11-10/H14-03/H15-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Generalización e integración · gi_m1. 150 prácticas y 27 reservas. Tres semillas previas sin expediente equivalente. Contrastar gi-bank.mjs y las 708 elecciones por superficie.Sin admisión. Recuperar CI, M4 y Pages. SAC MEASURE_AND_CONTINUE. Tiempo activo y coste desconocidos. Coordinador 52926246330/18313004154 previo, proyección pendiente. Examen deshabilitado.

31 dic 2026 · ADM AA c2melendez/academia-paa-phuma main bb07b6ec116657736dc24f476951e3718c6d8ac7 → adm/gi-e1-bb07b6ec · ADM/STEM v2.2 · H11-10/H14-03/H15-03 · 7.11 REVIEW_FULL_NATIVE_SCOPE. Generalización e integración · gi_e1. 150 prácticas y 27 reservas. Tres semillas previas sin expediente equivalente. Contrastar gi-bank.mjs y las 708 elecciones por superficie. CI 53021374664 y Pages 53022706176. E1 individual. Confirmar integración y marcador sucesor. Compatibilidad M1→E1 corregida tras detectar recursión local entre lectores de huellas. Verificar ambos sentidos y negativos. SAC CONTINUE. Tiempo activo y coste desconocidos. Coordinador 52926246330/18313004154 previo, proyección pendiente por divergencia UN-01 fuera del alcance ADM. Conciliar en el coordinador antes de sincronizar. Examen deshabilitado.


### 2026-12-31 · STEM-05 · [Lenguaje figurado m1](../certification/stem-adm-matrix-2026-12-16.json) · lf_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 21f9582957422ba45483b69a08aef129eb894479 · ADM y STEM v2.2 · Lenguaje figurado · PHUMA pp. 6 y 62, calibración limitada. LF-01 a LF-03 · H11-10/H14-03/H15-03. Sentido contextual, efecto y límites de la interpretación. LF-14-01 · Job 164299644752. El lector PR-07 rechazó el sucesor del auditor docente. Se comprueba su transformación inversa por blob exacto y se exige rechazo ante mutación. LF-01-01 · 24 repeticiones de pasaje en origen. Controlar unicidad y preservar los ID. STEM-02 de UNI requiere conciliación externa por edición concurrente. 3 antecedentes en bancos de origen. Selección de 150 prácticas y 18 reservas. Revalidar 672 elecciones por superficie. tests/adm-lf-bank.test.js · scripts/audit-teacher-pages.py. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto de Play. Revisión local completa del subtema en cada consumidor. H15-03 · MEASURE_AND_CONTINUE. Coordinador 52926246330 anterior a ambos consumidores, sin SAC comparable. Material de revisión sin dictamen. Cotejar CI, M4 y Pages por SHA antes de E1. Sin autorización de REUSE ni PASS de mecanismo. Matriz 18313004154 verificada. Proyección programada pendiente por divergencia externa en --adm-only. Coordinador debe sincronizar las cinco fuentes y verificar de nuevo.


### Lenguaje figurado · STEM-05 · lf_e1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 3f3a598af41fbac8e20934d3ab80f055b4892f36 · ADM y STEM v2.2 · Lenguaje figurado LF-01 a LF-03. PHUMA pp. 6 y 62. 7.11 REVIEW_FULL_NATIVE_SCOPE por grafo incompleto. H11-10 · 504 claves falsas rechazadas. 672 recorridos por superficie. Se corrigió la etiqueta GITHUB_PAGES y se añadió una prueba negativa de autoridad. Se corrigió la discrepancia de serialización del índice bilateral mediante digest nativo. Controlar cuota 6 por nivel y correspondencia tras cada despliegue. CI 53060837779 y Pages 53061762764 verificados con marcador y contenido. A–H con B independiente. 0 → 168 decisiones locales. Confirmar E1 tras integración. H14-03 · conservar 23 cierres y 10350 huellas. H15-03 · CONTINUE. Coordinador 52926246330, matriz 18313004154, 40+35. PLAY y SIM REVIEW por revisiones anteriores. SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Pendiente sincronizar cinco fuentes por divergencia externa y conciliar STEM-02 UNI. Docente, H físico y calibración pendientes. Examen desactivado.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-01-lf-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-lf-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-lf-c09.test.js


### Lectura comparada · STEM-05 · cm_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 7f53d1b3ff550a32ea61cdd665bbea7519e92df9 · ADM y STEM v2.2 · Lectura comparada CM-01 a CM-03 · meta, contraste de decisiones y límites de consultas. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. CM-14-01 · Pages 53072201477 reutilizó el módulo en caché de LF. Aislar la importación con ?cm y probar con LF precargado. H11-10 · 531 claves falsas rechazadas. Comprobar 50 prácticas y 9 reservas por nivel. Preservar por huella el controlador previo y comprobar el nuevo en navegador. Proyección de revisión sin admisión. Exigir evidencia por ID y despliegue antes de adjudicar. H14-03 · conservar 24 cierres y 10800 huellas. H15-03 · MEASURE_AND_CONTINUE. Contract QA 53071626092, matriz 18373568064, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/cm-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-cm-bank.test.js · scripts/audit-teacher-pages.py


### Lectura comparada · STEM-05 · cm_e1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main 129b8614584fdc8bc4ec998f5c96e6b7100dca2d · ADM y STEM v2.2 · Lectura comparada CM-01 a CM-03 · meta, contraste de decisiones y límites de consultas. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. CM-14-01 · Pages 53072201477 reutilizó el módulo en caché de LF. Aislar la importación con ?cm y probar con LF precargado. H11-10 · 531 claves falsas rechazadas. Comprobar 50 prácticas y 9 reservas por nivel. Preservar por huella el controlador previo y comprobar el nuevo en navegador. CI 53073676634, Pages 53074652498, marcador y contenido exactos. A–H con B independiente. 0 → 177 decisiones. Volver a verificar tras integrar. H14-03 · conservar 24 cierres y 10800 huellas. H15-03 · CONTINUE. Contract QA 53071626092, matriz 18373568064, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/evidence/ADM-ESPANOL-01-cm-c09-pages-e1.json) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-cm-bank.test.js · scripts/audit-teacher-pages.py · tests/adm-cm-c09.test.js


### Análisis de textos · STEM-05 · ax_m1

31 dic 2026 · ADM AA · c2melendez/academia-paa-phuma · main f4b39aa84420f19478837e7866637c1dfdbf7376 · ADM y STEM v2.2 · Análisis de textos AX-01 a AX-03 · finalidad, concesión y evidencia causal. PHUMA p. 6. 7.11 REVIEW_FULL_NATIVE_SCOPE por cambio de proveedor y grafo incompleto. AX-14-01 · Pages 53087067284 rechazó un filtro con MAX en vez de MCM. Se restauró el literal y se verificó la proyección de los 177 ID sobre el artefacto 18378200775. Revalidar en CI. CM-14-01 · importación aislada con ?ax. H11-10 · 531 claves falsas rechazadas. Verificar 50 prácticas y 9 reservas por nivel con el auditor de Pages. Proyección de revisión sin admisión. Exigir evidencia por ID y despliegue antes de adjudicar. H14-03 · conservar 25 cierres y 11250 huellas. H15-03 · MEASURE_AND_CONTINUE. Contract QA 53077601531, matriz 18375783401, 40+35. PLAY y SIM REVIEW, SIM requiere revisión de contrato. Sin SAC comparable del coordinador, tiempo activo ni ahorro. Sin PASS de mecanismo. Proyección de fichas pendiente del coordinador. Docente y H físico pendientes, sin calibración empírica. Examen desactivado.

[Fuente](../../qa/certification/ax-bank.mjs) · [Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · tests/adm-ax-bank.test.js · scripts/audit-teacher-pages.py

### Análisis de textos · STEM-05 · ax_e1

2026-12-31 · ADM AA · c2melendez/academia-paa-phuma main e6f087cbc324984cd59b67f879bdeda8b88b1574 · ADM y STEM v2.2. AX-01–03, finalidad, concesión y causalidad. 7.11 REVIEW_FULL_NATIVE_SCOPE. AX-01-01 y AX-H-02 · 627 estímulos distintos en Juegos, Estudio y Simulacro. Corrección de títulos M3 y control de las tres fuentes en Play. G → H → E → F, A–H individual, B desde el texto, variantes controladas. CI 53091455854, Pages 53092327776, marcador exacto y contenido cotejado. H14-03 · conservar los 25 cierres previos. H15-03 · CONTINUE, 0 → 177 en el expediente. Contract QA 53091364932, matriz 18382980649, 75 pares. PLAY 788b820b, SIM e6f087cb. Revisión de contrato SIM pendiente. Proyección --adm-only detenida por cambios externos. Solicitar sincronización completa al coordinador. Sin tasa activa, ahorro ni SAC comparable del coordinador. Sin cambio de dictamen de mecanismo. Verificar integración y proyección del coordinador. Docente, H físico y calibración pendientes. Examen global deshabilitado.

[Índice y continuidad](../certification/stem-adm-matrix-2026-12-16.json) · [Evidencia](../../qa/certification/evidence/ADM-ESPANOL-01-ax-c09-pages-e1.json) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53091455854) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53092327776)

**STEM-05 · AX · verificación de Pages**

1 ene 2027 · ADM y STEM v2.2 · Análisis de textos · c2melendez/academia-paa-phuma main 83d605cf6211b87e405789f4fb1744d98f297d24. 177 reactivos cotejados con el banco, la vista docente y sus explicaciones. 50 prácticas sin repetición y nueve reservas por nivel. 27 admisiones exclusivas. Cuatro pruebas de banco y E1, dos del lector. Cursor de PAA verificado. H11-10, H14-03 y H15-03 · cotejo posterior a E1. Marcador exacto. 7.11 REVIEW del alcance AX. Se conserva el C09 integrado sin sumar otro cierre. SAC CONTINUE solo en la ventana de ax_e1. El corte 53095121034 de coordinación antecede a los cierres en ambas ramas. El flujo del coordinador mide otro alcance y no acredita rendimiento de AX. Mantener separados los pendientes de vigencia transversal, revisión docente, H físico, lector de pantalla y medición empírica. Próxima acción, revalidar solo ante cambio de huella y conciliar el siguiente corte del coordinador. [Índice y continuidad · ax_pages_20270101](../certification/stem-adm-matrix-2026-12-16.json) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53097308778) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53096550143).

**Hallazgo · STEM-05 · Categorías gramaticales m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 287ed3a32c8b57c899a046aaf013ba45863f8a0b · adm/cg-m1-287ed3a3 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Categorías gramaticales. H11-10/H14-03/H15-03. 150 prácticas y 18 reservas propias, seis por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53096550143/18384536183). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo cg_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Categorías gramaticales e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 119be09e8d486e9c7908dca2ee31df549ed7c633 · adm/cg-e1-119be09e · 7.11 REVIEW_FULL_NATIVE_SCOPE · Categorías gramaticales. H11-10/H14-03/H15-03. 150 prácticas y 18 reservas propias, seis por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53096550143/18384536183). Adjudicación por ID tras M1. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo cg_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Sinónimos y antónimos m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main a8e05f67bb6ec2d070eb50ddc90f8beb2fb85ac6 · adm/sy-m1-a8e05f67 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Sinónimos y antónimos. H11-10/H14-03/H15-03. 150 prácticas y 12 reservas propias, cuatro por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53121656261/18394780652). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo sy_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Sinónimos y antónimos e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 57fb78a4c7de8076700d53a7d3f63b145981fa4a · adm/sy-e1-57fb78a4 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Sinónimos y antónimos. H11-10/H14-03/H15-03. 150 prácticas y 12 reservas propias, cuatro por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53121656261/18394780652). Adjudicación por ID tras M1. Integración de Play #675 y PAA #473 confirmada. H11-10 resuelto para el banco. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53095121034 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo sy_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Cohesión y coherencia m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 7d06fa7ce752f6e92d94e6366c8eeebd85baaa9c · adm/ch-m1-7d06fa7c · 7.11 REVIEW_FULL_NATIVE_SCOPE · Cohesión y coherencia. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53180094884/18417243464). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo ch_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Cohesión y coherencia e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 69c1d7fdf48b54efb525cadbbd74ddbfafc98cf4 · adm/ch-e1-69c1d7fd · 7.11 REVIEW_FULL_NATIVE_SCOPE · Cohesión y coherencia. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53180094884/18417243464). Adjudicación por ID tras M1. Verificar la continuidad de ambos consumidores. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo ch_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Morfosintaxis m1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 695d6ab63b2191fc5c6d0f35b037e1c883691e15 · adm/mf-m1-695d6ab6 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Morfosintaxis. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53206089764/18427864392). Sin admisión en M1. Verificar CI, marcador, H web y adjudicar por ID. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mf_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Morfosintaxis e1**

1 ene 2027 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 9ebb74ee49879be1c4e2f6b28614a4ecad55b486 · adm/mf-e1-9ebb74ee · 7.11 REVIEW_FULL_NATIVE_SCOPE · Morfosintaxis. H11-10/H14-03/H15-03. 150 prácticas y 27 reservas propias, nueve por nivel. Cursor de 80 iniciales sobre 1042, sin promover el legado (53206089764/18427864392). Adjudicación por ID tras M1. Verificar la continuidad de ambos consumidores. Controles de clave, duplicado y linaje vigentes en este corte. Verificar integración bilateral y despliegue final. SAC MEASURE_AND_CONTINUE. Sin tasa activa comparable. Corte 53172907796 anterior al consumidor. Proyección programada pendiente. Sin aval docente ni prueba física. [Recibo mf_e1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Homonimia y polisemia m1**

2027-01-02 UTC · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main f41f79bceb74b9c7f141e7df98f893409ec8a3c2 · adm/hp-m1-f41f79bc · 7.11 REVIEW_FULL_NATIVE_SCOPE · Homonimia y polisemia. 150 prácticas y 18 reservas, seis por nivel. Cursor inicial de 80 sobre 1.042 del legado. La partición nueva se verifica por separado. H11-10 · Contrastar las alternativas con las pistas de cada uso. H14-03 · Invalidar solo el linaje afectado si cambia una fuente. Revisar el despliegue, registrar H web y adjudicar cada ID. H15-03 · SAC MEASURE_AND_CONTINUE. Sin tasa activa ni ahorro comparable. El corte de coordinación 53172907796 antecede al consumidor. Proyección pendiente. Sin aval docente ni prueba física. [Recibo hp_m1](../certification/stem-adm-matrix-2026-12-16.json).

**Hallazgo · STEM-05 · Homonimia y polisemia e1**

2027-01-02 UTC · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main e06735a3d51af11c6665a5fd91f9feb3b840d30d · adm/hp-e1-e06735a3 · 7.11 REVIEW_FULL_NATIVE_SCOPE · Homonimia y polisemia. 150 prácticas y 18 reservas, seis por nivel. Cursor inicial de 80 sobre 1.042 del legado. La partición nueva se verifica por separado. H11-10 · Contrastar las alternativas con las pistas de cada uso. H14-03 · Invalidar solo el linaje afectado si cambia una fuente. Dictámenes individuales E1. Verificar integración de ambos consumidores y marcadores finales. H15-03 · SAC MEASURE_AND_CONTINUE. Sin tasa activa ni ahorro comparable. El corte de coordinación 53172907796 antecede al consumidor. Proyección pendiente. Sin aval docente ni prueba física. [Recibo hp_e1](../certification/stem-adm-matrix-2026-12-16.json).

**STEM-05 · Hiperonimia M1**

2027-01-01 Honduras · ADM/STEM v2.2 · AA c2melendez/academia-paa-phuma main 236e9ff7ac6d13f458b20700662be7cfac215d30 · adm/hy-m1-236e9ff7 · 7.11 REVIEW_FULL_NATIVE_SCOPE · H11-10 · H14-03 · H15-03 · Hiperonimia M1. 150 Estudio y 12 Simulacro. Se corrigieron explicaciones coincidentes de 54 avanzados. Prueba local de las cuatro opciones por ID. La revisión automática rechazó modificar el publicador común. Solo banco y pruebas, sin conexión a Pages. Pendiente autorización específica, validar cupos, agotamiento, exclusividad y claves en Pages. Corrección candidata. Sin PASS ni REUSE. Ventana local sin base comparable, horas activas y ahorro desconocidos. Coordinador 53172907796 con otros SHA de ADM. Pendientes E1 bilateral y proyección programada. [Recibo hy_m1](../certification/stem-adm-matrix-2026-12-16.json)

**STEM-05 · Hiperonimia · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main c40a852bd1dfdeeb3e1b64ec0cd25281203d7cb4 · [Recibo hy_pages](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · PAA. Faltaba conectar el banco. Proyección local con scripts/publish-cell-c09-pages.mjs, scripts/publish-hy-pages.mjs y tests/adm-hy-bank.test.js. HY_PROJECTED 150 + 12. Cuatro por nivel, agotamiento y exclusión. Sin nuevas admisiones. Validar 648 rutas por superficie y marcador en Pages antes de conciliar. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC VERIFY_CANDIDATE. Sin serie comparable ni ahorro estimado. Coordinador 53172907796 anterior, proyección programada pendiente. Sin aval docente ni H físico.

**STEM-05 · Hiperonimia E1 · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main ab00940154e23042b2a91945ab0f51d949e50384 · [Recibo hy_e1](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · AA. Publicador conectado en #482. Validar admisión por ID con tests/adm-hy-c09.test.js y public-c09.mjs. Estudio 150 y 12 reservas. Chromium 648 recorridos por superficie. C09 bilateral, 612 identidades. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC CONTINUE. Ventana local de adjudicación sin tasa activa comparable. Coordinador 53172907796 desfasado. Proyección pendiente por edición concurrente de UNI STEM-02, conciliar mediante el escritor programado. Sin aval docente ni H físico. Revalidar por cambio de contenido, fuente, oráculo, contrato o interfaz.

**STEM-05 · Adecuación y referente · 2027-01-01 Honduras**

ADM/STEM v2.2 · c2melendez/academia-paa-phuma main ed51d7a51a6e7a258da6878d7a8b981b639427b4 · [Recibo ar_m1](../certification/stem-adm-matrix-2026-12-16.json). H11-10 · H14-03 · H15-03 · AA. Faltaba la proyección de 150 ejercicios y 18 reservas. scripts/publish-ar-pages.mjs y tests/adm-ar-bank.test.js. Validar cupo, explicaciones y agotamiento de cada nivel. M1 sin admisiones. Verificar marcador y H antes de adjudicar. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC MEASURE_AND_CONTINUE. Sin horas activas ni ahorro comparable. Coordinador 53255204982, proyección de fichas pendiente. Sin aval docente ni prueba física.

### Adecuación y referente · E1 · 2 ene 2027

2027-01-02 · ADM/STEM v2.2 · c2melendez/academia-paa-phuma main 13265538ddb1d0ab5122c9f9ff19f770d4a498c1 · [ar_e1](../certification/stem-adm-matrix-2026-12-16.json) · [CI](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53257998932) · [Pages](https://github.com/c2melendez/academia-paa-phuma/actions/runs/53259069944). H11-10 · H14-03 · H15-03 · AA · 150 de Estudio y 18 reservas. 672 recorridos por superficie. Seis reservas por nivel en cinco formas. La alerta MAT-ARIT-01 no corresponde a esta cohorte. Brecha M1 resuelta en el producto observado. A–H por ID y B independiente. Conservar claves, huellas, transferencias y rechazo de alteraciones. Si cambia una dependencia, revalidar los ID afectados. 7.11 REVIEW_FULL_NATIVE_SCOPE. SAC CONTINUE. Sin horas activas ni ahorro comparables. Coordinador 53255204982 anterior a M1, política 76 archivos y 94 señales globales. Proyección y vigencia actuales pendientes. Sin PASS de mecanismos, aval docente, H físico ni medición empírica. Control stem_audit.py y test_stem_audit.py. Integración E1 sujeta a CI.
