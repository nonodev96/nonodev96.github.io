import { inject } from '@angular/core';
import type { Post_t } from '@app/models/Posts';
import { BlogService } from '@app/services/blog/blog.service';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';

/** Posts que no se listan en el blog público (p. ej. la guía de estilo de Markdown). */
const HIDDEN_SLUGS = ['template-markdown'];

export interface BlogEntry_t {
  slug: string;
  title: string;
  summary: string;
  date: string;
  readingTime: string;
  categories: string[];
  /** Idioma en que está escrita la entrada cargada. */
  lang: Lang_t;
}

function toEntry(post: Post_t, slug: string, lang: Lang_t): BlogEntry_t {
  const chips = post.chips ?? [];
  return {
    slug,
    title: (post.title ?? '').trim(),
    summary: post.summary ?? '',
    date: chips.find((c) => c.icon?.includes('calendar'))?.label ?? '',
    readingTime: chips.find((c) => c.icon?.includes('clock'))?.label ?? '',
    categories: post.categories ?? [],
    lang
  };
}

/**
 * Carga los posts de src/assets/blog, del más reciente al más antiguo. En
 * inglés usa la versión .en.md de cada entrada cuando existe.
 */
export function injectBlogEntries(): () => Promise<BlogEntry_t[]> {
  const blog = inject(BlogService);
  const i18n = inject(I18nService);
  return async () => {
    const lang = i18n.lang();
    const list = await blog.getListPosts();
    const visible = list.data.filter((p) => !HIDDEN_SLUGS.includes(p.slug));
    const entries = await Promise.all(
      visible.map(async (item) => {
        const english = lang === 'en' && item.filename_en;
        const file = english ? item.filename_en! : item.filename;
        const post = await blog.getPostMatterByFilename(file);
        return toEntry(post, item.slug, english ? 'en' : 'es');
      })
    );
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  };
}
