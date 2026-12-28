/**
 * Escribe /sw.js, el service worker que hace que las herramientas funcionen sin
 * conexión, a partir de scripts/sw.js. Averigua qué archivos necesita cada
 * herramienta siguiendo los import desde su página ya compilada.
 */
import { createHash } from 'node:crypto';
import { glob, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), 'sw.js');
const SHELL = '404.html';

/** Las que se guardan enteras en la primera visita, por lo poco que ocupan. */
const LIGHT = [
  'pomodoro',
  'generador-qr',
  'generador-contrasenas',
  'contraste-colores',
  'codificador-base64-url'
];

/**
 * Lo que los editores y Code Studio piden desde el código. Los mapas de
 * caracteres de pdf.js, que casi ningún PDF necesita, se guardan al usarlos.
 */
const ASSETS = [
  'assets/pdfjs/pdf.worker.min.mjs',
  'assets/pdfjs/{standard_fonts,wasm}/*',
  'assets/{avif,webp,heif,tfjs}/*.{wasm,mjs}',
  'assets/models/u2netp/*',
  'assets/fonts/**/*.woff2',
  // Los colores de las capturas de código y los estilos de su editor.
  '{prism.js,monaco.css}'
];

const FILE_RE = /(?<=["'`/])[\w-]+-[\w-]{8}\.(?:js|css)(?=["'`])/g;
/** Los import que se cargan siempre, no los de import(). */
const STATIC_RE = /(?:from|import)\s*["']\.\/([\w-]+-[\w-]{8}\.js)["']/g;

/** Todos los archivos que puede pedir una página. */
async function filesOf(root, page) {
  const html = await readFile(join(root, page), 'utf8');
  const found = new Set();
  const queue = html.match(FILE_RE) ?? [];
  while (queue.length) {
    const file = queue.pop();
    if (found.has(file)) continue;
    const code = await readFile(join(root, file), 'utf8').catch(() => null);
    if (code === null) continue;
    found.add(file);
    // main importa bajo demanda todas las páginas: de ahí solo sigue lo fijo.
    const imports = file.startsWith('main-')
      ? [...code.matchAll(STATIC_RE)].map(([, name]) => name)
      : (code.match(FILE_RE) ?? []);
    queue.push(...imports);
  }
  return found;
}

/** `routes`: las páginas del sitemap, sin la barra final. Devuelve cuántos archivos guarda. */
export async function writeServiceWorker(root, routes) {
  const collect = async (pages) => {
    const sets = await Promise.all(pages.map((page) => filesOf(root, page)));
    return new Set(sets.flatMap((set) => [...set]));
  };
  // Las páginas en inglés usan los mismos archivos.
  const tools = routes.filter((route) => /^\/herramientas(\/|$)/.test(route));
  const isLight = (route) =>
    route === '/herramientas' || LIGHT.includes(route.split('/')[2]);
  const pageOf = (route) => join(route, 'index.html');

  const core = await collect([SHELL, ...tools.filter(isLight).map(pageOf)]);
  const all = await collect(tools.map(pageOf));
  const assets = [];
  for (const pattern of ASSETS) {
    const files = await Array.fromAsync(glob(pattern, { cwd: root }));
    if (!files.length)
      throw new Error(`offline: no hay archivos en ${pattern}`);
    assets.push(...files);
  }
  const toUrls = (files) =>
    [...files].map((file) => encodeURI(`/${file}`)).sort();
  const values = {
    CORE: toUrls([SHELL, ...core]),
    TOOLS: toUrls([...[...all].filter((file) => !core.has(file)), ...assets]),
    SECTIONS: [
      ...new Set(routes.map((route) => encodeURI(route).split('/')[1]))
    ].sort()
  };
  // La versión cambia con cualquier archivo, también con el HTML de arranque.
  const version = createHash('sha256')
    .update(JSON.stringify(values))
    .update(await readFile(join(root, SHELL)))
    .digest('hex')
    .slice(0, 12);
  let code = (await readFile(TEMPLATE, 'utf8')).replace('__VERSION__', version);
  for (const [name, list] of Object.entries(values)) {
    code = code.replace(`/* __${name}__ */`, () =>
      list.map((item) => JSON.stringify(item)).join(', ')
    );
  }
  await writeFile(join(root, 'sw.js'), code);
  return values.CORE.length + values.TOOLS.length;
}
