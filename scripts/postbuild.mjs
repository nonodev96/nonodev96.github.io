/**
 * Pasos tras `ng build` para la versión publicada en GitHub Pages:
 *
 *  - sitemap.xml y robots.txt, con todas las páginas pre-renderizadas y su
 *    versión en el otro idioma.
 *  - Los RSS del blog (/rss.xml y /en/rss.xml) y de las charlas
 *    (/charlas/rss.xml y /en/talks/rss.xml). El perfil de GitHub
 *    (nonodev96/nonodev96) lee los que están en inglés.
 *    Los del blog llevan los artículos completos, adaptados a los lectores de
 *    RSS (scripts/lectores.mjs), con sus gráficos y diagramas en rss/img/.
 *  - og/*.png, la imagen de vista previa (Open Graph, 1200x630) de cada página
 *    y de cada entrada. SeoService (src/app/services/seo) apunta a ellas.
 *  - 404.html, la versión de la SPA sin pre-renderizar, que enseña la página de
 *    error en cualquier dirección que no existe.
 *  - llms.txt, el manifiesto para agentes de IA y una copia en Markdown de cada
 *    artículo (scripts/agents.mjs).
 *  - search-es.json y search-en.json, el índice del buscador
 *    (scripts/search-index.mjs).
 *  - git-history.json, los archivos de cada commit para «Visualizador de Git»
 *    (scripts/git-history.mjs).
 *  - La clave de IndexNow (scripts/indexnow.mjs) y .well-known/security.txt.
 *  - sw.js, para usar las herramientas sin conexión (scripts/offline.mjs).
 *  - La política de seguridad de cada página (scripts/csp.mjs).
 *  - Las direcciones antiguas (/talleres, /article/slug…), que llevan a la nueva.
 *
 * Uso: node scripts/postbuild.mjs  (lo lanza `pnpm run build`).
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import fm from 'front-matter';
import ts from 'typescript';
import { writeAgentFiles, writeArticleCopies } from './agents.mjs';
import { writeCsp } from './csp.mjs';
import { writeGitHistory } from './git-history.mjs';
import { INDEXNOW_KEY } from './indexnow.mjs';
import { drawImages, feedHtml, markPage } from './lectores.mjs';
import { writeServiceWorker } from './offline.mjs';
import { writeSearchIndex } from './search-index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist/nonodev96');
const BROWSER = join(DIST, 'browser');
const BLOG_DIR = join(ROOT, 'src/assets/blog');
const TALKS_DIR = join(ROOT, 'src/assets/talks');
const PORTFOLIO = join(ROOT, 'src/app/portfolio');
const FONTS = join(ROOT, 'src/assets/fonts/DM_Mono');

const SITE_URL = 'https://nonodev96.github.io';
const AUTHOR = 'Antonio Mudarra Machuca';
const HANDLE = 'nonodev96';

/** Igual que absoluteUrl() de SeoService: GitHub Pages sirve las carpetas con barra final. */
const pageUrl = (path) =>
  path === '/'
    ? `${SITE_URL}/`
    : encodeURI(`${SITE_URL}${path.replace(/\/+$/, '')}/`);

/** Igual que ogImagePath() de SeoService. */
const ogFile = (path) => `og/${path.replace(/^\/+|\/+$/g, '') || 'home'}.png`;

