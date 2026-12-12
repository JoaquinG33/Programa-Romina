import { useMemo, useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { Page, Notice, UnitChips } from '../components/common';
import { buildPlan, type BlockKind } from '../../engine/planner';
import type { PlanSettings } from '../../core/progress';
import { fmtMin } from '../../core/text';

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const KIND_HREF: Record<BlockKind, (concepts: string[]) => string> = {
  aprender: (c) => (c[0] ? `#/concepto/${c[0]}` : '#/biblioteca'),
  practicar: (c) => (c.length ? `#/practica?concepto=${c.join(',')}` : '#/practica'),
  tarjetas: () => '#/tarjetas',
  repasar: () => '#/repaso',
  simulacro: () => '#/examen',
};
const KIND_LABEL: Record<BlockKind, string> = { aprender: 'Aprender', practicar: 'Practicar', tarjetas: 'Tarjetas', repasar: 'Repasar', simulacro: 'Simulacro' };
const fmtDay = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T00:00:00').toLocaleDateString('es-UY', o);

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
  const totalToday = today && !today.rest ? today.blocks.reduce((a, b) => a + b.minutes, 0) : 0;

  const lead = configured ? (
    <>
      Examen el {fmtDay(data.plan.examDate!, { day: 'numeric', month: 'long' })} · {data.plan.dailyMinutes} min por día
      {data.plan.goal ? <> · {data.plan.goal}</> : null}
    </>
  ) : (
    'Indicá la fecha del examen y el tiempo disponible. El plan se recalcula con tu progreso real.'
  );

  return (
    <Page title="Plan de estudio" lead={lead}>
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
        <section class="section">
          <h2 class="section-head">
            Hoy{totalToday ? <span class="muted small"> · ≈{fmtMin(totalToday)}</span> : null}
          </h2>
          {today.rest ? (
            <p class="muted">Hoy es día de descanso.</p>
          ) : (
            <div class="today">
              <DayBlocks blocks={today.blocks} />
            </div>
          )}
        </section>
      )}

      <details class="disclosure" open={!configured}>
        <summary>{configured ? 'Configurar el plan' : 'Configurar el plan (empezá por acá)'}</summary>
        <div class="disclosure-body">
          <form
            class="form plan-form"
            onSubmit={async (e) => {
              e.preventDefault();
              await app.setPlan(s);
              setSaved(true);
            }}
          >
            <div class="form-row">
              <label class="field">
                <span class="field-label">Fecha del examen</span>
                <input type="date" value={s.examDate ?? ''} onChange={(e) => upd({ examDate: (e.target as HTMLInputElement).value || null })} />
              </label>
              <label class="field">
                <span class="field-label">Minutos por día</span>
                <input type="number" min={10} max={300} step={5} value={s.dailyMinutes} onChange={(e) => upd({ dailyMinutes: Math.max(10, Math.min(300, Number((e.target as HTMLInputElement).value) || 45)) })} />
              </label>
              <label class="field grow">
                <span class="field-label">Meta (opcional)</span>
                <input type="text" value={s.goal} placeholder="Ej.: aprobar el parcial de algas y hongos" onInput={(e) => upd({ goal: (e.target as HTMLInputElement).value })} />
              </label>
            </div>
            <fieldset>
              <legend>Días de descanso</legend>
              <div class="chips">
                {DAYS.map((d, i) => (
                  <label key={d} class="chip-check">
                    <input type="checkbox" checked={s.restDays.includes(i)} onChange={() => upd({ restDays: s.restDays.includes(i) ? s.restDays.filter((x) => x !== i) : [...s.restDays, i] })} /> {d}
                  </label>
                ))}
              </div>
            </fieldset>
            <UnitChips legend="Unidades prioritarias" value={s.priorityUnits} onChange={(v) => upd({ priorityUnits: v })} />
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
        <section class="section">
          <h2 class="section-head">Próximos días</h2>
          <ol class="plan-days">
            {plan.days.slice(1).map((d) => (
              <li key={d.date} class={d.rest ? 'is-rest' : ''}>
                <h3 class="h5">{fmtDay(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
                {d.rest ? <p class="muted small">Descanso</p> : <DayBlocks blocks={d.blocks} compact />}
              </li>
            ))}
          </ol>
        </section>
      )}

      {plan.days.length > 0 && (
        <details class="disclosure" open={plan.dropped.length > 0}>
          <summary>Balance de tiempo{plan.dropped.length > 0 ? ` · ${plan.dropped.length} conceptos no entran` : ''}</summary>
          <div class="disclosure-body">
            <p>
              Contenido pendiente: ≈{fmtMin(plan.needed)} de estudio inicial · tiempo asignable: ≈{fmtMin(plan.available)}.
              {plan.dropped.length > 0 && <> No entran {plan.dropped.length} conceptos (los de menor importancia): aumentá el tiempo diario o priorizá unidades.</>}
            </p>
            {plan.dropped.length > 0 && (
              <details class="more">
                <summary>Conceptos que quedan fuera</summary>
                <ul class="small">
                  {plan.dropped.map((c) => (
                    <li key={c}>
                      <a href={`#/concepto/${c}`}>{reg.conceptById.get(c)?.title}</a>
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

function DayBlocks({ blocks, compact }: { blocks: ReturnType<typeof buildPlan>['days'][number]['blocks']; compact?: boolean }) {
  return (
    <ul class={`plan-blocks${compact ? ' compact' : ''}`}>
      {blocks.map((b, i) => (
        <li key={i} class={`pb pb-${b.kind}`}>
          <a href={KIND_HREF[b.kind](b.concepts)}>
            <strong>{KIND_LABEL[b.kind]}</strong> · {b.minutes} min
          </a>
          {!compact && <span class="small"> — {b.label}</span>}
          {b.concepts.length > 0 && (
            <span class="small muted">
              {' '}
              ({b.concepts.slice(0, compact ? 2 : 6).map((c) => reg.conceptById.get(c)?.title).join(', ')}
              {b.concepts.length > (compact ? 2 : 6) ? '…' : ''})
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
