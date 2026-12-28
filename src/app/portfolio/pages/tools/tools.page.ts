import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { TOOL_KEYS } from '@app/portfolio/i18n/lang';
import { SeoService } from '@app/services/seo/seo.service';
import { OfflineService } from '@app/services/offline/offline.service';
import { TOOLS_UI } from './tools.i18n';

@Component({
  selector: 'nn-portfolio-tools',
  imports: [RouterLink],
  template: `
    @let t = ui();
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-7">
          <span class="s-eyebrow">{{ t.eyebrow }}</span>
          <h1>{{ t.title }}</h1>
        </div>
        <div class="s-col-5 intro">
          <p class="s-lead">{{ t.lead }}</p>
        </div>
      </div>
    </section>

    <section class="s-section" aria-labelledby="tools-list">
      <div class="s-container">
        <h2 id="tools-list" class="s-sr-only">{{ t.listTitle }}</h2>
        <ol class="s-rows">
          @for (key of tools; track key; let i = $index) {
            <li>
              <a class="s-row" [routerLink]="i18n.toolPath(key)" [attr.data-analytics-item]="t.items[key].title">
                <div class="s-row__meta" aria-hidden="true"><span class="s-index">{{ i < 9 ? '0' : '' }}{{ i + 1 }}</span></div>
                <div class="s-row__body">
                  <h3>{{ t.items[key].title }}</h3>
                  <p class="s-muted">{{ t.items[key].lead }}</p>
                </div>
              </a>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: '.intro { align-self: end; }',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioToolsPage implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly offline = inject(OfflineService);
  readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()]);
  readonly tools = TOOL_KEYS;

  ngOnInit(): void {
    this.seo.set({
      title: this.ui().title,
      description: this.ui().description,
      path: this.i18n.path('tools')
    });
    this.offline.start();
  }
}
