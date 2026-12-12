// Arquitectura de información: seis categorías de primer nivel y sus subsecciones.
// La barra lateral muestra solo las categorías; las subsecciones aparecen en contexto
// (expandidas bajo la categoría activa o como pestañas en pantallas angostas).

export interface NavLeaf {
  href: string;
  label: string;
  /** Primer segmento de ruta (y opcionalmente el segundo, «ajustes/datos») que activa este enlace. */
  match: string[];
}
export interface NavSection {
  id: string;
  label: string;
  icon: string;
  href: string;
  children: NavLeaf[];
  /** Separada visualmente del resto (Ajustes). */
  footer?: boolean;
}

export const NAV: NavSection[] = [
  { id: 'inicio', label: 'Inicio', icon: 'home', href: '#/', children: [{ href: '#/', label: 'Inicio', match: [''] }] },
  {
    id: 'estudio',
    label: 'Material de estudio',
    icon: 'bookOpen',
    href: '#/estudio',
    children: [{ href: '#/estudio', label: 'Material de estudio', match: ['estudio'] }],
  },
  {
    id: 'temario',
    label: 'Temario',
    icon: 'book',
    href: '#/biblioteca',
    children: [
      { href: '#/biblioteca', label: 'Unidades', match: ['biblioteca', 'unidad', 'concepto'] },
      { href: '#/mapa', label: 'Mapa de conocimiento', match: ['mapa'] },
      { href: '#/glosario', label: 'Glosario', match: ['glosario'] },
    ],
  },
  {
    id: 'practica',
    label: 'Práctica',
    icon: 'target',
    href: '#/practica',
    children: [
      { href: '#/practica', label: 'Cuestionarios', match: ['practica'] },
      { href: '#/tarjetas', label: 'Tarjetas', match: ['tarjetas'] },
      { href: '#/repaso', label: 'Repaso rápido', match: ['repaso'] },
      { href: '#/examen', label: 'Simulador de examen', match: ['examen'] },
      { href: '#/errores', label: 'Cuaderno de errores', match: ['errores'] },
      { href: '#/feynman', label: 'Método Feynman', match: ['feynman'] },
      { href: '#/tutor', label: 'Tutor socrático', match: ['tutor'] },
    ],
  },
  {
    id: 'recursos',
    label: 'Recursos',
    icon: 'layers',
    href: '#/visuales',
    children: [
      { href: '#/visuales', label: 'Biblioteca visual', match: ['visuales', 'visual'] },
      { href: '#/animaciones', label: 'Animaciones', match: ['animaciones', 'animacion'] },
      { href: '#/audio', label: 'Audio', match: ['audio'] },
      { href: '#/laboratorios', label: 'Laboratorios', match: ['laboratorios', 'lab'] },
    ],
  },
  {
    id: 'organizar',
    label: 'Organizar',
    icon: 'calendar',
    href: '#/plan',
    children: [
      { href: '#/plan', label: 'Plan de estudio', match: ['plan'] },
      { href: '#/progreso', label: 'Progreso', match: ['progreso'] },
    ],
  },
  {
    id: 'ajustes',
    label: 'Ajustes',
    icon: 'settings',
    href: '#/ajustes',
    footer: true,
    children: [
      { href: '#/ajustes', label: 'Preferencias', match: ['ajustes'] },
      { href: '#/ajustes/ia', label: 'Funciones con IA', match: ['ajustes/ia'] },
      { href: '#/ajustes/datos', label: 'Datos y respaldo', match: ['ajustes/datos'] },
      { href: '#/fuentes', label: 'Fuentes y rigor', match: ['fuentes'] },
    ],
  },
];

/** Clave de coincidencia de una ruta: «ajustes/datos» para subrutas de Ajustes, el primer segmento en el resto. */
function key(parts: string[]): string[] {
  const a = parts[0] ?? '';
  return parts[1] && a === 'ajustes' ? [`${a}/${parts[1]}`, a] : [a];
}

export function activeLeaf(parts: string[]): { section: NavSection | null; leaf: NavLeaf | null } {
  for (const k of key(parts)) {
    for (const s of NAV) {
      const leaf = s.children.find((c) => c.match.includes(k));
      if (leaf) return { section: s, leaf };
    }
  }
  return { section: null, leaf: null };
}
