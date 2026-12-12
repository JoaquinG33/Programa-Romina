import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { app, reg } from '../state';
import { Notice } from '../components/common';
import { ProvBadge, Refs } from '../components/Prov';
import { shuffle } from '../../core/text';

// «Microscopio» de microalgas: esquemas propios (no fotografías ni reproducción de figuras) de cinco organismos.
// Primero se muestra el esquema sin rótulos; el estudiante identifica el grupo y luego ve los rasgos diagnósticos
// con la referencia del concepto correspondiente.

interface Specimen {
  id: string;
  group: string;
  organism: string;
  concept: string;
  traits: string[];
  draw: (labels: boolean) => ComponentChildren;
}

const L = ({ x, y, t, show, anchor = 'start' }: { x: number; y: number; t: string; show: boolean; anchor?: 'start' | 'end' | 'middle' }) =>
  show ? (
    <text x={x} y={y} class="viz-small" text-anchor={anchor}>
      {t}
    </text>
  ) : null;

const SPECIMENS: Specimen[] = [
  {
    id: 'chlamy', group: 'Clorofitas (algas verdes)', organism: 'Chlamydomonas', concept: 'alg-clorofitas',
    traits: ['Dos flagelos iguales en el extremo anterior', 'Un cloroplasto en forma de copa con pirenoide (almidón)', 'Mancha ocular', 'Pared de celulosa'],
    draw: (s) => (
      <>
        <path d="M150 70 C 130 30, 110 20, 90 10" class="viz-line" fill="none" />
        <path d="M150 70 C 170 30, 190 20, 210 10" class="viz-line" fill="none" />
        <ellipse cx="150" cy="130" rx="45" ry="60" class="viz-cell" />
        <path d="M110 120 Q 112 185 150 188 Q 188 185 190 120 Q 185 165 150 168 Q 115 165 110 120 Z" class="viz-chloro" />
        <circle cx="150" cy="165" r="9" class="viz-dot" />
        <circle cx="122" cy="100" r="5" class="viz-eyespot" />
        <circle cx="150" cy="120" r="12" class="viz-nucleus" />
        <L x={215} y={14} t="2 flagelos iguales" show={s} />
        <L x={200} y={175} t="cloroplasto en copa" show={s} />
        <L x={168} y={152} t="pirenoide" show={s} />
        <L x={112} y={92} t="mancha ocular" show={s} anchor="end" />
      </>
    ),
  },
  {
    id: 'euglena', group: 'Euglenofitas', organism: 'Euglena', concept: 'alg-euglenofitas-dinofitas',
    traits: ['Célula alargada sin pared rígida: periplasto de bandas proteicas, cambia de forma', 'Un flagelo largo emergente para nadar', 'Mancha ocular cerca de la base del flagelo', 'Reserva de paramilo'],
    draw: (s) => (
      <>
        <path d="M150 40 C 190 60, 200 140, 165 210 Q 150 235 135 210 C 100 140, 110 60, 150 40 Z" class="viz-cell" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${128 + i * 2} ${70 + i * 28} Q 150 ${80 + i * 28} ${172 - i * 2} ${66 + i * 28}`} class="viz-line-thin" fill="none" />
        ))}
        <path d="M150 42 C 140 20, 170 10, 160 -5" class="viz-line" fill="none" />
        <circle cx="140" cy="58" r="5" class="viz-eyespot" />
        <ellipse cx="135" cy="120" rx="10" ry="6" class="viz-chloro" />
        <ellipse cx="165" cy="150" rx="10" ry="6" class="viz-chloro" />
        <ellipse cx="140" cy="175" rx="9" ry="5" class="viz-chloro" />
        <circle cx="152" cy="130" r="12" class="viz-nucleus" />
        <L x={168} y={10} t="flagelo emergente" show={s} />
        <L x={132} y={56} t="mancha ocular" show={s} anchor="end" />
        <L x={196} y={110} t="periplasto (bandas)" show={s} />
      </>
    ),
  },
  {
    id: 'dino', group: 'Dinoflagelados (Dinofitas)', organism: 'Dinoflagelado', concept: 'alg-euglenofitas-dinofitas',
    traits: ['Placas de celulosa (teca)', 'Surco transversal con un flagelo que hace girar la célula', 'Surco longitudinal con otro flagelo que la impulsa'],
    draw: (s) => (
      <>
        <path d="M150 30 L 200 80 L 195 130 L 150 220 L 105 130 L 100 80 Z" class="viz-cell" />
        <path d="M100 80 L150 95 L200 80 M105 130 L150 115 L195 130 M150 30 L150 95" class="viz-line-thin" fill="none" />
        <path d="M100 108 Q 150 128 200 108" class="viz-line" fill="none" />
        <path d="M102 104 q 8 -8 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0" class="viz-line-thin" fill="none" />
        <path d="M150 112 L 150 170 C 150 200, 175 215, 190 240" class="viz-line" fill="none" />
        <L x={205} y={106} t="surco transversal + flagelo" show={s} />
        <L x={195} y={240} t="flagelo longitudinal" show={s} />
        <L x={205} y={76} t="placas de celulosa" show={s} />
      </>
    ),
  },
  {
    id: 'diatom', group: 'Diatomeas', organism: 'Diatomea pennada', concept: 'alg-diatomeas',
    traits: ['Pared de sílice (frústulo) en dos mitades que encajan como una placa de Petri', 'Valvas con ornamentación; rafe (hendidura) en las pennadas', 'Sin flagelos en la célula vegetativa'],
    draw: (s) => (
      <>
        <ellipse cx="150" cy="120" rx="110" ry="32" class="viz-cell" />
        <ellipse cx="150" cy="120" rx="100" ry="24" class="viz-line-thin" fill="none" />
        <line x1="60" y1="120" x2="240" y2="120" class="viz-line" />
        {Array.from({ length: 15 }, (_, i) => 62 + i * 12).map((x) => (
          <line key={x} x1={x} y1={x < 80 || x > 220 ? 108 : 100} x2={x} y2={x < 80 || x > 220 ? 132 : 140} class="viz-line-thin" />
        ))}
        <ellipse cx="110" cy="120" rx="18" ry="8" class="viz-chloro" />
        <ellipse cx="190" cy="120" rx="18" ry="8" class="viz-chloro" />
        <L x={150} y={74} t="frústulo de sílice (valva)" show={s} anchor="middle" />
        <L x={150} y={176} t="rafe (línea media)" show={s} anchor="middle" />
      </>
    ),
  },
  {
    id: 'nostoc', group: 'Cianofitas (cianobacterias)', organism: 'Cianobacteria filamentosa (tipo Anabaena)', concept: 'alg-cianofitas',
    traits: ['Células procariotas sin núcleo ni cloroplastos, en hilera (tricoma)', 'Heterocisto: célula mayor, incolora y refringente, con nódulos polares, donde se fija N₂', 'Vaina mucilaginosa alrededor del tricoma'],
    draw: (s) => (
      <>
        <rect x="10" y="95" width="280" height="50" rx="25" class="viz-line-thin" fill="none" />
        {[0, 1, 2, 3, 5, 6, 7, 8].map((i) => (
          <circle key={i} cx={36 + i * 30} cy={120} r={13} class="viz-chloro" />
        ))}
        <circle cx={36 + 4 * 30} cy={120} r={16} class="viz-cell" />
        <circle cx={36 + 4 * 30 - 15} cy={120} r={3} class="viz-dot" />
        <circle cx={36 + 4 * 30 + 15} cy={120} r={3} class="viz-dot" />
        <L x={156} y={80} t="heterocisto (nódulos polares)" show={s} anchor="middle" />
        <L x={20} y={170} t="tricoma de células sin núcleo · vaina" show={s} />
      </>
    ),
  },
];

export default function LabMicroalgas() {
  const order = useMemo(() => shuffle(SPECIMENS.map((_, i) => i)), []);
  const [k, setK] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [hits, setHits] = useState<boolean[]>([]);
  const sp = SPECIMENS[order[k % order.length]];
  const groups = useMemo(() => shuffle(SPECIMENS.map((s) => s.group)), [k]);
  const concept = reg.conceptById.get(sp.concept);
  const answered = pick !== null;

  const choose = (g: string) => {
    if (answered) return;
    setPick(g);
    setHits([...hits, g === sp.group]);
    app.recordLab('lab-microalgas', [sp.concept], g === sp.group ? 1 : 0);
  };

  return (
    <div class="lab">
      <p class="muted small">
        Esquemas propios simplificados, no a escala <ProvBadge prov="elaboracion" /> · muestra {k + 1} · aciertos {hits.filter(Boolean).length}/{hits.length}
      </p>
      <div class="microscope">
        <svg viewBox="-10 -20 400 275" role="img" aria-labelledby={`mic-t-${k}`} class={`viz${answered ? '' : ' quiz-visual'}`}>
          <title id={`mic-t-${k}`}>{answered ? `Esquema de ${sp.organism}` : 'Organismo a identificar'}</title>
          {sp.draw(answered)}
        </svg>
      </div>
      <fieldset class="choice-grid">
        <legend>¿A qué grupo pertenece?</legend>
        {groups.map((g) => (
          <button key={g} type="button" class={`btn choice${answered && g === sp.group ? ' is-ok' : ''}${answered && g === pick && g !== sp.group ? ' is-bad' : ''}`} disabled={answered && g !== pick && g !== sp.group} aria-pressed={pick === g} onClick={() => choose(g)}>
            {g}
          </button>
        ))}
      </fieldset>
      {answered && (
        <>
          <Notice kind={pick === sp.group ? 'ok' : 'bad'}>
            {pick === sp.group ? 'Correcto' : `Es ${sp.group}`}: <em>{sp.organism}</em>.
          </Notice>
          <h3 class="h4">Rasgos diagnósticos</h3>
          <ul>
            {sp.traits.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {concept && (
            <p class="small">
              <a href={`#/concepto/${concept.id}`}>{concept.title}</a> · <Refs refs={concept.quick.refs} compact />
            </p>
          )}
          <button type="button" class="btn btn-primary" onClick={() => { setK(k + 1); setPick(null); }}>
            Siguiente muestra
          </button>
        </>
      )}
    </div>
  );
}
