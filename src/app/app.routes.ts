import type { Route, Routes, UrlSegment } from '@angular/router';

import {
  CODE_TASK_PATHS,
  CV_SECTIONS,
  GAME_TASK_PATHS,
  IMAGE_TASK_PATHS,
  IMAGE_TASKS,
  LANG_PREFIX,
  type Lang_t,
  PAGE_PATHS,
  PDF_TASK_PATHS,
  PDF_TASKS,
  TOOL_PATHS,
  VIDEO_TASK_PATHS,
  VIDEO_TASKS
} from '@app/portfolio/i18n/lang';
import { PortfolioLayoutComponent } from '@app/portfolio/layout/portfolio-layout.component';
import { findTalkDeck } from '@app/portfolio/slides/talks';

/**
 * Páginas del portfolio de un idioma, con sus rutas traducidas. Se cargan
 * bajo demanda: el bundle inicial solo lleva el layout y cada página trae su
 * propio código.
 */
function portfolioRoutes(lang: Lang_t): Route {
  const path = PAGE_PATHS[lang];
  const tool = TOOL_PATHS[lang];
  const code = CODE_TASK_PATHS[lang];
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
        data: { lang },
        loadChildren: () =>
          import('@app/portfolio/pages/blog-post/blog-post.routes').then(
            (m) => m.BLOG_POST_ROUTES
          )
      },
      // Los premios tenían su propia página. Ahora están en el CV.
      {
        path: lang === 'es' ? 'premios' : 'awards',
        pathMatch: 'full',
        redirectTo: `${LANG_PREFIX[lang]}/${path.cv}#${CV_SECTIONS[lang].awards}`
      },
      {
        path: path.cv,
        loadComponent: () =>
          import('@app/portfolio/pages/cv/cv.page').then(
            (m) => m.PortfolioCvPage
          )
      },
      {
        path: path.search,
        loadComponent: () =>
          import('@app/portfolio/pages/search/search.page').then(
            (m) => m.PortfolioSearchPage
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
          import('@app/portfolio/pages/tools/qr/qr.page').then((m) => m.QrPage)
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
      },
      {
        path: `${path.tools}/${tool.pdf}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/pdf/pdf-home.page').then(
            (m) => m.PdfHomePage
          )
      },
      ...PDF_TASKS.map((task) => ({
        path: `${path.tools}/${tool.pdf}/${PDF_TASK_PATHS[lang][task]}`,
        data: { task },
        loadComponent: () =>
          import('@app/portfolio/pages/tools/pdf/pdf-task.page').then(
            (m) => m.PdfTaskPage
          )
      })),
      {
        path: `${path.tools}/${tool.image}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/image/image-home.page').then(
            (m) => m.ImageHomePage
          )
      },
      ...IMAGE_TASKS.map((task) => ({
        path: `${path.tools}/${tool.image}/${IMAGE_TASK_PATHS[lang][task]}`,
        data: { task },
        loadComponent: () =>
          import('@app/portfolio/pages/tools/image/image-task.page').then(
            (m) => m.ImageTaskPage
          )
      })),
      {
        path: `${path.tools}/${tool.video}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/video/video-home.page').then(
            (m) => m.VideoHomePage
          )
      },
      ...VIDEO_TASKS.map((task) => ({
        path: `${path.tools}/${tool.video}/${VIDEO_TASK_PATHS[lang][task]}`,
        data: { task },
        loadComponent: () =>
          import('@app/portfolio/pages/tools/video/video-task.page').then(
            (m) => m.VideoTaskPage
          )
      })),
      {
        path: `${path.tools}/${tool.code}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/code-home.page').then(
            (m) => m.CodeHomePage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.json}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/json/json-studio.page').then(
            (m) => m.JsonStudioPage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.csv}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/csv/csv-studio.page').then(
            (m) => m.CsvStudioPage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.regex}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/regex/regex.page').then(
            (m) => m.RegexPage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.jwt}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/jwt/jwt.page').then(
            (m) => m.JwtPage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.image}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/image/code-image.page').then(
            (m) => m.CodeImagePage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.history}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/history/history.page').then(
            (m) => m.HistoryPage
          )
      },
      {
        path: `${path.tools}/${tool.code}/${code.repository}`,
        loadComponent: () =>
          import(
            '@app/portfolio/pages/tools/code/repository/repository.page'
          ).then((m) => m.RepositoryPage)
      },
      {
        path: `${path.tools}/${tool.code}/${code.audit}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/code/audit/audit.page').then(
            (m) => m.AuditPage
          )
      },
      {
        path: `${path.tools}/${tool.share}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/share/share.page').then(
            (m) => m.SharePage
          )
      },
      {
        path: `${path.tools}/${tool.games}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/games/games-home.page').then(
            (m) => m.GamesHomePage
          )
      },
      {
        path: `${path.tools}/${tool.games}/${GAME_TASK_PATHS[lang].karaoke}`,
        loadComponent: () =>
          import('@app/portfolio/pages/tools/games/karaoke/karaoke.page').then(
            (m) => m.KaraokePage
          )
      },
      {
        path: '**',
        loadComponent: () =>
          import('@app/portfolio/pages/not-found/not-found.page').then(
            (m) => m.PortfolioNotFoundPage
          )
      }
    ]
  };
}

/**
 * Presentación de una charla (/charlas/slug): ocupa toda la pantalla, así que va
 * fuera del layout. Si no existe, la ruta no coincide y sale la página 404.
 */
function talkRoute(lang: Lang_t): Route {
  return {
    path: `${LANG_PREFIX[lang]}/${PAGE_PATHS[lang].workshops}/:slug`.slice(1),
    canMatch: [
      (_: Route, segments: UrlSegment[]) =>
        !!findTalkDeck(segments.at(-1)?.path)
    ],
    data: { lang },
    loadChildren: () =>
      import('@app/portfolio/pages/talk/talk.routes').then((m) => m.TALK_ROUTES)
  };
}

export const routes: Routes = [
  // Enlaces antiguos del blog
  { path: 'article', pathMatch: 'full', redirectTo: 'blog' },
  { path: 'article/:slug', redirectTo: 'blog/:slug' },
  // El Pomodoro estaba suelto antes de existir la sección de herramientas
  { path: 'pomodoro', pathMatch: 'full', redirectTo: 'herramientas/pomodoro' },
  talkRoute('en'),
  talkRoute('es'),
  // Portfolio (Minimalism & Swiss Style): inglés bajo /en, español en la raíz.
  // Van al final: sus rutas '**' muestran la página 404 para todo lo demás, así
  // que cualquier ruta nueva fuera del portfolio tiene que ir antes, y con una
  // ruta propia: una vacía ('') se quedaría con la portada.
  portfolioRoutes('en'),
  portfolioRoutes('es')
];
