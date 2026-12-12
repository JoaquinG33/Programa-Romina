import type { LifeCycle, Ploidy } from '../../core/types';
import { predecessors, isBranched } from '../../core/cycle-graph';
import { Svg, arrow, MultiText, wrap, ploidyClass, ploidyLabel, PloidyLegend } from './svg';

export const EVENT_LABEL: Record<string, string> = {
  meiosis: 'meiosis',
  fecundacion: 'fecundación',
  plasmogamia: 'plasmogamia',
  cariogamia: 'cariogamia',
  germinacion: 'germinación',
  mitosis: 'mitosis',
  liberacion: 'dispersión',
};
/** Procesos que cambian la ploidía: se destacan con borde oscuro y texto en negrita. */
const KEY_EVENTS = new Set(['meiosis', 'fecundacion', 'cariogamia', 'plasmogamia']);

interface Props {
  cycle: LifeCycle;
  /** Índice de la etapa resaltada (animación). */
  active?: number;
  /** Mostrar solo las etapas hasta `active` (modo paso a paso acumulativo). */
  reveal?: boolean;
  idPrefix?: string;
  /** Si se pasa, cada etapa es clicable (el teclado usa la transcripción y las flechas del reproductor). */
  onSelect?: (i: number) => void;
}

const BW = 158;
const BH = 50;
interface Pt {
  x: number;
  y: number;
}

/** Punto donde la recta del centro de una caja hacia (tx,ty) corta su borde. */
function edge(cx: number, cy: number, tx: number, ty: number, pad = 6): Pt {
  const dx = tx - cx;
  const dy = ty - cy;
  const sx = dx === 0 ? Infinity : (BW / 2 + pad) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (BH / 2 + pad) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}

interface Layout {
  W: number;
  H: number;
  pos: Pt[];
  /** Centro del título (nombre del organismo y tipo de ciclo). */
  title: Pt;
  /** Uniones: varias etapas previas convergen en un punto antes de la etapa (p. ej. fecundación). */
  junctions: { key: string; at: Pt; preds: number[]; targets: number[] }[];
  /** Posición de los rótulos de las vías (solo ciclos ramificados). */
  laneX?: [number, number];
  laneY?: [number, number];
}

/** Disposición elíptica (ciclos lineales, sin cambios respecto de la versión anterior). */
function ellipseLayout(c: LifeCycle): Layout {
  const W = 720;
  const H = 470;
  const n = c.stages.length;
  const cx = W / 2;
  const cy = H / 2 - 8;
  const pos = c.stages.map((_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: cx + 255 * Math.cos(a), y: cy + 158 * Math.sin(a) };
  });
  return { W, H, pos, title: { x: cx, y: cy }, junctions: [] };
}

/**
 * Disposición en dos vías para plantas heterospóricas: esporofito a la izquierda, vía micro (masculina) arriba,
 * vía mega (femenina) abajo, convergencia en la fecundación y regreso al esporofito por la fila inferior.
 */
function branchedLayout(c: LifeCycle): Layout {
  const W = 900;
  const H = 530;
  const n = c.stages.length;
  const pos: Pt[] = new Array(n);
  const micro = c.stages.map((s, i) => (s.lane === 'micro' ? i : -1)).filter((i) => i >= 0);
  const mega = c.stages.map((s, i) => (s.lane === 'mega' ? i : -1)).filter((i) => i >= 0);
  const colX = (k: number) => 330 + k * 240;
  const Y_MICRO = 80;
  const Y_MEGA = 210;
  const Y_PROD = 350;
  const Y_TAIL = 452;
  pos[0] = { x: 100, y: (Y_MICRO + Y_MEGA) / 2 };
  micro.forEach((i, k) => (pos[i] = { x: colX(k), y: Y_MICRO }));
  mega.forEach((i, k) => (pos[i] = { x: colX(k), y: Y_MEGA }));
  // Etapas posteriores a las vías: primero las que reúnen ambas vías (productos), luego la «cola».
  const rest = c.stages.map((_, i) => i).filter((i) => i > 0 && !c.stages[i].lane);
  const groups = new Map<string, number[]>();
  for (const i of rest) {
    const p = predecessors(c, i);
    if (p.length > 1) {
      const key = [...p].sort().join(',');
      groups.set(key, [...(groups.get(key) ?? []), i]);
    }
  }
  const junctions: Layout['junctions'] = [];
  const firstGroup = [...groups.entries()][0];
  let tailFromX = 0;
  if (firstGroup) {
    const [key, targets] = firstGroup;
    const preds = key.split(',').map(Number);
    const jx = preds.reduce((a, k) => a + pos[k].x, 0) / preds.length;
    const at = { x: jx, y: (Math.max(...preds.map((k) => pos[k].y)) + Y_PROD) / 2 + 4 };
    junctions.push({ key, at, preds, targets });
    targets.forEach((t, k) => (pos[t] = { x: jx + (k - (targets.length - 1) / 2) * 172, y: Y_PROD }));
    tailFromX = jx;
  }
  const tail = rest.filter((i) => !pos[i]);
  tail.forEach((i, k) => {
    pos[i] = { x: Math.max(110, tailFromX - 230 - k * 200), y: Y_TAIL };
    const p = predecessors(c, i);
    if (p.length > 1) {
      const at = { x: p.reduce((a, q) => a + pos[q].x, 0) / p.length, y: (Math.max(...p.map((q) => pos[q].y)) + Y_TAIL) / 2 + 6 };
      junctions.push({ key: [...p].sort().join(','), at, preds: p, targets: [i] });
    }
  });
  return { W, H, pos, title: { x: 215, y: 336 }, junctions, laneX: [colX(micro.length - 1) + BW / 2, colX(mega.length - 1) + BW / 2], laneY: [Y_MICRO - BH / 2 - 14, Y_MEGA - BH / 2 - 14] };
}

