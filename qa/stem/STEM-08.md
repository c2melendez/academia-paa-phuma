# STEM-08 — productividad neta (PAA)

## Mecanismo

Medición de aceptación neta (PASS semánticos netos) y tiempo activo por alcance en PAA, separando neto/integrado/publicado. Las candidaturas y CI verde nunca suman. Dos ventanas consecutivas sin avance exigen intervención. Observación de solo lectura, sin adjudicación ni PASS.

## Instrumento PAA

- `qa/certification/macro-coverage.mjs` — función `productivityReview`.
- `scripts/phuma-pair-baseline.mjs` — invoca `productivityReview(ledger.productivity_observations)` y `cellPaceAction`.
- `qa/certification/continuity-cas.mjs` — verifica cursor nativo contra productivity report.
- `tests/stem-adm-mechanisms.test.js` — tests STEM-08.
- `tests/phuma-pair-certification.test.js` — tests de productividad.

## Contrato de consumo

- Proveedor: observaciones de productividad del ledger PAA.
- Verificación: net_semantic_pass, integrated, published son enteros no negativos; revoked >= 0; net >= -revoked.
- Candidaturas y CI verde nunca se incluyen en el PASS.
- Revocaciones se restan del neto.
- Ventanas sin avance consecutivas → INTERVENTION_REQUIRED.
- Duplicados de window_id o mezcla de comparison_scope → rechazo.
- Tasa de PASS por hora activa solo si hay duración.

## Verificación de paridad

- `productivityReview`: valida estructura de ventanas, conversiones, revocaciones, identidad de ventana.
- Test `STEM-08 PAA: productivity separates net/integrated/published and candidates or green CI never add`.
- Test `STEM-08: unknown windows, revocation and conversion stay distinct from net gain`.
- Test `STEM-08: reconcile losses with recorded revocations and exclude missing counts`.
- Test `STEM-08: bound Pages windows preserve the partial-build diagnosis and reject changed evidence`.
- Cell sim: published 18/18, windows_observed 2, new_pass 0.
- pace.py: COMPLETE_COHORT, net 0 across two windows.
- 12/18 admisiones previas, dos ventanas parciales DIAGNOSE. Seis admisiones downstream no son ganancias semánticas nuevas.

## Huellas y dependencias

- Cell sim published: 18/18.
- Cell sim windows_observed: 2.
- Cell sim new_pass: 0.
- Productivity status: MEASURE.
- pace.py: COMPLETE_COHORT.
- Net: 0 across two windows.
- CI run: 49806947168 (validate job 153453455435).
- Pages run: 49809055567.

## Planificador 7.11

- El consumidor PAA se ejecuta en CI (validate job + browser-adm).
- `phuma-pair-baseline.mjs` registra la observación en `continuity.productivity`.
- `continuity-cas.mjs` verifica cursor nativo contra productivity report.
- No se crea PASS, no se adjudica, no se publica.

## Estado

- estado_legacy: IMPLEMENTADO.
- estado_vigencia: VIGENTE.
- Alcance: solo medición de productividad neta por alcance. No incluye creación de PASS, adjudicación, publicación ni derechos cross-repository.

## Residual

- Revalidar ante cambios en ventanas observadas, revocaciones, conversiones, Pages artifacts, macro projection o entorno de prueba.
- Rechazar revisiones no coincidentes.
- Conservar decisiones independientes (no transferir PASS).

## Próxima acción

Mantener la medición de solo lectura. Revalidar solo por cambio de `productivityReview`, `cellPaceAction`, Pages artifacts o banco de admisiones. No abrir nueva propuesta de contenido.