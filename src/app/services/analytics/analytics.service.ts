import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  Injectable,
  NgZone,
  PLATFORM_ID,
  inject
} from '@angular/core';
import {
  NavigationEnd,
  NavigationStart,
  Router,
  type Event as RouterEvent
} from '@angular/router';
import { filter } from 'rxjs';

import {
  LANG_PREFIX,
  type Lang_t,
  PAGE_PATHS,
  type PageKey_t,
  langFromUrl
} from '@app/portfolio/i18n/lang';

/** Parámetros de un evento del dataLayer. Los nombres siguen los de GA4. */
export type EventParams_t = Record<
  string,
  string | number | boolean | undefined
>;

/** Datos de la página que SeoService conoce y la URL no dice. */
export interface PageMeta_t {
  path: string;
  title: string;
  type?: string;
  published?: string;
  tags?: string[];
}

type PageType_t =
  | 'home'
  | 'projects'
  | 'talks'
  | 'blog'
  | 'blog_post'
  | 'awards'
  | 'cv'
  | 'tools'
  | 'tool'
  | 'not_found'
  | 'other';

const PAGE_TYPE: Record<Exclude<PageKey_t, 'home'>, PageType_t> = {
  projects: 'projects',
  workshops: 'talks',
  blog: 'blog',
  awards: 'awards',
  cv: 'cv',
  tools: 'tools'
};

/** Umbrales de profundidad de scroll (%) que se envían una vez por página. */
const SCROLL_MARKS = [25, 50, 75, 90, 100];
/** Si la página no da su título en este tiempo, se envía con el que tenga. */
const PAGE_META_TIMEOUT_MS = 1500;
/** Extensiones que cuentan como descarga. */
const DOWNLOAD_RE =
  /\.(pdf|zip|rar|7z|tar|gz|docx?|xlsx?|pptx?|csv|txt|json|ipynb|mp4|mp3|png|jpe?g|svg|webp)$/i;
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)github\.com$/, 'github'],
  [/(^|\.)linkedin\.com$/, 'linkedin'],
  [/(^|\.)(x|twitter)\.com$/, 'x'],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)medium\.com$/, 'medium'],
  [/(^|\.)dev\.to$/, 'devto'],
  [/(^|\.)orcid\.org$/, 'orcid'],
  [/(^|\.)scholar\.google\./, 'google_scholar']
];

interface PageState_t {
  location: string;
  path: string;
  type: PageType_t;
  lang: Lang_t;
  /** Momento en que la página empezó a contar como visible. */
  visibleSince: number | null;
  visibleMs: number;
  maxScroll: number;
  marks: Set<number>;
  articleRead: boolean;
  startedAt: number;
}

