import type { Block, Provenance, Ref } from '../../core/types';
import { reg, useApp } from '../state';
import { Md } from './Md';

export const PROV_LABEL: Record<Provenance, string> = {
  fuente: 'Respaldado por la fuente',
  elaboracion: 'Elaboración pedagógica',
  complementaria: 'Información complementaria externa',
  verificar: 'Requiere verificación',
};
export const PROV_SHORT: Record<Provenance, string> = {
  fuente: 'Fuente',
  elaboracion: 'Elaboración',
  complementaria: 'Complementaria',
  verificar: 'Verificar',
};
export const PROV_HELP: Record<Provenance, string> = {
  fuente: 'Afirmación tomada del material provisto; ver páginas citadas.',
  elaboracion: 'Síntesis, analogía o regla práctica construida a partir del material citado; no es una cita textual.',
  complementaria: 'Conocimiento disciplinar estándar que no figura en los PDF provistos. Contrastalo con la bibliografía del curso.',
  verificar: 'Dato con contradicción entre fuentes, OCR dudoso o vacío documental. No lo memorices sin contrastarlo.',
};

export function ProvBadge({ prov }: { prov: Provenance }) {
  return (
    <span class={`prov prov-${prov}`} title={PROV_HELP[prov]}>
      <span class="prov-mark" aria-hidden="true" />
      {PROV_SHORT[prov]}
      <span class="sr-only">: {PROV_HELP[prov]}</span>
    </span>
  );
}

export function Refs({ refs, compact }: { refs?: Ref[]; compact?: boolean }) {
  if (!refs || refs.length === 0) return compact ? null : <span class="refs refs-none">Sin referencia en el material provisto</span>;
  return (
    <span class="refs">
      {refs.map((r, i) => {
        const s = reg.sourceById.get(r.doc);
        return (
          <span key={i}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            <a class="ref" href={`#/fuentes?doc=${r.doc}&p=${r.page}`} title={s?.title}>
              {reg.refLabel(r)}
              {s?.ocr ? ' (OCR)' : ''}
            </a>
          </span>
        );
      })}
    </span>
  );
}

/** Bloque de contenido con su etiqueta de procedencia y referencias. */
export function BlockView({ block, title }: { block: Block; title?: string }) {
  const { prefs } = useApp();
  return (
    <section class={`block block-${block.prov}`}>
      {title && <h3 class="block-title">{title}</h3>}
      <Md text={block.text} />
      {prefs.showProvenance && (
        <p class="block-meta">
          <ProvBadge prov={block.prov} /> <Refs refs={block.refs} />
        </p>
      )}
    </section>
  );
}
