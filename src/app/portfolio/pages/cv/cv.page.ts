import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AWARDS,
  CERTIFICATIONS,
  CV_DOWNLOADS,
  CV_SOURCE,
  EDUCATION,
  EXPERIENCE,
  PROFILE,
  SKILLS
} from '@app/portfolio/portfolio.data';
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
  readonly profile = PROFILE;
  readonly downloads = CV_DOWNLOADS;
  readonly source = CV_SOURCE;
  readonly experience = EXPERIENCE;
  readonly education = EDUCATION;
  readonly awards = AWARDS;
  readonly skills = SKILLS;
  readonly certifications = CERTIFICATIONS;

  ngOnInit(): void {
    this.seo.set({
      title: 'CV',
      description:
        'CV de Antonio Mudarra Machuca, ingeniero de software full-stack, cloud e IA y máster en Seguridad Informática. Experiencia, formación y descargas en PDF.',
      path: '/cv',
      type: 'profile'
    });
  }
}
