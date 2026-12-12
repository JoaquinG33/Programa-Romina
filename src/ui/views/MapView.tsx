import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { Page, Tabs, pct, UnitTag } from '../components/common';
import { Icon } from '../components/Icon';
import { LEVEL_LABEL, type MasteryLevel } from '../../engine/mastery';
import { norm } from '../../core/text';
import type { Concept, Importance } from '../../core/types';

// Geometría del grafo por unidad: capas de prerrequisitos de arriba hacia abajo; cada capa se reparte en filas según el ancho.
const PAD = 20;
const GAP_X = 16;
const GAP_Y = 34;
const ROW_GAP = 12;
const NODE_H = 54;
const NODE_MIN_W = 168;
const NODE_MAX_W = 230;

const LEVELS = Object.keys(LEVEL_LABEL) as MasteryLevel[];
const LEVEL_COLOR: Record<MasteryLevel, string> = {
  nuevo: 'transparent',
  consultado: 'var(--line-strong)',
  'en-practica': 'var(--warn)',
  comprendido: 'var(--p-n)',
  consolidado: 'var(--ok)',
  dominado: 'var(--accent)',
};

/** Profundidad de un concepto dentro de su unidad (longitud del camino de prerrequisitos internos). */
function depthIn(c: Concept, memo: Map<string, number>): number {
  if (memo.has(c.id)) return memo.get(c.id)!;
  memo.set(c.id, 0);
  const d = Math.max(0, ...(c.prereqs ?? []).map((p) => reg.conceptById.get(p)).filter((p): p is Concept => !!p && p.unit === c.unit).map((p) => depthIn(p, memo) + 1));
  memo.set(c.id, d);
  return d;
}

function ancestors(id: string, acc = new Set<string>()): Set<string> {
  for (const p of reg.conceptById.get(id)?.prereqs ?? []) {
    if (!acc.has(p)) {
      acc.add(p);
      ancestors(p, acc);
    }
  }
  return acc;
}

interface NodePos {
  x: number;
  y: number;
  w: number;
}

