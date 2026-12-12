// Motores de aprendizaje: corrección, dominio, FSRS, armado de exámenes, repaso, plan, Feynman y cuaderno de errores.
import { describe, expect, it } from 'vitest';
import { botanica } from '../src/subjects/botanica';
import { Registry } from '../src/core/registry';
import { grade, classifyError, clozeParts } from '../src/engine/grading';
import { computeAll, computeMastery } from '../src/engine/mastery';
import { newRecord, review, preview, isDue, retrievability } from '../src/engine/srs';
import { assemble, nextAdaptive, report, interleave } from '../src/engine/exam';
import { buildQuickReview, ITEM_SECONDS } from '../src/engine/review';
import { buildPlan } from '../src/engine/planner';
import { evaluateFeynman } from '../src/engine/feynman';
import { buildNotebook } from '../src/engine/notebook';
import { recommend } from '../src/engine/recommend';
import { matchesAnswer, mentions, norm, seeded } from '../src/core/text';
import { DEFAULT_PLAN, type AnswerEvent, type CardRecord, type ExamConfig, type StudyEvent } from '../src/core/progress';
import type { QChoice, QCloze, QMatch, QMulti, QOrder, QOpen, Question } from '../src/core/types';

const reg = new Registry(botanica);
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 9, 12);

const firstOf = <T extends Question['type']>(t: T) => reg.questions.find((q) => q.type === t) as Extract<Question, { type: T }>;

function answer(q: Question, score: number, at: number, extra: Partial<AnswerEvent> = {}): AnswerEvent {
  return { kind: 'answer', question: q.id, concepts: q.concepts, unit: q.unit, type: q.type, bloom: q.bloom, difficulty: q.difficulty, score, correct: score >= 1, ms: 30000, mode: 'practica', at, ...extra };
}

describe('texto', () => {
  it('normaliza tildes y mayúsculas, y tolera erratas solo en palabras largas', () => {
    expect(norm('  Meiosis   ESPÓRICA ')).toBe('meiosis esporica');
    expect(matchesAnswer('esporofito', ['esporófito'])).toBe(true);
    expect(matchesAnswer('esporofíto', ['esporofito'])).toBe(true);
    expect(matchesAnswer('gametofito', ['esporofito'])).toBe(false);
    expect(matchesAnswer('2n', ['n'])).toBe(false);
    expect(matchesAnswer('', ['n'])).toBe(false);
  });
  it('mentions detecta ideas por raíz', () => {
    expect(mentions('Las esporas se forman por meiosis', 'meiosis espórica')).toBe(false);
    expect(mentions('ocurre la meiosis en el esporangio, es una meiosis espórica', 'meiosis espórica')).toBe(true);
  });
});