/**
 * Analítica de la web a través del dataLayer de Google Tag Manager.
 *
 * Angular es una SPA: GTM solo ve la primera carga, así que este servicio
 * envía cada cambio de página (`virtual_page_view`) con su título real, el
 * tipo de página, el idioma y los datos del artículo, además de scroll,
 * tiempo visible, clics salientes, descargas, contacto, cambio de idioma,
 * búsquedas, errores y Core Web Vitals. El detalle de cada evento y cómo
 * configurarlo en GTM está en docs/analytics.md.
 *
 * Los eventos se envían siempre: con Consent Mode v2 las etiquetas de Google
 * deciden si guardan cookies (consentimiento aceptado) o solo mandan pings
 * anónimos sin cookies (rechazado).
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private started = false;
  private page: PageState_t | null = null;
  /** URL de la página anterior, que pasa a ser el referrer de la siguiente. */
  private referrer = '';
  private pageCount = 0;
  private navigationTrigger: 'initial' | 'spa' | 'back_forward' = 'initial';
  /** Página a la espera de que SeoService dé su título y tipo. */
  private pending: {
    url: string;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;
  /** Último PageMeta_t recibido, por si llega antes que NavigationEnd. */
  private lastMeta: PageMeta_t | null = null;
  /** Claves de parámetros ya enviadas, para limpiarlas del dataLayer. */
  private readonly usedKeys = new Set<string>();
  private scrollFrame = 0;

  /** Lo llama AppComponent una vez, en el navegador. */
  start(): void {
    if (!this.isBrowser || this.started) return;
    this.started = true;
    this.referrer = this.document.referrer;

    // Fuera de la zona de Angular: los listeners no disparan detección de cambios.
    this.zone.runOutsideAngular(() => {
      this.router.events
        .pipe(
          filter(
            (e: RouterEvent): e is NavigationStart | NavigationEnd =>
              e instanceof NavigationStart || e instanceof NavigationEnd
          )
        )
        .subscribe((e) => {
          if (e instanceof NavigationStart) {
            if (this.pageCount > 0) {
              this.navigationTrigger =
                e.navigationTrigger === 'popstate' ? 'back_forward' : 'spa';
            }
          } else {
            this.onNavigationEnd(e.urlAfterRedirects);
          }
        });

      const w = this.document.defaultView;
      if (!w) return;
      const opts = { passive: true } as const;
      w.addEventListener('scroll', () => this.onScroll(), opts);
      this.document.addEventListener('click', (e) => this.onClick(e), {
        capture: true
      });
      // Clic con la rueda: abre en otra pestaña y no dispara "click".
      this.document.addEventListener(
        'auxclick',
        (e) => (e as MouseEvent).button === 1 && this.onClick(e),
        { capture: true }
      );
      this.document.addEventListener('copy', () => this.onCopy());
      this.document.addEventListener('visibilitychange', () =>
        this.onVisibility()
      );
      w.addEventListener('pagehide', () => this.closePage('page_hide'));
      w.addEventListener('error', (e) =>
        this.exception(e.message || 'error', e.filename, e.lineno)
      );
      w.addEventListener('unhandledrejection', (e) =>
        this.exception(`unhandledrejection: ${String(e.reason)}`)
      );
      this.trackWebVitals();
      this.trackUserContext();
    });
  }

  /** Lo llama SeoService.set() con el título y el tipo de cada página. */
  setPage(meta: PageMeta_t): void {
    if (!this.isBrowser) return;
    this.lastMeta = meta;
    if (this.pending && samePath(this.pending.url, meta.path)) {
      this.flushPageView(this.pending.url, meta);
    }
  }

  /** Para páginas que descubren tarde que no existen (un post borrado). */
  notFound(): void {
    if (!this.isBrowser) return;
    if (this.pending) {
      this.flushPageView(this.pending.url, null, 'not_found');
    } else if (this.page) {
      this.page.type = 'not_found';
      this.push('page_not_found', { page_path: this.page.path });
    }
  }

  /**
   * Envía un evento al dataLayer. Antes borra los parámetros de eventos
   * anteriores: GTM conserva todo lo que se ha empujado y un evento sin
   * `link_url` heredaría el del último clic.
   */
  push(event: string, params: EventParams_t = {}): void {
    if (!this.isBrowser) return;
    const w = this.document.defaultView as unknown as {
      dataLayer?: Record<string, unknown>[];
    };
    w.dataLayer ??= [];
    const reset: Record<string, undefined> = {};
    for (const key of this.usedKeys) {
      if (!(key in params)) reset[key] = undefined;
    }
    if (Object.keys(reset).length) w.dataLayer.push(reset);
    for (const key of Object.keys(params)) this.usedKeys.add(key);
    w.dataLayer.push({ event, ...params });
  }

  /* ----------------------------------------------------------- páginas */

  private onNavigationEnd(url: string): void {
    // Cambiar solo el #ancla no es una página nueva.
    if (
      this.page &&
      samePath(this.page.location, url) &&
      sameQuery(this.page.location, url)
    ) {
      return;
    }
    // Navegación rápida: la página anterior aún esperaba su título.
    if (this.pending) this.flushPageView(this.pending.url, null);
    this.closePage('navigation');

    if (this.lastMeta && samePath(url, this.lastMeta.path)) {
      this.flushPageView(url, this.lastMeta);
      return;
    }
    // Fuera de la zona: un temporizador pendiente retrasaría la hidratación.
    const timer = this.zone.runOutsideAngular(() =>
      setTimeout(() => this.flushPageView(url, null), PAGE_META_TIMEOUT_MS)
    );
    this.pending = { url, timer };
  }

  private flushPageView(
    url: string,
    meta: PageMeta_t | null,
    forcedType?: PageType_t
  ): void {
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending = null;
    }
    this.lastMeta = null;

    const w = this.document.defaultView;
    const origin = w?.location.origin ?? '';
    const path = stripPath(url);
    const type = forcedType ?? pageType(path);
    const lang = langFromUrl(path);
    const location = origin + url.split('#')[0];
    const visible = this.document.visibilityState === 'visible';
    const now = performance.now();

    this.page = {
      location,
      path,
      type,
      lang,
      visibleSince: visible ? now : null,
      visibleMs: 0,
      maxScroll: 0,
      marks: new Set(),
      articleRead: false,
      startedAt: now
    };
    this.pageCount += 1;

    const slug =
      type === 'blog_post'
        ? decodeURIComponent(path.split('/').pop() ?? '')
        : undefined;
    const query = new URLSearchParams(url.split('?')[1]?.split('#')[0] ?? '');

    this.push('virtual_page_view', {
      page_location: location,
      page_path: path,
      page_title: meta?.title ?? this.document.title,
      page_referrer: this.referrer || undefined,
      page_type: type,
      content_group: type,
      page_language: lang,
      navigation_type: this.navigationTrigger,
      page_number: this.pageCount,
      article_slug: slug,
      article_published: meta?.published,
      article_tags: meta?.tags?.length ? meta.tags.join(', ') : undefined,
      blog_topic: query.get('tema') ?? query.get('topic') ?? undefined
    });
    this.referrer = location;

    // Páginas que caben en pantalla: no hay scroll que medir.
    w?.requestAnimationFrame(() => this.onScroll());
  }

  /** Resumen de la página que se deja: tiempo visible y scroll máximo. */
  private closePage(reason: 'navigation' | 'page_hide'): void {
    const page = this.page;
    if (!page) return;
    this.pauseVisible();
    if (reason === 'navigation') this.page = null;
    if (page.visibleMs < 1000) return;
    this.push('page_engagement', {
      page_path: page.path,
      page_type: page.type,
      page_language: page.lang,
      engaged_time_sec: Math.round(page.visibleMs / 1000),
      max_scroll_percent: page.maxScroll,
      exit_reason: reason
    });
    // Tras pagehide (p. ej. bfcache) la página puede volver: sigue contando.
    page.visibleMs = 0;
  }

  private pauseVisible(): void {
    const page = this.page;
    if (page?.visibleSince != null) {
      page.visibleMs += performance.now() - page.visibleSince;
      page.visibleSince = null;
    }
  }

  private onVisibility(): void {
    if (!this.page) return;
    if (this.document.visibilityState === 'hidden') {
      this.pauseVisible();
    } else if (this.page.visibleSince == null) {
      this.page.visibleSince = performance.now();
    }
  }

  /* ------------------------------------------------------------- scroll */

  private onScroll(): void {
    if (this.scrollFrame) return;
    const w = this.document.defaultView;
    if (!w) return;
    this.scrollFrame = w.requestAnimationFrame(() => {
      this.scrollFrame = 0;
      const page = this.page;
      if (!page) return;
      const root = this.document.documentElement;
      const scrollable = root.scrollHeight - w.innerHeight;
      if (scrollable < 50) return;
      const percent = Math.min(
        100,
        Math.round(((w.scrollY + w.innerHeight) / root.scrollHeight) * 100)
      );
      page.maxScroll = Math.max(page.maxScroll, percent);
      for (const mark of SCROLL_MARKS) {
        if (percent >= mark && !page.marks.has(mark)) {
          page.marks.add(mark);
          this.push('scroll_depth', {
            percent_scrolled: mark,
            page_path: page.path,
            page_type: page.type
          });
        }
      }
      // Artículo leído: llega al 90 % y ha pasado al menos 30 s en él.
      if (page.type === 'blog_post' && !page.articleRead && percent >= 90) {
        const visible =
          page.visibleMs +
          (page.visibleSince != null
            ? performance.now() - page.visibleSince
            : 0);
        if (visible >= 30_000) {
          page.articleRead = true;
          this.push('article_read', {
            page_path: page.path,
            article_slug: decodeURIComponent(page.path.split('/').pop() ?? ''),
            read_time_sec: Math.round(visible / 1000)
          });
        }
      }
    });
  }

  /* ------------------------------------------------------------- clics */

  private onClick(e: Event): void {
    const target = e.target as Element | null;
    if (!target?.closest) return;

    // Cualquier elemento con data-analytics-event="nombre" y parámetros
    // data-analytics-<param>="valor" (filtros, botones, menús...).
    const tagged = target.closest<HTMLElement>('[data-analytics-event]');
    if (tagged) {
      const params: EventParams_t = { link_location: this.location(tagged) };
      for (const [key, value] of Object.entries(tagged.dataset)) {
        if (key.startsWith('analytics') && key !== 'analyticsEvent') {
          params[snake(key.slice('analytics'.length))] = value;
        }
      }
      this.push(tagged.dataset['analyticsEvent'] as string, params);
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    const text = linkText(link);
    const where = this.location(link);
    const item = itemName(link);

    if (href.startsWith('mailto:')) {
      this.push('contact_click', {
        contact_method: 'email',
        link_text: text,
        link_location: where
      });
      return;
    }
    if (href.startsWith('tel:')) {
      this.push('contact_click', {
        contact_method: 'phone',
        link_location: where
      });
      return;
    }

    let url: URL;
    try {
      url = new URL(link.href, this.document.baseURI);
    } catch {
      return;
    }
    const external = url.host !== this.document.location.host;

    if (DOWNLOAD_RE.test(url.pathname) || link.hasAttribute('download')) {
      const fileName = decodeURIComponent(url.pathname.split('/').pop() ?? '');
      this.push('file_download', {
        file_name: fileName,
        file_extension: fileName.split('.').pop()?.toLowerCase(),
        link_url: url.href,
        link_text: text,
        link_location: where,
        item_name: item,
        outbound: external
      });
      return;
    }

    if (external) {
      const social = SOCIAL.find(([re]) => re.test(url.hostname))?.[1];
      this.push('outbound_click', {
        link_url: url.href,
        link_domain: url.hostname,
        link_text: text,
        link_location: where,
        item_name: item,
        social_network: social,
        outbound: true
      });
      return;
    }

    // Enlaces internos con información extra (la visita ya se mide).
    const hreflang = link.getAttribute('hreflang');
    if (hreflang) {
      this.push('language_switch', {
        language_from: langFromUrl(this.document.location.pathname),
        language_to: hreflang,
        page_path: stripPath(this.document.location.pathname)
      });
    } else if (link.closest('.site-nav, .brand')) {
      this.push('navigation_click', {
        link_text: text,
        link_url: url.pathname,
        link_location: where
      });
    } else if (item || pageType(stripPath(url.pathname)) === 'blog_post') {
      // Tarjetas de proyectos o charlas y enlaces a artículos del blog.
      this.push('select_content', {
        content_type: pageType(stripPath(url.pathname)),
        item_id: stripPath(url.pathname),
        item_name: item ?? headingText(link) ?? text,
        link_location: where
      });
    }
  }

  /** Zona de la página donde está un elemento: header, footer o la sección. */
  private location(el: Element): string {
    const explicit = el.closest<HTMLElement>('[data-analytics-location]')
      ?.dataset['analyticsLocation'];
    if (explicit) return explicit;
    if (el.closest('header, .site-header')) return 'header';
    if (el.closest('footer, .site-footer')) return 'footer';
    const section = el.closest('section');
    if (section) {
      const labelId = section.getAttribute('aria-labelledby');
      const label = labelId
        ? this.document.getElementById(labelId)?.textContent
        : section.querySelector('h1, h2')?.textContent;
      const name = label?.trim() || section.id;
      if (name) return `section: ${name.slice(0, 60)}`;
    }
    return 'main';
  }

  /* -------------------------------------------------------------- otros */

  /** Texto copiado de un bloque de código del blog (no lo que se copia). */
  private onCopy(): void {
    const selection = this.document.getSelection();
    const node = selection?.anchorNode;
    const el = node instanceof Element ? node : node?.parentElement;
    if (!el?.closest('pre, code')) return;
    const lang = el.closest('pre')?.className.match(/language-([\w-]+)/)?.[1];
    this.push('code_copy', {
      page_path: this.page?.path,
      code_language: lang,
      copy_method: 'selection'
    });
  }

  private exception(message: string, file?: string, line?: number): void {
    // Errores de extensiones del navegador o scripts de terceros: no son nuestros.
    if (file && !file.startsWith(this.document.location.origin)) return;
    this.push('exception', {
      description: `${message}${line ? ` (línea ${line})` : ''}`.slice(0, 150),
      fatal: false,
      page_path: this.page?.path
    });
  }

  /** Contexto del visitante que no cambia en la visita (dimensiones de usuario). */
  private trackUserContext(): void {
    const w = this.document.defaultView;
    if (!w) return;
    const media = (q: string) => w.matchMedia?.(q).matches ?? false;
    const width = w.innerWidth;
    const nav = w.navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    };
    this.push('user_context', {
      color_scheme: media('(prefers-color-scheme: dark)') ? 'dark' : 'light',
      reduced_motion: media('(prefers-reduced-motion: reduce)'),
      viewport_class:
        width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
      browser_language: nav.language,
      connection_type: nav.connection?.effectiveType,
      save_data: nav.connection?.saveData
    });
  }

  /**
   * Core Web Vitals (LCP, INP, CLS) y FCP y TTFB de visitantes reales, con el
   * elemento responsable de cada valor para saber qué arreglar. La librería se
   * descarga aparte para no engordar el bundle inicial.
   */
  private trackWebVitals(): void {
    import('web-vitals/attribution').then(
      ({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
        const send = (
          metric: {
            name: string;
            value: number;
            rating: string;
            id: string;
            navigationType: string;
          },
          debugTarget?: string,
          extra: EventParams_t = {}
        ) =>
          this.push('web_vitals', {
            metric_name: metric.name,
            // CLS es un número pequeño sin unidad: se envía x1000 para que
            // GA4 pueda sumarlo y promediarlo como entero.
            metric_value:
              metric.name === 'CLS'
                ? Math.round(metric.value * 1000)
                : Math.round(metric.value),
            metric_rating: metric.rating,
            metric_id: metric.id,
            metric_navigation_type: metric.navigationType,
            debug_target: debugTarget?.slice(0, 100),
            page_path: this.page?.path,
            page_type: this.page?.type,
            ...extra
          });
        onLCP((m) =>
          send(m, m.attribution.target, {
            lcp_resource_ms: Math.round(m.attribution.resourceLoadDuration),
            lcp_render_delay_ms: Math.round(m.attribution.elementRenderDelay)
          })
        );
        onCLS((m) => send(m, m.attribution.largestShiftTarget));
        onINP((m) =>
          send(m, m.attribution.interactionTarget, {
            inp_interaction_type: m.attribution.interactionType,
            inp_input_delay_ms: Math.round(m.attribution.inputDelay),
            inp_processing_ms: Math.round(m.attribution.processingDuration),
            inp_presentation_ms: Math.round(m.attribution.presentationDelay)
          })
        );
        onFCP((m) => send(m));
        onTTFB((m) => send(m));
      },
      () => undefined
    );
  }
}

