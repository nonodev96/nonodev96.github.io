import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';

import type { Post_t } from '@app/models/Posts';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { BlogService } from '@app/services/blog/blog.service';

export type LoadedPost_t = Post_t & { lang: Lang_t };

/**
 * Carga la entrada antes de crear la página. Así, al abrir una entrada ya
 * pre-renderizada, el artículo sigue en pantalla en lugar de vaciarse mientras
 * se carga otra vez. Devuelve null si la entrada no existe.
 */
export const blogPostResolver: ResolveFn<LoadedPost_t | null> = async (route) => {
  const blog = inject(BlogService);
  const lang = route.data['lang'] === 'en' ? 'en' : 'es';
  try {
    return await blog.getPostMatterBySlug(route.paramMap.get('slug') ?? '', lang);
  } catch {
    return null;
  }
};
