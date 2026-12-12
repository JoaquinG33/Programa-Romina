import type { Concept } from '../core/types';
import type { PlanSettings } from '../core/progress';
import type { Registry } from '../core/registry';
import type { ConceptMastery } from './mastery';
import { IMPORTANCE_W } from './mastery';
import { DAY } from '../core/text';

export type BlockKind = 'aprender' | 'practicar' | 'tarjetas' | 'repasar' | 'simulacro';
export interface PlanBlock {
  kind: BlockKind;
  minutes: number;
  label: string;
  concepts: string[];
}
export interface PlanDay {
  date: string; // YYYY-MM-DD
  rest: boolean;
  blocks: PlanBlock[];
}
export interface StudyPlan {
  days: PlanDay[];
  /** Minutos estimados para aprender lo pendiente y minutos disponibles para ello. */
  needed: number;
  available: number;
  warnings: string[];
  /** Conceptos que no entran en el tiempo disponible (se omiten los menos importantes primero). */
  dropped: string[];
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Minutos estimados para estudiar un concepto por primera vez (lectura nivel 2–3 + práctica inicial). */
export const learnMinutes = (c: Concept) => 8 + c.difficulty * 7 + (c.importance === 'fundamental' ? 5 : 0);

/**
 * Plan de estudio adaptativo. Se recalcula cada vez que se abre con el dominio actual:
 * lo ya consolidado sale del plan y lo débil vuelve a entrar.
 * Fases: aprendizaje (≈ 70 % de los días hábiles) con práctica intercalada de lo ya visto;
 * consolidación (resto) con repaso de lo débil y simulacros; el día previo, repaso ligero.
 */
export function buildPlan(reg: Registry, s: PlanSettings, mastery: Map<string, ConceptMastery>, today = new Date()): StudyPlan {
  const warnings: string[] = [];
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = s.examDate ? new Date(s.examDate + 'T00:00:00') : new Date(start.getTime() + 28 * DAY);
  if (!s.examDate) warnings.push('Sin fecha de examen: se muestra un plan de 4 semanas.');
  const totalDays = Math.round((end.getTime() - start.getTime()) / DAY);
  if (totalDays <= 0) return { days: [], needed: 0, available: 0, warnings: ['La fecha de examen ya pasó o es hoy.'], dropped: [] };

  const days: PlanDay[] = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getTime() + i * DAY);
    days.push({ date: iso(d), rest: s.restDays.includes(d.getDay()), blocks: [] });
  }
  const study = days.filter((d) => !d.rest);
  if (!study.length) return { days, needed: 0, available: 0, warnings: ['Todos los días están marcados como descanso.'], dropped: [] };

  // Pendientes: lo que no está consolidado. Unidades prioritarias primero, respetando prerrequisitos.
  const order = reg.topoOrder();
  const unitRank = (u: string) => (s.priorityUnits.includes(u) ? 0 : 1);
  const pending = order
    .filter((c) => {
      const m = mastery.get(c.id);
      return !m || (m.level !== 'consolidado' && m.level !== 'dominado');
    })
    .map((c, i) => ({ c, i }))
    .sort((a, b) => unitRank(a.c.unit) - unitRank(b.c.unit) || a.i - b.i)
    .map((x) => x.c)
    .filter((c) => !mastery.get(c.id)?.understood);
  const toReview = order.filter((c) => mastery.get(c.id)?.understood && mastery.get(c.id)?.level !== 'dominado');

  const learnDays = study.length >= 4 ? Math.max(1, Math.floor(study.length * 0.7)) : study.length;
  const learnBudget = learnDays * s.dailyMinutes * 0.6;
  let needed = pending.reduce((t, c) => t + learnMinutes(c), 0);
  const dropped: string[] = [];
  let queue = pending.slice();
  if (needed > learnBudget) {
    warnings.push(`El tiempo no alcanza: aprender lo pendiente requiere ≈ ${Math.round(needed / 60)} h y hay ≈ ${Math.round(learnBudget / 60)} h para eso. Se priorizan los conceptos fundamentales.`);
    const byImp = queue.slice().sort((a, b) => IMPORTANCE_W[a.importance] - IMPORTANCE_W[b.importance]);
    let t = needed;
    for (const c of byImp) {
      if (t <= learnBudget) break;
      if (c.importance === 'fundamental') continue;
      dropped.push(c.id);
      t -= learnMinutes(c);
    }
    queue = queue.filter((c) => !dropped.includes(c.id));
    if (t > learnBudget) warnings.push('Aun con solo los fundamentales no alcanza: considerá aumentar el tiempo diario o reducir días de descanso.');
  }
  needed = pending.reduce((t, c) => t + learnMinutes(c), 0);

  const learned: string[] = toReview.map((c) => c.id);
  study.forEach((day, idx) => {
    // Si al terminar la fase de aprendizaje quedan conceptos (el reparto diario no es exacto), siguen en los días siguientes.
    const isLearn = idx < learnDays || queue.length > 0;
    const isLast = idx === study.length - 1 && study.length > 1;
    const total = s.dailyMinutes;
    if (isLast) {
      day.blocks.push({ kind: 'tarjetas', minutes: Math.round(total * 0.4), label: 'Tarjetas vencidas (sin contenido nuevo)', concepts: [] });
      day.blocks.push({ kind: 'repasar', minutes: Math.round(total * 0.6), label: 'Repaso rápido de ideas clave y errores frecuentes', concepts: weakest(learned, mastery, 6) });
      return;
    }
    if (isLearn && queue.length) {
      let budget = total * 0.6;
      const today: string[] = [];
      while (queue.length && (budget >= learnMinutes(queue[0]) * 0.7 || today.length === 0)) {
        const c = queue.shift()!;
        budget -= learnMinutes(c);
        today.push(c.id);
      }
      day.blocks.push({ kind: 'aprender', minutes: Math.round(total * 0.6), label: 'Estudiar y practicar por primera vez', concepts: today });
      day.blocks.push({ kind: 'tarjetas', minutes: Math.round(total * 0.15), label: 'Tarjetas vencidas', concepts: [] });
      if (learned.length) day.blocks.push({ kind: 'practicar', minutes: Math.round(total * 0.25), label: 'Práctica intercalada de lo ya visto', concepts: weakest(learned, mastery, 4, idx) });
      else day.blocks[0].minutes += Math.round(total * 0.25);
      learned.push(...today);
      return;
    }
    const simulacro = (study.length - idx) % 3 === 2 && learned.length > 0;
    day.blocks.push({ kind: 'tarjetas', minutes: Math.round(total * 0.2), label: 'Tarjetas vencidas', concepts: [] });
    if (simulacro) day.blocks.push({ kind: 'simulacro', minutes: Math.round(total * 0.8), label: 'Simulacro de examen y análisis del informe', concepts: [] });
    else day.blocks.push({ kind: 'repasar', minutes: Math.round(total * 0.8), label: 'Repaso de conceptos débiles y cuaderno de errores', concepts: weakest(learned, mastery, 5, idx) });
  });
  if (queue.length) warnings.push(`${queue.length} concepto(s) no entraron en la fase de aprendizaje.`);
  return { days, needed, available: study.length * s.dailyMinutes, warnings, dropped };
}

function weakest(ids: string[], m: Map<string, ConceptMastery>, k: number, rot = 0): string[] {
  const sorted = ids.slice().sort((a, b) => (m.get(a)?.score ?? 0) - (m.get(b)?.score ?? 0));
  // rotación para no repetir siempre los mismos en días consecutivos
  const pool = sorted.slice(0, Math.max(k * 2, k));
  const off = pool.length ? (rot * k) % pool.length : 0;
  return [...pool.slice(off), ...pool.slice(0, off)].slice(0, k);
}
