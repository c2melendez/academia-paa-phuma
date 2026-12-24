# STEM-11 — Continuidad, cursor inicial y escritores exclusivos

**Estado:** IMPLEMENTADO en el cursor/CAS observado; REVALIDACIÓN PENDIENTE para el grafo fuente del planificador.  
**Autoridad:** OBSERVATION_ONLY_NO_PASS_NO_REUSE_NO_DISPATCH.

## E1 — Recibo

- [validate 159081994284](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/job/159081994284) · [ZIP 17722498738](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/artifacts/17722498738) · SHA-256 `267090e74043d0133b12c70e480de63c28ce79a8b0daef989d7f192d0c5a5217` attempt=1 checkout=83df30ef4ee04551dc761da4eaad07ee4474bf06

## E2 — Huellas de fuente y planificador 7.11

- SOURCE-FINGERPRINT path=qa/certification/current-continuity-cursor.mjs blob=c9f4cb22e3e090450765f3dbbd3be7a833e882f2
- SOURCE-FINGERPRINT path=qa/certification/continuity-cas.mjs blob=dc2368b9702d9e386dd4bb5dd3d8875d76990644
- SOURCE-FINGERPRINT path=qa/certification/incremental-index.mjs blob=0b6d06c15cc2df1c020044acb96ade23e994782f
- SOURCE-FINGERPRINT path=qa/certification/production-batches.mjs blob=586f4bf29052e2a2e516b7c1cd5fa1c27f5a5549
- SOURCE-FINGERPRINT path=scripts/phuma-pair-baseline.mjs blob=e84dd5e099dc062bb92fce6be19e1b260686e682
- DEPENDENCY-SNAPSHOT planner_revision=7.11 source_bound=0 source_unbound=8336 dependency_policy_complete=false snapshot_paths=29

## Resultado

El cursor entrega una primera ola de 80 IDs sobre 274 elegibles; quedan 1,042 IDs nativos y 90 frentes productivos, con 10 frentes de escritor diferidos. Los 80 IDs son una ola inicial, no un tope global. El límite de 450 por corrida se aplica solo cuando el contrato nativo del lote lo permite.

## Límites y siguiente acción

La política de dependencias sigue incompleta (0/8,336 fuentes vinculadas). Mantener CAS, checkout exacto y exclusividad por ID/archivo; no inferir lease de producto en vivo ni detener el trabajo por el tamaño de la primera ola.
