import { Svg, arrow, Callout, MultiText, PloidyLegend } from './svg';

// Diagramas propios (no reproducen figuras de los libros): esquemas didácticos de las relaciones descritas
// en las páginas citadas en src/subjects/botanica/visuals.ts.

// ---------------------------------------------------------------- Algas

const FILOS = [
  ['Euglenophyta', 'euglenoides', '800', 'a, b', 'carotenoides', 'Principalmente de agua dulce; algunas no fotosintéticas; flageladas', 'uni'],
  ['Dinophyta', 'dinoflagelados', '3.000', 'a, c', 'carotenoides', 'Fitoplancton de agua cálida, salada y dulce; algunas no fotosintéticas; algunas producen toxinas nerviosas; flageladas', 'uni'],
  ['Bacillariophyta', 'diatomeas', '5.600', 'a, c', 'carotenoides', 'Fitoplancton de agua fría, salada y dulce; algunas terrestres; paredes de sílice', 'uni'],
  ['Xanthophyta', 'verdeamarillentas', '600', 'a, c', 'carotenoides', 'Fitoplancton principalmente de agua dulce; flageladas', 'uni'],
  ['Chrysophyta', 'doradas', '1.000', 'a, c', 'carotenoides', 'Fitoplancton marino y de agua dulce; flageladas; algunas no fotosintéticas', 'uni'],
  ['Cryptophyta', 'criptofitas', '200', 'a, c', 'ficobiliproteínas', 'Fitoplancton de agua dulce fría; flageladas', 'uni'],
  ['Prymnesiophyta', 'haptofitas', '300', 'a, c', 'carotenoides', 'Fitoplancton principalmente en agua marina cálida; flageladas', 'uni'],
  ['Phaeophyta', 'algas pardas', '1.500', 'a, c', 'carotenoides (fucoxantina)', 'Principalmente en zonas marinas intermareales y someras; engloban a los quelpos; flageladas; producen esporas y gametos', 'pluri'],
  ['Rhodophyta', 'algas rojas', '5.000', 'a, d', 'ficobiliproteínas', 'Principalmente marinas; sin células flageladas en el ciclo vital', 'pluri'],
  ['Chlorophyta', 'algas verdes', '7.500', 'a, b', '— (no indicados)', 'Principalmente de agua dulce; algunas emparentadas con las plantas; en ocasiones flageladas', 'pluri'],
] as const;

