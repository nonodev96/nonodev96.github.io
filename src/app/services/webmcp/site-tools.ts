import type { Router } from '@angular/router';

import { langFromUrl, toolPath } from '@app/portfolio/i18n/lang';
import { pageAction } from './page-actions';
import { registerTool } from './register-tool';
import { TOOL_LIST } from './tool-list';

interface Page_t {
  title: string;
  url: string;
  description: string;
}

const MAX_RESULTS = 10;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

let pages: Promise<Page_t[]> | undefined;

/** Todas las páginas de la web, de /llms.txt (lo genera scripts/agents.mjs). */
function loadPages(): Promise<Page_t[]> {
  pages ??= fetch('/llms.txt')
    .then((response) => {
      if (!response.ok) throw new Error(`llms.txt: ${response.status}`);
      return response.text();
    })
    .then((text) =>
      [...text.matchAll(/^- \[(.+?)\]\((\S+?)\): (.*)$/gm)].map(
        ([, title, url, description]) => ({ title, url, description })
      )
    )
    .catch((error) => {
      pages = undefined;
      throw error;
    });
  return pages;
}

/** Herramientas de WebMCP disponibles en todas las páginas. */
export async function registerSiteTools(
  document: Document,
  router: Router
): Promise<void> {
  await registerTool(document, {
    name: 'search_site',
    description:
      'Search the pages of this website: blog articles, talks, projects, CV and online tools (PDF, image and video editors, JSON, CSV, regex, QR codes, passwords, Pomodoro...). Returns title, URL and description of each match. Pages exist in Spanish and in English (under /en/).',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Words to look for, in Spanish or English.'
        },
        language: {
          type: 'string',
          enum: ['es', 'en'],
          description: 'Only pages in this language.'
        }
      },
      required: ['query']
    },
    readOnly: true,
    async execute({ query, language }: { query?: string; language?: string }) {
      const words = normalize(String(query ?? ''))
        .split(/\s+/)
        .filter(Boolean);
      const found = (await loadPages()).filter((page) => {
        const english = new URL(page.url).pathname.startsWith('/en/');
        if (language && (language === 'en') !== english) return false;
        const text = normalize(`${page.title} ${page.description}`);
        return words.length > 0 && words.every((word) => text.includes(word));
      });
      return { total: found.length, pages: found.slice(0, MAX_RESULTS) };
    }
  });

  await registerTool(document, {
    name: 'open_page',
    description:
      'Open a page of this website in the current tab. Use a URL returned by search_site.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL or path of the page, for example /en/blog/.'
        }
      },
      required: ['url']
    },
    async execute({ url }: { url?: string }) {
      const target = new URL(String(url), location.origin);
      const pages = await loadPages();
      const known = pages.some((page) => {
        const { origin, pathname } = new URL(page.url);
        return (
          pathname === target.pathname &&
          [origin, location.origin].includes(target.origin)
        );
      });
      if (!known) return { error: 'Page not found. Use search_site first.' };
      // Sin la barra final: el router la leería como un artículo sin nombre.
      const path = target.pathname.replace(/\/+$/, '') || '/';
      await router.navigateByUrl(path + target.search + target.hash);
      return { opened: location.href };
    }
  });

  for (const { name, page, description, inputSchema } of TOOL_LIST) {
    await registerTool(document, {
      name,
      description: `${description} Opens the page of the tool if it is not open yet.`,
      inputSchema,
      async execute(input) {
        if (!pageAction(name)) {
          await router.navigateByUrl(toolPath(langFromUrl(router.url), page));
        }
        const action = pageAction(name);
        if (!action)
          return { error: 'The page of the tool could not be opened.' };
        return { ...(await action(input)), page: location.href };
      }
    });
  }
}
