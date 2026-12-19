import { useEffect, useRef, useState } from 'preact/hooks';
import { reg, prefersReducedMotion } from '../state';
import { Page, UnitTag, Notice, useSpeech } from '../components/common';
import { Illustration, UNIT_ART } from '../components/Illustration';
import { Icon } from '../components/Icon';
import { ProvBadge, Refs } from '../components/Prov';
import { CycleDiagram } from '../visuals/CycleDiagram';
import type { LifeCycle } from '../../core/types';
import { ploidyLabel } from '../visuals/svg';
import { predecessors, isBranched } from '../../core/cycle-graph';

const EVENT_TXT: Record<string, string> = {
  meiosis: 'Meiosis',
  fecundacion: 'Fecundación',
  plasmogamia: 'Plasmogamia',
  cariogamia: 'Cariogamia',
  germinacion: 'Germinación',
  mitosis: 'Mitosis',
  liberacion: 'Dispersión',
};

export function stageText(c: LifeCycle, i: number) {
  const s = c.stages[i];
  const p = predecessors(c, i);
  // En ciclos ramificados se explicita de qué etapas deriva cada una (las flechas no siguen el orden de lectura).
  const from = isBranched(c) && (s.from || p.length > 1) && i > 0 ? ` A partir de: ${p.map((k) => c.stages[k].label).join(' + ')}.` : '';
  return `${s.event ? `${EVENT_TXT[s.event]}. ` : ''}${s.label} (${ploidyLabel(s.ploidy)}).${from} ${s.caption}`;
}

