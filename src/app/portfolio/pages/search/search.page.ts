import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { PageKey_t } from '@app/portfolio/i18n/lang';
import { AnalyticsService } from '@app/services/analytics/analytics.service';
import { SeoService } from '@app/services/seo/seo.service';
import { SITE_URL } from '@app/services/seo/urls';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { type Result_t, loadIndex, searchPages } from './search-index';

const MAX_RESULTS = 30;
/** Desde cuántas letras se busca. */
const MIN_QUERY = 2;

const SECTIONS = [
  'projects',
  'workshops',
  'blog',
  'awards',
  'cv',
  'tools'
] satisfies PageKey_t[];

/** Buscador de toda la web. Lo buscado va en ?q=, para poder enlazarlo. */
@Component({
  selector: 'nn-portfolio-search',
  imports: [RouterLink],
  template: `
    @let t = i18n.t().search;
    <section class="s-section s-section--first">
      <div class="s-container">
        <span class="s-eyebrow">{{ t.eyebrow }}</span>
        <h1>{{ t.title }}</h1>
        <p class="s-lead">{{ t.lead }}</p>
        <form class="form" role="search" (submit)="submit($event, box.value)"
              toolname="show_search_results" tooldescription="Search the full text of this website and show the results on the page. Returns the title, URL and excerpt of each one." toolautosubmit>
          <label class="s-eyebrow" for="site-search">{{ t.label }}</label>
          <input #box id="site-search" name="q" type="search" autocomplete="off" required aria-describedby="site-search-help" [placeholder]="t.placeholder" [value]="query()" (input)="search(box.value)"
                 toolparamdescription="Words to look for. A page must contain all of them.">
          <p class="help" id="site-search-help">{{ t.help }}</p>
        </form>
      </div>
    </section>

    <section class="s-section results" aria-labelledby="search-results">
      <div class="s-container">
        <h2 id="search-results" class="s-sr-only">{{ active() ? t.resultsTitle : t.sectionsTitle }}</h2>
        <p class="s-index status" role="status">{{ status() }}</p>
        @if (active()) {
          <ol class="s-rows">
            @for (item of results(); track item.path) {
              <li>
                <a class="s-row" [routerLink]="item.path">
                  <div class="s-row__body s-row__body--wide">
                    <h3>{{ item.title }}</h3>
                    <p class="s-muted">{{ item.excerpt }}</p>
                  </div>
                </a>
              </li>
            }
          </ol>
        } @else {
          <p class="s-muted">{{ t.sectionsTitle }}</p>
          <ul class="sections">
            @for (key of sections; track key) {
              <li><a class="s-link s-link--internal" [routerLink]="i18n.path(key)">{{ i18n.t().nav[key] }}</a></li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  styles: `
    .s-lead { margin-top: 1.5rem; }
    .form { max-width: 40rem; margin-top: 3rem; }
    .form input {
      width: 100%;
      padding: 0.75rem 0;
      border: 0;
      border-bottom: 2px solid var(--swiss-ink);
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 1.5rem;
    }
    .help { margin-top: 0.75rem; font-size: 0.875rem; color: var(--swiss-text); }
    .results { padding-top: 3rem; }
    .status { min-height: 1.6em; margin-bottom: 1rem; }
    .s-row > .s-row__body--wide { grid-column: 1 / -1; overflow-wrap: anywhere; }
    .sections { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin: 1.5rem 0 0; padding: 0; list-style: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioSearchPage implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly analytics = inject(AnalyticsService);
  private readonly location = inject(Location);
  private readonly route = inject(ActivatedRoute);
  readonly i18n = inject(I18nService);
  readonly sections = SECTIONS;

  readonly query = signal('');
  readonly results = signal<Result_t[]>([]);
  private readonly state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly active = computed(() => this.state() !== 'idle');
  readonly status = computed(() => {
    const t = this.i18n.t().search;
    const total = this.results().length;
    switch (this.state()) {
      case 'idle':
        return '';
      case 'loading':
        return t.loading;
      case 'error':
        return t.error;
      case 'ready':
        return total
          ? `${total} ${total === 1 ? t.result : t.results}`
          : t.empty;
    }
  });
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  ngOnInit(): void {
    const t = this.i18n.t().search;
    this.seo.set({
      title: t.pageTitle,
      description: t.description,
      path: this.i18n.path('search')
    });
    const query = this.route.snapshot.queryParamMap.get('q');
    if (query) void this.search(query);
  }

  async search(text: string): Promise<void> {
    this.query.set(text);
    clearTimeout(this.timer);
    const query = text.trim();
    if (query.length < MIN_QUERY) {
      this.results.set([]);
      this.state.set('idle');
      return;
    }
    if (this.state() !== 'ready') this.state.set('loading');
    try {
      const pages = await loadIndex(this.i18n.lang());
      // Mientras se descargaba se ha seguido escribiendo.
      if (this.query() !== text) return;
      this.results.set(searchPages(pages, query).slice(0, MAX_RESULTS));
      this.state.set('ready');
      this.timer = setTimeout(() => this.remember(query), 1200);
    } catch {
      if (this.query() === text) this.state.set('error');
    }
  }

  submit(event: Event, text: string): void {
    event.preventDefault();
    const answer = this.search(text).then(() =>
      this.results().map(({ path, title, excerpt }) => ({
        title,
        excerpt,
        url: new URL(`${path}/`, SITE_URL).href
      }))
    );
    answerAgent(event, answer);
  }

  /** Cuando deja de escribir: la dirección enlaza a la búsqueda y se mide. */
  private remember(query: string): void {
    // Sin el Router, que lo contaría como otra página vista.
    this.location.replaceState(
      `${this.i18n.path('search')}/`,
      `q=${encodeURIComponent(query)}`
    );
    this.analytics.push('search', {
      search_term: query.slice(0, 100),
      search_results: this.results().length
    });
  }
}
