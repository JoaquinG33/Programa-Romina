# Auditoría y perfeccionamiento de los recursos visuales

Fecha: 2026-12-09. Alcance: todas las figuras, tablas, ilustraciones, diagramas y animaciones de ciclos de vida de la suite de Botánica.

## 1. Método

- **Contraste con la fuente.** Cada recurso se comparó con las páginas citadas de los PDF del material, viendo la página renderizada (con figuras) y no solo el texto extraído. Las páginas se rasterizaron localmente con `mupdf`, solo como herramienta de trabajo; no se agregó ninguna dependencia a la app.
- **Puntaje.** Se puntuaron 8 dimensiones de 1 a 5: precisión académica (P), completitud (C), claridad (Cl), valor pedagógico (V), calidad visual (Q), interactividad (I), coherencia (Co) y trazabilidad (T). La tabla del §3 muestra el promedio de cada recurso antes y después, y las dimensiones que cambiaron.
- **Prioridad.** Primero se corrigieron los errores científicos, después la legibilidad y por último la estética. Cuando el color científico (ploidía) y el tema verde de la interfaz chocaban, se priorizó el color científico.
- **Procedencia.** Se mantuvo la clasificación `fuente` / `elaboracion` / `complementaria` / `verificar`. No se inventaron referencias: cada `refs` nueva apunta a una página que se abrió y se leyó.

## 2. Inventario

| | Inicial | Final |
|---|---|---|
| Figuras y tablas (`visuals.ts`) | 19 | 21 (+ `v-gimno-angio`, + `v-cladograma-angiospermas`) |
| Ciclos animados (`cycles.ts`) | 11 | 11 (pino y angiosperma rehechos como ciclos ramificados) |
| Figuras con nota de simplificación | 0 | 21 de 21 |
| Ciclos con nota de simplificación | 0 | 5 (Chlamydomonas, Rhizopus, ascomiceto, pino, angiosperma) |

Ningún recurso se eliminó ni se fusionó. La comparación gimnospermas/angiospermas reúne en una sola tabla datos antes dispersos entre las unidades D2 y E.

## 3. Puntajes antes y después

Promedio de las 8 dimensiones. La última columna justifica los cambios.

