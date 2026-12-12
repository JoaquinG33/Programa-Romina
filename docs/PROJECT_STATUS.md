# Estado del proyecto

Última actualización: 2026-12-12.

## Cómo usarla
```
npm install
npm run dev        # desarrollo: http://localhost:5173
npm run build      # build estático en dist/
npm run preview    # sirve dist/ en http://localhost:4173 (funciona sin conexión después de la primera visita)
npm test           # 284 pruebas
```
Opcional: ejecutar `npm run extract -- "<carpeta con los PDF>"` para habilitar el visor de páginas, la búsqueda dentro de los PDF y el verificador de citas.

## Material de estudio y refinamiento visual (2026-12-12)
- **Material de estudio** (`#/estudio`): un manual digital de 38 capítulos en las 7 unidades, armado a partir de los documentos del programa. Cubre los 69 conceptos, con unas 1200 citas a página, 71 tablas comparativas y las figuras y los ciclos ya existentes.
  - Los temas que las fuentes no cubren se declaran como **vacíos** (14 notas) y no se completan con suposiciones. La poca información externa que se usa va marcada (7 notas).
  - Se integra con el resto de la app: el plan («Aprender»), la búsqueda, el modo sin conexión y la procedencia. No tiene progreso propio.
  - Detalle en [MATERIAL_DE_ESTUDIO.md](MATERIAL_DE_ESTUDIO.md).
- **Refinamiento visual:**
  - Sin puntos, círculos ni cuadrados decorativos.
  - Los estados y niveles se muestran como texto, sin píldoras.
  - La ruta recomendada del mapa se numera con cifras.
  - Planificador: duración de «Hoy» corregida y «Próximos días» en columnas.
  - Unidades sin círculos, con «Sin práctica» en gris.
- Pruebas y verificación en [TEST_REPORT.md](TEST_REPORT.md) §0.

## Rediseño integral UX/UI (2026-12-09)
Interfaz rediseñada y simplificada sin quitar funciones ni tocar contenidos, algoritmos ni formatos de datos. Hay navegación nueva en 6 categorías, un sistema de diseño con tokens (Onest, crema y verde botánico), divulgación progresiva en todos los módulos y una vista nueva, **Progreso**. Se corrigieron 3 defectos de interfaz: enlaces rotos a Ajustes › IA, la opción incorrecta mostrada en verde y la tarjeta de error coloreada entera. Detalle, verificación y pendientes en [REDISENO_INTEGRAL_UX_UI.md](REDISENO_INTEGRAL_UX_UI.md).

## Auditoría de recursos visuales (2026-12-09)
Se cotejaron con los PDF todas las figuras y los ciclos. Se corrigieron 11 errores científicos, entre ellos:
- flechas sin relación causal en los ciclos del pino y de la angiosperma;
- colores de ploidía mal usados en la seta, los pétalos y las antípodas;
- cloroplastos secundarios dibujados siempre con 4 membranas;
- carotenoides atribuidos a Chlorophyta;
- referencias que no correspondían.

Se agregaron una tabla gimnospermas/angiospermas y un cladograma interactivo de monofilia y parafilia, más la opción «Ocultar rótulos para repasar» en las figuras. Detalle, puntajes antes y después, y pendientes en [AUDITORIA_RECURSOS_VISUALES.md](AUDITORIA_RECURSOS_VISUALES.md).

## Contenido cargado (cifras generadas por las pruebas, ver COVERAGE_MATRIX)

| Recurso | Cantidad |
|---|---|
| Unidades del programa (A–F, con D dividida en D1 y D2) | 7 |
| Conceptos | 69 |
| Bloques de explicación con procedencia | 470 |
| Preguntas, de 10 tipos | 183 |
| Tarjetas FSRS | 148 |
| Términos de glosario | 140 |
| Figuras propias | 21 |
| Ciclos de vida animados | 11 |
| Laboratorios | 6 |
| Contradicciones documentadas | 29 |
| Citas a página verificadas automáticamente | 1.259 |

## Estado por módulo
Leyenda: ✅ implementado y verificado (pruebas o navegador) · 🟡 implementado y verificado en parte · ⛔ no implementado.

