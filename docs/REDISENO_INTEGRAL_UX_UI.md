# Rediseño integral y simplificación UX/UI

Fecha: 2026-12-09. Alcance: toda la interfaz de la Suite de Estudio de Botánica.

**Principio rector:** simplificar la experiencia, no las capacidades. No se quitó ninguna función. No se modificaron contenidos académicos, banco de preguntas, retroalimentación, referencias, relaciones entre conceptos, algoritmos (recomendación, dominio, FSRS, plan, examen adaptativo), esquemas de datos ni formatos de persistencia o de exportación.

Capturas de referencia en [`docs/rediseno/`](rediseno/): `antes-*.jpg` (estado previo) y `despues-*.jpg` (estado final), todas a 1440×900 salvo la móvil (375 px).

---

## 1. Diagnóstico inicial

Auditoría de las 25 vistas, la navegación, los componentes compartidos y las 3 hojas de estilo previas.

| Problema | Dónde | Efecto |
|---|---|---|
| Barra lateral con **19 enlaces siempre visibles** bajo 4 rótulos (Estudiar, Recursos, Practicar, Organizar); Ajustes, Fuentes y Datos mezclados con el plan | Barra lateral | Mucho ruido permanente; la configuración competía con las tareas de estudio |
| Inicio con **4 recomendaciones del mismo peso** y una tabla de 5 columnas que mostraba «0 %» aunque no hubiera práctica | Dashboard | La acción principal no se distinguía, y «sin evidencia» se confundía con «sin dominio» |
| Formularios de configuración con todas las opciones visibles a la vez | Práctica, Simulador, Repaso, Plan | Mucha carga antes de empezar; las opciones avanzadas ocupaban el mismo lugar que las esenciales |
| Mapa con **todas las unidades desplegadas a la vez** en columnas paralelas, dentro de un lienzo con desplazamiento en ambos ejes y flechas que se cruzan entre columnas; ruta de 8 enlaces sin una acción principal | Mapa | Difícil de recorrer y de leer; no había un «por dónde empiezo» claro |
| Estilos repetidos y valores sueltos (márgenes, radios, tamaños) | CSS | Inconsistencias visuales entre módulos |
| Enlaces `#/ajustes#ia` | Feynman y Tutor | **Defecto:** llevaban a «Página no encontrada» |
| Opción elegida e incorrecta mostrada en **verde** tras corregir | Preguntas de opción múltiple | **Defecto** (encontrado en esta revisión): la regla «seleccionada» tenía más especificidad que «incorrecta» |
| Toda la tarjeta de un error coloreada de amarillo | Cuaderno de errores | **Defecto:** el `<li>` compartía la clase `status-abierto` con la píldora de estado |

---

## 2. Arquitectura de información

Seis categorías de primer nivel (antes, 19 enlaces siempre visibles). Las subsecciones solo aparecen en contexto.

| Categoría | Subsecciones (rutas sin cambios) |
|---|---|
| **Inicio** | — |
| **Temario** | Unidades (`#/biblioteca`, `#/unidad/*`, `#/concepto/*`) · Mapa de conocimiento · Glosario |
| **Práctica** | Cuestionarios · Tarjetas · Repaso rápido · Simulador de examen · Cuaderno de errores · Método Feynman · Tutor socrático |
| **Recursos** | Biblioteca visual · Animaciones · Audio · Laboratorios |
| **Organizar** | Plan de estudio · **Progreso** (vista nueva que reúne estadísticas antes dispersas en Inicio) |
| **Ajustes** | Preferencias · Funciones con IA (`#/ajustes/ia`) · Datos y respaldo (`#/ajustes/datos`) · Fuentes y rigor |

- **Todas las rutas anteriores siguen funcionando** (no se rompen marcadores ni enlaces internos). Solo se agregaron `#/progreso`, `#/ajustes/ia` y `#/ajustes/datos`.
- La definición vive en un único lugar: `src/ui/nav.ts` (`NAV` y `activeLeaf`), cubierta por `tests/nav.test.ts`.
- La búsqueda global sale del menú y pasa a la barra superior (atajo `/`).

