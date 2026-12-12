// Persistencia local (IndexedDB simulado con fake-indexeddb), exportación e importación con validación.
import { describe, expect, it } from 'vitest';
import { openStore, exportProgress, validateImport, ImportError, MemoryStore, EXPORT_FORMAT, type Store } from '../src/persistence/db';
import { newRecord } from '../src/engine/srs';
import type { AnswerEvent } from '../src/core/progress';

const ans = (at: number): AnswerEvent => ({ kind: 'answer', question: 'alg-q1', concepts: ['alg-pigmentos'], unit: 'algas', type: 'mcq', bloom: 'recordar', difficulty: 1, score: 1, correct: true, ms: 1000, mode: 'practica', at });

let n = 0;
const fresh = async () => (await openStore(`test-${Date.now()}-${n++}`)).store;

async function seed(s: Store) {
  await s.addEvent(ans(1));
  await s.addEvent({ kind: 'view', concept: 'alg-pigmentos', depth: 2, at: 2 });
  await s.putCard(newRecord('alg-f1', new Date(0)));
  await s.putNote({ question: 'alg-q1', note: 'confundí clorofilas', type: 'terminologia' });
  await s.setKV('plan', { examDate: '2027-03-01' });
  await s.setSecret('anthropic-key', 'sk-ant-PRUEBA');
}

describe('almacén IndexedDB', () => {
  it('abre de forma persistente y guarda eventos, tarjetas y notas', async () => {
    const { store, error } = await openStore(`test-open-${Date.now()}`);
    expect(error).toBeUndefined();
    expect(store.persistent).toBe(true);
    await seed(store);
    expect((await store.allEvents()).length).toBe(2);
    expect((await store.allCards())[0].id).toBe('alg-f1');
    expect((await store.allNotes())[0].note).toBe('confundí clorofilas');
    expect(await store.getKV('plan')).toEqual({ examDate: '2027-03-01' });
  });
  it('borrar todo elimina el progreso pero no la clave guardada aparte', async () => {
    const s = await fresh();
    await seed(s);
    await s.clearAll();
    expect(await s.allEvents()).toEqual([]);
    expect(await s.getSecret('anthropic-key')).toBe('sk-ant-PRUEBA');
    await s.setSecret('anthropic-key', null);
    expect(await s.getSecret('anthropic-key')).toBeUndefined();
  });
});

describe('exportación', () => {
  it('incluye el progreso y nunca las credenciales', async () => {
    const s = await fresh();
    await seed(s);
    const file = await exportProgress(s, 'botanica');
    expect(file.format).toBe(EXPORT_FORMAT);
    expect(file.data.events.length).toBe(2);
    expect(file.data.cards.length).toBe(1);
    expect(JSON.stringify(file)).not.toContain('sk-ant');
    expect(file.data.events.every((e) => e.id === undefined)).toBe(true);
  });
  it('ida y vuelta: exportar → validar → reemplazar reproduce los datos', async () => {
    const a = await fresh();
    await seed(a);
    const file = JSON.parse(JSON.stringify(await exportProgress(a, 'botanica')));
    const { data, warnings } = validateImport(file, 'botanica', { questions: new Set(['alg-q1']), cards: new Set(['alg-f1']), concepts: new Set() });
    expect(warnings).toEqual([]);
    const b = await fresh();
    await b.addEvent(ans(99));
    await b.replaceAll(data);
    expect((await b.allEvents()).map((e) => e.at).sort()).toEqual([1, 2]);
    expect(await b.getKV('plan')).toEqual({ examDate: '2027-03-01' });
  });
  it('el almacén en memoria (sin IndexedDB) cumple la misma interfaz', async () => {
    const m = new MemoryStore();
    expect(m.persistent).toBe(false);
    await seed(m);
    const f = await exportProgress(m, 'botanica');
    expect(f.data.events.length).toBe(2);
    expect(JSON.stringify(f)).not.toContain('sk-ant');
  });
});

describe('validación de importación', () => {
  const ok = () => ({ format: EXPORT_FORMAT, version: 1, subject: 'botanica', exportedAt: '', data: { events: [ans(1)], cards: [], exams: [], feynman: [], notes: [], kv: [] } });
  const bad = (mut: (x: ReturnType<typeof ok>) => unknown) => {
    const x = ok();
    const r = mut(x) ?? x;
    return () => validateImport(r, 'botanica');
  };
  it('acepta un respaldo válido', () => expect(validateImport(ok(), 'botanica').data.events.length).toBe(1));
  it('rechaza archivos ajenos, versiones futuras y otra asignatura', () => {
    expect(() => validateImport('hola', 'botanica')).toThrow(ImportError);
    expect(bad((x) => ({ ...x, format: 'otra-app' }))).toThrow(/no es un respaldo/);
    expect(bad((x) => ({ ...x, version: 99 }))).toThrow(/Versión/);
    expect(bad((x) => ({ ...x, subject: 'quimica' }))).toThrow(/otra asignatura/);
  });
  it('rechaza estructuras y valores inválidos sin importar nada a medias', () => {
    expect(bad((x) => ({ ...x, data: { ...x.data, events: 'no' } }))).toThrow(/events/);
    expect(bad((x) => void (x.data.events = [{ ...ans(1), score: 7 }]))).toThrow(/Respuesta 1/);
    expect(bad((x) => void ((x.data.events as unknown[]) = [{ kind: 'hack', at: 1 }]))).toThrow(/tipo desconocido/);
    expect(bad((x) => void ((x.data.cards as unknown[]) = [{ id: 'c', due: 'ayer' }]))).toThrow(/FSRS/);
  });
  it('rechaza respaldos que intentan introducir credenciales', () => {
    expect(bad((x) => void ((x.data.kv as unknown[]) = [{ key: 'apiKey', value: 'sk-ant-x' }]))).toThrow(/credenciales/);
    expect(bad((x) => void ((x.data.kv as unknown[]) = [{ key: 'secret', value: 'x' }]))).toThrow(/credenciales/);
  });
  it('advierte (sin bloquear) referencias a preguntas o tarjetas que ya no existen', () => {
    const x = ok();
    (x.data.cards as unknown[]) = [newRecord('vieja')];
    const { warnings } = validateImport(x, 'botanica', { questions: new Set(), cards: new Set(), concepts: new Set() });
    expect(warnings.length).toBe(2);
  });
});
