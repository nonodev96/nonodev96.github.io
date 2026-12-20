import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import {
  GDG_JAEN_URL,
  TALLER_REPO,
  type TalkKind_t,
  VOLUNTEERING,
  WORKSHOPS
} from '@app/portfolio/portfolio.data';
import { SeoService } from '@app/services/seo/seo.service';

type KindFilter_t = TalkKind_t | 'Todas';

@Component({
  selector: 'nn-portfolio-talks',
  template: `
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">02 Charlas</span>
          <h1>Charlas y talleres</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">Ponencias y talleres con Google Developer Groups Jaén, con sus diapositivas, vídeos y material para seguirlos por tu cuenta.</p>
        </div>
      </div>
    </section>

    <section class="s-section">
      <div class="s-container">
        <div class="toolbar">
          @if (kinds.length > 2) {
          <div class="kinds" role="group" aria-label="Filtrar por tipo">
            @for (k of kinds; track k) {
              <button type="button" class="kind" [class.is-active]="kind() === k" [attr.aria-pressed]="kind() === k" (click)="kind.set(k)">
                {{ k }} <span class="kind__count">{{ count(k) }}</span>
              </button>
            }
          </div>
          }
          <div class="s-links toolbar__links">
            <a class="s-link" [href]="gdg" target="_blank" rel="noopener">GDG Jaén</a>
            <a class="s-link" [href]="repo" target="_blank" rel="noopener">Repositorio de los talleres</a>
          </div>
        </div>

        <ol class="s-rows">
          @for (talk of talks(); track talk.title) {
            <li class="s-row">
              <div class="s-row__meta">
                <span class="s-eyebrow kind-label">{{ talk.kind }}</span>
                <span class="s-index">{{ talk.event }}</span>
                @if (talk.date) {
                  <span class="s-index">, {{ talk.date }}</span>
                }
              </div>
              <div class="s-row__body">
                <h3>{{ talk.title }}</h3>
                <p class="s-muted">{{ talk.description }}</p>
                <ul class="s-tags" aria-label="Temas">
                  @for (topic of talk.topics; track topic) {
                    <li>{{ topic }}</li>
                  }
                </ul>
                <div class="s-links">
                  @if (talk.slides) {
                    <a class="s-link" [href]="talk.slides" target="_blank" rel="noopener">Diapositivas</a>
                  }
                  @if (talk.video) {
                    <a class="s-link" [href]="talk.video" target="_blank" rel="noopener">Vídeo</a>
                  }
                  @for (link of talk.links; track link.url) {
                    <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
                  }
                </div>
              </div>
            </li>
          }
        </ol>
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
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .toolbar__links { margin-top: 0; padding-top: 0; }
    .kinds { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .kind {
      display: inline-flex;
      align-items: baseline;
      gap: 0.5rem;
      padding: 0.5rem 0.875rem;
      border: 1px solid #000;
      border-radius: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: background-color 200ms ease, color 200ms ease;
    }
    .kind:hover { background: #f2f2f2; }
    .kind.is-active { background: #000; color: #fff; }
    .kind__count { font-weight: 400; opacity: 0.7; }
    .s-row__meta { display: flex; flex-wrap: wrap; align-items: baseline; align-content: flex-start; }
    .s-row__meta .kind-label { width: 100%; margin-bottom: 0.25rem; }
    .s-row__body { display: flex; flex-direction: column; gap: 0.75rem; }
    .s-row__body h3 { margin: 0; }
    .s-row__body .s-muted { margin: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioTalksPage implements OnInit {
  private readonly seo = inject(SeoService);
  readonly repo = TALLER_REPO;
  readonly gdg = GDG_JAEN_URL;
  readonly volunteering = VOLUNTEERING;

  /** Primero las que tienen fecha, de la más reciente a la más antigua. */
  private readonly all = [...WORKSHOPS].sort((a, b) =>
    (b.date ?? '').localeCompare(a.date ?? '')
  );

  /** El filtro solo aparece cuando hay charlas y talleres a la vez. */
  readonly kinds: KindFilter_t[] = [
    'Todas',
    ...(['Charla', 'Taller'] as const).filter((k) =>
      this.all.some((t) => t.kind === k)
    )
  ];
  readonly kind = signal<KindFilter_t>('Todas');

  readonly talks = computed(() => {
    const k = this.kind();
    return k === 'Todas' ? this.all : this.all.filter((t) => t.kind === k);
  });

  count(k: KindFilter_t): number {
    return k === 'Todas'
      ? this.all.length
      : this.all.filter((t) => t.kind === k).length;
  }

  ngOnInit(): void {
    this.seo.set({
      title: 'Charlas y talleres',
      description:
        'Charlas y talleres de Antonio Mudarra con Google Developer Groups Jaén: diapositivas, vídeos, ejemplos y entornos listos para usar.',
      path: '/charlas'
    });
  }
}
