// Service worker mínimo para uso sin conexión.
// Estrategia: los recursos del propio sitio se sirven desde la caché y se actualizan en segundo plano
// (stale-while-revalidate). Las peticiones a otros orígenes (p. ej. la API de Claude) NUNCA se cachean.
const CACHE = 'suite-estudio-v4';

self.addEventListener('install', (e) => {
  // Precarga todo el build (lista generada por vite.config.ts → precache.json): así la app completa,
  // incluidas las vistas que se cargan de forma diferida, funciona sin conexión desde la primera visita.
  // El texto de las fuentes (sources/*.json) se cachea recién cuando se consulta.
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const files = await (await fetch('./precache.json', { cache: 'no-store' })).json();
      await cache.addAll(['./', ...files]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // ignoreVary: los servidores estáticos suelen responder «Vary: Origin» y los scripts de módulo envían Origin.
      const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate', ignoreVary: true });
      const net = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit ?? (req.mode === 'navigate' ? cache.match('./', { ignoreVary: true }) : Response.error()));
      return hit ?? net;
    }),
  );
});
