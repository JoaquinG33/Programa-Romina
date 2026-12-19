import { lazy, Suspense } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, app } from './state';
import { useRoute, go } from './router';
import { Notice } from './components/common';
import { Icon } from './components/Icon';
import { Illustration } from './components/Illustration';
import { NAV, activeLeaf } from './nav';

const Dashboard = lazy(() => import('./views/Dashboard'));
const MapView = lazy(() => import('./views/MapView'));
const Library = lazy(() => import('./views/Library'));
const Study = lazy(() => import('./views/Study'));
const ConceptView = lazy(() => import('./views/ConceptView'));
const Glossary = lazy(() => import('./views/Glossary'));
const Visuals = lazy(() => import('./views/Visuals'));
const Animations = lazy(() => import('./views/Animations'));
const AudioView = lazy(() => import('./views/AudioView'));
const Labs = lazy(() => import('./views/Labs'));
const Practice = lazy(() => import('./views/Practice'));
const Flashcards = lazy(() => import('./views/Flashcards'));
const Exam = lazy(() => import('./views/Exam'));
const QuickReview = lazy(() => import('./views/QuickReview'));
const Errors = lazy(() => import('./views/Errors'));
const Feynman = lazy(() => import('./views/Feynman'));
const Tutor = lazy(() => import('./views/Tutor'));
const Planner = lazy(() => import('./views/Planner'));
const Progress = lazy(() => import('./views/Progress'));
const Search = lazy(() => import('./views/Search'));
const Sources = lazy(() => import('./views/Sources'));
const Settings = lazy(() => import('./views/Settings'));

function View() {
  const r = useRoute();
  const [a, b] = r.parts;
  switch (a ?? '') {
    case '':
      return <Dashboard />;
    case 'estudio':
      return <Study unit={b ?? r.query.get('u') ?? undefined} chapter={r.parts[2]} />;
    case 'mapa':
      return <MapView />;
    case 'biblioteca':
    case 'unidad':
      return <Library unit={a === 'unidad' ? b : r.query.get('u') ?? undefined} />;
    case 'concepto':
      return <ConceptView id={b} />;
    case 'glosario':
      return <Glossary />;
    case 'visuales':
    case 'visual':
      return <Visuals id={a === 'visual' ? b : undefined} />;
    case 'animaciones':
    case 'animacion':
      return <Animations id={a === 'animacion' ? b : undefined} />;
    case 'audio':
      return <AudioView />;
    case 'laboratorios':
    case 'lab':
      return <Labs id={a === 'lab' ? b : undefined} />;
    case 'practica':
      return <Practice />;
    case 'tarjetas':
      return <Flashcards />;
    case 'examen':
      return <Exam />;
    case 'repaso':
      return <QuickReview />;
    case 'errores':
      return <Errors />;
    case 'feynman':
      return <Feynman />;
    case 'tutor':
      return <Tutor />;
    case 'plan':
      return <Planner />;
    case 'progreso':
      return <Progress />;
    case 'buscar':
      return <Search />;
    case 'fuentes':
      return <Sources />;
    case 'ajustes':
      return <Settings tab={b === 'datos' || b === 'ia' ? b : 'preferencias'} />;
    default:
      return (
        <div class="page">
          <header class="page-head">
            <h1>Página no encontrada</h1>
          </header>
          <p>
            La dirección <code>{r.path}</code> no existe. <a href="#/">Volver al inicio</a>.
          </p>
        </div>
      );
  }
}

const RAIL_KEY = 'suite:nav-rail';
const readRail = () => {
  try {
    return localStorage.getItem(RAIL_KEY) === '1';
  } catch {
    return false;
  }
};

function Brand({ compact }: { compact?: boolean }) {
  return (
    <a class="brand" href="#/" aria-label="Botánica: ir al inicio">
      <Icon name="sprout" size={26} class="brand-mark" />
      {!compact && <span class="brand-name">Botánica</span>}
    </a>
  );
}

