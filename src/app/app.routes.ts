import type { Route, Routes } from '@angular/router';

import {
  LANG_PREFIX,
  type Lang_t,
  PAGE_PATHS,
  TOOL_PATHS
} from '@app/portfolio/i18n/lang';
import { PortfolioLayoutComponent } from '@app/portfolio/layout/portfolio-layout.component';

/**
 * Páginas del portfolio de un idioma, con sus rutas traducidas. Se cargan
 * bajo demanda: el bundle inicial solo lleva el layout y cada página trae su
 * propio código.
 */
function portfolioRoutes(lang: Lang_t): Route {
  const path = PAGE_PATHS[lang];
  const tool = TOOL_PATHS[lang];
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
      },
      {
        path: path.tools,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/tools.page').then(
            (m) => m.PortfolioToolsPage
          )
      },
      {
        path: `${path.tools}/${tool.pomodoro}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/pomodoro/pomodoro.page').then(
            (m) => m.PomodoroPage
          )
      },
      {
        path: `${path.tools}/${tool.qr}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/qr/qr.page').then(
            (m) => m.QrPage
          )
      },
      {
        path: `${path.tools}/${tool.password}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/password/password.page').then(
            (m) => m.PasswordPage
          )
      },
      {
        path: `${path.tools}/${tool.contrast}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/contrast/contrast.page').then(
            (m) => m.ContrastPage
          )
      },
      {
        path: `${path.tools}/${tool.encoder}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/encoder/encoder.page').then(
            (m) => m.EncoderPage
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
  // El Pomodoro estaba suelto antes de existir la sección de herramientas
  { path: 'pomodoro', pathMatch: 'full', redirectTo: 'herramientas/pomodoro' },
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
