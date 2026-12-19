import { useMemo, useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { Page, Notice } from '../components/common';
import { Icon } from '../components/Icon';
import { buildPlan, type BlockKind, type PlanBlock } from '../../engine/planner';
import type { PlanSettings } from '../../core/progress';
import { fmtMinutes } from '../../core/text';
import { chapterForConcept } from '../../study/registry';

/** Días de descanso en orden lunes → domingo (el valor es getDay(): 0 = domingo). */
const WEEK: { d: number; short: string; long: string }[] = [
  { d: 1, short: 'L', long: 'lunes' },
  { d: 2, short: 'M', long: 'martes' },
  { d: 3, short: 'X', long: 'miércoles' },
  { d: 4, short: 'J', long: 'jueves' },
  { d: 5, short: 'V', long: 'viernes' },
  { d: 6, short: 'S', long: 'sábado' },
  { d: 0, short: 'D', long: 'domingo' },
];

/** «Aprender» lleva al capítulo del material de estudio que desarrolla el concepto; si no hay, a la explicación del concepto. */
export function learnHref(concepts: string[]): string {
  const c = concepts[0];
  if (!c) return '#/estudio';
  const ch = chapterForConcept(c);
  return ch ? `#/estudio/${ch.unit}/${ch.id}` : `#/concepto/${c}`;
}

const KIND_HREF: Record<BlockKind, (concepts: string[]) => string> = {
  aprender: learnHref,
  practicar: (c) => (c.length ? `#/practica?concepto=${c.join(',')}` : '#/practica'),
  tarjetas: () => '#/tarjetas',
  repasar: () => '#/repaso',
  simulacro: () => '#/examen',
};
const KIND_LABEL: Record<BlockKind, string> = { aprender: 'Aprender', practicar: 'Practicar', tarjetas: 'Tarjetas', repasar: 'Repasar', simulacro: 'Simulacro' };
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T00:00:00').toLocaleDateString('es-UY', o);
const title = (id: string) => reg.conceptById.get(id)?.title ?? id;

export default function Planner() {
  const data = useApp();
  const [s, setS] = useState<PlanSettings>(data.plan);
  const [saved, setSaved] = useState(false);
  const mastery = app.mastery();
  const plan = useMemo(() => buildPlan(reg, s, mastery), [s, data.version]);
  const today = plan.days[0];
  const upd = (p: Partial<PlanSettings>) => {
    setS({ ...s, ...p });
    setSaved(false);
  };
  const configured = !!data.plan.examDate;
  // Las duraciones del plan están en minutos.
  const totalToday = today && !today.rest ? today.blocks.reduce((a, b) => a + b.minutes, 0) : 0;
  const toggle = (list: number[] | string[], v: never) => ((list as never[]).includes(v) ? (list as never[]).filter((x) => x !== v) : [...(list as never[]), v]);

  const lead = configured ? (
    <>
      Examen el {fmtDay(data.plan.examDate!, { day: 'numeric', month: 'long' })} · {fmtMinutes(data.plan.dailyMinutes)} por día
      {data.plan.goal ? <> · {data.plan.goal}</> : null}
    </>
  ) : (
    'Indicá la fecha del examen y el tiempo disponible. El plan se recalcula con tu progreso real.'
  );

  return (
    <Page title="Plan de estudio" art="calendar" lead={lead}>
      {plan.warnings.length === 1 && <Notice kind="warn">{plan.warnings[0]}</Notice>}
      {plan.warnings.length > 1 && (
        <Notice kind="warn">
          <strong>A tener en cuenta</strong>
          <ul>
            {plan.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}

      {today && (
        <section class="section" aria-labelledby="h-today">
          <div class="section-bar">
            <h2 id="h-today">Hoy</h2>
            {totalToday > 0 && <span class="section-bar-meta">{fmtMinutes(totalToday)} en total</span>}
          </div>
          {today.rest ? <p class="muted">Hoy es día de descanso.</p> : <TodayList blocks={today.blocks} />}
        </section>
      )}

      <details class="disclosure" open={!configured}>
        <summary>{configured ? 'Configurar el plan' : 'Configurar el plan (empezá por acá)'}</summary>
        <div class="disclosure-body">
          <form
            class="plan-form"
            onSubmit={async (e) => {
              e.preventDefault();
              await app.setPlan(s);
              setSaved(true);
            }}
          >
            <div class="plan-form-grid">
              <label class="field">
                <span class="field-label">Fecha del examen</span>
                <input type="date" value={s.examDate ?? ''} onChange={(e) => upd({ examDate: (e.target as HTMLInputElement).value || null })} />
              </label>
              <label class="field">
                <span class="field-label">Minutos por día</span>
                <input type="number" min={10} max={300} step={5} value={s.dailyMinutes} onChange={(e) => upd({ dailyMinutes: Math.max(10, Math.min(300, Number((e.target as HTMLInputElement).value) || 45)) })} />
              </label>
              <label class="field plan-form-goal">
                <span class="field-label">Meta <span class="field-opt">(opcional)</span></span>
                <input type="text" value={s.goal} placeholder="Ej.: aprobar el parcial de algas y hongos" onInput={(e) => upd({ goal: (e.target as HTMLInputElement).value })} />
              </label>
            </div>

            <fieldset class="plan-fieldset">
              <legend>Días de descanso</legend>
              <div class="weekdays">
                {WEEK.map((w) => (
                  <label key={w.d} class="weekday" title={w.long}>
                    <input type="checkbox" checked={s.restDays.includes(w.d)} onChange={() => upd({ restDays: toggle(s.restDays, w.d as never) as number[] })} />
                    <span aria-hidden="true">{w.short}</span>
                    <span class="sr-only">{w.long}</span>
                  </label>
                ))}
              </div>
              <p class="field-help">{s.restDays.length ? `${s.restDays.length} día${s.restDays.length === 1 ? '' : 's'} por semana sin estudio.` : 'Sin días de descanso.'}</p>
            </fieldset>

            <fieldset class="plan-fieldset">
              <legend>Unidades prioritarias</legend>
              <p class="field-help">Se estudian primero. Si no marcás ninguna, se sigue el orden del programa.</p>
              <div class="check-grid">
                {reg.units.map((u) => (
                  <label key={u.id} class="check-row">
                    <input type="checkbox" checked={s.priorityUnits.includes(u.id)} onChange={() => upd({ priorityUnits: toggle(s.priorityUnits, u.id as never) as string[] })} />
                    <span class="check-code">{u.code}</span>
                    <span>{u.short}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <p class="btn-row">
              <button type="submit" class="btn btn-primary">
                Guardar plan
              </button>
              {saved && (
                <span class="muted small" role="status">
                  Guardado.
                </span>
              )}
            </p>
          </form>
        </div>
      </details>

      {plan.days.length > 1 && (
        <section class="section" aria-labelledby="h-next">
          <h2 id="h-next">Próximos días</h2>
          <div class="agenda-wrap">
            <table class="agenda">
              <caption class="sr-only">Actividades planificadas por día, con su tema y duración</caption>
              <thead>
                <tr>
                  <th scope="col" class="ag-date">Fecha</th>
                  <th scope="col" class="ag-kind">Actividad</th>
                  <th scope="col">Tema</th>
                  <th scope="col" class="ag-min">Duración</th>
                </tr>
              </thead>
              {plan.days.slice(1).map((d) => {
                const label = fmtDay(d.date, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\.$/, '');
                if (d.rest)
                  return (
                    <tbody key={d.date} class="ag-day is-rest">
                      <tr>
                        <th scope="row" class="ag-date">{label}</th>
                        <td class="ag-kind muted">Descanso</td>
                        <td class="ag-topic" />
                        <td class="ag-min" />
                      </tr>
                    </tbody>
                  );
                return (
                  <tbody key={d.date} class="ag-day">
                    {d.blocks.map((b, i) => (
                      <tr key={i}>
                        {i === 0 && (
                          <th scope="rowgroup" rowSpan={d.blocks.length} class="ag-date">
                            {label}
                          </th>
                        )}
                        <td class="ag-kind">
                          <a href={KIND_HREF[b.kind](b.concepts)}>{KIND_LABEL[b.kind]}</a>
                        </td>
                        <td class="ag-topic">
                          <Topic block={b} />
                        </td>
                        <td class="ag-min">{fmtMinutes(b.minutes)}</td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        </section>
      )}

      {plan.days.length > 0 && (
        <details class="disclosure" open={plan.dropped.length > 0}>
          <summary>Balance de tiempo{plan.dropped.length > 0 ? ` · ${plan.dropped.length} conceptos no entran` : ''}</summary>
          <div class="disclosure-body">
            <p>
              Contenido pendiente: ≈{fmtMinutes(plan.needed)} de estudio inicial · tiempo asignable: ≈{fmtMinutes(plan.available)}.
              {plan.dropped.length > 0 && <> No entran {plan.dropped.length} conceptos (los de menor importancia): aumentá el tiempo diario o priorizá unidades.</>}
            </p>
            {plan.dropped.length > 0 && (
              <details class="more">
                <summary>Conceptos que quedan fuera</summary>
                <ul class="small">
                  {plan.dropped.map((c) => (
                    <li key={c}>
                      <a href={`#/concepto/${c}`}>{title(c)}</a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <p class="muted small">
              Supuestos: ≈8–28 min para estudiar un concepto por primera vez según dificultad e importancia; el tiempo restante se reparte entre tarjetas, práctica intercalada y repaso. La última semana prioriza simulacros y repaso.
            </p>
          </div>
        </details>
      )}
    </Page>
  );
}

/** Lista de actividades de hoy: acción, propósito, temas y duración alineada a la derecha. */
function TodayList({ blocks }: { blocks: PlanBlock[] }) {
  return (
    <ul class="rows no-icon today-list">
      {blocks.map((b, i) => (
        <li key={i}>
          <a class="row-link" href={KIND_HREF[b.kind](b.concepts)}>
            <span class="row-main">
              <span class="row-title">{KIND_LABEL[b.kind]}</span>
              <span class="row-desc">
                {b.label}
                {b.concepts.length > 0 && (
                  <>
                    {' — '}
                    <span class="today-topics">{b.concepts.map(title).join(' · ')}</span>
                  </>
                )}
              </span>
            </span>
            <span class="row-meta">
              <span class="row-num">{fmtMinutes(b.minutes)}</span>
              <Icon name="chevronRight" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Temas de una actividad: los dos primeros visibles; el resto, a un clic, sin truncar títulos. */
function Topic({ block }: { block: PlanBlock }) {
  if (!block.concepts.length) return <span class="muted">{block.label}</span>;
  const names = block.concepts.map(title);
  if (names.length <= 2) return <span>{names.join(' · ')}</span>;
  return (
    <details class="ag-more">
      <summary>
        {names.slice(0, 2).join(' · ')} <span class="ag-more-n">y {names.length - 2} más</span>
      </summary>
      <span class="ag-more-rest">{names.slice(2).join(' · ')}</span>
    </details>
  );
}
