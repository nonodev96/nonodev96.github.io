import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProjectCardComponent } from '@app/portfolio/components/project-card/project-card.component';
import { WorkshopCardComponent } from '@app/portfolio/components/workshop-card/workshop-card.component';
import { type BlogEntry_t, injectBlogEntries } from '@app/portfolio/blog-posts';
import {
  AWARDS,
  CV_DOWNLOADS,
  PROFILE,
  PROJECTS,
  WORKSHOPS
} from '@app/portfolio/portfolio.data';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-home',
  imports: [RouterLink, ProjectCardComponent, WorkshopCardComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioHomePage implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly loadPosts = injectBlogEntries();

  readonly profile = PROFILE;
  readonly cv = CV_DOWNLOADS[0];
  readonly featured = PROJECTS.filter((p) => p.featured);
  readonly workshops = WORKSHOPS;
  readonly awards = AWARDS.slice(0, 4);
  readonly posts = signal<BlogEntry_t[]>([]);

  readonly focus = [
    {
      label: 'Desarrollo',
      text: 'Productos SaaS de extremo a extremo: backend, frontend, autenticación y pagos.'
    },
    {
      label: 'Cloud',
      text: 'Infraestructura como código, CI/CD y observabilidad en AWS.'
    },
    {
      label: 'Seguridad',
      text: 'Hardening, WAF, pentesting y seguridad de la cadena de suministro.'
    },
    { label: 'IA', text: 'GANs, IA generativa, RAG y aprendizaje adversario.' }
  ];

  ngOnInit(): void {
    this.seo.set({
      title: `${PROFILE.name} | ${PROFILE.title}`,
      description:
        'Portfolio de Antonio Mudarra Machuca (nonodev96), ingeniero de software full-stack, cloud e IA en Jaén. Proyectos, talleres, blog, premios y CV.',
      path: '/'
    });
    this.loadPosts((posts) => this.posts.set(posts.slice(0, 3)));
  }
}
