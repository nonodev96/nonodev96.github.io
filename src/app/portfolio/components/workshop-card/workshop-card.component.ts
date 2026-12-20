import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Workshop_t } from '@app/portfolio/portfolio.data';

@Component({
  selector: 'nn-workshop-card',
  template: `
    @let w = workshop();
    <article class="s-card">
      <span class="s-eyebrow card-eyebrow">{{ w.event }}</span>
      <h3>{{ w.title }}</h3>
      <p class="s-muted">{{ w.description }}</p>
      <ul class="s-tags" aria-label="Temas">
        @for (topic of w.topics; track topic) {
          <li>{{ topic }}</li>
        }
      </ul>
      <div class="s-links">
        @for (link of w.links; track link.url) {
          <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
        }
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .card-eyebrow { margin-bottom: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkshopCardComponent {
  readonly workshop = input.required<Workshop_t>();
}
