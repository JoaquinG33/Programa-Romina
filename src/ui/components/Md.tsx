import type { ComponentChildren } from 'preact';
import { useState, useRef, useEffect } from 'preact/hooks';
import { reg } from '../state';
import { norm } from '../../core/text';

// Renderizador del mini-markdown del contenido: **negrita**, *itálica*, listas «- » y párrafos.
// Los términos en negrita que existen en el glosario se vuelven enlaces con definición emergente.

export function inline(text: string, keyBase: string, glossary: boolean): ComponentChildren[] {
  const out: ComponentChildren[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      const term = glossary ? reg.termByName.get(norm(m[1])) : undefined;
      out.push(term ? <Term key={`${keyBase}-${i}`} id={term.id} label={m[1]} /> : <strong key={`${keyBase}-${i}`}>{m[1]}</strong>);
    } else out.push(<em key={`${keyBase}-${i}`}>{m[2]}</em>);
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Md({ text, glossary = true, class: cls }: { text: string; glossary?: boolean; class?: string }) {
  const paras = text.split(/\n{2,}/);
  return (
    <div class={`md ${cls ?? ''}`}>
      {paras.map((p, pi) => {
        const lines = p.split('\n');
        const isList = lines.every((l) => l.startsWith('- ')) && lines.length > 0;
        if (isList) return <ul key={pi}>{lines.map((l, li) => <li key={li}>{inline(l.slice(2), `${pi}-${li}`, glossary)}</li>)}</ul>;
        // párrafo seguido de lista
        const firstList = lines.findIndex((l) => l.startsWith('- '));
        if (firstList > 0) {
          return (
            <div key={pi}>
              <p>{inline(lines.slice(0, firstList).join(' '), `${pi}-p`, glossary)}</p>
              <ul>{lines.slice(firstList).map((l, li) => <li key={li}>{inline(l.replace(/^- /, ''), `${pi}-${li}`, glossary)}</li>)}</ul>
            </div>
          );
        }
        return <p key={pi}>{inline(lines.join(' '), `${pi}`, glossary)}</p>;
      })}
    </div>
  );
}

/** Texto en línea (sin párrafos), p. ej. enunciados y opciones. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text, 'i', false)}</>;
}

/** Término del glosario con definición emergente accesible (botón + región no modal). */
export function Term({ id, label }: { id: string; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const t = reg.termById.get(id)!;
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span class="term" ref={ref}>
      <button type="button" class="term-btn" aria-expanded={open} aria-controls={`pop-${id}`} onClick={() => setOpen(!open)}>
        <strong>{label}</strong>
      </button>
      {open && (
        <span class="term-pop" id={`pop-${id}`} role="note">
          <span class="term-pop-title">{t.term}</span>
          <span>{t.def}</span>
          <a href={`#/glosario?t=${t.id}`}>Ver en el glosario</a>
        </span>
      )}
    </span>
  );
}
