import {
  inject,
  makeStateKey,
  PendingTasks,
  TransferState
} from '@angular/core';
import type { Post_t } from '@app/models/Posts';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { BlogService } from '@app/services/blog/blog.service';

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
      if (!/^\S+\s*(quantum|adversarial|echarts)\b/.test(block))
        code += countWords(block);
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

/** Los datos del listado, ya calculados al pre-renderizar. */
const entriesKey = (lang: Lang_t) =>
  makeStateKey<BlogEntry_t[]>(`blog-entries-${lang}`);

/**
 * Carga los posts de src/assets/blog, del más reciente al más antiguo. En
 * inglés usa la versión .en.md de cada entrada cuando existe.
 *
 * En el HTML pre-renderizado viajan solo los datos del listado (TransferState),
 * no los artículos enteros. Si ya están, `onLoad` se llama al momento.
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
  const state = inject(TransferState);
  return async (onLoad) => {
    const key = entriesKey(i18n.lang());
    const known = state.get(key, null);
    if (known) {
      onLoad(known);
      return;
    }
    const done = pendingTasks.add();
    try {
      const entries = await loadEntries(blog, i18n.lang());
      state.set(key, entries);
      onLoad(entries);
    } finally {
      done();
    }
  };
}

/**
 * Las entradas para seguir leyendo tras `slug`: las que comparten más temas y,
 * a igualdad, las más recientes.
 */
export function relatedEntries(
  entries: BlogEntry_t[],
  slug: string,
  count = 3
): BlogEntry_t[] {
  const tags = new Set(entries.find((e) => e.slug === slug)?.tags);
  const shared = (entry: BlogEntry_t) =>
    entry.tags.filter((tag) => tags.has(tag)).length;
  // sort() es estable: conserva el orden por fecha de la lista.
  return entries
    .filter((e) => e.slug !== slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, count);
}

async function loadEntries(
  blog: BlogService,
  lang: Lang_t
): Promise<BlogEntry_t[]> {
  const list = await blog.getListPosts(false);
  const visible = list.data.filter((p) => !HIDDEN_SLUGS.includes(p.slug));
  const entries = await Promise.all(
    visible.map(async (item) => {
      const english = lang === 'en' && item.filename_en;
      const file = english ? item.filename_en! : item.filename;
      const post = await blog.getPostMatterByFilename(file, false);
      return toEntry(post, item.slug, english ? 'en' : 'es');
    })
  );
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}
