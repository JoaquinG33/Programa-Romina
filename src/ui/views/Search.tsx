import { useEffect, useMemo, useState } from 'preact/hooks';
import { reg } from '../state';
import { useRoute, go } from '../router';
import { Page, Notice, UnitTag } from '../components/common';
import { Icon } from '../components/Icon';
import { buildIndex, loadSourceIndex, search, snippet, type DocKind, type Hit } from '../../search/index';

const KIND_LABEL: Record<DocKind, string> = { estudio: 'Material de estudio', concepto: 'Conceptos', termino: 'Glosario', pregunta: 'Preguntas', visual: 'Visuales', ciclo: 'Ciclos', fuente: 'Texto de las fuentes' };

let sourceIdx: Awaited<ReturnType<typeof loadSourceIndex>> | undefined;

export default function Search() {
  const r = useRoute();
  const q0 = r.query.get('q') ?? '';
  const [q, setQ] = useState(q0);
  const [kinds, setKinds] = useState<DocKind[]>([]);
  const [src, setSrc] = useState<'off' | 'loading' | 'ready' | 'missing'>(sourceIdx ? 'ready' : sourceIdx === null ? 'missing' : 'off');
  const idx = useMemo(() => buildIndex(reg), []);
  useEffect(() => setQ(q0), [q0]);

  const loadSources = async () => {
    setSrc('loading');
    sourceIdx = await loadSourceIndex(reg.pack.sources.map((s) => s.id));
    setSrc(sourceIdx ? 'ready' : 'missing');
  };

  const hits: Hit[] = q.trim().length < 2 ? [] : search(idx, q, kinds.length ? kinds.filter((k) => k !== 'fuente') : undefined);
  const srcHits: Hit[] =
    src === 'ready' && sourceIdx && q.trim().length >= 3 && (!kinds.length || kinds.includes('fuente'))
      ? sourceIdx.ms.search(q).slice(0, 30).map((h) => {
          const d = sourceIdx!.docs.get(String(h.id))!;
          return { ...d, score: h.score, snippet: snippet(d.text, q) };
        })
      : [];
  const all = [...hits, ...srcHits];
  const groups = (Object.keys(KIND_LABEL) as DocKind[]).map((k) => [k, all.filter((h) => h.kind === k)] as const).filter(([, l]) => l.length);

  return (
    <Page title="Búsqueda" art="magnifier" lead="Material de estudio, conceptos, glosario, preguntas, visuales y ciclos. También podés buscar en el texto de las fuentes.">
      <form class="toolbar" role="search" onSubmit={(e) => { e.preventDefault(); go(`#/buscar?q=${encodeURIComponent(q)}`); }}>
        <label class="search-field" style={{ maxWidth: "36rem" }}>
          <span class="sr-only">Buscar</span>
          <Icon name="search" size={18} />
          <input type="search" value={q} autoFocus onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="Ej.: heterosporia, núcleos polares, micorriza" />
        </label>
        <button type="submit" class="btn btn-primary">Buscar</button>
      </form>
      <fieldset class="chips">
        <legend class="sr-only">Filtrar por tipo</legend>
        {(Object.keys(KIND_LABEL) as DocKind[]).map((k) => (
          <label key={k} class="chip-check">
            <input type="checkbox" checked={kinds.includes(k)} onChange={() => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])} /> {KIND_LABEL[k]}
          </label>
        ))}
      </fieldset>
      <details class="more small" style={{ margin: "var(--sp-3) 0 var(--sp-4)" }}>
        <summary>Cómo funciona la búsqueda</summary>
        <p class="muted small">Ignora tildes y mayúsculas, completa prefijos, tolera erratas leves e incluye los sinónimos del glosario. No es una búsqueda semántica: no entiende paráfrasis ni preguntas en lenguaje natural.</p>
      </details>
      {src === 'off' && (
        <p>
          <button type="button" class="btn btn-quiet btn-sm" onClick={loadSources}>
            Buscar también en el texto de los PDF
          </button>{' '}
          <span class="muted small">Carga ≈2,6 MB de texto extraído, solo si está disponible en esta instalación.</span>
        </p>
      )}
      {src === 'loading' && <p class="muted">Cargando el texto de las fuentes…</p>}
      {src === 'missing' && <Notice kind="warn">El texto de las fuentes no está en esta instalación (se genera localmente con <code>npm run extract</code> y no se distribuye por derechos de autor).</Notice>}
      {q.trim().length >= 2 && all.length === 0 && <p>Sin resultados para «{q}». Probá con otra palabra o una forma más corta.</p>}
      {groups.map(([k, list]) => (
        <section key={k} class="section">
          <h2 class="h4">
            {KIND_LABEL[k]} ({list.length})
          </h2>
          <ul class="results">
            {list.map((h) => (
              <li key={h.id}>
                <a href={h.href}>{h.title}</a> {h.unit && <UnitTag unit={h.unit} />}
                {h.kind === 'fuente' && h.doc && <span class="muted small"> · {reg.sourceById.get(h.doc)?.short}</span>}
                <p class="small muted">{h.snippet}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  );
}
