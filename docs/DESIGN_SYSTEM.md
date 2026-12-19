# Sistema de diseño

**Objetivo:** una herramienta de estudio sobria, cálida y legible para sesiones largas. Sin degradados ni glassmorphism, sin sombras marcadas, sin gamificación infantil (no hay rachas, medallas ni confeti) y sin métricas decorativas: cada número sale del modelo de dominio.

**Sin adornos (2026-12-12):** no hay puntos, círculos ni cuadrados decorativos, y se redujeron las píldoras, los bordes y los indicadores. Un indicador se queda solo si codifica información que no está escrita al lado: el punto de nivel en los nodos del mapa y su leyenda. Los niveles, los estados y la procedencia se nombran con texto.

**Divulgación progresiva:** cada vista muestra primero lo que la tarea necesita (una acción principal) y deja los detalles a un clic, en plegables (`.disclosure`, `.more`). Contexto del rediseño en [REDISENO_INTEGRAL_UX_UI.md](REDISENO_INTEGRAL_UX_UI.md).

## Archivos
| Archivo | Contenido |
|---|---|
| `src/styles/tokens.css` | Tokens: color (claro y oscuro), tipografía, espaciado, radios, tamaños, anchos, movimiento, elevación, capas |
| `src/styles/base.css` | Reset, tipografía base, marco (barra lateral, barra superior, subsecciones), modo foco, modo inmersivo, impresión, `forced-colors` |
| `src/styles/core.css` | Componentes compartidos (botones, campos, chips, segmentados, plegables, filas, tablas, avisos, insignias, medidores) |
| `src/styles/components.css` | Estilos propios de cada módulo |
| `src/styles/viz.css` | Figuras, ciclos y laboratorios |
| `src/ui/components/Icon.tsx` | Íconos de línea propios (trazo 1,75), siempre `aria-hidden` |
| `src/ui/components/Illustration.tsx` | Ilustraciones botánicas de línea (ver «Ilustraciones») |
| `src/ui/nav.ts` | Arquitectura de navegación (`NAV`, `activeLeaf`) |

## Color
| Token | Claro | Uso |
|---|---|---|
| `--bg` | `#fbf6ef` | Fondo de papel cálido |
| `--surface`, `--surface-2`, `--surface-3` | `#fffcf7`, `#f4ede2`, `#ebe2d4` | Tarjetas, campos y bloques secundarios |
| `--sidebar`, `--hero` | `#f5eee3`, `#e4ead8` | Barra lateral y tarjeta de recomendación |
| `--ink`, `--ink-2`, `--muted` | `#1f3a2b`, `#34483b`, `#5b675c` | Texto verde muy oscuro (`--muted` ≥ 4,5:1 sobre todas las superficies y tintes) |
| `--tint-sage`, `--tint-peach`, `--tint-yellow`, `--tint-lavender` | `#e4ead8`, `#fbe6da`, `#fcf0d2`, `#eee8f4` | Fondos de tarjetas teñidas (accesos de Inicio, unidades) |
| `--blob-*` | un tono más intenso de cada tinte | Manchas detrás de las ilustraciones |
| `--ink-read` | igual a `--ink`; `#d5dbd5` en oscuro | Texto de lectura larga (`.reading`, `.study-body`). En oscuro baja un punto (12:1) para reducir el deslumbramiento; las negritas siguen en `--ink` |
| `--line`, `--line-strong` | `#e8dece`, `#878271` | Divisores; bordes de controles (≥ 3:1) |
| `--accent`, `--accent-hover`, `--accent-soft`, `--accent-text` | `#24452f`, `#183222`, `#e4ead8`, … | Único acento: acción principal, enlaces, elemento activo |
| `--focus` | `#1a56c4` | Anillo de foco, distinto del acento para no confundirse con un estado |
| `--ok`, `--bad`, `--warn`, `--info` (+ `-soft`) | | Estados, siempre acompañados de texto o símbolo (✓ ✗) |

- **Tema oscuro** con los mismos nombres de token; «sistema» sigue `prefers-color-scheme` en vivo.
- **Ploidía** (figuras, ciclos y laboratorios): n `--p-n`, 2n `--p-2n`, 3n `--p-3n`, n+n `--p-nn`.
- **Procedencia** y **unidades** (`--u-*`): colores apagados, siempre con texto.
- **Tono por unidad:** las clases `.tone-<unidad>` (y `.tone-sage|peach|yellow|lavender`) definen `--tone` y `--tone-blob`. A lavanda, B durazno, C salvia, D1 amarillo, D2 salvia, E durazno, F lavanda.

## Tipografía
- **Fraunces Variable** (eje óptico) para títulos y marca (`--font-serif`); **Figtree Variable** para interfaz y lectura (`--font-ui`, `--font-read`). Ambas empaquetadas con la app desde Fontsource (alojadas por la propia app, sin pedidos externos).
- **Escala** (toda multiplicada por `--font-scale`, de 87,5 % a 150 % en Ajustes): `--fs-xs` 12 · `--fs-sm` 14 · `--fs-md` 16 · `--fs-read` 18 · `--fs-lg` 19 · `--fs-xl` 26 · `--fs-2xl` 34 px.
- **Pesos** 400, 500, 600 y 650. **Interlineado:** 1,2 en títulos, 1,5 en la interfaz y 1,68 en lectura, con una medida de unos 70 caracteres (`--measure`, 37 rem × tamaño de letra).

