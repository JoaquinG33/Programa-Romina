// Tipos del progreso del estudiante (lo que se persiste). Independientes de la asignatura.
import type { Bloom, Difficulty, QuestionType } from './types';

export type StudyMode = 'practica' | 'examen' | 'adaptativo' | 'diagnostico' | 'repaso';

/** Respuesta concreta del estudiante, según el tipo de pregunta. */
export type Given =
  | { t: 'choice'; choice: number }
  | { t: 'multi'; choices: number[] }
  | { t: 'tf'; value: boolean; justification?: string }
  | { t: 'cloze'; blanks: string[] }
  | { t: 'match'; mapping: number[] }
  | { t: 'order'; order: number[] }
  | { t: 'open'; text: string; rubric: boolean[] };

export type ErrorType = 'terminologia' | 'conceptual' | 'aplicacion' | 'secuencia' | 'incompleto' | 'apresurado';

interface EventBase {
  id?: number;
  /** epoch ms */
  at: number;
}
/** Consulta de una explicación (cuenta como «consultado», nunca como dominio). */
export interface ViewEvent extends EventBase {
  kind: 'view';
  concept: string;
  depth: 1 | 2 | 3;
}
export interface AnswerEvent extends EventBase {
  kind: 'answer';
  question: string;
  concepts: string[];
  unit: string;
  type: QuestionType;
  bloom: Bloom;
  difficulty: Difficulty;
  /** 0..1 (crédito parcial en selección múltiple, relacionar, ordenar, completar y desarrollo). */
  score: number;
  correct: boolean;
  ms: number;
  mode: StudyMode;
  given?: Given;
  errorType?: ErrorType;
  /** Respuesta con confianza declarada (metacognición): 1 baja, 2 media, 3 alta. */
  confidence?: 1 | 2 | 3;
}
export interface CardEvent extends EventBase {
  kind: 'card';
  card: string;
  concept: string;
  rating: 1 | 2 | 3 | 4;
}
export interface FeynmanEvent extends EventBase {
  kind: 'feynman';
  concept: string;
  /** 0..1 cobertura heurística o puntaje de la evaluación con IA. */
  score: number;
  ai: boolean;
}
export interface LabEvent extends EventBase {
  kind: 'lab';
  lab: string;
  concepts: string[];
  score: number;
}
export type StudyEvent = ViewEvent | AnswerEvent | CardEvent | FeynmanEvent | LabEvent;

/** Estado FSRS serializable de una tarjeta (fechas en ISO). */
export interface CardRecord {
  id: string;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string;
}

export interface ExamRecord {
  id: string;
  at: number;
  mode: StudyMode;
  config: ExamConfig;
  durationMs: number;
  items: { question: string; score: number; correct: boolean; ms: number; given?: Given }[];
}

export interface ExamConfig {
  units: string[];
  count: number;
  /** minutos; null = sin límite */
  duration: number | null;
  difficulty: 'mixta' | Difficulty;
  types: QuestionType[];
  mode: StudyMode;
  /** Solo conceptos con errores previos. */
  onlyErrors?: boolean;
  concepts?: string[];
}

export interface FeynmanRecord {
  id: string;
  concept: string;
  at: number;
  text: string;
  result: unknown;
}

export interface ErrorNote {
  question: string;
  note?: string;
  /** Tipo de error asignado por el estudiante (prevalece sobre el automático). */
  type?: ErrorType;
}

export interface PlanSettings {
  examDate: string | null; // YYYY-MM-DD
  dailyMinutes: number;
  priorityUnits: string[];
  restDays: number[]; // 0 = domingo
  goal: string;
}

export interface Prefs {
  theme: 'system' | 'light' | 'dark';
  fontScale: number;
  reducedMotion: 'system' | 'reduce' | 'no-preference';
  voiceURI: string | null;
  speechRate: number;
  /** Nivel de profundidad por defecto en la biblioteca de explicaciones. */
  depth: 1 | 2 | 3;
  showProvenance: boolean;
  /** Modelo para las funciones opcionales con IA. */
  aiModel: string;
}

export const DEFAULT_PREFS: Prefs = {
  theme: 'system',
  fontScale: 1,
  reducedMotion: 'system',
  voiceURI: null,
  speechRate: 1,
  depth: 2,
  showProvenance: true,
  aiModel: 'claude-opus-5-5',
};

export const DEFAULT_PLAN: PlanSettings = {
  examDate: null,
  dailyMinutes: 45,
  priorityUnits: [],
  restDays: [],
  goal: '',
};
