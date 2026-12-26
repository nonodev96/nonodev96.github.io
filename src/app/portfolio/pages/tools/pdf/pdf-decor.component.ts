import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import {
  type Decor_t,
  type Margins_t,
  NUMBER_POSITIONS,
  type NumberOptions_t,
  type NumberPosition_t,
  type WatermarkOptions_t
} from './marks';
import { PdfEditorStore } from './pdf-editor.store';
import { PDF_UI } from './pdf.i18n';

const MM = 72 / 25.4;
export const NO_MARGINS: Margins_t = { top: 0, right: 0, bottom: 0, left: 0 };

/** Valores con los que empieza cada tarea, para que se vea algo al abrirla. */
export function initialDecor(task: string, sample: string): Decor_t {
  switch (task) {
    case 'numbers':
      return {
        numbers: {
          position: 'bottom-center',
          format: '{n}',
          start: 1,
          skip: 0,
          size: 11
        }
      };
    case 'watermark':
      return {
        watermark: {
          text: sample,
          size: 72,
          color: '#808080',
          opacity: 0.3,
          diagonal: true
        }
      };
    case 'crop':
      return { crop: { margins: NO_MARGINS, pageId: null } };
    default:
      return {};
  }
}

/** Opciones de numerar, marca de agua y recortar. Se ven al momento en la página. */
@Component({
  selector: 'nn-pdf-decor',
  template: `
    @let t = ui();
    @if (store.decor().numbers; as n) {
      <div class="fields">
        <div>
          <label class="label" for="pdf-n-position">{{ t.numbers.position }}</label>
          <select #position id="pdf-n-position" class="input" (change)="setNumbers({ position: asPosition(position.value) })">
            @for (p of positions; track p) {
              <option [value]="p" [selected]="n.position === p">{{ t.numbers.positions[p] }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="pdf-n-format">{{ t.format }}</label>
          <select #format id="pdf-n-format" class="input" (change)="setNumbers({ format: format.value })">
            @for (f of formats(); track f.value) {
              <option [value]="f.value" [selected]="n.format === f.value">{{ f.label }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="pdf-n-start">{{ t.numbers.start }}</label>
          <input #start id="pdf-n-start" class="input" type="number" min="0" [value]="n.start" (input)="setNumbers({ start: whole(start, n.start) })">
        </div>
        <div>
          <label class="label" for="pdf-n-skip">{{ t.numbers.skip }}</label>
          <input #skip id="pdf-n-skip" class="input" type="number" min="0" [value]="n.skip" (input)="setNumbers({ skip: whole(skip, n.skip) })">
        </div>
        <div>
          <label class="label" for="pdf-n-size">{{ t.size }}</label>
          <input #size id="pdf-n-size" class="input" type="number" min="4" max="72" [value]="n.size" (input)="setNumbers({ size: between(size, 4, 72, n.size) })">
        </div>
      </div>
    }
    @if (store.decor().watermark; as w) {
      <div class="fields">
        <div class="wide">
          <label class="label" for="pdf-w-text">{{ t.watermark.text }}</label>
          <input #text id="pdf-w-text" class="input" type="text" autocomplete="off" [value]="w.text" (input)="setWatermark({ text: text.value })">
        </div>
        <div>
          <label class="label" for="pdf-w-size">{{ t.size }}</label>
          <input #wsize id="pdf-w-size" class="input" type="number" min="8" max="300" [value]="w.size" (input)="setWatermark({ size: between(wsize, 8, 300, w.size) })">
        </div>
        <div>
          <label class="label" for="pdf-w-color">{{ t.color }}</label>
          <input #color id="pdf-w-color" class="input color" type="color" [value]="w.color" (input)="setWatermark({ color: color.value })">
        </div>
        <div>
          <label class="label" for="pdf-w-opacity">{{ t.watermark.opacity }}</label>
          <input #opacity id="pdf-w-opacity" class="range" type="range" min="5" max="100" step="5" [value]="w.opacity * 100" (input)="setWatermark({ opacity: opacity.valueAsNumber / 100 })">
        </div>
        <label class="check"><input type="checkbox" [checked]="w.diagonal" (change)="setWatermark({ diagonal: !w.diagonal })">{{ t.watermark.diagonal }}</label>
      </div>
    }
    @if (store.decor().crop; as c) {
      <p>{{ t.crop.help }}</p>
      <div class="fields fields--four">
        @for (side of sides; track side) {
          <div>
            <label class="label" [attr.for]="'pdf-c-' + side">{{ t.crop.margins[side] }}</label>
            <input #margin [id]="'pdf-c-' + side" class="input" type="number" min="0" [value]="millimeters(c.margins[side])" (change)="setMargin(side, margin.valueAsNumber)">
          </div>
        }
      </div>
      <label class="check"><input type="checkbox" [checked]="!!c.pageId" (change)="store.decor.set({ crop: { margins: c.margins, pageId: c.pageId ? null : pageId() } })">{{ t.crop.onlyThis }}</label>
      <div class="options">
        <button type="button" class="option" (click)="store.decor.set({ crop: { margins: none, pageId: c.pageId } })">{{ t.crop.reset }}</button>
      </div>
      <p class="note">{{ t.crop.note }}</p>
    }
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    :host { display: block; }
    p { margin: 0 0 1rem; }
    .fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr)); gap: 1rem; align-items: end; }
    .fields--four { grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr)); }
    .wide { grid-column: 1 / -1; }
    .color { height: 3.1rem; padding: 0.25rem; }
    .range { width: 100%; height: 3.1rem; accent-color: var(--swiss-ink); }
    .check { margin: 0.5rem 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfDecorComponent {
  private readonly i18n = inject(I18nService);
  readonly store = inject(PdfEditorStore);
  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  /** Página abierta, para poder recortar solo esa. */
  readonly pageId = input('');

  readonly none = NO_MARGINS;
  readonly positions = NUMBER_POSITIONS;
  readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  readonly formats = computed(() =>
    Object.entries(this.ui().numbers.formats).map(([value, label]) => ({
      value,
      label
    }))
  );

  setNumbers(patch: Partial<NumberOptions_t>): void {
    this.store.decor.update(({ numbers }) =>
      numbers ? { numbers: { ...numbers, ...patch } } : {}
    );
  }

  setWatermark(patch: Partial<WatermarkOptions_t>): void {
    this.store.decor.update(({ watermark }) =>
      watermark ? { watermark: { ...watermark, ...patch } } : {}
    );
  }

  setMargin(side: keyof Margins_t, value: number): void {
    const points = value > 0 ? value * MM : 0;
    this.store.decor.update(({ crop }) =>
      crop
        ? { crop: { ...crop, margins: { ...crop.margins, [side]: points } } }
        : {}
    );
  }

  millimeters(points: number): number {
    return Math.round(points / MM);
  }

  asPosition(value: string): NumberPosition_t {
    return value as NumberPosition_t;
  }

  whole(input: HTMLInputElement, current: number): number {
    return this.between(input, 0, 100000, current);
  }

  /** El número escrito, o el que había si está a medias o fuera de rango. */
  between(
    input: HTMLInputElement,
    min: number,
    max: number,
    current: number
  ): number {
    const value = Math.round(input.valueAsNumber);
    return value >= min && value <= max ? value : current;
  }
}
