import { useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { Page, Empty, fmtDate, UnitTag, Seg } from '../components/common';
import { Icon } from '../components/Icon';
import { Md } from '../components/Md';
import { Refs } from '../components/Prov';
import { ERROR_INFO } from '../../engine/grading';
import type { ErrorType } from '../../core/progress';
import { buildNotebook, type ErrorStatus } from '../../engine/notebook';

type Status = ErrorStatus;
type View = 'pendientes' | Status | 'todos';
const STATUS_LABEL: Record<Status, string> = { recurrente: 'Recurrente', abierto: 'Abierto', superado: 'Superado' };
const STATUS_HELP: Record<Status, string> = {
  recurrente: 'Fallaste esta pregunta dos o más veces, o el concepto acumula tres errores o más.',
  abierto: 'Error reciente sin dos aciertos posteriores en el mismo concepto.',
  superado: 'Después del último error acertaste al menos dos veces preguntas del concepto, en días distintos.',
};

export default function Errors() {
  const data = useApp();
  const [view, setView] = useState<View>('pendientes');
  const [unit, setUnit] = useState('');
  const [type, setType] = useState<ErrorType | ''>('');
  const answers = app.answers();
  const all = buildNotebook(answers, data.notes);
  const pending = all.filter((e) => e.status !== 'superado');
  const byView = (e: (typeof all)[number]) => (view === 'todos' ? true : view === 'pendientes' ? e.status !== 'superado' : e.status === view);
  const list = all.filter((e) => byView(e) && (!unit || e.last.unit === unit) && (!type || e.type === type));
  const counts = (Object.keys(ERROR_INFO) as ErrorType[]).map((k) => [k, pending.filter((e) => e.type === k).length] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

  // Conceptos con más errores pendientes: lo primero para reforzar.
  const conceptCount = new Map<string, number>();
  for (const e of pending) for (const c of e.last.concepts) conceptCount.set(c, (conceptCount.get(c) ?? 0) + 1);
  const topConcepts = [...conceptCount].sort((a, b) => b[1] - a[1]).slice(0, 4);

  if (all.length === 0)
    return (
      <Page title="Cuaderno de errores" art="errata">
        <Empty title="Todavía no registraste errores.">
          <p>Cada respuesta incorrecta en cuestionarios, repaso o simulacro aparece acá con su tipo de error, tu nota y ejercicios alternativos.</p>
          <p>
            <a class="btn btn-primary" href="#/practica">
              Ir a los cuestionarios
            </a>
          </p>
        </Empty>
      </Page>
    );

  const n = (s: Status) => all.filter((e) => e.status === s).length;
  const filtersActive = !!unit || !!type;

  return (
    <Page
      title="Cuaderno de errores"
      lead={`${pending.length} ${pending.length === 1 ? "pendiente" : "pendientes"} (${n('recurrente')} recurrentes) · ${n('superado')} superados`}
      actions={
        pending.length > 0 && (
          <a class="btn btn-primary" href="#/practica?soloErrores=1">
            <Icon name="target" /> Practicar lo pendiente
          </a>
        )
      }
    >
      {topConcepts.length > 0 && (
        <section class="section">
          <h2 class="section-head">Conceptos para reforzar</h2>
          <ul class="rows no-icon">
            {topConcepts.map(([c, k]) => {
              const con = reg.conceptById.get(c);
              if (!con) return null;
              return (
                <li key={c}>
                  <a class="row-link" href={`#/concepto/${c}`}>
                    <span class="row-main">
                      <span class="row-title">{con.title}</span>
                      <span class="row-desc">
                        {k} {k === 1 ? 'error pendiente' : 'errores pendientes'}
                      </span>
                    </span>
                    <span class="row-meta">
                      <UnitTag unit={con.unit} />
                      <Icon name="chevronRight" />
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {counts.length > 0 && (
        <details class="disclosure">
          <summary>Patrones de error ({counts.length})</summary>
          <div class="disclosure-body">
            <ul class="pattern-list">
              {counts.map(([k, c]) => (
                <li key={k}>
                  <strong>
                    {ERROR_INFO[k].label} · {c}
                  </strong>{' '}
                  <span class="small muted">{ERROR_INFO[k].advice}</span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      <section class="section">
        <h2 class="section-head">Errores</h2>
        <div class="toolbar">
          <Seg<View>
            name="err-view"
            label="Estado"
            value={view}
            onChange={setView}
            items={[
              { id: 'pendientes', label: `Pendientes (${pending.length})` },
              { id: 'recurrente', label: `Recurrentes (${n('recurrente')})` },
              { id: 'superado', label: `Superados (${n('superado')})` },
              { id: 'todos', label: 'Todos' },
            ]}
          />
        </div>
        <details class="disclosure" open={filtersActive}>
          <summary>Filtrar por unidad o tipo{filtersActive ? ' (activos)' : ''}</summary>
          <div class="disclosure-body toolbar">
            <label class="field-inline">
              <span>Unidad</span>
              <select value={unit} onChange={(e) => setUnit((e.target as HTMLSelectElement).value)}>
                <option value="">Todas</option>
                {reg.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} · {u.short}
                  </option>
                ))}
              </select>
            </label>
            <label class="field-inline">
              <span>Tipo</span>
              <select value={type} onChange={(e) => setType((e.target as HTMLSelectElement).value as ErrorType | '')}>
                <option value="">Todos</option>
                {(Object.keys(ERROR_INFO) as ErrorType[]).map((k) => (
                  <option key={k} value={k}>
                    {ERROR_INFO[k].label}
                  </option>
                ))}
              </select>
            </label>
            {filtersActive && (
              <button
                type="button"
                class="btn btn-quiet btn-sm"
                onClick={() => {
                  setUnit('');
                  setType('');
                }}
              >
                Quitar filtros
              </button>
            )}
          </div>
        </details>

        {list.length === 0 ? (
          <p class="muted">{view === 'pendientes' && !filtersActive ? 'No tenés errores pendientes. Buen trabajo.' : 'No hay errores con estos filtros.'}</p>
        ) : (
          <ul class="error-list">
            {list.map((e) => {
              const q = reg.questionById.get(e.question);
              if (!q) return null;
              const alt = q.concepts
                .flatMap((c) => reg.questionsByConcept.get(c) ?? [])
                .filter((x, i, arr) => x.id !== q.id && arr.findIndex((y) => y.id === x.id) === i && !answers.some((a) => a.question === x.id && a.correct))
                .slice(0, 3);
              const note = data.notes.get(e.question);
              return (
                <li key={e.question} class={`error-item err-${e.status}`}>
                  <div class="error-head">
                    <span class={`status status-${e.status}`} title={STATUS_HELP[e.status]}>
                      {STATUS_LABEL[e.status]}
                    </span>
                    <UnitTag unit={q.unit} />
                    <span>{ERROR_INFO[e.type].label}</span>
                    <span>
                      {e.errors.length} {e.errors.length === 1 ? 'error' : 'errores'} · último {fmtDate(e.last.at)}
                    </span>
                  </div>
                  <div class="error-prompt">
                    <Md text={q.prompt} glossary={false} />
                  </div>
                  <div class="error-actions">
                    <a class="btn btn-sm" href={`#/practica?pregunta=${q.id}`}>
                      <Icon name="refresh" /> Reintentar
                    </a>
                    {q.concepts.slice(0, 2).map((c) => (
                      <a key={c} class="btn btn-quiet btn-sm" href={`#/concepto/${c}`}>
                        Repasar {reg.conceptById.get(c)?.title}
                      </a>
                    ))}
                  </div>
                  <details class="more">
                    <summary>Razonamiento, nota y alternativas</summary>
                    <div class="error-detail">
                      <Md text={q.reasoning} glossary={false} />
                      <p class="small">
                        <Refs refs={q.refs} />
                      </p>
                      <div class="toolbar">
                        <label class="field-inline">
                          <span>Tipo de error</span>
                          <select value={e.type} onChange={(ev) => app.saveNote({ question: e.question, note: note?.note, type: (ev.target as HTMLSelectElement).value as ErrorType })}>
                            {(Object.keys(ERROR_INFO) as ErrorType[]).map((k) => (
                              <option key={k} value={k}>
                                {ERROR_INFO[k].label}
                                {k === e.autoType ? ' (automático)' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label class="field">
                        <span class="field-label">Tu nota: ¿qué confundiste?</span>
                        <input type="text" value={note?.note ?? ''} onChange={(ev) => app.saveNote({ question: e.question, type: note?.type, note: (ev.target as HTMLInputElement).value })} />
                      </label>
                      {(alt.length > 0 || q.concepts.length > 2) && (
                        <div class="error-actions">
                          {alt.map((a, i) => (
                            <a key={a.id} class="btn btn-ghost btn-sm" href={`#/practica?pregunta=${a.id}`}>
                              Ejercicio alternativo {i + 1}
                            </a>
                          ))}
                          {q.concepts.slice(2).map((c) => (
                            <a key={c} class="btn btn-quiet btn-sm" href={`#/concepto/${c}`}>
                              Repasar {reg.conceptById.get(c)?.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Page>
  );
}
