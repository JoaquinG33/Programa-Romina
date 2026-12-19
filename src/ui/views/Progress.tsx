import { app, reg, useApp } from '../state';
import { Page, Meter, pct, fmtDate, UnitTag, Empty } from '../components/common';
import { unitProgress, LEVEL_LABEL, LEVEL_HELP, type MasteryLevel } from '../../engine/mastery';
import { isDue } from '../../engine/srs';
import { report } from '../../engine/exam';
import { DAY } from '../../core/text';

const LEVELS: MasteryLevel[] = ['nuevo', 'consultado', 'en-practica', 'comprendido', 'consolidado', 'dominado'];
const MODE_LABEL: Record<string, string> = { examen: 'Examen', practica: 'Práctica', adaptativo: 'Adaptativo', diagnostico: 'Diagnóstico', repaso: 'Repaso' };

/** Estadísticas y progreso detallado. Primero un resumen; después el detalle por unidad, concepto y simulacro. */
export default function Progress() {
  const data = useApp();
  const m = app.mastery();
  const answers = app.answers();
  const now = Date.now();
  const week = answers.filter((a) => now - a.at < 7 * DAY);
  const weekAcc = week.length ? week.reduce((s, a) => s + a.score, 0) / week.length : null;
  const due = [...data.cards.values()].filter((c) => c.reps > 0 && isDue(c)).length;
  const practiced = reg.concepts.filter((c) => m.get(c.id)?.practiced);
  const strengths = practiced
    .filter((c) => m.get(c.id)!.attempts >= 2)
    .sort((a, b) => m.get(b.id)!.score - m.get(a.id)!.score)
    .slice(0, 5);
  const weaknesses = practiced
    .slice()
    .sort((a, b) => m.get(a.id)!.score - m.get(b.id)!.score)
    .filter((c) => !strengths.slice(0, 3).includes(c))
    .slice(0, 5);
  const levelCounts = LEVELS.map((l) => [l, reg.concepts.filter((c) => m.get(c.id)?.level === l).length] as const);

  return (
    <Page title="Progreso" art="growth" lead="Resumen de tu actividad y del dominio estimado. El dominio se calcula solo con lo que respondés.">
      {answers.length === 0 && data.exams.length === 0 ? (
        <Empty title="Todavía no hay evidencia de aprendizaje">
          <p>Las estadísticas aparecen cuando respondés preguntas, calificás tarjetas o terminás un simulacro. Leer una explicación cuenta como «consultado», no como dominio.</p>
          <p class="btn-row" style={{ justifyContent: 'center' }}>
            <a class="btn btn-primary" href="#/examen?modo=diagnostico">
              Hacer el diagnóstico inicial
            </a>
            <a class="btn btn-ghost" href="#/practica">
              Practicar
            </a>
          </p>
        </Empty>
      ) : (
        <>
          <section aria-labelledby="h-sum">
            <h2 id="h-sum" class="sr-only">
              Resumen
            </h2>
            <dl class="facts">
              <div>
                <dt>conceptos con práctica</dt>
                <dd>
                  {practiced.length}/{reg.concepts.length}
                </dd>
              </div>
              <div>
                <dt>respuestas en 7 días</dt>
                <dd>{week.length}</dd>
              </div>
              <div>
                <dt>precisión en 7 días</dt>
                <dd>{pct(weekAcc)}</dd>
              </div>
              <div>
                <dt>tarjetas para repasar</dt>
                <dd>{due ? <a href="#/tarjetas">{due}</a> : 0}</dd>
              </div>
              <div>
                <dt>simulacros</dt>
                <dd>{data.exams.length}</dd>
              </div>
            </dl>
          </section>

          <div class="grid-2 section">
            <section aria-labelledby="h-weak">
              <h2 id="h-weak">Para reforzar</h2>
              {weaknesses.length === 0 ? (
                <p class="muted small">Aparecerán cuando practiques: se ordenan por el dominio estimado más bajo.</p>
              ) : (
                <ul class="concept-list">
                  {weaknesses.map((c) => (
                    <li key={c.id}>
                      <a href={`#/concepto/${c.id}`}>{c.title}</a>
                      <span class="muted small">
                        {pct(m.get(c.id)!.score)} · {m.get(c.id)!.errors} error{m.get(c.id)!.errors === 1 ? '' : 'es'} · <a href={`#/practica?concepto=${c.id}`}>Practicar</a>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section aria-labelledby="h-strong">
              <h2 id="h-strong">Fortalezas</h2>
              {strengths.length === 0 ? (
                <p class="muted small">Hacen falta al menos dos intentos por concepto para considerarlo.</p>
              ) : (
                <ul class="concept-list">
                  {strengths.map((c) => (
                    <li key={c.id}>
                      <a href={`#/concepto/${c.id}`}>{c.title}</a>
                      <span class="muted small">
                        {pct(m.get(c.id)!.score)} · {LEVEL_LABEL[m.get(c.id)!.level]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <section class="section" aria-labelledby="h-units">
        <div class="section-head">
          <h2 id="h-units">Detalle por unidad</h2>
          <details class="help">
            <summary>¿Cómo se calcula?</summary>
            <div>
              <p>
                Para cada concepto se combina la precisión de tus respuestas (ponderada por recencia y dificultad), la cantidad de evidencia (una sola respuesta correcta no alcanza)
                y la retención estimada según el tiempo desde la última práctica. Leer una explicación cuenta como «consultado», nunca como dominio.
              </p>
              <dl class="levels">
                {LEVELS.map((l) => (
                  <div key={l} style={{ display: 'contents' }}>
                    <dt>
                      <span class={`lv-badge lv-${l}`}>{LEVEL_LABEL[l]}</span>
                    </dt>
                    <dd>{LEVEL_HELP[l]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </details>
        </div>
        <div class="table-wrap">
          <table class="table">
            <caption class="sr-only">Dominio estimado y estado de los conceptos por unidad</caption>
            <thead>
              <tr>
                <th scope="col">Unidad</th>
                <th scope="col">Dominio estimado</th>
                <th scope="col" class="num">
                  Practicados
                </th>
                <th scope="col" class="num">
                  Comprendidos o más
                </th>
                <th scope="col" class="num">
                  Dominados
                </th>
              </tr>
            </thead>
            <tbody>
              {reg.units.map((u) => {
                const p = unitProgress(reg, u.id, m);
                return (
                  <tr key={u.id}>
                    <th scope="row">
                      <a href={`#/unidad/${u.id}`}>
                        <UnitTag unit={u.id} />
                      </a>
                    </th>
                    <td>
                      {p.practiced > 0 ? (
                        <span class="meter-row">
                          <Meter value={p.score} label={`Dominio de ${u.title}`} size="sm" /> <span class="num">{pct(p.score)}</span>
                        </span>
                      ) : (
                        <span class="no-evidence">Sin evidencia</span>
                      )}
                    </td>
                    <td class="num">
                      {p.practiced}/{p.total}
                    </td>
                    <td class="num">{p.counts.comprendido + p.counts.consolidado + p.counts.dominado}</td>
                    <td class="num">{p.counts.dominado}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p class="legend-row" aria-label="Conceptos por nivel de dominio">
          {levelCounts.map(([l, n]) => (
            <span key={l} class={`lv-badge lv-${l}`}>
              {LEVEL_LABEL[l]} · {n}
            </span>
          ))}
        </p>
      </section>

      {data.exams.length > 0 && (
        <section class="section" aria-labelledby="h-exams">
          <div class="section-head">
            <h2 id="h-exams">Simulacros</h2>
            <a class="link-arrow" href="#/examen">
              Nuevo simulacro
            </a>
          </div>
          <div class="table-wrap">
            <table class="table">
              <caption class="sr-only">Últimos simulacros</caption>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Modo</th>
                  <th scope="col" class="num">
                    Preguntas
                  </th>
                  <th scope="col" class="num">
                    Resultado
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.exams.slice(0, 10).map((e) => {
                  const rp = report(reg, e);
                  return (
                    <tr key={e.id}>
                      <td>
                        <a href={`#/examen?informe=${e.id}`}>{fmtDate(e.at)}</a>
                      </td>
                      <td>{MODE_LABEL[e.mode] ?? e.mode}</td>
                      <td class="num">{rp.total}</td>
                      <td class="num">{pct(rp.score)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Page>
  );
}
