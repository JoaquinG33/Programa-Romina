import { Fragment } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice } from '../components/common';
import { Icon } from '../components/Icon';
import { Illustration, UNIT_ART } from '../components/Illustration';
import { inline } from '../components/Md';
import { Refs } from '../components/Prov';
import { VisualFigure } from '../visuals/registry';
import { chapterById, chapterNumber, chapterRefs, neighbors, studyUnits } from '../../study';
import type { StudyChapter, StudyNode } from '../../study/parse';
import type { Ref } from '../../core/types';

// Material de estudio: manual digital por unidades y capítulos, para aprender los temas desde cero.
// Se distingue del Temario (explicaciones sintéticas para repasar) y de Práctica (entrenar).

const NOTE_LABEL: Record<string, string> = {
  vacio: 'Vacío documental',
  externo: 'Información externa al material',
  contraste: 'Las fuentes difieren',
  clave: 'Para fijar',
};

export default function Study({ unit, chapter }: { unit?: string; chapter?: string }) {
  const ch = chapter ? chapterById.get(chapter) : undefined;
  if (chapter && (!ch || ch.unit !== unit))
    return (
      <Page title="Capítulo no encontrado">
        <Notice kind="warn">
          No existe ese capítulo. <a href="#/estudio">Ver el material de estudio</a>
        </Notice>
      </Page>
    );
  return ch ? <Chapter ch={ch} /> : <StudyIndex focus={unit} />;
}

