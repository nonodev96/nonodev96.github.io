import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';

/**
 * Dirección de contacto en Base64. No es un secreto: solo evita que quede como
 * texto en el HTML, el JavaScript o este repositorio, donde la recogen los
 * programas de spam.
 */
const ADDRESS = 'bm9ub2Rldjk2QGdtYWlsLmNvbQ==';

/**
 * Botón para escribir un correo. La dirección no se enseña: se descodifica al
 * pulsar y se pasa al programa de correo o, si no se abre, al portapapeles.
 */
@Component({
  selector: 'nn-contact-button',
  template: `
    @let t = i18n.t().contact;
    <button type="button" class="s-btn" data-analytics-event="contact_click" data-analytics-contact-method="email" (click)="write()">{{ t.write }}</button>
    <p class="help" role="status">
      @switch (state()) {
        @case ('copied') { {{ t.copied }} }
        @case ('error') { {{ t.error }} }
        @case ('opened') { {{ t.help }} }
      }
    </p>
    @if (state() === 'opened') {
      <button type="button" class="copy" (click)="copy()">{{ t.copy }}</button>
    }
  `,
  styles: `
    .help { font-size: 0.875rem; color: var(--swiss-text); }
    .help:not(:empty) { margin-top: 0.75rem; }
    .copy {
      padding: 0.25rem 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 0.875rem;
      text-decoration: underline;
      text-underline-offset: 4px;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactButtonComponent {
  private readonly document = inject(DOCUMENT);
  readonly i18n = inject(I18nService);
  readonly state = signal<'idle' | 'opened' | 'copied' | 'error'>('idle');

  write(): void {
    this.document.location.href = `mailto:${atob(ADDRESS)}`;
    this.state.set('opened');
  }

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(atob(ADDRESS));
      this.state.set('copied');
    } catch {
      this.state.set('error');
    }
  }
}
