# Validación académica

## Fuente primaria
Los 17 PDF entregados:
- **Contenido.pdf:** programa y competencias.
- **Nabors:** caps. 18–23.
- **Izco:** caps. 8, 10–13.
- **Raven:** 5 capítulos escaneados.
- **Glosario de algas de Carmona et al.**

El detalle de cada documento (desfase entre la página del PDF y la página impresa, si es escaneado y uso de OCR) está en «Fuentes y rigor → Documentos» y en `src/subjects/botanica/sources.json`.

## Etiquetas de procedencia (visibles en cada bloque)
| Etiqueta | Significado | Regla |
|---|---|---|
| **Fuente** | Directamente respaldado por el material | Debe citar al menos una página (verificado por prueba) |
| **Elaboración** | Síntesis, analogía o esquema propio derivado del material | Cita las páginas en las que se basa cuando corresponde |
| **Complementaria** | Información externa al material | Se marca como tal; se usa solo donde el programa lo pide y el material no lo trae |
| **Verificar** | Contradicción entre fuentes, OCR dudoso o dato que conviene confirmar con el docente | Se explica el motivo |

Proporciones por unidad: ver [COVERAGE_MATRIX.md](COVERAGE_MATRIX.md). En las unidades B a F, entre el 77 % y el 84 % de los bloques son «fuente». En Sistemática baja al 55 % porque ningún PDF trata la sistemática como tema propio.

## Qué se verificó automáticamente (y qué no)
Lo que se comprueba en cada `npm test`:
1. Cada referencia apunta a un documento existente y a una página dentro del PDF. Esto encontró una cita fuera de rango, que resultó ser un error del índice de páginas del extractor y se corrigió.
2. Cada bloque «fuente» tiene al menos una referencia.
3. Las preguntas están bien formadas:
   - la respuesta correcta existe;
   - cada opción tiene su explicación;
   - no hay respuestas duplicadas en las preguntas de relacionar;
   - los huecos de completar se pueden interpretar.

   Esto encontró la pregunta `sis-q4`, que tenía dos pares con la misma respuesta («Monofilético») y hacía ambigua la corrección; se corrigió.
4. Coherencia biológica de los ciclos: después de una meiosis la ploidía es n; después de una fecundación o cariogamia no es n; hay una sola meiosis por ciclo, o dos en las plantas heterospóricas (micro- y megasporangio).
5. **Verificación de citas contra el texto de los PDF** (`tests/refs.test.ts`): para cada una de las 1.259 citas se comprueba que la página citada (±1) comparta vocabulario significativo con el bloque, el término o la pregunta.
   - 4 citas no coinciden (0,3 %). Se revisaron a mano: son preguntas de relacionar cuyo enunciado es demasiado corto para comparar, y las páginas son correctas.
   - El detalle queda en `docs/ref-check.json`.

**Límite de esta verificación:** que una página contenga las palabras clave no prueba que respalde la afirmación exacta. Es un filtro contra citas desplazadas o inventadas, **no** una revisión de contenido. La revisión de fondo requiere a una persona con formación en botánica, idealmente el docente.

## Revisión humana pendiente (recomendada)
1. Leer los conceptos fundamentales en nivel 2 y comparar con las páginas citadas. El visor de «Fuentes y rigor» abre la página exacta.
2. Revisar las preguntas de dificultad 3 y las de tipo «error» y «caso», donde una redacción ambigua tiene más impacto.
3. Validar los bloques **complementarios** de Sistemática (nomenclatura binomial, herborización, claves): el programa los pide, pero ningún PDF los cubre.
4. Decidir, con el docente, las contradicciones marcadas.

## Contradicciones entre fuentes
Hay 29 documentadas, cada una con detalle, referencias a ambas fuentes y una pauta de examen. Se ven en «Fuentes y rigor → Contradicciones», en los conceptos afectados y en [CONTENT_MAP.md](CONTENT_MAP.md). Ejemplo: según Nabors, el haptonema tiene siete microtúbulos; según el glosario de Carmona, seis. No se resuelve con el material disponible; se indica lo seguro para el examen y se sugiere consultar.

## Brechas entre el programa y el material
Están declaradas en cada unidad y listadas en la matriz de cobertura. Las principales:
- **Sistemática:** no hay un capítulo de sistemática entre las fuentes. Tampoco hay material sobre «La botánica en Uruguay y la región».
- **Hongos:** «Hongos comestibles y venenosos del Uruguay» se trata solo con especies de Europa y Norteamérica. Las micorrizas remiten a capítulos que no están incluidos.
- **Algas:** no hay flora algal regional. Los líquenes remiten al cap. 9 de Izco, que no está entre los PDF.
- **Angiospermas:** las fuentes no traen una clasificación general de frutos ni tratan la morfología floral (fórmula floral, posición del ovario) como tema propio. Se reconstruyó a partir de descripciones dispersas: el laboratorio de frutos está marcado «complementaria» y la notación de la fórmula floral, «elaboración».

En todos estos casos **no se inventó contenido regional**: se señala la brecha y qué material habría que conseguir.

## Fuentes escaneadas (Raven)
Los 5 capítulos de Raven son escaneos. Se extrajo su texto por OCR (Tesseract) para la búsqueda y el visor, marcado como «OCR, confianza media». Casi no se citan como fuente (20 citas, todas en Gimnospermas y Angiospermas): se prefirió citar Nabors e Izco, que tienen texto digital verificable. Es una cobertura más débil de esa bibliografía y figura en la hoja de ruta.

## Integridad de la evaluación
- Las preguntas de diagrama ocultan los rótulos y los colores de ploidía que revelarían la respuesta (`.quiz-visual`).
- Feynman sin IA declara qué no evalúa (precisión, contradicciones) en lugar de inventar un puntaje.
- El tutor con IA recibe como contexto solo el material del concepto, con sus etiquetas de procedencia, y tiene la instrucción de decir cuándo algo no está en el material del curso.
