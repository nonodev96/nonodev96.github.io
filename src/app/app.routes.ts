import type { Routes } from '@angular/router';

import { PortfolioLayoutComponent } from '@app/portfolio/layout/portfolio-layout.component';

/**
 * Las páginas se cargan bajo demanda: así el bundle inicial solo lleva el
 * layout del portfolio y cada página trae su propio código.
 */
export const routes: Routes = [
  // Portfolio (Minimalism & Swiss Style)
  {
    path: '',
    component: PortfolioLayoutComponent,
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
        path: 'proyectos',
        loadComponent: () =>
          import('@app/portfolio/pages/projects/projects.page').then(
            (m) => m.PortfolioProjectsPage
          )
      },
      {
        path: 'charlas',
        loadComponent: () =>
          import('@app/portfolio/pages/talks/talks.page').then(
            (m) => m.PortfolioTalksPage
          )
      },
      { path: 'talleres', pathMatch: 'full', redirectTo: 'charlas' },
      {
        path: 'blog',
        loadComponent: () =>
          import('@app/portfolio/pages/blog/blog.page').then(
            (m) => m.PortfolioBlogPage
          )
      },
      {
        path: 'blog/:slug',
        loadComponent: () =>
          import('@app/portfolio/pages/blog-post/blog-post.page').then(
            (m) => m.PortfolioBlogPostPage
          )
      },
      {
        path: 'premios',
        loadComponent: () =>
          import('@app/portfolio/pages/awards/awards.page').then(
            (m) => m.PortfolioAwardsPage
          )
      },
      {
        path: 'cv',
        loadComponent: () =>
          import('@app/portfolio/pages/cv/cv.page').then(
            (m) => m.PortfolioCvPage
          )
      }
    ]
  },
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
