# STEM-01 — autoridad e interoperabilidad (PAA)

## Mecanismo

Registro de autoridad local, fuente, versión, dependencia Repaso/banco y contrato de puntuación para el subtema Célula en PAA. Interoperabilidad entre líneas (UNI, ADM, SCI) sin propagación de cambios entre repositorios. Cada línea mantiene su autoridad independiente.

## Instrumento PAA

- `qa/certification/adjudication-current.mjs` — adjudicación actual.
- `qa/certification/incremental-index.mjs` — índice incremental.
- `qa/certification/current-continuity-cursor.mjs` — cursor de continuidad.
- `scripts/phuma-pair-baseline.mjs` — baseline de pareja.
- `tests/adm-adjudication.test.js` — tests de adjudicación.

## Contrato de consumo

- Autoridad local registrada: HEAD, PR, CI, Pages.
- Fuente: matriz ADM de 15 celdas.
- Versión: 7.11.
- Dependencia Repaso/banco: registros de Estudio y juegos.
- Contrato de puntuación: 8 modelos (A-H).
- No se propagan cambios entre líneas (UNI, ADM, SCI independientes).
- Consumidor nativo preserva evidencia real del banco y enruta cada ID una vez.

## Verificación de paridad

- Test `STEM-01/05 current native consumer preserves actual bank evidence and routes every ID once` en `tests/adm-adjudication.test.js`.
- Test `STEM-01/05 recovers R219 current routing without historical cohort veto or inferred PASS`.
- Revalidación en CI run 49822018770 (validate 153506686180, browser-adm 153506688324).
- Artefacto: m0-verification 17012826874, digest sha256:4e977ad6fec9129ef968ad45f89a62fdeea7c1979520be9969f53d2edb24d44b.
- Pages run 49824100785, build 153514221508, deploy 153521522589.
- Public revision-docente.txt equals 5771f2b497352605dc75e086fb2f85b9bf0a124c.

## Huellas y dependencias

- PAA HEAD: 5771f2b497352605dc75e086fb2f85b9bf0a124c.
- Play HEAD: 7b0cd745aabec9eb2cbdaddfbe51d6321c5d02fb.
- Coordinator: 16784303847, sha256:5f3509344b73dea4249c06fce36637aac6bc12e85737141f1405668d207ed737.
- ADM_REVIEW pins: e8cad8d4b395a7e5d80a0b593adcceb2e928635a (Play), 02889ab9461a21c9b8d11626ce65c41499982eb2 (SIM).
- Mandato v2.2: ba4666a5089d04dafd6d1309e2ecab790452e775.

## Planificador 7.11

- `phuma-pair-baseline.mjs` se ejecuta en CI (validate job + browser-adm).
- El planificador 7.11 consume el índice RDG nativo.
- STEM-01 no crea PASS ni adjudica; registra autoridad local.
- Reconciliación de reader/schema/pins pendiente en scope autorizado.

## Estado

- estado_legacy: IMPLEMENTADO.
- estado_vigencia: VIGENTE.
- Alcance: solo autoridad e interoperabilidad local. No incluye propagación de cambios entre líneas, creación de PASS ni adjudicación.

## Residual

- Reconciliar reader/schema/pins en scope autorizado.
- Revalidar ante cambios en HEAD, PR, CI, Pages, matrices o mandatos.
- Rechazar revisiones no coincidentes.
- Conservar decisiones independientes (no transferir PASS).

## Próxima acción

Mantener la autoridad local. Reconciliar reader/schema/pins en scope autorizado. No reabrir sin cambio material. No abrir nueva propuesta de contenido.