import type { Ref } from '../core/types';

// Material de estudio: cada capítulo es un archivo Markdown con un formato mínimo y documentado
// (ver docs/MATERIAL_DE_ESTUDIO.md). Este módulo es puro: convierte el texto en nodos que la vista renderiza
// y que las pruebas validan (referencias, figuras, conceptos).

export type NoteKind = 'vacio' | 'externo' | 'contraste' | 'clave';

export type StudyNode =
  | { t: 'p'; text: string; refs: Ref[] }
  | { t: 'h3'; text: string; id: string }
  | { t: 'ul' | 'ol'; items: string[]; refs: Ref[] }
  | { t: 'def'; term: string; text: string; refs: Ref[] }
  | { t: 'figure'; id: string }
  | { t: 'cycle'; id: string }
  | { t: 'note'; kind: NoteKind; text: string; refs: Ref[] }
  | { t: 'table'; caption: string; head: string[]; rows: string[][]; refs: Ref[] };

export interface StudySection {
  id: string;
  title: string;
  nodes: StudyNode[];
}

export interface StudyChapter {
  id: string;
  unit: string;
  order: number;
  title: string;
  subtitle: string;
  /** Conceptos del temario que este capítulo desarrolla en profundidad. */
  concepts: string[];
  /** Nodos previos al primer «##» (introducción sin título). */
  intro: StudyNode[];
  sections: StudySection[];
}

/** Identificador estable para anclas: minúsculas, sin tildes, guiones. */
export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

const REF_RE = /\s*\{([a-z0-9-]+\s+\d[^{}]*)\}\s*$/;

/**
 * Referencias al final de un bloque: «{nabors-hongos 3; izco-hongos 12-13 Fig. 8.4}».
 * Cada ítem: id del documento, página del PDF, rango opcional «-n» y una ubicación libre (figura, tabla).
 */
export function parseRefs(spec: string): Ref[] {
  return spec
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = /^([a-z0-9-]+)\s+(\d+)(?:\s*[-–]\s*(\d+))?\s*(.*)$/.exec(x);
      if (!m) throw new Error(`Referencia mal formada: «${x}»`);
      const r: Ref = { doc: m[1], page: Number(m[2]) };
      if (m[3]) r.to = Number(m[3]);
      if (m[4]) r.loc = m[4].trim();
      return r;
    });
}

/** Separa las referencias finales de un bloque de texto. */
export function splitRefs(text: string): { text: string; refs: Ref[] } {
  const m = REF_RE.exec(text);
  if (!m) return { text: text.trim(), refs: [] };
  return { text: text.slice(0, m.index).trim(), refs: parseRefs(m[1]) };
}

function frontmatter(src: string): { meta: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return { meta: {}, body: src };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: src.slice(m[0].length) };
}

const NOTE_KINDS: NoteKind[] = ['vacio', 'externo', 'contraste', 'clave'];

