import { useState } from 'preact/hooks';
import { app, reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice, fmtDateTime, pct } from '../components/common';
import { evaluateFeynman, type FeynmanHeuristic } from '../../engine/feynman';
import type { FeynmanAI } from '../../integrations/claude';

const STATUS_TXT = { bien: 'Bien', parcial: 'Parcial', falta: 'Falta', 'no-evaluado': 'No evaluado' } as const;
const AI_LABEL: Record<string, string> = { precision: 'Precisión', claridad: 'Claridad', coherencia: 'Coherencia', completitud: 'Completitud', relaciones: 'Relaciones', ejemplos: 'Ejemplos' };

export default function Feynman() {
  const data = useApp();
  const r = useRoute();
  const [concept, setConcept] = useState(r.query.get('concepto') ?? '');
  const [text, setText] = useState('');
  const [heur, setHeur] = useState<FeynmanHeuristic | null>(null);
  const [ai, setAi] = useState<FeynmanAI | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const c = reg.conceptById.get(concept);
  const past = data.feynman.filter((f) => f.concept === concept);

  const evaluate = async () => {
    if (!c) return;
    const h = evaluateFeynman(reg, c, text);
    setHeur(h);
    setAi(null);
    setErr(null);
    await app.saveFeynman({ id: `fe-${Date.now()}`, concept: c.id, at: Date.now(), text, result: h }, h.coverage, false);
  };
  const evaluateAI = async () => {
    if (!c || !data.apiKey) return;
    setBusy(true);
    setErr(null);
    const api = await import('../../integrations/claude');
    try {
      const res = await api.evaluateFeynmanAI({ apiKey: data.apiKey, model: data.prefs.aiModel, context: api.conceptContext(reg, c), text });
      if ('refused' in res) setErr('El modelo no devolvió una evaluación válida. Probá de nuevo o usá la evaluación heurística.');
      else {
        setAi(res);
        await app.saveFeynman({ id: `fe-${Date.now()}`, concept: c.id, at: Date.now(), text, result: res }, res.overall, true);
      }
    } catch (e) {
      setErr(await api.describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Método Feynman" art="bubble" narrow lead="Explicá un concepto con tus palabras, como si se lo enseñaras a alguien. Lo que no podés explicar es lo que todavía no entendés.">
      <div class="toolbar">
        <label class="field-inline">
          <span>Concepto</span>
          <select value={concept} onChange={(e) => {
            setConcept((e.target as HTMLSelectElement).value);
            setHeur(null);
            setAi(null);
          }}>
            <option value="">Elegí un concepto…</option>
            {reg.units.map((u) => (
              <optgroup key={u.id} label={`${u.code} · ${u.short}`}>
                {(reg.conceptsByUnit.get(u.id) ?? []).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      {c && (
        <>
          <details class="more">
            <summary>Cómo escribir una buena explicación</summary>
          <ol class="steps small">
            <li>Escribí sin mirar el material.</li>
            <li>Usá lenguaje simple; si aparece un término técnico, explicalo.</li>
            <li>Incluí al menos un ejemplo y una relación con otro concepto.</li>
          </ol>
          </details>
          <label class="field">
            <span class="field-label">Tu explicación de «{c.title}»</span>
            <textarea class="writing" rows={12} placeholder="Escribí sin mirar el material…" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
          </label>
          <p class="field-hint">{text.trim() ? text.trim().split(/\s+/).length : 0} palabras{text.trim().length < 30 ? " · escribí un poco más para poder analizarla" : ""}</p>
          <p class="btn-row">
            <button type="button" class="btn btn-primary" disabled={text.trim().length < 30} onClick={evaluate}>
              Analizar (sin IA)
            </button>
            {data.apiKey ? (
              <button type="button" class="btn" disabled={text.trim().length < 30 || busy} onClick={evaluateAI}>
                {busy ? 'Evaluando con IA…' : 'Evaluar con IA'}
              </button>
            ) : (
              <a class="btn btn-ghost" href="#/ajustes/ia">
                Activar evaluación con IA
              </a>
            )}
          </p>
          {err && <Notice kind="bad">{err}</Notice>}
          {heur && (
            <section class="section">
              <h2>Análisis heurístico</h2>
              <p class="muted small">Revisión automática basada en palabras clave: mide cobertura, conexiones y ejemplos. No juzga la exactitud de lo que afirmás ni tu estilo.</p>
              <table class="table">
                <thead>
                  <tr>
                    <th scope="col">Criterio</th>
                    <th scope="col">Resultado</th>
                    <th scope="col">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {heur.criteria.map((k) => (
                    <tr key={k.key}>
                      <th scope="row">{k.label}</th>
                      <td>
                        <span class={`status status-${k.status}`}>{STATUS_TXT[k.status]}</span>
                      </td>
                      <td class="small">{k.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {heur.missing.length > 0 && (
                <p>
                  <strong>Ideas clave que no aparecen:</strong> {heur.missing.join(' · ')}
                </p>
              )}
              {heur.selfCheck.length > 0 && (
                <div class="panel">
                  <h3 class="h4">Autorrevisión: ¿tu texto cae en alguno de estos errores comunes?</h3>
                  <ul>
                    {heur.selfCheck.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p>
                <a href={`#/concepto/${c.id}`}>Comparar con la explicación del concepto →</a>
              </p>
            </section>
          )}
          {ai && (
            <section class="section">
              <h2>Evaluación con IA</h2>
              <p class="muted small">
                Generada por {ai.model} comparando tu texto con el material del concepto · costo estimado USD {ai.cost.toFixed(4)}. Puede equivocarse: usala como segunda opinión.
              </p>
              <table class="table">
                <thead>
                  <tr>
                    <th scope="col">Criterio</th>
                    <th scope="col">Puntaje</th>
                    <th scope="col">Comentario</th>
                  </tr>
                </thead>
                <tbody>
                  {ai.criteria.map((k) => (
                    <tr key={k.key}>
                      <th scope="row">{AI_LABEL[k.key] ?? k.key}</th>
                      <td class="num">{k.score}/4</td>
                      <td class="small">{k.comment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ai.contradictions.length > 0 && (
                <Notice kind="warn">
                  <strong>Afirmaciones que contradicen el material:</strong>
                  <ul>
                    {ai.contradictions.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </Notice>
              )}
              <p>
                <strong>Global:</strong> {pct(ai.overall)}. {ai.advice}
              </p>
            </section>
          )}
          {past.length > 0 && (
            <details class="disclosure">
              <summary>Explicaciones anteriores ({past.length})</summary>
              <ul class="disclosure-body link-list">
                {past.slice(0, 6).map((f) => (
                  <li key={f.id}>
                    <button type="button" class="linklike" onClick={() => setText(f.text)}>
                      {fmtDateTime(f.at)} · {(f.result as { method?: string })?.method === 'ia' ? 'con IA' : 'heurística'}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </Page>
  );
}
