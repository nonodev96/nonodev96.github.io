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
import { CV_SECTIONS, type CvSection_t } from '@app/portfolio/i18n/lang';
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
    .category { display: block; margin: 0.25rem 0 0; }
    .s-rows .s-links { margin-top: 0.75rem; padding-top: 0; }
    .s-rows .s-tags { margin-top: 1rem; }
    .s-rows + .s-links, .items + .s-links { margin-top: 1.5rem; }
    .other { margin-top: 2.5rem; }
    .index { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--swiss-rule); }
    .index ul { display: flex; flex-wrap: wrap; gap: 0.75rem 1.75rem; margin: 0; padding: 0; list-style: none; }
    .index a { display: inline-block; padding: 0.125rem 0; font-size: 0.9375rem; text-underline-offset: 4px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioCvPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);
  readonly featured = computed(() =>
    this.i18n.data().PROJECTS.filter((p) => p.featured)
  );

  readonly others = computed(() =>
    this.i18n.data().PROJECTS.filter((p) => !p.featured)
  );
  readonly ids = computed(() => CV_SECTIONS[this.i18n.lang()]);
  readonly sections = Object.keys(CV_SECTIONS.es) as CvSection_t[];

  ngOnInit(): void {
    const { AWARDS, EDUCATION, CERTIFICATIONS } = this.i18n.data();
    this.seo.set({
      title: this.i18n.t().cv.pageTitle,
      description: this.i18n.t().cv.description,
      path: this.i18n.path('cv'),
      type: 'profile',
      person: {
        award: AWARDS.map((award) => `${award.text} (${award.year})`),
        alumniOf: [...new Set(EDUCATION.map(({ school }) => school))].map(
          (name) => ({ '@type': 'EducationalOrganization', name })
        ),
        hasCredential: CERTIFICATIONS.filter(({ url }) => url).map(
          ({ name, issuer, url }) => ({
            '@type': 'EducationalOccupationalCredential',
            name,
            url,
            recognizedBy: { '@type': 'Organization', name: issuer }
          })
        ),
        knowsLanguage: ['es', 'en']
      }
    });
  }
}
