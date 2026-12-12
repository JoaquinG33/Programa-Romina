import { useState } from 'preact/hooks';
import { app, reg } from '../state';
import { Notice } from '../components/common';
import { ProvBadge, Refs } from '../components/Prov';

// Constructor de fórmula floral. La notación (⊕, ↑, K, C, A, G, paréntesis, línea bajo/sobre G) se resume en el
// concepto «Morfología floral» como elaboración a partir de Raven (OCR): se marca como elaboración.
// Los retos por familia solo comprueban los caracteres que las fuentes sí dan (ver refs de cada concepto).

type Sym = 'actino' | 'zigo';
type Pos = 'supero' | 'infero';
type AFusion = 'libres' | 'soldados' | 'diadelfos';
interface Flower {
  sym: Sym;
  K: number;
  Kf: boolean;
  C: number;
  Cf: boolean;
  A: number;
  Af: AFusion;
  G: number;
  Gf: boolean;
  pos: Pos;
}
const DEFAULT: Flower = { sym: 'actino', K: 5, Kf: false, C: 5, Cf: false, A: 5, Af: 'libres', G: 1, Gf: false, pos: 'supero' };
const NUMS = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 99];
const numTxt = (n: number) => (n === 99 ? '∞' : String(n));

interface Challenge {
  id: string;
  title: string;
  concept: string;
  hint: string;
  check: Partial<Flower>;
}
const CHALLENGES: Challenge[] = [
  { id: 'fab', title: 'Flor papilionácea (Fabaceae, Faboideae)', concept: 'ang-fabaceae', hint: 'Pentámera, zigomorfa, 10 estambres a menudo diadelfos (9 soldados + 1 libre), gineceo súpero monocarpelar.', check: { sym: 'zigo', K: 5, C: 5, A: 10, Af: 'diadelfos', G: 1, pos: 'supero' } },
  { id: 'lam', title: 'Flor de labiada (Lamiaceae)', concept: 'ang-lamiaceae', hint: 'Zigomorfa con corola bilabiada (pétalos soldados), 4 estambres didínamos, ovario súpero de 2 carpelos soldados.', check: { sym: 'zigo', Cf: true, A: 4, G: 2, Gf: true, pos: 'supero' } },
  { id: 'ast', title: 'Flósculo de compuesta (Asteraceae)', concept: 'ang-asteraceae', hint: 'Flor tubulosa actinomorfa, corola soldada, anteras soldadas en tubo (singenesia), ovario ínfero bicarpelar.', check: { sym: 'actino', Cf: true, Af: 'soldados', G: 2, Gf: true, pos: 'infero' } },
];
const FIELD_LABEL: Record<keyof Flower, string> = { sym: 'simetría', K: 'n.º de sépalos', Kf: 'unión de sépalos', C: 'n.º de pétalos', Cf: 'unión de pétalos', A: 'n.º de estambres', Af: 'unión de estambres', G: 'n.º de carpelos', Gf: 'unión de carpelos', pos: 'posición del ovario' };

function Formula({ f }: { f: Flower }) {
  const part = (n: number, fused: boolean) => (fused ? `(${numTxt(n)})` : numTxt(n));
  const a = f.Af === 'diadelfos' ? '(9)+1' : part(f.A, f.Af === 'soldados');
  const g = part(f.G, f.Gf);
  const spoken = `${f.sym === 'actino' ? 'actinomorfa' : 'zigomorfa'}, cáliz ${numTxt(f.K)}${f.Kf ? ' soldados' : ''}, corola ${numTxt(f.C)}${f.Cf ? ' soldados' : ''}, androceo ${f.Af === 'diadelfos' ? 'diadelfo 9 más 1' : numTxt(f.A)}, gineceo ${numTxt(f.G)} ${f.pos === 'supero' ? 'súpero' : 'ínfero'}`;
  return (
    <p class="formula" aria-label={`Fórmula floral: ${spoken}`}>
      <span aria-hidden="true">
        {f.sym === 'actino' ? '⊕' : '↑'} K{part(f.K, f.Kf)} C{part(f.C, f.Cf)} A{a} <span class={f.pos === 'supero' ? 'g-sup' : 'g-inf'}>G{g}</span>
      </span>
    </p>
  );
}

