import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input
} from '@angular/core';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Workshop_t } from '@app/portfolio/portfolio.data';

@Component({
  selector: 'nn-workshop-card',
  template: `
    @let w = workshop();
    @let t = i18n.t().cards;
    @let newTab = i18n.t().layout.newTab;
    <article class="s-card">
      <span class="s-eyebrow card-eyebrow">{{ t.kinds[w.kind] }}, {{ w.event }}@if (w.date) {, {{ w.date }}}</span>
      <h3>{{ w.title }}</h3>
      <p class="s-muted">{{ w.description }}</p>
      <ul class="s-tags" [attr.aria-label]="t.topics">
        @for (topic of w.topics; track topic) {
          <li>{{ topic }}</li>
        }
      </ul>
      <div class="s-links">
        @if (w.slides) {
          <a class="s-link" [href]="w.slides" target="_blank" rel="noopener">{{ t.slides }}<span class="s-sr-only">{{ newTab }}</span></a>
        }
        @if (w.video) {
          <a class="s-link" [href]="w.video" target="_blank" rel="noopener">{{ t.video }}<span class="s-sr-only">{{ newTab }}</span></a>
        }
        @for (link of w.links; track link.url) {
          <a class="s-link" [href]="link.url" target="_blank" rel="noopener">{{ link.label }}<span class="s-sr-only">{{ newTab }}</span></a>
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
  readonly i18n = inject(I18nService);
  readonly workshop = input.required<Workshop_t>();
}
