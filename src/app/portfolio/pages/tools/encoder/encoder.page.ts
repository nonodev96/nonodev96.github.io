import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CopyButtonComponent } from '../shared/copy-button.component';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';
import { type Format_t, decodeText, encodeText } from './encoder';

@Component({
  selector: 'nn-tool-encoder',
  imports: [ToolShellComponent, CopyButtonComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="encoder">
      <div class="controls">
        <div>
          <span class="label" id="encoder-direction">{{ t.direction }}</span>
          <div class="options" role="group" aria-labelledby="encoder-direction">
            @for (d of directions; track d) {
              <button type="button" class="option" [class.is-active]="direction() === d" [attr.aria-pressed]="direction() === d" (click)="direction.set(d)">{{ t[d] }}</button>
            }
          </div>
        </div>
        <div>
          <span class="label" id="encoder-format">{{ t.format }}</span>
          <div class="options" role="group" aria-labelledby="encoder-format">
            @for (f of formats; track f.key) {
              <button type="button" class="option" [class.is-active]="format() === f.key" [attr.aria-pressed]="format() === f.key" (click)="format.set(f.key)">{{ f.label }}</button>
            }
          </div>
        </div>
      </div>
      <div class="s-grid">
        <div class="s-col-6">
          <label class="label" for="encoder-input">{{ t.input }}</label>
          <textarea id="encoder-input" class="input" spellcheck="false" autocapitalize="off" [value]="text()"
                    [attr.aria-invalid]="result().error ? true : null" aria-describedby="encoder-error"
                    (input)="text.set($any($event.target).value)"></textarea>
          <p class="note note--error" id="encoder-error" role="status">{{ result().error }}</p>
        </div>
        <div class="s-col-6">
          <label class="label" for="encoder-output">{{ t.output }}</label>
          <textarea id="encoder-output" class="input" readonly [value]="result().output"></textarea>
          <div class="s-actions">
            <nn-copy-button [text]="result().output"></nn-copy-button>
            <button type="button" class="s-btn s-btn--outline" [disabled]="!result().output" (click)="swap()">{{ t.swap }}</button>
          </div>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .controls { display: flex; flex-wrap: wrap; gap: 2rem 4rem; margin-bottom: 2rem; }
    textarea.input { min-height: 14rem; font-family: var(--swiss-mono); font-size: 0.9375rem; }
    .s-actions { margin-top: 1.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EncoderPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].encoder);

  readonly directions = ['encode', 'decode'] as const;
  readonly formats: { key: Format_t; label: string }[] = [
    { key: 'base64', label: 'Base64' },
    { key: 'base64url', label: 'Base64URL' },
    { key: 'url', label: 'URL' }
  ];

  readonly direction = signal<'encode' | 'decode'>('encode');
  readonly format = signal<Format_t>('base64');
  readonly text = signal(this.ui().sample);

  readonly result = computed(() => {
    const encoding = this.direction() === 'encode';
    try {
      const run = encoding ? encodeText : decodeText;
      return { output: run(this.text(), this.format()), error: '' };
    } catch {
      const { error } = this.ui();
      if (encoding) return { output: '', error: error.encode };
      return {
        output: '',
        error: this.format() === 'url' ? error.url : error.base64
      };
    }
  });

  swap(): void {
    this.text.set(this.result().output);
    this.direction.update((d) => (d === 'encode' ? 'decode' : 'encode'));
  }
}
