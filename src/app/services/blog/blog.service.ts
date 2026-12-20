import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import matter from 'front-matter';

import type { InfoBlog_t, FileBlog_t, Matter_t } from '@app/types';
import type { Post_t } from '@app/models/Posts';
import { toPost } from '@app/shared/utils';

@Injectable({
  providedIn: 'root'
})
export class BlogService {
  private http = inject(HttpClient);

  private apiUrl_ListArticles = '/assets/blog/list-articles.json';
  private apiUrl_Post = '/assets/blog/';

  async getListPosts(): Promise<InfoBlog_t> {
    // HttpClient (y no fetch) para que, al pre-renderizar, la respuesta viaje
    // en el HTML (TransferState) y el navegador no la vuelva a pedir.
    return firstValueFrom(this.http.get<InfoBlog_t>(this.apiUrl_ListArticles));
  }

  async getPostById(id: number): Promise<string> {
    const listPosts: InfoBlog_t = await this.getListPosts();
    const itemPost: FileBlog_t = listPosts.data.filter(
      (item) => item.id === id
    )[0];
    return this.getPostByFilename(itemPost.filename);
  }

  async getPostBySlug(slug: string): Promise<string> {
    const listPosts: InfoBlog_t = await this.getListPosts();
    const itemPost: FileBlog_t = listPosts.data.filter(
      (item) => item.slug === slug
    )[0];
    return this.getPostByFilename(itemPost.filename);
  }

  async getPostByFilename(filename: string): Promise<string> {
    return firstValueFrom(
      this.http.get(this.apiUrl_Post + filename, { responseType: 'text' })
    );
  }

  async getPostMatterByFilename(filename: string): Promise<Post_t> {
    const post: string = await this.getPostByFilename(filename);
    const { attributes, body } = matter(post) as Matter_t;
    return toPost(attributes, body);
  }

  async getPostMatterById(id: number): Promise<Post_t> {
    const listPosts: InfoBlog_t = await this.getListPosts();
    const itemPost: FileBlog_t = listPosts.data.filter(
      (item) => item.id === Number.parseInt(id.toString())
    )[0];
    const { filename } = itemPost;
    return await this.getPostMatterByFilename(filename);
  }

  /**
   * Con lang 'en' carga la versión en inglés si la entrada la tiene; si no,
   * la española. Devuelve también el idioma de lo que ha cargado.
   */
  async getPostMatterBySlug(
    slug: string,
    lang: 'es' | 'en' = 'es'
  ): Promise<Post_t & { lang: 'es' | 'en' }> {
    const listPosts: InfoBlog_t = await this.getListPosts();
    const itemPost: FileBlog_t = listPosts.data.filter(
      (item) => item.slug === slug
    )[0];
    const english = lang === 'en' && itemPost.filename_en;
    const filename = english ? itemPost.filename_en! : itemPost.filename;
    const post = await this.getPostMatterByFilename(filename);
    return { ...post, lang: english ? 'en' : 'es' };
  }
}
