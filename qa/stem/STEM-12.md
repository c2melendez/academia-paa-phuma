# STEM-12 — Aislamiento seguro y navegador de producción

**Estado de observación:** IMPLEMENTADO — VIGENTE para el job browser_adm de PAA; sin medición de ahorro.  
**Autoridad:** OBSERVATION_ONLY_NO_PASS_NO_REUSE_NO_DISPATCH.

## E1 — Recibos

- [browser_adm 159081994705](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/job/159081994705) · [ZIP 17724875417](https://github.com/c2melendez/academia-paa-phuma/actions/runs/51477593367/artifacts/17724875417) · SHA-256 `9dd7f3c9f0f4b56c726a93677e726ac8bab181df01b90d6917d59d973e7a8f20` attempt=1 checkout=83df30ef4ee04551dc761da4eaad07ee4474bf06
- [Play M4_real_browser 159077537244](https://github.com/c2melendez/desafio-gramatical/actions/runs/51475040932/job/159077537244) · [ZIP 17723585957](https://github.com/c2melendez/desafio-gramatical/actions/runs/51475040932/artifacts/17723585957) · SHA-256 `46deb7b7f031c677cb9e997b67753c56f15406a7fe2bb039ce13e8338540d504` attempt=2 checkout=3d99d26d642ede0f92fe1755ab1b37275b4b088d

## Resultado

El artefacto PAA `adm-r184-proportions-published-browser-h` registra 150 IDs y 1,200 rutas, con 0 PASS semánticos. El job browser_adm concluyó success. El artefacto M4 de Play del mismo ciclo registra `report.status=FAIL` por una navegación Firefox `NS_BINDING_ABORTED`; esa incidencia del productor permanece abierta y no queda saneada por el job PAA.

## Límites y siguiente acción

Mantener sesiones y salidas aisladas. No afirmar ahorro de wall/runner ni PASS de producto. Revalidar la navegación Firefox del productor Play de forma dirigida.
