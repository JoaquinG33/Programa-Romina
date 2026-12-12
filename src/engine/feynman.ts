import type { Concept } from '../core/types';
import type { Registry } from '../core/registry';
import { mentions, norm, plain } from '../core/text';

// Evaluación heurística (sin IA) de una explicación tipo Feynman.
// Mide solo lo que puede medirse de forma fiable con texto: cobertura de ideas clave, relaciones con otros conceptos,
// presencia de ejemplos y conectores causales. La precisión y las contradicciones NO se evalúan automáticamente:
// se ofrece una lista de errores comunes para autorrevisión, o la evaluación con IA si el estudiante la configuró.
// No se penaliza el estilo ni la redacción.

export type CriterionStatus = 'bien' | 'parcial' | 'falta' | 'no-evaluado';
export interface Criterion {
  key: 'completitud' | 'relaciones' | 'ejemplos' | 'coherencia' | 'claridad' | 'precision' | 'contradicciones';
  label: string;
  status: CriterionStatus;
  detail: string;
}
export interface FeynmanHeuristic {
  method: 'heuristico';
  coverage: number;
  found: string[];
  missing: string[];
  relatedFound: string[];
  criteria: Criterion[];
  /** Errores comunes del concepto para que el estudiante verifique si los cometió. */
  selfCheck: string[];
  words: number;
}

const CAUSAL = ['porque', 'ya que', 'por lo tanto', 'por eso', 'entonces', 'de modo que', 'debido a', 'esto permite', 'lo que', 'asi', 'en cambio', 'mientras que', 'a diferencia'];
const EXAMPLE = /(por ejemplo|p\. ?ej|como en|como el|como la|un ejemplo|caso de|ejemplo)/i;

export function evaluateFeynman(reg: Registry, concept: Concept, text: string): FeynmanHeuristic {
  const t = text.trim();
  const words = t ? t.split(/\s+/).length : 0;
  const ideas = concept.keyIdeas ?? [];
  const found = ideas.filter((k) => mentions(t, k));
  const missing = ideas.filter((k) => !found.includes(k));
  const coverage = ideas.length ? found.length / ideas.length : 0;

  const relatedIds = [...(concept.related ?? []), ...(concept.prereqs ?? [])];
  const relatedFound = relatedIds
    .map((id) => reg.conceptById.get(id))
    .filter((c): c is Concept => !!c)
    .filter((c) => (c.keyIdeas ?? []).some((k) => !ideas.includes(k) && mentions(t, k)) || mentions(t, c.title))
    .map((c) => c.title);

  const n = norm(t);
  const causal = CAUSAL.filter((c) => n.includes(c)).length;
  const exampleText = plain(concept.examples?.text ?? '') + ' ' + concept.general.map((b) => plain(b.text)).join(' ');
  const genera = Array.from(new Set((exampleText.match(/\b[A-Z][a-z]{3,}\b/g) ?? []).filter((g) => /[a-z]{4,}/.test(g))));
  const namesExample = genera.some((g) => new RegExp(`\\b${g}\\b`).test(t));
  const hasExample = EXAMPLE.test(t) || namesExample;
  const sentences = t.split(/[.!?]+\s/).filter((s) => s.trim().length > 0);
  const avgLen = sentences.length ? words / sentences.length : 0;

  const criteria: Criterion[] = [
    {
      key: 'completitud',
      label: 'Completitud',
      status: coverage >= 0.6 ? 'bien' : coverage >= 0.3 ? 'parcial' : 'falta',
      detail: ideas.length ? `Mencionás ${found.length} de ${ideas.length} ideas clave esperables.` : 'Este concepto no tiene ideas clave cargadas.',
    },
    {
      key: 'relaciones',
      label: 'Relaciones',
      status: relatedFound.length >= 2 ? 'bien' : relatedFound.length === 1 ? 'parcial' : relatedIds.length ? 'falta' : 'no-evaluado',
      detail: relatedFound.length ? `Conectás con: ${relatedFound.join(', ')}.` : 'No se detectan vínculos con conceptos relacionados o previos.',
    },
    {
      key: 'ejemplos',
      label: 'Ejemplos',
      status: hasExample ? 'bien' : 'falta',
      detail: hasExample ? 'Incluís al menos un ejemplo.' : 'No se detecta un ejemplo concreto (organismo, situación o caso).',
    },
    {
      key: 'coherencia',
      label: 'Coherencia (indicador)',
      status: causal >= 2 ? 'bien' : causal === 1 ? 'parcial' : 'falta',
      detail: `Conectores causales o comparativos detectados: ${causal}. Explicar el «por qué» ayuda a no recitar definiciones.`,
    },
    {
      key: 'claridad',
      label: 'Claridad (indicador)',
      status: words < 40 ? 'parcial' : avgLen > 38 ? 'parcial' : 'bien',
      detail: words < 40 ? `Explicación breve (${words} palabras): ¿podrías desarrollarla para alguien que no conoce el tema?` : avgLen > 38 ? 'Oraciones muy largas: dividirlas facilita seguir el razonamiento.' : 'Extensión y longitud de oraciones adecuadas.',
    },
    {
      key: 'precision',
      label: 'Precisión',
      status: 'no-evaluado',
      detail: 'No se puede verificar automáticamente sin IA. Compará tu texto con la explicación de nivel 2 del concepto.',
    },
    {
      key: 'contradicciones',
      label: 'Contradicciones',
      status: 'no-evaluado',
      detail: 'No se detectan automáticamente. Revisá la lista de errores comunes de abajo.',
    },
  ];

  const selfCheck = plain(concept.misconceptions?.text ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return { method: 'heuristico', coverage, found, missing, relatedFound, criteria, selfCheck, words };
}
