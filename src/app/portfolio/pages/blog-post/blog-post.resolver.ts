import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';
import { type ResolveFn, Router } from '@angular/router';

import type { Post_t } from '@app/models/Posts';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { BlogService } from '@app/services/blog/blog.service';
import { loadPlugins } from './post-plugins';

export type LoadedPost_t = Post_t & {
  lang: Lang_t;
  /** Tiene versión en inglés. */
  translated: boolean;
};

/**
 * Carga la entrada antes de crear la página. Así, al abrir una entrada ya
 * pre-renderizada, el artículo sigue en pantalla en lugar de vaciarse mientras
 * se carga otra vez. En esa primera carga espera también a los plugins del
 * post (mermaid, emojis); al navegar dentro de la web los espera la página, que
 * mientras muestra «cargando». Devuelve null si la entrada no existe.
 */
export const blogPostResolver: ResolveFn<LoadedPost_t | null> = async (route) => {
  const blog = inject(BlogService);
  const lang = route.data['lang'] === 'en' ? 'en' : 'es';
  const firstLoad =
    isPlatformBrowser(inject(PLATFORM_ID)) && !inject(Router).navigated;
  try {
    const slug = route.paramMap.get('slug') ?? '';
    const post = await blog.getPostMatterBySlug(slug, lang);
    if (firstLoad) await loadPlugins(post.content);
    return post;
  } catch {
    return null;
  }
};
