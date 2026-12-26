import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';

import type { Rect_t } from './image.types';

export interface Box_t extends Rect_t {
  id: string;
  label: string;
  angle?: number;
}

const CORNERS = ['nw', 'ne', 'sw', 'se'] as const;
type Corner_t = (typeof CORNERS)[number];
const MIN_SIDE = 0.01;
const STEP = 0.01;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * La imagen con recuadros encima que se pueden mover y, si procede, estirar o
 * dibujar. Todo va en fracciones de la imagen.
 */
@Component({
  selector: 'nn-image-frame',
  template: `
    @let c = image();
    <div #frame class="frame" [class.is-drawing]="drawing()" [style.aspect-ratio]="c.width + ' / ' + c.height" [style.--ratio]="c.width / c.height"
         (pointerdown)="startDraw($event)" (pointermove)="move($event)" (pointerup)="end()" (pointercancel)="cancel()">
      <canvas #canvas role="img" [attr.aria-label]="label()"></canvas>
      @for (box of boxes(); track box.id) {
        <div class="box" role="button" tabindex="0" [class.is-selected]="box.id === selected()" [class.box--shade]="shade()" [attr.aria-label]="box.label" [attr.aria-describedby]="help() || null"
             [style.left.%]="box.x * 100" [style.top.%]="box.y * 100" [style.width.%]="box.width * 100" [style.height.%]="box.height * 100" [style.rotate.deg]="box.angle ?? 0"
             (focus)="selectBox.emit(box.id)" (pointerdown)="startDrag($event, box)" (keydown)="onKey($event, box)">
          @if (resizable() && (shade() || box.id === selected())) {
            @for (corner of corners; track corner) {
              <span class="handle handle--{{ corner }}" (pointerdown)="startDrag($event, box, corner)"></span>
            }
          }
        </div>
      }
      @if (before()) {
        <canvas #beforeCanvas class="before" aria-hidden="true" [style.clip-path]="'inset(0 ' + (100 - split()) + '% 0 0)'"></canvas>
        <span class="tag" aria-hidden="true">{{ beforeLabel() }}</span>
        <span class="tag tag--after" aria-hidden="true">{{ afterLabel() }}</span>
        <div class="divider" [style.left.%]="split()"><i class="bi bi-arrows" aria-hidden="true"></i></div>
        <input #slider class="split" type="range" min="0" max="100" step="0.5" [value]="split()" [attr.aria-label]="beforeLabel() + ' / ' + afterLabel()" (input)="split.set(slider.valueAsNumber)">
      }
      @if (draft(); as d) {
        <div class="box is-selected" [style.left.%]="d.x * 100" [style.top.%]="d.y * 100" [style.width.%]="d.width * 100" [style.height.%]="d.height * 100"></div>
      }
    </div>
  `,
  styles: `
    :host { display: block; padding: 1rem; background: var(--swiss-rule); }
    .frame { position: relative; width: min(100%, 70vh * var(--ratio)); margin: 0 auto; overflow: clip; overflow-clip-margin: 0.875rem; background: repeating-conic-gradient(#d1d5db 0 25%, #fff 0 50%) 0 0 / 1.25rem 1.25rem; }
    .before { position: absolute; inset: 0; background: #fff; }
    .tag { position: absolute; top: 0; left: 0; padding: 0.25rem 0.5rem; background: #000; color: #fff; font-size: 0.75rem; font-weight: 700; }
    .tag--after { right: 0; left: auto; }
    .divider { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #000; box-shadow: 0 0 0 1px #fff; }
    .divider i { position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 2.25rem; height: 2.25rem; translate: -50% -50%; background: #000; color: #fff; }
    .split { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
    .frame:has(.split:focus-visible) { outline: 2px solid var(--swiss-ink); outline-offset: 2px; }
    .is-drawing { cursor: crosshair; touch-action: none; user-select: none; }
    canvas { display: block; width: 100%; height: 100%; }
    .box { position: absolute; outline: 1px dashed #fff; box-shadow: 0 0 0 1px #000; cursor: move; touch-action: none; }
    .box.is-selected, .box:focus-visible { outline: 2px solid #fff; box-shadow: 0 0 0 3px #000; }
    .box--shade, .box--shade.is-selected, .box--shade:focus-visible { box-shadow: 0 0 0 1px #000, 0 0 0 200vmax rgba(0, 0, 0, 0.55); }
    .handle { position: absolute; width: 1.75rem; height: 1.75rem; margin: -0.875rem; touch-action: none; }
    .handle::after { content: ''; position: absolute; inset: 0.4rem; border: 2px solid #000; background: #fff; }
    .handle--nw { top: 0; left: 0; cursor: nwse-resize; }
    .handle--ne { top: 0; right: 0; cursor: nesw-resize; }
    .handle--sw { bottom: 0; left: 0; cursor: nesw-resize; }
    .handle--se { right: 0; bottom: 0; cursor: nwse-resize; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ImageFrameComponent {
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  readonly image = input.required<HTMLCanvasElement>();
  readonly label = input.required<string>();
  readonly boxes = input<Box_t[]>([]);
  readonly selected = input('');
  /** Id del texto que explica cómo mover los recuadros. */
  readonly help = input('');
  readonly resizable = input(false);
  /** Arrastrar sobre la imagen dibuja un recuadro nuevo. */
  readonly drawing = input(false);
  /** Oscurece lo que queda fuera del recuadro. */
  readonly shade = input(false);
  /** Imagen de partida, para ver el antes a un lado y el después al otro. */
  readonly before = input<HTMLCanvasElement | null>(null);
  readonly beforeLabel = input('');
  readonly afterLabel = input('');
  /** Ancho entre alto que mantiene el recuadro al estirarlo. */
  readonly ratio = input<number | null>(null);

  readonly changed = output<{ id: string; rect: Rect_t }>();
  readonly drawn = output<Rect_t>();
  readonly selectBox = output<string>();

  private readonly beforeCanvas =
    viewChild<ElementRef<HTMLCanvasElement>>('beforeCanvas');
  readonly corners = CORNERS;
  /** Hasta dónde llega el antes, en porcentaje. */
  readonly split = signal(50);
  readonly draft = signal<Rect_t | null>(null);
  private drag:
    | { box: Box_t; corner?: Corner_t; x: number; y: number }
    | undefined;
  private anchor: { x: number; y: number } | undefined;

  constructor() {
    effect(() => paint(this.canvas().nativeElement, this.image()));
    effect(() => {
      const before = this.before();
      const canvas = this.beforeCanvas()?.nativeElement;
      if (before && canvas) paint(canvas, before);
    });
  }

  private point(event: PointerEvent): { x: number; y: number } {
    const box = this.frame().nativeElement.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height
    };
  }

  startDrag(event: PointerEvent, box: Box_t, corner?: Corner_t): void {
    if (event.button) return;
    event.stopPropagation();
    this.frame().nativeElement.setPointerCapture(event.pointerId);
    this.selectBox.emit(box.id);
    this.drag = { box, corner, ...this.point(event) };
  }

  startDraw(event: PointerEvent): void {
    if (!this.drawing() || event.button) return;
    event.preventDefault();
    this.frame().nativeElement.setPointerCapture(event.pointerId);
    const { x, y } = this.point(event);
    this.anchor = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
  }

  move(event: PointerEvent): void {
    const { x, y } = this.point(event);
    if (this.drag) {
      const { box, corner } = this.drag;
      const [dx, dy] = [x - this.drag.x, y - this.drag.y];
      this.emit(box, corner ? this.stretch(box, corner, dx, dy) : { dx, dy });
    } else if (this.anchor) {
      this.draft.set(
        between(this.anchor, { x: clamp(x, 0, 1), y: clamp(y, 0, 1) })
      );
    }
  }

  end(): void {
    const draft = this.draft();
    // Un clic suelto no es una zona.
    if (draft && draft.width > MIN_SIDE && draft.height > MIN_SIDE) {
      this.drawn.emit(draft);
    }
    this.cancel();
  }

  cancel(): void {
    this.drag = undefined;
    this.anchor = undefined;
    this.draft.set(null);
  }

  onKey(event: KeyboardEvent, box: Box_t): void {
    const dx = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key] ?? 0;
    const dy = { ArrowUp: -STEP, ArrowDown: STEP }[event.key] ?? 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const stretch = event.shiftKey && this.resizable();
    this.emit(box, stretch ? this.stretch(box, 'se', dx, dy) : { dx, dy });
  }

  private emit(box: Box_t, change: Rect_t | { dx: number; dy: number }): void {
    let rect: Rect_t;
    if ('dx' in change) {
      const { width, height } = box;
      // Un texto más ancho que la imagen se puede mover igual.
      const limit = (value: number, side: number) =>
        this.resizable()
          ? clamp(value, 0, 1 - side)
          : clamp(value, -side / 2, 1 - side / 2);
      const x = limit(box.x + change.dx, width);
      const y = limit(box.y + change.dy, height);
      rect = { x, y, width, height };
    } else {
      rect = change;
    }
    this.changed.emit({ id: box.id, rect });
  }

  /** Mueve una esquina; la contraria no se mueve. */
  private stretch(box: Rect_t, corner: Corner_t, dx: number, dy: number) {
    const left = corner.endsWith('w');
    const top = corner.startsWith('n');
    const fixed = {
      x: left ? box.x + box.width : box.x,
      y: top ? box.y + box.height : box.y
    };
    const maxWidth = left ? fixed.x : 1 - fixed.x;
    const maxHeight = top ? fixed.y : 1 - fixed.y;
    let width = clamp(box.width + (left ? -dx : dx), MIN_SIDE, maxWidth);
    let height = clamp(box.height + (top ? -dy : dy), MIN_SIDE, maxHeight);
    const ratio = this.ratio();
    if (ratio) {
      const { width: w, height: h } = this.image();
      const relative = (ratio * h) / w;
      // Manda el eje que más se ha movido.
      const wanted = Math.abs(dx) > Math.abs(dy) ? width : height * relative;
      width = Math.min(wanted, maxWidth, maxHeight * relative);
      height = width / relative;
    }
    return {
      x: left ? fixed.x - width : fixed.x,
      y: top ? fixed.y - height : fixed.y,
      width,
      height
    };
  }
}

function paint(canvas: HTMLCanvasElement, image: HTMLCanvasElement): void {
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')?.drawImage(image, 0, 0);
}

function between(
  a: { x: number; y: number },
  b: { x: number; y: number }
): Rect_t {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}
