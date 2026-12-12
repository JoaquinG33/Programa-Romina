import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Question } from '../../core/types';
import type { Given, StudyMode } from '../../core/progress';
import { app, reg } from '../state';
import { clozeParts, ERROR_INFO, type GradeResult } from '../../engine/grading';
import { TYPE_LABEL } from '../../engine/exam';
import { shuffle } from '../../core/text';
import { Inline, Md } from './Md';
import { Refs, ProvBadge } from './Prov';
import { VisualGraphic } from '../visuals/registry';
import type { AnswerEvent } from '../../core/progress';

export interface Answered {
  q: Question;
  given: Given;
  result: GradeResult;
  event: AnswerEvent;
}

interface Props {
  q: Question;
  mode: StudyMode;
  /** true: muestra la retroalimentación al responder; false: modo examen (solo registra). */
  feedback: boolean;
  onAnswered: (a: Answered) => void;
  /** Etiqueta del botón para avanzar tras la retroalimentación. */
  onNext?: () => void;
  nextLabel?: string;
  index?: number;
  total?: number;
}

/** Una pregunta de cualquier tipo, con respuesta, corrección y retroalimentación elaborada. */
export function QuestionView({ q, mode, feedback, onAnswered, onNext, nextLabel = 'Siguiente', index, total }: Props) {
  const start = useRef(Date.now());
  const [done, setDone] = useState<Answered | null>(null);
  const [confidence, setConfidence] = useState<1 | 2 | 3 | undefined>(undefined);
  // estado de respuesta
  const [choice, setChoice] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [tf, setTf] = useState<boolean | null>(null);
  const [just, setJust] = useState('');
  const [blanks, setBlanks] = useState<string[]>([]);
  const [mapping, setMapping] = useState<number[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [openText, setOpenText] = useState('');
  const [openStage, setOpenStage] = useState<'write' | 'assess'>('write');
  const [rubric, setRubric] = useState<boolean[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);

  // presentación aleatoria de opciones (evita memorizar posiciones)
  const optOrder = useMemo(() => ('options' in q ? shuffle(q.options.map((_, i) => i)) : []), [q.id]);
  const rightOrder = useMemo(() => (q.type === 'match' ? shuffle(q.pairs.map((_, i) => i)) : []), [q.id]);

  useEffect(() => {
    start.current = Date.now();
    setDone(null);
    setChoice(null);
    setMulti([]);
    setTf(null);
    setJust('');
    setConfidence(undefined);
    setBlanks(q.type === 'cloze' ? clozeParts(q).answers.map(() => '') : []);
    setMapping(q.type === 'match' ? q.pairs.map(() => -1) : []);
    setOrder(q.type === 'order' ? shuffleNotIdentity(q.items.length) : []);
    setOpenText('');
    setOpenStage('write');
    setRubric(q.type === 'open' ? q.rubric.map(() => false) : []);
  }, [q.id]);

  useEffect(() => {
    if (done && feedback) nextRef.current?.focus();
  }, [done]);

  const given = (): Given | null => {
    switch (q.type) {
      case 'mcq':
      case 'case':
      case 'diagram':
      case 'error':
        return choice === null ? null : { t: 'choice', choice };
      case 'multi':
        return multi.length ? { t: 'multi', choices: multi } : null;
      case 'tf':
        return tf === null ? null : { t: 'tf', value: tf, justification: just };
      case 'cloze':
        return blanks.some((b) => b.trim()) ? { t: 'cloze', blanks } : null;
      case 'match':
        return mapping.every((m) => m >= 0) ? { t: 'match', mapping } : null;
      case 'order':
        return { t: 'order', order };
      case 'open':
        return openStage === 'assess' ? { t: 'open', text: openText, rubric } : null;
    }
  };

  const submit = async () => {
    const g = given();
    if (!g || done) return;
    const res = await app.recordAnswer(q, g, Date.now() - start.current, mode, confidence);
    const a = { q, given: g, result: res, event: res.event };
    setDone(a);
    onAnswered(a);
  };

  const g = given();
  const locked = !!done;
  const showFb = !!done && feedback;

  return (
    <article class="question" aria-labelledby={`q-${q.id}`}>
      <header class="q-head">
        <span title={`Nivel cognitivo «${q.bloom}» · dificultad ${q.difficulty}/3`}>
          {index !== undefined && total !== undefined && <span class="sr-only">Pregunta {index + 1} de {total}. </span>}
          {TYPE_LABEL[q.type]} · {reg.unitById.get(q.unit)?.short}
        </span>
      </header>
      <div id={`q-${q.id}`} class="q-prompt">
        <Md text={q.prompt} glossary={false} />
      </div>
      {q.visual && (
        <div class={showFb ? 'q-visual' : 'q-visual quiz-visual'}>
          <VisualGraphic id={q.visual} />
          {!showFb && <p class="muted small">Esquema sin rótulos de respuesta; se completan al corregir.</p>}
        </div>
      )}

      {/* ---------- entrada según el tipo ---------- */}
      {'options' in q && q.type !== 'multi' && (
        <fieldset class="options" disabled={locked}>
          <legend class="sr-only">Elegí una opción</legend>
          {optOrder.map((oi) => {
            const o = q.options[oi];
            const state = showFb ? (oi === q.answer ? 'is-right' : oi === choice ? 'is-wrong' : '') : '';
            return (
              <label key={oi} class={`option ${state}${choice === oi ? ' is-chosen' : ''}`}>
                <input type="radio" name={`q-${q.id}`} checked={choice === oi} onChange={() => setChoice(oi)} />
                <span>
                  <Inline text={o.text} />
                  {showFb && (oi === q.answer || oi === choice) && <span class="why">{o.why}</span>}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {q.type === 'multi' && (
        <fieldset class="options" disabled={locked}>
          <legend class="small muted">Marcá todas las correctas</legend>
          {optOrder.map((oi) => {
            const o = q.options[oi];
            const isRight = q.answers.includes(oi);
            const chosen = multi.includes(oi);
            const state = showFb ? (isRight && chosen ? 'is-right' : isRight ? 'is-missed' : chosen ? 'is-wrong' : '') : '';
            return (
              <label key={oi} class={`option ${state}`}>
                <input type="checkbox" checked={chosen} onChange={() => setMulti(chosen ? multi.filter((x) => x !== oi) : [...multi, oi])} />
                <span>
                  <Inline text={o.text} />
                  {showFb && <span class="why">{o.why}</span>}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {q.type === 'tf' && (
        <fieldset class="options" disabled={locked}>
          <legend class="sr-only">Verdadero o falso</legend>
          <div class="tf-row">
            {[true, false].map((v) => (
              <label key={String(v)} class={`option option-inline ${showFb ? (v === q.answer ? 'is-right' : v === tf ? 'is-wrong' : '') : ''}`}>
                <input type="radio" name={`q-${q.id}`} checked={tf === v} onChange={() => setTf(v)} /> {v ? 'Verdadero' : 'Falso'}
              </label>
            ))}
          </div>
          <label class="field">
            <span>Justificá tu respuesta (no se califica automáticamente; compará con la justificación modelo)</span>
            <textarea rows={2} value={just} onInput={(e) => setJust((e.target as HTMLTextAreaElement).value)} />
          </label>
        </fieldset>
      )}
      {q.type === 'cloze' && <Cloze q={q} blanks={blanks} setBlanks={setBlanks} locked={locked} result={showFb ? done!.result : null} />}
      {q.type === 'match' && (
        <fieldset class="match" disabled={locked}>
          <legend class="sr-only">Relacioná cada elemento con su par</legend>
          {q.pairs.map(([left], li) => (
            <div key={li} class={`match-row ${showFb ? (done!.result.detail[li] ? 'is-right' : 'is-wrong') : ''}`}>
              <label for={`m-${q.id}-${li}`}>
                <Inline text={left} />
              </label>
              <select id={`m-${q.id}-${li}`} value={mapping[li]} onChange={(e) => setMapping(mapping.map((m, k) => (k === li ? Number((e.target as HTMLSelectElement).value) : m)))}>
                <option value={-1}>Elegí…</option>
                {rightOrder.map((ri) => (
                  <option key={ri} value={ri}>
                    {q.pairs[ri][1].replace(/\*/g, '')}
                  </option>
                ))}
              </select>
              {showFb && !done!.result.detail[li] && <span class="why">Correcto: {q.pairs[li][1].replace(/\*/g, '')}</span>}
            </div>
          ))}
        </fieldset>
      )}
      {q.type === 'order' && (
        <ol class="order-list" aria-label="Ordená los elementos (usá los botones para mover)">
          {order.map((oi, pos) => (
            <li key={oi} class={showFb ? (oi === pos ? 'is-right' : 'is-wrong') : ''}>
              <span class="order-text">
                <Inline text={q.items[oi]} />
              </span>
              {!locked && (
                <span class="order-btns">
                  <button type="button" class="btn btn-ghost btn-sm" disabled={pos === 0} aria-label={`Subir: ${q.items[oi]}`} onClick={() => setOrder(move(order, pos, pos - 1))}>
                    ↑
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" disabled={pos === order.length - 1} aria-label={`Bajar: ${q.items[oi]}`} onClick={() => setOrder(move(order, pos, pos + 1))}>
                    ↓
                  </button>
                </span>
              )}
              {showFb && oi !== pos && <span class="why">posición correcta: {oi + 1}</span>}
            </li>
          ))}
        </ol>
      )}
      {q.type === 'open' && (
        <div class="open">
          <label class="field">
            <span>Tu respuesta</span>
            <textarea rows={6} value={openText} disabled={openStage === 'assess'} onInput={(e) => setOpenText((e.target as HTMLTextAreaElement).value)} />
          </label>
          {openStage === 'write' ? (
            <button type="button" class="btn" disabled={openText.trim().length < 20} onClick={() => setOpenStage('assess')}>
              Comparar con la respuesta modelo
            </button>
          ) : (
            <div class="panel">
              <h3 class="h4">Respuesta modelo</h3>
              <Md text={q.model} glossary={false} />
              <fieldset disabled={locked}>
                <legend>Autoevaluación: ¿tu respuesta incluye…?</legend>
                {q.rubric.map((c, i) => (
                  <label key={i} class="check">
                    <input type="checkbox" checked={rubric[i]} onChange={() => setRubric(rubric.map((x, k) => (k === i ? !x : x)))} /> {c}
                  </label>
                ))}
              </fieldset>
              <p class="muted small">La calificación de desarrollo es autoevaluada contra la rúbrica: no la corrige una IA.</p>
            </div>
          )}
        </div>
      )}

      {/* ---------- envío ---------- */}
      {!done && (
        <div class="q-submit">
          {feedback && q.type !== 'open' && (
            <fieldset class="confidence">
              <legend class="small">¿Qué tan seguro/a estás? (opcional)</legend>
              {(['Poco', 'Bastante', 'Muy'] as const).map((l, i) => (
                <label key={l} class="check">
                  <input type="radio" name={`conf-${q.id}`} checked={confidence === i + 1} onChange={() => setConfidence((i + 1) as 1 | 2 | 3)} /> {l}
                </label>
              ))}
            </fieldset>
          )}
          <button type="button" class="btn btn-primary" disabled={!g} onClick={submit}>
            {q.type === 'open' ? 'Registrar autoevaluación' : 'Responder'}
          </button>
        </div>
      )}

      {/* ---------- retroalimentación ---------- */}
      {showFb && done && <Feedback a={done} confidence={confidence} />}
      {done && onNext && (
        <p class="q-next">
          <button type="button" class="btn btn-primary" ref={nextRef} onClick={onNext}>
            {nextLabel}
          </button>
        </p>
      )}
    </article>
  );
}

function Feedback({ a, confidence }: { a: Answered; confidence?: 1 | 2 | 3 }) {
  const { q, result } = a;
  const err = a.event.errorType;
  const calib = confidence === 3 && !result.correct ? 'Estabas muy seguro/a y fallaste: es una señal de concepto mal aprendido; conviene revisarlo con atención.' : confidence === 1 && result.correct ? 'Acertaste con poca seguridad: repetir este concepto pronto consolidará el recuerdo.' : null;
  return (
    <section class={`feedback ${result.correct ? 'is-right' : result.score > 0 ? 'is-partial' : 'is-wrong'}`} aria-live="polite">
      <p class="feedback-verdict">
        <strong>{result.correct ? 'Correcto' : result.score > 0 ? `Parcialmente correcto (${Math.round(result.score * 100)} %)` : 'Incorrecto'}</strong>
        {err && <span class="muted small"> · tipo de error probable: {ERROR_INFO[err].label}</span>}
      </p>
      {q.type === 'tf' && (
        <p>
          <strong>{q.answer ? 'Verdadero' : 'Falso'}.</strong> {q.justification}
        </p>
      )}
      {q.type === 'cloze' && !result.correct && (
        <p class="small">Respuestas esperadas: {clozeParts(q).answers.map((a) => a[0]).join(' · ')}</p>
      )}
      <div class="reasoning">
        <h3 class="h4">Razonamiento</h3>
        <Md text={q.reasoning} glossary={false} />
      </div>
      {calib && <p class="small calib">{calib}</p>}
      {err && <p class="small">{ERROR_INFO[err].advice}</p>}
      <p class="small">
        Concepto{q.concepts.length > 1 ? 's' : ''} a reforzar:{' '}
        {q.concepts.map((c, i) => (
          <span key={c}>
            {i > 0 && ', '}
            <a href={`#/concepto/${c}`}>{reg.conceptById.get(c)?.title ?? c}</a>
          </span>
        ))}
      </p>
      <p class="small block-meta">
        {q.prov && q.prov !== 'fuente' && <ProvBadge prov={q.prov} />} <Refs refs={q.refs} />
      </p>
    </section>
  );
}

function Cloze({ q, blanks, setBlanks, locked, result }: { q: Extract<Question, { type: 'cloze' }>; blanks: string[]; setBlanks: (b: string[]) => void; locked: boolean; result: GradeResult | null }) {
  const { pieces, answers } = clozeParts(q);
  return (
    <p class="cloze">
      {pieces.map((p, i) => (
        <span key={i}>
          <Inline text={p} />
          {i < answers.length && (
            <input
              type="text"
              class={`cloze-input ${result ? (result.detail[i] ? 'is-right' : 'is-wrong') : ''}`}
              aria-label={`Espacio ${i + 1}`}
              value={blanks[i] ?? ''}
              disabled={locked}
              size={Math.max(8, answers[i][0].length + 2)}
              onInput={(e) => setBlanks(blanks.map((b, k) => (k === i ? (e.target as HTMLInputElement).value : b)))}
            />
          )}
        </span>
      ))}
    </p>
  );
}

function move(arr: number[], from: number, to: number) {
  const a = arr.slice();
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}
function shuffleNotIdentity(n: number) {
  const base = Array.from({ length: n }, (_, i) => i);
  for (let k = 0; k < 10; k++) {
    const s = shuffle(base);
    if (s.some((v, i) => v !== i)) return s;
  }
  return base.reverse();
}
