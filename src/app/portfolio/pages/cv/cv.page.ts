import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactButtonComponent } from '@app/portfolio/components/contact-button/contact-button.component';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-cv',
  imports: [RouterLink, ContactButtonComponent],
  templateUrl: './cv.page.html',
  styles: `
    .intro { align-self: end; }
    .headline { font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    .headline span { font-weight: 400; }
    .about { margin-top: 2rem; }
    .contact { align-self: end; display: flex; flex-direction: column; gap: 0.5rem; }
    .contact nn-contact-button { margin-top: 1rem; }
    h3 a, a.label { text-underline-offset: 4px; }
    .contact .s-links { margin-top: 0; }
    .s-section-head { margin-bottom: 0; }
    .s-section-head h2 { font-size: clamp(1.75rem, 2.4vw, 2.25rem); overflow-wrap: anywhere; }
    .role { font-weight: 400; color: var(--swiss-text); }
    ul.items { margin: 0.75rem 0 0; padding-left: 1.1rem; color: var(--swiss-text); }
    ul.items li + li { margin-top: 0.5rem; }
    .label { font-weight: 700; color: var(--swiss-ink); }
    .text { margin-top: 0.75rem; }
    .skill-group { font-weight: 700; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioCvPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);
  readonly featured = computed(() =>
    this.i18n.data().PROJECTS.filter((p) => p.featured)
  );

  ngOnInit(): void {
    this.seo.set({
      title: this.i18n.t().cv.pageTitle,
      description: this.i18n.t().cv.description,
      path: this.i18n.path('cv'),
      type: 'profile'
    });
  }
}
