// Integridad del contenido académico: ids únicos, referencias cruzadas válidas, respuestas bien formadas
// y citas dentro del rango de páginas de cada PDF. Se ejecuta con `npm run validate:content`.
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { clozeParts } from '../src/engine/grading';
import { LAB_TITLES } from '../src/ui/labs/meta';
import type { Block, Ref } from '../src/core/types';

const reg = new Registry(botanica);
const figureSrc = readFileSync('src/ui/visuals/registry.tsx', 'utf8');
const figureIds = new Set([...figureSrc.matchAll(/'(v-[a-z0-9-]+)':/g)].map((m) => m[1]));
const cycleVisual = new Map([...figureSrc.matchAll(/'(v-[a-z0-9-]+)': '(anim-[a-z0-9-]+)'/g)].map((m) => [m[1], m[2]]));

const pageCount = new Map<string, number>();
if (existsSync('public/sources/index.json')) {
  const idx = JSON.parse(readFileSync('public/sources/index.json', 'utf8')) as { documents: { id: string; pages: number }[] };
  for (const d of idx.documents) pageCount.set(d.id, d.pages);
}

function allRefs(): { where: string; ref: Ref }[] {
  const out: { where: string; ref: Ref }[] = [];
  const blocks = (where: string, bs: (Block | undefined)[]) => bs.forEach((b) => b?.refs?.forEach((ref) => out.push({ where, ref })));
  for (const c of reg.concepts)
    blocks(c.id, [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.analogy, c.applications, c.misconceptions]);
  for (const q of reg.questions) q.refs.forEach((ref) => out.push({ where: q.id, ref }));
  for (const f of reg.cards) f.refs.forEach((ref) => out.push({ where: f.id, ref }));
  for (const g of reg.glossary) g.refs.forEach((ref) => out.push({ where: g.id, ref }));
  for (const v of botanica.visuals) v.refs.forEach((ref) => out.push({ where: v.id, ref }));
  for (const c of botanica.cycles) c.refs.forEach((ref) => out.push({ where: c.id, ref }));
  for (const c of reg.contradictions) c.refs.forEach((ref) => out.push({ where: c.id, ref }));
  return out;
}

describe('ids', () => {
  it('son únicos dentro de cada colección', () => {
    const dup = (ids: string[]) => ids.filter((x, i) => ids.indexOf(x) !== i);
    expect(dup(reg.units.map((u) => u.id))).toEqual([]);
    expect(dup(reg.concepts.map((c) => c.id))).toEqual([]);
    expect(dup(reg.questions.map((q) => q.id))).toEqual([]);
    expect(dup(reg.cards.map((c) => c.id))).toEqual([]);
    expect(dup(reg.glossary.map((g) => g.id))).toEqual([]);
    expect(dup(botanica.visuals.map((v) => v.id))).toEqual([]);
    expect(dup(botanica.cycles.map((c) => c.id))).toEqual([]);
  });
  it('el contenido no está vacío', () => {
    expect(reg.units.length).toBe(7);
    for (const u of reg.units) {
      expect(reg.conceptsByUnit.get(u.id)!.length, u.id).toBeGreaterThan(0);
      expect(reg.questions.filter((q) => q.unit === u.id).length, u.id).toBeGreaterThan(0);
    }
  });
});