## 3. Navegación

| Ancho | Comportamiento |
|---|---|
| ≥ 1180 px | Barra lateral completa. Bajo la categoría activa se despliegan sus subsecciones |
| < 1180 px, o contraída a mano | Riel de íconos (las etiquetas quedan para lectores de pantalla). Las subsecciones pasan a una franja de pestañas sobre el contenido, que se desplaza sola hasta la pestaña actual |
| < 860 px | Menú lateral desplegable con fondo oscurecido. Escape lo cierra y devuelve el foco al botón de menú |

- La preferencia «barra contraída» se guarda en `localStorage` (`suite:nav-rail`). Es una preferencia visual nueva y no toca el modelo de datos.
- **Modo foco** (interruptor en la barra superior, Alt+F): oculta la navegación y los paneles secundarios (`.focus-hide`).
- **Modo inmersivo** automático durante un simulacro: sin barra lateral ni búsqueda (`html[data-immersive]`).
- Migas de pan en las vistas de detalle (concepto, unidad, visual, animación, laboratorio, pregunta, subpáginas de Ajustes, fuentes).

---

## 4. Sistema de diseño

Detalle completo en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Resumen:

- **Tokens centralizados** en `src/styles/tokens.css`: color (claro y oscuro con los mismos nombres), tipografía, pesos, interlineados, espaciado (4–64 px), radios, alturas de control, anchos de contenido, duraciones, elevación y capas.
- **Dirección visual:** fondo crema cálido (`#fbfaf6`), verde botánico oscuro como único acento (`#1f5b3c`), tinta negra suave, bordes cálidos de bajo contraste. Sin degradados, sin glassmorphism, sombras mínimas.
- **Tipografía:** Onest Variable, empaquetada con la app (`@fontsource-variable/onest`). Funciona sin conexión porque el service worker precachea los 7 archivos `.woff2`.
- **Capas de CSS:** `tokens.css` → `base.css` (marco y navegación) → `core.css` (**nuevo**: componentes compartidos) → `components.css` (reescrito, por módulo) → `viz.css` (sin cambios).
- **Íconos:** `src/ui/components/Icon.tsx`, un set propio de íconos de línea, sin dependencias externas y siempre `aria-hidden`.

### Componentes unificados
| Componente | Reemplaza |
|---|---|
| `.btn` con variantes `primary`, `ghost`, `quiet`, `danger`, `sm`, `lg` | Botones con estilos distintos en cada vista |
| `Seg` (control segmentado accesible, grupo de radios) | Selects para opciones cortas (cantidad, tiempo, tema, profundidad) |
| `UnitChips` (chips con casilla) | Grillas de casillas de unidades repetidas en 4 vistas |
| `.disclosure` y `.more` (`<details>` con chevron) | Bloques de opciones y textos de ayuda siempre visibles |
| `.rows` y `.row-link` (filas escaneables con título, descripción, meta y chevron) | Listas de enlaces sueltas |
| `.session-bar` (progreso, «i de n», Terminar) | Encabezados de sesión distintos en Cuestionario, Repaso, Tarjetas y Simulacro |
| `.facts` (cifra grande sobre etiqueta) | Párrafos con números embebidos |
| `.lv-badge` (círculo que se llena según el nivel, con texto) | Estados basados solo en color |
| `.table`, `.notice`, `.empty`, `.card`, `.panel` | Variantes locales |
| `Page` con `crumbs`, `narrow`, `wide` | Encabezados armados a mano |

---

## 5. Cambios por módulo

