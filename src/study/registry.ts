import { botanica } from '../subjects/botanica';
import { allNodes, nodeText, parseChapter, type StudyChapter } from './parse';

// Índice del material de estudio. Los capítulos viven en content/<unidad>/<NN>-<nombre>.md y se incluyen
// en el build (y por lo tanto en la precarga sin conexión). El orden de las unidades es el del programa.

const files = import.meta.glob('./content/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const chapters: StudyChapter[] = Object.entries(files)
  .map(([path, src]) => parseChapter(path, src))
  .sort((a, b) => unitRank(a.unit) - unitRank(b.unit) || a.order - b.order);

function unitRank(u: string) {
  const i = botanica.units.findIndex((x) => x.unit.id === u);
  return i < 0 ? 99 : i;
}

export interface StudyUnit {
  unit: string;
  code: string;
  title: string;
  short: string;
  chapters: StudyChapter[];
}

/** Unidades del programa con sus capítulos (también las que todavía no tienen ninguno). */
export const studyUnits: StudyUnit[] = botanica.units.map((p) => ({
  unit: p.unit.id,
  code: p.unit.code,
  title: p.unit.title,
  short: p.unit.short,
  chapters: chapters.filter((c) => c.unit === p.unit.id),
}));

export const chapterById = new Map(chapters.map((c) => [c.id, c]));

const byConcept = new Map<string, StudyChapter>();
for (const c of chapters) for (const k of c.concepts) if (!byConcept.has(k)) byConcept.set(k, c);

/** Primer capítulo que desarrolla el concepto (lo usa «Aprender» del plan y la vista de concepto). */
export const chapterForConcept = (concept: string): StudyChapter | undefined => byConcept.get(concept);

/** Capítulo anterior y siguiente en el orden global (cruza unidades). */
export function neighbors(ch: StudyChapter): { prev?: StudyChapter; next?: StudyChapter } {
  const i = chapters.indexOf(ch);
  return { prev: i > 0 ? chapters[i - 1] : undefined, next: i >= 0 && i < chapters.length - 1 ? chapters[i + 1] : undefined };
}

/** Número de capítulo dentro de su unidad (1, 2, …). */
export const chapterNumber = (ch: StudyChapter) => studyUnits.find((u) => u.unit === ch.unit)!.chapters.indexOf(ch) + 1;

/** Palabras del capítulo (para estadísticas de la documentación y las pruebas). */
export const chapterWords = (ch: StudyChapter) =>
  allNodes(ch)
    .map(nodeText)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
