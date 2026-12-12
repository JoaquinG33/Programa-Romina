import { useEffect, useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { Page, Tabs, SpeakButton, pct, Notice } from '../components/common';
import { BlockView } from '../components/Prov';
import { LAB_TITLES } from '../labs/meta';
import { VisualFigure } from '../visuals/registry';
import { LEVEL_LABEL, LEVEL_HELP } from '../../engine/mastery';
import { plain } from '../../core/text';
import type { Block, Concept } from '../../core/types';

type Depth = '1' | '2' | '3';

function speechText(c: Concept, d: Depth): string {
  const parts: (Block | undefined)[] = [c.quick];
  if (d !== '1') parts.push(c.definition, c.plain, ...c.general, c.examples);
  if (d === '3') parts.push(...(c.deep ?? []), c.applications, c.misconceptions);
  return `${c.title}. ` + parts.filter(Boolean).map((b) => plain(b!.text)).join('. ');
}

export default function ConceptView({ id }: { id: string }) {
  const data = useApp();
  const c = reg.conceptById.get(id);
  const [depth, setDepth] = useState<Depth>(String(data.prefs.depth) as Depth);
  const [answered, setAnswered] = useState<Record<number, string>>({});

  useEffect(() => {
    if (c) app.recordView(c.id, Number(depth) as 1 | 2 | 3);
  }, [id, depth]);

  if (!c) return <Page title="Concepto no encontrado"><Notice kind="warn">No existe el concepto «{id}». <a href="#/biblioteca">Ver explicaciones</a></Notice></Page>;
  const cm = app.mastery().get(c.id)!;
  const unitConcepts = reg.topoOrder((reg.conceptsByUnit.get(c.unit) ?? []).map((x) => x.id));
  const idx = unitConcepts.findIndex((x) => x.id === c.id);
  const prev = unitConcepts[idx - 1];
  const next = unitConcepts[idx + 1];
  const nq = reg.questionsByConcept.get(c.id)?.length ?? 0;
  const nf = reg.cardsByConcept.get(c.id)?.length ?? 0;

  const u = reg.unitById.get(c.unit);
  const hasMedia = (c.animations ?? []).length > 0 || (c.labs ?? []).length > 0;
  const related = (c.related ?? []).map((r) => reg.conceptById.get(r)).filter((x): x is Concept => !!x);

  return (
    <Page
      title={c.title}
      crumbs={[
        { href: "#/biblioteca", label: "Unidades" },
        { href: `#/unidad/${c.unit}`, label: u ? `${u.code} · ${u.short}` : c.unit },
      ]}
      lead={
        <span class="concept-meta">
          <span title={LEVEL_HELP[cm.level]} class={`lv-badge lv-${cm.level}`}>
            {LEVEL_LABEL[cm.level]}
          </span>
          {cm.practiced && <span>dominio estimado {pct(cm.score)}</span>}
          <span>{c.importance}</span>
          <span>dificultad {c.difficulty}/3</span>
        </span>
      }
      actions={
        <>
          {nq > 0 && (
            <a class="btn btn-primary" href={`#/practica?concepto=${c.id}`}>
              Practicar
            </a>
          )}
          {nf > 0 && (
            <a class="btn" href={`#/tarjetas?concepto=${c.id}`}>
              Tarjetas
            </a>
          )}
          <a class="btn btn-ghost" href={`#/feynman?concepto=${c.id}`}>
            Explicarlo con tus palabras
          </a>
        </>
      }
    >
      <div class="concept-layout">
        <div>
          <div class="depth-bar">
            <Tabs
              variant="seg"
              label="Nivel de detalle"
              value={depth}
              onChange={(d) => setDepth(d)}
              items={[
                { id: "1", label: "Repaso · 1 min" },
                { id: "2", label: "Comprensión · 5 min" },
                { id: "3", label: "Profundo" },
              ]}
            />
            <span class="focus-hide">
              <SpeakButton text={speechText(c, depth)} label="Escuchar" />
            </span>
          </div>

          <article class="reading" aria-live="polite">
            <BlockView block={c.quick} title={depth === "1" ? "En un minuto" : "Idea central"} />
            {depth !== "1" && (
              <>
                {c.definition && <BlockView block={c.definition} title="Definición" />}
                {c.plain && <BlockView block={c.plain} title="En palabras simples" />}
                {c.general.length > 0 && (
                  <section>
                    <h3 class="block-title">Explicación</h3>
                    {c.general.map((b, i) => (
                      <BlockView key={i} block={b} />
                    ))}
                  </section>
                )}
                {c.examples && <BlockView block={c.examples} title="Ejemplos" />}
                {c.analogy && <BlockView block={c.analogy} title="Analogía" />}
              </>
            )}
            {depth === "3" && (
              <>
                {(c.deep ?? []).length > 0 && (
                  <section>
                    <h3 class="block-title">Profundización</h3>
                    {c.deep!.map((b, i) => (
                      <BlockView key={i} block={b} />
                    ))}
                  </section>
                )}
                {c.applications && <BlockView block={c.applications} title="Aplicaciones e importancia" />}
              </>
            )}
            {depth !== "1" && c.misconceptions && <BlockView block={c.misconceptions} title="Errores comunes" />}
          </article>
          {depth === "1" && (
            <p class="small muted">
              <button type="button" class="linklike" onClick={() => setDepth("2")}>
                Seguir con la explicación completa
              </button>
            </p>
          )}

          {(c.visuals ?? []).length > 0 && depth !== "1" && (
            <section class="section" aria-labelledby="h-vis">
              <h2 id="h-vis" class="h3">Esquemas</h2>
              {c.visuals!.map((v) => (
                <VisualFigure key={v} id={v} />
              ))}
            </section>
          )}

          {(c.checks ?? []).length > 0 && (
            <section class="section" aria-labelledby="h-checks">
              <h2 id="h-checks" class="h3">Preguntas de comprensión</h2>
              <p class="section-sub">Respondé con tus palabras antes de seguir. No se califican: comparalas con la explicación.</p>
              <ol class="checks">
                {c.checks!.map((q, i) => (
                  <li key={i}>
                    <label for={`chk-${i}`}>{q}</label>
                    <textarea id={`chk-${i}`} rows={2} value={answered[i] ?? ""} onInput={(e) => setAnswered({ ...answered, [i]: (e.target as HTMLTextAreaElement).value })} />
                  </li>
                ))}
              </ol>
            </section>
          )}

          <nav class="pager" aria-label="Conceptos de la unidad">
            {prev ? (
              <a href={`#/concepto/${prev.id}`}>
                <span class="pager-dir">← Anterior</span>
                {prev.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`#/concepto/${next.id}`}>
                <span class="pager-dir">Siguiente →</span>
                {next.title}
              </a>
            ) : (
              <span />
            )}
          </nav>
        </div>

        <aside class="concept-aside focus-hide" aria-label="Relacionado con este concepto">
          {(c.prereqs ?? []).length > 0 && (
            <section>
              <h2>Conviene saber antes</h2>
              <ul>
                {(c.prereqs ?? []).map((p) => (
                  <li key={p}>
                    <a href={`#/concepto/${p}`}>{reg.conceptById.get(p)?.title ?? p}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {hasMedia && (
            <section>
              <h2>Ver y experimentar</h2>
              <ul>
                {(c.animations ?? []).map((a) => (
                  <li key={a}>
                    <a href={`#/animacion/${a}`}>Animación: {reg.cycleById.get(a)?.title ?? a}</a>
                  </li>
                ))}
                {(c.labs ?? []).map((l) => (
                  <li key={l}>
                    <a href={`#/lab/${l}`}>Laboratorio: {LAB_TITLES[l] ?? l}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {related.length > 0 && (
            <section>
              <h2>Relacionados</h2>
              <ul>
                {related.map((rc) => (
                  <li key={rc.id}>
                    <a href={`#/concepto/${rc.id}`}>{rc.title}</a> <span class="muted xsmall">{reg.unitById.get(rc.unit)?.short}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2>Otras formas de estudiarlo</h2>
            <ul>
              <li>
                <a href="#/mapa">Ubicarlo en el mapa</a>
              </li>
              <li>
                <a href={`#/tutor?concepto=${c.id}`}>Conversar con el tutor socrático</a>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </Page>
  );
}
