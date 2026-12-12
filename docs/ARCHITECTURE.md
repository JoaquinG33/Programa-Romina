# Arquitectura

## Principios
- **Local-first.** Todo funciona en el navegador, sin servidor, sin cuentas y sin servicios de pago. El progreso vive en IndexedDB del propio equipo.
- **El contenido es dato, no código de interfaz.** Las unidades académicas son objetos tipados (`src/subjects/botanica/units/*.ts`). El motor y la interfaz no conocen la asignatura. Para otra materia se agrega `src/subjects/<id>/` con la misma forma (`SubjectPack`).
- **La procedencia es parte del modelo.** Cada bloque de texto lleva `prov` (`fuente`, `elaboracion`, `complementaria` o `verificar`) y referencias `{doc, page}` a la página del PDF. Las pruebas validan esas referencias.
- **La IA es opcional y se declara como tal.** Sin clave no hay llamadas a la API. Ninguna respuesta estática se presenta como si fuera IA.

## Pila
| Pieza | Uso | Motivo |
|---|---|---|
| Vite 8 + TypeScript 7 | Build y tipado estricto | Build estático rápido, sin servidor |
| Preact 11 | Interfaz | La API de React en unos 4 KB; carga rápida en equipos modestos |
| ts-fsrs | Repetición espaciada | Implementación mantenida de FSRS |
| MiniSearch | Búsqueda de texto completo | Índice en memoria, sin servidor, tolera erratas |
| idb | IndexedDB | Envoltorio fino con promesas |
| @anthropic-ai/sdk + zod | Tutor y Feynman con IA (opcional) | Carga diferida: quien no usa IA no descarga ese código |
| Vitest + jsdom + fake-indexeddb | Pruebas | Prueban la persistencia real sin navegador |

## Estructura
```
src/
  core/          types.ts (esquema del contenido), progress.ts (esquema del progreso),
                 registry.ts (índices de solo lectura), text.ts (normalización, Levenshtein, utilidades)
  subjects/botanica/
                 index.ts (SubjectPack), units/*.ts (7 unidades), visuals.ts, cycles.ts, sources.json
  engine/        grading (corrección y tipo de error), mastery (modelo de dominio), srs (FSRS),
                 exam (armado de exámenes, adaptativo, informe), review (repaso rápido),
                 planner (plan de estudio), recommend («¿qué estudio ahora?»), feynman (heurístico),
                 notebook (cuaderno de errores)
  persistence/   db.ts: IndexedDB versionada, almacén en memoria de respaldo, exportación e importación validada
  study/         material de estudio: content/<unidad>/*.md (capítulos), parse.ts (formato), registry.ts (índice)
  search/        índice del contenido, del material de estudio y, si existe, del texto extraído de los PDF
  integrations/  claude.ts: tutor socrático y evaluación Feynman con la API de Claude (opcional)
  ui/            App (rutas hash), state (observable + useApp), views/*, labs/*, visuals/*, components/*
  styles/        tokens.css (diseño), base.css, components.css, viz.css
public/sw.js     service worker (uso sin conexión)
tools/           extract-sources.mjs (texto de los PDF por página), ocr-scanned.mjs (OCR de los escaneos)
tests/           contenido, motores, persistencia, búsqueda, citas, documentación generada
```

## Flujo de datos
1. `Registry` indexa el `SubjectPack` una sola vez: conceptos, preguntas, tarjetas, glosario, visuales, ciclos y fuentes.
2. `App` (`ui/state.ts`) carga el progreso desde el `Store` (eventos, tarjetas, exámenes, notas, preferencias, plan) y emite cambios. Los componentes se suscriben con `useApp()`.
3. Cada acción del estudiante produce un **evento inmutable** (`view`, `answer`, `card`, `feynman`, `lab`). El dominio **no se guarda**: `computeAll()` lo recalcula a partir de los eventos y del estado FSRS. Así una mejora del modelo se aplica también al historial.
4. Los motores son funciones puras (registro, eventos, fecha) → resultado. Se prueban sin interfaz y reciben `now` y un generador aleatorio con semilla.

## Material de estudio (`src/study/`)
Manual de lectura continua: 38 capítulos en Markdown con un formato propio (citas `{doc página}`, tablas con leyenda, figuras, ciclos y notas `::vacio`, `::externo`, `::contraste` y `::clave`). `parse.ts` los convierte en nodos tipados y rechaza errores de formato; `registry.ts` los ordena según el programa y relaciona cada concepto con su capítulo. Los archivos se incluyen con `import.meta.glob` y, por lo tanto, quedan en el build y en la precarga sin conexión. **No tiene progreso propio:** abrir un capítulo registra un evento `view` de profundidad 3 para sus conceptos, el mismo que produce el Temario. Detalle en [MATERIAL_DE_ESTUDIO.md](MATERIAL_DE_ESTUDIO.md).

