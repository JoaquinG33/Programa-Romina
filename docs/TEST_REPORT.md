# Informe de pruebas

Fecha de la última ejecución: 2026-12-12. Entorno: Windows 11, Node 22, Vitest 5.1.2 (jsdom y fake-indexeddb) y el navegador integrado de Claude (Chromium).

Este informe distingue entre lo **ejecutado y aprobado**, lo **verificado manualmente** y lo **no probado**. Nada de lo que figura como aprobado deja de haberse ejecutado.

## 0. Material de estudio y refinamiento visual (2026-12-12)
**Resultado: `npx tsc --noEmit` sin errores; `npm test`: 10 archivos, 284 pruebas, todas aprobadas; `npm run build` compila.**

| Qué | Cómo | Resultado |
|---|---|---|
| `tests/study.test.ts` (202 pruebas, nuevo) | Formato de capítulos; por capítulo, conceptos, figuras, ciclos, documentos, anclas y citas; páginas citadas dentro del PDF; vocabulario en común con la página citada; cada concepto con su capítulo; «Aprender» del plan; duraciones | Todas aprobadas. La comprobación de vocabulario no marca ningún bloque (tope admitido: 5 %). La prueba «cada concepto tiene capítulo» detectó que `hon-quitridios-zigos` no estaba enlazado aunque el capítulo lo desarrolla; corregido |
| Desborde a 375 px | Script de `scrollWidth` en 18 rutas y varios capítulos | Encontró que las citas sin espacio entre sí ensanchaban los capítulos a 626 px; corregido con un separador de texto real. 0 desbordes restantes |
| Índice del capítulo | 375 px y 1280 px, también al cambiar de tamaño | Plegado en pantallas angostas, abierto en las anchas |
| Temas | Capítulos, mapa, unidades y plan en claro y oscuro | Sin problemas de lectura; tablas, notas y figuras legibles en ambos |
| Búsqueda | «fusión triple», «zigospora» | Devuelve las secciones de los capítulos. Los fragmentos mostraban asteriscos del Markdown; corregido |
| Sin conexión | Build de producción, cargar una vez, apagar el servidor, recargar un capítulo y buscar | El service worker precargó 54 recursos, incluidos los capítulos; capítulo y búsqueda funcionan sin red |
| Plan y unidades | Captura de «Próximos días» y de Unidades | Agenda en columnas (fecha, actividad, tema, duración); unidades sin círculos y «Sin práctica» en gris |

**No probado en esta tanda:** lector de pantalla real y navegadores distintos de Chromium. Tampoco hubo una revisión por un docente de la materia (ver MATERIAL_DE_ESTUDIO.md).

## 1. Pruebas automáticas: `npm test`
**Resultado: 9 archivos, 82 pruebas, todas aprobadas** (última ejecución tras la auditoría de recursos visuales del 2026-12-09; las 10 pruebas nuevas están en `tests/visuals.test.ts` y se detallan en AUDITORIA_RECURSOS_VISUALES.md §6).

