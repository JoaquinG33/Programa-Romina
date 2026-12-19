import { useEffect, useMemo, useState } from 'preact/hooks';
import { reg } from '../state';
import { useRoute, go } from '../router';
import { Page, Notice, Tabs, UnitTag } from '../components/common';
import { PROV_HELP, PROV_LABEL, Refs } from '../components/Prov';
import type { Provenance } from '../../core/types';
import type { SourcePages } from '../../search/index';

const cache = new Map<string, SourcePages | null>();
async function loadDoc(id: string): Promise<SourcePages | null> {
  if (cache.has(id)) return cache.get(id)!;
  try {
    const res = await fetch(`./sources/${id}.json`);
    const d = res.ok ? ((await res.json()) as SourcePages) : null;
    cache.set(id, d);
    return d;
  } catch {
    cache.set(id, null);
    return null;
  }
}

type Tab = 'fuentes' | 'procedencia' | 'contradicciones' | 'brechas' | 'cobertura';

export default function Sources() {
  const r = useRoute();
  const doc = r.query.get('doc');
  const page = Number(r.query.get('p') ?? 1);
  const [tab, setTab] = useState<Tab>('fuentes');
  if (doc) return <Viewer doc={doc} page={page} />;
  return (
    <Page title="Fuentes y rigor" art="books" crumbs={[{ href: '#/ajustes', label: 'Ajustes' }]} lead="De dónde sale cada contenido, qué no cubren las fuentes y dónde se contradicen.">
      <Tabs<Tab>
        label="Secciones"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'fuentes', label: 'Documentos' },
          { id: 'procedencia', label: 'Etiquetas' },
          { id: 'contradicciones', label: `Contradicciones (${reg.contradictions.length})` },
          { id: 'brechas', label: 'Brechas' },
          { id: 'cobertura', label: 'Cobertura' },
        ]}
      />
      {tab === 'fuentes' && <Docs />}
      {tab === 'procedencia' && <ProvInfo />}
      {tab === 'contradicciones' && <Contradictions />}
      {tab === 'brechas' && <Gaps />}
      {tab === 'cobertura' && <Coverage />}
    </Page>
  );
}