/** Posiciones de los conceptos de una unidad para un ancho de contenedor dado. */
function layoutUnit(unit: string, width: number) {
  const memo = new Map<string, number>();
  const order = new Map(reg.topoOrder((reg.conceptsByUnit.get(unit) ?? []).map((c) => c.id)).map((c, i) => [c.id, i]));
  const layers: Concept[][] = [];
  for (const c of reg.conceptsByUnit.get(unit) ?? []) {
    const d = depthIn(c, memo);
    (layers[d] ??= []).push(c);
  }
  const inner = Math.max(NODE_MIN_W, width - PAD * 2);
  const perRow = Math.max(1, Math.floor((inner + GAP_X) / (NODE_MIN_W + GAP_X)));
  const w = Math.min(NODE_MAX_W, (inner - GAP_X * (perRow - 1)) / perRow);
  const pos = new Map<string, NodePos>();
  let y = PAD;
  for (const layer of layers) {
    if (!layer) continue;
    layer.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    for (let i = 0; i < layer.length; i += perRow) {
      const row = layer.slice(i, i + perRow);
      const rowW = row.length * w + (row.length - 1) * GAP_X;
      const x0 = PAD + Math.max(0, (inner - rowW) / 2);
      row.forEach((c, k) => pos.set(c.id, { x: x0 + k * (w + GAP_X), y, w }));
      y += NODE_H + ROW_GAP;
    }
    y += GAP_Y - ROW_GAP;
  }
  return { pos, height: y - GAP_Y + PAD + ROW_GAP, width: Math.max(width, NODE_MIN_W + PAD * 2) };
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(720);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export default function MapView() {
  useApp();
  const m = app.mastery();
  const route = useMemo(
    () =>
      reg
        .topoOrder()
        .filter((c) => {
          const lv = m.get(c.id)!.level;
          return lv !== 'consolidado' && lv !== 'dominado';
        })
        .slice(0, 8),
    [m],
  );
  const [mode, setMode] = useState<'grafo' | 'lista'>('grafo');
  const [open, setOpen] = useState<Set<string>>(() => new Set([route[0]?.unit ?? reg.units[0].id]));
  const [q, setQ] = useState('');
  const [imp, setImp] = useState<Importance | 'todas'>('todas');
  const [lvl, setLvl] = useState<MasteryLevel | 'todos'>('todos');
  const [showFilters, setShowFilters] = useState(false);
  const [edges, setEdges] = useState<'todas' | 'seleccion'>('todas');
  const [sel, setSel] = useState<string | null>(null);
  const [routeAll, setRouteAll] = useState(false);
  const [chain, setChain] = useState(false);

  const nq = norm(q.trim());
  const filtering = !!nq || imp !== 'todas' || lvl !== 'todos';
  const matches = (c: Concept) =>
    (!nq || norm(c.title + ' ' + (c.keyIdeas ?? []).join(' ')).includes(nq)) && (imp === 'todas' || c.importance === imp) && (lvl === 'todos' || m.get(c.id)?.level === lvl);

  // La búsqueda abre las unidades con coincidencias
  useEffect(() => {
    if (!nq) return;
    const units = new Set(reg.concepts.filter(matches).map((c) => c.unit));
    if (units.size) setOpen((o) => new Set([...o, ...units]));
  }, [nq]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSel(null);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const selC = sel ? reg.conceptById.get(sel) ?? null : null;
  const pre = new Set(selC?.prereqs ?? []);
  const next = new Set(sel ? reg.dependents.get(sel) ?? [] : []);
  const allPre = sel ? ancestors(sel) : new Set<string>();

  const toggle = (u: string) => {
    const n = new Set(open);
    n.has(u) ? n.delete(u) : n.add(u);
    setOpen(n);
  };
  const select = (id: string | null) => {
    setSel(id);
    setChain(false);
    if (!id) return;
    const c = reg.conceptById.get(id);
    if (c && !open.has(c.unit)) setOpen(new Set([...open, c.unit]));
    requestAnimationFrame(() => document.getElementById(`node-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const activeFilters = (imp !== 'todas' ? 1 : 0) + (lvl !== 'todos' ? 1 : 0);
  const matchCount = filtering ? reg.concepts.filter(matches).length : null;

  return (
    <Page title="Mapa de conocimiento" lead="Conceptos agrupados por unidad, con sus prerrequisitos y tu estado. Elegí un concepto para ver de qué depende y qué habilita." wide>
      <div class="toolbar">
        <Tabs variant="seg" label="Modo de vista" value={mode} onChange={setMode} items={[{ id: 'grafo', label: 'Mapa' }, { id: 'lista', label: 'Lista' }]} />
        <label class="search-field">
          <span class="sr-only">Buscar un concepto</span>
          <Icon name="search" size={18} />
          <input type="search" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="Buscar un concepto…" />
        </label>
        <button type="button" class="btn btn-quiet" aria-expanded={showFilters} aria-controls="map-filters" onClick={() => setShowFilters(!showFilters)}>
          <Icon name="filter" size={18} />
          Filtros{activeFilters ? ` (${activeFilters})` : ''}
        </button>
        <span class="toolbar-end">
          {matchCount !== null && (
            <span class="muted small" aria-live="polite">
              {matchCount} coincidencia{matchCount === 1 ? '' : 's'}
            </span>
          )}
          {mode === 'grafo' && (
            <>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => setOpen(new Set(reg.units.map((u) => u.id)))}>
                Expandir todo
              </button>
              <button type="button" class="btn btn-ghost btn-sm" onClick={() => setOpen(new Set())}>
                Contraer todo
              </button>
            </>
          )}
        </span>
      </div>
      {showFilters && (
        <div id="map-filters" class="toolbar" style={{ marginTop: 'calc(-1 * var(--sp-3))' }}>
          <label class="field-inline">
            <span>Importancia</span>
            <select value={imp} onChange={(e) => setImp((e.target as HTMLSelectElement).value as Importance | 'todas')}>
              <option value="todas">Todas</option>
              <option value="fundamental">Fundamental</option>
              <option value="secundario">Secundario</option>
              <option value="complementario">Complementario</option>
            </select>
          </label>
          <label class="field-inline">
            <span>Estado</span>
            <select value={lvl} onChange={(e) => setLvl((e.target as HTMLSelectElement).value as MasteryLevel | 'todos')}>
              <option value="todos">Todos</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {LEVEL_LABEL[l]}
                </option>
              ))}
            </select>
          </label>
          {mode === 'grafo' && (
            <label class="field-inline">
              <span>Conexiones</span>
              <select value={edges} onChange={(e) => setEdges((e.target as HTMLSelectElement).value as 'todas' | 'seleccion')}>
                <option value="todas">Todas las de la unidad</option>
                <option value="seleccion">Solo las del concepto elegido</option>
              </select>
            </label>
          )}
          {activeFilters > 0 && (
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => { setImp('todas'); setLvl('todos'); }}>
              Quitar filtros
            </button>
          )}
        </div>
      )}

      <div class="map-layout">
        <div>
          {mode === 'grafo' ? (
            <div class="map-units">
              {reg.units.map((u) => {
                const cs = reg.conceptsByUnit.get(u.id) ?? [];
                const counts = LEVELS.map((l) => [l, cs.filter((c) => m.get(c.id)?.level === l).length] as const);
                const practiced = cs.filter((c) => m.get(c.id)?.practiced).length;
                const isOpen = open.has(u.id);
                const nMatch = filtering ? cs.filter(matches).length : null;
                return (
                  <section key={u.id} class="map-unit" aria-labelledby={`mu-${u.id}`}>
                    <button type="button" class="map-unit-head" id={`mu-${u.id}`} aria-expanded={isOpen} aria-controls={`mb-${u.id}`} onClick={() => toggle(u.id)}>
                      <Icon name="chevronRight" size={18} />
                      <span class="map-unit-name">
                        <span class="map-unit-title">
                          <UnitTag unit={u.id} lg /> <span class="muted small" style={{ fontWeight: 400 }}>{u.title !== u.short ? u.title : ''}</span>
                        </span>
                        <span class="map-unit-sub">
                          {cs.length} conceptos · {practiced ? `${practiced} con práctica` : 'sin práctica aún'}
                        </span>
                      </span>
                      <span class="map-dist" role="img" aria-label={counts.filter(([, n]) => n).map(([l, n]) => `${n} ${LEVEL_LABEL[l].toLowerCase()}`).join(', ')}>
                        {counts.map(([l, n]) => (n ? <span key={l} style={{ width: `${(n / cs.length) * 100}%`, background: LEVEL_COLOR[l] }} /> : null))}
                      </span>
                      <span class="map-unit-count">{nMatch !== null ? `${nMatch} coinc.` : ''}</span>
                    </button>
                    {isOpen && (
                      <div class="map-unit-body" id={`mb-${u.id}`}>
                        <UnitGraph unit={u.id} sel={sel} pre={pre} next={next} edgesMode={edges} filtering={filtering} matches={matches} onSelect={select} />
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div class="map-units map-list">
              {reg.units.map((u) => {
                const list = reg.topoOrder((reg.conceptsByUnit.get(u.id) ?? []).map((c) => c.id)).filter(matches);
                return (
                  <details key={u.id} class="map-unit" open={open.has(u.id)} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open !== open.has(u.id) && toggle(u.id)}>
                    <summary class="map-unit-head" style={{ display: 'flex' }}>
                      <UnitTag unit={u.id} lg /> <span class="muted small">{list.length} conceptos</span>
                    </summary>
                    <ul>
                      {list.map((c) => (
                        <li key={c.id}>
                          <a href={`#/concepto/${c.id}`}>{c.title}</a> <span class={`lv-badge lv-${m.get(c.id)!.level}`}>{LEVEL_LABEL[m.get(c.id)!.level]}</span>
                          {c.importance === 'fundamental' && <span class="badge">Fundamental</span>}
                          {(c.prereqs ?? []).length > 0 && <span class="requires">Requiere: {(c.prereqs ?? []).map((p) => reg.conceptById.get(p)?.title ?? p).join(' · ')}</span>}
                        </li>
                      ))}
                      {list.length === 0 && <li class="muted small">Sin coincidencias en esta unidad.</li>}
                    </ul>
                  </details>
                );
              })}
            </div>
          )}
          <p class="map-legend" aria-label="Leyenda">
            {LEVELS.map((l) => (
              <span key={l} class={`lv-badge lv-${l}`}>
                {LEVEL_LABEL[l]}
              </span>
            ))}
            <span>Texto en negrita: concepto fundamental. Las flechas van del prerrequisito al concepto.</span>
          </p>
        </div>

        <aside class="map-side" aria-live="polite" aria-label={selC ? 'Concepto seleccionado' : 'Ruta recomendada'}>
          {selC ? (
            <div class="panel">
              <p class="btn-row" style={{ justifyContent: 'space-between', marginBottom: 'var(--sp-2)' }}>
                <UnitTag unit={selC.unit} />
                <button type="button" class="icon-btn" style={{ width: '2rem', height: '2rem' }} aria-label="Cerrar la selección (Esc)" onClick={() => select(null)}>
                  <Icon name="close" size={18} />
                </button>
              </p>
              <h2>{selC.title}</h2>
              <p class="concept-meta">
                <span class={`lv-badge lv-${m.get(selC.id)!.level}`}>{LEVEL_LABEL[m.get(selC.id)!.level]}</span>
                {m.get(selC.id)!.practiced && <span>dominio {pct(m.get(selC.id)!.score)}</span>}
                <span>{selC.importance}</span>
              </p>
              <p class="small">{selC.quick.text.replace(/\*\*?/g, '').slice(0, 200)}…</p>
              <p class="btn-row">
                <a class="btn btn-primary" href={`#/concepto/${selC.id}`}>
                  Estudiar
                </a>
                <a class="btn" href={`#/practica?concepto=${selC.id}`}>
                  Practicar
                </a>
              </p>
              <h3>Depende de</h3>
              {pre.size ? (
                <RelList ids={[...pre]} current={selC.unit} onPick={select} />
              ) : (
                <p class="muted small">Sin prerrequisitos.</p>
              )}
              {allPre.size > pre.size && (
                <details class="more" open={chain} onToggle={(e) => setChain((e.currentTarget as HTMLDetailsElement).open)}>
                  <summary>Cadena completa ({allPre.size})</summary>
                  <RelList ids={reg.topoOrder([...allPre]).map((c) => c.id)} current={selC.unit} onPick={select} />
                </details>
              )}
              <h3>Habilita</h3>
              {next.size ? <RelList ids={[...next]} current={selC.unit} onPick={select} /> : <p class="muted small">Ningún concepto depende de este.</p>}
            </div>
          ) : (
            <div class="panel">
              <h2>Ruta recomendada</h2>
              <p class="muted small">Próximos conceptos sin consolidar, en orden de prerrequisitos.</p>
              {route.length === 0 ? (
                <p class="small">Todos los conceptos están consolidados. Un simulacro confirmaría la retención.</p>
              ) : (
                <>
                  <ol class="route-list">
                    {route.slice(0, routeAll ? 8 : 3).map((c) => (
                      <li key={c.id}>
                        <span>
                          <a href={`#/concepto/${c.id}`}>{c.title}</a>
                          <br />
                          <span class="muted small">
                            {reg.unitById.get(c.unit)?.short} · {LEVEL_LABEL[m.get(c.id)!.level]}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                  <a class="btn btn-primary btn-block" href={`#/concepto/${route[0].id}`}>
                    {m.get(route[0].id)!.level === 'nuevo' ? 'Comenzar la ruta' : 'Continuar la ruta'}
                    <Icon name="arrowRight" size={18} />
                  </a>
                  {route.length > 3 && (
                    <p style={{ margin: 'var(--sp-3) 0 0', textAlign: 'center' }}>
                      <button type="button" class="linklike small" aria-expanded={routeAll} onClick={() => setRouteAll(!routeAll)}>
                        {routeAll ? 'Ver menos' : `Ver los siguientes ${route.length - 3}`}
                      </button>
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </Page>
  );
}

function RelList({ ids, current, onPick }: { ids: string[]; current: string; onPick: (id: string) => void }) {
  const m = app.mastery();
  return (
    <ul class="rel-list">
      {ids.map((id) => {
        const c = reg.conceptById.get(id);
        if (!c) return null;
        return (
          <li key={id}>
            <button type="button" class="linklike" onClick={() => onPick(id)}>
              {c.title}
            </button>
            <span class="muted xsmall" style={{ whiteSpace: 'nowrap' }}>
              {c.unit !== current ? `${reg.unitById.get(c.unit)?.code} · ` : ''}
              <span class={`lv-dot lv-${m.get(id)!.level}`} title={LEVEL_LABEL[m.get(id)!.level]} />
              <span class="sr-only"> {LEVEL_LABEL[m.get(id)!.level]}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function UnitGraph(props: {
  unit: string;
  sel: string | null;
  pre: Set<string>;
  next: Set<string>;
  edgesMode: 'todas' | 'seleccion';
  filtering: boolean;
  matches: (c: Concept) => boolean;
  onSelect: (id: string | null) => void;
}) {
  const { unit, sel, pre, next, edgesMode, filtering, matches, onSelect } = props;
  const m = app.mastery();
  const [ref, width] = useWidth<HTMLDivElement>();
  const L = useMemo(() => layoutUnit(unit, width), [unit, width]);
  const cs = reg.conceptsByUnit.get(unit) ?? [];

  const edges = cs.flatMap((c) =>
    (c.prereqs ?? [])
      .filter((p) => L.pos.has(p))
      .map((p) => {
        const a = L.pos.get(p)!;
        const b = L.pos.get(c.id)!;
        const hl = !!sel && ((c.id === sel && pre.has(p)) || (p === sel && next.has(c.id)));
        if (edgesMode === 'seleccion' && !hl) return null;
        const x1 = a.x + a.w / 2;
        const y1 = a.y + NODE_H;
        const x2 = b.x + b.w / 2;
        const y2 = b.y - 3;
        const dy = Math.max(18, (y2 - y1) / 2);
        return { key: `${p}-${c.id}`, d: `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`, hl };
      })
      .filter((e): e is { key: string; d: string; hl: boolean } => !!e),
  );

  return (
    <div ref={ref} class="map-graph" style={{ height: `${L.height}px`, minWidth: `${NODE_MIN_W + PAD * 2}px` }} role="group" aria-label={`Conceptos de ${reg.unitById.get(unit)?.title}`}>
      <svg class="map-edges" width={L.width} height={L.height} aria-hidden="true">
        <defs>
          <marker id={`arr-${unit}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" class="map-arrowhead" />
          </marker>
          <marker id={`arr-hl-${unit}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" class="map-arrowhead is-hl" />
          </marker>
        </defs>
        {edges.map((e) => (
          <path key={e.key} d={e.d} class={`map-edge${e.hl ? ' is-hl' : ''}${sel && !e.hl ? ' is-dim' : ''}`} marker-end={`url(#${e.hl ? 'arr-hl-' : 'arr-'}${unit})`} />
        ))}
      </svg>
      {cs.map((c) => {
        const p = L.pos.get(c.id);
        if (!p) return null;
        const cm = m.get(c.id)!;
        const ok = matches(c);
        const rel = sel === c.id ? 'is-sel' : pre.has(c.id) ? 'is-pre' : next.has(c.id) ? 'is-next' : sel ? 'is-dim' : '';
        const tag = pre.has(c.id) ? 'Requisito' : next.has(c.id) ? 'Habilita' : null;
        return (
          <button
            key={c.id}
            id={`node-${c.id}`}
            type="button"
            class={`map-node imp-${c.importance} ${rel}${filtering && !ok ? ' is-filtered' : ''}${filtering && ok ? ' is-match' : ''}`}
            style={{ left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${NODE_H}px` }}
            aria-pressed={sel === c.id}
            aria-label={`${c.title}. ${LEVEL_LABEL[cm.level]}. Importancia ${c.importance}.${tag ? ` ${tag} del concepto elegido.` : ''}`}
            title={c.title}
            onClick={() => onSelect(sel === c.id ? null : c.id)}
          >
            {tag && (
              <span class="rel-tag" aria-hidden="true">
                {tag}
              </span>
            )}
            <span class={`lv-dot lv-${cm.level}`} aria-hidden="true" />
            <span class="map-node-title">{c.title}</span>
          </button>
        );
      })}
    </div>
  );
}
