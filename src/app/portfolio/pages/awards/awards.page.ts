import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject
} from '@angular/core';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-awards',
  template: `
    @let t = i18n.t().awards;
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

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        @for (stat of stats(); track stat.label) {
          <div class="s-col-4 stat">
            <span class="stat__value">{{ stat.value }}</span>
            <span class="s-eyebrow">{{ stat.label }}</span>
          </div>
        }
      </div>
    </section>

    <section class="s-section">
      <div class="s-container">
        <ol class="s-rows">
          @for (award of i18n.data().AWARDS; track award.text) {
            <li class="s-row award">
              <div class="s-row__meta">
                <span class="award__year">{{ award.year }}</span>
                <span class="s-eyebrow">{{ t.categories[award.category] }}</span>
              </div>
              <div class="s-row__body">
                <h2 class="award__title">{{ award.title }}</h2>
                <p class="award__issuer">{{ award.issuer }}</p>
                <p class="s-muted">{{ award.detail }}</p>
                @if (award.links.length > 0) {
                  <div class="s-links">
                    @for (link of award.links; track link.url) {
                      <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
                    }
                  </div>
                }
              </div>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
    .stat {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      border-top: 2px solid var(--swiss-ink);
      padding-top: 1.5rem;
    }
    .stat__value {
      font-size: clamp(3rem, 6vw, 4.5rem);
      font-weight: 300;
      line-height: 1;
    }
    .award { padding: 2.5rem 0; }
    .award__year {
      display: block;
      font-size: 2rem;
      font-weight: 300;
      line-height: 1;
      margin-bottom: 0.75rem;
    }
    .award__title {
      font-size: clamp(1.5rem, 2.5vw, 2rem);
      margin-bottom: 0.5rem;
    }
    .award__issuer { font-weight: 700; margin-bottom: 0.75rem; }
    .s-links { margin-top: 1.25rem; padding-top: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioAwardsPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);

  readonly stats = computed(() => {
    const awards = this.i18n.data().AWARDS;
    const t = this.i18n.t().awards;
    const count = (n: number) => String(n).padStart(2, '0');
    return [
      { value: count(awards.length), label: t.total },
      {
        value: count(awards.filter((a) => a.category === 'academic').length),
        label: t.academic
      }
    ];
  });

  ngOnInit(): void {
    const t = this.i18n.t().awards;
    this.seo.set({
      title: t.title,
      description: t.description,
      path: this.i18n.path('awards')
    });
  }
}
