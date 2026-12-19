import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Flashcard } from '../../core/types';
import { app, reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice, UnitTag } from '../components/common';
import { Icon } from '../components/Icon';
import { Md } from '../components/Md';
import { Refs } from '../components/Prov';
import { VisualGraphic } from '../visuals/registry';
import { isDue, preview, newRecord, fmtInterval, RATING_LABEL, type UserRating } from '../../engine/srs';
import { shuffle } from '../../core/text';

const NEW_PER_SESSION = 15;

export default function Flashcards() {
  const data = useApp();
  const r = useRoute();
  const concept = r.query.get('concepto');
  const [unit, setUnit] = useState('');
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const flipRef = useRef<HTMLButtonElement>(null);

  const scope = reg.cards.filter((f) => (!unit || f.unit === unit) && (!concept || f.concept === concept));
  const due = scope.filter((f) => data.cards.has(f.id) && isDue(data.cards.get(f.id)!));
  const fresh = scope.filter((f) => !data.cards.has(f.id));
  const learned = scope.length - fresh.length;

  const startSession = (kind: 'due' | 'new' | 'all') => {
    // vencidas primero (intercaladas), luego nuevas en orden de prerrequisitos
    const topo = new Map(reg.topoOrder().map((c, i) => [c.id, i]));
    const newOnes = fresh.slice().sort((a, b) => (topo.get(a.concept) ?? 0) - (topo.get(b.concept) ?? 0)).slice(0, concept ? fresh.length : NEW_PER_SESSION);
    const q = kind === 'due' ? shuffle(due) : kind === 'new' ? newOnes : [...shuffle(due), ...newOnes];
    setQueue(q);
    setFlipped(false);
    setDone(0);
  };

  const card = queue?.[0];
  const rec = card ? data.cards.get(card.id) ?? newRecord(card.id) : null;
  const intervals = useMemo(() => (rec ? preview(rec) : null), [card?.id, rec?.reps]);

  const rate = async (rating: UserRating) => {
    if (!card || !queue) return;
    await app.rateCard(card.id, rating);
    const next = queue.slice(1);
    // «No recordé» vuelve a la cola en esta misma sesión (paso de reaprendizaje)
    if (rating === 1) next.splice(Math.min(next.length, 3), 0, card);
    setQueue(next);
    setFlipped(false);
    setDone(done + 1);
  };

  useEffect(() => {
    if (!queue) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return;
      if (!flipped && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        rate(Number(e.key) as UserRating);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [queue, flipped]);

  useEffect(() => {
    if (card && !flipped) flipRef.current?.focus();
  }, [card?.id, flipped]);

  if (queue) {
    if (!card)
      return (
        <Page title="Sesión terminada" narrow lead={`${done} repaso${done === 1 ? "" : "s"}. Las próximas fechas se calcularon con FSRS según tus calificaciones.`}>
          <p class="btn-row">
            <button type="button" class="btn btn-primary" onClick={() => setQueue(null)}>
              Volver al mazo
            </button>
            <a class="btn btn-ghost" href="#/">
              Ir al inicio
            </a>
          </p>
        </Page>
      );
    const total = queue.length + done;
    return (
      <Page title="Tarjetas" narrow>
        <div class="study-stage">
          <div class="session-bar">
            <progress class="progress" max={total} value={done} aria-label={`${done} de ${total} repasadas`} />
            <span class="count">{queue.length} en cola</span>
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => setQueue(null)}>
              Terminar
            </button>
          </div>
          <div class="flashcard" aria-live="polite">
            <p class="fc-meta">
              <UnitTag unit={card.unit} /> <span>· {reg.conceptById.get(card.concept)?.title}</span>
              {rec && rec.reps === 0 ? <span class="badge badge-accent">Nueva</span> : null}
            </p>
            <div class="fc-face">
              <Md text={card.front} glossary={false} />
            </div>
            {card.visual && !flipped && (
              <div class="quiz-visual fc-visual">
                <VisualGraphic id={card.visual} />
              </div>
            )}
            {!flipped ? (
              <button type="button" class="btn btn-primary btn-lg fc-reveal" ref={flipRef} onClick={() => setFlipped(true)}>
                Mostrar respuesta
              </button>
            ) : (
              <>
                <div class="fc-back">
                  <Md text={card.back} glossary={false} />
                  {card.visual && (
                    <div class="fc-visual">
                      <VisualGraphic id={card.visual} />
                    </div>
                  )}
                  <p class="small" style={{ margin: 0 }}>
                    <Refs refs={card.refs} />
                  </p>
                </div>
                <p class="rating-q">¿Cuánto te costó recordarlo?</p>
                <div class="rating" role="group" aria-label="Calificá tu recuerdo">
                  {([1, 2, 3, 4] as UserRating[]).map((k) => (
                    <button key={k} type="button" class={`btn rating-${k}`} onClick={() => rate(k)}>
                      <span>{RATING_LABEL[k]}</span>
                      {intervals && <span class="small muted">{fmtInterval(intervals[k])}</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <p class="study-foot">
            <span>
              Teclado: <kbd>espacio</kbd> muestra la respuesta · <kbd>1</kbd>–<kbd>4</kbd> califican
            </span>
          </p>
        </div>
      </Page>
    );
  }

  return (
    <Page title="Tarjetas" art="cards" lead="Repetición espaciada: cada tarjeta vuelve justo antes de que empieces a olvidarla.">
      {concept && (
        <Notice>
          Concepto: <strong>{reg.conceptById.get(concept)?.title}</strong>. <a href="#/tarjetas">Ver todo el mazo</a>
        </Notice>
      )}
      {!concept && (
        <div class="toolbar">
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
        </div>
      )}
      <dl class="facts">
        <div>
          <dt>para repasar hoy</dt>
          <dd>{due.length}</dd>
        </div>
        <div>
          <dt>nuevas</dt>
          <dd>{fresh.length}</dd>
        </div>
        <div>
          <dt>en estudio</dt>
          <dd>{learned}</dd>
        </div>
      </dl>
      {scope.length === 0 ? (
        <Notice kind="warn">No hay tarjetas para este filtro.</Notice>
      ) : (
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-lg" onClick={() => startSession("all")} disabled={!due.length && !fresh.length}>
            <Icon name="play" size={16} />
            Estudiar
          </button>
          {due.length > 0 && (
            <button type="button" class="btn" onClick={() => startSession("due")}>
              Solo las de hoy ({due.length})
            </button>
          )}
          <span class="muted small">
            {due.length} para repasar + hasta {concept ? fresh.length : Math.min(NEW_PER_SESSION, fresh.length)} nuevas
          </span>
        </div>
      )}
      <details class="more small section">
        <summary>Cómo calificar</summary>
        <p class="muted small" style={{ maxWidth: "var(--measure)" }}>
          Calificá con honestidad cuánto te costó recordar antes de ver la respuesta: «Bien» si la recordaste con un esfuerzo razonable. El algoritmo FSRS apunta a una retención del 90 % y muestra en cada botón cuándo volverá la tarjeta.
        </p>
      </details>
    </Page>
  );
}
