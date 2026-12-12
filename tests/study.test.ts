// Material de estudio: formato de los capítulos, integridad de sus enlaces (conceptos, figuras, ciclos,
// documentos y páginas citadas) y una verificación aproximada de que cada cita apunta a una página que trata el tema.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { norm } from '../src/core/text';
import { allNodes, chapterRefs, nodeText, parseBody, parseChapter, parseRefs, splitRefs } from '../src/study/parse';
import { chapterById, chapterForConcept, chapters, neighbors, studyUnits } from '../src/study/registry';
import { FIGURES, CYCLE_VISUALS } from '../src/ui/visuals/registry';
import { learnHref } from '../src/ui/views/Planner';
import { fmtMinutes } from '../src/core/text';

const reg = new Registry(botanica);

describe('formato de los capítulos', () => {
  it('interpreta citas, rangos y localizadores', () => {
    expect(parseRefs('izco-hongos 43-44 Fig. 8-45; nabors-hongos 13')).toEqual([
      { doc: 'izco-hongos', page: 43, to: 44, loc: 'Fig. 8-45' },
      { doc: 'nabors-hongos', page: 13 },
    ]);
    expect(splitRefs('Texto con llaves {no es cita}.')).toEqual({ text: 'Texto con llaves {no es cita}.', refs: [] });
    expect(splitRefs('Un hecho. {izco-hongos 5}').text).toBe('Un hecho.');
  });

  it('reconoce secciones, definiciones, listas, tablas, figuras y notas', () => {
    const { intro, sections } = parseBody([
      'Intro. {izco-hongos 1}', '## Primera', '> **Hifa.** Filamento. {izco-hongos 2}',
      '- uno\n- dos', '1. paso\n2. paso', '| A | B |\n|---|---|\n| x | y |\nTabla: Título {izco-hongos 3}',
      '::figure v-hifas', '::vacio\nFalta la fuente.',
    ].join('\n\n'));
    expect(intro[0]).toMatchObject({ t: 'p', text: 'Intro.' });
    expect(sections).toHaveLength(1);
    expect(sections[0].nodes.map((n) => n.t)).toEqual(['def', 'ul', 'ol', 'table', 'figure', 'note']);
    const t = sections[0].nodes[3];
    expect(t.t === 'table' && t.caption).toBe('Título');
  });

  it('rechaza tablas con filas de distinto largo', () => {
    expect(() => parseBody('| A | B |\n|---|---|\n| x |')).toThrow();
  });

  it('exige un título y conceptos en el encabezado', () => {
    expect(() => parseChapter('./content/hongos/01-x.md', 'Sin encabezado')).toThrow();
  });
});

describe('capítulos publicados', () => {
  it('hay capítulos y todos tienen identificador único', () => {
    expect(chapters.length).toBeGreaterThan(0);
    expect(chapterById.size).toBe(chapters.length);
  });

  it('cada unidad del programa aparece en el índice, en orden', () => {
    expect(studyUnits.map((u) => u.unit)).toEqual(botanica.units.map((u) => u.unit.id));
  });

  for (const ch of chapters) {
    describe(ch.id, () => {
      it('enlaza conceptos existentes de su unidad', () => {
        expect(ch.concepts.length).toBeGreaterThan(0);
        for (const id of ch.concepts) {
          const c = reg.conceptById.get(id);
          expect(c, id).toBeDefined();
          expect(c!.unit, id).toBe(ch.unit);
        }
      });

      it('usa figuras y ciclos que existen', () => {
        for (const n of allNodes(ch)) {
          if (n.t === 'figure') expect(FIGURES[n.id] ?? CYCLE_VISUALS[n.id] ?? reg.cycleById.get(n.id), n.id).toBeDefined();
          if (n.t === 'cycle') expect(reg.cycleById.get(n.id), n.id).toBeDefined();
        }
      });

      it('cita solo documentos del catálogo', () => {
        const refs = chapterRefs(ch);
        expect(refs.length).toBeGreaterThan(0);
        for (const r of refs) {
          expect(reg.sourceById.get(r.doc), r.doc).toBeDefined();
          expect(r.page).toBeGreaterThan(0);
          if (r.to) expect(r.to).toBeGreaterThan(r.page);
        }
      });

      it('las secciones tienen anclas únicas y contenido', () => {
        const ids = ch.sections.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const s of ch.sections) expect(s.nodes.length, s.title).toBeGreaterThan(0);
      });

      it('todo párrafo explicativo tiene una cita en su bloque o en la sección', () => {
        for (const s of ch.sections) {
          const hasRefs = s.nodes.some((n) => 'refs' in n && n.refs.length > 0);
          const isReview = /repasar/i.test(s.title);
          expect(hasRefs || isReview, `${ch.id} § ${s.title}`).toBe(true);
        }
      });
    });
  }
});

