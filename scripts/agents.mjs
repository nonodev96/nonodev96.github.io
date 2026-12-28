/**
 * Archivos para agentes de IA y modelos de lenguaje:
 *
 *  - llms.txt, el índice de la web en Markdown (https://llmstxt.org). También lo
 *    lee la herramienta de búsqueda de WebMCP (src/app/services/webmcp).
 *  - index.md, una copia en Markdown junto a cada artículo.
 *  - .well-known/agent-skills/nonodev96/SKILL.md, cómo usar esta web.
 *  - .well-known/agent-skills/index.json, la lista de guías con la huella de cada
 *    una (https://github.com/cloudflare/agent-skills-discovery-rfc).
 *  - .well-known/ai-catalog.json, el manifiesto que anuncia lo anterior (Agentic
 *    Resource Discovery, https://github.com/ards-project/ard-spec). Lighthouse lo
 *    lee con su otro nombre, .well-known/ard.json.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parse } from 'parse5';

const SKILL = '.well-known/agent-skills/nonodev96/SKILL.md';

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}

/** Título y descripción de una página ya pre-renderizada. */
async function readMeta(file) {
  const nodes = [...walk(parse(await readFile(file, 'utf8')))];
  const title = nodes.find(
    (n) => n.nodeName === 'title' && n.parentNode.nodeName === 'head'
  );
  const description = nodes.find(
    (n) => n.nodeName === 'meta' && attr(n, 'name') === 'description'
  );
  const clean = (text) => text.replace(/\s+/g, ' ').trim();
  return {
    // Los corchetes romperían el enlace de Markdown.
    title: clean(title.childNodes[0].value.split(' | ')[0]).replace(
      /[[\]]/g,
      ''
    ),
    description: clean(attr(description, 'content'))
  };
}

const SECTIONS = [
  ['Páginas', () => true],
  ['Blog', (path) => path.startsWith('/blog/')],
  ['Charlas', (path) => path.startsWith('/charlas/')],
  ['Herramientas', (path) => path.startsWith('/herramientas/')]
];

async function llmsTxt(root, routes, pageUrl, siteUrl) {
  const lines = new Map(
    await Promise.all(
      routes.map(async (route) => {
        const { title, description } = await readMeta(
          join(root, route, 'index.html')
        );
        return [route, `- [${title}](${pageUrl(route)}): ${description}`];
      })
    )
  );
  const isEnglish = (route) => route === '/en' || route.startsWith('/en/');
  const spanish = routes.filter((route) => !isEnglish(route));
  const blocks = SECTIONS.map(([name, matches], i) => {
    const later = SECTIONS.slice(i + 1);
    const own = spanish.filter(
      (route) =>
        matches(route) && !(i === 0 && later.some(([, other]) => other(route)))
    );
    return `## ${name}\n\n${own.map((route) => lines.get(route)).join('\n')}`;
  });
  return `# Antonio Mudarra Machuca (nonodev96)

> Portfolio y blog de Antonio Mudarra Machuca, ingeniero de software full-stack, cloud e IA: proyectos, charlas, artículos, CV y herramientas gratuitas que funcionan en el navegador.

La web está en español y en inglés (bajo \`/en/\`). Las herramientas procesan los archivos en el propio navegador, sin subirlos a ningún servidor. Cada artículo tiene una copia en Markdown: se añade \`index.md\` a su dirección. Los artículos completos también están en el RSS: ${siteUrl}/rss.xml (español) y ${siteUrl}/en/rss.xml (inglés).

${blocks.join('\n\n')}

## Optional

${routes
  .filter(isEnglish)
  .map((route) => lines.get(route))
  .join('\n')}
`;
}

const SKILL_DESCRIPTION =
  'Find and read the articles, talks, projects and CV of Antonio Mudarra Machuca (nonodev96), and point people to the free in-browser tools of the site (PDF editor, image editor, video editor, JSON and CSV tools, regex tester, JWT decoder, code to image, Git history of a file, QR codes, passwords, color contrast, encoders, Pomodoro, file sharing between nearby devices). Use it when someone asks about the author, about adversarial machine learning articles in Spanish or English, or for one of those tools.';

