// Búsqueda global (texto completo, no semántica).
import { describe, expect, it } from 'vitest';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { buildIndex, search, snippet } from '../src/search';

const reg = new Registry(botanica);
const idx = buildIndex(reg);

describe('búsqueda', () => {
  it('indexa conceptos, términos, preguntas, visuales y ciclos', () => {
    const kinds = new Set([...idx.docs.values()].map((d) => d.kind));
    for (const k of ['concepto', 'termino', 'pregunta', 'visual', 'ciclo']) expect(kinds).toContain(k);
  });
  it('es insensible a tildes y mayúsculas', () => {
    const a = search(idx, 'esporofito').map((h) => h.id);
    const b = search(idx, 'ESPORÓFITO').map((h) => h.id);
    expect(a.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
  });
  it('tolera erratas menores y prefijos', () => {
    expect(search(idx, 'gimnosperma').length).toBeGreaterThan(0);
    expect(search(idx, 'gimnospremas').length).toBeGreaterThan(0);
    expect(search(idx, 'basidio').length).toBeGreaterThan(0);
  });
  it('el título pesa más: «liquen» devuelve primero un concepto o término sobre líquenes', () => {
    const [top] = search(idx, 'liquen');
    expect(top.title.toLowerCase()).toMatch(/l[ií]quen/);
  });
  it('filtra por tipo y no devuelve nada con consultas vacías', () => {
    expect(search(idx, 'meiosis', ['termino']).every((h) => h.kind === 'termino')).toBe(true);
    expect(search(idx, ' ')).toEqual([]);
  });
  it('el fragmento rodea la coincidencia', () => {
    const t = 'a'.repeat(300) + ' la doble fecundación ocurre en angiospermas ' + 'b'.repeat(300);
    expect(snippet(t, 'fecundacion')).toContain('fecundación');
  });
});
