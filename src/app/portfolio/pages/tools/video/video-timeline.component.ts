import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild
} from '@angular/core';

import { formatTime } from './time';
import type { Range_t } from './video.types';

type Edge_t = keyof Range_t;
const EDGES: Edge_t[] = ['start', 'end'];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Tira de fotogramas para moverse por el vídeo y, si procede, marcar un tramo. */
@Component({
  selector: 'nn-video-timeline',
  template: `
    <div #track class="track" (pointerdown)="startSeek($event)" (pointermove)="move($event)" (pointerup)="drag = null" (pointercancel)="drag = null">
      <div class="strip" aria-hidden="true">
        @for (thumb of thumbs(); track $index) {
          <img [src]="thumb" alt="" draggable="false">
        }
      </div>
      @if (range(); as r) {
        <div class="shade" [style.width.%]="percent(r.start)"></div>
        <div class="shade shade--end" [style.width.%]="100 - percent(r.end)"></div>
        <div class="selection" [style.left.%]="percent(r.start)" [style.right.%]="100 - percent(r.end)"></div>
      }
      @for (mark of marks(); track mark) {
        <div class="mark" [style.left.%]="percent(mark)"></div>
      }
      <div class="playhead" [style.left.%]="percent(time())"></div>
      @if (range(); as r) {
        @for (edge of edges; track edge) {
          <div class="handle handle--{{ edge }}" role="slider" tabindex="0" [style.left.%]="percent(r[edge])" [attr.aria-label]="edge === 'start' ? startLabel() : endLabel()"
               aria-valuemin="0" [attr.aria-valuemax]="duration()" [attr.aria-valuenow]="r[edge]" [attr.aria-valuetext]="format(r[edge])"
               (pointerdown)="startDrag($event, edge)" (keydown)="onKey($event, edge)"></div>
        }
      }
    </div>
  `,
  styles: `
    :host { display: block; padding: 0 0.875rem; }
    .track { position: relative; height: 4rem; background: var(--swiss-rule); cursor: pointer; touch-action: pan-y; user-select: none; }
    .strip { display: flex; height: 100%; overflow: hidden; }
    .strip img { flex: 1 1 0; min-width: 0; height: 100%; object-fit: cover; }
    .shade { position: absolute; top: 0; bottom: 0; left: 0; background: rgba(0, 0, 0, 0.65); }
    .shade--end { right: 0; left: auto; }
    .selection { position: absolute; top: 0; bottom: 0; border: solid #000; border-width: 3px 0; box-shadow: inset 0 2px #fff, inset 0 -2px #fff; }
    .mark { position: absolute; top: 0; width: 0.75rem; height: 0.75rem; margin-left: -0.375rem; border: 2px solid #000; background: #fff; }
    .playhead { position: absolute; top: -0.375rem; bottom: -0.375rem; width: 2px; margin-left: -1px; background: #fff; box-shadow: 0 0 0 1px #000; pointer-events: none; }
    .handle { position: absolute; top: 0; bottom: 0; width: 1.75rem; cursor: ew-resize; touch-action: none; }
    .handle--start { margin-left: -1.75rem; }
    .handle::after { content: ''; position: absolute; top: 0; bottom: 0; right: 0; width: 0.875rem; background: linear-gradient(90deg, transparent 40%, #fff 40% 60%, transparent 60%) #000; outline: 1px solid #fff; }
    .handle--end::after { right: auto; left: 0; }
    .handle:focus-visible { outline: 2px solid var(--swiss-ink); outline-offset: 2px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VideoTimelineComponent {
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  readonly duration = input.required<number>();
  readonly time = input.required<number>();
  readonly thumbs = input<string[]>([]);
  /** Tramo elegido; null si la tarea no usa ninguno. */
  readonly range = input<Range_t | null>(null);
  /** Lo mínimo que puede durar el tramo. */
  readonly gap = input(0.1);
  /** Instantes señalados. */
  readonly marks = input<number[]>([]);
  readonly startLabel = input('');
  readonly endLabel = input('');

  readonly seek = output<number>();
  readonly rangeChange = output<{ edge: Edge_t; range: Range_t }>();

  readonly edges = EDGES;
  readonly format = formatTime;
  drag: Edge_t | 'time' | null = null;

  percent(time: number): number {
    return clamp((time / this.duration()) * 100, 0, 100);
  }

  private timeAt({ clientX }: PointerEvent): number {
    const box = this.track().nativeElement.getBoundingClientRect();
    const at = (clientX - box.left) / box.width;
    return clamp(at, 0, 1) * this.duration();
  }

  startSeek(event: PointerEvent): void {
    if (event.button) return;
    this.track().nativeElement.setPointerCapture(event.pointerId);
    this.drag = 'time';
    this.seek.emit(this.timeAt(event));
  }

  startDrag(event: PointerEvent, edge: Edge_t): void {
    if (event.button) return;
    event.stopPropagation();
    this.track().nativeElement.setPointerCapture(event.pointerId);
    this.drag = edge;
  }

  move(event: PointerEvent): void {
    if (this.drag === 'time') this.seek.emit(this.timeAt(event));
    else if (this.drag) this.set(this.drag, this.timeAt(event));
  }

  onKey(event: KeyboardEvent, edge: Edge_t): void {
    const range = this.range();
    if (!range) return;
    const step = event.shiftKey ? 1 : 0.1;
    const time = {
      ArrowLeft: range[edge] - step,
      ArrowDown: range[edge] - step,
      ArrowRight: range[edge] + step,
      ArrowUp: range[edge] + step,
      Home: 0,
      End: this.duration()
    }[event.key];
    if (time === undefined) return;
    event.preventDefault();
    this.set(edge, time);
  }

  private set(edge: Edge_t, time: number): void {
    const range = this.range();
    if (!range) return;
    const value =
      edge === 'start'
        ? clamp(time, 0, Math.max(0, range.end - this.gap()))
        : clamp(time, range.start + this.gap(), this.duration());
    this.rangeChange.emit({ edge, range: { ...range, [edge]: value } });
  }
}
