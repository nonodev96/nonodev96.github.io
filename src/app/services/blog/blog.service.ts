import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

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

  /**
   * HttpClient (y no fetch) para que, al pre-renderizar, la respuesta viaje en
   * el HTML (TransferState) y el navegador no la vuelva a pedir. Con
   * `transfer` a false no viaja: para lo que solo se usa al compilar.
   */
  async getListPosts(transfer = true): Promise<InfoBlog_t> {
    return firstValueFrom(
      this.http.get<InfoBlog_t>(this.apiUrl_ListArticles, {
        transferCache: transfer
      })
    );
  }

  async getPostByFilename(filename: string, transfer = true): Promise<string> {
    return firstValueFrom(
      this.http.get(this.apiUrl_Post + filename, {
        responseType: 'text',
        transferCache: transfer
      })
    );
  }

  async getPostMatterByFilename(
    filename: string,
    transfer = true
  ): Promise<Post_t> {
    const post: string = await this.getPostByFilename(filename, transfer);
    // Aparte: la portada y el listado ya traen sus datos en el HTML y no lo usan.
    const { default: matter } = await import('front-matter');
    const { attributes, body } = matter(post) as Matter_t;
    return toPost(attributes, body);
  }

  /**
   * Con lang 'en' carga la versión en inglés si la entrada la tiene; si no,
   * la española. Devuelve también el idioma de lo que ha cargado y si la
   * entrada está traducida.
   */
  async getPostMatterBySlug(
    slug: string,
    lang: 'es' | 'en' = 'es'
  ): Promise<Post_t & { lang: 'es' | 'en'; translated: boolean }> {
    const listPosts: InfoBlog_t = await this.getListPosts();
    const itemPost: FileBlog_t = listPosts.data.filter(
      (item) => item.slug === slug
    )[0];
    const english = lang === 'en' && itemPost.filename_en;
    const filename = english ? itemPost.filename_en! : itemPost.filename;
    const post = await this.getPostMatterByFilename(filename);
    return {
      ...post,
      lang: english ? 'en' : 'es',
      translated: !!itemPost.filename_en
    };
  }
}
