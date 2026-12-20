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
import { PROFILE } from '@app/portfolio/portfolio.data';

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

@Component({
  selector: 'nn-portfolio-blog',
  imports: [RouterLink],
  template: `
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">03 Blog</span>
          <h1>Blog</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">Notas sobre IA, aprendizaje adversario, JavaScript y visualización de datos.</p>
        </div>
      </div>
    </section>

    <section class="s-section" aria-labelledby="posts-title">
      <h2 id="posts-title" class="s-sr-only">Artículos</h2>
      <div class="s-container">
        <div class="search" role="search">
          <label class="s-eyebrow" for="blog-search">Buscar</label>
          <input id="blog-search" type="search" placeholder="Título o categoría" aria-describedby="blog-search-status" (input)="query.set($any($event.target).value)">
          <p id="blog-search-status" class="s-sr-only" role="status">{{ status() }}</p>
        </div>
        <ol class="s-rows">
          @for (post of filtered(); track post.slug) {
            <li>
              <a class="s-row" [routerLink]="['/blog', post.slug]">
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
                  <ul class="s-tags" aria-label="Categorías">
                    @for (cat of post.categories; track cat) {
                      <li>{{ cat }}</li>
                    }
                  </ul>
                </div>
              </a>
            </li>
          } @empty {
            <li class="s-row"><p class="s-muted s-row__body">{{ loading() ? 'Cargando artículos...' : 'No hay artículos que coincidan.' }}</p></li>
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

  readonly posts = signal<BlogEntry_t[]>([]);
  readonly loading = signal(true);
  readonly query = signal('');
  /** Lo anuncia el lector de pantalla al filtrar (WCAG 4.1.3). */
  readonly status = computed(() => {
    if (this.loading() || !this.query().trim()) return '';
    const n = this.filtered().length;
    return n === 1 ? '1 artículo encontrado' : `${n} artículos encontrados`;
  });
  readonly filtered = computed(() => {
    const q = normalize(this.query().trim());
    if (!q) return this.posts();
    return this.posts().filter((p) =>
      normalize([p.title, p.summary, ...p.categories].join(' ')).includes(q)
    );
  });

  ngOnInit(): void {
    this.title.setTitle(`Blog | ${PROFILE.name}`);
    this.loadPosts()
      .then((posts) => this.posts.set(posts))
      .finally(() => this.loading.set(false));
  }
}
