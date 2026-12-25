import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { GUIDE_TITLES, type GuideKey_t } from './guides';
import { GUIDES_EN } from './guides.en';
import { GUIDES_ES } from './guides.es';

/** Pasos y dudas habituales de una herramienta, debajo de ella. */
@Component({
  selector: 'nn-tool-guide',
  template: `
    <div class="s-container s-grid">
      <div class="s-col-5">
        <h2>{{ titles().steps }}</h2>
        <ol>
          @for (step of guide().steps; track $index) {
            <li>{{ step }}</li>
          }
        </ol>
      </div>
      <div class="s-col-7">
        <h2>{{ titles().faq }}</h2>
        @for (item of guide().faq; track $index) {
          <h3>{{ item[0] }}</h3>
          <p>{{ item[1] }}</p>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    h2 { margin: 0 0 1.5rem; font-size: 1.5rem; }
    h3 { margin: 1.5rem 0 0.5rem; font-size: 1.0625rem; font-weight: 700; }
    h2 + h3 { margin-top: 0; }
    p { max-width: 65ch; margin: 0; }
    ol { margin: 0; padding-left: 1.25rem; }
    li { padding-left: 0.5rem; }
    li + li { margin-top: 0.75rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolGuideComponent {
  private readonly i18n = inject(I18nService);
  readonly guideKey = input.required<GuideKey_t>();
  readonly titles = computed(() => GUIDE_TITLES[this.i18n.lang()]);
  readonly guide = computed(
    () => (this.i18n.lang() === 'en' ? GUIDES_EN : GUIDES_ES)[this.guideKey()]
  );
}