export function App() {
  const data = useApp();
  const r = useRoute();
  const [navOpen, setNavOpen] = useState(false);
  const [rail, setRail] = useState(readRail);
  const [focus, setFocus] = useState(false);
  const [q, setQ] = useState('');
  const navRef = useRef<HTMLElement>(null);
  const { section, leaf } = activeLeaf(r.parts);

  useEffect(() => setNavOpen(false), [r.path]);
  // En la franja de subsecciones (pantallas angostas), mantener visible la pestaña actual.
  const subRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const cur = subRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const bar = subRef.current;
    if (cur && bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = cur.offsetLeft - bar.clientWidth / 2 + cur.offsetWidth / 2;
  }, [r.path]);
  useEffect(() => {
    try {
      localStorage.setItem(RAIL_KEY, rail ? '1' : '0');
    } catch {
      /* sin almacenamiento: la preferencia dura la sesión */
    }
  }, [rail]);
  useEffect(() => {
    if (navOpen) (navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]') ?? navRef.current?.querySelector<HTMLElement>('a[aria-current]') ?? navRef.current?.querySelector<HTMLElement>('a'))?.focus();
    // Al cerrar el cajón, el foco no debe quedar dentro de un panel oculto: vuelve al botón de menú.
    else if (navRef.current?.contains(document.activeElement) && matchMedia('(max-width: 860px)').matches)
      (document.querySelector('.nav-toggle') as HTMLElement | null)?.focus();
  }, [navOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.key === '/' && !typing && !navOpen) {
        e.preventDefault();
        document.getElementById('global-search')?.focus();
      }
      if (e.key === 'f' && e.altKey && !navOpen) {
        e.preventDefault();
        setFocus((f) => !f);
      }
      if (e.key === 'Escape') setNavOpen(false);
    };
    addEventListener('keydown', onKey);
    const screen = matchMedia('(max-width: 860px)');
    const close = () => setNavOpen(false);
    screen.addEventListener?.('change', close);
    return () => {
      removeEventListener('keydown', onKey);
      screen.removeEventListener?.('change', close);
    };
  }, [navOpen]);

  const showSub = section && section.children.length > 1;

  return (
    <div class={`shell${focus ? ' is-focus' : ''}${navOpen ? ' nav-open' : ''}${rail ? ' is-rail' : ''}`}>
      {!navOpen && (
        <a class="skip-link" href="#main" onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus({ preventScroll: true });
          window.scrollTo(0, 0);
        }}>
          Saltar al contenido
        </a>
      )}
      <aside id="nav" class="sidebar" ref={navRef} aria-label="Navegación principal">
        <div class="sidebar-head">
          <Brand />
          <button type="button" class="icon-btn nav-close" aria-label="Cerrar el menú" onClick={() => setNavOpen(false)}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Secciones" onClick={(e) => { if ((e.target as Element).closest('a')) setNavOpen(false); }}>
          <ul class="nav-list">
            {NAV.map((s) => {
              const cur = section?.id === s.id;
              return (
                <li key={s.id} class={`nav-item${s.footer ? ' is-footer' : ''}${cur ? ' is-current' : ''}`}>
                  <a href={s.href} class="nav-link" aria-current={cur ? (s.children.length <= 1 ? 'page' : 'true') : undefined} title={s.label}>
                    <Icon name={s.icon} />
                    <span class="nav-label">{s.label}</span>
                  </a>
                  {cur && s.children.length > 1 && (
                    <ul class="nav-sub" aria-label={`Secciones de ${s.label}`}>
                      {s.children.map((c) => (
                        <li key={c.href}>
                          <a href={c.href} aria-current={leaf?.href === c.href ? 'page' : undefined}>
                            {c.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <Illustration name="sprig" class="sidebar-art" />
        <div class="sidebar-foot">
          <p class="nav-status" title={data.persistent ? 'El progreso se guarda en este navegador' : undefined}>
            <span class={`dot${data.persistent ? ' is-ok' : ''}`} aria-hidden="true" />
            <span class="nav-label">{data.persistent ? 'Progreso guardado' : data.ready ? 'Progreso sin guardar' : 'Cargando…'}</span>
          </p>
          <button type="button" class="icon-btn rail-toggle" aria-pressed={rail} aria-label={rail ? 'Expandir la barra lateral' : 'Contraer la barra lateral'} title={rail ? 'Expandir la barra lateral' : 'Contraer la barra lateral'} onClick={() => setRail(!rail)}>
            <Icon name="sidebar" />
          </button>
        </div>
      </aside>
      <div class="backdrop" onClick={() => setNavOpen(false)} aria-hidden="true" />

      <div class="workspace" inert={navOpen}>
        <header class="topbar">
          <button type="button" class="icon-btn nav-toggle" aria-expanded={navOpen} aria-controls="nav" aria-label="Abrir el menú" onClick={() => setNavOpen(!navOpen)}>
            <Icon name="menu" />
          </button>
          <span class="topbar-brand">
            <Brand />
          </span>
          <form
            class="search-form"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              go(`#/buscar?q=${encodeURIComponent(q)}`);
            }}
          >
            <label class="sr-only" for="global-search">
              Buscar en todo el contenido
            </label>
            <Icon name="search" class="search-icon" />
            <input id="global-search" type="search" placeholder="Buscar en Botánica…" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
            <kbd class="search-kbd" aria-hidden="true">
              /
            </kbd>
          </form>
          <button type="button" class="focus-switch" aria-label="Modo foco" role="switch" aria-checked={focus} onClick={() => setFocus(!focus)} title="Modo foco (Alt+F): oculta la navegación y lo secundario">
            <Icon name="focus" />
            <span class="focus-label">Modo foco</span>
            <span class="switch" aria-hidden="true">
              <span class="switch-thumb" />
            </span>
          </button>
        </header>

        {showSub && (
          <nav class="subnav" ref={subRef} aria-label={`Secciones de ${section!.label}`}>
            <span class="subnav-title">
              <Icon name={section!.icon} size={18} />
              {section!.label}
            </span>
            <ul>
              {section!.children.map((c) => (
                <li key={c.href}>
                  <a href={c.href} aria-current={leaf?.href === c.href ? 'page' : undefined}>
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <main id="main" class="main" tabIndex={-1}>
          {data.storageError && (
            <Notice kind="warn">
              {data.storageError} <a href="#/ajustes/datos">Ir a Datos y respaldo</a>
            </Notice>
          )}
          {!data.ready ? (
            <p class="loading" role="status">
              Cargando tu progreso…
            </p>
          ) : (
            <Suspense fallback={<p class="loading" role="status">Cargando…</p>}>
              <View />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}

export async function boot() {
  await app.init();
}
