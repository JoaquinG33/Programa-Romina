// Esquema del contenido académico. Independiente de la asignatura: cualquier materia nueva
// se agrega como un "SubjectPack" (ver src/subjects/<id>/index.ts) sin tocar el motor.

/** Nivel de respaldo de cada bloque de información (requisito de trazabilidad). */
export type Provenance =
  | 'fuente' // directamente respaldado por el material académico (con referencia)
  | 'elaboracion' // elaboración pedagógica derivada del material (analogías, síntesis)
  | 'complementaria' // información externa al material, señalada como tal
  | 'verificar'; // requiere verificación adicional (contradicciones, OCR dudoso, lagunas)

/** Referencia a un documento original. `page` es la página del PDF (1 = primera). */
export interface Ref {
  doc: string;
  page: number;
  /** Rango opcional hasta esta página del PDF. */
  to?: number;
  /** Figura, tabla o sección citada, p. ej. "Fig. 18.12". */
  loc?: string;
}

export type Bloom = 'recordar' | 'comprender' | 'aplicar' | 'analizar' | 'evaluar' | 'crear';
export type Difficulty = 1 | 2 | 3;
export type Importance = 'fundamental' | 'secundario' | 'complementario';

export interface Unit {
  id: string;
  code: string; // A–F según el programa
  title: string;
  short: string;
  summary: string;
  programItems: string[]; // líneas literales del programa (Contenido.pdf)
  color: string; // token de color de la unidad (CSS var)
  /** Brechas detectadas entre programa y material. */
  gaps?: string[];
}

/** Párrafo/sección con su procedencia. El texto usa un markdown mínimo: **negrita**, *itálica*, listas "- ", y [[término]] para enlazar el glosario. */
export interface Block {
  text: string;
  prov: Provenance;
  refs?: Ref[];
}

export interface Concept {
  id: string;
  unit: string;
  title: string;
  importance: Importance;
  difficulty: Difficulty;
  prereqs?: string[]; // ids de conceptos previos
  related?: string[];
  /** Nivel 1 — repaso rápido (≈1 min). */
  quick: Block;
  /** Definición académica. */
  definition?: Block;
  /** Explicación en lenguaje sencillo. */
  plain?: Block;
  /** Nivel 2 — comprensión general (≈5 min). */
  general: Block[];
  /** Nivel 3 — estudio profundo. */
  deep?: Block[];
  examples?: Block;
  analogy?: Block;
  applications?: Block;
  misconceptions?: Block;
  checks?: string[]; // preguntas de comprensión (autoexplicación)
  visuals?: string[]; // ids de recursos visuales
  animations?: string[]; // ids de animaciones
  labs?: string[]; // ids de laboratorios
  keyIdeas?: string[]; // ideas clave para evaluar explicaciones Feynman (términos/afirmaciones esperables)
}

export interface GlossaryTerm {
  id: string;
  term: string;
  def: string;
  unit?: string;
  synonyms?: string[];
  related?: string[]; // ids de otros términos
  contrast?: string; // diferencia con términos similares
  example?: string;
  prov: Provenance;
  refs: Ref[];
}

export type QuestionType =
  | 'mcq' // opción múltiple (una correcta)
  | 'multi' // selección múltiple
  | 'tf' // verdadero/falso con justificación
  | 'cloze' // completar espacios
  | 'match' // relacionar
  | 'order' // ordenar secuencia
  | 'error' // identificar el error
  | 'diagram' // interpretar diagrama
  | 'open' // desarrollo
  | 'case'; // caso práctico (opción múltiple con escenario)

export interface Option {
  text: string;
  /** Por qué esta alternativa es correcta o incorrecta. */
  why: string;
}

interface QBase {
  id: string;
  unit: string;
  concepts: string[];
  bloom: Bloom;
  difficulty: Difficulty;
  competency?: 'clasificacion' | 'morfologia' | 'ambiente-funcion' | 'ciclos' | 'importancia';
  prompt: string;
  /** Razonamiento esperado (retroalimentación elaborada). */
  reasoning: string;
  refs: Ref[];
  prov?: Provenance;
  /** id de visual a mostrar junto al enunciado (preguntas de diagrama). */
  visual?: string;
}

