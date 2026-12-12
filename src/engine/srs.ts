import { fsrs, createEmptyCard, Rating, type Card, type Grade } from 'ts-fsrs';
import type { CardRecord } from '../core/progress';

// Repetición espaciada con FSRS (ts-fsrs). Retención objetivo 90 %; con «fuzz» para evitar que las tarjetas se agrupen.
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true, maximum_interval: 365 });

export type UserRating = 1 | 2 | 3 | 4;
export const RATING_LABEL: Record<UserRating, string> = { 1: 'No recordé', 2: 'Difícil', 3: 'Bien', 4: 'Fácil' };
const toGrade = (r: UserRating): Grade => [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy][r - 1] as Grade;

export function toRecord(id: string, c: Card): CardRecord {
  return {
    id,
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    ...(c.last_review ? { last_review: c.last_review.toISOString() } : {}),
  };
}

export function fromRecord(r: CardRecord): Card {
  return {
    due: new Date(r.due),
    stability: r.stability,
    difficulty: r.difficulty,
    elapsed_days: r.elapsed_days,
    scheduled_days: r.scheduled_days,
    learning_steps: r.learning_steps,
    reps: r.reps,
    lapses: r.lapses,
    state: r.state,
    ...(r.last_review ? { last_review: new Date(r.last_review) } : {}),
  } as Card;
}

export function newRecord(id: string, now = new Date()): CardRecord {
  return toRecord(id, createEmptyCard(now));
}

export function review(rec: CardRecord, rating: UserRating, now = new Date()): CardRecord {
  const res = scheduler.next(fromRecord(rec), now, toGrade(rating));
  return toRecord(rec.id, res.card);
}

/** Intervalos previstos para cada calificación (para mostrar en los botones). */
export function preview(rec: CardRecord, now = new Date()): Record<UserRating, number> {
  const p = scheduler.repeat(fromRecord(rec), now);
  const out = {} as Record<UserRating, number>;
  ([1, 2, 3, 4] as UserRating[]).forEach((r) => {
    out[r] = p[toGrade(r)].card.due.getTime() - now.getTime();
  });
  return out;
}

/** Probabilidad estimada de recordar ahora (0..1). Tarjetas nuevas: null. */
export function retrievability(rec: CardRecord, now = new Date()): number | null {
  if (rec.reps === 0) return null;
  return scheduler.get_retrievability(fromRecord(rec), now, false);
}

export const isDue = (rec: CardRecord, now = new Date()) => new Date(rec.due).getTime() <= now.getTime();

export function fmtInterval(ms: number): string {
  const m = ms / 60000;
  if (m < 60) return `${Math.max(1, Math.round(m))} min`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)} h`;
  const d = h / 24;
  if (d < 31) return `${Math.round(d)} d`;
  const mo = d / 30.4;
  return mo < 12 ? `${Math.round(mo)} mes` : `${(d / 365).toFixed(1)} a`;
}
