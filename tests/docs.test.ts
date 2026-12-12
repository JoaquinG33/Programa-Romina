// Genera docs/COVERAGE_MATRIX.md y docs/CONTENT_MAP.md a partir del contenido real, para que no se desactualicen.
// Se ejecuta con `npm test` (o `npm run docs`). Las cifras de esos documentos salen de acá, no se escriben a mano.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { LAB_TITLES } from '../src/ui/labs/meta';
import type { Block, Provenance, QuestionType, Bloom } from '../src/core/types';

const reg = new Registry(botanica);
const TYPES: QuestionType[] = ['mcq', 'multi', 'tf', 'cloze', 'match', 'order', 'error', 'diagram', 'open', 'case'];
const BLOOMS: Bloom[] = ['recordar', 'comprender', 'aplicar', 'analizar', 'evaluar', 'crear'];
const PROVS: Provenance[] = ['fuente', 'elaboracion', 'complementaria', 'verificar'];
const blocksOf = (c: (typeof reg.concepts)[number]) =>
  [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.analogy, c.applications, c.misconceptions].filter((b): b is Block => !!b);
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : '—');
const labsOf = (unit: string) => Object.keys(LAB_TITLES).filter((l) => reg.concepts.some((c) => c.unit === unit && c.labs?.includes(l)));