## Espacio, forma y tamaño
- **Espaciado:** `--sp-1` a `--sp-8` (4, 8, 12, 16, 24, 32, 48 y 64 px).
- **Radios:** 8 (`--radius-sm`), 12 (`--radius`), 20 (`--radius-lg`, tarjetas), 28 (`--radius-xl`, portada de Inicio) y píldora.
- **Controles:** 40 px (`--ctl-h`), 32 px (`-sm`) y 48 px (`-lg`). Ningún objetivo táctil mide menos de 24 px (WCAG 2.5.8).
- **Anchos:** contenido de trabajo 75 rem, actividades centradas 46 rem, lectura 37 rem (`--measure`; en ch daba casi 90 caracteres porque el «0» de la tipografía anterior era ancho), barra lateral 14,5 rem y riel 4,25 rem.
- **Elevación:** bordes de 1 px por defecto. `--elev-1` y `--elev-2` solo para el cajón móvil y elementos flotantes.

## Ilustraciones
- Dibujos de línea propios en `Illustration.tsx`: portada de Inicio (`hero`), accesos Estudiar/Consultar/Practicar (`book`, `magnifier`, `pots`), una por unidad (`UNIT_ART`), cabeceras de página vía la prop `art` de `Page` (`books` Material y Fuentes, `board` Biblioteca visual, `jar` Unidades, `map`, `notebook` Glosario, `pots` Cuestionarios, `cards` Tarjetas, `hourglass` Repaso, `clipboard` Examen, `errata` Errores, `bubble` Feynman, `bubbles` Tutor, `cycle` Animaciones, `headphones` Audio, `flask` Laboratorios, `calendar` Plan, `growth` Progreso, `magnifier` Búsqueda, `can` Preferencias), la ramita del título de Inicio (`twig`) y la de la barra lateral (`sprig`).
- Un solo trazo: color `--illo-ink` y grosor `--illo-w` con `vector-effect: non-scaling-stroke`, así la línea mide lo mismo a cualquier tamaño. Sin rellenos salvo una o dos manchas (`.blob`); dentro de un bloque `.tone-*` la mancha toma el tono de la unidad.
- Decorativas (`aria-hidden`) salvo que reciban `label`. La ramita lateral se oculta en el riel y en pantallas bajas.

## Movimiento
- Duraciones de 160 ms y 240 ms con una sola curva (`--ease`); `--ease-spring` solo para la perilla del interruptor y la respuesta correcta.
- **Solo responde a lo que hace la persona** (sección «Movimiento de interacción» de `core.css`): la página entra con un leve ascenso al cambiar de vista; los botones se hunden al presionar; las tarjetas que llevan a otra vista se elevan 3 px al pasar el cursor; las plantas de su ilustración se mecen; las flechas de las filas avanzan; los desplegables bajan al abrir; los medidores se llenan desde la izquierda; la respuesta correcta late una vez y la incorrecta elegida se sacude; el reverso de una tarjeta de repaso gira al mostrarse.
- Las animaciones usan `animation-fill-mode: backwards`: al terminar no queda ningún `transform` aplicado (no rompe elementos `position: fixed`).
- **Material de estudio:** cada unidad es un desplegable (`<details>`); la cabecera teñida es el botón. Llegando con `#/estudio/<unidad>`, esa unidad arranca abierta.
- Con `prefers-reduced-motion`, o con «Movimiento: reducido» en Ajustes, se anulan transiciones y animaciones. Los ciclos siguen disponibles paso a paso.

## Puntos de quiebre
| Ancho | Marco |
|---|---|
| ≥ 1180 px | Barra lateral completa con subsecciones bajo la categoría activa |
| < 1180 px | Riel de íconos más franja de pestañas de subsecciones |
| < 860 px | Menú desplegable (cajón) y barra superior compacta |
| < 1100 px | Material de estudio en una columna: el índice pasa arriba y arranca plegado |
| < 640 y < 560 px | Ajustes por módulo: tarjetas en una columna, tablas compactas |

## Navegación
Inicio · Material de estudio · Temario · Práctica · Recursos · Organizar · Ajustes. Las rutas no cambiaron; `activeLeaf()` decide la categoría y la subsección actuales (`aria-current`). Modo foco (Alt+F) y modo inmersivo durante el simulacro.