/* ------------------------------------------------------------ utilidades */

function stripPath(url: string): string {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path || '/';
}

function samePath(a: string, b: string): boolean {
  const pathOf = (u: string) => stripPath(u.replace(/^https?:\/\/[^/]+/, ''));
  return pathOf(a) === pathOf(b);
}

function sameQuery(a: string, b: string): boolean {
  const queryOf = (u: string) => u.split('#')[0].split('?')[1] ?? '';
  return queryOf(a) === queryOf(b);
}

/** Tipo de página a partir de su ruta, en cualquiera de los dos idiomas. */
function pageType(path: string): PageType_t {
  if (path === '/error404') return 'not_found';
  if (['/dashboard', '/home'].includes(path)) return 'tool';
  const lang = langFromUrl(path);
  const rest = path.slice(LANG_PREFIX[lang].length) || '/';
  const [first = '', second] = rest.split('/').filter(Boolean);
  if (!first) return 'home';
  const key = (Object.keys(PAGE_PATHS[lang]) as PageKey_t[]).find(
    (k) => k !== 'home' && PAGE_PATHS[lang][k] === first
  );
  if (!key || key === 'home') return 'other';
  if (key === 'blog' && second) return 'blog_post';
  if (key === 'tools' && second) return 'tool';
  return PAGE_TYPE[key];
}

