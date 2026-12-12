// Integración OPCIONAL con la API de Claude (Anthropic) para el tutor socrático y la evaluación Feynman con IA.
// - Sin backend: el navegador llama directamente a la API con la clave del propio estudiante.
//   Por eso se usa `dangerouslyAllowBrowser: true`: es aceptable SOLO porque la clave es del mismo usuario
//   que usa la app en su equipo; nunca se debe distribuir la app con una clave incrustada.
// - La clave no se exporta en los respaldos y, por defecto, vive solo en memoria (ver Ajustes).
// - El SDK se carga de forma diferida: quien no configura una clave nunca descarga este código.
// - Costos y requisitos: ver docs/DECISIONS.md y la pantalla de Ajustes.
import type { Concept } from '../core/types';
import type { Registry } from '../core/registry';
import { plain } from '../core/text';

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (recomendado)', inPerM: 4, outPerM: 20 },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', inPerM: 2, outPerM: 10 },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (más económico)', inPerM: 0.1, outPerM: 0.5 },
] as const;
export type ModelId = (typeof MODELS)[number]['id'];
export const DEFAULT_MODEL: ModelId = 'claude-opus-5-5';

/** Modelos con reintento automático del lado del servidor ante una negativa por seguridad («fallbacks»). */
const FALLBACK_MODELS = new Set<string>(['claude-opus-5-5', 'claude-sonnet-5-5']);

export function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  const m = MODELS.find((x) => x.id === model) ?? MODELS[0];
  return (inputTokens * m.inPerM + outputTokens * m.outPerM) / 1_000_000;
}

async function client(apiKey: string) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
}

/** Texto de referencia del concepto: el modelo debe ceñirse a él (rigor y trazabilidad). */
export function conceptContext(reg: Registry, c: Concept): string {
  const blocks = [c.quick, c.definition, c.plain, ...c.general, ...(c.deep ?? []), c.examples, c.misconceptions].filter(Boolean);
  const body = blocks
    .map((b) => {
      const refs = (b!.refs ?? []).map((r) => reg.refLabel(r)).join('; ');
      return `- [${b!.prov}] ${plain(b!.text)}${refs ? ` (${refs})` : ''}`;
    })
    .join('\n');
  return `Concepto: ${c.title}\nUnidad: ${reg.unitById.get(c.unit)?.title}\nIdeas clave esperables: ${(c.keyIdeas ?? []).join(', ')}\nMaterial de referencia (etiqueta de procedencia entre corchetes):\n${body}`;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface CallResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  refused: boolean;
  model: string;
}

const TUTOR_SYSTEM = `Sos un tutor socrático de Botánica para estudiantes de profesorado en Uruguay. Respondé en español rioplatense, con tuteo o voseo neutro.
Método: no des la respuesta completa de entrada. Hacé UNA pregunta por turno que lleve al estudiante a razonar, partiendo de lo que dijo. Si comete un error, señalalo con una pregunta que lo haga visible; si se traba dos veces seguidas, dale una pista concreta. Cuando llegue a la idea correcta, confirmala brevemente y proponé una pregunta de transferencia.
Rigor: basate en el material de referencia del concepto que se te da. Si el estudiante pregunta algo que el material no cubre, decilo explícitamente («esto no está en el material del curso») antes de responder con conocimiento general, y marcá esa parte como complementaria. No inventes páginas ni citas. Si las fuentes discrepan, decilo.
Formato: respuestas breves (máximo ~120 palabras), sin títulos. Latency-sensitive: empezá tu respuesta visible de inmediato.`;

/** Turno del tutor con transmisión en vivo del texto. */
export async function tutorTurn(opts: {
  apiKey: string;
  model: string;
  context: string;
  history: ChatTurn[];
  onText: (snapshot: string) => void;
  signal?: AbortSignal;
}): Promise<CallResult> {
  const c = await client(opts.apiKey);
  const fb = FALLBACK_MODELS.has(opts.model);
  const stream = c.beta.messages.stream(
    {
      model: opts.model,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: TUTOR_SYSTEM },
        { type: 'text', text: opts.context, cache_control: { type: 'ephemeral' } },
      ],
      messages: opts.history.map((t) => ({ role: t.role, content: t.content })),
      ...(fb ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    },
    { signal: opts.signal },
  );
  stream.on('text', (_delta, snapshot) => opts.onText(snapshot));
  const msg = await stream.finalMessage();
  const refused = msg.stop_reason === 'refusal';
  const text = refused ? '' : msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  const inputTokens = msg.usage.input_tokens + (msg.usage.cache_read_input_tokens ?? 0) + (msg.usage.cache_creation_input_tokens ?? 0);
  return { text, inputTokens, outputTokens: msg.usage.output_tokens, cost: estimateCost(opts.model, inputTokens, msg.usage.output_tokens), refused, model: msg.model };
}

