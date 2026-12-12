import { useMemo, useState } from 'preact/hooks';
import { app, reg } from '../state';
import { Notice } from '../components/common';
import { ProvBadge, Refs } from '../components/Prov';
import { shuffle } from '../../core/text';
import { KEY, GROUPS, SPECIMENS, pathTo } from './clave-data';

// Clave dicotómica de los grandes grupos del curso (datos en clave-data.ts).

const it = (s: string) => s.split(/\*([^*]+)\*/g).map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p));

export default function LabClave() {
  const order = useMemo(() => shuffle(SPECIMENS.map((_, i) => i)), []);
  const [k, setK] = useState(0);
  const [path, setPath] = useState<{ couplet: string; choice: 'a' | 'b' }[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  // Solo el primer recorrido de cada ejemplar cuenta como evidencia (volver a recorrerlo es para repasar).
  const [scored, setScored] = useState<Set<number>>(new Set());
  const sp = SPECIMENS[order[k % order.length]];
  const last = path[path.length - 1];
  const current = last ? KEY.find((c) => c.id === last.couplet)![last.choice].to : '1';
  const done = current.startsWith('=');
  const result = done ? current.slice(1) : null;
  const ok = result === sp.group;
  const concept = reg.conceptById.get(sp.concept);
  const couplet = KEY.find((c) => c.id === current);
  const right = pathTo(sp.group) ?? [];
  const firstWrong = path.findIndex((p, i) => right[i]?.couplet !== p.couplet || right[i]?.choice !== p.choice);
  const deviation = firstWrong >= 0 ? right[firstWrong] : undefined;

  const choose = (choice: 'a' | 'b') => {
    const next = [...path, { couplet: current, choice }];
    setPath(next);
    const to = couplet![choice].to;
    if (to.startsWith('=') && !scored.has(k)) {
      setScored(new Set(scored).add(k));
      setResults([...results, to.slice(1) === sp.group]);
      app.recordLab('lab-clave', ['sis-claves', sp.concept], to.slice(1) === sp.group ? 1 : 0);
    }
  };

  return (
    <div class="lab">
      <p class="muted small">
        Clave elaborada a partir de los caracteres que las fuentes dan para cada grupo <ProvBadge prov="elaboracion" />. Ejemplar {k + 1} · aciertos {results.filter(Boolean).length}/{results.length}
      </p>
      <div class="panel">
        <h2 class="h4">{it(sp.name)}</h2>
        <p>{sp.desc}</p>
      </div>
      {path.length > 0 && (
        <ol class="key-path small" aria-label="Camino recorrido">
          {path.map((p) => (
            <li key={p.couplet}>
              {p.couplet}
              {p.choice}. {KEY.find((c) => c.id === p.couplet)![p.choice].text}
            </li>
          ))}
        </ol>
      )}
      {couplet && (
        <fieldset class="key-couplet">
          <legend>Dilema {couplet.id}</legend>
          {(['a', 'b'] as const).map((c) => (
            <button key={c} type="button" class="btn choice key-lead" onClick={() => choose(c)}>
              <strong>
                {couplet.id}
                {c}.
              </strong>{' '}
              {couplet[c].text}
            </button>
          ))}
          {path.length > 0 && (
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => setPath(path.slice(0, -1))}>
              Volver un paso
            </button>
          )}
        </fieldset>
      )}
      {done && result && (
        <>
          <Notice kind={ok ? 'ok' : 'bad'}>
            Llegaste a <strong>{GROUPS[result].label}</strong>. {ok ? 'Correcto.' : <>El ejemplar pertenece a <strong>{GROUPS[sp.group].label}</strong>.{deviation && <> Te desviaste en el dilema {deviation.couplet}: correspondía «{deviation.couplet}{deviation.choice}. {KEY.find((c) => c.id === deviation.couplet)![deviation.choice].text}»</>}</>}
          </Notice>
          {concept && (
            <p class="small">
              Caracteres según el material: <a href={`#/concepto/${concept.id}`}>{concept.title}</a> · <Refs refs={concept.quick.refs} compact />
            </p>
          )}
          <p class="btn-row">
            <button type="button" class="btn btn-primary" onClick={() => { setK(k + 1); setPath([]); }}>
              Siguiente ejemplar
            </button>
            <button type="button" class="btn btn-ghost" onClick={() => setPath([])}>
              Recorrer de nuevo
            </button>
          </p>
        </>
      )}
      <details class="section">
        <summary>Ver la clave completa</summary>
        <dl class="key-full">
          {KEY.map((c) => (
            <div key={c.id}>
              {(['a', 'b'] as const).map((s) => (
                <p key={s}>
                  <strong>
                    {c.id}
                    {s}.
                  </strong>{' '}
                  {c[s].text} → {c[s].to.startsWith('=') ? <em>{GROUPS[c[s].to.slice(1)].label}</em> : c[s].to}
                </p>
              ))}
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
