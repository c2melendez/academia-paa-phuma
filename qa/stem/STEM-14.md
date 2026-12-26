# STEM-14 — Integridad de perfiles, contratos y dependencias sustantivas · ADM PAA

**Corte de auditoría:** 2026-12-26 · **Rama observada:** `main` · **HEAD con observación:** `449828f` (observación inicial)  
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

Pendientes de verificación CI para el commit que publica este observador.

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
