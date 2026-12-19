import { app, reg, useApp } from '../state';
import { Page, Meter, pct, Notice } from '../components/common';
import { Icon } from '../components/Icon';
import { Illustration, UNIT_ART } from '../components/Illustration';
import { Refs } from '../components/Prov';
import { Md } from '../components/Md';
import { LEVEL_LABEL, unitProgress } from '../../engine/mastery';
import { studyUnits } from '../../study/registry';

const IMP_LABEL: Record<string, string> = { fundamental: 'Fundamental', secundario: 'Secundario', complementario: 'Complementario' };

export default function Library({ unit }: { unit?: string }) {
  useApp();
  const m = app.mastery();
  const up = unit ? reg.unitPackById.get(unit) : undefined;

  if (!up) {
    return (
      <Page title="Unidades" art="jar" lead={<>Síntesis de cada concepto en tres niveles, para repasar lo estudiado. Para aprender un tema desde el principio, usá el <a href="#/estudio">Material de estudio</a>.</>}>
        {unit && <Notice kind="warn">No existe la unidad «{unit}».</Notice>}
        <ul class="rows unit-rows">
          {reg.units.map((u) => {
            const p = unitProgress(reg, u.id, m);
            const ch = studyUnits.find((x) => x.unit === u.id)?.chapters.length ?? 0;
            return (
              <li key={u.id}>
                <a href={`#/unidad/${u.id}`} class="row-link">
                  <span class={`unit-row-badge tone-${u.id}`} aria-hidden="true">
                    <Illustration name={UNIT_ART[u.id] ?? 'sprig'} />
                    <span class="unit-row-code">{u.code}</span>
                  </span>
                  <span class="row-main">
                    <span class="row-title">
                      <span class="sr-only">Unidad {u.code}: </span>
                      {u.title}
                    </span>
                    <span class="row-desc">{u.summary.replace(/\*\*?/g, '')}</span>
                    <span class="unit-row-facts">
                      <span>{p.total} conceptos</span>
                      {ch > 0 && <span>{ch} capítulo{ch === 1 ? '' : 's'} de estudio</span>}
                      {u.gaps?.length ? <span title="Temas del programa que el material no cubre del todo">{u.gaps.length} vacío{u.gaps.length === 1 ? '' : 's'} documental{u.gaps.length === 1 ? '' : 'es'}</span> : null}
                    </span>
                  </span>
                  <span class="row-meta">
                    {p.practiced > 0 ? (
                      <span class="unit-row-score">
                        <Meter value={p.score} label={`Dominio de ${u.title}`} size="sm" /> <span class="row-num">{pct(p.score)}</span>
                      </span>
                    ) : (
                      <span class="unit-row-none">Sin práctica</span>
                    )}
                    <Icon name="chevronRight" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </Page>
    );
  }

  const u = up.unit;
  const concepts = reg.topoOrder(up.concepts.map((c) => c.id));
  const firstPending = concepts.find((c) => !m.get(c.id)?.practiced);
  const studyFirst = studyUnits.find((x) => x.unit === u.id)?.chapters[0]?.id;
  return (
    <Page
      title={u.title}
      crumbs={[{ href: '#/biblioteca', label: 'Unidades' }]}
      lead={
        <span class="unit-head-meta">
          <span>Unidad {u.code}</span>
          <span>{up.concepts.length} conceptos</span>
          <span>{up.questions.length} preguntas</span>
          <span>{up.flashcards.length} tarjetas</span>
          <span>{up.glossary.length} términos</span>
        </span>
      }
      actions={
        <>
          {studyFirst ? (
            <a class="btn btn-primary" href={`#/estudio/${u.id}/${studyFirst}`}>
              Estudiar la unidad
            </a>
          ) : firstPending ? (
            <a class="btn btn-primary" href={`#/concepto/${firstPending.id}`}>
              Estudiar
            </a>
          ) : null}
          <a class={firstPending || studyFirst ? 'btn' : 'btn btn-primary'} href={`#/practica?unidad=${u.id}`}>
            Practicar la unidad
          </a>
          <a class="btn btn-ghost" href={`#/repaso?unidad=${u.id}`}>
            Repaso rápido
          </a>
        </>
      }
    >
      <div class="md" style={{ marginBottom: 'var(--sp-6)' }}>
        <Md text={u.summary} />
      </div>

      <section aria-labelledby="h-concepts">
        <h2 id="h-concepts">Conceptos</h2>
        <p class="section-sub">En orden de prerrequisitos.</p>
        <div class="table-wrap">
          <table class="table table-plain">
            <caption class="sr-only">Conceptos de la unidad con importancia, dificultad y estado</caption>
            <thead>
              <tr>
                <th scope="col">Concepto</th>
                <th scope="col">Importancia</th>
                <th scope="col">Dificultad</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {concepts.map((c) => (
                <tr key={c.id}>
                  <th scope="row">
                    <a href={`#/concepto/${c.id}`}>{c.title}</a>
                  </th>
                  <td class="muted">{IMP_LABEL[c.importance] ?? c.importance}</td>
                  <td>
                    <span class="diff" aria-hidden="true">
                      {'●'.repeat(c.difficulty)}
                      <span class="dim">{'○'.repeat(3 - c.difficulty)}</span>
                    </span>
                    <span class="sr-only">{c.difficulty} de 3</span>
                  </td>
                  <td>
                    <span class={`lv-badge lv-${m.get(c.id)!.level}`}>{LEVEL_LABEL[m.get(c.id)!.level]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section class="section" aria-label="Información complementaria de la unidad">
        <details class="disclosure">
          <summary>
            Contenidos del programa <span class="count">({u.programItems.length})</span>
          </summary>
          <ul class="program">
            {u.programItems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p class="small muted">
            Texto del programa: <Refs refs={[{ doc: 'programa', page: 1 }, { doc: 'programa', page: 2 }]} />
          </p>
        </details>
        {u.gaps && u.gaps.length > 0 && (
          <details class="disclosure">
            <summary>
              Vacíos documentales <span class="count">({u.gaps.length})</span>
            </summary>
            <p class="small muted">Temas del programa que el material provisto no cubre, o cubre en parte. Lo que se ofrece sobre ellos está marcado como complementario o a verificar.</p>
            <ul class="gaps">
              {u.gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </details>
        )}
        {(up.contradictions ?? []).length > 0 && (
          <details class="disclosure">
            <summary>
              Discrepancias entre fuentes <span class="count">({(up.contradictions ?? []).length})</span>
            </summary>
            {(up.contradictions ?? []).map((c) => (
              <details key={c.id} class="contra">
                <summary>{c.topic}</summary>
                <Md text={c.detail} glossary={false} />
                <p class="small">
                  <strong>Cómo manejarlo:</strong> {c.resolution}
                </p>
                <p class="small">
                  <Refs refs={c.refs} />
                </p>
              </details>
            ))}
          </details>
        )}
      </section>
    </Page>
  );
}
