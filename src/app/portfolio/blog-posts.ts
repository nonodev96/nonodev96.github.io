import { PendingTasks, inject } from '@angular/core';
import type { Post_t } from '@app/models/Posts';
import { BlogService } from '@app/services/blog/blog.service';

/** Posts que no se listan en el blog público (p. ej. la guía de estilo de Markdown). */
const HIDDEN_SLUGS = ['template-markdown'];

export interface BlogEntry_t {
  slug: string;
  title: string;
  summary: string;
  date: string;
  readingTime: string;
  categories: string[];
}

function toEntry(post: Post_t, slug: string): BlogEntry_t {
  const chips = post.chips ?? [];
  return {
    slug,
    title: (post.title ?? '').trim(),
    summary: post.summary ?? '',
    date: chips.find((c) => c.icon?.includes('calendar'))?.label ?? '',
    readingTime: chips.find((c) => c.icon?.includes('clock'))?.label ?? '',
    categories: post.categories ?? []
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
