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
import { BlogService } from '@app/services/blog/blog.service';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { renderEcharts } from '@app/portfolio/markdown-echarts';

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
  readonly i18n = inject(I18nService);
  private disposeCharts: () => void = () => {};

  readonly post = signal<(Post_t & { lang: Lang_t }) | null>(null);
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
    if (root) this.disposeCharts = await renderEcharts(root);
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(async (params) => {
      const slug = params.get('slug') ?? '';
      this.post.set(null);
      this.notFound.set(false);
      try {
        const post = await this.blog.getPostMatterBySlug(
          slug,
          this.i18n.lang()
        );
        this.post.set(post);
        this.title.setTitle(
          `${post.title.trim()} | ${this.i18n.data().PROFILE.name}`
        );
      } catch {
        this.notFound.set(true);
      }
    });
  }
}
