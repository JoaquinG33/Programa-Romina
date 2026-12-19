import { useState } from 'preact/hooks';
import { reg } from '../state';
import { Page, UnitTag, Notice } from '../components/common';
import { Illustration, UNIT_ART } from '../components/Illustration';
import { VisualFigure, VisualGraphic, CYCLE_VISUALS } from '../visuals/registry';

const KIND_LABEL: Record<string, string> = { diagrama: 'Diagrama', tabla: 'Tabla', esquema: 'Esquema', comparacion: 'Comparación', 'linea-temporal': 'Línea temporal', mapa: 'Mapa', ilustracion: 'Ilustración', infografia: 'Infografía' };

export default function Visuals({ id }: { id?: string }) {
  const [unit, setUnit] = useState('');
  if (id) {
    const v = reg.visualById.get(id);
    if (!v && CYCLE_VISUALS[id]) {
      location.replace(`#/animacion/${CYCLE_VISUALS[id]}`);
      return null;
    }
    if (!v)
      return (
        <Page title="Visual no encontrado" crumbs={[{ href: '#/visuales', label: 'Biblioteca visual' }]}>
          <Notice kind="warn">
            No existe «{id}». <a href="#/visuales">Ver todos</a>
          </Notice>
        </Page>
      );
    const list = reg.pack.visuals;
    const idx = list.findIndex((x) => x.id === id);
    const prev = list[idx - 1];
    const next = list[idx + 1];
    return (
      <Page title={v.title} crumbs={[{ href: '#/visuales', label: 'Biblioteca visual' }]} lead={<span class="concept-meta"><UnitTag unit={v.unit} /> <span>{KIND_LABEL[v.kind] ?? v.kind}</span></span>} wide>
        <div style={{ maxWidth: '64rem' }}>
          <VisualFigure id={id} />
          {v.concepts.length > 0 && (
            <section aria-labelledby="h-ill">
              <h2 id="h-ill" class="h4">
                Conceptos que ilustra
              </h2>
              <ul class="chips">
                {v.concepts.map((c) => (
                  <li key={c}>
                    <a class="chip" href={`#/concepto/${c}`}>
                      {reg.conceptById.get(c)?.title ?? c}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <nav class="pager" aria-label="Otros visuales">
            {prev ? (
              <a href={`#/visual/${prev.id}`}>
                <span class="pager-dir">← Anterior</span>
                {prev.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`#/visual/${next.id}`}>
                <span class="pager-dir">Siguiente →</span>
                {next.title}
              </a>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </Page>
    );
  }
  const units = reg.units.filter((u) => !unit || u.id === unit);
  return (
    <Page title="Biblioteca visual" art="board" lead="Diagramas, tablas y esquemas propios construidos a partir de las páginas citadas. Cada uno incluye una descripción textual completa." wide>
      <div class="toolbar">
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
        <span class="muted small toolbar-end">
          <span>
            Los ciclos de vida están en <a href="#/animaciones">Animaciones</a>.
          </span>
        </span>
      </div>
      {units.map((u) => {
        const list = reg.pack.visuals.filter((v) => v.unit === u.id);
        if (!list.length) return null;
        return (
          <section key={u.id} class={`unit-group tone-${u.id}`} aria-labelledby={`vg-${u.id}`}>
            <h2 id={`vg-${u.id}`}>
              <span class="unit-group-art" aria-hidden="true"><Illustration name={UNIT_ART[u.id] ?? 'sprig'} /></span>
              <UnitTag unit={u.id} lg /> <span class="count-pill">{list.length}</span>
            </h2>
            <ul class="gallery">
              {list.map((v) => (
                <li key={v.id} class="gallery-item">
                  <a href={`#/visual/${v.id}`} class="gallery-link">
                    <span class="gallery-thumb" aria-hidden="true">
                      <VisualGraphic id={v.id} preview />
                    </span>
                    <span class="gallery-text">
                      <span class="gallery-title">{v.title}</span>
                      <span class="gallery-meta">{KIND_LABEL[v.kind] ?? v.kind}</span>
                      <span class="gallery-desc">{v.description}</span>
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
