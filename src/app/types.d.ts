import type { Post_t } from '@app/models/Posts';

export type Language_t = 'es-ES' | 'en-GB';

export type FileBlog_t = {
  id: number;
  name: string;
  filename: string;
  /** Versión en inglés de la entrada, si existe (p. ej. 006_x.en.md). */
  filename_en?: string;
  slug: string;
};

export type InfoBlog_t = {
  data: FileBlog_t[];
};

export type Matter_t = {
  attributes: Post_t;
  body: string;
};
