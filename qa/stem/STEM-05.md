# STEM-05 · Evidencia incremental · PAA

**Parcial · 23 de diciembre de 2026**
Corte de main `1072b4748aab71a0a8e7dfd884155e3b2c5e4dfe`.

Ejecuté `node scripts/phuma-pair-baseline.mjs` sin línea base y después con `phuma-certification-continuity.json` del [artefacto 17012826874](https://github.com/c2melendez/academia-paa-phuma/actions/runs/49822018770/artifacts/17012826874) en `reports/stem05-reviewed-baseline.json`. SHA-256 del ZIP `4e977ad6fec9129ef968ad45f89a62fdeea7c1979520be9969f53d2edb24d44b`. El índice histórico de 989 IDs es solo referencia de identidad.

| Flujo | Estado | Distribución de los 1.042 IDs |
|---|---|---|
| M0 general | RECOVER_BASELINE | 849 completar, 17 reparar, 176 resolver bloqueos |
| STEM-05 con base | COMPARED | 866 revalidar, 176 resolver bloqueos |

La segunda ejecución reprodujo íntegramente el índice, las dependencias, el impacto y los lotes del trabajo STEM-05. Hay 53 IDs nuevos, cero retirados y 1.042 afectados. Las 29 huellas de dependencia coinciden con los archivos. La cobertura sigue siendo amplia e incompleta. Ninguno de los 8.336 criterios tiene fuente 7.11 vinculada. Los 60 controles locales de índice, ejecución, autoridad, QA y despacho pasaron. Completar los recibos individuales y el mapa transitivo por criterio antes de habilitar reutilización.

## Recibos verificados

- [m0-verification · ejecución 51437380009, trabajo 158945610229](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380009/job/158945610229) · [ZIP 17705278732](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380009/artifacts/17705278732) · SHA-256 `0ced276ebcd861fd993cb4c9feb60d0f9055b881c46ae9426771565d7e1067cc`
- [stem05-criterion-impact · ejecución 51437380028, trabajo 158945610669](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380028/job/158945610669) · [ZIP 17705578438](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51437380028/artifacts/17705578438) · SHA-256 `01cdd185025d8ffebba6df9a9ade1b12eb4eb40507bc3a86a764f949ece7c8bb`

Observación técnica sin nuevos PASS, autorización de REUSE ni publicación.