describe('corrección', () => {
  it('opción múltiple', () => {
    const q = firstOf('mcq') as QChoice;
    expect(grade(q, { t: 'choice', choice: q.answer }).correct).toBe(true);
    expect(grade(q, { t: 'choice', choice: (q.answer + 1) % q.options.length }).score).toBe(0);
  });
  it('selección múltiple con crédito parcial y penalización de errores', () => {
    const q = firstOf('multi') as QMulti;
    expect(grade(q, { t: 'multi', choices: q.answers }).score).toBe(1);
    const wrong = q.options.map((_, i) => i).filter((i) => !q.answers.includes(i));
    const r = grade(q, { t: 'multi', choices: [...q.answers, ...wrong] });
    expect(r.correct).toBe(false);
    expect(r.score).toBeLessThan(1);
    expect(grade(q, { t: 'multi', choices: wrong }).score).toBe(0);
  });
  it('completar acepta alternativas y tildes', () => {
    const q: QCloze = { ...(firstOf('cloze') as QCloze), text: 'La {{meiosis|meiósis}} reduce a {{n}}.' };
    expect(clozeParts(q).answers).toEqual([['meiosis', 'meiósis'], ['n']]);
    expect(grade(q, { t: 'cloze', blanks: ['MEIÓSIS', 'n'] }).correct).toBe(true);
    expect(grade(q, { t: 'cloze', blanks: ['meiosis', '2n'] }).score).toBe(0.5);
  });
  it('relacionar y ordenar', () => {
    const m = firstOf('match') as QMatch;
    expect(grade(m, { t: 'match', mapping: m.pairs.map((_, i) => i) }).correct).toBe(true);
    const o = firstOf('order') as QOrder;
    const n = o.items.length;
    expect(grade(o, { t: 'order', order: o.items.map((_, i) => i) }).score).toBe(1);
    const rev = grade(o, { t: 'order', order: o.items.map((_, i) => n - 1 - i) });
    expect(rev.correct).toBe(false);
    expect(rev.score).toBe(0);
    // un solo elemento fuera de lugar conserva la mayor parte del orden relativo
    const swapped = o.items.map((_, i) => i);
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    expect(grade(o, { t: 'order', order: swapped }).score).toBeGreaterThan(0.5);
  });
  it('desarrollo: autoevaluación con rúbrica, correcto desde 75 %', () => {
    const q = firstOf('open') as QOpen;
    const all = q.rubric.map(() => true);
    expect(grade(q, { t: 'open', text: 'x', rubric: all }).correct).toBe(true);
    expect(grade(q, { t: 'open', text: 'x', rubric: q.rubric.map(() => false) }).score).toBe(0);
  });
  it('clasifica el tipo de error', () => {
    const o = firstOf('order') as QOrder;
    const r = grade(o, { t: 'order', order: o.items.map((_, i) => o.items.length - 1 - i) });
    expect(classifyError(o, r, 30000)).toBe('secuencia');
    const hard = reg.questions.find((q) => q.difficulty >= 2 && q.type === 'mcq') as QChoice;
    expect(classifyError(hard, { score: 0, correct: false, detail: [] }, 2000)).toBe('apresurado');
    expect(classifyError(hard, { score: 1, correct: true, detail: [] }, 2000)).toBeUndefined();
  });
});

describe('modelo de dominio', () => {
  const concept = reg.concepts.find((c) => (reg.questionsByConcept.get(c.id)?.length ?? 0) >= 4)!;
  const qs = reg.questionsByConcept.get(concept.id)!;
  const cards = new Map<string, CardRecord>();

  it('sin actividad: nuevo; leer: consultado, nunca dominado', () => {
    expect(computeMastery(reg, concept, [], cards, NOW).level).toBe('nuevo');
    const views: StudyEvent[] = Array.from({ length: 20 }, (_, i) => ({ kind: 'view', concept: concept.id, depth: 3, at: NOW - i * DAY }));
    const m = computeMastery(reg, concept, views, cards, NOW);
    expect(m.level).toBe('consultado');
    expect(m.score).toBe(0);
  });
  it('una sola respuesta correcta no alcanza para «comprendido»', () => {
    const m = computeMastery(reg, concept, [answer(qs[0], 1, NOW - 1000)], cards, NOW);
    expect(m.level).toBe('en-practica');
    expect(m.score).toBeLessThan(0.3);
  });
  it('muchos aciertos el mismo día: comprendido pero no consolidado (falta evidencia de retención)', () => {
    const evs = qs.slice(0, 4).flatMap((q, i) => [answer(q, 1, NOW - 60000 * (i + 1)), answer(q, 1, NOW - 30000 * (i + 1))]);
    const m = computeMastery(reg, concept, evs, cards, NOW);
    expect(m.understood).toBe(true);
    expect(m.retained).toBe(false);
    expect(['comprendido']).toContain(m.level);
  });
  it('aciertos en varios días con aplicación: consolidado o dominado', () => {
    const evs: AnswerEvent[] = [];
    for (let d = 0; d < 5; d++) for (const q of qs) evs.push(answer(q, 1, NOW - (10 - d * 2) * DAY));
    const m = computeMastery(reg, concept, evs, cards, NOW - 9 * DAY + 3 * 3600_000 + 8 * DAY);
    expect(m.retained).toBe(true);
    expect(['consolidado', 'dominado']).toContain(m.level);
  });
  it('los errores recientes cuentan como abiertos hasta dos aciertos posteriores', () => {
    const m1 = computeMastery(reg, concept, [answer(qs[0], 0, NOW - DAY)], cards, NOW);
    expect(m1.openErrors).toBe(1);
    const m2 = computeMastery(reg, concept, [answer(qs[0], 0, NOW - 2 * DAY), answer(qs[1], 1, NOW - DAY), answer(qs[2], 1, NOW - 1000)], cards, NOW);
    expect(m2.openErrors).toBe(0);
  });
  it('la retención decae con el tiempo sin práctica', () => {
    const evs = [answer(qs[0], 1, NOW), answer(qs[1], 1, NOW + 1000)];
    const soon = computeMastery(reg, concept, evs, cards, NOW + DAY).retention!;
    const later = computeMastery(reg, concept, evs, cards, NOW + 60 * DAY).retention!;
    expect(later).toBeLessThan(soon);
  });
});