/**
 * Texto visible de un elemento, sin lo que solo leen los lectores de pantalla
 * ("se abre en una pestaña nueva") ni lo decorativo (números del menú).
 */
function visibleText(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  for (const hidden of clone.querySelectorAll(
    '[aria-hidden="true"], .s-sr-only, .sr-only'
  )) {
    hidden.remove();
  }
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function linkText(el: Element): string {
  return (el.getAttribute('aria-label') || visibleText(el)).slice(0, 100);
}

/** Nombre de la tarjeta (proyecto, charla, post...) donde está el enlace. */
function itemName(el: Element): string | undefined {
  const card = el.closest('article, li.card, [data-analytics-item]');
  if (!card) return undefined;
  const explicit = card.getAttribute('data-analytics-item');
  const heading = card.querySelector('h2, h3, h4');
  const name = explicit || (heading ? visibleText(heading) : '');
  return name.slice(0, 100) || undefined;
}

/** Título dentro del propio enlace (las tarjetas del blog son un enlace entero). */
function headingText(el: Element): string | undefined {
  const heading = el.querySelector('h2, h3, h4');
  return heading ? visibleText(heading).slice(0, 100) : undefined;
}

/** FilterType -> filter_type (los data-* llegan en camelCase). */
function snake(key: string): string {
  return key
    .replace(/^[A-Z]/, (c) => c.toLowerCase())
    .replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}
