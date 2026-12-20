import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject
} from '@angular/core';
import { WorkshopCardComponent } from '@app/portfolio/components/workshop-card/workshop-card.component';
import {
  TALLER_REPO,
  VOLUNTEERING,
  WORKSHOPS
} from '@app/portfolio/portfolio.data';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-workshops',
  imports: [WorkshopCardComponent],
  template: `
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">02 Talleres</span>
          <h1>Talleres y charlas</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">Material de los talleres que imparto con Google Developer Groups Jaén: diapositivas, ejemplos y entornos listos para usar.</p>
        </div>
      </div>
    </section>

    <section class="s-section">
      <div class="s-container">
        <div class="s-grid s-section-head">
          <div class="s-col-8">
            <span class="s-eyebrow">GDG Jaén</span>
            <h2>Introducción a la IA con contenedores de alta eficiencia</h2>
          </div>
          <div class="s-col-4 intro">
            <a class="s-btn" [href]="repo" target="_blank" rel="noopener">Repositorio del taller</a>
          </div>
        </div>
        <div class="s-grid">
          @for (workshop of workshops; track workshop.title) {
            <nn-workshop-card class="s-col-6" [workshop]="workshop"></nn-workshop-card>
          }
        </div>
      </div>
    </section>

    <section class="s-section s-section--paper">
      <div class="s-container s-grid">
        <div class="s-col-4">
          <span class="s-eyebrow">Comunidad</span>
          <h2>Voluntariado</h2>
        </div>
        <div class="s-col-8">
          <p class="s-lead">{{ volunteering }}</p>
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
  private readonly seo = inject(SeoService);
  readonly workshops = WORKSHOPS;
  readonly repo = TALLER_REPO;
  readonly volunteering = VOLUNTEERING;

  ngOnInit(): void {
    this.seo.set({
      title: 'Talleres y charlas',
      description:
        'Talleres y charlas de Antonio Mudarra con Google Developer Groups Jaén: diapositivas, ejemplos y entornos listos para usar.',
      path: '/talleres'
    });
  }
}
