/**
 * Comprueba el SEO de la web ya compilada, leyendo solo sus archivos: metadatos,
 * canónicas, hreflang, datos estructurados, sitemap, robots.txt, enlaces internos
 * e imágenes. Falla si encuentra algún error.
 *
 * Uso: node scripts/seo-check.mjs [carpeta]  (por defecto, dist/nonodev96/browser)
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { glob, readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parse } from 'parse5';

const ROOT = process.argv[2] ?? 'dist/nonodev96/browser';
const SITE_URL = 'https://nonodev96.github.io';

/** Otros repositorios publicados bajo el mismo dominio: no están en esta carpeta. */
const OTHER_SITES = [
  '/arbol-genealogico/',
  '/THUMDER/',
  '/clone-hero-godot/',
  '/handsign-multilingual/',
  '/fastapi-alcazaba/'
];

const TITLE = { min: 15, max: 75 };
const DESCRIPTION = { min: 70, max: 175 };
/** Palabras visibles por debajo de las que una página parece vacía. */
const MIN_WORDS = 50;

const errors = [];
const fail = (path, message) => errors.push(`${path}: ${message}`);

/* ------------------------------------------------------------------ lectura */

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}

const textOf = (node) =>
  [...walk(node)].map((n) => (n.nodeName === '#text' ? n.value : '')).join('');

/** Palabras de la página, sin código de scripts, estilos ni dibujos. */
function countWords(node) {
  if (
    ['script', 'style', 'svg', 'head', 'nav', 'footer'].includes(node.nodeName)
  )
    return 0;
  if (node.nodeName === '#text')
    return node.value.split(/\s+/).filter(Boolean).length;
  return (node.childNodes ?? []).reduce(
    (sum, child) => sum + countWords(child),
    0
  );
}

async function readPage(file) {
  const path = `/${dirname(file)}/`.replace('/./', '/');
  const document = parse(await readFile(join(ROOT, file), 'utf8'));
  const nodes = [...walk(document)];
  const tags = (name) => nodes.filter((n) => n.nodeName === name);
  const metas = new Map(
    tags('meta').map((m) => [
      attr(m, 'name') ?? attr(m, 'property') ?? attr(m, 'http-equiv'),
      attr(m, 'content')
    ])
  );
  const links = tags('link');
  return {
    path,
    metas,
    tags,
    lang: attr(tags('html')[0], 'lang'),
    // El <title> de un SVG no cuenta.
    title: textOf(
      tags('title').find((t) => t.parentNode.nodeName === 'head') ?? {}
    ).trim(),
    canonical: links
      .filter((l) => attr(l, 'rel') === 'canonical')
      .map((l) => attr(l, 'href')),
    alternates: new Map(
      links
        .filter((l) => attr(l, 'hreflang'))
        .map((l) => [attr(l, 'hreflang'), attr(l, 'href')])
    ),
    ids: new Set(nodes.map((n) => attr(n, 'id')).filter(Boolean)),
    words: countWords(document),
    jsonLd: tags('script')
      .filter((s) => attr(s, 'type') === 'application/ld+json')
      .map(textOf)
  };
}

const pages = new Map();
const redirects = new Map();
for await (const file of glob('**/index.html', { cwd: ROOT })) {
  const page = await readPage(file);
  const target = page.metas.get('refresh');
  if (target) redirects.set(page.path, target.split('url=')[1]);
  else pages.set(page.path, page);
}

const pathOf = (url) => decodeURI(new URL(url, SITE_URL).pathname);
const urlOf = (path) => encodeURI(SITE_URL + path);

/* ----------------------------------------------------------------- por página */

const unique = { title: new Map(), description: new Map() };
/** Páginas que no se han traducido: su canónica es la española. */
const duplicates = new Set();

