import type { Route, Routes } from '@angular/router';

import { LANG_PREFIX, type Lang_t, PAGE_PATHS } from '@app/portfolio/i18n/lang';
import { PortfolioLayoutComponent } from '@app/portfolio/layout/portfolio-layout.component';

/**
 * Páginas del portfolio de un idioma, con sus rutas traducidas. Se cargan
 * bajo demanda: el bundle inicial solo lleva el layout y cada página trae su
 * propio código.
 */
function portfolioRoutes(lang: Lang_t): Route {
  const path = PAGE_PATHS[lang];
  return {
    path: LANG_PREFIX[lang].slice(1),
    component: PortfolioLayoutComponent,
    data: { lang },
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('@app/portfolio/pages/home/home.page').then(
            (m) => m.PortfolioHomePage
          )
      },
      {
        path: path.projects,
        loadComponent: () =>
          import('@app/portfolio/pages/projects/projects.page').then(
            (m) => m.PortfolioProjectsPage
          )
      },
      {
        path: path.workshops,
        loadComponent: () =>
          import('@app/portfolio/pages/talks/talks.page').then(
            (m) => m.PortfolioTalksPage
          )
      },
      // Antes la página se llamaba Talleres / Workshops.
      {
        path: lang === 'es' ? 'talleres' : 'workshops',
        pathMatch: 'full',
        redirectTo: path.workshops
      },
      {
        path: path.blog,
        loadComponent: () =>
          import('@app/portfolio/pages/blog/blog.page').then(
            (m) => m.PortfolioBlogPage
          )
      },
      {
        path: `${path.blog}/:slug`,
        loadComponent: () =>
          import('@app/portfolio/pages/blog-post/blog-post.page').then(
            (m) => m.PortfolioBlogPostPage
          )
      },
      {
        path: path.awards,
        loadComponent: () =>
          import('@app/portfolio/pages/awards/awards.page').then(
            (m) => m.PortfolioAwardsPage
          )
      },
      {
        path: path.cv,
        loadComponent: () =>
          import('@app/portfolio/pages/cv/cv.page').then(
            (m) => m.PortfolioCvPage
          )
      }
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
    loadComponent: () =>
      import('@app/layouts/main/layout-main.component').then(
        (m) => m.LayoutMainComponent
      ),
    children: [
      {
        path: 'home',
        data: { breadcrumb: 'home' },
        loadComponent: () =>
          import('@app/pages/home/home.component').then((m) => m.HomeComponent)
      },
      {
        path: 'pomodoro',
        data: { breadcrumb: 'Pomodoro' },
        loadComponent: () =>
          import('@app/pages/pomodoro/pomodoro.page').then(
            (m) => m.PomodoroPage
          )
      },
      {
        path: 'dashboard',
        data: { breadcrumb: 'Dashboard' },
        loadComponent: () =>
          import('@app/pages/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          )
      }
    ]
  },
  {
    path: 'article',
    loadChildren: () =>
      import('@app/layouts/article/article.routes').then(
        (m) => m.ARTICLE_ROUTES
      )
  },
  {
    path: 'error404',
    loadComponent: () =>
      import('@app/layouts/error404/error404.component').then(
        (m) => m.Error404Component
      )
  },
  { path: '**', redirectTo: '/error404' }
];
