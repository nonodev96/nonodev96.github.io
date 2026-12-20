import type { Data, Route, Routes } from '@angular/router';

import { Error404Component } from '@app/layouts/error404/error404.component';
import { LayoutMainComponent } from '@app/layouts/main/layout-main.component';
import { DashboardComponent } from '@app/pages/dashboard/dashboard.component';
import { LayoutArticleComponent } from '@app/layouts/article/layout-article.component';

import { HomeComponent } from '@app/pages/home/home.component';
import { ListArticlesPage } from '@app/pages/list-articles/list-articles.page';
import { PostPage } from '@app/pages/post/post.page';
import { PomodoroPage } from '@app/pages/pomodoro/pomodoro.page';
import { PostResolverService } from '@app/shared/resolver/post-resolver.service';

import { PortfolioLayoutComponent } from '@app/portfolio/layout/portfolio-layout.component';
import { PortfolioHomePage } from '@app/portfolio/pages/home/home.page';
import { PortfolioProjectsPage } from '@app/portfolio/pages/projects/projects.page';
import { PortfolioWorkshopsPage } from '@app/portfolio/pages/workshops/workshops.page';
import { PortfolioBlogPage } from '@app/portfolio/pages/blog/blog.page';
import { PortfolioBlogPostPage } from '@app/portfolio/pages/blog-post/blog-post.page';
import { PortfolioAwardsPage } from '@app/portfolio/pages/awards/awards.page';
import { PortfolioCvPage } from '@app/portfolio/pages/cv/cv.page';
import {
  LANG_PREFIX,
  type Lang_t,
  PAGE_PATHS
} from '@app/portfolio/i18n/lang';

/** Páginas del portfolio de un idioma, con sus rutas traducidas. */
function portfolioRoutes(lang: Lang_t): Route {
  const path = PAGE_PATHS[lang];
  return {
    path: LANG_PREFIX[lang].slice(1),
    component: PortfolioLayoutComponent,
    data: { lang },
    children: [
      { path: '', pathMatch: 'full', component: PortfolioHomePage },
      { path: path.projects, component: PortfolioProjectsPage },
      { path: path.workshops, component: PortfolioWorkshopsPage },
      { path: path.blog, component: PortfolioBlogPage },
      { path: `${path.blog}/:slug`, component: PortfolioBlogPostPage },
      { path: path.awards, component: PortfolioAwardsPage },
      { path: path.cv, component: PortfolioCvPage }
    ]
  };
}

export const routes: Routes = [
  // Portfolio (Minimalism & Swiss Style): inglés bajo /en, español en la raíz
  portfolioRoutes('en'),
  portfolioRoutes('es'),
  // Enlaces antiguos del blog
  { path: 'article', pathMatch: 'full', redirectTo: 'blog' },
  { path: 'article/:slug', redirectTo: 'blog/:slug' },
  {
    path: '',
    component: LayoutMainComponent,
    children: [
      {
        path: 'home',
        data: { breadcrumb: 'home' },
        component: HomeComponent
      },
      {
        path: 'pomodoro',
        data: { breadcrumb: 'Pomodoro' },
        component: PomodoroPage
      },
      {
        path: 'dashboard',
        data: { breadcrumb: 'Dashboard' },
        component: DashboardComponent
      }
    ]
  },
  {
    path: 'article',
    component: LayoutArticleComponent,
    data: { breadcrumb: 'Articles' },
    children: [
      {
        path: '',
        data: { breadcrumb: 'List' },
        component: ListArticlesPage
      },
      {
        path: ':slug',
        data: {
          breadcrumb: (data: Data) => {
            if (data?.['post']) return `Post | ${data['post'].title}`;
            return 'Post';
          }
        },
        resolve: { post: PostResolverService },
        component: PostPage
      }
    ]
  },
  { path: 'error404', component: Error404Component },
  { path: '**', redirectTo: '/error404' }
];