export function TablaFilosAlgas() {
  return (
    <div class="table-wrap">
      <table class="table table-dense">
        <caption>Diez filos de algas según Nabors (Tabla 18.1), con el texto de la tabla original. Para Chlorophyta la tabla no indica otros pigmentos además de las clorofilas a y b.</caption>
        <thead>
          <tr>
            <th scope="col">Filo</th>
            <th scope="col">Especies (aprox.)</th>
            <th scope="col">Clorofilas</th>
            <th scope="col">Otros pigmentos</th>
            <th scope="col">Rasgos</th>
          </tr>
        </thead>
        <tbody>
          <tr class="row-group">
            <th colSpan={5} scope="rowgroup">Filos con algas unicelulares o coloniales</th>
          </tr>
          {FILOS.filter((f) => f[6] === 'uni').map((f) => (
            <Row key={f[0]} f={f} />
          ))}
          <tr class="row-group">
            <th colSpan={5} scope="rowgroup">Filos con algas pluricelulares</th>
          </tr>
          {FILOS.filter((f) => f[6] === 'pluri').map((f) => (
            <Row key={f[0]} f={f} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Row({ f }: { f: (typeof FILOS)[number] }) {
  return (
    <tr>
      <th scope="row">
        <em>{f[0]}</em>
        <span class="muted small"> ({f[1]})</span>
      </th>
      <td class="num">{f[2]}</td>
      <td>{f[3]}</td>
      <td>{f[4]}</td>
      <td class="small">{f[5]}</td>
    </tr>
  );
}

export function Endosimbiosis() {
  const id = 'v-endo';
  type M = 'prok' | 'vac' | 'pm';
  const MEM: Record<M, string> = { prok: 'viz-mem-prok', vac: 'viz-mem-vac', pm: 'viz-mem-pm' };
  /** Cloroplasto con membranas de dentro hacia afuera. */
  const chl = (x: number, y: number, mems: M[], s = 1) => (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {mems.map((m, i) => (
        <ellipse key={i} rx={15 + i * 5} ry={8 + i * 5} class={MEM[m]} />
      ))}
      <ellipse rx={11} ry={5} class="viz-chloro" />
      <line x1={-7} y1={-1.5} x2={7} y2={-1.5} class="viz-thylakoid" />
      <line x1={-7} y1={1.5} x2={7} y2={1.5} class="viz-thylakoid" />
    </g>
  );
  const cell = (x: number, y: number, rx: number, ry: number, nx: number, ny: number, nr = 9) => (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} class="viz-cell" />
      <circle cx={nx} cy={ny} r={nr} class="viz-cell-nucleus" />
    </g>
  );
  const plus = (x: number, y: number) => (
    <text x={x} y={y + 6} text-anchor="middle" class="viz-title">
      +
    </text>
  );
  const flow = (x1: number, x2: number, y: number, label: string) => (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} class="viz-flow" marker-end={arrow(id)} />
      <text x={(x1 + x2) / 2} y={y - 8} text-anchor="middle" class="viz-small">
        {label}
      </text>
    </g>
  );
  return (
    <Svg
      id={id}
      viewBox="0 0 780 452"
      title="Endosimbiosis primaria y secundaria"
      desc="Primaria: una célula heterótrofa engulle un procariota fotosintético; el cloroplasto queda con dos membranas, la interna del procariota y la externa de la vacuola digestiva (algas rojas y verdes; según Izco también las glaucofitas). Secundaria: una célula heterótrofa engulle un alga; su cloroplasto queda con tres membranas (euglenoides y la mayoría de los dinoflagelados); la más externa se llama RE del cloroplasto. Cuatro membranas (algas pardas y muchas otras): o bien una tercera endosimbiosis, o bien dos endosimbiosis en las que se conservó la membrana plasmática del alga ingerida. Cada endosimbiosis añade una membrana."
    >
      <text x="20" y="24" class="viz-title">Endosimbiosis primaria</text>
      {cell(70, 92, 42, 30, 60, 86)}
      {plus(126, 92)}
      <rect x="146" y="82" width="38" height="20" rx="9" class="viz-prok" />
      <line x1="152" y1="89" x2="178" y2="89" class="viz-thylakoid" />
      <line x1="152" y1="95" x2="178" y2="95" class="viz-thylakoid" />
      {flow(198, 270, 92, 'engullido')}
      {cell(340, 92, 58, 40, 312, 84, 10)}
      {chl(366, 98, ['prok', 'vac'])}
      <MultiText x={70} y={140} lines={['célula heterótrofa']} cls="viz-small" />
      <MultiText x={165} y={140} lines={['procariota', 'fotosintético']} cls="viz-small" />
      <MultiText x={340} y={150} lines={['alga: cloroplasto', 'con 2 membranas']} cls="viz-label" />
      <MultiText x={440} y={112} lines={['Algas rojas y algas verdes (Nabors).', 'Izco suma las glaucofitas.']} cls="viz-small" anchor="start" />

      <line x1="20" y1="178" x2="760" y2="178" class="viz-sep" />
      <text x="20" y="204" class="viz-title">Endosimbiosis secundaria</text>
      {cell(70, 268, 42, 30, 60, 262)}
      {plus(126, 268)}
      {cell(170, 268, 28, 21, 160, 263, 6)}
      {chl(178, 274, ['prok', 'vac'], 0.5)}
      {flow(206, 270, 268, 'engullida')}
      {cell(340, 268, 58, 40, 312, 260, 10)}
      {chl(366, 274, ['prok', 'vac', 'vac'])}
      <MultiText x={70} y={316} lines={['célula heterótrofa']} cls="viz-small" />
      <MultiText x={170} y={316} lines={['alga (cloroplasto', 'de 2 membranas)']} cls="viz-small" />
      <MultiText x={340} y={326} lines={['cloroplasto', 'con 3 membranas']} cls="viz-label" />
      <MultiText
        x={440}
        y={262}
        lines={['Euglenoides y la mayoría de los dinoflagelados.', 'El resto del alga se digiere; la membrana más', 'externa (de la vacuola digestiva) se llama', '«RE del cloroplasto».']}
        cls="viz-small"
        anchor="start"
      />

      <line x1="20" y1="350" x2="760" y2="350" class="viz-sep" />
      <text x="20" y="374" class="viz-title">Cuatro membranas: algas pardas y muchas otras</text>
      {chl(60, 410, ['prok', 'vac', 'vac', 'vac'], 0.9)}
      <MultiText x={100} y={410} lines={['Hipótesis 1: una tercera endosimbiosis', 'agrega otra membrana de vacuola.']} cls="viz-small" anchor="start" />
      {chl(440, 410, ['prok', 'vac', 'pm', 'vac'], 0.9)}
      <MultiText x={480} y={410} lines={['Hipótesis 2: solo dos endosimbiosis; se conserva', 'la membrana plasmática del alga ingerida.']} cls="viz-small" anchor="start" />
      <g class="viz-legend" transform="translate(440,24)">
        <text x="0" y="0" class="viz-small">Origen de cada membrana del cloroplasto:</text>
        <line x1="0" y1="14" x2="22" y2="14" class="viz-mem-prok" />
        <text x="28" y="18" class="viz-small">del procariota fotosintético</text>
        <line x1="0" y1="32" x2="22" y2="32" class="viz-mem-vac" />
        <text x="28" y="36" class="viz-small">de una vacuola digestiva</text>
        <line x1="0" y1="50" x2="22" y2="50" class="viz-mem-pm" />
        <text x="28" y="54" class="viz-small">membrana plasmática del alga ingerida</text>
      </g>
    </Svg>
  );
}

export function OrganizacionTalo() {
  const id = 'v-talo';
  const CW = 190;
  type Item = { name: string[]; ex: string; draw: (x: number, y: number) => preact.JSX.Element };
  const groups: { title: string; items: [Item, Item] }[] = [
    {
      title: 'Unicelulares',
      items: [
        {
          name: ['Flagelado'],
          ex: 'Carteria',
          draw: (x, y) => (
            <g>
              <ellipse cx={x} cy={y + 8} rx={18} ry={22} class="viz-cell" />
              <path d={`M${x - 4},${y - 13} C${x - 20},${y - 40} ${x - 8},${y - 50} ${x - 24},${y - 62}`} class="viz-line" />
              <path d={`M${x + 4},${y - 13} C${x + 20},${y - 40} ${x + 8},${y - 50} ${x + 24},${y - 62}`} class="viz-line" />
              <path d={`M${x - 11},${y + 12} a11,11 0 0 0 22,0`} class="viz-chloro-line" />
              <circle cx={x + 8} cy={y - 3} r={3} class="viz-eyespot" />
            </g>
          ),
        },
        {
          name: ['Cocoide', '(sin flagelos)'],
          ex: 'Micrasterias',
          draw: (x, y) => (
            <g>
              <circle cx={x} cy={y} r={24} class="viz-cell" />
              <path d={`M${x - 13},${y + 4} a13,10 0 0 0 26,0`} class="viz-chloro-line" />
            </g>
          ),
        },
      ],
    },
    {
      title: 'Coloniales',
      items: [
        {
          name: ['Palmeloide', '(células en mucílago)'],
          ex: 'Dictyosphaerium',
          draw: (x, y) => (
            <g>
              <ellipse cx={x} cy={y} rx={42} ry={34} class="viz-matrix" />
              {[[-22, -12], [-12, 14], [6, -18], [18, 6], [-28, 8], [26, -12], [0, 20], [-6, -2]].map(([dx, dy], i) => (
                <circle key={i} cx={x + dx} cy={y + dy} r={5} class="viz-cell" />
              ))}
            </g>
          ),
        },
        {
          name: ['Cenobio', '(nº fijo de células)'],
          ex: 'Gonium',
          draw: (x, y) => (
            <g>
              <rect x={x - 34} y={y - 34} width={68} height={68} rx={14} class="viz-matrix" />
              {Array.from({ length: 16 }, (_, i) => (
                <circle key={i} cx={x - 24 + (i % 4) * 16} cy={y - 24 + Math.floor(i / 4) * 16} r={6} class="viz-cell" />
              ))}
            </g>
          ),
        },
      ],
    },
    {
      title: 'Pluricelulares',
      items: [
        {
          name: ['Filamento', 'ramificado'],
          ex: 'Asterocystis',
          draw: (x, y) => (
            <g>
              {Array.from({ length: 5 }, (_, i) => (
                <rect key={i} x={x - 18} y={y - 44 + i * 18} width={14} height={18} rx={4} class="viz-cell" />
              ))}
              {Array.from({ length: 3 }, (_, i) => (
                <rect key={`b${i}`} x={x - 4 + i * 16} y={y - 8 - i * 9} width={16} height={13} rx={4} class="viz-cell" />
              ))}
            </g>
          ),
        },
        {
          name: ['Parenquimático', '(divisiones en', 'varios planos)'],
          ex: 'Sphacelaria',
          draw: (x, y) => (
            <g>
              {Array.from({ length: 16 }, (_, i) => (
                <rect key={i} x={x - 30 + (i % 4) * 15} y={y - 30 + Math.floor(i / 4) * 15} width={15} height={15} class="viz-cell" />
              ))}
            </g>
          ),
        },
      ],
    },
    {
      title: 'Cenocíticos',
      items: [
        {
          name: ['Sifonocladal', '(células multinucleadas)'],
          ex: 'Siphonocladus',
          draw: (x, y) => (
            <g>
              <rect x={x - 16} y={y - 44} width={22} height={40} rx={8} class="viz-cell" />
              <rect x={x - 16} y={y - 4} width={22} height={40} rx={8} class="viz-cell" />
              <rect x={x + 6} y={y - 30} width={34} height={18} rx={8} class="viz-cell" />
              {[[-8, -34], [-2, -22], [-8, -12], [-4, 6], [-9, 18], [-2, 28], [14, -21], [26, -21]].map(([dx, dy], i) => (
                <circle key={i} cx={x + dx} cy={y + dy} r={2.4} class="viz-nucleus" />
              ))}
            </g>
          ),
        },
        {
          name: ['Sifonal', '(una célula sin tabiques)'],
          ex: 'Botrydium',
          draw: (x, y) => (
            <g>
              <path d={`M${x},${y + 4} C${x - 30},${y + 2} ${x - 30},${y - 44} ${x},${y - 44} C${x + 30},${y - 44} ${x + 30},${y + 2} ${x},${y + 4} L${x},${y + 30} M${x},${y + 18} l-14,14 M${x},${y + 22} l12,12`} class="viz-tube" />
              {[[-12, -26], [6, -32], [12, -14], [-8, -8], [2, -20], [-16, -12]].map(([dx, dy], i) => (
                <circle key={i} cx={x + dx} cy={y + dy} r={2.4} class="viz-nucleus" />
              ))}
            </g>
          ),
        },
      ],
    },
  ];
  return (
    <Svg
      id={id}
      viewBox={`0 0 ${CW * 4} 462`}
      title="Tipos de organización del talo en algas"
      desc="Según Izco (Fig. 10-7): unicelulares, flagelado (Carteria) o cocoide (Micrasterias); coloniales, palmeloide (Dictyosphaerium) o cenobio con número fijo de células (Gonium); pluricelulares, filamento ramificado (Asterocystis) o parenquimático con divisiones en varios planos (Sphacelaria); cenocíticos, sifonocladal con filamentos de células multinucleadas (Siphonocladus) o sifonal, una gran célula multinucleada sin tabiques (Botrydium). Son tipos, no una secuencia evolutiva."
    >
      {groups.map((g, c) => {
        const x = c * CW + CW / 2;
        return (
          <g key={g.title}>
            <text x={x} y={26} text-anchor="middle" class="viz-title">
              {g.title}
            </text>
            {c > 0 && <line x1={c * CW} y1={12} x2={c * CW} y2={420} class="viz-sep" />}
            {g.items.map((it, r) => {
              const y = r === 0 ? 108 : 296;
              return (
                <g key={it.ex}>
                  {it.draw(x, y)}
                  <MultiText x={x} y={y + 62 + (it.name.length - 1) * 7} lines={it.name} cls="viz-label" lh={14} />
                  <text x={x} y={y + 80 + it.name.length * 14} text-anchor="middle" class="viz-small viz-taxon">
                    {it.ex}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      <text x={CW * 2} y={450} text-anchor="middle" class="viz-small">
        Tipos de organización, no una secuencia evolutiva. Ejemplos de Izco (Fig. 10-7); no a escala.
      </text>
    </Svg>
  );
}

/** Tres ciclos como anillos: arco azul = fase haploide, arco ocre = fase diploide. La meiosis marca el paso 2n → n. */

export function TiposCiclos() {
  const id = 'v-tc';
  const ring = (cx: number, nFrac: number, title: string, sub: string, meiosis: string, nLabel: string, dLabel: string) => {
    const r = 70;
    const cy = 165;
    const a0 = -Math.PI / 2;
    const a1 = a0 + nFrac * Math.PI * 2;
    const pt = (a: number, rr = r) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    const arc = (from: number, to: number) => {
      const [x1, y1] = pt(from);
      const [x2, y2] = pt(to);
      const large = to - from > Math.PI ? 1 : 0;
      return `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2}`;
    };
    const [mx, my] = pt(a1);
    const [fx, fy] = pt(a0);
    // Rótulos de fase fuera del anillo: a los lados se anclan hacia afuera para no cruzar el arco.
    const phaseLabel = (a: number, text: string, cls: string) => {
      const c = Math.cos(a);
      const side = Math.abs(c) > 0.35;
      const [x, y] = pt(a, r + (side ? 12 : 24));
      return <MultiText x={x} y={y} lines={[text]} cls={cls} anchor={side ? (c > 0 ? 'start' : 'end') : 'middle'} />;
    };
    return (
      <g>
        <text x={cx} y={30} text-anchor="middle" class="viz-title">
          {title}
        </text>
        <text x={cx} y={48} text-anchor="middle" class="viz-small">
          {sub}
        </text>
        <path d={arc(a0, a1)} class="viz-arc pl-n" />
        <path d={arc(a1, a0 + Math.PI * 2)} class="viz-arc pl-2n" />
        <rect x={mx - 6} y={my - 6} width={12} height={12} transform={`rotate(45 ${mx} ${my})`} class="viz-meiosis" />
        <text x={mx + (mx > cx ? 12 : -12)} y={my + 4} text-anchor={mx > cx ? 'start' : 'end'} class="viz-key">
          meiosis {meiosis}
        </text>
        <circle cx={fx} cy={fy} r={6} class="viz-fert" />
        <text x={fx} y={fy + 22} text-anchor="middle" class="viz-small">
          fecundación
        </text>
        {phaseLabel((a0 + a1) / 2, nLabel, 'viz-small pl-n-text')}
        {phaseLabel((a1 + a0 + Math.PI * 2) / 2, dLabel, 'viz-small pl-2n-text')}
      </g>
    );
  };
  return (
    <Svg
      id={id}
      viewBox="0 0 800 330"
      title="Tipos de ciclo según la posición de la meiosis"
      desc="Haplóntico o monogenético: casi todo el ciclo es haploide y solo el zigoto es diploide; la meiosis es zigótica. Diplóntico: casi todo el ciclo es diploide y solo los gametos son haploides; meiosis gamética (diatomeas, algunas ulvofíceas sifonales, Fucales). Haplodiplóntico o digenético: alternan un gametofito haploide y un esporofito diploide; meiosis espórica; las generaciones pueden ser isomorfas o heteromorfas. Izco menciona además ciclos trigenéticos en algas rojas y meiosis somática en Prasiola."
    >
      {ring(150, 0.9, 'Haplóntico', 'p. ej. Chlamydomonas', 'zigótica', 'individuo n', 'zigoto 2n')}
      {ring(395, 0.1, 'Diplóntico', 'p. ej. diatomeas, Fucales', 'gamética', 'gametos n', 'individuo 2n')}
      {ring(630, 0.5, 'Haplodiplóntico', 'p. ej. Ulva (isomorfo), Laminaria (heteromorfo)', 'espórica', 'gametofito n', 'esporofito 2n')}
      <PloidyLegend x={130} y={268} />
      <g transform="translate(400,268)" class="viz-legend">
        <rect x="0" y="0" width="12" height="12" transform="rotate(45 6 6)" class="viz-meiosis" />
        <text x="20" y="11" class="viz-small">meiosis</text>
        <circle cx="96" cy="6" r="6" class="viz-fert" />
        <text x="108" y="11" class="viz-small">fecundación</text>
      </g>
      <text x="390" y="314" text-anchor="middle" class="viz-small">
        Izco describe además el ciclo trigenético de muchas algas rojas y la meiosis somática de Prasiola.
      </text>
    </Svg>
  );
}

export function Zonacion() {
  const id = 'v-zon';
  // Niveles de marea (Izco, Fig. 10-64): PMV y BMV limitan el eulitoral; NMP y NMB lo subdividen.
  const LV = { PMV: 86, NMP: 140, NMB: 196, BMV: 250 };
  const slopeX = (y: number) => 60 + (y - 40) * 1.1;
  const sp = (y: number, name: string, lichen = false) => (
    <text x={slopeX(y) + 14} y={y + 4} class="viz-small viz-taxon">
      {name}
      {lichen ? ' (liquen)' : ''}
    </text>
  );
  const zone = (y1: number, y2: number, x: number, lines: string[], cls = 'viz-label') => (
    <g>
      <line x1={x} y1={y1 + 2} x2={x} y2={y2 - 2} class="viz-bracket" />
      <line x1={x - 5} y1={y1 + 2} x2={x + 5} y2={y1 + 2} class="viz-bracket" />
      <line x1={x - 5} y1={y2 - 2} x2={x + 5} y2={y2 - 2} class="viz-bracket" />
      <MultiText x={x + 10} y={(y1 + y2) / 2} lines={lines} cls={cls} anchor="start" />
    </g>
  );
  return (
    <Svg
      id={id}
      viewBox="0 0 780 390"
      title="Pisos del litoral rocoso"
      desc="Perfil esquemático de una costa rocosa atlántica europea según Izco. Supralitoral, por encima de la pleamar de mareas vivas (PMV): solo salpicaduras; líquenes como Verrucaria maura. Eulitoral o intermareal, entre PMV y la bajamar de mareas vivas (BMV), dividido en superior (Pelvetia canaliculata, Lichina pygmea, Porphyra), medio (Fucus spiralis, Enteromorpha, Fucus vesiculosus) e inferior (Fucus serratus, Himanthalia elongata), limitados por el nivel medio de la pleamar (NMP) y de la bajamar (NMB). Infralitoral o submareal, siempre sumergido: Laminaria ochroleuca y L. hyperborea."
    >
      <rect x="0" y={LV.PMV} width="560" height={390 - LV.PMV} class="viz-water-tidal" />
      <rect x="0" y={LV.BMV} width="560" height={390 - LV.BMV} class="viz-water" />
      <path d={`M0,40 L60,40 L${slopeX(380)},380 L0,380 Z`} class="viz-rock" />
      {(Object.entries(LV) as [string, number][]).map(([k, y]) => (
        <g key={k}>
          <line x1={slopeX(y)} y1={y} x2="560" y2={y} class={k === 'PMV' || k === 'BMV' ? 'viz-tide' : 'viz-tide is-minor'} />
          <text x="556" y={y - 4} text-anchor="end" class="viz-small">
            {k}
          </text>
        </g>
      ))}
      {sp(62, 'Verrucaria maura', true)}
      {sp(98, 'Pelvetia canaliculata')}
      {sp(114, 'Lichina pygmea', true)}
      {sp(130, 'Porphyra')}
      {sp(156, 'Fucus spiralis')}
      {sp(172, 'Enteromorpha')}
      {sp(188, 'Fucus vesiculosus')}
      {sp(214, 'Fucus serratus')}
      {sp(232, 'Himanthalia elongata')}
      {sp(278, 'Laminaria ochroleuca')}
      {sp(318, 'Laminaria hyperborea')}
      {zone(24, LV.PMV, 650, ['Supralitoral'])}
      {zone(LV.PMV, LV.BMV, 650, ['Eulitoral', '(intermareal)'])}
      {zone(LV.PMV, LV.NMP, 578, ['superior'], 'viz-small')}
      {zone(LV.NMP, LV.NMB, 578, ['medio'], 'viz-small')}
      {zone(LV.NMB, LV.BMV, 578, ['inferior'], 'viz-small')}
      {zone(LV.BMV, 370, 650, ['Infralitoral', '(submareal)'])}
      <MultiText x={660} y={72} lines={['solo salpicaduras']} cls="viz-small" anchor="start" />
      <MultiText x={660} y={340} lines={['siempre sumergido']} cls="viz-small" anchor="start" />
      <g transform="translate(10,14)">
        <text x="0" y="0" class="viz-small">PMV / BMV: pleamar y bajamar de mareas vivas · NMP / NMB: nivel medio de la pleamar y de la bajamar</text>
      </g>
      <MultiText x={20} y={364} lines={['Costa atlántica europea (Izco, Fig. 10-64).', 'En el Mediterráneo la zona sometida a las mareas es de menor amplitud.']} cls="viz-small viz-on-rock" anchor="start" />
    </Svg>
  );
}

// ---------------------------------------------------------------- Hongos y líquenes

export function LiquenTipos() {
  const id = 'v-liq';
  const L = [
    { y: 0, h: 14, name: 'corteza superior', note: 'hifas compactas: protección' },
    { y: 14, h: 22, name: 'capa algal (fotobionte)', note: 'alga o cianobacteria entre hifas' },
    { y: 36, h: 52, name: 'médula', note: 'hifas laxas; ≈ 2/3 del grosor' },
    { y: 88, h: 10, name: 'corteza inferior', note: 'más delgada que la superior' },
  ];
  return (
    <Svg
      id={id}
      viewBox="0 0 780 420"
      title="Líquenes: aspecto del talo y corte de un talo estratificado"
      desc="Arriba, tres aspectos de líquenes estratificados según Nabors: crustáceo (costra compacta adherida al sustrato), foliáceo (pequeños lóbulos como hojitas) y fruticuloso (ramificado como un arbusto). Abajo, corte de un talo estratificado como Lobaria según Raven: corteza superior de hifas compactas, capa algal con las células del fotobionte, médula de hifas laxas que ocupa unos dos tercios del grosor, corteza inferior y ricinas que fijan el liquen al sustrato. En los líquenes más simples hifas y algas están entremezcladas, sin capas."
    >
      <text x="20" y="22" class="viz-title">Aspecto del talo</text>
      <g>
        <path d="M30,140 L230,140" class="viz-substrate" />
        <path d="M50,140 q10,-12 25,-6 q12,-10 28,-2 q14,-8 30,0 q14,-10 30,-2 q10,-6 20,10 z" class="viz-lichen" />
        <text x="130" y="168" text-anchor="middle" class="viz-label">Crustáceo</text>
        <text x="130" y="184" text-anchor="middle" class="viz-small">costra compacta sobre el sustrato</text>
      </g>
      <g>
        <path d="M280,140 L480,140" class="viz-substrate" />
        <path d="M310,140 c-10,-30 20,-45 40,-30 c10,-25 50,-20 45,5 c25,-10 45,15 25,25 c15,5 10,10 -5,0 z" class="viz-lichen" />
        <path d="M340,130 c10,-8 30,-8 40,0 M370,118 c8,-6 20,-4 26,4" class="viz-line-thin" />
        <text x="380" y="168" text-anchor="middle" class="viz-label">Foliáceo</text>
        <text x="380" y="184" text-anchor="middle" class="viz-small">lóbulos como hojitas</text>
      </g>
      <g>
        <path d="M530,140 L730,140" class="viz-substrate" />
        <path d="M630,140 L630,100 M630,110 L610,80 M630,105 L655,75 M610,80 L600,60 M610,80 L622,58 M655,75 L650,52 M655,75 L672,56 M630,100 L632,70" class="viz-lichen-stroke" />
        <text x="630" y="168" text-anchor="middle" class="viz-label">Fruticuloso</text>
        <text x="630" y="184" text-anchor="middle" class="viz-small">ramificado, como un arbusto</text>
      </g>

      <line x1="20" y1="206" x2="760" y2="206" class="viz-sep" />
      <text x="20" y="232" class="viz-title">Corte de un talo estratificado</text>
      <g transform="translate(40,262)">
        {L.map((l, i) => (
          <rect key={l.name} x="0" y={l.y} width="300" height={l.h} class={`viz-layer l${i}`} />
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={`c${i}`} d={`M${6 + i * 12.5},2 q5,5 0,10`} class="viz-hypha-thin" />
        ))}
        {Array.from({ length: 15 }, (_, i) => (
          <circle key={`a${i}`} cx={10 + i * 20 + (i % 2) * 4} cy={25 + (i % 3) * 2} r={6} class="viz-photobiont" />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={`m${i}`} d={`M${8 + i * 42},40 c15,10 25,-6 34,8 c8,12 -6,22 6,36`} class="viz-hypha" />
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={`i${i}`} d={`M${6 + i * 12.5},89 q5,4 0,8`} class="viz-hypha-thin" />
        ))}
        {[40, 120, 200, 270].map((x) => (
          <path key={x} d={`M${x},98 l-4,20 M${x},98 l6,16`} class="viz-hypha" />
        ))}
        {L.map((l) => (
          <g key={`t${l.name}`}>
            <line x1="306" y1={l.y + l.h / 2} x2="340" y2={l.y + l.h / 2} class="viz-guide" />
            <text x="346" y={l.y + l.h / 2 + 4} class="viz-label">
              {l.name}
            </text>
            <text x="520" y={l.y + l.h / 2 + 4} class="viz-small">
              {l.note}
            </text>
          </g>
        ))}
        <line x1="306" y1="110" x2="340" y2="110" class="viz-guide" />
        <text x="346" y="114" class="viz-label">ricinas</text>
        <text x="520" y="114" class="viz-small">fijan el liquen al sustrato</text>
      </g>
      <MultiText
        x={20}
        y={402}
        lines={['Corte basado en Lobaria (Raven, Fig. 13-23). No todos los líquenes tienen estas capas: en los más simples', 'hifas y algas están entremezcladas, y en algunos el fotobionte aparece por todo el talo (Nabors). No a escala.']}
        cls="viz-small"
        anchor="start"
      />
    </Svg>
  );
}

export function Hifas() {
  const id = 'v-hif';
  return (
    <Svg id={id} viewBox="0 0 720 250" title="Hifas septadas y cenocíticas" desc="Arriba, una hifa septada: tabiques transversales (septos) con un poro central que permite el paso de citoplasma y, a veces, de núcleos. Abajo, una hifa cenocítica: sin tabiques, con muchos núcleos en un citoplasma continuo. El conjunto de hifas de un hongo forma el micelio.">
      <text x="20" y="30" class="viz-title">Septada</text>
      <rect x="20" y="50" width="600" height="40" rx="20" class="viz-tube" />
      {[120, 220, 320, 420, 520].map((x) => (
        <g key={x}>
          <line x1={x} y1={52} x2={x} y2={66} class="viz-septum" />
          <line x1={x} y1={74} x2={x} y2={88} class="viz-septum" />
        </g>
      ))}
      {[70, 170, 270, 370, 470, 570].map((x) => (
        <circle key={x} cx={x} cy={70} r={5} class="viz-nucleus" />
      ))}
      <Callout x={320} y={58} tx={360} ty={26} text="septo con poro central" />
      <text x="20" y="140" class="viz-title">Cenocítica</text>
      <rect x="20" y="160" width="600" height="40" rx="20" class="viz-tube" />
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} cx={45 + i * 26 + (i % 2) * 6} cy={172 + (i % 3) * 8} r={4.5} class="viz-nucleus" />
      ))}
      <Callout x={200} y={180} tx={250} ty={232} text="muchos núcleos, sin tabiques" />
      <circle cx="640" cy="66" r="5" class="viz-nucleus" />
      <text x="650" y="70" class="viz-small">núcleo</text>
      <text x="460" y="232" class="viz-small">Muchas hifas entretejidas = micelio</text>
    </Svg>
  );
}

const GRUPOS = [
  ['Quitridiomicetos', 'Chytridiomycota', 'Células con flagelo (zoosporas, gametos)', '—', 'Allomyces; parásitos de la papa'],
  ['Zigomicetos', 'Zygomycota', 'Zigosporangio de pared gruesa', 'Esporas en esporangios', 'Rhizopus (moho del pan), Pilobolus'],
  ['Ascomicetos', 'Ascomycota', 'Asca con 8 ascosporas, en ascocarpos', 'Conidios (más frecuente que la sexual)', 'Levaduras, Morchella, Tuber'],
  ['Basidiomicetos', 'Basidiomycota', 'Basidio con 4 basidiósporas, en basidiocarpos', 'Rara: la mayoría no se reproduce asexualmente', 'Setas, royas, carbones'],
  ['Deuteromicetos', '(hongos imperfectos)', 'Fase sexual desconocida', 'Conidios', 'Formas sin fase sexual conocida'],
] as const;

export function ClasificacionHongos() {
  return (
    <div class="table-wrap">
      <table class="table table-dense">
        <caption>Grupos de hongos por su estructura reproductiva. Nabors los trata como filos; Izco, como clases de la división Eumicotas (y trata aparte a Oomicetos y hongos ameboides).</caption>
        <thead>
          <tr>
            <th scope="col">Grupo</th>
            <th scope="col">Rango en Nabors</th>
            <th scope="col">Estructura sexual diagnóstica</th>
            <th scope="col">Reproducción asexual</th>
            <th scope="col">Ejemplos</th>
          </tr>
        </thead>
        <tbody>
          {GRUPOS.map((g) => (
            <tr key={g[0]}>
              <th scope="row">{g[0]}</th>
              <td>
                <em>{g[1]}</em>
              </td>
              <td>{g[2]}</td>
              <td>{g[3]}</td>
              <td class="small">{g[4]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CicloHaplodicariotico() {
  const id = 'v-hdk';
  const seg = (x: number, w: number, cls: string, label: string, sub?: string[]) => (
    <g>
      <rect x={x} y={90} width={w} height={36} rx={5} class={`viz-node-box ${cls}`} />
      <text x={x + w / 2} y={113} text-anchor="middle" class="viz-node-label">
        {label}
      </text>
      {sub && <MultiText x={x + w / 2} y={142 + (sub.length - 1) * 7} lines={sub} cls="viz-small" />}
    </g>
  );
  const ev = (x: number, label: string) => (
    <g>
      <line x1={x} y1={70} x2={x} y2={136} class="viz-event-line is-key" />
      <text x={x} y={62} text-anchor="middle" class="viz-key">
        {label}
      </text>
    </g>
  );
  return (
    <Svg id={id} viewBox="0 0 760 250" title="Plasmogamia, fase dicariótica y cariogamia" desc="Secuencia nuclear en ascomicetos y basidiomicetos: micelios haploides de distinto tipo de unión; plasmogamia (fusión de citoplasmas) que origina células con dos núcleos n + n; cariogamia (fusión de núcleos) que forma el único núcleo diploide, en el asca o en el basidio joven; meiosis que regresa a n. En ascomicetos la fase n + n es breve y en basidiomicetos dominante.">
      {seg(20, 150, 'pl-n', 'micelios n', ['dos tipos de unión (+ y –)'])}
      {ev(185, 'plasmogamia')}
      {seg(200, 300, 'pl-nn', 'dicarion n + n', ['dos núcleos por célula, sin fusionarse'])}
      {ev(515, 'cariogamia')}
      {seg(530, 70, 'pl-2n', '2n', ['en el asca o', 'el basidio joven'])}
      {ev(615, 'meiosis')}
      {seg(630, 110, 'pl-n', 'esporas n', ['ascosporas o', 'basidiósporas'])}
      <text x="20" y="190" class="viz-label">Duración relativa de la fase n + n:</text>
      <rect x="20" y="202" width="70" height="12" rx="3" class="pl-nn viz-chip" />
      <text x="98" y="212" class="viz-small">Ascomicetos: breve (hifas ascógenas dentro del ascocarpo)</text>
      <rect x="20" y="222" width="260" height="12" rx="3" class="pl-nn viz-chip" />
      <text x="288" y="232" class="viz-small">Basidiomicetos: dominante (micelio dicariótico y todo el basidiocarpo)</text>
      <PloidyLegend x={380} y={14} items={['n', 'n+n', '2n']} />
    </Svg>
  );
}

export function SetaPartes() {
  const id = 'v-seta';
  const basidio = (x: number, cls: string, label: string[], nuclei: { dx: number; dy: number; c: string }[], spores = false) => (
    <g transform={`translate(${x},0)`}>
      <path d="M-12,150 L-12,92 C-12,72 12,72 12,92 L12,150" class={`viz-node-box ${cls}`} />
      {nuclei.map((n, i) => (
        <circle key={i} cx={n.dx} cy={n.dy} r={4} class={`viz-nuc ${n.c}`} />
      ))}
      {spores &&
        [-14, -5, 5, 14].map((dx, i) => (
          <g key={i}>
            <line x1={dx * 0.5} y1={78} x2={dx} y2={58} class="viz-line" />
            <ellipse cx={dx} cy={50} rx={4.5} ry={7} class="viz-node-box pl-n" />
          </g>
        ))}
      <MultiText x={0} y={176} lines={label} cls="viz-small" lh={12} />
    </g>
  );
  return (
    <Svg
      id={id}
      viewBox="0 0 820 400"
      title="Partes de un basidiocarpo y desarrollo del basidio"
      desc="Seta formada por hifas dicarióticas (n + n): píleo o sombrerillo con escamas, laminillas bajo el píleo cubiertas por el himenio, anillo y volva (restos del velo universal), estípite o pie y micelio en el sustrato. Recuadro: en el basidio joven hay dos núcleos n + n; la cariogamia forma un núcleo diploide; la meiosis da cuatro núcleos haploides que pasan a cuatro basidiósporas sobre esterigmas."
    >
      <path d="M70,150 C80,62 300,62 310,150 Z" class="viz-cap" />
      {[[120, 108], [160, 90], [205, 84], [250, 92], [285, 116], [140, 128], [230, 116]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={6} ry={3} class="viz-scale" />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1={82 + i * 16} y1={150} x2={82 + i * 16} y2={i === 0 || i === 13 ? 152 : 158} class="viz-gill" />
      ))}
      <path d="M176,152 L173,300 L207,300 L204,152 Z" class="viz-stipe" />
      <path d="M166,184 q24,14 48,0 l-4,9 q-20,10 -40,0 z" class="viz-ring" />
      <path d="M155,306 C155,276 225,276 225,306 L225,312 L155,312 Z" class="viz-volva" />
      <path d="M40,314 L340,314" class="viz-substrate" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${160 + i * 7},314 c-10,15 ${i * 3 - 15},20 ${i * 4 - 25},40`} class="viz-hypha" />
      ))}
      <Callout x={190} y={80} tx={330} ty={52} text="píleo (sombrerillo)" />
      <Callout x={160} y={90} tx={20} ty={60} text="escamas" anchor="start" />
      <Callout x={114} y={156} tx={20} ty={186} text="laminillas (himenio)" anchor="start" />
      <Callout x={212} y={190} tx={330} ty={196} text="anillo" />
      <Callout x={190} y={250} tx={330} ty={250} text="estípite (pie)" />
      <Callout x={160} y={300} tx={20} ty={282} text="volva" anchor="start" />
      <Callout x={196} y={344} tx={330} ty={350} text="micelio" />
      <text x="20" y="390" class="viz-small">Escamas, anillo y volva: restos del velo universal. Todo el basidiocarpo está formado por hifas n + n.</text>
      <g transform="translate(460,40)">
        <rect x="-16" y="-24" width="350" height="246" rx="8" class="viz-inset" />
        <text x="159" y="-4" text-anchor="middle" class="viz-small">en el himenio de las laminillas: desarrollo del basidio</text>
        {basidio(30, 'pl-nn', ['basidio joven', '(n + n)'], [{ dx: -4, dy: 110, c: 'pl-n' }, { dx: 5, dy: 122, c: 'pl-n' }])}
        {basidio(118, 'pl-2n', ['cariogamia', '(2n)'], [{ dx: 0, dy: 116, c: 'pl-2n' }])}
        {basidio(206, 'pl-n', ['meiosis:', '4 núcleos n'], [{ dx: -5, dy: 96, c: 'pl-n' }, { dx: 5, dy: 104, c: 'pl-n' }, { dx: -5, dy: 120, c: 'pl-n' }, { dx: 5, dy: 128, c: 'pl-n' }])}
        {basidio(294, 'pl-n', ['4 basidiósporas', '(n) en esterigmas'], [], true)}
        {[74, 162, 250].map((x) => (
          <line key={x} x1={x - 26} y1={120} x2={x - 8} y2={120} class="viz-flow" marker-end={arrow(id)} />
        ))}
        <PloidyLegend x={-4} y={206} items={['n', 'n+n', '2n']} />
      </g>
    </Svg>
  );
}

// ---------------------------------------------------------------- Plantas terrestres

export function DominanciaGeneraciones() {
  const id = 'v-dom';
  const rows = [
    { g: 'Briófitas', gam: 0.85, esp: 0.25, note: 'Gametofito dominante y fotosintético; esporofito sobre él y dependiente.' },
    { g: 'Pteridófitas', gam: 0.12, esp: 0.85, note: 'Esporofito dominante; gametofito (protalo) pequeño pero independiente.' },
    { g: 'Gimnospermas', gam: 0.05, esp: 0.95, note: 'Gametofitos microscópicos dentro del esporofito (polen y megagametofito).' },
    { g: 'Angiospermas', gam: 0.03, esp: 0.95, note: 'Gametofitos aún más reducidos: polen de 2–3 células y saco embrionario de 7 células.' },
  ];
  return (
    <Svg id={id} viewBox="0 0 760 300" title="Dominancia de generaciones en las plantas" desc={rows.map((r) => `${r.g}: ${r.note}`).join(' ')}>
      <text x="170" y="24" class="viz-small pl-n-text">gametofito (n)</text>
      <text x="400" y="24" class="viz-small pl-2n-text">esporofito (2n)</text>
      {rows.map((r, i) => {
        const y = 40 + i * 62;
        return (
          <g key={r.g}>
            <text x="20" y={y + 22} class="viz-label">
              {r.g}
            </text>
            <rect x="170" y={y + 6} width={Math.max(4, r.gam * 210)} height="22" rx="4" class="viz-node-box pl-n" />
            <rect x="400" y={y + 6} width={Math.max(4, r.esp * 210)} height="22" rx="4" class="viz-node-box pl-2n" />
            <text x="170" y={y + 48} class="viz-small">
              {r.note}
            </text>
          </g>
        );
      })}
      <text x="20" y="292" class="viz-small">Longitud de barra = tamaño y duración relativos (esquema cualitativo).</text>
    </Svg>
  );
}

export function MusgoPartes() {
  const id = 'v-musgo';
  return (
    <Svg id={id} viewBox="0 0 640 400" title="Partes de un musgo" desc="Gametofito haploide: rizoides, caulidio y filidios. Sobre él, el esporofito diploide: pie dentro del gametofito, seta, y cápsula con opérculo y peristoma, cubierta por la caliptra (de origen gametofítico).">
      <path d="M200,330 L200,190" class="viz-stem pl-n-stroke" />
      {Array.from({ length: 8 }, (_, i) => {
        const y = 320 - i * 17;
        return (
          <g key={i}>
            <path d={`M200,${y} q-28,-6 -38,-22`} class="viz-leaf pl-n-stroke" />
            <path d={`M200,${y - 8} q28,-6 38,-22`} class="viz-leaf pl-n-stroke" />
          </g>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M200,330 c${-20 + i * 8},10 ${-25 + i * 10},25 ${-30 + i * 12},45`} class="viz-hypha" />
      ))}
      <path d="M200,190 C202,150 206,110 214,70" class="viz-stem pl-2n-stroke" />
      <path d="M210,72 C205,40 240,30 252,52 C258,64 250,80 236,86 C226,90 214,84 210,72 Z" class="viz-capsule pl-2n" />
      <path d="M244,52 C250,42 262,44 262,54" class="viz-line" />
      <path d="M206,70 C200,40 230,18 258,40 L250,46 C232,30 214,44 216,66 Z" class="viz-calyptra pl-n" />
      <Callout x={232} y={38} tx={330} ty={30} text="caliptra (n, del arquegonio)" />
      <Callout x={258} y={52} tx={330} ty={62} text="opérculo y peristoma" />
      <Callout x={236} y={78} tx={330} ty={94} text="cápsula (esporas por meiosis)" />
      <Callout x={207} y={140} tx={330} ty={140} text="seta" />
      <Callout x={200} y={192} tx={330} ty={190} text="pie (en el ápice del gametofito)" />
      <Callout x={225} y={250} tx={330} ty={250} text="filidios" />
      <Callout x={200} y={290} tx={330} ty={292} text="caulidio" />
      <Callout x={185} y={350} tx={330} ty={350} text="rizoides" />
      <text x="30" y="110" class="viz-label pl-2n-text">esporofito 2n</text>
      <text x="30" y="270" class="viz-label pl-n-text">gametofito n</text>
      <PloidyLegend x={30} y={380} />
    </Svg>
  );
}

export function MicrofiloMegafilo() {
  const id = 'v-micro';
  return (
    <Svg id={id} viewBox="0 0 780 340" title="Micrófilos y megáfilos" desc="Micrófilo: un único rastro vascular y sin intersticio foliar; se explica por la teoría de la enación (un rastro vascular invade una excrecencia) o por reducción de telomas. Megáfilo: nervadura ramificada y un intersticio foliar en la estela; se habría originado por culminación de un teloma, aplanamiento de las ramas y su unión con tejido foliar.">
      <text x="30" y="28" class="viz-title">Micrófilo</text>
      <rect x="90" y="60" width="40" height="250" rx="6" class="viz-stem-fill" />
      <line x1="110" y1="60" x2="110" y2="310" class="viz-vasc" />
      <path d="M130,180 C170,170 200,150 220,130 L226,138 C206,162 176,184 130,196 Z" class="viz-leaf-fill" />
      <path d="M110,190 C150,184 190,160 220,134" class="viz-vasc" />
      <Callout x={200} y={152} tx={250} ty={110} text="un solo rastro vascular" />
      <Callout x={112} y={210} tx={250} ty={225} text="estela continua (sin intersticio)" />
      <MultiText x={30} y={330} lines={['Origen: enación o reducción de telomas']} cls="viz-small" anchor="start" />

      <text x="420" y="28" class="viz-title">Megáfilo (macrófilo)</text>
      <g transform="translate(410,50)">
        {[0, 1, 2].map((s) => (
          <g key={s} transform={`translate(${s * 115},0)`}>
            <line x1="40" y1="120" x2="40" y2="60" class="viz-vasc" />
            <line x1="40" y1="60" x2={s === 0 ? 20 : 15} y2={s === 0 ? 20 : 25} class="viz-vasc" />
            <line x1="40" y1="60" x2={s === 0 ? 60 : 68} y2={s === 0 ? 20 : 15} class="viz-vasc" />
            <line x1={s === 0 ? 60 : 68} y1={s === 0 ? 20 : 15} x2={s === 0 ? 75 : 80} y2={0} class="viz-vasc" />
            {s === 2 && <path d="M15,25 L40,60 L68,15 L80,0 C60,-5 25,5 15,25 Z" class="viz-leaf-fill" />}
            <MultiText x={40} y={140} lines={[['ramas', 'dicótomas'], ['culminación y', 'aplanamiento'], ['unión con', 'tejido foliar']][s]} cls="viz-small" anchor="middle" />
          </g>
        ))}
        <line x1="95" y1="60" x2="112" y2="60" class="viz-flow" marker-end={arrow(id)} />
        <line x1="210" y1="60" x2="227" y2="60" class="viz-flow" marker-end={arrow(id)} />
      </g>
      <rect x="520" y="215" width="40" height="110" rx="6" class="viz-stem-fill" />
      <path d="M533,215 L533,325 M547,215 L547,262 M547,290 L547,325" class="viz-vasc" />
      <path d="M547,262 C580,250 610,230 640,210" class="viz-vasc" />
      <Callout x={547} y={276} tx={600} ty={300} text="intersticio foliar" />
      <MultiText x={420} y={330} lines={['Nervadura ramificada; helechos y plantas con semilla']} cls="viz-small" anchor="start" />
    </Svg>
  );
}

export function HomoHeterosporia() {
  const id = 'v-hh';
  return (
    <Svg
      id={id}
      viewBox="0 0 780 380"
      title="Homosporia y heterosporia"
      desc="Homosporia: un solo tipo de espora; el gametofito crece fuera de la pared de la espora (exospórico) y suele ser bisexual, con anteridios y arquegonios, aunque según la especie puede haber gametofitos masculinos y femeninos separados. Es lo más común en las plantas vasculares sin semilla. Heterosporia: dos tipos de esporangio; los microsporangios forman micrósporas pequeñas y numerosas que dan gametofitos masculinos, y los megasporangios forman megásporas grandes y pocas que dan gametofitos femeninos; en Selaginella e Isoetes los gametofitos se desarrollan dentro de la pared de la espora (endospóricos). Heterospóricos: Selaginella, Isoetes, helechos acuáticos y todas las plantas con semilla."
    >
      <text x="30" y="28" class="viz-title">Homosporia</text>
      <ellipse cx="130" cy="84" rx="54" ry="32" class="viz-node-box pl-2n" />
      <text x="130" y="88" text-anchor="middle" class="viz-small">esporangio (2n)</text>
      <line x1="130" y1="118" x2="130" y2="146" class="viz-flow" marker-end={arrow(id)} />
      <text x="140" y="136" class="viz-small">meiosis</text>
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={80 + i * 25} cy={164} r={8} class="viz-node-box pl-n" />
      ))}
      <text x="210" y="168" class="viz-small">esporas iguales (n)</text>
      <line x1="130" y1="178" x2="130" y2="206" class="viz-flow" marker-end={arrow(id)} />
      <path d="M80,232 C80,212 130,217 130,237 C130,217 180,212 180,232 C180,267 145,292 130,302 C115,292 80,267 80,232 Z" class="viz-node-box pl-n" />
      <circle cx="130" cy="300" r="7" class="viz-spore-wall" />
      <MultiText x={196} y={248} lines={['gametofito exospórico (fuera', 'de la espora), de vida libre;', 'por lo general bisexual:', 'anteridios y arquegonios']} cls="viz-small" anchor="start" lh={14} />
      <MultiText x={30} y={344} lines={['Lo más común en las plantas vasculares sin semilla: la mayoría de', 'los helechos, licopodios, Equisetum y Psilotum.']} cls="viz-small" anchor="start" lh={14} />

      <line x1="398" y1="16" x2="398" y2="364" class="viz-sep" />
      <text x="420" y="28" class="viz-title">Heterosporia</text>
      <ellipse cx="505" cy="84" rx="56" ry="28" class="viz-node-box pl-2n" />
      <text x="505" y="88" text-anchor="middle" class="viz-small">microsporangio</text>
      <ellipse cx="680" cy="84" rx="60" ry="32" class="viz-node-box pl-2n" />
      <text x="680" y="88" text-anchor="middle" class="viz-small">megasporangio</text>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle key={i} cx={463 + i * 14} cy={162} r={5} class="viz-node-box pl-n" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={641 + i * 26} cy={162} r={11} class="viz-node-box pl-n" />
      ))}
      <line x1="505" y1="114" x2="505" y2="150" class="viz-flow" marker-end={arrow(id)} />
      <line x1="680" y1="118" x2="680" y2="144" class="viz-flow" marker-end={arrow(id)} />
      <text x="505" y="192" text-anchor="middle" class="viz-small">micrósporas: muchas, pequeñas</text>
      <text x="680" y="192" text-anchor="middle" class="viz-small">megásporas: pocas, grandes</text>
      <line x1="505" y1="200" x2="505" y2="226" class="viz-flow" marker-end={arrow(id)} />
      <line x1="680" y1="200" x2="680" y2="222" class="viz-flow" marker-end={arrow(id)} />
      <circle cx="505" cy="250" r="20" class="viz-spore-wall" />
      <circle cx="505" cy="250" r="13" class="viz-node-box pl-n" />
      <text x="505" y="290" text-anchor="middle" class="viz-small">gametofito ♂</text>
      <circle cx="680" cy="254" r="28" class="viz-spore-wall" />
      <circle cx="680" cy="254" r="20" class="viz-node-box pl-n" />
      <text x="680" y="300" text-anchor="middle" class="viz-small">gametofito ♀</text>
      <MultiText x={420} y={334} lines={['Gametofitos unisexuales; en Selaginella e Isoetes, endospóricos', '(dentro de la pared de la espora, en gris). Ej.: Selaginella,', 'Isoetes, helechos acuáticos y todas las plantas con semilla.']} cls="viz-small" anchor="start" lh={14} />
      <PloidyLegend x={30} y={364} />
    </Svg>
  );
}

export function Ovulo() {
  const id = 'v-ovulo';
  return (
    <Svg
      id={id}
      viewBox="0 0 760 340"
      title="El óvulo y su correspondencia en la semilla"
      desc="Corte esquemático de un óvulo: el tegumento rodea al megasporangio (nucela) y deja una abertura, el micrópilo, por donde entra el polen (gimnospermas) o el tubo polínico (angiospermas). Dentro de la nucela, el megasporocito hace meiosis y la megáspora funcional forma el megagametofito. Las gimnospermas tienen un tegumento; las angiospermas, uno o dos. Tras la fecundación, el tegumento se convierte en la testa, la ovocélula fecundada en el embrión y el tejido nutritivo es el megagametofito (n) en gimnospermas o el endosperma (3n) en angiospermas."
    >
      <path d="M120,300 C40,280 40,90 120,60 L132,60 L132,80 C80,100 80,270 150,282 C220,270 220,100 168,80 L168,60 L180,60 C260,90 260,280 180,300 Z" class="viz-node-box pl-2n" />
      <ellipse cx="150" cy="190" rx="62" ry="98" class="viz-nucellus" />
      <ellipse cx="150" cy="200" rx="32" ry="48" class="viz-node-box pl-n" />
      <Callout x={95} y={250} tx={20} ty={322} text="tegumento (2n)" anchor="start" />
      <Callout x={190} y={130} tx={290} ty={110} text="nucela = megasporangio (2n)" />
      <Callout x={160} y={200} tx={290} ty={200} text="megagametofito (n)" />
      <Callout x={150} y={64} tx={290} ty={50} text="micrópilo" />
      <text x="290" y="70" class="viz-small">entrada del polen o del tubo polínico</text>
      <text x="290" y="220" class="viz-small">de la megáspora funcional (meiosis)</text>
      <MultiText x={290} y={268} lines={['Gimnospermas: 1 tegumento', 'Angiospermas: 1 o 2 tegumentos']} cls="viz-small" anchor="start" />
      <g transform="translate(500,60)">
        <text x="0" y="0" class="viz-title">Del óvulo a la semilla</text>
        {[
          ['óvulo', 'semilla'],
          ['tegumento', 'cubierta seminal (testa)'],
          ['ovocélula fecundada (zigoto)', 'embrión (2n)'],
          ['megagametofito (gimnospermas)', 'reserva nutritiva (n)'],
          ['núcleos polares + espermática (angiosp.)', 'endosperma (3n)'],
        ].map(([a, b], i) => (
          <g key={i} transform={`translate(0,${28 + i * 46})`}>
            <text x="0" y="0" class="viz-small">
              {a}
            </text>
            <text x="12" y="18" class="viz-label">
              → {b}
            </text>
          </g>
        ))}
      </g>
      <PloidyLegend x={20} y={12} items={['n', '2n']} />
    </Svg>
  );
}

// ---------------------------------------------------------------- Angiospermas

export function FlorPartes() {
  const id = 'v-flor';
  return (
    <Svg id={id} viewBox="-50 0 770 380" title="Partes de la flor" desc="Corte longitudinal esquemático: pedicelo y receptáculo; cáliz formado por sépalos; corola formada por pétalos; androceo formado por estambres (filamento y antera); gineceo formado por carpelos, con estigma, estilo y ovario que contiene óvulos.">
      <path d="M250,370 L250,300" class="viz-stem" />
      <path d="M215,300 C215,280 285,280 285,300 Z" class="viz-receptacle" />
      <path d="M220,292 C180,280 160,250 150,230 C185,240 210,262 228,284 Z" class="viz-sepal" />
      <path d="M280,292 C320,280 340,250 350,230 C315,240 290,262 272,284 Z" class="viz-sepal" />
      <path d="M232,288 C170,250 150,180 160,140 C200,170 228,230 240,280 Z" class="viz-petal" />
      <path d="M268,288 C330,250 350,180 340,140 C300,170 272,230 260,280 Z" class="viz-petal" />
      <path d="M236,286 C232,260 228,230 226,200" class="viz-filament" />
      <path d="M264,286 C268,260 272,230 274,200" class="viz-filament" />
      <ellipse cx="225" cy="192" rx="7" ry="13" class="viz-anther" />
      <ellipse cx="275" cy="192" rx="7" ry="13" class="viz-anther" />
      <path d="M232,290 C222,270 226,245 244,240 L244,160 L240,150 L260,150 L256,160 L256,240 C274,245 278,270 268,290 Z" class="viz-pistil" />
      <ellipse cx="250" cy="146" rx="16" ry="6" class="viz-stigma" />
      <circle cx="244" cy="270" r="5" class="viz-ovule" />
      <circle cx="256" cy="262" r="5" class="viz-ovule" />
      <circle cx="250" cy="278" r="5" class="viz-ovule" />
      <Callout x={250} y={144} tx={420} ty={70} text="estigma" />
      <Callout x={250} y={200} tx={420} ty={110} text="estilo" />
      <Callout x={262} y={268} tx={420} ty={150} text="ovario con óvulos" />
      <text x="430" y="182" class="viz-small">⟶ carpelo(s) = gineceo</text>
      <Callout x={225} y={186} tx={420} ty={215} text="antera" />
      <Callout x={232} y={240} tx={420} ty={250} text="filamento" />
      <text x="430" y="272" class="viz-small">⟶ estambres = androceo</text>
      <Callout x={170} y={180} tx={60} ty={150} text="pétalo (corola)" anchor="end" />
      <Callout x={165} y={245} tx={60} ty={240} text="sépalo (cáliz)" anchor="end" />
      <Callout x={225} y={296} tx={60} ty={300} text="receptáculo" anchor="end" />
      <Callout x={250} y={340} tx={60} ty={345} text="pedicelo" anchor="end" />
      <text x="420" y="330" class="viz-small">Cáliz + corola = perianto; si no se distinguen: tépalos.</text>
    </Svg>
  );
}

export function PosicionOvario() {
  const id = 'v-pos';
  /** Una flor esquemática en corte: kind define dónde se insertan perianto y estambres respecto del ovario. */
  const flower = (x0: number, kind: 'hipo' | 'peri' | 'epi') => {
    const cx = 110;
    // y del centro del ovario e inserciones (izquierda y derecha)
    const ins = kind === 'hipo' ? { y: 246, l: 78, r: 142 } : kind === 'peri' ? { y: 168, l: 52, r: 168 } : { y: 186, l: 80, r: 140 };
    const ovY = kind === 'epi' ? 222 : 214;
    return (
      <g transform={`translate(${x0},0)`}>
        <line x1={cx} y1={262} x2={cx} y2={312} class="viz-stem" />
        {kind === 'hipo' && <path d={`M70,250 C70,236 150,236 150,250 C150,262 70,262 70,250 Z`} class="viz-receptacle" />}
        {kind === 'peri' && (
          <path d="M48,166 L56,166 C60,236 160,236 164,166 L172,166 C170,250 50,250 48,166 Z M70,250 C70,240 150,240 150,250 C150,262 70,262 70,250 Z" class="viz-receptacle" />
        )}
        {kind === 'epi' && <path d="M76,184 C64,272 156,272 144,184 Z" class="viz-receptacle" />}
        {/* ovario con óvulos, estilo y estigma */}
        <ellipse cx={cx} cy={ovY} rx={kind === 'epi' ? 22 : 24} ry={kind === 'epi' ? 26 : 30} class="viz-pistil" />
        <circle cx={cx - 7} cy={ovY + 2} r={4} class="viz-ovule" />
        <circle cx={cx + 7} cy={ovY + 8} r={4} class="viz-ovule" />
        <line x1={cx} y1={ovY - (kind === 'epi' ? 26 : 30)} x2={cx} y2={128} class="viz-style" />
        <ellipse cx={cx} cy={125} rx={11} ry={4.5} class="viz-stigma" />
        {/* perianto y estambres desde el punto de inserción */}
        {[-1, 1].map((s) => {
          const ix = s < 0 ? ins.l : ins.r;
          return (
            <g key={s}>
              <path d={`M${ix},${ins.y} C${ix + s * 34},${ins.y - 26} ${ix + s * 46},${ins.y - 70} ${ix + s * 38},${ins.y - 104}`} class="viz-petal-line" />
              <path d={`M${ix + s * -3},${ins.y - 2} C${ix + s * 4},${ins.y - 30} ${ix + s * 8},${ins.y - 52} ${ix + s * 10},${ins.y - 70}`} class="viz-filament" />
              <ellipse cx={ix + s * 10} cy={ins.y - 77} rx={4.5} ry={8} class="viz-anther" />
              <circle cx={ix} cy={ins.y} r={4} class="viz-insertion" />
            </g>
          );
        })}
      </g>
    );
  };
  return (
    <Svg
      id={id}
      viewBox="0 0 720 400"
      title="Posición del ovario"
      desc="Tres cortes esquemáticos. Flor hipógina: sépalos, pétalos y estambres se insertan en el receptáculo por debajo del ovario, que es súpero. Flor perígina: esas piezas se insertan en el borde de una taza, el hipanto, que rodea al ovario sin soldarse a él; el ovario sigue siendo súpero (por ejemplo, Rosáceas). Flor epígina: el ovario queda hundido y soldado al receptáculo y las piezas se insertan por encima de él; el ovario es ínfero (por ejemplo, Apiáceas y Onagráceas)."
    >
      {flower(20, 'hipo')}
      {flower(260, 'peri')}
      {flower(500, 'epi')}
      <MultiText x={130} y={340} lines={['Hipógina', 'ovario súpero']} cls="viz-label" />
      <MultiText x={370} y={340} lines={['Perígina', 'hipanto; ovario súpero']} cls="viz-label" />
      <MultiText x={610} y={340} lines={['Epígina', 'ovario ínfero']} cls="viz-label" />
      <text x="370" y="376" text-anchor="middle" class="viz-small">
        Ej. (Raven, Fig. 18-46): Rosáceas, períginas; Apiáceas y Onagráceas, epíginas.
      </text>
      <g transform="translate(20,18)" class="viz-legend">
        <circle cx="6" cy="6" r="4" class="viz-insertion" />
        <text x="16" y="10" class="viz-small">inserción de perianto y estambres</text>
        <rect x="236" y="0" width="14" height="12" rx="3" class="viz-pistil" />
        <text x="256" y="10" class="viz-small">ovario, estilo y estigma</text>
        <rect x="420" y="0" width="14" height="12" rx="3" class="viz-receptacle" />
        <text x="440" y="10" class="viz-small">receptáculo / hipanto</text>
      </g>
    </Svg>
  );
}

export function Placentacion() {
  const id = 'v-plac';
  const R = 52;
  const ov = (x: number, y: number) => <circle cx={x} cy={y} r={6} class="viz-ovule" />;
  return (
    <Svg id={id} viewBox="0 0 760 240" title="Tipos de placentación" desc="Cortes transversales de ovario. Parietal: óvulos sobre la pared de un ovario de una cavidad. Axial: ovario dividido en lóculos, óvulos en la columna central. Central libre: óvulos en una columna central que no conecta con la pared. Basal: un solo óvulo en la base de un ovario unilocular (vista longitudinal).">
      <g transform="translate(95,110)">
        <circle r={R} class="viz-pistil" />
        {[0, 120, 240].map((a) => {
          const rad = (a * Math.PI) / 180;
          return (
            <g key={a}>
              {ov(Math.cos(rad) * (R - 12) + Math.cos(rad + 0.3) * 0, Math.sin(rad) * (R - 12))}
              {ov(Math.cos(rad + 0.35) * (R - 12), Math.sin(rad + 0.35) * (R - 12))}
            </g>
          );
        })}
        <MultiText x={0} y={90} lines={['Parietal']} cls="viz-label" />
      </g>
      <g transform="translate(285,110)">
        <circle r={R} class="viz-pistil" />
        {[90, 210, 330].map((a) => {
          const rad = (a * Math.PI) / 180;
          return <line key={a} x1={0} y1={0} x2={Math.cos(rad) * R} y2={Math.sin(rad) * R} class="viz-line" />;
        })}
        {[30, 150, 270].map((a) => {
          const rad = (a * Math.PI) / 180;
          return (
            <g key={a}>
              {ov(Math.cos(rad) * 14, Math.sin(rad) * 14)}
            </g>
          );
        })}
        <MultiText x={0} y={90} lines={['Axial']} cls="viz-label" />
      </g>
      <g transform="translate(475,110)">
        <circle r={R} class="viz-pistil" />
        <circle r={13} class="viz-receptacle" />
        {[0, 60, 120, 180, 240, 300].map((a) => {
          const rad = (a * Math.PI) / 180;
          return <g key={a}>{ov(Math.cos(rad) * 20, Math.sin(rad) * 20)}</g>;
        })}
        <MultiText x={0} y={90} lines={['Central libre']} cls="viz-label" />
      </g>
      <g transform="translate(665,110)">
        <ellipse rx={36} ry={R} class="viz-pistil" />
        <ellipse cx={0} cy={R - 18} rx={10} ry={13} class="viz-ovule" />
        <MultiText x={0} y={90} lines={['Basal (corte longitudinal)']} cls="viz-label" />
      </g>
    </Svg>
  );
}

export function DobleFecundacion() {
  const id = 'v-df';
  return (
    <Svg
      id={id}
      viewBox="0 0 820 410"
      title="Doble fecundación en el saco embrionario"
      desc="Saco embrionario maduro, el megagametofito haploide; en unas dos terceras partes de las especies tiene siete células y ocho núcleos. En el extremo del micrópilo, la ovocélula flanqueada por dos sinérgidas; en el centro, la célula central con dos núcleos polares; en el extremo opuesto, tres antípodas. El tubo polínico entra por el micrópilo y libera dos células espermáticas en una sinérgida: una fecunda la ovocélula y forma el zigoto (2n); la otra se une a los dos núcleos polares y forma el núcleo del endosperma (3n)."
    >
      <MultiText x={20} y={22} lines={['Saco embrionario (megagametofito, n): 7 células y 8 núcleos', 'en unas dos terceras partes de las especies (Nabors)']} cls="viz-small" anchor="start" lh={13} />
      <ellipse cx="200" cy="205" rx="110" ry="156" class="viz-node-box pl-n" />
      <circle cx="200" cy="95" r="10" class="viz-nuc pl-n" />
      <circle cx="186" cy="79" r="8" class="viz-nuc pl-n" />
      <circle cx="214" cy="79" r="8" class="viz-nuc pl-n" />
      <Callout x={214} y={79} tx={340} ty={70} text="3 antípodas" />
      <circle cx="190" cy="205" r="8" class="viz-nuc pl-n" />
      <circle cx="212" cy="205" r="8" class="viz-nuc pl-n" />
      <Callout x={212} y={205} tx={340} ty={185} text="célula central: 2 núcleos polares" />
      <ellipse cx="200" cy="307" rx="20" ry="24" class="viz-cell" />
      <circle cx="200" cy="307" r="7" class="viz-nuc pl-n" />
      <ellipse cx="172" cy="331" rx="12" ry="20" class="viz-cell" />
      <ellipse cx="228" cy="331" rx="12" ry="20" class="viz-cell" />
      <Callout x={200} y={295} tx={340} ty={280} text="ovocélula" />
      <Callout x={230} y={339} tx={340} ty={328} text="2 sinérgidas" />
      <path d="M120,392 C150,374 166,366 172,360 L172,352" class="viz-tube-pollen" />
      <circle cx="166" cy="344" r="4" class="viz-sperm" />
      <circle cx="178" cy="344" r="4" class="viz-sperm" />
      <text x="40" y="404" class="viz-small">tubo polínico: entra por el micrópilo y descarga en una sinérgida</text>
      <path d="M180,342 C186,330 192,322 196,316" class="viz-flow" marker-end={arrow(id)} />
      <path d="M164,340 C120,300 150,240 186,212" class="viz-flow" marker-end={arrow(id)} />
      <text x="200" y="372" text-anchor="middle" class="viz-small">micrópilo</text>
      <g transform="translate(560,110)">
        <text x="0" y="-14" class="viz-title">Resultado</text>
        <rect x="0" y="0" width="245" height="66" rx="6" class="viz-node-box pl-2n" />
        <text x="12" y="26" class="viz-label">espermática + ovocélula</text>
        <text x="12" y="50" class="viz-key">→ zigoto 2n → embrión</text>
        <rect x="0" y="96" width="245" height="66" rx="6" class="viz-node-box pl-3n" />
        <text x="12" y="122" class="viz-label">espermática + 2 núcleos polares</text>
        <text x="12" y="146" class="viz-key">→ núcleo 3n → endosperma</text>
      </g>
      <PloidyLegend x={430} y={330} items={['n', '2n', '3n']} />
    </Svg>
  );
}

// ---------------------------------------------------------------- Comparaciones y filogenia

const GA_ROWS: { k: string; g: string; a: string; ref: string }[] = [
  { k: 'Óvulos y semillas', g: 'Expuestos sobre escamas (hojas o ramas modificadas): «semillas desnudas».', a: 'Óvulos encerrados en el ovario; las semillas quedan dentro de un fruto.', ref: 'Nabors, p. 525 (Fig. 22.1)' },
  { k: 'Gametofito masculino', g: 'Grano de polen de 4 células en el pino (2 protálicas, generativa y del tubo), con sacos aeríferos.', a: 'Grano de polen: célula del tubo y célula generativa, que dará dos células espermáticas.', ref: 'Nabors, pp. 530 y 548' },
  { k: 'Gametofito femenino', g: 'Megagametofito con 2 a 5 arquegonios (pino).', a: 'Saco embrionario sin arquegonios: 7 células y 8 núcleos en ≈ 2/3 de las especies.', ref: 'Nabors, pp. 530, 531 y 549' },
  { k: 'Fecundación', g: 'Simple: una célula espermática fecunda la ovocélula.', a: 'Doble: una fecunda la ovocélula y la otra se une a los dos núcleos polares.', ref: 'Nabors, pp. 525 y 549' },
  { k: 'Tejido nutritivo de la semilla', g: 'Megagametofito (n).', a: 'Endosperma (3n).', ref: 'Nabors, p. 525' },
  { k: 'De la polinización a la fecundación', g: 'Más de un año (pino: unos 15 meses).', a: 'De unas horas a unos pocos días.', ref: 'Nabors, pp. 532 y 549' },
];

export function GimnoVsAngio() {
  return (
    <div class="table-wrap">
      <table class="table table-dense compare-table">
        <caption>Gimnospermas frente a angiospermas: mismas filas para comparar cada rasgo. Ejemplo de gimnosperma: el pino (Nabors, caps. 22–23).</caption>
        <thead>
          <tr>
            <th scope="col">Rasgo</th>
            <th scope="col">Gimnospermas</th>
            <th scope="col">Angiospermas</th>
            <th scope="col" class="small">Fuente</th>
          </tr>
        </thead>
        <tbody>
          {GA_ROWS.map((r) => (
            <tr key={r.k}>
              <th scope="row">{r.k}</th>
              <td>{r.g}</td>
              <td>{r.a}</td>
              <td class="small muted">{r.ref}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="small muted">Excepciones citadas por Nabors: Welwitschia y Gnetum tampoco forman arquegonios, y en Ephedra y Gnetum hay una segunda fecundación que produce embriones adicionales, no endosperma.</p>
    </div>
  );
}
