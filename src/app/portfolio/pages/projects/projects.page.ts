import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ProjectCardComponent } from '@app/portfolio/components/project-card/project-card.component';
import { PROFILE, PROJECTS, PUBLICATIONS } from '@app/portfolio/portfolio.data';

@Component({
  selector: 'nn-portfolio-projects',
  imports: [ProjectCardComponent],
  template: `
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">01 Proyectos</span>
          <h1>Proyectos</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">Trabajos académicos premiados, investigación y proyectos personales. El código está en GitHub.</p>
        </div>
      </div>
    </section>

    <section class="s-section" aria-labelledby="projects-list-title">
      <h2 id="projects-list-title" class="s-sr-only">Listado de proyectos</h2>
      <div class="s-container s-grid cards">
        @for (project of projects; track project.name; let i = $index) {
          <nn-project-card class="s-col-4" [project]="project" [index]="(i + 1 < 10 ? '0' : '') + (i + 1)"></nn-project-card>
        }
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        <div class="s-col-4">
          <span class="s-eyebrow">Investigación</span>
          <h2>Publicaciones</h2>
        </div>
        <div class="s-col-8">
          <ul class="s-rows">
            @for (pub of publications; track pub.url) {
              <li class="s-row">
                <div class="s-row__meta"><span class="s-index">{{ pub.year }}</span></div>
                <div class="s-row__body">
                  <h3><a [href]="pub.url" target="_blank" rel="noopener">{{ pub.title }}<span class="s-sr-only"> (se abre en una pestaña nueva)</span></a></h3>
                  <p class="s-muted">{{ pub.authors }}. <em>{{ pub.venue }}</em>.</p>
                </div>
              </li>
            }
          </ul>
          <div class="s-links">
            <a class="s-link" [href]="github" target="_blank" rel="noopener">Más en GitHub</a>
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
  private readonly title = inject(Title);
  readonly projects = PROJECTS;
  readonly publications = PUBLICATIONS;
  readonly github = PROFILE.links[0].url;

  ngOnInit(): void {
    this.title.setTitle(`Proyectos | ${PROFILE.name}`);
  }
}
