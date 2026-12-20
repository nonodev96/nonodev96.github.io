import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input
} from '@angular/core';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Project_t } from '@app/portfolio/portfolio.data';

@Component({
  selector: 'nn-project-card',
  template: `
    @let p = project();
    <article class="s-card">
      <span class="s-index" aria-hidden="true">{{ index() }}</span>
      <h3>
        @if (p.links.length > 0) {
          <a [href]="p.links[0].url" target="_blank" rel="noopener">{{ p.name }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
        } @else {
          {{ p.name }}
        }
      </h3>
      <span class="s-eyebrow card-eyebrow">{{ p.tagline }}</span>
      @if (p.years) {
        <span class="s-index">{{ p.years }}</span>
      }
      <p class="s-muted">{{ p.description }}</p>
      @if (p.tags.length > 0) {
        <ul class="s-tags" [attr.aria-label]="i18n.t().cards.technologies">
          @for (tag of p.tags; track tag) {
            <li>{{ tag }}</li>
          }
        </ul>
      }
      @if (p.links.length > 0) {
        <div class="s-links">
          @for (link of p.links; track link.url) {
            <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}</a>
          }
        </div>
      }
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .card-eyebrow { margin-bottom: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectCardComponent {
  readonly i18n = inject(I18nService);
  readonly project = input.required<Project_t>();
  readonly index = input('');
}
