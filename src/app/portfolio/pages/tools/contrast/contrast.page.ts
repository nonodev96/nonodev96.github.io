import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { pageTool } from '@app/services/webmcp/page-tool';
import { contrastRatio, parseHex } from '../shared/color';
import { ColorFieldComponent } from '../shared/color-field.component';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';

/** Contraste mínimo de cada criterio (WCAG 2.2: 1.4.3, 1.4.6 y 1.4.11). */
const CHECKS = [
  { key: 'aaNormal', min: 4.5 },
  { key: 'aaLarge', min: 3 },
  { key: 'ui', min: 3 },
  { key: 'aaaNormal', min: 7 },
  { key: 'aaaLarge', min: 4.5 }
] as const;

@Component({
  selector: 'nn-tool-contrast',
  imports: [ToolShellComponent, ColorFieldComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="contrast">
      <div class="s-grid">
        <div class="s-col-5 stack">
          <nn-color-field fieldId="contrast-fg" [label]="t.foreground" [(color)]="foreground"></nn-color-field>
          <nn-color-field fieldId="contrast-bg" [label]="t.background" [(color)]="background"></nn-color-field>
          <div><button type="button" class="s-btn s-btn--outline" (click)="swap()">{{ t.swap }}</button></div>
          <div class="sample" [style.color]="foreground()" [style.background-color]="background()">
            <p class="sample__title">{{ t.sampleTitle }}</p>
            <p>{{ t.sample }}</p>
          </div>
        </div>

        <div class="s-col-7">
          <div role="status">
            <span class="label">{{ t.ratio }}</span>
            <p class="ratio">{{ ratioText() }}:1</p>
          </div>
          <ul class="s-rows">
            @for (check of checks; track check.key) {
              <li class="result">
                <span>{{ t.checks[check.key] }} <span class="s-index">({{ t.needs }} {{ format(check.min) }}:1)</span></span>
                <strong class="verdict" [class.verdict--fail]="ratio() < check.min">{{ ratio() < check.min ? t.fail : t.pass }}</strong>
              </li>
            }
          </ul>
          <p class="note">{{ t.large }}</p>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .sample { padding: 1.5rem; border: 1px solid var(--swiss-rule); }
    .sample__title { margin-bottom: 0.5rem; font-size: 1.5rem; line-height: 1.3; }
    .ratio { margin-bottom: 2rem; font-size: clamp(4rem, 10vw, 7rem); font-weight: 300; line-height: 1; letter-spacing: -0.03em; }
    .result { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; padding: 1rem 0; border-bottom: 1px solid var(--swiss-rule); }
    .verdict { flex: none; padding: 0.25rem 0.625rem; border: 1px solid var(--swiss-ink); background: var(--swiss-ink); color: var(--swiss-bg); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; }
    .verdict--fail { background: transparent; border-color: var(--swiss-error); color: var(--swiss-error); }
    @media (max-width: 767.98px) { .stack { margin-bottom: 2rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContrastPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].contrast);
  readonly checks = CHECKS;

  readonly foreground = signal('#4b5563');
  readonly background = signal('#ffffff');
  readonly ratio = computed(() =>
    contrastRatio(this.foreground(), this.background())
  );
  /** Truncado, no redondeado: 4,499 no llega a 4,5 y no debe parecerlo. */
  readonly ratioText = computed(() =>
    this.format(Math.floor(this.ratio() * 100 + 1e-9) / 100)
  );

  constructor() {
    const color = { type: 'string', description: 'Hex color, for example #4b5563.' };
    pageTool({
      name: 'check_color_contrast',
      description:
        'Calculate the WCAG 2.2 contrast ratio between a text color and a background color, and tell which AA and AAA criteria it meets. The page shows the result too.',
      inputSchema: {
        type: 'object',
        properties: { foreground: color, background: color },
        required: ['foreground', 'background']
      },
      execute: (input: { foreground?: string; background?: string }) => {
        const foreground = parseHex(String(input.foreground));
        const background = parseHex(String(input.background));
        if (!foreground || !background) {
          return { error: 'Use hex colors, for example #4b5563.' };
        }
        this.foreground.set(foreground);
        this.background.set(background);
        const passes = (min: number) => this.ratio() >= min;
        return {
          ratio: Math.floor(this.ratio() * 100 + 1e-9) / 100,
          AA: { normalText: passes(4.5), largeText: passes(3), uiComponents: passes(3) },
          AAA: { normalText: passes(7), largeText: passes(4.5) }
        };
      }
    });
  }

  format(value: number): string {
    return value.toLocaleString(this.i18n.lang(), { maximumFractionDigits: 2 });
  }

  swap(): void {
    const foreground = this.foreground();
    this.foreground.set(this.background());
    this.background.set(foreground);
  }
}
