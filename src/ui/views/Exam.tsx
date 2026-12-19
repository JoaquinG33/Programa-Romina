import { useEffect, useRef, useState } from 'preact/hooks';
import type { Question, QuestionType } from '../../core/types';
import type { ExamConfig, ExamRecord, StudyMode } from '../../core/progress';
import { app, reg, useApp } from '../state';
import { useRoute, go } from '../router';
import { Page, Notice, pct, useTimer, Meter, fmtDateTime, UnitChips, Seg } from '../components/common';
import { Icon } from '../components/Icon';
import { useImmersive } from '../focus';
import { QuestionView, type Answered } from '../components/QuestionView';
import { Md } from '../components/Md';
import { Refs } from '../components/Prov';
import { assemble, nextAdaptive, pool, report, TYPE_LABEL, type Breakdown } from '../../engine/exam';
import { ERROR_INFO } from '../../engine/grading';

const MODES: { id: StudyMode; label: string; help: string }[] = [
  { id: 'examen', label: 'Examen', help: 'Tiempo limitado, sin retroalimentación hasta el final; muestra estratificada por unidad.' },
  { id: 'practica', label: 'Práctica', help: 'Retroalimentación inmediata tras cada pregunta; prioriza tus conceptos débiles.' },
  { id: 'adaptativo', label: 'Adaptativo', help: 'Cada pregunta se elige según tus respuestas: sube la dificultad tras aciertos y la baja tras errores.' },
  { id: 'diagnostico', label: 'Diagnóstico', help: 'Una pregunta por concepto, dificultad básica o media, para estimar tu punto de partida.' },
];
const ALL_TYPES = Object.keys(TYPE_LABEL) as QuestionType[];

