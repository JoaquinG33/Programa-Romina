import { app, reg, useApp } from '../state';
import { Page, Meter, pct, UnitTag } from '../components/common';
import { Icon } from '../components/Icon';
import { Illustration, UNIT_ART } from '../components/Illustration';
import { recommend, type Recommendation } from '../../engine/recommend';
import { unitProgress } from '../../engine/mastery';
import { DAY } from '../../core/text';

/** Ícono según el destino de la recomendación (decorativo). */
function recIcon(r: Recommendation): string {
  if (r.href.startsWith('#/examen')) return 'checkSquare';
  if (r.href.startsWith('#/tarjetas')) return 'cards';
  if (r.href.startsWith('#/practica')) return 'target';
  return 'book';
}
/** Verbo de la acción principal según el destino. */
function recVerb(r: Recommendation): string {
  if (r.id === 'diagnostico') return 'Comenzar';
  if (r.href.startsWith('#/tarjetas')) return 'Repasar';
  if (r.href.startsWith('#/practica')) return 'Practicar';
  if (r.href.startsWith('#/examen')) return 'Comenzar';
  return 'Estudiar';
}

/** Título sin el verbo imperativo (el verbo ya está en el botón): «Estudiá «X»» → «X». */
function recSubject(r: Recommendation): string {
  if (r.id === 'diagnostico') return 'Diagnóstico inicial';
  const m = r.title.match(/«(.+)»/);
  return m ? m[1] : r.title;
}

const paths = [
  { title: 'Estudiar', icon: 'bookOpen', art: 'book', tone: 'peach', links: [
    ['Material de estudio', 'estudio'], ['Animaciones', 'animaciones'], ['Audio', 'audio'], ['Tarjetas', 'tarjetas'],
  ] },
  { title: 'Consultar', icon: 'search', art: 'magnifier', tone: 'yellow', links: [
    ['Explicaciones por unidad', 'biblioteca'], ['Glosario', 'glosario'], ['Mapa de conocimiento', 'mapa'], ['Biblioteca visual', 'visuales'],
  ] },
  { title: 'Practicar', icon: 'sprout', art: 'pots', tone: 'lavender', links: [
    ['Cuestionarios', 'practica'], ['Laboratorios', 'laboratorios'], ['Simulador de examen', 'examen'], ['Método Feynman', 'feynman'],
  ] },
];

