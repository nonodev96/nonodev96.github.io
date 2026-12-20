import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-cv',
  imports: [RouterLink],
  templateUrl: './cv.page.html',
  styles: `
    .intro { align-self: end; }
    .downloads { margin-top: 3rem; }
    .s-section-head { margin-bottom: 0; }
    .s-section-head h2 { font-size: clamp(1.75rem, 2.4vw, 2.25rem); overflow-wrap: anywhere; }
    .role { font-weight: 400; color: #4b5563; }
    ul.items { margin: 0.75rem 0 0; padding-left: 1.1rem; color: #4b5563; }
    ul.items li + li { margin-top: 0.35rem; }
    .skill-group { font-weight: 700; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioCvPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);

  ngOnInit(): void {
    this.seo.set({
      title: 'CV',
      description: this.i18n.t().cv.description,
      path: this.i18n.path('cv'),
      type: 'profile'
    });
  }
}
