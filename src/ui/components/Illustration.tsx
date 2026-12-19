/** Ilustraciones botánicas de línea, dibujadas a mano en SVG.
 *  Todas comparten el mismo trazo (color --illo-ink, grosor --illo-w, sin escalar con el tamaño) y
 *  ningún relleno salvo una o dos manchas de color suave detrás del dibujo (--blob-*).
 *  Son decorativas por defecto (aria-hidden); con `label` pasan a ser una imagen con nombre accesible. */
import type { JSX } from 'preact';

type Tone = 'sage' | 'peach' | 'yellow' | 'lavender';

/* ---------- Primitivas ---------- */

/** Mancha orgánica cerrada alrededor de (cx, cy). */
function Blob({ cx, cy, rx, ry, tone, seed = 0 }: { cx: number; cy: number; rx: number; ry: number; tone: Tone; seed?: number }) {
  const wob = [1, 0.86, 1.08, 0.92, 1.04, 0.84, 1.1, 0.95];
  const n = 8;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + seed;
    const k = wob[(i + Math.round(seed * 3)) % n];
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  // Curva cerrada suave (Catmull-Rom → Bézier)
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return <path class={`blob bl-${tone}`} d={d + 'Z'} />;
}

/** Hoja almendrada con nervio central, desde (x, y) hacia el ángulo `a` (grados). */
function Leaf({ x, y, a, l, w = 0.36, rib = true }: { x: number; y: number; a: number; l: number; w?: number; rib?: boolean }) {
  const h = l * w;
  const d = `M0 0C${l * 0.28} ${-h} ${l * 0.72} ${-h * 0.85} ${l} 0C${l * 0.72} ${h * 0.85} ${l * 0.28} ${h} 0 0Z${rib ? `M${l * 0.08} 0L${l * 0.78} 0` : ''}`;
  return <path transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})`} d={d} />;
}

type Pt = [number, number];
const qAt = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1],
];
const qAngle = (p0: Pt, c: Pt, p1: Pt, t: number) => {
  const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]);
  const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
};

/** Tallo curvo con hojas alternas (o pinnas opuestas si `pairs`). */
function Stem({ p0, c, p1, n, l, spread = 48, from = 0.18, taper = 0.55, pairs = false, w = 0.36, rib = true }: {
  p0: Pt; c: Pt; p1: Pt; n: number; l: number; spread?: number; from?: number; taper?: number; pairs?: boolean; w?: number; rib?: boolean;
}) {
  const leaves: JSX.Element[] = [];
  for (let i = 0; i < n; i++) {
    const t = from + ((1 - from) * (i + 0.5)) / n;
    const [x, y] = qAt(p0, c, p1, t);
    const ang = qAngle(p0, c, p1, t);
    const len = l * (1 - taper * (i / Math.max(1, n - 1)));
    if (pairs) {
      leaves.push(<Leaf key={`a${i}`} x={x} y={y} a={ang - spread} l={len} w={w} rib={rib} />);
      leaves.push(<Leaf key={`b${i}`} x={x} y={y} a={ang + spread} l={len} w={w} rib={rib} />);
    } else {
      leaves.push(<Leaf key={i} x={x} y={y} a={ang + (i % 2 ? spread : -spread)} l={len} w={w} rib={rib} />);
    }
  }
  return (
    <g>
      <path d={`M${p0[0]} ${p0[1]}Q${c[0]} ${c[1]} ${p1[0]} ${p1[1]}`} />
      {leaves}
    </g>
  );
}

/** Escamas de la piña: filas de festones alternados dentro del contorno del cono. */
function coneScales(): string {
  let d = '';
  const rows = [[24, 16], [33, 22], [42, 24], [51, 24], [60, 23], [69, 20], [78, 13]];
  rows.forEach(([y, half], r) => {
    // Filas pares e impares con distinto número de escamas: quedan intercaladas como en una piña real
    const n = Math.max(2, Math.round((half * 2) / 9) + (r % 2 ? 1 : 0));
    const step = (half * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = 50 - half + i * step;
      d += `M${x.toFixed(1)} ${y}q${(step / 2).toFixed(1)} 7 ${step.toFixed(1)} 0`;
    }
  });
  return d;
}

/* ---------- Dibujos ---------- */

const ART: Record<string, { vb: string; draw: () => JSX.Element }> = {
  /** Portada de Inicio: fronda de helecho, brotes con yemas y una planta de hojas anchas. */
  hero: {
    vb: '0 0 440 260',
    draw: () => (
      <>
        <Blob cx={160} cy={160} rx={118} ry={88} tone="sage" seed={0.4} />
        <Blob cx={340} cy={178} rx={92} ry={78} tone="yellow" seed={1.3} />
        <Stem p0={[150, 258]} c={[175, 110]} p1={[282, 8]} n={17} l={44} spread={58} from={0.12} taper={0.78} pairs w={0.3} rib={false} />
        <path d="M222 258C220 210 214 168 232 130" />
        <path d="M218 200C230 186 238 178 252 172M226 160C214 146 206 140 198 136M231 136C238 124 244 118 252 114" />
        <circle cx={256} cy={170} r={5} />
        <circle cx={194} cy={134} r={5} />
        <circle cx={256} cy={112} r={5} />
        <circle cx={234} cy={126} r={5} />
        <Stem p0={[318, 258]} c={[345, 150]} p1={[408, 30]} n={7} l={50} spread={46} from={0.2} taper={0.4} w={0.34} />
      </>
    ),
  },
  /** Tarjeta Estudiar: libro abierto con una ramita. */
  book: {
    vb: '0 0 180 130',
    draw: () => (
      <>
        <Blob cx={132} cy={92} rx={36} ry={30} tone="peach" seed={0.8} />
        <path d="M92 72C72 60 44 60 20 68L12 116C40 108 68 108 92 118ZM92 72C112 60 140 60 164 68L172 116C144 108 116 108 92 118Z" />
        <path d="M12 116L9 123C38 114 68 115 92 125C116 115 146 114 175 123L172 116M92 118V125" />
        <path d="M30 80C46 76 62 76 78 81M28 90C44 86 60 86 76 91M26 100C42 96 58 96 74 101" />
        <path d="M108 81C120 77 134 77 148 79M110 91C122 87 136 87 150 89" />
        <Stem p0={[96, 76]} c={[104, 42]} p1={[132, 6]} n={6} l={20} spread={50} from={0.2} taper={0.35} />
      </>
    ),
  },
  /** Tarjeta Consultar: lupa sobre una ramita. */
  magnifier: {
    vb: '0 0 180 130',
    draw: () => (
      <>
        <Blob cx={126} cy={72} rx={40} ry={34} tone="yellow" seed={2.1} />
        <circle cx={112} cy={52} r={40} />
        <circle cx={112} cy={52} r={33} />
        <path d="M84 82L52 116C48 121 52 127 58 124L90 88" />
        <Stem p0={[98, 78]} c={[110, 54]} p1={[128, 24]} n={5} l={16} spread={52} from={0.15} taper={0.3} />
      </>
    ),
  },
  /** Tarjeta Practicar: dos macetas con plántulas. */
  pots: {
    vb: '0 0 180 130',
    draw: () => (
      <>
        <Blob cx={156} cy={108} rx={24} ry={20} tone="peach" seed={0.2} />
        <path d="M26 82H70V90H26ZM30 90L35 126H61L66 90" />
        <path d="M48 82C48 70 47 62 50 52" />
        <Leaf x={50} y={56} a={-28} l={22} />
        <Leaf x={49} y={60} a={-158} l={20} />
        <path d="M108 70H162V79H108ZM112 79L118 126H152L158 79" />
        <path d="M134 70C134 52 132 40 138 26" />
        <Leaf x={137} y={32} a={-30} l={26} />
        <Leaf x={136} y={38} a={-160} l={24} />
        <Leaf x={134} y={52} a={-10} l={18} />
      </>
    ),
  },
  /** Pequeña ramita junto al título de Inicio. */
  twig: {
    vb: '0 0 80 30',
    draw: () => (
      <>
        <path d="M2 26C24 22 46 14 76 4" />
        <Leaf x={30} y={19} a={-60} l={14} rib={false} />
        <Leaf x={44} y={14} a={-60} l={13} rib={false} />
        <Leaf x={36} y={17} a={10} l={13} rib={false} />
        <Leaf x={52} y={11} a={4} l={12} rib={false} />
        <Leaf x={62} y={8} a={-40} l={12} rib={false} />
      </>
    ),
  },
  /** Ramita de la barra lateral. */
  sprig: {
    vb: '0 0 130 240',
    draw: () => (
      <>
        <Blob cx={96} cy={102} rx={30} ry={26} tone="sage" seed={0.5} />
        <Blob cx={44} cy={188} rx={30} ry={34} tone="peach" seed={1.7} />
        <Stem p0={[54, 238]} c={[70, 130]} p1={[110, 4]} n={9} l={26} spread={52} from={0.18} taper={0.4} />
        <path d="M78 120C86 116 92 112 98 106" />
        <circle cx={101} cy={103} r={4} />
        <circle cx={96} cy={110} r={4} />
        <circle cx={106} cy={110} r={4} />
      </>
    ),
  },
  /** Cabecera de Material de estudio: pila de libros y una maceta. */
  books: {
    vb: '0 0 240 140',
    draw: () => (
      <>
        <Blob cx={98} cy={102} rx={78} ry={40} tone="peach" seed={0.9} />
        <Blob cx={196} cy={46} rx={40} ry={34} tone="sage" seed={2.4} />
        <path d="M4 136H236" />
        <path d="M30 108H170V136H30ZM30 117H170M150 124H164" />
        <path d="M40 84H160V108H40ZM40 92H160M136 100H152" />
        <path d="M34 62H154V84H34ZM34 70H154M128 77H146" />
        <path d="M64 62C80 46 104 42 124 50C108 60 88 64 64 62ZM70 58C88 54 104 52 118 51" />
        <path d="M176 92H202V136H176Z" />
        <Stem p0={[189, 92]} c={[190, 52]} p1={[204, 10]} n={7} l={18} spread={54} from={0.15} taper={0.35} />
      </>
    ),
  },
  /* ---- Cabeceras de las demás secciones (viewBox común 240 × 150) ---- */

  /** Temario: frasco de vidrio con una planta. */
  jar: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={112} cy={100} rx={70} ry={42} tone="sage" seed={0.7} />
        <Blob cx={190} cy={52} rx={34} ry={28} tone="peach" seed={2.2} />
        <path d="M84 24H142V36H84ZM88 36V46C70 56 64 72 64 92V132C64 140 70 146 78 146H148C156 146 162 140 162 132V92C162 72 156 56 138 46V36" />
        <path d="M64 124C92 118 134 118 162 124" />
        <path d="M74 70C70 80 70 92 72 104" />
        <Stem p0={[113, 122]} c={[108, 90]} p1={[118, 54]} n={6} l={20} spread={52} from={0.2} taper={0.35} />
        <path d="M190 146C190 120 196 100 206 84" />
        <Leaf x={200} y={98} a={-40} l={18} />
        <Leaf x={194} y={116} a={-150} l={16} />
        <path d="M176 146H226" />
      </>
    ),
  },
  /** Mapa de conocimiento: nodos unidos con brotes. */
  map: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={92} cy={96} rx={70} ry={44} tone="lavender" seed={1.2} />
        <Blob cx={190} cy={60} rx={36} ry={30} tone="sage" seed={0.3} />
        <path d="M44 120C60 96 74 84 96 76M110 72C130 64 146 70 160 82M172 92C182 104 192 112 204 118M104 84C108 100 112 112 118 124" stroke-dasharray="4 5" />
        <circle cx={38} cy={126} r={8} />
        <circle cx={103} cy={74} r={10} />
        <circle cx={166} cy={87} r={8} />
        <circle cx={210} cy={122} r={7} />
        <circle cx={121} cy={131} r={7} />
        <Stem p0={[103, 64]} c={[100, 40]} p1={[110, 14]} n={4} l={16} spread={54} from={0.25} taper={0.3} />
        <path d="M166 79C166 70 168 64 172 58" />
        <Leaf x={171} y={62} a={-30} l={14} />
        <Leaf x={168} y={68} a={-160} l={12} />
      </>
    ),
  },
  /** Glosario: cuaderno anillado con una hoja prensada y un lápiz. */
  notebook: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={104} cy={92} rx={74} ry={46} tone="yellow" seed={0.5} />
        <Blob cx={196} cy={48} rx={32} ry={28} tone="sage" seed={1.8} />
        <path d="M58 18L168 10L176 136L66 144Z" />
        <path d="M54 32C48 32 48 40 56 40M55 52C49 52 49 60 57 60M56 72C50 72 50 80 58 80M57 92C51 92 51 100 59 100M58 112C52 112 52 120 60 120" />
        <path d="M84 36L150 31M85 50L152 45M90 122L120 120" />
        <Leaf x={92} y={102} a={-38} l={56} w={0.32} />
        <path d="M118 84C124 78 128 76 134 74M110 92C108 84 106 80 104 76" />
        <path d="M196 44L214 132L206 136L188 48ZM188 48L192 34L196 44M206 136L212 142L214 132" />
      </>
    ),
  },
  /** Tarjetas: tres tarjetas en abanico, la del frente con una hoja. */
  cards: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={118} cy={96} rx={76} ry={42} tone="peach" seed={2.6} />
        <Blob cx={196} cy={44} rx={30} ry={26} tone="lavender" seed={0.9} />
        <path d="M92 34.9L44 52L74 132L92 125.6" />
        <path d="M150 30L204 50L176 130L150 120.4" />
        <path d="M92 26H150V124H92Z" />
        <Stem p0={[121, 108]} c={[118, 78]} p1={[126, 42]} n={5} l={16} spread={54} from={0.2} taper={0.3} />
      </>
    ),
  },
  /** Repaso rápido: reloj de arena y un brote. */
  hourglass: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={100} cy={92} rx={58} ry={46} tone="yellow" seed={1.4} />
        <Blob cx={180} cy={110} rx={40} ry={30} tone="sage" seed={0.2} />
        <path d="M66 14H134M66 142H134M72 14V22C72 52 100 64 100 78C100 92 72 104 72 134V142M128 14V22C128 52 100 64 100 78C100 92 128 104 128 134V142" />
        <path d="M84 50C94 54 106 54 116 50M100 84V112M80 134C88 122 112 122 120 134" />
        <Stem p0={[176, 142]} c={[172, 106]} p1={[188, 62]} n={6} l={20} spread={52} from={0.18} taper={0.35} />
        <path d="M160 142H206" />
      </>
    ),
  },
  /** Simulador de examen: tablilla con casillas marcadas y una ramita. */
  clipboard: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={104} cy={94} rx={66} ry={46} tone="lavender" seed={0.4} />
        <Blob cx={192} cy={56} rx={34} ry={30} tone="peach" seed={2.0} />
        <path d="M62 22H146V146H62Z" />
        <path d="M86 14H122V30H86Z" />
        <path d="M76 52H88V64H76ZM78 58L82 62L90 50M98 58H132M76 80H88V92H76ZM78 86L82 90L90 78M98 86H128M76 108H88V120H76ZM98 114H124" />
        <Stem p0={[180, 146]} c={[176, 104]} p1={[194, 56]} n={6} l={20} spread={50} from={0.18} taper={0.35} />
        <path d="M164 146H212" />
      </>
    ),
  },
  /** Cuaderno de errores: hoja con una cruz y una tilde, y un lápiz. */
  errata: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={108} cy={92} rx={70} ry={46} tone="peach" seed={1.1} />
        <Blob cx={186} cy={110} rx={36} ry={28} tone="yellow" seed={2.3} />
        <path d="M60 20H150V140H60Z" />
        <path d="M74 44H118M74 60H136M74 92H112M74 108H130" />
        <path d="M126 38L138 50M138 38L126 50M120 96L126 102L138 88" />
        <path d="M170 34L204 118L196 122L162 38ZM162 38L164 24L170 34M196 122L202 130L204 118" />
        <Leaf x={150} y={140} a={-150} l={20} />
      </>
    ),
  },
  /** Método Feynman: globo de diálogo con un brote. */
  bubble: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={112} cy={84} rx={74} ry={48} tone="sage" seed={0.8} />
        <Blob cx={196} cy={112} rx={30} ry={26} tone="yellow" seed={1.6} />
        <path d="M60 24H168C178 24 184 30 184 40V96C184 106 178 112 168 112H104L80 134L84 112H60C50 112 44 106 44 96V40C44 30 50 24 60 24Z" />
        <path d="M114 100C114 84 112 72 116 56" />
        <Leaf x={116} y={62} a={-32} l={26} />
        <Leaf x={114} y={72} a={-164} l={22} />
        <path d="M84 100H144" />
      </>
    ),
  },
  /** Tutor socrático: dos globos de diálogo y una hoja. */
  bubbles: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={96} cy={74} rx={66} ry={44} tone="lavender" seed={2.4} />
        <Blob cx={172} cy={112} rx={44} ry={30} tone="sage" seed={0.6} />
        <path d="M44 22H132C140 22 146 28 146 36V78C146 86 140 92 132 92H82L64 108L66 92H44C36 92 30 86 30 78V36C30 28 36 22 44 22Z" />
        <path d="M66 58H70M86 58H90M106 58H110" />
        <path d="M200 82H138C130 82 124 88 124 96V122C124 130 130 136 138 136H176L192 148L190 136H200C208 136 214 130 214 122V96C214 88 208 82 200 82Z" />
        <Leaf x={150} y={118} a={-20} l={40} w={0.32} />
      </>
    ),
  },
  /** Animaciones: un ciclo de flechas alrededor de una plántula. */
  cycle: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={118} cy={80} rx={70} ry={52} tone="sage" seed={1.9} />
        <Blob cx={190} cy={118} rx={30} ry={24} tone="yellow" seed={0.4} />
        <path d="M68 60C80 34 108 22 134 28M170 56C180 80 172 108 150 122M96 128C72 120 58 98 60 74" />
        <path d="M126 20L136 28L126 36M176 64L170 54L160 60M106 124L94 128L98 138" />
        <path d="M118 104V80" />
        <Leaf x={118} y={84} a={-35} l={22} />
        <Leaf x={118} y={86} a={-150} l={20} />
        <path d="M100 104H136" />
      </>
    ),
  },
  /** Audio: auriculares con una ramita que se enreda. */
  headphones: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={112} cy={86} rx={72} ry={46} tone="lavender" seed={0.6} />
        <Blob cx={194} cy={50} rx={30} ry={26} tone="peach" seed={2.7} />
        <path d="M56 96C56 50 82 24 118 24C154 24 180 50 180 96" />
        <path d="M46 92H66V132H46C42 132 40 130 40 126V98C40 94 42 92 46 92ZM170 92H190C194 92 196 94 196 98V126C196 130 194 132 190 132H170Z" />
        <path d="M206 102C212 108 212 118 206 124M214 94C224 104 224 122 214 132" />
        <Stem p0={[60, 64]} c={[80, 32]} p1={[124, 28]} n={6} l={14} spread={56} from={0.12} taper={0.3} />
      </>
    ),
  },
  /** Laboratorios: matraz con una planta y un tubo de ensayo. */
  flask: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={106} cy={102} rx={66} ry={40} tone="sage" seed={2.9} />
        <Blob cx={190} cy={60} rx={32} ry={30} tone="lavender" seed={1.0} />
        <path d="M90 20H124M94 20V60L58 132C55 140 60 146 68 146H146C154 146 159 140 156 132L120 60V20" />
        <path d="M70 112C90 106 124 118 144 110" />
        <Stem p0={[107, 140]} c={[104, 100]} p1={[112, 38]} n={6} l={16} spread={52} from={0.3} taper={0.35} />
        <circle cx={88} cy={128} r={3} />
        <circle cx={130} cy={124} r={4} />
        <path d="M176 40H200M180 40V130C180 138 196 138 196 130V40M180 96H196" />
      </>
    ),
  },
  /** Plan de estudio: calendario con un día marcado y una ramita. */
  calendar: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={106} cy={88} rx={72} ry={48} tone="yellow" seed={2.1} />
        <Blob cx={194} cy={112} rx={30} ry={26} tone="peach" seed={0.5} />
        <path d="M44 28H164V140H44ZM44 54H164M72 18V38M136 18V38" />
        <path d="M60 72H72M84 72H96M108 72H120M132 72H144M60 94H72M84 94H96M132 94H144M60 116H72M84 116H96M108 116H120" />
        <circle cx={114} cy={94} r={10} />
        <Stem p0={[190, 140]} c={[186, 104]} p1={[200, 64]} n={5} l={18} spread={52} from={0.2} taper={0.35} />
        <path d="M174 140H214" />
      </>
    ),
  },
  /** Progreso: tres plantas de tamaño creciente. */
  growth: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={120} cy={104} rx={92} ry={38} tone="sage" seed={0.9} />
        <Blob cx={186} cy={46} rx={30} ry={26} tone="yellow" seed={2.5} />
        <path d="M20 140H220" />
        <path d="M54 140V126" />
        <Leaf x={54} y={128} a={-40} l={12} />
        <Leaf x={54} y={130} a={-145} l={11} />
        <path d="M112 140C112 120 110 106 114 92" />
        <Leaf x={113} y={100} a={-35} l={20} />
        <Leaf x={112} y={108} a={-150} l={18} />
        <Leaf x={112} y={122} a={-20} l={14} />
        <Stem p0={[180, 140]} c={[176, 96]} p1={[190, 40]} n={8} l={20} spread={52} from={0.15} taper={0.35} />
      </>
    ),
  },
  /** Ajustes: regadera sobre un brote. */
  can: {
    vb: '0 0 240 150',
    draw: () => (
      <>
        <Blob cx={100} cy={88} rx={70} ry={46} tone="sage" seed={1.5} />
        <Blob cx={194} cy={116} rx={32} ry={26} tone="peach" seed={0.8} />
        <path d="M50 62H126L120 126H56Z" />
        <path d="M50 74C34 74 30 92 42 102M126 76L170 46M164 40L178 52" />
        <path d="M64 62C66 44 110 44 112 62" />
        <path d="M184 60L186 66M192 66L194 72M178 70L180 76" />
        <path d="M190 140C190 124 188 112 192 100" />
        <Leaf x={191} y={106} a={-34} l={18} />
        <Leaf x={190} y={112} a={-150} l={16} />
        <path d="M172 140H210" />
      </>
    ),
  },

  /** Cabecera de Biblioteca visual: lámina fijada con cinta y una lupa. */
  board: {
    vb: '0 0 300 190',
    draw: () => (
      <>
        <Blob cx={110} cy={104} rx={86} ry={60} tone="lavender" seed={0.3} />
        <Blob cx={246} cy={124} rx={50} ry={42} tone="yellow" seed={1.9} />
        <path d="M40 30L168 14L184 168L56 184Z" />
        <path d="M30 34L54 24L58 38L34 46ZM154 10L178 4L182 18L160 24Z" />
        <path d="M134 150L162 147L164 160L136 163Z" />
        <Stem p0={[104, 160]} c={[100, 100]} p1={[118, 38]} n={7} l={26} spread={50} from={0.18} taper={0.45} />
        <circle cx={236} cy={108} r={30} />
        <path d="M214 100C216 90 224 84 232 82" />
        <path d="M257 129L284 158" />
      </>
    ),
  },

  /* ---- Unidades ---- */
  sistematica: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={62} cy={50} rx={26} ry={20} tone="lavender" seed={0.6} />
        <path d="M18 84L50 46L82 12M34 65L20 52M42 56L46 40M58 37L76 40M50 46L64 54M66 28L64 14M74 20L90 24" />
        {[[20, 52], [46, 40], [76, 40], [64, 54], [64, 14], [90, 24], [82, 12], [14, 46]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.2} />)}
        <path d="M20 52L14 46" />
      </>
    ),
  },
  hongos: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={62} cy={58} rx={26} ry={22} tone="peach" seed={1.1} />
        <path d="M8 84H92" />
        <path d="M18 40C18 18 34 8 50 8C66 8 82 18 82 40C64 44 36 44 18 40Z" />
        <path d="M42 43C42 58 40 72 38 84M58 43C58 58 60 72 62 84" />
        <path d="M30 41L30 44M38 42L37 46M62 42L63 46M70 41L70 44" />
        <path d="M72 70C72 64 76 61 80 61C84 61 88 64 88 70C82 72 78 72 72 70ZM78 71V84M82 71V84" />
      </>
    ),
  },
  algas: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={50} cy={58} rx={32} ry={24} tone="sage" seed={2.2} />
        <path d="M10 86H90" />
        <path d="M24 86C20 66 26 50 20 30C30 46 30 66 30 86" />
        <path d="M38 86C34 60 42 38 36 12C48 34 46 62 46 86" />
        <path d="M52 86C50 64 58 44 56 22C64 42 62 66 60 86" />
        <path d="M66 86C66 70 72 56 76 40C78 58 74 72 74 86" />
        <path d="M80 86C80 76 84 68 88 60C88 72 86 80 86 86" />
      </>
    ),
  },
  briofitas: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={40} cy={66} rx={30} ry={14} tone="yellow" seed={0.4} />
        <path d="M8 84L12 76L15 84L19 75L22 84L26 76L29 84L33 74L36 84L40 76L43 84L47 75L50 84L54 76L57 84L61 74L64 84L68 76L71 84L75 75L78 84L82 76L85 84L89 77L92 84" />
        <path d="M30 76C30 56 28 36 32 18M50 76C50 52 52 32 50 12M68 76C68 58 70 40 74 24" />
        <ellipse cx={32} cy={13} rx={3.5} ry={5.5} />
        <ellipse cx={50} cy={7} rx={3.5} ry={5.5} />
        <ellipse cx={75} cy={19} rx={3.5} ry={5.5} transform="rotate(14 75 19)" />
      </>
    ),
  },
  pteridofitas: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={66} cy={50} rx={26} ry={22} tone="sage" seed={1.5} />
        <Stem p0={[18, 88]} c={[42, 50]} p1={[90, 8]} n={13} l={16} spread={60} from={0.14} taper={0.7} pairs w={0.3} rib={false} />
      </>
    ),
  },
  gimnospermas: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={64} cy={56} rx={24} ry={24} tone="peach" seed={0.9} />
        <path d="M50 4C50 8 49 10 48 14" />
        <path d="M48 14C30 14 24 34 26 52C28 72 40 86 50 86C60 86 72 72 74 52C76 34 68 14 48 14Z" />
        <path d={coneScales()} />
      </>
    ),
  },
  angiospermas: {
    vb: '0 0 100 90',
    draw: () => (
      <>
        <Blob cx={40} cy={44} rx={30} ry={22} tone="lavender" seed={2.6} />
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} transform={`translate(48 34) rotate(${a - 90})`} d="M5 0C8 -10 18 -12 24 -4C26 0 26 0 24 4C18 12 8 10 5 0Z" />
        ))}
        <circle cx={48} cy={34} r={5} />
        <path d="M51 39C56 50 64 62 78 86" />
        <Leaf x={66} y={64} a={-40} l={18} />
      </>
    ),
  },
};

export type IllustrationName = keyof typeof ART;

export function Illustration({ name, label, class: cls }: { name: IllustrationName | string; label?: string; class?: string }) {
  const art = ART[name];
  if (!art) return null;
  return (
    <svg
      class={`illo illo-${name}${cls ? ' ' + cls : ''}`}
      viewBox={art.vb}
      preserveAspectRatio="xMidYMid meet"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true', focusable: 'false' })}
    >
      {art.draw()}
    </svg>
  );
}

/** Dibujo asociado a cada unidad del programa. */
export const UNIT_ART: Record<string, IllustrationName> = {
  sistematica: 'sistematica',
  hongos: 'hongos',
  algas: 'algas',
  briofitas: 'briofitas',
  pteridofitas: 'pteridofitas',
  gimnospermas: 'gimnospermas',
  angiospermas: 'angiospermas',
};
