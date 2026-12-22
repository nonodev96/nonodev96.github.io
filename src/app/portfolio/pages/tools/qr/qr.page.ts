import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { SITE_URL } from '@app/services/seo/urls';
import { contrastRatio, luminance } from '../shared/color';
import { ColorFieldComponent } from '../shared/color-field.component';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';
import {
  type QrEcc_t,
  type WifiSecurity_t,
  qrMatrix,
  qrPath,
  qrPng,
  qrSvg,
  wifiText
} from './qr';

@Component({
  selector: 'nn-tool-qr',
  imports: [ToolShellComponent, ColorFieldComponent],
  templateUrl: './qr.page.html',
  styleUrl: '../shared/tools.scss',
  styles: `
    .preview { position: sticky; top: 6rem; }
    .code { display: block; width: 100%; height: auto; border: 1px solid #e5e7eb; }
    .empty { display: grid; place-items: center; aspect-ratio: 1; padding: 2rem; border: 1px solid #e5e7eb; text-align: center; color: #4b5563; }
    .colors { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 2rem; }
    .s-actions { margin-top: 1.5rem; }
    @media (max-width: 767.98px) { .preview { position: static; margin-top: 2rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QrPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].qr);

  readonly types = ['text', 'wifi'] as const;
  readonly securities: WifiSecurity_t[] = ['WPA', 'WEP', 'nopass'];
  readonly eccLevels: QrEcc_t[] = ['L', 'M', 'Q', 'H'];

  readonly type = signal<'text' | 'wifi'>('text');
  readonly text = signal(SITE_URL);
  readonly ssid = signal('');
  readonly security = signal<WifiSecurity_t>('WPA');
  readonly password = signal('');
  readonly hidden = signal(false);
  readonly ecc = signal<QrEcc_t>('M');
  readonly dark = signal('#000000');
  readonly light = signal('#ffffff');

  /** Lo que se guarda en el código; vacío si falta algo por escribir. */
  readonly content = computed(() => {
    if (this.type() === 'text') return this.text().trim();
    if (!this.ssid()) return '';
    return wifiText({
      ssid: this.ssid(),
      security: this.security(),
      password: this.password(),
      hidden: this.hidden()
    });
  });
  readonly matrix = computed(() =>
    this.content() ? qrMatrix(this.content(), this.ecc()) : null
  );
  readonly path = computed(() => {
    const matrix = this.matrix();
    return matrix ? qrPath(matrix) : '';
  });
  readonly message = computed(() => {
    const t = this.ui();
    if (!this.content()) return this.type() === 'wifi' ? t.emptyWifi : t.empty;
    return this.matrix() ? '' : t.tooLong;
  });
  readonly warning = computed(() => {
    const t = this.ui();
    if (contrastRatio(this.dark(), this.light()) < 3) return t.lowContrast;
    return luminance(this.dark()) > luminance(this.light()) ? t.inverted : '';
  });

  async download(format: 'svg' | 'png'): Promise<void> {
    const matrix = this.matrix();
    if (!matrix) return;
    const blob =
      format === 'svg'
        ? new Blob([qrSvg(matrix, this.dark(), this.light())], {
            type: 'image/svg+xml'
          })
        : await qrPng(matrix, this.dark(), this.light());
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
