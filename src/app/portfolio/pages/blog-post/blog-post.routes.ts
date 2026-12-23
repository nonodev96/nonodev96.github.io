import type { Routes } from '@angular/router';

import { PortfolioBlogPostPage } from './blog-post.page';
import { blogPostResolver } from './blog-post.resolver';

/**
 * Van aparte de app.routes.ts para que lo que carga una entrada no entre en el
 * bundle inicial. El slug y el idioma se heredan de la ruta padre.
 */
export const BLOG_POST_ROUTES: Routes = [
  {
    path: '',
    component: PortfolioBlogPostPage,
    resolve: { post: blogPostResolver }
  }
];
