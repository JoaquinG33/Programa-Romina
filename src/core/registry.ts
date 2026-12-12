import type { Concept, Flashcard, GlossaryTerm, LifeCycle, Question, Ref, SourceDoc, SubjectPack, Unit, UnitPack, VisualResource, Contradiction } from './types';
import { norm } from './text';

/** Índices de solo lectura sobre un SubjectPack. Toda la UI y el motor consultan el contenido a través de esta clase. */
export class Registry {
  readonly pack: SubjectPack;
  readonly units: Unit[];
  readonly concepts: Concept[];
  readonly questions: Question[];
  readonly cards: Flashcard[];
  readonly glossary: GlossaryTerm[];
  readonly contradictions: (Contradiction & { unit: string })[];
  readonly unitById = new Map<string, Unit>();
  readonly unitPackById = new Map<string, UnitPack>();
  readonly conceptById = new Map<string, Concept>();
  readonly questionById = new Map<string, Question>();
  readonly cardById = new Map<string, Flashcard>();
  readonly termById = new Map<string, GlossaryTerm>();
  readonly termByName = new Map<string, GlossaryTerm>();
  readonly visualById = new Map<string, VisualResource>();
  readonly cycleById = new Map<string, LifeCycle>();
  readonly sourceById = new Map<string, SourceDoc>();
  readonly questionsByConcept = new Map<string, Question[]>();
  readonly cardsByConcept = new Map<string, Flashcard[]>();
  readonly conceptsByUnit = new Map<string, Concept[]>();
  /** Conceptos que tienen a este como prerrequisito. */
  readonly dependents = new Map<string, string[]>();

  constructor(pack: SubjectPack) {
    this.pack = pack;
    this.units = pack.units.map((u) => u.unit);
    this.concepts = pack.units.flatMap((u) => u.concepts);
    this.questions = pack.units.flatMap((u) => u.questions);
    this.cards = pack.units.flatMap((u) => u.flashcards);
    this.glossary = pack.units.flatMap((u) => u.glossary.map((g) => ({ ...g, unit: g.unit ?? u.unit.id })));
    this.contradictions = pack.units.flatMap((u) => (u.contradictions ?? []).map((c) => ({ ...c, unit: u.unit.id })));
    for (const u of pack.units) {
      this.unitById.set(u.unit.id, u.unit);
      this.unitPackById.set(u.unit.id, u);
      this.conceptsByUnit.set(u.unit.id, u.concepts);
    }
    for (const c of this.concepts) this.conceptById.set(c.id, c);
    for (const q of this.questions) {
      this.questionById.set(q.id, q);
      for (const c of q.concepts) push(this.questionsByConcept, c, q);
    }
    for (const f of this.cards) {
      this.cardById.set(f.id, f);
      push(this.cardsByConcept, f.concept, f);
    }
    for (const g of this.glossary) {
      this.termById.set(g.id, g);
      this.termByName.set(norm(g.term), g);
      for (const s of g.synonyms ?? []) if (!this.termByName.has(norm(s))) this.termByName.set(norm(s), g);
    }
    for (const v of pack.visuals) this.visualById.set(v.id, v);
    for (const c of pack.cycles) this.cycleById.set(c.id, c);
    for (const s of pack.sources) this.sourceById.set(s.id, s);
    for (const c of this.concepts) for (const p of c.prereqs ?? []) push(this.dependents, p, c.id);
  }

  unitOf(conceptId: string): Unit | undefined {
    const c = this.conceptById.get(conceptId);
    return c ? this.unitById.get(c.unit) : undefined;
  }

  /** Página impresa (la del libro) a partir de la página del PDF, si se conoce el desfase. */
  printedPage(ref: Ref): number | null {
    const s = this.sourceById.get(ref.doc);
    if (!s || s.printedOffset === null) return null;
    return ref.page + s.printedOffset;
  }

  /** Etiqueta legible de una referencia, p. ej. «Nabors cap. 18, p. 447 (PDF 13) · Fig. 18.12». */
  refLabel(ref: Ref): string {
    const s = this.sourceById.get(ref.doc);
    const name = s?.short ?? ref.doc;
    const printed = this.printedPage(ref);
    const toPrinted = ref.to && s && s.printedOffset !== null ? ref.to + s.printedOffset : ref.to;
    const pages = printed !== null ? `p. ${printed}${toPrinted ? `–${toPrinted}` : ''} (PDF ${ref.page}${ref.to ? `–${ref.to}` : ''})` : `PDF p. ${ref.page}${ref.to ? `–${ref.to}` : ''}`;
    return `${name}, ${pages}${ref.loc ? ` · ${ref.loc}` : ''}`;
  }

  /** Orden topológico de conceptos (prerrequisitos primero), estable respecto del orden del programa. */
  topoOrder(ids?: string[]): Concept[] {
    const pool = new Set(ids ?? this.concepts.map((c) => c.id));
    const out: Concept[] = [];
    const seen = new Set<string>();
    const visit = (id: string, stack: Set<string>) => {
      if (seen.has(id) || !pool.has(id) || stack.has(id)) return;
      stack.add(id);
      for (const p of this.conceptById.get(id)?.prereqs ?? []) visit(p, stack);
      stack.delete(id);
      seen.add(id);
      const c = this.conceptById.get(id);
      if (c) out.push(c);
    };
    for (const c of this.concepts) visit(c.id, new Set());
    return out;
  }
}

function push<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}
