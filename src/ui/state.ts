import { useEffect, useState } from 'preact/hooks';
import type { Question } from '../core/types';
import { Registry } from '../core/registry';
import type { AnswerEvent, CardRecord, ErrorNote, ExamRecord, FeynmanRecord, Given, PlanSettings, Prefs, StudyEvent, StudyMode } from '../core/progress';
import { DEFAULT_PLAN, DEFAULT_PREFS } from '../core/progress';
import { openStore, exportProgress, validateImport, type Store, type ExportFile } from '../persistence/db';
import { computeAll, type ConceptMastery } from '../engine/mastery';
import { grade, classifyError, type GradeResult } from '../engine/grading';
import { newRecord, review, type UserRating } from '../engine/srs';
import { botanica } from '../subjects/botanica';

// Estado global de la aplicación: contenido (solo lectura) + progreso (persistido).
// Patrón simple de observable: los componentes se suscriben con useApp() y se re-renderizan ante cambios.

export const reg = new Registry(botanica);

interface AppData {
  ready: boolean;
  persistent: boolean;
  storageError?: string;
  events: StudyEvent[];
  cards: Map<string, CardRecord>;
  exams: ExamRecord[];
  feynman: FeynmanRecord[];
  notes: Map<string, ErrorNote>;
  plan: PlanSettings;
  prefs: Prefs;
  /** Clave de API solo en memoria (si el estudiante no eligió recordarla). */
  apiKey: string | null;
  apiKeyRemembered: boolean;
  version: number;
}

