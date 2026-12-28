/**
 * Versión de los artículos para los lectores de RSS (FeedFlow, Feedly...).
 *
 * Un lector no carga ni el CSS ni el JavaScript de la web, así que no puede
 * pintar las fórmulas de KaTeX, los colores de Prism, los gráficos de ECharts,
 * los diagramas de Mermaid ni las animaciones. Aquí se parte del HTML ya
 * pre-renderizado de cada artículo y se saca:
 *
 *  - feedHtml(): el artículo completo para el <content:encoded> del RSS, con
 *    gráficos y diagramas como imagen, fórmulas en MathML y código coloreado.
 *  - markPage(): la misma página, con marcas para los lectores que descargan la
 *    web en lugar de usar el RSS. No cambian su aspecto: `hidden` y
 *    .solo-lector los anula blog-post.page.scss.
 *
 * Las imágenes las dibuja Chrome. Sin Chrome, los artículos se publican igual,
 * con los diagramas como código.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import joypixels from 'emoji-toolkit';
import { parseFragment, serialize } from 'parse5';
import Prism from 'prismjs';

const require = createRequire(import.meta.url);
require('prismjs/components/index.js')([
  'bash',
  'docker',
  'ini',
  'json',
  'latex',
  'markdown',
  'python',
  'toml',
  'typescript',
  'yaml'
]);

const TEXTS = {
  es: {
    widget: 'Animación interactiva',
    open: 'Verla en la web',
    chart: 'Gráfico',
    diagram: 'Diagrama'
  },
  en: {
    widget: 'Interactive animation',
    open: 'View it on the website',
    chart: 'Chart',
    diagram: 'Diagram'
  }
};

/* -------------------------------------------------------------------- DOM */

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
const setAttr = (node, name, value) => {
  node.attrs = [...node.attrs.filter((a) => a.name !== name), { name, value }];
};
const hasClass = (node, name) =>
  (attr(node, 'class') ?? '').split(/\s+/).includes(name);
const textOf = (node) =>
  node.nodeName === '#text'
    ? node.value
    : (node.childNodes ?? []).map(textOf).join('');

/** Todos los nodos que cumplen `test`, en el orden del documento. */
function findAll(node, test, found = []) {
  for (const child of node.childNodes ?? []) {
    if (test(child)) found.push(child);
    findAll(child, test, found);
  }
  return found;
}
const byClass = (root, name) => findAll(root, (n) => hasClass(n, name));
const byTag = (root, ...names) =>
  findAll(root, (n) => names.includes(n.nodeName));

/** Cambia un nodo por los de un trozo de HTML. */
function replaceWith(node, html) {
  const siblings = node.parentNode.childNodes;
  const nodes = parseFragment(html).childNodes;
  for (const child of nodes) child.parentNode = node.parentNode;
  siblings.splice(siblings.indexOf(node), 1, ...nodes);
}

function insertAfter(node, html) {
  const siblings = node.parentNode.childNodes;
  const nodes = parseFragment(html).childNodes;
  for (const child of nodes) child.parentNode = node.parentNode;
  siblings.splice(siblings.indexOf(node) + 1, 0, ...nodes);
}

const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Parte la página en lo de antes, el contenido del artículo y lo de después. */
function splitPage(page) {
  const start = page.indexOf('>', page.indexOf('<nn-article-markdown')) + 1;
  const end = page.lastIndexOf('</nn-article-markdown>');
  if (!start || end < start)
    throw new Error('lectores: la página no tiene artículo');
  return [page.slice(0, start), page.slice(start, end), page.slice(end)];
}

/* --------------------------------------------------- gráficos y diagramas */

const codeLanguage = (pre) => {
  const code = pre.childNodes.find((n) => n.nodeName === 'code');
  return /language-(\S+)/.exec((code && attr(code, 'class')) ?? '')?.[1] ?? '';
};
const imageName = (source) =>
  createHash('sha1').update(source).digest('hex').slice(0, 12);

/** Un diagrama horizontal, puesto en vertical para que se lea en el móvil. */
const verticalDiagram = (source) => {
  const vertical = source.replace(
    /^(\s*(?:graph|flowchart)\s+)(?:LR|RL)\b/,
    '$1TB'
  );
  return vertical === source ? null : vertical;
};

