import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import type { PDFPageProxy, RenderTask } from 'pdfjs-dist';

import { PdfEditorStore } from './pdf-editor.store';
import {
  type ImageStamp_t,
  LINE_HEIGHT,
  type PdfPage_t,
  type Stamp_t
} from './pdf.types';

/** Punto de una página en coordenadas del PDF, y giro con el que se ve recta. */
export interface PagePoint_t {
  x: number;
  y: number;
  angle: number;
}

/** AnnotationMode de pdf.js, que aquí no se importa para no cargarlo antes de tiempo. */
const WITH_FORMS = 1;
const WITHOUT_FORMS = 2;

/**
 * Una página pintada con pdf.js y, encima, los textos e imágenes añadidos. El
 * SVG usa la misma matriz que pdf.js, así que cada añadido se guarda y se
 * exporta en coordenadas del PDF, sin conversiones intermedias.
 */
@Component({
  selector: 'nn-pdf-page',
  template: `
    @if (viewport(); as v) {
      <div class="sheet" [style.aspect-ratio]="v.width + ' / ' + v.height">
        <canvas #canvas aria-hidden="true"></canvas>
        <ng-content></ng-content>
        <svg #overlay [class.is-armed]="armed()" [attr.viewBox]="'0 0 ' + v.width + ' ' + v.height"
             [attr.aria-hidden]="interactive() ? null : true" (pointerdown)="onBackground($event)">
          <g [attr.transform]="'matrix(' + v.transform.join(' ') + ')'">
            @for (stamp of stamps(); track stamp.id) {
              <g class="stamp" [class.is-selected]="interactive() && stamp.id === selected()"
                 [class.is-interactive]="interactive()"
                 [attr.transform]="'translate(' + stamp.x + ' ' + stamp.y + ') rotate(' + stamp.angle + ') scale(1 -1)'"
                 [attr.tabindex]="interactive() ? 0 : null" [attr.role]="interactive() ? 'button' : null"
                 [attr.aria-label]="interactive() ? label(stamp) : null"
                 (focus)="interactive() && selectStamp.emit(stamp.id)"
                 (pointerdown)="startDrag($event, stamp)" (pointermove)="drag($event)"
                 (pointerup)="endDrag()" (pointercancel)="endDrag()" (keydown)="onKey($event, stamp)">
                @if (stamp.type === 'text') {
                  <text [attr.font-size]="stamp.size" [attr.fill]="stamp.color">
                    @for (line of stamp.text.split('\\n'); track $index) {
                      <tspan x="0" [attr.y]="$index * stamp.size * lineHeight">{{ line }}</tspan>
                    }
                  </text>
                } @else {
                  <image [attr.href]="url(stamp)" [attr.y]="-stamp.height" [attr.width]="stamp.width" [attr.height]="stamp.height" preserveAspectRatio="none"></image>
                }
              </g>
            }
          </g>
        </svg>
      </div>
    }
  `,
  styles: `
    :host { display: block; min-height: 4rem; }
    .sheet { position: relative; width: 100%; background: #fff; container-type: inline-size; }
    canvas, svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    svg { pointer-events: none; overflow: hidden; }
    svg.is-armed { pointer-events: auto; cursor: crosshair; touch-action: none; }
    text { font-family: Helvetica, Arial, 'Liberation Sans', sans-serif; white-space: pre; user-select: none; }
    .stamp.is-interactive { pointer-events: bounding-box; pointer-events: all; cursor: move; touch-action: none; }
    .stamp.is-selected, .stamp:focus-visible { outline: 1px dashed #000; outline-offset: 2px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfPageComponent {
  private readonly store = inject(PdfEditorStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly overlay = viewChild<ElementRef<SVGSVGElement>>('overlay');

  readonly page = input.required<PdfPage_t>();
  /** Página grande, con los añadidos editables; si no, una miniatura. */
  readonly interactive = input(false);
  /** Esperando un clic que diga dónde poner algo. */
  readonly armed = input(false);
  readonly selected = input('');
  readonly imageLabel = input('');

  readonly place = output<PagePoint_t>();
  readonly selectStamp = output<string>();

  readonly lineHeight = LINE_HEIGHT;
  readonly proxy = signal<PDFPageProxy | null>(null);
  readonly viewport = computed(() => {
    const proxy = this.proxy();
    if (!proxy) return null;
    const rotation = (proxy.rotate + this.page().rotation) % 360;
    return proxy.getViewport({ scale: 1, rotation });
  });
  readonly stamps = computed(() =>
    this.store.stamps().filter((stamp) => stamp.pageId === this.page().id)
  );

  private readonly visible = signal(false);
  private readonly width = signal(0);
  private task: RenderTask | null = null;
  private dragging: {
    stamp: Stamp_t;
    x: number;
    y: number;
    tag: string;
  } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect((onCleanup) => {
      const { sourceId, index } = this.page();
      const source = this.store.sources().get(sourceId);
      let current = true;
      onCleanup(() => {
        current = false;
      });
      source?.doc.getPage(index + 1).then(
        (proxy) => current && this.proxy.set(proxy),
        () => undefined
      );
    });

    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      const [proxy, viewport] = [this.proxy(), this.viewport()];
      if (!canvas || !proxy || !viewport || !this.visible() || !this.width()) {
        return;
      }
      void this.render(canvas, proxy, viewport.rotation, this.width());
    });

    // Las miniaturas solo se pintan cuando están a punto de verse.
    afterNextRender(() => {
      const element = this.host.nativeElement;
      const intersection = new IntersectionObserver(
        ([entry]) => this.visible.set(entry.isIntersecting),
        { rootMargin: '300px' }
      );
      const resize = new ResizeObserver(([entry]) =>
        this.width.set(Math.round(entry.contentRect.width))
      );
      intersection.observe(element);
      resize.observe(element);
      destroyRef.onDestroy(() => {
        intersection.disconnect();
        resize.disconnect();
        this.task?.cancel();
      });
    });
  }

  private async render(
    canvas: HTMLCanvasElement,
    proxy: PDFPageProxy,
    rotation: number,
    width: number
  ): Promise<void> {
    this.task?.cancel();
    const base = proxy.getViewport({ scale: 1, rotation });
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = proxy.getViewport({
      scale: (width * ratio) / base.width,
      rotation
    });
    // Se pinta aparte para que la página no parpadee en blanco al cambiar.
    const buffer = document.createElement('canvas');
    buffer.width = Math.max(1, Math.round(viewport.width));
    buffer.height = Math.max(1, Math.round(viewport.height));
    const task = proxy.render({
      canvas: buffer,
      viewport,
      annotationMode: this.interactive() ? WITHOUT_FORMS : WITH_FORMS
    });
    this.task = task;
    try {
      await task.promise;
    } catch {
      return; // Cancelada por otra más reciente, o página dañada.
    }
    if (this.task !== task) return;
    canvas.width = buffer.width;
    canvas.height = buffer.height;
    canvas.getContext('2d')?.drawImage(buffer, 0, 0);
    canvas.dataset['ready'] = 'true';
  }

  url(stamp: ImageStamp_t): string {
    return this.store.images().get(stamp.imageId)?.url ?? '';
  }

  label(stamp: Stamp_t): string {
    return stamp.type === 'text' ? stamp.text : this.imageLabel();
  }

  /** Centro de la página, para colocar cosas sin ratón. */
  center(): PagePoint_t | null {
    const v = this.viewport();
    return v ? this.toPdf(v.width / 2, v.height / 2) : null;
  }

  /** De píxeles de la página sin ampliar a coordenadas del PDF. */
  private toPdf(x: number, y: number): PagePoint_t {
    const v = this.viewport();
    if (!v) return { x: 0, y: 0, angle: 0 };
    const [pdfX, pdfY] = v.convertToPdfPoint(x, y);
    return { x: pdfX, y: pdfY, angle: v.rotation };
  }

  private fromEvent(event: PointerEvent): PagePoint_t {
    const box = this.overlay()?.nativeElement.getBoundingClientRect();
    const v = this.viewport();
    if (!box || !v) return { x: 0, y: 0, angle: 0 };
    return this.toPdf(
      ((event.clientX - box.left) / box.width) * v.width,
      ((event.clientY - box.top) / box.height) * v.height
    );
  }

  onBackground(event: PointerEvent): void {
    if (!this.armed()) return;
    event.preventDefault();
    this.place.emit(this.fromEvent(event));
  }

  startDrag(event: PointerEvent, stamp: Stamp_t): void {
    if (!this.interactive() || this.armed()) return;
    event.stopPropagation();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.selectStamp.emit(stamp.id);
    const { x, y } = this.fromEvent(event);
    this.dragging = { stamp, x, y, tag: `drag:${event.timeStamp}` };
  }

  drag(event: PointerEvent): void {
    if (!this.dragging) return;
    const { stamp, x, y, tag } = this.dragging;
    const now = this.fromEvent(event);
    this.store.updateStamp(
      stamp.id,
      { x: stamp.x + now.x - x, y: stamp.y + now.y - y },
      tag
    );
  }

  endDrag(): void {
    this.dragging = null;
  }

  onKey(event: KeyboardEvent, stamp: Stamp_t): void {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.store.deleteStamp(stamp.id);
      return;
    }
    const step = event.shiftKey ? 10 : 1;
    const move = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step]
    }[event.key];
    if (!move) return;
    event.preventDefault();
    const from = this.toPdf(0, 0);
    const to = this.toPdf(move[0], move[1]);
    this.store.updateStamp(
      stamp.id,
      { x: stamp.x + to.x - from.x, y: stamp.y + to.y - from.y },
      'keys'
    );
  }
}
