// Recursos visuales: coherencia de los ciclos ramificados, del cladograma y de la trazabilidad de las figuras.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cycles } from '../src/subjects/botanica/cycles';
import { botanica } from '../src/subjects/botanica';
import { isBranched, placementIssues, placementOk, predecessors } from '../src/core/cycle-graph';
import { cladeStatus } from '../src/ui/visuals/Cladograma';

const byTitle = (s: string) => cycles.find((c) => c.title.includes(s))!;

describe('ciclos ramificados', () => {
  it('cada `from` apunta a una etapa existente del mismo ciclo', () => {
    for (const c of cycles)
      for (const st of c.stages)
        for (const f of st.from ?? []) expect(c.stages.some((s) => s.id === f), `${c.id}: ${st.id} ← ${f}`).toBe(true);
  });

  it('pino y angiosperma son ramificados; los ciclos lineales no', () => {
    expect(isBranched(byTitle('pino'))).toBe(true);
    expect(isBranched(byTitle('angiosperma'))).toBe(true);
    expect(isBranched(byTitle('Chlamydomonas'))).toBe(false);
  });

  it('el zigoto de las plantas con semilla deriva de las dos vías (micro y mega)', () => {
    for (const c of [byTitle('pino'), byTitle('angiosperma')]) {
      const z = c.stages.findIndex((s) => s.id === 'zigoto');
      const lanes = predecessors(c, z).map((k) => c.stages[k].lane);
      expect(lanes.sort(), c.id).toEqual(['mega', 'micro']);
    }
  });

  it('el orden de la fuente es válido y cualquier intercalado de vías también', () => {
    const c = byTitle('pino');
    const ids = c.stages.map((s) => s.id);
    const all = (order: number[]) => order.every((s) => placementOk(c, order, s));
    expect(all(ids.map((_, i) => i))).toBe(true);
    // Vía femenina primero y luego la masculina: también respeta qué etapa origina a cuál.
    const ix = (id: string) => ids.indexOf(id);
    const mega = c.stages.filter((s) => s.lane === 'mega').map((s) => ix(s.id));
    const micro = c.stages.filter((s) => s.lane === 'micro').map((s) => ix(s.id));
    const rest = ids.map((_, i) => i).filter((i) => i !== 0 && !mega.includes(i) && !micro.includes(i));
    expect(all([0, ...mega, ...micro, ...rest])).toBe(true);
  });

  it('un orden que invierte una relación se marca y la pista nombra la relación incumplida', () => {
    const c = byTitle('pino');
    const ids = c.stages.map((s) => s.id);
    const order = ids.map((_, i) => i);
    const z = ids.indexOf('zigoto');
    const sem = ids.indexOf('semilla');
    [order[z], order[sem]] = [order[sem], order[z]];
    expect(placementOk(c, order, sem)).toBe(false);
    expect(placementIssues(c, order, sem).after).toEqual([z]);
    expect(placementIssues(c, order, z).before).toEqual([sem]);
  });

  it('en ciclos lineales el criterio equivale a la secuencia', () => {
    const c = byTitle('Chlamydomonas');
    const order = c.stages.map((_, i) => i);
    expect(order.every((s) => placementOk(c, order, s))).toBe(true);
    [order[1], order[2]] = [order[2], order[1]];
    expect(placementOk(c, order, order[1])).toBe(false);
  });
});

describe('cladograma de angiospermas (Izco, Fig. 13-49)', () => {
  it('monofilia y parafilia de cada agrupación', () => {
    expect(cladeStatus('angio')).toBe('monofilético');
    expect(cladeStatus('mono')).toBe('monofilético');
    expect(cladeStatus('magno')).toBe('parafilético');
    expect(cladeStatus('dico')).toBe('parafilético');
  });
});

describe('figuras', () => {
  const src = ['figures.tsx', 'CycleDiagram.tsx', 'Cladograma.tsx'].map((f) => readFileSync(`src/ui/visuals/${f}`, 'utf8')).join('\n');

  it('no usan la notación «R!» (no aparece en las fuentes)', () => {
    expect(src.includes('R!')).toBe(false);
  });

  it('todas las figuras declaran simplificaciones y al menos una referencia', () => {
    for (const v of botanica.visuals ?? []) {
      expect(v.simplifications, v.id).toBeTruthy();
      expect(v.refs?.length ?? 0, v.id).toBeGreaterThan(0);
    }
  });

  it('los ciclos que omiten partes lo declaran', () => {
    for (const id of ['Chlamydomonas', 'Rhizopus', 'pino', 'angiosperma']) expect(byTitle(id).simplifications, id).toBeTruthy();
  });
});