for (const page of pages.values()) {
  const { path, metas } = page;
  const description = metas.get('description') ?? '';

  if (page.lang !== (path.startsWith('/en/') ? 'en' : 'es'))
    fail(path, `lang="${page.lang}"`);

  if (page.canonical.length !== 1)
    fail(path, `${page.canonical.length} canónicas`);
  else if (page.canonical[0] !== urlOf(path)) {
    const target = pages.get(pathOf(page.canonical[0]));
    if (
      !path.startsWith('/en/') ||
      !target ||
      target.canonical[0] !== page.canonical[0]
    ) {
      fail(path, `canónica incorrecta: ${page.canonical[0]}`);
    }
    duplicates.add(path);
  }

  for (const [key, text, { min, max }] of [
    ['title', page.title, TITLE],
    ['description', description, DESCRIPTION]
  ]) {
    if (text.length < min || text.length > max) {
      fail(
        path,
        `${key} de ${text.length} caracteres (entre ${min} y ${max}): ${text}`
      );
    }
    if (duplicates.has(path)) continue;
    const other = unique[key].get(text);
    if (other) fail(path, `mismo ${key} que ${other}`);
    unique[key].set(text, path);
  }

  if (/noindex/.test(metas.get('robots') ?? ''))
    fail(path, 'noindex en una página pública');

  for (const key of [
    'og:title',
    'og:description',
    'og:url',
    'og:type',
    'og:image',
    'og:locale',
    'twitter:card'
  ]) {
    if (!metas.get(key)) fail(path, `falta ${key}`);
  }
  if (metas.get('og:url') !== page.canonical[0])
    fail(path, 'og:url no coincide con la canónica');
  if (
    metas.get('og:image') &&
    !existsSync(join(ROOT, pathOf(metas.get('og:image'))))
  ) {
    fail(path, `no existe la imagen ${metas.get('og:image')}`);
  }

  const h1 = page.tags('h1');
  if (h1.length !== 1) fail(path, `${h1.length} etiquetas h1`);
  if (page.words < MIN_WORDS)
    fail(path, `solo ${page.words} palabras en el HTML`);

  // Las dos versiones de una página tienen que apuntarse la una a la otra.
  for (const [lang, href] of page.alternates) {
    const other = pages.get(pathOf(href));
    if (!other)
      fail(path, `hreflang ${lang} a una página que no existe: ${href}`);
    else if (other.alternates.get(page.lang) !== urlOf(path))
      fail(path, `hreflang ${lang} sin vuelta: ${href}`);
  }

  checkJsonLd(page);

  for (const img of page.tags('img')) {
    const src = attr(img, 'src') ?? '';
    if (attr(img, 'alt') === undefined) fail(path, `imagen sin alt: ${src}`);
    if (
      src.startsWith('/assets/') &&
      !(attr(img, 'width') && attr(img, 'height'))
    ) {
      fail(path, `imagen sin width y height: ${src}`);
    }
  }

  for (const link of page.tags('a')) await checkLink(page, attr(link, 'href'));
}

/** Propiedades imprescindibles de cada tipo. */
function checkJsonLd({ path, jsonLd, canonical, title }) {
  const required = {
    WebSite: ['name', 'url'],
    WebPage: ['name', 'description', 'url', 'inLanguage'],
    ProfilePage: ['url', 'mainEntity'],
    BlogPosting: [
      'headline',
      'image',
      'datePublished',
      'dateModified',
      'author',
      'url'
    ],
    WebApplication: [
      'name',
      'description',
      'url',
      'inLanguage',
      'applicationCategory',
      'operatingSystem',
      'offers'
    ],
    BreadcrumbList: ['itemListElement']
  };
  if (jsonLd.length !== 1)
    return fail(path, `${jsonLd.length} bloques JSON-LD`);
  let data;
  try {
    data = JSON.parse(jsonLd[0]);
  } catch (error) {
    return fail(path, `JSON-LD roto: ${error.message}`);
  }
  if (data['@context'] !== 'https://schema.org')
    fail(path, 'JSON-LD sin @context');
  const nodes = data['@graph'] ?? [];
  for (const node of nodes) {
    const keys = required[node['@type']];
    if (!keys) fail(path, `tipo de JSON-LD sin comprobar: ${node['@type']}`);
    for (const key of keys ?? []) {
      if (!node[key]) fail(path, `${node['@type']} sin ${key}`);
    }
  }
  const main = nodes[0] ?? {};
  if (main.url !== canonical[0])
    fail(path, 'la url del JSON-LD no es la canónica');
  if (main.headline && !title.startsWith(main.headline))
    fail(path, 'el headline no es el título');
  for (const { position, name, item } of nodes.find(
    (n) => n['@type'] === 'BreadcrumbList'
  )?.itemListElement ?? []) {
    if (!position || !name || !pages.has(pathOf(item)))
      fail(path, `miga de pan incorrecta: ${name} ${item}`);
  }
  for (const [, url] of jsonLd[0].matchAll(
    /"(?:url|item|image|mainEntityOfPage)":"([^"]*)"/g
  )) {
    if (!url.startsWith('https://'))
      fail(path, `URL relativa en el JSON-LD: ${url}`);
  }
}