## Componentes
| Componente | Clase o componente | Regla |
|---|---|---|
| Botón | `.btn` + `primary` · `ghost` · `quiet` · `danger` · `sm` · `lg` · `block` | Una sola acción primaria por vista |
| Segmentado | `Seg` (`.seg`) | Opciones cortas y excluyentes; es un grupo de radios accesible |
| Chips de unidades | `UnitChips` (`.chip-check`) | Vacío significa «todas» |
| Plegable | `.disclosure` (bloque), `.more` (en línea) | Lo secundario; se abre solo si hay algo activo dentro |
| Filas | `.rows` › `.row-link` (`.row-icon`, `.row-main`, `.row-meta` con el chevron dentro) | Listas navegables escaneables |
| Barra de sesión | `.session-bar` | Progreso, «i de n», Terminar |
| Cifras | `.facts` | Número grande sobre una etiqueta |
| Nivel de dominio | `.lv-badge` (texto), `.lv-dot` | El nombre del nivel como texto. El círculo que se llena según el nivel queda solo en los nodos del mapa y en su leyenda |
| Medidor | `.meter` | Solo valores del modelo, con su número |
| Estado | `.status` + `status-*` | Texto en el color del estado, sin fondo ni píldora; no usar estas clases en contenedores |
| Aviso | `.notice` (`info`, `warn`, `ok`, `bad`) | Varios avisos del mismo tipo se agrupan en uno con lista |
| Tabla | `.table` (`num`, `ctr`, `dense`, `plain`), `.table-wrap` | Con `caption` (visible o `sr-only`) y `scope` |
| Página | `Page` (`crumbs`, `narrow`, `wide`, `actions`) | Migas en las vistas de detalle |
| Vacío | `Empty` / `.empty` | Explica qué falta y ofrece la acción para empezar |
| Pregunta | `QuestionView` | Tras corregir: «✓ Correcta», «✗ Incorrecta», «✓ Faltó marcar» |
| Figura | `VisualFigure` | SVG más pie con procedencia y referencias |
| Lectura (material de estudio) | `.study` (índice + `.study-body`), `.study-kicker` | Columna de 46 rem con `--font-read` e interlineado de lectura: el texto corre a `--measure` y las tablas y figuras usan todo el ancho; índice fijo a la izquierda, que debajo de 1100 px pasa arriba y arranca plegado |
| Nota del material | `.study-note` + `note-vacio` · `note-externo` · `note-contraste` · `note-clave` | Filete a la izquierda y una etiqueta breve en mayúsculas que dice qué es (vacío en las fuentes, información externa, contraste entre fuentes, idea clave); sin cajas de color |
| Tabla del material | `.study-table` (`figure` + `.table-wrap` + `figcaption` con citas) | Se desplaza dentro de su caja en pantallas angostas; nunca ensancha la página |
| Citas | `.cite`, `.cite-ref`, `.cite-sep` | Discretas, al final del bloque, enlazadas al visor de páginas. El separador «·» es texto real para que la línea pueda cortarse; se ocultan con «Mostrar procedencia» desactivado |

## Refinamiento del 2026-12-12 (segunda pasada)
- **Segmentados** (`.seg`) del ancho de sus opciones (`width: fit-content`); en menos de 640 px no se parten en dos renglones: se compactan y, si no entran, se desplazan.
- **Inicio:** la recomendación es lo protagonista (el tema recomendado lleva el tamaño grande; la pregunta «¿Qué debería estudiar ahora?» queda como rótulo); sin ícono decorativo. Los accesos rápidos son una línea de enlaces de texto, no siete tarjetas con ícono.
- **Laboratorios** como lista de filas (`.rows.no-icon`), igual que Unidades; toda la fila es el enlace.
- **Galerías:** la miniatura es una celda de alto definido, así que los esquemas entran enteros; las tablas se muestran a escala desde su comienzo.
- **Vista de concepto:** «Explicación» y «Profundización» agrupan bloques y van un escalón por encima del título de cada bloque.
- `scrollbar-gutter: stable`: la cabecera no salta entre páginas cortas y largas.
- Antes y después en [rediseno/pasada-2026-12-12](rediseno/pasada-2026-12-12/INFORME.md).

## Accesibilidad (WCAG 2.2 AA)
- **Contraste:** script sobre 2.428 elementos de texto en 19 vistas, en ambos temas, con 0 por debajo de 4,5:1 (3:1 en texto grande). Bordes de control a 3,3:1 en claro y 3,8:1 en oscuro.
- **Foco visible** con `:focus-visible` (contorno `--focus`). El cajón móvil lleva el foco a la sección actual y lo devuelve al botón de menú al cerrarse con Escape.
- «Saltar al contenido», regiones `nav`, `main` y `header`; `aria-current` en la navegación, `aria-pressed` en los nodos del mapa, `aria-live` en la retroalimentación y en el audio.
- Etiquetas del riel ocultas solo visualmente, así que se siguen anunciando.
- **Atajos:** `/` va a la búsqueda, Alt+F activa el modo foco, Escape cierra el menú o la selección del mapa; las tarjetas se califican con 1–4.
- **Figuras SVG** con `role="img"`, `<title>` y `<desc>`. Con `forced-colors`, colores del sistema.
- **Pendiente:** prueba con lector de pantalla real.

## Reglas de contenido visual
- Los esquemas son propios, no copian figuras de los libros y citan las páginas en que se basan.
- En modo pregunta se ocultan los rótulos que darían la respuesta y se neutraliza el color de ploidía.
- Hay una comprobación automática de rótulos superpuestos o fuera del lienzo, pasada sobre las 19 figuras y los 11 ciclos.
