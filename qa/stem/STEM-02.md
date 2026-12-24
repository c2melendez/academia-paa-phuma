# STEM-02 · Oráculos independientes · ADM PAA-PHUMA

**Estado:** IMPLEMENTACIÓN HISTÓRICA ACREDITADA; vigencia de dependencias/planificador actual en REVALIDACIÓN PENDIENTE.  
**Corte de lectura:** rama `main`, árbol `8406fcdd9cff2e2403379e79608b4fd0fbd69f4e`.  
**Alcance:** familias numéricas R207/R208/Operaciones/Genética y ocho modelos de puntuación del Simulacro. No acredita todas las familias no numéricas ni PASS pedagógico.

## Índice y huellas primero

Se inspeccionaron el índice nativo `qa/certification/incremental-index.mjs`, el impacto de criterios `qa/certification/criterion-impact.mjs` y el planificador `qa/certification/production-batches.mjs`. No se creó un segundo índice ni un planificador paralelo.

| Instrumento/dependencia | Ruta | Git blob |
|---|---|---|
| Oráculo de porcentajes R207 | `qa/certification/percentages-r207-oracle.mjs` | `6343a45d0e98dcf14d1693885d8d611d6f0c32f0` |
| Oráculo de fracciones R208 | `qa/certification/fractions-r208-oracle.mjs` | `b5a8f65c4e3ebaa705534ca0b629beaaee411918` |
| Oráculo de operaciones Simulacro | `qa/certification/operations-exam-oracle.mjs` | `30ed5930d39164fadfa670fdeab724139f875b44` |
| Oráculo de Genética | `qa/certification/genetics-study-oracle.mjs` | `686b07db51134e3dfd481bcfd539760fa48a0cc0` |
| Oráculo independiente de puntuación | `tests/stem-scoring-oracle.test.js` | `05da7df8706216f6aa591f706dc8e75b2bffda8b` |
| Motor de puntuación consumidor | `src/scoring/models.js` | `9811f140ffb12217aa187d461b75f8118e412409` |
| Huella transitiva y política de criterios | `qa/certification/criterion-impact.mjs` | `8b0a2cd03a9b3a8bfca5e1c2884f998313f30551` |
| Planificador nativo | `qa/certification/production-batches.mjs` | `586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549` |

**Hallazgo de dependencias:** `criterionDependencySnapshot()` construye una huella conservadora de dependencias compartidas para A–H, declara `graph_complete: false` y `BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC`. Por tanto, no acredita un grafo transitivo exacto por criterio; la propia política deshabilita reutilización selectiva. Es una salvaguarda fail-closed, no un defecto que deba sortearse.

## Oráculos y consumidores

Los oráculos numéricos reconstruyen claves a partir del texto visible, sin importar el generador ni tomar la clave almacenada como referencia. Operan con dominios explícitos, rechazan estímulos no soportados, claves erróneas y opciones equivalentes. El oráculo de Simulacro calcula independientemente ocho modelos; la prueba focalizada histórica cubrió 14 escenarios y 112 verificaciones modelo.

La matriz de observación registra suite focalizada `25/25 PASS` con casos positivos y negativos. Se conserva como E1 histórica, no como ejecución del HEAD actual.

## Recibo E1 histórico

- [CI validate · run 49806947168 · job 153453455435](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/job/153453455435)
- [Artefacto m0-verification · 17004943496](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49806947168/artifacts/17004943496) · SHA-256 `2928315f5bd020797aa7dca94ddad96c7931c52744fe29f84754c0e4925c75d1`
- Checkout de la observación STEM-02: `bb93c6ded0fbe7957c17c06cdd309f1bd10dd4e1`.
- Suite focalizada: `25/25 PASS`; 14 escenarios, 112 comprobaciones de los ocho modelos.

## Dictamen

- **Implementación:** demostrada para las familias enumeradas.
- **Independencia:** demostrada por reconstrucción desde estímulo y oráculo de puntuación separado.
- **Huellas transitivas:** presentes como conjunto conservador; política incompleta por criterio.
- **Planificador 7.11:** conserva la ruta nativa, pero no puede promover REUSE selectivo sin mapa completo y recibos compatibles.
- **Vigencia:** REVALIDACIÓN PENDIENTE para el checkout actual, hasta volver a ligar los recibos a la revisión E1 exacta y comprobar el consumo de los oráculos por ID.
- **No acreditado:** familias no numéricas completas, nuevos PASS semánticos, C09, revisión docente/empírica ni publicación adicional.

## Próxima acción concreta

Completar el mapa de dependencias A–H en el mecanismo existente, sin clonar el índice; luego ejecutar la suite focalizada y la ruta nativa del planificador en un checkout actual, conservando negativos y enlazando el artefacto real. No habilitar REUSE selectivo antes de esa verificación.