/** Los dibujos de un artículo que hay que pasar a imagen. */
function drawingsOf(root) {
  const charts = byClass(root, 'echart').flatMap((figure) =>
    ['medium', 'narrow'].flatMap((size) => {
      const svg = byClass(figure, `echart__${size}`)[0];
      if (!svg) return [];
      const source = serialize({
        nodeName: '#document-fragment',
        childNodes: [svg]
      });
      return [{ name: imageName(source), type: 'svg', source }];
    })
  );
  const diagrams = byTag(root, 'pre')
    .filter((pre) => codeLanguage(pre) === 'mermaid')
    .flatMap((pre) =>
      [textOf(pre), verticalDiagram(textOf(pre))]
        .filter(Boolean)
        .map((source) => ({ name: imageName(source), type: 'mermaid', source }))
    );
  return [...charts, ...diagrams];
}

function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  return candidates.find((path) => path && existsSync(path));
}

/** Código que corre en Chrome: dibuja cada trabajo y deja su PNG en la página. */
async function drawInBrowser(jobs) {
  const SCALE = 2;
  const PADDING = 16;
  window.mermaid.initialize({
    startOnLoad: false,
    htmlLabels: false,
    flowchart: { htmlLabels: false, useMaxWidth: false },
    sequence: { useMaxWidth: false },
    state: { useMaxWidth: false },
    mindmap: { useMaxWidth: false },
    quadrantChart: { useMaxWidth: false }
  });
  for (const [i, job] of jobs.entries()) {
    const out = document.createElement('pre');
    out.dataset.name = job.name;
    try {
      const code =
        job.type === 'svg'
          ? job.source
          : (await window.mermaid.render(`d${i}`, job.source)).svg;
      const box = document.createElement('div');
      box.innerHTML = code;
      const svg = box.querySelector('svg');
      const view = svg.viewBox.baseVal;
      const width = Math.ceil(view.width);
      const height = Math.ceil(view.height);
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = (width + PADDING * 2) * SCALE;
      canvas.height = (height + PADDING * 2) * SCALE;
      const context = canvas.getContext('2d');
      // Fondo blanco: con el tema oscuro del lector, el texto no se leería.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.scale(SCALE, SCALE);
      context.drawImage(image, PADDING, PADDING, width, height);
      out.dataset.width = width + PADDING * 2;
      out.dataset.height = height + PADDING * 2;
      out.textContent = canvas.toDataURL('image/png').split(',')[1];
    } catch (error) {
      out.dataset.error = String(error?.message ?? error);
    }
    document.body.append(out);
  }
}