export interface FeynmanAI {
  method: 'ia';
  model: string;
  criteria: { key: string; score: number; comment: string }[];
  contradictions: string[];
  missing: string[];
  overall: number;
  advice: string;
  cost: number;
}

const FEYNMAN_SYSTEM = `Evaluás explicaciones de estudiantes (método Feynman) sobre un concepto de Botánica, comparándolas EXCLUSIVAMENTE con el material de referencia dado.
Criterios (puntaje 0 a 4 cada uno): precision (afirmaciones correctas según el material), claridad (se entiende para alguien sin formación), coherencia (las ideas se conectan lógicamente), completitud (cubre las ideas clave), relaciones (vincula con otros conceptos), ejemplos (usa ejemplos pertinentes).
Reglas: no penalices el estilo, la ortografía ni el registro informal. Listá en "contradictions" cada afirmación del estudiante que contradiga el material (citándola). En "missing", las ideas clave ausentes. "overall" de 0 a 1. "advice": una o dos acciones concretas, en español rioplatense. Si una afirmación no está en el material pero es correcta, no la cuentes como error.`;

export async function evaluateFeynmanAI(opts: { apiKey: string; model: string; context: string; text: string }): Promise<FeynmanAI | { refused: true }> {
  const [{ z }, { betaZodOutputFormat }] = await Promise.all([import('zod/v4'), import('@anthropic-ai/sdk/helpers/beta/zod')]);
  const Schema = z.object({
    criteria: z.array(z.object({ key: z.enum(['precision', 'claridad', 'coherencia', 'completitud', 'relaciones', 'ejemplos']), score: z.number(), comment: z.string() })),
    contradictions: z.array(z.string()),
    missing: z.array(z.string()),
    overall: z.number(),
    advice: z.string(),
  });
  const c = await client(opts.apiKey);
  const fb = FALLBACK_MODELS.has(opts.model);
  const res = await c.beta.messages.parse({
    model: opts.model,
    max_tokens: 16000,
    output_config: { effort: 'medium', format: betaZodOutputFormat(Schema) },
    system: [
      { type: 'text', text: FEYNMAN_SYSTEM },
      { type: 'text', text: opts.context, cache_control: { type: 'ephemeral' } },
    ],
    messages: [{ role: 'user', content: `Explicación del estudiante:\n"""\n${opts.text}\n"""` }],
    ...(fb ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return { refused: true };
  const p = res.parsed_output;
  const inputTokens = res.usage.input_tokens + (res.usage.cache_read_input_tokens ?? 0) + (res.usage.cache_creation_input_tokens ?? 0);
  return {
    method: 'ia',
    model: res.model,
    criteria: p.criteria.map((k) => ({ ...k, score: Math.max(0, Math.min(4, k.score)) })),
    contradictions: p.contradictions,
    missing: p.missing,
    overall: Math.max(0, Math.min(1, p.overall)),
    advice: p.advice,
    cost: estimateCost(opts.model, inputTokens, res.usage.output_tokens),
  };
}

/** Mensaje legible para errores de la API (clave inválida, límite, red). */
export async function describeError(e: unknown): Promise<string> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  if (e instanceof Anthropic.AuthenticationError) return 'La clave de API no es válida o fue revocada.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'La clave no tiene permiso para este modelo.';
  if (e instanceof Anthropic.RateLimitError) return 'Se alcanzó el límite de uso de la API. Esperá un momento.';
  if (e instanceof Anthropic.BadRequestError) return `Solicitud rechazada por la API: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'No hay conexión con la API (¿sin internet?).';
  if (e instanceof Anthropic.APIError) return `Error de la API (${e.status}): ${e.message}`;
  if (e instanceof DOMException && e.name === 'AbortError') return 'Solicitud cancelada.';
  return e instanceof Error ? e.message : String(e);
}
