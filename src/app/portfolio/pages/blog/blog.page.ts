import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  DestroyRef,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { type BlogEntry_t, injectBlogEntries } from '@app/portfolio/blog-posts';
import { SeoService } from '@app/services/seo/seo.service';
import { AnalyticsService } from '@app/services/analytics/analytics.service';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { I18nService } from '@app/portfolio/i18n/i18n.service';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

interface Topic_t {
  name: string;
  count: number;
}

@Component({
  selector: 'nn-portfolio-blog',
  imports: [RouterLink],
  template: `
    @let t = i18n.t().blog;
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">{{ t.eyebrow }}</span>
          <h1>Blog</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">{{ t.lead }}</p>
          @if (untranslated()) {
            <p class="s-muted">{{ t.languageNote }}</p>
          }
        </div>
      </div>
    </section>

    <section class="s-section" aria-labelledby="posts-title">
      <h2 id="posts-title" class="s-sr-only">{{ t.listTitle }}</h2>
      <div class="s-container">
        <form class="search" role="search" (submit)="search($event, box.value)"
              toolname="filter_blog_posts" tooldescription="Filter the blog articles listed on this page by title, summary or tag, and return the matches with their URLs." toolautosubmit>
          <label class="s-eyebrow" for="blog-search">{{ t.search }}</label>
          <input #box id="blog-search" name="q" type="search" [placeholder]="t.searchPlaceholder" (input)="query.set(box.value)"
                 toolparamdescription="Words to look for. Leave empty to list every article.">
        </form>

        @if (topics().length) {
          <nav class="topics" aria-labelledby="blog-topics">
            <span class="s-eyebrow" id="blog-topics">{{ t.topics }}</span>
            <ul>
              <li>
                <a class="topic" [routerLink]="i18n.path('blog')" [class.is-active]="!topic()"
                   data-analytics-event="filter_select" data-analytics-filter-type="blog_topic" data-analytics-filter-value="all" [attr.aria-current]="!topic() ? 'page' : null">
                  {{ t.allTopics }} <span class="topic__count">{{ posts().length }}</span>
                </a>
              </li>
              @for (tp of topics(); track tp.name) {
                <li>
                  <a class="topic" [routerLink]="i18n.path('blog')" [queryParams]="{ tema: tp.name }"
                     [class.is-active]="isTopic(tp.name)" [attr.aria-current]="isTopic(tp.name) ? 'page' : null"
                     data-analytics-event="filter_select" data-analytics-filter-type="blog_topic" [attr.data-analytics-filter-value]="tp.name">
                    {{ tp.name }} <span class="topic__count">{{ tp.count }}</span>
                  </a>
                </li>
              }
            </ul>
          </nav>
        }

        <p class="s-index results" aria-live="polite">
          @if (!loading()) {
            {{ filtered().length }} {{ filtered().length === 1 ? t.post : t.posts }}@if (topic()) { {{ t.inTopic }} {{ topic() }}}
          }
        </p>

        <ol class="s-rows">
          @for (post of filtered(); track post.slug) {
            <li>
              <a class="s-row" [routerLink]="i18n.path('blog', post.slug)" [attr.lang]="post.lang === i18n.lang() ? null : post.lang">
                <div class="s-row__meta">
                  <span class="s-index">{{ post.date }}</span>
                  <span class="s-index">, {{ post.readingMinutes }} {{ t.minRead }}</span>
                </div>
                <div class="s-row__body">
                  <h3>{{ post.title }}</h3>
                  @if (post.summary) {
                    <p class="s-muted">{{ post.summary }}</p>
                  }
                  <ul class="s-tags" [attr.aria-label]="t.tagsLabel">
                    @if (post.lang !== i18n.lang()) {
                      <li>{{ t.inSpanish }}</li>
                    }
                    @for (tag of post.tags; track tag) {
                      <li>{{ tag }}</li>
                    }
                  </ul>
                </div>
              </a>
            </li>
          } @empty {
            <li class="s-row"><p class="s-muted s-row__body">{{ loading() ? t.loading : t.empty }}</p></li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
    .search { margin-bottom: 2.5rem; max-width: 28rem; }
    .search input {
      width: 100%;
      padding: 0.75rem 0;
      border: 0;
      border-bottom: 2px solid var(--swiss-ink);
      border-radius: 0;
      font: inherit;
      font-size: 1.25rem;
      background: transparent;
      outline-offset: 3px;
    }
    .topics { margin-bottom: 2rem; }
    .topics ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .topic {
      display: inline-flex;
      align-items: baseline;
      gap: 0.5rem;
      padding: 0.5rem 0.875rem;
      border: 1px solid var(--swiss-ink);
      font-size: 0.8125rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      text-decoration: none;
      transition: background-color 200ms ease, color 200ms ease;
    }
    .topic:hover { background: var(--swiss-soft); }
    .topic.is-active { background: var(--swiss-ink); color: var(--swiss-bg); }
    .topic__count { font-weight: 400; opacity: 0.7; }
    .results { margin-bottom: 1rem; min-height: 1.5em; }
    .s-tags { margin-top: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioBlogPage implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly loadPosts = injectBlogEntries();
  readonly i18n = inject(I18nService);

  readonly posts = signal<BlogEntry_t[]>([]);
  readonly loading = signal(true);
  readonly query = signal('');
  /** Tema elegido, sincronizado con ?tema= para poder enlazarlo y compartirlo. */
  readonly topic = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((p) => p.get('tema') ?? '')),
    { initialValue: '' }
  );

  /** Etiquetas de todos los posts, de la más usada a la menos usada. */
  readonly topics = computed<Topic_t[]>(() => {
    const counts = new Map<string, number>();
    for (const post of this.posts()) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  /** Hay entradas que no están en el idioma de la página. */
  readonly untranslated = computed(() =>
    this.posts().some((p) => p.lang !== this.i18n.lang())
  );
  readonly filtered = computed(() => {
    const q = normalize(this.query().trim());
    const topic = normalize(this.topic());
    return this.posts().filter(
      (p) =>
        (!topic || p.tags.some((t) => normalize(t) === topic)) &&
        (!q || normalize([p.title, p.summary, ...p.tags].join(' ')).includes(q))
    );
  });

  constructor() {
    // Búsqueda en el blog (evento "search" de GA4): se envía cuando el
    // visitante deja de escribir, no con cada tecla.
    const analytics = inject(AnalyticsService);
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const term = this.query().trim();
      const results = this.filtered().length;
      clearTimeout(timer);
      if (term.length < 2) return;
      timer = setTimeout(
        () =>
          analytics.push('search', {
            search_term: term.slice(0, 100),
            search_results: results,
            blog_topic: this.topic() || undefined
          }),
        1200
      );
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }

  /** El listado ya se filtra al escribir: enviarlo solo responde a los agentes. */
  search(event: Event, text: string): void {
    event.preventDefault();
    this.query.set(text);
    answerAgent(
      event,
      this.filtered().map(({ slug, title, summary, date }) => ({
        title,
        summary,
        date,
        url: new URL(`${this.i18n.path('blog', slug)}/`, location.origin).href
      }))
    );
  }

  isTopic(name: string): boolean {
    return normalize(name) === normalize(this.topic());
  }

  ngOnInit(): void {
    const t = this.i18n.t().blog;
    this.seo.set({
      title: t.pageTitle,
      description: t.description,
      path: this.i18n.path('blog')
    });
    this.loadPosts((posts) => {
      this.posts.set(posts);
      this.loading.set(false);
    }).catch(() => this.loading.set(false));
  }
}
