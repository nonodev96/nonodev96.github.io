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
import { CodeEditorComponent, type Mark_t } from './code-editor.component';
import {
  MAX_EDITABLE,
  readTextFile,
  TextFileError,
  type TextFileError_t
} from './text-file';

/** Dónde se escribe, se pega, se abre o se suelta el texto de una herramienta. */
@Component({
  selector: 'nn-text-source',
  imports: [CodeEditorComponent],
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
        <nn-code-editor [fieldId]="fieldId()" [label]="label()" [language]="language()" [invalid]="!!error()" [mark]="mark()"
                        [describedBy]="fieldId() + '-error'" [value]="value()" (valueChange)="edit($event)" (selected)="selected.emit($event)"></nn-code-editor>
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
  /** Dónde falla. */
  readonly mark = input<Mark_t | null>(null);
  /** Para colorearlo con Monaco. Vacío: un campo de texto normal. */
  readonly language = input('');
  readonly value = model.required<string>();
  /** Nombre del archivo abierto. */
  readonly opened = output<string>();
  readonly selected = output<[start: number, end: number]>();

  readonly ui = computed(() => CODE_UI[this.i18n.lang()].shared);
  readonly over = signal(false);
  private readonly fileError = signal<TextFileError_t | null>(null);
  readonly tooLong = computed(() => this.value().length > MAX_EDITABLE);
  readonly big = computed(() =>
    this.ui().big(
      (this.value().length / 1e6).toLocaleString(this.i18n.lang(), {
        maximumFractionDigits: 1
      })
    )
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
      this.fileError.set(
        error instanceof TextFileError ? error.code : 'binary'
      );
    }
  }
}
