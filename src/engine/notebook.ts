import type { AnswerEvent, ErrorType } from '../core/progress';
import { DAY } from '../core/text';

// Cuaderno de errores: agrupa respuestas incorrectas por pregunta y decide su estado.

export type ErrorStatus = 'recurrente' | 'abierto' | 'superado';

export interface NotebookEntry {
  question: string;
  errors: AnswerEvent[];
  last: AnswerEvent;
  status: ErrorStatus;
  type: ErrorType;
  autoType: ErrorType;
}

/**
 * - superado: tras el último error hubo ≥ 2 aciertos del mismo concepto en días distintos;
 * - recurrente: la pregunta se falló ≥ 2 veces o el concepto acumula ≥ 3 errores;
 * - abierto: el resto.
 */
export function buildNotebook(answers: AnswerEvent[], notes: Map<string, { type?: ErrorType; note?: string }>): NotebookEntry[] {
  const byQ = new Map<string, AnswerEvent[]>();
  for (const a of answers) if (!a.correct) byQ.set(a.question, [...(byQ.get(a.question) ?? []), a]);
  const conceptErrors = new Map<string, number>();
  for (const a of answers) if (!a.correct) for (const c of a.concepts) conceptErrors.set(c, (conceptErrors.get(c) ?? 0) + 1);
  const out: NotebookEntry[] = [];
  for (const [question, errs] of byQ) {
    const last = errs[errs.length - 1];
    const later = answers.filter((a) => a.at > last.at && a.correct && a.concepts.some((c) => last.concepts.includes(c)));
    const days = new Set(later.map((a) => Math.floor(a.at / DAY)));
    const status: ErrorStatus = later.length >= 2 && days.size >= 2 ? 'superado' : errs.length >= 2 || last.concepts.some((c) => (conceptErrors.get(c) ?? 0) >= 3) ? 'recurrente' : 'abierto';
    const autoType = last.errorType ?? 'conceptual';
    out.push({ question, errors: errs, last, status, autoType, type: notes.get(question)?.type ?? autoType });
  }
  const rank = { recurrente: 0, abierto: 1, superado: 2 };
  return out.sort((a, b) => rank[a.status] - rank[b.status] || b.last.at - a.last.at);
}

