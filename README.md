# Academia PAA + PHUMA

Aplicación web de preparación para admisión a la UNAH: **modo estudio**, con explicaciones al contestar, y **modo examen**, con 120 preguntas y duración de 170 minutos. Español, sin sección de Inglés.

## Ejecutar

```bash
npm run dev
npm test
npm run build
```

## Publicación

- **Aplicación publicada en GitHub Pages:** https://c2melendez.github.io/academia-paa-phuma/
- [Validación de GitHub Actions](.github/workflows/deploy.yml) comprueba el banco y la compilación.
- El [workflow de Pages](.github/workflows/pages-docente.yml) publica la revisión de `main` con CI exitosa para ese SHA. El [marcador de revisión](https://c2melendez.github.io/academia-paa-phuma/revision-docente.txt) identifica el SHA servido.

## Características

- Estudio por área, tema, subtema y dificultad; preguntas nuevas antes de las ya vistas; explicación tras cada respuesta.
- Simulacros de 120 preguntas: 30 Español, 30 Matemáticas, 20 Naturales, 20 Sociales y 20 Habilidades blandas.
- Tres niveles de dificultad pedagógica, cronómetro y recuperación de simulacro inconcluso.
- Calificación y retroalimentación tras finalizar; historial y exportación/importación JSON del progreso; modo oscuro.
- No requiere servidor ni cuentas; se usa `localStorage` del navegador. El progreso no se sincroniza entre dispositivos salvo exportación/importación.

## Banco y limitaciones

`data/curated.js` recoge preguntas originales conceptuales, `data/questionBank.js` construye el banco, `data/visualBank.js` aporta 180 ejercicios con datos gráficos originales, y `src/visualRenderer.js` dibuja diagramas accesibles en SVG sin descargar imágenes externas. La validación comprueba IDs, 4 alternativas diferentes y cobertura por área y nivel. A fecha de esta versión, el sistema contiene **989 preguntas** distribuidas entre los tres niveles; la cifra exacta se muestra en la portada. Algunas destrezas de Español se practican con el mismo material base y un enunciado adaptado a dificultad: esto **no equivale a tres fuentes independientes**. En Matemáticas existen ejercicios con números diferentes, pero con patrones de resolución comunes. La política de no repetición funciona a nivel de IDs y prioriza preguntas no vistas entre simulacros; al agotarse las opciones nuevas avisa y reutiliza, nunca duplica preguntas dentro de un simulacro.

El contenido es material didáctico **no oficial**, sin afiliación con UNAH o College Board. Los temas proceden de las guías suministradas por el usuario; los ítems no son copias literales de pruebas. Las habilidades blandas usan escenarios razonados propuestos para práctica y sus subtemas no deben considerarse temario oficial de PHUMA. Antes de usarse como evaluación de alto impacto se recomienda revisión de expertos de cada materia y profesores de Honduras.

## Ampliación

- Añadir filas a `data/curated.js`, respetando los ocho campos `[tema, subtema, enunciado, respuestaCorrecta, distractor1, distractor2, distractor3, explicación]`.
- Revisar y ejecutar `npm test` para verificar cobertura y unicidad.
- Para ejercicios matemáticos, ampliar plantillas con resultados comprobados en `mathQuestion` y mantener IDs estables para historial del alumnado.

## Privacidad

Los datos se almacenan localmente; no hay analítica, cookies de seguimiento ni envío de información personal.

## Ejercicios con figuras y gráficos (versión 2)

- **180 ejercicios visuales** (60 por dificultad) además del banco previo. Tipos: barras, líneas, sectores circulares, pictogramas, diagramas de dispersión cartesiana, triángulos rectángulos, paralelas cortadas por transversal y velocidad-tiempo.
- Los ejercicios visuales aparecen **en modo estudio y en modo examen**. Cada simulacro exige como mínimo 2 preguntas visuales en Español, 4 en Matemáticas, 1 en Naturales y 1 en Sociales (8 en total), manteniendo las 120 preguntas y su distribución oficial de áreas.
- Originales basados en **tipos de estímulos**, no en copias de preguntas o imágenes con copyright. Referencias: *Guía PRE-U UNAH 2026*, páginas impresas 23–26, 33, 53–58; *PAA, Prueba de práctica*, ejercicios de Matemáticas con barras/diagramas/figuras; *PAA, Guía de estudio* (College Board), apartados de análisis cuantitativo, gráficos y geometría.
- Algunos ejercicios reusan una estructura gráfica con valores diferentes; existe diversidad de estímulos, pero no deben interpretarse como 180 problemas conceptualmente independientes. Los datos demográficos o de talleres son **hipotéticos**, no estadísticas reales.
- Las imágenes se generan localmente como SVG responsivo con descripción accesible; se conservan en las sesiones de examen guardadas y en su revisión posterior.

## Revisión del instrumento y la escala de 1,600 (noviembre de 2026)

### Fuentes y jerarquía de evidencia

1. **Fuente primaria**: [Dirección de Admisiones UNAH](https://admisiones.unah.edu.hn/pruebas-de-admision/) y [Guía PRE-U 2026](https://admisiones.unah.edu.hn/assets/Uploads/GUIA-PRE-U-UNAH-2026.pdf), sobre estructura y temas oficiales.
2. **Fuente de comparación didáctica**: [PRONASA – Simulador PHUMA](https://pronasa.dashnexpages.net/simulador-phuma/), utilizado para orientar el nivel **intermedio**, no como patrón estadístico certificado. Su página accesible muestra discrepancias entre el total anunciado de 120 y distintos contadores (por ejemplo, “1 de 50”). La aplicación mantiene el formato oficial de la guía: 30/30/20/20/20.
3. **Banco propio**: todas las preguntas añadidas son originales, no reproducciones de los reactivos de terceros.

### Resultados: dos medidas que NO deben confundirse

- **Porcentaje real de aciertos**: `100 × correctas / 120`, con dos decimales.
- **Puntaje referencial sobre 1,600**: `redondear(1,600 × correctas / 120)` puntos, valor puramente **lineal y didáctico**; aparece con advertencia expresa de que **NO equivale al puntaje oficial UNAH ni predice el acceso a una carrera**. El resultado real puede depender de parámetros psicométricos, calibración, equiparación y/o criterios de admisión que no están disponibles para este banco. El porcentaje de aciertos es el dato transparente y objetivamente verificable.
- Se muestra también desglose por área y lista de subtemas a reforzar (con acceso directo al modo estudio). El historial conserva compatibilidad con resultados previos y utiliza la nueva visualización al abrirlos.
- **Ejemplo**: 90 aciertos → 75.00 % y 1,200/1,600 puntos referenciales. Los umbrales por carrera no deben inferirse a partir de esta conversión no calibrada.

### Dificultad por desempeño cognitivo, no por números mayores

- **Básico**: conceptos, cálculos directos, reconocimiento y aplicación inicial.
- **Intermedio**: casos aplicados, lectura de datos y razonamiento contextualizado; PRONASA se tomó como referencia pedagógica, sin copiar contenido.
- **Avanzado**: razonamiento multietapa, análisis de causalidad, comparación de evidencias, interpretación avanzada de gráficas, geometría y resolución de problemas con varias operaciones. El generador impone cuotas mínimas de casos analíticos (8 Español, 12 Matemáticas, 10 Naturales, 8 Sociales, 5 Blandas) y prioriza visualizaciones multietapa.

### Cobertura y auditoría de temarios

El banco ahora contiene **989 registros identificados**: 756 originales de la versión anterior + 32 de fundamentos + 66 de razonamiento aplicado/avanzado + 15 de visualización multietapa+ 23 de cierre de brechas curriculares + 36 de lectura extensa + 17 de razonamiento con retroalimentación por alternativa. Es un conteo de registros, **no de modelos conceptuales completamente independientes**. Persiste una dependencia de plantillas parametrizadas para parte de la práctica. Se reforzaron, entre otros, morfosintaxis, hiperonimia, elisión, MCD/MCM, inecuaciones, cuadráticas, sólidos, dispersión, método científico, biomoléculas, fotosíntesis, agroquímicos, conversiones físicas, husos horarios, neoliberalismo y estratificación.

`npm run audit` detalla la cantidad de preguntas por materia y dificultad, así como cantidad de reactivos por subtema y nivel para detectar las áreas que aún tienen pocos ejercicios. La auditoría automatizada confirma al menos una pregunta por subtema declarado **en cada uno de los tres niveles** (cero brechas vacías, ver `npm run audit`); esto no debe interpretarse como cobertura exhaustiva ni validación psicométrica. El componente habilidades blandas no cuenta en la guía oficial con un desglose exhaustivo de preguntas; sus escenarios son didácticos, no una reproducción certificada.

**Nota:** este software es independiente de la UNAH, no emite dictámenes de admisión y no reemplaza la guía oficial ni sus procedimientos de calificación.


## Auditoría pedagógica complementaria StuDocu (16 de noviembre de 2026)

Documento de trazabilidad: [docs/auditoria-studocu-2026.md](docs/auditoria-studocu-2026.md). El material de StuDocu es **aporte de usuarios y algunas vistas previas son Premium**; no es una fuente oficial de estructura ni calibración. Se conservaron las reglas de [admisiones UNAH](https://admisiones.unah.edu.hn/pruebas-de-admision/) y no se copiaron ejercicios protegidos ni contenido no accesible.

**Cambios funcionales**: 9 lecturas originales extensas con 36 reactivos y sus fundamentos (un pasaje ofrece varias preguntas), 17 nuevas preguntas originales con explicación particular para cada alternativa, nuevo subtema «Adecuación y referente», y simulacros organizados por áreas oficiales en el orden Español, Matemáticas, Ciencias Naturales, Ciencias Sociales y Habilidades Blandas. Las preguntas de una misma lectura aparecen juntas. Se conservan los niveles pedagógicos y la escala referencial /1600, siempre distinguida del porcentaje real de aciertos.

**Control automatizado**: las pruebas verifican respuestas numéricas equivalentes entre alternativas, el cálculo correcto de las 180 preguntas visuales originales (geometría y gráficos), el grupo de tres preguntas de una misma lectura por examen y la cobertura temática. Un registro no equivale a un ítem validado estadísticamente; la auditoría humana por especialistas sigue siendo necesaria.


## Revisión pedagógica de Matemáticas y Español (fase 2026-11-16)

Informe verificable: [Auditoría de Matemáticas y Español](docs/auditoria-pedagogica-matematicas-espanol-2026.md).

- **Matemáticas**: motor paramétrico revisado (`data/mathEngine.js`), con 270 reactivos, explicaciones específicas por alternativa y pruebas independientes que recalculan cada resultado. Cada examen incorpora como máximo 2 variantes de una misma plantilla matemática.
- **Español**: 20 nuevos ejercicios distintos en niveles intermedio y avanzado; los exámenes de dichos niveles evitan las 72 reformulaciones básicas previas. Las reformulaciones permanecen señaladas como repaso en modo estudio. Las 36 preguntas básicas tienen explicaciones conceptuales revisadas en `data/spanishExplanations.js`.
- **Transparencia**: `npm run audit:quality` informa la proporción del banco con explicación detallada por alternativa y los contenidos que comparten plantillas. Hay **989 registros**, pero no equivalen a 965 modelos de pregunta independientes ni a una certificación de dificultad PHUMA.
- **Calificación**: el valor /1600 sigue siendo orientativo, lineal y no oficial; el porcentaje real mide solamente aciertos en el simulacro.


## Auditoría disciplinar de Naturales/Sociales e informes de preguntas

Se añadieron **24 ejercicios originales** (12 intermedios y 12 avanzados) de Ciencias Naturales y Sociales, con cuatro alternativas y explicación específica por distractor. Se precisó un fundamento previo sobre entrecruzamiento de cromátidas no hermanas en meiosis I. Los contenidos se contrastaron con la **Guía PRE-U UNAH 2026**, secciones de entorno natural (páginas impresas 7–9) y entorno social (página 10). Este trabajo es editorial y parcial, no una validación psicométrica de todo el banco.

Ahora puedes **reportar una pregunta problemática** desde modo estudio, examen o revisión. Los informes se almacenan solo en el navegador y se pueden exportar en JSON desde **Mi progreso**. Por privacidad, **no se envían automáticamente**, no generan issues en GitHub y no incluyen la respuesta del alumno. Las notas son voluntarias y deben omitir datos personales. También es posible borrar los informes sin borrar los resultados.

El banco contiene **989 registros identificados**; **311** disponen de una explicación específica por cada alternativa. Los demás mantienen fundamentos de solución, con oportunidades de mejora editorial. Consulta [docs/auditoria-naturales-sociales-reportes-2026.md](docs/auditoria-naturales-sociales-reportes-2026.md) y ejecuta `npm run audit:quality` para el estado verificable.


## Desempeño por pregunta y preparación de un estudio piloto (noviembre de 2026)

La sección **Mi progreso** incluye ahora un panel local de estadísticas para cada reactivo: respuestas, aciertos, porcentaje, tiempo medio medido y filtros por materia y dificultad. Los datos distinguen estudio y examen, se pueden **exportar voluntariamente** en JSON o eliminar sin borrar el historial de notas.

Los indicadores «Reforzar», «Dominado en práctica» y «Revisar tiempo» se habilitan solo cuando la misma pregunta acumula al menos **5 intentos** en este navegador. Se trata de pistas de estudio personales, **no de dificultad psicométrica poblacional**. Los reportes manuales de posibles errores siguen siendo locales y no constituyen evidencia automática de ambigüedad. No se recopilan respuestas elegidas, cuentas o información personal, ni se envían estadísticas a un servidor.

Las métricas registran observaciones nuevas; **no reconstruyen tiempos de intentos anteriores**. En el examen se consolida un intento por pregunta respondida únicamente cuando se entrega el simulacro. La media de tiempo es aproximada, con exclusión de pausas conocidas y límite por respuesta. El porcentaje y el puntaje referencial /1600 del simulacro se conservan sin modificación.

Para prevenir regresiones, la compilación requiere la verificación de sintaxis `npm run check:syntax` y la suite incluye una prueba integrada de los recorridos de estudio, examen y estadísticas. Véase el documento [Métricas locales y protocolo de piloto](docs/metricas-locales-y-piloto-2026.md).


## Evaluación didáctica por ocho modelos (ADM-SIM-SCORE-001 v1)

Se conserva el porcentaje exacto y el indicador lineal /1600 anterior. Al entregar se calculan los tres lineales, Rasch 1PL, 3PL con a=1 y c=0.25, 2PL con a variable, y porcentajes académico y total. El criterio interno exige simultáneamente ≥1000 en los seis modelos de puntos y ≥70% en los dos porcentajes. Los modelos lineal_100 y lineal_120 admiten 0, como en la fórmula original y el Python; solo TRI y lineal_200_1600 están acotados a [200,1600]. 70 académicos y 84 totales son necesarios, no siempre suficientes con parámetros diferentes. EAP usa 81 puntos de −4 a 4, prior normal estándar, D=1.702 y escala 900+200θ. 3PL es la variante con azar de referencia, no modelo oficial.

Los niveles de práctica existentes se mapean de forma provisional: básico → fácil (b=-1,a=.8), intermedio → intermedia (0,1), avanzado → difícil (1,1.2). Los extremos muy_facil y muy_dificil pueden declararse con scoringDifficulty solo con revisión curricular; no se inventa una calibración ni se cambia el banco. Parámetros unidos al ítem e independientes de la posición; el banco mixto de referencia se usa solo en el API vectorial y las pruebas de paridad Python. Rasch/3PL usan a=1. Blancas/errores=0; habilidades blandas usan la clave existente como afinidad didáctica, incluida solo en lineal_120 y porcentaje_120. Bajo <50%, Medio 50–74%, Alto ≥75%. Se reporta una brecha aproximada por modelo, no garantía de admisión.

El historial local conserva los valores, umbrales y resultado de los ocho modelos con versión; los intentos antiguos sin respuestas/parametrización suficiente conservan sus cifras originales sin estimar datos faltantes. La sección se muestra solo al finalizar o consultar historial. El build vigente agrega la capa después de las proyecciones históricas R128/R191, sin alterar sus fuentes fijadas; npm run dev sirve la proyección vigente. Este cambio no implementa la separación de bancos de ADM-SIM-EXAM-001 ni adjudica reactivos. El selector legado conserva sus límites hasta esa migración; no se acredita capacidad contractual. No equivale a la escala oficial de UNAH, no predice ingreso por carrera y requiere calibración empírica para uso psicométrico.

La práctica de examen compartida queda identificada explícitamente como provisional. El acceso al Simulacro contractual aparece deshabilitado hasta implementar y demostrar el banco exclusivo y su selector; la práctica anterior y su historial se conservan. No se cuentan intentos legados como formas contractuales.


## Continuidad ADM — cierres y siguientes subtemas

### Cierres curriculares integrados

**Operaciones, Célula, Proporciones y Fracciones tienen cierre curricular C09.** La [continuidad nativa de Play](https://github.com/c2melendez/desafio-gramatical/blob/main/qa/certification/rdg/continuity-v242.json) conserva sus selecciones, decisiones por identidad y recibos bilaterales. Los recuentos siguientes resumen esos expedientes; no conceden nuevas admisiones ni sustituyen su comprobación.

| Subtema | Alcance | Juegos Play | Estudio PAA | Simulacro exclusivo PAA | C09 |
| --- | --- | ---: | ---: | ---: | --- |
| Operaciones | MAT-ARIT-01 | 450 | 150 | 24 | PASS |
| Célula | NATURALES-01 | 450 | 150 | 18 | PASS |
| Proporciones | MATEMATICAS-01 | 450 | 150 | 24 | PASS |
| [Fracciones](qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-c09-pages-e1.json) | MATEMATICAS-01 | 450 | 150 | 24 | PASS |

- **Operaciones:** mantener la selección histórica de 450 Juegos y la revisión bilateral de Repaso R5. Estudio conserva 105 identidades y 45 sucesores, para un total activo de 150; Simulacro conserva 24 admisiones. Consultar los recibos nativos de [Estudio](qa/certification/evidence/ADM-MAT-ARIT-01-estudio-native-admissions.json) y [Simulacro](qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json), junto con `c09_integral_receipt` de Play. Las referencias anteriores a los 24 exclusivos como un banco meramente candidato quedan superadas por estos recibos.
- **Célula:** los [PR #269](https://github.com/c2melendez/academia-paa-phuma/pull/269) y [#270](https://github.com/c2melendez/academia-paa-phuma/pull/270) integraron las **146 nuevas adjudicaciones de Estudio y seis de Simulacro**. Sumadas a las cuatro y doce previas, respectivamente, completan 150 y 18. Recuperar la [adjudicación por ID y huella](qa/certification/evidence/ADM-NATURALES-01-c09-adjudication.json), su [recibo E1 de Pages](qa/certification/evidence/ADM-NATURALES-01-c09-pages-e1.json) y el [lector C09](qa/certification/cell-c09-adjudication.mjs). El estado histórico `PENDING_PAGES` del primer recibo se resuelve mediante el E1 posterior; no se reescribe ni se interpreta aisladamente como trabajo pendiente.

**Continuidad entre sesiones:** recuperar estos cierres antes de producir, adjudicar o planear CI. No volver a generar posiciones ocupadas, readjudicar los 146 + seis ni reiniciar P0/P1/P2 por un cambio de sesión, un cursor antiguo, una etiqueta histórica o un resumen macro que todavía no incluya la proyección final de Pages. Reabrir únicamente cuando exista evidencia material de un defecto, una identidad cambiada o una dependencia incompatible; registrar la causa y revalidar los IDs, criterios y consumidores afectados. Mantener los demás PASS, selecciones y testigos históricos.

### Publicación, revisión docente y capacidad global

El cierre curricular y su expediente se conservan mientras se concilia cualquier diferencia de publicación. Antes de informar o repetir una acción, consultar CI, el workflow de Pages y [`revision-docente.txt`](https://c2melendez.github.io/academia-paa-phuma/revision-docente.txt) del SHA exacto; comprobar también los módulos servidos.

En Célula, la incorporación física de los seis reservados y su entrada en `EXCLUSIVE_ADMISSIONS` ocurrieron en etapas distintas. Comprobar ambos conjuntos por ID y filtrar Operaciones y Célula: el estado consolidado de estos dos subtemas contiene **42 exclusivos y 42 admisiones** (Operaciones 24 + Célula 18). Si el artefacto servido conserva, dentro de esos dos subtemas, 42 exclusivos y 36 admisiones (Célula 12), resolver solamente la publicación de las seis admisiones ya adjudicadas. Si ya contiene las 42 admisiones y satisface CI/Pages/marcador, dar por conciliado ese pendiente; no conservarlo por un informe anterior ni reabrir C09. Estudio Célula se verifica en `data/cellStudyPublished.js`: 150 identidades, 50 por nivel.

La conciliación macro debe consumir los recibos y la proyección final: el resumen generado antes de esa proyección puede conservar 300 admisiones históricas de Estudio y 36 exclusivos sin reflejar todavía Célula completa. Esa omisión del resumen no revoca los expedientes. El contador de cierre no incluye como subtemas nuevos las sustituciones, la corrección del resumen ni una nueva publicación del mismo contenido. Con Proporciones, el total de estos tres subtemas asciende a 1350 Juegos, 450 de Estudio y 66 exclusivos. Repaso se cuenta aparte.

La revisión docente permanece `PENDING` y la evidencia empírica `NOT_RUN` en los recibos de estos cierres; se gestionan por separado. El Simulacro completo continúa condicionado por [ADM-SIM-EXAM-001](qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json): 1.800 exclusivos admitidos y cinco formas reales por nivel. Los fixtures de las pruebas no cubren ese déficit. Esta nota de continuidad no activa ADM v2.1 ni modifica esas condiciones.

### Siguientes frentes según elegibilidad

1. **Idea principal:** la continuidad de Play la sitúa en P1 y `RDG_READY`; recuperar el banco trabajado, adjudicarlo y fijar su selección P2. No contar esa elegibilidad como cierre.
2. **Proporciones.** Conservar los 624 identificadores del [recibo C09](qa/certification/evidence/ADM-MATEMATICAS-01-PROPORCIONES-c09-pages-e1.json). Revisar las observaciones docentes por ID y huella. Tras cada publicación pertinente, verificar las 66 identidades y admisiones exclusivas en el artefacto final de Pages, incluidas las 24 de Proporciones. Mantener bloqueado el examen completo.
3. **Fracciones.** Consultar el recibo público C09 de los seis objetivos. Conservar 450 Juegos, 150 Estudio y 24 Simulacro. Porcentajes se evalúa por separado.
4. **Lectura crítica y Genética:** continuar cuando su alcance sea elegible y esté libre de otro escritor. Recuperar [PAA #253](https://github.com/c2melendez/academia-paa-phuma/pull/253), su observación de compatibilidad [#254](https://github.com/c2melendez/academia-paa-phuma/pull/254) y [#43](https://github.com/c2melendez/academia-paa-phuma/pull/43), respectivamente, junto con sus contrapartes Play. Resolver los pendientes de integración y evidencia existentes antes de duplicar lotes o auditorías.

La siguiente selección depende de la continuidad nativa, los PR activos y la vigencia de cada recibo.

## Corte de decisiones 2026-12-14
[Registro local del corte](docs/CORTE_STEM_2026-12-14.md) · [ADM v2.2](https://github.com/c2melendez/Academia_Play/blob/d1cd4bd1500211ed2c333061e5628bd54d902dfb/sistema-maestro/stem/v2.2/PROMPT_ADM.md) y [STEM v2.2](https://github.com/c2melendez/Academia_Play/blob/671d1b7951f4e0ee26be3653940dba575722913c/sistema-maestro/stem/v2.2/PROMPT_MAESTRO.md). Publicación exclusivamente en GitHub Pages. Las versiones consolidadas son definitivas y vigentes desde el 16-dic-2026; la migración de lectores, esquemas y pines se verifica por impacto y los cierres vigentes se conservan por impacto, no por SHA.

### Certificación pedagógica abierta · 23 de diciembre de 2026

En todos los subtemas de ADM, incluidos los cerrados, prevalece esta regla sobre las instrucciones de recuperación y las colas anteriores. Ningún ZIP, archivo privado, nombre de archivo, firma interna, trámite de entrega o reconstrucción de un expediente histórico es requisito para certificar. Los archivos privados son opcionales. Nunca solicitar su entrega si la evidencia es reproducible. No publicar datos personales, notas internas ni credenciales.

Usar primero los reactivos públicos y las decisiones nativas de la versión actual. Recalcular automáticamente identidad, correspondencia con el objetivo, respuesta desde el estímulo, distractores y explicación, cobertura por nivel, práctica y transferencia. Reutilizar la evidencia vigente por componente y versión. Si falta evidencia, ejecutar la comprobación directa y registrar el resultado por ID. Una huella aislada no demuestra aprendizaje. Corregir únicamente la discrepancia concreta y continuar con los demás IDs sin reabrir cierres válidos.

Distinguir el dictamen pedagógico, la conciliación curricular C09, la publicación y la observación docente, física o empírica. Los trámites de publicación no impiden emitir el dictamen pedagógico. Acreditar cada estado solo con evidencia propia. Conservar A–H, B verificado, accesibilidad, exclusividad de bancos, cobertura bilateral y el examen global deshabilitado. No duplicar plazas ni inferir observaciones humanas de pruebas automáticas.