| Módulo | Antes | Después |
|---|---|---|
| **Inicio** | 4 recomendaciones del mismo peso y una tabla de dominio de 5 columnas | Una recomendación principal del motor (diagnóstico inicial si no hay datos), con motivo, tiempo estimado y un único botón. Alternativas plegadas en «Otras sugerencias». Tabla «Progreso por unidad» que distingue **«Sin evidencia aún»** de «0 % de dominio». 7 accesos rápidos según la referencia |
| **Progreso** (nuevo) | Estadísticas repartidas | Cifras clave, «Para reforzar», «Fortalezas», detalle por unidad, explicación de cómo se calcula y simulacros. Estado vacío con llamado al diagnóstico |
| **Unidades** | Lista densa | Filas con resumen, medidor o «Sin práctica», cantidad de conceptos y vacíos documentales |
| **Unidad** | Todo expandido | Acciones (Estudiar el primer concepto sin práctica, Practicar la unidad, Repaso rápido), tabla de conceptos con nivel. Programa, vacíos y discrepancias plegados |
| **Concepto** | Columna única con todo | Columna de lectura más un panel lateral fijo («Conviene saber antes», «Ver y experimentar», «Relacionados»). Selector de profundidad segmentado. Botón «Seguir con la explicación completa» en el nivel 1 |
| **Mapa** | Todas las unidades abiertas en columnas paralelas con desplazamiento en dos ejes; ruta de 8 enlaces; la vista de lista ya existía | Unidades apiladas y plegables (abierta solo la del primer paso de la ruta), cada una con su grafo por capas que se adapta al ancho y con distribución de niveles en cada encabezado. Al elegir un concepto se resaltan solo sus relaciones directas (rótulos «Requisito» y «Habilita», no solo color) y se atenúa el resto. Panel con «Depende de», «Cadena completa» plegada y «Habilita». Sin selección: «Ruta recomendada» con 3 pasos (ampliable a 8) y un único botón. Vista de lista accesible, búsqueda (ahora abre las unidades con coincidencias) y filtros conservados; los filtros pasan a un botón |
| **Glosario y Búsqueda** | — | Campo con ícono, contador y estado sin resultados con salida a la búsqueda global. La explicación técnica de la búsqueda pasa a un plegable |
| **Cuestionarios** | Formulario completo | Unidades, cantidad y Comenzar. Tipo, dificultad y «solo errores» en «Opciones avanzadas» (abierto si alguno está activo). Barra de sesión. El contador redundante de la pregunta queda solo para lectores de pantalla |
| **Pregunta** | — | Tras corregir: la opción correcta lleva «✓ Correcta» y la elegida incorrecta «✗ Incorrecta» (corregido el defecto del color) |
| **Tarjetas** | — | Mazo con cifras (para hoy, nuevas, en estudio) y un botón Estudiar. Sesión centrada, calificación con intervalos previstos, atajos visibles. «Cómo calificar» plegado |
| **Repaso rápido** | Configuración y luego inicio | «¿Cuánto tiempo tenés?»: cada duración arranca de inmediato. Limitar unidades, plegado |
| **Simulador** | Formulario largo | Tres momentos: configuración (modo en tarjetas, unidades, cantidad y tiempo segmentados, avanzadas plegadas), realización **inmersiva** con temporizador, e informe con la calificación primero, puntos débiles, tipos de error, «Practicar lo débil» y análisis detallado plegado |
| **Cuaderno de errores** | Lista larga con todo abierto | «Conceptos para reforzar» primero. Patrones plegados. Filtro principal por estado (**Pendientes** por defecto, Recurrentes, Superados, Todos); unidad y tipo plegados. Cada error muestra estado, unidad, tipo, frecuencia, enunciado, Reintentar y Repasar; razonamiento, referencias, tipo editable, nota y alternativas **bajo demanda** |
| **Feynman** | — | Instrucciones breves con guía plegada, área de escritura amplia (`.writing`) con contador y aviso de mínimo, historial plegado. **Corregido** el enlace a Ajustes › IA |
| **Tutor** | — | Barra compacta con concepto, modelo y costo estimado. Aviso de IA en una línea. **Corregidos** los enlaces a Ajustes › IA |
| **Biblioteca visual, Animaciones, Laboratorios** | Listas | Galerías por unidad con miniaturas reales. Detalle con migas y conceptos relacionados. Animaciones: controles esenciales visibles; velocidad, armado paso a paso y atajos en «Más opciones»; transcripción plegada |
| **Audio** | — | Tipo de pista segmentado, lista con íconos de reproducir y pausar, panel con `aria-live` |
| **Plan** | Formulario arriba, luego el plan | **Hoy** primero, con tiempo total. Configuración plegada, abierta si aún no hay fecha de examen. Días de descanso y unidades como chips. «Próximos días». Balance y supuestos plegados. Advertencias agrupadas en un solo aviso |
| **Ajustes** | Una página larga | Preferencias agrupadas (Apariencia, Estudio y lectura, Voz) y subpáginas «Funciones con IA» y «Datos y respaldo». Borrado en una «Zona de riesgo» separada que exige escribir BORRAR |
| **Fuentes y rigor** | — | Migas hacia Ajustes; contenido sin cambios |

