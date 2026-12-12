import type { ComponentChildren } from 'preact';
import type { Ploidy } from '../../core/types';

/** Contenedor SVG accesible: título y descripción leídos por lectores de pantalla. */
export function Svg(props: { id: string; title: string; desc: string; viewBox: string; children: ComponentChildren; maxWidth?: number }) {
  const t = `${props.id}-t`;
  const d = `${props.id}-d`;
  return (
    <svg
      class="viz"
      viewBox={props.viewBox}
      role="img"
      aria-labelledby={`${t} ${d}`}
      style={props.maxWidth ? { maxWidth: `${props.maxWidth}px` } : undefined}
    >
      <title id={t}>{props.title}</title>
      <desc id={d}>{props.desc}</desc>
      <defs>
        <marker id={`${props.id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" class="viz-arrowhead" />
        </marker>
      </defs>
      {props.children}
    </svg>
  );
}

export const arrow = (id: string) => `url(#${id}-arrow)`;

/** Etiqueta con línea guía opcional hacia el punto señalado. */
export function Callout(p: { x: number; y: number; tx: number; ty: number; text: string; anchor?: 'start' | 'end' | 'middle' }) {
  return (
    <g class="viz-callout">
      <line x1={p.x} y1={p.y} x2={p.tx} y2={p.ty} class="viz-guide" />
      <circle cx={p.x} cy={p.y} r="2.2" class="viz-dot" />
      <text x={p.tx + (p.anchor === 'end' ? -4 : p.anchor === 'middle' ? 0 : 4)} y={p.ty + 4} text-anchor={p.anchor ?? 'start'} class="viz-label">
        {p.text}
      </text>
    </g>
  );
}

/** Texto multilínea simple (SVG no ajusta líneas). */
export function MultiText(p: { x: number; y: number; lines: string[]; cls?: string; anchor?: 'start' | 'middle' | 'end'; lh?: number }) {
  const lh = p.lh ?? 14;
  const y0 = p.y - ((p.lines.length - 1) * lh) / 2;
  return (
    <text x={p.x} y={y0} text-anchor={p.anchor ?? 'middle'} class={p.cls ?? 'viz-label'}>
      {p.lines.map((l, i) => (
        <tspan key={i} x={p.x} dy={i === 0 ? 4 : lh}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/** Parte un texto en líneas de hasta `max` caracteres sin cortar palabras. */
export function wrap(text: string, max = 20): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export const ploidyClass = (p: Ploidy) => (p === 'n' ? 'pl-n' : p === '2n' ? 'pl-2n' : p === '3n' ? 'pl-3n' : 'pl-nn');
export const ploidyLabel = (p: Ploidy) => (p === 'n+n' ? 'n + n' : p);

export function PloidyLegend(p: { x: number; y: number; items?: Ploidy[] }) {
  const items = p.items ?? ['n', '2n'];
  const names: Record<Ploidy, string> = { n: 'haploide (n)', '2n': 'diploide (2n)', '3n': 'triploide (3n)', 'n+n': 'dicariótico (n + n)' };
  return (
    <g transform={`translate(${p.x},${p.y})`} class="viz-legend">
      {items.map((it, i) => (
        <g key={it} transform={`translate(${i * 130},0)`}>
          <rect width="14" height="14" rx="3" class={`${ploidyClass(it)} viz-chip`} />
          <text x="20" y="11" class="viz-small">
            {names[it]}
          </text>
        </g>
      ))}
    </g>
  );
}