describe('referencias cruzadas', () => {
  it('prerrequisitos y relacionados apuntan a conceptos existentes, sin ciclos', () => {
    const bad: string[] = [];
    for (const c of reg.concepts) for (const id of [...(c.prereqs ?? []), ...(c.related ?? [])]) if (!reg.conceptById.has(id)) bad.push(`${c.id} → ${id}`);
    expect(bad).toEqual([]);
    const state = new Map<string, number>();
    const cyc: string[] = [];
    const visit = (id: string, path: string[]) => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) return void cyc.push([...path, id].join(' → '));
      state.set(id, 1);
      for (const p of reg.conceptById.get(id)?.prereqs ?? []) visit(p, [...path, id]);
      state.set(id, 2);
    };
    reg.concepts.forEach((c) => visit(c.id, []));
    expect(cyc).toEqual([]);
  });
  it('preguntas, tarjetas, visuales y ciclos citan conceptos y unidades existentes', () => {
    const bad: string[] = [];
    for (const q of reg.questions) {
      if (!reg.unitById.has(q.unit)) bad.push(`${q.id}: unidad ${q.unit}`);
      for (const c of q.concepts) if (!reg.conceptById.has(c)) bad.push(`${q.id}: concepto ${c}`);
      if (q.concepts.length === 0) bad.push(`${q.id}: sin conceptos`);
    }
    for (const f of reg.cards) if (!reg.conceptById.has(f.concept)) bad.push(`${f.id}: concepto ${f.concept}`);
    for (const v of botanica.visuals) for (const c of v.concepts) if (!reg.conceptById.has(c)) bad.push(`${v.id}: concepto ${c}`);
    for (const y of botanica.cycles) for (const c of y.concepts) if (!reg.conceptById.has(c)) bad.push(`${y.id}: concepto ${c}`);
    expect(bad).toEqual([]);
  });
  it('visuales, animaciones y laboratorios referidos existen y tienen implementación', () => {
    const bad: string[] = [];
    const visualOk = (id: string) => (reg.visualById.has(id) && figureIds.has(id)) || (cycleVisual.has(id) && reg.cycleById.has(cycleVisual.get(id)!));
    for (const c of reg.concepts) {
      for (const v of c.visuals ?? []) if (!visualOk(v)) bad.push(`${c.id}: visual ${v}`);
      for (const a of c.animations ?? []) if (!reg.cycleById.has(a)) bad.push(`${c.id}: animación ${a}`);
      for (const l of c.labs ?? []) if (!LAB_TITLES[l]) bad.push(`${c.id}: lab ${l}`);
    }
    for (const q of reg.questions) if (q.visual && !visualOk(q.visual)) bad.push(`${q.id}: visual ${q.visual}`);
    for (const f of reg.cards) if (f.visual && !visualOk(f.visual)) bad.push(`${f.id}: visual ${f.visual}`);
    for (const v of botanica.visuals) if (!figureIds.has(v.id)) bad.push(`${v.id}: sin figura`);
    expect(bad).toEqual([]);
  });
  it('los términos relacionados del glosario existen', () => {
    const bad = reg.glossary.flatMap((g) => (g.related ?? []).filter((r) => !reg.termById.has(r)).map((r) => `${g.id} → ${r}`));
    expect(bad).toEqual([]);
  });
});

describe('preguntas bien formadas', () => {
  it('las respuestas son válidas para cada tipo', () => {
    const bad: string[] = [];
    for (const q of reg.questions) {
      if (!q.reasoning?.trim()) bad.push(`${q.id}: sin razonamiento`);
      // Sin referencias solo si la pregunta se declara elaboración o información complementaria.
      if (q.refs.length === 0 && q.prov !== 'elaboracion' && q.prov !== 'complementaria') bad.push(`${q.id}: sin referencias`);
      switch (q.type) {
        case 'mcq':
        case 'case':
        case 'diagram':
        case 'error':
          if (q.options.length < 2 || q.answer < 0 || q.answer >= q.options.length) bad.push(`${q.id}: answer fuera de rango`);
          if (q.options.some((o) => !o.why?.trim())) bad.push(`${q.id}: opción sin explicación`);
          if (new Set(q.options.map((o) => o.text)).size !== q.options.length) bad.push(`${q.id}: opciones repetidas`);
          break;
        case 'multi':
          if (q.answers.length === 0 || q.answers.some((a) => a < 0 || a >= q.options.length) || new Set(q.answers).size !== q.answers.length) bad.push(`${q.id}: answers inválidas`);
          if (q.options.some((o) => !o.why?.trim())) bad.push(`${q.id}: opción sin explicación`);
          break;
        case 'tf':
          if (!q.justification?.trim()) bad.push(`${q.id}: sin justificación`);
          break;
        case 'cloze': {
          const { answers } = clozeParts(q);
          if (answers.length === 0 || answers.some((a) => a.length === 0 || a.some((x) => !x))) bad.push(`${q.id}: huecos inválidos`);
          break;
        }
        case 'match':
          if (q.pairs.length < 3) bad.push(`${q.id}: pocos pares`);
          if (new Set(q.pairs.map((p) => p[1])).size !== q.pairs.length) bad.push(`${q.id}: respuestas de pares repetidas`);
          break;
        case 'order':
          if (q.items.length < 3 || new Set(q.items).size !== q.items.length) bad.push(`${q.id}: ítems inválidos`);
          break;
        case 'open':
          if (!q.model?.trim() || q.rubric.length === 0) bad.push(`${q.id}: sin modelo o rúbrica`);
          break;
      }
      if (q.type === 'diagram' && !q.visual) bad.push(`${q.id}: diagrama sin visual`);
    }
    expect(bad).toEqual([]);
  });
  it('el banco cubre todos los tipos de pregunta', () => {
    const types = new Set(reg.questions.map((q) => q.type));
    for (const t of ['mcq', 'multi', 'tf', 'cloze', 'match', 'order', 'error', 'diagram', 'open', 'case']) expect(types, t).toContain(t);
  });
});

