import { RenderMode, type ServerRoute } from '@angular/ssr';

import {
  CODE_TASKS,
  codeTaskPath,
  GAME_TASKS,
  gameTaskPath,
  IMAGE_TASKS,
  imageTaskPath,
  LANGS,
  type PageKey_t,
  PDF_TASKS,
  pagePath,
  pdfTaskPath,
  TOOL_KEYS,
  toolPath,
  VIDEO_TASKS,
  videoTaskPath
} from '@app/portfolio/i18n/lang';
import { TALK_DECKS } from '@app/portfolio/slides/talks';
import listArticles from '../assets/blog/list-articles.json';

const PAGES: PageKey_t[] = [
  'home',
  'projects',
  'workshops',
  'blog',
  'cv',
  'tools',
  'search'
];

/**
 * Páginas que se generan como HTML estático al compilar (`ng build`), en
 * español y en inglés. GitHub Pages sirve cada una con su propio index.html,
 * así que un enlace directo a /blog/<slug> o /en/blog/<slug> devuelve 200 con
 * el contenido y sus metadatos, en lugar del 404 de la SPA.
 *
 * El resto (páginas que no existen) se resuelve en el navegador.
 */
export const serverRoutes: ServerRoute[] = [
  ...LANGS.flatMap((lang): ServerRoute[] => [
    ...PAGES.map(
      (key): ServerRoute => ({
        path: pagePath(lang, key).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...TOOL_KEYS.map(
      (tool): ServerRoute => ({
        path: toolPath(lang, tool).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...PDF_TASKS.map(
      (task): ServerRoute => ({
        path: pdfTaskPath(lang, task).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...IMAGE_TASKS.map(
      (task): ServerRoute => ({
        path: imageTaskPath(lang, task).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...VIDEO_TASKS.map(
      (task): ServerRoute => ({
        path: videoTaskPath(lang, task).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...CODE_TASKS.map(
      (task): ServerRoute => ({
        path: codeTaskPath(lang, task).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    ...GAME_TASKS.map(
      (task): ServerRoute => ({
        path: gameTaskPath(lang, task).slice(1),
        renderMode: RenderMode.Prerender
      })
    ),
    {
      path: `${pagePath(lang, 'blog').slice(1)}/:slug`,
      renderMode: RenderMode.Prerender,
      async getPrerenderParams() {
        return listArticles.data.map(({ slug }) => ({ slug }));
      }
    },
    {
      path: `${pagePath(lang, 'workshops').slice(1)}/:slug`,
      renderMode: RenderMode.Prerender,
      async getPrerenderParams() {
        return TALK_DECKS.map(({ slug }) => ({ slug }));
      }
    }
  ]),
  // Direcciones antiguas: una página estática que lleva a la nueva, para que no
  // respondan con un 404. Las rutas de destino están en app.routes.ts.
  ...[
    'talleres',
    'en/workshops',
    'premios',
    'en/awards',
    'article',
    'pomodoro'
  ].map((path): ServerRoute => ({ path, renderMode: RenderMode.Prerender })),
  {
    path: 'article/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return listArticles.data.map(({ slug }) => ({ slug }));
    }
  },
  { path: '**', renderMode: RenderMode.Client }
];
