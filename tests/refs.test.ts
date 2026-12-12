// Verificador automático de citas: ¿la página citada del PDF contiene términos del concepto, término o pregunta?
// Es un control aproximado (coincidencia de palabras, ±1 página por cortes de página y desfases), no una validación
// académica. Escribe el detalle en docs/ref-check.json para revisión humana. Se omite si no se extrajo el texto
// de las fuentes (`npm run extract`).
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { norm, plain } from '../src/core/text';
import type { Ref } from '../src/core/types';

const reg = new Registry(botanica);
const have = existsSync('public/sources/index.json');
const pages = new Map<string, Map<number, string>>();
const pageText = (doc: string, p: number) => {
  if (!pages.has(doc)) {
    const f = `public/sources/${doc}.json`;
    const m = new Map<number, string>();
    if (existsSync(f)) for (const x of JSON.parse(readFileSync(f, 'utf8')).pages) m.set(x.page, norm(x.text));
    pages.set(doc, m);
  }
  return pages.get(doc)!.get(p) ?? '';
};

const STOP = new Set(norm('para como entre sobre desde hasta donde cuando porque tambien tienen tiene cada otros otras estas estos esta este forma formas grupo grupos tipo tipos parte partes plantas planta celulas celula estructura generalmente mediante durante segun pueden puede ambos ambas mismo misma algunos algunas muchos muchas').split(' '));
const keywords = (s: string) => Array.from(new Set(norm(plain(s)).split(' ').filter((w) => w.length >= 6 && !STOP.has(w)))).map((w) => w.slice(0, Math.max(5, w.length - 2)));

function check(ref: Ref, text: string): { hits: number; of: number } {
  const kws = keywords(text);
  const scanned = reg.sourceById.get(ref.doc)?.scanned || reg.sourceById.get(ref.doc)?.ocr;
  let body = '';
  for (let p = ref.page - 1; p <= (ref.to ?? ref.page) + 1; p++) body += ' ' + pageText(ref.doc, p);
  if (!body.trim()) return { hits: -1, of: kws.length };
  return { hits: kws.filter((k) => body.includes(k)).length, of: kws.length, ...(scanned ? { ocr: true } : {}) };
}

describe.skipIf(!have)('verificación de citas contra el texto de los PDF', () => {
  it('la mayoría de las citas apuntan a páginas que mencionan el tema', () => {
    const rows: { item: string; ref: string; hits: number; of: number }[] = [];
    const add = (item: string, refs: Ref[] | undefined, text: string) => refs?.forEach((r) => rows.push({ item, ref: `${r.doc} p.${r.page}${r.to ? '–' + r.to : ''}`, ...check(r, text) }));
    for (const c of reg.concepts) {
      const head = c.title + ' ' + (c.keyIdeas ?? []).join(' ');
      for (const b of [c.quick, c.definition, ...c.general, ...(c.deep ?? []), c.examples]) if (b?.prov === 'fuente') add(c.id, b.refs, head + ' ' + b.text);
    }
    for (const g of reg.glossary) add(g.id, g.refs, g.term + ' ' + g.def);
    for (const q of reg.questions) add(q.id, q.refs, q.prompt + ' ' + q.reasoning);
    const measurable = rows.filter((r) => r.hits >= 0 && r.of >= 2);
    const weak = measurable.filter((r) => r.hits === 0);
    const summary = { generated: new Date().toISOString(), total: rows.length, sinTexto: rows.filter((r) => r.hits < 0).length, medibles: measurable.length, sinCoincidencias: weak.length, tasa: +(1 - weak.length / measurable.length).toFixed(3), revisar: weak };
    writeFileSync('docs/ref-check.json', JSON.stringify(summary, null, 1));
    console.log(`citas: ${rows.length} · medibles ${measurable.length} · sin coincidencias ${weak.length} (${(100 * weak.length / measurable.length).toFixed(1)} %)`);
    expect(measurable.length).toBeGreaterThan(100);
    // Umbral: ≥ 90 % de las citas medibles comparten vocabulario con la página citada (±1).
    expect(summary.tasa).toBeGreaterThanOrEqual(0.9);
  });
});