describe('documentación generada', () => {
  it('escribe la matriz de cobertura', () => {
    const L: string[] = [];
    L.push('# Matriz de cobertura', '');
    L.push('> Generado automáticamente por `tests/docs.test.ts` a partir del contenido cargado. No editar a mano.', '');
    L.push('## Totales', '');
    const blocks = reg.concepts.flatMap(blocksOf);
    L.push(`| Recurso | Cantidad |`, `|---|---|`);
    L.push(`| Unidades | ${reg.units.length} |`, `| Conceptos | ${reg.concepts.length} |`, `| Bloques de explicación | ${blocks.length} |`, `| Preguntas | ${reg.questions.length} |`, `| Tarjetas | ${reg.cards.length} |`, `| Términos de glosario | ${reg.glossary.length} |`, `| Visuales (figuras) | ${botanica.visuals.length} |`, `| Ciclos de vida animados | ${botanica.cycles.length} |`, `| Laboratorios | ${Object.keys(LAB_TITLES).length} |`, `| Contradicciones documentadas | ${reg.contradictions.length} |`, `| Documentos fuente | ${botanica.sources.length} |`, '');

    L.push('## Por unidad', '');
    L.push('| Unidad | Conceptos (fund.) | Preguntas | Tarjetas | Glosario | Visuales | Ciclos | Labs | % bloques «fuente» | Brechas declaradas |', '|---|---|---|---|---|---|---|---|---|---|');
    for (const u of reg.units) {
      const cs = reg.conceptsByUnit.get(u.id)!;
      const bs = cs.flatMap(blocksOf);
      L.push(`| ${u.code} · ${u.short} | ${cs.length} (${cs.filter((c) => c.importance === 'fundamental').length}) | ${reg.questions.filter((q) => q.unit === u.id).length} | ${reg.cards.filter((c) => c.unit === u.id).length} | ${reg.glossary.filter((g) => g.unit === u.id).length} | ${botanica.visuals.filter((v) => v.unit === u.id).length} | ${botanica.cycles.filter((c) => c.unit === u.id).length} | ${labsOf(u.id).length} | ${pct(bs.filter((b) => b.prov === 'fuente').length, bs.length)} | ${u.gaps?.length ?? 0} |`);
    }
    L.push('');

    L.push('## Procedencia de los bloques de explicación', '');
    L.push('| Unidad | ' + PROVS.join(' | ') + ' |', '|---|' + PROVS.map(() => '---').join('|') + '|');
    for (const u of reg.units) {
      const bs = reg.conceptsByUnit.get(u.id)!.flatMap(blocksOf);
      L.push(`| ${u.short} | ` + PROVS.map((p) => `${bs.filter((b) => b.prov === p).length}`).join(' | ') + ' |');
    }
    L.push('');

    L.push('## Preguntas por tipo', '');
    L.push('| Unidad | ' + TYPES.join(' | ') + ' |', '|---|' + TYPES.map(() => '---').join('|') + '|');
    for (const u of reg.units) L.push(`| ${u.short} | ` + TYPES.map((t) => reg.questions.filter((q) => q.unit === u.id && q.type === t).length).join(' | ') + ' |');
    L.push('');
    L.push('## Preguntas por nivel de Bloom y dificultad', '');
    L.push('| Unidad | ' + BLOOMS.join(' | ') + ' | dif. 1 | dif. 2 | dif. 3 |', '|---|' + [...BLOOMS, 1, 2, 3].map(() => '---').join('|') + '|');
    for (const u of reg.units) {
      const qs = reg.questions.filter((q) => q.unit === u.id);
      L.push(`| ${u.short} | ` + BLOOMS.map((b) => qs.filter((q) => q.bloom === b).length).join(' | ') + ' | ' + [1, 2, 3].map((d) => qs.filter((q) => q.difficulty === d).length).join(' | ') + ' |');
    }
    L.push('');

    L.push('## Programa (Contenido.pdf) → conceptos', '');
    L.push('Cada ítem literal del programa y los conceptos de la unidad que lo trabajan. Las brechas declaradas indican temas del programa con poco o ningún respaldo en el material.', '');
    for (const u of reg.units) {
      L.push(`### ${u.code} · ${u.title}`, '');
      for (const it of u.programItems) L.push(`- ${it}`);
      L.push('', `Conceptos: ${reg.conceptsByUnit.get(u.id)!.map((c) => c.title).join(' · ')}`, '');
      if (u.gaps?.length) {
        L.push('**Brechas:**', '');
        for (const g of u.gaps) L.push(`- ${g}`);
        L.push('');
      }
    }

    L.push('## Conceptos con menos práctica disponible', '');
    L.push('Conceptos con menos de 3 preguntas o sin tarjetas (candidatos a ampliar).', '');
    const thin = reg.concepts.filter((c) => (reg.questionsByConcept.get(c.id)?.length ?? 0) < 3 || !(reg.cardsByConcept.get(c.id)?.length));
    L.push('| Concepto | Unidad | Importancia | Preguntas | Tarjetas |', '|---|---|---|---|---|');
    for (const c of thin) L.push(`| ${c.title} | ${reg.unitById.get(c.unit)!.short} | ${c.importance} | ${reg.questionsByConcept.get(c.id)?.length ?? 0} | ${reg.cardsByConcept.get(c.id)?.length ?? 0} |`);
    L.push('');

    L.push('## Uso de cada documento fuente', '');
    const uses = new Map<string, number>();
    const count = (refs?: { doc: string }[]) => refs?.forEach((r) => uses.set(r.doc, (uses.get(r.doc) ?? 0) + 1));
    reg.concepts.flatMap(blocksOf).forEach((b) => count(b.refs));
    reg.questions.forEach((q) => count(q.refs));
    reg.cards.forEach((c) => count(c.refs));
    reg.glossary.forEach((g) => count(g.refs));
    L.push('| Documento | Archivo | Citas |', '|---|---|---|');
    for (const s of botanica.sources) L.push(`| ${s.short}${s.ocr ? ' (OCR)' : ''} | ${s.file} | ${uses.get(s.id) ?? 0} |`);
    L.push('');
    writeFileSync('docs/COVERAGE_MATRIX.md', L.join('\n'));
    expect(L.length).toBeGreaterThan(50);
  });

  it('escribe el mapa de contenido', () => {
    const L: string[] = ['# Mapa de contenido', '', '> Generado automáticamente por `tests/docs.test.ts`. Orden: el del programa; ← indica prerrequisitos.', ''];
    for (const u of reg.units) {
      L.push(`## ${u.code} · ${u.title}`, '', u.summary, '');
      for (const c of reg.conceptsByUnit.get(u.id)!) {
        const pre = (c.prereqs ?? []).map((p) => reg.conceptById.get(p)!.title);
        const extras = [c.visuals?.length ? `visuales: ${c.visuals.length}` : '', c.animations?.length ? `animaciones: ${c.animations.join(', ')}` : '', c.labs?.length ? `labs: ${c.labs.map((l) => LAB_TITLES[l]).join(', ')}` : ''].filter(Boolean).join(' · ');
        L.push(`- **${c.title}** (\`${c.id}\`, ${c.importance}, dif. ${c.difficulty})${pre.length ? ` ← ${pre.join(', ')}` : ''}${extras ? ` — ${extras}` : ''}`);
      }
      const cy = botanica.cycles.filter((y) => y.unit === u.id);
      if (cy.length) L.push('', `Ciclos de vida: ${cy.map((y) => `${y.organism} (${y.kind})`).join(' · ')}`);
      const ct = reg.contradictions.filter((x) => x.unit === u.id);
      if (ct.length) {
        L.push('', '**Contradicciones entre fuentes:**', '');
        for (const x of ct) L.push(`- *${x.topic}*: ${x.detail} — ${x.resolution} (${x.refs.map((r) => reg.refLabel(r)).join('; ')})`);
      }
      L.push('');
    }
    writeFileSync('docs/CONTENT_MAP.md', L.join('\n'));
    expect(L.length).toBeGreaterThan(30);
  });
});