export interface QChoice extends QBase {
  type: 'mcq' | 'case' | 'diagram' | 'error';
  options: Option[];
  answer: number;
}
export interface QMulti extends QBase {
  type: 'multi';
  options: Option[];
  answers: number[];
}
export interface QTF extends QBase {
  type: 'tf';
  answer: boolean;
  /** Justificación modelo. */
  justification: string;
}
export interface QCloze extends QBase {
  type: 'cloze';
  /** Texto con huecos marcados como {{respuesta|alternativa aceptada}}. */
  text: string;
}
export interface QMatch extends QBase {
  type: 'match';
  pairs: [string, string][];
}
export interface QOrder extends QBase {
  type: 'order';
  items: string[]; // en orden correcto
}
export interface QOpen extends QBase {
  type: 'open';
  model: string; // respuesta modelo
  rubric: string[]; // criterios a verificar (autoevaluación)
}

export type Question = QChoice | QMulti | QTF | QCloze | QMatch | QOrder | QOpen;

export type CardKind = 'definicion' | 'concepto' | 'procedimiento' | 'diferencia' | 'ejemplo' | 'imagen' | 'aplicacion' | 'ciclo';

export interface Flashcard {
  id: string;
  unit: string;
  concept: string;
  kind: CardKind;
  front: string;
  back: string;
  visual?: string;
  refs: Ref[];
}

export interface VisualResource {
  id: string;
  unit: string;
  title: string;
  kind: 'diagrama' | 'tabla' | 'esquema' | 'comparacion' | 'linea-temporal' | 'mapa' | 'ilustracion' | 'infografia';
  description: string;
  concepts: string[];
  refs: Ref[];
  prov: Provenance;
  /** Simplificaciones pedagógicas y advertencias de escala (se muestran junto a las referencias). */
  simplifications?: string;
}

export interface Contradiction {
  id: string;
  topic: string;
  detail: string;
  refs: Ref[];
  resolution: string;
}

export interface SourceDoc {
  id: string;
  file: string;
  short: string;
  title: string;
  printedOffset: number | null;
  scanned?: boolean;
  /** Texto obtenido por OCR (confianza media): las citas requieren verificación visual. */
  ocr?: boolean;
}

export interface UnitPack {
  unit: Unit;
  concepts: Concept[];
  questions: Question[];
  flashcards: Flashcard[];
  glossary: GlossaryTerm[];
  contradictions?: Contradiction[];
}

export interface SubjectPack {
  id: string;
  title: string;
  institution?: string;
  competencies: string[];
  sources: SourceDoc[];
  units: UnitPack[];
  visuals: VisualResource[];
  cycles: LifeCycle[];
}

/** Etapa de un ciclo de vida (base de animaciones y del laboratorio de ciclos). */
export type Ploidy = 'n' | '2n' | '3n' | 'n+n';
export interface CycleStage {
  id: string;
  label: string;
  ploidy: Ploidy;
  /** Subtítulo breve de la etapa (se muestra como subtítulo de la animación). */
  caption: string;
  /** Proceso que ocurre al llegar a esta etapa desde la anterior. */
  event?: 'meiosis' | 'fecundacion' | 'plasmogamia' | 'cariogamia' | 'germinacion' | 'mitosis' | 'liberacion';
  /** Generación pluricelular a la que pertenece la etapa (si corresponde). */
  generation?: 'gametofito' | 'esporofito' | 'dicariofito' | 'unicelular';
  /** Etapas de las que deriva cuando no es solo la anterior de la lista (ciclos con ramas que convergen). */
  from?: string[];
  /** Rama del ciclo en plantas heterospóricas: vía masculina (micro) o femenina (mega). */
  lane?: 'micro' | 'mega';
}
export interface LifeCycle {
  id: string;
  unit: string;
  title: string;
  organism: string;
  /** Tipo de ciclo, p. ej. "haplóntico", "haplodiplóntico heteromorfo". */
  kind: string;
  summary: string;
  stages: CycleStage[];
  concepts: string[];
  refs: Ref[];
  prov: Provenance;
  /** Simplificaciones pedagógicas declaradas (qué se omite o se resume). */
  simplifications?: string;
}