/** Convierte el cuerpo de un capítulo en nodos. Los bloques se separan por líneas en blanco. */
export function parseBody(body: string): { intro: StudyNode[]; sections: StudySection[] } {
  const intro: StudyNode[] = [];
  const sections: StudySection[] = [];
  let cur: StudyNode[] = intro;
  const used = new Set<string>();
  const uniq = (s: string) => {
    let id = slug(s) || 'seccion';
    let k = 2;
    while (used.has(id)) id = `${slug(s)}-${k++}`;
    used.add(id);
    return id;
  };

  const blocks = body.replace(/\r\n/g, '\n').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  for (const block of blocks) {
    const lines = block.split('\n');
    const first = lines[0];
    if (first.startsWith('## ')) {
      const title = first.slice(3).trim();
      const s: StudySection = { id: uniq(title), title, nodes: [] };
      sections.push(s);
      cur = s.nodes;
      if (lines.length > 1) throw new Error(`Encabezado seguido de texto sin línea en blanco: «${title}»`);
      continue;
    }
    if (first.startsWith('### ')) {
      const text = first.slice(4).trim();
      cur.push({ t: 'h3', text, id: uniq(text) });
      if (lines.length > 1) throw new Error(`Subtítulo seguido de texto sin línea en blanco: «${text}»`);
      continue;
    }
    if (first.startsWith('::figure ')) {
      cur.push({ t: 'figure', id: first.slice(9).trim() });
      continue;
    }
    if (first.startsWith('::cycle ')) {
      cur.push({ t: 'cycle', id: first.slice(8).trim() });
      continue;
    }
    if (first.startsWith('::')) {
      const kind = first.slice(2).trim() as NoteKind;
      if (!NOTE_KINDS.includes(kind)) throw new Error(`Nota desconocida: «${first}»`);
      const { text, refs } = splitRefs(lines.slice(1).join(' '));
      cur.push({ t: 'note', kind, text, refs });
      continue;
    }
    if (first.startsWith('|')) {
      const rowsRaw = lines.filter((l) => l.startsWith('|'));
      const capLine = lines.find((l) => l.startsWith('Tabla:'));
      const cells = (l: string) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rowsRaw[0]);
      const rows = rowsRaw.slice(2).map(cells);
      const { text, refs } = splitRefs(capLine ? capLine.slice(6) : '');
      rows.forEach((r) => {
        if (r.length !== head.length) throw new Error(`Fila de tabla con ${r.length} celdas (se esperaban ${head.length}): «${r.join(' | ')}»`);
      });
      cur.push({ t: 'table', caption: text, head, rows, refs });
      continue;
    }
    if (first.startsWith('> ')) {
      // Definición: «> **Término.** Texto…»
      const joined = lines.map((l) => l.replace(/^>\s?/, '')).join(' ');
      const { text, refs } = splitRefs(joined);
      const m = /^\*\*([^*]+?)\.?\*\*\s*(.*)$/.exec(text);
      cur.push({ t: 'def', term: m ? m[1] : '', text: m ? m[2] : text, refs });
      continue;
    }
    if (lines.every((l) => /^- /.test(l) || /^ {2}\S/.test(l))) {
      const items = joinItems(lines, /^- /);
      const last = splitRefs(items[items.length - 1]);
      items[items.length - 1] = last.text;
      cur.push({ t: 'ul', items, refs: last.refs });
      continue;
    }
    if (lines.every((l) => /^\d+\. /.test(l) || /^ {2,3}\S/.test(l))) {
      const items = joinItems(lines, /^\d+\. /);
      const last = splitRefs(items[items.length - 1]);
      items[items.length - 1] = last.text;
      cur.push({ t: 'ol', items, refs: last.refs });
      continue;
    }
    const { text, refs } = splitRefs(lines.join(' '));
    cur.push({ t: 'p', text, refs });
  }
  return { intro, sections };
}

/** Une ítems de lista con líneas de continuación (sangría de dos espacios). */
function joinItems(lines: string[], marker: RegExp): string[] {
  const items: string[] = [];
  for (const l of lines) {
    if (marker.test(l)) items.push(l.replace(marker, ''));
    else items[items.length - 1] += ' ' + l.trim();
  }
  return items;
}

/** Capítulo a partir del archivo «content/<unidad>/<NN>-<nombre>.md». */
export function parseChapter(path: string, src: string): StudyChapter {
  const m = /content\/([a-z]+)\/(\d+)-([a-z0-9-]+)\.md$/.exec(path);
  if (!m) throw new Error(`Ruta de capítulo inválida: ${path}`);
  const { meta, body } = frontmatter(src);
  if (!meta.title) throw new Error(`Capítulo sin título: ${path}`);
  const { intro, sections } = parseBody(body);
  return {
    id: `${m[1]}-${m[3]}`,
    unit: m[1],
    order: Number(m[2]),
    title: meta.title,
    subtitle: meta.subtitle ?? '',
    concepts: (meta.concepts ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    intro,
    sections,
  };
}

/** Todos los nodos del capítulo, en orden. */
export const allNodes = (ch: StudyChapter): StudyNode[] => [...ch.intro, ...ch.sections.flatMap((s) => s.nodes)];

/** Todas las referencias del capítulo, sin duplicados (doc + página + rango). */
export function chapterRefs(ch: StudyChapter): Ref[] {
  const seen = new Map<string, Ref>();
  for (const n of allNodes(ch)) {
    if ('refs' in n) for (const r of n.refs) seen.set(`${r.doc}:${r.page}:${r.to ?? ''}`, { doc: r.doc, page: r.page, to: r.to });
  }
  return [...seen.values()].sort((a, b) => a.doc.localeCompare(b.doc) || a.page - b.page);
}

/** Texto plano de un nodo (búsqueda, conteos). */
export function nodeText(n: StudyNode): string {
  const strip = (s: string) => s.replace(/\*\*?/g, '');
  switch (n.t) {
    case 'p':
    case 'h3':
    case 'note':
      return strip(n.text);
    case 'ul':
    case 'ol':
      return n.items.map(strip).join(' ');
    case 'def':
      return `${n.term}. ${strip(n.text)}`;
    case 'table':
      return [n.caption, n.head.join(' '), n.rows.map((r) => r.join(' ')).join(' ')].join(' ');
    default:
      return '';
  }
}
