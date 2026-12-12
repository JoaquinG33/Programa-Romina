/** Normaliza para comparar respuestas y buscar: minúsculas, sin tildes, espacios simples. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}+\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Distancia de Levenshtein acotada (para tolerar erratas en respuestas abiertas cortas). */
export function lev(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** ¿La respuesta del estudiante coincide con alguna forma aceptada? Tolera tildes, mayúsculas y erratas menores en palabras largas. */
export function matchesAnswer(given: string, accepted: string[]): boolean {
  const g = norm(given);
  if (!g) return false;
  return accepted.some((a) => {
    const n = norm(a);
    if (g === n) return true;
    const tol = n.length >= 9 ? 2 : n.length >= 5 ? 1 : 0;
    return tol > 0 && lev(g, n, tol) <= tol;
  });
}

/** ¿El texto menciona la idea? Coincidencia por raíz de cada palabra significativa (≥ 4 letras, primeras 5). */
export function mentions(text: string, idea: string): boolean {
  const t = norm(text);
  const words = norm(idea).split(' ').filter((w) => w.length >= 4);
  if (words.length === 0) return t.includes(norm(idea));
  return words.every((w) => t.includes(w.slice(0, Math.max(4, Math.min(w.length, w.length > 7 ? w.length - 2 : 5)))));
}

/** Quita el mini-markdown del contenido (**, *, [[ ]]) para lectura en voz alta o índice. */
export function plain(s: string): string {
  return s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^- /gm, '')
    .replace(/\{\{([^}|]+)(\|[^}]*)?\}\}/g, '$1');
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** PRNG determinista (mulberry32) para sesiones reproducibles y pruebas. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DAY = 86_400_000;
export const fmtMin = (ms: number) => `${Math.max(1, Math.round(ms / 60000))} min`;
/** Formatea una duración expresada en minutos («45 min», «1 h 20 min»). */
export const fmtMinutes = (min: number) => {
  const m = Math.max(1, Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};
