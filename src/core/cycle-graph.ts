import type { LifeCycle } from './types';

// Relaciones entre etapas de un ciclo de vida. Por defecto cada etapa deriva de la anterior y la primera
// de la última (ciclo cerrado). En plantas heterospóricas hay dos vías (micro y mega) que convergen en la
// fecundación: esas etapas declaran `from` y las flechas siguen esas relaciones reales, no el orden de lectura.

/** Índices de las etapas de las que deriva la etapa i. */
export function predecessors(c: LifeCycle, i: number): number[] {
  const st = c.stages[i];
  if (st.from?.length) return st.from.map((id) => c.stages.findIndex((s) => s.id === id)).filter((k) => k >= 0);
  if (i === 0) return [c.stages.length - 1];
  return [i - 1];
}

/** Índices de las etapas que derivan de la etapa i. */
export function successors(c: LifeCycle, i: number): number[] {
  return c.stages.map((_, k) => k).filter((k) => predecessors(c, k).includes(i));
}

/** Un ciclo es ramificado si alguna etapa pertenece a una vía micro o mega. */
export const isBranched = (c: LifeCycle) => c.stages.some((s) => s.lane);

/** Nombres de las etapas previas, para la transcripción («se forma a partir de…»). */
export function fromLabels(c: LifeCycle, i: number): string[] {
  return predecessors(c, i).map((k) => c.stages[k].label);
}

/**
 * Para el laboratorio: una etapa está bien ubicada si todas sus etapas previas (salvo el cierre del ciclo)
 * aparecen antes en el orden propuesto y todas sus sucesoras después. En ciclos lineales equivale a respetar
 * la secuencia; en ciclos ramificados acepta cualquier intercalado válido de las vías masculina y femenina.
 */
export function placementOk(c: LifeCycle, order: number[], stageIdx: number): boolean {
  const pos = new Map(order.map((s, p) => [s, p]));
  const me = pos.get(stageIdx)!;
  const preds = predecessors(c, stageIdx).filter((k) => !(stageIdx === 0 && k === c.stages.length - 1));
  const succs = successors(c, stageIdx).filter((k) => !(k === 0 && stageIdx === c.stages.length - 1));
  return preds.every((k) => pos.get(k)! < me) && succs.every((k) => pos.get(k)! > me);
}

/**
 * Qué relaciones incumple una etapa mal ubicada: las previas que quedaron después (`after`) y las sucesoras que
 * quedaron antes (`before`). Sirve para dar una pista precisa en lugar de repetir relaciones que ya se cumplen.
 */
export function placementIssues(c: LifeCycle, order: number[], stageIdx: number): { after: number[]; before: number[] } {
  const pos = new Map(order.map((s, p) => [s, p]));
  const me = pos.get(stageIdx)!;
  const preds = predecessors(c, stageIdx).filter((k) => !(stageIdx === 0 && k === c.stages.length - 1));
  const succs = successors(c, stageIdx).filter((k) => !(k === 0 && stageIdx === c.stages.length - 1));
  return { after: preds.filter((k) => pos.get(k)! > me), before: succs.filter((k) => pos.get(k)! < me) };
}
