import type { AnswerEvent, CardRecord } from '../core/progress';
import type { Registry } from '../core/registry';
import type { ConceptMastery } from './mastery';
import { IMPORTANCE_W } from './mastery';
import { isDue } from './srs';
import { shuffle } from '../core/text';

export type ReviewItem = { kind: 'card'; id: string } | { kind: 'question'; id: string } | { kind: 'summary'; concept: string };

/** Segundos estimados por ítem. */
export const ITEM_SECONDS = { card: 25, question: 70, summary: 50 } as const;

/**
 * Repaso rápido de duración fija: tarjetas vencidas → resúmenes de nivel 1 de conceptos débiles con preguntas →
 * preguntas de recuperación de conceptos con errores. Intercala tipos y no excede el tiempo elegido.
 */
export function buildQuickReview(
  reg: Registry,
  minutes: number,
  mastery: Map<string, ConceptMastery>,
  cards: Map<string, CardRecord>,
  history: AnswerEvent[],
  units: string[] = [],
  rnd: () => number = Math.random,
  now = new Date(),
): ReviewItem[] {
  let budget = minutes * 60;
  const inUnit = (u: string) => units.length === 0 || units.includes(u);
  const items: ReviewItem[] = [];

  const due = reg.cards.filter((f) => inUnit(f.unit) && cards.has(f.id) && cards.get(f.id)!.reps > 0 && isDue(cards.get(f.id)!, now));
  const practicedConcepts = reg.concepts
    .filter((c) => inUnit(c.unit) && mastery.get(c.id)?.practiced)
    .sort((a, b) => (mastery.get(a.id)!.score - mastery.get(b.id)!.score) || IMPORTANCE_W[b.importance] - IMPORTANCE_W[a.importance]);
  const fallback = reg.concepts.filter((c) => inUnit(c.unit) && c.importance === 'fundamental');
  const focus = (practicedConcepts.length ? practicedConcepts : shuffle(fallback, rnd)).slice(0, Math.max(2, Math.ceil(minutes / 5)));

  const cardsQ: ReviewItem[] = due.slice(0, Math.ceil((budget * 0.4) / ITEM_SECONDS.card)).map((f) => ({ kind: 'card', id: f.id }));
  const recentQ = new Set(history.filter((h) => now.getTime() - h.at < 6 * 3600_000).map((h) => h.question));
  const summaries: ReviewItem[] = [];
  const questions: ReviewItem[] = [];
  for (const c of focus) {
    summaries.push({ kind: 'summary', concept: c.id });
    const qs = shuffle((reg.questionsByConcept.get(c.id) ?? []).filter((q) => q.type !== 'open' && !recentQ.has(q.id)), rnd);
    if (qs[0]) questions.push({ kind: 'question', id: qs[0].id });
    if (qs[1] && minutes >= 30) questions.push({ kind: 'question', id: qs[1].id });
  }
  // Si no hay vencidas, se usan tarjetas aún no estudiadas de los conceptos foco.
  if (!cardsQ.length) {
    for (const c of focus) for (const f of (reg.cardsByConcept.get(c.id) ?? []).slice(0, 2)) cardsQ.push({ kind: 'card', id: f.id });
  }

  const streams = [cardsQ, summaries, questions];
  let i = 0;
  while (budget > 0 && streams.some((s) => s.length)) {
    const s = streams[i % streams.length];
    i++;
    if (!s.length) continue;
    const it = s[0];
    const cost = ITEM_SECONDS[it.kind];
    if (cost > budget && items.length > 0) break;
    items.push(s.shift()!);
    budget -= cost;
  }
  return items;
}