/** Reproductor de animación de ciclos: reproducir/pausar, reiniciar, paso a paso, velocidad, subtítulos, narración y transcripción. */
export function CyclePlayer({ cycle }: { cycle: LifeCycle }) {
  const n = cycle.stages.length;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [subs, setSubs] = useState(true);
  const [narrate, setNarrate] = useState(false);
  const [build, setBuild] = useState(false);
  const speech = useSpeech();
  const timer = useRef<number | undefined>(undefined);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    setI(0);
    setPlaying(false);
    speech.stop();
  }, [cycle.id]);

  useEffect(() => {
    clearTimeout(timer.current);
    if (!playing) return;
    const advance = () => {
      if (i >= n - 1) {
        setPlaying(false);
        return;
      }
      setI(i + 1);
    };
    if (narrate && speech.supported) {
      speech.speak(stageText(cycle, i), advance);
    } else {
      timer.current = window.setTimeout(advance, 3800 / speed);
    }
    return () => clearTimeout(timer.current);
  }, [playing, i, narrate, speed]);

  const go = (k: number) => {
    speech.stop();
    setI(Math.max(0, Math.min(n - 1, k)));
  };
  const onKey = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.matches('input, select, textarea') || (e.key === ' ' && target.closest('button, summary'))) return;
    if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      setPlaying(!playing);
    } else return;
    e.preventDefault();
  };

  return (
    <div class="player" onKeyDown={onKey as unknown as (e: Event) => void}>
      <div class="player-diagram">
        <div class={`player-stage${reduced ? ' no-motion' : ''}${zoom ? ' is-zoomed' : ''}`}>
          <CycleDiagram cycle={cycle} active={i} reveal={build} idPrefix="pl" onSelect={(k) => { setPlaying(false); go(k); }} />
        </div>
        <button type="button" class="btn btn-ghost btn-sm diagram-zoom" onClick={() => setZoom(!zoom)}>
          <Icon name={zoom ? 'minus' : 'plus'} size={16} />
          {zoom ? 'Ver ciclo completo' : 'Ampliar diagrama'}
        </button>
      </div>
      <div class="player-tools">
        <ol class="stage-track" aria-label="Etapas del ciclo">
          {cycle.stages.map((st, k) => (
            <li key={st.id}>
              <button type="button" class={`stage-dot${k === i ? ' is-current' : k < i ? ' is-done' : ''}`} onClick={() => { setPlaying(false); go(k); }} aria-label={`Etapa ${k + 1}: ${st.label}`} aria-current={k === i ? 'step' : undefined} title={st.label} />
            </li>
          ))}
        </ol>
        {subs && (
          <p class="subtitle" aria-live="polite">
            <span class="subtitle-step">
              {i + 1}/{n}
            </span>{" "}
            {stageText(cycle, i)}
          </p>
        )}
        <div class="controls" role="group" aria-label="Controles de la animación">
          <button type="button" class="btn btn-primary" onClick={() => setPlaying(!playing)} aria-pressed={playing}>
            <Icon name={playing ? "pause" : "play"} size={16} />
            {playing ? "Pausa" : i === n - 1 ? "Reproducir de nuevo" : "Reproducir"}
          </button>
          <button type="button" class="btn btn-quiet" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Paso anterior">
            <Icon name="arrowLeft" size={18} />
          </button>
          <button type="button" class="btn btn-quiet" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Paso siguiente">
            <Icon name="arrowRight" size={18} />
          </button>
          <button type="button" class="btn btn-ghost" onClick={() => { setPlaying(false); go(0); }}>
            <Icon name="refresh" size={16} />
            Reiniciar
          </button>
          <span class="controls-sep" aria-hidden="true" />
          <label class="check">
            <input type="checkbox" checked={subs} onChange={() => setSubs(!subs)} /> Subtítulos
          </label>
          {speech.supported && (
            <label class="check">
              <input type="checkbox" checked={narrate} onChange={() => { speech.stop(); setNarrate(!narrate); }} /> Narración
            </label>
          )}
        </div>
        <details class="disclosure" style={{ marginTop: "var(--sp-4)" }}>
          <summary>Más opciones</summary>
          <div class="controls" style={{ marginTop: 0 }}>
            <label class="field-inline">
              <span>Velocidad</span>
              <select value={speed} onChange={(e) => setSpeed(Number((e.target as HTMLSelectElement).value))} disabled={narrate}>
                {[0.5, 0.75, 1, 1.5, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
            <label class="check">
              <input type="checkbox" checked={build} onChange={() => setBuild(!build)} /> Construir el ciclo paso a paso
            </label>
          </div>
          <p class="muted small">Teclado (con el foco en el reproductor): ← y → cambian de paso; espacio reproduce o pausa. También podés tocar una etapa del diagrama para ir a ella.</p>
        </details>
        <details class="disclosure transcript">
          <summary>Transcripción completa</summary>
          <ol>
            {cycle.stages.map((_, k) => (
              <li key={k} class={k === i ? "is-current" : ""}>
                <button type="button" class="linklike" onClick={() => go(k)} aria-current={k === i ? "step" : undefined}>
                  {stageText(cycle, k)}
                </button>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </div>
  );
}

export default function Animations({ id }: { id?: string }) {
  if (id) {
    const c = reg.cycleById.get(id);
    if (!c)
      return (
        <Page title="Animación no encontrada" crumbs={[{ href: "#/animaciones", label: "Animaciones" }]}>
          <Notice kind="warn">
            No existe «{id}». <a href="#/animaciones">Ver todas</a>
          </Notice>
        </Page>
      );
    return (
      <Page title={c.title} crumbs={[{ href: "#/animaciones", label: "Animaciones" }]} lead={<span class="concept-meta"><UnitTag unit={c.unit} /> <span>{c.kind}</span></span>} wide>
        <div class="cycle-view">
          <p class="focus-hide" style={{ maxWidth: "var(--measure)" }}>{c.summary}</p>
          <CyclePlayer cycle={c} />
          {c.simplifications && <p class="figure-note"><strong>Simplificación:</strong> {c.simplifications}</p>}
          <p class="block-meta">
            <ProvBadge prov={c.prov} /> <Refs refs={c.refs} /> <span class="muted small">Esquema propio, no a escala; no reproduce la figura original.</span>
          </p>
          <section class="section focus-hide" aria-labelledby="h-more">
            <h2 id="h-more" class="h4">Para seguir</h2>
            <ul class="chips">
              {c.concepts.map((k) => (
                <li key={k}>
                  <a class="chip" href={`#/concepto/${k}`}>
                    {reg.conceptById.get(k)?.title ?? k}
                  </a>
                </li>
              ))}
              <li>
                <a class="chip" href={`#/practica?concepto=${c.concepts.join(',')}`}>
                  <Icon name="checkSquare" size={16} /> Comprobá lo que entendiste
                </a>
              </li>
              <li>
                <a class="chip" href={`#/lab/lab-ciclos?ciclo=${c.id}`}>
                  <Icon name="flask" size={16} /> Reconstruirlo en el laboratorio
                </a>
              </li>
            </ul>
          </section>
        </div>
      </Page>
    );
  }
  return (
    <Page title="Animaciones" art="cycle" lead="Ciclos de vida por etapas, con reproducción, paso a paso, subtítulos, narración y transcripción completa." wide>
      {reg.units.map((u) => {
        const cs = reg.pack.cycles.filter((c) => c.unit === u.id);
        if (!cs.length) return null;
        return (
          <section class={`unit-group tone-${u.id}`} key={u.id} aria-labelledby={`ag-${u.id}`}>
            <h2 id={`ag-${u.id}`}>
              <span class="unit-group-art" aria-hidden="true"><Illustration name={UNIT_ART[u.id] ?? 'sprig'} /></span>
              <UnitTag unit={u.id} lg />
            </h2>
            <ul class="gallery">
              {cs.map((c) => (
                <li key={c.id} class="gallery-item">
                  <a class="gallery-link" href={`#/animacion/${c.id}`}>
                    <span class="gallery-thumb" aria-hidden="true">
                      <CycleDiagram cycle={c} idPrefix="th" />
                    </span>
                    <span class="gallery-text">
                      <span class="gallery-title">{c.title}</span>
                      <span class="gallery-meta">
                        {c.stages.length} etapas · {c.kind}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Page>
  );
}
