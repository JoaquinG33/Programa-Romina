import type { Concept } from '../core/types';
import type { AnswerEvent, CardEvent, CardRecord, StudyEvent } from '../core/progress';
import type { Registry } from '../core/registry';
import { DAY } from '../core/text';
import { retrievability } from './srs';

// Modelo de dominio por concepto.
// Distingue cinco evidencias: consultado, practicado, comprendido, retenido y aplicado.
// Leer nunca produce dominio; una sola respuesta correcta tampoco (factor de confianza n/(n+3)).

export type MasteryLevel = 'nuevo' | 'consultado' | 'en-practica' | 'comprendido' | 'consolidado' | 'dominado';

export interface ConceptMastery {
  concept: string;
  /** 0..1 — estimación combinada (precisión ponderada × confianza × retención). */
  score: number;
  level: MasteryLevel;
  consulted: boolean;
  practiced: boolean;
  understood: boolean;
  retained: boolean;
  /** true/false; null si el concepto no tiene preguntas de aplicación en el banco. */
  applied: boolean | null;
  attempts: number;
  /** Precisión ponderada por recencia y dificultad (0..1), null sin intentos. */
  accuracy: number | null;
  /** Precisión de los últimos 5 intentos. */
  recent: number | null;
  /** Retención estimada ahora (0..1), null sin práctica. */
  retention: number | null;
  lastPractice: number | null;
  studyDays: number;
  errors: number;
  /** Errores en los últimos 14 días que no fueron seguidos de dos aciertos. */
  openErrors: number;
}

export const LEVEL_LABEL: Record<MasteryLevel, string> = {
  nuevo: 'Sin iniciar',
  consultado: 'Consultado',
  'en-practica': 'En práctica',
  comprendido: 'Comprendido',
  consolidado: 'Consolidado',
  dominado: 'Dominado',
};

export const LEVEL_HELP: Record<MasteryLevel, string> = {
  nuevo: 'Todavía no hay actividad registrada.',
  consultado: 'Leíste la explicación, pero aún no hay práctica: leer no equivale a dominar.',
  'en-practica': 'Hay intentos, pero la evidencia aún no alcanza para afirmar comprensión.',
  comprendido: 'Al menos 3 intentos con ≥ 70 % de precisión en preguntas de comprensión o superiores.',
  consolidado: 'Comprendido y con evidencia de retención: aciertos separados por al menos un día.',
  dominado: 'Comprendido, retenido y aplicado: ≥ 80 % de estimación con práctica en dos días o más.',
};

const HIGHER = new Set(['aplicar', 'analizar', 'evaluar', 'crear']);
const DIFF_W = { 1: 0.8, 2: 1, 3: 1.25 } as const;
const CARD_SCORE = { 1: 0, 2: 0.6, 3: 1, 4: 1 } as const;
const dayKey = (t: number) => Math.floor(t / DAY);

/** Curva de olvido de FSRS: R = (1 + t / (9·S))^-1. */
const forget = (days: number, stability: number) => 1 / (1 + days / (9 * stability));

