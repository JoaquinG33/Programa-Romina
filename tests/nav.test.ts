// Arquitectura de navegación: cada ruta de la app pertenece a una categoría del menú
// y cada enlace del menú apunta a una ruta que existe.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { NAV, activeLeaf } from '../src/ui/nav';

const app = readFileSync('src/ui/App.tsx', 'utf8');
// Rutas que resuelve el conmutador de vistas de App.tsx («case 'x':»).
const ROUTES = [...app.matchAll(/case '([^']*)':/g)].map((m) => m[1]);
// La búsqueda vive en la barra superior, no en una categoría.
const OUTSIDE_NAV = new Set(['buscar']);

const partsOf = (href: string) => href.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);

describe('navegación', () => {
  it('reconoce las rutas del conmutador de vistas', () => {
    expect(ROUTES.length).toBeGreaterThan(20);
  });

  it('cada ruta (salvo la búsqueda) activa una categoría y una subsección', () => {
    for (const r of ROUTES) {
      if (OUTSIDE_NAV.has(r)) continue;
      const { section, leaf } = activeLeaf(r ? [r] : []);
      expect(section, `ruta «${r}» sin categoría`).not.toBeNull();
      expect(leaf, `ruta «${r}» sin subsección`).not.toBeNull();
    }
  });

  it('las subrutas de Ajustes marcan su propia subsección', () => {
    expect(activeLeaf(['ajustes', 'datos']).leaf?.href).toBe('#/ajustes/datos');
    expect(activeLeaf(['ajustes', 'ia']).leaf?.href).toBe('#/ajustes/ia');
    expect(activeLeaf(['ajustes']).leaf?.href).toBe('#/ajustes');
    expect(activeLeaf(['concepto', 'x']).section?.id).toBe('temario');
    expect(activeLeaf(['lab', 'x']).section?.id).toBe('recursos');
  });

  it('cada enlace del menú apunta a una ruta existente y se marca a sí mismo como actual', () => {
    for (const s of NAV) {
      for (const c of [{ href: s.href }, ...s.children]) {
        const p = partsOf(c.href);
        expect(ROUTES, c.href).toContain(p[0] ?? '');
        expect(activeLeaf(p).section?.id, c.href).toBe(s.id);
      }
    }
  });

  it('no quedan enlaces con ancla dentro de la ruta (p. ej. «#/ajustes#ia»), que el enrutador no resuelve', () => {
    const files = readdirSync('src/ui/views').map((f) => `src/ui/views/${f}`).concat(['src/ui/App.tsx', 'src/ui/components/common.tsx']);
    for (const f of files) {
      if (!f.endsWith('.tsx')) continue;
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/["'`]#\/[a-z/-]*#[a-z]/);
    }
  });
});