/** Diagrama de un ciclo de vida. Codifica la ploidía con color y texto y marca el proceso de cada transición. */
export function CycleDiagram({ cycle, active, reveal, idPrefix, onSelect }: Props) {
  const id = `${idPrefix ?? 'cyc'}-${cycle.id}`;
  const n = cycle.stages.length;
  const branched = isBranched(cycle);
  const L = branched ? branchedLayout(cycle) : ellipseLayout(cycle);
  const { W, H, pos } = L;
  const kindLines = wrap(cycle.kind, branched ? 24 : 36);
  const titleHalf = Math.max(cycle.organism.length * 4.6, ...kindLines.map((l) => l.length * 3.2));
  const used = Array.from(new Set(cycle.stages.map((s) => s.ploidy))) as Ploidy[];
  const visible = (i: number) => !reveal || active === undefined || i <= active;
  const inJunction = (target: number) => L.junctions.find((j) => j.targets.includes(target));

  /** Píldora con el nombre del proceso. */
  const pill = (x: number, y: number, ev: string, text: string, isActive: boolean) => {
    const key = KEY_EVENTS.has(ev);
    const w = Math.max(70, text.length * 6.4 + 18);
    return (
      <g class={isActive ? 'viz-pill is-active' : 'viz-pill'}>
        <rect x={x - w / 2} y={y - 10} width={w} height="20" rx="10" class={`viz-event${key ? ' is-key' : ''}`} />
        <text x={x} y={y + 4} text-anchor="middle" class={`viz-event-text${key ? ' is-key' : ''}`}>
          {text}
        </text>
      </g>
    );
  };

  const edges: preact.JSX.Element[] = [];
  // Aristas directas (una sola etapa previa).
  cycle.stages.forEach((st, j) => {
    if (inJunction(j)) return;
    for (const i of predecessors(cycle, j)) {
      if (!visible(i) || !visible(j)) continue;
      if (reveal && j === 0 && active !== n - 1 && active !== undefined) continue;
      const a = pos[i];
      const b = pos[j];
      const isActive = active === j;
      const ev = st.event;
      // Regreso al esporofito en el ciclo ramificado: codo por la izquierda para no cruzar las vías.
      if (branched && j === 0) {
        const p1 = { x: a.x - BW / 2 - 6, y: a.y };
        const corner = { x: b.x, y: a.y };
        const p2 = { x: b.x, y: b.y + BH / 2 + 6 };
        edges.push(
          <g class={`viz-edge${isActive ? ' is-active' : ''}`}>
            <polyline points={`${p1.x},${p1.y} ${corner.x},${corner.y} ${p2.x},${p2.y}`} class="viz-flow" marker-end={arrow(id)} />
            <text x={(p1.x + corner.x) / 2} y={a.y - 8} text-anchor="middle" class="viz-small">
              germinación de la semilla
            </text>
          </g>,
        );
        continue;
      }
      const p1 = edge(a.x, a.y, b.x, b.y);
      const p2 = edge(b.x, b.y, a.x, a.y);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      let ox = 0;
      let oy = 0;
      if (!branched) {
        // desplaza la etiqueta hacia el centro del óvalo hasta que no tape ninguna etapa
        const cx = L.title.x;
        const cy = L.title.y;
        const hits = (k: number) => {
          const px = mx + (cx - mx) * k;
          const py = my + (cy - my) * k;
          const inTitle = Math.abs(px - cx) < titleHalf + 46 && py > cy - 30 && py < cy + 30 + kindLines.length * 13;
          return inTitle || pos.some((q) => Math.abs(q.x - px) < BW / 2 + 46 && Math.abs(q.y - py) < BH / 2 + 12);
        };
        let k = 0.16;
        while (k < 0.6 && hits(k)) k += 0.04;
        if (hits(k)) k = 0.08;
        ox = (cx - mx) * k;
        oy = (cy - my) * k;
      }
      edges.push(
        <g class={`viz-edge${isActive ? ' is-active' : ''}`}>
          <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} class="viz-flow" marker-end={arrow(id)} />
          {ev && pill(mx + ox, my + oy, ev, EVENT_LABEL[ev], isActive)}
        </g>,
      );
    }
  });
  // Uniones: las etapas previas convergen en un punto y de allí salen flechas a cada producto.
  for (const jn of L.junctions) {
    const anyTarget = jn.targets.find((t) => visible(t));
    if (anyTarget === undefined || !jn.preds.every(visible)) continue;
    const isActive = jn.targets.includes(active ?? -1);
    const ev = cycle.stages[jn.targets[0]].event;
    const both = jn.targets.length > 1 && jn.targets.every((t) => cycle.stages[t].event === 'fecundacion');
    edges.push(
      <g class={`viz-edge${isActive ? ' is-active' : ''}`}>
        {jn.preds.map((k) => {
          const p = edge(pos[k].x, pos[k].y, jn.at.x, jn.at.y);
          return <line x1={p.x} y1={p.y} x2={jn.at.x} y2={jn.at.y} class="viz-flow" />;
        })}
        {jn.targets.filter(visible).map((t) => {
          const p = edge(pos[t].x, pos[t].y, jn.at.x, jn.at.y);
          return <line x1={jn.at.x} y1={jn.at.y} x2={p.x} y2={p.y} class={`viz-flow${active === t ? ' is-target' : ''}`} marker-end={arrow(id)} />;
        })}
        <circle cx={jn.at.x} cy={jn.at.y} r="4.5" class="viz-junction" />
        {ev && pill(jn.at.x + (jn.targets.length > 1 ? 92 : 66), jn.at.y, ev, both ? 'doble fecundación' : EVENT_LABEL[ev], isActive)}
      </g>,
    );
  }

  return (
    <Svg
      id={id}
      title={cycle.title}
      desc={`${cycle.kind}. ${cycle.stages
        .map((s, i) => {
          const p = predecessors(cycle, i);
          const fromTxt = branched && (p.length > 1 || s.from) ? `, a partir de ${p.map((k) => cycle.stages[k].label).join(' y ')}` : '';
          return `${i + 1}. ${s.label} (${ploidyLabel(s.ploidy)})${s.event ? `, tras ${EVENT_LABEL[s.event]}` : ''}${fromTxt}`;
        })
        .join('; ')}.`}
      viewBox={`0 0 ${W} ${H}`}
    >
      {branched && (
        <g class="viz-lanes" aria-hidden="true">
          <text x={L.laneX![0]} y={L.laneY![0]} text-anchor="end" class="viz-lane-label">
            Vía masculina (micro)
          </text>
          <text x={L.laneX![1]} y={L.laneY![1]} text-anchor="end" class="viz-lane-label">
            Vía femenina (mega)
          </text>
        </g>
      )}
      <text x={L.title.x} y={L.title.y - 6} text-anchor="middle" class="viz-title">
        {cycle.organism}
      </text>
      {kindLines.map((l, i) => (
        <text key={i} x={L.title.x} y={L.title.y + 14 + i * 13} text-anchor="middle" class="viz-small">
          {l}
        </text>
      ))}
      {edges}
      {cycle.stages.map((st, i) => {
        if (!visible(i)) return null;
        const p = pos[i];
        const isActive = active === i;
        return (
          <g
            class={`viz-node ${ploidyClass(st.ploidy)}${isActive ? ' is-active' : ''}${onSelect ? ' is-clickable' : ''}`}
            onClick={onSelect ? () => onSelect(i) : undefined}
          >
            <rect x={p.x - BW / 2} y={p.y - BH / 2} width={BW} height={BH} rx="8" class="viz-node-box" />
            <rect x={p.x + BW / 2 - 40} y={p.y - BH / 2 - 9} width="36" height="18" rx="9" class="viz-node-chip" />
            <text x={p.x + BW / 2 - 22} y={p.y - BH / 2 + 4} text-anchor="middle" class="viz-chip-text">
              {ploidyLabel(st.ploidy)}
            </text>
            <MultiText x={p.x} y={p.y} lines={wrap(st.label, 21)} cls="viz-node-label viz-keep" lh={14} />
          </g>
        );
      })}
      <PloidyLegend x={24} y={H - 26} items={used} />
      <text x={W - 24} y={H - 14} text-anchor="end" class="viz-small">
        Borde oscuro: proceso que cambia la ploidía
      </text>
    </Svg>
  );
}
