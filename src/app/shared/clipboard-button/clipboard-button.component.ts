import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

/**
 * Botón de copiar de los bloques de código (ngx-markdown + clipboard.js).
 * clipboard.js copia el texto; aquí solo damos respuesta visible y anunciada.
 */
@Component({
  selector: 'nn-clipboard-button',
  templateUrl: './clipboard-button.component.html',
  styleUrl: './clipboard-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: []
})
export class ClipboardButtonComponent {
  readonly copied = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  onCopyToClipboard() {
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 2000);
  }
}
