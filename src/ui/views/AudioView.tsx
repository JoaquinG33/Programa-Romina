import { useEffect, useState } from 'preact/hooks';
import { reg, useApp } from '../state';
import { Page, Notice, UnitTag, useSpeech, Seg } from '../components/common';
import { Icon } from '../components/Icon';
import { plain } from '../../core/text';
import { stageText } from './Animations';

interface Track {
  id: string;
  title: string;
  kind: 'Resumen' | 'Explicación' | 'Ciclo' | 'Errores comunes';
  text: string;
}

function tracksFor(unit: string): Track[] {
  const out: Track[] = [];
  for (const c of reg.conceptsByUnit.get(unit) ?? []) {
    out.push({ id: `${c.id}-1`, title: c.title, kind: 'Resumen', text: `${c.title}. ${plain(c.quick.text)}` });
    out.push({
      id: `${c.id}-2`,
      title: c.title,
      kind: 'Explicación',
      text: [c.title, c.definition && plain(c.definition.text), c.plain && plain(c.plain.text), ...c.general.map((b) => plain(b.text))].filter(Boolean).join('. '),
    });
    if (c.misconceptions) out.push({ id: `${c.id}-e`, title: c.title, kind: 'Errores comunes', text: `Errores comunes sobre ${c.title}. ${plain(c.misconceptions.text)}` });
  }
  for (const cy of reg.pack.cycles.filter((x) => x.unit === unit)) {
    out.push({ id: cy.id, title: cy.title, kind: 'Ciclo', text: `${cy.title}. ${cy.summary} ${cy.stages.map((_, i) => `Paso ${i + 1}. ${stageText(cy, i)}`).join(' ')}` });
  }
  return out;
}

export default function AudioView() {
  const { prefs } = useApp();
  const [unit, setUnit] = useState(reg.units[0].id);
  const [kind, setKind] = useState<Track['kind'] | ''>('Resumen');
  const [cur, setCur] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const [pos, setPos] = useState(0);
  const speech = useSpeech();
  const tracks = tracksFor(unit).filter((t) => !kind || t.kind === kind);

  useEffect(() => {
    speech.stop();
    setCur(null);
  }, [unit, kind]);

  const play = (k: number) => {
    setCur(k);
    setPos(0);
    speech.speak(
      tracks[k].text,
      () => {
        if (auto && k + 1 < tracks.length) play(k + 1);
        else setCur(null);
      },
      (ci) => setPos(ci),
    );
  };

  if (!speech.supported)
    return (
      <Page title="Audio">
        <Notice kind="warn">Este navegador no ofrece síntesis de voz. Las transcripciones siguen disponibles en las explicaciones.</Notice>
      </Page>
    );

  const t = cur !== null ? tracks[cur] : null;
  return (
    <Page title="Audio" art="headphones" lead="Narraciones con la voz de tu sistema, a partir del mismo texto de las explicaciones. La transcripción es exactamente lo que se lee.">
      <div class="toolbar">
        <label class="field-inline">
          <span>Unidad</span>
          <select value={unit} onChange={(e) => setUnit((e.target as HTMLSelectElement).value)}>
            {reg.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code} · {u.short}
              </option>
            ))}
          </select>
        </label>
        <Seg<Track["kind"] | ""> name="kind" label="Tipo de pista" value={kind} onChange={setKind} items={[{ id: "Resumen", label: "Resúmenes" }, { id: "Explicación", label: "Explicaciones" }, { id: "Errores comunes", label: "Errores comunes" }, { id: "Ciclo", label: "Ciclos" }, { id: "", label: "Todo" }]} />
        <label class="check">
          <input type="checkbox" checked={auto} onChange={() => setAuto(!auto)} /> Reproducción continua
        </label>
        <span class="muted small toolbar-end">
          Velocidad {prefs.speechRate}× · <a href="#/ajustes">cambiar voz</a>
        </span>
      </div>
      <div class="audio-layout">
        <ol class="playlist" aria-label={`Pistas de ${reg.unitById.get(unit)?.title}`}>
          {tracks.map((tr, k) => (
            <li key={tr.id} class={k === cur ? 'is-current' : ''}>
              <button type="button" class="playlist-btn" onClick={() => { if (k === cur) { speech.stop(); setCur(null); } else play(k); }} aria-current={k === cur ? 'true' : undefined}>
                <Icon name={k === cur ? 'pause' : 'play'} size={16} />
                <span>{tr.title}</span>
                <span class="muted small">
                  {tr.kind} · ≈ {Math.max(1, Math.round(tr.text.split(/\s+/).length / 150))} min
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div class="panel transcript-panel" aria-live="polite">
          {t ? (
            <>
              <p class="muted small">
                <UnitTag unit={unit} /> · {t.kind}
              </p>
              <h2 class="h3">{t.title}</h2>
              <div class="controls">
                {speech.paused ? (
                  <button type="button" class="btn btn-primary" onClick={speech.resume}>
                    <Icon name="play" size={16} />
                    Continuar
                  </button>
                ) : (
                  <button type="button" class="btn btn-primary" onClick={speech.pause}>
                    <Icon name="pause" size={16} />
                    Pausa
                  </button>
                )}
                <button type="button" class="btn btn-ghost" onClick={() => play(cur!)}>
                  Reiniciar
                </button>
                <button type="button" class="btn btn-ghost" onClick={() => { speech.stop(); setCur(null); }}>
                  Detener
                </button>
                {cur! + 1 < tracks.length && (
                  <button type="button" class="btn btn-ghost" onClick={() => play(cur! + 1)}>
                    Siguiente
                  </button>
                )}
              </div>
              <p class="transcript-text">
                <span class="read">{t.text.slice(0, pos)}</span>
                {t.text.slice(pos)}
              </p>
            </>
          ) : (
            <div class="muted">
              <p style={{ fontWeight: 600, color: "var(--ink)" }}>Elegí una pista para escucharla.</p>
              <p class="small">La transcripción aparece aquí y se resalta lo ya leído.</p>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