describe('trazabilidad', () => {
  it('cada referencia apunta a un documento conocido y a una página dentro del PDF', () => {
    const bad: string[] = [];
    const refs = allRefs();
    expect(refs.length).toBeGreaterThan(100);
    for (const { where, ref } of refs) {
      if (!reg.sourceById.has(ref.doc)) {
        bad.push(`${where}: documento ${ref.doc}`);
        continue;
      }
      if (!Number.isInteger(ref.page) || ref.page < 1) bad.push(`${where}: página ${ref.page}`);
      if (ref.to !== undefined && ref.to < ref.page) bad.push(`${where}: rango invertido ${ref.page}–${ref.to}`);
      const max = pageCount.get(ref.doc);
      if (max !== undefined && (ref.page > max || (ref.to ?? 0) > max)) bad.push(`${where}: ${ref.doc} p. ${ref.page}${ref.to ? '–' + ref.to : ''} > ${max}`);
    }
    expect(bad).toEqual([]);
  });
  it('los bloques «fuente» llevan al menos una referencia', () => {
    const bad: string[] = [];
    for (const c of reg.concepts)
      for (const b of [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.analogy, c.applications, c.misconceptions])
        if (b && b.prov === 'fuente' && !(b.refs?.length)) bad.push(c.id);
    expect(bad).toEqual([]);
  });
  it('los conceptos fundamentales tienen preguntas y tarjetas', () => {
    const bad = reg.concepts.filter((c) => c.importance === 'fundamental' && (!(reg.questionsByConcept.get(c.id)?.length) || !(reg.cardsByConcept.get(c.id)?.length))).map((c) => c.id);
    expect(bad).toEqual([]);
  });
  it('los ciclos tienen una meiosis (dos en plantas heterospóricas) y ploidía coherente', () => {
    const bad: string[] = [];
    for (const y of botanica.cycles) {
      const mei = y.stages.filter((s) => s.event === 'meiosis').length;
      // Heterosporia: la meiosis ocurre por separado en micro- y megasporangios.
      const hetero = /pino|angiosperma/.test(y.id);
      if (mei !== (hetero ? 2 : 1)) bad.push(`${y.id}: ${mei} meiosis`);
      // Después de una meiosis la ploidía es n; después de una fecundación o cariogamia es 2n (o 3n en el endosperma).
      y.stages.forEach((s) => {
        if (s.event === 'meiosis' && s.ploidy !== 'n') bad.push(`${y.id}/${s.id}: tras meiosis no es n`);
        if ((s.event === 'fecundacion' || s.event === 'cariogamia') && s.ploidy === 'n') bad.push(`${y.id}/${s.id}: tras ${s.event} sigue n`);
      });
    }
    expect(bad).toEqual([]);
  });
});
