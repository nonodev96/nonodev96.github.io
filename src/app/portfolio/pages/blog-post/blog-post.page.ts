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
import type { MarkdownComponent } from 'ngx-markdown';

import { type Seo_t, SeoService } from '@app/services/seo/seo.service';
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
import {
  type BlogEntry_t,
  injectBlogEntries,
  postDate,
  readingMinutes,
  relatedEntries
} from '@app/portfolio/blog-posts';
import { MARKDOWN_PROVIDERS } from '@shared/markdown.providers';
import { ArticleMarkdownComponent } from './article-markdown.component';
import { COMMENTS, CommentsComponent } from './comments.component';
import type { LoadedPost_t } from './blog-post.resolver';
import { emojiReady, loadEmoji, renderDiagrams } from './post-plugins';

/** Fórmulas $...$ o $$...$$, que pinta KaTeX. */
const MATH_RE = /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/;

@Component({
  selector: 'nn-portfolio-blog-post',
  imports: [RouterLink, ArticleMarkdownComponent, CommentsComponent],
  templateUrl: './blog-post.page.html',
  styleUrl: './blog-post.page.scss',
  providers: [MARKDOWN_PROVIDERS],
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
  private readonly loadEntries = injectBlogEntries();
  readonly i18n = inject(I18nService);
  private disposeWidgets: () => void = () => {};
  private charts: ChartBlock[] = [];

  readonly post = signal<LoadedPost_t | null>(null);
  /** El Markdown del post, con un hueco en lugar de cada bloque ```echarts. */
  readonly markdown = signal('');
  readonly notFound = signal(false);
  /** Otras entradas, para seguir leyendo. */
  readonly related = signal<BlogEntry_t[]>([]);
  /** Solo si el post los usa y su librería ya está cargada. */
  readonly useEmoji = signal(false);

  readonly katexOptions: MarkdownComponent['katexOptions'] = {
    displayMode: true,
    strict: 'warn',
    throwOnError: false,
    nonStandard: true
  };

  readonly commentsEnabled = COMMENTS !== null;
  readonly date = postDate;
  readonly readingMinutes = readingMinutes;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.disposeWidgets());
    if (this.isBrowser) keepStaticCharts(this.document);
  }

  /**
   * Convierte los huecos de los gráficos en gráficos interactivos, los bloques
   * ```mermaid en diagramas y los ```quantum y ```adversarial en animaciones de
   * Three.js. Cada uno se monta cuando está a punto de entrar en pantalla.
   */
  async onMarkdownReady(): Promise<void> {
    if (!this.isBrowser) return;
    this.disposeWidgets();
    const root = this.host.nativeElement.querySelector<HTMLElement>('nn-article-markdown');
    if (!root) return;
    const disposeScroll = this.makeScrollablesFocusable(root);
    const lang = this.i18n.lang();
    // Antes del primer await: los dibujos ya están puestos y no debe verse el cambio.
    const disposeCharts = renderCharts(root, this.charts, lang);
    const disposeDiagrams = renderDiagrams(root);
    const disposeStatic = () => {
      disposeScroll();
      disposeCharts();
      disposeDiagrams();
    };
    this.disposeWidgets = disposeStatic;
    const [disposeQuantum, disposeAdversarial] = await Promise.all([
      // Three.js solo se descarga al acercarse a la primera animación.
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
      disposeStatic();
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
      // Primero se mide todo y luego se cambia: alternando, el navegador
      // recalcula la página entera con cada caja.
      const overflows = boxes.map((box) => box.scrollWidth > box.clientWidth);
      for (const [i, box] of boxes.entries()) {
        if (!overflows[i]) {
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
    // Al empezar a observar ya avisa una vez, cuando la página está colocada.
    const observer = new ResizeObserver(update);
    for (const box of boxes) observer.observe(box);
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
    // La lista es un añadido: si no carga, el artículo se lee igual.
    this.loadEntries((entries) =>
      this.related.set(relatedEntries(entries, slug))
    ).catch(() => {});
    const seo: Seo_t = {
      title,
      description: post.description ?? post.summary,
      path: this.i18n.path('blog', slug),
      type: 'article',
      published,
      updated: post.updated,
      parents: [
        {
          name: this.i18n.t().nav.blog,
          path: this.i18n.path('blog')
        }
      ],
      onlySpanish: !post.translated
    };
    this.seo.set({
      ...seo,
      tags: [...(post.categories ?? []), ...(post.keywords ?? [])],
      jsonLd: this.seo.articleJsonLd({ ...seo, tags: post.keywords })
    });

    if (MATH_RE.test(post.content)) this.loadKatexStyles();
    // Sin await si no hace falta: el post se pinta a la primera y Angular
    // aprovecha el HTML pre-renderizado en lugar de vaciar la página. En la
    // primera carga los emojis ya vienen de blogPostResolver.
    if (this.isBrowser) {
      const loading = loadEmoji(post.content);
      if (loading) {
        this.post.set(null);
        await loading;
      }
      this.useEmoji.set(emojiReady(post.content));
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