describe('FSRS', () => {
  it('una tarjeta nueva vence ya; «Fácil» programa más lejos que «No recordé»', () => {
    const now = new Date(NOW);
    const rec = newRecord('x', now);
    expect(isDue(rec, now)).toBe(true);
    expect(retrievability(rec, now)).toBeNull();
    const p = preview(rec, now);
    expect(p[4]).toBeGreaterThan(p[3]);
    expect(p[3]).toBeGreaterThan(p[1]);
    const after = review(rec, 4, now);
    expect(after.reps).toBe(1);
    expect(isDue(after, now)).toBe(false);
    expect(new Date(after.due).getTime()).toBeGreaterThan(now.getTime());
  });
  it('olvidar reinicia el aprendizaje y suma un lapso', () => {
    let rec = newRecord('x', new Date(NOW));
    let t = NOW;
    for (let i = 0; i < 3; i++) {
      rec = review(rec, 3, new Date(t));
      t = new Date(rec.due).getTime();
    }
    const lapsed = review(rec, 1, new Date(t));
    expect(lapsed.lapses).toBe(1);
    expect(new Date(lapsed.due).getTime() - t).toBeLessThan(new Date(rec.due).getTime() - NOW);
  });
});

describe('armado de exámenes', () => {
  const mastery = computeAll(reg, [], new Map(), NOW);
  const base: ExamConfig = { units: [], count: 20, duration: null, difficulty: 'mixta', types: [], mode: 'examen' };
  it('examen: respeta cantidad, filtros y no repite preguntas', () => {
    const qs = assemble(reg, { ...base, units: ['algas', 'hongos'] }, mastery, [], seeded(1), NOW);
    expect(qs.length).toBe(20);
    expect(new Set(qs.map((q) => q.id)).size).toBe(20);
    expect(qs.every((q) => q.unit === 'algas' || q.unit === 'hongos')).toBe(true);
    // muestra estratificada: ambas unidades presentes
    expect(new Set(qs.map((q) => q.unit)).size).toBe(2);
  });
  it('diagnóstico: una pregunta por concepto, sin desarrollo y dificultad ≤ 2', () => {
    const qs = assemble(reg, { ...base, mode: 'diagnostico', count: 15 }, mastery, [], seeded(2), NOW);
    expect(qs.every((q) => q.type !== 'open' && q.difficulty <= 2)).toBe(true);
    expect(new Set(qs.map((q) => q.concepts[0])).size).toBe(qs.length);
  });
  it('solo errores: limita a conceptos con fallos previos', () => {
    const q = reg.questions[0];
    const qs = assemble(reg, { ...base, mode: 'practica', onlyErrors: true }, mastery, [answer(q, 0, NOW - DAY)], seeded(3), NOW);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((x) => x.concepts.some((c) => q.concepts.includes(c)))).toBe(true);
  });
  it('intercalado: evita repetir concepto en preguntas consecutivas cuando es posible', () => {
    const qs = interleave(reg.questions.slice(0, 30));
    let same = 0;
    for (let i = 1; i < qs.length; i++) if (qs[i].concepts.some((c) => qs[i - 1].concepts.includes(c))) same++;
    expect(same).toBeLessThan(5);
  });
  it('adaptativo: sube la dificultad tras aciertos y la baja tras errores', () => {
    const cfg = { ...base, mode: 'adaptativo' as const };
    const d2 = reg.questions.filter((q) => q.difficulty === 2);
    const up = nextAdaptive(reg, cfg, [{ q: d2[0], score: 1 }, { q: d2[1], score: 1 }], mastery, seeded(4))!;
    const down = nextAdaptive(reg, cfg, [{ q: d2[0], score: 0 }, { q: d2[1], score: 0 }], mastery, seeded(4))!;
    expect(up.difficulty).toBe(3);
    expect(down.difficulty).toBe(1);
  });
  it('informe: desglose y conceptos a reforzar', () => {
    const qs = reg.questions.slice(0, 4);
    const r = report(reg, { id: 'e', at: NOW, mode: 'examen', config: base, durationMs: 1000, items: qs.map((q, i) => ({ question: q.id, score: i % 2, correct: i % 2 === 1, ms: 100 })) });
    expect(r.total).toBe(4);
    expect(r.correct).toBe(2);
    expect(r.score).toBe(0.5);
    expect(r.reinforce.length).toBeGreaterThan(0);
  });
});

