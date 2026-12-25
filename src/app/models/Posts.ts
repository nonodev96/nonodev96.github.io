export interface Post_t {
  postId: number;
  slug: string;
  filename: string;
  title: string;
  cover: string;
  chips: PostChip_t[];
  authors: PostAuthor_t[];
  summary: string;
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
