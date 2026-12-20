import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { AWARDS } from '@app/portfolio/portfolio.data';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-awards',
  template: `
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">04 Premios</span>
          <h1>Premios y reconocimientos</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">Reconocimientos académicos, de investigación y a proyectos, del ciclo formativo al máster.</p>
        </div>
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        @for (stat of stats; track stat.label) {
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
          @for (award of awards; track award.text) {
            <li class="s-row award">
              <div class="s-row__meta">
                <span class="award__year">{{ award.year }}</span>
                <span class="s-eyebrow">{{ award.category }}</span>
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
      border-top: 2px solid #000;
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
  readonly awards = AWARDS;

  readonly stats = [
    { value: String(AWARDS.length).padStart(2, '0'), label: 'Reconocimientos' },
    {
      value: String(
        AWARDS.filter((a) => a.category === 'Académico').length
      ).padStart(2, '0'),
      label: 'Académicos'
    }
  ];

  ngOnInit(): void {
    this.seo.set({
      title: 'Premios y reconocimientos',
      description:
        'Premios y reconocimientos de Antonio Mudarra: académicos, de investigación y a proyectos, del ciclo formativo al máster en Seguridad Informática.',
      path: '/premios'
    });
  }
}
