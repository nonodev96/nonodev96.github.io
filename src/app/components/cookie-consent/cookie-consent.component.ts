import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ConsentService } from '@app/services/analytics/consent.service';
import { COOKIE_TEXT } from './cookie-consent.i18n';

/**
 * Aviso de cookies. En la primera visita aparece abajo sin tapar la página;
 * "Rechazar" y "Aceptar todo" tienen el mismo peso, como pide la guía de la
 * AEPD. "Configurar" (o el enlace del pie) muestra cada categoría con sus
 * cookies y un interruptor.
 */
@Component({
  selector: 'nn-cookie-consent',
  templateUrl: './cookie-consent.component.html',
  styleUrl: './cookie-consent.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'onEscape()' }
})
export class CookieConsentComponent {
  readonly consent = inject(ConsentService);
  private readonly i18n = inject(I18nService);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly t = computed(() => COOKIE_TEXT[this.i18n.lang()]);
  readonly showDetails = signal(false);
  readonly analytics = signal(false);
  readonly marketing = signal(false);

  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  /** Elemento con el foco al abrir desde el pie, para devolvérselo al cerrar. */
  private returnFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (!this.consent.open()) return;
      const current = this.consent.consent();
      this.analytics.set(current?.analytics ?? false);
      this.marketing.set(current?.marketing ?? false);
      if (this.consent.openDetails()) {
        this.showDetails.set(true);
        this.returnFocus = this.document.activeElement as HTMLElement | null;
        // Abierto a petición: el foco pasa al aviso.
        queueMicrotask(() => this.heading()?.nativeElement.focus());
      }
    });
  }

  /** El botón "Configurar" desaparece: el foco pasa al primer interruptor. */
  toggleDetails(): void {
    this.showDetails.set(true);
    setTimeout(() =>
      this.host.nativeElement
        .querySelector<HTMLInputElement>('.cc__categories input')
        ?.focus()
    );
  }

  accept(): void {
    this.consent.acceptAll();
    this.done();
  }

  reject(): void {
    this.consent.rejectAll();
    this.done();
  }

  save(): void {
    this.consent.saveChoice({
      analytics: this.analytics(),
      marketing: this.marketing()
    });
    this.done();
  }

  /** Escape solo cierra si ya había una elección guardada. */
  onEscape(): void {
    if (this.consent.open() && this.consent.consent()) {
      this.consent.open.set(false);
      this.consent.openDetails.set(false);
      this.done();
    }
  }

  private done(): void {
    this.showDetails.set(false);
    this.returnFocus?.focus();
    this.returnFocus = null;
  }
}
