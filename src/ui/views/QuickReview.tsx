import { useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice, UnitTag, UnitChips } from '../components/common';
import { BlockView } from '../components/Prov';
import { Md } from '../components/Md';
import { QuestionView } from '../components/QuestionView';
import { buildQuickReview, type ReviewItem } from '../../engine/review';
import { RATING_LABEL, type UserRating } from '../../engine/srs';

const DURATIONS = [5, 10, 15, 30, 60];

export default function QuickReview() {
  const data = useApp();
  const r = useRoute();
  const [units, setUnits] = useState<string[]>(r.query.get('unidad') ? [r.query.get('unidad')!] : []);
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [minutes, setMinutes] = useState(10);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [, setAnswered] = useState(false);

  const start = (m: number) => {
    setMinutes(m);
    setItems(buildQuickReview(reg, m, app.mastery(), data.cards, app.answers(), units));
    setI(0);
    setFlipped(false);
    setAnswered(false);
  };
  const next = () => {
    setI(i + 1);
    setFlipped(false);
    setAnswered(false);
  };

  if (items) {
    if (items.length === 0) return <Page title="Repaso rápido"><Notice kind="warn">No hay material para repasar con ese filtro.</Notice><button type="button" class="btn" onClick={() => setItems(null)}>Volver</button></Page>;
    if (i >= items.length)
      return (
        <Page title="Repaso terminado" narrow lead={`${minutes} minutos · ${items.length} ítems repasados.`}>
          <p class="btn-row">
            <button type="button" class="btn btn-primary" onClick={() => start(minutes)}>
              Otro repaso
            </button>
            <a class="btn btn-ghost" href="#/">
              Inicio
            </a>
          </p>
        </Page>
      );
    const it = items[i];
    return (
      <Page title={`Repaso rápido · ${minutes} min`} narrow>
        <div class="session-bar">
          <progress class="progress" max={items.length} value={i} aria-label={`Ítem ${i + 1} de ${items.length}`} />
          <span class="count">
            {i + 1} de {items.length}
          </span>
          <button type="button" class="btn btn-ghost btn-sm" onClick={() => setI(items.length)}>
            Terminar
          </button>
        </div>
        {it.kind === 'summary' && (() => {
          const c = reg.conceptById.get(it.concept)!;
          return (
            <div class="panel">
              <p class="muted small">
                Resumen · <UnitTag unit={c.unit} />
              </p>
              <h2 class="h3">{c.title}</h2>
              <BlockView block={c.quick} />
              <button type="button" class="btn btn-primary" onClick={() => { app.recordView(c.id, 1); next(); }}>
                Siguiente
              </button>
            </div>
          );
        })()}
        {it.kind === 'card' && (() => {
          const f = reg.cardById.get(it.id)!;
          return (
            <div class="flashcard">
              <p class="fc-meta">Tarjeta · {reg.conceptById.get(f.concept)?.title}</p>
              <div class="fc-face">
                <Md text={f.front} glossary={false} />
              </div>
              {!flipped ? (
                <button type="button" class="btn btn-primary btn-lg fc-reveal" onClick={() => setFlipped(true)}>
                  Mostrar respuesta
                </button>
              ) : (
                <>
                  <div class="fc-back">
                    <Md text={f.back} glossary={false} />
                  </div>
                  <div class="rating" role="group" aria-label="Calificá tu recuerdo">
                    {([1, 2, 3, 4] as UserRating[]).map((k) => (
                      <button key={k} type="button" class={`btn rating-${k}`} onClick={async () => { await app.rateCard(f.id, k); next(); }}>
                        {RATING_LABEL[k]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}
        {it.kind === 'question' && (
          <QuestionView key={it.id} q={reg.questionById.get(it.id)!} mode="repaso" feedback onAnswered={() => setAnswered(true)} onNext={next} nextLabel="Siguiente" />
        )}
      </Page>
    );
  }

  return (
    <Page title="Repaso rápido" art="hourglass" lead="Una sesión corta de duración fija que mezcla tarjetas pendientes, resúmenes de tus conceptos más débiles y preguntas.">
      <div class="form">
        <fieldset>
          <legend>¿Cuánto tiempo tenés?</legend>
          <div class="duration-grid" role="group" aria-label="Duración del repaso: elegí una para comenzar">
            {DURATIONS.map((m) => (
              <button key={m} type="button" class="btn duration" aria-label={`${m} minutos`} onClick={() => start(m)}>
                <span class="duration-n">{m}</span> min
              </button>
            ))}
          </div>
          <p class="field-hint" style={{ marginTop: "var(--sp-2)" }}>Al elegir una duración, el repaso empieza enseguida.</p>
        </fieldset>
        <details class="disclosure" open={units.length > 0}>
          <summary>
            Limitar a algunas unidades{units.length ? <span class="count"> ({units.length})</span> : null}
          </summary>
          <UnitChips value={units} onChange={setUnits} />
        </details>
      </div>
    </Page>
  );
}