### Elementos simplificados u ocultados por defecto (nada se eliminó)
Recomendaciones alternativas · opciones avanzadas de práctica y simulacro · patrones de error · detalle de cada error · filtros por unidad y tipo · guía del método Feynman · historial de explicaciones · configuración del plan (una vez configurado) · balance del plan · programa, vacíos y discrepancias de la unidad · cadena completa de prerrequisitos · transcripciones · opciones de reproducción · análisis detallado del simulacro · tabla de costos y texto de privacidad de la IA · explicación de la búsqueda · columna «Dominados» del Inicio en móvil (sigue en Progreso).

---

## 6. Antes y después

| Vista | Antes | Después |
|---|---|---|
| Inicio | `antes-inicio.jpg` | `despues-inicio.jpg`, `despues-inicio-oscuro.jpg`, `despues-inicio-movil.jpg` |
| Mapa | `antes-mapa.jpg` | `despues-mapa.jpg` |
| Práctica | `antes-practica.jpg` | `despues-practica.jpg`, `despues-practica-feedback.jpg` |
| Cuaderno de errores | — | `despues-errores.jpg` |
| Concepto en modo foco | — | `despues-concepto-modo-foco.jpg` |
| Simulacro inmersivo | — | `despues-simulacro-inmersivo.jpg` |

---

## 7. Pruebas y verificación

### Automáticas (ejecutadas)
| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | **72/72** (67 previas + 5 nuevas en `tests/nav.test.ts`: cada ruta pertenece a una categoría, cada enlace del menú existe y se marca como actual, y no quedan enlaces del tipo `#/ajustes#ia`) |
| `npm run build` | Correcto, sin advertencias. Las 7 fuentes `.woff2` están incluidas en `precache.json` |

### En el navegador (servidor de desarrollo, puerto 5176)
| Comprobación | Resultado |
|---|---|
| 25 rutas a 1440 px | Todas muestran su título, sin desborde horizontal y sin errores en consola |
| 30 rutas a 375 px (incluidos los 6 laboratorios) | Sin desborde de página ni elementos fuera del área de contenido (comprobado por script) |
| 1024 px (riel y pestañas) | Revisados Cuestionarios y Mapa. Se corrigieron las barras de desplazamiento visibles en la franja de pestañas |
| Cajón móvil | Abre con el foco en la sección actual. Escape lo cierra y devuelve el foco al botón de menú |
| Contraste del texto | Script sobre **2.428 elementos de texto en 19 vistas, en ambos temas**: 0 por debajo de 4,5:1 (3:1 en texto grande). El único hallazgo en oscuro resultó ser una transición detenida porque el panel de pruebas no pintaba; terminada la transición, el valor es correcto |
| Contraste de bordes de control (`--line-strong`) | Subido de 2,99:1 a **3,32:1** sobre el fondo (3,07:1 sobre `--surface-2`) en tema claro; 3,83:1 en oscuro |
| Flujo real de cuestionario | Respuesta incorrecta → retroalimentación → resumen → error en el cuaderno → la recomendación del Inicio cambió a «Practicar: El carpelo y el ovario» por ese error |
| Modo foco (Alt+F) e inmersivo (simulacro) | Ocultan la navegación y lo secundario; el foco de teclado se ve |
| Tema oscuro | Inicio y Mapa revisados visualmente |
| Sesión de tarjetas | Mostrar respuesta (clic y Espacio), calificación con 1–4 y botones; la cola baja; las tarjetas calificadas quedan «en estudio» al volver al mazo |
| Repaso rápido (5 min) | Arranca al elegir la duración; 6 ítems (tarjetas, preguntas de opción y de relacionar) hasta «Repaso terminado» |
| Simulacro completo (10 preguntas, modo Examen) | Modo inmersivo durante la realización; informe con calificación, puntos débiles, tipos de error y plegables; se sale del modo inmersivo; «Practicar lo débil» abre Cuestionarios con esos conceptos |
| Animación | Reproducir avanza los pasos con subtítulos; Pausa detiene (sin avance en 4 s); Siguiente avanza un paso |
| Audio | Voz del sistema (6 voces disponibles): reproduce, muestra la transcripción y «Detener» la corta |
| Exportar | Archivo `progreso-botanica-AAAA-MM-DD.json` (interceptado en la página, sin descarga real), sin clave de API |
| Importar | Ida y vuelta con el mismo archivo: cifras iguales; «Deshacer» restaura; un archivo ajeno se rechaza sin tocar los datos |
| Borrar todo | Deshabilitado hasta escribir exactamente BORRAR; deja todo en 0 y el Inicio vuelve al «Diagnóstico inicial» |

