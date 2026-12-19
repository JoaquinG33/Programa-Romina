import { useEffect, useRef, useState } from 'preact/hooks';
import { reg, useApp } from '../state';
import { useRoute } from '../router';
import { Page, Notice } from '../components/common';
import { Md } from '../components/Md';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function Tutor() {
  const data = useApp();
  const r = useRoute();
  const [concept, setConcept] = useState(r.query.get('concepto') ?? '');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cost, setCost] = useState(0);
  const [streaming, setStreaming] = useState('');
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const c = reg.conceptById.get(concept);

  useEffect(() => {
    setMsgs([]);
    setCost(0);
    setError(null);
  }, [concept]);
  useEffect(() => endRef.current?.scrollIntoView({ block: 'nearest' }), [msgs.length, streaming]);

  if (!data.apiKey)
    return (
      <Page title="Tutor socrático" art="bubbles" lead="Diálogo guiado por preguntas sobre un concepto, generado por un modelo de IA real a partir del material del curso.">
        <Notice kind="info">
          <p>
            <strong>Este módulo requiere una clave de API de Anthropic</strong> (servicio de pago por uso, ajeno a esta app). Sin clave, el tutor no funciona: la suite no simula respuestas de IA con textos fijos.
          </p>
          <p>
            Costo orientativo (estimado, no medido): una conversación de 10 turnos con Claude Opus 5.5 ronda USD 0,10–0,30; con Claude Haiku 5.5, alrededor de USD 0,01. La app muestra el costo estimado de cada conversación. Los detalles y precios están en <a href="#/ajustes/ia">Ajustes › Funciones con IA</a>.
          </p>
        </Notice>
        <p>
          <a class="btn btn-primary" href="#/ajustes/ia">
            Configurar la clave
          </a>
        </p>
        <h2 class="h3 section">Alternativas sin IA</h2>
        <ul class="link-list">
          <li>
            <a href="#/feynman">Método Feynman con evaluación heurística</a>
          </li>
          <li>Preguntas de comprensión al final de cada explicación (autoexplicación)</li>
          <li>
            <a href="#/practica">Práctica con retroalimentación elaborada</a>
          </li>
        </ul>
      </Page>
    );

  const send = async (text: string) => {
    if (!c || !text.trim() || busy) return;
    const history: Msg[] = [...msgs, { role: 'user', content: text.trim() }];
    setMsgs(history);
    setInput('');
    setBusy(true);
    setError(null);
    setStreaming('');
    abort.current = new AbortController();
    const api = await import('../../integrations/claude');
    try {
      const res = await api.tutorTurn({ apiKey: data.apiKey!, model: data.prefs.aiModel, context: api.conceptContext(reg, c), history, onText: setStreaming, signal: abort.current.signal });
      setCost((x) => x + res.cost);
      if (res.refused) setError('El modelo declinó responder este mensaje. Reformulalo o elegí otro concepto.');
      else setMsgs([...history, { role: 'assistant', content: res.text }]);
    } catch (e) {
      setError(await api.describeError(e));
    } finally {
      setStreaming('');
      setBusy(false);
    }
  };

  return (
    <Page title="Tutor socrático" art="bubbles" narrow lead="El tutor responde con preguntas para que razones; se apoya en el material del concepto elegido y avisa cuando algo no está en él.">
      <div class="chat-bar">
        <label class="field-inline">
          <span>Concepto</span>
          <select value={concept} onChange={(e) => setConcept((e.target as HTMLSelectElement).value)}>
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
        <span class="muted small">
          {data.prefs.aiModel} · USD {cost.toFixed(4)} estimados
        </span>
      </div>
      <p class="field-hint">Respuestas generadas por IA: pueden contener errores. Contrastalas con la explicación del concepto.</p>
      {!c ? (
        <p class="muted">Elegí un concepto para empezar.</p>
      ) : (
        <div class="chat">
          {msgs.length === 0 && (
            <div class="chat-starters">
              <p class="muted small">Podés empezar así:</p>
              {[`Quiero entender ${c.title.toLowerCase()}. Preguntame para ver qué sé.`, ...(c.checks ?? []).slice(0, 2).map((q) => `Ayudame a responder: ${q}`)].map((s) => (
                <button key={s} type="button" class="btn btn-ghost btn-sm" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <ol class="chat-log" aria-live="polite">
            {msgs.map((m, i) => (
              <li key={i} class={`chat-msg chat-${m.role}`}>
                <span class="sr-only">{m.role === 'user' ? 'Vos:' : 'Tutor (IA):'}</span>
                <Md text={m.content} glossary={false} />
              </li>
            ))}
            {busy && (
              <li class="chat-msg chat-assistant">
                {streaming ? <Md text={streaming} glossary={false} /> : <span class="muted">Pensando…</span>}
              </li>
            )}
          </ol>
          <div ref={endRef} />
          {error && <Notice kind="bad">{error}</Notice>}
          <form
            class="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <label class="sr-only" for="tutor-input">
              Tu mensaje
            </label>
            <textarea id="tutor-input" rows={3} value={input} onInput={(e) => setInput((e.target as HTMLTextAreaElement).value)} onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }} />
            <div class="btn-row">
              <button type="submit" class="btn btn-primary" disabled={busy || !input.trim()}>
                Enviar
              </button>
              {busy && (
                <button type="button" class="btn btn-ghost" onClick={() => abort.current?.abort()}>
                  Cancelar
                </button>
              )}
              {msgs.length > 0 && !busy && (
                <button type="button" class="btn btn-ghost" onClick={() => setMsgs([])}>
                  Nueva conversación
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </Page>
  );
}