describe('repaso rápido', () => {
  it('no excede la duración elegida', () => {
    const mastery = computeAll(reg, [], new Map(), NOW);
    for (const min of [5, 10, 15, 30, 60]) {
      const items = buildQuickReview(reg, min, mastery, new Map(), [], [], seeded(min), new Date(NOW));
      const secs = items.reduce((s, it) => s + ITEM_SECONDS[it.kind], 0);
      expect(items.length, `${min} min`).toBeGreaterThan(0);
      expect(secs, `${min} min`).toBeLessThanOrEqual(min * 60);
    }
  });
  it('respeta el filtro de unidades', () => {
    const items = buildQuickReview(reg, 15, computeAll(reg, [], new Map(), NOW), new Map(), [], ['briofitas'], seeded(1), new Date(NOW));
    for (const it of items) {
      const unit = it.kind === 'card' ? reg.cardById.get(it.id)!.unit : it.kind === 'question' ? reg.questionById.get(it.id)!.unit : reg.conceptById.get(it.concept)!.unit;
      expect(unit).toBe('briofitas');
    }
  });
});

describe('plan de estudio', () => {
  const mastery = computeAll(reg, [], new Map(), NOW);
  const today = new Date(2026, 11, 9);
  it('reparte el contenido pendiente hasta la fecha del examen, respetando días de descanso', () => {
    const plan = buildPlan(reg, { ...DEFAULT_PLAN, examDate: '2027-01-20', dailyMinutes: 90, restDays: [0] }, mastery, today);
    expect(plan.days.length).toBe(42);
    expect(plan.days.filter((d) => d.rest).every((d) => d.blocks.length === 0)).toBe(true);
    expect(plan.days.filter((d) => !d.rest).every((d) => d.blocks.reduce((s, b) => s + b.minutes, 0) <= 91)).toBe(true);
    const learned = plan.days.flatMap((d) => d.blocks.filter((b) => b.kind === 'aprender').flatMap((b) => b.concepts));
    expect(new Set(learned).size + plan.dropped.length).toBe(reg.concepts.length);
    // los prerrequisitos se estudian antes
    const pos = new Map(learned.map((id, i) => [id, i]));
    for (const id of learned) for (const p of reg.conceptById.get(id)!.prereqs ?? []) if (pos.has(p)) expect(pos.get(p)!).toBeLessThan(pos.get(id)!);
  });
  it('con poco tiempo descarta primero lo no fundamental y lo avisa', () => {
    const plan = buildPlan(reg, { ...DEFAULT_PLAN, examDate: '2026-12-14', dailyMinutes: 20 }, mastery, today);
    expect(plan.warnings.length).toBeGreaterThan(0);
    expect(plan.dropped.every((id) => reg.conceptById.get(id)!.importance !== 'fundamental')).toBe(true);
  });
  it('fecha pasada: sin plan y con aviso', () => {
    const plan = buildPlan(reg, { ...DEFAULT_PLAN, examDate: '2026-12-01' }, mastery, today);
    expect(plan.days).toEqual([]);
    expect(plan.warnings[0]).toMatch(/pasó/);
  });
});

