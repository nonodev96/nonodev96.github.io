/**
 * Service worker: las herramientas funcionan sin conexión. scripts/offline.mjs lo
 * copia a la web y rellena las constantes. Con conexión, las páginas se piden
 * siempre a la red, así que los cambios se ven igual que sin él.
 *
 *  - Al instalarse guarda lo necesario para arrancar la web y las herramientas
 *    ligeras (Pomodoro, QR, contraseñas, contraste y codificador).
 *  - Lo demás se guarda al usarlo.
 *  - Con la web instalada como app, OfflineService pide guardarlo todo.
 */
// biome-ignore lint/correctness/noUnusedVariables: al cambiar, el navegador instala el nuevo.
const VERSION = '__VERSION__';
const SHELL = '/404.html';
/** Lo que se guarda al instalarse. */
const CORE = [
  /* __CORE__ */
];
/** El resto de lo que usan los editores de PDF, imágenes y vídeo, y Code Studio. */
const TOOLS = [
  /* __TOOLS__ */
];
/** Primera carpeta de las páginas de esta web. El dominio tiene más proyectos. */
const SECTIONS = new Set([
  /* __SECTIONS__ */
]);

/**
 * Al cambiar de versión se borra lo demás: las páginas guardadas piden archivos
 * de la versión con la que se compilaron.
 */
const KEPT = new Set([...CORE, ...TOOLS]);
const CACHE = 'nn-web';
/** La conexión puede estar y no responder: pasado esto se usa lo guardado. */
const TIMEOUT_MS = 4000;

const isBuildFile = (path) => /^\/[^/]+-[\w-]{8}\.(js|css)$/.test(path);
const isPage = (path) => SECTIONS.has(path.split('/')[1]);

async function save(files) {
  const cache = await caches.open(CACHE);
  for (const file of files) {
    // Los que llevan hash en el nombre no cambian nunca.
    if (isBuildFile(file) && (await cache.match(file))) continue;
    await cache.add(new Request(file, { cache: 'no-cache' }));
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(save(CORE).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        for (const request of await cache.keys()) {
          const { pathname } = new URL(request.url);
          if (pathname.startsWith('/assets/') || KEPT.has(pathname)) continue;
          await cache.delete(request);
        }
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'save-all') event.waitUntil(save(TOOLS).catch(() => {}));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (isPage(url.pathname)) event.respondWith(page(event, url));
  } else if (isBuildFile(url.pathname)) {
    event.respondWith(cacheFirst(event));
  } else if (
    url.pathname.startsWith('/assets/') ||
    ['/prism.js', '/monaco.css'].includes(url.pathname)
  ) {
    event.respondWith(networkFirst(event, request));
  }
});

/** Una página: la de la red, la guardada o, si no hay, la web sin pre-renderizar. */
async function page(event, url) {
  const key = url.origin + url.pathname;
  try {
    return await networkFirst(event, key, event.request);
  } catch (error) {
    const shell = await caches.match(SHELL);
    if (shell) return shell;
    throw error;
  }
}

async function cacheFirst(event) {
  const saved = await caches.match(event.request);
  return saved ?? fetchAndSave(event, event.request, event.request);
}

async function networkFirst(event, key, request = key) {
  const network = fetchAndSave(event, key, request);
  // Si se responde con lo guardado, lo nuevo se termina de guardar igual.
  event.waitUntil(network.catch(() => {}));
  const saved = await caches.match(key);
  if (!saved) return network;
  const late = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS, saved));
  return Promise.race([network.catch(() => saved), late]);
}

async function fetchAndSave(event, key, request) {
  const response = await fetch(request);
  // Una respuesta parcial o con error no sirve para la próxima vez.
  if (response.status === 200 && !response.redirected) {
    const copy = response.clone();
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) => cache.put(key, copy))
        // Sin espacio en el disco, la página se ve igual.
        .catch(() => {})
    );
  }
  return response;
}
