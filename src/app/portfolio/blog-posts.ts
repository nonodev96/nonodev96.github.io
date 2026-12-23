import { PendingTasks, inject } from '@angular/core';
import type { Post_t } from '@app/models/Posts';
import { BlogService } from '@app/services/blog/blog.service';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';

/** Posts que no se listan en el blog público (p. ej. la guía de estilo de Markdown). */
const HIDDEN_SLUGS = ['template-markdown'];

/** Palabras por minuto al leer prosa y al leer código (el código se lee más despacio). */
const WPM_PROSE = 200;
const WPM_CODE = 100;

export interface BlogEntry_t {
  slug: string;
  title: string;
  summary: string;
  date: string;
  readingMinutes: number;
  tags: string[];
  /** Idioma en que está escrita la entrada cargada. */
  lang: Lang_t;
}

const countWords = (text: string) =>
  text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/**
 * Minutos de lectura estimados a partir del Markdown del post.
 * La prosa cuenta a 200 palabras por minuto y los bloques de código a 100;
 * los bloques ```echarts, ```quantum y ```adversarial (gráficos y animaciones) no cuentan.
 */
export function readingMinutes(markdown: string): number {
  let code = 0;
  const prose = (markdown ?? '').replace(
    /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm,
    (block) => {
      // Los gráficos y las animaciones no se leen: su JSON no cuenta.
      if (!/^\S+\s*(quantum|adversarial|echarts)\b/.test(block)) code += countWords(block);
      return ' ';
    }
  );
  const minutes = countWords(prose) / WPM_PROSE + code / WPM_CODE;
  return Math.max(1, Math.round(minutes));
}

export function postDate(post: Post_t): string {
  return post.chips?.find((c) => c.icon?.includes('calendar'))?.label ?? '';
}

function toEntry(post: Post_t, slug: string, lang: Lang_t): BlogEntry_t {
  return {
    slug,
    title: (post.title ?? '').trim(),
    summary: post.summary ?? '',
    date: postDate(post),
    readingMinutes: readingMinutes(post.content),
    tags: post.categories ?? [],
    lang
  };
}

/**
 * Carga los posts de src/assets/blog, del más reciente al más antiguo. En
 * inglés usa la versión .en.md de cada entrada cuando existe.
 *
 * Mientras carga, mantiene una tarea pendiente: así el pre-renderizado espera
 * a tener la lista antes de escribir el HTML. `onLoad` se llama dentro de esa
 * tarea para que el HTML ya incluya los posts.
 */
export function injectBlogEntries(): (
  onLoad: (posts: BlogEntry_t[]) => void
) => Promise<void> {
  const blog = inject(BlogService);
  const i18n = inject(I18nService);
  const pendingTasks = inject(PendingTasks);
  return async (onLoad) => {
    const done = pendingTasks.add();
    try {
      onLoad(await loadEntries(blog, i18n.lang()));
    } finally {
      done();
    }
  };
}

async function loadEntries(
  blog: BlogService,
  lang: Lang_t
): Promise<BlogEntry_t[]> {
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
}
