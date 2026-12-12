import { useMemo, useState } from 'preact/hooks';
import { app, reg } from '../state';
import { useRoute } from '../router';
import { Notice } from '../components/common';
import { Refs, ProvBadge } from '../components/Prov';
import { CycleDiagram } from '../visuals/CycleDiagram';
import { shuffle } from '../../core/text';
import { isBranched, placementIssues, placementOk } from '../../core/cycle-graph';
import type { Ploidy } from '../../core/types';

// Laboratorio de ciclos: (1) ordenar etapas, (2) asignar ploidía, (3) ubicar la meiosis.
// Todo se corrige contra los datos de `cycles.ts`, cada uno con sus páginas de origen.

const PLOIDIES: Ploidy[] = ['n', '2n', 'n+n', '3n'];
type Step = 'orden' | 'ploidia' | 'meiosis' | 'fin';

export default function LabCiclos() {
  const r = useRoute();
  const cycles = [...reg.cycleById.values()];
  const [cid, setCid] = useState(r.query.get('ciclo') ?? cycles[0].id);
  const cycle = reg.cycleById.get(cid) ?? cycles[0];
  return (
    <div>
      <label class="field-inline">
        <span>Ciclo</span>
        <select value={cycle.id} onChange={(e) => setCid((e.target as HTMLSelectElement).value)}>
          {cycles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <CycleExercise key={cycle.id} cycleId={cycle.id} />
    </div>
  );
}

function CycleExercise({ cycleId }: { cycleId: string }) {
  const cycle = reg.cycleById.get(cycleId)!;
  const n = cycle.stages.length;
  // La primera etapa queda fija como punto de partida: el ciclo es circular.
  const initial = useMemo(() => [0, ...shuffle(cycle.stages.slice(1).map((_, i) => i + 1))], [cycleId]);
  const [order, setOrder] = useState<number[]>(initial);
  const [step, setStep] = useState<Step>('orden');
  const [ploidy, setPloidy] = useState<Record<string, Ploidy | ''>>({});
  const [meiosis, setMeiosis] = useState<string[]>([]);
  const [scores, setScores] = useState<{ orden?: number; ploidia?: number; meiosis?: number }>({});
  const [checked, setChecked] = useState(false);

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (i === 0 || j < 1 || j >= n) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    setOrder(o);
  };
  // En ciclos ramificados (pino, angiosperma) las vías masculina y femenina pueden intercalarse:
  // cuenta como bien ubicada la etapa que queda después de las que la originan y antes de las que origina.
  const branched = isBranched(cycle);
  const names = (ks: number[]) => ks.map((k) => `«${cycle.stages[k].label}»`).join(' y ');
  const branchHint = (s: number) => {
    const { after, before } = placementIssues(cycle, order, s);
    return [after.length ? `va después de ${names(after)}` : '', before.length ? `va antes de ${names(before)}` : ''].filter(Boolean).join('; ');
  };
  const stageOk = (s: number, i: number) => (branched ? placementOk(cycle, order, s) : s === i);
  const orderScore = () => order.filter((s, i) => stageOk(s, i)).length / n;
  // En las plantas heterospóricas hay dos meiosis (micro- y megasporangio): se piden todas.
  const meiosisStages = cycle.stages.filter((s) => s.event === 'meiosis');
  const meiosisIds = meiosisStages.map((s) => s.id);
  const meiosisOk = meiosis.length === meiosisIds.length && meiosis.every((m) => meiosisIds.includes(m));
  const toggleMeiosis = (id: string) =>
    setMeiosis(meiosisIds.length > 1 ? (meiosis.includes(id) ? meiosis.filter((x) => x !== id) : [...meiosis, id]) : [id]);
  const finish = async (s: typeof scores) => {
    const vals = Object.values(s).filter((x): x is number => typeof x === 'number');
    await app.recordLab('lab-ciclos', cycle.concepts, vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  return (
    <div class="lab">
      <p class="muted small">
        {cycle.organism} · {cycle.kind} <ProvBadge prov={cycle.prov} />
      </p>
      <ol class="stepper" aria-label="Pasos del laboratorio">
        {(['orden', 'ploidia', 'meiosis'] as const).map((s, i) => (
          <li key={s} class={step === s ? 'is-current' : scores[s] !== undefined ? 'is-done' : ''} aria-current={step === s ? 'step' : undefined}>
            {i + 1}. {s === 'orden' ? 'Ordenar etapas' : s === 'ploidia' ? 'Asignar ploidía' : 'Ubicar la meiosis'}
          </li>
        ))}
      </ol>

      {step === 'orden' && (
        <section>
          <p>Ordená las etapas a partir de «{cycle.stages[0].label}». Usá los botones ↑ ↓.</p>
          {branched && <p class="small muted">Este ciclo tiene dos vías que avanzan en paralelo (masculina y femenina) y convergen en la fecundación: cualquier intercalado que respete qué etapa origina a cuál es correcto.</p>}
          <ol class="order-list">
            {order.map((s, i) => {
              const st = cycle.stages[s];
              const ok = checked ? stageOk(s, i) : null;
              return (
                <li key={st.id} class={ok === null ? '' : ok ? 'is-ok' : 'is-bad'}>
                  <span class="order-n">{i + 1}</span>
                  <span class="grow">{st.label}</span>
                  {i > 0 && !checked && (
                    <span class="btn-row">
                      <button type="button" class="btn btn-sm btn-ghost" aria-label={`Subir ${st.label}`} disabled={i <= 1} onClick={() => move(i, -1)}>
                        ↑
                      </button>
                      <button type="button" class="btn btn-sm btn-ghost" aria-label={`Bajar ${st.label}`} disabled={i >= n - 1} onClick={() => move(i, 1)}>
                        ↓
                      </button>
                    </span>
                  )}
                  {ok === false && !branched && <span class="small muted">debía ir en {cycle.stages.findIndex((x) => x.id === st.id) + 1}</span>}
                  {ok === false && branched && <span class="small muted">{branchHint(s)}</span>}
                </li>
              );
            })}
          </ol>
          {!checked ? (
            <button type="button" class="btn btn-primary" onClick={() => { setChecked(true); if (scores.orden === undefined) setScores({ ...scores, orden: orderScore() }); }}>
              Comprobar orden
            </button>
          ) : (
            <>
              <Notice kind={orderScore() === 1 ? 'ok' : 'warn'}>
                {Math.round(orderScore() * n)} de {n} etapas en su lugar. {orderScore() < 1 && 'Revisá qué proceso conecta cada etapa con la siguiente.'}
              </Notice>
              <p class="btn-row">
                {orderScore() < 1 && (
                  <button type="button" class="btn" onClick={() => setChecked(false)}>
                    Corregir el orden
                  </button>
                )}
                <button type="button" class="btn btn-primary" onClick={() => { setChecked(false); setStep('ploidia'); }}>
                  Siguiente: ploidía
                </button>
              </p>
              {orderScore() < 1 && <p class="small muted">El puntaje registrado es el del primer intento; corregir sirve para fijar la secuencia.</p>}
            </>
          )}
        </section>
      )}

      {step === 'ploidia' && (
        <section>
          <p>Indicá la ploidía de cada etapa (n = haploide, 2n = diploide, n+n = dicarión, 3n = triploide).</p>
          <table class="table">
            <tbody>
              {cycle.stages.map((st) => {
                const ok = checked ? ploidy[st.id] === st.ploidy : null;
                return (
                  <tr key={st.id} class={ok === null ? '' : ok ? 'is-ok' : 'is-bad'}>
                    <th scope="row">{st.label}</th>
                    <td>
                      <select aria-label={`Ploidía de ${st.label}`} value={ploidy[st.id] ?? ''} disabled={checked} onChange={(e) => setPloidy({ ...ploidy, [st.id]: (e.target as HTMLSelectElement).value as Ploidy })}>
                        <option value="">—</option>
                        {PLOIDIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td class="small">{checked && !ok && <>Correcto: {st.ploidy}</>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!checked ? (
            <button type="button" class="btn btn-primary" disabled={cycle.stages.some((s) => !ploidy[s.id])} onClick={() => {
              setChecked(true);
              setScores({ ...scores, ploidia: cycle.stages.filter((s) => ploidy[s.id] === s.ploidy).length / n });
            }}>
              Comprobar ploidía
            </button>
          ) : (
            <button type="button" class="btn btn-primary" onClick={() => { setChecked(false); setStep(meiosisStages.length ? 'meiosis' : 'fin'); if (!meiosisStages.length) finish(scores); }}>
              Siguiente
            </button>
          )}
        </section>
      )}

      {step === 'meiosis' && meiosisStages.length > 0 && (
        <section>
          <p>
            {meiosisIds.length > 1 ? (
              <>¿A qué etapas se llega mediante la <strong>meiosis</strong>? En este ciclo hay {meiosisIds.length}: marcalas todas.</>
            ) : (
              <>¿A qué etapa se llega mediante la <strong>meiosis</strong>?</>
            )}
          </p>
          <div class="choice-grid" role={meiosisIds.length > 1 ? 'group' : 'radiogroup'} aria-label="Etapa a la que se llega por meiosis">
            {cycle.stages.map((st) => {
              const sel = meiosis.includes(st.id);
              const right = meiosisIds.includes(st.id);
              return (
                <button key={st.id} type="button" role={meiosisIds.length > 1 ? 'checkbox' : 'radio'} aria-checked={sel} disabled={checked}
                  class={`btn choice${sel ? ' is-selected' : ''}${checked && right ? ' is-ok' : ''}${checked && sel && !right ? ' is-bad' : ''}`}
                  onClick={() => toggleMeiosis(st.id)}>
                  {st.label}
                </button>
              );
            })}
          </div>
          {!checked ? (
            <button type="button" class="btn btn-primary" disabled={meiosis.length === 0} onClick={() => { setChecked(true); setScores({ ...scores, meiosis: meiosisOk ? 1 : 0 }); }}>
              Comprobar
            </button>
          ) : (
            <>
              <Notice kind={meiosisOk ? 'ok' : 'warn'}>
                {meiosisStages.map((m) => (
                  <span key={m.id} style={{ display: 'block' }}>
                    La meiosis produce «{m.label}»: {m.caption}
                  </span>
                ))}
              </Notice>
              <button type="button" class="btn btn-primary" onClick={() => { setStep('fin'); finish(scores); }}>
                Ver resultado
              </button>
            </>
          )}
        </section>
      )}

      {step === 'fin' && (
        <section>
          <Notice kind="info">
            Orden: {Math.round((scores.orden ?? 0) * 100)} % · Ploidía: {Math.round((scores.ploidia ?? 0) * 100)} %
            {scores.meiosis !== undefined && <> · Meiosis: {scores.meiosis ? 'correcta' : 'incorrecta'}</>}
          </Notice>
          <CycleDiagram cycle={cycle} idPrefix="lab" />
          <p class="small">{cycle.summary}</p>
          <p class="small">
            <Refs refs={cycle.refs} />
          </p>
          <p class="btn-row">
            <a class="btn" href={`#/animacion/${cycle.id}`}>
              Ver la animación paso a paso
            </a>
            {cycle.concepts.map((c) => (
              <a key={c} class="btn btn-ghost" href={`#/concepto/${c}`}>
                {reg.conceptById.get(c)?.title}
              </a>
            ))}
          </p>
        </section>
      )}
    </div>
  );
}
