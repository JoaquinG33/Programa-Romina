import { useMemo, useState } from 'preact/hooks';
import { app, reg } from '../state';
import { Notice } from '../components/common';
import { Refs } from '../components/Prov';
import { VisualFigure } from '../visuals/registry';
import { shuffle } from '../../core/text';

// Clasificar grupos como homospóricos o heterospóricos y predecir las consecuencias para el gametofito.
// Datos tomados de los conceptos pte-homo-heterosporia, pte-licofitos, pte-equisetos, pte-psilotum y gim-semilla.

type Kind = 'homo' | 'hetero';
const PLANTS: { name: string; kind: Kind; concept: string; note: string }[] = [
  { name: 'Lycopodium (Lycopodiales)', kind: 'homo', concept: 'pte-licofitos', note: 'Homospórico, sin lígula; gametofito exospórico, a menudo subterráneo y asociado a hongos.' },
  { name: 'Selaginella', kind: 'hetero', concept: 'pte-licofitos', note: 'Microsporangios y megasporangios en estróbilos; gametofitos endospóricos; hojas con lígula.' },
  { name: 'Isoetes', kind: 'hetero', concept: 'pte-licofitos', note: 'Licófito acuático heterospórico, con lígula y cormo.' },
  { name: 'Equisetum', kind: 'homo', concept: 'pte-equisetos', note: 'Homospórico: esporas con eláteres que germinan en protalos generalmente bisexuales.' },
  { name: 'Psilotum', kind: 'homo', concept: 'pte-psilotum', note: 'Homospórico: esporangios fusionados en sinangios trilobulados.' },
  { name: 'Helecho común (leptosporangiado terrestre)', kind: 'homo', concept: 'pte-ciclo-helecho', note: 'Homospórico: el protalo cordiforme lleva anteridios y arquegonios.' },
  { name: 'Helechos acuáticos (Marsilea, Salvinia, Azolla)', kind: 'hetero', concept: 'pte-homo-heterosporia', note: 'Heterospóricos; forman esporocarpos.' },
  { name: 'Pino', kind: 'hetero', concept: 'gim-semilla', note: 'Todas las plantas con semilla son heterospóricas: la megáspora queda retenida en el óvulo.' },
];
const TRAITS: { q: string; homo: string; hetero: string }[] = [
  { q: 'Tipos de espora', homo: 'Uno solo', hetero: 'Micrósporas y megásporas' },
  { q: 'Sexo del gametofito', homo: 'Generalmente bisexual', hetero: 'Unisexual' },
  { q: 'Desarrollo del gametofito', homo: 'Exospórico (fuera de la pared de la espora)', hetero: 'Endospórico (dentro de la pared de la espora)' },
  { q: 'Frecuencia en pteridofitas', homo: 'La mayoría', hetero: 'Rara' },
];

export default function LabEsporas() {
  const order = useMemo(() => shuffle(PLANTS.map((_, i) => i)), []);
  const [ans, setAns] = useState<Record<number, Kind>>({});
  const [traits, setTraits] = useState<Record<number, Kind>>({});
  const [checked, setChecked] = useState(false);
  // Solo el primer intento cuenta como evidencia: al reintentar ya se vieron las respuestas.
  const [recorded, setRecorded] = useState(false);
  const traitOrder = useMemo(() => TRAITS.map((t, i) => ({ i, flip: Math.random() < 0.5, ...t })), []);
  const main = reg.conceptById.get('pte-homo-heterosporia');
  const complete = Object.keys(ans).length === PLANTS.length && Object.keys(traits).length === TRAITS.length * 2;

  const check = () => {
    setChecked(true);
    const a = PLANTS.filter((p, i) => ans[i] === p.kind).length;
    const t = TRAITS.flatMap((_, i) => [traits[i * 2] === 'homo', traits[i * 2 + 1] === 'hetero']).filter(Boolean).length;
    if (recorded) return;
    setRecorded(true);
    app.recordLab('lab-esporas', ['pte-homo-heterosporia', 'pte-licofitos'], (a + t) / (PLANTS.length + TRAITS.length * 2));
  };

  return (
    <div class="lab">
      <section>
        <h2 class="h4">1. ¿Homospórico o heterospórico?</h2>
        <table class="table">
          <tbody>
            {order.map((i) => {
              const p = PLANTS[i];
              const ok = checked ? ans[i] === p.kind : null;
              return (
                <tr key={p.name} class={ok === null ? '' : ok ? 'is-ok' : 'is-bad'}>
                  <th scope="row">{p.name}</th>
                  <td>
                    <div class="seg" role="radiogroup" aria-label={`Tipo de esporas de ${p.name}`}>
                      {(['homo', 'hetero'] as Kind[]).map((k) => (
                        <label key={k} class="seg-opt">
                          <input type="radio" name={`p${i}`} checked={ans[i] === k} disabled={checked} onChange={() => setAns({ ...ans, [i]: k })} />
                          {k === 'homo' ? 'Homospórico' : 'Heterospórico'}
                        </label>
                      ))}
                    </div>
                  </td>
                  {checked && <td class="small">{p.note}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <section>
        <h2 class="h4">2. ¿Qué rasgo corresponde a cada condición?</h2>
        <p class="small muted">Para cada característica, asigná cada descripción a la condición correcta.</p>
        <table class="table">
          <tbody>
            {traitOrder.map((t) => {
              const opts = t.flip ? [[t.hetero, 1], [t.homo, 0]] : [[t.homo, 0], [t.hetero, 1]];
              return (
                <tr key={t.q}>
                  <th scope="row">{t.q}</th>
                  {opts.map(([text, off]) => {
                    const idx = t.i * 2 + (off as number);
                    const right: Kind = off ? 'hetero' : 'homo';
                    const ok = checked ? traits[idx] === right : null;
                    return (
                      <td key={idx} class={ok === null ? '' : ok ? 'is-ok' : 'is-bad'}>
                        <span class="small">{text}</span>
                        <select aria-label={`${t.q}: ${text}`} value={traits[idx] ?? ''} disabled={checked} onChange={(e) => setTraits({ ...traits, [idx]: (e.target as HTMLSelectElement).value as Kind })}>
                          <option value="">—</option>
                          <option value="homo">Homosporia</option>
                          <option value="hetero">Heterosporia</option>
                        </select>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {!checked ? (
        <button type="button" class="btn btn-primary" disabled={!complete} onClick={check}>
          Comprobar
        </button>
      ) : (
        <>
          <Notice kind="info">
            Idea central: la heterosporia separa los sexos ya en la espora y permite retener la megáspora en el esporofito, el paso previo al óvulo y la semilla.
          </Notice>
          <VisualFigure id="v-homo-heterosporia" />
          {main && (
            <p class="small">
              <a href={`#/concepto/${main.id}`}>{main.title}</a> · <Refs refs={main.quick.refs} compact />
            </p>
          )}
          <button type="button" class="btn" onClick={() => { setAns({}); setTraits({}); setChecked(false); }}>
            Reintentar
          </button>
          <p class="small muted">El reintento es para repasar: el progreso registra solo el primer intento.</p>
        </>
      )}
    </div>
  );
}
