# STEM-07 — consumo de capacidades compartidas (Cell)

## Mecanismo

Consumo de solo lectura de las capacidades agregadas publicadas por Play para el subtema Célula, verificando coherencia con el banco de Estudio nativo de PAA. No transfiere reactivos, claves ni admisiones.

## Instrumento PAA

- `qa/certification/cell-current-parity.mjs` — funciones `matchCellProvider(provider, records)` y `observePlayCellProvider(request, records)`.
- `scripts/phuma-pair-baseline.mjs` — invoca `observePlayCellProvider(fetch, cellStudy.records)` y registra `continuity.play_cell_provider`.
- `tests/stem-adm-mechanisms.test.js` — test `STEM-07: absent and altered Play capabilities never propagate item data`.
- `tests/adm-cell-uni-procedure-links.test.js` — test `STEM-07: even complete totals cannot hide a broken guided link or transfer` (línea ~549).

## Contrato de consumo

- Proveedor leído desde `https://raw.githubusercontent.com/c2melendez/desafio-gramatical/9ee7b0b19aaa6baed0860779de3b1fb356e2ba9c/qa/stem/cell-provider.json`.
- Verificación: `redirect: 'error'`, timeout 10s, digest SHA-256 exacto (`9a18e20a0c23dd097394be6953e261698349f3eeff10dd3aa31b49078ea7982f`).
- Solo se consumen metadatos agregados: version, mapping, checks, plan_sha256, objectives, families, feedback, coverage.
- No se importan código ejecutable, contenidos de ruta, identidades de reactivos ni decisiones.

## Verificación de paridad

- `matchCellProvider`: valida estructura del provider (8 claves exactas), version 3, 105 familias, plan_sha256, 4 objetivos, 9 celdas coverage, feedback = suma de coverage, checks exactos.
- 150 registros de Estudio: 30 por CE-01/CE-02/CE-04, 60 por CE-03.
- Cada registro debe tener `repasoBridge` con al menos un ID presente en `guided` del objetivo correspondiente.
- Niveles basico/intermedio/avanzado presentes por objetivo.
- Test negativo: provider ausente o alterado → status REVIEW, publication_authorized false, sin propagación de datos privados.

## Huellas y dependencias

- providerRevision: `9ee7b0b19aaa6baed0860779de3b1fb356e2ba9c`.
- providerDigest: `9a18e20a0c23dd097394be6953e261698349f3eeff10dd3aa31b49078ea7982f`.
- plan_sha256: `654b6ffca81205c23d50b422207c29728f0451590286143ddf0c4d37ae322dfa`.
- Validators históricos: `5566cdf1a7d753e06b17ffa113208b034b092af0`, `39f4a460e458db7f69f01e79c4c3e07f423d3115`.

## Planificador 7.11

- El consumidor PAA se ejecuta en CI (validate job + browser-adm).
- `phuma-pair-baseline.mjs` registra la observación en `continuity.play_cell_provider`.
- No se crea PASS, no se adjudica, no se publica.

## Estado

- estado_legacy: IMPLEMENTADO.
- estado_vigencia: VIGENTE.
- Alcance: solo contrato agregado de enlaces guiados Cell. No incluye redistribución de motores, equivalencia de UI, otras rutas, claves, PASS de producto, C09, publicación ni derechos cross-repository.

## Residual

- Revalidar ante cambios en plan, pool, R147, modelos CE01, bytes del proveedor, registros de Estudio, consumidor o entorno de prueba.
- Rechazar revisiones no coincidentes.
- Conservar decisiones independientes (no transferir PASS).

## Próxima acción

Mantener el consumo de solo lectura. Revalidar solo por cambio de `matchCellProvider`, `observePlayCellProvider`, provider bytes o banco de Estudio. No abrir nueva propuesta de contenido.