import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CopyButtonComponent } from '../../shared/copy-button.component';
import { downloadBlob } from '../../shared/download';
import { CODE_UI } from '../code.i18n';
import { MAX_EDITABLE } from './text-file';

/** Un resultado que se puede leer, copiar y descargar. */
@Component({
  selector: 'nn-text-result',
  imports: [CopyButtonComponent],
  template: `
    <div class="head"><label class="label" [for]="fieldId()">{{ label() }}</label></div>
    <textarea class="input" readonly spellcheck="false" [id]="fieldId()" [value]="shown()"></textarea>
    @if (shown().length < text().length) {
      <p class="note">{{ ui().cut }}</p>
    }
    <div class="s-actions">
      <nn-copy-button [text]="text()"></nn-copy-button>
      @if (fileName(); as name) {
        <button type="button" class="s-btn s-btn--outline" [disabled]="!text()" (click)="download(name)">{{ ui().download }}</button>
      }
    </div>
  `,
  styleUrls: ['../../shared/tools.scss', './code.scss'],
  styles: ':host { display: block; } .s-actions { margin-top: 1rem; }',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TextResultComponent {
  private readonly i18n = inject(I18nService);
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly text = input.required<string>();
  /** Sin nombre no se puede descargar. */
  readonly fileName = input('');
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].shared);
  readonly shown = computed(() => this.text().slice(0, MAX_EDITABLE));

  download(name: string): void {
    downloadBlob(new Blob([this.text()], { type: 'text/plain;charset=utf-8' }), name);
  }
}
