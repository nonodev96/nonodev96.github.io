/**
 * El índice del buscador (/buscar y /en/search): el texto de cada página ya
 * pre-renderizada, en search-es.json y search-en.json. Lo lee
 * src/app/portfolio/pages/search/search-index.ts.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}

const SKIPPED_TAGS = [
  'script',
  'style',
  'svg',
  'button',
  'select',
  'form',
  'nav',
  'template'
];
/** Las fórmulas repiten su texto, y lo de los lectores de RSS está ya en la página. */
const SKIPPED_CLASSES = ['katex', 'solo-lector', 'back', 'related'];

function textOf(node) {
  if (node.nodeName === '#text') return node.value;
  if (SKIPPED_TAGS.includes(node.nodeName)) return ' ';
  if (attr(node, 'aria-hidden') === 'true') return ' ';
  const classes = (attr(node, 'class') ?? '').split(/\s+/);
  if (SKIPPED_CLASSES.some((name) => classes.includes(name))) return ' ';
  const text = (node.childNodes ?? []).map(textOf).join('');
  // Los elementos en línea no separan palabras: re<b>cor</b>te.
  return ['a', 'b', 'code', 'em', 'i', 'span', 'strong', 'sub', 'sup'].includes(
    node.nodeName
  )
    ? text
    : ` ${text} `;
}

const clean = (text) => text.replace(/\s+/g, ' ').trim();

async function readPage(root, path) {
  const nodes = [
    ...walk(parse(await readFile(join(root, path, 'index.html'), 'utf8')))
  ];
  const find = (test) => nodes.find(test);
  const title = find(
    (n) => n.nodeName === 'title' && n.parentNode.nodeName === 'head'
  );
  const description = find(
    (n) => n.nodeName === 'meta' && attr(n, 'name') === 'description'
  );
  const main = find((n) => n.nodeName === 'main');
  return {
    path,
    title: clean(title.childNodes[0].value.split(' | ')[0]),
    description: clean(attr(description, 'content')),
    text: clean(textOf(main))
  };
}

/** `routes`: las páginas del sitemap, sin la barra final. */
export async function writeSearchIndex(root, routes) {
  const isEnglish = (route) => route === '/en' || route.startsWith('/en/');
  // El propio buscador no se busca.
  const searchable = routes.filter(
    (route) => !['/buscar', '/en/search'].includes(route)
  );
  for (const [lang, own] of [
    ['es', searchable.filter((route) => !isEnglish(route))],
    ['en', searchable.filter(isEnglish)]
  ]) {
    const pages = await Promise.all(own.map((route) => readPage(root, route)));
    await writeFile(join(root, `search-${lang}.json`), JSON.stringify(pages));
  }
}