class App {
  store!: Store;
  data: AppData = {
    ready: false,
    persistent: false,
    events: [],
    cards: new Map(),
    exams: [],
    feynman: [],
    notes: new Map(),
    plan: DEFAULT_PLAN,
    prefs: loadPrefsSync(),
    apiKey: null,
    apiKeyRemembered: false,
    version: 0,
  };
  private listeners = new Set<() => void>();
  private masteryCache: { v: number; day: number; m: Map<string, ConceptMastery> } | null = null;

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    this.data = { ...this.data, version: this.data.version + 1 };
    this.listeners.forEach((l) => l());
  }

  async init(storeName?: string) {
    const { store, error } = await openStore(storeName);
    this.store = store;
    try {
      const [events, cards, exams, feynman, notes, plan, prefs, key] = await Promise.all([
        store.allEvents(),
        store.allCards(),
        store.allExams(),
        store.allFeynman(),
        store.allNotes(),
        store.getKV<PlanSettings>('plan'),
        store.getKV<Prefs>('prefs'),
        store.getSecret('anthropic-api-key'),
      ]);
      Object.assign(this.data, {
        events: events.sort((a, b) => a.at - b.at),
        cards: new Map(cards.map((c) => [c.id, c])),
        exams: exams.sort((a, b) => b.at - a.at),
        feynman: feynman.sort((a, b) => b.at - a.at),
        notes: new Map(notes.map((n) => [n.question, n])),
        plan: { ...DEFAULT_PLAN, ...(plan ?? {}) },
        prefs: { ...DEFAULT_PREFS, ...(prefs ?? this.data.prefs) },
        apiKey: key ?? null,
        apiKeyRemembered: !!key,
      });
    } catch (e) {
      this.data.storageError = `No se pudo leer el progreso guardado: ${e instanceof Error ? e.message : String(e)}. Podés restaurar un respaldo desde Ajustes.`;
    }
    this.data.ready = true;
    this.data.persistent = store.persistent;
    if (error) this.data.storageError = `El almacenamiento local no está disponible (${error}). El progreso de esta sesión no se guardará: exportalo antes de cerrar.`;
    applyPrefs(this.data.prefs);
    this.emit();
  }

  /** Dominio por concepto (memoizado por versión del estado y día). */
  mastery(): Map<string, ConceptMastery> {
    const day = Math.floor(Date.now() / 3_600_000);
    if (!this.masteryCache || this.masteryCache.v !== this.data.version || this.masteryCache.day !== day) {
      this.masteryCache = { v: this.data.version, day, m: computeAll(reg, this.data.events, this.data.cards) };
    }
    return this.masteryCache.m;
  }

  answers(): AnswerEvent[] {
    return this.data.events.filter((e): e is AnswerEvent => e.kind === 'answer');
  }

  private async add(e: StudyEvent) {
    try {
      e.id = await this.store.addEvent(e);
    } catch (err) {
      this.data.storageError = `Error al guardar: ${err instanceof Error ? err.message : String(err)}`;
    }
    this.data.events = [...this.data.events, e];
  }

  async recordView(concept: string, depth: 1 | 2 | 3) {
    // una vista por concepto y nivel cada 30 min (evita inflar el registro)
    const recent = this.data.events.some((e) => e.kind === 'view' && e.concept === concept && e.depth === depth && Date.now() - e.at < 1_800_000);
    if (recent) return;
    await this.add({ kind: 'view', concept, depth, at: Date.now() });
    this.emit();
  }

  async recordAnswer(q: Question, given: Given, ms: number, mode: StudyMode, confidence?: 1 | 2 | 3): Promise<GradeResult & { event: AnswerEvent }> {
    const r = grade(q, given);
    const event: AnswerEvent = {
      kind: 'answer',
      question: q.id,
      concepts: q.concepts,
      unit: q.unit,
      type: q.type,
      bloom: q.bloom,
      difficulty: q.difficulty,
      score: r.score,
      correct: r.correct,
      ms,
      mode,
      given,
      at: Date.now(),
      ...(r.correct ? {} : { errorType: classifyError(q, r, ms) }),
      ...(confidence ? { confidence } : {}),
    };
    await this.add(event);
    this.emit();
    return { ...r, event };
  }

  async rateCard(cardId: string, rating: UserRating) {
    const card = reg.cardById.get(cardId);
    if (!card) return;
    const prev = this.data.cards.get(cardId) ?? newRecord(cardId);
    const next = review(prev, rating);
    await this.store.putCard(next).catch(() => undefined);
    this.data.cards = new Map(this.data.cards).set(cardId, next);
    await this.add({ kind: 'card', card: cardId, concept: card.concept, rating, at: Date.now() });
    this.emit();
  }

  async recordLab(lab: string, concepts: string[], score: number) {
    await this.add({ kind: 'lab', lab, concepts, score, at: Date.now() });
    this.emit();
  }

  async saveExam(e: ExamRecord) {
    await this.store.putExam(e).catch(() => undefined);
    this.data.exams = [e, ...this.data.exams.filter((x) => x.id !== e.id)];
    this.emit();
  }

  async saveFeynman(f: FeynmanRecord, score: number, ai: boolean) {
    await this.store.putFeynman(f).catch(() => undefined);
    this.data.feynman = [f, ...this.data.feynman.filter((x) => x.id !== f.id)];
    await this.add({ kind: 'feynman', concept: f.concept, score, ai, at: Date.now() });
    this.emit();
  }

  async saveNote(n: ErrorNote) {
    await this.store.putNote(n).catch(() => undefined);
    this.data.notes = new Map(this.data.notes).set(n.question, n);
    this.emit();
  }

  async setPlan(p: PlanSettings) {
    this.data.plan = p;
    await this.store.setKV('plan', p).catch(() => undefined);
    this.emit();
  }

  async setPrefs(p: Partial<Prefs>) {
    this.data.prefs = { ...this.data.prefs, ...p };
    localStorage.setItem('suite:prefs', JSON.stringify(this.data.prefs));
    applyPrefs(this.data.prefs);
    await this.store.setKV('prefs', this.data.prefs).catch(() => undefined);
    this.emit();
  }

  async setApiKey(key: string | null, remember: boolean) {
    this.data.apiKey = key;
    this.data.apiKeyRemembered = !!key && remember;
    await this.store.setSecret('anthropic-api-key', key && remember ? key : null).catch(() => undefined);
    this.emit();
  }

  exportData(): Promise<ExportFile> {
    return exportProgress(this.store, reg.pack.id);
  }

  /** Importa un respaldo validado. Antes guarda una copia del estado actual en memoria para poder deshacer. */
  async importData(raw: unknown): Promise<{ warnings: string[]; undo: () => Promise<void> }> {
    const known = { questions: new Set(reg.questionById.keys()), cards: new Set(reg.cardById.keys()), concepts: new Set(reg.conceptById.keys()) };
    const { data, warnings } = validateImport(raw, reg.pack.id, known);
    const backup = await this.exportData();
    await this.store.replaceAll(data);
    await this.init();
    return {
      warnings,
      undo: async () => {
        await this.store.replaceAll(backup.data);
        await this.init();
      },
    };
  }

  async resetAll() {
    await this.store.clearAll();
    await this.init();
  }
}

export const app = new App();

export function useApp(): AppData {
  const [, set] = useState(0);
  useEffect(() => {
    const off = app.subscribe(() => set((x) => x + 1));
    // Resincroniza: init() puede haber terminado antes de que este efecto se ejecutara.
    set((x) => x + 1);
    return off;
  }, []);
  return app.data;
}

function loadPrefsSync(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('suite:prefs') || '{}') };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function prefersReducedMotion(): boolean {
  const p = app.data.prefs.reducedMotion;
  if (p === 'reduce') return true;
  if (p === 'no-preference') return false;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyPrefs(p: Prefs) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const dark = p.theme === 'dark' || (p.theme === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.setProperty('--font-scale', String(p.fontScale));
  root.dataset.motion = prefersReducedMotionFrom(p) ? 'reduce' : 'full';
  root.classList.toggle('no-prov', !p.showProvenance);
}
function prefersReducedMotionFrom(p: Prefs) {
  if (p.reducedMotion === 'reduce') return true;
  if (p.reducedMotion === 'no-preference') return false;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
