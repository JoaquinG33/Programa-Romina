import { openDB, type IDBPDatabase } from 'idb';
import type { CardRecord, ErrorNote, ExamRecord, FeynmanRecord, StudyEvent } from '../core/progress';

// Persistencia local-first en IndexedDB.
// - Esquema versionado (DB_VERSION) con migraciones incrementales.
// - Si IndexedDB no está disponible (modo privado estricto, almacenamiento bloqueado o base dañada),
//   se usa un almacén en memoria y la UI avisa que el progreso no se guardará.
// - Las credenciales (clave de API) viven en un almacén aparte que NUNCA se exporta.

export const DB_NAME = 'suite-estudio';
export const DB_VERSION = 1;
export const EXPORT_FORMAT = 'suite-estudio/progreso';
export const EXPORT_VERSION = 1;

type KV = { key: string; value: unknown };

export interface Store {
  readonly persistent: boolean;
  addEvent(e: StudyEvent): Promise<number>;
  allEvents(): Promise<StudyEvent[]>;
  putCard(c: CardRecord): Promise<void>;
  allCards(): Promise<CardRecord[]>;
  putExam(e: ExamRecord): Promise<void>;
  allExams(): Promise<ExamRecord[]>;
  putFeynman(f: FeynmanRecord): Promise<void>;
  allFeynman(): Promise<FeynmanRecord[]>;
  putNote(n: ErrorNote): Promise<void>;
  allNotes(): Promise<ErrorNote[]>;
  getKV<T>(key: string): Promise<T | undefined>;
  setKV(key: string, value: unknown): Promise<void>;
  getSecret(key: string): Promise<string | undefined>;
  setSecret(key: string, value: string | null): Promise<void>;
  /** Reemplaza todo el progreso (importación). Atómico: o se aplica todo o nada. */
  replaceAll(data: ProgressData): Promise<void>;
  clearAll(): Promise<void>;
}

export interface ProgressData {
  events: StudyEvent[];
  cards: CardRecord[];
  exams: ExamRecord[];
  feynman: FeynmanRecord[];
  notes: ErrorNote[];
  kv: KV[];
}

const STORES = ['events', 'cards', 'exams', 'feynman', 'notes', 'kv'] as const;

async function openIdb(name: string): Promise<IDBPDatabase> {
  return openDB(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      // v0 → v1: esquema inicial. Futuras versiones: agregar bloques `if (oldVersion < N) {...}`.
      if (oldVersion < 1) {
        const ev = db.createObjectStore('events', { keyPath: 'id', autoIncrement: true });
        ev.createIndex('at', 'at');
        ev.createIndex('kind', 'kind');
        db.createObjectStore('cards', { keyPath: 'id' });
        db.createObjectStore('exams', { keyPath: 'id' });
        db.createObjectStore('feynman', { keyPath: 'id' });
        db.createObjectStore('notes', { keyPath: 'question' });
        db.createObjectStore('kv', { keyPath: 'key' });
        db.createObjectStore('secrets', { keyPath: 'key' });
      }
    },
    blocked() {
      console.warn('Otra pestaña mantiene abierta una versión anterior de la base de datos.');
    },
  });
}

class IdbStore implements Store {
  readonly persistent = true;
  constructor(private db: IDBPDatabase) {}
  async addEvent(e: StudyEvent) {
    const { id: _omit, ...rest } = e;
    return (await this.db.add('events', rest)) as number;
  }
  allEvents() {
    return this.db.getAll('events') as Promise<StudyEvent[]>;
  }
  async putCard(c: CardRecord) {
    await this.db.put('cards', c);
  }
  allCards() {
    return this.db.getAll('cards') as Promise<CardRecord[]>;
  }
  async putExam(e: ExamRecord) {
    await this.db.put('exams', e);
  }
  allExams() {
    return this.db.getAll('exams') as Promise<ExamRecord[]>;
  }
  async putFeynman(f: FeynmanRecord) {
    await this.db.put('feynman', f);
  }
  allFeynman() {
    return this.db.getAll('feynman') as Promise<FeynmanRecord[]>;
  }
  async putNote(n: ErrorNote) {
    await this.db.put('notes', n);
  }
  allNotes() {
    return this.db.getAll('notes') as Promise<ErrorNote[]>;
  }
  async getKV<T>(key: string) {
    return ((await this.db.get('kv', key)) as KV | undefined)?.value as T | undefined;
  }
  async setKV(key: string, value: unknown) {
    await this.db.put('kv', { key, value });
  }
  async getSecret(key: string) {
    return ((await this.db.get('secrets', key)) as { value: string } | undefined)?.value;
  }
  async setSecret(key: string, value: string | null) {
    if (value === null) await this.db.delete('secrets', key);
    else await this.db.put('secrets', { key, value });
  }
  async replaceAll(data: ProgressData) {
    const tx = this.db.transaction([...STORES], 'readwrite');
    for (const s of STORES) await tx.objectStore(s).clear();
    for (const e of data.events) await tx.objectStore('events').add(stripId(e));
    for (const c of data.cards) await tx.objectStore('cards').put(c);
    for (const x of data.exams) await tx.objectStore('exams').put(x);
    for (const f of data.feynman) await tx.objectStore('feynman').put(f);
    for (const n of data.notes) await tx.objectStore('notes').put(n);
    for (const k of data.kv) await tx.objectStore('kv').put(k);
    await tx.done;
  }
  async clearAll() {
    const tx = this.db.transaction([...STORES], 'readwrite');
    for (const s of STORES) await tx.objectStore(s).clear();
    await tx.done;
  }
}

