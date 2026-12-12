import { useState } from 'preact/hooks';
import { Svg } from './svg';

// Cladograma simplificado de las angiospermas según Izco (Fig. 13-49, basado en Soltis et al., 2000).
// La topología se respeta tal como la dibuja Izco, incluida la politomía; los órdenes de monocotiledóneas
// se reúnen en un solo clado. La condición de cada grupo (monofilético o parafilético) se CALCULA a partir
// del árbol: no está escrita a mano.

interface Node {
  id: string;
  label?: string[];
  children?: Node[];
  /** Clado colapsado (se dibuja con un triángulo). */
  collapsed?: boolean;
}

const TREE: Node = {
  id: 'angio',
  children: [
    { id: 'NIMP', label: ['Ninféidas'] },
    {
      id: 'n2',
      children: [
        { id: 'ILLI', label: ['Iliciales'] },
        {
          id: 'n3',
          children: [
            { id: 'PIPE', label: ['Piperales'] },
            { id: 'ARIS', label: ['Aristo-', 'loquiales'] },
            { id: 'MAGN', label: ['Magno-', 'liales'] },
            { id: 'LAUR', label: ['Laurales'] },
            { id: 'MONO', label: ['Monocoti-', 'ledóneas'], collapsed: true },
            {
              id: 'n4',
              children: [
                { id: 'CERA', label: ['Cerato-', 'fílidas'] },
                { id: 'RANU', label: ['Ranuncú-', 'lidas'] },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const leaves = (n: Node): string[] => (n.children ? n.children.flatMap(leaves) : [n.id]);
const ALL = leaves(TREE);

interface Group {
  id: string;
  name: string;
  members: string[];
  note: string;
}
const GROUPS: Group[] = [
  { id: 'angio', name: 'Angiospermas', members: ALL, note: 'Incluye al antepasado común de todas las plantas con flores y a todos sus descendientes.' },
  { id: 'mono', name: 'Monocotiledóneas', members: ['MONO'], note: 'Izco: «las monocotiledóneas son claramente monofiléticas».' },
  { id: 'magno', name: '«Magnólidas»', members: ['ILLI', 'PIPE', 'ARIS', 'MAGN', 'LAUR'], note: 'Izco la llama «complejo parafilético» y escribe su nombre entre comillas.' },
  { id: 'dico', name: '«Dicotiledóneas» tradicionales', members: ALL.filter((x) => x !== 'MONO'), note: 'Por eso Izco considera incorrecta la división de John Ray en dicotiledóneas y monocotiledóneas.' },
];

/** Antepasado común más reciente: el nodo más profundo que contiene a todos los miembros. */
function mrca(n: Node, members: string[]): Node {
  for (const c of n.children ?? []) {
    const l = leaves(c);
    if (members.every((m) => l.includes(m))) return mrca(c, members);
  }
  return n;
}

const LEAF_X = (i: number) => 58 + i * 82;
const LEAF_Y = 78;

export function CladogramaAngiospermas({ preview }: { preview?: boolean }) {
  const [sel, setSel] = useState<string>('dico');
  const g = GROUPS.find((x) => x.id === sel)!;
  const anc = mrca(TREE, g.members);
  const desc = leaves(anc);
  const excluded = desc.filter((x) => !g.members.includes(x));
  const mono = excluded.length === 0;
  const names = (ids: string[]) => ids.map((x) => findLabel(TREE, x)).join(', ');

  // Coordenadas: x de cada hoja; y de cada nodo interno según su profundidad (raíz abajo, como en Izco).
  const nodeY: Record<string, number> = { n4: 150, n3: 205, n2: 250, angio: 292 };
  const xOf = (n: Node): number => (n.children ? (Math.min(...n.children.map(xOf)) + Math.max(...n.children.map(xOf))) / 2 : LEAF_X(ALL.indexOf(n.id)));
  const lines: preact.JSX.Element[] = [];
  const inAnc = (c: Node) => leaves(c).every((l) => desc.includes(l));
  const hasMember = (c: Node) => leaves(c).some((l) => g.members.includes(l));
  const walk = (n: Node) => {
    if (!n.children) return;
    const y = nodeY[n.id];
    const xs = n.children.map(xOf);
    lines.push(<line x1={Math.min(...xs)} y1={y} x2={Math.max(...xs)} y2={y} class={`clado-branch${inAnc(n) ? ' is-on' : ''}`} />);
    n.children.forEach((c, k) => {
      const top = c.children ? nodeY[c.id] : LEAF_Y + 26;
      const cls = inAnc(c) ? (hasMember(c) ? ' is-on' : ' is-out') : '';
      lines.push(<line x1={xs[k]} y1={y} x2={xs[k]} y2={top} class={`clado-branch${cls}`} />);
      walk(c);
    });
  };
  walk(TREE);
  const ax = xOf(anc);
  const ay = nodeY[anc.id] ?? LEAF_Y + 26;

  return (
    <div class="clado">
      {!preview && (
        <div class="clado-head">
          <span class="small muted" id="clado-q">Elegí un grupo para ver si es natural:</span>
          <div class="seg" role="radiogroup" aria-labelledby="clado-q">
            {GROUPS.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={sel === x.id} class="seg-opt" onClick={() => setSel(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <Svg
        id="v-clado"
        viewBox="0 0 800 340"
        title="Cladograma simplificado de las angiospermas"
        desc="Según Izco (Fig. 13-49): las Ninféidas se separan primero; luego las Iliciales; después, en una politomía, Piperales, Aristoloquiales, Magnoliales, Laurales, el clado de las monocotiledóneas y el par formado por Ceratofílidas y Ranuncúlidas (que incluyen las verdaderas dicotiledóneas o eudicotiledóneas). Las monocotiledóneas son monofiléticas; las «Magnólidas» y las «dicotiledóneas» tradicionales son parafiléticas porque excluyen descendientes de su antepasado común."
      >
        {lines}
        <line x1={xOf(TREE)} y1={292} x2={xOf(TREE)} y2={318} class="clado-branch" />
        <text x={xOf(TREE) + 8} y={316} class="viz-small">
          Angiospermas (raíz)
        </text>
        <circle cx={ax} cy={ay} r={6} class="clado-mrca" />
        <text x={anc === TREE ? ax - 10 : ax + 10} y={ay + 16} text-anchor={anc === TREE ? 'end' : 'start'} class="viz-small">
          antepasado común del grupo
        </text>
        {ALL.map((id, i) => {
          const leaf = findNode(TREE, id)!;
          const state = g.members.includes(id) ? 'is-in' : excluded.includes(id) ? 'is-out' : '';
          const x = LEAF_X(i);
          return (
            <g key={id} class={`clado-leaf ${state}`}>
              {leaf.collapsed ? (
                <path d={`M${x},${LEAF_Y + 26} L${x - 18},${LEAF_Y - 4} L${x + 18},${LEAF_Y - 4} Z`} class="clado-tri" />
              ) : (
                <circle cx={x} cy={LEAF_Y + 20} r={5} class="clado-dot" />
              )}
              {(leaf.label ?? [id]).map((l, k) => (
                <text key={k} x={x} y={LEAF_Y - 40 + k * 14} text-anchor="middle" class="viz-label viz-keep">
                  {l}
                </text>
              ))}
              {state === 'is-out' && (
                <text x={x} y={LEAF_Y - 12} text-anchor="middle" class="viz-key clado-x">
                  excluido
                </text>
              )}
            </g>
          );
        })}
      </Svg>
      {!preview && <div class={`clado-verdict ${mono ? 'is-mono' : 'is-para'}`} aria-live="polite">
        <p>
          <strong>{g.name}:</strong> {mono ? 'monofilético' : 'parafilético'}.{' '}
          {mono
            ? 'Incluye al antepasado común y a todos sus descendientes.'
            : `Incluye al antepasado común, pero deja fuera a descendientes suyos: ${names(excluded)}.`}
        </p>
        <p class="small muted">{g.note}</p>
        <p class="small muted">Monofilético: antepasado común + todos sus descendientes. Parafilético: antepasado común + solo parte de sus descendientes (definiciones complementarias).</p>
      </div>}
    </div>
  );
}

function findNode(n: Node, id: string): Node | undefined {
  if (n.id === id) return n;
  for (const c of n.children ?? []) {
    const f = findNode(c, id);
    if (f) return f;
  }
  return undefined;
}
function findLabel(n: Node, id: string) {
  return (findNode(n, id)?.label ?? [id]).join('').replace(/-/g, '');
}

/** Para pruebas: condición calculada de cada grupo. */
export function cladeStatus(groupId: string): 'monofilético' | 'parafilético' {
  const g = GROUPS.find((x) => x.id === groupId)!;
  const anc = mrca(TREE, g.members);
  return leaves(anc).every((l) => g.members.includes(l)) ? 'monofilético' : 'parafilético';
}