function StudyIndex({ focus }: { focus?: string }) {
  useEffect(() => {
    if (focus) document.getElementById(`u-${focus}`)?.scrollIntoView();
  }, [focus]);
  return (
    <Page title="Material de estudio" art="books" lead="Un manual para aprender cada tema desde el principio, con explicaciones completas, esquemas y referencias a las páginas de los libros. Para repasar está el Temario; para entrenar, Práctica.">
      <div class="study-index">
        {studyUnits.map((u) => (
          <section key={u.unit} id={`u-${u.unit}`} class={`study-unit tone-${u.unit}`} aria-labelledby={`h-${u.unit}`}>
            {/* Cada unidad es un desplegable: la cabecera abre y cierra su lista de capítulos.
                Llegando desde un enlace a la unidad (#/estudio/<unidad>), esa unidad arranca abierta. */}
            <details class="study-unit-drop" open={focus === u.unit}>
              <summary class="study-unit-head">
                <Illustration name={UNIT_ART[u.unit] ?? 'sprig'} class="study-unit-art" />
                <h2 id={`h-${u.unit}`} class="study-unit-title">
                  <span class="study-unit-code">Unidad {u.code}</span>
                  {u.title}
                </h2>
                <Icon name="chevronDown" size={20} class="study-unit-chev" />
              </summary>
              {u.chapters.length ? (
                <ol class="study-toc">
                  {u.chapters.map((c, i) => (
                    <li key={c.id}>
                      <a href={`#/estudio/${c.unit}/${c.id}`}>
                        <span class="study-toc-n">{i + 1}</span>
                        <span class="study-toc-main">
                          <span class="study-toc-title">{c.title}</span>
                          {c.subtitle && <span class="study-toc-sub">{c.subtitle}</span>}
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              ) : (
                <p class="muted small">Esta unidad todavía no tiene capítulos.</p>
              )}
            </details>
          </section>
        ))}
      </div>
    </Page>
  );
}

// En pantallas anchas el índice es una columna fija (siempre abierta); en angostas arranca plegado
// para que el capítulo quede a la vista y el índice se abra a pedido.
const WIDE_QUERY = '(min-width: 1101px)';
function useWideLayout() {
  const [wide, setWide] = useState(() => typeof matchMedia !== 'function' || matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(WIDE_QUERY);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

function Chapter({ ch }: { ch: StudyChapter }) {
  const data = useApp();
  const r = useRoute();
  const u = studyUnits.find((x) => x.unit === ch.unit)!;
  const n = chapterNumber(ch);
  const { prev, next } = neighbors(ch);
  const sec = r.query.get('s');
  const [currentSection, setCurrentSection] = useState<string>();

  // Seguir la lectura sin modificar la URL ni sumar entradas al historial.
  useEffect(() => {
    const headings = ch.sections.map(s => document.getElementById(s.id));
    let frame = 0;
    const update = () => {
      frame = 0;
      const limit = Math.max(100, window.innerHeight * 0.28);
      let current: string | undefined;
      for (const heading of headings) {
        if (!heading || heading.getBoundingClientRect().top > limit) break;
        current = heading.id;
      }
      setCurrentSection(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    schedule();
    window.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ch.id]);

  // Leer un capítulo cuenta como consulta en profundidad de sus conceptos (el mismo evento que el Temario).
  useEffect(() => {
    for (const c of ch.concepts) if (reg.conceptById.has(c)) app.recordView(c, 3);
  }, [ch.id]);
  useEffect(() => {
    if (sec) requestAnimationFrame(() => document.getElementById(sec)?.scrollIntoView());
  }, [ch.id, sec]);

  const concepts = ch.concepts.map((c) => reg.conceptById.get(c)).filter((c): c is NonNullable<typeof c> => !!c);
  const practice = concepts.filter((c) => (reg.questionsByConcept.get(c.id)?.length ?? 0) > 0).map((c) => c.id);
  const refs = chapterRefs(ch);
  const wide = useWideLayout();

  return (
    <Page
      title={ch.title}
      wide
      crumbs={[
        { href: '#/estudio', label: 'Material de estudio' },
        { href: `#/estudio?u=${u.unit}`, label: `Unidad ${u.code} · ${u.title}` },
      ]}
      heading={
        <>
          <span class="study-kicker">Capítulo {n}</span>
          {ch.title}
        </>
      }
      lead={ch.subtitle || undefined}
    >
      <div class={`study${data.prefs.showProvenance ? '' : ' no-cites'}`}>
        <aside class="study-aside" aria-label="Contenido del material">
          <details class="study-nav" open={wide} onClick={(e) => {
            if (!wide && (e.target as Element).closest('a')) e.currentTarget.open = false;
          }}>
            <summary>Contenido</summary>
            <nav aria-label="Unidades y capítulos">
              <ul class="study-nav-units">
                {studyUnits.map((x) => (
                  <li key={x.unit} class={x.unit === ch.unit ? 'is-current' : ''}>
                    {x.unit === ch.unit ? (
                      <>
                        <span class="study-nav-unit">{x.short}</span>
                        <ol class="study-nav-chapters">
                          {x.chapters.map((c) => (
                            <li key={c.id}>
                              <a href={`#/estudio/${c.unit}/${c.id}`} aria-current={c.id === ch.id ? 'page' : undefined}>
                                {c.title}
                              </a>
                              {c.id === ch.id && ch.sections.length > 1 && (
                                <ul class="study-nav-sections">
                                  {ch.sections.map((s) => (
                                    <li key={s.id}>
                                      <a aria-current={currentSection === s.id ? 'location' : undefined} href={`#/estudio/${ch.unit}/${ch.id}?s=${s.id}`}>{s.title}</a>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          ))}
                        </ol>
                      </>
                    ) : x.chapters.length ? (
                      <a href={`#/estudio/${x.unit}/${x.chapters[0].id}`}>{x.short}</a>
                    ) : (
                      <span class="muted">{x.short}</span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </aside>

        <article class="study-body">
          <Nodes nodes={ch.intro} k="intro" />
          {ch.sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id}>
              <h2 id={s.id}>{s.title}</h2>
              <Nodes nodes={s.nodes} k={s.id} />
            </section>
          ))}

          {(concepts.length > 0 || practice.length > 0) && (
            <aside class="study-next" aria-label="Repasar y practicar este capítulo">
              <h2 class="study-next-title">Después de leer</h2>
              <p>
                Repasá la síntesis de{' '}
                {concepts.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && (i === concepts.length - 1 ? ' y ' : ', ')}
                    <a href={`#/concepto/${c.id}`}>{c.title}</a>
                  </span>
                ))}{' '}
                en el Temario
                {practice.length > 0 && (
                  <>
                    , o <a href={`#/practica?concepto=${practice.join(',')}`}>practicá con preguntas</a> de este capítulo
                  </>
                )}
                .
              </p>
            </aside>
          )}

          {refs.length > 0 && (
            <details class="study-sources">
              <summary>Fuentes del capítulo</summary>
              <p class="small muted">Páginas del material de la unidad curricular en que se basa este capítulo. Cada enlace abre la página en el visor de fuentes.</p>
              <ul>
                {groupRefs(refs).map(([doc, list]) => (
                  <li key={doc}>
                    <Refs refs={list} />
                  </li>
                ))}
              </ul>
            </details>
          )}

          <nav class="study-pager" aria-label="Capítulos anterior y siguiente">
            {prev ? (
              <a href={`#/estudio/${prev.unit}/${prev.id}`} rel="prev">
                <span class="study-pager-dir">
                  <Icon name="arrowLeft" size={16} /> Anterior
                </span>
                <span class="study-pager-title">{prev.title}</span>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`#/estudio/${next.unit}/${next.id}`} rel="next" class="is-next">
                <span class="study-pager-dir">
                  Siguiente <Icon name="arrowRight" size={16} />
                </span>
                <span class="study-pager-title">{next.title}</span>
              </a>
            ) : (
              <span />
            )}
          </nav>
        </article>
      </div>
    </Page>
  );
}

function groupRefs(refs: ReturnType<typeof chapterRefs>) {
  const m = new Map<string, typeof refs>();
  for (const r of refs) m.set(r.doc, [...(m.get(r.doc) ?? []), r]);
  return [...m.entries()];
}

/** Citas de un bloque: discretas, al final del párrafo, enlazadas al visor de páginas. */
function Cite({ refs }: { refs: Ref[] }) {
  if (!refs.length) return null;
  return (
    <span class="cite">
      {' '}
      {refs.map((r, i) => (
        <Fragment key={i}>
          {/* Separador con espacios reales: permite cortar la línea entre citas en pantallas angostas. */}
          {i > 0 && (
            <span class="cite-sep" aria-hidden="true">
              {' · '}
            </span>
          )}
          <a class="cite-ref" href={`#/fuentes?doc=${r.doc}&p=${r.page}`} title={reg.sourceById.get(r.doc)?.title}>
            {reg.refLabel(r)}
          </a>
        </Fragment>
      ))}
    </span>
  );
}

function Nodes({ nodes, k }: { nodes: StudyNode[]; k: string }) {
  return (
    <>
      {nodes.map((n, i) => {
        const key = `${k}-${i}`;
        switch (n.t) {
          case 'p':
            return (
              <p key={key}>
                {inline(n.text, key, true)}
                <Cite refs={n.refs} />
              </p>
            );
          case 'h3':
            return (
              <h3 key={key} id={n.id}>
                {n.text}
              </h3>
            );
          case 'ul':
          case 'ol': {
            const L = n.t;
            return (
              <div key={key} class="study-list">
                <L>
                  {n.items.map((it, j) => (
                    <li key={j}>{inline(it, `${key}-${j}`, true)}</li>
                  ))}
                </L>
                <Cite refs={n.refs} />
              </div>
            );
          }
          case 'def':
            return (
              <p key={key} class="study-def">
                {n.term && <dfn>{n.term}.</dfn>} {inline(n.text, key, false)}
                <Cite refs={n.refs} />
              </p>
            );
          case 'note':
            return (
              <div key={key} class={`study-note note-${n.kind}`} role="note">
                <span class="study-note-label">{NOTE_LABEL[n.kind]}</span>
                <p>
                  {inline(n.text, key, false)}
                  <Cite refs={n.refs} />
                </p>
              </div>
            );
          case 'table':
            return (
              <figure key={key} class="study-table">
                <div class="table-wrap">
                  <table class="table">
                    {n.caption && <caption>{inline(n.caption, `${key}-c`, false)}</caption>}
                    <thead>
                      <tr>
                        {n.head.map((h, j) => (
                          <th key={j} scope="col">
                            {inline(h, `${key}-h${j}`, false)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {n.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, j) =>
                            j === 0 ? (
                              <th key={j} scope="row">
                                {inline(cell, `${key}-${ri}-${j}`, false)}
                              </th>
                            ) : (
                              <td key={j}>{inline(cell, `${key}-${ri}-${j}`, false)}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {n.refs.length > 0 && (
                  <figcaption>
                    <Cite refs={n.refs} />
                  </figcaption>
                )}
              </figure>
            );
          case 'figure':
            return (
              <div key={key} class="study-figure">
                <VisualFigure id={n.id} />
              </div>
            );
          case 'cycle': {
            const c = reg.cycleById.get(n.id);
            return (
              <div key={key} class="study-figure">
                <VisualFigure id={n.id} />
                {c && (
                  <p class="study-figure-link">
                    <a href={`#/animacion/${c.id}`}>
                      <Icon name="play" size={14} /> Ver el ciclo animado paso a paso
                    </a>
                  </p>
                )}
              </div>
            );
          }
        }
      })}
    </>
  );
}