function Docs() {
  return (
    <section class="section">
      <p class="small">
        Las referencias citan la <strong>página del PDF</strong> (1 = primera) y, cuando se conoce el desfase, la página impresa del libro. El texto de las páginas solo se puede consultar si esta instalación incluye la extracción local (no se distribuye por derechos de autor).
      </p>
      <table class="table sources-table">
        <thead>
          <tr>
            <th scope="col">Documento</th>
            <th scope="col">Archivo</th>
            <th scope="col">Página impresa = PDF +</th>
            <th scope="col">Texto</th>
          </tr>
        </thead>
        <tbody>
          {reg.pack.sources.map((s) => (
            <tr key={s.id}>
              <th scope="row">
                <a href={`#/fuentes?doc=${s.id}&p=1`}>{s.title}</a>
              </th>
              <td class="small"><span class="source-label" aria-hidden="true">Archivo</span>{s.file}</td>
              <td class="num"><span class="source-label" aria-hidden="true">Página impresa = PDF +</span>{s.printedOffset === null ? '—' : s.printedOffset >= 0 ? `+${s.printedOffset}` : s.printedOffset}</td>
              <td class="small"><span class="source-label" aria-hidden="true">Texto</span>{s.ocr ? 'OCR (verificar citas)' : s.scanned ? 'Escaneado' : 'Texto digital'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ProvInfo() {
  return (
    <dl class="section prov-list">
      {(Object.keys(PROV_LABEL) as Provenance[]).map((p) => (
        <div key={p}>
          <dt>
            <span class={`prov prov-${p}`}>{PROV_LABEL[p]}</span>
          </dt>
          <dd>{PROV_HELP[p]}</dd>
        </div>
      ))}
    </dl>
  );
}

function Contradictions() {
  return (
    <ul class="section stack">
      {reg.contradictions.map((c) => (
        <li key={c.id} class="panel">
          <h2 class="h4">
            {c.topic} <UnitTag unit={c.unit} />
          </h2>
          <p>{c.detail}</p>
          <p class="small">
            <strong>Cómo se resolvió:</strong> {c.resolution}
          </p>
          <p class="small">
            <Refs refs={c.refs} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function Gaps() {
  return (
    <section class="section">
      <p class="small">Puntos del programa (Contenido.pdf) que las fuentes no cubren o cubren de forma insuficiente, y cómo se trataron.</p>
      {reg.units.map((u) =>
        u.gaps?.length ? (
          <div key={u.id} class="section">
            <h2 class="h4">
              <UnitTag unit={u.id} /> {u.title}
            </h2>
            <ul>
              {u.gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </section>
  );
}

function Coverage() {
  const rows = useMemo(
    () =>
      reg.units.map((u) => {
        const cs = reg.conceptsByUnit.get(u.id) ?? [];
        const blocks = cs.flatMap((c) => [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.analogy, c.applications, c.misconceptions].filter(Boolean));
        const byProv = (p: Provenance) => blocks.filter((b) => b!.prov === p).length;
        return {
          u,
          concepts: cs.length,
          questions: reg.questions.filter((q) => q.unit === u.id).length,
          cards: reg.cards.filter((c) => reg.conceptById.get(c.concept)?.unit === u.id).length,
          terms: reg.glossary.filter((g) => g.unit === u.id).length,
          blocks: blocks.length,
          fuente: byProv('fuente'),
          elaboracion: byProv('elaboracion'),
          complementaria: byProv('complementaria'),
          verificar: byProv('verificar'),
        };
      }),
    [],
  );
  return (
    <section class="section">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Unidad</th>
              <th scope="col">Conceptos</th>
              <th scope="col">Preguntas</th>
              <th scope="col">Tarjetas</th>
              <th scope="col">Términos</th>
              <th scope="col">Bloques fuente</th>
              <th scope="col">Elaboración</th>
              <th scope="col">Complementaria</th>
              <th scope="col">A verificar</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.u.id}>
                <th scope="row">
                  <UnitTag unit={r.u.id} />
                </th>
                <td class="num">{r.concepts}</td>
                <td class="num">{r.questions}</td>
                <td class="num">{r.cards}</td>
                <td class="num">{r.terms}</td>
                <td class="num">
                  {r.fuente} ({Math.round((r.fuente / Math.max(1, r.blocks)) * 100)} %)
                </td>
                <td class="num">{r.elaboracion}</td>
                <td class="num">{r.complementaria}</td>
                <td class="num">{r.verificar}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="small muted">La matriz completa programa × fuente está en docs/COVERAGE_MATRIX.md.</p>
    </section>
  );
}

function Viewer({ doc, page }: { doc: string; page: number }) {
  const meta = reg.sourceById.get(doc);
  const [data, setData] = useState<SourcePages | null | undefined>(undefined);
  useEffect(() => {
    setData(undefined);
    loadDoc(doc).then(setData);
  }, [doc]);
  const p = data?.pages.find((x) => x.page === page);
  const max = data ? Math.max(0, ...data.pages.map((x) => x.page)) : 0;
  const printed = meta?.printedOffset !== null && meta?.printedOffset !== undefined ? page + meta.printedOffset : null;
  // Usos de esta página en el contenido.
  const uses = useMemo(() => {
    const hit = (refs?: { doc: string; page: number; to?: number }[]) => (refs ?? []).some((r) => r.doc === doc && page >= r.page && page <= (r.to ?? r.page));
    return reg.concepts.filter((c) => [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.misconceptions].some((b) => b && hit(b.refs)));
  }, [doc, page]);

  return (
    <Page title={meta?.title ?? doc} crumbs={[{ href: '#/ajustes', label: 'Ajustes' }, { href: '#/fuentes', label: 'Fuentes y rigor' }]} lead={`Página ${page} del PDF${printed ? ` · página impresa ${printed}` : ''}`} actions={<a class="btn btn-ghost" href="#/fuentes">Todas las fuentes</a>}>
      <nav class="btn-row" aria-label="Páginas">
        <button type="button" class="btn btn-sm" disabled={page <= 1} onClick={() => go(`#/fuentes?doc=${doc}&p=${page - 1}`)}>
          ← Anterior
        </button>
        <label class="field-inline">
          <span>Página</span>
          <input type="number" min={1} max={max || undefined} value={page} onChange={(e) => go(`#/fuentes?doc=${doc}&p=${Math.max(1, Number((e.target as HTMLInputElement).value) || 1)}`)} />
        </label>
        <button type="button" class="btn btn-sm" disabled={!!max && page >= max} onClick={() => go(`#/fuentes?doc=${doc}&p=${page + 1}`)}>
          Siguiente →
        </button>
      </nav>
      {meta?.ocr && <Notice kind="warn">Texto obtenido por OCR (confianza media): puede tener errores de reconocimiento. Verificá con el PDF original.</Notice>}
      {data === undefined && <p class="muted">Cargando…</p>}
      {data === null && (
        <Notice kind="info">
          El texto de esta fuente no está incluido en esta instalación (se genera localmente con <code>npm run extract</code> a partir de los PDF y no se distribuye). Abrí el archivo <strong>{meta?.file}</strong> en la página {page}.
        </Notice>
      )}
      {data && !p && <Notice kind="warn">La página {page} no existe en este documento ({max} páginas).</Notice>}
      {p && <pre class="source-text">{p.text || '(página sin texto: probablemente una figura)'}</pre>}
      {uses.length > 0 && (
        <section class="section">
          <h2 class="h4">Conceptos que citan esta página</h2>
          <ul class="link-list">
            {uses.map((c) => (
              <li key={c.id}>
                <a href={`#/concepto/${c.id}`}>{c.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