## Modelo de dominio (`engine/mastery.ts`)
Evidencias separadas por concepto: **consultado** (leyó), **practicado** (respondió o repasó tarjetas), **comprendido** (≥ 3 intentos de comprensión o más con ≥ 70 % y rendimiento reciente ≥ 60 %), **retenido** (aciertos en ≥ 2 días distintos y retención estimada ≥ 0,75) y **aplicado** (acierto en una pregunta de aplicación, caso o diagrama, si el banco tiene alguna).

La estimación es: precisión ponderada (recencia con vida media de 21 días, dificultad y un prior de 0,5) × confianza `n/(n+3)` × (0,4 + 0,6 × retención). La retención usa la curva de olvido de FSRS y la retrievability de las tarjetas del concepto.

Niveles: nuevo → consultado → en práctica → comprendido → consolidado → dominado. Leer nunca da dominio, y una sola respuesta correcta tampoco. Ambas cosas están cubiertas por pruebas.

## Persistencia (`persistence/db.ts`)
- Base `suite-estudio`, versión `DB_VERSION = 1`. Las migraciones van en `upgrade()` como bloques `if (oldVersion < N)`.
- Almacenes: `events` (autoincremental), `cards`, `exams`, `feynman`, `notes`, `kv` (plan y preferencias) y `secrets` (clave de API, opcional).
- Si IndexedDB falla (modo privado estricto, almacenamiento bloqueado), se usa `MemoryStore` y la interfaz avisa que el progreso no se guardará.
- **Exportación**: JSON `{format, version, subject, exportedAt, data}`. Nunca incluye `secrets`.
- **Importación**: `validateImport()` revisa formato, versión, asignatura, la estructura de cada evento o tarjeta y las claves sospechosas de credenciales. Rechaza el archivo entero ante cualquier error (no hay importaciones a medias). `replaceAll()` es atómico (una sola transacción). La interfaz guarda una copia previa para deshacer.

## Rendimiento y carga
- Cada vista y cada laboratorio es un chunk diferido (`lazy`). El SDK de IA y zod (unos 800 KB) solo se descargan si se usa el tutor o el Feynman con IA.
- Chunk principal: 452 KB (138 KB gzip). Incluye el contenido académico completo, que se necesita desde el inicio para el dashboard y el mapa.
- El material de estudio va en un chunk aparte (unos 340 KB, 115 KB gzip) que se carga al abrir el material, el Temario, el plan o la búsqueda.
- El texto de los PDF (`public/sources/*.json`, 2,5 MB) se carga solo al buscar en las fuentes o al abrir el visor de páginas.

## Sin conexión (`public/sw.js`)
- El build genera `precache.json` (plugin en `vite.config.ts`) con todos los archivos. En la primera visita el service worker los precarga, de modo que la app entera funciona sin red.
- Estrategia *stale-while-revalidate*: los recursos del propio sitio se sirven desde la caché y se actualizan en segundo plano. Las peticiones a otros orígenes (la API de Claude) nunca se cachean.
- Solo se registra en producción y por http(s). Abrir `dist/index.html` con doble clic (`file://`) no funciona en ningún caso: hay que servirlo, por ejemplo con `npm run preview`.

## Seguridad y credenciales
- La clave de API vive en memoria por defecto. «Recordar» la guarda **sin cifrar** en el almacén `secrets` de IndexedDB, con una advertencia explícita en Ajustes.
- La clave nunca entra en los respaldos, y la importación rechaza campos con apariencia de credenciales (hay pruebas de ambas cosas).
- `dangerouslyAllowBrowser: true` es aceptable solo porque la clave es del mismo usuario y en su propio equipo. **Nunca** se debe publicar un build con una clave incrustada.
- El contenido se renderiza con un mini-markdown propio que escapa el HTML: no se usa `dangerouslySetInnerHTML` con texto del contenido ni del modelo.

## Cómo agregar contenido
1. Editar la unidad en `src/subjects/botanica/units/<unidad>.ts` con los ayudantes `src()`, `ela()`, `ext()` y `ver()`, que fijan la procedencia, y `r(doc, page)` para las referencias.
2. `npm run validate:content`: ids, referencias cruzadas, respuestas y páginas.
3. `npm run check:refs`: comprueba que la página citada comparta vocabulario con el texto (requiere `npm run extract`).
4. `npm run docs`: regenera COVERAGE_MATRIX y CONTENT_MAP.
5. Para el material de estudio, agregar o editar `src/study/content/<unidad>/<NN>-<nombre>.md` (formato en MATERIAL_DE_ESTUDIO.md) y ejecutar `npx vitest run tests/study.test.ts`.
