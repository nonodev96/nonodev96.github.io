import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { PDF_UI } from './pdf.i18n';
import type { PdfMetadata_t } from './pdf.types';

export const NO_METADATA: PdfMetadata_t = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
  created: '',
  modified: ''
};

/** Metadatos del documento, para verlos, cambiarlos o borrarlos. */
@Component({
  selector: 'nn-pdf-metadata',
  template: `
    @let t = ui();
    <div class="fields">
      @for (key of texts; track key) {
        <div>
          <label class="label" [attr.for]="'pdf-m-' + key">{{ t.metadata[key] }}</label>
          <input #text [id]="'pdf-m-' + key" class="input" type="text" autocomplete="off" [value]="data()[key]" (input)="set(key, text.value)">
        </div>
      }
      @for (key of dates; track key) {
        <div>
          <label class="label" [attr.for]="'pdf-m-' + key">{{ t.metadata[key] }}</label>
          <input #date [id]="'pdf-m-' + key" class="input" type="datetime-local" step="1" [value]="local(data()[key])" (change)="set(key, iso(date.value))">
        </div>
      }
    </div>
    <div class="options">
      <button type="button" class="option" (click)="data.set(empty)">{{ t.metadata.clear }}</button>
      <button type="button" class="option" (click)="data.set(original())">{{ t.metadata.restore }}</button>
    </div>
    <p class="note">{{ t.metadata.note }}</p>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    :host { display: block; }
    .fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: 1.5rem 2rem; margin-bottom: 1.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfMetadataComponent {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  readonly data = model.required<PdfMetadata_t>();
  readonly original = input.required<PdfMetadata_t>();
  readonly empty = NO_METADATA;
  readonly texts = [
    'title',
    'author',
    'subject',
    'keywords',
    'creator',
    'producer'
  ] as const;
  readonly dates = ['created', 'modified'] as const;

  set(key: keyof PdfMetadata_t, value: string): void {
    this.data.update((data) => ({ ...data, [key]: value }));
  }

  /** De ISO a la hora local que espera el campo de fecha. */
  local(iso: string): string {
    if (!iso) return '';
    const date = new Date(iso);
    const shifted = date.getTime() - date.getTimezoneOffset() * 60_000;
    return new Date(shifted).toISOString().slice(0, 19);
  }

  iso(local: string): string {
    const date = new Date(local);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }
}
