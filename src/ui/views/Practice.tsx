import { useMemo, useState } from 'preact/hooks';
import type { Question, QuestionType } from '../../core/types';
import { app, reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice, pct, UnitChips, Seg } from '../components/common';
import { Icon } from '../components/Icon';
import { QuestionView, type Answered } from '../components/QuestionView';
import { assemble, pool, TYPE_LABEL } from '../../engine/exam';
import type { ExamConfig } from '../../core/progress';

const ALL_TYPES = Object.keys(TYPE_LABEL) as QuestionType[];
const HIGHER = ['aplicar', 'analizar', 'evaluar', 'crear'];

export default function Practice() {
  useApp();
  const r = useRoute();
  const qId = r.query.get('pregunta');
  const conceptQ = r.query.get('concepto');
  const conceptList = conceptQ ? conceptQ.split(',').filter((c) => reg.conceptById.has(c)) : [];
  const concept = conceptList[0] ?? null;
  const unitQ = r.query.get('unidad');
  const nivel = r.query.get('nivel');

  const [units, setUnits] = useState<string[]>(unitQ ? [unitQ] : [...new Set(conceptList.map((c) => reg.conceptById.get(c)!.unit))]);
  const [types, setTypes] = useState<QuestionType[]>([]);
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<ExamConfig['difficulty']>('mixta');
  const [onlyErrors, setOnlyErrors] = useState(r.query.get('soloErrores') === '1');
  const [session, setSession] = useState<Question[] | null>(null);
  const [i, setI] = useState(0);
  const [log, setLog] = useState<Answered[]>([]);

  const cfg: ExamConfig = { units, types, count, difficulty, mode: 'practica', duration: null, onlyErrors, concepts: conceptList.length ? conceptList : undefined };
  const available = useMemo(() => pool(reg, cfg).length, [units.join(), types.join(), difficulty, conceptQ, onlyErrors]);

  const start = () => {
    let qs = assemble(reg, cfg, app.mastery(), app.answers());
    if (nivel === 'aplicar') {
      const hi = qs.filter((q) => HIGHER.includes(q.bloom) || q.type === 'case' || q.type === 'diagram');
      if (hi.length) qs = hi;
    }
    setSession(qs);
    setI(0);
    setLog([]);
  };

  // pregunta única (desde el buscador o un enlace)
  if (qId) {
    const q = reg.questionById.get(qId);
    if (!q) return <Page title="Pregunta no encontrada"><Notice kind="warn">No existe la pregunta «{qId}».</Notice></Page>;
    return (
      <Page title="Pregunta" narrow crumbs={[{ href: "#/practica", label: "Cuestionarios" }]}>
        <QuestionView q={q} mode="practica" feedback onAnswered={() => undefined} />
        <p>
          <a href={`#/practica?concepto=${q.concepts[0]}`}>Más preguntas de este concepto →</a>
        </p>
      </Page>
    );
  }

  if (session) {
    if (session.length === 0)
      return (
        <Page title="Cuestionario">
          <Notice kind="warn">No hay preguntas con esos filtros.</Notice>
          <button type="button" class="btn" onClick={() => setSession(null)}>
            Volver
          </button>
        </Page>
      );
    if (i >= session.length) return <Summary log={log} onRestart={start} onBack={() => setSession(null)} />;
    return (
      <Page title="Cuestionario" narrow lead={conceptList.length ? conceptList.map((c) => reg.conceptById.get(c)?.title).join(", ") : undefined}>
        <div class="session-bar">
          <progress class="progress" max={session.length} value={i} aria-label={`Pregunta ${i + 1} de ${session.length}`} />
          <span class="count">
            {i + 1} de {session.length}
          </span>
          <button type="button" class="btn btn-ghost btn-sm" onClick={() => setI(session.length)}>
            Terminar
          </button>
        </div>
        <QuestionView
          key={session[i].id}
          q={session[i]}
          mode="practica"
          feedback
          index={i}
          total={session.length}
          onAnswered={(a) => setLog([...log, a])}
          onNext={() => setI(i + 1)}
          nextLabel={i + 1 < session.length ? 'Siguiente pregunta' : 'Ver resumen'}
        />
      </Page>
    );
  }

  const advanced = types.length + (difficulty !== "mixta" ? 1 : 0) + (onlyErrors ? 1 : 0);
  return (
    <Page title="Cuestionarios" art="pots" lead="Preguntas con corrección inmediata y explicación. La selección prioriza tus conceptos más débiles y lo que no viste hace tiempo.">
      {concept && (
        <Notice>
          {conceptList.length > 1 ? "Conceptos" : "Concepto"}: <strong>{conceptList.map((c) => reg.conceptById.get(c)?.title).join(", ")}</strong>
          {nivel === "aplicar" ? " (preguntas de aplicación y análisis)" : ""}. <a href="#/practica">Practicar todo el temario</a>
        </Notice>
      )}
      <form
        class="form"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        {!concept && <UnitChips value={units} onChange={setUnits} />}
        <div class="field">
          <span class="field-label">Cantidad de preguntas</span>
          <Seg<number> name="count" label="Cantidad de preguntas" value={count} onChange={setCount} items={[5, 10, 15, 20, 30].map((n) => ({ id: n, label: String(n) }))} />
        </div>
        <details class="disclosure" open={advanced > 0}>
          <summary>
            Opciones avanzadas{advanced ? <span class="count"> ({advanced} activa{advanced === 1 ? "" : "s"})</span> : null}
          </summary>
          <div class="disclosure-body">
            <fieldset>
              <legend>
                Tipos de pregunta <span class="muted small">· {types.length ? `${types.length} elegidos` : "todos"}</span>
              </legend>
              <div class="chips">
                {ALL_TYPES.map((t) => (
                  <label key={t} class="chip-check">
                    <input type="checkbox" checked={types.includes(t)} onChange={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} /> {TYPE_LABEL[t]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div class="field">
              <span class="field-label">Dificultad</span>
              <Seg<string> name="diff" label="Dificultad" value={String(difficulty)} onChange={(v) => setDifficulty(v === "mixta" ? "mixta" : (Number(v) as 1 | 2 | 3))} items={[{ id: "mixta", label: "Mixta" }, { id: "1", label: "Básica" }, { id: "2", label: "Media" }, { id: "3", label: "Alta" }]} />
            </div>
            <label class="check">
              <input type="checkbox" checked={onlyErrors} onChange={() => setOnlyErrors(!onlyErrors)} /> Solo conceptos en los que me equivoqué antes
            </label>
          </div>
        </details>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary btn-lg" disabled={available === 0}>
            <Icon name="play" size={16} />
            Comenzar
          </button>
          <span class="muted small" aria-live="polite">
            {available === 0 ? "No hay preguntas con estos filtros." : `${available} preguntas disponibles`}
          </span>
        </div>
      </form>
    </Page>
  );
}

function Summary({ log, onRestart, onBack }: { log: Answered[]; onRestart: () => void; onBack: () => void }) {
  const score = log.length ? log.reduce((s, a) => s + a.result.score, 0) / log.length : 0;
  const byConcept = new Map<string, { n: number; s: number }>();
  for (const a of log)
    for (const c of a.q.concepts) {
      const g = byConcept.get(c) ?? { n: 0, s: 0 };
      g.n++;
      g.s += a.result.score;
      byConcept.set(c, g);
    }
  const weak = [...byConcept.entries()].filter(([, g]) => g.s / g.n < 0.7);
  return (
    <Page title="Resumen" narrow>
      <div class="score-hero">
        <div class="score-big">
          {pct(score)}
          <small>puntaje medio</small>
        </div>
        <div class="score-big" style={{ fontSize: "var(--fs-2xl)" }}>
          {log.length}
          <small>respuestas</small>
        </div>
      </div>
      {weak.length > 0 ? (
        <section class="section">
          <h2>Para reforzar</h2>
          <ul class="concept-list">
            {weak.map(([c, g]) => (
              <li key={c}>
                <a href={`#/concepto/${c}`}>{reg.conceptById.get(c)?.title}</a>
                <span class="muted small">
                  {pct(g.s / g.n)} en {g.n} pregunta{g.n === 1 ? "" : "s"} · <a href={`#/practica?concepto=${c}`}>Practicar de nuevo</a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        log.length > 0 && <p>Todos los conceptos de esta sesión superaron el 70 %. Volvé a practicarlos en unos días para comprobar que lo recordás.</p>
      )}
      <p class="btn-row session-end">
        <button type="button" class="btn btn-primary" onClick={onRestart}>
          Otra sesión igual
        </button>
        <button type="button" class="btn btn-ghost" onClick={onBack}>
          Cambiar filtros
        </button>
        <a class="btn btn-ghost" href="#/errores">
          Cuaderno de errores
        </a>
      </p>
    </Page>
  );
}
