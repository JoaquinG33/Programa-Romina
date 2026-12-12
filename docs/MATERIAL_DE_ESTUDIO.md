# Material de estudio

Última actualización: 2026-12-12.

El **Material de estudio** (`#/estudio`) es un manual digital de lectura continua basado en los documentos del programa. Sirve para estudiar cada tema desde el principio, antes de practicar. No tiene un sistema de progreso propio: leer un capítulo cuenta como una consulta en profundidad de sus conceptos (`app.recordView(c, 3)`), el mismo evento que ya registra el Temario. Así el modelo de dominio, el plan y las recomendaciones siguen funcionando igual.

## Contenido

38 capítulos en las 7 unidades del programa. Los 69 conceptos del programa tienen al menos un capítulo que los desarrolla, y una prueba lo controla.

| Unidad | Capítulos | Tablas | Figuras y ciclos | Notas de vacío | Contrastes entre fuentes | Información externa marcada |
|---|---|---|---|---|---|---|
| A · Sistemática vegetal | 4 | 10 | 1 | 5 | 2 | 5 |
| B · Hongos | 7 | 10 | 6 | 2 | 7 | 1 |
| C · Algas y líquenes | 8 | 9 | 10 | 2 | 11 | 0 |
| D1 · Briófitas | 5 | 7 | 4 | 1 | 9 | 1 |
| D2 · Pteridófitas | 4 | 11 | 3 | 1 | 7 | 0 |
| E · Gimnospermas | 4 | 8 | 2 | 1 | 7 | 0 |
| F · Angiospermas | 6 | 16 | 7 | 2 | 5 | 0 |
| **Total** | **38** | **71** | **33** | **14** | **48** | **7** |

En total hay unas 1200 citas a página. Las figuras y los ciclos no son nuevos: los capítulos reutilizan los 21 esquemas y los 11 ciclos animados que ya existían, cotejados en la auditoría de recursos visuales.

### Progresión pedagógica
Cada unidad sigue el orden del programa y va de lo general a lo particular:
1. qué es el grupo y en qué se diferencia de los demás;
2. organización y anatomía;
3. ciclo de vida;
4. diversidad (clases, órdenes o familias);
5. ecología e importancia.

Cada capítulo cierra con **«Ideas para repasar»** y con enlaces a la práctica de sus conceptos.

## Rigor y derechos de autor

- **Todo párrafo explicativo cita su fuente**, en el mismo bloque o en la sección. Las citas usan el formato `{doc página[-hasta] [localizador]}` y enlazan al visor de páginas (`#/fuentes?doc=…&p=…`).
- **Texto propio:** los capítulos son redacción original y resumida, no transcripciones. Las tablas comparativas se arman a partir de lo que dicen las fuentes. No hay párrafos copiados de los libros, y los PDF y su texto extraído (`public/sources/`) siguen fuera del repositorio.
- **Cuatro tipos de nota** distinguen lo que no viene directamente de las fuentes:
  - `::vacio`: un tema del programa que los documentos no cubren. Se declara y **no se completa con suposiciones**.
  - `::externo`: información que no está en las fuentes (por ejemplo, definiciones formales de monofilia), marcada como tal.
  - `::contraste`: cifras o enfoques que difieren entre Nabors, Izco y Raven, con las dos versiones citadas.
  - `::clave`: la idea que conviene fijar.
- **Revisión contra los originales:** cada capítulo se escribió leyendo las páginas citadas. Las afirmaciones que no se podían respaldar se quitaron o se reformularon. Por ejemplo, en Gimnospermas se borró una deducción sobre piñas de distintas edades; en Angiospermas se quitó la asignación de cultivos a regiones del mapa de Vavilov, porque el texto extraído no permite leerla con seguridad; y en Angiospermas y Sistemática el mate se nombra como en Izco, sin agregar un nombre científico que el texto extraído no da con seguridad.

### Vacíos declarados (temas del programa que los documentos no cubren)
- **Botánica de Uruguay y la región:** algas costeras, briófitas, pteridofitas, coníferas nativas, flora de las familias de angiospermas, y hongos comestibles y venenosos del país.
- **Sistemática:** no hay un capítulo fuente de sistemática. Faltan las reglas de nomenclatura (código, prioridad, tipos), las técnicas de herborización, las técnicas de laboratorio de palinología y claves completas para la flora regional.
- **Frutos:** no hay una clasificación general (simples, múltiples y compuestos; folículo, silicua, pomo, hesperidio). Nabors remite a su capítulo 6, que no está disponible.
- **Líquenes:** el capítulo 9 de Izco, con la anatomía detallada del talo, no está disponible.
- **Micorrizas:** los capítulos de detalle que citan Nabors (cap. 4) e Izco (cap. 9) no están disponibles.

## Formato de un capítulo

Archivo: `src/study/content/<unidad>/<NN>-<nombre>.md`. El identificador del capítulo es `<unidad>-<nombre>`.

```
---
title: Título del capítulo
subtitle: Bajada opcional
concepts: id-concepto-1, id-concepto-2
---

Párrafo introductorio. {nabors-semillas 25; izco-semillas 32-33}

## Sección

### Subtítulo (solo, sin texto en la misma línea)

> **Término.** Definición. {raven-semillas 27}

- Lista
1. Lista numerada

| Columna | Columna |
|---|---|
| celda | celda |
Tabla: Leyenda de la tabla {doc página}

::figure v-flor-partes
::cycle anim-pino

::contraste
Texto de la nota. {doc página}
```

Los bloques se separan con una línea en blanco. Una nota ocupa un solo párrafo: las líneas se unen, así que no lleva listas adentro. `src/study/parse.ts` interpreta el archivo y `src/study/registry.ts` arma el índice en el orden del programa. Los capítulos se incluyen en el build y, por lo tanto, en la precarga sin conexión (`dist/precache.json`).

## Integración con la app
- **Navegación:** «Material de estudio» en el menú lateral. Índice por unidad (`#/estudio`, `#/estudio?u=<unidad>`), capítulo (`#/estudio/<unidad>/<capítulo>`) y sección (`?s=<ancla>`). Hay enlaces al capítulo anterior y al siguiente.
- **Plan de estudio:** la acción «Aprender» abre el primer capítulo que desarrolla el concepto (`learnHref`, `chapterForConcept`).
- **Búsqueda global:** indexa capítulos y secciones.
- **Preferencia «Mostrar procedencia»** (Ajustes): oculta o muestra las citas.
- **Pantallas angostas:** el índice del capítulo arranca plegado y las citas cortan línea entre sí.

## Pruebas (`tests/study.test.ts`, 202 pruebas)
- Formato: citas, rangos y localizadores; secciones, definiciones, listas, tablas, figuras y notas; tablas con filas de distinto largo; encabezado obligatorio.
- Por capítulo: conceptos existentes y de su unidad; figuras y ciclos existentes; solo documentos del catálogo; anclas únicas; todo párrafo explicativo con cita.
- Contra el texto de los PDF (si se ejecutó `npm run extract`):
  - páginas citadas dentro del documento;
  - como máximo el 5 % de los bloques con poco vocabulario en común con la página citada. Resultado actual: **ningún bloque marcado**.
- Integración: vecinos anterior y siguiente, cada concepto con capítulo, «Aprender» enlaza al capítulo y formato de duraciones del plan.

## Pendientes
- Revisión por un docente de la materia, sobre todo de los capítulos de Sistemática, donde las fuentes son más débiles.
- Material específico sobre la flora de Uruguay y la región para completar los vacíos declarados.
- Un capítulo fuente de sistemática y el capítulo de frutos de Nabors, si el curso los tiene.
