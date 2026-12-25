export interface Post_t {
  postId: number;
  slug: string;
  filename: string;
  title: string;
  cover: string;
  chips: PostChip_t[];
  authors: PostAuthor_t[];
  summary: string;
  /** Resumen de 120 a 160 caracteres para los buscadores. Sin él se usa `summary`. */
  description?: string;
  /** Fecha del último cambio importante (YYYY-MM-DD), si lo ha habido. */
  updated?: string;
  keywords: string[];
  categories: string[];

  content: string;
}

export interface PostChip_t {
  id: number;
  label: string;
  icon: string;
}

export interface PostAuthor_t {
  id: number;
  name: string;
  image: string;
}
