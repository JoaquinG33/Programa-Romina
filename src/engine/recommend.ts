import type { AnswerEvent, CardRecord, PlanSettings, StudyEvent } from '../core/progress';
import type { Registry } from '../core/registry';
import type { ConceptMastery } from './mastery';
import { IMPORTANCE_W } from './mastery';
import { isDue } from './srs';
import { DAY } from '../core/text';

export interface Recommendation {
  id: string;
  title: string;
  reason: string;
  /** Ruta hash a la que lleva la acción. */
  href: string;
  minutes: number;
  priority: number;
}

/**
 * «¿Qué debería estudiar ahora?»: combina vencimientos FSRS, errores recientes sin superar,
 * conceptos fundamentales no iniciados cuyos prerrequisitos están en marcha, retención en descenso
 * y la cercanía del examen. Cada recomendación explica su motivo.
 */
export function recommend(
  reg: Registry,
  mastery: Map<string, ConceptMastery>,
  events: StudyEvent[],
  cards: Map<string, CardRecord>,
  plan: PlanSettings,
  now = Date.now(),
): Recommendation[] {
  const out: Recommendation[] = [];
  const answers = events.filter((e): e is AnswerEvent => e.kind === 'answer');
  const daysToExam = plan.examDate ? Math.ceil((new Date(plan.examDate + 'T00:00:00').getTime() - now) / DAY) : null;
  const urgency = daysToExam !== null && daysToExam >= 0 ? 1 + Math.max(0, 21 - daysToExam) / 21 : 1;
  const prio = (unit: string) => (plan.priorityUnits.includes(unit) ? 1.4 : 1);

  if (answers.length === 0) {
    out.push({
      id: 'diagnostico',
      title: 'Hacé un diagnóstico inicial',
      reason: 'Aún no hay respuestas registradas. Un diagnóstico de 15–20 preguntas estima tu punto de partida en todas las unidades.',
      href: '#/examen?modo=diagnostico',
      minutes: 20,
      priority: 100,
    });
  }

  const due = [...cards.values()].filter((c) => c.reps > 0 && isDue(c, new Date(now)));
  if (due.length) {
    out.push({
      id: 'tarjetas',
      title: `Repasá ${due.length} tarjeta${due.length === 1 ? '' : 's'} vencida${due.length === 1 ? '' : 's'}`,
      reason: 'La repetición espaciada funciona si se repasa cuando el recuerdo empieza a debilitarse; postergar baja la retención.',
      href: '#/tarjetas',
      minutes: Math.ceil(due.length * 0.4),
      priority: 80 + Math.min(due.length, 20),
    });
  }

  const ranked = reg.concepts.map((c) => {
    const m = mastery.get(c.id)!;
    const imp = IMPORTANCE_W[c.importance];
    const prereqsReady = (c.prereqs ?? []).every((p) => {
      const pm = mastery.get(p);
      return !pm || pm.practiced || pm.consulted;
    });
    return { c, m, imp, prereqsReady };
  });

  for (const { c, m, imp } of ranked) {
    if (m.openErrors > 0) {
      out.push({
        id: `err-${c.id}`,
        title: `Corregí errores en «${c.title}»`,
        reason: `${m.openErrors} error${m.openErrors > 1 ? 'es' : ''} reciente${m.openErrors > 1 ? 's' : ''} sin dos aciertos posteriores. Practicar ahora evita que el error se consolide.`,
        href: `#/practica?concepto=${c.id}`,
        minutes: 8,
        priority: (50 + 8 * m.openErrors) * (imp / 3) * prio(c.unit) * urgency,
      });
    }
  }

  for (const { c, m, imp } of ranked) {
    if (m.practiced && m.retention !== null && m.retention < 0.7 && m.openErrors === 0) {
      out.push({
        id: `ret-${c.id}`,
        title: `Repasá «${c.title}»`,
        reason: `Retención estimada ${Math.round(m.retention * 100)} %: practicaste hace ${Math.round((now - (m.lastPractice ?? now)) / DAY)} días. Recuperar ahora fortalece la memoria.`,
        href: `#/practica?concepto=${c.id}`,
        minutes: 6,
        priority: (40 + (0.7 - m.retention) * 60) * (imp / 3) * prio(c.unit) * urgency,
      });
    }
  }

  for (const { c, m, imp, prereqsReady } of ranked) {
    if (!m.practiced && prereqsReady) {
      out.push({
        id: `new-${c.id}`,
        title: m.consulted ? `Practicá «${c.title}»` : `Estudiá «${c.title}»`,
        reason: m.consulted
          ? 'Ya consultaste la explicación pero no hay práctica: sin recuperación activa no hay evidencia de aprendizaje.'
          : `Concepto ${c.importance}${(c.prereqs ?? []).length ? ' con prerrequisitos ya iniciados' : ' sin prerrequisitos'}.`,
        href: m.consulted ? `#/practica?concepto=${c.id}` : `#/concepto/${c.id}`,
        minutes: 10 + c.difficulty * 4,
        priority: (20 + imp * 6) * prio(c.unit) * (m.consulted ? 1.2 : 1),
      });
    }
  }

  for (const { c, m, imp } of ranked) {
    if (m.practiced && m.understood && m.applied === false) {
      out.push({
        id: `app-${c.id}`,
        title: `Aplicá «${c.title}» en casos`,
        reason: 'Comprendés el concepto pero no hay aciertos en preguntas de aplicación o análisis: practicá transferencia.',
        href: `#/practica?concepto=${c.id}&nivel=aplicar`,
        minutes: 8,
        priority: 30 * (imp / 3) * prio(c.unit),
      });
    }
  }

  if (daysToExam !== null && daysToExam >= 0 && daysToExam <= 10 && answers.length > 0) {
    out.push({
      id: 'simulacro',
      title: 'Hacé un simulacro de examen',
      reason: `Faltan ${daysToExam} día${daysToExam === 1 ? '' : 's'} para el examen: practicá en condiciones reales (tiempo limitado, sin retroalimentación inmediata).`,
      href: '#/examen?modo=examen',
      minutes: 30,
      priority: 60 + (10 - daysToExam) * 3,
    });
  }

  return out.sort((a, b) => b.priority - a.priority);
}
