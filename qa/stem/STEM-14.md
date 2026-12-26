# STEM-14 — Integridad de perfiles, contratos y dependencias sustantivas · ADM PAA

**Corte de auditoría:** 2026-12-26 · **Rama observada:** `main` · **HEAD con observación y recibos E1:** `8f7057fba5ceb8a78dcb1865e268bec36c33107d` (observación inicial `449828f`)  
**Estado histórico del índice 2026-12-16:** pendiente de adjudicación para STEM-14. **Resultado de esta auditoría:** implementación estructural no observada para el consumo del perfil validado; vigencia actual REVALIDACIÓN PENDIENTE. Aceptación del producto: NO CONCEDIDA.

## 1. Alcance real e instrumentos nativos

- `scripts/qa-module.mjs`: selector de alcance por contenido (`cellCandidateScope`, `resolveCellCandidateScope`), reutilizado como análogo de detección de alcance.
- `scripts/publish-cell-exclusive-pending.mjs`: consumidor de artefactos y recibos de Célula; no declara `uni_review` ni consumo del perfil validado de Play.
- `.github/workflows/deploy.yml`: sustituye la condición histórica por `cell_scope`; mantiene restricciones de confianza y publicación.
- `.github/workflows/pages-docente.yml`: conserva restricciones de confianza, evento, rama protegida y publicación.
- Hallazgo: `BRANCH_NAME_GATE` persiste en nueve workflows.

## 2. Índice, planificador 7.11 y huellas

El planificador 7.11 y las huellas E2 se contrastan por separado; esta ficha no concede PASS ni REUSE. STEM-14 consume 01/02/05/06/07.

## 3. Recibos E1 contrastados

- Recibo E1: [Run 51985260357 / job browser-adm 160730746532](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357/job/160730746532) / [artefacto adm-r146-published-browser-h 17926608171](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357/artifacts/17926608171) · intento **1** · SUCCESS · rama `main` · checkout `8f7057fba5ceb8a78dcb1865e268bec36c33107d` · SHA-256 `cf2fd80436d8293dec3a73a59e917f98170c2e386a8710e6b639060dd0df3e49`.
- Run Validate and build Academia PAA PHUMA [51985260357](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357): SUCCESS, intento 1, evento `push`; jobs validate `160730746097` y browser-adm `160730746532`, en éxito. [Artefacto m0-verification 17927205074](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357/artifacts/17927205074) · SHA-256 `cbafdaa462a688c3242c015060e2af6b00bb6c3053ba9d5677173297f6a71ddf`. [Artefacto adm-r184-proportions-published-browser-h 17926204455](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357/artifacts/17926204455) · SHA-256 `2e3d8965dd7be7f5746cbfab0037a9356d57022b6df1c9b6b75954ebb50f0972`. [Artefacto adm-cell-partial-publication 17927137090](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260357/artifacts/17927137090) · SHA-256 `5fb77237a65c5f51b69ea51ca25f3bc9d33c0fa0a4433c8d2594ddbc72a7fd77`.
- [Run Auditoría STEM horaria 51985260245 / job test 160730746066](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260245/job/160730746066): intento 1 · SUCCESS · evento `push` · jobs stem05 `160730745731` y audit `160730885066`; ejecuta 68 pruebas, publica la observación local STEM-14 y adjunta [artefacto stem05-criterion-impact 17926301699](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260245/artifacts/17926301699) · SHA-256 `f19e943588c1de077b7ca26d655273a9428949fe2ff577dd5453eef20eed61fe`.
- [Run R54 bilateral visible screen 51985260255](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260255): SUCCESS, intento 1, evento `push`; [artefacto r54-bilateral-screen 17926830759](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51985260255/artifacts/17926830759) · SHA-256 `436a46c16f7a789f8d6fc817d4b1f7ae0885e396461a8b7a71da976fbac02359`.
- [Run Revisión docente - GitHub Pages 51986306033](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51986306033): SUCCESS, evento `workflow_run` sobre `8f7057f`, intento 1; jobs build `160734091199` y deploy `160734830619`, en éxito; [artefacto github-pages 17926138575](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51986306033/artifacts/17926138575) · SHA-256 `0f06a121b6bfc738d6e1beeea32f002a5005ba9a7fe4d37c87005535ef470463`.
- Estos recibos documentan CI sobre el commit que publica el observador STEM-14; no conceden PASS, REUSE ni adjudicación. La vigencia E1 sigue REVALIDACIÓN PENDIENTE.

## 4. Hallazgos

| ID | Hallazgo | Evidencia / límite | Estado |
|---|---|---|---|
| H14-01 | Consumo del perfil validado no acreditado | PAA no declara `uni_review` ni importa el validador de Play. | REVALIDACIÓN PENDIENTE |
| H14-02 | Compuertas por nombre de rama histórico persistentes | 13 condiciones `head_ref ==` en nueve workflows (`BRANCH_NAME_GATE`). | OBSERVADO |
| H14-03 | Drift E1/E2 | Pendiente de renovar E1 sobre el HEAD sucesor que cambie los instrumentos. | REVALIDACIÓN PENDIENTE |

## 5. Limitaciones

- El observador es estático: no ejecuta el validador real ni verifica rutas remotas.
- No se demostró en esta ventana una ruta completa con perfil validado en PAA.

## Observación local STEM-14 (2026-12-26)

Implementación observada: **False**. Vigencia de evidencia: **REVALIDACION_PENDIENTE**. Aceptación de producto: **NOT_GRANTED**. Hallazgos: `UNI_REVIEW_MISSING`, `VALIDATED_PROFILE_CONSUMPTION_MISSING`, `STEM14_NATIVE_TESTS_MISSING`, `BRANCH_NAME_GATE`. Esta observación es estática y no concede PASS ni REUSE.
