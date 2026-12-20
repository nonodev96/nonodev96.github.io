import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { WorkshopCardComponent } from '@app/portfolio/components/workshop-card/workshop-card.component';
import { I18nService } from '@app/portfolio/i18n/i18n.service';

@Component({
  selector: 'nn-portfolio-workshops',
  imports: [WorkshopCardComponent],
  template: `
    @let t = i18n.t().workshops;
    @let data = i18n.data();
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

    <section class="s-section">
      <div class="s-container">
        <div class="s-grid s-section-head">
          <div class="s-col-8">
            <span class="s-eyebrow">GDG Jaén</span>
            <h2>{{ t.seriesTitle }}</h2>
          </div>
          <div class="s-col-4 intro">
            <a class="s-btn" [href]="data.TALLER_REPO" target="_blank" rel="noopener">{{ t.repo }}</a>
          </div>
        </div>
        <div class="s-grid">
          @for (workshop of data.WORKSHOPS; track workshop.title) {
            <nn-workshop-card class="s-col-6" [workshop]="workshop"></nn-workshop-card>
          }
        </div>
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        <div class="s-col-4">
          <span class="s-eyebrow">{{ t.communityEyebrow }}</span>
          <h2>{{ t.volunteering }}</h2>
        </div>
        <div class="s-col-8">
          <p class="s-lead">{{ data.VOLUNTEERING }}</p>
        </div>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioWorkshopsPage implements OnInit {
  private readonly title = inject(Title);
  readonly i18n = inject(I18nService);

  ngOnInit(): void {
    const name = this.i18n.data().PROFILE.name;
    this.title.setTitle(`${this.i18n.t().workshops.pageTitle} | ${name}`);
  }
}
