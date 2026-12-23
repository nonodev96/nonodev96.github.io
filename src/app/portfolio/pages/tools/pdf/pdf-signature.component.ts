import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { PDF_UI } from './pdf.i18n';

const PADDING = 8;

/** Recuadro para dibujar la firma con el ratón, el dedo o un lápiz. */
@Component({
  selector: 'nn-pdf-signature',
  template: `
    @let t = ui();
    <canvas #canvas width="1000" height="360" role="img" [attr.aria-label]="t.sign.canvas"
            (pointerdown)="start($event)" (pointermove)="move($event)" (pointerup)="stop()" (pointercancel)="stop()"></canvas>
    <div class="options">
      <button type="button" class="option" [disabled]="!drawn()" (click)="use()">{{ t.sign.use }}</button>
      <button type="button" class="option" [disabled]="!drawn()" (click)="clear()">{{ t.sign.clear }}</button>
    </div>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    :host { display: block; }
    canvas { display: block; width: 100%; height: auto; margin-bottom: 0.5rem; border: 1px solid #000; background: #fff; cursor: crosshair; touch-action: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfSignatureComponent {
  private readonly i18n = inject(I18nService);
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  readonly signed = output<Blob>();
  readonly drawn = signal(false);

  private last: [number, number] | null = null;
  /** Zona dibujada [x0, y0, x1, y1], para recortar lo que sobra. */
  private bounds = [Infinity, Infinity, -Infinity, -Infinity];

  start(event: PointerEvent): void {
    event.preventDefault();
    (event.target as Element).setPointerCapture(event.pointerId);
    this.last = this.point(event);
    this.line(this.last);
  }

  move(event: PointerEvent): void {
    if (this.last) this.line(this.point(event));
  }

  stop(): void {
    this.last = null;
  }

  clear(): void {
    const canvas = this.canvas().nativeElement;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    this.bounds = [Infinity, Infinity, -Infinity, -Infinity];
    this.drawn.set(false);
  }

  use(): void {
    const canvas = this.canvas().nativeElement;
    const x = Math.max(0, this.bounds[0] - PADDING);
    const y = Math.max(0, this.bounds[1] - PADDING);
    const cut = document.createElement('canvas');
    cut.width = Math.min(canvas.width, this.bounds[2] + PADDING) - x;
    cut.height = Math.min(canvas.height, this.bounds[3] + PADDING) - y;
    cut.getContext('2d')?.drawImage(canvas, -x, -y);
    cut.toBlob((blob) => blob && this.signed.emit(blob), 'image/png');
  }

  private line(to: [number, number]): void {
    const context = this.canvas().nativeElement.getContext('2d');
    if (!context || !this.last) return;
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(...this.last);
    context.lineTo(...to);
    context.stroke();
    this.last = to;
    const [x0, y0, x1, y1] = this.bounds;
    this.bounds = [
      Math.floor(Math.min(x0, to[0])),
      Math.floor(Math.min(y0, to[1])),
      Math.ceil(Math.max(x1, to[0])),
      Math.ceil(Math.max(y1, to[1]))
    ];
    this.drawn.set(true);
  }

  private point(event: PointerEvent): [number, number] {
    const canvas = this.canvas().nativeElement;
    const box = canvas.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width) * canvas.width,
      ((event.clientY - box.top) / box.height) * canvas.height
    ];
  }
}
