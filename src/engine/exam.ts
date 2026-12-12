import type { Bloom, Question, QuestionType } from '../core/types';
import type { AnswerEvent, ExamConfig, ExamRecord } from '../core/progress';
import type { Registry } from '../core/registry';
import type { ConceptMastery } from './mastery';
import { IMPORTANCE_W } from './mastery';
import { DAY, shuffle } from '../core/text';

export const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: 'Opción múltiple',
  multi: 'Selección múltiple',
  tf: 'Verdadero / falso',
  cloze: 'Completar',
  match: 'Relacionar',
  order: 'Ordenar',
  error: 'Identificar el error',
  diagram: 'Interpretar diagrama',
  open: 'Desarrollo',
  case: 'Caso práctico',
};
export const BLOOM_ORDER: Bloom[] = ['recordar', 'comprender', 'aplicar', 'analizar', 'evaluar', 'crear'];

export function pool(reg: Registry, cfg: Pick<ExamConfig, 'units' | 'types' | 'difficulty' | 'concepts'>): Question[] {
  return reg.questions.filter(
    (q) =>
      (cfg.units.length === 0 || cfg.units.includes(q.unit)) &&
      (cfg.types.length === 0 || cfg.types.includes(q.type)) &&
      (cfg.difficulty === 'mixta' || q.difficulty === cfg.difficulty) &&
      (!cfg.concepts || cfg.concepts.length === 0 || q.concepts.some((c) => cfg.concepts!.includes(c))),
  );
}

/** Intercalado: evita dos preguntas seguidas del mismo concepto (y, si se puede, de la misma unidad). */
export function interleave(qs: Question[]): Question[] {
  const rest = qs.slice();
  const out: Question[] = [];
  while (rest.length) {
    const prev = out[out.length - 1];
    let idx = rest.findIndex((q) => !prev || (q.unit !== prev.unit && !q.concepts.some((c) => prev.concepts.includes(c))));
    if (idx < 0) idx = rest.findIndex((q) => !prev || !q.concepts.some((c) => prev.concepts.includes(c)));
    if (idx < 0) idx = 0;
    out.push(rest.splice(idx, 1)[0]);
  }
  return out;
}

/**
 * Arma una sesión según el modo:
 * - práctica: prioriza conceptos débiles y preguntas no vistas recientemente;
 * - examen: muestra estratificada por unidad, sin sesgo;
 * - diagnóstico: una pregunta por concepto (fundamentales primero), dificultad 1–2;
 * - adaptativo: se elige pregunta a pregunta con `nextAdaptive`.
 */
export function assemble(
  reg: Registry,
  cfg: ExamConfig,
  mastery: Map<string, ConceptMastery>,
  history: AnswerEvent[],
  rnd: () => number = Math.random,
  now = Date.now(),
): Question[] {
  let p = pool(reg, cfg);
  if (cfg.onlyErrors) {
    const wrong = new Set(history.filter((h) => !h.correct).flatMap((h) => h.concepts));
    p = p.filter((q) => q.concepts.some((c) => wrong.has(c)));
  }
  if (p.length === 0) return [];
  const count = Math.min(cfg.count, p.length);
  const lastSeen = new Map<string, number>();
  for (const h of history) lastSeen.set(h.question, Math.max(lastSeen.get(h.question) ?? 0, h.at));

  if (cfg.mode === 'diagnostico') {
    const byConcept = new Map<string, Question[]>();
    for (const q of p.filter((q) => q.difficulty <= 2 && q.type !== 'open')) {
      const c = q.concepts[0];
      byConcept.set(c, [...(byConcept.get(c) ?? []), q]);
    }
    const concepts = shuffle([...byConcept.keys()], rnd).sort(
      (a, b) => IMPORTANCE_W[reg.conceptById.get(b)?.importance ?? 'complementario'] - IMPORTANCE_W[reg.conceptById.get(a)?.importance ?? 'complementario'],
    );
    const picked = concepts.slice(0, count).map((c) => shuffle(byConcept.get(c)!, rnd)[0]);
    return interleave(shuffle(picked, rnd));
  }

  if (cfg.mode === 'examen') {
    const byUnit = new Map<string, Question[]>();
    for (const q of shuffle(p, rnd)) byUnit.set(q.unit, [...(byUnit.get(q.unit) ?? []), q]);
    const units = [...byUnit.keys()];
    const picked: Question[] = [];
    let i = 0;
    while (picked.length < count) {
      const list = byUnit.get(units[i % units.length])!;
      if (list.length) picked.push(list.shift()!);
      i++;
      if (units.every((u) => byUnit.get(u)!.length === 0)) break;
    }
    return interleave(shuffle(picked, rnd));
  }

  // práctica y repaso: pesos por debilidad del concepto y antigüedad de la última vez que se vio la pregunta
  const weighted = p.map((q) => {
    const m = Math.min(...q.concepts.map((c) => mastery.get(c)?.score ?? 0));
    const seen = lastSeen.get(q.id);
    const fresh = seen === undefined ? 1.3 : Math.min(1, (now - seen) / (3 * DAY)) + 0.05;
    const errs = Math.max(...q.concepts.map((c) => mastery.get(c)?.openErrors ?? 0));
    return { q, w: (1.2 - m) * fresh * (1 + 0.4 * errs) * (0.6 + rnd() * 0.8) };
  });
  weighted.sort((a, b) => b.w - a.w);
  return interleave(weighted.slice(0, count).map((x) => x.q));
}