export function computeMastery(
  reg: Registry,
  concept: Concept,
  events: StudyEvent[],
  cards: Map<string, CardRecord>,
  now = Date.now(),
): ConceptMastery {
  const answers = events.filter((e): e is AnswerEvent => e.kind === 'answer' && e.concepts.includes(concept.id)).sort((a, b) => a.at - b.at);
  const cardEvents = events.filter((e): e is CardEvent => e.kind === 'card' && e.concept === concept.id);
  const consulted = events.some((e) => e.kind === 'view' && e.concept === concept.id);
  const practicedEvents = [...answers.map((a) => ({ at: a.at, s: a.score, w: 1 })), ...cardEvents.map((c) => ({ at: c.at, s: CARD_SCORE[c.rating], w: 0.5 }))];
  const practiced = practicedEvents.length > 0;

  // Precisión ponderada: recencia (vida media ≈ 21 días) × dificultad; prior bayesiano débil de 0,5.
  let sw = 1;
  let sws = 0.5;
  for (const a of answers) {
    const w = Math.pow(0.5, (now - a.at) / (21 * DAY)) * DIFF_W[a.difficulty];
    sw += w;
    sws += w * a.score;
  }
  for (const c of cardEvents) {
    const w = 0.5 * Math.pow(0.5, (now - c.at) / (21 * DAY));
    sw += w;
    sws += w * CARD_SCORE[c.rating];
  }
  const n = answers.length + cardEvents.length * 0.5;
  const accuracy = practiced ? sws / sw : null;
  const last5 = answers.slice(-5);
  const recent = last5.length ? last5.reduce((s, a) => s + a.score, 0) / last5.length : null;

  // Retención: tarjetas FSRS si existen; si no, estabilidad aproximada que crece con los días distintos de práctica exitosa.
  const days = new Set(practicedEvents.map((e) => dayKey(e.at)));
  const successDays = new Set(practicedEvents.filter((e) => e.s >= 0.8).map((e) => dayKey(e.at)));
  const lastPractice = practicedEvents.length ? Math.max(...practicedEvents.map((e) => e.at)) : null;
  const cardRs = (reg.cardsByConcept.get(concept.id) ?? [])
    .map((f) => cards.get(f.id))
    .filter((c): c is CardRecord => !!c)
    .map((c) => retrievability(c, new Date(now)))
    .filter((r): r is number => r !== null);
  let retention: number | null = null;
  if (lastPractice !== null) {
    const stability = Math.min(90, 1.5 * Math.pow(2.2, Math.max(0, successDays.size - 1)));
    const est = forget((now - lastPractice) / DAY, stability);
    retention = cardRs.length ? 0.5 * est + 0.5 * (cardRs.reduce((s, r) => s + r, 0) / cardRs.length) : est;
  }

  const confidence = n / (n + 3);
  const score = accuracy === null ? 0 : accuracy * confidence * (0.4 + 0.6 * (retention ?? 0));

  const compr = answers.filter((a) => a.bloom !== 'recordar');
  const comprAcc = compr.length ? compr.reduce((s, a) => s + a.score, 0) / compr.length : 0;
  const understood = compr.length >= 3 ? comprAcc >= 0.7 && (recent ?? 0) >= 0.6 : answers.length >= 4 && (accuracy ?? 0) >= 0.75 && compr.length >= 1 && comprAcc >= 0.7;

  // Retenido: hay aciertos en al menos dos días distintos y la retención estimada actual es alta.
  const retained = successDays.size >= 2 && (retention ?? 0) >= 0.75;

  const hasApplication = (reg.questionsByConcept.get(concept.id) ?? []).some((q) => HIGHER.has(q.bloom) || q.type === 'case' || q.type === 'diagram');
  const applied = hasApplication ? answers.some((a) => (HIGHER.has(a.bloom) || a.type === 'case' || a.type === 'diagram') && a.score >= 0.8) : null;

  const errors = answers.filter((a) => !a.correct);
  let openErrors = 0;
  for (const e of errors) {
    if (now - e.at > 14 * DAY) continue;
    const after = answers.filter((a) => a.at > e.at && a.correct).length;
    if (after < 2) openErrors++;
  }

  let level: MasteryLevel = 'nuevo';
  if (consulted) level = 'consultado';
  if (practiced) level = 'en-practica';
  if (understood) level = 'comprendido';
  if (understood && retained) level = 'consolidado';
  if (understood && retained && applied !== false && score >= 0.8 && days.size >= 2 && answers.length >= 4) level = 'dominado';

  return {
    concept: concept.id,
    score,
    level,
    consulted,
    practiced,
    understood,
    retained,
    applied,
    attempts: answers.length,
    accuracy,
    recent,
    retention,
    lastPractice,
    studyDays: days.size,
    errors: errors.length,
    openErrors,
  };
}

export const IMPORTANCE_W = { fundamental: 3, secundario: 2, complementario: 1 } as const;

export interface UnitProgress {
  unit: string;
  score: number;
  counts: Record<MasteryLevel, number>;
  total: number;
  practiced: number;
}

export function unitProgress(reg: Registry, unitId: string, m: Map<string, ConceptMastery>): UnitProgress {
  const cs = reg.conceptsByUnit.get(unitId) ?? [];
  const counts: Record<MasteryLevel, number> = { nuevo: 0, consultado: 0, 'en-practica': 0, comprendido: 0, consolidado: 0, dominado: 0 };
  let sw = 0;
  let s = 0;
  let practiced = 0;
  for (const c of cs) {
    const cm = m.get(c.id);
    const w = IMPORTANCE_W[c.importance];
    sw += w;
    s += w * (cm?.score ?? 0);
    counts[cm?.level ?? 'nuevo']++;
    if (cm?.practiced) practiced++;
  }
  return { unit: unitId, score: sw ? s / sw : 0, counts, total: cs.length, practiced };
}

export function computeAll(reg: Registry, events: StudyEvent[], cards: Map<string, CardRecord>, now = Date.now()): Map<string, ConceptMastery> {
  const out = new Map<string, ConceptMastery>();
  for (const c of reg.concepts) out.set(c.id, computeMastery(reg, c, events, cards, now));
  return out;
}
