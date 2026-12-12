import type { Question, QCloze } from '../core/types';
import type { ErrorType, Given } from '../core/progress';
import { matchesAnswer } from '../core/text';

export interface GradeResult {
  score: number;
  correct: boolean;
  /** Detalle por ítem (huecos, pares, posiciones, opciones) para mostrar la corrección. */
  detail: boolean[];
}

/** Huecos de una pregunta de completar: {{respuesta|alternativa}}. */
export function clozeParts(q: QCloze): { pieces: string[]; answers: string[][] } {
  const pieces: string[] = [];
  const answers: string[][] = [];
  const re = /\{\{([^}]+)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(q.text))) {
    pieces.push(q.text.slice(last, m.index));
    answers.push(m[1].split('|').map((s) => s.trim()));
    last = m.index + m[0].length;
  }
  pieces.push(q.text.slice(last));
  return { pieces, answers };
}

/** Longitud de la subsecuencia creciente más larga: mide cuánto del orden relativo es correcto. */
function lis(a: number[]): number {
  const tails: number[] = [];
  for (const x of a) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

export function grade(q: Question, g: Given): GradeResult {
  switch (q.type) {
    case 'mcq':
    case 'case':
    case 'diagram':
    case 'error': {
      const ok = g.t === 'choice' && g.choice === q.answer;
      return { score: ok ? 1 : 0, correct: ok, detail: q.options.map((_, i) => i === q.answer) };
    }
    case 'multi': {
      const chosen = new Set(g.t === 'multi' ? g.choices : []);
      const right = new Set(q.answers);
      let hits = 0;
      let wrong = 0;
      chosen.forEach((c) => (right.has(c) ? hits++ : wrong++));
      const score = Math.max(0, (hits - wrong) / right.size);
      const correct = hits === right.size && wrong === 0;
      return { score: correct ? 1 : score, correct, detail: q.options.map((_, i) => right.has(i) === chosen.has(i)) };
    }
    case 'tf': {
      const ok = g.t === 'tf' && g.value === q.answer;
      return { score: ok ? 1 : 0, correct: ok, detail: [ok] };
    }
    case 'cloze': {
      const { answers } = clozeParts(q);
      const blanks = g.t === 'cloze' ? g.blanks : [];
      const detail = answers.map((acc, i) => matchesAnswer(blanks[i] ?? '', acc));
      const score = detail.filter(Boolean).length / Math.max(1, detail.length);
      return { score, correct: score === 1, detail };
    }
    case 'match': {
      const mapping = g.t === 'match' ? g.mapping : [];
      const detail = q.pairs.map((_, i) => mapping[i] === i);
      const score = detail.filter(Boolean).length / q.pairs.length;
      return { score, correct: score === 1, detail };
    }
    case 'order': {
      const order = g.t === 'order' ? g.order : [];
      const detail = q.items.map((_, i) => order[i] === i);
      const correct = detail.every(Boolean) && order.length === q.items.length;
      const score = correct ? 1 : Math.max(0, (lis(order) - 1) / (q.items.length - 1));
      return { score, correct, detail };
    }
    case 'open': {
      const rub = g.t === 'open' ? g.rubric : [];
      const detail = q.rubric.map((_, i) => !!rub[i]);
      const score = detail.filter(Boolean).length / Math.max(1, q.rubric.length);
      return { score, correct: score >= 0.75, detail };
    }
  }
}

/** Clasificación automática del tipo de error (el estudiante puede corregirla en el cuaderno de errores). */
export function classifyError(q: Question, r: GradeResult, ms: number): ErrorType | undefined {
  if (r.correct) return undefined;
  if (ms > 0 && ms < 5000 && q.difficulty >= 2 && q.type !== 'tf') return 'apresurado';
  if ((q.type === 'multi' || q.type === 'open' || q.type === 'cloze' || q.type === 'match') && r.score >= 0.5) return 'incompleto';
  if (q.type === 'order') return 'secuencia';
  if (q.type === 'case' || q.type === 'diagram' || q.bloom === 'aplicar' || q.bloom === 'analizar' || q.bloom === 'evaluar' || q.bloom === 'crear') return 'aplicacion';
  if (q.type === 'match' || q.type === 'cloze' || q.bloom === 'recordar') return 'terminologia';
  return 'conceptual';
}

export const ERROR_INFO: Record<ErrorType, { label: string; advice: string }> = {
  terminologia: { label: 'Terminología o memoria', advice: 'Repasá las definiciones con tarjetas y el glosario; contrastá los términos que se parecen.' },
  conceptual: { label: 'Comprensión del concepto', advice: 'Releé la explicación en nivel 2 o 3 y explicala con tus palabras (método Feynman).' },
  aplicacion: { label: 'Aplicación o transferencia', advice: 'Resolvé casos y diagramas del mismo concepto; identificá qué dato del enunciado define la respuesta.' },
  secuencia: { label: 'Secuencia o proceso', advice: 'Recorré la animación del ciclo paso a paso y reconstruí el orden sin mirar.' },
  incompleto: { label: 'Respuesta incompleta', advice: 'Acertaste una parte: revisá qué elementos faltaron o sobraron.' },
  apresurado: { label: 'Lectura apresurada', advice: 'Respondiste muy rápido una pregunta de dificultad media o alta: leé el enunciado completo y las palabras «no», «siempre», «solo».' },
};
