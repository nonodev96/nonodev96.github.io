import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  inject,
  signal
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MarkdownComponent } from 'ngx-markdown';

import type { Post_t } from '@app/models/Posts';
import { renderEcharts } from '@app/portfolio/markdown-echarts';
import { PROFILE } from '@app/portfolio/portfolio.data';
import { BlogService } from '@app/services/blog/blog.service';

@Component({
  selector: 'nn-portfolio-blog-post',
  imports: [RouterLink, MarkdownComponent],
  templateUrl: './blog-post.page.html',
  styleUrl: './blog-post.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioBlogPostPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly blog = inject(BlogService);
  private readonly title = inject(Title);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private disposeCharts: () => void = () => {};

  readonly post = signal<Post_t | null>(null);
  readonly notFound = signal(false);

  readonly katexOptions: MarkdownComponent['katexOptions'] = {
    displayMode: true,
    strict: 'warn',
    throwOnError: false,
    nonStandard: true
  };

  date(post: Post_t): string {
    return post.chips?.find((c) => c.icon?.includes('calendar'))?.label ?? '';
  }

  readingTime(post: Post_t): string {
    return post.chips?.find((c) => c.icon?.includes('clock'))?.label ?? '';
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => this.disposeCharts());
  }

  /** Convierte los bloques ```echarts del post en gráficos interactivos. */
  async onMarkdownReady(): Promise<void> {
    this.disposeCharts();
    const root = this.host.nativeElement.querySelector<HTMLElement>('markdown');
    if (!root) return;
    const disposeScroll = this.makeScrollablesFocusable(root);
    const disposeCharts = await renderEcharts(root);
    this.disposeCharts = () => {
      disposeScroll();
      disposeCharts();
    };
  }

  /**
   * Las tablas van en un contenedor con scroll propio para que no desborden la
   * página en móvil (WCAG 1.4.10). Los contenedores y bloques de código que
   * tienen scroll horizontal reciben tabindex="0" para poder desplazarlos con
   * el teclado (WCAG 2.1.1); se recalcula si cambia su tamaño.
   */
  private makeScrollablesFocusable(root: HTMLElement): () => void {
    for (const table of root.querySelectorAll<HTMLElement>('table')) {
      if (table.parentElement?.classList.contains('table-scroll')) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      table.replaceWith(wrapper);
      wrapper.appendChild(table);
    }
    const boxes = Array.from(
      root.querySelectorAll<HTMLElement>('pre, .table-scroll')
    );
    const update = () => {
      const count = { code: 0, table: 0 };
      for (const box of boxes) {
        if (box.scrollWidth <= box.clientWidth) {
          box.removeAttribute('tabindex');
          box.removeAttribute('role');
          box.removeAttribute('aria-label');
          continue;
        }
        const kind = box.tagName === 'PRE' ? 'code' : 'table';
        count[kind]++;
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute(
          'aria-label',
          `${kind === 'code' ? 'Bloque de código' : 'Tabla'} ${count[kind]}`
        );
      }
    };
    const observer = new ResizeObserver(update);
    for (const box of boxes) observer.observe(box);
    update();
    return () => observer.disconnect();
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(async (params) => {
      const slug = params.get('slug') ?? '';
      this.post.set(null);
      this.notFound.set(false);
      try {
        const post = await this.blog.getPostMatterBySlug(slug);
        this.post.set(post);
        this.title.setTitle(`${post.title.trim()} | ${PROFILE.name}`);
      } catch {
        this.notFound.set(true);
      }
    });
  }
}