| Archivo | Pruebas | Qué cubre |
|---|---|---|
| `tests/content.test.ts` | 12 | Ids únicos; contenido no vacío; prerrequisitos sin ciclos; referencias cruzadas (preguntas, tarjetas, visuales, ciclos, labs, glosario); visuales con implementación; respuestas válidas por tipo; los 10 tipos presentes; páginas citadas dentro del PDF; bloques «fuente» con cita; conceptos fundamentales con preguntas y tarjetas; coherencia de ploidía en los ciclos |
| `tests/engine.test.ts` | 33 | Normalización y tolerancia a erratas; corrección de los 7 formatos de respuesta y crédito parcial; clasificación del tipo de error; **modelo de dominio** (leer ≠ dominar; un acierto ≠ comprendido; muchos aciertos el mismo día ≠ consolidado; retención que decae); FSRS; armado de examen, diagnóstico, «solo errores», intercalado, adaptativo e informe; repaso rápido dentro del tiempo y por unidad; plan de estudio (reparto, descanso, prerrequisitos, falta de tiempo, fecha pasada); Feynman heurístico (no evalúa lo que no puede); cuaderno de errores; recomendaciones con motivo |
| `tests/persistence.test.ts` | 10 | IndexedDB real (fake-indexeddb); borrar todo; exportación sin credenciales; ida y vuelta exportar → importar; almacén en memoria; rechazo de archivos ajenos, versiones futuras, otra asignatura, estructuras inválidas y **campos de credenciales**; advertencias por ids desconocidos |
| `tests/search.test.ts` | 6 | Tipos indexados; insensibilidad a tildes y mayúsculas; erratas y prefijos; prioridad del título; filtro por tipo; fragmentos |
| `tests/refs.test.ts` | 1 | Verificación de las 1.259 citas contra el texto de los PDF: 99,7 % comparten vocabulario con la página citada (±1). Las 4 sin coincidencia se revisaron a mano y son correctas. Se omite si no se ejecutó `npm run extract` |
| `tests/labs.test.ts` | 3 | Clave dicotómica: cada grupo es alcanzable por un único camino, todos los dilemas se usan, hay ejemplares de cada grupo y los conceptos citados existen |
| `tests/docs.test.ts` | 2 | Genera COVERAGE_MATRIX.md y CONTENT_MAP.md a partir de los datos |
| `tests/nav.test.ts` | 5 | Navegación: cada ruta pertenece a una categoría y una subsección; las subrutas de Ajustes se marcan bien; cada enlace del menú existe y se marca como actual; no hay enlaces del tipo «#/ajustes#ia» que el enrutador no resuelve |

### Defectos reales que encontraron las pruebas (corregidos)
1. **Planificador:** en un plan de 6 semanas, 13 conceptos quedaban fuera de la fase de aprendizaje por un reparto diario inexacto. Ahora los conceptos pendientes pasan a los días siguientes.
2. **Índice de páginas:** el extractor contaba solo las páginas con texto, de modo que una cita válida a la última página del PDF figuraba fuera de rango. Se corrigió en `tools/extract-sources.mjs` y en el índice.
3. **Pregunta `sis-q4`:** dos pares con la misma respuesta hacían ambigua la corrección.
4. **Prueba ajustada, no el contenido:** la regla «una meiosis por ciclo» era incorrecta para las plantas heterospóricas (pino, angiosperma), que tienen meiosis en el micro- y en el megasporangio. Se corrigió la prueba.

## 2. Compilación: `npm run build`
**Resultado: compila sin errores** (`tsc --noEmit` estricto más `vite build`).

| Archivo | Tamaño | Gzip |
|---|---|---|
| Chunk principal | 435 KB | 133 KB |
| SDK de IA (diferido) | 412 KB | — |
| zod (diferido) | 385 KB | — |

`dist/` ocupa 9 MB, de los cuales 2,5 MB son el texto de las fuentes y la mayor parte del resto son mapas de código fuente.

## 3. Verificación en navegador (manual y por script, ejecutada)
| Qué | Cómo | Resultado |
|---|---|---|
| Las 29 rutas cargan sin errores | Script que recorre cada ruta, lee el título y escucha `console.error` y `error` | Todas cargan, 0 errores. Una ruta (`#/visual/v-ciclo-helecho`) decía «no encontrado»: corregida, ahora redirige a su animación |
| Flujo de práctica | Responder `ang-q3` con clics reales | Se corrige y se guarda en IndexedDB |
| Laboratorio de microalgas | Responder con clic | Muestra la corrección y los rótulos |
| **Los 6 laboratorios, de punta a punta** | En cada uno, un error intencional y luego la respuesta correcta; se leyó el evento `lab` guardado en IndexedDB. Clics reales del navegador en los botones; para reordenar etapas y llenar las tablas largas se usó `.click()` y `change` por script sobre los controles reales | Ver detalle debajo |
| Rótulos de figuras | Script: textos fuera del `viewBox` y superpuestos | Detectó 6 figuras con problemas y los ciclos de 7–8 etapas con etiquetas sobre las cajas. Corregidos; 19 figuras y 11 ciclos sin hallazgos |
| Contraste WCAG AA | Script: contraste de cada texto visible contra su fondo real, en tema claro y oscuro, en 7 vistas | 0 textos por debajo del mínimo |
| Móvil (375 px) | Script de desborde horizontal en más de 20 vistas | Encontró 3 desbordes (tablas, ayuda del inicio, selector de Feynman), corregidos; 0 restantes |
| Teclado | Tab real | Foco visible (`:focus-visible`); todos los controles tienen nombre accesible |
| **Sin conexión** | Build de producción (`vite preview`): cargar una vez, **apagar el servidor**, recargar y navegar | Inicio, concepto, laboratorio, examen, glosario, animación y búsqueda cargan sin red. Hicieron falta tres correcciones del service worker (detalle en DECISIONS D12) |

