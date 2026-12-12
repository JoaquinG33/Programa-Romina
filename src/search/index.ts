import MiniSearch from 'minisearch';
import type { Registry } from '../core/registry';
import { norm, plain } from '../core/text';
import { chapters } from '../study/registry';
import { nodeText } from '../study/parse';

// Búsqueda global de texto completo (MiniSearch): insensible a tildes y mayúsculas, con coincidencia por prefijo
// y tolerancia a erratas (búsqueda difusa). NO es búsqueda semántica: encuentra palabras, no sinónimos ni paráfrasis.
// Los sinónimos del glosario se indexan junto a cada término para compensar en parte.

export type DocKind = 'estudio' | 'concepto' | 'termino' | 'pregunta' | 'visual' | 'ciclo' | 'fuente';
export interface SearchDoc {
  id: string;
  kind: DocKind;
  title: string;
  text: string;
  unit?: string;
  href: string;
  /** Para resultados de las fuentes: documento y página. */
  doc?: string;
  page?: number;
}
export interface Hit extends SearchDoc {
  score: number;
  snippet: string;
}

const processTerm = (t: string) => {
  const n = norm(t);
  return n.length > 1 ? n : null;
};

export function buildIndex(reg: Registry): { ms: MiniSearch<SearchDoc>; docs: Map<string, SearchDoc> } {
  const docs: SearchDoc[] = [];
  for (const c of reg.concepts) {
    const blocks = [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.applications, c.misconceptions].filter(Boolean);
    docs.push({ id: `c:${c.id}`, kind: 'concepto', title: c.title, unit: c.unit, href: `#/concepto/${c.id}`, text: [blocks.map((b) => plain(b!.text)).join(' '), (c.keyIdeas ?? []).join(' ')].join(' ') });
  }
  // Material de estudio: un documento por apartado, para llevar directo a la sección del capítulo.
  for (const ch of chapters) {
    const intro = plain(ch.intro.map(nodeText).join(' '));
    ch.sections.forEach((sec, i) => {
      docs.push({ id: `e:${ch.id}:${sec.id}`, kind: 'estudio', title: `${sec.title} · ${ch.title}`, unit: ch.unit, href: `#/estudio/${ch.unit}/${ch.id}?s=${sec.id}`, text: (i === 0 ? intro + ' ' : '') + plain(sec.nodes.map(nodeText).join(' ')) });
    });
    if (!ch.sections.length) docs.push({ id: `e:${ch.id}`, kind: 'estudio', title: ch.title, unit: ch.unit, href: `#/estudio/${ch.unit}/${ch.id}`, text: intro });
  }
  for (const g of reg.glossary) {
    docs.push({ id: `g:${g.id}`, kind: 'termino', title: g.term, unit: g.unit, href: `#/glosario?t=${g.id}`, text: [g.def, (g.synonyms ?? []).join(' '), g.contrast ?? '', g.example ?? ''].join(' ') });
  }
  for (const q of reg.questions) {
    docs.push({ id: `q:${q.id}`, kind: 'pregunta', title: plain(q.prompt).slice(0, 110), unit: q.unit, href: `#/practica?pregunta=${q.id}`, text: plain(q.prompt) + ' ' + plain(q.reasoning) });
  }
  for (const v of reg.pack.visuals) docs.push({ id: `v:${v.id}`, kind: 'visual', title: v.title, unit: v.unit, href: `#/visual/${v.id}`, text: v.description });
  for (const c of reg.pack.cycles) docs.push({ id: `a:${c.id}`, kind: 'ciclo', title: c.title, unit: c.unit, href: `#/animacion/${c.id}`, text: [c.summary, c.kind, ...c.stages.map((s) => `${s.label} ${s.caption}`)].join(' ') });
  const ms = new MiniSearch<SearchDoc>({
    fields: ['title', 'text'],
    storeFields: ['id'],
    processTerm,
    searchOptions: { boost: { title: 3 }, prefix: true, fuzzy: 0.2, combineWith: 'AND' },
  });
  ms.addAll(docs);
  return { ms, docs: new Map(docs.map((d) => [d.id, d])) };
}

/** Fragmento del texto alrededor de la primera coincidencia. */
export function snippet(text: string, query: string, len = 180): string {
  const terms = norm(query).split(' ').filter((t) => t.length > 2);
  const n = norm(text);
  let pos = -1;
  for (const t of terms) {
    pos = n.indexOf(t.slice(0, Math.max(3, t.length - 1)));
    if (pos >= 0) break;
  }
  if (pos < 0) return text.slice(0, len) + (text.length > len ? '…' : '');
  const start = Math.max(0, pos - 60);
  return (start > 0 ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
}

export function search(idx: { ms: MiniSearch<SearchDoc>; docs: Map<string, SearchDoc> }, query: string, kinds?: DocKind[], limit = 60): Hit[] {
  if (norm(query).length < 2) return [];
  let res = idx.ms.search(query);
  if (!res.length) res = idx.ms.search(query, { combineWith: 'OR' });
  return res
    .map((r) => ({ r, d: idx.docs.get(r.id as string)! }))
    .filter(({ d }) => d && (!kinds || kinds.length === 0 || kinds.includes(d.kind)))
    .slice(0, limit)
    .map(({ r, d }) => ({ ...d, score: r.score, snippet: snippet(d.text, query) }));
}

// ---------- Texto de las fuentes (opcional, local) ----------
// `npm run extract` genera public/sources/<doc>.json con el texto por página. No se distribuye (derechos de autor);
// si existe, la búsqueda también encuentra páginas de los PDF originales.

export interface SourcePages {
  doc: string;
  pages: { page: number; text: string; ocr?: boolean }[];
}

export async function loadSourceIndex(docIds: string[], base = './sources/'): Promise<{ ms: MiniSearch<SearchDoc>; docs: Map<string, SearchDoc> } | null> {
  const docs: SearchDoc[] = [];
  for (const id of docIds) {
    try {
      const res = await fetch(`${base}${id}.json`);
      if (!res.ok) continue;
      const data = (await res.json()) as SourcePages;
      for (const p of data.pages) {
        if (!p.text || p.text.length < 30) continue;
        docs.push({ id: `s:${id}:${p.page}`, kind: 'fuente', title: `${id} · PDF p. ${p.page}`, href: `#/fuentes?doc=${id}&p=${p.page}`, text: p.text, doc: id, page: p.page });
      }
    } catch {
      /* fuente no disponible: se ignora */
    }
  }
  if (!docs.length) return null;
  const ms = new MiniSearch<SearchDoc>({ fields: ['text'], storeFields: ['id'], processTerm, searchOptions: { prefix: true, fuzzy: 0.15, combineWith: 'AND' } });
  ms.addAll(docs);
  return { ms, docs: new Map(docs.map((d) => [d.id, d])) };
}