| Recurso | Antes | Después | Qué cambió |
|---|---|---|---|
| Tabla de filos de algas | 3,6 | 4,4 | P 3→5: a Chlorophyta se le atribuían carotenoides que Nabors no indica, y los rasgos de Phaeophyta se citan ahora textualmente |
| Endosimbiosis | 2,9 | 4,4 | P 2→5: antes todo cloroplasto secundario tenía 4 membranas. Ahora distingue 3 membranas (euglenoides, mayoría de dinoflagelados, «RE del cloroplasto») de 4 con las dos hipótesis de Nabors, más una leyenda del origen de cada membrana y las glaucofitas según Izco |
| Organización del talo | 2,8 | 4,3 | P 2→4: se quitó una flecha de «progresión» que sugería una secuencia evolutiva; se usan 8 ejemplos de Izco y una nota aclaratoria. C 3→5 |
| Tipos de ciclos | 3,3 | 4,4 | Co 2→5: la notación «R!» no aparece en las fuentes y pasó a ser «meiosis + rombo» con leyenda. Se nombran los ciclos trigenéticos y Prasiola. Se corrigieron rótulos cortados o encimados |
| Zonación litoral | 2,9 | 4,4 | P/C 3→5: niveles PMV/NMP/NMB/BMV, eulitoral superior/medio/inferior, especies de Izco Fig. 10-64 y nota sobre el Mediterráneo. Se corrigieron rótulos encimados |
| Líquenes | 3,0 | 4,4 | C 2→5: se agregó el corte estratificado según Raven Fig. 13-23 (corteza, capa algal, médula ≈ 2/3, corteza inferior, ricinas) con la advertencia de que no todos los líquenes lo tienen. Se corrigieron textos cortados |
| Hifas | 3,6 | 4,3 | Septo con poro central, leyenda de núcleos y nota sobre el micelio |
| Grupos de hongos | 4,0 | 4,3 | T: nota de simplificación (rango según Nabors y según Izco) |
| Plasmogamia / dicariosis / cariogamia | 3,4 | 4,3 | «R!» eliminado, «tipos de unión» y rótulos sin solaparse |
| Basidiocarpo (seta) | 2,9 | 4,5 | P 2→5: la seta estaba en color 2n aunque es n + n, y el basidio en 2n aunque porta esporas. Ahora tiene escamas y un recuadro con el desarrollo del basidio (n + n → 2n → 4 n → basidiósporas) |
| Dominancia de generaciones | 3,9 | 4,1 | Referencias corregidas y nota de que las barras son cualitativas |
| Musgo | 3,6 | 4,1 | T 2→5: citaba Andreaea (Izco p. 11), que no es un musgo típico; ahora cita Nabors p. 15 e Izco p. 3 |
| Micrófilo / megáfilo | 4,0 | 4,1 | Nota de simplificación; contenido verificado sin cambios |
| Homosporia / heterosporia | 3,1 | 4,3 | P 2→4: «homosporia ⇒ gametofito bisexual» era una generalización excesiva («generalmente»). Ahora muestra la endosporia de Selaginella e Isoetes, los helechos acuáticos y textos sin desbordar |
| Óvulo | 3,0 | 4,4 | P 3→5: gimnospermas tienen 1 tegumento y angiospermas 1 o 2; se agregó la correspondencia óvulo → semilla con ploidías. T: la figura citada no correspondía; ahora cita Nabors Fig. 22.5 |
| Partes de la flor | 3,3 | 3,9 | Co: los pétalos estaban en color 3n (ploidía) y ahora usan colores estructurales, no de ploidía. Falta el cotejo con Raven Fig. 18-41 (§8) |
| Posición del ovario | 2,6 | 4,3 | P 2→4: el ovario aparecía flotando y faltaban los estambres. Ahora el ovario se apoya en el receptáculo, el perianto y los estambres se insertan donde corresponde y hay ejemplos de Raven |
| Placentación | 3,8 | 4,0 | Nota de simplificación; verificada sin cambios |
| Doble fecundación | 3,3 | 4,4 | P: las antípodas estaban en color 3n; todos los núcleos del saco ahora son n. Se agregó «≈ 2/3 de las especies» y que el tubo descarga en una sinérgida |
| **Nuevo:** Gimnospermas frente a angiospermas | — | 4,5 | Tabla de 9 filas con páginas impresas de Nabors (525, 530–532, 548–549) y las excepciones Welwitschia, Gnetum y Ephedra |
| **Nuevo:** Cladograma de angiospermas | — | 4,4 | Interactivo, según Izco Fig. 13-49. Al elegir un grupo marca su antepasado común y los descendientes excluidos, y concluye si es monofilético o parafilético |
| Ciclos lineales (9) | 3,6 | 4,2 | Barra de etapas navegable, etapas que se pueden pulsar, enlace a práctica y notas de simplificación. Chlamydomonas: cada célula produce gametos de un solo tipo de apareamiento. Rhizopus: el micelio no es un «gametofito» |
| Ciclo del pino | 2,6 | 4,4 | P 2→5: el ciclo lineal unía «Polinización → Megáspora» con una flecha que no representa ninguna relación real. Ahora hay dos vías (micro y mega) que convergen en la fecundación; la megáspora funcional es la más alejada del micrópilo |
| Ciclo de la angiosperma | 2,6 | 4,4 | P 2→5: el error anterior se repetía y además había una flecha «Zigoto → Endosperma». Ahora el zigoto y el endosperma salen ambos de la doble fecundación, y la semilla de los dos |

## 4. Errores científicos corregidos

1. Ciclos de pino y angiosperma con flechas entre etapas sin relación causal: «Polinización → Megáspora» y «Zigoto → Endosperma».
2. Color de ploidía usado en estructuras que no son de ploidía. Los pétalos estaban en 3n, la seta en 2n (es n + n), las antípodas en 3n y el basidio con esporas en 2n.
3. Chlorophyta con carotenoides en la tabla de filos, sin respaldo en Nabors.
4. Todos los plastidios secundarios dibujados con 4 membranas.
5. Homosporia presentada como sinónimo de gametofito bisexual.
6. Ovario «flotante» y flor sin estambres en la posición del ovario.
7. Chlamydomonas: se decía que una célula forma gametos de ambos tipos de apareamiento.
8. Rhizopus: el micelio estaba rotulado como `gametofito`.
9. Notación «R!» ausente en las fuentes, reemplazada por «meiosis».
10. Referencias que no correspondían. El musgo citaba Andreaea; el óvulo citaba una figura equivocada; faltaban citas de Izco p. 11 (endosimbiosis) y de Raven Fig. 13-23 (líquenes).
11. Organización del talo con una flecha que sugería una secuencia evolutiva inexistente.

