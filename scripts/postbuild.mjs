/**
 * Pasos tras `ng build` para la versión publicada en GitHub Pages:
 *
 *  - sitemap.xml y robots.txt, con todas las páginas pre-renderizadas.
 *  - rss.xml, con las entradas del blog en español.
 *  - og/*.png, la imagen de vista previa (Open Graph, 1200x630) de cada página
 *    y de cada entrada. SeoService (src/app/services/seo) apunta a ellas.
 *  - 404.html, la versión de la SPA sin pre-renderizar, para que las rutas que
 *    no se generan al compilar sigan funcionando.
 *
 * Uso: node scripts/postbuild.mjs  (lo lanza `pnpm run build`).
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fm from 'front-matter';
import { Resvg } from '@resvg/resvg-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist/nonodev96');
const BROWSER = join(DIST, 'browser');
const BLOG_DIR = join(ROOT, 'src/assets/blog');
const TALKS_DIR = join(ROOT, 'src/assets/talks');
const FONTS = join(ROOT, 'src/assets/fonts/DM_Mono');

const SITE_URL = 'https://nonodev96.github.io';
const AUTHOR = 'Antonio Mudarra Machuca';
const HANDLE = 'nonodev96';

/** Igual que absoluteUrl() de SeoService: GitHub Pages sirve las carpetas con barra final. */
const pageUrl = (path) =>
  path === '/' ? `${SITE_URL}/` : encodeURI(`${SITE_URL}${path.replace(/\/+$/, '')}/`);

/** Igual que ogImagePath() de SeoService. */
const ogFile = (path) => `og/${path.replace(/^\/+|\/+$/g, '') || 'home'}.png`;

/** Texto de la imagen de vista previa de las páginas que no son entradas. */
const PAGES = {
  '/': { eyebrow: 'Portfolio', title: 'Ingeniero de Software Full-Stack, Cloud & IA' },
  '/proyectos': { eyebrow: '01 Proyectos', title: 'Proyectos' },
  '/charlas': { eyebrow: '02 Charlas', title: 'Charlas y talleres' },
  '/blog': { eyebrow: '03 Blog', title: 'Notas sobre IA, seguridad y desarrollo' },
  '/premios': { eyebrow: '04 Premios', title: 'Premios y reconocimientos' },
  '/cv': { eyebrow: '05 CV', title: 'Curriculum vitae' },
  '/herramientas': { eyebrow: '06 Herramientas', title: 'Herramientas' },
  '/herramientas/pomodoro': { eyebrow: 'Herramientas', title: 'Temporizador Pomodoro' },
  '/herramientas/generador-qr': { eyebrow: 'Herramientas', title: 'Generador de códigos QR' },
  '/herramientas/generador-contrasenas': { eyebrow: 'Herramientas', title: 'Generador de contraseñas' },
  '/herramientas/contraste-colores': { eyebrow: 'Herramientas', title: 'Contraste de colores' },
  '/herramientas/codificador-base64-url': { eyebrow: 'Herramientas', title: 'Codificador, cifrados y hashes' },
  '/herramientas/editor-pdf': { eyebrow: 'Herramientas', title: 'Editor de PDF' },
  '/herramientas/editor-imagenes': { eyebrow: 'Herramientas', title: 'Editor de imágenes' },
  '/en': { eyebrow: 'Portfolio', title: 'Full-Stack, Cloud & AI Software Engineer' },
  '/en/projects': { eyebrow: '01 Projects', title: 'Projects' },
  '/en/talks': { eyebrow: '02 Talks', title: 'Talks and workshops' },
  '/en/blog': { eyebrow: '03 Blog', title: 'Notes on AI, security and development' },
  '/en/awards': { eyebrow: '04 Awards', title: 'Awards and recognition' },
  '/en/cv': { eyebrow: '05 CV', title: 'Curriculum vitae' },
  '/en/tools': { eyebrow: '06 Tools', title: 'Tools' },
  '/en/tools/pomodoro': { eyebrow: 'Tools', title: 'Pomodoro timer' },
  '/en/tools/qr-generator': { eyebrow: 'Tools', title: 'QR code generator' },
  '/en/tools/password-generator': { eyebrow: 'Tools', title: 'Password generator' },
  '/en/tools/color-contrast': { eyebrow: 'Tools', title: 'Color contrast' },
  '/en/tools/base64-url-encoder': { eyebrow: 'Tools', title: 'Encoder, ciphers and hashes' },
  '/en/tools/pdf-editor': { eyebrow: 'Tools', title: 'PDF editor' },
  '/en/tools/image-editor': { eyebrow: 'Tools', title: 'Image editor' }
};