/** Texto de la imagen de vista previa de las páginas que no son entradas. */
const PAGES = {
  '/': {
    eyebrow: 'Portfolio',
    title: 'Ingeniero de Software Full-Stack, Cloud & IA'
  },
  '/proyectos': { eyebrow: '01 Proyectos', title: 'Proyectos' },
  '/charlas': { eyebrow: '02 Charlas', title: 'Charlas y talleres' },
  '/blog': {
    eyebrow: '03 Blog',
    title: 'Notas sobre IA, seguridad y desarrollo'
  },
  '/cv': { eyebrow: '04 CV', title: 'Curriculum vitae' },
  '/herramientas': { eyebrow: '05 Herramientas', title: 'Herramientas' },
  '/herramientas/pomodoro': {
    eyebrow: 'Herramientas',
    title: 'Temporizador Pomodoro'
  },
  '/herramientas/generador-qr': {
    eyebrow: 'Herramientas',
    title: 'Generador de códigos QR'
  },
  '/herramientas/generador-contrasenas': {
    eyebrow: 'Herramientas',
    title: 'Generador de contraseñas'
  },
  '/herramientas/contraste-colores': {
    eyebrow: 'Herramientas',
    title: 'Contraste de colores'
  },
  '/herramientas/codificador-base64-url': {
    eyebrow: 'Herramientas',
    title: 'Codificador, cifrados y hashes'
  },
  '/herramientas/editor-pdf': {
    eyebrow: 'Herramientas',
    title: 'Editor de PDF'
  },
  '/herramientas/editor-imagenes': {
    eyebrow: 'Herramientas',
    title: 'Editor de imágenes'
  },
  '/herramientas/editor-video': {
    eyebrow: 'Herramientas',
    title: 'Editor de vídeo'
  },
  '/herramientas/code-studio': {
    eyebrow: 'Herramientas',
    title: 'Code Studio'
  },
  '/herramientas/compartir-archivos': {
    eyebrow: 'Herramientas',
    title: 'Compartir archivos'
  },
  '/herramientas/juegos': { eyebrow: 'Herramientas', title: 'Juegos' },
  '/herramientas/juegos/karaoke': { eyebrow: 'Juegos', title: 'Karaoke' },
  '/buscar': { eyebrow: 'Buscador', title: 'Buscar en la web' },
  '/en': {
    eyebrow: 'Portfolio',
    title: 'Full-Stack, Cloud & AI Software Engineer'
  },
  '/en/projects': { eyebrow: '01 Projects', title: 'Projects' },
  '/en/talks': { eyebrow: '02 Talks', title: 'Talks and workshops' },
  '/en/blog': {
    eyebrow: '03 Blog',
    title: 'Notes on AI, security and development'
  },
  '/en/cv': { eyebrow: '04 CV', title: 'Curriculum vitae' },
  '/en/tools': { eyebrow: '05 Tools', title: 'Tools' },
  '/en/search': { eyebrow: 'Site search', title: 'Search this website' },
  '/en/tools/pomodoro': { eyebrow: 'Tools', title: 'Pomodoro timer' },
  '/en/tools/qr-generator': { eyebrow: 'Tools', title: 'QR code generator' },
  '/en/tools/password-generator': {
    eyebrow: 'Tools',
    title: 'Password generator'
  },
  '/en/tools/color-contrast': { eyebrow: 'Tools', title: 'Color contrast' },
  '/en/tools/base64-url-encoder': {
    eyebrow: 'Tools',
    title: 'Encoder, ciphers and hashes'
  },
  '/en/tools/pdf-editor': { eyebrow: 'Tools', title: 'PDF editor' },
  '/en/tools/image-editor': { eyebrow: 'Tools', title: 'Image editor' },
  '/en/tools/video-editor': { eyebrow: 'Tools', title: 'Video editor' },
  '/en/tools/code-studio': { eyebrow: 'Tools', title: 'Code Studio' },
  '/en/tools/share-files': { eyebrow: 'Tools', title: 'Share files' },
  '/en/tools/games': { eyebrow: 'Tools', title: 'Games' },
  '/en/tools/games/karaoke': { eyebrow: 'Games', title: 'Karaoke' }
};

const escapeXml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Importa un módulo TypeScript de la web. `replace` cambia las rutas de sus import. */
async function importTs(file, replace = {}) {
  const { outputText } = ts.transpileModule(
    await readFile(join(PORTFOLIO, file), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022
      }
    }
  );
  const code = Object.entries(replace).reduce(
    (text, [from, to]) => text.replaceAll(`'${from}'`, `'${to}'`),
    outputText
  );
  const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
  return { url, module: await import(url) };
}

/* ------------------------------------------------------------------ posts */

/** Igual que readingMinutes() de src/app/portfolio/blog-posts.ts. */
function readingMinutes(markdown) {
  const countWords = (text) =>
    text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  let code = 0;
  const prose = markdown.replace(
    /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm,
    (block) => {
      if (!/^\S+\s*(quantum|adversarial|echarts)\b/.test(block))
        code += countWords(block);
      return ' ';
    }
  );
  return Math.max(1, Math.round(countWords(prose) / 200 + code / 100));
}

/**
 * Entradas del blog en español (/blog/slug) y en inglés (/en/blog/slug). Si
 * una entrada no tiene versión .en.md, la página inglesa muestra la española.
 */
