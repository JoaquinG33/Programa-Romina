import { lazy, Suspense } from 'preact/compat';
import type { ComponentType } from 'preact';
import { reg, useApp } from '../state';
import { Page, pct } from '../components/common';
import { Icon } from '../components/Icon';
import { LAB_DESC, LAB_TITLES } from '../labs/meta';
import type { LabEvent } from '../../core/progress';

const LABS: Record<string, ComponentType> = {
  'lab-ciclos': lazy(() => import('../labs/LabCiclos')),
  'lab-clave': lazy(() => import('../labs/LabClave')),
  'lab-esporas': lazy(() => import('../labs/LabEsporas')),
  'lab-formula-floral': lazy(() => import('../labs/LabFormulaFloral')),
  'lab-frutos': lazy(() => import('../labs/LabFrutos')),
  'lab-microalgas': lazy(() => import('../labs/LabMicroalgas')),
};
const LAB_ICON: Record<string, string> = {
  'lab-ciclos': 'refresh',
  'lab-clave': 'route',
  'lab-esporas': 'sparkle',
  'lab-formula-floral': 'leaf',
  'lab-frutos': 'filter',
  'lab-microalgas': 'search',
};

export default function Labs({ id }: { id?: string }) {
  const data = useApp();
  const runs = data.events.filter((e): e is LabEvent => e.kind === 'lab');
  if (id) {
    const Lab = LABS[id];
    if (!Lab)
      return (
        <Page title="Laboratorio no encontrado" crumbs={[{ href: '#/laboratorios', label: 'Laboratorios' }]}>
          <a href="#/laboratorios">Ver laboratorios</a>
        </Page>
      );
    const concepts = reg.concepts.filter((c) => c.labs?.includes(id));
    return (
      <Page title={LAB_TITLES[id]} crumbs={[{ href: '#/laboratorios', label: 'Laboratorios' }]} lead={LAB_DESC[id]}>
        <Suspense fallback={<p class="muted">Cargando laboratorio…</p>}>
          <Lab />
        </Suspense>
        {concepts.length > 0 && (
          <section class="section focus-hide" aria-labelledby="h-lab-c">
            <h2 id="h-lab-c" class="h4">
              Conceptos que practica
            </h2>
            <ul class="chips">
              {concepts.map((c) => (
                <li key={c.id}>
                  <a class="chip" href={`#/concepto/${c.id}`}>
                    {c.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Page>
    );
  }
  return (
    <Page title="Laboratorios" lead="Ordenar, clasificar, construir e identificar. Cada resultado cuenta como práctica aplicada de los conceptos involucrados.">
      <ul class="card-grid lab-cards">
        {Object.keys(LABS).map((id) => {
          const mine = runs.filter((r) => r.lab === id);
          const avg = mine.length ? mine.reduce((a, r) => a + r.score, 0) / mine.length : null;
          return (
            <li key={id}>
              <div class="card">
                <span class="row-icon" aria-hidden="true">
                  <Icon name={LAB_ICON[id] ?? 'flask'} />
                </span>
                <h2 class="h4">
                  <a href={`#/lab/${id}`}>{LAB_TITLES[id]}</a>
                </h2>
                <p class="small muted" style={{ margin: 0 }}>
                  {LAB_DESC[id]}
                </p>
                <p class="xsmall muted" style={{ margin: 'auto 0 0' }}>
                  {mine.length ? `${mine.length} intento${mine.length === 1 ? '' : 's'} · promedio ${pct(avg)}` : 'Sin intentos'}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p class="muted small section">Los laboratorios son simulaciones pedagógicas con esquemas propios: no reemplazan la observación de material real.</p>
    </Page>
  );
}