export default function Dashboard() {
  const data = useApp();
  const m = app.mastery();
  const recs = recommend(reg, m, data.events, data.cards, data.plan);
  const [main, ...alts] = recs;
  const answers = app.answers();
  const started = answers.length > 0;
  const now = Date.now();
  const daysToExam = data.plan.examDate ? Math.ceil((new Date(data.plan.examDate + 'T00:00:00').getTime() - now) / DAY) : null;
  const practicedTotal = reg.concepts.filter((c) => m.get(c.id)?.practiced).length;

  const lead =
    daysToExam !== null && daysToExam >= 0
      ? `Examen en ${daysToExam} día${daysToExam === 1 ? '' : 's'}.`
      : undefined;

  return (
    <Page title="Inicio" heading={<>Biblioteca de Romi<Illustration name="twig" class="h1-twig" /></>} lead={lead}>
      {/* 1. Sugerencia para hoy — una sola recomendación destacada, del sistema adaptativo */}
      <section aria-labelledby="h-next">
        {main ? (
          <div class="hero">
            <Illustration name="hero" class="hero-art" />
            <div>
              <h2 id="h-next" class="hero-kicker">
                Sugerencia para hoy
              </h2>
              <p class="hero-title">{recSubject(main)}</p>
              <p class="hero-reason">{main.reason}</p>
            </div>
            <div class="hero-cta">
              <span class="hero-min">
                <span class="sr-only">Duración estimada: </span>≈ {main.minutes} min
              </span>
              <a class="btn btn-primary btn-lg" href={main.href}>
                {recVerb(main)}
                <Icon name="arrowRight" size={18} />
              </a>
            </div>
          </div>
        ) : (
          <div class="hero">
            <Illustration name="hero" class="hero-art" />
            <div>
              <h2 id="h-next" class="hero-kicker">
                Sugerencia para hoy
              </h2>
              <p class="hero-title">Estás al día</p>
              <p class="hero-reason">No hay tareas pendientes según tu progreso. Un simulacro confirmaría lo consolidado.</p>
            </div>
            <div class="hero-cta">
              <a class="btn btn-primary btn-lg" href="#/examen">
                Hacer un simulacro
              </a>
            </div>
          </div>
        )}
        {alts.length > 0 && (
          <details class="more alt-recs focus-hide">
            <summary>
              Otras sugerencias <span class="count">({Math.min(alts.length, 5)})</span>
            </summary>
            <ul class="rows">
              {alts.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <a href={r.href} class="row-link">
                    <span class="row-icon" aria-hidden="true">
                      <Icon name={recIcon(r)} />
                    </span>
                    <span class="row-main">
                      <span class="row-title">{r.title}</span>
                      <span class="row-desc">{r.reason}</span>
                    </span>
                    <span class="row-meta">≈ {r.minutes} min</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <nav aria-label="Accesos rápidos" class="paths focus-hide">
        {paths.map(({ title, icon, art, tone, links }) => (
          <section key={title} class={`path-card tone-${tone}`}>
            <div class="path-head">
              <h2><Icon name={icon} size={22} />{title}</h2>
              <Illustration name={art} class="path-art" />
            </div>
            <ul>
              {links.map(([label, route]) => (
                <li key={route}><a href={`#/${route}`}>{label}<Icon name="chevronRight" size={16} /></a></li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      {/* 2. ¿Cómo estoy progresando? */}
      <section class="home-progress focus-hide" aria-labelledby="h-units">
        <div class="section-head">
          <h2 id="h-units"><Icon name="layers" size={24} />{started ? 'Progreso por unidad' : 'Unidades'}</h2>
          <a class="link-arrow" href={started ? "#/progreso" : "#/biblioteca"}>
            {started ? 'Ver progreso detallado' : 'Ver temario completo'} <Icon name="arrowRight" size={16} />
          </a>
        </div>
        {!started && (
          <p class="section-sub">
            Cuando respondas preguntas, acá vas a ver tu progreso por unidad. El dominio se estima solo con la práctica.
          </p>
        )}
        {!started && (
          <ul class="unit-index">
            {reg.units.map((u) => (
              <li key={u.id} class={`tone-${u.id}`}>
                <a href={`#/unidad/${u.id}`}>
                  <Illustration name={UNIT_ART[u.id] ?? 'sprig'} class="unit-tile-art" />
                  <span class="unit-tile-name">{u.short}</span>
                  <span class="unit-tile-meta"><span class="unit-code">{u.code}</span> {unitProgress(reg, u.id, m).total} conceptos</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {started && (
          <div class="table-wrap">
            <table class="table unit-table">
              <caption class="sr-only">Dominio estimado y conceptos practicados y dominados por unidad</caption>
              <colgroup>
                <col class="col-unit" />
                <col class="col-meter" />
                <col />
                <col class="hide-sm" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Unidad</th>
                  <th scope="col">Dominio</th>
                  <th scope="col" class="ctr">
                    Practicados
                  </th>
                  <th scope="col" class="ctr hide-sm">
                    Dominados
                  </th>
                </tr>
              </thead>
              <tbody>
                {reg.units.map((u) => {
                  const p = unitProgress(reg, u.id, m);
                  return (
                    <tr key={u.id}>
                      <th scope="row">
                        <a href={`#/unidad/${u.id}`}>
                          <UnitTag unit={u.id} />
                        </a>
                      </th>
                      <td>
                        {p.practiced > 0 ? (
                          <span class="meter-row">
                            <Meter value={p.score} label={`Dominio estimado de ${u.title}`} /> <span class="num">{pct(p.score)}</span>
                          </span>
                        ) : (
                          <span class="no-evidence">Sin evidencia aún</span>
                        )}
                      </td>
                      <td class="ctr num-c">
                        {p.practiced}/{p.total}
                      </td>
                      <td class="ctr hide-sm">{p.counts.dominado}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {started && (
          <p class="muted small">
            {practicedTotal} de {reg.concepts.length} conceptos con práctica · {answers.length} {answers.length === 1 ? 'respuesta registrada' : 'respuestas registradas'}.
          </p>
        )}
      </section>
    </Page>
  );
}
