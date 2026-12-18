import { render } from 'preact';
import { App, boot } from './ui/App';
import { app, applyPrefs } from './ui/state';
import '@fontsource-variable/onest/index.css';
import '@fontsource-variable/source-serif-4/index.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/core.css';
import './styles/components.css';
import './styles/viz.css';

render(<App />, document.getElementById('app')!);
boot();

// Cambios del tema del sistema mientras la app está abierta
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyPrefs(app.data.prefs));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => applyPrefs(app.data.prefs));

// Uso sin conexión: solo en el build de producción servido por http(s) (en desarrollo interferiría con la recarga en caliente).
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('No se pudo registrar el modo sin conexión:', err));
}