async function readPosts() {
  const list = JSON.parse(
    await readFile(join(BLOG_DIR, 'list-articles.json'), 'utf8')
  );
  const posts = [];
  for (const item of list.data) {
    for (const lang of ['es', 'en']) {
      const file =
        lang === 'en' && item.filename_en ? item.filename_en : item.filename;
      const { attributes: a, body } = fm(
        await readFile(join(BLOG_DIR, file), 'utf8')
      );
      const date =
        (a.chips ?? []).find((c) => c.icon?.includes('calendar'))?.label ?? '';
      posts.push({
        lang,
        // Idioma del texto: el español si la entrada no está traducida.
        contentLang: lang === 'en' && !item.filename_en ? 'es' : lang,
        slug: item.slug,
        path: `${lang === 'en' ? '/en' : ''}/blog/${item.slug}`,
        title: String(a.title ?? '').trim(),
        summary: String(a.summary ?? '').trim(),
        date,
        updated: a.updated ?? date,
        translated: Boolean(item.filename_en),
        readingMinutes: readingMinutes(body),
        body,
        categories: a.categories ?? []
      });
    }
  }
  return posts.sort((x, y) => y.date.localeCompare(x.date));
}

/** Presentaciones propias (/charlas/slug y /en/talks/slug). */
async function readTalks() {
  const list = JSON.parse(
    await readFile(join(TALKS_DIR, 'list-talks.json'), 'utf8')
  );
  const talks = [];
  for (const item of list.data) {
    for (const lang of ['es', 'en']) {
      const file = (lang === 'en' && item.filename_en) || item.filename;
      const { attributes } = fm(await readFile(join(TALKS_DIR, file), 'utf8'));
      talks.push({
        path:
          lang === 'en' ? `/en/talks/${item.slug}` : `/charlas/${item.slug}`,
        eyebrow: lang === 'en' ? 'Talks' : 'Charlas',
        title: attributes.title,
        translated: Boolean(item.filename_en)
      });
    }
  }
  return talks;
}

/**
 * Todas las charlas y talleres de portfolio.data.ts, para el RSS. Enlazan a su
 * presentación en esta web o, si no la tienen, a su material.
 */
async function readWorkshops() {
  const list = JSON.parse(
    await readFile(join(TALKS_DIR, 'list-talks.json'), 'utf8')
  );
  const translated = new Set(
    list.data.filter((t) => t.filename_en).map((t) => t.slug)
  );
  const es = await importTs('portfolio.data.ts');
  const en = await importTs('portfolio.data.en.ts', {
    './portfolio.data': es.url
  });
  const kinds = {
    es: { Charla: 'Charla', Taller: 'Taller' },
    en: { Charla: 'Talk', Taller: 'Workshop' }
  };
  const read = (lang, workshops) =>
    workshops
      .map((w) => {
        const own = w.slides?.startsWith('/');
        return {
          url: own
            ? pageUrl(w.slides)
            : (w.links[0]?.url ?? w.slides ?? w.video),
          title: w.title,
          summary: w.description,
          date: w.date ?? '',
          // El material está en español, salvo las presentaciones traducidas.
          contentLang:
            own && translated.has(w.slides.split('/').filter(Boolean).pop())
              ? lang
              : 'es',
          categories: [kinds[lang][w.kind], ...w.topics]
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  return {
    es: read('es', es.module.WORKSHOPS),
    en: read('en', en.module.WORKSHOPS)
  };
}

/* --------------------------------------------------------- sitemap, robots */

/**
 * Angular genera las redirecciones de app.routes.ts como páginas sin barra final
 * ni canónica. Aquí se rehacen con la dirección definitiva. Devuelve sus rutas,
 * que no van en el sitemap.
 */
async function writeRedirects(routes) {
  const redirects = [];
  for (const route of routes) {
    const file = join(BROWSER, decodeURI(route), 'index.html');
    const target = /http-equiv="refresh" content="0; url=([^"]+)"/.exec(
      await readFile(file, 'utf8')
    )?.[1];
    if (!target) continue;
    // El ancla va después de la barra final: /cv/#premios.
    const [path, anchor] = decodeURI(target).split('#');
    const url = escapeXml(pageUrl(path));
    const hash = anchor ? `#${escapeXml(anchor)}` : '';
    await writeFile(
      file,
      `<!doctype html>
<html lang="${route.startsWith('/en/') ? 'en' : 'es'}">
<head>
  <meta charset="utf-8">
  <title>${AUTHOR}</title>
  <link rel="canonical" href="${url}">
  <meta http-equiv="refresh" content="0; url=${new URL(url).pathname}${hash}">
</head>
<body><a href="${url}${hash}">${url}</a></body>
</html>
`
    );
    redirects.push(route);
  }
  return redirects;
}