### No verificado en esta etapa
- Lector de pantalla real (NVDA o VoiceOver). Se cuidaron nombres accesibles, roles, `aria-current`, `aria-pressed`, `aria-live` y textos solo para lectores, pero no se escucharon.
- Tutor y evaluación Feynman con IA contra la API real (sin clave en el entorno de prueba).
- Navegadores distintos de Chromium.
- Descarga real del archivo exportado (se interceptó en la página) y selección del archivo desde el diálogo del sistema.
- Zoom del navegador al 200 % (la escala propia de letra de Ajustes no se volvió a probar).

---

## 8. Funciones preservadas

Todas. En particular: 69 conceptos, 183 preguntas de 10 tipos con su retroalimentación y referencias, 148 tarjetas FSRS, 140 términos, 19 figuras, 11 ciclos, 6 laboratorios; motor de recomendación, modelo de dominio de 6 niveles, plan adaptativo, examen adaptativo y diagnóstico; cuaderno de errores con estados, tipo editable y notas; búsqueda global; visor de fuentes; exportación e importación con validación y deshacer; modo sin conexión; preferencias de tema, letra, movimiento, voz y procedencia; atajos de teclado.

## 9. Problemas pendientes
1. Probar con lector de pantalla real (prioridad alta para cerrar AA).
2. En el encabezado de cada unidad del Mapa, el nombre corto y el completo a veces se repiten («Sistemática · Sistemática vegetal»). Es cosmético y viene de los datos de la unidad.
3. Al cambiar el concepto por la URL estando ya en Feynman o Tutor, el selector no se actualiza (comportamiento previo al rediseño; el estado se inicializa una sola vez).
4. Los enlaces de la franja de subsecciones se desplazan sin barra visible; en escritorio con mouse sin rueda horizontal, la última pestaña puede requerir Tab o arrastre.

## 10. Decisiones
- **Rutas intactas:** se cambió la agrupación, no las URL. Así no se rompen marcadores ni datos que guarden enlaces.
- **Sin cambios de esquema:** la única clave nueva es `suite:nav-rail` en `localStorage`, una preferencia visual que no entra en la exportación.
- **Fuente empaquetada y no desde una CDN**, por el requisito de funcionar sin conexión y no hacer peticiones a terceros.
- **La lectura larga también usa Onest** (antes, serif del sistema), con 18 px e interlineado 1,68, para una sola voz tipográfica. Se puede revertir cambiando `--font-read`.
- **Pendientes por defecto** en el cuaderno de errores: lo superado sigue a un clic.
- **«Dominados» oculto en móvil** en el Inicio, para que la tabla entre en 375 px sin desplazamiento; el dato completo está en Progreso.
- **Marcas ✓ y ✗ con texto** en las opciones corregidas, además del color (WCAG 1.4.1).
