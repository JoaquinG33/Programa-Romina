import { useMemo, useState } from 'preact/hooks';
import { app, reg } from '../state';
import { Notice } from '../components/common';
import { ProvBadge, Refs } from '../components/Prov';
import { shuffle } from '../../core/text';

// Clasificador de frutos por preguntas sucesivas. Las fuentes provistas NO traen una clasificación general de frutos
// (brecha documentada en la unidad F): el árbol de decisión es un esquema complementario habitual, señalado como tal.
// Los tipos que sí describen las fuentes (cariopsis, aquenio/cipsela, legumbre, núculas) se marcan con «fuente».

interface Node {
  id: string;
  q: string;
  opts: { label: string; to: string }[];
}
const TREE: Node[] = [
  { id: 'origen', q: '¿De qué se forma?', opts: [{ label: 'De un solo pistilo de una flor', to: 'pericarpo' }, { label: 'De varios carpelos libres de una misma flor', to: '=multiple' }, { label: 'De una inflorescencia entera', to: '=compuesto' }] },
  { id: 'pericarpo', q: '¿Cómo es el pericarpo maduro?', opts: [{ label: 'Seco', to: 'dehiscencia' }, { label: 'Carnoso', to: 'carozo' }] },
  { id: 'dehiscencia', q: '¿Se abre para liberar las semillas?', opts: [{ label: 'Sí (dehiscente)', to: 'carpelos' }, { label: 'No (indehiscente)', to: 'soldado' }] },
  { id: 'carpelos', q: '¿De cuántos carpelos?', opts: [{ label: 'Uno solo, se abre por dos suturas', to: '=legumbre' }, { label: 'Varios carpelos soldados', to: '=capsula' }] },
  { id: 'soldado', q: '¿Cómo es la relación entre pericarpo y semilla?', opts: [{ label: 'Pericarpo soldado a la cubierta de la semilla', to: '=cariopsis' }, { label: 'Pericarpo con un ala', to: '=samara' }, { label: 'Semilla libre, unida al pericarpo en un punto', to: '=aquenio' }] },
  { id: 'carozo', q: '¿Tiene «carozo» (endocarpo leñoso alrededor de la semilla)?', opts: [{ label: 'Sí', to: '=drupa' }, { label: 'No: todo el pericarpo es carnoso', to: '=baya' }] },
];
const TYPES: Record<string, { label: string; prov: 'fuente' | 'complementaria'; concept?: string }> = {
  legumbre: { label: 'Legumbre', prov: 'fuente', concept: 'ang-fabaceae' },
  capsula: { label: 'Cápsula', prov: 'complementaria' },
  cariopsis: { label: 'Cariopsis', prov: 'fuente', concept: 'ang-poaceae' },
  samara: { label: 'Sámara', prov: 'complementaria' },
  aquenio: { label: 'Aquenio (cipsela si deriva de ovario ínfero)', prov: 'fuente', concept: 'ang-asteraceae' },
  drupa: { label: 'Drupa', prov: 'complementaria' },
  baya: { label: 'Baya', prov: 'complementaria' },
  multiple: { label: 'Fruto múltiple (agregado)', prov: 'complementaria' },
  compuesto: { label: 'Fruto compuesto (infrutescencia)', prov: 'complementaria' },
};
const FRUITS: { name: string; desc: string; type: string }[] = [
  { name: 'Grano de maíz', desc: 'Seco, no se abre; la cubierta del fruto está pegada a la semilla.', type: 'cariopsis' },
  { name: '«Semilla» de girasol', desc: 'Seca, no se abre; al pelarla la semilla sale suelta.', type: 'aquenio' },
  { name: 'Chaucha de poroto', desc: 'Seca al madurar; se abre por dos líneas; se formó de un único carpelo.', type: 'legumbre' },
  { name: 'Durazno', desc: 'Carnoso, con un carozo duro que encierra la semilla.', type: 'drupa' },
  { name: 'Uva', desc: 'Carnosa en todo su espesor, con semillas pequeñas en la pulpa.', type: 'baya' },
  { name: 'Tomate', desc: 'Carnoso en todo su espesor; muchas semillas en la pulpa.', type: 'baya' },
  { name: 'Frutilla (las «semillitas» de la superficie)', desc: 'Cada pequeño fruto seco de la superficie proviene de un carpelo libre de la misma flor.', type: 'multiple' },
  { name: 'Ananá', desc: 'Se forma de todas las flores de una inflorescencia que se sueldan.', type: 'compuesto' },
  { name: 'Fruto del arce', desc: 'Seco, no se abre, con una prolongación en forma de ala.', type: 'samara' },
];