const index = existsSync('public/sources/index.json') ? JSON.parse(readFileSync('public/sources/index.json', 'utf8')) : null;
describe.skipIf(!index)('citas del material contra el texto de los PDF', () => {
  const pageCount = new Map<string, number>((index?.documents ?? []).map((d: { id: string; pages: number }) => [d.id, d.pages]));
  const text = new Map<string, Map<number, string>>();
  const page = (doc: string, p: number) => {
    if (!text.has(doc)) {
      const m = new Map<number, string>();
      const f = `public/sources/${doc}.json`;
      if (existsSync(f)) for (const x of JSON.parse(readFileSync(f, 'utf8')).pages) m.set(x.page, norm(x.text));
      text.set(doc, m);
    }
    return text.get(doc)!.get(p) ?? '';
  };

  it('las páginas citadas existen en el PDF', () => {
    for (const ch of chapters) for (const r of chapterRefs(ch)) {
      const n = pageCount.get(r.doc);
      if (n) expect(r.to ?? r.page, `${ch.id}: ${r.doc} ${r.page}`).toBeLessThanOrEqual(n);
    }
  });

  it('casi todas las citas apuntan a páginas que comparten vocabulario con el bloque', () => {
    const rows: string[] = [];
    let measured = 0;
    for (const ch of chapters) for (const n of allNodes(ch)) {
      if (!('refs' in n) || !n.refs.length) continue;
      const kws = Array.from(new Set(norm(nodeText(n)).split(' ').filter((w) => w.length >= 7))).map((w) => w.slice(0, w.length - 2));
      if (kws.length < 3) continue;
      let body = '';
      for (const r of n.refs) for (let p = r.page - 1; p <= (r.to ?? r.page) + 1; p++) body += ' ' + page(r.doc, p);
      if (!body.trim()) continue;
      measured++;
      const hits = kws.filter((k) => body.includes(k)).length;
      if (hits / kws.length < 0.2) rows.push(`${ch.id}: ${hits}/${kws.length} «${nodeText(n).slice(0, 60)}»`);
    }
    if (rows.length) console.log('Citas para revisar:\n' + rows.join('\n'));
    expect(measured).toBeGreaterThan(20);
    expect(rows.length / measured).toBeLessThanOrEqual(0.05);
  });
});

describe('integración con el resto de la app', () => {
  it('cada capítulo enlaza a un vecino anterior o siguiente', () => {
    if (chapters.length < 2) return;
    for (const ch of chapters) {
      const { prev, next } = neighbors(ch);
      expect(prev ?? next).toBeDefined();
    }
  });

  it('cada concepto del programa tiene un capítulo que lo desarrolla', () => {
    const sinCapitulo = [...reg.conceptById.keys()].filter((id) => !chapterForConcept(id));
    expect(sinCapitulo).toEqual([]);
  });

  it('la acción Aprender del plan abre el capítulo del concepto', () => {
    const ch = chapters[0];
    expect(chapterForConcept(ch.concepts[0])).toBe(ch);
    expect(learnHref([ch.concepts[0]])).toBe(`#/estudio/${ch.unit}/${ch.id}`);
    expect(learnHref([])).toBe('#/estudio');
  });

  it('formatea duraciones en minutos', () => {
    expect(fmtMinutes(45)).toBe('45 min');
    expect(fmtMinutes(0.2)).toBe('1 min');
    expect(fmtMinutes(60)).toBe('1 h');
    expect(fmtMinutes(95)).toBe('1 h 35 min');
  });
});
