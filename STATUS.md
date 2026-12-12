# STATUS — traspaso para otra IA o persona

Última actualización: 2026-12-12.

## Qué es
Suite de estudio interactiva y adaptativa de **Botánica** (Sistemática vegetal, Hongos, Algas, Briofitas, Pteridofitas, Gimnospermas, Angiospermas). Todo se ejecuta en el navegador; no hay backend.

- Stack: Preact 11, TypeScript, Vite 8, Vitest, IndexedDB (`idb`), FSRS (`ts-fsrs`), búsqueda con `minisearch`.
- Interfaz y contenido en español.
- Incluye un **Material de estudio** (`#/estudio`) de 38 capítulos escritos a partir de los PDF. Su contenido está en `src/study/content/` y es texto propio con citas a página.
- Navegación por hash (`#/...`), rutas relativas (`base: './'`) y service worker (`public/sw.js`) para uso sin conexión.

## Repositorio y despliegue
- GitHub: https://github.com/JoaquinG33/Programa-Romina (público)
- Web publicada: https://joaquing33.github.io/Programa-Romina/
- Ramas: `main` (produce la web publicada) y `develop` (trabajo diario).
- Despliegue: `.github/workflows/deploy.yml` compila (`npm ci` + `npm run build`) y publica `dist/` en GitHub Pages en cada push a `main`. Pages usa «GitHub Actions» como origen.
- Flujo recomendado: trabajar en `develop` y unir a `main` cuando algo esté listo para publicarse.

## Comandos
```
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc --noEmit + vite build -> dist/
npm test          # vitest
```

## Qué NO está en el repositorio
- `public/sources/` (texto extraído de los PDF del programa): excluido en `.gitignore` por derechos de autor. Se genera con `npm run extract -- "<carpeta con los PDF>"`. Sin él, el visor de páginas, la búsqueda dentro de los PDF y el verificador de citas no funcionan, tampoco en la web publicada.
- `node_modules/`, `dist/`, `tools/.cache`, `*.log`.

## Estado conocido
- La web carga correctamente en la URL publicada (comprobado el 2026-12-12).
- **Sin verificar:** el registro del service worker (modo sin conexión) en la web publicada. Comprobar en Chrome: F12 → Application → Service Workers.
- El historial de git empieza el 2026-12-12 con un solo commit inicial; el trabajo anterior no tiene historial.
- `develop` tiene el material de estudio y el refinamiento visual del 2026-12-12, **todavía sin unir a `main` ni publicar**, pendientes de revisión.
- `docs/ref-check.json` se regenera al correr las pruebas; no hace falta commitear sus cambios.

## Dónde leer más
Toda la documentación está en `docs/`:
- `PROJECT_STATUS.md`: estado de la app, contenido cargado y cifras.
- `MATERIAL_DE_ESTUDIO.md`: el manual de estudio, su formato y los temas que las fuentes no cubren.
- `ARCHITECTURE.md` y `DECISIONS.md`: estructura del código y decisiones tomadas.
- `ROADMAP.md`: pendientes.
- `DESIGN_SYSTEM.md`, `REDISENO_INTEGRAL_UX_UI.md`, `AUDITORIA_RECURSOS_VISUALES.md`: diseño y revisión de figuras.
- `CONTENT_MAP.md`, `COVERAGE_MATRIX.md`, `ACADEMIC_VALIDATION.md`, `TEST_REPORT.md`: contenido y pruebas.