export default function LabFrutos() {
  const order = useMemo(() => shuffle(FRUITS.map((_, i) => i)), []);
  const [k, setK] = useState(0);
  const [path, setPath] = useState<string[]>([]);
  const [score, setScore] = useState<boolean[]>([]);
  // Solo la primera clasificación de cada fruto cuenta (volver atrás y elegir otra rama es repaso).
  const [scored, setScored] = useState<Set<number>>(new Set());
  const fr = FRUITS[order[k % order.length]];
  const at = path.length ? path[path.length - 1] : 'origen';
  const done = at.startsWith('=');
  const node = TREE.find((n) => n.id === at);
  const res = done ? at.slice(1) : null;
  const ok = res === fr.type;
  const concept = reg.conceptById.get('ang-frutos');

  const pick = (to: string) => {
    setPath([...path, to]);
    if (to.startsWith('=') && !scored.has(k)) {
      setScored(new Set(scored).add(k));
      const good = to.slice(1) === fr.type;
      setScore([...score, good]);
      app.recordLab('lab-frutos', ['ang-frutos'], good ? 1 : 0);
    }
  };

  return (
    <div class="lab">
      <Notice kind="warn">
        Las fuentes del curso no traen una clasificación general de frutos. Este árbol es un esquema habitual <ProvBadge prov="complementaria" />: contrastalo con la bibliografía de tu docente. Los tipos marcados «fuente» sí están descritos en el material.
      </Notice>
      <p class="muted small">
        Fruto {k + 1} · aciertos {score.filter(Boolean).length}/{score.length}
      </p>
      <div class="panel">
        <h2 class="h4">{fr.name}</h2>
        <p>{fr.desc}</p>
      </div>
      {node && (
        <fieldset class="key-couplet">
          <legend>{node.q}</legend>
          {node.opts.map((o) => (
            <button key={o.label} type="button" class="btn choice" onClick={() => pick(o.to)}>
              {o.label}
            </button>
          ))}
          {path.length > 0 && (
            <button type="button" class="btn btn-ghost btn-sm" onClick={() => setPath(path.slice(0, -1))}>
              Volver
            </button>
          )}
        </fieldset>
      )}
      {res && (
        <>
          <Notice kind={ok ? 'ok' : 'bad'}>
            Clasificaste: <strong>{TYPES[res].label}</strong> <ProvBadge prov={TYPES[res].prov} />. {ok ? 'Correcto.' : <>Según el esquema es <strong>{TYPES[fr.type].label}</strong>.</>}
          </Notice>
          {TYPES[fr.type].concept && (
            <p class="small">
              Descrito en el material: <a href={`#/concepto/${TYPES[fr.type].concept}`}>{reg.conceptById.get(TYPES[fr.type].concept!)?.title}</a>
            </p>
          )}
          <button type="button" class="btn btn-primary" onClick={() => { setK(k + 1); setPath([]); }}>
            Siguiente fruto
          </button>
        </>
      )}
      {concept && (
        <p class="small section">
          <a href={`#/concepto/${concept.id}`}>{concept.title}</a> · <Refs refs={concept.quick.refs} compact />
        </p>
      )}
    </div>
  );
}
