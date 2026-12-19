import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { reg, useApp } from '../state';
import { Icon } from './Icon';
import { Illustration } from './Illustration';

export interface Crumb {
  href: string;
  label: string;
}

export function Page(props: {
  title: string;
  lead?: ComponentChildren;
  actions?: ComponentChildren;
  children: ComponentChildren;
  wide?: boolean;
  narrow?: boolean;
  crumbs?: Crumb[];
  /** Título visible distinto del de la pestaña del navegador (p. ej. con formato). */
  heading?: ComponentChildren;
  /** Ilustración decorativa a la derecha de la cabecera. */
  art?: string;
}) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${props.title} · Botánica`;
    // al cambiar de vista, el foco va al título (navegación con teclado y lector de pantalla)
    h.current?.focus({ preventScroll: true });
    scrollTo(0, 0);
  }, [props.title]);
  return (
    <div class={`page${props.wide ? ' page-wide' : ''}${props.narrow ? ' page-narrow' : ''}`}>
      <header class={`page-head${props.art ? ' has-art' : ''}`}>
        <div>
          {props.crumbs && props.crumbs.length > 0 && (
            <nav class="crumbs" aria-label="Ubicación">
              {props.crumbs.map((c, i) => (
                <span key={c.href}>
                  {i > 0 && <span aria-hidden="true"> / </span>}
                  <a href={c.href}>{c.label}</a>
                </span>
              ))}
            </nav>
          )}
          <h1 tabIndex={-1} ref={h}>
            {props.heading ?? props.title}
          </h1>
          {props.lead && <p class="lead">{props.lead}</p>}
        </div>
        {props.actions && <div class="page-actions">{props.actions}</div>}
        {props.art && <Illustration name={props.art} class="page-art" />}
      </header>
      {props.children}
    </div>
  );
}

export function Meter({ value, label, size = 'md' }: { value: number; label: string; size?: 'sm' | 'md' }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <span class={`meter meter-${size}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span class="meter-fill" style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ComponentChildren }) {
  return (
    <div class="empty">
      <p class="empty-title">{title}</p>
      {children && <div class="empty-body">{children}</div>}
    </div>
  );
}

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'warn' | 'bad' | 'ok'; children: ComponentChildren }) {
  return (
    <div class={`notice notice-${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items, label, variant }: { value: T; onChange: (v: T) => void; items: { id: T; label: string }[]; label: string; variant?: "seg" }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % items.length;
    if (e.key === 'ArrowLeft') j = (i - 1 + items.length) % items.length;
    if (j >= 0) {
      e.preventDefault();
      onChange(items[j].id);
      refs.current[j]?.focus();
    }
  };
  return (
    <div class={variant === "seg" ? "tabs seg" : "tabs"} role="tablist" aria-label={label}>
      {items.map((it, i) => (
        <button
          key={it.id}
          ref={(el) => { refs.current[i] = el; }}
          role="tab"
          type="button"
          aria-selected={value === it.id}
          tabIndex={value === it.id ? 0 : -1}
          class="tab"
          onClick={() => onChange(it.id)}
          onKeyDown={(e) => onKey(e as KeyboardEvent, i)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function UnitTag({ unit, full, lg }: { unit: string; full?: boolean; lg?: boolean }) {
  const u = reg.unitById.get(unit);
  if (!u) return null;
  return (
    <span class={`unit-tag${lg ? " is-lg" : ""}`}>
      <span class="unit-code">{u.code}</span>
      <span>{full ? u.title : u.short}</span>
    </span>
  );
}

/** Selección múltiple de unidades como fichas («ninguna marcada» = todas). */
export function UnitChips({ value, onChange, legend = "Unidades" }: { value: string[]; onChange: (v: string[]) => void; legend?: string }) {
  return (
    <fieldset>
      <legend>
        {legend} <span class="muted small">{value.length ? `· ${value.length} elegida${value.length === 1 ? "" : "s"}` : "· todas"}</span>
      </legend>
      <div class="chips unit-choices">
        {reg.units.map((u) => (
          <label key={u.id} class="chip-check">
            <input type="checkbox" checked={value.includes(u.id)} onChange={() => onChange(value.includes(u.id) ? value.filter((x) => x !== u.id) : [...value, u.id])} />
            <UnitTag unit={u.id} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Control segmentado accesible (grupo de radios). */
export function Seg<T extends string | number>({ name, value, onChange, items, label }: { name: string; value: T; onChange: (v: T) => void; items: { id: T; label: string }[]; label: string }) {
  return (
    <div class="seg" role="radiogroup" aria-label={label}>
      {items.map((it) => (
        <label key={String(it.id)} class="seg-opt">
          <input type="radio" name={name} checked={value === it.id} onChange={() => onChange(it.id)} />
          {it.label}
        </label>
      ))}
    </div>
  );
}

/** Lectura en voz alta con la síntesis de voz del navegador (sin servicios externos). */
export function useSpeech() {
  const { prefs } = useApp();
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const supported = typeof speechSynthesis !== 'undefined';
  useEffect(() => () => {
    if (supported) speechSynthesis.cancel();
  }, []);
  const speak = (text: string, onEnd?: () => void, onBoundary?: (charIndex: number) => void) => {
    if (!supported) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-ES';
    u.rate = prefs.speechRate;
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.voiceURI === prefs.voiceURI) ?? voices.find((x) => x.lang.startsWith('es'));
    if (v) u.voice = v;
    u.onend = () => {
      setSpeaking(false);
      setPaused(false);
      onEnd?.();
    };
    u.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };
    if (onBoundary) u.onboundary = (e) => onBoundary(e.charIndex);
    setSpeaking(true);
    setPaused(false);
    speechSynthesis.speak(u);
  };
  const pause = () => {
    if (!supported) return;
    speechSynthesis.pause();
    setPaused(true);
  };
  const resume = () => {
    if (!supported) return;
    speechSynthesis.resume();
    setPaused(false);
  };
  const stop = () => {
    if (!supported) return;
    speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };
  return { supported, speaking, paused, speak, pause, resume, stop };
}

export function SpeakButton({ text, label = 'Escuchar' }: { text: string; label?: string }) {
  const s = useSpeech();
  if (!s.supported) return null;
  return (
    <button type="button" class="btn btn-ghost btn-sm" onClick={() => (s.speaking ? s.stop() : s.speak(text))} aria-pressed={s.speaking}>
      <Icon name={s.speaking ? "pause" : "volume"} size={16} />
      {s.speaking ? 'Detener' : label}
    </button>
  );
}

export function useTimer(running: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return now;
}

export const pct = (x: number | null | undefined) => (x === null || x === undefined ? '—' : `${Math.round(x * 100)} %`);
export const fmtDate = (t: number | string) => new Date(t).toLocaleDateString('es-UY', { day: 'numeric', month: 'short' });
export const fmtDateTime = (t: number) => new Date(t).toLocaleString('es-UY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
