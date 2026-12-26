import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { pageTool } from '@app/services/webmcp/page-tool';
import { SITE_URL } from '@app/services/seo/urls';
import { contrastRatio, luminance } from '../shared/color';
import { ColorFieldComponent } from '../shared/color-field.component';
import { downloadBlob } from '../shared/download';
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
    .code { display: block; width: 100%; height: auto; border: 1px solid var(--swiss-rule); }
    .empty { display: grid; place-items: center; aspect-ratio: 1; padding: 2rem; border: 1px solid var(--swiss-rule); text-align: center; color: var(--swiss-text); }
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

  constructor() {
    pageTool({
      name: 'create_qr_code',
      description:
        'Show on this page a QR code with a text or URL. The person can then download it as SVG or PNG.',
      inputSchema: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Text or URL to store in the code.' },
          errorCorrection: {
            type: 'string',
            enum: this.eccLevels,
            description: 'Error correction level, from L (lowest) to H (highest).'
          }
        },
        required: ['text']
      },
      execute: (input: { text?: string; errorCorrection?: string }) => {
        const text = String(input.text ?? '').trim();
        if (!text) return { error: 'text is empty.' };
        const ecc = this.eccLevels.find((level) => level === input.errorCorrection);
        this.type.set('text');
        this.text.set(text);
        if (ecc) this.ecc.set(ecc);
        return this.matrix()
          ? { shown: true, text, errorCorrection: this.ecc() }
          : { error: 'The text is too long for a QR code.' };
      }
    });
  }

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
    downloadBlob(blob, `qr.${format}`);
  }
}
