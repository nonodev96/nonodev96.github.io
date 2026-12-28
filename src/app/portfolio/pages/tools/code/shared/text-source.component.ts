import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CODE_UI } from '../code.i18n';
import { MAX_EDITABLE, TextFileError, type TextFileError_t, readTextFile } from './text-file';

/** Dónde se escribe, se pega, se abre o se suelta el texto de una herramienta. */
@Component({
  selector: 'nn-text-source',
  template: `
    @let t = ui();
    <div class="source" [class.is-over]="over()" (dragover)="$event.preventDefault(); over.set(true)"
         (dragleave)="over.set(false)" (drop)="drop($event)">
      <div class="head">
        <label class="label" [for]="fieldId()">{{ label() }}</label>
        <div class="options">
          <button type="button" class="mini" (click)="file.click()">{{ t.open }}<span class="s-sr-only">: {{ label() }}</span></button>
          <button type="button" class="mini" [disabled]="!value()" (click)="edit('')">{{ t.clear }}<span class="s-sr-only">: {{ label() }}</span></button>
        </div>
        <input #file type="file" hidden [accept]="accept()" (change)="pick(file)">
      </div>
      @if (tooLong()) {
        <p class="big">{{ big() }}</p>
      } @else {
        <textarea class="input" spellcheck="false" autocapitalize="off" autocomplete="off" [id]="fieldId()" [value]="value()"
                  [attr.aria-invalid]="error() ? true : null" [attr.aria-describedby]="fieldId() + '-error'"
                  (input)="edit($any($event.target).value)"></textarea>
      }
      <p class="note note--error" role="status" [id]="fieldId() + '-error'">{{ message() }}</p>
    </div>
  `,
  styleUrls: ['../../shared/tools.scss', './code.scss'],
  styles: `
    :host { display: block; }
    .source.is-over { outline: 2px dashed var(--swiss-ink); outline-offset: 0.5rem; }
    .big { padding: 3rem 1rem; border: 1px solid var(--swiss-ink); text-align: center; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TextSourceComponent {
  private readonly i18n = inject(I18nService);
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly accept = input('');
  /** Qué falla en el texto, si algo falla. */
  readonly error = input('');
  readonly value = model.required<string>();
  /** Nombre del archivo abierto. */
  readonly opened = output<string>();

  readonly ui = computed(() => CODE_UI[this.i18n.lang()].shared);
  readonly over = signal(false);
  private readonly fileError = signal<TextFileError_t | null>(null);
  readonly tooLong = computed(() => this.value().length > MAX_EDITABLE);
  readonly big = computed(() =>
    this.ui().big((this.value().length / 1e6).toLocaleString(this.i18n.lang(), { maximumFractionDigits: 1 }))
  );
  readonly message = computed(() => {
    const code = this.fileError();
    return code ? this.ui().fileErrors[code] : this.error();
  });

  edit(text: string): void {
    this.fileError.set(null);
    this.value.set(text);
  }

  pick(field: HTMLInputElement): void {
    const file = field.files?.[0];
    // Para poder volver a elegir el mismo archivo si ha cambiado.
    field.value = '';
    if (file) void this.read(file);
  }

  drop(event: DragEvent): void {
    this.over.set(false);
    const file = event.dataTransfer?.files[0];
    // Sin archivo es texto arrastrado: lo pone el propio campo.
    if (!file) return;
    event.preventDefault();
    void this.read(file);
  }

  private async read(file: File): Promise<void> {
    this.fileError.set(null);
    try {
      const text = await readTextFile(file);
      this.opened.emit(file.name);
      this.value.set(text);
    } catch (error) {
      this.fileError.set(error instanceof TextFileError ? error.code : 'binary');
    }
  }
}
