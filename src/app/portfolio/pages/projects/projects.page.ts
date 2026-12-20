import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { ProjectCardComponent } from '@app/portfolio/components/project-card/project-card.component';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-projects',
  imports: [ProjectCardComponent],
  template: `
    @let t = i18n.t().projects;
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

    <section class="s-section" aria-labelledby="projects-list-title">
      <h2 id="projects-list-title" class="s-sr-only">{{ i18n.t().projects.listTitle }}</h2>
      <div class="s-container s-grid cards">
        @for (project of i18n.data().PROJECTS; track project.name; let i = $index) {
          <nn-project-card class="s-col-4" [project]="project" [index]="(i + 1 < 10 ? '0' : '') + (i + 1)"></nn-project-card>
        }
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        <div class="s-col-4">
          <span class="s-eyebrow">{{ t.researchEyebrow }}</span>
          <h2>{{ t.publications }}</h2>
        </div>
        <div class="s-col-8">
          <ul class="s-rows">
            @for (pub of i18n.data().PUBLICATIONS; track pub.url) {
              <li class="s-row">
                <div class="s-row__meta"><span class="s-index">{{ pub.year }}</span></div>
                <div class="s-row__body">
                  <h3><a [href]="pub.url" target="_blank" rel="noopener">{{ pub.title }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a></h3>
                  <p class="s-muted">{{ pub.authors }}. <em>{{ pub.venue }}</em>.</p>
                </div>
              </li>
            }
          </ul>
          <div class="s-links">
            <a class="s-link" [href]="i18n.data().PROFILE.links[0].url" target="_blank" rel="noopener">{{ t.moreOnGithub }}</a>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
    .cards { row-gap: 4rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioProjectsPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);

  ngOnInit(): void {
    const t = this.i18n.t().projects;
    this.seo.set({
      title: t.title,
      description: t.description,
      path: this.i18n.path('projects')
    });
  }
}
