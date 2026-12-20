import { RenderMode, type ServerRoute } from '@angular/ssr';

import listArticles from '../assets/blog/list-articles.json';

/**
 * Páginas que se generan como HTML estático al compilar (`ng build`).
 * GitHub Pages sirve cada una con su propio index.html, así que un enlace
 * directo a /blog/<slug> devuelve 200 con el contenido y sus metadatos,
 * en lugar del 404 de la SPA.
 *
 * El resto (las secciones antiguas) se renderizan en el navegador.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'proyectos', renderMode: RenderMode.Prerender },
  { path: 'talleres', renderMode: RenderMode.Prerender },
  { path: 'blog', renderMode: RenderMode.Prerender },
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return listArticles.data.map(({ slug }) => ({ slug }));
    }
  },
  { path: 'premios', renderMode: RenderMode.Prerender },
  { path: 'cv', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client }
];