function runChrome(chrome, page, profile) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      chrome,
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${profile}`,
        '--virtual-time-budget=60000',
        '--dump-dom',
        pathToFileURL(page).href
      ],
      { stdio: ['ignore', 'pipe', 'ignore'], timeout: 120_000 }
    );
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0
        ? resolve(Buffer.concat(chunks).toString('utf8'))
        : reject(new Error(`Chrome terminó con el código ${code}`))
    );
  });
}

const warn = (message) =>
  console.warn(
    `${process.env.GITHUB_ACTIONS ? '::warning::' : ''}lectores: ${message}`
  );

/**
 * Dibuja en `dir` los gráficos y diagramas de los artículos. Devuelve, por
 * nombre, el tamaño de los que se han podido dibujar.
 */
export async function drawImages(pages, dir) {
  const jobs = new Map();
  for (const page of pages) {
    for (const job of drawingsOf(parseFragment(splitPage(page)[1])))
      jobs.set(job.name, job);
  }
  const images = new Map();
  if (!jobs.size) return images;
  const chrome = chromePath();
  if (!chrome) {
    warn(
      'no encuentro Chrome (CHROME_PATH); el RSS sale sin imágenes de gráficos ni diagramas'
    );
    return images;
  }

  const work = await mkdtemp(join(tmpdir(), 'lectores-'));
  try {
    const script = join(
      require.resolve('mermaid/package.json'),
      '../dist/mermaid.min.js'
    );
    const data = JSON.stringify([...jobs.values()]).replace(/</g, '\\u003c');
    const file = join(work, 'index.html');
    await writeFile(
      file,
      `<!doctype html><meta charset="utf-8"><body><script src="${pathToFileURL(script).href}"></script><script>(${drawInBrowser})(${data})</script>`
    );
    const dom = await runChrome(chrome, file, join(work, 'perfil'));
    await mkdir(dir, { recursive: true });
    for (const pre of byTag(parseFragment(dom), 'pre')) {
      const name = attr(pre, 'data-name');
      if (!jobs.has(name)) continue;
      if (attr(pre, 'data-error')) {
        warn(`no se pudo dibujar ${name}: ${attr(pre, 'data-error')}`);
        continue;
      }
      await writeFile(
        join(dir, `${name}.png`),
        Buffer.from(textOf(pre), 'base64')
      );
      images.set(name, {
        width: attr(pre, 'data-width'),
        height: attr(pre, 'data-height')
      });
    }
    if (images.size < jobs.size)
      warn(`dibujadas ${images.size} de ${jobs.size} imágenes`);
  } catch (error) {
    warn(error.message);
  } finally {
    await rm(work, { recursive: true, force: true, maxRetries: 5 });
  }
  return images;
}

/** <img> de un dibujo, con otro para pantallas estrechas si lo hay. */
function imageHtml({ images, imagesUrl }, wide, narrow, alt, attrs = '') {
  const size = images.get(wide);
  if (!size) return null;
  const img = `<img src="${imagesUrl}/${wide}.png" alt="${escapeHtml(alt)}" width="${size.width}" height="${size.height}" loading="lazy">`;
  const source =
    narrow && images.has(narrow)
      ? `<source media="(max-width: 520px)" srcset="${imagesUrl}/${narrow}.png">`
      : '';
  return `<picture${attrs}>${source}${img}</picture>`;
}

/**
 * Lo que un lector no puede pintar, con el HTML que va en su lugar. `original`
 * es la parte que la web sí pinta.
 */
function replacements(root, context, attrs = '') {
  const t = TEXTS[context.lang];
  const found = [];
  for (const figure of byClass(root, 'echart')) {
    const [wide, narrow] = drawingsOf({ childNodes: [figure] }).map(
      (d) => d.name
    );
    const label =
      attr(byClass(figure, 'echart__static')[0] ?? figure, 'aria-label') ||
      t.chart;
    const html = wide && imageHtml(context, wide, narrow, label, attrs);
    const original = byClass(figure, 'echart__box')[0];
    if (html && original) found.push({ original, html });
  }
  for (const pre of byTag(root, 'pre')) {
    const language = codeLanguage(pre);
    if (language === 'mermaid') {
      const vertical = verticalDiagram(textOf(pre));
      const html = imageHtml(
        context,
        imageName(textOf(pre)),
        vertical && imageName(vertical),
        t.diagram,
        attrs
      );
      if (html)
        found.push({ original: pre, html: `<figure${attrs}>${html}</figure>` });
    } else if (language === 'quantum' || language === 'adversarial') {
      const { title = '', caption = '' } = JSON.parse(textOf(pre));
      found.push({
        original: pre,
        html: `<blockquote${attrs}><p><strong>${t.widget}: ${escapeHtml(title)}</strong></p><p>${escapeHtml(caption)}</p><p><a href="${context.url}">${t.open}</a></p></blockquote>`
      });
    }
  }
  return found;
}

/* --------------------------------------------------------------- fórmulas */

/** Etiquetas de MathML que pierden su sentido si solo se lee el texto. */
const STRUCTURE = [
  'mfrac',
  'msup',
  'msub',
  'msubsup',
  'msqrt',
  'mroot',
  'munder',
  'mover',
  'munderover',
  'mtable'
];

/**
 * Los navegadores ya no aplican mathvariant, así que ℝ se vería como una R
 * corriente. Primer carácter de cada alfabeto matemático de Unicode: A, a y 0.
 */
const ALPHABETS = {
  bold: [0x1d400, 0x1d41a, 0x1d7ce],
  italic: [0x1d434, 0x1d44e],
  'bold-italic': [0x1d468, 0x1d482],
  script: [0x1d49c, 0x1d4b6],
  fraktur: [0x1d504, 0x1d51e],
  'double-struck': [0x1d538, 0x1d552, 0x1d7d8],
  'sans-serif': [0x1d5a0, 0x1d5ba, 0x1d7e2],
  'bold-sans-serif': [0x1d5d4, 0x1d5ee, 0x1d7ec],
  'sans-serif-italic': [0x1d608, 0x1d622],
  'sans-serif-bold-italic': [0x1d63c, 0x1d656],
  monospace: [0x1d670, 0x1d68a, 0x1d7f6]
};
/** Letras que Unicode ya tenía en otro sitio y dejó como huecos en esos alfabetos. */
const LETTER_HOLES = {
  italic: { h: 'ℎ' },
  script: {
    B: 'ℬ',
    E: 'ℰ',
    F: 'ℱ',
    H: 'ℋ',
    I: 'ℐ',
    L: 'ℒ',
    M: 'ℳ',
    R: 'ℛ',
    e: 'ℯ',
    g: 'ℊ',
    o: 'ℴ'
  },
  fraktur: { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' },
  'double-struck': { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }
};

function mathLetters(text, variant) {
  const starts = ALPHABETS[variant];
  if (!starts) return text;
  return text.replace(/[A-Za-z0-9]/g, (char) => {
    const hole = LETTER_HOLES[variant]?.[char];
    if (hole) return hole;
    const group = char >= 'a' ? 1 : char >= 'A' ? 0 : 2;
    return starts[group]
      ? String.fromCodePoint(
          starts[group] + char.charCodeAt(0) - 'Aa0'.charCodeAt(group)
        )
      : char;
  });
}

/** El MathML de una fórmula de KaTeX y su texto para lectores sin MathML. */
function formula(katex) {
  const math = byTag(katex, 'math')[0];
  if (!math) return null;
  const latex = textOf(
    byTag(math, 'annotation')[0] ?? { childNodes: [] }
  ).trim();
  const semantics = byTag(math, 'semantics')[0];
  const body = semantics
    ? semantics.childNodes.filter((n) => n.nodeName !== 'annotation')
    : [];
  for (const node of findAll(
    math,
    (n) => attr(n, 'mathvariant') in ALPHABETS
  )) {
    for (const text of findAll(node, (n) => n.nodeName === '#text')) {
      text.value = mathLetters(text.value, attr(node, 'mathvariant'));
    }
    node.attrs = node.attrs.filter((a) => a.name !== 'mathvariant');
  }
  const plain = body.map(textOf).join('');
  return {
    display: attr(math, 'display') === 'block',
    mathml: `<math xmlns="http://www.w3.org/1998/Math/MathML"${attr(math, 'display') === 'block' ? ' display="block"' : ''}>${serialize({ nodeName: '#document-fragment', childNodes: body })}</math>`,
    length: plain.length,
    // x² se quedaría en «x2»: si hay estructura, mejor el LaTeX.
    text: byTag(math, ...STRUCTURE).length ? latex : plain
  };
}

/* ----------------------------------------------------------------- código */

/** Los colores de src/scss/prism-theme.scss que se distinguen del texto. */
const CODE_TEXT = '#9cdcfe';
const CODE_COLORS = {
  comment: '#6a9955',
  prolog: '#6a9955',
  doctype: '#6a9955',
  cdata: '#6a9955',
  tag: '#569cd6',
  boolean: '#569cd6',
  section: '#569cd6',
  header: '#569cd6',
  number: '#b5cea8',
  function: '#dcdcaa',
  'function-name': '#dcdcaa',
  constant: '#51b6c4',
  symbol: '#51b6c4',
  property: '#51b6c4',
  builtin: '#4ec9b0',
  'class-name': '#4ec9b0',
  keyword: '#c586c0',
  selector: '#c586c0',
  atrule: '#c586c0',
  important: '#c586c0',
  string: '#ce9169',
  char: '#ce9169',
  'attr-value': '#ce9169',
  'triple-quoted-string': '#ce9169',
  'template-string': '#ce9169',
  url: '#67cdcc',
  regex: '#d16969',
  operator: '#d4d4d4',
  punctuation: '#d4d4d4'
};
const LANGUAGE_COLORS = {
  yaml: {
    atrule: '#569cd6',
    key: '#569cd6',
    tag: '#4ec9b0',
    important: '#4ec9b0'
  }
};

/** HTML de un código con el color de cada token en la propia etiqueta. */
function colorCode(code, language) {
  const grammar = Prism.languages[language];
  if (!grammar) return escapeHtml(code);
  const colors = { ...CODE_COLORS, ...LANGUAGE_COLORS[language] };
  const paint = (token, color) => {
    if (Array.isArray(token)) return token.map((t) => paint(t, color)).join('');
    if (typeof token === 'string') return escapeHtml(token);
    const names = [token.type, ...[token.alias ?? []].flat()];
    const own = names.map((name) => colors[name]).find(Boolean);
    const html = paint(token.content, own ?? color);
    // !important: los lectores quitan los colores que no lo llevan.
    return own && own !== color
      ? `<span style="color:${own} !important">${html}</span>`
      : html;
  };
  return paint(Prism.tokenize(code, grammar), CODE_TEXT);
}

const codeHtml = (code, language) =>
  `<pre style="background:#1e1e1e !important;color:${CODE_TEXT} !important;padding:12px 16px;overflow-x:auto"><code${language ? ` class="language-${language}"` : ''} style="color:${CODE_TEXT} !important">${colorCode(code, language)}</code></pre>`;

/* ----------------------------------------------------------------- salida */

/** El artículo completo para el RSS. `context`: lang, url, siteUrl, images, imagesUrl. */
export function feedHtml(page, context) {
  const root = parseFragment(splitPage(page)[1]);
  for (const { original, html } of replacements(root, context))
    replaceWith(original, html);

  // Los gráficos de los que no hay imagen se quedan con un solo dibujo.
  for (const drawing of byClass(root, 'echart__static')) {
    drawing.childNodes = byClass(drawing, 'echart__medium');
  }
  for (const katex of byClass(root, 'katex')) {
    const math = formula(katex);
    if (!math) continue;
    const outer = hasClass(katex.parentNode, 'katex-display')
      ? katex.parentNode
      : katex;
    const text = escapeHtml(math.text);
    // Una fórmula larga dentro de un párrafo no se parte: se desplaza.
    const scroll =
      math.length > 25
        ? ' style="display:inline-block;max-width:100%;overflow-x:auto;vertical-align:middle"'
        : '';
    replaceWith(
      outer,
      math.display
        ? `<span class="display" data-latex="${text}" style="display:block;overflow-x:auto">${math.mathml}</span>`
        : `<span data-latex="${text}"${scroll}>${math.mathml}</span>`
    );
  }
  for (const title of byClass(root, 'code-block__title')) {
    const [file] = title.childNodes.filter((n) => n.nodeName === 'span');
    replaceWith(
      title,
      `<p><strong>${escapeHtml(textOf(file ?? title))}</strong></p>`
    );
  }
  for (const pre of byTag(root, 'pre')) {
    replaceWith(
      pre,
      codeHtml(textOf(pre).replace(/\n$/, ''), codeLanguage(pre))
    );
  }
  for (const input of byTag(root, 'input')) {
    replaceWith(input, attr(input, 'checked') === undefined ? '☐' : '☑');
  }

  const absolute = (url) =>
    url.startsWith('#')
      ? `${context.url}${url}`
      : new URL(url, `${context.siteUrl}/`).href;
  for (const node of findAll(root, (n) => n.attrs)) {
    for (const name of ['href', 'src']) {
      const value = attr(node, name);
      if (value) setAttr(node, name, absolute(value));
    }
    // Las clases son de los estilos de la web, menos las que usan los lectores.
    node.attrs = node.attrs.filter(
      (a) =>
        a.name !== 'id' &&
        a.name !== 'data-echart' &&
        !(a.name === 'class' && !/^(display|language-\S+)$/.test(a.value)) &&
        !(a.name === 'style' && a.value.startsWith('--h'))
    );
  }
  // Emojis escritos como :nombre:, salvo en el código.
  const inCode = (n) =>
    n && (['code', 'pre', 'math'].includes(n.nodeName) || inCode(n.parentNode));
  for (const text of findAll(root, (n) => n.nodeName === '#text')) {
    if (!inCode(text)) text.value = joypixels.shortnameToUnicode(text.value);
  }
  return serialize(root).trim();
}

/** La página con marcas para los lectores que la descargan. Se ve igual. */
export function markPage(page, context) {
  const [before, article, after] = splitPage(page);
  const root = parseFragment(article);
  for (const { original, html } of replacements(
    root,
    context,
    ' class="solo-lector"'
  )) {
    setAttr(original, 'hidden', '');
    insertAfter(original, html);
  }
  for (const katex of byClass(root, 'katex')) {
    const math = formula(katex);
    if (!math) continue;
    if (math.display) setAttr(katex, 'class', 'katex display');
    setAttr(katex, 'data-latex', math.text);
    for (const html of byClass(katex, 'katex-html'))
      setAttr(html, 'hidden', '');
  }
  // El lenguaje se pegaría al nombre del fichero: «compose.ymlyaml».
  for (const language of byClass(root, 'code-block__lang'))
    setAttr(language, 'hidden', '');
  // «Volver al blog» no es parte del texto.
  const head = before.replace(/<a [^>]*class="[^"]* back"/, '$& hidden');
  return head + serialize(root) + after;
}
