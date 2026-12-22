import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { TOOLS_UI } from '../tools.i18n';

@Component({
  selector: 'nn-copy-button',
  template: `
    <button type="button" class="s-btn s-btn--outline" [disabled]="!text()" (click)="copy()">{{ label() }}</button>
    <span class="s-sr-only" role="status">{{ state() === 'idle' ? '' : label() }}</span>
  `,
  styles: `
    :host { position: relative; display: inline-block; }
    button:disabled { opacity: 0.4; pointer-events: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CopyButtonComponent {
  private readonly i18n = inject(I18nService);
  readonly text = input.required<string>();
  readonly state = signal<'idle' | 'copied' | 'error'>('idle');
  readonly label = computed(() => {
    const ui = TOOLS_UI[this.i18n.lang()];
    return { idle: ui.copy, copied: ui.copied, error: ui.copyError }[
      this.state()
    ];
  });
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.state.set('copied');
    } catch {
      this.state.set('error');
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), 2000);
  }
}