const escapeXml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/* ------------------------------------------------------------------ posts */

/** Igual que readingMinutes() de src/app/portfolio/blog-posts.ts. */
function readingMinutes(markdown) {
  const countWords = (text) =>
    text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  let code = 0;
  const prose = markdown.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, (block) => {
    if (!/^\S+\s*(quantum|adversarial|echarts)\b/.test(block)) code += countWords(block);
    return ' ';
  });
  return Math.max(1, Math.round(countWords(prose) / 200 + code / 100));
}

/**
 * Entradas del blog en español (/blog/slug) y en inglés (/en/blog/slug). Si
 * una entrada no tiene versión .en.md, la página inglesa muestra la española.
 */
async function readPosts() {
  const list = JSON.parse(await readFile(join(BLOG_DIR, 'list-articles.json'), 'utf8'));
  const posts = [];
  for (const item of list.data) {
    for (const lang of ['es', 'en']) {
      const file = lang === 'en' && item.filename_en ? item.filename_en : item.filename;
      const { attributes: a, body } = fm(await readFile(join(BLOG_DIR, file), 'utf8'));
      const date = (a.chips ?? []).find((c) => c.icon?.includes('calendar'))?.label ?? '';
      posts.push({
        lang,
        slug: item.slug,
        path: `${lang === 'en' ? '/en' : ''}/blog/${item.slug}`,
        title: String(a.title ?? '').trim(),
        summary: String(a.summary ?? '').trim(),
        date,
        readingMinutes: readingMinutes(body),
        categories: a.categories ?? []
      });
    }
  }
  return posts.sort((x, y) => y.date.localeCompare(x.date));
}

/** Presentaciones propias (/charlas/slug y /en/talks/slug). */
async function readTalks() {
  const list = JSON.parse(await readFile(join(TALKS_DIR, 'list-talks.json'), 'utf8'));
  const talks = [];
  for (const item of list.data) {
    for (const lang of ['es', 'en']) {
      const file = (lang === 'en' && item.filename_en) || item.filename;
      const { attributes } = fm(await readFile(join(TALKS_DIR, file), 'utf8'));
      talks.push({
        path: lang === 'en' ? `/en/talks/${item.slug}` : `/charlas/${item.slug}`,
        eyebrow: lang === 'en' ? 'Talks' : 'Charlas',
        title: attributes.title
      });
    }
  }
  return talks;
}

/* --------------------------------------------------------- sitemap, robots */

