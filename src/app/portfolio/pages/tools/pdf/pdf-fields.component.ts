import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal
} from '@angular/core';
import type { PDFPageProxy, PageViewport } from 'pdfjs-dist';

import { PdfEditorStore } from './pdf-editor.store';

/** Lo que se usa de las anotaciones de formulario de pdf.js. */
interface Widget_t {
  id: string;
  subtype: string;
  fieldType?: string;
  fieldName?: string;
  fieldValue?: string | string[] | null;
  alternativeText?: string;
  rect: number[];
  hidden?: boolean;
  readOnly?: boolean;
  multiLine?: boolean;
  maxLen?: number;
  checkBox?: boolean;
  radioButton?: boolean;
  exportValue?: string;
  buttonValue?: string;
  options?: { exportValue: string; displayValue: string }[];
  defaultAppearanceData?: { fontSize: number };
}

interface Field_t {
  id: string;
  name: string;
  label: string;
  kind: 'text' | 'multiline' | 'check' | 'radio' | 'choice';
  /** Valor que trae el PDF. */
  initial: string;
  /** Valor que toma una casilla u opción al marcarla. */
  on: string;
  readOnly: boolean;
  maxLength: number | null;
  options: { exportValue: string; displayValue: string }[];
  rect: number[];
  fontSize: number;
}

/** Campos de formulario de una página, como controles sobre la propia página. */
@Component({
  selector: 'nn-pdf-fields',
  template: `
    @for (field of fields(); track field.id) {
      @let box = place(field);
      <div class="field" [style.left.%]="box.left" [style.top.%]="box.top" [style.width.%]="box.width" [style.height.%]="box.height" [style.font-size.cqw]="box.fontSize">
        @switch (field.kind) {
          @case ('text') {
            <input type="text" autocomplete="off" [attr.aria-label]="field.label" [attr.maxlength]="field.maxLength" [disabled]="field.readOnly"
                   [value]="value(field)" (input)="set(field, $any($event.target).value)">
          }
          @case ('multiline') {
            <textarea [attr.aria-label]="field.label" [attr.maxlength]="field.maxLength" [disabled]="field.readOnly"
                      [value]="value(field)" (input)="set(field, $any($event.target).value)"></textarea>
          }
          @case ('choice') {
            <select [attr.aria-label]="field.label" [disabled]="field.readOnly" (change)="set(field, $any($event.target).value)">
              @if (!hasOption(field)) {
                <option value="" selected></option>
              }
              @for (option of field.options; track $index) {
                <option [value]="option.exportValue" [selected]="value(field) === option.exportValue">{{ option.displayValue }}</option>
              }
            </select>
          }
          @case ('radio') {
            <input type="radio" [attr.aria-label]="field.label + ': ' + field.on" [name]="sourceId() + field.name" [disabled]="field.readOnly"
                   [checked]="value(field) === field.on" (change)="set(field, field.on)">
          }
          @case ('check') {
            <input type="checkbox" [attr.aria-label]="field.label" [disabled]="field.readOnly"
                   [checked]="value(field) === field.on" (change)="set(field, $any($event.target).checked ? field.on : 'Off')">
          }
        }
      </div>
    }
  `,
  styles: `
    .field { position: absolute; }
    input, textarea, select { display: block; width: 100%; height: 100%; min-width: 0; margin: 0; padding: 0 0.2em; border: 0; border-radius: 0; background: rgba(179, 139, 109, 0.22); color: #000; font: inherit; font-family: Helvetica, Arial, sans-serif; line-height: 1.2; resize: none; }
    input[type='checkbox'], input[type='radio'] { padding: 0; accent-color: #000; }
    :disabled { background: rgba(128, 128, 128, 0.15); opacity: 1; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfFieldsComponent {
  private readonly store = inject(PdfEditorStore);
  readonly proxy = input.required<PDFPageProxy>();
  readonly viewport = input.required<PageViewport>();
  readonly sourceId = input.required<string>();
  readonly fields = signal<Field_t[]>([]);

  constructor() {
    effect((onCleanup) => {
      const proxy = this.proxy();
      let current = true;
      onCleanup(() => {
        current = false;
      });
      this.fields.set([]);
      proxy.getAnnotations().then(
        (list: Widget_t[]) => {
          if (!current) return;
          this.fields.set(list.map(toField).filter((field) => field !== null));
        },
        () => undefined
      );
    });
  }

  value(field: Field_t): string {
    return this.store.forms()[this.sourceId()]?.[field.name] ?? field.initial;
  }

  set(field: Field_t, value: string): void {
    this.store.setField(this.sourceId(), field.name, value);
  }

  hasOption(field: Field_t): boolean {
    const value = this.value(field);
    return field.options.some((option) => option.exportValue === value);
  }

  /** Posición en porcentajes de la página, para que siga su tamaño. */
  place(field: Field_t) {
    const v = this.viewport();
    const [x1, y1] = v.convertToViewportPoint(field.rect[0], field.rect[1]);
    const [x2, y2] = v.convertToViewportPoint(field.rect[2], field.rect[3]);
    const height = Math.abs(y2 - y1);
    const auto = field.kind === 'multiline' ? 12 : Math.min(12, height * 0.7);
    return {
      left: (Math.min(x1, x2) / v.width) * 100,
      top: (Math.min(y1, y2) / v.height) * 100,
      width: (Math.abs(x2 - x1) / v.width) * 100,
      height: (height / v.height) * 100,
      fontSize: ((field.fontSize || auto) / v.width) * 100
    };
  }
}

function toField(w: Widget_t): Field_t | null {
  if (w.subtype !== 'Widget' || w.hidden || !w.fieldName) return null;
  const kind =
    w.fieldType === 'Tx'
      ? w.multiLine
        ? 'multiline'
        : 'text'
      : w.fieldType === 'Ch'
        ? 'choice'
        : w.checkBox
          ? 'check'
          : w.radioButton
            ? 'radio'
            : null;
  if (!kind) return null; // Botones y firmas.
  const value = Array.isArray(w.fieldValue) ? w.fieldValue[0] : w.fieldValue;
  return {
    id: w.id,
    name: w.fieldName,
    label: w.alternativeText || w.fieldName,
    kind,
    initial: value ?? '',
    on: (kind === 'radio' ? w.buttonValue : w.exportValue) ?? '',
    readOnly: !!w.readOnly,
    maxLength: w.maxLen || null,
    options: w.options ?? [],
    rect: w.rect,
    fontSize: w.defaultAppearanceData?.fontSize ?? 0
  };
}