export default function LabFormulaFloral() {
  const [f, setF] = useState<Flower>(DEFAULT);
  const [ch, setCh] = useState<string>('');
  const [result, setResult] = useState<{ wrong: (keyof Flower)[] } | null>(null);
  // Solo la primera comprobación de cada reto cuenta como evidencia; las siguientes sirven para corregir.
  const [recorded, setRecorded] = useState<Set<string>>(new Set());
  const challenge = CHALLENGES.find((c) => c.id === ch);
  const set = <K extends keyof Flower>(k: K, v: Flower[K]) => {
    setF({ ...f, [k]: v });
    setResult(null);
  };
  const check = () => {
    if (!challenge) return;
    const wrong = (Object.keys(challenge.check) as (keyof Flower)[]).filter((k) => f[k] !== challenge.check[k]);
    setResult({ wrong });
    const total = Object.keys(challenge.check).length;
    if (recorded.has(challenge.id)) return;
    setRecorded(new Set(recorded).add(challenge.id));
    app.recordLab('lab-formula-floral', ['ang-morfologia-floral', challenge.concept], (total - wrong.length) / total);
  };
  const concept = challenge && reg.conceptById.get(challenge.concept);
  const numSel = (k: 'K' | 'C' | 'A' | 'G', label: string) => (
    <label class="field-inline">
      <span>{label}</span>
      <select value={f[k]} onChange={(e) => set(k, Number((e.target as HTMLSelectElement).value))}>
        {NUMS.map((n) => (
          <option key={n} value={n}>
            {n === 99 ? 'muchos (∞)' : n}
          </option>
        ))}
      </select>
    </label>
  );
  const fusedChk = (k: 'Kf' | 'Cf' | 'Gf', label: string) => (
    <label class="check">
      <input type="checkbox" checked={f[k]} onChange={(e) => set(k, (e.target as HTMLInputElement).checked)} /> {label}
    </label>
  );

  return (
    <div class="lab">
      <p class="muted small">
        Notación de fórmula floral <ProvBadge prov="elaboracion" /> (ver <a href="#/concepto/ang-morfologia-floral">Morfología floral</a>) · los caracteres de cada familia salen de las fuentes.
      </p>
      <label class="field-inline">
        <span>Reto</span>
        <select value={ch} onChange={(e) => { setCh((e.target as HTMLSelectElement).value); setResult(null); }}>
          <option value="">Libre (sin reto)</option>
          {CHALLENGES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      {challenge && <p class="small">Datos: {challenge.hint}</p>}
      <div class="formula-builder">
        <fieldset>
          <legend>Simetría</legend>
          <label class="check">
            <input type="radio" name="sym" checked={f.sym === 'actino'} onChange={() => set('sym', 'actino')} /> Actinomorfa (radial) ⊕
          </label>
          <label class="check">
            <input type="radio" name="sym" checked={f.sym === 'zigo'} onChange={() => set('sym', 'zigo')} /> Zigomorfa (bilateral) ↑
          </label>
        </fieldset>
        <fieldset>
          <legend>Cáliz (K)</legend>
          {numSel('K', 'Sépalos')}
          {fusedChk('Kf', 'Soldados')}
        </fieldset>
        <fieldset>
          <legend>Corola (C)</legend>
          {numSel('C', 'Pétalos')}
          {fusedChk('Cf', 'Soldados')}
        </fieldset>
        <fieldset>
          <legend>Androceo (A)</legend>
          {numSel('A', 'Estambres')}
          <label class="field-inline">
            <span>Unión</span>
            <select value={f.Af} onChange={(e) => set('Af', (e.target as HTMLSelectElement).value as AFusion)}>
              <option value="libres">Libres</option>
              <option value="soldados">Soldados</option>
              <option value="diadelfos">Diadelfos (9 + 1)</option>
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend>Gineceo (G)</legend>
          {numSel('G', 'Carpelos')}
          {fusedChk('Gf', 'Soldados')}
          <label class="field-inline">
            <span>Ovario</span>
            <select value={f.pos} onChange={(e) => set('pos', (e.target as HTMLSelectElement).value as Pos)}>
              <option value="supero">Súpero (línea debajo)</option>
              <option value="infero">Ínfero (línea encima)</option>
            </select>
          </label>
        </fieldset>
      </div>
      <Formula f={f} />
      <p class="small muted">Paréntesis = piezas soldadas; ∞ = numerosas; G subrayado = ovario súpero; G con línea superior = ovario ínfero.</p>
      {challenge && (
        <button type="button" class="btn btn-primary" onClick={check}>
          Comprobar reto
        </button>
      )}
      {result && challenge && (
        <Notice kind={result.wrong.length ? 'warn' : 'ok'}>
          {result.wrong.length ? <>Revisá: {result.wrong.map((k) => FIELD_LABEL[k]).join(', ')}.</> : 'Correcto: la fórmula refleja los caracteres de la familia.'}
          {recorded.has(challenge.id) && <span class="small muted"> (El progreso registra la primera comprobación de cada reto.)</span>}
          {concept && (
            <p class="small">
              <a href={`#/concepto/${concept.id}`}>{concept.title}</a> · <Refs refs={concept.quick.refs} compact />
            </p>
          )}
        </Notice>
      )}
    </div>
  );
}
