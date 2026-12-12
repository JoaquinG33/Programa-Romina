// Datos de los laboratorios: la clave dicotómica lleva cada ejemplar a su grupo y cita conceptos existentes.
import { describe, expect, it } from 'vitest';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { KEY, GROUPS, SPECIMENS, pathTo } from '../src/ui/labs/clave-data';

const reg = new Registry(botanica);

describe('clave dicotómica', () => {
  it('cada grupo es alcanzable por exactamente un camino y cada dilema se usa', () => {
    for (const g of Object.keys(GROUPS)) expect(pathTo(g), g).not.toBeNull();
    const used = new Set(Object.keys(GROUPS).flatMap((g) => pathTo(g)!.map((p) => p.couplet)));
    expect([...used].sort()).toEqual(KEY.map((c) => c.id).sort());
  });
  it('los ejemplares y grupos refieren a conceptos existentes', () => {
    for (const s of SPECIMENS) {
      expect(GROUPS[s.group], s.name).toBeDefined();
      expect(reg.conceptById.has(s.concept), s.concept).toBe(true);
    }
    for (const g of Object.values(GROUPS)) expect(reg.conceptById.has(g.concept), g.concept).toBe(true);
  });
  it('hay ejemplares de todos los grupos', () => {
    expect(new Set(SPECIMENS.map((s) => s.group)).size).toBe(Object.keys(GROUPS).length);
  });
});
