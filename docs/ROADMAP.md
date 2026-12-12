# Hoja de ruta

Orden por impacto en el estudio, no por facilidad.

## Prioridad alta
1. **Revisión académica humana** de los conceptos fundamentales y de las preguntas de dificultad 3, por el docente o un par avanzado (ver ACADEMIC_VALIDATION). Es lo único que puede validar el fondo del contenido.
2. **Probar la IA con una clave real:**
   - medir el costo real por turno y reemplazar las estimaciones de DECISIONS D6;
   - revisar la calidad socrática del tutor y la calibración de la evaluación Feynman;
   - armar un pequeño conjunto de explicaciones de referencia (buenas, parciales y erróneas) para comprobar que la evaluación las distingue.
3. **Ampliar la práctica de los conceptos con poca cobertura** (lista en COVERAGE_MATRIX, «Conceptos con menos práctica disponible»):
   - «Distribución, hábitat e importancia de las pteridofitas» no tiene preguntas;
   - varios conceptos fundamentales tienen solo 2 preguntas y 1 tarjeta.
4. **Incorporar Raven:** sus 5 capítulos escaneados casi no se citan. Con una revisión visual del OCR se podrían usar como tercera fuente de contraste, sobre todo en Algas, Hongos y Briófitas.
5. **Material regional** (brecha del programa): conseguir bibliografía sobre flora algal, hongos y botánica del Uruguay y la región. Al agregarlo, convertir las brechas declaradas en contenido con su fuente.

## Prioridad media
6. **Recorridos completos de los laboratorios** con pruebas de interfaz (Testing Library), y pruebas de las vistas de práctica y examen de punta a punta.
7. **Lector de pantalla real** (NVDA y VoiceOver) y Firefox y Safari.
8. **Manifiesto de app instalable** (PWA) e ícono, para abrirla como aplicación en el celular.
9. **Editor de contenido** dentro de la app, o un formato de importación, para que el docente agregue preguntas sin tocar código. Debe pasar por la misma validación de `tests/content.test.ts`.
10. **Calibrar el modelo de dominio con datos reales:** con el historial de un cuatrimestre, ajustar los umbrales (70 % para «comprendido», 0,75 de retención) comparando las predicciones con las notas reales.
11. **Cifrar la clave «recordada»** con una frase de paso (WebCrypto) en lugar de guardarla en texto plano.

## Prioridad baja
12. **Sincronización opcional entre dispositivos** sin servidor propio (por ejemplo, un archivo en una carpeta sincronizada). Solo si el uso lo justifica.
13. **Exportar a Anki** el mazo de tarjetas.
14. **Audio pregrabado** (MP3) para quien no tenga voces de calidad instaladas. Implicaría un TTS en la nube, con su costo, o voces locales neuronales.
15. **Más asignaturas:** la arquitectura ya admite otro `SubjectPack`.

## Conocido y aceptado (no se planea cambiar)
- El progreso no sale del equipo si no se exporta: es local-first por diseño.
- La búsqueda es de texto completo, no semántica. La interfaz lo declara.
- Las figuras son esquemas propios simplificados, no ilustraciones científicas detalladas.
