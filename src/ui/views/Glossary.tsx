import { useEffect, useMemo, useState } from 'preact/hooks';
import { reg } from '../state';
import { useRoute } from '../router';
import { Page, UnitTag, SpeakButton } from '../components/common';
import { ProvBadge, Refs } from '../components/Prov';
import { Inline } from '../components/Md';
import { Icon } from '../components/Icon';
import { norm } from '../../core/text';

export default function Glossary() {
  const r = useRoute();
  const target = r.query.get('t');
  const [q, setQ] = useState('');
  const [unit, setUnit] = useState('');
  const terms = useMemo(() => [...reg.glossary].sort((a, b) => a.term.localeCompare(b.term, 'es')), []);
  const nq = norm(q);
  const list = terms.filter((t) => (!unit || t.unit === unit) && (!nq || norm(t.term).includes(nq) || (t.synonyms ?? []).some((s) => norm(s).includes(nq)) || norm(t.def).includes(nq)));
  const letters = [...new Set(list.map((t) => norm(t.term)[0].toUpperCase()))];

  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(`g-${target}`);
    if (el) {
      el.scrollIntoView({ block: 'center' });
      (el.querySelector('h2') as HTMLElement | null)?.focus();
    }
  }, [target]);

  return (
    <Page title="Glosario" art="notebook" lead={`${terms.length} términos con su definición, sinónimos, términos que no hay que confundir y página de origen.`}>
      <div class="toolbar">
        <label class="search-field">
          <span class="sr-only">Buscar en el glosario</span>
          <Icon name="search" size={18} />
          <input type="search" value={q} placeholder="Término, sinónimo o palabra de la definición" onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        </label>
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
        <span class="muted small toolbar-end" aria-live="polite">
          {list.length} término{list.length === 1 ? "" : "s"}
        </span>
      </div>
      <nav class="alpha" aria-label="Índice alfabético">
        {letters.map((l) => (
          <a key={l} href={`#/glosario?t=${list.find((t) => norm(t.term)[0].toUpperCase() === l)!.id}`}>
            {l}
          </a>
        ))}
      </nav>
      {list.length === 0 && <p class="muted">Ningún término coincide con «{q}». Probá con una forma más corta o buscá en <a href={`#/buscar?q=${encodeURIComponent(q)}`}>todo el contenido</a>.</p>}
      <dl class="glossary">
        {list.map((t) => (
          <div key={t.id} id={`g-${t.id}`} class={`gl-item${t.id === target ? ' is-target' : ''}`}>
            <dt>
              <h2 class="h4" tabIndex={-1}>
                {t.term}
              </h2>
              <span class="gl-meta">
                {t.unit && <UnitTag unit={t.unit} />} <ProvBadge prov={t.prov} />
              </span>
            </dt>
            <dd>
              <p>
                <Inline text={t.def} />
              </p>
              {t.synonyms?.length ? <p class="small">Sinónimos: {t.synonyms.join(', ')}</p> : null}
              {t.contrast && (
                <p class="gl-extra">
                  <strong>No confundir:</strong> <Inline text={t.contrast} />
                </p>
              )}
              {t.example && (
                <p class="gl-extra">
                  <strong>Ejemplo:</strong> <Inline text={t.example} />
                </p>
              )}
              {t.related?.length ? (
                <p class="gl-extra">
                  Relacionados:{' '}
                  {t.related.map((id, i) => {
                    const o = reg.glossary.find((g) => g.id === id);
                    return o ? (
                      <span key={id}>
                        {i > 0 && ', '}
                        <a href={`#/glosario?t=${id}`}>{o.term}</a>
                      </span>
                    ) : null;
                  })}
                </p>
              ) : null}
              <p class="gl-foot">
                <Refs refs={t.refs} compact /> <SpeakButton text={`${t.term}. ${t.def}`} label="Escuchar" />
              </p>
            </dd>
          </div>
        ))}
      </dl>
    </Page>
  );
}