export default function Exam() {
  const data = useApp();
  const r = useRoute();
  const informe = r.query.get('informe');
  const modeQ = r.query.get('modo') as StudyMode | null;
  const [cfg, setCfg] = useState<ExamConfig>({
    units: [],
    count: modeQ === 'diagnostico' ? 20 : 15,
    duration: modeQ === 'diagnostico' ? null : 20,
    difficulty: 'mixta',
    types: ALL_TYPES.filter((t) => t !== 'open'),
    mode: modeQ && MODES.some((m) => m.id === modeQ) ? modeQ : 'examen',
  });
  const [run, setRun] = useState<{ qs: Question[]; started: number } | null>(null);
  const [i, setI] = useState(0);
  const [log, setLog] = useState<Answered[]>([]);
  const finishing = useRef(false);
  const now = useTimer(!!run);
  useImmersive(!!run);

  const feedback = cfg.mode === 'practica';
  const limitMs = cfg.duration ? cfg.duration * 60_000 : null;
  const remaining = run && limitMs ? Math.max(0, run.started + limitMs - now) : null;

  const finish = async (answered: Answered[]) => {
    if (!run || finishing.current) return;
    finishing.current = true;
    const answeredIds = new Set(answered.map((a) => a.q.id));
    const unanswered = cfg.mode === 'adaptativo' ? [] : run.qs.filter((q) => !answeredIds.has(q.id));
    const rec: ExamRecord = {
      id: `ex-${Date.now()}`,
      at: run.started,
      mode: cfg.mode,
      config: cfg,
      durationMs: Date.now() - run.started,
      items: [
        ...answered.map((a) => ({ question: a.q.id, score: a.result.score, correct: a.result.correct, ms: a.event.ms, given: a.given })),
        ...unanswered.map((q) => ({ question: q.id, score: 0, correct: false, ms: 0 })),
      ],
    };
    await app.saveExam(rec);
    setRun(null);
    finishing.current = false;
    go(`#/examen?informe=${rec.id}`);
  };

  useEffect(() => {
    if (remaining === 0 && run) finish(log);
  }, [remaining === 0]);

  if (informe) {
    const rec = data.exams.find((e) => e.id === informe);
    if (!rec) return <Page title="Resultado no encontrado"><Notice kind="warn">No existe ese resultado. <a href="#/examen">Volver al simulador</a></Notice></Page>;
    return <Report rec={rec} />;
  }

  const start = () => {
    const mastery = app.mastery();
    let qs: Question[];
    if (cfg.mode === 'adaptativo') {
      const first = nextAdaptive(reg, cfg, [], mastery);
      qs = first ? [first] : [];
    } else qs = assemble(reg, cfg, mastery, app.answers());
    setLog([]);
    setI(0);
    setRun({ qs, started: Date.now() });
  };

  const onAnswered = (a: Answered) => {
    const nl = [...log, a];
    setLog(nl);
    if (cfg.mode === 'adaptativo' && run && nl.length < cfg.count) {
      const nx = nextAdaptive(reg, cfg, nl.map((x) => ({ q: x.q, score: x.result.score })), app.mastery());
      if (nx) setRun({ ...run, qs: [...run.qs, nx] });
    }
  };
  const next = () => {
    const total = cfg.mode === 'adaptativo' ? Math.min(cfg.count, run!.qs.length) : run!.qs.length;
    if (i + 1 >= total) finish(log);
    else setI(i + 1);
  };

  if (run) {
    if (!run.qs.length)
      return (
        <Page title="Simulador de examen">
          <Notice kind="warn">No hay preguntas con esa configuración.</Notice>
          <button type="button" class="btn" onClick={() => setRun(null)}>
            Volver
          </button>
        </Page>
      );
    const total = cfg.mode === 'adaptativo' ? cfg.count : run.qs.length;
    const q = run.qs[i];
    const mm = remaining !== null ? Math.floor(remaining / 60000) : null;
    const ss = remaining !== null ? Math.floor((remaining % 60000) / 1000) : null;
    return (
      <Page title={`Simulacro · ${MODES.find((m) => m.id === cfg.mode)!.label}`} narrow lead={feedback ? "Con corrección inmediata." : "Sin corrección hasta el final."}>
        <div class="session-bar">
          {remaining !== null && (
            <span class={`timer${remaining < 60_000 ? " is-low" : ""}`} role="timer" aria-live={remaining < 60_000 ? "assertive" : "off"} aria-label={`Tiempo restante ${mm} minutos ${ss} segundos`}>
              <Icon name="clock" size={18} />
              {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
            </span>
          )}
          <progress class="progress" max={total} value={i} aria-label={`Pregunta ${i + 1} de ${total}`} />
          <span class="count">
            {Math.min(i + 1, total)} de {total}
          </span>
          <button type="button" class="btn btn-ghost btn-sm" onClick={() => confirm("¿Terminar el examen ahora? Las preguntas sin responder cuentan como 0.") && finish(log)}>
            Terminar
          </button>
        </div>
        {q && (
          <QuestionView
            key={q.id}
            q={q}
            mode={cfg.mode}
            feedback={feedback}
            index={i}
            total={total}
            onAnswered={(a) => {
              onAnswered(a);
              if (!feedback) setTimeout(() => (i + 1 >= total ? finish([...log, a]) : setI(i + 1)), 250);
            }}
            onNext={feedback ? next : undefined}
            nextLabel={i + 1 < total ? "Siguiente" : "Ver resultados"}
          />
        )}
        {!q && (
          <p>
            <button type="button" class="btn btn-primary" onClick={() => finish(log)}>
              No quedan más preguntas: ver resultados
            </button>
          </p>
        )}
      </Page>
    );
  }

  const available = pool(reg, cfg).length;
  const advanced = (cfg.types.length !== ALL_TYPES.length - 1 || cfg.types.includes("open") ? 1 : 0) + (cfg.difficulty !== "mixta" ? 1 : 0);
  return (
    <Page title="Simulador de examen" art="clipboard" lead="Elegí el modo y el alcance. Al terminar vas a ver tu calificación, tus puntos débiles y qué hacer después.">
      <form
        class="form"
        style={{ maxWidth: "52rem" }}
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <fieldset>
          <legend>Modo</legend>
          <ul class="mode-grid">
            {MODES.map((m) => (
              <li key={m.id}>
                <label class={`mode-card${cfg.mode === m.id ? " is-on" : ""}`}>
                  <input type="radio" name="mode" checked={cfg.mode === m.id} onChange={() => setCfg({ ...cfg, mode: m.id, duration: m.id === "examen" ? cfg.duration ?? 20 : m.id === "diagnostico" ? null : cfg.duration })} />
                  <span class="mode-title">{m.label}</span>
                  <span class="small muted">{m.help}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <UnitChips value={cfg.units} onChange={(units) => setCfg({ ...cfg, units })} />
        <div class="form-row" style={{ gap: "var(--sp-5)" }}>
          <div class="field">
            <span class="field-label">Preguntas</span>
            <Seg<number> name="count" label="Cantidad de preguntas" value={cfg.count} onChange={(count) => setCfg({ ...cfg, count })} items={[10, 15, 20, 30, 40].map((n) => ({ id: n, label: String(n) }))} />
          </div>
          <div class="field">
            <span class="field-label">Tiempo límite</span>
            <Seg<number> name="dur" label="Tiempo límite" value={cfg.duration ?? 0} onChange={(v) => setCfg({ ...cfg, duration: v > 0 ? v : null })} items={[{ id: 0, label: "Sin límite" }, ...[10, 20, 30, 45, 60].map((n) => ({ id: n, label: `${n} min` }))]} />
          </div>
        </div>
        <details class="disclosure" open={advanced > 0}>
          <summary>
            Opciones avanzadas{advanced ? <span class="count"> ({advanced} cambiada{advanced === 1 ? "" : "s"})</span> : null}
          </summary>
          <div class="disclosure-body">
            <fieldset>
              <legend>Tipos de pregunta</legend>
              <div class="chips">
                {ALL_TYPES.map((t) => (
                  <label key={t} class="chip-check">
                    <input type="checkbox" checked={cfg.types.includes(t)} onChange={() => setCfg({ ...cfg, types: cfg.types.includes(t) ? cfg.types.filter((x) => x !== t) : [...cfg.types, t] })} /> {TYPE_LABEL[t]}
                  </label>
                ))}
              </div>
              <p class="field-hint" style={{ marginTop: "var(--sp-2)" }}>El desarrollo se autoevalúa con una rúbrica; por eso no se incluye por defecto en simulacros cronometrados.</p>
            </fieldset>
            <div class="field">
              <span class="field-label">Dificultad{cfg.mode === "adaptativo" ? " (la ajusta el modo adaptativo)" : ""}</span>
              {cfg.mode === "adaptativo" ? null : (
                <Seg<string> name="diff" label="Dificultad" value={String(cfg.difficulty)} onChange={(v) => setCfg({ ...cfg, difficulty: v === "mixta" ? "mixta" : (Number(v) as 1 | 2 | 3) })} items={[{ id: "mixta", label: "Mixta" }, { id: "1", label: "Básica" }, { id: "2", label: "Media" }, { id: "3", label: "Alta" }]} />
              )}
            </div>
          </div>
        </details>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary btn-lg" disabled={available === 0}>
            <Icon name="play" size={16} />
            Comenzar
          </button>
          <span class="muted small" aria-live="polite">
            {available === 0 ? "No hay preguntas con esta configuración." : `${available} preguntas disponibles${available < cfg.count ? ` (se usarán ${available})` : ""}`}
          </span>
        </div>
      </form>
      {data.exams.length > 0 && (
        <details class="disclosure section">
          <summary>
            Resultados anteriores <span class="count">({data.exams.length})</span>
          </summary>
          <ul class="rows no-icon">
            {data.exams.slice(0, 10).map((e) => (
              <li key={e.id}>
                <a class="row-link" href={`#/examen?informe=${e.id}`}>
                  <span class="row-main">
                    <span class="row-title">{fmtDateTime(e.at)}</span>
                    <span class="row-desc">{MODES.find((m) => m.id === e.mode)?.label ?? e.mode}</span>
                  </span>
                  <span class="row-meta">{pct(report(reg, e).score)}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Page>
  );
}

function BreakTable({ title, rows }: { title: string; rows: Breakdown[] }) {
  return (
    <table class="table">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">{title.replace('Por ', '')}</th>
          <th scope="col">Preguntas</th>
          <th scope="col">Resultado</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <th scope="row">{r.label}</th>
            <td class="num">{r.n}</td>
            <td>
              <span class="meter-row">
                <Meter value={r.score} label={`${r.label}: ${pct(r.score)}`} size="sm" /> {pct(r.score)}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Report({ rec }: { rec: ExamRecord }) {
  const rp = report(reg, rec);
  const wrong = rec.items.filter((it) => !it.correct).map((it) => ({ it, q: reg.questionById.get(it.question) })).filter((x) => x.q);
  const errTypes = new Map<string, number>();
  for (const a of app.answers().filter((a) => a.at >= rec.at && a.at <= rec.at + rec.durationMs + 1000 && a.errorType)) errTypes.set(a.errorType!, (errTypes.get(a.errorType!) ?? 0) + 1);
  return (
    <Page
      title="Resultados del simulacro"
      crumbs={[{ href: "#/examen", label: "Simulador" }]}
      lead={`${fmtDateTime(rec.at)} · ${MODES.find((m) => m.id === rec.mode)?.label ?? rec.mode} · ${Math.round(rp.durationMs / 60000)} min`}
      actions={
        <>
          {rp.reinforce.length > 0 && (
            <a class="btn btn-primary" href={`#/practica?concepto=${rp.reinforce.slice(0, 6).join(",")}`}>
              Practicar lo débil
            </a>
          )}
          <a class="btn" href="#/examen">
            Nuevo simulacro
          </a>
        </>
      }
    >
      <div class="score-hero">
        <div class="score-big">
          {pct(rp.score)}
          <small>calificación</small>
        </div>
        <dl class="facts" style={{ margin: 0 }}>
          <div>
            <dt>correctas</dt>
            <dd>
              {rp.correct}/{rp.total}
            </dd>
          </div>
          <div>
            <dt>tiempo medio por pregunta</dt>
            <dd>{Math.round(rp.avgMs / 1000)} s</dd>
          </div>
        </dl>
      </div>
      {rec.mode === "diagnostico" && <Notice>El diagnóstico es una estimación gruesa: una pregunta por concepto no alcanza para afirmar dominio. Usalo para decidir por dónde empezar.</Notice>}
      <div class="grid-2">
        <section aria-labelledby="h-reinf">
          <h2 id="h-reinf">Puntos débiles</h2>
          {rp.reinforce.length > 0 ? (
            <ul class="concept-list">
              {rp.reinforce.map((c) => (
                <li key={c}>
                  <a href={`#/concepto/${c}`}>{reg.conceptById.get(c)?.title}</a>
                  <a class="small" href={`#/practica?concepto=${c}`}>
                    Practicar
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p class="muted">No hay conceptos por debajo del umbral en este simulacro.</p>
          )}
        </section>
        {errTypes.size > 0 && (
          <section aria-labelledby="h-errt">
            <h2 id="h-errt">Tipos de error</h2>
            <ul class="pattern-list">
              {[...errTypes.entries()].map(([k, n]) => (
                <li key={k}>
                  <strong>
                    {ERROR_INFO[k as keyof typeof ERROR_INFO].label} ({n})
                  </strong>
                  <span class="small muted">{ERROR_INFO[k as keyof typeof ERROR_INFO].advice}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {wrong.length > 0 && (
        <details class="disclosure section">
          <summary>
            Revisar las respuestas incorrectas <span class="count">({wrong.length})</span>
          </summary>
          {wrong.map(({ it, q }) => (
            <details key={it.question} class="review-item">
              <summary>
                <Md text={q!.prompt} glossary={false} />
                <span class="muted small">{it.given ? `${Math.round(it.score * 100)} %` : "sin responder"}</span>
              </summary>
              <Md text={q!.reasoning} glossary={false} />
              {"options" in q! && q!.type !== "multi" && "answer" in q! && <p class="small">Respuesta correcta: {q!.options[q!.answer as number].text}</p>}
              {q!.type === "tf" && <p class="small">Respuesta: {q!.answer ? "Verdadero" : "Falso"}. {q!.justification}</p>}
              <p class="small">
                <Refs refs={q!.refs} /> · <a href={`#/practica?pregunta=${q!.id}`}>Reintentar</a>
              </p>
            </details>
          ))}
        </details>
      )}
      <details class="disclosure">
        <summary>Análisis detallado por unidad, nivel, tipo y concepto</summary>
        <div class="grid-2">
          <BreakTable title="Por unidad" rows={rp.byUnit} />
          <BreakTable title="Por nivel cognitivo" rows={rp.byBloom} />
          <BreakTable title="Por tipo de pregunta" rows={rp.byType} />
          <BreakTable title="Por concepto" rows={rp.byConcept.slice(0, 12)} />
        </div>
      </details>
    </Page>
  );
}