const skillMd = (siteUrl) => `---
name: nonodev96
description: ${SKILL_DESCRIPTION}
---

# nonodev96.github.io

Static website in Spanish (root) and English (under \`/en/\`). There is no API and no account.

## Find a page

1. Read ${siteUrl}/llms.txt. It lists every page with its title, URL and description. English pages are under "Optional".
2. Open the page. The full text is in the HTML, so no JavaScript is needed to read it. Blog articles also have a Markdown copy: add \`index.md\` to their URL.

To read many articles at once, use the feeds, which carry the full text:

- ${siteUrl}/en/rss.xml (blog, English)
- ${siteUrl}/rss.xml (blog, Spanish)
- ${siteUrl}/en/talks/rss.xml (talks, English)
- ${siteUrl}/charlas/rss.xml (talks, Spanish)

## Tools

The tools at ${siteUrl}/en/tools/ need a browser. Files are processed on the person's device and are not uploaded (Git history reads its file straight from GitHub), so send the person the link to the right tool instead of asking for the file.

In a browser with WebMCP, every page registers \`search_site\` and \`open_page\`.
`;

const skillIndex = (skill) => ({
  $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
  skills: [
    {
      name: 'nonodev96',
      type: 'skill-md',
      description: SKILL_DESCRIPTION,
      url: `/${SKILL}`,
      digest: `sha256:${createHash('sha256').update(skill).digest('hex')}`
    }
  ]
});

const ard = (siteUrl) => {
  const { hostname } = new URL(siteUrl);
  return {
    specVersion: '1.0',
    entries: [
      {
        identifier: `urn:air:${hostname}:nonodev96:skill`,
        displayName: 'nonodev96: articles, talks and browser tools',
        type: 'text/markdown; profile="urn:air:agent-skills"',
        url: `${siteUrl}/${SKILL}`,
        description:
          'How to find the articles, talks, projects and CV of Antonio Mudarra Machuca, and the free in-browser tools of the website.',
        representativeQueries: [
          'Who is Antonio Mudarra Machuca (nonodev96)?',
          'Artículos en español sobre ataques y defensas de modelos de IA',
          'Free tool to merge or sign a PDF in the browser without uploading it',
          'Quitar el fondo de una imagen sin subirla a un servidor'
        ]
      }
    ]
  };
};

/** `routes`: las páginas del sitemap, sin la barra final. */
export async function writeAgentFiles(root, routes, pageUrl, siteUrl) {
  const write = async (file, text) => {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), text);
  };
  await write('llms.txt', await llmsTxt(root, routes, pageUrl, siteUrl));
  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  const skill = skillMd(siteUrl);
  await write(SKILL, skill);
  await write('.well-known/agent-skills/index.json', json(skillIndex(skill)));
  for (const name of ['ai-catalog', 'ard']) {
    await write(`.well-known/${name}.json`, json(ard(siteUrl)));
  }
}

/* ------------------------------------------------------ artículos en Markdown */

/** Los bloques que en la web son una animación, y que como JSON no dicen nada. */
const WIDGET_RE = /^```(?:quantum|adversarial)\n([\s\S]*?)^```$/gm;

function articleMarkdown(post, url) {
  const body = post.body
    .replace(WIDGET_RE, (_, json) => {
      const { title, caption } = JSON.parse(json);
      const label =
        post.contentLang === 'en'
          ? 'Interactive animation'
          : 'Animación interactiva';
      const text = [title, caption].filter(Boolean).join('. ');
      return `> ${label}: ${text.replace(/\s+/g, ' ')}`;
    })
    // Los enlaces de la web, con la dirección completa.
    .replace(/\]\(\/(?!\/)/g, `](${new URL('/', url).href}`);
  // Un texto JSON también es un texto YAML.
  const meta = {
    title: post.title,
    description: post.summary,
    author: 'Antonio Mudarra Machuca',
    date: post.date,
    ...(post.updated !== post.date ? { updated: post.updated } : {}),
    language: post.contentLang,
    url
  };
  const front = Object.entries(meta).map(
    ([key, value]) => `${key}: ${JSON.stringify(value)}`
  );
  return `---\n${front.join('\n')}\n---\n\n# ${post.title}\n\n${body.trim()}\n`;
}

/** Una copia en Markdown junto a cada artículo, y el enlace a ella en su página. */
export async function writeArticleCopies(root, posts, pageUrl) {
  await Promise.all(
    posts.map(async (post) => {
      const dir = join(root, post.path);
      const url = pageUrl(post.path);
      await writeFile(join(dir, 'index.md'), articleMarkdown(post, url));
      const page = join(dir, 'index.html');
      const html = await readFile(page, 'utf8');
      const link = `<link rel="alternate" type="text/markdown" href="${url}index.md">`;
      await writeFile(
        page,
        html.replace('</head>', () => `${link}\n</head>`)
      );
    })
  );
}
