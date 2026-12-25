import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { TOOLS_UI } from '../tools.i18n';
import { parseHex } from './color';

/** Campo de color: selector del navegador y código hexadecimal editable. */
@Component({
  selector: 'nn-color-field',
  template: `
    <label class="label" [attr.for]="fieldId()">{{ label() }}</label>
    <div class="color-row">
      <input type="color" [value]="color()" [attr.aria-label]="label() + ': ' + ui().picker" (input)="color.set($any($event.target).value)">
      <input type="text" class="input" [id]="fieldId()" [value]="draft()" spellcheck="false" autocomplete="off" maxlength="7"
             [attr.aria-invalid]="invalid() || null" [attr.aria-describedby]="invalid() ? fieldId() + '-error' : null"
             (input)="type($any($event.target).value)" (blur)="tidy()">
    </div>
    @if (invalid()) {
      <p class="note note--error" [id]="fieldId() + '-error'">{{ ui().invalidColor }}</p>
    }
  `,
  styleUrl: './tools.scss',
  styles: `
    :host { display: block; }
    .color-row { display: flex; gap: 1rem; align-items: stretch; }
    input[type='color'] { flex: none; width: 3.5rem; height: auto; min-height: 3rem; padding: 0.25rem; border: 1px solid var(--swiss-ink); border-radius: 0; background: var(--swiss-bg); cursor: pointer; }
    .input { font-family: var(--swiss-mono); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColorFieldComponent {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()]);
  readonly label = input.required<string>();
  readonly fieldId = input.required<string>();
  readonly color = model.required<string>();
  /** Lo que hay escrito, que puede estar a medias o no ser válido. */
  readonly draft = linkedSignal(() => this.color());
  readonly invalid = computed(() => !parseHex(this.draft()));

  type(text: string): void {
    const hex = parseHex(text);
    if (hex) this.color.set(hex);
    this.draft.set(text);
  }

  /** Al salir del campo, #abc pasa a mostrarse como #aabbcc. */
  tidy(): void {
    const hex = parseHex(this.draft());
    if (hex) this.draft.set(hex);
  }
}