| Módulo | Estado | Notas |
|---|---|---|
| Material de estudio | ✅ | 38 capítulos con citas, tablas, figuras, ciclos y vacíos declarados; búsqueda y sin conexión verificados. **Falta la revisión de un docente** |
| Inicio y «¿Qué debería estudiar ahora?» | ✅ | Una recomendación principal con su motivo; alternativas plegadas; distingue «sin evidencia» de «sin dominio» |
| Progreso (nuevo) | ✅ | Estadísticas, refuerzos, fortalezas, detalle por unidad y simulacros |
| Mapa de conocimiento | ✅ | Agrupado por unidad y plegable; resalta las relaciones directas; ruta recomendada con una acción; vista de lista |
| Explicaciones en 3 profundidades | ✅ | Repaso, comprensión y estudio profundo, más definición, ejemplos, analogía y errores comunes |
| Visuales | ✅ | 21 recursos (18 esquemas SVG, 3 tablas), entre ellos un cladograma interactivo. Todos cotejados con sus páginas fuente, con nota de simplificación; un script del navegador comprobó que ningún rótulo se encima ni desborda |
| Animaciones | ✅ | 11 ciclos con controles, barra de etapas navegable, subtítulos y transcripción. Pino y angiosperma tienen dos vías (micro y mega) que convergen en la fecundación |
| Audio | 🟡 | Voz del sistema con transcripción. La calidad depende de las voces instaladas; sin MP3 |
| Práctica (10 tipos de pregunta) | ✅ | Clasificadas por unidad, concepto, dificultad, competencia, fuente y Bloom; retroalimentación por opción |
| Tarjetas FSRS | ✅ | No recordé, Difícil, Bien y Fácil, con el intervalo previsto en cada botón; teclas 1–4 |
| Repaso rápido (5, 10, 15, 30 y 60 min) | ✅ | Probado que no excede el tiempo elegido |
| Simulador de examen | ✅ | Modos Práctica, Examen, Adaptativo y Diagnóstico; informe por unidad, Bloom, tipo y concepto |
| Cuaderno de errores | ✅ | Estados recurrente, abierto y superado; tipo de error editable; notas |
| Método Feynman | 🟡 | El análisis heurístico está probado y declara lo que no puede evaluar. La evaluación con IA está implementada pero **no probada con la API real** |
| Tutor socrático | 🟡 | Requiere una clave propia; la pantalla sin clave está verificada. **No probado con la API real** |
| Laboratorios (6) | ✅ | Los 6 se recorrieron de punta a punta con errores intencionales; el registro en IndexedDB se verificó. Se corrigieron 5 defectos (ver TEST_REPORT §3) |
| Glosario | ✅ | 140 términos con referencias y, cuando corresponde, sinónimos, contraste y ejemplo |
| Búsqueda global | ✅ | Texto completo, tolerante a tildes y erratas. La interfaz declara que no es semántica |
| Plan de estudio adaptativo | ✅ | Recalculado con el dominio; se corrigió un defecto de reparto |
| Fuentes y rigor | ✅ | Documentos, etiquetas, contradicciones, brechas, cobertura y visor de páginas |
| Ajustes y datos | ✅ | Tema, letra, movimiento, voz, procedencia; exportar e importar con validación y opción de deshacer; borrado con confirmación |
| Sin conexión | ✅ | Verificado con el servidor apagado |
| Accesibilidad AA | 🟡 | Tras el rediseño: contraste (2.428 textos, ambos temas), foco, cajón con teclado y 375 px sin desborde, verificados por script. Falta probar con un lector de pantalla real |
| Interfaz tras el rediseño | ✅ | Revisadas en el navegador todas las rutas (1440 y 375 px), riel a 1024 px, tema oscuro, modo foco y simulacro inmersivo; recorridos de punta a punta: tarjetas, repaso rápido, simulacro hasta el informe, animación, audio, exportar, importar, deshacer y borrar |

## Riesgos y advertencias
- **Derechos de autor:** `dist/sources/` contiene el texto de los libros si antes se ejecutó `npm run extract`. Hay que borrar esa carpeta antes de publicar el build.
- **Clave de API:** si se elige «Recordar», queda sin cifrar en el navegador. Nunca se debe publicar un build con una clave incrustada.
- **Respaldo:** el progreso vive solo en el navegador. Conviene exportarlo cada tanto desde Ajustes.

## Documentos
- [ARCHITECTURE.md](ARCHITECTURE.md): cómo está hecha la app.
- [MATERIAL_DE_ESTUDIO.md](MATERIAL_DE_ESTUDIO.md): el manual de estudio, su formato, sus vacíos y sus pruebas.
- [AUDITORIA_RECURSOS_VISUALES.md](AUDITORIA_RECURSOS_VISUALES.md): auditoría de figuras y animaciones.
- [DECISIONS.md](DECISIONS.md): decisiones, incluidos los costos de la IA.
- [CONTENT_MAP.md](CONTENT_MAP.md) y [COVERAGE_MATRIX.md](COVERAGE_MATRIX.md): generados a partir de los datos.
- [ACADEMIC_VALIDATION.md](ACADEMIC_VALIDATION.md): procedencia, verificación de citas, contradicciones y brechas.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): tokens, componentes, navegación y accesibilidad.
- [REDISENO_INTEGRAL_UX_UI.md](REDISENO_INTEGRAL_UX_UI.md): diagnóstico, arquitectura, cambios por módulo, verificación y pendientes del rediseño. Capturas en `rediseno/`.
- [TEST_REPORT.md](TEST_REPORT.md): qué se ejecutó, qué se verificó y qué no se probó.
- [ROADMAP.md](ROADMAP.md): próximos pasos.
