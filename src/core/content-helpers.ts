import type { Block, Ref } from './types';

/** Referencia: documento + página del PDF (+ figura/tabla opcional). */
export const r = (doc: string, page: number, loc?: string, to?: number): Ref => ({ doc, page, ...(loc ? { loc } : {}), ...(to ? { to } : {}) });

/** Bloque respaldado directamente por el material. */
export const src = (text: string, ...refs: Ref[]): Block => ({ text, prov: 'fuente', refs });
/** Elaboración pedagógica derivada del material (analogías, síntesis, comparaciones). */
export const ela = (text: string, ...refs: Ref[]): Block => ({ text, prov: 'elaboracion', refs });
/** Información complementaria externa al material: siempre visible como tal. */
export const ext = (text: string, ...refs: Ref[]): Block => ({ text, prov: 'complementaria', refs });
/** Información que requiere verificación adicional. */
export const ver = (text: string, ...refs: Ref[]): Block => ({ text, prov: 'verificar', refs });
