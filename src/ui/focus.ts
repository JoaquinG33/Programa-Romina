import { useEffect } from 'preact/hooks';

/** Modo inmersivo automático: mientras una actividad cronometrada está en curso (p. ej. un simulacro),
 *  la interfaz oculta la navegación y los accesos secundarios. Al terminar se restaura sola. */
export function useImmersive(on: boolean) {
  useEffect(() => {
    if (!on || typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.immersive = '1';
    return () => {
      delete root.dataset.immersive;
    };
  }, [on]);
}
