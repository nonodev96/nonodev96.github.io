import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  type OnInit,
  PLATFORM_ID,
  PendingTasks,
  inject,
  signal
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MarkdownComponent } from 'ngx-markdown';

import { SeoService } from '@app/services/seo/seo.service';
import { AnalyticsService } from '@app/services/analytics/analytics.service';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import {
  type ChartBlock,
  extractCharts
} from '@app/portfolio/charts/chart-blocks';
import {
  keepStaticCharts,
  loadEcharts,
  renderCharts,
  staticDrawing
} from '@app/portfolio/charts/render-charts';
import { postDate, readingMinutes } from '@app/portfolio/blog-posts';
import type { LoadedPost_t } from './blog-post.resolver';

/** Bloques ```mermaid. */
const MERMAID_RE = /^\s*(```|~~~)\s*mermaid\b/m;
/** Emojis escritos como :nombre:, que convierte JoyPixels. */
const EMOJI_RE = /(^|\s):[a-z0-9_+-]+:(?=\s|$|[.,;!?)])/m;
/** Fórmulas $...$ o $$...$$, que pinta KaTeX. */
const MATH_RE = /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/;

@Component({
  selector: 'nn-portfolio-blog-post',
  imports: [RouterLink, MarkdownComponent],
  templateUrl: './blog-post.page.html',
  styleUrl: './blog-post.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioBlogPostPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly analytics = inject(AnalyticsService);
  private readonly document = inject(DOCUMENT);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly i18n = inject(I18nService);
  private disposeWidgets: () => void = () => {};
  private charts: ChartBlock[] = [];

  readonly post = signal<LoadedPost_t | null>(null);
  /** El Markdown del post, con un hueco en lugar de cada bloque ```echarts. */
  readonly markdown = signal('');
  readonly notFound = signal(false);
  /** Solo se activan si el post los usa y su librería ya está cargada. */
  readonly useMermaid = signal(false);
  readonly useEmoji = signal(false);

  readonly katexOptions: MarkdownComponent['katexOptions'] = {
    displayMode: true,
    strict: 'warn',
    throwOnError: false,
    nonStandard: true
  };

  readonly date = postDate;
  readonly readingMinutes = readingMinutes;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.disposeWidgets());
    if (this.isBrowser) keepStaticCharts(this.document);
  }

  /**
   * Convierte los huecos de los gráficos en gráficos interactivos y los bloques
   * ```quantum y ```adversarial en animaciones de Three.js.
   */
  async onMarkdownReady(): Promise<void> {
    if (!this.isBrowser) return;
    this.disposeWidgets();
    const root = this.host.nativeElement.querySelector<HTMLElement>('markdown');
    if (!root) return;
    const disposeScroll = this.makeScrollablesFocusable(root);
    const lang = this.i18n.lang();
    // Antes del primer await: los dibujos ya están puestos y no debe verse el cambio.
    const disposeCharts = renderCharts(root, this.charts, lang);
    this.disposeWidgets = () => {
      disposeScroll();
      disposeCharts();
    };
    const [disposeQuantum, disposeAdversarial] = await Promise.all([
      // Three.js (unos 600 kB) solo se descarga si el post tiene animaciones.
      root.querySelector('code.language-quantum')
        ? import('@app/portfolio/quantum').then((m) => m.renderQuantum(root, lang))
        : () => {},
      root.querySelector('code.language-adversarial')
        ? import('@app/portfolio/adversarial').then((m) =>
            m.renderAdversarial(root, lang)
          )
        : () => {}
    ]);
    this.disposeWidgets = () => {
      disposeScroll();
      disposeCharts();
      disposeQuantum();
      disposeAdversarial();
    };
  }

  /**
   * Las tablas van en un contenedor con scroll propio para que no desborden la
   * página en móvil (WCAG 1.4.10). Los contenedores, los bloques de código y
   * las fórmulas de bloque que tienen scroll horizontal reciben tabindex="0"
   * para poder desplazarlos con el teclado (WCAG 2.1.1); se recalcula si
   * cambia su tamaño.
   */
  private makeScrollablesFocusable(root: HTMLElement): () => void {
    const t = this.i18n.t().blog;
    for (const table of root.querySelectorAll<HTMLElement>('table')) {
      if (table.parentElement?.classList.contains('table-scroll')) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      table.replaceWith(wrapper);
      wrapper.appendChild(table);
    }
    const boxes = Array.from(
      root.querySelectorAll<HTMLElement>('pre, .table-scroll, .katex-display')
    );
    const label = { code: t.codeBlock, table: t.table, formula: t.formula };
    const update = () => {
      const count = { code: 0, table: 0, formula: 0 };
      for (const box of boxes) {
        if (box.scrollWidth <= box.clientWidth) {
          box.removeAttribute('tabindex');
          box.removeAttribute('role');
          box.removeAttribute('aria-label');
          continue;
        }
        const kind =
          box.tagName === 'PRE'
            ? 'code'
            : box.classList.contains('katex-display')
              ? 'formula'
              : 'table';
        count[kind]++;
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', `${label[kind]} ${count[kind]}`);
      }
    };
    const observer = new ResizeObserver(update);
    for (const box of boxes) observer.observe(box);
    update();
    return () => observer.disconnect();
  }

  ngOnInit(): void {
    this.route.data.subscribe(async (data) => {
      // El pre-renderizado espera a que termine esta tarea antes de escribir el HTML.
      const done = this.pendingTasks.add();
      try {
        await this.show(data['post']);
      } finally {
        done();
      }
    });
  }

  private async show(post: LoadedPost_t | null): Promise<void> {
    this.notFound.set(!post);
    if (!post) {
      this.post.set(null);
      this.analytics.notFound();
      return;
    }

    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    const title = post.title.trim();
    const published = this.date(post);
    this.seo.set({
      title,
      description: post.summary,
      path: this.i18n.path('blog', slug),
      type: 'article',
      published,
      tags: [...(post.categories ?? []), ...(post.keywords ?? [])],
      jsonLd: this.seo.articleJsonLd({
        title,
        description: post.summary,
        path: this.i18n.path('blog', slug),
        published,
        tags: post.keywords
      })
    });

    if (MATH_RE.test(post.content)) this.loadKatexStyles();
    // Sin await si no hace falta: el post se pinta a la primera y Angular
    // aprovecha el HTML pre-renderizado en lugar de vaciar la página.
    if (this.isBrowser) {
      const plugins = this.loadPlugins(post.content);
      if (plugins) {
        this.post.set(null);
        await plugins;
      }
    }
    await this.setContent(post);
  }

  private setContent(post: LoadedPost_t): Promise<void> | void {
    const lang = this.i18n.lang();
    const set = (svg: (chart: ChartBlock) => string) => {
      const { markdown, charts } = extractCharts(post.content, lang, svg);
      this.charts = charts;
      this.markdown.set(markdown);
      this.post.set(post);
    };
    if (this.isBrowser) {
      set(staticDrawing);
      // Al llegar desde otra página no hay dibujos: ECharts hace falta ya.
      if (this.charts.some((chart) => !staticDrawing(chart))) {
        loadEcharts().catch(() => {});
      }
      return;
    }
    // Al pre-renderizar, los gráficos se dibujan y viajan en el HTML.
    return import('@app/portfolio/charts/static-charts').then((m) =>
      set((chart) => m.staticChart(chart, lang))
    );
  }

  /**
   * mermaid (unos 3 MB) y JoyPixels solo se descargan si el post los usa.
   * En el servidor no hacen falta: los diagramas y emojis se pintan en el navegador.
   * Devuelve null si no usa ninguno.
   */
  private loadPlugins(content: string): Promise<unknown> | null {
    const g = globalThis as Record<string, unknown>;
    const jobs: Promise<void>[] = [];

    if (MERMAID_RE.test(content)) {
      jobs.push(
        import('mermaid').then(({ default: mermaid }) => {
          g['mermaid'] = mermaid;
          this.useMermaid.set(true);
        })
      );
    }
    if (EMOJI_RE.test(content)) {
      jobs.push(
        import('emoji-toolkit').then((mod) => {
          g['joypixels'] = mod.default ?? mod;
          this.useEmoji.set(true);
        })
      );
    }
    return jobs.length ? Promise.allSettled(jobs) : null;
  }

  /** La hoja de estilos de KaTeX es un bundle aparte (`katex.css`, ver angular.json). */
  private loadKatexStyles(): void {
    if (this.document.getElementById('katex-css')) return;
    const link = this.document.createElement('link');
    link.id = 'katex-css';
    link.rel = 'stylesheet';
    link.href = 'katex.css';
    this.document.head.appendChild(link);
  }
}