### Recorrido de los laboratorios (2026-12-09)
| Laboratorio | Qué se hizo | Resultado |
|---|---|---|
| Ciclos (musgo y pino) | Orden con error, «Corregir el orden», ploidía con un error, las 2 meiosis del pino | Marca cada fila mal con la respuesta correcta; registró 95,8 % = (100 + 87,5 + 100) / 3 |
| Clave dicotómica | Kelp por el camino equivocado, helecho mal y luego bien con «Recorrer de nuevo» | Indica el dilema exacto donde se desvió; el reintento no suma un segundo intento |
| Homosporia y heterosporia | *Equisetum* como heterospórico, el resto bien; luego «Reintentar» | 15/16 = 93,8 %; marca la fila mal con la nota de la fuente; el reintento no se registra |
| Fórmula floral | Fabaceae con la flor por defecto, luego corregida; ovario ínfero | Primero «Revisá: simetría, n.º de estambres, unión de estambres» (4/7 = 57 % registrado); luego «Correcto» sin un nuevo registro; la fórmula muestra ↑ K5 C5 A(9)+1 G1 y la línea sobre G cuando el ovario es ínfero. Lamiaceae y Asteraceae no se recorrieron: usan la misma comprobación por campos |
| Frutos | Los 9 frutos, uno mal a propósito (frutilla → compuesto) | 8/9; 9 registros (1 por fruto) |

**Defectos encontrados y corregidos en el recorrido:**
1. **Ciclos:** el paso del orden no permitía corregir después de comprobar; ahora hay «Corregir el orden» y el puntaje que cuenta es el del primer intento.
2. **Ciclos:** en los ciclos con dos meiosis (pino, angiosperma) se aceptaba marcar una sola; ahora se piden todas y la devolución las enumera.
3. **Clave, esporas, fórmula floral y frutos:** repetir el ejercicio después de ver la corrección volvía a registrar un puntaje e inflaba el dominio. Ahora solo cuenta el primer intento de cada ejemplar o reto, y la interfaz lo avisa.
4. **Clave:** al equivocarse solo decía «revisá el primer dilema en que te desviaste»; ahora nombra el dilema y la opción correcta.
5. **Clave:** el camino recorrido mostraba doble numeración («1. 1b.»).

## 4. No probado (declarado explícitamente)
- **Tutor socrático y Feynman con IA contra la API real:** no se disponía de una clave. Se verificó la compilación, los tipos y la interfaz sin clave. Los costos documentados son estimaciones, no mediciones.
- **Lectores de pantalla reales** (NVDA, JAWS, VoiceOver): se verificaron por script la estructura, los nombres accesibles y el contraste, pero no se navegó con un lector.
- **Navegadores distintos de Chromium** (Firefox, Safari) y dispositivos móviles físicos.
- **Voces de síntesis:** la calidad del audio depende de las voces instaladas; no se evaluó en otros sistemas.
- **Laboratorios:** solo se recorrieron los ciclos del musgo y del pino (de 11) y el reto Fabaceae de la fórmula floral (de 3). El resto usa la misma lógica, pero no se hizo con clics.
- **Exportar e importar desde la interfaz:** la lógica está probada (sección 1), pero el diálogo de archivos del navegador no se usó.
- **Migraciones de esquema:** solo existe la versión 1, así que todavía no hay ninguna migración que probar.

## Cómo reproducir
```
npm install
npm run extract -- "<carpeta con los PDF>" [carpeta con el OCR]   # opcional: texto de los PDF (requiere pdftotext); sin él, refs.test se omite
npm test                 # 284 pruebas
npm run build
npm run preview          # sirve dist/ en http://localhost:4173
```