async function writeSitemap(routes, posts) {
  const byPath = new Map(posts.map((p) => [p.path, p]));
  const lastPost = posts[0]?.date;
  const urls = routes.map((route) => {
    const post = byPath.get(route);
    const isIndex = ['/', '/blog', '/en', '/en/blog'].includes(route);
    const lastmod = post?.date || (isIndex ? lastPost : '');
    return [
      '  <url>',
      `    <loc>${escapeXml(pageUrl(route))}</loc>`,
      lastmod ? `    <lastmod>${lastmod}</lastmod>` : '',
      '  </url>'
    ]
      .filter(Boolean)
      .join('\n');
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
  await writeFile(join(BROWSER, 'sitemap.xml'), xml);
  await writeFile(
    join(BROWSER, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
  );
}

/* -------------------------------------------------------------------- RSS */

async function writeRss(posts) {
  const items = posts.map((p) => {
    const url = pageUrl(p.path);
    return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      ${p.date ? `<pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate>` : ''}
      <description>${escapeXml(p.summary)}</description>
${p.categories.map((c) => `      <category>${escapeXml(c)}</category>`).join('\n')}
    </item>`;
  });
  const updated = posts[0]?.date ? new Date(`${posts[0].date}T00:00:00Z`) : new Date();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog de ${escapeXml(AUTHOR)}</title>
    <link>${SITE_URL}/blog/</link>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Notas sobre IA, aprendizaje adversario, ciberseguridad, JavaScript y visualización de datos.</description>
    <language>es</language>
    <lastBuildDate>${updated.toUTCString()}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`;
  await writeFile(join(BROWSER, 'rss.xml'), xml);
}

/* -------------------------------------------------------- Open Graph images */

/** Parte un texto en líneas de como mucho `max` caracteres (DM Mono es monoespaciada). */
function wrap(text, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= max) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Ancho de un carácter de DM Mono respecto al tamaño de letra. */
const CHAR_WIDTH = 0.6;
const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 80;

function ogSvg({ eyebrow, title }) {
  const usable = WIDTH - PAD * 2;
  // El tamaño más grande con el que el título quepa en 4 líneas.
  let size = 72;
  let lines = wrap(title, Math.floor(usable / (size * CHAR_WIDTH)));
  while (lines.length > 4 && size > 40) {
    size -= 4;
    lines = wrap(title, Math.floor(usable / (size * CHAR_WIDTH)));
  }
  const lineHeight = Math.round(size * 1.15);
  const top = 200;
  const titleSvg = lines
    .map(
      (l, i) =>
        `<text x="${PAD}" y="${top + i * lineHeight}" font-family="DM Mono" font-weight="500" font-size="${size}" fill="#000000">${escapeXml(l)}</text>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#ffffff"/>
  <rect x="${WIDTH - PAD - 48}" y="${PAD}" width="48" height="48" fill="#b38b6d"/>
  <text x="${PAD}" y="${PAD + 30}" font-family="DM Mono" font-size="26" fill="#4b5563" letter-spacing="2">${escapeXml(eyebrow.toUpperCase())}</text>
  ${titleSvg}
  <rect x="${PAD}" y="${HEIGHT - PAD - 70}" width="${WIDTH - PAD * 2}" height="4" fill="#000000"/>
  <text x="${PAD}" y="${HEIGHT - PAD}" font-family="DM Mono" font-weight="500" font-size="30" fill="#000000">${escapeXml(AUTHOR)}</text>
  <text x="${WIDTH - PAD}" y="${HEIGHT - PAD}" font-family="DM Mono" font-size="26" fill="#4b5563" text-anchor="end">${escapeXml(`${HANDLE}.github.io`)}</text>
</svg>`;
}

async function writeOgImages(posts, talks) {
  const fontFiles = ['DMMono-Regular.ttf', 'DMMono-Medium.ttf'].map((f) => join(FONTS, f));
  const cards = Object.entries(PAGES).map(([path, card]) => ({ path, ...card }));
  cards.push(...talks);
  for (const p of posts) {
    const meta = ['Blog', p.date, `${p.readingMinutes} min`].filter(Boolean).join(' · ');
    cards.push({ path: p.path, eyebrow: meta, title: p.title });
  }
  for (const card of cards) {
    const png = new Resvg(ogSvg(card), {
      fitTo: { mode: 'width', value: WIDTH },
      font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'DM Mono' }
    })
      .render()
      .asPng();
    const file = join(BROWSER, ogFile(card.path));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, png);
  }
  return cards.length;
}

/* -------------------------------------------------------------------- main */

const { routes } = JSON.parse(await readFile(join(DIST, 'prerendered-routes.json'), 'utf8'));
const prerendered = Object.keys(routes).sort();
const posts = await readPosts();

await writeSitemap(prerendered, posts);
// El feed es el del blog en español.
await writeRss(posts.filter((p) => p.lang === 'es'));
const images = await writeOgImages(posts, await readTalks());
// Rutas sin pre-renderizar: GitHub Pages sirve 404.html y la SPA arranca en el navegador.
await copyFile(join(BROWSER, 'index.csr.html'), join(BROWSER, '404.html'));

console.log(
  `postbuild: sitemap (${prerendered.length} URL), rss (${posts.filter((p) => p.lang === 'es').length} entradas), ${images} imágenes de vista previa, 404.html`
);