## 5. Mejoras transversales

- **Ciclos ramificados.**
  - El modelo ganó `from` (etapas de origen) y `lane` (vía micro o mega); la lógica vive en `src/core/cycle-graph.ts`.
  - El diagrama dibuja las dos vías y su convergencia. Las píldoras de procesos que cambian la ploidía llevan borde oscuro, y la de la angiosperma se rotula «doble fecundación».
  - La transcripción y los subtítulos dicen «A partir de: X + Y».
- **Reproductor.**
  - Barra de etapas con botones (`aria-current`) y nodos que se pueden pulsar.
  - Indicador «n/total», notas de simplificación y el aviso «Esquema propio, no a escala».
  - Enlace «Comprobá lo que entendiste» a la práctica de los conceptos del ciclo.
- **Laboratorio de ciclos.**
  - En ciclos ramificados acepta cualquier intercalado válido de las vías.
  - La pista indica exactamente qué relación falla, con «va después de…» o «va antes de…».
- **Figuras.**
  - Casilla «Ocultar rótulos para repasar», que convierte la figura en autoevaluación.
  - Nota de simplificación visible en cada figura.
  - Colores estructurales nuevos (`--s-petal`, `--s-vasc`, `--s-substrate`, `--s-carpel`) en ambos temas, separados de los de ploidía.
- **Accesibilidad.**
  - Cada SVG tiene título y descripción larga.
  - El color nunca es la única señal: hay rombos de meiosis, bordes oscuros y rótulos «n», «2n», «n + n».
  - En el cladograma, los grupos son botones `role=radio` y el veredicto se anuncia en una región `aria-live`.

## 6. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 82 de 82 pruebas en 9 archivos. 10 nuevas en `tests/visuals.test.ts`: `from` válidos; dos vías que convergen en el zigoto; intercalados válidos; pista de relación incumplida; equivalencia en ciclos lineales; monofilia y parafilia del cladograma; ausencia de «R!»; simplificaciones y referencias en todas las figuras |
| `npm run build` | Correcto. El cladograma va en el chunk `registry`, que figura en `precache.json` (disponible sin conexión) |
| `npm run docs` | Correcto; matrices regeneradas |
| Script en el navegador: texto fuera del viewBox o encimado | Ejecutado sobre las 18 figuras SVG y los 4 grupos del cladograma. Encontró 9 defectos, todos corregidos (zonación, líquenes, tipos de ciclos, óvulo, endosimbiosis, homo/heterosporia, dicariosis y cladograma). En la pasada final, todas las figuras quedan sin defectos |
| Inspección visual en el navegador (capturas) | Tema oscuro: endosimbiosis, posición del ovario, seta, zonación, líquenes, dicariosis, óvulo y tipos de ciclos. Tema claro: seta, cladograma (grupo «Magnólidas»), doble fecundación y homo/heterosporia. Ciclos de angiosperma y pino: modo construcción, navegación por etapas, reproducir y pausa. Laboratorio de ciclos con el pino. A 375 px, el ciclo de la angiosperma no desborda la página y el diagrama se desplaza dentro de su contenedor. Organización del talo, hifas, flor, placentación, musgo, micrófilo y dominancia solo se revisaron con el script. Las tablas (filos, hongos, gimno/angio) solo se comprobó que se renderizan |
| Consola del navegador | Sin errores |

## 7. Limitaciones

- **Movimiento reducido.** Lo cubre la regla global de `base.css` (`data-motion`). Se verificó leyendo el código, no con una prueba en el navegador en esta sesión.
- **Lector de pantalla.** No se probó con uno real; solo se revisaron los atributos ARIA.
- **Partes de la flor.** Se corrigieron los colores pero no se cotejó la disposición con Raven Fig. 18-41.
- **Cladograma.** Sigue la figura de Izco, que es anterior a las clasificaciones APG recientes. Se rotula como elaboración propia y los grupos «Magnólidas» y «Dicotiledóneas» van entre comillas, como en Izco.
- **Ciclos.** Siguen omitiendo la reproducción asexual (conidios, esporangios de Rhizopus); queda declarado en sus notas.
- **Esquemas.** No están a escala, y así se declara en cada figura.

## 8. Pendientes

- Cotejar «Partes de la flor» con Raven Fig. 18-41.
- Probar con NVDA o VoiceOver el reproductor y el cladograma.
- Evaluar ilustraciones de la reproducción asexual de hongos (conidióforos, esporangióforos) si el programa las exige.
