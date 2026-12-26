import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import {
  GDG_JAEN_URL,
  TALLER_REPO,
  type TalkKind_t
} from '@app/portfolio/portfolio.data';
import { SeoService } from '@app/services/seo/seo.service';

type KindFilter_t = TalkKind_t | 'Todas';

@Component({
  selector: 'nn-portfolio-talks',
  template: `
    @let t = i18n.t().workshops;
    @let cards = i18n.t().cards;
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">{{ t.eyebrow }}</span>
          <h1>{{ t.title }}</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">{{ t.lead }}</p>
        </div>
      </div>
    </section>

    <section class="s-section" aria-labelledby="talks-list">
      <h2 id="talks-list" class="s-sr-only">{{ t.listTitle }}</h2>
      <div class="s-container">
        <div class="toolbar">
          @if (kinds().length > 2) {
          <div class="kinds" role="group" [attr.aria-label]="t.filterLabel">
            @for (k of kinds(); track k) {
              <button type="button" class="kind" [class.is-active]="kind() === k" [attr.aria-pressed]="kind() === k" (click)="kind.set(k)"
                      data-analytics-event="filter_select" data-analytics-filter-type="talk_kind" [attr.data-analytics-filter-value]="k">
                {{ k === 'Todas' ? t.all : cards.kinds[k] }} <span class="kind__count">{{ count(k) }}</span>
              </button>
            }
          </div>
          }
          <div class="s-links toolbar__links">
            <a class="s-link" [href]="gdg" target="_blank" rel="noopener">GDG Jaén<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
            <a class="s-link" [href]="repo" target="_blank" rel="noopener">{{ t.repo }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
            <a class="s-link" [href]="i18n.path('workshops') + '/rss.xml'" type="application/rss+xml">RSS</a>
          </div>
        </div>

        <ol class="s-rows">
          @for (talk of talks(); track talk.title) {
            <li class="s-row">
              <div class="s-row__meta">
                <span class="s-eyebrow kind-label">{{ cards.kinds[talk.kind] }}</span>
                <span class="s-index">{{ talk.event }}</span>
                @if (talk.date) {
                  <span class="s-index">, {{ talk.date }}</span>
                }
              </div>
              <div class="s-row__body">
                <h3>{{ talk.title }}</h3>
                <p class="s-muted">{{ talk.description }}</p>
                <ul class="s-tags" [attr.aria-label]="cards.topics">
                  @for (topic of talk.topics; track topic) {
                    <li>{{ topic }}</li>
                  }
                </ul>
                <div class="s-links">
                  @if (talk.slides) {
                    <a class="s-link" [href]="talk.slides" target="_blank" rel="noopener">{{ cards.slides }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
                  }
                  @if (talk.video) {
                    <a class="s-link" [href]="talk.video" target="_blank" rel="noopener">{{ cards.video }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
                  }
                  @for (link of talk.links; track link.url) {
                    <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
                  }
                </div>
              </div>
            </li>
          }
        </ol>
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        <div class="s-col-4">
          <span class="s-eyebrow">{{ t.communityEyebrow }}</span>
          <h2>{{ t.volunteering }}</h2>
        </div>
        <div class="s-col-8">
          <p class="s-lead">{{ i18n.data().VOLUNTEERING }}</p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .toolbar__links { margin-top: 0; padding-top: 0; }
    .kinds { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .kind {
      display: inline-flex;
      align-items: baseline;
      gap: 0.5rem;
      padding: 0.5rem 0.875rem;
      border: 1px solid var(--swiss-ink);
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: background-color 200ms ease, color 200ms ease;
    }
    .kind:hover { background: var(--swiss-soft); }
    .kind.is-active { background: var(--swiss-ink); color: var(--swiss-bg); }
    .kind__count { font-weight: 400; opacity: 0.7; }
    .s-row__meta { display: flex; flex-wrap: wrap; align-items: baseline; align-content: flex-start; }
    .s-row__meta .kind-label { width: 100%; margin-bottom: 0.25rem; }
    .s-row__body { display: flex; flex-direction: column; gap: 0.75rem; }
    .s-row__body h3 { margin: 0; }
    .s-row__body .s-muted { margin: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioTalksPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);
  readonly repo = TALLER_REPO;
  readonly gdg = GDG_JAEN_URL;

  /** Primero las que tienen fecha, de la más reciente a la más antigua. */
  private readonly all = computed(() =>
    [...this.i18n.data().WORKSHOPS].sort((a, b) =>
      (b.date ?? '').localeCompare(a.date ?? '')
    )
  );

  /** El filtro solo aparece cuando hay charlas y talleres a la vez. */
  readonly kinds = computed<KindFilter_t[]>(() => [
    'Todas',
    ...(['Charla', 'Taller'] as const).filter((k) =>
      this.all().some((t) => t.kind === k)
    )
  ]);
  readonly kind = signal<KindFilter_t>('Todas');

  readonly talks = computed(() => {
    const k = this.kind();
    return k === 'Todas' ? this.all() : this.all().filter((t) => t.kind === k);
  });

  count(k: KindFilter_t): number {
    return k === 'Todas'
      ? this.all().length
      : this.all().filter((t) => t.kind === k).length;
  }

  ngOnInit(): void {
    const t = this.i18n.t().workshops;
    this.seo.set({
      title: t.pageTitle,
      description: t.description,
      path: this.i18n.path('workshops')
    });
  }
}