async function writeSitemap(prerendered, posts, talks) {
  const { langFromUrl, translateUrl } = (await importTs('i18n/lang.ts')).module;
  // Sin traducción, la página bajo /en tiene su canónica en la española.
  const untranslated = new Set(
    [...posts, ...talks]
      .filter((p) => !p.translated && p.path.startsWith('/en/'))
      .map((p) => p.path)
  );
  const routes = prerendered.filter((route) => !untranslated.has(route));
  const all = new Set(routes);
  const byPath = new Map(posts.map((p) => [p.path, p]));
  const lastPost = posts
    .map((p) => p.updated)
    .sort()
    .pop();
  const urls = routes.map((route) => {
    const post = byPath.get(route);
    const isIndex = ['/', '/blog', '/en', '/en/blog'].includes(route);
    const lastmod = post?.updated || (isIndex ? lastPost : '');
    // Versiones de la página en cada idioma, si existen las dos.
    const es = langFromUrl(route) === 'es' ? route : translateUrl(route, 'es');
    const en = translateUrl(es, 'en');
    const alternates =
      all.has(es) && all.has(en) && (route === es || route === en)
        ? [
            ['es', es],
            ['en', en],
            ['x-default', es]
          ].map(
            ([lang, path]) =>
              `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(pageUrl(path))}"/>`
          )
        : [];
    return [
      '  <url>',
      `    <loc>${escapeXml(pageUrl(route))}</loc>`,
      ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
      ...alternates,
      '  </url>'
    ].join('\n');
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  await writeFile(join(BROWSER, 'sitemap.xml'), xml);
  // Content-Signal (https://contentsignals.org): los buscadores y los asistentes
  // de IA pueden usar la web para responder, pero no para entrenar modelos.
  await writeFile(
    join(BROWSER, 'robots.txt'),
    `User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
Agentmap: ${SITE_URL}/.well-known/ai-catalog.json
`
  );
  return routes;
}

/* -------------------------------------------------------------------- RSS */

const rssDate = (date) => new Date(date).toUTCString();

/** Los RSS de la web. `path` es la página de la que habla cada uno. */
const FEEDS = {
  blog: {
    es: {
      file: 'rss.xml',
      path: '/blog',
      title: `Blog de ${AUTHOR}`,
      description:
        'Notas sobre IA, aprendizaje adversario, ciberseguridad, JavaScript y visualización de datos.'
    },
    en: {
      file: 'en/rss.xml',
      path: '/en/blog',
      title: `${AUTHOR}’s blog`,
      description:
        'Notes on AI, adversarial learning, cybersecurity, JavaScript and data visualization.'
    }
  },
  talks: {
    es: {
      file: 'charlas/rss.xml',
      path: '/charlas',
      title: `Charlas y talleres de ${AUTHOR}`,
      description: 'Charlas y talleres, con sus diapositivas y su material.'
    },
    en: {
      file: 'en/talks/rss.xml',
      path: '/en/talks',
      title: `Talks and workshops by ${AUTHOR}`,
      description: 'Talks and workshops, with their slides and materials.'
    }
  }
};

/**
 * Pone en cada entrada `content`, el artículo completo para el RSS, y marca su
 * página para los lectores que la descargan.
 */
async function addReaderContent(posts) {
  const files = posts.map((p) => join(BROWSER, p.path, 'index.html'));
  const pages = await Promise.all(files.map((file) => readFile(file, 'utf8')));
  const images = await drawImages(pages, join(BROWSER, 'rss/img'));
  await Promise.all(
    posts.map(async (post, i) => {
      const context = {
        lang: post.contentLang,
        url: pageUrl(post.path),
        siteUrl: SITE_URL,
        images,
        imagesUrl: `${SITE_URL}/rss/img`
      };
      post.content = feedHtml(pages[i], context);
      await writeFile(files[i], markPage(pages[i], context));
    })
  );
  return images.size;
}

const cdata = (html) =>
  `<![CDATA[${html.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;

/** Escribe un RSS 2.0. Los elementos van ya ordenados, del más nuevo al más antiguo. */
async function writeRss(feed, lang, items) {
  const entries = items.map((item) =>
    [
      '    <item>',
      `      <title>${escapeXml(item.title)}</title>`,
      `      <link>${escapeXml(item.url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(item.url)}</guid>`,
      ...(item.date ? [`      <pubDate>${rssDate(item.date)}</pubDate>`] : []),
      `      <dc:creator>${escapeXml(AUTHOR)}</dc:creator>`,
      `      <dc:language>${item.contentLang}</dc:language>`,
      `      <description>${escapeXml(item.summary)}</description>`,
      ...item.categories.map(
        (c) => `      <category>${escapeXml(c)}</category>`
      ),
      // Con miniatura propia, el lector no pone de portada el primer gráfico.
      ...(item.image
        ? [`      <media:thumbnail url="${escapeXml(item.image)}" />`]
        : []),
      ...(item.content
        ? [`      <content:encoded>${cdata(item.content)}</content:encoded>`]
        : []),
      '    </item>'
    ].join('\n')
  );
  const updated = items.find((item) => item.date)?.date;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(feed.title)}</title>
    <link>${pageUrl(feed.path)}</link>
    <atom:link href="${SITE_URL}/${feed.file}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(feed.description)}</description>
    <language>${lang}</language>
    <lastBuildDate>${updated ? rssDate(updated) : new Date().toUTCString()}</lastBuildDate>
${entries.join('\n')}
  </channel>
</rss>
`;
  const file = join(BROWSER, feed.file);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, xml);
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
  const fontFiles = ['DMMono-Regular.ttf', 'DMMono-Medium.ttf'].map((f) =>
    join(FONTS, f)
  );
  const cards = Object.entries(PAGES).map(([path, card]) => ({
    path,
    ...card
  }));
  cards.push(...talks);
  for (const p of posts) {
    const meta = ['Blog', p.date, `${p.readingMinutes} min`]
      .filter(Boolean)
      .join(', ');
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

/* ------------------------------------------------------------ security.txt */

/** Dónde avisar de un fallo de seguridad (RFC 9116). Se renueva al publicar. */
function securityTxt() {
  const expires = new Date();
  // Se recomienda que dure menos de un año.
  expires.setMonth(expires.getMonth() + 11);
  return `Contact: ${pageUrl('/cv')}
Expires: ${expires.toISOString()}
Preferred-Languages: es, en
Canonical: ${SITE_URL}/.well-known/security.txt
`;
}

/* -------------------------------------------------------------------- main */

const { routes } = JSON.parse(
  await readFile(join(DIST, 'prerendered-routes.json'), 'utf8')
);
const prerendered = Object.keys(routes).sort();
const redirects = await writeRedirects(prerendered);
const posts = await readPosts();
const talks = await readTalks();

const urls = await writeSitemap(
  prerendered.filter((route) => !redirects.includes(route)),
  posts,
  talks
);
const drawings = await addReaderContent(posts);
const workshops = await readWorkshops();
for (const lang of ['es', 'en']) {
  const entries = posts
    .filter((p) => p.lang === lang)
    .map((p) => ({
      ...p,
      url: pageUrl(p.path),
      image: encodeURI(`${SITE_URL}/${ogFile(p.path)}`)
    }));
  await writeRss(FEEDS.blog[lang], lang, entries);
  await writeRss(FEEDS.talks[lang], lang, workshops[lang]);
}
const images = await writeOgImages(posts, talks);
// Rutas que no existen: GitHub Pages sirve 404.html y la SPA arranca en el
// navegador. También se puede abrir como /404.html, y ahí responde con un 200.
const shell = join(BROWSER, 'index.csr.html');
await writeFile(
  join(BROWSER, '404.html'),
  (await readFile(shell, 'utf8')).replace(
    '</title>',
    '</title>\n  <meta name="robots" content="noindex">'
  )
);
await rm(shell);
await writeAgentFiles(BROWSER, urls, pageUrl, SITE_URL);
await writeArticleCopies(BROWSER, posts, pageUrl);
await writeSearchIndex(BROWSER, urls);
await writeFile(join(BROWSER, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
await writeFile(join(BROWSER, '.well-known/security.txt'), securityTxt());
// Lo último: los hashes son de los scripts tal como se publican.
const history = await writeGitHistory(ROOT, BROWSER);
const secured = await writeCsp(BROWSER);
const offline = await writeServiceWorker(BROWSER, urls);

console.log(
  `postbuild: sitemap (${urls.length} URL), ${redirects.length} redirecciones, rss (${posts.length / 2} entradas y ${workshops.es.length} charlas por idioma, ${drawings} dibujos), ${images} imágenes de vista previa, 404.html, llms.txt, CSP en ${secured} páginas, ${offline} archivos sin conexión, ${history} commits`
);