/** Modo adaptativo: sube la dificultad tras aciertos y la baja tras errores; prioriza conceptos con menor dominio. */
export function nextAdaptive(
  reg: Registry,
  cfg: ExamConfig,
  answered: { q: Question; score: number }[],
  mastery: Map<string, ConceptMastery>,
  rnd: () => number = Math.random,
): Question | null {
  const used = new Set(answered.map((a) => a.q.id));
  const p = pool(reg, { ...cfg, difficulty: 'mixta' }).filter((q) => !used.has(q.id));
  if (!p.length) return null;
  let target = 2;
  const last = answered.slice(-2);
  if (answered.length) {
    const lastD = answered[answered.length - 1].q.difficulty;
    const avg = last.reduce((s, a) => s + a.score, 0) / last.length;
    target = avg >= 0.8 ? Math.min(3, lastD + 1) : avg < 0.5 ? Math.max(1, lastD - 1) : lastD;
  }
  const prev = answered[answered.length - 1]?.q;
  const scored = p.map((q) => {
    const dPenalty = Math.abs(q.difficulty - target) * 1.5;
    const m = Math.min(...q.concepts.map((c) => mastery.get(c)?.score ?? 0));
    const same = prev && q.concepts.some((c) => prev.concepts.includes(c)) ? 1 : 0;
    return { q, s: dPenalty + m + same + rnd() * 0.5 };
  });
  scored.sort((a, b) => a.s - b.s);
  return scored[0].q;
}

export interface Breakdown {
  key: string;
  label: string;
  n: number;
  score: number;
}

export interface ExamReport {
  score: number;
  correct: number;
  total: number;
  durationMs: number;
  avgMs: number;
  byUnit: Breakdown[];
  byBloom: Breakdown[];
  byType: Breakdown[];
  byConcept: Breakdown[];
  /** Conceptos a reforzar (puntaje < 60 %), ordenados por importancia. */
  reinforce: string[];
}

export function report(reg: Registry, rec: ExamRecord): ExamReport {
  const items = rec.items.map((it) => ({ ...it, q: reg.questionById.get(it.question) })).filter((it) => it.q);
  const group = (key: (q: Question) => string[], label: (k: string) => string): Breakdown[] => {
    const m = new Map<string, { n: number; s: number }>();
    for (const it of items) for (const k of key(it.q!)) {
      const g = m.get(k) ?? { n: 0, s: 0 };
      g.n++;
      g.s += it.score;
      m.set(k, g);
    }
    return [...m.entries()].map(([k, g]) => ({ key: k, label: label(k), n: g.n, score: g.s / g.n }));
  };
  const byConcept = group((q) => q.concepts, (k) => reg.conceptById.get(k)?.title ?? k).sort((a, b) => a.score - b.score);
  const total = items.length;
  const sum = items.reduce((s, it) => s + it.score, 0);
  return {
    score: total ? sum / total : 0,
    correct: items.filter((i) => i.correct).length,
    total,
    durationMs: rec.durationMs,
    avgMs: total ? items.reduce((s, i) => s + i.ms, 0) / total : 0,
    byUnit: group((q) => [q.unit], (k) => reg.unitById.get(k)?.short ?? k),
    byBloom: group((q) => [q.bloom], (k) => k).sort((a, b) => BLOOM_ORDER.indexOf(a.key as Bloom) - BLOOM_ORDER.indexOf(b.key as Bloom)),
    byType: group((q) => [q.type], (k) => TYPE_LABEL[k as QuestionType] ?? k),
    byConcept,
    reinforce: byConcept
      .filter((b) => b.score < 0.6)
      .sort((a, b) => IMPORTANCE_W[reg.conceptById.get(b.key)?.importance ?? 'complementario'] - IMPORTANCE_W[reg.conceptById.get(a.key)?.importance ?? 'complementario'])
      .map((b) => b.key),
  };
}
