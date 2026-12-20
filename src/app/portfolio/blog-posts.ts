import { PendingTasks, inject } from '@angular/core';
import type { Post_t } from '@app/models/Posts';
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
}

const countWords = (text: string) =>
  text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/**
 * Minutos de lectura estimados a partir del Markdown del post.
 * La prosa cuenta a 200 palabras por minuto y los bloques de código a 100.
 */
export function readingMinutes(markdown: string): number {
  let code = 0;
  const prose = (markdown ?? '').replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, (block) => {
    code += countWords(block);
    return ' ';
  });
  const minutes = countWords(prose) / WPM_PROSE + code / WPM_CODE;
  return Math.max(1, Math.round(minutes));
}

export function postDate(post: Post_t): string {
  return post.chips?.find((c) => c.icon?.includes('calendar'))?.label ?? '';
}

function toEntry(post: Post_t, slug: string): BlogEntry_t {
  return {
    slug,
    title: (post.title ?? '').trim(),
    summary: post.summary ?? '',
    date: postDate(post),
    readingMinutes: readingMinutes(post.content),
    tags: post.categories ?? []
  };
}

/**
 * Carga los posts de src/assets/blog, del más reciente al más antiguo.
 *
 * Mientras carga, mantiene una tarea pendiente: así el pre-renderizado espera
 * a tener la lista antes de escribir el HTML. `onLoad` se llama dentro de esa
 * tarea para que el HTML ya incluya los posts.
 */
export function injectBlogEntries(): (
  onLoad: (posts: BlogEntry_t[]) => void
) => Promise<void> {
  const blog = inject(BlogService);
  const pendingTasks = inject(PendingTasks);
  return async (onLoad) => {
    const done = pendingTasks.add();
    try {
      onLoad(await loadEntries(blog));
    } finally {
      done();
    }
  };
}

async function loadEntries(blog: BlogService): Promise<BlogEntry_t[]> {
  const list = await blog.getListPosts();
  const visible = list.data.filter((p) => !HIDDEN_SLUGS.includes(p.slug));
  const entries = await Promise.all(
    visible.map(async (item) =>
      toEntry(await blog.getPostMatterByFilename(item.filename), item.slug)
    )
  );
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}
