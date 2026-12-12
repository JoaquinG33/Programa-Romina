# Decisiones

Formato: contexto → decisión → consecuencias. Las decisiones que implicaban costos, credenciales o riesgo de perder datos quedaron en opciones que el estudiante activa por su cuenta; ninguna está activa por defecto.

## D1. Local-first, sin backend ni cuentas
- **Contexto:** el pedido prioriza local-first y prohíbe servicios externos o cuentas sin justificación funcional.
- **Decisión:** aplicación estática con IndexedDB. Para sincronizar entre equipos, se exporta e importa un archivo JSON.
- **Consecuencias:** costo cero y privacidad total. No hay sincronización automática entre dispositivos; si se borran los datos del navegador, se pierde el progreso no exportado. Ajustes lo advierte.

## D2. Preact + Vite en lugar de un framework mayor
- **Contexto:** se necesitan componentes y carga diferida, sin servidor.
- **Decisión:** Preact (API de React, unos 4 KB) y Vite.
- **Consecuencias:** carga rápida. Se pierden algunas librerías del ecosistema React, pero no hicieron falta.

## D3. Contenido tipado en TypeScript, no en JSON ni en una base de datos
- **Decisión:** las unidades son objetos TS con tipos estrictos, y cada bloque lleva su procedencia y sus referencias.
- **Consecuencias:** el compilador y las pruebas detectan ids rotos, respuestas inválidas y citas fuera de rango (las pruebas ya encontraron y corrigieron varios). Editar contenido requiere un editor de código; una interfaz de edición queda en la hoja de ruta.

## D4. El dominio se recalcula a partir de eventos, no se guarda
- **Decisión:** se persisten eventos inmutables y `computeAll()` deriva el dominio.
- **Consecuencias:** se puede mejorar el modelo sin migrar datos y el historial se reinterpreta. El costo de cálculo es despreciable con el volumen de una materia.

## D5. FSRS para las tarjetas
- **Decisión:** ts-fsrs con retención objetivo del 90 %, «fuzz» para que las tarjetas no venzan todas juntas e intervalo máximo de 365 días.
- **Consecuencias:** intervalos bien fundados. Las cuatro calificaciones se muestran como No recordé, Difícil, Bien y Fácil, con el intervalo previsto en cada botón.

## D6. IA opcional con la clave del propio estudiante (tutor socrático y Feynman)
- **Contexto:** el pedido exige no simular IA con respuestas estáticas y documentar configuración, costos y requisitos.
- **Decisión:** integración directa desde el navegador con la API de Claude, usando una clave que el estudiante crea y pega en Ajustes. Sin clave, el tutor muestra qué requiere y ofrece alternativas sin IA, y el Feynman usa solo el análisis heurístico, que dice qué no puede evaluar (precisión y contradicciones quedan «no evaluado»).
- **Requisitos:** una cuenta en la consola de Anthropic con medios de pago y una clave de API. La clave se crea en la consola de Anthropic y se pega en Ajustes → IA.
- **Costos** (precio por millón de tokens, entrada / salida):

  | Modelo | Entrada | Salida | Turno típico del tutor* |
  |---|---|---|---|
  | Claude Opus 5.5 (por defecto) | USD 4 | USD 20 | ≈ USD 0,02–0,06 |
  | Claude Sonnet 5.5 | USD 2 | USD 10 | ≈ USD 0,01–0,03 |
  | Claude Haiku 5.5 | USD 0,10 | USD 0,50 | < USD 0,002 |

  \*Estimación, **no medición**: unos 3.000–6.000 tokens de entrada (material del concepto y conversación) y 300–1.500 de salida. El contexto del concepto se envía con caché de prompt, lo que abarata los turnos siguientes. Una sesión de 10 turnos con Opus 5.5 ronda USD 0,10–0,30 en total; con Haiku, alrededor de USD 0,01. La app muestra el costo estimado acumulado de cada sesión a partir de los tokens que informa la API.
- **Cómo está hecho:**
  - Tutor: respuesta en streaming con `effort: 'low'` y cancelación.
  - Feynman: salida estructurada validada con zod.
  - Se detectan las negativas (`stop_reason: 'refusal'`) y los errores de clave, permisos, límite o red, con mensajes en español.
  - En Opus y Sonnet se usa reintento automático del lado del servidor (`fallbacks`).
- **Privacidad:** al usar IA se envían a Anthropic el material del concepto y lo que escribe el estudiante. Ajustes lo explica.
- **Riesgo aceptado:** la clave vive en el navegador (`dangerouslyAllowBrowser`). Es aceptable porque es la clave del mismo usuario en su equipo. Por defecto queda solo en memoria; «Recordar» la guarda sin cifrar, con advertencia; nunca se exporta.
- **Sin verificar:** la integración **no se probó contra la API real** porque no se disponía de una clave. Se verificó que compila, que se tipa contra el SDK y que la interfaz sin clave funciona.

## D7. Voz del sistema (Web Speech) para el audio, no TTS en la nube
- **Decisión:** las narraciones se generan en el momento con `speechSynthesis`, a partir del mismo texto verificado. La transcripción es exactamente lo que se lee.
- **Consecuencias:** costo cero y funciona sin conexión si el sistema tiene voces en español. La calidad depende de las voces instaladas y no se generan archivos MP3 descargables.

## D8. Figuras propias en SVG, no reproducciones de los libros
- **Decisión:** las 19 figuras y los 11 ciclos se dibujaron como esquemas propios, con las páginas fuente citadas en cada pie.
- **Consecuencias:** sin problemas de derechos de autor, accesibles (título, descripción, textos reales) y adaptadas a ambos temas. Son esquemas simplificados, no ilustraciones científicas detalladas.

## D9. El texto de los PDF se extrae localmente y no se versiona
- **Decisión:** `npm run extract` (pdftotext) y `npm run ocr` (Tesseract, para los escaneos de Raven) generan `public/sources/*.json`, que está en `.gitignore`.
- **Consecuencias:** sirve para el visor de páginas, la búsqueda en las fuentes y el verificador de citas. **Atención:** `npm run build` copia esos JSON a `dist/sources/`. Si se publica el build, hay que borrar esa carpeta, porque contiene el texto de libros con derechos de autor. Sin ella la app funciona y solo se pierden el visor y la búsqueda en las fuentes.

## D10. Contradicciones y brechas visibles, no resueltas en silencio
- **Decisión:** las 29 contradicciones entre fuentes y las brechas entre programa y material se muestran en «Fuentes y rigor» y en los conceptos afectados, con una pauta de qué responder en un examen.
- **Consecuencias:** el estudiante sabe qué consultar con el docente. Algunos temas del programa (botánica regional del Uruguay, hongos del Uruguay) quedan marcados como sin cobertura documental en vez de completarse con información inventada.

## D11. Rutas hash
- **Decisión:** `#/ruta` en lugar de rutas de historial.
- **Consecuencias:** funciona en cualquier servidor estático o subcarpeta sin configurar reescrituras.

## D12. Service worker propio en lugar de un plugin PWA
- **Decisión:** `public/sw.js` (unas 40 líneas) más un plugin mínimo que emite `precache.json`.
- **Consecuencias:** sin dependencias nuevas. El comportamiento sin conexión se verificó apagando el servidor (ver TEST_REPORT). No hay manifiesto de instalación como app.