async function checkLink(page, href) {
  if (!href) return fail(page.path, 'enlace sin href');
  // Un # a secas se resuelve contra <base href="/">, no contra la página.
  const url = new URL(href, `${SITE_URL}/`);
  if (url.origin !== SITE_URL) return;
  const path = decodeURI(url.pathname);
  if (OTHER_SITES.some((site) => path.startsWith(site))) return;
  const target = pages.get(path);
  if (target) {
    const id = decodeURIComponent(url.hash.slice(1));
    if (id && !target.ids.has(id))
      fail(page.path, `enlace a un ancla que no existe: ${href}`);
    return;
  }
  if (redirects.has(path) || pages.has(`${path}/`)) {
    return fail(page.path, `enlace que pasa por una redirección: ${href}`);
  }
  const file = await stat(join(ROOT, path)).catch(() => null);
  if (!file?.isFile()) fail(page.path, `enlace roto: ${href}`);
}

/* ------------------------------------------------- sitemap, robots, 404 y demás */

for (const [path, url] of redirects) {
  if (!pages.has(pathOf(url)))
    fail(path, `redirige a una página que no existe: ${url}`);
}

const sitemap = await readFile(join(ROOT, 'sitemap.xml'), 'utf8');
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  ([, url]) => url
);
const expected = [...pages.keys()]
  .filter((path) => !duplicates.has(path))
  .map(urlOf);
for (const url of listed)
  if (!expected.includes(url)) fail('/sitemap.xml', `sobra ${url}`);
for (const url of expected)
  if (!listed.includes(url)) fail('/sitemap.xml', `falta ${url}`);
if (new Set(listed).size !== listed.length)
  fail('/sitemap.xml', 'direcciones repetidas');
for (const [, date] of sitemap.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)) {
  if (!(Date.parse(date) <= Date.now() + 864e5))
    fail('/sitemap.xml', `lastmod incorrecto: ${date}`);
}

const robots = await readFile(join(ROOT, 'robots.txt'), 'utf8');
if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`))
  fail('/robots.txt', 'no enlaza el sitemap');
if (!/^Content-Signal: \S/m.test(robots))
  fail('/robots.txt', 'sin Content-Signal');
if (/^Disallow:\s*\/\s*$/m.test(robots))
  fail('/robots.txt', 'bloquea toda la web');

if (
  !/<meta name="robots" content="noindex">/.test(
    await readFile(join(ROOT, '404.html'), 'utf8')
  )
) {
  fail('/404.html', 'sin noindex');
}

/* ------------------------------------------- archivos para agentes y seguridad */

const publicFile = (url) => existsSync(join(ROOT, pathOf(url)));
const llms = await readFile(join(ROOT, 'llms.txt'), 'utf8');
if (!llms.startsWith('# ')) fail('/llms.txt', 'no empieza por un H1');
const indexed = [...llms.matchAll(/^- \[.+?\]\((\S+?)\): \S/gm)].map(
  ([, url]) => url
);
for (const url of expected)
  if (!indexed.includes(url)) fail('/llms.txt', `falta ${url}`);
for (const url of indexed)
  if (!expected.includes(url)) fail('/llms.txt', `sobra ${url}`);

for (const name of ['ai-catalog', 'ard']) {
  const path = `/.well-known/${name}.json`;
  const { entries } = JSON.parse(await readFile(join(ROOT, path), 'utf8'));
  for (const { url } of entries)
    if (!publicFile(url)) fail(path, `no existe ${url}`);
}
const skillIndex = '/.well-known/agent-skills/index.json';
for (const { url, digest } of JSON.parse(
  await readFile(join(ROOT, skillIndex), 'utf8')
).skills) {
  const skill = await readFile(join(ROOT, url)).catch(() => '');
  const hash = createHash('sha256').update(skill).digest('hex');
  if (digest !== `sha256:${hash}`)
    fail(skillIndex, `la huella no es la de ${url}`);
}

for (const lang of ['es', 'en']) {
  const file = `search-${lang}.json`;
  const found = JSON.parse(await readFile(join(ROOT, file), 'utf8'));
  for (const { path, text } of found)
    if (!pages.has(`${path}/`.replace('//', '/')) || !text)
      fail(`/${file}`, `página vacía: ${path}`);
}
for (const path of pages.keys()) {
  if (/^(\/en)?\/blog\/./.test(path) && !publicFile(`${path}index.md`))
    fail(path, 'sin copia en Markdown');
}

for (const { path, metas } of pages.values()) {
  if (!metas.get('Content-Security-Policy')?.includes("'strict-dynamic'"))
    fail(path, 'sin CSP');
}

/* -------------------------------------------------------------------- informe */

if (errors.length) {
  console.error(
    `seo-check: ${errors.length} errores\n- ${errors.join('\n- ')}`
  );
  process.exit(1);
}
console.log(
  `seo-check: ${pages.size} páginas, ${redirects.size} redirecciones y ${listed.length} direcciones en el sitemap, sin errores`
);
