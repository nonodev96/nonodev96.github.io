import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { type BlogEntry_t, injectBlogEntries } from '@app/portfolio/blog-posts';
import { I18nService } from '@app/portfolio/i18n/i18n.service';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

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

    <section class="s-section">
      <div class="s-container">
        <div class="search">
          <label class="s-eyebrow" for="blog-search">{{ t.search }}</label>
          <input id="blog-search" type="search" [placeholder]="t.searchPlaceholder" (input)="query.set($any($event.target).value)">
        </div>
        <ol class="s-rows">
          @for (post of filtered(); track post.slug) {
            <li>
              <a class="s-row" [routerLink]="i18n.path('blog', post.slug)" [attr.lang]="post.lang === i18n.lang() ? null : post.lang">
                <div class="s-row__meta">
                  <span class="s-index">{{ post.date }}</span>
                  @if (post.readingTime) {
                    <span class="s-index">, {{ post.readingTime }}</span>
                  }
                </div>
                <div class="s-row__body">
                  <h3>{{ post.title }}</h3>
                  @if (post.summary) {
                    <p class="s-muted">{{ post.summary }}</p>
                  }
                  <ul class="s-tags">
                    @if (post.lang !== i18n.lang()) {
                      <li lang="en">{{ t.inSpanish }}</li>
                    }
                    @for (cat of post.categories; track cat) {
                      <li>{{ cat }}</li>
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
    .search { margin-bottom: 3rem; max-width: 28rem; }
    .search input {
      width: 100%;
      padding: 0.75rem 0;
      border: 0;
      border-bottom: 2px solid #000;
      border-radius: 0;
      font: inherit;
      font-size: 1.25rem;
      background: transparent;
      outline-offset: 3px;
    }
    .s-tags { margin-top: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioBlogPage implements OnInit {
  private readonly title = inject(Title);
  private readonly loadPosts = injectBlogEntries();
  readonly i18n = inject(I18nService);

  readonly posts = signal<BlogEntry_t[]>([]);
  readonly loading = signal(true);
  readonly query = signal('');
  /** Hay entradas que no están en el idioma de la página. */
  readonly untranslated = computed(() =>
    this.posts().some((p) => p.lang !== this.i18n.lang())
  );
  readonly filtered = computed(() => {
    const q = normalize(this.query().trim());
    if (!q) return this.posts();
    return this.posts().filter((p) =>
      normalize([p.title, p.summary, ...p.categories].join(' ')).includes(q)
    );
  });

  ngOnInit(): void {
    this.title.setTitle(
      `${this.i18n.t().blog.pageTitle} | ${this.i18n.data().PROFILE.name}`
    );
    this.loadPosts()
      .then((posts) => this.posts.set(posts))
      .finally(() => this.loading.set(false));
  }
}