describe('Feynman (heurístico)', () => {
  const c = reg.concepts.find((x) => (x.keyIdeas?.length ?? 0) >= 3)!;
  it('una explicación vacía no cubre ideas; mencionar las ideas clave sube la cobertura', () => {
    expect(evaluateFeynman(reg, c, '').coverage).toBe(0);
    const text = `${c.keyIdeas!.join('. ')}. Esto ocurre porque ... por ejemplo en un caso concreto.`;
    const r = evaluateFeynman(reg, c, text);
    expect(r.coverage).toBeGreaterThanOrEqual(0.8);
    expect(r.criteria.find((k) => k.key === 'ejemplos')!.status).toBe('bien');
  });
  it('no evalúa precisión ni contradicciones sin IA (no simula)', () => {
    const r = evaluateFeynman(reg, c, 'texto cualquiera');
    expect(r.criteria.find((k) => k.key === 'precision')!.status).toBe('no-evaluado');
    expect(r.criteria.find((k) => k.key === 'contradicciones')!.status).toBe('no-evaluado');
  });
});

describe('cuaderno de errores', () => {
  const q = reg.questions[0];
  const sib = reg.questions.filter((x) => x.id !== q.id && x.concepts.some((c) => q.concepts.includes(c)));
  it('abierto → superado tras dos aciertos del concepto en días distintos', () => {
    const err = answer(q, 0, NOW - 3 * DAY, { errorType: 'conceptual' });
    expect(buildNotebook([err], new Map())[0].status).toBe('abierto');
    const sameDay = [err, answer(sib[0] ?? q, 1, NOW - DAY), answer(sib[0] ?? q, 1, NOW - DAY + 1000)];
    expect(buildNotebook(sameDay, new Map())[0].status).toBe('abierto');
    const twoDays = [err, answer(sib[0] ?? q, 1, NOW - 2 * DAY), answer(sib[0] ?? q, 1, NOW - DAY)];
    expect(buildNotebook(twoDays, new Map())[0].status).toBe('superado');
  });
  it('recurrente si se falla dos veces; el tipo asignado por el estudiante prevalece', () => {
    const evs = [answer(q, 0, NOW - 2 * DAY, { errorType: 'terminologia' }), answer(q, 0, NOW - DAY, { errorType: 'terminologia' })];
    const [e] = buildNotebook(evs, new Map([[q.id, { type: 'aplicacion' as const }]]));
    expect(e.status).toBe('recurrente');
    expect(e.autoType).toBe('terminologia');
    expect(e.type).toBe('aplicacion');
  });
});

describe('recomendaciones', () => {
  it('sin actividad sugiere empezar por conceptos fundamentales, cada una con motivo', () => {
    const recs = recommend(reg, computeAll(reg, [], new Map(), NOW), [], new Map(), DEFAULT_PLAN, NOW);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.reason.length > 10 && r.href.startsWith('#/'))).toBe(true);
  });
  it('un error reciente genera una recomendación sobre ese concepto', () => {
    const q = reg.questions[0];
    const evs = [answer(q, 0, NOW - 3600_000)];
    const recs = recommend(reg, computeAll(reg, evs, new Map(), NOW), evs, new Map(), DEFAULT_PLAN, NOW);
    expect(recs.some((r) => q.concepts.some((c) => r.href.includes(c)) || /error/i.test(r.reason))).toBe(true);
  });
});