const stripId = <T extends { id?: number }>(e: T) => {
  const { id: _omit, ...rest } = e;
  return rest;
};

/** Almacén en memoria: respaldo cuando IndexedDB falla. Mismo contrato, sin persistencia. */
export class MemoryStore implements Store {
  readonly persistent = false;
  private events: StudyEvent[] = [];
  private seq = 1;
  private cards = new Map<string, CardRecord>();
  private exams = new Map<string, ExamRecord>();
  private feyn = new Map<string, FeynmanRecord>();
  private notes = new Map<string, ErrorNote>();
  private kv = new Map<string, unknown>();
  private secrets = new Map<string, string>();
  async addEvent(e: StudyEvent) {
    const id = this.seq++;
    this.events.push({ ...e, id });
    return id;
  }
  async allEvents() {
    return this.events.slice();
  }
  async putCard(c: CardRecord) {
    this.cards.set(c.id, c);
  }
  async allCards() {
    return [...this.cards.values()];
  }
  async putExam(e: ExamRecord) {
    this.exams.set(e.id, e);
  }
  async allExams() {
    return [...this.exams.values()];
  }
  async putFeynman(f: FeynmanRecord) {
    this.feyn.set(f.id, f);
  }
  async allFeynman() {
    return [...this.feyn.values()];
  }
  async putNote(n: ErrorNote) {
    this.notes.set(n.question, n);
  }
  async allNotes() {
    return [...this.notes.values()];
  }
  async getKV<T>(key: string) {
    return this.kv.get(key) as T | undefined;
  }
  async setKV(key: string, value: unknown) {
    this.kv.set(key, value);
  }
  async getSecret(key: string) {
    return this.secrets.get(key);
  }
  async setSecret(key: string, value: string | null) {
    if (value === null) this.secrets.delete(key);
    else this.secrets.set(key, value);
  }
  async replaceAll(d: ProgressData) {
    this.events = d.events.map((e) => ({ ...e, id: this.seq++ }));
    this.cards = new Map(d.cards.map((c) => [c.id, c]));
    this.exams = new Map(d.exams.map((c) => [c.id, c]));
    this.feyn = new Map(d.feynman.map((c) => [c.id, c]));
    this.notes = new Map(d.notes.map((c) => [c.question, c]));
    this.kv = new Map(d.kv.map((k) => [k.key, k.value]));
  }
  async clearAll() {
    await this.replaceAll({ events: [], cards: [], exams: [], feynman: [], notes: [], kv: [] });
  }
}

export async function openStore(name = DB_NAME): Promise<{ store: Store; error?: string }> {
  try {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB no está disponible en este navegador.');
    const db = await openIdb(name);
    return { store: new IdbStore(db) };
  } catch (err) {
    return { store: new MemoryStore(), error: err instanceof Error ? err.message : String(err) };
  }
}

// ---------- Exportación / importación ----------

export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  version: number;
  subject: string;
  exportedAt: string;
  data: ProgressData;
}

export async function exportProgress(store: Store, subject: string): Promise<ExportFile> {
  const [events, cards, exams, feynman, notes] = await Promise.all([store.allEvents(), store.allCards(), store.allExams(), store.allFeynman(), store.allNotes()]);
  const kv: KV[] = [];
  for (const key of ['plan', 'prefs']) {
    const value = await store.getKV(key);
    if (value !== undefined) kv.push({ key, value });
  }
  return { format: EXPORT_FORMAT, version: EXPORT_VERSION, subject, exportedAt: new Date().toISOString(), data: { events: events.map(stripId) as StudyEvent[], cards, exams, feynman, notes, kv } };
}

