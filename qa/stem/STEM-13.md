# STEM-13 — Selector vivo y continuidad de rama

**Estado de observación:** IMPLEMENTADO — VIGENTE para el selector content/scope observado; publicación parcial sin aceptación.  
**Autoridad:** OBSERVATION_ONLY_NO_PASS_NO_REUSE_NO_DISPATCH.

## E1 — Recibo

- [browser_adm 159081994705](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/job/159081994705) · [ZIP 17724121650](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/artifacts/17724121650) · SHA-256 `fbd9da4a8c71405dafac0d182a122574b5a5bca378a1fb864515675f2469da17` attempt=1 checkout=83df30ef4ee04551dc761da4eaad07ee4474bf06

## E2 — Huellas de fuente

- SOURCE-FINGERPRINT path=qa/certification/cell-family-reconciliation.mjs blob=94667730b363f3369d3655c31ebbfa5168bb896d
- SOURCE-FINGERPRINT path=qa/certification/cell-focus-dossiers.mjs blob=03e98fe590f91b44ecd74d44d03d61e9521d9e30
- SOURCE-FINGERPRINT path=qa/certification/cell-publication-e1.mjs blob=afcd52d603c98b1168cc8cd1359d6c0fafcce354
- SOURCE-FINGERPRINT path=qa/certification/cell-study-current-evidence.mjs blob=5c930d7a9d0375cb88c8d47a75159e5494626b5c
- SOURCE-FINGERPRINT path=tests/stem-adm-mechanisms.test.js blob=6cff49f34f890afb8fa98916d8c69831a15a3abe

## Resultado y límites

El selector sigue basado en contenido/alcance y la misma decisión controla pruebas y carga de artefactos. El artefacto parcial contiene 18 registros; estado docente PENDING, estado empírico NOT_RUN y 0 PASS nuevos. La corrida bilateral concluyó success, pero main no tenía una rama candidata; no se infiere PASS bilateral.

## Siguiente acción

Completar evidencia docente y empírica y mantener la continuidad por SHA exacto. No usar el nombre histórico de una rama como autoridad.