export class ImportError extends Error {}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';

/**
 * Valida un archivo de progreso antes de importarlo. Rechaza el archivo completo ante cualquier
 * inconsistencia estructural (no se importan datos a medias). Devuelve advertencias no bloqueantes
 * (p. ej. referencias a preguntas que ya no existen en el banco).
 */
export function validateImport(raw: unknown, subject: string, known?: { questions: Set<string>; cards: Set<string>; concepts: Set<string> }): { data: ProgressData; warnings: string[] } {
  if (!isObj(raw)) throw new ImportError('El archivo no contiene un objeto JSON.');
  if (raw.format !== EXPORT_FORMAT) throw new ImportError('El archivo no es un respaldo de progreso de esta aplicación.');
  if (!isNum(raw.version) || raw.version > EXPORT_VERSION) throw new ImportError(`Versión de respaldo no compatible (${String(raw.version)}). Actualizá la aplicación.`);
  if (raw.subject !== subject) throw new ImportError(`El respaldo pertenece a otra asignatura («${String(raw.subject)}»).`);
  const d = raw.data;
  if (!isObj(d)) throw new ImportError('Falta la sección de datos.');
  for (const k of ['events', 'cards', 'exams', 'feynman', 'notes', 'kv']) if (!Array.isArray(d[k])) throw new ImportError(`La sección «${k}» no es una lista.`);
  const warnings: string[] = [];
  const events = d.events as unknown[];
  events.forEach((e, i) => {
    if (!isObj(e) || !isNum(e.at) || !isStr(e.kind)) throw new ImportError(`Evento ${i + 1} inválido.`);
    if (!['view', 'answer', 'card', 'feynman', 'lab'].includes(e.kind)) throw new ImportError(`Evento ${i + 1}: tipo desconocido «${e.kind}».`);
    if (e.kind === 'answer') {
      if (!isStr(e.question) || !Array.isArray(e.concepts) || !isNum(e.score) || e.score < 0 || e.score > 1 || typeof e.correct !== 'boolean') throw new ImportError(`Respuesta ${i + 1} inválida.`);
    }
    if (e.kind === 'card' && (!isStr(e.card) || ![1, 2, 3, 4].includes(e.rating as number))) throw new ImportError(`Repaso de tarjeta ${i + 1} inválido.`);
    if ((e.kind === 'view' || e.kind === 'feynman') && !isStr(e.concept)) throw new ImportError(`Evento ${i + 1}: falta el concepto.`);
  });
  (d.cards as unknown[]).forEach((c, i) => {
    if (!isObj(c) || !isStr(c.id) || !isStr(c.due) || isNaN(Date.parse(c.due)) || !isNum(c.stability) || !isNum(c.difficulty) || !isNum(c.reps) || !isNum(c.state))
      throw new ImportError(`Tarjeta ${i + 1} con estado FSRS inválido.`);
  });
  (d.exams as unknown[]).forEach((x, i) => {
    if (!isObj(x) || !isStr(x.id) || !isNum(x.at) || !Array.isArray(x.items)) throw new ImportError(`Examen ${i + 1} inválido.`);
  });
  (d.notes as unknown[]).forEach((n, i) => {
    if (!isObj(n) || !isStr(n.question)) throw new ImportError(`Nota ${i + 1} inválida.`);
  });
  (d.kv as unknown[]).forEach((k, i) => {
    if (!isObj(k) || !isStr(k.key)) throw new ImportError(`Preferencia ${i + 1} inválida.`);
    if (/secret|key|token/i.test(k.key)) throw new ImportError('El respaldo contiene un campo de credenciales: por seguridad no se importa.');
  });
  if (known) {
    const unknownQ = (events as StudyEvent[]).filter((e) => e.kind === 'answer' && !known.questions.has(e.question)).length;
    const unknownC = (d.cards as CardRecord[]).filter((c) => !known.cards.has(c.id)).length;
    if (unknownQ) warnings.push(`${unknownQ} respuesta(s) refieren a preguntas que ya no están en el banco: se conservan en el historial.`);
    if (unknownC) warnings.push(`${unknownC} tarjeta(s) ya no existen en el mazo.`);
  }
  return { data: d as unknown as ProgressData, warnings };
}
